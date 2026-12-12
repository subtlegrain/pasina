import { describe, expect, it } from 'vitest';
import { cardText, familyCard, supervisorCard } from './cards';
import { tapOT, setKind } from './log';
import { emptyState, type State } from './model';
import { addRemit } from './remit';

function sample(): State {
  let s: State = {
    ...emptyState(),
    contract: {
      currency: 'QAR', basic: 120000, allowance: 0, basis: 'monthly', divisorHours: 240, hourlyRate: null,
      multNormal: 1.25, multRest: null, multHoliday: null, shiftHours: 8, restWeekday: 5,
    },
  };
  s = tapOT(s, '2026-12-01', 2);
  s = setKind(s, '2026-12-02', 'sick');
  s = { ...s, payslips: { '2026-12': 118000 } };
  s = addRemit(s, { date: '2026-12-05', amount: 50000, rate: 36.8, receiver: 'आमा' }, 'a');
  return s;
}

describe('supervisor card', () => {
  it('shows expected, payslip and the difference with a day table', () => {
    const c = supervisorCard(sample(), '2026-12', '2026-12-03', 'en')!;
    expect(c.stats.map((x) => x.value)).toEqual(['QAR 1,212.50', 'QAR 1,180', 'QAR 32.50 less']);
    expect(c.stats[2].tone).toBe('short');
    expect(c.rows).toHaveLength(3);
    expect(c.rows[0].cells).toEqual(['01 Tue', 'Duty day', '8', '2']);
    expect(c.rows[1].cells).toEqual(['02 Wed', 'Sick', '', '']);
    expect(c.total).toEqual(['Total', '', '8', '2']);
    expect(c.footer).toContain('तपाईंले राखेको दरअनुसार');
    expect(c.footer).toContain('Not a legal calculation');
  });
  it('Nepali card uses Devanagari digits', () => {
    const c = supervisorCard(sample(), '2026-12', '2026-12-03', 'ne')!;
    expect(c.stats[0].value).toBe('QAR १,२१२.५०');
    expect(c.month).toContain('मंसिर');
  });
});

describe('family card', () => {
  it('converts at the rate he typed and lists money sent', () => {
    const c = familyCard(sample(), '2026-12', 36.8, 'ne')!;
    expect(c.stats[0]).toEqual({ label: 'आएको तलब', value: 'QAR १,१८०' });
    expect(c.stats[1].value).toBe('≈ रु ४३,४२४');
    expect(c.lines[0]).toBe('१ QAR = रु ३६.८ — तपाईंले राखेको दरअनुसार');
    expect(c.sent[0]).toBe('यो महिना घर पठाएको: रु १८,४००');
  });
  it('without a rate, no rupee figure is invented', () => {
    const c = familyCard(sample(), '2026-12', null, 'ne')!;
    expect(c.stats).toHaveLength(1);
    expect(c.lines[0]).toBe('रुपैयाँमा हेर्न दर राख्नुहोस्');
  });
  it('plain text reads line by line', () => {
    const txt = cardText(familyCard(sample(), '2026-12', 36.8, 'en')!);
    expect(txt.split('\n')[0]).toBe('*Earnings for December 2026*');
    expect(txt).toContain('In Nepali rupees: ≈ NPR 43,424');
  });
});
