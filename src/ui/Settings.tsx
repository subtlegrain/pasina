import type { State } from '../core/model';
import { t } from '../i18n';
import { Icon } from './icons';

export function Settings({ state, update }: { state: State; update: (fn: (s: State) => State) => void }) {
  const large = state.settings.large;
  return (
    <div class="settings">
      <h1 class="page-title">{t('settingsTitle')}</h1>
      <section class="card">
        <button class={'toggle' + (large ? ' on' : '')} aria-pressed={large}
          onClick={() => update((s) => ({ ...s, settings: { ...s.settings, large: !large } }))}>
          <Icon name="text" /> {large ? t('largeOn') : t('largeOff')}
        </button>
      </section>
    </div>
  );
}
