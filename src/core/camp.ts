// "आजको ओटी" for the gang: one worker shares a day as a plain link (#d-<code>), others tap it
// and confirm. No camera in the app; the phone's own camera reads the QR of the same link.
import { isValidISO, iso, parts, type ISODate } from './dates';
import { DAY_KINDS, type DayLog, type State } from './model';

const EPOCH = Date.UTC(2020, 0, 1);
const DAY = 86_400_000;

export function encodeDay(d: DayLog): string {
  const [y, m, dd] = parts(d.date);
  const days = Math.round((Date.UTC(y, m - 1, dd) - EPOCH) / DAY);
  if (days < 0) throw new Error('date before 2020');
  const h2 = Math.min(48, Math.round(d.hours * 2));
  const o2 = Math.min(48, Math.round(d.ot * 2));
  const n = ((days * 49 + h2) * 49 + o2) * 5 + DAY_KINDS.indexOf(d.kind);
  return n.toString(36) + (n % 31).toString(36);
}

export function decodeDay(code: string): DayLog | null {
  if (!/^[0-9a-z]{2,12}$/.test(code)) return null;
  const n = parseInt(code.slice(0, -1), 36);
  if (!Number.isSafeInteger(n) || (n % 31).toString(36) !== code.slice(-1)) return null;
  const k = n % 5;
  const o2 = Math.floor(n / 5) % 49;
  const h2 = Math.floor(n / 5 / 49) % 49;
  const days = Math.floor(n / 5 / 49 / 49);
  const dt = new Date(EPOCH + days * DAY);
  const date = iso(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
  if (!isValidISO(date)) return null;
  return { date, kind: DAY_KINDS[k], hours: h2 / 2, ot: o2 / 2 };
}

export const hashFor = (d: DayLog) => `d-${encodeDay(d)}`;

/** Reads "#d-xxxx" (or "d-xxxx"); anything else is ignored. */
export function parseHash(hash: string): DayLog | null {
  const m = /^#?d-([0-9a-z]+)$/.exec(hash.trim());
  return m ? decodeDay(m[1]) : null;
}

export type Incoming = 'new' | 'same' | 'different' | 'future';

export function compareIncoming(s: State, d: DayLog, today: ISODate): Incoming {
  if (d.date > today) return 'future';
  const cur = s.days[d.date];
  if (!cur) return 'new';
  return cur.kind === d.kind && cur.hours === d.hours && cur.ot === d.ot ? 'same' : 'different';
}

export function applyIncoming(s: State, d: DayLog): State {
  return { ...s, days: { ...s.days, [d.date]: { ...d } } };
}
