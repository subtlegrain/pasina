import { useEffect, useState } from 'preact/hooks';
import { exportJSON, fromCode, importJSON, QR_LIMIT, toCode } from '../core/backup';
import { localISO } from '../core/dates';
import { formatNum } from '../core/format';
import type { State } from '../core/model';
import { lang, t, type Key } from '../i18n';
import { Icon } from './icons';
import { PinSettings } from './Pin';
import { copyText } from './share';

export function Settings({ state, update }: { state: State; update: (fn: (s: State) => State) => void }) {
  const large = state.settings.large;
  return (
    <div class="settings">
      <h1 class="page-title">{t('settingsTitle')}</h1>
      <section class="card stack">
        <button class="toggle" lang={state.settings.lang === 'ne' ? 'en' : 'ne'}
          onClick={() => update((s) => ({ ...s, settings: { ...s.settings, lang: s.settings.lang === 'ne' ? 'en' : 'ne' } }))}>
          <Icon name="globe" /> {t('langToggle')}
        </button>
        <button class={'toggle' + (large ? ' on' : '')} aria-pressed={large}
          onClick={() => update((s) => ({ ...s, settings: { ...s.settings, large: !large } }))}>
          <Icon name="text" /> {large ? t('largeOn') : t('largeOff')}
        </button>
      </section>
      <section class="card stack">
        <h2>{t('cardDetails')}</h2>
        <label class="field">
          <span>{t('nameField')}</span>
          <input value={state.settings.name} maxLength={40} autocomplete="name" data-testid="set-name"
            onChange={(e) => { const v = (e.target as HTMLInputElement).value.trim(); update((s) => ({ ...s, settings: { ...s.settings, name: v } })); }} />
        </label>
        <label class="field">
          <span>{t('empIdField')}</span>
          <input value={state.settings.empId} maxLength={20} autocomplete="off" data-testid="set-id"
            onChange={(e) => { const v = (e.target as HTMLInputElement).value.trim(); update((s) => ({ ...s, settings: { ...s.settings, empId: v } })); }} />
        </label>
      </section>
      <PinSettings state={state} update={update} />
      <Backup state={state} update={update} />
      <p class="note">{t('privacy')}</p>
    </div>
  );
}

function Backup({ state, update }: { state: State; update: (fn: (s: State) => State) => void }) {
  const [pending, setPending] = useState<State | null>(null);
  const [msg, setMsg] = useState<{ k: Key; bad?: boolean } | null>(null);
  const [showCode, setShowCode] = useState(false);
  const [paste, setPaste] = useState('');
  const code = showCode ? toCode(state) : '';

  const download = () => {
    try {
      const blob = new Blob([exportJSON(state)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `pasina-backup-${localISO()}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      setMsg({ k: 'backupSaved' });
    } catch { setMsg({ k: 'backupFail', bad: true }); }
  };
  const readFile = async (e: Event) => {
    const input = e.target as HTMLInputElement;
    const f = input.files?.[0];
    input.value = '';
    if (!f) return;
    try { setPending(importJSON(await f.text())); setMsg(null); } catch { setMsg({ k: 'importBad', bad: true }); }
  };
  const readCode = () => {
    try { setPending(fromCode(paste)); setMsg(null); } catch { setMsg({ k: 'importBad', bad: true }); }
  };

  return (
    <section class="card stack" aria-labelledby="bk-h">
      <h2 id="bk-h">{t('backupTitle')}</h2>
      <p class="hint" style="margin:0">{t('backupWhy')}</p>
      <button class="primary wide" onClick={download}><Icon name="download" /> {t('backupFile')}</button>
      <label class="secondary wide file-btn">
        <Icon name="upload" /> {t('restoreFile')}
        <input type="file" accept="application/json,.json" onChange={readFile} />
      </label>

      <button class="secondary wide" aria-expanded={showCode} onClick={() => setShowCode(!showCode)}>
        <Icon name="copy" /> {t('backupCode')}
      </button>
      {showCode && <CodeBlock code={code} />}

      <label class="field">
        <span>{t('restoreCode')}</span>
        <textarea class="share-text" rows={3} value={paste} onInput={(e) => setPaste((e.target as HTMLTextAreaElement).value)} />
      </label>
      <button class="secondary wide" disabled={!paste.trim()} onClick={readCode}><Icon name="upload" /> {t('restoreCodeBtn')}</button>

      {pending && (
        <div class="confirm-box" role="alertdialog" aria-labelledby="rc-t">
          <p id="rc-t"><b>{t('restoreConfirm', { days: Object.keys(pending.days).length, remits: pending.remits.length })}</b></p>
          <button class="danger wide" onClick={() => { const p = pending; update(() => p); setPending(null); setMsg({ k: 'restored' }); }}>{t('restoreYes')}</button>
          <button class="secondary wide" onClick={() => setPending(null)}>{t('cancel')}</button>
        </div>
      )}
      {msg && <p class={msg.bad ? 'err' : 'saved'} role="status">{t(msg.k)}</p>}
    </section>
  );
}

function CodeBlock({ code }: { code: string }) {
  const [qr, setQr] = useState<string | null>(null);
  const [copied, setCopied] = useState<Key | null>(null);
  const small = code.length <= QR_LIMIT;
  useEffect(() => {
    let alive = true;
    if (small) import('qrcode').then((q) => q.toDataURL(code, { margin: 1, width: 320, errorCorrectionLevel: 'L' }))
      .then((u) => alive && setQr(u)).catch(() => alive && setQr(null));
    return () => { alive = false; };
  }, [code]);
  return (
    <div class="stack">
      <textarea class="share-text" readOnly rows={4} value={code} onFocus={(e) => (e.target as HTMLTextAreaElement).select()} aria-label={t('backupCode')} />
      <button class="secondary wide" onClick={async () => setCopied((await copyText(code)) ? 'copied' : 'copyBlocked')}><Icon name="copy" /> {t('copyText')}</button>
      {copied && <p class="saved" role="status">{t(copied)}</p>}
      {small
        ? qr && <img class="qr" src={qr} alt={t('qrAlt')} width={240} height={240} />
        : <p class="hint">{t('qrTooBig', { kb: formatNum(Math.round(code.length / 100) / 10, lang()) })}</p>}
    </div>
  );
}
