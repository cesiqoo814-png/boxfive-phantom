// Batch screenshots: node batch.mjs "0:4,1:8,..." outdir [w h]
import { chromium } from 'playwright';
const [, , list, out = 'shots', w = '1440', h = '810'] = process.argv;
const base = `http://127.0.0.1:${process.env.PORT || 8797}`;
const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
for (const spec of list.split(',')) {
  const [sc, t, extra = ''] = spec.split(':');
  const p = await b.newPage({ viewport: { width: +w, height: +h } });
  const errs = [];
  p.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message));
  p.on('console', (m) => { if (m.type() === 'error') errs.push('ERR ' + m.text().slice(0, 200)); });
  await p.goto(`${base}/?scene=${sc}&t=${t}&fixed&lang=zh${extra ? '&' + extra : ''}`, { waitUntil: 'load' });
  await p.waitForFunction(() => window.__ready, null, { timeout: 30000 }).catch(() => errs.push('not ready'));
  await p.waitForTimeout(2500);
  const f = `${out}/s${sc}_t${t}${extra ? '_' + extra.replace(/[^a-z0-9]/gi, '') : ''}.jpg`;
  await p.screenshot({ path: f, type: 'jpeg', quality: 82 });
  console.log(f, errs.length ? [...new Set(errs)].join(' | ') : 'ok');
  await p.close();
}
await b.close();
