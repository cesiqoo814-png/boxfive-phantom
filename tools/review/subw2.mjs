import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await p.addInitScript(() => { localStorage.setItem('pho.save.v3', JSON.stringify({ v: 3, help: true, letters: [], seen: [], endings: [], snaps: {}, ever: {}, everItems: [], everQuests: [], flags: {} })); });
await p.goto('http://127.0.0.1:8797/?scene=thinkofme&night=1&lang=both', { waitUntil: 'load' });
await p.waitForFunction(() => window.__ready, null, { timeout: 30000 });
for (let i = 0; i < 9; i++) { await p.waitForTimeout(1000); console.log(await p.evaluate(() => { const c = document.getElementById('chapter').classList.contains('on'), s = document.getElementById('sub').classList.contains('on'), w = getComputedStyle(document.getElementById('where')).opacity; return `t=${window.__ctx.cur().t.toFixed(1)} chapter=${c} subtitle=${s} where=${(+w).toFixed(2)}`; })); }
await b.close();
