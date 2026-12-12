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
