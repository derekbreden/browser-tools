(() => {
  'use strict';

  const mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
  const main = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const rels = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const encoder = new TextEncoder();

  // ZIP's STORE method lets us write bounded chunks without a compression library.
  const crcTable = Uint32Array.from({length: 256}, (_, n) => {
    for (let i = 0; i < 8; i++) n = (n >>> 1) ^ ((n & 1) ? 0xedb88320 : 0);
    return n;
  });

  function pack(files) {
    const body = [], directory = [];
    let offset = 0, directorySize = 0;
    for (const [path, chunks] of files) {
      const name = encoder.encode(path);
      const header = new DataView(new ArrayBuffer(30));
      header.setUint32(0, 0x04034b50, true);
      header.setUint16(4, 20, true);
      header.setUint16(12, 33, true); // First representable DOS date
      header.setUint16(26, name.length, true);
      body.push(header, name);

      let crc = 0xffffffff, size = 0;
      for (const chunk of chunks) {
        const bytes = encoder.encode(chunk);
        size += bytes.length;
        if (offset + size > 96 * 1024 * 1024) {
          throw new Error('This workbook exceeds the 96 MB export limit. Use CSV or split your reports.');
        }
        for (let i = 0; i < bytes.length; i++) crc = (crc >>> 8) ^ crcTable[(crc ^ bytes[i]) & 255];
        body.push(bytes);
      }
      header.setUint32(14, ~crc, true);
      header.setUint32(18, size, true);
      header.setUint32(22, size, true);

      const entry = new DataView(new ArrayBuffer(46));
      entry.setUint32(0, 0x02014b50, true);
      entry.setUint16(4, 20, true);
      new Uint8Array(entry.buffer, 6, 26).set(new Uint8Array(header.buffer, 4));
      entry.setUint32(42, offset, true);
      directory.push(entry, name);
      directorySize += entry.byteLength + name.length;
      offset += header.byteLength + name.length + size;
    }
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, files.length, true);
    end.setUint16(10, files.length, true);
    end.setUint32(12, directorySize, true);
    end.setUint32(16, offset, true);
    return new Blob([...body, ...directory, end], {type: mime + '.sheet'});
  }

  function column(n) {
    let label = '';
    for (; n; n = Math.floor((n - 1) / 26)) label = String.fromCharCode(65 + (n - 1) % 26) + label;
    return label;
  }

  function cellText(value, sheet, address) {
    if (typeof value !== 'string') throw new Error(`${sheet} ${address} must contain text.`);
    if (value.length > 32767 || (value.match(/\n/g) || []).length > 253) {
      throw new Error(`${sheet} ${address} exceeds Excel’s text limits. Use CSV to keep the whole value.`);
    }
    if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ud800-\udfff\ufffe\uffff]/u.test(value)) {
      throw new Error(`${sheet} ${address} contains an unsupported character. Use CSV to keep the original.`);
    }
    const xml = value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('\r', '&#13;');
    // Keep literal _xHHHH_ strings intact in readers that disagree on Excel escape handling.
    if (/_x[0-9a-f]{4}_/i.test(xml)) {
      return xml.split(/(?<=_)(?=[xX][0-9a-fA-F]{4}_)/).map(part =>
        `<r><t xml:space="preserve">${part}</t></r>`).join('');
    }
    return `<t xml:space="preserve">${xml}</t>`;
  }

  function* worksheet(name, table) {
    const count = table[0]?.length;
    if (!count || count > 16384 || table.length > 1048576) {
      throw new Error(`${name} must fit an Excel sheet. Use CSV for a larger report.`);
    }
    const labels = Array.from({length: count}, (_, i) => column(i + 1));
    const range = 'A1:' + labels[count - 1] + table.length;
    const widths = labels.map(() => 12);
    for (const row of table.slice(0, 500)) {
      for (let i = 0; i < count; i++) widths[i] = Math.min(58, Math.max(widths[i], (row[i]?.length || 0) + 4));
    }
    let xml = `<worksheet xmlns="${main}"><dimension ref="${range}"/>
      <sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
      <cols>${widths.map((w, i) => `<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>`;
    for (let i = 0; i < table.length; i++) {
      const row = table[i];
      if (!Array.isArray(row) || row.length !== count) throw new Error(`${name} row ${i+1} does not match the headers.`);
      xml += `<row r="${i+1}"${i ? '' : ' ht="23" customHeight="1"'}>`;
      for (let j = 0; j < count; j++) {
        const address = labels[j] + (i + 1);
        const text = cellText(row[j], name, address);
        xml += `<c r="${address}" s="${i ? 0 : 1}" t="inlineStr"><is>${text}</is></c>`;
        if (xml.length >= 128 * 1024) {
          yield xml;
          xml = '';
        }
      }
      xml += '</row>';
    }
    yield xml + `</sheetData><autoFilter ref="${range}"/></worksheet>`;
  }

  const styles = `<styleSheet xmlns="${main}">
    <fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts>
    <fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF18584C"/><bgColor indexed="64"/></patternFill></fill></fills>
    <borders count="1"><border/></borders>
    <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
    <cellXfs count="2">
      <xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf>
      <xf numFmtId="49" fontId="1" fillId="2" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1" applyFont="1" applyFill="1"><alignment vertical="center"/></xf>
    </cellXfs>
    <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
  </styleSheet>`;

  function relationships(entries) {
    return `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${entries.map(([type, path], i) =>
      `<Relationship Id="rId${i+1}" Type="${rels}/${type}" Target="${path}"/>`).join('')}</Relationships>`;
  }

  globalThis.notesWorkbook = function notesWorkbook(rows, issues = []) {
    const sheets = [['Updated', rows]];
    if (issues.length > 1) sheets.push(['Review', issues]);
    const files = sheets.map((_, i) => ['worksheet', `worksheets/sheet${i+1}.xml`]);
    const types = `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
      <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
      <Default Extension="xml" ContentType="application/xml"/>
      ${[...files, ['sheet.main', 'workbook.xml'], ['styles', 'styles.xml']].map(([type, path]) =>
        `<Override PartName="/xl/${path}" ContentType="${mime}.${type}+xml"/>`).join('')}
    </Types>`;
    const book = `<workbook xmlns="${main}" xmlns:r="${rels}"><sheets>${sheets.map(([name], i) =>
      `<sheet name="${name}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`;
    return pack([
      ['[Content_Types].xml', [types]],
      ['_rels/.rels', [relationships([['officeDocument', 'xl/workbook.xml']])]],
      ['xl/workbook.xml', [book]],
      ['xl/_rels/workbook.xml.rels', [relationships([...files, ['styles', 'styles.xml']])]],
      ['xl/styles.xml', [styles]],
      ...sheets.map(([name, table], i) => ['xl/' + files[i][1], worksheet(name, table)]),
    ]);
  };
})();
