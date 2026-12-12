import { useState } from 'preact/hooks';
import { monthOf, type ISODate, type MonthKey } from '../core/dates';
import { formatMoney, formatNum, parseMoney } from '../core/format';
import { monthCounts } from '../core/log';
import type { State } from '../core/model';
import { difference, expectedPay, type Bucket } from '../core/pay';
import { monthDates } from '../core/dates';
import { lang, t, type Key } from '../i18n';
import { ContractForm } from './ContractForm';
import { Icon } from './icons';
import { MonthNav } from './MonthNav';
import { ShareCards } from './ShareCards';
import { n } from './labels';

export function Pay({ state, update, today }: {
  state: State; update: (fn: (s: State) => State) => void; today: ISODate;
}) {
  const [month, setMonth] = useState<MonthKey>(monthOf(today));
  const [editing, setEditing] = useState(false);
  const c = state.contract;
  const L = lang();

  if (!c || editing) {
    return (
      <div class="pay">
        <h1 class="page-title">{t('payTitle')}</h1>
        {!c && <p class="hint first">{t('noContract')}</p>}
        <ContractForm contract={c} onCancel={c ? () => setEditing(false) : undefined}
          onSave={(nc) => { update((s) => ({ ...s, contract: nc })); setEditing(false); window.scrollTo(0, 0); }} />
      </div>
    );
  }

  const r = expectedPay(state, month)!;
  const money = (p: number) => formatMoney(p, { lang: L, currency: c.currency });
  const rateStr = r.hourlyRate !== null ? formatMoney(Math.round(r.hourlyRate), { lang: L, alwaysDecimals: true }) : '—';
  const received = state.payslips[month];
  const diff = received !== undefined ? difference(r.total, received) : null;
  const counts = monthCounts(state, monthDates(month));
  const running = month === monthOf(today);

  const setSlip = (v: string) => {
    const p = parseMoney(v);
    update((s) => {
      const payslips = { ...s.payslips };
      if (p === null) delete payslips[month]; else payslips[month] = p;
      return { ...s, payslips };
    });
  };

  return (
    <div class="pay">
      <h1 class="page-title">{t('payTitle')}</h1>
      <MonthNav month={month} setMonth={setMonth} max={monthOf(today)} />
      <p class="strip">{t('monthStrip', { days: counts.dutyDays, ot: n(counts.ot) })}</p>
      {running && <p class="hint center">{t('monthNotOver')}</p>}

      <section class="ledger" aria-label={t('payTitle')}>
        <div class="big-line">
          <span>{t('shouldBe')}</span>
          <strong data-testid="expected">{money(r.total)}</strong>
        </div>
        <label class="field slip">
          <span>{t('payslipField')}</span>
          <div class="money-input">
            <span aria-hidden="true">{c.currency}</span>
            <input key={month} inputMode="decimal" autocomplete="off" data-testid="payslip"
              defaultValue={received !== undefined ? (received / 100).toString() : ''}
              onChange={(e) => setSlip((e.target as HTMLInputElement).value)} />
          </div>
          <small>{t('payslipHint')}</small>
        </label>
        {diff !== null && (
          <div class={'big-line diff ' + (diff < 0 ? 'short' : diff > 0 ? 'over' : 'even')} role="status">
            <span>{t('diff')}</span>
            <strong>{diff === 0 ? t('diffZero') : t(diff < 0 ? 'diffShort' : 'diffOver', { amt: money(Math.abs(diff)) })}</strong>
          </div>
        )}
      </section>

      <section class="card breakdown">
        <h2>{t('howWorked')}</h2>
        <dl>
          <div><dt>{t('lineBasic')}</dt><dd>{money(r.basic)}</dd></div>
          {r.allowance > 0 && <div><dt>{t('lineAllowance')}</dt><dd>{money(r.allowance)}</dd></div>}
          {r.lines.filter((l) => l.hours > 0).map((l) => (
            <div class={l.amount === null ? 'missing' : ''}>
              <dt>{t(('line_' + l.bucket) as Key)}
                <small>{t('lineFormula', { h: n(l.hours), rate: rateStr, mult: l.mult === null ? '?' : formatNum(l.mult, L) })}</small>
              </dt>
              <dd>{l.amount === null ? '—' : money(l.amount)}</dd>
            </div>
          ))}
          <div class="total"><dt>{t('shouldBe')}</dt><dd>{money(r.total)}</dd></div>
        </dl>
        {r.missing.map((m) => (
          <p class="warn-inline" role="note">
            {m === 'rate' ? t('missingRate') : t('missingMult', { what: t(MULT_LABEL[m as keyof typeof MULT_LABEL]) })}
          </p>
        ))}
        {r.incomplete && <button class="secondary wide" onClick={() => setEditing(true)}><Icon name="edit" /> {t('fillContract')}</button>}
      </section>

      <ShareCards state={state} update={update} month={month} today={today} />

      <p class="note">{t('payNote')}</p>

      <section class="card contract-sum">
        <h2>{t('contractTitle')}</h2>
        <p>{t('contractSummary', { basic: money(c.basic), rate: rateStr })}</p>
        <button class="secondary wide" onClick={() => setEditing(true)}><Icon name="edit" /> {t('editContract')}</button>
      </section>
    </div>
  );
}

const MULT_LABEL: Record<'multNormal' | 'multRest' | 'multHoliday', Key> = {
  multNormal: 'multNormal', multRest: 'multRest', multHoliday: 'multHoliday',
};
export type { Bucket };
