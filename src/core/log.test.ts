import { describe, expect, it } from 'vitest';
import { emptyState, type State } from './model';
import { getDay, monthCounts, setKind, setOT, tapOT, tapShift } from './log';
import { daysInMonth, monthDates, weekday, addMonths, isValidISO, prevDay } from './dates';

const withRestFriday = (): State => ({
  ...emptyState(),
  contract: {
    currency: 'QAR', basic: 100000, allowance: 0, basis: 'monthly', divisorHours: 240,
    hourlyRate: null, multNormal: null, multRest: null, multHoliday: null, shiftHours: 8, restWeekday: 5,
  },
});

describe('dates', () => {
  it('basics', () => {
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(daysInMonth(2026, 2)).toBe(28);
    expect(weekday('2026-12-11')).toBe(5); // Friday
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2027-01', -1)).toBe('2026-12');
    expect(monthDates('2026-11')).toHaveLength(30);
    expect(isValidISO('2026-02-29')).toBe(false);
    expect(prevDay('2027-01-01')).toBe('2026-12-31');
    expect(prevDay('2024-03-01')).toBe('2024-02-29');
  });
});

describe('daily log', () => {
  it('one tap logs the shift, tapping again clears', () => {
    let s = tapShift(emptyState(), '2026-12-12');
    expect(s.days['2026-12-12']).toEqual({ date: '2026-12-12', kind: 'work', hours: 8, ot: 0 });
    s = tapShift(s, '2026-12-12');
    expect(s.days['2026-12-12']).toBeUndefined();
  });
  it('OT chip fills the shift and toggles', () => {
    let s = tapOT(emptyState(), '2026-12-12', 2);
    expect(getDay(s, '2026-12-12')).toMatchObject({ hours: 8, ot: 2 });
    s = tapOT(s, '2026-12-12', 3);
    expect(getDay(s, '2026-12-12').ot).toBe(3);
    s = tapOT(s, '2026-12-12', 3);
    expect(getDay(s, '2026-12-12')).toMatchObject({ hours: 8, ot: 0 });
  });
  it('custom OT rounds to half hours and clamps', () => {
    expect(getDay(setOT(emptyState(), '2026-12-12', 4.3), '2026-12-12').ot).toBe(4.5);
    expect(getDay(setOT(emptyState(), '2026-12-12', 40), '2026-12-12').ot).toBe(16);
  });
  it('weekly rest day comes from the contract', () => {
    const s = tapShift(withRestFriday(), '2026-12-11');
    expect(s.days['2026-12-11'].kind).toBe('rest');
  });
  it('sick/off clear hours; logging hours after sick goes back to a work day', () => {
    let s = tapOT(emptyState(), '2026-12-12', 2);
    s = setKind(s, '2026-12-12', 'sick');
    expect(s.days['2026-12-12']).toEqual({ date: '2026-12-12', kind: 'sick', hours: 0, ot: 0 });
    s = tapShift(s, '2026-12-12');
    expect(s.days['2026-12-12'].kind).toBe('work');
  });
  it('month counts', () => {
    let s = withRestFriday();
    s = tapOT(s, '2026-12-01', 2);
    s = tapOT(s, '2026-12-11', 1); // Friday
    s = setKind(s, '2026-12-02', 'sick');
    s = setKind(s, '2026-12-03', 'holiday');
    s = tapShift(s, '2026-12-03');
    const c = monthCounts(s, monthDates('2026-12'));
    expect(c).toEqual({ dutyDays: 3, hours: 24, ot: 3, restWorked: 1, holidayWorked: 1, off: 0, sick: 1 });
  });
});

import { clearDay } from './log';

describe('a mistaken tap never wipes OT', () => {
  it('tapping the shift chip on a day with OT keeps everything', () => {
    let s = tapOT(emptyState(), '2026-12-11', 2);
    const before = s.days['2026-12-11'];
    s = tapShift(s, '2026-12-11');
    expect(s.days['2026-12-11']).toEqual(before);
  });
  it('the ⋯ menu can still clear the day', () => {
    const s = clearDay(tapOT(emptyState(), '2026-12-11', 2), '2026-12-11');
    expect(s.days['2026-12-11']).toBeUndefined();
  });
  it('without OT, a second tap still clears the shift', () => {
    expect(tapShift(tapShift(emptyState(), '2026-12-11'), '2026-12-11').days['2026-12-11']).toBeUndefined();
  });
});
