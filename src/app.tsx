import { useEffect, useState } from 'preact/hooks';
import { localISO } from './core/dates';
import { applyIncoming, compareIncoming, parseHash } from './core/camp';
import { emptyState, type DayLog, type State } from './core/model';
import { setLang, t, type Key } from './i18n';
import { loadState, persistent, saveState } from './store';
import { IncomingSheet } from './ui/Camp';
import { Diary } from './ui/Diary';
import { Icon } from './ui/icons';
import { Pay } from './ui/Pay';
import { PinGate } from './ui/Pin';
import { Remit } from './ui/Remit';
import { Settings } from './ui/Settings';

type Tab = 'diary' | 'pay' | 'remit' | 'settings';
const TABS: { id: Tab; icon: string }[] = [
  { id: 'diary', icon: 'diary' },
  { id: 'pay', icon: 'pay' },
  { id: 'remit', icon: 'remit' },
  { id: 'settings', icon: 'settings' },
];

export function App() {
  const [state, setState] = useState<State | null>(null);
  const [tab, setTab] = useState<Tab>('diary');
  const [today, setToday] = useState(localISO());
  const [savedTick, setSavedTick] = useState(0);
  const [memOnly, setMemOnly] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [incoming, setIncoming] = useState<DayLog | null>(null);

  // A mate's "#d-…" link: read it once, then clear it so a reload doesn't ask again.
  useEffect(() => {
    const read = () => {
      const d = parseHash(location.hash);
      if (d) {
        setIncoming(d);
        setTab('diary');
        try { history.replaceState(null, '', location.pathname + location.search); } catch { /* sandboxed */ }
      }
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);

  useEffect(() => {
    loadState().then((s) => { applySettings(s); setState(s); setMemOnly(!persistent); });
    // Keep "today" true across midnight, even if the app stays open in the background.
    const refresh = () => setToday(localISO());
    // Re-lock the PIN screens whenever the app goes to the background.
    const onVis = () => { if (document.visibilityState === 'visible') refresh(); else setUnlocked(false); };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('focus', refresh);
    const timer = window.setInterval(refresh, 60_000);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('focus', refresh);
      clearInterval(timer);
    };
  }, []);

  const update = (fn: (s: State) => State) => {
    setState((prev) => {
      const next = fn(prev ?? emptyState());
      applySettings(next);
      saveState(next).then((ok) => { setMemOnly(!ok); setSavedTick((x) => x + 1); });
      return next;
    });
  };

  if (!state) return <div class="loading" aria-busy="true" />;
  const locked = !!state.settings.pinHash && !unlocked;

  return (
    <div class="app">
      <header class="top">
        <span class="brand">{t('appName')}</span>
        <span class="tag-line">{t('tagline')}</span>
      </header>
      {memOnly && <p class="warn" role="alert">{t('notSavedMemory')}</p>}
      <main class="screen">
        {tab === 'diary' && <Diary state={state} update={update} today={today} savedTick={savedTick} />}
        {(tab === 'pay' || tab === 'remit') && locked && <PinGate state={state} onUnlock={() => setUnlocked(true)} />}
        {tab === 'pay' && !locked && <Pay state={state} update={update} today={today} />}
        {tab === 'remit' && !locked && <Remit state={state} update={update} today={today} />}
        {tab === 'settings' && <Settings state={state} update={update} />}
      </main>
      {incoming && (
        <IncomingSheet day={incoming} status={compareIncoming(state, incoming, today)} current={state.days[incoming.date] ?? null}
          onYes={() => { const d = incoming; update((s) => applyIncoming(s, d)); setIncoming(null); }}
          onClose={() => setIncoming(null)} />
      )}
      <nav class="tabs" aria-label={t('appName')}>
        {TABS.map((x) => (
          <button class={'tab' + (tab === x.id ? ' on' : '')} aria-current={tab === x.id ? 'page' : undefined}
            onClick={() => { setTab(x.id); window.scrollTo(0, 0); }}>
            <Icon name={x.icon} /><span>{t(('nav_' + x.id) as Key)}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

function applySettings(s: State) {
  setLang(s.settings.lang);
  document.documentElement.classList.toggle('large', s.settings.large);
  try { localStorage.setItem('pasina.ui', JSON.stringify({ lang: s.settings.lang, large: s.settings.large })); } catch { /* blocked */ }
}
