// ACT 0 — cold open: the chandelier (V 0.00–17.43). Music: Toccata flourish 1, silence + VO, pedal, chord, resolve.
const Q = 'scene=fall&night=3';
const FX = `window.__fx = window.__fx || { house: 1 }; const C = S.cap, X = window.__fx;`;
export const SHOTS = [
  { id: 'a01', query: Q, warm: 150, frames: 72,   // V 0.00–2.40 the house: the chandelier above the stage, one long push through the flourish
    cam: `(f, S, ctx) => { ${FX} const k = __k(f, 0, 72, 'in'); X.house = 1; X.litAbs = 1;
      C.ch.group.rotation.z += Math.sin(f * 1.1) * 0.012 * k; C.ch.group.rotation.x += Math.cos(f * 0.9) * 0.007 * k;
      __set(S, __mix([0, 13.35, 23.5], [0, 12.85, 19.6], k), __mix([0, 11.1, 8], [0, 11.9, 9.5], k), 46 - k * 3);
      S.dof = { focus: 14, aper: 0 }; Object.assign(ctx.grade, { exposure: 1.0, vig: 0.72, bloom: 0.85 }); }` },
  { id: 'a02', query: Q, warm: 150, frames: 93,   // V 2.40–5.50 last note, silence + VO: level with it; it shivers, the house goes dark
    cam: `(f, S, ctx) => { ${FX} const k = __k(f, 0, 93, 'lin'), d = __k(f, 14, 78, 'io');
      const fl = [6, 7, 19, 20, 21, 37, 38, 52, 53, 66, 67, 68, 80, 81].includes(f);
      X.house = Math.max(0.08, 0.9 - d * 0.82) * (fl ? 0.5 : 1); X.litAbs = fl ? 0.35 : 1;
      C.ch.group.rotation.z += Math.sin(f * 1.7) * 0.022 * (1 - d) + Math.sin(f * 0.17) * 0.07 * d; C.ch.group.rotation.x += Math.cos(f * 1.3) * 0.012 * (1 - d) + Math.cos(f * 0.13) * 0.035 * d;
      __set(S, __mix([-8.8, 9.2, 14.8], [-6.9, 10.15, 14.1], k), [0, 13.3, 12.4], 38 - k * 5, 0.02 * k);
      S.dof = { focus: 8.5, aper: 0.03 }; Object.assign(ctx.grade, { exposure: 0.92 - d * 0.1, vig: 0.75 + d * 0.08, bloom: 0.85 }); }` },
  { id: 'a05', query: Q, warm: 150, frames: 39,   // V 6.13–7.43 pedal: it lets go
    prep: `(() => { window.__fx = { house: 0.1, litAbs: 1 }; })()`,
    events: { 0: `(() => { const S = window.__ctx.cur(); S.fell = S.t; window.__ts = 1.09 / (39 / 30); })()` },
    cam: `(f, S, ctx) => { ${FX} const k = __k(f, 0, 39, 'in'); X.house = 0.1; X.litAbs = [2, 3, 14, 15, 16, 27, 28, 35].includes(f) ? 0.25 : 1;
      __set(S, [0, 13.05, 22.1], __mix([0, 11.1, 8], [0, 8.6, 4.5], k), 43.5 + k * 3, 0);
      const sh = f < 5 ? (5 - f) * 0.012 : 0; S.camera.position.x += Math.sin(f * 7) * sh; S.camera.position.y += Math.cos(f * 9) * sh;
      S.dof = { focus: 14, aper: 0 }; Object.assign(ctx.grade, { exposure: 0.92, vig: 0.8, bloom: 0.9, flash: [0, 0, 0] }); }` },
  { id: 'a06', query: Q, warm: 150, frames: 32,   // V 7.43–8.50 arpeggio: straight at the lens (notes at f 0, 8, 16, 23, 31)
    prep: `(() => { window.__fx = { house: 0.1, litAbs: 1 }; const S = window.__ctx.cur(); S.fell = S.t; window.__ts = 1; })()`,
    warm2: 65,
    events: { 0: `window.__ts = 1.01 / (32 / 30)` },
    cam: `(f, S, ctx) => { ${FX} const k = __k(f, 0, 32, 'in'), p = C.ch.group.position; X.house = 0.1; X.litAbs = [5, 6, 7, 13, 14, 15, 21, 22, 28, 29].includes(f) ? 0.22 : 1;
      __set(S, [1.7 - k * 0.5, 1.75, -4.7 + k * 0.6], [p.x * 0.9, p.y - 2.2 + k * 0.6, p.z], 54 + k * 8, -0.04 - k * 0.05);
      S.dof = { focus: 8, aper: 0 }; Object.assign(ctx.grade, { exposure: 0.7 + k * 0.4, vig: 0.8, bloom: 1.0, flash: [0, 0, 0] }); }` },
  { id: 'a07', query: Q, warm: 150, frames: 268,  // V 8.50–17.43 impact in slow motion → burn → the stage in 1911
    prep: `(() => { window.__fx = { house: 0.1, litAbs: 1 }; const S = window.__ctx.cur(); S.fell = S.t; window.__ts = 1; })()`,
    warm2: 126,
    events: {
      0: `window.__ts = 0.1`,
      117: `(() => { window.__ctx.goTo('prologue', { mixDur: 2.6 * 0.5 }); window.__hook(); })()`,
      196: `window.__ts = 1`,
    },
    cam: `(f, S, ctx) => { ${FX}
      if (S.def.id === 'fall') {
        if (f < 117) window.__ts = 0.1 + 0.4 * __k(f, 14, 100, 'io');
        const k = __k(f, 0, 150, 'out');
        X.house = 0.1 * Math.exp(-f / 12); X.litAbs = Math.exp(-f / 9);
        for (const p of C.puffs) p.material.uniforms.uA.value *= 0.3;
        __set(S, __mix([6.3, 1.4, 8.0], [5.1, 1.75, 6.0], k), [0.3, 3.9 - k * 0.4, 0.5], 50 - k * 4, 0.04);
        const sh = 0.16 * Math.exp(-f / 7); S.camera.position.x += Math.sin(f * 7.3) * sh; S.camera.position.y += Math.cos(f * 9.1) * sh;
        const v = 1.1 * Math.exp(-f / 1.7); S.dof = { focus: 7, aper: 0.06 };
        Object.assign(ctx.grade, { exposure: 0.8, vig: 0.8, bloom: 1.0, flash: [v, v * 0.9, v * 0.75], ca: 1 + 6 * Math.exp(-f / 6) });
      } else {
        const k = __k(f, 117, 268, 'io');
        __set(S, __mix([0.6, 2.0, 10.5], [0.3, 2.25, 5.6], k), __mix([0.2, 3.6, -4], [0.2, 4.2, -5], k), 46 - k * 3, 0);
        S.dof = { focus: 9 - k * 1.5, aper: 0.06 };
        const c = __k(f, 140, 190, 'io'); Object.assign(ctx.grade, { sat: 1 - c, old: c, exposure: 0.8 + 0.3 * c, vig: 0.8 - 0.1 * c, flash: [0, 0, 0], ca: 1 });   // colour drains with the burn, not before it
      } }` },
];
