// ACT 4 — the mirror room, the last choice, the empty chair, the title (V 82.10–110.50). Music: the last run, the long quiet passage, the final chords.
const OPT = (i) => `document.querySelectorAll('.gchoice .opt')[${i}]`;
const NOTE = `S.items.find((i) => i.id === 'note')`;
const N5 = { night: 5, E: 0, C: 0, R: 0, flags: { box5: 'leave', mirror: 'take', unmask: 'take', redDeath: 'follow', raoulTrapped: true } };
export const SHOTS = [
  { id: 'e01', query: 'scene=cell&night=5', save: N5, warm: 430, frames: 70,    // V 82.10–84.43 six walls of mirror: one iron tree becomes a forest
    cam: `(f, S, ctx) => { const k = __k(f, 0, 70, 'lin'), a = 0.55 + k * 0.5;
      __set(S, [Math.sin(a) * 2.0, 1.5 + k * 0.1, Math.cos(a) * 2.0], [-0.5, 1.95, -0.7], 60, 0.02);
      S.dof = { focus: 3, aper: 0.06 }; }` },
  { id: 'e02', query: 'scene=cell&night=5', save: N5, warm: 430, frames: 142,   // V 84.43–89.17 the scorpion or the grasshopper — the wrong one, on the chord
    events: { 0: `(() => { const S = window.__ctx.cur(); S.cap.decide(window.__ctx); })()`,
      92: `(() => { window.__click(); const b = ${OPT(1)}; b.classList.remove('hov'); b.click(); })()`, 100: `(() => { const S = window.__ctx.cur(); S._timers = []; })()` },
    cam: `(f, S, ctx) => { const k = __k(f, 0, 142, 'lin'), e = Math.max(0, f - 98);
      __set(S, [1.55 - k * 0.15, 1.66, 1.55 - k * 0.2], [1.0, 0.95, -2.5], 54 - k * 3, 0);
      const sh = 0.09 * Math.exp(-e / 14) * (f > 98 ? 1 : 0); S.camera.position.x += Math.sin(f * 7.7) * sh; S.camera.position.y += Math.cos(f * 9.3) * sh;
      const a = ${OPT(0)}, b = ${OPT(1)}; const ca = a ? __ctr(a) : [400, 440], cb = b ? __ctr(b) : [620, 440];
      const p = __path(f, [[18, 780, 250], [40, ca[0] + 20, ca[1] + 6], [58, ca[0] + 20, ca[1] + 6], [76, cb[0] + 14, cb[1] + 6], [92, cb[0] + 14, cb[1] + 6], [110, cb[0] + 30, cb[1] + 70]]); __ptr(p[0], p[1], f >= 18 && f < 108); if (f < 92) __hov('.gchoice .opt');
      S.dof = { focus: 3, aper: 0.06 };
      if (f >= 94) { const v = 1.25 * Math.exp(-(f - 94) / 9); Object.assign(ctx.grade, { exposure: 1.15 + 1.6 * Math.exp(-(f - 94) / 16), flash: [v, v * 0.6, v * 0.28], ca: 1 + 8 * Math.exp(-(f - 94) / 10), tint: [1.1, 0.82, 0.66] }); } }` },
  { id: 'e03', query: 'scene=finale&night=5', save: N5, warm: 480, frames: 130,  // V 89.17–93.50 the house beneath the lake, the last night
    cam: `(f, S, ctx) => { const k = __k(f, 0, 130, 'io');
      __set(S, __mix([4.3, 1.45, 5.4], [3.1, 1.6, 4.1], k), __mix([0.2, 1.55, -2.4], [0.1, 1.55, -2.2], k), 48 - k * 4, 0);
      S.dof = { focus: 7.5, aper: 0.08 }; }` },
  { id: 'e04', query: 'scene=finale&night=5', save: N5, warm: 480, frames: 180,  // V 93.50–99.50 the last choice: the cursor wanders and never clicks
    prep: `(() => { const S = window.__ctx.cur(); S.cap.decide(window.__ctx); })()`, warm2: 84,
    cam: `(f, S, ctx) => { const k = __k(f, 0, 180, 'lin');
      __set(S, __mix([2.5, 2.0, 2.3], [2.2, 2.0, 1.8], k), [0.15, 0.5, -1.9], 42 - k * 2, 0);
      const o = [0, 1, 2].map((i) => { const b = document.querySelectorAll('.gchoice .opt')[i]; return b ? __ctr(b) : [300 + i * 220, 440]; });
      const p = __path(f, [[26, 820, 230], [52, o[2][0] + 10, o[2][1] + 6], [78, o[2][0] + 10, o[2][1] + 6], [100, o[1][0] + 12, o[1][1] + 6], [122, o[1][0] + 12, o[1][1] + 6], [146, o[0][0] + 18, o[0][1] + 6], [162, o[0][0] + 18, o[0][1] + 6], [180, o[0][0] + 60, o[0][1] - 30]]); __ptr(p[0], p[1], f >= 26); __hov('.gchoice .opt');
      S.dof = { focus: 4.2, aper: 0.1 }; }` },
  { id: 'e05', query: 'scene=thinkofme&night=1', warm: 560, frames: 141,          // V 99.50–104.20 the empty chair, the sealed letter, nothing in the way (VO: kept for you)
    cam: `(f, S, ctx) => { const k = __k(f, 0, 141, 'io'); __halos(S, S.cap.A, 5);
      __set(S, __mix([-9.58, 4.86, 5.46], [-9.7, 4.7, 5.52], k), __mix([-10.43, 3.9, 5.68], [-10.45, 3.84, 5.68], k), 46 - k * 5, 0);
      S.dof = { focus: 1.32 - k * 0.2, aper: 0.1 }; Object.assign(ctx.grade, { exposure: 1.12, vig: 0.72 }); }` },
  { id: 'e06', query: '', warm: 30, frames: 120,                                // the title on the big chord; Enter on the next one, at the music's height; into the light
    pre: `(() => { window.__ui('ui-gate'); window.__ctx.game.next = () => {}; const st = document.createElement('style'); st.textContent = 'body.cine #gate .rule, body.cine #gate .tag { animation-delay: .5s !important; animation-duration: .5s !important; } body.cine #enter { animation-delay: .8s !important; animation-duration: .5s !important; }'; document.head.appendChild(st); })()`,
    events: { 50: `(() => { window.__click(); const b = document.getElementById('enter'); b.classList.remove('hov'); b.onclick(); })()` },
    cam: `(f, S, ctx) => { const b = document.getElementById('enter'), c = __ctr(b);
      const p = __path(f, [[18, 720, 250], [42, c[0] + 26, c[1] + 6], [50, c[0] + 26, c[1] + 6]]); __ptr(p[0], p[1], f >= 18 && f < 60); if (f >= 18 && f < 50) __hov('#enter'); }` },
];
