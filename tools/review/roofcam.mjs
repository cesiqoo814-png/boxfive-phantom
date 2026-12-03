import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
await p.addInitScript(() => { localStorage.setItem('pho.save.v3', JSON.stringify({ v: 3, help: true, letters: [], seen: [], endings: [], snaps: {}, ever: {}, everItems: [], everQuests: [], flags: {} })); });
await p.goto('http://127.0.0.1:8797/?scene=roof&mode=roam&night=3&fixed&lang=zh', { waitUntil: 'load' });
await p.waitForFunction(() => window.__ready, null, { timeout: 30000 }); await p.waitForTimeout(3500);
for (const id of ['hive', 'bees', 'page3', 'tele', 'lyre', 'apollo']) {
  const r = await p.evaluate((id) => { const S = window.__ctx.cur(), it = S.items.find((i) => i.id === id); if (!it) return id + ': none';
    S.player.pos.set(it.at.x + 1.2, 0, it.at.z + 1.2); S.player.lookPitch = 0; window.__ctx.ui.closeCard?.(); S.scope = false; S.player.shot(null);
    const before = S.player.lookPitch; it.done = false; window.__ctx.game.activate(it, S, window.__ctx); window.__ctx.ui.closeCard(); S.scope = false; S.player.shot(null);
    return `${id}: pitch ${before.toFixed(2)} → ${S.player.lookPitch.toFixed(2)} rad`; }, id);
  console.log(r); await p.waitForTimeout(300);
}
await b.close();
