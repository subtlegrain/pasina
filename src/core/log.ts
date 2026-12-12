import { weekday, type ISODate } from './dates';
import type { DayKind, DayLog, State } from './model';

export const DEFAULT_SHIFT = 8;

export function shiftHours(s: State): number {
  return s.contract?.shiftHours || DEFAULT_SHIFT;
}

export function defaultKind(s: State, date: ISODate): DayKind {
  const rw = s.contract?.restWeekday;
  return rw !== null && rw !== undefined && weekday(date) === rw ? 'rest' : 'work';
}

export function getDay(s: State, date: ISODate): DayLog {
  return s.days[date] ?? { date, kind: defaultKind(s, date), hours: 0, ot: 0 };
}

export function isLogged(s: State, date: ISODate): boolean {
  return !!s.days[date];
}

function put(s: State, d: DayLog): State {
  const days = { ...s.days };
  const untouched = d.hours === 0 && d.ot === 0 && d.kind === defaultKind(s, d.date);
  if (untouched) delete days[d.date];
  else days[d.date] = d;
  return { ...s, days };
}

const canWork = (k: DayKind) => k === 'work' || k === 'rest' || k === 'holiday';

/** Tap the shift chip: sets the shift; tapping the same value again clears it —
 *  but never when OT is logged. Wiping a day with OT takes the ⋯ menu. */
export function tapShift(s: State, date: ISODate, hours = shiftHours(s)): State {
  const d = getDay(s, date);
  const kind = canWork(d.kind) ? d.kind : defaultKind(s, date);
  const same = d.hours === hours && canWork(d.kind);
  if (same && d.ot > 0) return s;
  return put(s, { ...d, kind, hours: same ? 0 : hours });
}

/** ⋯ menu: wipe the day completely. */
export function clearDay(s: State, date: ISODate): State {
  const days = { ...s.days };
  delete days[date];
  return { ...s, days };
}

/** Tap an OT chip. OT implies the shift was worked, so the shift is filled in too. */
export function tapOT(s: State, date: ISODate, ot: number): State {
  const d = getDay(s, date);
  const kind = canWork(d.kind) ? d.kind : defaultKind(s, date);
  if (d.ot === ot && canWork(d.kind)) return put(s, { ...d, ot: 0 });
  const hours = d.hours || shiftHours(s);
  return put(s, { ...d, kind, hours, ot });
}

export function setOT(s: State, date: ISODate, ot: number): State {
  const d = getDay(s, date);
  const clean = Math.max(0, Math.min(16, Math.round(ot * 2) / 2));
  const kind = canWork(d.kind) ? d.kind : defaultKind(s, date);
  return put(s, { ...d, kind, hours: clean > 0 ? d.hours || shiftHours(s) : d.hours, ot: clean });
}

/** Long-press menu. Off and sick days clear the hours. */
export function setKind(s: State, date: ISODate, kind: DayKind): State {
  const d = getDay(s, date);
  if (!canWork(kind)) return put(s, { date, kind, hours: 0, ot: 0 });
  return put(s, { ...d, kind });
}

export interface MonthCounts {
  dutyDays: number;
  hours: number;
  ot: number;
  restWorked: number;
  holidayWorked: number;
  off: number;
  sick: number;
}

export function monthCounts(s: State, dates: ISODate[]): MonthCounts {
  const c: MonthCounts = { dutyDays: 0, hours: 0, ot: 0, restWorked: 0, holidayWorked: 0, off: 0, sick: 0 };
  for (const date of dates) {
    const d = s.days[date];
    if (!d) continue;
    const worked = d.hours + d.ot > 0;
    if (worked) c.dutyDays++;
    c.hours += d.hours;
    c.ot += d.ot;
    if (d.kind === 'rest' && worked) c.restWorked++;
    if (d.kind === 'holiday' && worked) c.holidayWorked++;
    if (d.kind === 'off') c.off++;
    if (d.kind === 'sick') c.sick++;
  }
  return c;
}
