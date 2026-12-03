// simulate the system suspending audio, then a tap on a DOM button (not the canvas)
import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-angle=metal'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await p.goto('http://127.0.0.1:8797/?scene=thinkofme&mode=roam&night=2&lang=zh', { waitUntil: 'load' });
await p.waitForFunction(() => window.__ready, null, { timeout: 30000 }); await p.waitForTimeout(1200);
await p.touchscreen.tap(200, 420); await p.waitForTimeout(1000);
console.log('start:', await p.evaluate(() => window.__ctx.audio.ac.state + ' ' + window.__ctx.audio.cur?.name));
await p.evaluate(() => window.__ctx.audio.ac.suspend()); await p.waitForTimeout(400);
console.log('suspended:', await p.evaluate(() => window.__ctx.audio.ac.state));
const r = await p.evaluate(() => { const e = document.getElementById('mapBtn').getBoundingClientRect(); return [e.x + e.width / 2, e.y + e.height / 2]; });
await p.touchscreen.tap(r[0], r[1]); await p.waitForTimeout(600);
console.log('after tapping the map button:', await p.evaluate(() => window.__ctx.audio.ac.state));
await b.close();
