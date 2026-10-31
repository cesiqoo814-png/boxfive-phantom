// Scripted interaction: node tools/play.mjs "scene=9" "wait:13000,click,wait:9500,click,shot:a,wait:4000,shot:b,wait:14000,shot:c" prefix
import { chromium } from 'playwright';
const [, , q, script, prefix = 'review/play'] = process.argv;
const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 300)));
await p.goto(`http://127.0.0.1:8795/?${q}&lang=both`); await p.waitForFunction(() => window.__ready, null, { timeout: 30000 });
for (const step of script.split(',')) {
  const [cmd, arg] = step.split(':');
  if (cmd === 'wait') await p.waitForTimeout(+arg);
  else if (cmd === 'click') { const [x, y] = (arg || '800/450').split('/').map(Number); await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.up(); }
  else if (cmd === 'move') { const [x, y] = arg.split('/').map(Number); await p.mouse.move(x, y, { steps: 8 }); }
  else if (cmd === 'key') { await p.keyboard.down(arg); await p.waitForTimeout(400); await p.keyboard.up(arg); }
  else if (cmd === 'shot') await p.screenshot({ path: `${prefix}-${arg}.png` });
}
console.log(errs.join('\n') || 'ok'); await b.close();
