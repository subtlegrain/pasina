import { useState } from 'preact/hooks';
import { monthOf, type ISODate, type MonthKey } from '../core/dates';
import { formatMoney, parseMoney } from '../core/format';
import { monthCounts } from '../core/log';
import { emptySlip, type Payslip, type State } from '../core/model';
import { checkSlip, expectedPay, type Bucket } from '../core/pay';
import { monthDates } from '../core/dates';
import { lang, t, type Key } from '../i18n';
import { lineFormula, rateValue } from '../core/cards';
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
  const [showNet, setShowNet] = useState(false);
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
  const rateStr = rateValue(r.hourlyRate, c.currency, L);
  const slip = state.payslips[month] ?? emptySlip();
  const chk = checkSlip(r.total, state.payslips[month]);
  const counts = monthCounts(state, monthDates(month));
  const running = month === monthOf(today);
  const netOpen = showNet || slip.net !== null || chk.deductions > 0;

  const setField = (k: keyof Payslip, v: string) => {
    const p = parseMoney(v);
    update((s) => {
      const cur: Payslip = { ...(s.payslips[month] ?? emptySlip()) };
      if (k === 'gross' || k === 'net') cur[k] = p; else cur[k] = p ?? 0;
      const payslips = { ...s.payslips };
      const empty = cur.gross === null && cur.net === null && !cur.food && !cur.advance && !cur.other;
      if (empty) delete payslips[month]; else payslips[month] = cur;
      return { ...s, payslips };
    });
  };
  const moneyField = (k: keyof Payslip, label: Key, hint?: Key) => (
    <label class="field slip">
      <span>{t(label)}</span>
      <div class="money-input">
        <span aria-hidden="true">{c.currency}</span>
        <input key={month + k} inputMode="decimal" autocomplete="off" data-testid={'slip-' + k}
          defaultValue={slip[k] ? (Number(slip[k]) / 100).toString() : ''}
          onChange={(e) => setField(k, (e.target as HTMLInputElement).value)} />
      </div>
      {hint && <small>{t(hint)}</small>}
    </label>
  );
  const diffLine = (d: number, testid: string) => (
    <div class={'big-line diff ' + (d < 0 ? 'short' : d > 0 ? 'over' : 'even')} role="status" data-testid={testid}>
      <span>{t('diff')}</span>
      <strong>{d === 0 ? t('diffZero') : t(d < 0 ? 'diffShort' : 'diffOver', { amt: money(Math.abs(d)) })}</strong>
    </div>
  );

  return (
    <div class="pay">
      <h1 class="page-title">{t('payTitle')}</h1>
      <MonthNav month={month} setMonth={setMonth} max={monthOf(today)} />
      <p class="strip">{t('monthStrip', { days: counts.dutyDays, ot: n(counts.ot) })}</p>
      {running && <p class="hint center">{t('monthNotOver')}</p>}
      {counts.off + counts.sick > 0 && <p class="warn-inline" role="note">{t('absentWarn', { off: counts.off, sick: counts.sick })}</p>}

      <section class="ledger" aria-label={t('payTitle')}>
        <div class="big-line">
          <span>{t('shouldBe')}</span>
          <strong data-testid="expected">{money(r.total)}</strong>
        </div>
        {moneyField('gross', 'payslipField', 'payslipHint')}
        {chk.grossDiff !== null && diffLine(chk.grossDiff, 'diff')}

        <button class="link" type="button" aria-expanded={netOpen} onClick={() => setShowNet(!netOpen)}>
          {t('netToggle')}
        </button>
        {netOpen && (
          <div class="stack net-box">
            {moneyField('food', 'dedFood')}
            {moneyField('advance', 'dedAdvance')}
            {moneyField('other', 'dedOther')}
            <div class="big-line"><span>{t('netExpected')}</span><strong>{money(chk.netExpected)}</strong></div>
            {moneyField('net', 'netField')}
            {chk.netDiff !== null && diffLine(chk.netDiff, 'net-diff')}
          </div>
        )}
        {(chk.grossDiff !== null || chk.netDiff !== null) && <p class="caution">{t('diffCaution')}</p>}
      </section>

      <section class="card breakdown">
        <h2>{t('howWorked')}</h2>
        <dl>
          <div><dt>{t('lineBasic')}</dt><dd>{money(r.basic)}</dd></div>
          {r.allowance > 0 && <div><dt>{t('lineAllowance')}</dt><dd>{money(r.allowance)}</dd></div>}
          {r.lines.filter((l) => l.hours > 0).map((l) => (
            <div class={l.amount === null ? 'missing' : ''}>
              <dt>{t(('line_' + l.bucket) as Key)}
                <small>{lineFormula(c, l.hours, l.mult, L)}</small>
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
