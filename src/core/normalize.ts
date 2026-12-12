import { isValidISO } from './dates';
import { DAY_KINDS, emptySlip, emptyState, type Contract, type DayLog, type Payslip, type Remit, type State } from './model';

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
    for (const [k, v] of Object.entries<any>(raw.payslips)) {
      if (!/^\d{4}-\d{2}$/.test(k)) continue;
      // older backups kept a single number (the gross)
      const slip: Payslip = typeof v === 'number'
        ? { ...emptySlip(), gross: int(v) }
        : { gross: int(v?.gross), net: int(v?.net), food: int(v?.food) ?? 0, advance: int(v?.advance) ?? 0, other: int(v?.other) ?? 0 };
      if (slip.gross !== null || slip.net !== null || slip.food || slip.advance || slip.other) s.payslips[k] = slip;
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
    name: str(st.name, 40),
    empId: str(st.empId, 20),
    pinHash: /^[0-9a-f]{64}$/.test(st.pinHash) && /^[0-9a-f]{16,64}$/.test(st.pinSalt) ? st.pinHash : null,
    pinSalt: /^[0-9a-f]{64}$/.test(st.pinHash) && /^[0-9a-f]{16,64}$/.test(st.pinSalt) ? st.pinSalt : null,
  };
  return s;
}
