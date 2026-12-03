import { chromium } from 'playwright';
const [, , src, out, w = '3072', h = '512'] = process.argv;
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: +h } });
await p.goto('file://' + src); await p.waitForTimeout(300); await p.screenshot({ path: out, type: 'jpeg', quality: 88 }); await b.close();
