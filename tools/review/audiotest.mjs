import { chromium } from 'playwright';
const port = process.argv[2] || '8798', mobile = process.argv[3] === '1';
const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage(mobile ? { viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ' ' + m.text().slice(0, 150)); });
await p.goto(`http://127.0.0.1:${port}/?lang=zh`, { waitUntil: 'load' });
await p.waitForFunction(() => window.__ready, null, { timeout: 30000 }); await p.waitForTimeout(1500);
if (mobile) { const r = await p.evaluate(() => { const e = document.getElementById('enter').getBoundingClientRect(); return [e.x + e.width / 2, e.y + e.height / 2]; }); await p.touchscreen.tap(r[0], r[1]); } else await p.click('#enter');
const probe = () => p.evaluate(() => { const a = window.__ctx.audio; if (!a.ac) return 'no AudioContext'; const d = new Float32Array(2048); a.an.getFloatTimeDomainData(d); let s = 0; for (const v of d) s += v * v;
  return `state=${a.ac.state} on=${a.on} master=${a.master.gain.value.toFixed(2)} duck=${a.duckG.gain.value.toFixed(2)} music=${a.cur?.name || '-'} amb=${a.ambCur?.name || '-'} rms=${Math.sqrt(s / d.length).toFixed(4)} scene=${window.__ctx.cur()?.def.id}`; });
for (let i = 0; i < 5; i++) { await p.waitForTimeout(1500); console.log(await probe()); }
await p.evaluate(() => { const g = window.__ctx.game; g.s.help = true; g.help.classList.remove('open'); const S = window.__ctx.cur(); S.items.find((i) => i.id === 'lot666').use(window.__ctx, {}); });
for (let i = 0; i < 3; i++) { await p.waitForTimeout(2000); console.log('restore', await probe()); }
await p.evaluate(() => window.__ctx.game.visit && (window.__ctx.game.s.night = 1, window.__ctx.game.visit('stage')));
for (let i = 0; i < 3; i++) { await p.waitForTimeout(2000); console.log('roam', await probe()); }
console.log(errs.length ? [...new Set(errs)].slice(0, 8).join('\n') : 'no errors');
await b.close();
