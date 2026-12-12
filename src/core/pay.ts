// Expected pay for a month, worked out only from the worker's own contract figures.
// All money is integer paisa. Every bucket is rounded once, half up, at the end.
import { monthDates, type MonthKey } from './dates';
import { emptySlip, type Contract, type Payslip, type State } from './model';

export type Bucket = 'otNormal' | 'otRest' | 'otHoliday';
export type Missing = 'contract' | 'rate' | 'multNormal' | 'multRest' | 'multHoliday';

export interface BucketLine {
  bucket: Bucket;
  hours: number;
  mult: number | null;
  /** null when the multiplier or the hourly rate is missing */
  amount: number | null;
}

export interface PayResult {
  currency: string;
  basic: number;
  allowance: number;
  /** hourly rate in paisa, unrounded (for display) */
  hourlyRate: number | null;
  lines: BucketLine[];
  /** basic + allowance + every bucket we could work out */
  total: number;
  /** true when some logged hours could not be priced */
  incomplete: boolean;
  missing: Missing[];
}

/** Rate as an exact fraction: paisa per hour = num / den. */
export function rateFraction(c: Contract): { num: bigint; den: bigint } | null {
  if (c.basis === 'hourly') return c.hourlyRate ? { num: BigInt(c.hourlyRate), den: 1n } : null;
  if (!c.divisorHours || c.divisorHours <= 0) return null;
  // divisor may carry up to 2 decimals
  return { num: BigInt(c.basic) * 100n, den: BigInt(Math.round(c.divisorHours * 100)) };
}

export function hourlyRate(c: Contract): number | null {
  const f = rateFraction(c);
  return f ? Number(f.num) / Number(f.den) : null;
}

function divRoundBig(num: bigint, den: bigint): number {
  const q = num / den;
  const r = num % den;
  return Number(r * 2n >= den ? q + 1n : q);
}

/** hours × rate × multiplier, rounded half up to the paisa. */
export function priceHours(c: Contract, hours: number, mult: number): number | null {
  const f = rateFraction(c);
  if (!f) return null;
  const halfHours = BigInt(Math.round(hours * 2));
  const m1000 = BigInt(Math.round(mult * 1000));
  return divRoundBig(f.num * halfHours * m1000, f.den * 2n * 1000n);
}

export function bucketHours(s: State, month: MonthKey): Record<Bucket, number> {
  const h: Record<Bucket, number> = { otNormal: 0, otRest: 0, otHoliday: 0 };
  for (const date of monthDates(month)) {
    const d = s.days[date];
    if (!d) continue;
    if (d.kind === 'work') h.otNormal += d.ot;
    else if (d.kind === 'rest') h.otRest += d.hours + d.ot;
    else if (d.kind === 'holiday') h.otHoliday += d.hours + d.ot;
  }
  return h;
}

const MULT_KEY: Record<Bucket, 'multNormal' | 'multRest' | 'multHoliday'> = {
  otNormal: 'multNormal', otRest: 'multRest', otHoliday: 'multHoliday',
};

export function expectedPay(s: State, month: MonthKey): PayResult | null {
  const c = s.contract;
  if (!c) return null;
  const hours = bucketHours(s, month);
  const missing = new Set<Missing>();
  const hasRate = rateFraction(c) !== null;
  const lines: BucketLine[] = (Object.keys(hours) as Bucket[]).map((bucket) => {
    const h = hours[bucket];
    const mult = c[MULT_KEY[bucket]];
    if (h === 0) return { bucket, hours: 0, mult, amount: 0 };
    if (!hasRate) missing.add('rate');
    if (mult === null) missing.add(MULT_KEY[bucket]);
    const amount = mult === null ? null : priceHours(c, h, mult);
    return { bucket, hours: h, mult, amount };
  });
  const total = c.basic + c.allowance + lines.reduce((a, l) => a + (l.amount ?? 0), 0);
  return {
    currency: c.currency,
    basic: c.basic,
    allowance: c.allowance,
    hourlyRate: hourlyRate(c),
    lines,
    total,
    incomplete: lines.some((l) => l.amount === null),
    missing: [...missing],
  };
}

/** payslip − expected. Negative means less came than the record says. */
export function difference(expected: number, received: number): number {
  return received - expected;
}

export interface SlipCheck {
  /** gross on payslip − expected gross; null when no gross was entered */
  grossDiff: number | null;
  deductions: number;
  /** expected gross − deductions he entered */
  netExpected: number;
  /** net in hand − netExpected; null when no net was entered */
  netDiff: number | null;
}

export function checkSlip(expected: number, slip: Payslip | undefined): SlipCheck {
  const sl = slip ?? emptySlip();
  const deductions = sl.food + sl.advance + sl.other;
  const netExpected = expected - deductions;
  return {
    grossDiff: sl.gross === null ? null : difference(expected, sl.gross),
    deductions,
    netExpected,
    netDiff: sl.net === null ? null : difference(netExpected, sl.net),
  };
}
