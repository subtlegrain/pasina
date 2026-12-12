import { isValidISO } from './dates';
import { DAY_KINDS, emptyState, type Contract, type DayLog, type Remit, type State } from './model';

const num = (v: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): number | null =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : null;
const int = (v: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): number | null => {
  const n = num(v, min, max);
  return n !== null && Number.isInteger(n) ? n : null;
};
const str = (v: unknown, max = 60): string => (typeof v === 'string' ? v.slice(0, max) : '');

function contract(c: any): Contract | null {
  if (!c || typeof c !== 'object') return null;
  const currency = str(c.currency, 8).toUpperCase().replace(/[^A-Z]/g, '');
  const basic = int(c.basic);
  if (!currency || basic === null) return null;
  return {
    currency,
    basic,
    allowance: int(c.allowance) ?? 0,
    basis: c.basis === 'hourly' ? 'hourly' : 'monthly',
    divisorHours: num(c.divisorHours, 1, 1000),
    hourlyRate: int(c.hourlyRate, 1),
    multNormal: num(c.multNormal, 0, 10),
    multRest: num(c.multRest, 0, 10),
    multHoliday: num(c.multHoliday, 0, 10),
    shiftHours: num(c.shiftHours, 1, 16) ?? 8,
    restWeekday: int(c.restWeekday, 0, 6),
  };
}

/** Accepts anything (stored data, an imported file) and returns a safe State. */
export function normalizeState(raw: any): State {
  const s = emptyState();
  if (!raw || typeof raw !== 'object') return s;
  if (raw.days && typeof raw.days === 'object') {
    for (const [k, v] of Object.entries<any>(raw.days)) {
      if (!isValidISO(k) || !v || !DAY_KINDS.includes(v.kind)) continue;
      const d: DayLog = { date: k, kind: v.kind, hours: num(v.hours, 0, 24) ?? 0, ot: num(v.ot, 0, 24) ?? 0 };
      s.days[k] = d;
    }
  }
  s.contract = contract(raw.contract);
  if (raw.payslips && typeof raw.payslips === 'object') {
    for (const [k, v] of Object.entries(raw.payslips)) {
      const n = int(v);
      if (/^\d{4}-\d{2}$/.test(k) && n !== null) s.payslips[k] = n;
    }
  }
  if (Array.isArray(raw.remits)) {
    for (const r of raw.remits) {
      const amount = int(r?.amount, 1);
      const rate = num(r?.rate, 0);
      if (!r || !isValidISO(r.date) || amount === null || rate === null) continue;
      const rem: Remit = { id: str(r.id, 40) || Math.random().toString(36).slice(2), date: r.date, amount, rate, receiver: str(r.receiver) };
      s.remits.push(rem);
    }
  }
  const st = raw.settings ?? {};
  s.settings = {
    lang: st.lang === 'en' ? 'en' : 'ne',
    large: st.large === true,
    familyRate: num(st.familyRate, 0),
  };
  return s;
}
