// node run.mjs <shotsFile.mjs> [id ...]  → ../out/<id>.mp4
import { open, step, settle, record } from './lib.mjs';
const [, , file, ...only] = process.argv;
const { SHOTS } = await import('./' + file);
const HOOK = () => {
  window.__f = 0;
  window.__hook = () => { const S = window.__ctx.cur(); if (!S || S.__u0) return; S.__u0 = S.update; S.update = (dt, ctx) => { S.__u0(dt, ctx); try { window.__cam && window.__cam(window.__f, S, ctx, window.__ctx.THREE); } catch (e) { console.error('cam', e && e.stack || e); } }; };
  // helpers for camera scripts
  const E = { lin: (x) => x, io: (x) => x * x * (3 - 2 * x), out: (x) => 1 - (1 - x) * (1 - x), in: (x) => x * x };
  window.__k = (f, f0, f1, ease = 'io') => E[ease](Math.max(0, Math.min(1, (f - f0) / Math.max(1, f1 - f0))));
  window.__mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  window.__set = (S, pos, look, fov, roll = 0) => { const c = S.camera; c.position.set(pos[0], pos[1], pos[2]); c.up.set(0, 1, 0); c.lookAt(look[0], look[1], look[2]); if (roll) c.rotateZ(roll); c.fov = fov; c.updateProjectionMatrix(); c.updateMatrixWorld(true); };
  // pointer: the fake cursor and the game's own pointer state (hover labels, picking) move together; x, y in CSS px
  window.__ptr = (x, y, on = true) => { const c = document.getElementById('fakecur'); c.style.transform = `translate(${x}px, ${y}px)`; c.classList.toggle('on', on);
    const P = window.__ctx.pointer, W = innerWidth, H = innerHeight; P.px = on ? x : 0; P.py = on ? y : 0; P.x = (x / W) * 2 - 1; P.y = -(y / H) * 2 + 1; window.__pt = [x, y]; };
  window.__click = () => { const c = document.getElementById('fakecur'); c.classList.remove('click'); void c.offsetWidth; c.classList.add('click'); };
  // keyframed path: __path(f, [[f0, x0, y0], [f1, x1, y1], ...]) eases between keys
  window.__path = (f, K) => { if (f <= K[0][0]) return [K[0][1], K[0][2]]; for (let i = 1; i < K.length; i++) if (f <= K[i][0]) { const k = E.io((f - K[i - 1][0]) / Math.max(1, K[i][0] - K[i - 1][0])); return [K[i - 1][1] + (K[i][1] - K[i - 1][1]) * k, K[i - 1][2] + (K[i][2] - K[i - 1][2]) * k]; } const L = K[K.length - 1]; return [L[1], L[2]]; };
  // hover state for real buttons under the fake cursor (CSS :hover does not follow it)
  window.__hov = (sel) => { const [x, y] = window.__pt || [-1, -1]; let hit = null; for (const e of document.querySelectorAll(sel)) { const r = e.getBoundingClientRect(); const on = x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; e.classList.toggle('hov', on); if (on) hit = e; } return hit; };
  window.__ctr = (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  // lamp halos turn into flat discs when the lens is right next to them
  window.__halos = (S, A, d = 4) => { const T3 = window.__ctx.THREE, v = new T3.Vector3(), M = new T3.Matrix4(); for (const h of A.halos.children) { h.getWorldPosition(v); h.visible = v.distanceTo(S.camera.position) > d; }
    const L = A.lamps; if (!L.__m0) { L.__m0 = []; for (let i = 0; i < L.count; i++) { const m = new T3.Matrix4(); L.getMatrixAt(i, m); L.__m0.push(m); } }
    for (let i = 0; i < L.count; i++) { v.setFromMatrixPosition(L.__m0[i]).applyMatrix4(L.matrixWorld); if (v.distanceTo(S.camera.position) > d) L.setMatrixAt(i, L.__m0[i]); else { M.copy(L.__m0[i]).scale(v.set(0.0001, 0.0001, 0.0001)); L.setMatrixAt(i, M); } } L.instanceMatrix.needsUpdate = true; };
  // world point → CSS px
  window.__proj = (S, p) => { const v = new window.__ctx.THREE.Vector3(p[0], p[1], p[2]).project(S.camera); return [(v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight]; };
  window.__ui = (...cls) => { const b = document.body; for (const c of ['ui-marks', 'ui-obj', 'ui-sub', 'ui-top', 'ui-lab', 'ui-toast', 'ui-card', 'ui-hint', 'ui-gate']) b.classList.toggle(c, cls.includes(c)); };
};
for (const sh of SHOTS) {
  if (only.length && !only.includes(sh.id)) continue;
  const t0 = Date.now();
  const { browser, page, errs } = await open({ query: sh.query, save: sh.save, lang: sh.lang || 'both' });
  await settle(page, sh.settle ?? 2500);
  await page.evaluate(HOOK); await page.evaluate(() => window.__hook());
  if (sh.pre) await page.evaluate(sh.pre);
  if (sh.warm) { await step(page, sh.warm); await settle(page, 500); }
  if (sh.prep) await page.evaluate(sh.prep);
  if (sh.warm2) { await step(page, sh.warm2); await settle(page, 300); }
  if (sh.cam) await page.evaluate(`window.__cam = ${sh.cam}`);
  const ev = sh.events || {};
  const spf = await record(page, `../out/${sh.id}.mp4`, { frames: sh.frames, sub: sh.sub ?? 2, crf: sh.crf ?? 14, before: async (f) => { await page.evaluate((f) => { window.__f = f; }, f); if (ev[f]) await page.evaluate(ev[f]); } });
  console.log(sh.id, sh.frames, 'frames', spf, 's/frame', ((Date.now() - t0) / 1000).toFixed(0) + 's', errs.length ? '\n  ' + [...new Set(errs)].slice(0, 4).join('\n  ') : '');
  await browser.close();
}
