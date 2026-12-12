// Renders public/icon.svg to the PNG sizes the manifest needs (run once; PNGs are committed).
import puppeteer from 'puppeteer-core';
import { readFileSync } from 'node:fs';
const svg = readFileSync('public/icon.svg', 'utf8');
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--headless=new', '--no-sandbox'] });
const p = await b.newPage();
for (const [size, name, pad] of [[192, 'icon-192.png', 0], [512, 'icon-512.png', 0], [512, 'icon-maskable.png', 0.1]]) {
  await p.setViewport({ width: size, height: size });
  const inner = Math.round(size * (1 - pad * 2));
  await p.setContent(`<body style="margin:0;background:#8f2a1c;display:grid;place-items:center;width:${size}px;height:${size}px">
    <div style="width:${inner}px;height:${inner}px">${svg.replace('<svg ', `<svg width="${inner}" height="${inner}" `).replace(pad ? 'rx="96"' : '__', 'rx="0"')}</div></body>`);
  await p.screenshot({ path: `public/${name}`, omitBackground: false });
}
await b.close();
