import * as THREE from 'three';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { NOISE, TONE } from './glsl.js';
import { UI } from './ui.js';
import { Audio } from './audio.js';
import { SCENES, BY_ID } from './scenes/index.js';
import { Game } from './game/game.js';
import { VP, TIER, TOUCH, XHS, keepAwake, watchHostWindow } from './platform.js';
import { finishBuild } from './fx/core.js';

const Q = new URLSearchParams(location.search);
VP.update();
const canvas = document.getElementById('gl');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false });
} catch (e) { fail(); throw e; }
function fail() {
  document.body.classList.add('nogl');
  const g = document.getElementById('gate'); if (g) g.querySelector('.tag').innerHTML = '<span class="zh">这台设备暂时无法显示三维画面。</span><span class="en">This device cannot show the 3D scenes.</span>';
  const b = document.getElementById('enter'); if (b) b.style.display = 'none';
}
const LOW = TIER === 'low';
const DPR_MAX = +(Q.get('dpr') || (LOW ? 1.25 : 1.5));
const PIX_MAX = LOW ? 1.1e6 : 2.2e6;   // drawing-buffer pixel budget
const fitDPR = (d) => Math.max(0.75, Math.min(d, Math.sqrt(PIX_MAX / Math.max(1, VP.w * VP.h))));
let DPR = fitDPR(Math.min(window.devicePixelRatio || 1, DPR_MAX));
let lowFx = LOW;
renderer.setPixelRatio(DPR);
renderer.toneMapping = THREE.NoToneMapping;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.shadowMap.enabled = false;

let W = 0, H = 0;
// The small-tool mobile tier has no depth blur. Draw directly into each
// transition texture with a depth buffer instead of copying the full frame.
const directColor = XHS && LOW;
const rtOpts = { type: THREE.HalfFloatType, samples: 0, depthBuffer: directColor };
const rtA = new THREE.WebGLRenderTarget(4, 4, rtOpts);
const rtB = new THREE.WebGLRenderTarget(4, 4, rtOpts);
// scene render target (MSAA + depth texture) -> depth-of-field pass -> rtA / rtB
const rtS = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: LOW ? 0 : 4, depthBuffer: true, depthTexture: new THREE.DepthTexture(4, 4, THREE.FloatType) });
const dofMat = new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: { tC: { value: rtS.texture }, tD: { value: rtS.depthTexture }, uNear: { value: 0.1 }, uFar: { value: 100 }, uFocus: { value: 5 }, uAper: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uMaxR: { value: 12 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = position.xy*.5+.5; gl_Position = vec4(position.xy, 0., 1.); }`,
  fragmentShader: /* glsl */`
    precision highp float; uniform sampler2D tC, tD; uniform float uNear, uFar, uFocus, uAper, uMaxR; uniform vec2 uRes; varying vec2 vUv;
    float lin(float d){ return uNear*uFar/(uFar - d*(uFar-uNear)); }
    float coc(vec2 uv){ float z = lin(texture2D(tD, uv).r); return clamp(uAper*abs(z-uFocus)/max(z,.001), 0., 1.)*uMaxR; }
    void main(){
      vec4 c0 = texture2D(tC, vUv);
      if (uAper <= 0.0001) { gl_FragColor = c0; return; }
      float r0 = coc(vUv);
      vec3 acc = c0.rgb; float wsum = 1.;
      const float GA = 2.39996323;
      for (int i = 1; i < 40; i++) {
        float fi = float(i); float rr = sqrt(fi/40.)*uMaxR; float a = fi*GA;
        vec2 off = vec2(cos(a), sin(a))*rr/uRes;
        vec2 uv = vUv + off;
        float rs = coc(uv);
        float w = smoothstep(rr-1.5, rr, max(rs, min(r0, rs*1.5+r0*.5)));
        vec3 c = texture2D(tC, uv).rgb;
        acc += c*w; wsum += w;
      }
      gl_FragColor = vec4(acc/wsum, 1.);
    }`,
});
const dofMesh = new THREE.Mesh(new THREE.BufferGeometry(), dofMat);
const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.9, 0.55, 0.82);

// ---------- final grade / transition pass ----------
const fsGeo = new THREE.BufferGeometry();
fsGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
const grade = new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: {
    tA: { value: rtA.texture }, tB: { value: rtB.texture }, uMix: { value: 0 }, uTime: { value: 0 },
    uRes: { value: new THREE.Vector2(1, 1) }, uExposure: { value: 1 }, uSat: { value: 1 }, uVig: { value: 0.55 },
    uGrain: { value: 0.05 }, uFade: { value: 0 }, uOld: { value: 0 }, uTint: { value: new THREE.Color(1, 0.96, 0.9) },
    uFlash: { value: new THREE.Color(0, 0, 0) }, uEdge: { value: new THREE.Color(1.0, 0.55, 0.2) }, uCA: { value: 1 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = position.xy*.5+.5; gl_Position = vec4(position.xy, 0., 1.); }`,
  fragmentShader: /* glsl */`
    precision highp float;
    uniform sampler2D tA, tB; uniform float uMix, uTime, uExposure, uSat, uVig, uGrain, uFade, uOld, uCA;
    uniform vec2 uRes; uniform vec3 uTint, uFlash, uEdge; varying vec2 vUv;
    ${NOISE}
    ${TONE}
    vec3 ca(sampler2D t, vec2 uv){ vec2 d = uv-.5; float k = dot(d,d)*.012*uCA;
      return vec3(texture2D(t, uv-d*k).r, texture2D(t, uv).g, texture2D(t, uv+d*k).b); }
    void main(){
      vec2 uv = vUv;
      vec3 col = ca(tA, uv);
      float edge = 0.;
      if (uMix > 0.001) {
        vec3 b = ca(tB, uv);
        vec2 p = vec2(uv.x*uRes.x/uRes.y, uv.y);
        float n = fbm(vec3(p*2.2, uTime*.12)) * .8 + (1.-uv.y)*.25;
        float th = uMix*1.35 - .2;
        float d = th - n;
        float m = smoothstep(-.012, .012, d);
        edge = exp(-(d*d)/.0001) * .9 + exp(-((d+.02)*(d+.02))/.0009) * .25;
        col = mix(col*(1.-uMix*.5), b, m);
      }
      col = max(col, vec3(0.)); if (any(isnan(col)) || any(isinf(col))) col = vec3(0.);
      col *= uExposure;
      col = aces(col);
      float l = dot(col, vec3(.2126,.7152,.0722));
      col = mix(vec3(l), col, uSat);
      col *= uTint;
      // aged film for the 1911 prologue: sepia, flicker, faint scratches
      if (uOld > 0.001) {
        float fl = 1. + (hash11(floor(uTime*24.))-.5)*.07;
        vec3 sep = vec3(l)*vec3(1.05,.97,.86)*fl;
        float sc = step(.9985, hash11(floor(uv.x*900.) + floor(uTime*24.)*7.)) * .25 * hash11(floor(uTime*24.));
        col = mix(col, sep + sc, uOld);
      }
      col += uEdge * edge * 1.1;
      vec2 d = uv-.5; d.x *= uRes.x/uRes.y;
      col *= mix(1., smoothstep(1.15, .2, length(d)), uVig);
      col += uFlash;
      col = toSRGB(col);
      col += (hash21(uv*uRes + fract(uTime*7.13)*100.)-.5) * uGrain;
      col *= 1.-uFade;
      gl_FragColor = vec4(col, 1.);
    }`,
});
const fsMesh = new THREE.Mesh(fsGeo, grade); fsMesh.frustumCulled = false;
const fsScene = new THREE.Scene(); fsScene.add(fsMesh);
const fsCam = new THREE.Camera();
dofMesh.geometry = fsGeo; dofMesh.frustumCulled = false;
const dofScene = new THREE.Scene(); dofScene.add(dofMesh);

// ---------- shared context ----------
const ui = new UI();
const audio = new Audio();
const texLoader = new THREE.TextureLoader();
const texCache = new Map();
const ctx = {
  THREE, renderer, ui, audio, Q, tier: TIER, touch: TOUCH, xhs: XHS, vp: VP,
  time: 0, aspect: 1, keys: new Set(),
  pointer: { x: 0, y: 0, px: 0, py: 0, down: false, downAt: 0, dx: 0, dy: 0, sx: 0, sy: 0, moved: 0, hold: 0 },
  grade: { exposure: 1, sat: 1, vig: 0.55, grain: 0.05, old: 0, tint: [1, 0.96, 0.9], flash: [0, 0, 0], ca: 1, bloom: 0.9, bloomR: 0.55, bloomT: 0.82 },
  tex(url, srgb = true) {
    if (!texCache.has(url)) {
      const t = texLoader.load(url);
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      texCache.set(url, t);
    }
    return texCache.get(url);
  },
  next: () => ctx.game ? ctx.game.next(curS) : null,
  go: (id, o) => go(id, o),
  raycaster: new THREE.Raycaster(),
  pick(camera, objects) {
    const pf = ctx.aspect < 1 && !camera.userData.fov0 ? Math.min(1.55, 1 / Math.sqrt(ctx.aspect)) : 1, f0 = camera.fov;
    if (pf !== 1) { camera.fov *= pf; camera.updateProjectionMatrix(); }
    ctx.raycaster.setFromCamera({ x: ctx.pointer.x, y: ctx.pointer.y }, camera);
    const hit = ctx.raycaster.intersectObjects(objects, true)[0] || null;
    if (pf !== 1) { camera.fov = f0; camera.updateProjectionMatrix(); }
    return hit;
  },
};
window.__ctx = ctx; ctx.cur = () => curS;

// ---------- scenes ----------
// Every visit builds the scene afresh (the world changes from night to night); the old one is disposed after the cross-fade.
let cur = null, prev = null, curS = null, mix = 0, mixDur = 2.2;
let entrance = null, nextAuctionDraw = 0;
// Use the time on the title screen to build the auction before the camera dives.
// The scene's enter(), story clock, markers and music still start only in go().
function prepareEntrance() {
  const work = { steps: BY_ID.prologue.prepare(ctx), scene: null };
  entrance = work;
  const afterPaint = fn => requestAnimationFrame(() => setTimeout(() => { if (entrance === work) fn(); }, 0));
  function buildPart() {
    const part = work.steps.next();
    if (!part.done) { afterPaint(buildPart); return; }
    work.scene = part.value;
    const { scene, camera } = work.scene;
    afterPaint(() => {
      renderer.compileAsync(scene, camera).then(() => afterPaint(() => {
        // Upload geometry and textures using the real camera, without painting over the title.
        const target = new THREE.WebGLRenderTarget(4, 4, { ...rtOpts, depthBuffer: true });
        const previous = renderer.getRenderTarget();
        try {
          renderer.setRenderTarget(target);
          renderer.render(scene, camera);
        } finally {
          renderer.setRenderTarget(previous);
          target.dispose();
        }
      })).catch(() => {}); // Normal drawing also prepares resources on demand.
    });
  }
  afterPaint(buildPart);
}
const keepTex = new Set();
function dispose(S) {
  if (!S) return;
  try { S.exit?.(ctx); } catch (e) { console.warn(e); }
  const env = S.scene.environment;
  S.scene.traverse((o) => {
    o.geometry?.dispose?.();
    const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of ms) {
      for (const k in m) { const v = m[k]; if (v && v.isTexture && v !== env && !keepTex.has(v)) v.dispose(); }
      if (m.uniforms) for (const k in m.uniforms) { const v = m.uniforms[k]?.value; if (v && v.isTexture && v !== env && !keepTex.has(v) && !v.isRenderTargetTexture) v.dispose(); }
      m.dispose?.();
    }
  });
  if (S.scene.background?.isTexture && S.scene.background !== env) S.scene.background.dispose();
}
function go(id, opts = {}) {
  const def = typeof id === 'number' ? SCENES[id] : BY_ID[id];
  if (!def || (mix > 0 && !opts.force)) return;
  if (prev) { dispose(prev); prev = null; mix = 0; }
  ctx.visit = opts.visit || { mode: 'event' };
  let nxt;
  if (entrance) {
    const work = entrance;
    entrance = null;
    if (def.id === 'prologue') {
      nxt = work.scene || finishBuild(work.steps);
    } else if (work.scene) dispose(work.scene);
  }
  if (!nxt) nxt = def.build(ctx);
  nxt.def = def; nxt.t = 0; nxt.mode = ctx.visit.mode;
  // during the burn transition the new scene's words wait: subtitles, timed beats, chapter card, markers
  nxt.hold = curS && !opts.cut ? (opts.mixDur || def.mixDur || 2.4) : 0;
  nxt.t = +(opts.t || 0);
  if (curS && !opts.cut) { prev = curS; mix = 0.0001; mixDur = opts.mixDur || def.mixDur || 2.4; }
  else if (curS) dispose(curS);
  cur = def.id; curS = nxt;
  ui.sceneChange(def.id, def, SCENES);
  audio.beginScene(!!document.body.dataset.intro);
  ctx.game?.objective(null); ctx.game?.hideEnding();
  nxt.enter?.(ctx);
  ctx.game?.setScene(nxt);
  if (XHS && def.id === 'gate') prepareEntrance();
  nextAuctionDraw = 0;
  if (nxt.t > 0) { // fast-forward (debug / screenshots)
    const T = nxt.t; nxt.t = 0; const st = 1 / 30;
    for (let k = 0; k < T / st; k++) { nxt.t += st; ctx.time += st; nxt.update(st, ctx); ui.update(st, nxt, ctx); }
  }
}
ctx.goTo = go;

// ---------- input ----------
const P = ctx.pointer;
const touches = new Map(); let pinch0 = 0, lastXY = null;
function setP(e) {
  const m = VP.map(e.clientX, e.clientY);
  const nx = (m.x / VP.w) * 2 - 1, ny = -(m.y / VP.h) * 2 + 1;
  P.dx += nx - P.x; P.dy += ny - P.y; P.x = nx; P.y = ny; P.px = m.x; P.py = m.y;
}
// drag the view like grabbing the scene: a full-width drag turns about one field of view
const lookK = () => { const c = curS?.camera; const fov = (c ? c.fov : 50) * Math.PI / 180; return (fov * Math.max(1, ctx.aspect)) / Math.max(320, VP.w) * (TOUCH ? 1.0 : 0.85); };
addEventListener('pointermove', (e) => {
  if (touches.has(e.pointerId)) touches.set(e.pointerId, [e.clientX, e.clientY]);
  if (touches.size === 2) { // two fingers: pinch to zoom
    const [a, b] = [...touches.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (pinch0 && curS?.player && !curS.noZoom) curS.player.zoom((pinch0 - d) * 2.2);
    pinch0 = d; P.moved = 99; return;
  }
  // movementX/Y are unreliable for touch: derive the delta from successive positions
  const mx = lastXY ? e.clientX - lastXY[0] : (e.movementX || 0), my = lastXY ? e.clientY - lastXY[1] : (e.movementY || 0);
  lastXY = P.down ? [e.clientX, e.clientY] : null;
  setP(e);
  if (P.down) {
    const d = VP.mapDelta(mx, my);
    P.moved += Math.hypot(d.x, d.y);
    if (P.moved > (TOUCH ? 9 : 5) && curS?.player && !curS.noDragLook && !ctx.ui.cardOpen && !ctx.game?.mapOpen) { const k = lookK(); curS.player.look(d.x * k, -d.y * k); }
  }
});
canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') { touches.set(e.pointerId, [e.clientX, e.clientY]); if (touches.size === 2) { pinch0 = 0; return; } }
  lastXY = [e.clientX, e.clientY];
  setP(e); P.down = true; P.downAt = ctx.time; P.moved = 0; P.hold = 0; audio.unlock(); curS?.onDown?.(ctx, e);
});
const endTouch = (e) => { touches.delete(e.pointerId); if (touches.size < 2) pinch0 = 0; };
addEventListener('pointercancel', (e) => { endTouch(e); P.down = false; lastXY = null; });
addEventListener('pointerup', (e) => {
  const wasPinch = touches.size >= 2; endTouch(e); lastXY = null;
  if (!P.down) return; setP(e); P.down = false; if (wasPinch) return;
  const click = P.moved < (TOUCH ? 12 : 8) && P.hold < 0.45;
  // a tap inside a close-up (opera glasses, telescope) just steps back out of it
  if (click && curS && (curS.zoomed || curS.scope) && !curS.player?.locked && !ctx.game?.choiceOpen) { ctx.game.back(curS, ctx); return; }
  if (click && curS?.sub && curS.player?.locked && !ctx.game?.choiceOpen) { curS.skip?.(); return; }
  if (click && curS && !ctx.ui.cardOpen && ctx.game) { if (ctx.game.click(curS, ctx)) return; }
  const r = curS?.onUp?.(ctx, e, click);
  // a tap that did nothing else (no item, no scene action, no floor to walk to) brings the next subtitle
  if (click && !r && curS && ctx.game) { if (!ctx.game.floorClick(curS, ctx) && curS.sub && !ctx.game.choiceOpen) curS.skip?.(); }
});
addEventListener('keydown', (e) => {
  if (document.body.dataset.intro) {
    if (document.body.dataset.intro === 'title' && ['Enter', ' '].includes(e.key)) {
      e.preventDefault();
      if (!e.repeat) ui.dismissChapter();
    }
    return;
  }
  if (ui.cardOpen) { if (e.key === 'Escape' || e.key === ' ') { ui.closeCard(); e.preventDefault(); } return; }
  if (ui.progOpen && e.key === 'Escape') { ui.toggleProg(false); return; }
  if (ctx.game?.jour.classList.contains('open') && e.key === 'Escape') { ctx.game.jour.classList.remove('open'); return; }
  if (e.key === 'Escape' || e.key === 'Backspace') { ctx.game?.back(curS, ctx); return; }
  if (e.key === ' ' && !curS?.captureKeys) { e.preventDefault(); curS?.skip?.(); return; }
  if (Q.has('debug') && (e.key === 'PageDown' || e.key === ']')) { ctx.next(); return; }
  if (e.key === 'j' || e.key === 'J') { ctx.game?.openJournal(); return; }
  if ((e.key === 'm' || e.key === 'M') && ctx.game?.canMap()) { ctx.game.openMap(); return; }
  const k = e.key.toLowerCase(); if (!curS?.captureKeys) ctx.keys.add(k);
  curS?.onKey?.(ctx, e);
});
// every gesture anywhere (buttons, markers, the map, choices, not only the 3D canvas) resumes audio the system paused
for (const ev of ['pointerdown', 'touchend', 'click', 'keydown']) document.addEventListener(ev, () => { if (!audio.ac || audio.ac.state !== 'running') audio.unlock(); }, { capture: true, passive: true });
addEventListener('keyup', (e) => { ctx.keys.delete(e.key.toLowerCase()); curS?.onKeyUp?.(ctx, e); });
addEventListener('blur', () => ctx.keys.clear());
let wheelAcc = 0, wheelLock = 0;
addEventListener('wheel', (e) => {
  if (document.body.dataset.intro || ui.cardOpen || ui.progOpen || ctx.game?.jour.classList.contains('open')) return;
  if (curS?.player && !curS.noZoom) { if (e.ctrlKey) e.preventDefault(); curS.player.zoom(e.deltaY * (e.ctrlKey ? 4 : 1)); return; }
  if (curS?.onWheel?.(ctx, e)) return;
}, { passive: false });
ui.onNav = (n) => ctx.game?.replayNight(n);
document.getElementById('sub').addEventListener('click', () => curS?.skip?.());
document.getElementById('again').addEventListener('click', () => { document.body.classList.remove('fin'); ctx.game?.restart(); });
document.getElementById('creditsBtn').addEventListener('click', () => ui.openCard('sources'));
document.querySelector('.mark').addEventListener('click', (e) => e.preventDefault());
ui.onNext = () => ctx.next();
document.getElementById('tback').addEventListener('click', (e) => { e.stopPropagation(); ctx.game?.back(curS, ctx); });

// ---------- resize ----------
function resize() {
  VP.update();
  if (ctx.game?.mapOpen) ctx.game.layoutMapLabels();
  W = VP.w; H = VP.h;
  nextAuctionDraw = 0;
  DPR = fitDPR(Math.min(window.devicePixelRatio || 1, DPR, DPR_MAX)); renderer.setPixelRatio(DPR);
  renderer.setSize(W, H, false);
  const w = Math.floor(W * DPR), h = Math.floor(H * DPR);
  rtA.setSize(w, h); rtB.setSize(w, h); rtS.setSize(w, h); bloom.setSize(w, h);
  dofMat.uniforms.uRes.value.set(w, h); dofMat.uniforms.uMaxR.value = Math.round(h / 90);
  grade.uniforms.uRes.value.set(w, h);
  ctx.aspect = W / H;
  for (const s of [curS, prev]) if (s) { s.camera.aspect = ctx.aspect; s.camera.updateProjectionMatrix(); s.resize?.(ctx); }
}
addEventListener('resize', resize);
addEventListener('orientationchange', () => setTimeout(resize, 250));
resize();
watchHostWindow(resize);
// pause when hidden; drop the GL work if the context is lost
let hidden = false;
document.addEventListener('visibilitychange', () => { hidden = document.hidden; if (hidden) audio.ac?.suspend?.(); else { audio.ac?.resume?.(); last = performance.now(); } keepAwake(!hidden); });
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); hidden = true; document.body.classList.add('glost'); });
canvas.addEventListener('webglcontextrestored', () => { hidden = false; document.body.classList.remove('glost'); last = performance.now(); });

// ---------- loop ----------
const g = ctx.grade, U = grade.uniforms;
const tint = new THREE.Color(), flash = new THREE.Color();
function applyGrade(dt) {
  const k = 1 - Math.exp(-dt * 3);
  U.uExposure.value += (g.exposure - U.uExposure.value) * k;
  U.uSat.value += (g.sat - U.uSat.value) * k;
  U.uVig.value += (g.vig - U.uVig.value) * k;
  U.uGrain.value += (g.grain - U.uGrain.value) * k;
  U.uOld.value += (g.old - U.uOld.value) * k;
  U.uCA.value += (g.ca * 0.55 - U.uCA.value) * k;
  tint.setRGB(...g.tint); U.uTint.value.lerp(tint, k);
  flash.setRGB(...g.flash); U.uFlash.value.lerp(flash, 1 - Math.exp(-dt * 10));
  bloom.strength += (g.bloom * 0.62 - bloom.strength) * k;
  bloom.radius += (g.bloomR * 0.8 - bloom.radius) * k;
  bloom.threshold += (Math.min(0.97, g.bloomT + 0.06) - bloom.threshold) * k;
}
function draw(s, rt) {
  s.camera.aspect = ctx.aspect; s.camera.updateProjectionMatrix();
  renderer.setRenderTarget(directColor ? rt : rtS);
  renderer.clear();
  renderer.render(s.scene, s.camera);
  if (!directColor) {
    const D = dofMat.uniforms, dof = s.dof || {};
    D.uNear.value = s.camera.near; D.uFar.value = s.camera.far; D.uFocus.value = dof.focus ?? 5; D.uAper.value = Q.has('nodof') || lowFx ? 0 : (dof.aper ?? 0) * 0.5;
    renderer.setRenderTarget(rt); renderer.render(dofScene, fsCam);
  }
  if (bloom.enabled !== false) bloom.render(renderer, null, rt, 0, false);
}
let last = performance.now(), fpsAcc = 0, fpsN = 0, slow = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (hidden) return;
  let dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (Q.has('fixed')) dt = 1 / 60;
  ctx.time += dt;
  if (P.down) P.hold += dt;
  const pf = ctx.aspect < 1 ? Math.min(1.55, 1 / Math.sqrt(ctx.aspect)) : 1; // portrait screens: widen the view
  const widen = (s) => { if (s && pf !== 1) { s.camera.userData.fov0 = s.camera.fov; s.camera.fov *= pf; s.camera.updateProjectionMatrix(); } };
  const unwiden = (s) => { if (s && s.camera.userData.fov0) { s.camera.fov = s.camera.userData.fov0; s.camera.userData.fov0 = 0; } };
  // the outgoing scene updates first, so the incoming scene's colour grade wins during the cross-fade
  if (prev) {
    prev.t += dt; prev.update(dt, ctx); widen(prev);
    mix += dt / mixDur;
  }
  if (curS) {
    curS.t += dt;
    curS.update(dt, ctx); widen(curS);
    ui.update(dt, curS, ctx);
    ctx.game?.update(dt, curS, ctx);
  }
  P.dx = 0; P.dy = 0;
  applyGrade(dt);
  U.uTime.value = ctx.time;
  if (prev) {
    draw(prev, rtA);
    // In the first burn the distant auction is initially covered. The moving
    // chandelier and burn stay live; refresh the hall more often as it is revealed.
    const openingBurn = XHS && prev.def.id === 'gate' && cur === 'prologue';
    if (!openingBurn || ctx.time >= nextAuctionDraw || mix >= 1) {
      draw(curS, rtB);
      if (openingBurn) nextAuctionDraw = ctx.time + 0.08 * (1 - mix);
    }
    U.tA.value = rtA.texture; U.tB.value = rtB.texture; U.uMix.value = Math.min(1, mix);
  } else if (curS) {
    draw(curS, rtA); U.tA.value = rtA.texture; U.uMix.value = 0;
  }
  unwiden(curS); unwiden(prev);
  if (prev && mix >= 1) { dispose(prev); prev = null; mix = 0; }
  document.body.classList.toggle('xfade', !!prev);
  renderer.setRenderTarget(null);
  renderer.render(fsScene, fsCam);
  fpsAcc += dt; fpsN++;
  if (fpsAcc > 1) {
    ctx.fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0;
    // adaptive quality: drop resolution first, then depth of field
    if (ctx.time > 4 && !Q.has('fixed')) {
      slow = ctx.fps < (LOW ? 26 : 42) ? slow + 1 : 0;
      if (slow >= 3) { slow = 0; if (!lowFx) lowFx = true; else if (DPR > 0.8) { DPR = Math.max(0.75, DPR - 0.2); renderer.setPixelRatio(DPR); resize(); } else if (bloom.enabled !== false) { bloom.enabled = false; } }
    }
  }
}

// ---------- boot ----------
ui.init(ctx).then(() => Game.load()).then((save) => {
  ctx.game = new Game(ctx, save);
  keepAwake(true);
  ctx.game.boot(Q);
  requestAnimationFrame((t) => { last = t; frame(t); });
  window.__ready = true;
});
