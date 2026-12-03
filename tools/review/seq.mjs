// what is on screen, second by second, after pressing Enter (first visit: no saved progress)
import { chromium } from 'playwright';
const mobile = process.argv[2] === '1';
const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage(mobile ? { viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } });
await p.goto('http://127.0.0.1:8797/?lang=zh', { waitUntil: 'load' });
await p.evaluate(() => localStorage.clear()); await p.reload({ waitUntil: 'load' });
await p.waitForFunction(() => window.__ready, null, { timeout: 30000 }); await p.waitForTimeout(1500);
await p.evaluate(() => document.getElementById('enter').click());
const st = () => p.evaluate(() => { const on = (s) => { const e = document.querySelector(s); return e && e.classList.contains('on') && getComputedStyle(e).opacity > 0.05; };
  const parts = []; if (document.body.classList.contains('xfade')) parts.push('转场'); if (on('#chapter')) parts.push('标题'); if (document.querySelector('.ghelp').classList.contains('open')) parts.push('怎么玩');
  if (on('#sub')) parts.push('字幕「' + document.querySelector('#sub').innerText.split('\n')[0].slice(0, 10) + '」'); if (on('.gobj')) parts.push('任务'); if (on('#hint')) parts.push('提示'); return parts.join(' + ') || '（空）'; });
for (let i = 1; i <= 9; i++) { await p.waitForTimeout(1000); console.log(i + 's', await st()); }
await p.evaluate(() => document.querySelector('.ghelp .hgo')?.click()); console.log('— 点「知道了」');
for (let i = 1; i <= 6; i++) { await p.waitForTimeout(1000); console.log('+' + i + 's', await st()); }
await b.close();
