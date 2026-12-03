import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.addInitScript(() => { localStorage.setItem('pho.save.v3', JSON.stringify({ v: 3, help: true, letters: [], seen: [], endings: [], snaps: {}, ever: {}, everItems: [], everQuests: [], flags: {} })); });
await p.goto('http://127.0.0.1:8797/?scene=fall&night=3&fixed&lang=zh', { waitUntil: 'load' });
await p.waitForFunction(() => window.__ready, null, { timeout: 30000 }); await p.waitForTimeout(3000);
await p.evaluate(() => { const S = window.__ctx.cur(); S.items.find((i) => i.id === 'chand').use(window.__ctx, {}); });
await p.waitForTimeout(800);
await p.evaluate(() => { const g = window.__ctx.game; g._obj = 'x'; g.goTo(window.__ctx.cur()); });
for (let i = 0; i < 4; i++) { await p.waitForTimeout(1000); console.log(await p.evaluate(() => { const S = window.__ctx.cur(), P = S.player.pos; return `t=${S.t.toFixed(1)} pos=(${P.x.toFixed(1)},${P.z.toFixed(1)}) fell=${S.fell > 0}`; })); }
await p.screenshot({ path: 'shots/fall_a.jpg', type: 'jpeg', quality: 75 }); await p.waitForTimeout(1300); await p.screenshot({ path: 'shots/fall_crash2.jpg', type: 'jpeg', quality: 75 });
await p.waitForTimeout(6000); await p.screenshot({ path: 'shots/fall_after2.jpg', type: 'jpeg', quality: 75 });
console.log(errs.length ? errs.join('\n') : 'no errors');
await b.close();
