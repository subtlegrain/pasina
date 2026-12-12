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

import { lineFormula, rateValue } from './cards';
import { expectedPay } from './pay';
import { setOT } from './log';

describe('printed formula reproduces the printed amount', () => {
  // Advisor's November case: QAR 1,000 ÷ 240, OT ×1.25, 38.5 h → 200.52 (not 38.5 × 4.17 × 1.25 = 200.68)
  function nov(): State {
    let s: State = {
      ...emptyState(),
      contract: {
        currency: 'QAR', basic: 100000, allowance: 30000, basis: 'monthly', divisorHours: 240, hourlyRate: null,
        multNormal: 1.25, multRest: 1.5, multHoliday: 1.5, shiftHours: 8, restWeekday: 5,
      },
    };
    for (let d = 2; d <= 12; d++) if (d !== 6) s = setOT(s, `2026-11-${String(d).padStart(2, '0')}`, 3.5);
    s = setOT(s, '2026-11-06', 0.5); // Friday, weekly off worked
    return s;
  }
  const evalFormula = (f: string): number => {
    // "38.5 hr × (QAR 1,000 ÷ 240) × 1.25" or "8 hr × QAR 5.00 × 1.5"
    const nums = f.replace(/,/g, '').match(/\d+(\.\d+)?/g)!.map(Number);
    return nums.length === 4 ? nums[0] * (nums[1] / nums[2]) * nums[3] : nums[0] * nums[1] * nums[2];
  };
  it('monthly basis', () => {
    const s = nov();
    const r = expectedPay(s, '2026-11')!;
    for (const l of r.lines.filter((x) => x.hours > 0)) {
      const f = lineFormula(s.contract!, l.hours, l.mult, 'en');
      expect(f).toContain('(QAR 1,000 ÷ 240)');
      expect(Math.abs(evalFormula(f) - l.amount! / 100)).toBeLessThan(0.01);
    }
    expect(r.lines[0]).toMatchObject({ hours: 35, amount: 18229 });
    expect(rateValue(r.hourlyRate, 'QAR', 'en')).toBe('QAR 4.1667');
  });
  it('38.5 h at 1,000 ÷ 240 × 1.25 is 200.52', () => {
    const c = nov().contract!;
    expect(Math.abs(evalFormula(lineFormula(c, 38.5, 1.25, 'en')) - 200.52)).toBeLessThan(0.01);
  });
  it('hourly basis', () => {
    const c = { ...nov().contract!, basis: 'hourly' as const, hourlyRate: 417, divisorHours: null };
    let s: State = { ...emptyState(), contract: c };
    s = setOT(s, '2026-11-02', 7.5);
    const l = expectedPay(s, '2026-11')!.lines[0];
    expect(Math.abs(evalFormula(lineFormula(c, l.hours, l.mult, 'en')) - l.amount! / 100)).toBeLessThan(0.01);
  });
});
