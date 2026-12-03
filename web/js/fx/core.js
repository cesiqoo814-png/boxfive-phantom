import * as THREE from 'three';
import { TIER } from '../platform.js';
const LOWT = TIER === 'low';
import { NOISE } from '../glsl.js';

export const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

// Most scenes build synchronously. The entrance can advance the same scenery builders across frames.
export function finishBuild(steps) {
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}

// ---------- environment map: a dark house with warm points of light (gives gold its glints) ----------
let ENV = null;
export function getEnv(renderer) {
  if (ENV) return ENV;
  const pm = new THREE.PMREMGenerator(renderer);
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.MeshBasicMaterial({ color: 0x0b0705, side: THREE.BackSide })));
  const warm = new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 5.5, 2.6) });
  for (let i = 0; i < 40; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(rnd(0.4, 1.2), 8, 6), warm);
    const a = rnd(0, Math.PI * 2), e = rnd(-0.2, 0.9);
    m.position.set(Math.cos(a) * 30 * Math.cos(e), Math.sin(e) * 30, Math.sin(a) * 30 * Math.cos(e)); s.add(m);
  }
  const top = new THREE.Mesh(new THREE.CircleGeometry(12, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.6, 1.0) }));
  top.position.y = 40; top.rotation.x = Math.PI / 2; s.add(top);
  const red = new THREE.Mesh(new THREE.PlaneGeometry(80, 18), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 0.02, 0.02), side: THREE.DoubleSide }));
  red.position.set(0, -8, -30); s.add(red);
  ENV = pm.fromScene(s, 0.02).texture;
  return ENV;
}

export function gold(o = {}) {
  return new THREE.MeshStandardMaterial({ color: o.color ?? 0xc9963f, metalness: 1, roughness: o.rough ?? 0.32, envMapIntensity: o.env ?? 1.2, ...o.extra });
}

// ---------- soft round sprite texture ----------
let GLOW = null;
export function glowTex() {
  if (GLOW) return GLOW;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,255,255,.55)'); gr.addColorStop(0.45, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  GLOW = new THREE.CanvasTexture(c); return GLOW;
}
export function glow(color = 0xffb060, size = 1, intensity = 1) {
  size *= 0.78; intensity *= 0.8; // v5.1: smaller, softer halos everywhere
  const m = new THREE.SpriteMaterial({ map: glowTex(), color: new THREE.Color(color).multiplyScalar(intensity), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  const s = new THREE.Sprite(m); s.scale.setScalar(size); return s;
}

// ---------- dust motes, brighter inside light cones ----------
export function dust(n, box, o = {}) {
  n = Math.round(n * (LOWT ? 0.45 : 0.7));
  const g = new THREE.BufferGeometry();
  const p = new Float32Array(n * 3), r = new Float32Array(n);
  for (let i = 0; i < n; i++) { p[i * 3] = rnd(box.min.x, box.max.x); p[i * 3 + 1] = rnd(box.min.y, box.max.y); p[i * 3 + 2] = rnd(box.min.z, box.max.z); r[i] = Math.random(); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aR', new THREE.BufferAttribute(r, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 }, uSize: { value: o.size ?? 30 }, uBase: { value: o.base ?? 0.08 }, uColor: { value: new THREE.Color(o.color ?? 0xffd9a0) },
      uMin: { value: box.min }, uMax: { value: box.max }, uWind: { value: new THREE.Vector3(...(o.wind || [0.02, -0.01, 0])) },
      uConeA: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] }, uConeD: { value: [new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, -1, 0)] },
      uConeK: { value: new THREE.Vector3(0, 0, 0) }, uConeC: { value: new THREE.Vector3(0.95, 0.95, 0.95) }, uFade: { value: 1 },
    },
    vertexShader: /* glsl */`
      attribute float aR; uniform float uTime, uSize, uBase; uniform vec3 uMin, uMax, uWind;
      uniform vec3 uConeA[3]; uniform vec3 uConeD[3]; uniform vec3 uConeK; uniform vec3 uConeC; varying float vB;
      ${NOISE}
      void main(){
        vec3 sz = uMax-uMin; vec3 p = position + uWind*uTime*(0.5+aR);
        p += vec3(vnoise(position*.5+uTime*.05), vnoise(position*.5+7.+uTime*.04), vnoise(position*.5+13.+uTime*.05))*.8-.4;
        p = uMin + mod(p-uMin, sz);
        float b = uBase;
        for(int i=0;i<3;i++){ vec3 d = p-uConeA[i]; float c = dot(normalize(d), uConeD[i]); b += uConeK[i]*smoothstep(uConeC[i], uConeC[i]+.03, c)/(1.+.03*dot(d,d)); }
        vB = b*(.4+.6*fract(aR*7.3))*(.6+.4*sin(uTime*(1.+aR*2.)+aR*40.));
        vec4 mv = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*mv;
        gl_PointSize = uSize*(.35+aR*.9)/(-mv.z);
      }`,
    fragmentShader: /* glsl */`uniform vec3 uColor; uniform float uFade; varying float vB;
      void main(){ vec2 c = gl_PointCoord-.5; float a = smoothstep(.5,.0,length(c)); gl_FragColor = vec4(uColor*vB*a*uFade, 1.); }`,
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false;
  pts.userData.update = (t) => { m.uniforms.uTime.value = t; };
  return pts;
}

// ---------- volumetric light cone ----------
export function beam(o = {}) {
  const h = o.h ?? 10, r0 = o.r0 ?? 0.15, r1 = o.r1 ?? 2;
  const geo = new THREE.CylinderGeometry(r0, r1, h, 48, 24, true); geo.translate(0, -h / 2, 0);
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(o.color ?? 0xffe2b0) }, uK: { value: o.k ?? 0.35 }, uH: { value: h }, uSmoke: { value: o.smoke ?? 0.6 } },
    vertexShader: `varying vec3 vN, vV, vP; varying float vY; uniform float uH;
      void main(){ vec4 w = modelMatrix*vec4(position,1.); vP = w.xyz; vN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition-w.xyz); vY = -position.y/uH; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */`uniform float uTime, uK, uSmoke; uniform vec3 uColor; varying vec3 vN, vV, vP; varying float vY;
      ${NOISE}
      void main(){
        float f = abs(dot(normalize(vN), normalize(vV))); f = pow(f, 2.2);
        float fall = smoothstep(0.,.06,vY)*pow(clamp(1.-vY,0.,1.),1.4);
        float n = mix(1., fbm3(vP*.45+vec3(0.,-uTime*.12,uTime*.05))*1.6, uSmoke);
        gl_FragColor = vec4(uColor*uK*f*fall*n, 1.);
      }`,
  });
  const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; mesh.renderOrder = 5;
  mesh.userData.update = (t) => { m.uniforms.uTime.value = t; };
  // aim helper: point the cone from apex to target
  mesh.userData.aim = (apex, target) => { mesh.position.copy(apex); const d = new THREE.Vector3().subVectors(target, apex).normalize(); mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), d); };
  return mesh;
}

// ---------- candle flames (instanced billboards) ----------
export function flames(list, o = {}) {
  const n = list.length;
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const off = new Float32Array(n * 3), seed = new Float32Array(n), lit = new Float32Array(n), sc = new Float32Array(n);
  list.forEach((p, i) => { off[i * 3] = p.x; off[i * 3 + 1] = p.y; off[i * 3 + 2] = p.z; seed[i] = Math.random() * 100; lit[i] = o.lit ?? 1; sc[i] = p.s ?? 1; });
  geo.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 3));
  geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 1));
  const litA = new THREE.InstancedBufferAttribute(lit, 1); litA.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aLit', litA);
  geo.setAttribute('aS', new THREE.InstancedBufferAttribute(sc, 1));
  geo.instanceCount = n;
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uSize: { value: o.size ?? 0.06 }, uI: { value: o.intensity ?? 6 }, uWind: { value: 0 } },
    vertexShader: /* glsl */`attribute vec3 aOff; attribute float aSeed, aLit, aS; uniform float uTime, uSize, uWind; varying vec2 vUv; varying float vLit, vSeed;
      void main(){
        vUv = position.xy + vec2(.5,0.); vLit = aLit; vSeed = aSeed;
        float s = uSize*aS*(0.9+0.12*sin(uTime*13.+aSeed))*smoothstep(0.,.3,aLit);
        vec4 mv = modelViewMatrix*vec4(aOff,1.);
        vec2 q = position.xy*vec2(s, s*2.6);
        q.x += position.y*s*(sin(uTime*3.1+aSeed)*.25 + uWind)*.8;
        mv.xy += q; gl_Position = projectionMatrix*mv;
      }`,
    fragmentShader: /* glsl */`varying vec2 vUv; varying float vLit, vSeed; uniform float uI, uTime;
      void main(){
        vec2 p = vUv-vec2(.5,.0); p.x *= 2.;
        float y = clamp(p.y,0.,1.); float w = mix(.95, .0, pow(y,1.1)) * smoothstep(0.,.18,y+.02);
        float d = abs(p.x)/(max(w,.001)*.5+.0001);
        float a = (1.-smoothstep(.55,1.,d)) * (1.-smoothstep(.7,1.,y));
        float core = (1.-smoothstep(.0,.6,d))*(1.-smoothstep(.15,.55,y))*smoothstep(.02,.12,y);
        vec3 col = mix(vec3(1.,.42,.1), vec3(1.,.82,.45), smoothstep(.1,.6,1.-y)) * a + vec3(1.,.95,.85)*core*1.5;
        col += vec3(.15,.25,1.)*(1.-smoothstep(.0,.12,y))*a*.6;
        gl_FragColor = vec4(col*uI*vLit, 1.);
      }`,
  });
  const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; mesh.renderOrder = 6;
  mesh.userData.update = (t) => { m.uniforms.uTime.value = t; };
  mesh.userData.lit = litA;
  mesh.userData.setLit = (i, v) => { litA.array[i] = v; litA.needsUpdate = true; };
  return mesh;
}

// candle bodies (instanced cylinders)
export function candleBodies(list, o = {}) {
  const geo = new THREE.CylinderGeometry(o.r ?? 0.018, o.r ?? 0.018, 1, 10, 1); geo.translate(0, -0.5, 0);
  const mat = new THREE.MeshStandardMaterial({ color: o.color ?? 0xf1e2c4, roughness: 0.55, emissive: new THREE.Color(0x4a2a10), emissiveIntensity: o.glow ?? 0.6 });
  const mesh = new THREE.InstancedMesh(geo, mat, list.length);
  const M = new THREE.Matrix4();
  list.forEach((p, i) => { M.makeScale(p.s ?? 1, p.h ?? 0.2, p.s ?? 1); M.setPosition(p.x, p.y, p.z); mesh.setMatrixAt(i, M); });
  return mesh;
}

// ---------- drifting smoke / mist sheet ----------
export function smoke(w, h, o = {}) {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: o.additive ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(o.color ?? 0x8a7a68) }, uA: { value: o.alpha ?? 0.35 }, uSeed: { value: Math.random() * 50 }, uSpeed: { value: o.speed ?? 0.03 }, uScale: { value: o.scale ?? 1.2 } },
    vertexShader: `varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */`uniform float uTime, uA, uSeed, uSpeed, uScale; uniform vec3 uColor; varying vec2 vUv; varying vec3 vW;
      ${NOISE}
      void main(){
        vec2 q = vUv*vec2(${(w / h).toFixed(3)},1.)*uScale;
        float n = fbm(vec3(q*2. + vec2(uTime*uSpeed, uTime*uSpeed*.3), uSeed + uTime*.02));
        n = smoothstep(.35,.85,n);
        float e = smoothstep(0.,.25,vUv.x)*smoothstep(1.,.75,vUv.x)*smoothstep(0.,.3,vUv.y)*smoothstep(1.,.6,vUv.y);
        gl_FragColor = vec4(uColor, n*e*uA);
      }`,
  });
  if (o.additive) m.fragmentShader = m.fragmentShader.replace('gl_FragColor = vec4(uColor, n*e*uA);', 'gl_FragColor = vec4(uColor*n*e*uA, 1.);');
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); mesh.renderOrder = 4;
  mesh.userData.update = (t) => { m.uniforms.uTime.value = t; };
  return mesh;
}

// call userData.update(t) on every descendant that has one
export function tick(root, t, dt) { root.traverse((o) => o.userData.update && o.userData.update(t, dt)); }

// subtle camera sway driven by pointer
export function lookSway(cam, base, target, ptr, amt = [0.6, 0.35], dt = 0.016, k = 2.5) {
  cam.userData.sx = damp(cam.userData.sx || 0, ptr.x, k, dt);
  cam.userData.sy = damp(cam.userData.sy || 0, ptr.y, k, dt);
  cam.position.copy(base);
  const t = target.clone(); t.x += cam.userData.sx * amt[0]; t.y += cam.userData.sy * amt[1];
  cam.lookAt(t);
}
