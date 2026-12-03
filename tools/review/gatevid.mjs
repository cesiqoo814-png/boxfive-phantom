// frames of the Enter dive: one every 0.25 s
import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 960, height: 540 } });
await p.goto('http://127.0.0.1:8797/?fixed&lang=zh', { waitUntil: 'load' });
await p.waitForFunction(() => window.__ready, null, { timeout: 30000 }); await p.waitForTimeout(2500);
await p.click('#enter');
for (let i = 0; i < 14; i++) { await p.screenshot({ path: `shots/gate_${String(i).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 60 }); await p.waitForTimeout(400); }
await b.close();
