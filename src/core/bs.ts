// Bikram Sambat ↔ AD using nepali-date-converter (pinned in package.json).
import NepaliDate from 'nepali-date-converter';
import { iso, parts, type ISODate } from './dates';

export interface BS { y: number; m: number; d: number } // m is 1-12 (Baisakh = 1)

export function adToBs(date: ISODate): BS {
  const [y, m, d] = parts(date);
  // Local noon avoids any daylight-saving edge on the conversion.
  const nd = new NepaliDate(new Date(y, m - 1, d, 12));
  const b = nd.getBS();
  return { y: b.year, m: b.month + 1, d: b.date };
}

export function bsToAd(b: BS): ISODate {
  const nd = new NepaliDate(b.y, b.m - 1, b.d);
  const a = nd.getAD();
  return iso(a.year, a.month + 1, a.date);
}

export const BS_MONTHS_NE = ['बैशाख', 'जेठ', 'असार', 'साउन', 'भदौ', 'असोज', 'कात्तिक', 'मंसिर', 'पुस', 'माघ', 'फागुन', 'चैत'];
export const BS_MONTHS_EN = ['Baisakh', 'Jestha', 'Asar', 'Shrawan', 'Bhadau', 'Asoj', 'Kartik', 'Mangsir', 'Poush', 'Magh', 'Fagun', 'Chait'];
