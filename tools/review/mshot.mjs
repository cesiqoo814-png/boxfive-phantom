// node mshot.mjs "<query>" out.jpg [mobile=1] [clicks sel|sel] [wait]
import { chromium } from 'playwright';
const [, , q, out, mobile = '0', clicks = '', wait = '2500'] = process.argv;
const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const opts = mobile === '1' ? { viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 810 } };
const p = await b.newPage(opts);
const errs = []; p.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', (m) => { if (m.type() === 'error') errs.push('ERR ' + m.text().slice(0, 200)); });
await p.goto(`http://127.0.0.1:${process.env.PORT || 8797}/?${q}`, { waitUntil: 'load' });
await p.waitForFunction(() => window.__ready, null, { timeout: 30000 }).catch(() => errs.push('not ready'));
await p.waitForTimeout(+wait);
for (const c of clicks.split('|').filter(Boolean)) { await p.evaluate((s) => { const e = document.querySelector(s); if (!e) throw new Error('no ' + s); e.dispatchEvent(new MouseEvent('click', { bubbles: true })); }, c).catch((e) => errs.push(String(e))); await p.waitForTimeout(700); }
await p.screenshot({ path: out, type: 'jpeg', quality: 80 });
console.log(out, errs.length ? [...new Set(errs)].join('\n') : 'ok', await p.evaluate(() => [document.body.className, innerWidth, innerHeight].join(' ')));
await b.close();
