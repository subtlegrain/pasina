// Draws a month-end card onto a canvas, ready to share as a PNG.
import type { FamilyCard, SupervisorCard } from '../core/cards';

const W = 1080;
const PAD = 60;
const F = '"Noto Sans Devanagari", system-ui, sans-serif';
const C = {
  paper: '#f6eee0', card: '#fffaf1', ink: '#22170f', ink2: '#574534', line: '#dccbb0',
  brick: '#8f2a1c', marigold: '#f0ac2a', leaf: '#2c6436', sick: '#9a2f55',
  rest: '#34457f', holiday: '#7a4f00', off: '#5d5347',
};
const KIND_COLOR: Record<string, string> = { work: C.leaf, rest: C.rest, holiday: C.holiday, off: C.off, sick: C.sick, none: C.line };

export async function fontsReady(): Promise<void> {
  try {
    await Promise.all([
      document.fonts.load(`700 40px ${F}`, 'कमाइ QAR 0'),
      document.fonts.load(`400 30px ${F}`, 'कमाइ QAR 0'),
    ]);
  } catch { /* draw with whatever is available */ }
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test;
  }
  if (cur) lines.push(cur);
  return lines;
}

type Op = (ctx: CanvasRenderingContext2D, y: number) => number; // returns height used

export function drawCard(card: SupervisorCard | FamilyCard): HTMLCanvasElement {
  const ops: Op[] = [];
  const font = (ctx: CanvasRenderingContext2D, size: number, bold = false) => { ctx.font = `${bold ? 700 : 400} ${size}px ${F}`; };

  // Header band
  ops.push((ctx, y) => {
    ctx.fillStyle = C.brick; ctx.fillRect(0, y, W, 150);
    ctx.fillStyle = '#fff'; font(ctx, 34, true); ctx.fillText('पसिना', PAD, y + 56);
    font(ctx, 46, true);
    const lines = wrap(ctx, card.title, W - PAD * 2);
    ctx.fillText(lines[0], PAD, y + 120);
    // dhaka-style triangle border
    for (let x = 0; x < W; x += 24) {
      ctx.fillStyle = C.marigold; ctx.fillRect(x, y + 150, 24, 14);
      ctx.fillStyle = C.brick; ctx.beginPath(); ctx.moveTo(x, y + 150); ctx.lineTo(x + 24, y + 150); ctx.lineTo(x + 12, y + 164); ctx.fill();
    }
    return 164;
  });
  ops.push((ctx, y) => { ctx.fillStyle = C.ink2; font(ctx, 32, true); ctx.fillText(card.month, PAD, y + 62); return 90; });

  // Stats box
  ops.push((ctx, y) => {
    const rowH = card.kind === 'family' ? 120 : 104;
    const h = card.stats.length * rowH + 20;
    ctx.fillStyle = C.ink; ctx.fillRect(PAD + 8, y + 8, W - PAD * 2, h);
    ctx.fillStyle = C.card; ctx.fillRect(PAD, y, W - PAD * 2, h);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.strokeRect(PAD, y, W - PAD * 2, h);
    card.stats.forEach((s, i) => {
      const yy = y + 10 + i * rowH;
      if (i > 0) { ctx.strokeStyle = C.line; ctx.lineWidth = 2; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.moveTo(PAD + 30, yy); ctx.lineTo(W - PAD - 30, yy); ctx.stroke(); ctx.setLineDash([]); }
      ctx.fillStyle = C.ink2; font(ctx, 30, true); ctx.textAlign = 'left'; ctx.fillText(s.label, PAD + 30, yy + 40);
      ctx.fillStyle = s.tone === 'short' ? C.sick : s.tone ? C.leaf : C.ink;
      font(ctx, card.kind === 'family' && i === 1 ? 60 : 50, true); ctx.textAlign = 'right';
      ctx.fillText(s.value, W - PAD - 30, yy + rowH - 22);
      ctx.textAlign = 'left';
    });
    return h + 40;
  });

  const para = (text: string, size = 30, color = C.ink, bold = false): Op => (ctx, y) => {
    font(ctx, size, bold); ctx.fillStyle = color;
    const lines = wrap(ctx, text, W - PAD * 2);
    lines.forEach((l, i) => ctx.fillText(l, PAD, y + size * 1.2 + i * size * 1.45));
    return lines.length * size * 1.45 + 10;
  };

  if (card.kind === 'supervisor') {
    for (const b of card.basis) ops.push(para(b, 28, C.ink2));
    ops.push(() => 20);
    const cols = [190, 390, 190, 190];
    const xs = cols.reduce<number[]>((a, w, i) => (a.push(i ? a[i - 1] + cols[i - 1] : PAD), a), []);
    const RH = 46;
    const row = (cells: string[], y: number, opts: { bold?: boolean; bg?: string; bar?: string } = {}) => (ctx: CanvasRenderingContext2D) => {
      if (opts.bg) { ctx.fillStyle = opts.bg; ctx.fillRect(PAD, y, W - PAD * 2, RH); }
      if (opts.bar) { ctx.fillStyle = opts.bar; ctx.fillRect(PAD, y, 8, RH); }
      font(ctx, 28, !!opts.bold); ctx.fillStyle = C.ink;
      cells.forEach((c, i) => {
        if (i >= 2) { ctx.textAlign = 'right'; ctx.fillText(c, xs[i] + cols[i] - 20, y + 33); ctx.textAlign = 'left'; }
        else ctx.fillText(c, xs[i] + 22, y + 33);
      });
    };
    ops.push((ctx, y) => {
      row(card.head, y, { bold: true, bg: C.line })(ctx);
      card.rows.forEach((r, i) => row(r.cells, y + RH * (i + 1), { bg: i % 2 ? '#fbf3e6' : C.card, bar: KIND_COLOR[r.kind] })(ctx));
      const ty = y + RH * (card.rows.length + 1);
      ctx.fillStyle = C.ink; ctx.fillRect(PAD, ty, W - PAD * 2, 3);
      row(card.total, ty + 3, { bold: true })(ctx);
      return RH * (card.rows.length + 2) + 30;
    });
  } else {
    for (const l of card.lines) ops.push(para(l, 32, C.ink, false));
    if (card.sent.length) {
      ops.push(() => 16);
      ops.push(para(card.sent[0], 34, C.brick, true));
      for (const l of card.sent.slice(1)) ops.push(para('• ' + l, 28, C.ink2));
    }
    ops.push(() => 20);
  }
  ops.push((ctx, y) => {
    ctx.fillStyle = C.line; ctx.fillRect(PAD, y, W - PAD * 2, 2);
    return para(card.footer, 24, C.ink2)(ctx, y + 10) + 40;
  });

  // Measure with a scratch canvas, then draw for real.
  const scratch = document.createElement('canvas').getContext('2d')!;
  let H = 0;
  scratch.canvas.width = W; scratch.canvas.height = 10;
  for (const op of ops) H += op(scratch, H);
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = Math.ceil(H);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = C.paper; ctx.fillRect(0, 0, W, canvas.height);
  ctx.textBaseline = 'alphabetic';
  let y = 0;
  for (const op of ops) y += op(ctx, y);
  return canvas;
}
