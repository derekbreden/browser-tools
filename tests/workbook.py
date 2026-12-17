"""Run with Python 3 + openpyxl and Node 18+. No files are uploaded or retained."""
from io import BytesIO
import json
from pathlib import Path
import subprocess
from unittest import TestCase, main
from zipfile import ZipFile

from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parent.parent
EXPORT = """
require('./site/carry-notes/workbook.js');
const tables = JSON.parse(require('node:fs').readFileSync(0, 'utf8'));
notesWorkbook(...tables).arrayBuffer().then(data => process.stdout.write(Buffer.from(data)));
"""


def export(*tables):
    return subprocess.run(
        ['node', '-e', EXPORT], cwd=ROOT, input=json.dumps(tables).encode(),
        stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=True,
    ).stdout


class WorkbookTests(TestCase):
    def test_text_and_exceptions(self):
        rows = [
            ['ID', 'Date', 'Notes', 'Blank'],
            ['0012', '01/02/2026', '=1+1', ''],
            ['12', '2026-12-07', '  \n Éloïse 🐦\t\r\n "a" & </t> <b> \' ', ''],
            ['0011111111111111111111111', '001', '_x000A_ _x005F_x000A_', ''],
        ]
        issues = [['Reason', 'Old note'], ['Duplicate', '+SUM(A1:A3)']]
        contents = BytesIO(export(rows, issues))
        with ZipFile(contents) as zipfile:
            self.assertIsNone(zipfile.testzip())
        book = load_workbook(contents)
        self.assertEqual(book.sheetnames, ['Updated', 'Review'])
        for sheet, table in zip(book, (rows, issues)):
            self.assertEqual(sheet.freeze_panes, 'A2')
            self.assertEqual([list(r) for r in sheet.values], table)
            self.assertTrue(all(c.data_type == 's' for row in sheet for c in row))

    def test_many_columns_and_chunks(self):
        rows = [[str(n) for n in range(35)] for _ in range(100)]
        rows[-1][-1] = 'end'
        book = load_workbook(BytesIO(export(rows, [['Reason']])))
        self.assertEqual(book.sheetnames, ['Updated'])
        self.assertEqual(book.active['AI100'].value, 'end')
        self.assertEqual(book.active.auto_filter.ref, 'A1:AI100')

    def test_refuse_lossy_inputs(self):
        for value in ['a' * 32768, 'a\n' * 254, 'bad\x00text', '\ud800', None]:
            with self.subTest(value=repr(value)[:20]), self.assertRaises(subprocess.CalledProcessError) as failure:
                export([['ID'], [value]])
            self.assertIn(b'Updated A2', failure.exception.stderr)
        with self.assertRaises(subprocess.CalledProcessError):
            export([['ID'], ['too', 'many']])


if __name__ == '__main__':
    main()
