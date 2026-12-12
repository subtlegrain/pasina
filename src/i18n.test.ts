import { describe, expect, it } from 'vitest';
import { dictionaries, t } from './i18n';

const vars = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe('i18n', () => {
  const ne = dictionaries.ne;
  const en = dictionaries.en;
  it('both languages have exactly the same keys', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(ne).sort());
  });
  it('no empty strings and matching placeholders', () => {
    for (const k of Object.keys(ne) as (keyof typeof ne)[]) {
      expect(ne[k].trim(), `ne.${k}`).not.toBe('');
      expect(en[k].trim(), `en.${k}`).not.toBe('');
      expect(vars(en[k]), `placeholders in ${k}`).toEqual(vars(ne[k]));
    }
  });
  it('numbers follow the language', () => {
    expect(t('shiftChip', { h: 8 }, 'ne')).toBe('८ घण्टा ड्युटी');
    expect(t('shiftChip', { h: 8 }, 'en')).toBe('8 hr duty');
  });
});

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

describe('no hardcoded Nepali UI text', () => {
  it('UI components contain no Devanagari literals', () => {
    const dir = join(__dirname, 'ui');
    const files = [...readdirSync(dir).map((f) => join(dir, f)), join(__dirname, 'app.tsx')].filter((f) => f.endsWith('.tsx'));
    for (const f of files) expect(/[ऀ-ॿ]/.test(readFileSync(f, 'utf8')), f).toBe(false);
  });
});
