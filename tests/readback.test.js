'use strict';
const assert = require('node:assert/strict');
const {test} = require('node:test');
require('../site/carry-notes/workbook.js');
require('../site/carry-notes/readback.js');

const rows = [
  ['ID', 'Notes', 'Date'],
  ['001', '  x > y & <x> \n\r\t🐦 café  ', '1/02/03'],
  ['1', '=SUM(1+1)', ''],
  ['003', '_x000A_ and _x005F_x000D_ and &amp; and &#13;', '"x"'],
];

test('return an untouched Updated sheet with or without a separate Review', async () => {
  for (const issues of [[], [['Reason']], [['Reason'], ['Do not import']]]) {
    assert.deepEqual(await readUpdated(notesWorkbook(rows, issues)), rows);
  }
});

test('round-trip long values and large column addresses', async () => {
  const wide = [Array.from({length: 705}, (_, i) => 'Header ' + i), Array(705).fill('')];
  wide[1][704] = '&'.repeat(32767);
  assert.deepEqual(await readUpdated(notesWorkbook(wide)), wide);
});

test('reject foreign, damaged, truncated and oversized workbooks', async () => {
  const good = notesWorkbook(rows);
  const data = Buffer.from(await good.arrayBuffer());
  const damaged = Buffer.from(data);
  damaged[damaged.indexOf('001')] ^= 1;
  for (const file of [new Blob(['Not a workbook']), good.slice(0, -8), new Blob([damaged]), new Blob([good, 'extra'])]) {
    await assert.rejects(readUpdated(file), /paste its cells/);
  }
  await assert.rejects(readUpdated({size: 98 * 1024 * 1024}), /smaller/);
});

// Recompute valid ZIP checksums so a structural rejection really exercises the sheet parser.
test('reject formulas, relocated cells and excessive dimensions even with valid checksums', async () => {
  const wide = [Array(703).fill('wide'), ...Array(99).fill(Array(703).fill(''))];
  for (const [from, to, reason, fixture = rows] of [
    ['<is>', '<f> ', /paste its cells/],
    ['r="B2"', 'r="B4"', /paste its cells/],
    ['ref="A1:C4"', 'ref="A1:F9"', /paste its cells/],
    ['ref="A1:AAA100"', 'ref="A1:XFD999"', /smaller/, wide],
  ]) {
    const data = Buffer.from(await notesWorkbook(fixture).arrayBuffer());
    const start = data.indexOf('<worksheet ');
    const directory = data.readUInt32LE(data.length - 6);
    const change = data.indexOf(from, start);
    assert(change > start);
    data.write(to, change);
    let crc = -1;
    for (const byte of data.subarray(start, directory)) {
      crc ^= byte;
      for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
    const name = 'xl/worksheets/sheet1.xml';
    data.writeUInt32LE(~crc >>> 0, data.lastIndexOf(name, directory - 1) - 30 + 14);
    data.writeUInt32LE(~crc >>> 0, data.lastIndexOf(name) - 46 + 16);
    await assert.rejects(readUpdated(new Blob([data])), reason);
  }
});
