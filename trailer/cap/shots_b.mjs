// ACT 1 — 1911 → 1881 (V 17.43–37.47). Music: the three running phrases, then the first block of chords.
const NOTE = `S.items.find((i) => i.id === 'note')`;
export const SHOTS = [
  { id: 'b01', query: 'scene=prologue', warm: 420, frames: 152,   // V 17.43–22.50 Lot 666: click to light it; the sheet flies off
    prep: `(() => { const S = window.__ctx.cur(); S.player.pos.set(0.2, 0, -0.4); window.__ui('ui-marks', 'ui-lab'); window.__ts = 1; })()`,
    events: { 30: `(() => { const S = window.__ctx.cur(), it = S.items.find((i) => i.id === 'lot666'); window.__click(); window.__ctx.game.use(it, S, window.__ctx); window.__ts = 1.5; })()`,
      44: `window.__ui()` },
    cam: `(f, S, ctx) => { const k = __k(f, 30, 152, 'io');
      __set(S, __mix([-1.9, 1.75, 1.7], [-2.6, 1.6, 3.6], k), __mix([0.3, 4.2, -5.2], [0.4, 5.6, -5.0], k), 52 + k * 5, 0);
      const it = S.items.find((i) => i.id === 'lot666'), sp = ctx.game.screenOf(it, S);
      const p = __path(f, [[0, 800, 470], [20, sp.x + 3, sp.y + 4], [30, sp.x + 3, sp.y + 4], [44, sp.x + 40, sp.y + 60]]); __ptr(p[0], p[1], f < 44);
      S.dof = { focus: 7, aper: 0.05 }; }` },
  { id: 'b02', query: 'scene=prologue', warm: 420, frames: 151,   // V 22.50–27.53 it rises back to the dome; colour and the house lights return
    prep: `(() => { const S = window.__ctx.cur(), it = S.items.find((i) => i.id === 'lot666'); S.player.pos.set(0.2, 0, -0.4); window.__ctx.game.use(it, S, window.__ctx); window.__ts = 1; })()`,
    warm2: 366,
    events: { 0: `window.__ts = 1.5` },
    cam: `(f, S, ctx) => { const k = __k(f, 0, 151, 'io');
      __set(S, __mix([0, 13.4, 23.3], [0, 13.05, 22.1], k), __mix([0, 9.6, 5], [0, 11.1, 8], k), 47.5 - k * 4, 0);
      S.dof = { focus: 14, aper: 0 }; }` },
  { id: 'b03', query: 'scene=thinkofme&night=1', warm: 560, frames: 75,   // V 27.53–30.03 1881: Christine, from Box Five
    cam: `(f, S, ctx) => { const k = __k(f, 0, 75, 'out'); __halos(S, S.cap.A);
      __set(S, __mix([-10.25, 4.64, 5.25], [-9.8, 4.52, 4.8], k), [-1.2, 2.25, -1.5], 33 - k * 5, 0);
      S.dof = { focus: 11, aper: 0.02 }; }` },
  { id: 'b04', query: 'scene=thinkofme&night=1', warm: 560, frames: 127,  // V 30.03–34.27 the empty chair: a sealed letter (VO reads it)
    prep: `(() => { window.__ui('ui-marks', 'ui-lab', 'ui-card'); })()`,
    events: { 30: `(() => { const S = window.__ctx.cur(), it = ${NOTE}; window.__click(); window.__ctx.game.use(it, S, window.__ctx); })()`, 40: `window.__ui('ui-card')` },
    cam: `(f, S, ctx) => { const k = __k(f, 0, 127, 'out'); __halos(S, S.cap.A);
      __set(S, __mix([-10.0, 4.5, 6.35], [-10.03, 4.42, 6.22], k), [-10.17, 3.78, 5.4], 41, 0);
      const it = ${NOTE}, sp = ctx.game.screenOf(it, S);
      const p = __path(f, [[0, 620, 380], [20, sp.x + 2, sp.y + 3], [30, sp.x + 2, sp.y + 3], [50, sp.x + 60, sp.y + 90]]); __ptr(p[0], p[1], f < 52);
      S.dof = { focus: 0.85, aper: 0.1 }; }` },
  { id: 'b05', query: 'scene=thinkofme&night=1', warm: 560, frames: 96,   // V 34.27–37.47 chords: the first choice — "This is his seat."
    prep: `(() => { const S = window.__ctx.cur(), G = window.__ctx.game, it = ${NOTE}; G.use(it, S, window.__ctx); window.__ctx.ui.closeCard(); S._timers = []; G._tq = []; })()`,
    warm2: 240,
    events: { 0: `(() => { const S = window.__ctx.cur(); window.__ui('ui-toast'); S.cap.decide(window.__ctx); })()`,
      46: `(() => { window.__click(); const b = document.querySelectorAll('.gchoice .opt')[1]; b.classList.remove('hov'); b.click(); })()` },
    cam: `(f, S, ctx) => { const k = __k(f, 0, 96, 'lin'); __halos(S, S.cap.A);
      __set(S, __mix([-10.3, 4.74, 5.4], [-10.12, 4.68, 5.2], k), [-1.2, 0.75, -1.5], 37 - k * 1.5, 0);
      const o = document.querySelectorAll('.gchoice .opt'); const c0 = o[0] ? __ctr(o[0]) : [400, 440], c1 = o[1] ? __ctr(o[1]) : [620, 440];
      const p = __path(f, [[10, 800, 250], [26, c0[0] + 30, c0[1] + 8], [33, c0[0] + 30, c0[1] + 8], [42, c1[0] + 16, c1[1] + 8], [46, c1[0] + 16, c1[1] + 8], [64, c1[0] + 40, c1[1] + 90]]); __ptr(p[0], p[1], f >= 10 && f < 66); if (f < 46) __hov('.gchoice .opt');
      S.dof = { focus: 11, aper: 0.02 }; }` },
];
