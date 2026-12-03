// follow the Red Death to the landing, tap through the Persian's lines, check it moves on to night five
import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.addInitScript(() => { localStorage.setItem('pho.save.v3', JSON.stringify({ v: 3, help: true, letters: [], seen: [], endings: [], snaps: {}, ever: {}, everItems: [], everQuests: [], flags: { mask: 'white' }, night: 4 })); });
await p.goto('http://127.0.0.1:8797/?scene=masquerade&night=4&fixed&lang=zh', { waitUntil: 'load' });
await p.waitForFunction(() => window.__ready, null, { timeout: 30000 }); await p.waitForTimeout(1500);
await p.evaluate(() => { const S = window.__ctx.cur(); S.climb = true; S.player.pos.set(0, 0, -8.5); });
const t0 = Date.now(); let lines = [];
for (let i = 0; i < 12; i++) {
  await p.waitForTimeout(900);
  const st = await p.evaluate(() => ({ id: window.__ctx.cur().def.id, sub: document.querySelector('#sub').innerText.slice(0, 18), night: window.__ctx.game.s.night }));
  lines.push(`${((Date.now() - t0) / 1000).toFixed(1)}s ${st.id} n${st.night} ${st.sub}`);
  if (st.id !== 'masquerade' || st.night === 5) break;
  await p.touchscreen.tap(200, 300);   // tap the scene to advance
}
console.log(lines.join('\n')); console.log(errs.length ? errs.join('\n') : 'no errors');
await b.close();
