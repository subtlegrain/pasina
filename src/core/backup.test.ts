import { describe, expect, it } from 'vitest';
import { exportJSON, fromCode, importJSON, toCode } from './backup';
import { tapOT } from './log';
import { emptyState } from './model';
import { addRemit } from './remit';

const sample = () => addRemit(tapOT(emptyState(), '2026-12-12', 2), { date: '2026-12-05', amount: 50000, rate: 36.8, receiver: 'आमा' }, 'a');

describe('backup', () => {
  it('JSON file round-trips', () => {
    const s = sample();
    expect(importJSON(exportJSON(s))).toEqual(s);
  });
  it('text code round-trips and survives whitespace from chat apps', () => {
    const s = sample();
    const code = toCode(s);
    expect(code.startsWith('PASINA1:')).toBe(true);
    expect(fromCode(code.slice(0, 20) + '\n ' + code.slice(20))).toEqual(s);
  });
  it('rejects other files and broken codes', () => {
    expect(() => importJSON('{"hello":1}')).toThrow();
    expect(() => importJSON('not json')).toThrow();
    expect(() => fromCode('PASINA1:@@@')).toThrow();
    expect(() => fromCode('hello')).toThrow();
  });
  it('a year of daily logs still makes a compact code', () => {
    let s = emptyState();
    for (let m = 1; m <= 12; m++) for (let d = 1; d <= 28; d++) s = tapOT(s, `2026-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, (d % 3) + 1);
    expect(fromCode(toCode(s))).toEqual(s);
  });
});
