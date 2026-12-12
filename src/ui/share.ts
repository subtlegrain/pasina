// Share a PNG, then fall back to text, then to the clipboard. Every call can throw
// (sandboxed iframes, old browsers), so each step is guarded.
export type ShareResult = 'shared' | 'text' | 'copied' | 'cancelled' | 'blocked';

const isAbort = (e: unknown) => e instanceof DOMException && e.name === 'AbortError';

export async function shareCard(blob: Blob | null, text: string, filename: string): Promise<ShareResult> {
  if (blob) {
    try {
      const file = new File([blob], filename, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text });
        return 'shared';
      }
    } catch (e) {
      if (isAbort(e)) return 'cancelled';
    }
  }
  try {
    if (navigator.share) { await navigator.share({ text }); return 'text'; }
  } catch (e) {
    if (isAbort(e)) return 'cancelled';
  }
  return (await copyText(text)) ? 'copied' : 'blocked';
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch { return false; }
  }
}

export function canvasBlob(c: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((res) => { try { c.toBlob((b) => res(b), 'image/png'); } catch { res(null); } });
}
