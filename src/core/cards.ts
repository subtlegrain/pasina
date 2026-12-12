// Month-end cards as plain data, shared by the canvas renderer and the text share.
import { t, type Key } from '../i18n';
import { adToBs, BS_MONTHS_EN, BS_MONTHS_NE } from './bs';
import { monthDates, parts, weekday, type ISODate, type MonthKey } from './dates';
import { digits, formatMoney, formatNum, type Lang } from './format';
import { getDay, isLogged, monthCounts } from './log';
import type { State } from './model';
import { difference, expectedPay } from './pay';
import { remitsIn, toNpr, totalOf } from './remit';

export interface Stat { label: string; value: string; tone?: 'short' | 'over' | 'even' }

export interface SupervisorCard {
  kind: 'supervisor';
  title: string;
  month: string;
  stats: Stat[];
  basis: string[];
  head: string[];
  rows: { cells: string[]; kind: string }[];
  total: string[];
  footer: string;
}

export interface FamilyCard {
  kind: 'family';
  title: string;
  month: string;
  stats: Stat[];
  lines: string[];
  sent: string[];
  footer: string;
}

const money = (p: number, cur: string, L: Lang) => formatMoney(p, { lang: L, currency: cur, grouping: L === 'en' ? 'intl' : 'lakh' });
const num = (x: number, L: Lang) => formatNum(x, L, L === 'en' ? 'intl' : 'lakh');

export function monthTitle(month: MonthKey, L: Lang): string {
  const [y, m] = month.split('-').map(Number);
  return `${t(`m${m}` as Key, {}, L)} ${digits(y, L)}`;
}

export function bsSpan(month: MonthKey, L: Lang): string {
  const ds = monthDates(month);
  const a = adToBs(ds[0]);
  const b = adToBs(ds[ds.length - 1]);
  const nm = (m: number) => (L === 'ne' ? BS_MONTHS_NE : BS_MONTHS_EN)[m - 1];
  return a.y === b.y ? `${nm(a.m)}–${nm(b.m)} ${digits(b.y, L)}` : `${nm(a.m)} ${digits(a.y, L)} – ${nm(b.m)} ${digits(b.y, L)}`;
}

export function supervisorCard(s: State, month: MonthKey, upto: ISODate, L: Lang): SupervisorCard | null {
  const c = s.contract;
  const r = expectedPay(s, month);
  if (!c || !r) return null;
  const tr = (k: Key, v: Record<string, string | number> = {}) => t(k, v, L);
  const received = s.payslips[month];
  const stats: Stat[] = [{ label: tr('shouldBe'), value: money(r.total, c.currency, L) }];
  if (received !== undefined) {
    const d = difference(r.total, received);
    stats.push({ label: tr('cardPayslip'), value: money(received, c.currency, L) });
    stats.push({
      label: tr('diff'),
      value: d === 0 ? tr('diffZero') : tr(d < 0 ? 'diffShort' : 'diffOver', { amt: money(Math.abs(d), c.currency, L) }),
      tone: d < 0 ? 'short' : d > 0 ? 'over' : 'even',
    });
  } else {
    stats.push({ label: tr('cardPayslip'), value: tr('cardNoSlip') });
  }
  const m = (x: number | null) => (x === null ? '?' : num(x, L));
  const basis = [
    tr('cardBasisRate', {
      rate: r.hourlyRate === null ? '?' : formatMoney(Math.round(r.hourlyRate), { lang: L, currency: c.currency, alwaysDecimals: true }),
      basic: money(c.basic, c.currency, L),
    }),
    tr('cardBasisMult', { n: m(c.multNormal), r: m(c.multRest), h: m(c.multHoliday) }),
  ];
  if (r.incomplete) basis.push(tr('cardIncomplete'));

  const rows: SupervisorCard['rows'] = [];
  let hours = 0, ot = 0;
  for (const date of monthDates(month)) {
    if (date > upto) break;
    const d = getDay(s, date);
    const logged = isLogged(s, date);
    const [, , dd] = parts(date);
    hours += d.hours; ot += d.ot;
    rows.push({
      kind: logged ? d.kind : 'none',
      cells: [
        `${digits(String(dd).padStart(2, '0'), L)} ${t(`ws${weekday(date)}` as Key, {}, L)}`,
        logged || d.kind !== 'work' ? t(`kind_${d.kind}` as Key, {}, L) : '—',
        d.hours ? num(d.hours, L) : '',
        d.ot ? num(d.ot, L) : '',
      ],
    });
  }
  return {
    kind: 'supervisor',
    title: tr('cardSupTitle'),
    month: `${monthTitle(month, L)} · ${bsSpan(month, L)}`,
    stats,
    basis,
    head: [tr('cardColDate'), tr('cardColType'), tr('cardColDuty'), tr('cardColOT')],
    rows,
    total: [tr('cardTotal'), '', num(hours, L), num(ot, L)],
    footer: tr('cardFooter'),
  };
}

export function familyCard(s: State, month: MonthKey, rate: number | null, L: Lang): FamilyCard | null {
  const c = s.contract;
  const r = expectedPay(s, month);
  if (!c || !r) return null;
  const tr = (k: Key, v: Record<string, string | number> = {}) => t(k, v, L);
  const npr = (p: number) => formatMoney(p, { lang: L, currency: tr('npr'), grouping: 'lakh' });
  const received = s.payslips[month];
  const base = received ?? r.total;
  const stats: Stat[] = [{ label: received !== undefined ? tr('famEarned') : tr('shouldBe'), value: money(base, c.currency, L) }];
  if (rate) stats.push({ label: tr('famInNpr'), value: '≈ ' + npr(toNpr(base, rate)) });
  const counts = monthCounts(s, monthDates(month));
  const lines = [
    rate ? tr('famRate', { cur: c.currency, rate: num(rate, L) }) : tr('famNoRate'),
    tr('famWork', { days: counts.dutyDays, ot: num(counts.ot, L) }),
  ];
  const list = remitsIn(s, month);
  const sent: string[] = [];
  if (list.length) {
    const tot = totalOf(list);
    sent.push(tr('famSent', { npr: npr(tot.npr) }));
    for (const x of list) {
      const [, mm, dd] = parts(x.date);
      sent.push(`${digits(dd, L)} ${t(`m${mm}` as Key, {}, L)}${x.receiver ? ' · ' + x.receiver : ''} — ${npr(toNpr(x.amount, x.rate))}`);
    }
  }
  return {
    kind: 'family',
    title: tr('famTitle', { month: monthTitle(month, L) }),
    month: bsSpan(month, L),
    stats,
    lines,
    sent,
    footer: tr('famFooter'),
  };
}

/** Plain text that reads well in Viber/WhatsApp. */
export function cardText(card: SupervisorCard | FamilyCard): string {
  const out: string[] = [`*${card.title}*`, card.month, ''];
  for (const st of card.stats) out.push(`${st.label}: ${st.value}`);
  out.push('');
  if (card.kind === 'supervisor') {
    out.push(...card.basis, '');
    out.push(card.head.join(' | '));
    for (const r of card.rows) {
      const [d, k, h, o] = r.cells;
      out.push([d, k, h || '-', o || '-'].join(' | '));
    }
    out.push(card.total.filter(Boolean).join(' | '));
  } else {
    out.push(...card.lines);
    if (card.sent.length) out.push('', ...card.sent);
  }
  out.push('', card.footer);
  return out.join('\n');
}
