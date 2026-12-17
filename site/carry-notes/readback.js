(() => {
  'use strict';

  const unsupported = 'Choose the original workbook downloaded here. For a different or edited workbook, paste its cells or save as CSV.';
  const tooLarge = 'Use a smaller report with at most 200,000 data rows and 1 million cells.';
  const check = valid => { if (!valid) throw new Error(unsupported); };
  const crcTable = Uint32Array.from({length: 256}, (_, n) => {
    for (let i = 0; i < 8; i++) n = (n >>> 1) ^ ((n & 1) ? 0xedb88320 : 0);
    return n;
  });

  // Match the writer's exact STORE archive layout. Only worksheet sizes, offsets
  // and checksums can vary. Nothing is decompressed or looked up by a supplied path.
  async function updatedSheet(file) {
    if (file.size > 97 * 1024 * 1024) throw new Error(tooLarge);
    check(file.size >= 22);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const data = new DataView(bytes.buffer);
    const count = data.getUint16(bytes.length - 12, true);
    check(count === 6 || count === 7);
    const sample = notesWorkbook([['']], count === 7 ? [[''], ['']] : []);
    const template = new Uint8Array(await sample.arrayBuffer());
    const spec = new DataView(template.buffer);
    const startDir = spec.getUint32(template.length - 6, true);
    const endData = bytes.length - (template.length - startDir);
    let updated, directory = startDir, position = 0;
    for (let i = 0; i < count; i++) {
      const local = spec.getUint32(directory + 42, true);
      const nameLen = spec.getUint16(directory + 28, true);
      const start = position + 30 + nameLen;
      check(start <= endData);
      const size = data.getUint32(position + 18, true);
      check(start + size <= endData);
      const content = bytes.subarray(start, start + size);
      if (i < 5) {
        check(size === spec.getUint32(local + 18, true));
        check(template.subarray(local, local + 30 + nameLen + size).every((v, j) => v === bytes[position + j]));
      } else {
        let crc = 0xffffffff;
        for (let j = 0; j < size; j++) crc = (crc >>> 8) ^ crcTable[(crc ^ content[j]) & 255];
        for (const p of [local + 14, directory + 16]) {
          spec.setUint32(p, ~crc, true);
          spec.setUint32(p + 4, size, true);
          spec.setUint32(p + 8, size, true);
        }
        spec.setUint32(directory + 42, position, true);
        check(template.subarray(local, local + 30 + nameLen).every((v, j) => v === bytes[position + j]));
        if (i === 5) updated = content;
      }
      directory += 46 + nameLen;
      position = start + size;
    }
    check(position === endData);
    spec.setUint32(template.length - 6, endData, true);
    check(template.subarray(startDir).every((v, j) => v === bytes[endData + j]));
    return updated;
  }

  const entities = {'&amp;':'&', '&lt;':'<', '&gt;':'>', '&#13;':'\r'};
  function column(n) {
    let label = '';
    for (; n; n = Math.floor((n - 1) / 26)) label = String.fromCharCode(65 + (n - 1) % 26) + label;
    return label;
  }

  // Recognize only the writer's inline text and its two forms of text runs.
  // A missing cell, changed address, formula or unexpected XML must stop the import.
  function rowsFrom(xml) {
    let pos = 0;
    function take(literal) {
      check(xml.startsWith(literal, pos));
      pos += literal.length;
    }
    function match(pattern) {
      pattern.lastIndex = pos;
      const result = pattern.exec(xml);
      check(result);
      pos = pattern.lastIndex;
      return result;
    }
    const range = match(/<worksheet xmlns="http:\/\/schemas.openxmlformats.org\/spreadsheetml\/2006\/main"><dimension ref="A1:([A-Z]{1,3})([1-9]\d{0,6})"\/>/y);
    const height = Number(range[2]);
    const width = [...range[1]].reduce((n, ch) => 26 * n + ch.charCodeAt(0) - 64, 0);
    if (width > 16384 || height > 200001 || width * height > 1000000) throw new Error(tooLarge);
    take('\n      <sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>\n      <cols>');
    const labels = [];
    for (let i = 1; i <= width; i++) {
      labels.push(column(i));
      take(`<col min="${i}" max="${i}" width="`);
      match(/\d{2}" customWidth="1"\/>/y);
    }
    take('</cols><sheetData>');
    const rows = [];
    for (let i = 1; i <= height; i++) {
      const row = [];
      take(i === 1 ? '<row r="1" ht="23" customHeight="1">' : `<row r="${i}">`);
      for (const label of labels) {
        take(`<c r="${label}${i}" s="${i === 1 ? 1 : 0}" t="inlineStr"><is>`);
        const rich = xml.startsWith('<r>', pos);
        let value = '';
        do {
          if (rich) take('<r>');
          take('<t xml:space="preserve">');
          const end = xml.indexOf('<', pos);
          check(end >= pos && end - pos <= 32767 * 5 && (!rich || end > pos));
          const raw = xml.slice(pos, end);
          pos = end;
          take('</t>');
          check(!/&(?!(?:amp|lt|gt|#13);)|[\u0000-\u0008\u000b-\u001f\ufffe\uffff]|_x[\da-f]{4}_/i.test(raw));
          value += raw.replace(/&(?:amp|lt|gt|#13);/g, key => entities[key]);
          check(value.length <= 32767);
          if (rich) take('</r>');
        } while (rich && xml.startsWith('<r>', pos));
        take('</is></c>');
        row.push(value);
      }
      take('</row>');
      rows.push(row);
    }
    take(`</sheetData><autoFilter ref="A1:${range[1]}${height}"/></worksheet>`);
    check(pos === xml.length);
    return rows;
  }

  globalThis.readUpdated = async function readUpdated(file) {
    const bytes = await updatedSheet(file);
    let xml;
    try {
      xml = new TextDecoder('utf-8', {fatal: true}).decode(bytes);
    } catch {
      throw new Error(unsupported);
    }
    return rowsFrom(xml);
  };
})();
