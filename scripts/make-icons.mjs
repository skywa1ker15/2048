// Renders public/icon.svg into the PNG icons used by the PWA manifest and the Android build.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { readFileSync, mkdirSync } from 'node:fs';
const svg = readFileSync(new URL('../public/icon.svg', import.meta.url), 'utf8');
const out = process.argv[2] ?? 'public';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage();
const jobs = [
  ['icon-192.png', 192, false], ['icon-512.png', 512, false], ['apple-touch-icon.png', 180, false],
  ['icon-maskable-512.png', 512, true], ['icon-foreground-432.png', 432, 'fg']
];
for (const [name, size, mode] of jobs) {
  const inner = mode ? svg.replace('<rect width="512" height="512" rx="112" fill="url(#bg)"/>', mode === 'fg' ? '' : '<rect width="512" height="512" fill="url(#bg)"/>') : svg;
  const scale = mode ? 0.72 : 1;
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0;background:${mode === 'fg' ? 'transparent' : (mode ? '#0b0614' : 'transparent')}"><div style="width:${size}px;height:${size}px;display:grid;place-items:center">${inner.replace('<svg ', `<svg width="${size * scale}" height="${size * scale}" `)}</div></body></html>`);
  await page.screenshot({ path: `${out}/${name}`, omitBackground: !mode || mode === 'fg' });
}
await browser.close();
console.log('icons written to', out);
