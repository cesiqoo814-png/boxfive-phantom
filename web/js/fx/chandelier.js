import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NOISE } from '../glsl.js';
import { gold, glow, flames, rnd } from './core.js';

// The grand chandelier: gilt bronze frame, three tiers of lights, crystal swags and cascades.
// Local origin = suspension point; the body hangs down to y ≈ -4.
let layout;
function buildLayout() {
  const frameGeos = [], bulbs = [], beads = [], drops = [];
  const lathe = (pts, seg = 32) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  // central column
  frameGeos.push(lathe([[0.001, 0.4], [0.06, 0.3], [0.05, -0.2], [0.16, -0.35], [0.22, -0.55], [0.12, -0.75], [0.08, -1.1], [0.26, -1.25], [0.3, -1.4], [0.14, -1.6], [0.1, -1.95], [0.34, -2.05],
    [0.4, -2.2], [0.18, -2.4], [0.12, -2.7], [0.3, -2.85], [0.26, -3.0], [0.1, -3.2], [0.16, -3.5], [0.09, -3.75], [0.02, -3.95], [0.001, -4.0]]));
  // suspension chain links
  for (let i = 0; i < 10; i++) { const t = new THREE.TorusGeometry(0.07, 0.016, 6, 14); if (i % 2) t.rotateY(Math.PI / 2); t.translate(0, 0.45 + i * 0.12, 0); frameGeos.push(t); }
  const tiers = [
    { y: -0.62, r: 0.95, n: 12, br: 1.05, by: -0.45 },
    { y: -1.3, r: 1.6, n: 18, br: 1.85, by: -1.12 },
    { y: -2.12, r: 2.35, n: 26, br: 2.55, by: -1.92 },
    { y: -2.9, r: 1.5, n: 16, br: 1.7, by: -2.74 },
  ];
  const tipPos = [];
  for (const T of tiers) {
    const ring = new THREE.TorusGeometry(T.r, 0.035, 8, 96); ring.rotateX(Math.PI / 2); ring.translate(0, T.y, 0); frameGeos.push(ring);
    const ring2 = new THREE.TorusGeometry(T.r * 0.97, 0.018, 6, 96); ring2.rotateX(Math.PI / 2); ring2.translate(0, T.y - 0.07, 0); frameGeos.push(ring2);
    // spokes to the column
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2, c = new THREE.LineCurve3(new THREE.Vector3(0.15 * Math.cos(a), T.y + 0.05, 0.15 * Math.sin(a)), new THREE.Vector3(T.r * Math.cos(a), T.y, T.r * Math.sin(a)));
      frameGeos.push(new THREE.TubeGeometry(c, 4, 0.02, 6));
    }
    const tips = [];
    for (let i = 0; i < T.n; i++) {
      const a = (i / T.n) * Math.PI * 2 + (T.y * 0.7), ca = Math.cos(a), sa = Math.sin(a);
      // S-curved arm from ring to the candle cup
      const P = (r, y) => new THREE.Vector3(r * ca, y, r * sa);
      const curve = new THREE.CatmullRomCurve3([P(T.r, T.y), P(T.r + 0.08, T.y - 0.12), P(T.br - 0.05, T.y - 0.06), P(T.br, T.by - 0.08)]);
      frameGeos.push(new THREE.TubeGeometry(curve, 16, 0.022, 6));
      const cup = lathe([[0.001, 0], [0.05, 0.01], [0.075, 0.05], [0.04, 0.06], [0.03, 0.1]], 12); cup.translate(T.br * ca, T.by - 0.12, T.br * sa); frameGeos.push(cup);
      // candle-bulb (frosted globe)
      bulbs.push(new THREE.Vector3(T.br * ca, T.by + 0.02, T.br * sa));
      tips.push(new THREE.Vector3(T.br * ca, T.by - 0.1, T.br * sa));
      // small acanthus leaf under each arm (flattened cone)
      const leaf = new THREE.ConeGeometry(0.05, 0.22, 5); leaf.rotateZ(Math.PI); leaf.translate(T.r + 0.05, T.y - 0.18, 0); leaf.rotateY(-a); frameGeos.push(leaf);
    }
    tipPos.push(tips);
  }
  // crown spikes
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; const c = new THREE.ConeGeometry(0.035, 0.32, 6); c.translate(0.95 * Math.cos(a), -0.42, 0.95 * Math.sin(a)); frameGeos.push(c); const b = new THREE.SphereGeometry(0.035, 8, 6); b.translate(0.95 * Math.cos(a), -0.24, 0.95 * Math.sin(a)); frameGeos.push(b); }
  const frame = mergeGeometries(frameGeos);

  // crystal swags between neighbouring tips + a second deeper row
  const swag = (a, b, sag, step = 0.055) => {
    const L = a.distanceTo(b), n = Math.max(3, Math.floor(L / step));
    for (let k = 1; k < n; k++) { const t = k / n, p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * sag; beads.push(p); }
    const mid = a.clone().lerp(b, 0.5); mid.y -= sag + 0.07; drops.push(mid);
  };
  tipPos.forEach((tips, ti) => {
    for (let i = 0; i < tips.length; i++) {
      const a = tips[i], b = tips[(i + 1) % tips.length];
      swag(a, b, 0.14 + ti * 0.03); swag(a, b, 0.3 + ti * 0.05);
    }
  });
  // cascades from the big tier down to the bottom bowl
  const big = tiers[2];
  for (let i = 0; i < 52; i++) {
    const a = (i / 52) * Math.PI * 2;
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(big.r * Math.cos(a), big.y - 0.05, big.r * Math.sin(a)),
      new THREE.Vector3(1.75 * Math.cos(a), -2.75, 1.75 * Math.sin(a)),
      new THREE.Vector3(0.95 * Math.cos(a + 0.12), -3.3, 0.95 * Math.sin(a + 0.12)),
      new THREE.Vector3(0.32 * Math.cos(a + 0.25), -3.72, 0.32 * Math.sin(a + 0.25)),
    ]);
    const n = 30; for (let k = 0; k < n; k++) beads.push(c.getPoint(k / n));
  }
  // inner hanging strands around the column
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, r = 0.55 + (i % 2) * 0.2; for (let k = 0; k < 14; k++) beads.push(new THREE.Vector3(r * Math.cos(a), -1.42 - k * 0.045, r * Math.sin(a))); drops.push(new THREE.Vector3(r * Math.cos(a), -1.42 - 14 * 0.045 - 0.06, r * Math.sin(a))); }
  for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; drops.push(new THREE.Vector3(big.r * Math.cos(a), big.y - 0.16, big.r * Math.sin(a))); }

  return { frame, bulbs, beads, drops };
}

export function chandelier(o = {}) {
  // Keep a CPU template of the fixed metalwork. Each scene owns its renderable geometry and materials.
  if (!layout) layout = buildLayout();
  const G = new THREE.Group();
  const frame = new THREE.Mesh(layout.frame.clone(), gold({ rough: 0.28, env: 1.5 }));
  G.add(frame);
  const bulbs = layout.bulbs.map(p => p.clone());
  const crystalMat = crystal();
  const mkInst = (geo, list, scale) => {
    const m = new THREE.InstancedMesh(geo, crystalMat, list.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    list.forEach((p, i) => { e.set(rnd(-0.3, 0.3), rnd(0, 6.28), rnd(-0.3, 0.3)); q.setFromEuler(e); M.compose(p, q, new THREE.Vector3(scale, scale * 1.35, scale)); m.setMatrixAt(i, M); });
    const seed = new Float32Array(list.length).map(() => Math.random()); geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 1));
    return m;
  };
  const beadMesh = mkInst(new THREE.OctahedronGeometry(0.022, 0), layout.beads, 1);
  const dropGeo = new THREE.OctahedronGeometry(0.03, 0); dropGeo.scale(1, 2.6, 1); dropGeo.translate(0, -0.06, 0);
  const dropMesh = mkInst(dropGeo, layout.drops, 1);
  G.add(beadMesh, dropMesh);

  // light sources: frosted bulbs (emissive spheres) + flames + halos
  const bulbGeo = new THREE.SphereGeometry(0.055, 12, 8);
  const bulbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0, 0, 0) });
  const bulbMesh = new THREE.InstancedMesh(bulbGeo, bulbMat, bulbs.length);
  const M = new THREE.Matrix4(); bulbs.forEach((p, i) => { M.makeScale(1, 1.35, 1); M.setPosition(p); bulbMesh.setMatrixAt(i, M); });
  G.add(bulbMesh);
  const halo = new THREE.Group(), candleGlow = glow(0xffc27a, 0.3, 0.8);
  bulbs.forEach((p) => { const s = candleGlow.clone(); s.position.copy(p); halo.add(s); }); G.add(halo);
  const core = glow(0xffb36b, 4.5, 0.18); core.position.y = -2.0; G.add(core);
  const inner = new THREE.PointLight(0xffb070, 0, 14, 1.6); inner.position.y = -2.1; G.add(inner);

  let lit = o.lit ?? 1;
  const api = {
    group: G, beads: beadMesh, drops: dropMesh, bulbs, frame,
    setLit(v, t = 0) {
      lit = v;
      const fl = v * (0.92 + 0.08 * Math.sin(t * 17) * Math.sin(t * 5.3));
      bulbMat.color.setRGB(5 * fl, 3.3 * fl, 1.7 * fl);
      candleGlow.material.opacity = Math.min(1, fl);
      halo.visible = v > 0.01; core.material.opacity = fl * 0.8; core.visible = v > 0.01;
      inner.intensity = 10 * fl;
      crystalMat.uniforms.uLit.value = fl;
    },
    update(t) { crystalMat.uniforms.uTime.value = t; api.setLit(lit, t); },
  };
  api.setLit(lit);
  G.userData.update = (t) => api.update(t);
  return api;
}

// Crystal: dark glass whose facets catch light as sharp, slightly dispersive sparkles.
function crystal() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uLit: { value: 1 }, uAmb: { value: 0.06 } },
    vertexShader: /* glsl */`attribute float aSeed; varying vec3 vN, vW, vCore; varying float vSeed;
      void main(){ vSeed = aSeed; vCore = (modelMatrix*vec4(0.,-2.,0.,1.)).xyz; vec4 w = modelMatrix*instanceMatrix*vec4(position,1.); vW = w.xyz;
        vN = normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal); gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */`uniform float uTime, uLit, uAmb; varying vec3 vN, vW, vCore; varying float vSeed;
      ${NOISE}
      vec3 hue(float h){ return clamp(abs(fract(h+vec3(0.,.333,.667))*6.-3.)-1., 0., 1.); }
      void main(){
        vec3 V = normalize(cameraPosition-vW); vec3 N = normalize(vN);
        float fres = pow(max(0., 1.-abs(dot(N,V))), 3.);
        // light from the chandelier's own core + a warm key from the house
        vec3 Lc = normalize(vCore - vW);
        vec3 R = reflect(-V, N);
        float tw = .5+.5*sin(uTime*(1.5+vSeed*3.)+vSeed*60.);
        float sp = pow(max(dot(R, -Lc), 0.), 24.) * 1.2 + pow(max(dot(R, normalize(vec3(.3,.8,.5))), 0.), 60.)*1.2;
        float spark = pow(hash11(floor(vSeed*997.+uTime*(.6+vSeed))), 22.)*7.;
        vec3 disp = mix(vec3(1.), hue(vSeed+dot(N,V)*.6), .55);
        vec3 col = vec3(.55,.6,.68)*uAmb + vec3(1.,.82,.6)*fres*.35*uLit
                 + disp*(sp*tw + spark)*uLit*vec3(1.,.9,.75);
        gl_FragColor = vec4(col, 1.);
      }`,
  });
}

// Dust sheet draped over the chandelier in 1911; uFly blows it away.
export function dustSheet() {
  const pts = []; const prof = [[0.05, 0.6], [0.5, 0.2], [1.3, -0.6], [2.1, -1.4], [2.75, -2.1], [2.6, -2.7], [1.9, -3.3], [1.0, -3.85], [0.4, -4.1], [0.05, -4.2]];
  for (const [r, y] of prof) pts.push(new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(60), 96);
  const m = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, transparent: true,
    uniforms: { uTime: { value: 0 }, uFly: { value: 0 }, uLight: { value: new THREE.Vector3(-3, 12, -9) } },
    vertexShader: /* glsl */`uniform float uTime, uFly; varying vec3 vN, vW; varying float vH; ${NOISE}
      void main(){
        vec3 p = position; float a = atan(p.z, p.x);
        float folds = sin(a*22.)*.035 + sin(a*9.+1.)*.06 + sin(a*4.+p.y*1.3)*.07; p.xz *= 1. + folds*smoothstep(.2,-2.,p.y);
        p.y -= max(0., sin(a*11.+2.))*.25*smoothstep(-2.,-3.,p.y);
        p.y += (vnoise(vec3(a*3., p.y, 1.))-.5)*.12;
        float f = uFly; vH = f;
        vec3 off = vec3(sin(a)*2., 9. + p.y*-.6, -3. + cos(a)*1.5)*f*f + vec3(0., 3., 0.)*f;
        off += vec3(vnoise(p*1.5+uTime), vnoise(p*1.5+uTime+9.), vnoise(p*1.5+uTime+17.))*2.5*f;
        p += off;
        vec4 w = modelMatrix*vec4(p,1.); vW = w.xyz; vN = normalize(mat3(modelMatrix)*normal);
        gl_Position = projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader: /* glsl */`uniform vec3 uLight; uniform float uFly; varying vec3 vN, vW; varying float vH; ${NOISE}
      void main(){
        vec3 N = normalize(vN); if(!gl_FrontFacing) N = -N; vec3 L = normalize(uLight-vW);
        float d = max(dot(N,L),0.)*.6+.04; float n = fbm3(vW*3.)*.3+.7;
        vec3 V = normalize(cameraPosition-vW); float rim = pow(1.-abs(dot(N,V)), 3.);
        vec3 col = vec3(.74,.71,.66)*(d*n*.32 + rim*.12);
        gl_FragColor = vec4(col, 1.-smoothstep(.4,1.,vH));
      }`,
  });
  const mesh = new THREE.Mesh(geo, m);
  mesh.userData.update = (t) => { m.uniforms.uTime.value = t; };
  return mesh;
}
