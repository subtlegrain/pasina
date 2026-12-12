import { describe, expect, it } from 'vitest';
import {
  divRound, formatMoney, formatNum, fromDevanagari, groupDigits, parseDecimal, parseMoney,
  roundHalfUp, toDevanagari,
} from './format';

describe('digits', () => {
  it('converts both ways', () => {
    expect(toDevanagari('2140.50')).toBe('२१४०.५०');
    expect(fromDevanagari('१,९६०')).toBe('1,960');
  });
});

describe('grouping', () => {
  it('lakh/crore', () => {
    expect(groupDigits('123456')).toBe('1,23,456');
    expect(groupDigits('12345678')).toBe('1,23,45,678');
    expect(groupDigits('999')).toBe('999');
    expect(groupDigits('1000')).toBe('1,000');
  });
  it('international', () => {
    expect(groupDigits('12345678', 'intl')).toBe('12,345,678');
  });
});

describe('formatMoney', () => {
  it('formats paisa with Devanagari digits and currency', () => {
    expect(formatMoney(214000, { currency: 'QAR' })).toBe('QAR २,१४०');
    expect(formatMoney(12345600, { currency: 'रु' })).toBe('रु १,२३,४५६');
    expect(formatMoney(196050, { lang: 'en' })).toBe('1,960.50');
    expect(formatMoney(-18000, { lang: 'en', currency: 'QAR' })).toBe('QAR −180');
    expect(formatMoney(5, { lang: 'en' })).toBe('0.05');
    expect(formatMoney(100000000, { lang: 'en', grouping: 'intl' })).toBe('1,000,000');
  });
});

describe('formatNum', () => {
  it('trims zeros', () => {
    expect(formatNum(1.5)).toBe('१.५');
    expect(formatNum(2, 'en')).toBe('2');
    expect(formatNum(1.25, 'en')).toBe('1.25');
  });
});

describe('parsing', () => {
  it('reads Devanagari and commas', () => {
    expect(parseMoney('१,९६०')).toBe(196000);
    expect(parseMoney('1960.5')).toBe(196050);
    expect(parseMoney('1.005')).toBe(101);
    expect(parseMoney('abc')).toBeNull();
    expect(parseMoney('')).toBeNull();
    expect(parseDecimal('३६.८')).toBe(36.8);
  });
  it('rounds half up', () => {
    expect(roundHalfUp(2.5)).toBe(3);
    expect(roundHalfUp(-2.5)).toBe(-3);
    expect(divRound(5, 2)).toBe(3);
    expect(divRound(7, 3)).toBe(2);
    expect(divRound(-5, 2)).toBe(-3);
  });
});
