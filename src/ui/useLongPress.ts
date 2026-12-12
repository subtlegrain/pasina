import { useRef } from 'preact/hooks';

/** Long-press (≈0.5 s) without breaking the normal tap. Also catches Android's context menu. */
export function useLongPress(onLong: () => void, onTap?: () => void, ms = 500) {
  const timer = useRef<number | null>(null);
  const fired = useRef(false);
  const start = useRef<[number, number]>([0, 0]);
  const clear = () => { if (timer.current !== null) { clearTimeout(timer.current); timer.current = null; } };
  return {
    onPointerDown: (e: PointerEvent) => {
      if (e.button !== 0) return;
      fired.current = false;
      start.current = [e.clientX, e.clientY];
      clear();
      timer.current = window.setTimeout(() => {
        fired.current = true;
        navigator.vibrate?.(15);
        onLong();
      }, ms);
    },
    onPointerMove: (e: PointerEvent) => {
      if (Math.abs(e.clientX - start.current[0]) + Math.abs(e.clientY - start.current[1]) > 12) clear();
    },
    onPointerUp: clear,
    onPointerCancel: clear,
    onPointerLeave: clear,
    onContextMenu: (e: Event) => {
      e.preventDefault();
      if (!fired.current) { clear(); fired.current = true; onLong(); }
    },
    onClick: () => {
      if (fired.current) { fired.current = false; return; }
      onTap?.();
    },
  };
}
