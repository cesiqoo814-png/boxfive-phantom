import * as THREE from 'three';
import { NOISE } from '../glsl.js';
import { gold, glow } from './core.js';
import { velvet } from './auditorium.js';

// Velvet drape with baked folds; gathered toward `side` (−1 left, +1 right) when tied back.
export function drape(w, h, o = {}) {
  const geo = new THREE.PlaneGeometry(w, h, Math.max(60, Math.round(w * 30)), 90); geo.translate(0, -h / 2, 0);
  const p = geo.attributes.position, f = o.folds ?? 1.6, A = o.amp ?? 0.09, tie = o.tie ?? 0, side = o.side ?? -1;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i); const v = -y / h; // 0 top → 1 bottom
    const ph = (x / w + 0.5) * w * f * Math.PI * 2;
    let z = Math.sin(ph) * A * (1 + v * 0.4) + Math.sin(ph * 0.37 + 1.3) * A * 0.6;
    if (tie > 0) { // swag: pull the lower part toward the side, bunch it at the tie height
      // smooth hourglass gather toward the outer edge, tightest at the tie-back (v≈0.62)
      const k = Math.exp(-Math.pow((v - 0.62) / 0.32, 2)) * tie;
      const edge = side < 0 ? -w / 2 : w / 2;
      x = x + (edge - x) * k * 0.7; z *= 1 + k * 0.6;
    }
    p.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  const mat = velvet(o.color ?? 0x5e070c, { side: THREE.DoubleSide, sheen: o.sheen ?? 0xff4a3a });
  const m = new THREE.Mesh(geo, mat);
  const G = new THREE.Group(); G.add(m);
  if (o.fringe !== false && !tie) { const fr = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, 0.05), gold({ rough: 0.5 })); fr.position.y = -h + 0.06; G.add(fr); }
  return G;
}

// Painted backdrop (a moonlit classical garden) — oil-sketch shader.
export function backdrop(w, h, o = {}) {
  const m = new THREE.ShaderMaterial({
    uniforms: { uLit: { value: 1 }, uTint: { value: new THREE.Color(o.tint ?? 0xffffff) } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: /* glsl */`uniform float uLit; uniform vec3 uTint; varying vec2 vUv; ${NOISE}
      void main(){
        vec2 p = vUv;
        // a dim, painterly 18th-century salon: wall panels, a draped window, candle haze
        vec3 c = mix(vec3(.16,.11,.08), vec3(.30,.22,.15), smoothstep(.0,.8,p.y));
        float panel = smoothstep(.02,.0,abs(fract(p.x*6.)-.5)-.44)*.35 + smoothstep(.015,.0,abs(p.y-.62)-.0)*.3;
        c = mix(c, vec3(.45,.34,.2), panel*smoothstep(.15,.3,p.y));
        float win = smoothstep(.12,.1,abs(p.x-.5))*smoothstep(.25,.3,p.y)*smoothstep(.85,.8,p.y);
        c = mix(c, vec3(.22,.26,.34)*(.8+.4*fbm(vec3(p*6.,1.))), win*.85);
        float drape = smoothstep(.06,.0,abs(abs(p.x-.5)-.15))*smoothstep(.2,.4,p.y);
        c = mix(c, vec3(.32,.05,.05)*(.7+.5*sin(p.x*220.)), drape*.9);
        c *= .75 + .5*fbm(vec3(p*vec2(30.,18.), 3.));
        c += vec3(.25,.15,.06)*smoothstep(.5,.0,length((p-vec2(.5,.35))*vec2(1.,1.6)))*.5;
        gl_FragColor = vec4(c*uTint*uLit, 1.);
      }`,
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
}

// Row of footlights along the stage lip: glowing shells + warm upward spill.
export function footlights(n = 22, width = 14, y = 1.12, z = 0.9) {
  const G = new THREE.Group();
  const shellG = new THREE.CylinderGeometry(0.09, 0.12, 0.12, 12, 1, true, 0, Math.PI);
  const shell = new THREE.InstancedMesh(shellG, gold({ rough: 0.4 }), n);
  const M = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1) - 0.5) * width, zz = z + Math.cos((i / (n - 1) - 0.5) * Math.PI) * 0.5;
    M.makeRotationY(Math.PI); M.setPosition(x, y + 0.06, zz); shell.setMatrixAt(i, M);
    const g = glow(0xffd29a, 0.45, 1.4); g.position.set(x, y + 0.08, zz - 0.05); G.add(g);
  }
  G.add(shell);
  return G;
}
