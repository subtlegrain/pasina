import { useEffect, useState } from 'preact/hooks';
import { cardText, familyCard, supervisorCard } from '../core/cards';
import type { ISODate, MonthKey } from '../core/dates';
import { parseDecimal, type Lang } from '../core/format';
import type { State } from '../core/model';
import { lastRate } from '../core/remit';
import { lang, t, type Key } from '../i18n';
import { Icon } from './icons';
import { drawCard, fontsReady } from './render';
import { canvasBlob, copyText, shareCard, type ShareResult } from './share';
import { Sheet } from './Sheet';

type Which = 'supervisor' | 'family';

/** The two month-end buttons on the pay screen. */
export function ShareCards({ state, update, month, today }: {
  state: State; update: (fn: (s: State) => State) => void; month: MonthKey; today: ISODate;
}) {
  const [open, setOpen] = useState<Which | null>(null);
  return (
    <section class="share-cards">
      <button class="share-btn" onClick={() => setOpen('supervisor')}>
        <Icon name="person" size={28} /><span><b>{t('shareSupervisor')}</b><small>{t('shareSupervisorHint')}</small></span>
      </button>
      <button class="share-btn fam" onClick={() => setOpen('family')}>
        <Icon name="family" size={28} /><span><b>{t('shareFamily')}</b><small>{t('shareFamilyHint')}</small></span>
      </button>
      {open && <CardSheet which={open} state={state} update={update} month={month} today={today} onClose={() => setOpen(null)} />}
    </section>
  );
}

function CardSheet({ which, state, update, month, today, onClose }: {
  which: Which; state: State; update: (fn: (s: State) => State) => void; month: MonthKey; today: ISODate; onClose: () => void;
}) {
  const [cardLang, setCardLang] = useState<Lang>(which === 'supervisor' ? 'en' : lang());
  const initialRate = state.settings.familyRate ?? lastRate(state);
  const [rateStr, setRateStr] = useState(initialRate ? String(initialRate) : '');
  const rate = parseDecimal(rateStr);
  const [img, setImg] = useState<{ url: string; blob: Blob | null } | null>(null);
  const [msg, setMsg] = useState<Key | null>(null);
  const cur = state.contract?.currency ?? '';

  const card = which === 'supervisor'
    ? supervisorCard(state, month, today, cardLang)
    : familyCard(state, month, rate && rate > 0 ? rate : null, today, cardLang);
  const text = card ? cardText(card) : '';

  useEffect(() => {
    let alive = true;
    let url = '';
    (async () => {
      if (!card) return;
      await fontsReady();
      const c = drawCard(card);
      const blob = await canvasBlob(c);
      if (!alive) return;
      url = blob ? URL.createObjectURL(blob) : c.toDataURL('image/png');
      setImg({ url, blob });
    })();
    return () => { alive = false; if (url.startsWith('blob:')) URL.revokeObjectURL(url); };
  }, [text]);

  const fname = `pasina-${which}-${month}.png`;
  const onShare = async () => {
    const r: ShareResult = await shareCard(img?.blob ?? null, text, fname);
    setMsg(({ shared: 'sharedOk', text: 'shareTextOnly', copied: 'copied', blocked: 'shareBlocked', cancelled: null } as Record<ShareResult, Key | null>)[r]);
  };
  const onCopy = async () => setMsg((await copyText(text)) ? 'copied' : 'copyBlocked');
  const saveRate = () => { if (rate && rate > 0) update((s) => ({ ...s, settings: { ...s.settings, familyRate: rate } })); };

  return (
    <Sheet title={t(which === 'supervisor' ? 'shareSupervisor' : 'shareFamily')} onClose={onClose}>
      {!card ? <p class="hint">{t('cardNeedsContract')}</p> : (
        <div class="stack">
          <fieldset class="field">
            <legend>{t('cardLang')}</legend>
            <div class="seg">
              <button type="button" class={cardLang === 'ne' ? 'on' : ''} aria-pressed={cardLang === 'ne'} onClick={() => setCardLang('ne')} lang="ne">{t('langNe')}</button>
              <button type="button" class={cardLang === 'en' ? 'on' : ''} aria-pressed={cardLang === 'en'} onClick={() => setCardLang('en')} lang="en">English</button>
            </div>
          </fieldset>
          {which === 'family' && (
            <label class="field">
              <span>{t('familyRateField', { cur })}</span>
              <div class="money-input"><span aria-hidden="true">{t('npr')}</span>
                <input inputMode="decimal" value={rateStr} placeholder={t('remitRateHint')} autocomplete="off"
                  onInput={(e) => setRateStr((e.target as HTMLInputElement).value)} onBlur={saveRate} />
              </div>
            </label>
          )}
          <div class="preview">{img ? <img src={img.url} alt={card.title} /> : <div class="preview-wait" aria-busy="true" />}</div>
          <button class="primary wide" onClick={onShare} data-autofocus><Icon name="share" /> {t('shareImage')}</button>
          {img && <a class="secondary wide" href={img.url} download={fname}><Icon name="download" /> {t('saveImage')}</a>}
          {msg && <p class="saved" role="status">{t(msg)}</p>}
          <label class="field">
            <span>{t('textVersion')}</span>
            <textarea class="share-text" readOnly rows={8} value={text} onFocus={(e) => (e.target as HTMLTextAreaElement).select()} />
          </label>
          <button class="secondary wide" onClick={onCopy}><Icon name="copy" /> {t('copyText')}</button>
        </div>
      )}
    </Sheet>
  );
}
