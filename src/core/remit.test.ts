import { describe, expect, it } from 'vitest';
import { emptyState } from './model';
import { addRemit, lastRate, receivers, remitsIn, removeRemit, toNpr, totalOf } from './remit';

describe('remittance log', () => {
  it('converts at the rate he typed, half up', () => {
    expect(toNpr(50000, 36.8)).toBe(1840000); // QAR 500 × 36.80 = रु 18,400
    expect(toNpr(1, 36.85)).toBe(37); // 0.3685 → 0.37
    expect(toNpr(33333, 0.5)).toBe(16667); // 166.665 → 166.67
  });
  it('adds, totals per month and removes', () => {
    let s = emptyState();
    s = addRemit(s, { date: '2026-12-05', amount: 50000, rate: 36.8, receiver: ' आमा ' }, 'a');
    s = addRemit(s, { date: '2026-12-20', amount: 30000, rate: 37, receiver: 'दाइ' }, 'b');
    s = addRemit(s, { date: '2026-11-28', amount: 10000, rate: 36.5, receiver: 'आमा' }, 'c');
    expect(remitsIn(s, '2026-12').map((r) => r.id)).toEqual(['a', 'b']);
    expect(totalOf(remitsIn(s, '2026-12'))).toEqual({ amount: 80000, npr: 1840000 + 1110000, count: 2 });
    expect(lastRate(s)).toBe(37);
    expect(receivers(s)).toEqual(['आमा', 'दाइ']);
    s = removeRemit(s, 'b');
    expect(totalOf(remitsIn(s, '2026-12')).count).toBe(1);
  });
});
