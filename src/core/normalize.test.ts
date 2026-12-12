import { describe, expect, it } from 'vitest';
import { normalizeState } from './normalize';

describe('normalizeState', () => {
  it('returns an empty state for junk', () => {
    expect(normalizeState(null).days).toEqual({});
    expect(normalizeState('x').contract).toBeNull();
  });
  it('drops invalid days and keeps valid ones', () => {
    const s = normalizeState({
      days: {
        '2026-12-01': { kind: 'work', hours: 8, ot: 2 },
        '2026-02-30': { kind: 'work', hours: 8, ot: 0 },
        '2026-12-02': { kind: 'party', hours: 8, ot: 0 },
        '2026-12-03': { kind: 'sick', hours: -1, ot: 'x' },
      },
    });
    expect(Object.keys(s.days)).toEqual(['2026-12-01', '2026-12-03']);
    expect(s.days['2026-12-03']).toEqual({ date: '2026-12-03', kind: 'sick', hours: 0, ot: 0 });
  });
  it('keeps a contract only with a currency and integer basic', () => {
    expect(normalizeState({ contract: { currency: 'qar', basic: 150000 } }).contract?.currency).toBe('QAR');
    expect(normalizeState({ contract: { currency: 'QAR', basic: 1.5 } }).contract).toBeNull();
    expect(normalizeState({ contract: { currency: 'QAR', basic: 1, multNormal: 99 } }).contract?.multNormal).toBeNull();
  });
});

describe('payslip migration and settings', () => {
  it('old single-number payslips become the gross', () => {
    expect(normalizeState({ payslips: { '2026-11': 152000 } }).payslips['2026-11']).toEqual({ gross: 152000, net: null, food: 0, advance: 0, other: 0 });
  });
  it('keeps name and ID, drops a malformed PIN hash', () => {
    const s = normalizeState({ settings: { name: 'Bikash', empId: '12345', pinHash: 'zz', pinSalt: 'x' } });
    expect(s.settings).toMatchObject({ name: 'Bikash', empId: '12345', pinHash: null, pinSalt: null });
  });
});
