import { chromium } from 'playwright';
const b = await chromium.launch();
for (const js of [false, true]) {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, javaScriptEnabled: js });
  await p.goto('http://127.0.0.1:8798/', { waitUntil: 'load' }); await p.waitForTimeout(js ? 300 : 1200);
  await p.screenshot({ path: `shots/boot_${js ? 'js' : 'nojs'}.jpg`, type: 'jpeg', quality: 75 }); await p.close();
}
await b.close();
