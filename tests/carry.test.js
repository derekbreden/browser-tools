'use strict';
const assert = require('node:assert/strict');
require('../site/carry-notes/carry.js');
const {parse, merge, encode, hasFormula} = globalThis.Carry;
const original = [['ID', 'Notes', 'Word'], ['0012', 'Here is an "example",\nnext line', ''], ['0023', 'A\tB; C', 'हाथ'], ['', '', ''], ['12', '\r\n', "D'Arcy"]];
for (const sep of [',',';','\t']) {
  for (const table of [original, [['ID'], ['0012'], ['X,Y'], [''], ['\t'], ['A;B']], [['a,b;c','\tA'], [' ', 'x']]]) {
    assert.deepEqual(parse('\ufeff' + encode(table, sep)), table);
  }
}
assert.deepEqual(parse('ID\tNotes\n009\tA; B, C\r\n010\t'), [['ID','Notes'],['009','A; B, C'],['010','']]);
assert.deepEqual(parse('Key;Cost, USD;Note\r5;4,00;price\r'), [['Key','Cost, USD','Note'],['5','4,00','price']]);
assert.deepEqual(parse('ID,Name\r\n"1","He said ""Hi"""\r\n\r\n'), [['ID','Name'],['1','He said "Hi"']]);
assert.deepEqual(parse('A,B\n,\n,\n,\n'), [['A','B'],['',''],['',''],['','']]);
for (const invalid of ['\r\n', 'ID,Notes,\nX,Y,Z', 'ID, id\n1,2', 'ID,Notes\nA,B,C', 'ID,Notes\nA', 'ID,Notes\nA,"bad', 'ID,Notes\nB,bad"', 'ID,Notes\nA,"x"bad', 'X\0ID']) assert.throws(() => parse(invalid));
const prior = parse('ID,Notes\n0012,carry\n012,skip\nX,prior\nY,same\nZ,\nL,ABC\nM,M1\nM,M2\nN,only\n,blank one\nP,"line 1\nline 2"\nP,dupe p');
const fresh = parse('Name,Code,NOTES\na,0012,\nb,X,current\nc,Y,same\nd,Z,new\ne,12,\nf,M,\ng,N,hello\nh,N,\ni,  ,blank two\nj,012, ');
const frozen = JSON.stringify([prior, fresh]);
const {rows, issues, summary} = merge(prior, fresh, 0, 1, 1);
assert.equal(JSON.stringify([prior, fresh]), frozen);
assert.deepEqual(summary, {carried:1, added:1, unchanged:2, missing:1, conflicts:2, duplicates:8, blanks:2});
assert.equal(issues.length, 14);
assert.deepEqual(issues[1], ['Different notes','X','4','3','prior','current']);
assert(issues.some(r => r[4] === 'line 1\nline 2' && r[0] === 'Duplicate ID'));
assert.deepEqual(rows.slice(1).map(r => r[2]), ['carry','current','same','new','','','hello','','blank two',' ']);
assert.deepEqual(parse(encode(issues)),issues);
assert.deepEqual(parse(encode(rows)),rows);
assert.deepEqual(merge(prior, parse('Code\nX\nY\n0012\n0012 '), 0, 0, 1).rows, [['Code','Notes'],['X','prior'],['Y','same'],['0012','carry'],['0012 ','']]);
assert.deepEqual(merge([['ID','Notes'], ['__proto__','a']], [['ID'],['__proto__']], 0, 0, 1).rows, [['ID','Notes'],['__proto__','a']]);
assert.throws(() => merge(prior,fresh,0,1,0));
assert.throws(() => merge(prior,fresh,0,2,1));
assert(!hasFormula(original.slice(0,4)));
for (const s of ['  =SUM(A1:A2)', '@A1', '+11', '-1', '\t=2', '＝abc', '\rX', '\u200B@foo']) assert(hasFormula([['field'], [s]]));
console.log('Parsing, round trips, exact IDs, issue counts and formula detection passed');
const n = 100000;
const previous = 'ID,State,Notes\n' + Array.from({length:n}, (_, i) => String(i).padStart(8,'0') + ',Pending,"Review ticket ' + i + ', after ""Friday""."').join('\n');
const next = 'State,Ticket\n' + Array.from({length:n}, (_, i) => 'Ready,' + String(n+999-i).padStart(8,'0')).join('\n');
const start = performance.now();
const result = merge(parse(previous), parse(next), 0, 1, 2);
const output = encode(result.rows);
const exceptions = encode(result.issues);
const elapsed = performance.now() - start;
assert.equal(result.summary.carried,99000);
assert.equal(result.summary.missing,1000);
assert.equal(result.summary.added,1000);
assert.equal(parse(output).at(-1).at(-1),'Review ticket 1000, after "Friday".');
assert.equal(parse(exceptions).at(-1)[1],'00000999');
console.log({n,elapsedMs:Math.round(elapsed),bytes:output.length+exceptions.length,summary:result.summary});
