import { describe, expect, it } from 'vitest';
import { cardText, familyCard, supervisorCard } from './cards';
import { setOT, tapOT, tapShift, setKind } from './log';
import { lineFormula, rateValue } from './cards';
import { expectedPay } from './pay';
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
  s = { ...s, payslips: { '2026-12': { gross: 118000, net: null, food: 0, advance: 0, other: 0 } } };
  s = addRemit(s, { date: '2026-12-05', amount: 50000, rate: 36.8, receiver: 'आमा' }, 'a');
  return s;
}

describe('supervisor card', () => {
  it('shows expected, payslip and the difference with a day table', () => {
    const c = supervisorCard(sample(), '2026-12', '2026-12-03', 'en')!;
    expect(c.stats.map((x) => x.label)).toEqual(['Expected pay (my record)', 'On payslip', 'Difference']);
    expect(c.stats.map((x) => x.value)).toEqual(['QAR 1,212.50', 'QAR 1,180', 'QAR 32.50 short']);
    expect(c.stats[2].tone).toBe('short');
    expect(c.rows).toHaveLength(3);
    expect(c.rows[0].cells).toEqual(['01 Tue', 'Duty day', '8', '2']);
    expect(c.rows[1].cells[1]).toBe('Sick');
    expect(c.total).toEqual(['Total', '', '8', '2']);
    expect(c.footer).toBe("Worker's own daily record, calculated from the contract figures the worker entered. Not an official or legal calculation. Please check against the timesheet.");
  });
  it('names the worker, the date prepared and the full breakdown', () => {
    let s = sample();
    s = { ...s, settings: { ...s.settings, name: 'Bikash Pariyar', empId: '12345' } };
    s = { ...s, contract: { ...s.contract!, allowance: 30000, multRest: 1.5 } };
    s = tapOT(s, '2026-12-11', 0); // Friday shift → weekly off worked, 8 h
    s = tapShift(s, '2026-12-11');
    const c = supervisorCard(s, '2026-12', '2026-12-12', 'en')!;
    expect(c.month).toBe('Bikash Pariyar · ID 12345 · December 2026');
    expect(c.basis[0]).toBe('Prepared 12 December 2026');
    expect(c.basis[1]).toBe('Basic 1,200 + Allowance 300 + OT 2 h = 12.50 + Weekly-off work 8 h = 60.00');
    expect(c.basis[2]).toBe('Hourly rate = basic QAR 1,200 ÷ 240 hours = QAR 5.0000');
    expect(c.rows[10].cells[1]).toBe('Weekly off (worked)');
  });
  it('net mode compares hand pay with expected minus deductions', () => {
    let s = sample();
    s = { ...s, payslips: { '2026-12': { gross: null, net: 100000, food: 20000, advance: 0, other: 0 } } };
    const c = supervisorCard(s, '2026-12', '2026-12-03', 'en')!;
    expect(c.stats.map((x) => x.value)).toEqual(['QAR 1,212.50', '− QAR 200', 'QAR 1,012.50', 'QAR 1,000', 'QAR 12.50 short']);
  });
  it('Nepali card uses Devanagari digits and keeps the BS months', () => {
    const c = supervisorCard(sample(), '2026-12', '2026-12-03', 'ne')!;
    expect(c.stats[0].value).toBe('QAR १,२१२.५०');
    expect(c.month).toContain('मंसिर');
    expect(c.footer).toContain('तपाईंले राखेको दरअनुसार');
  });
});

describe('family card', () => {
  it('converts at the rate he typed, in whole rupees, and lists money sent', () => {
    const c = familyCard(sample(), '2026-12', 36.8, '2026-12-31', 'ne')!;
    expect(c.stats[0]).toEqual({ label: 'यो महिनाको तलब', value: 'QAR १,१८०' });
    expect(c.stats[1].value).toBe('≈ रु ४३,४२४');
    expect(c.lines[0]).toBe('१ QAR = रु ३६.८ (मैले हेरेको दर)');
    expect(c.sent[0]).toBe('यो महिना घर पठाएको: रु १८,४००');
    expect(c.footer).toBe('पसिना डायरीबाट');
  });
  it('rounds rupees: 1,180 × 36.85 = 43,483 not 43,483.00', () => {
    expect(familyCard(sample(), '2026-12', 36.85, '2026-12-31', 'ne')!.stats[1].value).toBe('≈ रु ४३,४८३');
  });
  it('a running month without payslip is labelled as an estimate', () => {
    const s = { ...sample(), payslips: {} };
    expect(familyCard(s, '2026-12', 36.8, '2026-12-12', 'ne')!.stats[0].label).toBe('अहिलेसम्मको ओटीसहित अनुमान');
  });
  it('without a rate, no rupee figure is invented', () => {
    const c = familyCard(sample(), '2026-12', null, '2026-12-31', 'ne')!;
    expect(c.stats).toHaveLength(1);
    expect(c.lines[0]).toBe('रुपैयाँमा हेर्न दर राख्नुहोस्');
  });
  it('plain text reads line by line', () => {
    const txt = cardText(familyCard(sample(), '2026-12', 36.8, '2026-12-31', 'en')!);
    expect(txt.split('\n')[0]).toBe('*Earnings for December 2026*');
    expect(txt).toContain('In Nepali rupees: ≈ NPR 43,424');
  });
});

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
