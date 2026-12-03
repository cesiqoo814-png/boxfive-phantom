// ACT 3 — the map, the roof, the masked ball, Red Death (V 61.57–78.23). Music: the groups of big chords.
const OPT = (i) => `document.querySelectorAll('.gchoice .opt')[${i}]`;
const PIN = (id) => `(() => { const r = window.__ctx.game.pins['${id}'].querySelector('circle.c').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`;
export const SHOTS = [
  { id: 'd01', query: 'scene=thinkofme&mode=roam&night=2', warm: 200, frames: 133,   // V 61.57–66.00 the map: a whole opera house to wander; tonight's story is on the roof
    save: { night: 2, flags: { box5: 'stay', warned: true, mirror: 'take', unmask: 'take', auction: 'let' }, E: -2, C: 1, quests: { cesar: 0, salary: 0 }, letters: ['l1', 'l2'] },
    prep: `(() => { window.__ctx.game.openMap(); })()`, warm2: 60,
    events: { 17: `(() => { window.__click(); window.__ctx.game.pick('stable'); })()`, 33: `(() => { window.__click(); window.__ctx.game.pick('stage'); })()`,
      94: `(() => { window.__click(); window.__ctx.game.pick('roof'); })()`, 126: `(() => { window.__click(); })()` },
    cam: `(f, S, ctx) => { const a = ${PIN('stable')}, b = ${PIN('stage')}, c = ${PIN('roof')}; const g = document.querySelector('#map .mgo'); const d = g ? __ctr(g) : [820, 380];
      const p = __path(f, [[0, 330, 250], [13, a[0] + 4, a[1] + 5], [17, a[0] + 4, a[1] + 5], [30, b[0] + 4, b[1] + 5], [36, b[0] + 4, b[1] + 5], [62, b[0] + 30, b[1] - 40], [88, c[0] + 4, c[1] + 5], [96, c[0] + 4, c[1] + 5], [120, d[0] + 10, d[1] + 4], [133, d[0] + 10, d[1] + 4]]); __ptr(p[0], p[1], true);
      if (g) g.classList.toggle('hov', f > 114); }` },
  { id: 'd02', query: 'scene=roof&night=2', warm: 820, frames: 79,   // V 66.00–68.63 three chords on the roof: Apollo over Paris / the lovers / the one who listens
    cam: `(f, S, ctx) => {
      if (f < 17) { const k = __k(f, 0, 17, 'lin'); __set(S, [7.2 - k * 0.3, 2.6, 7.0 - k * 0.4], [-4.2, 6.6, -13], 48, 0); S.dof = { focus: 14, aper: 0 }; }
      else if (f < 34) { const k = __k(f, 17, 34, 'lin'); __set(S, [3.6 - k * 0.15, 1.45, 1.6 - k * 0.2], [0.35, 1.25, -3], 36, 0); S.dof = { focus: 5.4, aper: 0.12 }; }
      else { const k = __k(f, 34, 79, 'out'); __set(S, [-1.9 - k * 0.4, 1.5, -5.9 - k * 0.7], [-5.4, 1.75, -11], 36 - k * 3, 0.03); S.dof = { focus: 6.0 - k * 0.6, aper: 0.12 }; S.cap.ph.userData.dis(0); } }` },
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
