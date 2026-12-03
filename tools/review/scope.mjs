import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.addInitScript(() => { localStorage.setItem('pho.save.v3', JSON.stringify({ v: 3, help: true, letters: [], seen: [], endings: [], snaps: {}, ever: {}, everItems: [], everQuests: [], flags: {} })); });
await p.goto('http://127.0.0.1:8797/?scene=roof&mode=roam&night=3&fixed&lang=zh', { waitUntil: 'load' });
await p.waitForFunction(() => window.__ready, null, { timeout: 30000 }); await p.waitForTimeout(1500);
await p.touchscreen.tap(200, 400); await p.waitForTimeout(1500);   // first tap unlocks audio
console.log('music after roam visit:', await p.evaluate(() => window.__ctx.audio.cur?.name + ' bed=' + (window.__ctx.audio.bed || []).join(',')));
await p.evaluate(() => { const S = window.__ctx.cur(); window.__ctx.game.activate(S.items.find((i) => i.id === 'tele'), S, window.__ctx); });
for (let i = 0; i < 4; i++) { await p.waitForTimeout(1500); console.log(await p.evaluate(() => { const S = window.__ctx.cur(); return `scope=${!!S.scope} cine=${!!S.player.cine} walking=${!!S.player.target} closeup=${document.body.classList.contains('closeup')}`; })); }
await p.screenshot({ path: 'shots/scope.jpg', type: 'jpeg', quality: 70 });
await p.touchscreen.tap(200, 400); await p.waitForTimeout(800);
console.log('after tap:', await p.evaluate(() => { const S = window.__ctx.cur(); return `scope=${!!S.scope} cine=${!!S.player.cine}`; }));
console.log(errs.length ? errs.join('\n') : 'no errors');
await b.close();
