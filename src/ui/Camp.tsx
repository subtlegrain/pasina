import { useEffect, useState } from 'preact/hooks';
import { hashFor, type Incoming } from '../core/camp';
import type { ISODate } from '../core/dates';
import type { DayLog } from '../core/model';
import { t, type Key } from '../i18n';
import { Icon } from './icons';
import { n, shortDate } from './labels';
import { copyText, shareCard } from './share';
import { Sheet } from './Sheet';

export function campLink(d: DayLog): string {
  let base = '';
  try { base = location.origin + location.pathname; } catch { /* sandboxed */ }
  return `${base}#${hashFor(d)}`;
}

function dutyWords(d: DayLog): string {
  const kind = d.kind === 'work' ? '' : ` (${t(('kind_' + d.kind) as Key)})`;
  return t('campDuty', { h: n(d.hours) }) + (d.ot ? ` + ${t('rowOT', { h: n(d.ot) })}` : '') + kind;
}

export function campMessage(d: DayLog, today: ISODate, link: string): string {
  const day = d.date === today ? t('campToday') : t('campOn', { date: shortDate(d.date) });
  return t('campMsg', { day, duty: dutyWords(d), link });
}

/** "Send to the group": QR of the link plus a Viber/WhatsApp message. */
export function CampShare({ day, today, onClose }: { day: DayLog; today: ISODate; onClose: () => void }) {
  const link = campLink(day);
  const text = campMessage(day, today, link);
  const [qr, setQr] = useState<string | null>(null);
  const [msg, setMsg] = useState<Key | null>(null);
  useEffect(() => {
    let alive = true;
    import('qrcode').then((q) => q.toDataURL(link, { margin: 1, width: 320, errorCorrectionLevel: 'M' }))
      .then((u) => alive && setQr(u)).catch(() => { /* text still works */ });
    return () => { alive = false; };
  }, [link]);
  const send = async () => {
    const r = await shareCard(null, text, '');
    setMsg(r === 'copied' ? 'copied' : r === 'blocked' ? 'shareBlocked' : r === 'cancelled' ? null : 'sharedOk');
  };
  return (
    <Sheet title={t('campTitle')} onClose={onClose}>
      <div class="stack">
        {qr && <img class="qr" src={qr} alt={t('campQrAlt')} width={240} height={240} />}
        <p class="hint center" style="margin:0">{t('campQrHint')}</p>
        <button class="primary wide" onClick={send} data-autofocus><Icon name="share" /> {t('campSend')}</button>
        {msg && <p class="saved" role="status">{t(msg)}</p>}
        <textarea class="share-text" readOnly rows={4} value={text} data-testid="camp-text"
          aria-label={t('textVersion')} onFocus={(e) => (e.target as HTMLTextAreaElement).select()} />
        <button class="secondary wide" onClick={async () => setMsg((await copyText(text)) ? 'copied' : 'copyBlocked')}>
          <Icon name="copy" /> {t('copyText')}
        </button>
      </div>
    </Sheet>
  );
}

/** Opening a #d- link: confirm before anything is written; show both values if they differ. */
export function IncomingSheet({ day, status, current, onYes, onClose }: {
  day: DayLog; status: Incoming; current: DayLog | null; onYes: () => void; onClose: () => void;
}) {
  const vals = (d: DayLog) => ({ date: shortDate(d.date), h: n(d.hours), ot: n(d.ot), kind: d.kind === 'work' ? '' : ` (${t(('kind_' + d.kind) as Key)})` });
  return (
    <Sheet title={t('campIncomingTitle')} onClose={onClose}>
      <div class="stack">
        {status === 'future' ? <p>{t('campFuture')}</p> : (
          <>
            <p class="incoming"><b>{t('campConfirm', vals(day))}</b></p>
            {status === 'different' && current && <p class="warn-inline" data-testid="camp-existing">{t('campExisting', vals(current))}</p>}
            {status === 'same' && <p class="saved">{t('campSame')}</p>}
          </>
        )}
        {(status === 'new' || status === 'different') && (
          <button class="primary wide" data-autofocus onClick={onYes}>
            <Icon name="check" /> {t(status === 'different' ? 'campReplace' : 'campYes')}
          </button>
        )}
        <button class="secondary wide" onClick={onClose}>{t(status === 'new' || status === 'different' ? 'campNo' : 'done')}</button>
      </div>
    </Sheet>
  );
}
