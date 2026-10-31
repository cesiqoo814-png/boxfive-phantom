// Screenshot any page path: node tools/shotpage.mjs "dev/figs.html" out.png [w h]
import { chromium } from 'playwright';
const [, , path = 'dev/figs.html', out = 'review/page.png', w = '1600', h = '900'] = process.argv;
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: +h } });
p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
await p.goto(`http://127.0.0.1:${process.env.PORT || 8795}/${path}`, { waitUntil: 'load' });
await p.waitForFunction(() => window.__ready, null, { timeout: 15000 }).catch(() => console.log('not ready'));
await p.waitForTimeout(600); await p.screenshot({ path: out }); await b.close();
