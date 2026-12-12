import { useState } from 'preact/hooks';
import { isValidISO, monthOf, type ISODate, type MonthKey } from '../core/dates';
import { formatMoney, formatNum, parseDecimal, parseMoney } from '../core/format';
import type { State } from '../core/model';
import { addRemit, lastRate, receivers, remitsIn, removeRemit, toNpr, totalOf } from '../core/remit';
import { lang, t, type Key } from '../i18n';
import { Icon } from './icons';
import { bsShort, shortDate } from './labels';
import { MonthNav } from './MonthNav';

export function Remit({ state, update, today }: { state: State; update: (fn: (s: State) => State) => void; today: ISODate }) {
  const [month, setMonth] = useState<MonthKey>(monthOf(today));
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const cur = state.contract?.currency ?? '';
  const L = lang();
  const list = remitsIn(state, month).reverse();
  const tot = totalOf(list);
  const npr = (p: number) => formatMoney(p, { lang: L, currency: t('npr') });
  const fx = (p: number) => formatMoney(p, { lang: L, currency: cur });

  return (
    <div class="remit">
      <h1 class="page-title">{t('remitTitle')}</h1>
      {!cur ? <p class="hint first">{t('remitNeedsContract')}</p> : (
        <RemitForm state={state} today={today} currency={cur}
          onAdd={(r) => { update((s) => addRemit(s, r)); setMonth(monthOf(r.date)); }} />
      )}

      <section class="month">
        <MonthNav month={month} setMonth={setMonth} max={monthOf(today)} />
        {tot.count > 0
          ? <p class="strip">{t('remitMonthTotal', { n: tot.count, amt: fx(tot.amount), npr: npr(tot.npr) })}</p>
          : <p class="hint center">{t('remitNone')}</p>}
        <ul class="rows">
          {list.map((r) => (
            <li class="row remit-row">
              <div class="row-main">
                <span class="row-date"><b>{shortDate(r.date).split(' ')[0]}</b><small>{bsShort(r.date)}</small></span>
                <span class="row-body">
                  <span class="sum">{npr(toNpr(r.amount, r.rate))}</span>
                  <small class="bs">{fx(r.amount)} × {formatNum(r.rate, L)}{r.receiver ? ` · ${r.receiver}` : ''}</small>
                </span>
              </div>
              {confirmId === r.id ? (
                <span class="confirm">
                  <button class="danger" onClick={() => { update((s) => removeRemit(s, r.id)); setConfirmId(null); }}>{t('delete')}</button>
                  <button class="icon-btn" onClick={() => setConfirmId(null)} aria-label={t('cancel')}><Icon name="left" /></button>
                </span>
              ) : (
                <button class="icon-btn row-menu" onClick={() => setConfirmId(r.id)} aria-label={`${t('delete')} — ${shortDate(r.date)}`}><Icon name="trash" /></button>
              )}
            </li>
          ))}
        </ul>
      </section>
      <p class="note">{t('remitNote')}</p>
    </div>
  );
}

function RemitForm({ state, today, currency, onAdd }: {
  state: State; today: ISODate; currency: string;
  onAdd: (r: { date: ISODate; amount: number; rate: number; receiver: string }) => void;
}) {
  const prev = lastRate(state);
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(today);
  const [rate, setRate] = useState(prev ? String(prev) : '');
  const [receiver, setReceiver] = useState('');
  const [err, setErr] = useState<Key | null>(null);
  const [done, setDone] = useState(false);
  const a = parseMoney(amount);
  const r = parseDecimal(rate);
  const L = lang();

  const submit = (e: Event) => {
    e.preventDefault();
    if (a === null || a <= 0) { setErr('errAmount'); document.getElementById('rm-amount')?.focus(); return; }
    if (r === null || r <= 0) { setErr('errRate'); document.getElementById('rm-rate')?.focus(); return; }
    if (!isValidISO(date) || date > today) { setErr('errDate'); return; }
    onAdd({ date, amount: a, rate: r, receiver });
    setAmount(''); setReceiver(''); setErr(null); setDone(true);
    setTimeout(() => setDone(false), 2500);
  };

  return (
    <form class="card stack" onSubmit={submit} noValidate>
      <h2>{t('remitAdd')}</h2>
      <label class="field">
        <span>{t('remitAmount')}</span>
        <div class="money-input"><span aria-hidden="true">{currency}</span>
          <input id="rm-amount" inputMode="decimal" autocomplete="off" value={amount} onInput={(e) => setAmount((e.target as HTMLInputElement).value)} />
        </div>
      </label>
      <label class="field">
        <span>{t('remitRate', { cur: currency })}</span>
        <div class="money-input"><span aria-hidden="true">{t('npr')}</span>
          <input id="rm-rate" inputMode="decimal" autocomplete="off" value={rate} placeholder={t('remitRateHint')}
            onInput={(e) => setRate((e.target as HTMLInputElement).value)} />
        </div>
        <small>{t('remitRateHelp')}</small>
      </label>
      {a !== null && r !== null && a > 0 && <p class="calc"><Icon name="check" size={18} /> {t('remitPreview', { npr: formatMoney(toNpr(a, r), { lang: L, currency: t('npr') }) })}</p>}
      <label class="field">
        <span>{t('remitReceiver')}</span>
        <input value={receiver} list="receivers" autocomplete="off" maxLength={40} placeholder={t('remitReceiverHint')}
          onInput={(e) => setReceiver((e.target as HTMLInputElement).value)} />
        <datalist id="receivers">{receivers(state).map((x) => <option value={x} />)}</datalist>
      </label>
      <label class="field">
        <span>{t('remitDate')}</span>
        <input type="date" value={date} max={today} onInput={(e) => setDate((e.target as HTMLInputElement).value)} />
      </label>
      {err && <p class="err" role="alert">{t(err)}</p>}
      <button class="primary wide" type="submit"><Icon name="remit" /> {t('remitSave')}</button>
      <p class="saved" role="status" aria-live="polite">{done && <><Icon name="check" size={18} /> {t('saved')}</>}</p>
    </form>
  );
}
