import { adToBs, BS_MONTHS_EN, BS_MONTHS_NE } from '../core/bs';
import { monthDates, parts, weekday, type ISODate, type MonthKey } from '../core/dates';
import { digits, formatNum } from '../core/format';
import { lang, t, type Key } from '../i18n';

export const wdName = (date: ISODate) => t(`wd${weekday(date)}` as Key);
export const wdShort = (date: ISODate) => t(`ws${weekday(date)}` as Key);
export const monthName = (m: number) => t(`m${m}` as Key);

/** "शनिबार, १२ डिसेम्बर" */
export function dayLabel(date: ISODate): string {
  const [, m, d] = parts(date);
  return `${wdName(date)}, ${digits(d, lang())} ${monthName(m)}`;
}

/** "१२ डिसेम्बर" */
export function shortDate(date: ISODate): string {
  const [, m, d] = parts(date);
  return `${digits(d, lang())} ${monthName(m)}`;
}

/** "डिसेम्बर २०२६" */
export function monthLabel(key: MonthKey): string {
  const [y, m] = key.split('-').map(Number);
  return `${monthName(m)} ${digits(y, lang())}`;
}

export const n = (x: number) => formatNum(x, lang());


const bsName = (m: number) => (lang() === 'ne' ? BS_MONTHS_NE : BS_MONTHS_EN)[m - 1];

/** "मंसिर २७" — the BS date shown beside every AD day. */
export function bsShort(date: ISODate): string {
  const b = adToBs(date);
  return `${bsName(b.m)} ${digits(b.d, lang())}`;
}

/** "मंसिर २७, २०८३" */
export function bsFull(date: ISODate): string {
  const b = adToBs(date);
  return `${bsName(b.m)} ${digits(b.d, lang())}, ${digits(b.y, lang())}`;
}

/** BS months an AD month spans: "मंसिर–पुस २०८३" or "चैत २०८२ – बैशाख २०८३". */
export function bsMonthSpan(key: MonthKey): string {
  const ds = monthDates(key);
  const a = adToBs(ds[0]);
  const b = adToBs(ds[ds.length - 1]);
  const L = lang();
  if (a.y === b.y) return `${bsName(a.m)}–${bsName(b.m)} ${digits(b.y, L)}`;
  return `${bsName(a.m)} ${digits(a.y, L)} – ${bsName(b.m)} ${digits(b.y, L)}`;
}
