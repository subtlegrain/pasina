import { describe, expect, it } from 'vitest';
import { applyIncoming, compareIncoming, decodeDay, encodeDay, hashFor, parseHash } from './camp';
import { DAY_KINDS, emptyState, type DayLog } from './model';
import { tapOT } from './log';

const day: DayLog = { date: '2026-12-12', kind: 'work', hours: 8, ot: 2 };

describe('camp link', () => {
  it('round-trips every kind, half hours and 12-hour days', () => {
    for (const kind of DAY_KINDS) {
      for (const [hours, ot] of [[8, 2], [8, 4], [0, 0], [7.5, 3.5], [24, 24]]) {
        const d: DayLog = { date: '2031-02-28', kind, hours, ot };
        expect(decodeDay(encodeDay(d))).toEqual(d);
      }
    }
  });
  it('is a plain #name hash: letters, digits and a hyphen only', () => {
    const h = hashFor(day);
    expect(h).toMatch(/^d-[0-9a-z]+$/);
    expect(h.length).toBeLessThan(14);
    expect(parseHash('#' + h)).toEqual(day);
  });
  it('rejects typos and other hashes', () => {
    const code = encodeDay(day);
    const typo = code.slice(0, -2) + (code.at(-2) === 'a' ? 'b' : 'a') + code.at(-1);
    expect(decodeDay(typo)).toBeNull();
    expect(parseHash('#settings')).toBeNull();
    expect(parseHash('#d-')).toBeNull();
    expect(parseHash('#d-ABC')).toBeNull();
  });
  it('never treats a different existing entry as the same', () => {
    let s = emptyState();
    expect(compareIncoming(s, day, '2026-12-12')).toBe('new');
    s = applyIncoming(s, day);
    expect(compareIncoming(s, day, '2026-12-12')).toBe('same');
    s = tapOT(emptyState(), '2026-12-12', 3);
    expect(compareIncoming(s, day, '2026-12-12')).toBe('different');
    expect(compareIncoming(s, { ...day, date: '2026-12-13' }, '2026-12-12')).toBe('future');
  });
});
