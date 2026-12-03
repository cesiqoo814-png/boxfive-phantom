// screenshots without markers + the screen positions of the active markers
import { chromium } from 'playwright';
import fs from 'fs';
const out = '/Users/rentamac/Documents/phantom/review/marker-options/img/';
const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const shots = [
  { id: 'stage', q: 'scene=prologue&t=9', vp: { width: 1440, height: 810 } },
  { id: 'mirror', q: 'scene=mirror&mode=roam&night=2&t=4', vp: { width: 1440, height: 810 } },
  { id: 'foyer_m', q: 'scene=masquerade&mode=roam&night=2&t=4', vp: { width: 844, height: 390 }, mobile: true },
  { id: 'office_m', q: 'scene=office&mode=roam&night=2&t=4', vp: { width: 844, height: 390 }, mobile: true },
];
const data = {};
for (const s of shots) {
  const p = await b.newPage(s.mobile ? { viewport: s.vp, screen: s.vp, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: s.vp });
  await p.addInitScript(() => { localStorage.setItem('pho.save.v3', JSON.stringify({ v: 3, help: true, letters: [], seen: [], endings: [], snaps: {}, ever: {}, everItems: [], everQuests: [] })); });
  await p.goto('http://127.0.0.1:8797/?' + s.q + '&fixed&lang=zh&nosub', { waitUntil: 'load' });
  await p.waitForFunction(() => window.__ready, null, { timeout: 30000 });
  await p.addStyleTag({ content: '.gmarks,.gobj,.gbeacon,#sub,#hint,#chapter,.glab{display:none!important}' });
  if (s.look) await p.evaluate((id) => { const S = window.__ctx.cur(); const a = S.items.find((i) => i.id === 'christine').at.clone(); S.player.face(a, 1); S.player.lookPitch -= 0.42; S.player.lookYaw += 0.12; S.player.zoomK = 1.2; }, s.look);
  await p.waitForTimeout(3200);
  const pts = await p.evaluate(() => { const S = window.__ctx.cur(), g = window.__ctx.game, VP = window.__ctx.vp; const r = [];
    for (const it of S.items) { if (!it.mk || !it.mk.classList.contains('on')) continue; const sp = g.screenOf(it, S); r.push({ x: +(sp.x / VP.w * 100).toFixed(2), y: +(sp.y / VP.h * 100).toFixed(2), t: it.letter ? 'letter' : it.quest ? 'quest' : it.lines ? 'talk' : 'item', id: it.id }); }
    // where the objective diamond would sit (for the comparison)
    return r; });
  await p.screenshot({ path: out + s.id + '.jpg', type: 'jpeg', quality: 82 });
  data[s.id] = pts; console.log(s.id, pts.length, pts.map((x) => x.id + ':' + x.t).join(' '));
  await p.close();
}
fs.writeFileSync(out + '../points.json', JSON.stringify(data, null, 1));
await b.close();
