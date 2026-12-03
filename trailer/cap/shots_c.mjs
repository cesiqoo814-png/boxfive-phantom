// ACT 1b–2 — the mirror, the lake, the lair (V 37.47–61.57). Music: soft figures, the big chord, then the long quiet passage.
const OPT = (i) => `document.querySelectorAll('.gchoice .opt')[${i}]`;
const SIREN = `(() => { const S = window.__ctx.cur(); S._once.add('siren'); })()`;
export const SHOTS = [
  { id: 'c01', query: 'scene=mirror&night=1', warm: 570, frames: 73,   // V 37.47–39.90 wipe the mist: someone is standing behind the glass
    prep: `(() => { window.__noask = true; const S = window.__ctx.cur(); S.player.pos.set(0, 0, 1.7); window.__ui('ui-hint'); })()`,
    cam: `(f, S, ctx) => { const k = __k(f, 0, 73, 'io');
      __set(S, __mix([0.55, 1.5, 3.3], [0.3, 1.55, 2.35], k), [0.02, 1.42, 0], 40, 0);
      // zigzag across the glass (u, v on the mirror: 1.3 × 2.3 m, bottom at 0.25)
      const K = [[4, 0.22, 0.86], [14, 0.8, 0.8], [24, 0.25, 0.68], [34, 0.82, 0.6], [44, 0.3, 0.5], [54, 0.8, 0.42], [64, 0.4, 0.34], [73, 0.7, 0.3]];
      const uv = __path(f, K), w = [(uv[0] - 0.5) * 1.3, 0.25 + uv[1] * 2.3, 0.01], p = __proj(S, w); __ptr(p[0], p[1], f >= 2);
      if (f >= 4) for (let j = 0; j < 3; j++) { const q = __path(f - j / 3, K); S.cap.paint(q[0], q[1]); }
      S.dof = { focus: 2.6, aper: 0.08 }; }` },
  { id: 'c02', query: 'scene=mirror&night=1', warm: 570, frames: 83,   // V 39.90–42.67 the hand in the mirror; on the chord the glass opens
    prep: `(() => { window.__noask = true; const S = window.__ctx.cur(); S.player.pos.set(0, 0, 1.7); S.asked = true;
      for (let v = 0.26; v < 0.92; v += 0.07) for (let u = 0.16; u < 0.9; u += 0.12) S.cap.paint(u + Math.sin(v * 40) * 0.04, v); window.__ui('ui-toast'); })()`,
    events: { 0: `(() => { const S = window.__ctx.cur(); S.cap.choose(window.__ctx); })()`,
      29: `(() => { window.__click(); const b = ${OPT(0)}; b.classList.remove('hov'); b.click(); window.__ts = 1.8; })()` },
    cam: `(f, S, ctx) => { const k = __k(f, 29, 83, 'in');
      __set(S, __mix([0.3, 1.55, 2.35], [0.2, 1.5, 1.5], k), [0.06, 1.38, -1], 40 + k * 5, 0);
      const b = ${OPT(0)}; const c = b ? __ctr(b) : [400, 440];
      const p = __path(f, [[4, 600, 300], [22, c[0] + 26, c[1] + 6], [29, c[0] + 26, c[1] + 6], [44, c[0] + 60, c[1] + 80]]); __ptr(p[0], p[1], f >= 4 && f < 44); if (f < 29) __hov('.gchoice .opt');
      S.dof = { focus: 2.6 - k * 0.6, aper: 0.08 }; }` },
  { id: 'c03', query: 'scene=lake&night=1', pre: SIREN, warm: 720, frames: 127,   // V 42.67–46.90 the lake: the boat, candles rising out of the water (VO)
    cam: `(f, S, ctx) => { const k = __k(f, 0, 127, 'io'), b = S.cap.boat.position;
      __set(S, [b.x + 1.3 - k * 0.5, 2.9 - k * 1.2, b.z + 8.2 - k * 2.4], [b.x * 0.5, 1.15, b.z - 7], 44 - k * 3, 0);
      S.dof = { focus: 7 - k * 2, aper: 0.1 }; Object.assign(ctx.grade, { exposure: 1.5, bloom: 0.6 }); }` },
  { id: 'c04', query: 'scene=lake&night=1', pre: SIREN, warm: 600, frames: 108,   // V 46.90–50.50 click the water: a candelabrum rises
    prep: `(() => { window.__ui('ui-obj'); })()`,
    events: { 26: `(() => { const S = window.__ctx.cur(), ctx = window.__ctx; window.__click(); S.onUp(ctx, {}, true); })()` },
    cam: `(f, S, ctx) => { const k = __k(f, 0, 108, 'io'), b = S.cap.boat.position; if (S.__z0 === undefined) S.__z0 = b.z;
      const z0 = S.__z0 - 19;
      __set(S, [-0.6 + k * 0.5, 0.62 + k * 0.25, z0 - k * 0.8], [0.4, 1.0, z0 + 12], 40, 0);
      // click the water beside a candelabrum that is still under it, well inside the frame
      if (!S.__c) { let c = null; for (const q of S.cap.cands) if (q.t0 < 0 && q.z > z0 + 6.5 && q.z < z0 + 10.5 && (!c || q.z > c.z)) c = q; S.__c = c || { x: 2.8, z: z0 + 8 }; }
      const t = S.__c, sp = __proj(S, [t.x * 0.95, 0, t.z + 0.2]); const p = __path(f, [[0, 700, 240], [20, sp[0], sp[1]], [26, sp[0], sp[1]], [60, sp[0] + 24, sp[1] + 70]]); __ptr(p[0], p[1], f < 62);
      S.dof = { focus: 8, aper: 0.1 }; Object.assign(ctx.grade, { exposure: 1.45, bloom: 0.55 }); }` },
  { id: 'c05', query: 'scene=lair&night=1', warm: 520, frames: 114,   // V 50.50–54.30 the lair: an organ and a thousand candles (VO)
    cam: `(f, S, ctx) => { const k = __k(f, 0, 114, 'io');
      __set(S, __mix([-3.4, 1.15, 4.6], [-1.2, 1.35, 3.6], k), __mix([0.9, 2.3, -5], [0.6, 2.2, -5], k), 50 - k * 4, 0);
      S.dof = { focus: 8, aper: 0.1 }; }` },
  { id: 'c06', query: 'scene=lair&night=1', warm: 520, frames: 126,   // V 54.30–58.50 his back is turned; the mask is within reach
    prep: `(() => { const S = window.__ctx.cur(); S.unmaskAsked = true; })()`,
    events: { 14: `(() => { const S = window.__ctx.cur(), ctx = window.__ctx; S.__ch = ctx.game.choice({ title: { zh: '他背对着你，沉浸在音乐里。面具就在眼前。', en: 'His back is to you, lost in the music. The mask is within reach.' }, options: [
        { id: 'take', label: { zh: '摘下他的面具', en: 'Take off his mask' }, note: { zh: '你想知道', en: 'You need to know' } },
        { id: 'leave', label: { zh: '不碰它', en: 'Leave it' }, note: { zh: '让他弹完', en: 'Let him finish playing' } }] }); })()`,
      120: `(() => { window.__click(); const b = ${OPT(0)}; b.classList.remove('hov'); b.click(); })()` },
    cam: `(f, S, ctx) => { const k = __k(f, 0, 126, 'io');
      __set(S, __mix([1.6, 1.7, -0.7], [1.2, 1.72, -1.6], k), [0.2, 1.22, -4.4], 42 - k * 4, 0);
      const a = ${OPT(0)}, b2 = ${OPT(1)}; const ca = a ? __ctr(a) : [400, 440], cb = b2 ? __ctr(b2) : [620, 440];
      const p = __path(f, [[40, 700, 280], [62, cb[0] + 10, cb[1] + 6], [82, cb[0] + 10, cb[1] + 6], [104, ca[0] + 24, ca[1] + 6], [126, ca[0] + 24, ca[1] + 6]]); __ptr(p[0], p[1], f >= 40); if (f < 120) __hov('.gchoice .opt');
      S.dof = { focus: 2.6, aper: 0.12 }; }` },
  { id: 'c07', query: 'scene=lair&night=1', warm: 520, frames: 92,    // V 58.50–61.57 the mask comes off: the white half mask turning in the candlelight
    prep: `(() => { const S = window.__ctx.cur(); S.unmaskAsked = true; })()`,
    events: { 0: `(() => { const S = window.__ctx.cur(), ctx = window.__ctx; ctx.game.flag('unmask', 'take'); S.cap.unmask(ctx); S._timers = []; window.__ts = 0.2; })()` },
    cam: `(f, S, ctx) => { const k = __k(f, 0, 92, 'lin'), m = S.cap.mask.position; window.__ts = 0.2 + 0.08 * k;
      S.cap.chr.visible = false; S.cap.ph.visible = false; S.cap.mask.scale.setScalar(1.7); S.cap.red.intensity *= 0.3;
      const pos = [m.x + 0.8 - k * 0.1, m.y + 0.12, m.z + 1.3 - k * 0.15]; __set(S, pos, [m.x - 0.1, m.y - 0.02, m.z], 34, -0.05);
      S.dof = { focus: Math.hypot(pos[0] - m.x, pos[1] - m.y, pos[2] - m.z), aper: 0.25 };
      const fl = 0.3 * Math.exp(-f / 4); Object.assign(ctx.grade, { exposure: 1.1, sat: 0.95, tint: [1.03, 0.92, 0.86], flash: [fl, fl * 0.2, fl * 0.1], ca: 1 + 2 * Math.exp(-f / 8), vig: 0.8 }); }` },
];
