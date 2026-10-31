import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { NOISE } from '../glsl.js';
import { gold, rnd } from './core.js';

// ---------- the half mask (covers the wearer's right side; viewer's left) ----------
// Face-local units in metres; z points out of the face.
function maskSurf(x, y) {
  let z = 0.062 * Math.sqrt(Math.max(0, 1 - (x / 0.088) ** 2 - (y / 0.13) ** 2));
  z += 0.02 * Math.exp(-(((x + 0.002) / 0.011) ** 2)) * (1 / (1 + Math.exp(-(0.035 - y) / 0.012))) * (1 / (1 + Math.exp((-0.045 - y) / 0.01))); // nose ridge
  z += 0.006 * Math.exp(-(((y - 0.032) / 0.01) ** 2)) * Math.exp(-(((x + 0.03) / 0.03) ** 2)); // brow
  z -= 0.012 * Math.exp(-(((x + 0.032) / 0.018) ** 2) - (((y - 0.012) / 0.012) ** 2)); // eye socket
  z += 0.007 * Math.exp(-(((x + 0.045) / 0.02) ** 2) - (((y + 0.02) / 0.015) ** 2)); // cheekbone
  return z;
}
export function halfMask(o = {}) {
  const nx = 90, ny = 120, x0 = -0.085, x1 = 0.012, y0 = -0.075, y1 = 0.105;
  const geo = new THREE.PlaneGeometry(x1 - x0, y1 - y0, nx, ny); geo.translate((x0 + x1) / 2, (y0 + y1) / 2, 0);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, maskSurf(p.getX(i), p.getY(i)));
  geo.computeVertexNormals();
  const mat = new THREE.MeshPhysicalMaterial({ color: o.color ?? 0xf3eee4, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.25, sheen: 0.4, sheenColor: new THREE.Color(0xffffff), side: THREE.DoubleSide, envMapIntensity: 1.1, emissive: new THREE.Color(o.emissive ?? 0x000000) });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vFace;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFace = position.xy;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vFace;
      float maskIn(vec2 p){
        float e = length((p - vec2(-.028,.018))/vec2(.056,.083));          // main oval
        float inner = p.x - (.006 - max(0., -p.y-.03)*.4);                    // edge running down the nose
        float lower = (-.058 + (p.x+.03)*(p.x+.03)*14.) - p.y;                // lower edge sweeping to the cheek
        float eye = length((p - vec2(-.031,.011))/vec2(.0145,.0085));         // eye opening
        return (e < 1. && inner < 0. && lower < 0. && eye > 1.) ? 1. : 0.;
      }`).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (maskIn(vFace) < .5) discard;');
  };
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.mat = mat;
  return mesh;
}

// ---------- red rose tied with a black satin ribbon ----------
function petalGeo(w, h, cup, roll) {
  const g = new THREE.PlaneGeometry(1, 1, 10, 12); g.translate(0, 0.5, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i);
    const width = Math.sin(Math.min(1, y * 1.15) * Math.PI * 0.62 + 0.25) * (0.6 + 0.4 * y);
    x *= width * w; const yy = y * h;
    let z = cup * (x / w) * (x / w) * 4 * (0.4 + y) - roll * Math.max(0, y - 0.7) ** 2 * 6;
    p.setXYZ(i, x, yy, z);
  }
  g.computeVertexNormals();
  return g;
}
export function rose(o = {}) {
  const G = new THREE.Group();
  const petals = [];
  const n = 26;
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1);
    const pg = petalGeo(0.016 + k * 0.022, 0.022 + k * 0.016, 0.006 + k * 0.004, k * 0.012);
    const tilt = 0.12 + k * k * 1.15;
    pg.rotateX(-tilt); pg.translate(0, 0, 0.002 + k * 0.012);
    pg.rotateY(i * 2.39996);
    pg.translate(0, -k * 0.006, 0);
    petals.push(pg);
  }
  const petalMat = new THREE.MeshPhysicalMaterial({ color: o.color ?? 0x7c0710, roughness: 0.55, sheen: 1, sheenColor: new THREE.Color(0xff2a2a), sheenRoughness: 0.35, side: THREE.DoubleSide, envMapIntensity: 0.4 });
  const head = new THREE.Mesh(mergeGeometries(petals), petalMat); G.add(head);
  const sep = []; for (let i = 0; i < 5; i++) { const s = petalGeo(0.008, 0.03, 0.002, 0.0); s.rotateX(-1.9); s.rotateY(i * 1.2566); sep.push(s); }
  const green = new THREE.MeshStandardMaterial({ color: 0x1d3a17, roughness: 0.6, side: THREE.DoubleSide });
  G.add(new THREE.Mesh(mergeGeometries(sep), green));
  const stemC = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.004, -0.12, 0.003), new THREE.Vector3(-0.003, -0.26, -0.002), new THREE.Vector3(0.002, -0.38, 0)]);
  G.add(new THREE.Mesh(new THREE.TubeGeometry(stemC, 30, 0.0035, 6), green));
  for (const [y, a] of [[-0.12, 0.6], [-0.2, 3.6]]) { const l = petalGeo(0.02, 0.05, 0.004, 0.0); l.rotateX(-1.1); l.rotateY(a); l.translate(0, y, 0); G.add(new THREE.Mesh(l, green)); }
  // ribbon: knot + two loops + two tails (satin)
  const satin = new THREE.MeshPhysicalMaterial({ color: 0x050505, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.15, sheen: 0.6, sheenColor: new THREE.Color(0x777777), side: THREE.DoubleSide });
  const rib = [];
  const strip = (pts, w) => { const c = new THREE.CatmullRomCurve3(pts); const N = 40, pos = [], idx = []; for (let i = 0; i <= N; i++) { const t = i / N, p = c.getPoint(t), tg = c.getTangent(t), side = new THREE.Vector3(0, 0, 1).cross(tg).normalize().multiplyScalar(w / 2); const tw = new THREE.Vector3().crossVectors(tg, side).normalize().multiplyScalar(w * 0.35 * Math.sin(t * 6)); pos.push(p.x + side.x + tw.x, p.y + side.y + tw.y, p.z + side.z + tw.z + w / 2, p.x - side.x, p.y - side.y, p.z - side.z - w / 2); if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  const ky = -0.17;
  const knot = new THREE.TorusGeometry(0.008, 0.006, 8, 16); knot.translate(0, ky, 0); rib.push(knot.toNonIndexed());
  const V = (x, y, z) => new THREE.Vector3(x, ky + y, z);
  rib.push(strip([V(0, 0, 0), V(0.03, 0.025, 0.01), V(0.055, 0.005, 0.005), V(0.03, -0.012, 0), V(0, 0, 0)], 0.016).toNonIndexed());
  rib.push(strip([V(0, 0, 0), V(-0.03, 0.028, -0.01), V(-0.058, 0.008, 0), V(-0.03, -0.012, 0.004), V(0, 0, 0)], 0.016).toNonIndexed());
  rib.push(strip([V(0, 0, 0), V(0.015, -0.05, 0.01), V(0.03, -0.11, 0.0), V(0.04, -0.15, 0.012)], 0.014).toNonIndexed());
  rib.push(strip([V(0, 0, 0), V(-0.012, -0.06, -0.005), V(-0.02, -0.12, 0.01), V(-0.035, -0.16, 0)], 0.014).toNonIndexed());
  G.add(new THREE.Mesh(mergeGeometries(rib.map((g) => { if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); if (!g.attributes.normal) g.computeVertexNormals(); return g; })), satin));
  G.userData.petalMat = petalMat;
  return G;
}

// ---------- Lot 665: barrel-organ music box with a monkey in Persian robes playing cymbals ----------
export function musicBox() {
  const G = new THREE.Group();
  const paint = (c, r = 0.75) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0 });
  const wood = paint(0x3b1f12, 0.5), trim = gold({ rough: 0.35 });
  const box = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.2, 0.22, 3, 0.015), wood); box.position.y = 0.1; G.add(box);
  for (const y of [0.012, 0.188]) { const t = new THREE.Mesh(new RoundedBoxGeometry(0.355, 0.016, 0.235, 2, 0.006), trim); t.position.y = y; G.add(t); }
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.11), new THREE.MeshStandardMaterial({ color: 0x7a1410, roughness: 0.6 })); panel.position.set(0, 0.1, 0.111); G.add(panel);
  const frame = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.004, 6, 30), trim); frame.scale.set(2.3, 1, 1); frame.position.set(0, 0.1, 0.113); G.add(frame);
  for (const x of [-0.13, 0.13]) for (const z of [-0.085, 0.085]) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 8), trim); f.position.set(x, -0.008, z); G.add(f); }
  // crank
  const crank = new THREE.Group(); crank.position.set(0.18, 0.1, 0);
  const ax = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.04, 8), trim); ax.rotation.z = Math.PI / 2; ax.position.x = 0.012; crank.add(ax);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.07, 0.01), trim); arm.position.set(0.03, -0.03, 0); crank.add(arm);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.03, 10), wood); knob.rotation.z = Math.PI / 2; knob.position.set(0.045, -0.06, 0); crank.add(knob);
  G.add(crank);
  // the monkey (papier-mâché)
  const M = new THREE.Group(); M.position.set(0, 0.2, 0); G.add(M);
  const fur = paint(0x5b3a22, 0.85), face = paint(0xc9a27a, 0.7), robe = new THREE.MeshPhysicalMaterial({ color: 0x3a1450, roughness: 0.7, sheen: 1, sheenColor: new THREE.Color(0xb070ff) });
  const robeG = new THREE.LatheGeometry([[0.001, 0], [0.085, 0.0], [0.09, 0.02], [0.07, 0.07], [0.055, 0.12], [0.045, 0.14], [0.001, 0.145]].map(([r, y]) => new THREE.Vector2(r, y)), 28);
  const body = new THREE.Mesh(robeG, robe); M.add(body);
  const sash = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.008, 6, 28), trim); sash.rotation.x = Math.PI / 2; sash.position.y = 0.07; M.add(sash);
  const hem = new THREE.Mesh(new THREE.TorusGeometry(0.087, 0.006, 6, 30), trim); hem.rotation.x = Math.PI / 2; hem.position.y = 0.012; M.add(hem);
  const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.06, 0.06, 20, 1, true, -0.9, 1.8), new THREE.MeshStandardMaterial({ color: 0xb08a2a, roughness: 0.4, metalness: 0.6, side: THREE.DoubleSide })); vest.position.set(0, 0.105, 0.004); M.add(vest);
  const headG = new THREE.Group(); headG.position.y = 0.19; M.add(headG);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.052, 24, 18), fur); head.scale.set(1, 0.95, 0.95); headG.add(head);
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.033, 20, 14), face); muzzle.scale.set(1.1, 0.8, 0.7); muzzle.position.set(0, -0.016, 0.034); headG.add(muzzle);
  const facePl = new THREE.Mesh(new THREE.SphereGeometry(0.038, 20, 14), face); facePl.scale.set(1.15, 0.9, 0.55); facePl.position.set(0, 0.006, 0.03); headG.add(facePl);
  const eyeM = new THREE.MeshPhysicalMaterial({ color: 0x050302, roughness: 0.1, clearcoat: 1 });
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 12, 8), eyeM); e.position.set(s * 0.017, 0.012, 0.055); headG.add(e);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.02, 14, 10), face); ear.scale.set(0.5, 1, 1); ear.position.set(s * 0.052, 0.005, 0); headG.add(ear);
  }
  const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.004, 8, 6), eyeM); nostril.position.set(0, -0.008, 0.06); headG.add(nostril);
  // turban + feather jewel
  const turban = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.02, 10, 24), new THREE.MeshPhysicalMaterial({ color: 0xd8c9a8, roughness: 0.8, sheen: 0.8 })); turban.rotation.x = Math.PI / 2; turban.position.y = 0.04; headG.add(turban);
  const tTop = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 10, 0, 6.3, 0, 1.6), turban.material); tTop.position.y = 0.045; headG.add(tTop);
  const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.008), new THREE.MeshPhysicalMaterial({ color: 0xc01020, roughness: 0.05, metalness: 0.2, clearcoat: 1 })); jewel.position.set(0, 0.05, 0.058); headG.add(jewel);
  const plume = new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.07, 6), paint(0xf0e6d0, 0.9)); plume.position.set(0, 0.095, 0.045); plume.rotation.x = -0.3; headG.add(plume);
  // arms + cymbals
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * 0.05, 0.125, 0.01); M.add(sh);
    const up = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.05, 4, 8), robe); up.position.set(s * 0.012, -0.03, 0.01); up.rotation.z = s * 0.4; sh.add(up);
    const fore = new THREE.Group(); fore.position.set(s * 0.025, -0.055, 0.02); sh.add(fore);
    const fa = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.045, 4, 8), fur); fa.rotation.x = Math.PI / 2; fa.position.z = 0.03; fore.add(fa);
    const cym = new THREE.Mesh(new THREE.LatheGeometry([[0.001, 0.006], [0.01, 0.005], [0.014, 0.002], [0.032, -0.002], [0.034, -0.004]].map(([r, y]) => new THREE.Vector2(r, y)), 28), gold({ rough: 0.2, extra: { side: THREE.DoubleSide } }));
    cym.rotation.z = s * Math.PI / 2; cym.position.set(-s * 0.012, 0, 0.062); fore.add(cym);
    arms.push({ sh, fore, s });
  }
  let crash = 0;
  G.userData.crash = () => { crash = 1; };
  G.userData.update = (t, dt = 0.016) => {
    crash = Math.max(0, crash - (dt || 0.016) * 4);
    const k = Math.sin(Math.min(1, crash) * Math.PI);
    for (const a of arms) { a.sh.rotation.z = a.s * (0.25 - k * 0.55); a.sh.rotation.y = -a.s * (0.5 - k * 0.45); }
    headG.rotation.z = Math.sin(t * 2.1) * 0.08 * (G.userData.playing ? 1 : 0.2);
    headG.rotation.y = Math.sin(t * 1.3) * 0.15 * (G.userData.playing ? 1 : 0.2);
    if (G.userData.playing) crank.rotation.x -= (dt || 0.016) * 4;
  };
  return G;
}

// ---------- pipe organ ----------
export function organ(o = {}) {
  const G = new THREE.Group();
  const pipeMat = new THREE.MeshStandardMaterial({ color: 0x8a7550, metalness: 1, roughness: 0.38, envMapIntensity: 0.7 });
  const pipes = [], pipeInfo = [];
  const n = o.n ?? 31;
  for (let i = 0; i < n; i++) {
    const c = (i - (n - 1) / 2) / ((n - 1) / 2);
    const h = 2.2 + 3.6 * Math.pow(1 - Math.abs(c), 1.4) + (i % 2) * 0.25;
    const r = 0.06 + 0.07 * (1 - Math.abs(c));
    const g = new THREE.CylinderGeometry(r, r, h, 16, 1, true); g.translate(c * 3.1, 0.6 + h / 2, Math.abs(c) * 0.5);
    pipes.push(g);
    const cone = new THREE.ConeGeometry(r, 0.3, 16, 1, true); cone.rotateX(Math.PI); cone.translate(c * 3.1, 0.45, Math.abs(c) * 0.5); pipes.push(cone);
    pipeInfo.push({ x: c * 3.1, y: 0.6 + h * 0.2, z: Math.abs(c) * 0.5 + r, h, r });
  }
  const pipeMesh = new THREE.Mesh(mergeGeometries(pipes.map((g) => g.toNonIndexed())), pipeMat); G.add(pipeMesh);
  // mouths glow when notes sound
  const mouthMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const mouths = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mouthMat, n);
  const col = new THREE.Color(), Mx = new THREE.Matrix4();
  pipeInfo.forEach((p, i) => { Mx.makeScale(p.r * 1.2, 0.09, 1); Mx.setPosition(p.x, p.y, p.z + 0.01); mouths.setMatrixAt(i, Mx); mouths.setColorAt(i, col.setRGB(0, 0, 0)); });
  mouthMat.color.set(0xffffff); G.add(mouths);
  // console
  const wood = new THREE.MeshStandardMaterial({ color: 0x1d0e08, roughness: 0.45 });
  const con = new THREE.Mesh(new RoundedBoxGeometry(2.6, 1.1, 0.9, 3, 0.04), wood); con.position.set(0, 0.55, 1.4); G.add(con);
  const desk = new THREE.Mesh(new RoundedBoxGeometry(2.4, 0.6, 0.12, 2, 0.03), wood); desk.position.set(0, 1.35, 1.15); desk.rotation.x = -0.25; G.add(desk);
  const keyW = new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.35 }), keyB = new THREE.MeshStandardMaterial({ color: 0x080605, roughness: 0.3 });
  for (let m = 0; m < 2; m++) {
    const keys = new THREE.InstancedMesh(new THREE.BoxGeometry(0.036, 0.018, 0.16), keyW, 52);
    for (let k = 0; k < 52; k++) { Mx.makeTranslation(-0.95 + k * 0.0375, 1.13 + m * 0.07, 1.87 - m * 0.1); keys.setMatrixAt(k, Mx); }
    G.add(keys);
    const blk = new THREE.InstancedMesh(new THREE.BoxGeometry(0.02, 0.02, 0.1), keyB, 52); let bi = 0;
    for (let k = 0; k < 51; k++) { if ([2, 6].includes(k % 7)) continue; Mx.makeTranslation(-0.95 + k * 0.0375 + 0.019, 1.15 + m * 0.07, 1.84 - m * 0.1); blk.setMatrixAt(bi++, Mx); }
    blk.count = bi; G.add(blk);
  }
  const lit = new Float32Array(n);
  G.userData.pulse = (i, v = 1) => { lit[((i % n) + n) % n] = Math.max(lit[((i % n) + n) % n], v); };
  G.userData.update = (t, dt = 0.016) => {
    for (let i = 0; i < n; i++) { lit[i] = Math.max(0, lit[i] - (dt || 0.016) * 1.2); mouths.setColorAt(i, col.setRGB(4 * lit[i], 2.4 * lit[i], 1 * lit[i])); }
    mouths.instanceColor.needsUpdate = true;
  };
  G.userData.n = n; G.userData.pipes = pipeInfo;
  return G;
}

// ---------- gondola / punt for the underground lake ----------
export function gondola() {
  const G = new THREE.Group();
  const L = 4.2, W = 0.95, D = 0.42, nx = 60, nz = 16;
  const pos = [], idx = [];
  for (let i = 0; i <= nx; i++) {
    const u = i / nx, x = (u - 0.5) * L;
    const taper = Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.08)), 0.55);
    const rise = 0.55 * Math.pow(Math.max(0, u - 0.82) / 0.18, 2.2) + 0.18 * Math.pow(Math.max(0, 0.12 - u) / 0.12, 2);
    for (let j = 0; j <= nz; j++) {
      const v = j / nz, a = (v - 0.5) * Math.PI;
      const y = -Math.cos(a) * D * (0.3 + 0.7 * taper) + rise;
      const z = Math.sin(a) * W * 0.5 * taper;
      pos.push(x, y, z);
      if (i && j) { const A = (i - 1) * (nz + 1) + j - 1, B = A + nz + 1; idx.push(A, B, A + 1, B, B + 1, A + 1); }
    }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const lac = new THREE.MeshPhysicalMaterial({ color: 0x050403, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1, side: THREE.DoubleSide });
  G.add(new THREE.Mesh(geo, lac));
  // gilt rim + prow ornament
  const rim = []; for (let i = 0; i <= nx; i++) { const u = i / nx, x = (u - 0.5) * L, taper = Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.08)), 0.55), rise = 0.55 * Math.pow(Math.max(0, u - 0.82) / 0.18, 2.2) + 0.18 * Math.pow(Math.max(0, 0.12 - u) / 0.12, 2); rim.push(new THREE.Vector3(x, rise + 0.002, W * 0.5 * taper)); }
  const g = gold({ rough: 0.3 });
  const r1 = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim), 80, 0.014, 6); G.add(new THREE.Mesh(r1, g));
  const r2 = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim.map((p) => new THREE.Vector3(p.x, p.y, -p.z))), 80, 0.014, 6); G.add(new THREE.Mesh(r2, g));
  const curl = new THREE.TorusGeometry(0.12, 0.022, 8, 24, Math.PI * 1.4); const cm = new THREE.Mesh(curl, g); cm.position.set(L / 2 - 0.05, 0.62, 0); cm.rotation.z = -0.6; G.add(cm);
  // seat cushion
  const seat = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.12, 0.6, 3, 0.05), new THREE.MeshPhysicalMaterial({ color: 0x5a0a10, roughness: 0.8, sheen: 1, sheenColor: new THREE.Color(0xff5050) })); seat.position.set(0.2, -0.12, 0); G.add(seat);
  G.userData.length = L;
  return G;
}
