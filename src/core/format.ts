// Shared number formatting: Devanagari digits, lakh/crore grouping, integer paisa.
// "paisa" here means 1/100 of whatever currency the user picked (fils, sen, halala…).

export type Lang = 'ne' | 'en';
export type Grouping = 'lakh' | 'intl';

const DEV = '०१२३४५६७८९';

export function toDevanagari(s: string): string {
  return s.replace(/[0-9]/g, (d) => DEV[Number(d)]);
}

export function fromDevanagari(s: string): string {
  return s.replace(/[०-९]/g, (d) => String(DEV.indexOf(d)));
}

/** Digits for display in the given language. */
export function digits(s: string | number, lang: Lang): string {
  const str = String(s);
  return lang === 'ne' ? toDevanagari(str) : str;
}

/** Group a string of ASCII digits: lakh → 1,23,45,678 ; intl → 12,345,678. */
export function groupDigits(int: string, grouping: Grouping = 'lakh'): string {
  if (int.length <= 3) return int;
  const last3 = int.slice(-3);
  let rest = int.slice(0, -3);
  const size = grouping === 'lakh' ? 2 : 3;
  const parts: string[] = [];
  while (rest.length > size) {
    parts.unshift(rest.slice(-size));
    rest = rest.slice(0, -size);
  }
  if (rest) parts.unshift(rest);
  return parts.join(',') + ',' + last3;
}

export interface MoneyOpts {
  lang?: Lang;
  grouping?: Grouping;
  /** Prefix such as "QAR" or "रु". Omitted when empty. */
  currency?: string;
  /** Show ".00" even for whole amounts. Default: only when there are paisa. */
  alwaysDecimals?: boolean;
}

/** Format integer paisa as money, e.g. 214000 → "QAR २,१४०". */
export function formatMoney(paisa: number, o: MoneyOpts = {}): string {
  const lang = o.lang ?? 'ne';
  if (!Number.isFinite(paisa)) return '—';
  const p = Math.round(paisa);
  const neg = p < 0;
  const abs = Math.abs(p);
  const whole = Math.floor(abs / 100);
  const frac = abs % 100;
  let s = groupDigits(String(whole), o.grouping ?? 'lakh');
  if (frac !== 0 || o.alwaysDecimals) s += '.' + String(frac).padStart(2, '0');
  s = digits(s, lang);
  const body = (neg ? '−' : '') + s;
  return o.currency ? `${o.currency} ${body}` : body;
}

/** Plain number (hours, multipliers): up to 2 decimals, trailing zeros trimmed. */
export function formatNum(n: number, lang: Lang = 'ne', grouping: Grouping = 'lakh'): string {
  if (!Number.isFinite(n)) return '—';
  const neg = n < 0;
  const fixed = Math.abs(n).toFixed(2).replace(/\.?0+$/, '');
  const [w, f] = fixed.split('.');
  const s = groupDigits(w, grouping) + (f ? '.' + f : '');
  return digits((neg ? '−' : '') + s, lang);
}

/** Parse what a person types (Devanagari or ASCII digits, commas, spaces). */
export function parseDecimal(input: string): number | null {
  const s = fromDevanagari(String(input ?? ''))
    .replace(/[,\s]/g, '')
    .replace(/।/g, '.');
  if (!/^\d+(\.\d+)?$|^\.\d+$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** "1,960.5" → 196050 paisa. Rounds half up to the nearest paisa. */
export function parseMoney(input: string): number | null {
  const n = parseDecimal(input);
  if (n === null) return null;
  return roundHalfUp(n * 100);
}

/** Round half away from zero, tolerant of binary float noise (1.005*100). */
export function roundHalfUp(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const a = Math.abs(x);
  return sign * Math.floor(a + 0.5 + 1e-9);
}

/** Integer division of non-negative-safe integers with half-up rounding. */
export function divRound(num: number, den: number): number {
  if (den === 0) throw new Error('divide by zero');
  const sign = Math.sign(num) * Math.sign(den);
  const n = Math.abs(num);
  const d = Math.abs(den);
  const q = Math.floor(n / d);
  const r = n - q * d;
  return sign * (r * 2 >= d ? q + 1 : q);
}

/** Fixed decimals, e.g. a rate shown to 4 places: 4.16666… → "4.1667". */
export function formatFixed(n: number, places: number, lang: Lang = 'ne', grouping: Grouping = 'lakh'): string {
  if (!Number.isFinite(n)) return '—';
  const neg = n < 0;
  const [w, f] = Math.abs(n).toFixed(places).split('.');
  return digits((neg ? '−' : '') + groupDigits(w, grouping) + (f ? '.' + f : ''), lang);
}
