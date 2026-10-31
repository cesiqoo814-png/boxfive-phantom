import * as THREE from 'three';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { NOISE, TONE } from './glsl.js';
import { UI } from './ui.js';
import { Audio } from './audio.js';
import { SCENES } from './scenes/index.js';
import { Game } from './game/game.js';

const Q = new URLSearchParams(location.search);
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false });
let DPR = Math.min(window.devicePixelRatio || 1, +(Q.get('dpr') || 1.5));
let lowFx = Q.has('low');
renderer.setPixelRatio(DPR);
renderer.toneMapping = THREE.NoToneMapping;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.shadowMap.enabled = false;

let W = 0, H = 0;
const rtOpts = { type: THREE.HalfFloatType, samples: 0, depthBuffer: false };
const rtA = new THREE.WebGLRenderTarget(4, 4, rtOpts);
const rtB = new THREE.WebGLRenderTarget(4, 4, rtOpts);
// scene render target (MSAA + depth texture) -> depth-of-field pass -> rtA / rtB
const rtS = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthBuffer: true, depthTexture: new THREE.DepthTexture(4, 4, THREE.FloatType) });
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
  THREE, renderer, ui, audio, Q,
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
  next: () => go(cur + 1),
  go: (i) => go(i),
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
const built = new Map();
let cur = -1, prev = null, curS = null, mix = 0, mixDur = 2.2;
function build(i) {
  if (!built.has(i)) { const s = SCENES[i].build(ctx); s.def = SCENES[i]; s.t = 0; built.set(i, s); }
  return built.get(i);
}
function go(i, opts = {}) {
  if (i < 0 || i >= SCENES.length || (mix > 0 && !opts.force)) return;
  if (i === cur && !opts.force) return;
  const nxt = build(i);
  nxt.t = +(opts.t || 0);
  if (curS && !opts.cut) { prev = curS; mix = 0.0001; mixDur = SCENES[i].mixDur || 2.4; }
  else if (curS) { curS.exit?.(ctx); }
  cur = i; curS = nxt;
  ui.sceneChange(i, SCENES[i], SCENES);
  ctx.game?.objective(null); ctx.game?.hideEnding();
  nxt.enter?.(ctx);
  ctx.game?.setScene(nxt);
  if (nxt.t > 0) { // fast-forward (debug / screenshots)
    const T = nxt.t; nxt.t = 0; const st = 1 / 30;
    for (let k = 0; k < T / st; k++) { nxt.t += st; ctx.time += st; nxt.update(st, ctx); ui.update(st, nxt, ctx); }
  }
  // prebuild the following scene when idle
  if (i + 1 < SCENES.length) setTimeout(() => build(i + 1), 1200);
}
ctx.goTo = go;

// ---------- input ----------
const P = ctx.pointer;
function setP(e) {
  const r = canvas.getBoundingClientRect();
  const nx = ((e.clientX - r.left) / r.width) * 2 - 1, ny = -((e.clientY - r.top) / r.height) * 2 + 1;
  P.dx += nx - P.x; P.dy += ny - P.y; P.x = nx; P.y = ny; P.px = e.clientX; P.py = e.clientY;
}
addEventListener('pointermove', (e) => {
  setP(e);
  if (P.down) {
    P.moved += Math.hypot(e.movementX || 0, e.movementY || 0);
    if (P.moved > 5 && curS?.player && !curS.noDragLook && !ctx.ui.cardOpen) curS.player.look((e.movementX || 0) * 0.0045, -(e.movementY || 0) * 0.0045);
  }
});
canvas.addEventListener('pointerdown', (e) => { setP(e); P.down = true; P.downAt = ctx.time; P.moved = 0; P.hold = 0; audio.unlock(); curS?.onDown?.(ctx, e); });
addEventListener('pointerup', (e) => {
  if (!P.down) return; setP(e); P.down = false;
  const click = P.moved < 8 && P.hold < 0.35;
  if (click && curS?.sub) curS.skip?.();
  if (click && curS && !ctx.ui.cardOpen && ctx.game) { if (ctx.game.click(curS, ctx)) return; }
  const r = curS?.onUp?.(ctx, e, click);
  if (click && !r && curS && ctx.game) ctx.game.floorClick(curS, ctx);
});
addEventListener('keydown', (e) => {
  if (ui.cardOpen) { if (e.key === 'Escape' || e.key === ' ') { ui.closeCard(); e.preventDefault(); } return; }
  if (ctx.game?.jour.classList.contains('open') && e.key === 'Escape') { ctx.game.jour.classList.remove('open'); return; }
  if (e.key === 'Escape' || e.key === 'Backspace') { ctx.game?.back(curS, ctx); return; }
  if (e.key === ' ' && !curS?.captureKeys) { e.preventDefault(); curS?.skip?.(); return; }
  if (Q.has('debug') && (e.key === 'PageDown' || e.key === ']')) { go(cur + 1); return; }
  if (Q.has('debug') && (e.key === 'PageUp' || e.key === '[')) { go(cur - 1); return; }
  if (e.key === 'j' || e.key === 'J') { ctx.game?.openJournal(); return; }
  const k = e.key.toLowerCase(); if (!curS?.captureKeys) ctx.keys.add(k);
  curS?.onKey?.(ctx, e);
});
addEventListener('keyup', (e) => { ctx.keys.delete(e.key.toLowerCase()); curS?.onKeyUp?.(ctx, e); });
addEventListener('blur', () => ctx.keys.clear());
let wheelAcc = 0, wheelLock = 0;
addEventListener('wheel', (e) => {
  if (ui.cardOpen || ui.progOpen || ctx.game?.jour.classList.contains('open')) return;
  if (curS?.player && !curS.noZoom) { if (e.ctrlKey) e.preventDefault(); curS.player.zoom(e.deltaY * (e.ctrlKey ? 4 : 1)); return; }
  if (curS?.onWheel?.(ctx, e)) return;
}, { passive: false });
ui.onNav = (i) => go(i);
document.getElementById('sub').addEventListener('click', () => curS?.skip?.());
document.getElementById('again').onclick = () => { document.body.classList.remove('fin'); go(1, { force: true }); };
document.getElementById('creditsBtn').onclick = () => ui.openCard('sources');
ui.onNext = () => go(cur + 1);

// ---------- resize ----------
function resize() {
  W = innerWidth; H = innerHeight;
  renderer.setSize(W, H, false);
  const w = Math.floor(W * DPR), h = Math.floor(H * DPR);
  rtA.setSize(w, h); rtB.setSize(w, h); rtS.setSize(w, h); bloom.setSize(w, h);
  dofMat.uniforms.uRes.value.set(w, h); dofMat.uniforms.uMaxR.value = Math.round(h / 90);
  grade.uniforms.uRes.value.set(w, h);
  ctx.aspect = W / H;
  for (const s of built.values()) { s.camera.aspect = ctx.aspect; s.camera.updateProjectionMatrix(); s.resize?.(ctx); }
}
addEventListener('resize', resize);
resize();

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
  U.uCA.value += (g.ca - U.uCA.value) * k;
  tint.setRGB(...g.tint); U.uTint.value.lerp(tint, k);
  flash.setRGB(...g.flash); U.uFlash.value.lerp(flash, 1 - Math.exp(-dt * 10));
  bloom.strength += (g.bloom - bloom.strength) * k;
  bloom.radius += (g.bloomR - bloom.radius) * k;
  bloom.threshold += (g.bloomT - bloom.threshold) * k;
}
function draw(s, rt) {
  s.camera.aspect = ctx.aspect; s.camera.updateProjectionMatrix();
  renderer.setRenderTarget(rtS);
  renderer.clear();
  renderer.render(s.scene, s.camera);
  const D = dofMat.uniforms, dof = s.dof || {};
  D.uNear.value = s.camera.near; D.uFar.value = s.camera.far; D.uFocus.value = dof.focus ?? 5; D.uAper.value = Q.has('nodof') || lowFx ? 0 : (dof.aper ?? 0);
  renderer.setRenderTarget(rt); renderer.render(dofScene, fsCam);
  bloom.render(renderer, null, rt, 0, false);
}
let last = performance.now(), fpsAcc = 0, fpsN = 0, slow = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (Q.has('fixed')) dt = 1 / 60;
  ctx.time += dt;
  if (P.down) P.hold += dt;
  const pf = ctx.aspect < 1 ? Math.min(1.55, 1 / Math.sqrt(ctx.aspect)) : 1; // portrait screens: widen the view
  const widen = (s) => { if (s && pf !== 1) { s.camera.userData.fov0 = s.camera.fov; s.camera.fov *= pf; s.camera.updateProjectionMatrix(); } };
  const unwiden = (s) => { if (s && s.camera.userData.fov0) { s.camera.fov = s.camera.userData.fov0; s.camera.userData.fov0 = 0; } };
  if (curS) {
    curS.t += dt;
    curS.update(dt, ctx); widen(curS);
    ui.update(dt, curS, ctx);
    ctx.game?.update(dt, curS, ctx);
  }
  if (prev) {
    prev.t += dt; prev.update(dt, ctx); widen(prev);
    mix += dt / mixDur;
    if (mix >= 1) { unwiden(prev); prev.exit?.(ctx); prev = null; mix = 0; }
  }
  P.dx = 0; P.dy = 0;
  applyGrade(dt);
  U.uTime.value = ctx.time;
  if (prev) {
    draw(prev, rtA); draw(curS, rtB);
    U.tA.value = rtA.texture; U.tB.value = rtB.texture; U.uMix.value = Math.min(1, mix);
  } else if (curS) {
    draw(curS, rtA); U.tA.value = rtA.texture; U.uMix.value = 0;
  }
  unwiden(curS); unwiden(prev);
  renderer.setRenderTarget(null);
  renderer.render(fsScene, fsCam);
  fpsAcc += dt; fpsN++;
  if (fpsAcc > 1) {
    ctx.fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0;
    // adaptive quality: drop resolution first, then depth of field
    if (ctx.time > 4 && !Q.has('fixed')) {
      slow = ctx.fps < 42 ? slow + 1 : 0;
      if (slow >= 3) { slow = 0; if (DPR > 1.01) { DPR = Math.max(1, DPR - 0.25); renderer.setPixelRatio(DPR); resize(); } else if (!lowFx) { lowFx = true; } }
    }
  }
}

// ---------- boot ----------
ui.init(ctx).then(() => {
  ctx.game = new Game(ctx);
  const start = Q.has('scene') ? +Q.get('scene') : 0;
  go(start, { t: Q.get('t') || 0, cut: true });
  requestAnimationFrame((t) => { last = t; frame(t); });
  window.__ready = true;
});
