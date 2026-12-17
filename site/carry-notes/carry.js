(() => {
  'use strict';
  const headerKey = s => s.trim().toLowerCase();
  const separators = ['\t', ',', ';'];

  function validateHeaders(headers) {
    const seen = new Set();
    headers.forEach((value, i) => {
      const key = headerKey(value);
      if (!key) throw new Error(`Give column ${i + 1} a header on the first row.`);
      if (seen.has(key)) throw new Error(`Two columns are named “${value}”. Rename one of them first.`);
      seen.add(key);
    });
  }

  function read(text, sep) {
    const rows = [];
    let row = [];
    let pos = 0;
    const badQuote = () => new Error(`Check quotation marks in row ${rows.length + 1}, column ${row.length + 1}. Use two double quotes for a quote inside a quoted field.`);

    while (pos < text.length) {
      const start = pos;
      let value;
      if (text[pos] === '"') {
        let from = ++pos;
        value = '';
        for (;;) {
          const quote = text.indexOf('"', from);
          if (quote === -1) throw badQuote();
          value += text.slice(from, quote);
          pos = quote + 1;
          if (text[pos] !== '"') break;
          value += '"';
          from = ++pos;
        }
        if (pos < text.length && text[pos] !== sep && text[pos] !== '\r' && text[pos] !== '\n') throw badQuote();
      } else {
        while (pos < text.length && text[pos] !== sep && text[pos] !== '\r' && text[pos] !== '\n') {
          if (text[pos] === '"') throw badQuote();
          pos++;
        }
        value = text.slice(start, pos);
      }

      if (row.length || pos !== start || text[pos] === sep) row.push(value);
      if (row.length > 16384 || rows.length > 200000 || rows.length * (rows[0]?.length || 0) > 1000000) {
        throw new Error('Split the report into smaller files with at most 200,000 data rows and one million cells.');
      }
      if (text[pos] === sep) {
        pos++;
        if (pos < text.length) continue;
        row.push('');
      } else {
        if (text[pos] === '\r') pos++;
        if (text[pos] === '\n') pos++;
      }
      if (!row.length) continue;
      if (!rows.length) validateHeaders(row);
      else if (row.length !== rows[0].length) {
        throw new Error(`Row ${rows.length + 1} has ${row.length} fields. The header has ${rows[0].length}. Check separators and quotation marks.`);
      }
      rows.push(row);
      row = [];
    }
    if (!rows.length) throw new Error('Add a header row and your data.');
    return rows;
  }

  function parse(input, delimiter) {
    if (typeof input !== 'string' || !input.trim()) throw new Error('Add a header row and your data.');
    if (input.includes('\0')) throw new Error('Use a UTF-8 CSV or tab-separated text file, or paste cells from the spreadsheet.');
    const text = input.replace(/^\uFEFF/, '').replace(/^[\r\n]+/, '');
    if (delimiter !== undefined) {
      if (!separators.includes(delimiter)) throw new Error('Choose a comma, semicolon or tab.');
      return read(text, delimiter);
    }
    const counts = new Map(separators.map(d => [d, 0]));
    let quoted = false;
    for (const ch of text) {
      if (ch === '"') quoted = !quoted;
      if (quoted) continue;
      if (ch === '\r' || ch === '\n') break;
      if (counts.has(ch)) counts.set(ch, counts.get(ch) + 1);
    }
    const candidates = separators.filter(d => counts.get(d)).sort((a, b) => counts.get(b) - counts.get(a));
    if (counts.get('\t')) candidates.unshift(candidates.splice(candidates.indexOf('\t'), 1)[0]);
    if (!candidates.length) return read(text, ',');
    let error;
    for (const d of candidates) {
      try { return read(text, d); }
      catch (e) { error ??= e; }
    }
    throw error;
  }

  function merge(before, after, oldKeyIndex, newKeyIndex, noteColumnIndex) {
    for (const [table, key] of [[before, oldKeyIndex], [after, newKeyIndex]]) {
      if (!table?.[0] || !Number.isInteger(key) || table[0][key] === undefined) throw new Error('Choose the ID column in both tables.');
      validateHeaders(table[0]);
    }
    const title = before[0][noteColumnIndex];
    if (!Number.isInteger(noteColumnIndex) || !title) throw new Error('Choose the old notes column.');
    if (oldKeyIndex === noteColumnIndex) throw new Error('Choose different columns for the old ID and notes.');
    const headers = after[0].slice();
    let target = headers.findIndex(name => headerKey(name) === headerKey(title));
    if (target === newKeyIndex) throw new Error('The old notes column has the same name as the new ID. Rename one first.');
    const append = target < 0;
    if (append) target = headers.push(title) - 1;

    const index = (table, key) => {
      const ids = new Map();
      for (let i = 1; i < table.length; i++) {
        const id = table[i][key];
        if (id.trim()) ids.set(id, ids.has(id) ? -1 : i);
      }
      return ids;
    };
    const oldIds = index(before, oldKeyIndex);
    const newIds = index(after, newKeyIndex);
    const rows = [headers];
    const issues = [['Reason', 'ID', 'Old row', 'New row', 'Old note', 'New note']];
    const summary = {carried: 0, added: 0, unchanged: 0, missing: 0, conflicts: 0, duplicates: 0, blanks: 0};
    const duplicate = id => oldIds.get(id) === -1 || newIds.get(id) === -1;
    function report(reason, id, oldRow, newRow) {
      issues.push([reason, id, oldRow ? String(oldRow + 1) : '', newRow ? String(newRow + 1) : '',
        oldRow ? before[oldRow][noteColumnIndex] : '', newRow ? rows[newRow][target] : '']);
    }

    for (let j = 1; j < after.length; j++) {
      const row = after[j].slice();
      if (append) row.push('');
      rows.push(row);
      const id = row[newKeyIndex], i = oldIds.get(id);
      if (!id.trim()) {
        summary.blanks++;
        report('Blank ID', id, 0, j);
      } else if (duplicate(id)) {
        summary.duplicates++;
        report('Duplicate ID', id, 0, j);
      } else if (!i) {
        summary.added++;
      } else {
        const note = before[i][noteColumnIndex];
        if (!note.trim() || note === row[target]) summary.unchanged++;
        else if (row[target] === '') {
          row[target] = note;
          summary.carried++;
        } else {
          summary.conflicts++;
          report('Different notes', id, i, j);
        }
      }
    }

    for (let i = 1; i < before.length; i++) {
      const id = before[i][oldKeyIndex];
      if (!id.trim()) {
        summary.blanks++;
        report('Blank ID', id, i, 0);
      } else if (duplicate(id)) {
        summary.duplicates++;
        report('Duplicate ID', id, i, 0);
      } else if (!newIds.has(id)) {
        summary.missing++;
        report('Missing from new report', id, i, 0);
      }
    }
    return {rows, issues, summary};
  }

  function encode(table, sep = ',') {
    if (!separators.includes(sep)) throw new Error('Choose a comma, semicolon or tab.');
    const quote = value => '"' + value.replace(/"/g, '""') + '"';
    return table.map((row, i) => row.map(s => {
      const needsQuotes = /["\r\n]/.test(s) || s.includes(sep) ||
        (i === 0 && /[,;\t\uFEFF]/.test(s)) || (row.length === 1 && (!s || s.includes(',')));
      return needsQuotes ? quote(s) : s;
    }).join(sep)).join('\r\n');
  }

  function hasFormula(table) {
    return table.some(row => row.some(cell => /^(?:[\t\r\n]|[\s\u200b]*[=+@＝＋－＠-])/.test(cell)));
  }
  globalThis.Carry = {parse, merge, encode, hasFormula};
})();
