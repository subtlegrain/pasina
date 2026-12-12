import LZString from 'lz-string';
import type { State } from './model';
import { normalizeState } from './normalize';

const APP = 'pasina';
const CODE_PREFIX = 'PASINA1:';
/** Rough limit for a QR code that a phone camera still reads easily. */
export const QR_LIMIT = 2000;

export function exportJSON(s: State, now = new Date()): string {
  return JSON.stringify({ app: APP, exported: now.toISOString(), state: s });
}

export function importJSON(text: string): State {
  const raw = JSON.parse(text);
  if (!raw || raw.app !== APP || !raw.state) throw new Error('not-pasina');
  return normalizeState(raw.state);
}

export function toCode(s: State): string {
  return CODE_PREFIX + LZString.compressToEncodedURIComponent(JSON.stringify(s));
}

export function fromCode(code: string): State {
  const clean = code.trim().replace(/\s+/g, '');
  if (!clean.startsWith(CODE_PREFIX)) throw new Error('not-pasina');
  const json = LZString.decompressFromEncodedURIComponent(clean.slice(CODE_PREFIX.length));
  if (!json) throw new Error('broken');
  return normalizeState(JSON.parse(json));
}
