import { describe, expect, it } from 'vitest';
import { adToBs, bsToAd } from './bs';

// Anchor pairs from the brief. If the package ever disagrees, this test must fail loudly.
const PAIRS: [string, string][] = [
  ['2080-01-01', '2023-04-14'],
  ['2081-01-01', '2024-04-13'],
  ['2082-01-01', '2025-04-14'],
  ['2072-01-12', '2015-04-25'],
  ['2072-06-03', '2015-09-20'],
];

describe('BS ↔ AD anchor dates', () => {
  for (const [bs, ad] of PAIRS) {
    const [y, m, d] = bs.split('-').map(Number);
    it(`${bs} BS → ${ad} AD`, () => expect(bsToAd({ y, m, d })).toBe(ad));
    it(`${ad} AD → ${bs} BS`, () => expect(adToBs(ad)).toEqual({ y, m, d }));
  }
  it('round-trips every day of 2026', () => {
    const start = Date.UTC(2026, 0, 1);
    for (let i = 0; i < 365; i++) {
      const ad = new Date(start + i * 86400000).toISOString().slice(0, 10);
      expect(bsToAd(adToBs(ad))).toBe(ad);
    }
  });
});
