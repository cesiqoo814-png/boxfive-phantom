// storyboard stills (real in-game frames, HUD hidden unless asked)
import { open, step, settle } from './lib.mjs';
const only = process.argv.slice(2);
const ST = [
  { id: 'b01_auction', q: 'scene=prologue', warm: 240 },
  { id: 'b02_restore', q: 'scene=prologue&ph=r', warm: 30 + 60 * 7 },
  { id: 'b03_restore2', q: 'scene=prologue&ph=r', warm: 30 + 60 * 12 },
  { id: 'b04_box5', q: 'scene=thinkofme&night=1', warm: 60 * 9 },
  { id: 'b05_letter', q: 'scene=thinkofme&night=1', warm: 60 * 9, cls: 'ui-marks', js: `(() => { const S = __ctx.cur(); const it = S.items.find((i) => i.id === 'note'); S.player.face(it.at, 1); S.player.lookPitch -= 0.05; __ctx.game.use(it, S, __ctx); })()`, steps: 70 },
  { id: 'b06_choice1', q: 'scene=thinkofme&night=1', warm: 60 * 9, cam: { pos: [-8.2, 6.9, 5.6], look: [-1.2, 2.2, -1.5], fov: 40, focus: 9 }, js: `(() => { const S = __ctx.cur(); const it = S.items.find((i) => i.id === 'note'); __ctx.game.use(it, S, __ctx); __ctx.ui.closeCard(); })()`, steps: 150 },
  { id: 'b07_mirror', q: 'scene=mirror&night=1&ph=open', warm: 60 * 9 },
  { id: 'b08_choice2', q: 'scene=mirror&night=1&ph=open', warm: 60 * 9, steps: 60 * 6 },
  { id: 'b09_lake', q: 'scene=lake&night=1', warm: 60 * 10, js: `(() => { __ctx.game.flag('siren', 'ears'); const S = __ctx.cur(); S._once.add('siren'); })()`, steps: 60 * 9 },
  { id: 'b10_lair', q: 'scene=lair&night=1', warm: 60 * 9 },
  { id: 'b11_choice3', q: 'scene=lair&night=1', warm: 60 * 8, cam: { pos: [1.4, 1.75, 2.6], look: [0.3, 1.45, -4.2], fov: 44, focus: 6 }, js: `(() => { const S = __ctx.cur(); S.player.pos.set(0.4, 0, -2.6); })()`, steps: 60 * 5 },
  { id: 'b12_map', q: 'scene=thinkofme&mode=roam&night=2', warm: 120, save: { night: 2, flags: { passage: true, box5: 'leave' }, E: 2, quests: { cesar: 0, salary: 0 } }, js: `(() => { const g = __ctx.game; g.openMap(); })()`, steps: 90 },
  { id: 'b13_roof', q: 'scene=roof&night=2', warm: 60 * 14 },
  { id: 'b14_masq', q: 'scene=masquerade&night=4', warm: 60 * 9, save: { night: 4, flags: { mask: 'white' } } },
  { id: 'b15_reddeath', q: 'scene=masquerade&night=4&ph=rd', warm: 60 * 9, save: { night: 4, flags: { mask: 'white' } } },
  { id: 'b16_cell', q: 'scene=cell&night=5', warm: 60 * 8, save: { night: 5 } },
  { id: 'b17_finale', q: 'scene=finale&night=5', warm: 60 * 8, save: { night: 5 } },
  { id: 'b18_choice5', q: 'scene=finale&night=5', warm: 60 * 8, cam: { pos: [2.9, 1.75, 4.4], look: [0.0, 1.35, -1.9], fov: 44, focus: 6 }, save: { night: 5, E: 4, flags: { box5: 'leave' }, items: ['manuscript'] }, js: `(() => { const S = __ctx.cur(); S.player.pos.set(0.4, 0, -0.6); })()`, steps: 60 * 4 },
  { id: 'b19_ending', q: 'scene=finale&night=5', warm: 60 * 3, save: { night: 5, endings: ['ring'], ever: { box5: ['leave'], mirror: ['take'], unmask: ['leave'], roof: ['stay'] }, everItems: ['musicbox', 'page1'], everQuests: ['salary'], letters: ['l1', 'l2', 'l5'], seen: ['rose', 'violin', 'apollo'] }, js: `__ctx.game.ending('mask')`, steps: 120 },
  { id: 'b20_tree', q: 'scene=finale&night=5', warm: 60 * 3, save: { night: 5, endings: ['ring', 'mask'], flags: { box5: 'leave', mirror: 'take', unmask: 'leave', roof: 'stay', redDeath: 'follow', auction: 'bid' }, ever: { auction: ['bid'], box5: ['leave', 'stay'], mirror: ['take'], siren: ['ears'], unmask: ['leave', 'take'], roof: ['stay'], redDeath: ['follow'], mask: ['white'] } }, js: `(() => { __ctx.game.ending('mask'); __ctx.game.openTree('mask'); })()`, steps: 90 },
];
for (const s of ST) {
  if (only.length && !only.some((o) => s.id.startsWith(o))) continue;
  const { browser, page, errs } = await open({ query: s.q, save: s.save });
  await settle(page, 2500);
  if (s.cls) await page.evaluate((c) => document.body.classList.add(...c.split(' ')), s.cls);
  await step(page, s.warm || 60); await settle(page, 500);
  if (s.cam) await page.evaluate((c) => { const S = window.__ctx.cur(); const u0 = S.update; S.update = (dt, ctx) => { u0(dt, ctx); const cam = S.camera; cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.fov = c.fov; cam.updateProjectionMatrix(); S.dof = { focus: c.focus || 5, aper: c.aper || 0 }; }; }, s.cam);
  if (s.js) await page.evaluate(s.js);
  if (s.steps) await step(page, s.steps);
  await settle(page, 300); await step(page, 2);
  await page.screenshot({ path: `../shots/${s.id}.jpg`, type: 'jpeg', quality: 88 });
  console.log(s.id, errs.length ? [...new Set(errs)].slice(0, 2).join(' | ') : 'ok');
  await browser.close();
}
