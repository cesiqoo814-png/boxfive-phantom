import { chromium } from 'playwright';
const [, , url, sel, out, pre = ''] = process.argv;
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
await p.goto(url, { waitUntil: 'load' }); await p.waitForTimeout(500);
for (const s of pre.split('|').filter(Boolean)) { await p.evaluate((q) => document.querySelector(q).dispatchEvent(new MouseEvent('click', { bubbles: true })), s); await p.waitForTimeout(200); }
await p.locator(sel).first().screenshot({ path: out, type: 'jpeg', quality: 75 });
await b.close();
