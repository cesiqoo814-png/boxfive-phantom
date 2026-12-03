import { chromium } from 'playwright';
const [, , url, out, w = '1280', h = '900', full = '1'] = process.argv;
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await p.goto(url, { waitUntil: 'load' }); await p.waitForTimeout(800);
if (process.env.CLICK) for (const s of process.env.CLICK.split('|')) { await p.evaluate((q) => document.querySelector(q).dispatchEvent(new MouseEvent('click', { bubbles: true })), s); await p.waitForTimeout(300); }
await p.screenshot({ path: out, fullPage: full === '1', type: 'jpeg', quality: 70 });
console.log(errs.length ? errs.join('\n') : 'no errors', await p.evaluate(() => document.body.scrollHeight));
await b.close();
