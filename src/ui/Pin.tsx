import { useState } from 'preact/hooks';
import type { State } from '../core/model';
import { hashPin, isPin, newSalt, verifyPin } from '../core/pin';
import { t, type Key } from '../i18n';
import { Icon } from './icons';

/** Shown instead of the pay / remittance screens until the PIN is entered. */
export function PinGate({ state, onUnlock }: { state: State; onUnlock: () => void }) {
  const [pin, setPin] = useState('');
  const [bad, setBad] = useState(false);
  const tryPin = async (v: string) => {
    setPin(v);
    setBad(false);
    if (v.length === 4) {
      if (await verifyPin(v, state.settings.pinSalt, state.settings.pinHash)) onUnlock();
      else { setBad(true); setPin(''); }
    }
  };
  return (
    <section class="card stack pin-gate">
      <h1 class="page-title">{t('pinGateTitle')}</h1>
      <label class="field">
        <span>{t('pinLabel')}</span>
        <input class="pin-input" type="password" inputMode="numeric" autocomplete="off" maxLength={4} pattern="[0-9]*"
          value={pin} data-autofocus data-testid="pin-gate" aria-invalid={bad}
          onInput={(e) => tryPin((e.target as HTMLInputElement).value.replace(/\D/g, '').slice(0, 4))} />
      </label>
      {bad && <p class="err" role="alert">{t('pinWrong')}</p>}
    </section>
  );
}

/** Settings block: set or remove the PIN. */
export function PinSettings({ state, update }: { state: State; update: (fn: (s: State) => State) => void }) {
  const [pin, setPin] = useState('');
  const [msg, setMsg] = useState<{ k: Key; bad?: boolean } | null>(null);
  const has = !!state.settings.pinHash;
  const submit = async (e: Event) => {
    e.preventDefault();
    if (!isPin(pin)) { setMsg({ k: 'pinFour', bad: true }); return; }
    if (has) {
      if (!(await verifyPin(pin, state.settings.pinSalt, state.settings.pinHash))) { setMsg({ k: 'pinWrong', bad: true }); return; }
      update((s) => ({ ...s, settings: { ...s.settings, pinHash: null, pinSalt: null } }));
      setMsg({ k: 'pinRemoved' });
    } else {
      const salt = newSalt();
      const hash = await hashPin(pin, salt);
      update((s) => ({ ...s, settings: { ...s.settings, pinHash: hash, pinSalt: salt } }));
      setMsg({ k: 'pinSaved' });
    }
    setPin('');
  };
  return (
    <form class="card stack" onSubmit={submit}>
      <h2>{t('pinTitle')}</h2>
      <p class="hint" style="margin:0">{has ? t('pinIsOn') : t('pinWhy')}</p>
      <label class="field">
        <span>{has ? t('pinCurrent') : t('pinNew')}</span>
        <input class="pin-input" type="password" inputMode="numeric" autocomplete="off" maxLength={4} pattern="[0-9]*"
          value={pin} data-testid="pin-settings" onInput={(e) => setPin((e.target as HTMLInputElement).value.replace(/\D/g, '').slice(0, 4))} />
      </label>
      <button class={has ? 'secondary wide' : 'primary wide'} type="submit"><Icon name={has ? 'trash' : 'check'} /> {t(has ? 'pinRemove' : 'pinSet')}</button>
      {msg && <p class={msg.bad ? 'err' : 'saved'} role="status">{t(msg.k)}</p>}
    </form>
  );
}
