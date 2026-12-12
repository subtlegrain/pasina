import { describe, expect, it } from 'vitest';
import { hashPin, isPin, newSalt, verifyPin } from './pin';

describe('PIN', () => {
  it('stores only a salted hash that verifies', async () => {
    const salt = newSalt();
    const h = await hashPin('4821', salt);
    expect(h).toMatch(/^[0-9a-f]{64}$/);
    expect(h).not.toContain('4821');
    expect(await verifyPin('4821', salt, h)).toBe(true);
    expect(await verifyPin('4822', salt, h)).toBe(false);
  });
  it('the same PIN hashes differently with a different salt', async () => {
    expect(await hashPin('1111', newSalt())).not.toBe(await hashPin('1111', newSalt()));
  });
  it('only four digits', () => {
    expect(isPin('1234')).toBe(true);
    expect(isPin('123')).toBe(false);
    expect(isPin('12a4')).toBe(false);
  });
  it('no PIN set never unlocks by accident', async () => {
    expect(await verifyPin('1234', null, null)).toBe(false);
  });
});
