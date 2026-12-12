import { useEffect, useState } from 'preact/hooks';
import { monthDates, monthOf, parts, prevDay, type ISODate, type MonthKey } from '../core/dates';
import { digits } from '../core/format';
import { clearDay, getDay, isLogged, monthCounts, setKind, setOT, shiftHours, tapOT, tapShift } from '../core/log';
import { DAY_KINDS, type DayKind, type State } from '../core/model';
import { lang, t, type Key } from '../i18n';
import { CampShare } from './Camp';
import { Icon } from './icons';
import { MonthNav } from './MonthNav';
import { bsFull, bsShort, dayLabel, monthLabel, n, shortDate, wdShort } from './labels';
import { Sheet } from './Sheet';
import { useLongPress } from './useLongPress';

/** 12-hour shifts are common: 8 + 4. */
const OT_CHIPS = [1, 2, 3, 4];

export const KIND_ICON: Record<DayKind, string> = { work: 'sun', rest: 'moon', holiday: 'flag', off: 'bed', sick: 'cross' };

interface Props {
  state: State;
  update: (fn: (s: State) => State) => void;
  today: ISODate;
  savedTick: number;
}

export function Diary({ state, update, today, savedTick }: Props) {
  const [selected, setSelected] = useState<ISODate>(today);
  const [month, setMonth] = useState<MonthKey>(monthOf(today));
  const [menuFor, setMenuFor] = useState<ISODate | null>(null);
  const [customFor, setCustomFor] = useState<ISODate | null>(null);
  const [campFor, setCampFor] = useState<ISODate | null>(null);
  // When the date rolls over, follow it — never leave yesterday selected as if it were today.
  useEffect(() => { setSelected(today); setMonth(monthOf(today)); }, [today]);

  const dates = monthDates(month).filter((d) => d <= today).reverse();
  const counts = monthCounts(state, monthDates(month));
  const anyLogged = Object.keys(state.days).length > 0;

  const pick = (d: ISODate) => {
    setSelected(d);
    document.getElementById('editor')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div class="diary">
      <DayEditor state={state} update={update} date={selected} today={today} savedTick={savedTick}
        onMenu={() => setMenuFor(selected)} onCustom={() => setCustomFor(selected)} onCamp={() => setCampFor(selected)}
        onToday={() => { setSelected(today); setMonth(monthOf(today)); }}
        onYesterday={() => { const y = prevDay(today); setSelected(y); setMonth(monthOf(y)); }} />

      {!anyLogged && <p class="hint first">{t('firstAction', { h: shiftHours(state) })}</p>}

      <section class="month" aria-label={monthLabel(month)}>
        <MonthNav month={month} setMonth={setMonth} max={monthOf(today)} />
        <p class="strip">{t('monthStrip', { days: counts.dutyDays, ot: n(counts.ot) })}</p>
        <ul class="rows">
          {dates.map((d) => (
            <DayRow key={d} state={state} date={d} active={d === selected} today={today}
              onPick={() => pick(d)} onMenu={() => setMenuFor(d)} />
          ))}
        </ul>
        {anyLogged && <p class="hint">{t('longPressHint')}</p>}
      </section>

      {menuFor && (
        <Sheet title={t('dayMenuTitle', { date: shortDate(menuFor) })} onClose={() => setMenuFor(null)}>
          <div class="kind-list">
            {DAY_KINDS.map((k) => {
              const cur = getDay(state, menuFor).kind === k;
              return (
                <button class={'kind-opt k-' + k + (cur ? ' on' : '')} aria-pressed={cur}
                  onClick={() => { update((s) => setKind(s, menuFor, k)); setMenuFor(null); }}>
                  <Icon name={KIND_ICON[k]} />
                  <span><b>{t(('kind_' + k) as Key)}</b><small>{t(('kindHint_' + k) as Key)}</small></span>
                </button>
              );
            })}
            {isLogged(state, menuFor) && (
              <button class="secondary wide" onClick={() => { update((s) => clearDay(s, menuFor)); setMenuFor(null); }}>
                <Icon name="trash" /> {t('clearDayBtn')}
              </button>
            )}
          </div>
        </Sheet>
      )}

      {campFor && <CampShare day={getDay(state, campFor)} today={today} onClose={() => setCampFor(null)} />}

      {customFor && (
        <CustomOT value={getDay(state, customFor).ot} onClose={() => setCustomFor(null)}
          onSet={(v) => { update((s) => setOT(s, customFor, v)); setCustomFor(null); }} />
      )}
    </div>
  );
}

function DayEditor({ state, update, date, today, savedTick, onMenu, onCustom, onToday, onYesterday, onCamp }: {
  state: State; update: Props['update']; date: ISODate; today: ISODate; savedTick: number;
  onMenu: () => void; onCustom: () => void; onToday: () => void; onYesterday: () => void; onCamp: () => void;
}) {
  const d = getDay(state, date);
  const sh = shiftHours(state);
  const working = d.kind === 'work' || d.kind === 'rest' || d.kind === 'holiday';
  const shiftOn = working && d.hours > 0;
  const lp = useLongPress(onMenu);
  const isToday = date === today;
  const yesterday = prevDay(today);
  const head = isToday ? t('today') : date === yesterday ? t('yesterday') : null;
  const custom = d.ot > 0 && !OT_CHIPS.includes(d.ot);

  return (
    <section id="editor" class={'editor k-' + d.kind} aria-label={t('editingDay', { date: shortDate(date) })}>
      <div class="editor-head" {...lp}>
        <div>
          {head && <p class="eyebrow">{head}</p>}
          <h1 class="date">{dayLabel(date)}</h1>
          <p class="bs">{bsFull(date)}</p>
        </div>
        <button class={'kind-btn k-' + d.kind} onClick={(e) => { e.stopPropagation(); onMenu(); }}
          aria-haspopup="dialog" aria-label={`${t('dayMenu')}: ${t(('kind_' + d.kind) as Key)}`}>
          <Icon name={KIND_ICON[d.kind]} />
          <span>{t(('kind_' + d.kind) as Key)}</span>
        </button>
      </div>

      <button class={'shift' + (shiftOn ? ' on' : '')} aria-pressed={shiftOn}
        onClick={() => update((s) => tapShift(s, date))}>
        <span class="tick"><Icon name={shiftOn ? 'check' : 'plus'} size={28} /></span>
        {t('shiftChip', { h: sh })}
      </button>

      <p class="label" id="ot-label">{t('ot')}</p>
      <div class="ot-row" role="group" aria-labelledby="ot-label">
        {OT_CHIPS.map((h) => (
          <button class={'chip' + (d.ot === h && working ? ' on' : '')} aria-pressed={d.ot === h && working}
            aria-label={`${t('ot')} ${t('otChip', { h })} ${t('hoursUnit')}`}
            onClick={() => update((s) => tapOT(s, date, h))}>{t('otChip', { h })}</button>
        ))}
        <button class={'chip more' + (custom ? ' on' : '')} aria-pressed={custom} onClick={onCustom}>
          {custom ? t('otChip', { h: n(d.ot) }) : t('otMore')}
        </button>
      </div>

      {isLogged(state, date) && d.hours + d.ot > 0 && (
        <button class="camp-btn" onClick={onCamp}><Icon name="share" /> {t('campShare')}</button>
      )}
      <div class="editor-foot">
        <p class="saved" role="status" aria-live="polite">
          {savedTick > 0 && isLogged(state, date) && <><Icon name="check" size={18} /> {t('saved')}</>}
        </p>
        {isToday
          ? <button class="link" onClick={onYesterday}>{t('logYesterday')}</button>
          : <button class="link" onClick={onToday}>{t('backToToday')}</button>}
      </div>
    </section>
  );
}

function DayRow({ state, date, active, today, onPick, onMenu }: {
  state: State; date: ISODate; active: boolean; today: ISODate; onPick: () => void; onMenu: () => void;
}) {
  const d = getDay(state, date);
  const logged = isLogged(state, date);
  const lp = useLongPress(onMenu, onPick);
  const [, , dd] = parts(date);
  let summary: string;
  if (!logged) summary = t('notLogged');
  else if (d.hours + d.ot > 0) summary = t('rowHours', { h: n(d.hours) }) + (d.ot ? ` + ${t('rowOT', { h: n(d.ot) })}` : '');
  else summary = '';
  const showKind = d.kind !== 'work';
  return (
    <li class={'row k-' + d.kind + (active ? ' active' : '') + (logged ? ' logged' : '')}>
      <button class="row-main" {...lp} aria-current={active ? 'date' : undefined}>
        <span class="row-date"><b>{digits(dd, lang())}</b><small>{wdShort(date)}</small></span>
        <span class="row-body">
          {showKind && <span class={'tag k-' + d.kind}>{t(('kind_' + d.kind) as Key)}</span>}
          {summary && <span class="sum">{summary}</span>}
          <small class="bs">{bsShort(date)}{date === today ? ` · ${t('today')}` : ''}</small>
        </span>
      </button>
      <button class="row-menu icon-btn" onClick={onMenu} aria-label={`${t('dayMenu')} — ${shortDate(date)}`}>
        <Icon name="more" />
      </button>
    </li>
  );
}

function CustomOT({ value, onClose, onSet }: { value: number; onClose: () => void; onSet: (v: number) => void }) {
  const [v, setV] = useState(value || 4);
  return (
    <Sheet title={t('otCustomTitle')} onClose={onClose}>
      <div class="stepper">
        <button class="step" onClick={() => setV(Math.max(0, v - 0.5))} aria-label={t('less')}><Icon name="minus" size={28} /></button>
        <output class="step-val" aria-live="polite">{n(v)} <small>{t('hoursUnit')}</small></output>
        <button class="step" onClick={() => setV(Math.min(16, v + 0.5))} aria-label={t('more')}><Icon name="plus" size={28} /></button>
      </div>
      <button class="primary wide" data-autofocus onClick={() => onSet(v)}><Icon name="check" /> {t('done')}</button>
    </Sheet>
  );
}
