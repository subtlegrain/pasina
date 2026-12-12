import { monthOf, type ISODate, type MonthKey } from './dates';
import type { Remit, State } from './model';

/** amount (paisa of the foreign currency) × typed rate → NPR paisa, half up. Rate kept to 4 decimals. */
export function toNpr(amountPaisa: number, rate: number): number {
  const r = BigInt(Math.round(rate * 10000));
  const num = BigInt(amountPaisa) * r;
  const q = num / 10000n;
  const rem = num % 10000n;
  return Number(rem * 2n >= 10000n ? q + 1n : q);
}

export function addRemit(s: State, r: Omit<Remit, 'id'>, id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6)): State {
  return { ...s, remits: [...s.remits, { ...r, receiver: r.receiver.trim(), id }] };
}

export function removeRemit(s: State, id: string): State {
  return { ...s, remits: s.remits.filter((r) => r.id !== id) };
}

export function remitsIn(s: State, month: MonthKey): Remit[] {
  return s.remits.filter((r) => monthOf(r.date) === month).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

export interface RemitTotal { amount: number; npr: number; count: number }

export function totalOf(list: Remit[]): RemitTotal {
  return list.reduce((t, r) => ({ amount: t.amount + r.amount, npr: t.npr + toNpr(r.amount, r.rate), count: t.count + 1 }), { amount: 0, npr: 0, count: 0 });
}

/** The most recent rate he typed, to prefill the next entry. Never a shipped rate. */
export function lastRate(s: State, before?: ISODate): number | null {
  const list = s.remits.filter((r) => !before || r.date <= before).sort((a, b) => (a.date < b.date ? 1 : -1));
  return list[0]?.rate ?? null;
}

export function receivers(s: State): string[] {
  return [...new Set(s.remits.map((r) => r.receiver).filter(Boolean))];
}
