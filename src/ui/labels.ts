import { parts, weekday, type ISODate, type MonthKey } from '../core/dates';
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
