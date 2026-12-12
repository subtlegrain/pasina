import { describe, expect, it } from 'vitest';
import { emptyState, type Contract, type State } from './model';
import { setKind, tapOT, tapShift, setOT } from './log';
import { bucketHours, difference, expectedPay, hourlyRate, priceHours } from './pay';

const contract = (over: Partial<Contract> = {}): Contract => ({
  currency: 'QAR', basic: 120000, allowance: 30000, basis: 'monthly', divisorHours: 240, hourlyRate: null,
  multNormal: 1.25, multRest: 1.5, multHoliday: 2, shiftHours: 8, restWeekday: 5, ...over,
});

function december(c: Contract): State {
  let s: State = { ...emptyState(), contract: c };
  s = tapOT(s, '2026-12-01', 2);
  s = tapOT(s, '2026-12-02', 3);
  s = setOT(s, '2026-12-03', 1.5);
  s = tapOT(s, '2026-12-04', 2); // Friday = weekly off → 8 + 2 at rest rate
  s = setKind(s, '2026-12-05', 'sick');
  s = setKind(s, '2026-12-18', 'holiday');
  s = tapShift(s, '2026-12-18');
  s = tapOT(s, '2026-11-30', 3); // other month, must not count
  return s;
}

describe('expected pay with mixed day types', () => {
  it('buckets hours by day type', () => {
    expect(bucketHours(december(contract()), '2026-12')).toEqual({ otNormal: 6.5, otRest: 10, otHoliday: 8 });
  });
  it('prices each bucket from the contract', () => {
    const r = expectedPay(december(contract()), '2026-12')!;
    expect(r.hourlyRate).toBe(500);
    expect(r.lines.map((l) => l.amount)).toEqual([4063, 7500, 8000]); // 6.5h×5×1.25 = 40.625 → 40.63
    expect(r.total).toBe(120000 + 30000 + 4063 + 7500 + 8000);
    expect(r.incomplete).toBe(false);
  });
  it('a direct hourly rate works the same way', () => {
    const r = expectedPay(december(contract({ basis: 'hourly', hourlyRate: 500, divisorHours: null })), '2026-12')!;
    expect(r.total).toBe(169563);
  });
  it('missing multipliers are reported, never guessed', () => {
    const r = expectedPay(december(contract({ multRest: null, multHoliday: null })), '2026-12')!;
    expect(r.incomplete).toBe(true);
    expect(r.missing.sort()).toEqual(['multHoliday', 'multRest']);
    expect(r.total).toBe(120000 + 30000 + 4063);
  });
  it('missing multiplier does not matter when no such hours were worked', () => {
    let s: State = { ...emptyState(), contract: contract({ multRest: null, multHoliday: null }) };
    s = tapOT(s, '2026-12-01', 2);
    const r = expectedPay(s, '2026-12')!;
    expect(r.incomplete).toBe(false);
    expect(r.total).toBe(150000 + 1250);
  });
  it('no contract → no figure', () => {
    expect(expectedPay(emptyState(), '2026-12')).toBeNull();
  });
});

describe('rounding', () => {
  it('rounds each bucket half up to the paisa', () => {
    const c = contract({ basic: 100000, divisorHours: 208 });
    expect(hourlyRate(c)).toBeCloseTo(480.769, 3);
    expect(priceHours(c, 1, 1.25)).toBe(601); // 600.96
    expect(priceHours(contract({ basis: 'hourly', hourlyRate: 1 }), 0.5, 1)).toBe(1); // exactly .5
    expect(priceHours(contract({ basis: 'hourly', hourlyRate: 333 }), 1.5, 1.5)).toBe(749); // 749.25
  });
  it('prices the whole bucket once (no per-day rounding drift)', () => {
    // 3.33 × 1.5 = 4.995 per hour. Per-day rounding would give 5.00 + 5.00 = 10.00; exact is 9.99.
    let s: State = { ...emptyState(), contract: contract({ basis: 'hourly', hourlyRate: 333, restWeekday: null }) };
    s = tapOT(s, '2026-12-01', 1);
    s = tapOT(s, '2026-12-02', 1);
    s = { ...s, contract: { ...s.contract!, multNormal: 1.5 } };
    expect(expectedPay(s, '2026-12')!.lines[0]).toMatchObject({ hours: 2, amount: 999 });
  });
  it('huge numbers stay exact', () => {
    const c = contract({ basic: 99_999_999_99, divisorHours: 173.33 });
    expect(Number.isInteger(priceHours(c, 200, 2.5))).toBe(true);
  });
});

describe('month totals and difference', () => {
  it('smoke figure: 8 + 2 hours', () => {
    let s: State = { ...emptyState(), contract: contract() };
    s = tapOT(s, '2026-12-12', 2);
    expect(expectedPay(s, '2026-12')!.total).toBe(150000 + 1250);
  });
  it('difference is payslip minus expected', () => {
    expect(difference(214000, 196000)).toBe(-18000);
    expect(difference(100, 100)).toBe(0);
  });
});

import { checkSlip } from './pay';

describe('payslip check: gross, deductions, net', () => {
  it('compares gross with expected gross', () => {
    expect(checkSlip(161304, { gross: 152000, net: null, food: 0, advance: 0, other: 0 })).toMatchObject({ grossDiff: -9304, netDiff: null });
  });
  it('compares net with expected minus the deductions he entered', () => {
    const c = checkSlip(150000, { gross: null, net: 120000, food: 20000, advance: 10000, other: 0 });
    expect(c).toEqual({ grossDiff: null, deductions: 30000, netExpected: 120000, netDiff: 0 });
  });
  it('nothing entered', () => {
    expect(checkSlip(100, undefined)).toEqual({ grossDiff: null, deductions: 0, netExpected: 100, netDiff: null });
  });
});
