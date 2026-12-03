import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1440, height: 810 } });
await p.addInitScript(() => { try { localStorage.setItem('pho.save.v3', JSON.stringify({ v: 3, help: true, letters: [], seen: [], endings: [], snaps: {}, ever: {}, everItems: [], everQuests: [] })); } catch (e) {} });
for (const q of ['scene=thinkofme&night=1&t=9', 'scene=lair&night=1&t=8', 'scene=masquerade&night=4&t=10', 'scene=mirror&night=1&t=10']) {
  await p.goto('http://127.0.0.1:8797/?' + q + '&fixed&lang=zh', { waitUntil: 'load' });
  await p.waitForFunction(() => window.__ready, null, { timeout: 30000 }); await p.waitForTimeout(2500);
  await p.screenshot({ path: 'shots/look_' + q.split('&')[0].split('=')[1] + '.jpg', type: 'jpeg', quality: 75 });
}
await b.close();
