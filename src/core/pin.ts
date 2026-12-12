// Optional 4-digit PIN. Only a salted SHA-256 hash is stored; the PIN itself never is.
// This keeps a curious room-mate out of the pay screen; it is not encryption of the data.

const hex = (buf: ArrayBuffer | Uint8Array) =>
  [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

export const isPin = (pin: string) => /^\d{4}$/.test(pin);

export function newSalt(): string {
  return hex(crypto.getRandomValues(new Uint8Array(16)));
}

export async function hashPin(pin: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`pasina:${salt}:${pin}`);
  return hex(await crypto.subtle.digest('SHA-256', data));
}

export async function verifyPin(pin: string, salt: string | null, hash: string | null): Promise<boolean> {
  if (!salt || !hash || !isPin(pin)) return false;
  return (await hashPin(pin, salt)) === hash;
}
