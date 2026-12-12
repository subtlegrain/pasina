import type { ISODate, MonthKey } from './dates';
import type { Lang } from './format';

/** work = normal duty day, rest = weekly off day, holiday = public holiday,
 *  off = leave / not working, sick = sick day. */
export type DayKind = 'work' | 'rest' | 'holiday' | 'off' | 'sick';
export const DAY_KINDS: DayKind[] = ['work', 'rest', 'holiday', 'off', 'sick'];

export interface DayLog {
  date: ISODate;
  kind: DayKind;
  /** regular shift hours worked */
  hours: number;
  /** overtime hours on top of the shift */
  ot: number;
}

export type RateBasis = 'monthly' | 'hourly';

/** Everything comes from the worker's own contract. Nothing is pre-filled. */
export interface Contract {
  currency: string;
  /** monthly basic, in paisa */
  basic: number;
  /** fixed monthly allowances written in the contract (food etc.), in paisa */
  allowance: number;
  basis: RateBasis;
  /** monthly basis: basic ÷ this many hours = hourly rate */
  divisorHours: number | null;
  /** hourly basis: rate per hour in paisa */
  hourlyRate: number | null;
  /** OT multipliers; null = not filled in yet */
  multNormal: number | null;
  multRest: number | null;
  multHoliday: number | null;
  /** usual shift length in hours */
  shiftHours: number;
  /** weekly off day, 0 = Sunday … 6 = Saturday; null = not set */
  restWeekday: number | null;
}

export interface Remit {
  id: string;
  date: ISODate;
  /** amount sent, in paisa of the contract currency */
  amount: number;
  /** NPR per 1 unit of currency, as the user typed it */
  rate: number;
  receiver: string;
}

export interface Settings {
  lang: Lang;
  large: boolean;
  /** last rate typed on the family card, NPR per unit */
  familyRate: number | null;
}

export interface State {
  v: 1;
  days: Record<ISODate, DayLog>;
  contract: Contract | null;
  /** amount on the payslip per month, paisa */
  payslips: Record<MonthKey, number>;
  remits: Remit[];
  settings: Settings;
}

export function emptyState(): State {
  return {
    v: 1,
    days: {},
    contract: null,
    payslips: {},
    remits: [],
    settings: { lang: 'ne', large: false, familyRate: null },
  };
}
