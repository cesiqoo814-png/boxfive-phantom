// Coda option: the monkey music box, alone on the dark stage in 1911.
export const SHOTS = [
  { id: 'g01', query: 'scene=prologue', warm: 420, frames: 150,
    prep: `(() => { const S = window.__ctx.cur(), it = S.items.find((i) => i.id === 'lot665'); S.player.pos.set(1.2, 0, 0.6); window.__ctx.game.use(it, S, window.__ctx); S._timers = []; })()`,
    cam: `(f, S, ctx) => { const k = __k(f, 0, 150, 'out'); if (f % 65 === 2) S.cap.box.userData.crash();
      __set(S, __mix([2.5, 2.28, 1.15], [2.25, 2.22, 0.8], k), [1.42, 2.1, -0.6], 30, 0);
      S.dof = { focus: 1.75 - k * 0.3, aper: 0.12 }; }` },
];
