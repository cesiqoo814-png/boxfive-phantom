import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
for (const off of [0, 40]) {
  await p.goto('http://127.0.0.1:8797/?scene=prologue&t=9&fixed&lang=zh', { waitUntil: 'load' });
  await p.waitForFunction(() => window.__ready, null, { timeout: 30000 }); await p.waitForTimeout(1500);
  await p.evaluate(() => { const g = window.__ctx.game; g.s.help = true; g.help.classList.remove('open'); const S = window.__ctx.cur(); S.player.face(S.items.find((i) => i.id === 'lot666').at, 1); });
  await p.waitForTimeout(1500);
  const r = await p.evaluate(() => { const it = window.__ctx.cur().items.find((i) => i.id === 'lot666'); const b = it.mk.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, on: it.mk.classList.contains('on') }; });
  await p.touchscreen.tap(r.x + off, r.y);
  await p.waitForTimeout(800);
  console.log('offset', off, 'marker on', r.on, '→ phase', await p.evaluate(() => window.__ctx.cur().phase));
}
console.log(errs.length ? errs.join('\n') : 'no errors');
await b.close();
