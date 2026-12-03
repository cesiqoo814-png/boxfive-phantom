// print anchors (player, items, key objects) of each scene for camera design
import { open, step, settle } from './lib.mjs';
const SC = [['prologue', ''], ['thinkofme', 'night=1'], ['mirror', 'night=1'], ['lake', 'night=1'], ['lair', 'night=1'], ['roof', 'night=2'], ['masquerade', 'night=4'], ['cell', 'night=5'], ['finale', 'night=5'], ['gate', '']];
for (const [id, q] of SC) {
  const { browser, page } = await open({ query: `scene=${id}&${q}` });
  await settle(page, 1500); await step(page, 30);
  const r = await page.evaluate(() => { const S = __ctx.cur(), P = S.player, f = (v) => v ? [v.x, v.y, v.z].map((n) => +n.toFixed(2)).join(',') : '-';
    const cam = S.camera; const items = (S.items || []).map((i) => `${i.id}@${f(i.at)}`).join('  ');
    return `player ${P ? f(P.pos) + ' eye ' + P.eye + ' yaw ' + P.yaw.toFixed(2) + ' pitch ' + P.pitch.toFixed(2) : '-'} | cam ${f(cam.position)} fov ${cam.fov.toFixed(0)}\n   ${items}`; });
  console.log('== ' + id + ': ' + r);
  await browser.close();
}
