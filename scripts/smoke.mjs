// Smoke test: real Chrome at 390×844 against `vite preview`, the daily loop, then offline reload.
// Usage: npm run build && npm run smoke
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const PORT = 4183;
const URL = `http://localhost:${PORT}/`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fail = (m) => { throw new Error(m); };

const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
let browser;
const errors = [];
try {
  for (let i = 0; i < 50; i++) { try { await fetch(URL); break; } catch { await sleep(200); } }
  browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--headless=new', '--no-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));

  const click = async (sel, text) => {
    if (process.env.DEBUG) console.log('click', sel, text ?? '');
    const ok = await page.evaluate((sel, text) => {
      const el = [...document.querySelectorAll(sel)].find((e) => !text || e.textContent.includes(text));
      if (!el) return false;
      el.click(); return true;
    }, sel, text);
    if (!ok) fail(`no ${sel} containing "${text}"`);
    await sleep(200);
  };
  const type = async (sel, val) => { await page.click(sel); await page.type(sel, val); };
  const text = (sel) => page.$eval(sel, (e) => e.textContent.trim());

  if (process.env.DEBUG) console.log('goto');
  await page.goto(URL, { waitUntil: 'load' });
  if (process.env.DEBUG) console.log('loaded');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  // The SW claims the page once it activates (autoUpdate); wait for that, then settle.
  if (process.env.DEBUG) console.log('sw ready');
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, { timeout: 20000 });
  await sleep(800);
  await page.waitForSelector('.shift');

  // Honest empty state on first open
  const hint = await text('.hint.first');
  if (!hint.includes('घण्टा ड्युटी')) fail('empty-state hint missing: ' + hint);

  // 1. Contract
  await click('.tab', 'हिसाब');
  await page.select('#cf-currency', 'QAR');
  await type('#cf-basic', '1200');
  await type('#cf-divisor', '240');
  await type('#cf-mN', '1.25');
  await page.select('#cf-rest', '5');
  await click('button[type=submit]', 'करार');
  await page.waitForSelector('[data-testid=expected]');

  // 2. Daily loop: 8 hours + 2 OT
  await click('.tab', 'डायरी');
  await click('.shift');
  await click('.chip', '+२');
  const row = await text('.row.active .sum');
  if (row !== '८ घण्टा + OT २') fail('today row shows: ' + row);
  await page.waitForFunction(() => document.querySelector('.saved')?.textContent.includes('सेभ'));
  mkdirSync('docs', { recursive: true });
  await page.screenshot({ path: 'docs/screenshot.png' });

  // 3. Expected pay: 1200 + 2 h × (1200/240) × 1.25 = 1212.50
  await click('.tab', 'हिसाब');
  const expected = await text('[data-testid=expected]');
  if (expected !== 'QAR १,२१२.५०') fail('expected pay: ' + expected);
  await type('[data-testid=payslip]', '1150');
  await page.keyboard.press('Tab');
  await sleep(300);
  await page.screenshot({ path: 'docs/pay.png' });
  await click('.share-btn', 'घर');
  await page.waitForSelector('.sheet input[inputmode=decimal]');
  await type('.sheet input[inputmode=decimal]', '36.85');
  await page.waitForSelector('.preview img');
  await sleep(500);
  await page.screenshot({ path: 'docs/family-card.png' });
  await page.keyboard.press('Escape');

  // 4. Offline reload: data must still be there
  await page.setOfflineMode(true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.row.active .sum', { timeout: 10000 });
  const offRow = await text('.row.active .sum');
  if (offRow !== '८ घण्टा + OT २') fail('offline row: ' + offRow);
  await click('.tab', 'हिसाब');
  const offExp = await text('[data-testid=expected]');
  if (offExp !== 'QAR १,२१२.५०') fail('offline expected: ' + offExp);
  const fontOk = await page.evaluate(() => document.fonts.check('700 20px "Noto Sans Devanagari"', 'पसिना'));
  if (!fontOk) fail('Devanagari font not available offline');

  // 5. Language toggle persists
  await page.setOfflineMode(false);
  await click('.tab', 'सेटिङ');
  await click('.toggle', 'English');
  if (process.env.DEBUG) console.log('reload');
  await page.reload({ waitUntil: 'load' });
  if (process.env.DEBUG) console.log('reloaded');
  await page.waitForSelector('.tab.on');
  const tab = await text('.tab.on');
  if (!tab.includes('Diary')) fail('English did not persist: ' + tab);

  if (errors.length) fail('console errors:\n' + errors.join('\n'));
  console.log('SMOKE OK: contract → 8+2 h → QAR 1,212.50 → offline reload kept it; 0 console errors');
} catch (e) {
  console.error('SMOKE FAILED:', e.message);
  if (errors.length) console.error(errors.join('\n'));
  process.exitCode = 1;
} finally {
  if (process.env.DEBUG) console.log('closing');
  await browser?.close();
  if (process.env.DEBUG) console.log('closed');
  server.kill();
}
