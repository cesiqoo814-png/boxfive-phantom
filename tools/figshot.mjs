import { chromium } from 'playwright';
const [, , q = 'f=CHRISTINE_STAR', out = 'review/fig.png'] = process.argv;
const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1500, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 300)));
await p.goto(`http://127.0.0.1:8795/dev/fig.html?${q}`); await p.waitForFunction(() => window.__ready, null, { timeout: 20000 }).catch(() => errs.push('timeout'));
await p.waitForTimeout(500); await p.screenshot({ path: out }); console.log(errs.join('\n') || 'ok'); await b.close();
