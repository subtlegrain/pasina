import { addMonths, type MonthKey } from '../core/dates';
import { t } from '../i18n';
import { Icon } from './icons';
import { bsMonthSpan, monthLabel } from './labels';

export function MonthNav({ month, setMonth, max }: { month: MonthKey; setMonth: (m: MonthKey) => void; max: MonthKey }) {
  return (
    <div class="month-head">
      <button class="icon-btn" onClick={() => setMonth(addMonths(month, -1))} aria-label={t('prevMonth')}><Icon name="left" /></button>
      <div class="month-title" aria-live="polite">
        <strong>{monthLabel(month)}</strong>
        <span class="bs">{bsMonthSpan(month)}</span>
      </div>
      <button class="icon-btn" onClick={() => setMonth(addMonths(month, 1))} aria-label={t('nextMonth')}
        disabled={month >= max}><Icon name="right" /></button>
    </div>
  );
}
