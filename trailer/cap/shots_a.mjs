// ACT 0 — cold open: the chandelier (V 0.00–17.43). Music: Toccata flourish 1, silence + VO, pedal, chord, resolve.
const Q = 'scene=fall&night=3';
const FX = `window.__fx = window.__fx || { house: 1 }; const C = S.cap, X = window.__fx;`;
export const SHOTS = [
  { id: 'a01', query: Q, warm: 150, frames: 40,   // V 0.00–1.33 the house: the chandelier above the stage
    cam: `(f, S, ctx) => { ${FX} const k = __k(f, 0, 40, 'out'); X.house = 1; X.litAbs = 1;
      __set(S, __mix([0, 13.3, 23.4], [0, 13.05, 22.1], k), [0, 11.1, 8], 46 - k * 2.5);
      S.dof = { focus: 14, aper: 0 }; Object.assign(ctx.grade, { exposure: 1.0, vig: 0.72, bloom: 0.85 }); }` },
  { id: 'a02', query: Q, warm: 150, frames: 32,   // V 1.33–2.40 the run: level with it, pushing in; it starts to tremble
    cam: `(f, S, ctx) => { ${FX} const k = __k(f, 0, 32, 'lin'); X.house = 1 - k * 0.15; X.litAbs = 1;
      C.ch.group.rotation.z += Math.sin(f * 1.1) * 0.014 * k * k; C.ch.group.rotation.x += Math.cos(f * 0.9) * 0.008 * k * k;
      __set(S, __mix([-8.7, 9.3, 14.7], [-7.3, 10.0, 14.2], k), [0, 13.3, 12.4], 38 - k * 5);
      S.dof = { focus: 9, aper: 0 }; Object.assign(ctx.grade, { exposure: 0.92, vig: 0.75, bloom: 0.85 }); }` },
  { id: 'a03', query: Q, warm: 150, frames: 30,   // V 2.40–3.40 last note: the crystals shiver, the light stutters
    cam: `(f, S, ctx) => { ${FX} const k = __k(f, 0, 30, 'lin'); X.house = 0.8 - k * 0.1; X.litAbs = [3, 4, 11, 12, 13, 22, 23].includes(f) ? 0.3 : 1;
      C.ch.group.rotation.z += Math.sin(f * 1.9) * 0.03; C.ch.group.rotation.x += Math.cos(f * 1.3) * 0.018;
      __set(S, __mix([3.5, 12.0, 16.9], [3.3, 12.05, 16.5], k), [0, 13.1, 12.4], 36, 0.05);
      S.dof = { focus: 5.2, aper: 0.14 }; Object.assign(ctx.grade, { exposure: 0.62, vig: 0.8, bloom: 0.7, bloomT: 0.92 }); }` },
  { id: 'a04', query: Q, warm: 150, frames: 82,   // V 3.40–6.13 silence + VO: from the stalls; the house goes dark under it
    cam: `(f, S, ctx) => { ${FX} const k = __k(f, 0, 82, 'lin'), d = __k(f, 4, 58, 'io');
      const fl = [9, 10, 24, 25, 26, 41, 42, 55, 56, 66, 67, 68, 76].includes(f);
      X.house = Math.max(0.06, 0.7 - d * 0.62) * (fl ? 0.45 : 1); X.litAbs = fl ? 0.35 : 1;
      C.ch.group.rotation.z += Math.sin(f * 0.17) * 0.075 * (0.4 + k * 0.6); C.ch.group.rotation.x += Math.cos(f * 0.13) * 0.04 * (0.4 + k * 0.6);
      __set(S, __mix([0, 1.5, 19.4], [0, 1.62, 18.5], k), __mix([0, 9.6, 8], [0, 10.5, 9.2], k), 62 - k * 4);
      S.dof = { focus: 12, aper: 0 }; Object.assign(ctx.grade, { exposure: 0.95 - d * 0.12, vig: 0.72 + d * 0.1, bloom: 0.85 }); }` },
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
