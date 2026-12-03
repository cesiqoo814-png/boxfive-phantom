import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const cdp = await p.context().newCDPSession(p);
await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.5e6 / 8 * 4, uploadThroughput: 1e6 / 8 });   // ~6 Mbit/s
const t0 = Date.now();
await p.goto('http://127.0.0.1:8798/?lang=zh', { waitUntil: 'commit' });
let shown = false;
for (let i = 0; i < 80 && !shown; i++) {
  await p.waitForTimeout(150);
  const r = await p.evaluate(() => ({ fonts: document.documentElement.classList.contains('fonts'), noto: document.fonts.check('500 24px NotoSerifSC', '五号包厢'), corm: document.fonts.check('italic 20px Cormorant') })).catch(() => null);
  if (r && r.fonts) { shown = true; console.log(`title revealed at ${((Date.now() - t0) / 1000).toFixed(1)} s · NotoSerifSC loaded: ${r.noto} · Cormorant loaded: ${r.corm}`); }
}
await p.waitForTimeout(1200); await p.screenshot({ path: 'shots/fonts_first.jpg', type: 'jpeg', quality: 80 });
await b.close();
