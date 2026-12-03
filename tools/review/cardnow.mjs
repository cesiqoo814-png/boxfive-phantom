import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await p.addInitScript(() => { localStorage.setItem('pho.save.v3', JSON.stringify({ v: 3, help: true, letters: [], seen: [], endings: [], snaps: {}, ever: {}, everItems: [], everQuests: [], flags: {} })); });
await p.goto('http://127.0.0.1:8797/?scene=prologue&t=9&fixed&lang=zh', { waitUntil: 'load' });
await p.waitForFunction(() => window.__ready, null, { timeout: 30000 }); await p.waitForTimeout(1500);
const r = await p.evaluate(() => { const S = window.__ctx.cur(), it = S.items.find((i) => i.id === 'lot663'); const P = S.player.pos; const d = Math.hypot(it.at.x - P.x, it.at.z - P.z).toFixed(1); window.__ctx.game.activate(it, S, window.__ctx); return `distance ${d} m → card open immediately: ${window.__ctx.ui.cardOpen}`; });
console.log(r); await b.close();
