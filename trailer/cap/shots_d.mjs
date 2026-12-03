// ACT 3 — the map, the roof, the masked ball, Red Death (V 61.57–78.23). Music: the groups of big chords.
const OPT = (i) => `document.querySelectorAll('.gchoice .opt')[${i}]`;
const PIN = (id) => `(() => { const r = window.__ctx.game.pins['${id}'].querySelector('circle.c').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`;
export const SHOTS = [
  { id: 'd01', query: 'scene=thinkofme&mode=roam&night=2', warm: 200, frames: 61,   // V 61.57–63.60 three chords: the whole opera house on one map, its open places lighting up
    save: { night: 2, flags: { box5: 'stay', warned: true, mirror: 'take', unmask: 'take', auction: 'let' }, E: -2, C: 1, quests: { salary: 0 }, letters: ['l1', 'l2'] },
    prep: `(() => { const g = window.__ctx.game; g.openMap(); g.sel = null; g.panel(); window.__pins = {}; for (const [id, p] of Object.entries(g.pins)) { window.__pins[id] = p.getAttribute('class'); } const M = document.getElementById('map'); for (const q of ['.mhead', '.mside', '.mleg', '.mx']) { const e = M.querySelector(q); if (e) e.style.display = 'none'; } const w = M.querySelector('.msvg'); w.style.transformOrigin = '50% 50%'; })()`, warm2: 60,
    cam: `(f, S, ctx) => { const k = __k(f, 0, 61, 'out'), g = ctx.game; __ptr(0, 0, false);
      document.querySelector('#map .msvg').style.transform = 'translateY(' + (2 - k * 1.5) + '%) scale(' + (1.0 + k * 0.1) + ')';
      const order = ['roof', 'box5', 'foyer', 'stage', 'office', 'dress', 'stable', 'lake', 'lair', 'cell'], at = [0, 17, 19, 21, 33, 35, 37, 99, 99, 99];
      order.forEach((id, i) => { const on = f >= at[i]; g.pins[id].setAttribute('class', on ? window.__pins[id] : 'pin lock'); }); }` },
  { id: 'd06', query: 'scene=office&mode=roam&night=2', save: { night: 2, quests: {} }, warm: 420, frames: 36,   // V 63.60–64.80 free to wander: the managers' office
    prep: `(() => { window.__ui('ui-marks'); })()`,
    cam: `(f, S, ctx) => { const k = __k(f, 0, 36, 'lin'); __set(S, __mix([0.9, 1.62, 4.3], [0.6, 1.6, 3.3], k), [-0.5, 1.2, -1.2], 50, 0); S.dof = { focus: 4.6 - k, aper: 0.06 }; ctx.grade.exposure = 1.25; }` },
  { id: 'd07', query: 'scene=stable&mode=roam&night=2', save: { night: 2, quests: {} }, warm: 420, frames: 36,   // V 64.80–66.00 the stables: a new side quest
    prep: `(() => { window.__ui('ui-marks', 'ui-toast'); })()`,
    events: { 2: `(() => { window.__ctx.game.quest('cesar', 0); })()` },
    cam: `(f, S, ctx) => { const k = __k(f, 0, 36, 'lin'); __set(S, __mix([0.5, 1.62, 7.0], [0.2, 1.6, 6.0], k), [-0.5, 1.15, -3], 52, 0); S.dof = { focus: 5, aper: 0.05 }; ctx.grade.exposure = 1.35; }` },
  { id: 'd02a', query: 'scene=roof&night=2', warm: 820, frames: 40,   // V 66.00–67.3 the lovers from the front; behind them a rose is picked up and the wind takes the petals wide across the sky
    prep: `(() => { const S = window.__ctx.cur(), C = S.cap, X = -0.9, Z = -4.6; C.rose.position.set(X, 0.03, Z); C.roseHit.position.set(X, 0.03, Z); S.items.find((i) => i.id === 'rose').at.set(X, 0.13, Z); S.player.pos.set(0.2, 0, -2.2);
      let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < C.pv.length; i++) { C.pp[i * 3] = X + (r() - 0.5) * 0.3; C.pp[i * 3 + 1] = 0.1; C.pp[i * 3 + 2] = Z + (r() - 0.5) * 0.3; C.pv[i].set((r() - 0.5) * 11 - 2.5, 1.0 + r() * 6.5, (r() - 0.4) * 5); }
      C.pg.attributes.position.needsUpdate = true; C.petals.frustumCulled = false; const T3 = window.__ctx.THREE, cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'); g.translate(32, 32); g.rotate(0.6); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 0, 26, 15, 0, 0, 7); g.fill();
      const M = C.petals.material; M.map = new T3.CanvasTexture(cv); M.alphaTest = 0.4; M.size = 0.13; M.color.setRGB(0.95, 0.04, 0.09); M.needsUpdate = true; window.__ui('ui-marks', 'ui-lab'); })()`,
    events: { 8: `(() => { const S = window.__ctx.cur(); window.__click(); S.cap.blow(window.__ctx); S._timers = []; window.__ts = 0.9; window.__ui(); })()` },
    cam: `(f, S, ctx) => { const k = __k(f, 0, 40, 'lin'), u = __k(f, 8, 40, 'io'); S.cap.ph.userData.dis(0);
      __set(S, __mix([1.6, 1.5, 2.4], [1.45, 1.55, 1.9], k), __mix([0.2, 1.75, -3.4], [0.2, 2.35, -3.4], u), 42, 0);
      const it = S.items.find((i) => i.id === 'rose'), sp = ctx.game.screenOf(it, S); const p = __path(f, [[0, 600, 470], [6, sp.x + 3, sp.y + 4], [8, sp.x + 3, sp.y + 4], [22, sp.x + 40, sp.y + 60]]); __ptr(p[0], p[1], f >= 2 && f < 22);
      S.dof = { focus: 5.6, aper: 0.05 }; ctx.grade.exposure = 1.12; }` },
  { id: 'd02b', query: 'scene=roof&night=2', warm: 820, frames: 51,   // V 66.9–68.63 the third chord: the one who listens, alone under the statue
    prep: `(() => { const S = window.__ctx.cur(); S.cap.blow(window.__ctx); S._timers = []; })()`, warm2: 150,
    cam: `(f, S, ctx) => { const k = __k(f, 0, 51, 'out'); S.cap.ph.userData.dis(0);
      __set(S, __mix([-1.7, 1.42, -5.6], [-2.5, 1.5, -6.8], k), [-5.4, 1.72, -11], 35 - k * 3, 0.02);
      S.dof = { focus: 6.4 - k * 1.4, aper: 0.1 }; ctx.grade.exposure = 1.1; }` },
  { id: 'd03', query: 'scene=masquerade&night=4', save: { night: 4, flags: { mask: 'white', unmask: 'take' } }, warm: 620, frames: 154,   // V 68.63–73.77 the masked ball (VO)
    cam: `(f, S, ctx) => { const k = __k(f, 0, 154, 'io');
      __set(S, __mix([-6.2, 0.85, 10.2], [1.2, 2.5, 7.2], k), __mix([1, 2.0, -3], [0, 3.4, -9], k), 52 - k * 6, 0);
      S.dof = { focus: 7, aper: 0.08 }; }` },
  { id: 'd04', query: 'scene=masquerade&night=4', save: { night: 4, flags: { mask: 'white', unmask: 'take' } }, warm: 620, frames: 59,    // V 73.77–75.73 four chords: Red Death, from the foot of the stairs
    prep: `(() => { const S = window.__ctx.cur(); S.cap.arrive(window.__ctx); S._timers = []; })()`, warm2: 54,
    cam: `(f, S, ctx) => { S.cap.rd.userData.dis(0);
      const C = [[0, 17, [0.0, 0.32, -1.3], [0, 4.5, -10.5], 47, 0], [17, 34, [0.5, 1.7, -5.0], [0, 5.2, -10.5], 41, 0.03], [34, 42, [-0.6, 2.8, -7.3], [0, 5.6, -10.5], 35, -0.04], [42, 59, [0.45, 3.55, -8.4], [0, 5.8, -10.52], 31, 0.05]];
      const c = C.find((q) => f >= q[0] && f < q[1]) || C[3], k = __k(f, c[0], c[1], 'lin'), d = [c[3][0] - c[2][0], c[3][1] - c[2][1], c[3][2] - c[2][2]];
      __set(S, [c[2][0] + d[0] * k * 0.035, c[2][1] + d[1] * k * 0.035, c[2][2] + d[2] * k * 0.035], c[3], c[4], c[5]);
      S.dof = { focus: Math.hypot(d[0], d[1], d[2]), aper: 0.06 }; ctx.grade.exposure = 1.25; }` },
  { id: 'd05', query: 'scene=masquerade&night=4', save: { night: 4, flags: { mask: 'white', unmask: 'take' } }, warm: 620, frames: 75,    // V 75.73–78.23 follow him, or stay in the light
    prep: `(() => { const S = window.__ctx.cur(); S.cap.arrive(window.__ctx); S._timers = []; })()`, warm2: 240,
    events: { 0: `(() => { const S = window.__ctx.cur(), ctx = window.__ctx; S.__ch = ctx.game.choice({ title: { zh: '红死神转身走上楼梯，消失在黑暗里。', en: 'Red Death turns, climbs the stairs, and vanishes into the dark.' }, options: [
        { id: 'follow', label: { zh: '跟上去', en: 'Follow him' }, note: { zh: '上楼', en: 'Up the stairs' } },
        { id: 'stay', label: { zh: '留在灯下', en: 'Stay in the light' }, note: { zh: '守着克里斯汀', en: 'Stay close to Christine' } }] }); })()`,
      42: `(() => { window.__click(); const b = ${OPT(0)}; b.classList.remove('hov'); b.click(); })()` },
    cam: `(f, S, ctx) => { const k = __k(f, 42, 75, 'in'), g = __k(f, 0, 42, 'lin'); S.cap.rd.userData.dis(Math.min(1, g * 1.1 + k));
      __set(S, __mix([0.2, 1.62, -1.2 - g * 0.3], [0.1, 3.3, -6.6], k), __mix([0, 4.6, -10.5], [0, 5.6, -11.5], k), 44 + k * 6, 0);
      const b = ${OPT(0)}; const c = b ? __ctr(b) : [400, 440];
      const p = __path(f, [[10, 760, 260], [32, c[0] + 24, c[1] + 6], [42, c[0] + 24, c[1] + 6], [58, c[0] + 50, c[1] + 80]]); __ptr(p[0], p[1], f >= 10 && f < 58); if (f < 42) __hov('.gchoice .opt');
      S.dof = { focus: 8, aper: 0.06 }; }` },
];
