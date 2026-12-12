// Dev helper: node scripts/shot.mjs out.png [clicks...]  (expects `npm run preview` running)
import puppeteer from 'puppeteer-core';
const [out = '/tmp/pasina.png', ...steps] = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--headless=new', '--no-sandbox'] });
const p = await b.newPage();
await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
p.on('console', (m) => m.type() === 'error' && console.log('console error:', m.text()));
p.on('pageerror', (e) => console.log('pageerror:', e.message));
await p.goto('http://localhost:4183/', { waitUntil: 'networkidle0' });
for (const s of steps) {
  if (s === 'full') continue;
  if (s.startsWith('type:')) { const [sel, val] = s.slice(5).split('|'); await p.click(sel); await p.type(sel, val); continue; }
  if (s.startsWith('select:')) { const [sel, val] = s.slice(7).split('|'); await p.select(sel, val); continue; }
  if (s.startsWith('wait:')) { await new Promise((r) => setTimeout(r, +s.slice(5))); continue; }
  if (s.startsWith('eval:')) { await p.evaluate(s.slice(5)); continue; }
  const [sel, text] = s.split('|');
  const els = await p.$$(sel);
  let hit = null;
  for (const e of els) { const tx = await e.evaluate((n) => n.textContent); if (!text || tx.includes(text)) { hit = e; break; } }
  if (!hit) { console.log('missing', s); continue; }
  await hit.click(); await new Promise((r) => setTimeout(r, 250));
}
await p.screenshot({ path: out, fullPage: steps.includes('full') });
await b.close();
