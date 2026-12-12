import { useState } from 'preact/hooks';
import { CURRENCIES, cleanCode, isKnown } from '../core/currencies';
import { formatMoney, formatNum, parseDecimal, parseMoney } from '../core/format';
import type { Contract } from '../core/model';
import { hourlyRate } from '../core/pay';
import { lang, t, type Key } from '../i18n';
import { Icon } from './icons';

type F = Record<'currency' | 'custom' | 'basic' | 'allowance' | 'divisor' | 'hourly' | 'shift' | 'rest' | 'mN' | 'mR' | 'mH', string>;

const show = (n: number | null | undefined) => (n === null || n === undefined ? '' : formatNum(n, 'en', 'intl').replace(/,/g, ''));
const showMoney = (p: number | null | undefined) => (p ? (p / 100).toFixed(2).replace(/\.00$/, '') : '');

function toForm(c: Contract | null): F {
  return {
    currency: c ? (isKnown(c.currency) ? c.currency : 'other') : '',
    custom: c && !isKnown(c.currency) ? c.currency : '',
    basic: showMoney(c?.basic),
    allowance: showMoney(c?.allowance),
    divisor: show(c?.divisorHours),
    hourly: showMoney(c?.hourlyRate),
    shift: show(c?.shiftHours ?? 8),
    rest: c?.restWeekday === null || c?.restWeekday === undefined ? '' : String(c.restWeekday),
    mN: show(c?.multNormal), mR: show(c?.multRest), mH: show(c?.multHoliday),
  };
}

export function ContractForm({ contract, onSave, onCancel }: {
  contract: Contract | null; onSave: (c: Contract) => void; onCancel?: () => void;
}) {
  const [f, setF] = useState<F>(() => toForm(contract));
  const [basis, setBasis] = useState<Contract['basis']>(contract?.basis ?? 'monthly');
  const [errors, setErrors] = useState<Partial<Record<keyof F, Key>>>({});
  const set = (k: keyof F) => (e: Event) => setF({ ...f, [k]: (e.target as HTMLInputElement).value });

  const currency = f.currency === 'other' ? cleanCode(f.custom) : f.currency;
  const basic = parseMoney(f.basic);
  const draft: Contract | null = currency && basic !== null ? {
    currency, basic, allowance: parseMoney(f.allowance) ?? 0, basis,
    divisorHours: parseDecimal(f.divisor), hourlyRate: parseMoney(f.hourly),
    multNormal: parseDecimal(f.mN), multRest: parseDecimal(f.mR), multHoliday: parseDecimal(f.mH),
    shiftHours: parseDecimal(f.shift) ?? 8, restWeekday: f.rest === '' ? null : Number(f.rest),
  } : null;
  const rate = draft ? hourlyRate(draft) : null;

  const submit = (e: Event) => {
    e.preventDefault();
    const err: Partial<Record<keyof F, Key>> = {};
    if (!currency) err[f.currency === 'other' ? 'custom' : 'currency'] = 'errRequired';
    if (f.basic.trim() === '') err.basic = 'errRequired';
    else if (basic === null) err.basic = 'errNumber';
    const num = (k: keyof F, v: number | null) => { if (f[k].trim() !== '' && v === null) err[k] = 'errNumber'; };
    num('allowance', parseMoney(f.allowance));
    num('divisor', parseDecimal(f.divisor));
    num('hourly', parseMoney(f.hourly));
    num('mN', parseDecimal(f.mN)); num('mR', parseDecimal(f.mR)); num('mH', parseDecimal(f.mH));
    const sh = parseDecimal(f.shift);
    if (sh === null || sh < 1 || sh > 16) err.shift = 'errShift';
    for (const k of ['mN', 'mR', 'mH'] as const) { const v = parseDecimal(f[k]); if (v !== null && v > 10) err[k] = 'errMult'; }
    setErrors(err);
    const firstBad = Object.keys(err)[0];
    if (firstBad) { document.getElementById('cf-' + firstBad)?.focus(); return; }
    if (draft) onSave(draft);
  };

  const field = (k: keyof F, label: Key, opts: { hint?: Key; placeholder?: string; mode?: 'decimal' | 'numeric' | 'text' } = {}) => (
    <label class="field">
      <span>{t(label)}</span>
      <input id={'cf-' + k} value={f[k]} onInput={set(k)} inputMode={opts.mode ?? 'decimal'} autocomplete="off"
        placeholder={opts.placeholder} aria-invalid={!!errors[k]} aria-describedby={errors[k] ? 'e-' + k : undefined} />
      {opts.hint && <small>{t(opts.hint)}</small>}
      {errors[k] && <small class="err" id={'e-' + k}>{t(errors[k]!)}</small>}
    </label>
  );

  return (
    <form class="card stack contract" onSubmit={submit} noValidate>
      <h2>{t('contractTitle')}</h2>
      <p class="hint" style="margin:0">{t('contractIntro')}</p>

      <label class="field">
        <span>{t('currency')}</span>
        <select id="cf-currency" value={f.currency} onChange={set('currency')} aria-invalid={!!errors.currency}>
          <option value="" disabled>{t('pick')}</option>
          {CURRENCIES.map((c) => <option value={c}>{c} — {t(('cur_' + c) as Key)}</option>)}
          <option value="other">{t('currencyOther')}</option>
        </select>
        {errors.currency && <small class="err">{t(errors.currency)}</small>}
      </label>
      {f.currency === 'other' && field('custom', 'currencyCode', { mode: 'text' })}

      {field('basic', 'basic')}
      {field('allowance', 'allowance', { hint: 'allowanceHint' })}

      <fieldset class="field">
        <legend>{t('rateBasis')}</legend>
        <div class="seg">
          <button type="button" class={basis === 'monthly' ? 'on' : ''} aria-pressed={basis === 'monthly'} onClick={() => setBasis('monthly')}>{t('basisMonthly')}</button>
          <button type="button" class={basis === 'hourly' ? 'on' : ''} aria-pressed={basis === 'hourly'} onClick={() => setBasis('hourly')}>{t('basisHourly')}</button>
        </div>
      </fieldset>
      {basis === 'monthly'
        ? field('divisor', 'divisor', { hint: 'divisorHint', placeholder: t('multHint') })
        : field('hourly', 'hourlyRateField')}
      {rate !== null && draft && (
        <p class="calc"><Icon name="check" size={18} /> {t('rateIs', { rate: formatMoney(Math.round(rate), { lang: lang(), currency: draft.currency, alwaysDecimals: true }) })}</p>
      )}

      {field('shift', 'shiftField', { hint: 'shiftHint' })}
      <label class="field">
        <span>{t('restDayField')}</span>
        <select id="cf-rest" value={f.rest} onChange={set("rest")}>
          <option value="">{t('restNone')}</option>
          {[5, 6, 0, 1, 2, 3, 4].map((d) => <option value={String(d)}>{t(('wd' + d) as Key)}</option>)}
        </select>
      </label>

      <fieldset class="field mults">
        <legend>{t('multTitle')}</legend>
        <small>{t('multHelp')}</small>
        {field('mN', 'multNormal', { placeholder: t('multHint') })}
        {field('mR', 'multRest', { placeholder: t('multHint') })}
        {field('mH', 'multHoliday', { placeholder: t('multHint') })}
      </fieldset>

      <button class="primary wide" type="submit"><Icon name="check" /> {t('saveContract')}</button>
      {onCancel && <button class="secondary wide" type="button" onClick={onCancel}>{t('cancel')}</button>}
    </form>
  );
}
