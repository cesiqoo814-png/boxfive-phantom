// Screenshot scenes: node tools/shot.mjs "scene=1&t=5" out.png [w h] [extra wait ms]
import { chromium } from 'playwright';
const [, , q = 'scene=0', out = 'review/shot.png', w = '1600', h = '900', wait = '1500'] = process.argv;
const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: +w, height: +h } });
const errs = [];
p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text().slice(0, 400)); });
p.on('pageerror', (e) => errs.push('PAGEERROR: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')));
await p.goto(`${process.env.BASE||'http://127.0.0.1:'+(process.env.PORT||8795)}/?${q}&fixed&lang=both`, { waitUntil: 'load' });
await p.waitForFunction(() => window.__ready, null, { timeout: 30000 }).catch(() => errs.push('not ready'));
await p.waitForTimeout(+wait);
await p.screenshot({ path: out });
const fps = await p.evaluate(() => window.__ctx?.fps);
console.log('fps', fps?.toFixed?.(1), errs.length ? '\n' + [...new Set(errs)].slice(0, 12).join('\n') : 'no errors');
await b.close();
