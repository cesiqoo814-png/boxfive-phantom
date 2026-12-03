import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await p.addInitScript(() => { localStorage.setItem('pho.save.v3', JSON.stringify({ v: 3, help: true, letters: ['l1', 'l2'], seen: ['lot663', 'violin'], endings: ['mask'], snaps: {}, ever: {}, everItems: [], everQuests: [], flags: {} })); });
await p.goto('http://127.0.0.1:8797/?scene=thinkofme&mode=roam&night=2&fixed&lang=zh', { waitUntil: 'load' });
await p.waitForFunction(() => window.__ready, null, { timeout: 30000 }); await p.waitForTimeout(1500);
for (const [k, sel] of [[2, '[data-l]'], [3, '[data-c]']]) {
  await p.evaluate((k) => { const g = window.__ctx.game; window.__ctx.ui.closeCard(); g.ending('mask', true); g.openDetail(k); }, k); await p.waitForTimeout(600);
  await p.evaluate((sel) => document.querySelector('.gdet ' + sel).dispatchEvent(new MouseEvent('click', { bubbles: true })), sel); await p.waitForTimeout(900);
  console.log(k === 2 ? 'letter' : 'card', await p.evaluate(() => { const top = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return `detail open=${document.querySelector('.gdet').classList.contains('open')} card open=${window.__ctx.ui.cardOpen} topmost=${top.closest('#card') ? '#card' : top.closest('.gdet') ? '.gdet' : top.closest('.gend') ? '.gend' : top.tagName}`; }));
}
await b.close();
