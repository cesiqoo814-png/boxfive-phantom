import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
for (const [q, wait] of [['scene=thinkofme&night=1&t=19', 0], ['scene=fall&night=3&t=3', 0]]) {
  await p.goto('http://127.0.0.1:8797/?' + q + '&fixed&lang=zh', { waitUntil: 'load' });
  await p.waitForFunction(() => window.__ready, null, { timeout: 30000 }); await p.waitForTimeout(1200);
  await p.evaluate(() => { const g = window.__ctx.game; g.s.help = true; g.help.classList.remove('open'); const S = window.__ctx.cur(); S.player.lookYaw += 2.2; });
  await p.waitForTimeout(800);
  await p.evaluate(() => { const S = window.__ctx.cur(); const it = S.items.find((i) => i.id === 'note' || i.id === 'chand'); if (!S.goal) S.goal = it.at.clone(); window.__ctx.game._obj = 'x'; window.__ctx.game.goTo(S); });
  await p.waitForTimeout(3000);
  const r = await p.evaluate(() => { const S = window.__ctx.cur(); const g = (typeof S.goal === 'function' ? S.goal() : S.goal).clone(); g.project(S.camera); return [g.x.toFixed(2), g.y.toFixed(2), g.z < 1]; });
  console.log(q.split('&')[0], 'goal on screen (ndc x,y, in front):', r.join(' '));
  await p.screenshot({ path: 'shots/goto_' + q.split('&')[0].split('=')[1] + '.jpg', type: 'jpeg', quality: 70 });
}
await b.close();
