import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { NOISE } from '../glsl.js';

// 3D characters (MakeHuman CC0 bodies, costumed and posed in Blender) with a "memory" layer:
// they assemble from / dissolve into golden dust, and carry a soft rim light so they read in the dark.
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const cache = new Map();
export const loadGLB = (url) => { if (!cache.has(url)) cache.set(url, new Promise((res, rej) => loader.load(url, res, undefined, rej))); return cache.get(url); };
export const preloadActor = (name) => loadGLB(`assets/chars/${name}.glb`);

const DIS_FN = /* glsl */`
  float disN(vec3 p){ return fbm3(p*5.5) + (p.y*.06); }
`;

function patch(mat, U, kind) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWP; uniform float uTime, uFlutter;\n${NOISE}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        ${kind === 'cloth' ? 'float hh = clamp((1.45 - position.y)/1.4, 0., 1.); transformed += vec3(vnoise(position*3.+uTime*.6)-.5, 0., vnoise(position*3.+7.+uTime*.5)-.5) * uFlutter * hh * hh;' : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\nvWP = (modelMatrix*vec4(transformed,1.)).xyz;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWP; uniform float uDis, uTime, uSil; uniform vec3 uRim, uEdge, uBase, uSilCol, uSilRim;\n${NOISE}\n${DIS_FN}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        float dn = disN(vWP); float dth = uDis*1.35 - .18;
        if (uDis > .001 && dn < dth) discard;`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        vec3 vd = normalize(vViewPosition);
        float fr = pow(1. - clamp(abs(dot(normalize(normal), vd)), 0., 1.), 3.);
        gl_FragColor.rgb += uRim * fr;
        if (uSil > 0.) {
          vec3 upV = normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);
          float up = clamp(dot(normalize(normal), upV)*.5+.5, 0., 1.);
          float f2 = pow(1. - clamp(abs(dot(normalize(normal), vd)), 0., 1.), 2.2);
          vec3 sc = uSilCol*(.45 + .55*up) + uSilRim*(pow(f2, 2.2)*.9 + pow(f2, 7.)*2.2);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, sc, uSil);
        }
        if (uDis > .001) gl_FragColor.rgb += uEdge * smoothstep(dth + .035, dth, dn) * 2.2;`);
  };
  mat.customProgramCacheKey = () => 'actor-' + kind;
}

function styleMaterial(m, U) {
  const n = (m.name || '').toLowerCase();
  if (/porcelain|^star$/.test(n)) U = { ...U, uSil: { value: 0 } };
  let kind = 'solid';
  if (/hair|eyebrow|eyelash|veil|short0|updo|bob0/.test(n)) { m.alphaTest = 0.42; m.transparent = false; m.side = THREE.DoubleSide; m.depthWrite = true; kind = 'hair'; }
  if (/velvet|cloak|navy|silk/.test(n)) { kind = 'cloth'; m.side = THREE.DoubleSide; }
  if (m.sheen !== undefined && m.sheen > 0) { m.sheenColor = m.color.clone().multiplyScalar(2.5).lerp(new THREE.Color(0x553322), 0.3); m.sheen = Math.min(m.sheen, 0.6); m.sheenRoughness = 0.55; }
  if (/white_silk/.test(n)) { m.color.multiplyScalar(0.62); m.roughness = 0.55; }
  if (/red_velvet/.test(n)) { m.color.setRGB(0.18, 0.006, 0.006); }
  if (/black_velvet/.test(n)) { m.color.setRGB(0.008, 0.007, 0.007); }
  if (/porcelain/.test(n)) { m.roughness = 0.22; m.envMapIntensity = 1.3; }
  if (n === 'star') { m.emissiveIntensity = 0.6; }
  if (n === 'skin') { m.roughness = 0.58; if (m.sheen !== undefined) m.sheen = 0.25; }
  if (m.envMapIntensity !== undefined && !/porcelain/.test(n)) m.envMapIntensity = 0.55;
  patch(m, U, kind);
  return m;
}

// Dust that peels off wherever the dissolve front passes.
function dust(meshes, U, n = 9000, color = 0xffd9a0) {
  const pos = [], seed = [];
  const tot = meshes.reduce((a, m) => a + (m.geometry.attributes.position.count), 0);
  const p = new THREE.Vector3();
  for (const m of meshes) {
    const k = Math.round(n * m.geometry.attributes.position.count / tot); if (!k) continue;
    const s = new MeshSurfaceSampler(m).build();
    for (let i = 0; i < k; i++) { s.sample(p); p.applyMatrix4(m.matrixWorld); pos.push(p.x, p.y, p.z); seed.push(Math.random()); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(seed, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { ...U, uCol: { value: new THREE.Color(color) }, uPR: { value: Math.min(devicePixelRatio || 1, 1.5) } },
    vertexShader: /* glsl */`attribute float aS; uniform float uDis, uTime, uPR; uniform vec3 uBase; varying float vA; ${NOISE} ${DIS_FN}
      void main(){
        vec3 p = position; float dn = disN((modelMatrix*vec4(position,1.)).xyz); float dth = uDis*1.35 - .18;
        float t = clamp((dth - dn)/.35, 0., 1.);
        vA = (uDis > .001 ? smoothstep(0., .08, t)*(1.-t) : 0.) + .0;
        p += vec3(sin(aS*50.+uTime)*.25, .9 + aS, cos(aS*40.)*.25) * t * t * 1.6 + (vec3(vnoise(p*3.+uTime*.4), vnoise(p*3.+5.), vnoise(p*3.+9.))-.5)*t*.6;
        vec4 mv = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*mv;
        gl_PointSize = (1.5 + aS*2.5) * uPR * clamp(4./-mv.z, .4, 3.);
      }`,
    fragmentShader: `uniform vec3 uCol; varying float vA; void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(uCol*smoothstep(.5,0.,d)*vA*2., 1.); }`,
  });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.renderOrder = 9;
  return pts;
}

// theatre silhouettes: [body colour, rim colour] per character
const SIL = { phantom: [0x040303, 0xe0a050], christine: [0x8a8070, 0xfff0d8], raoul: [0x080b14, 0x90a8d8], reddeath: [0x2a0404, 0xff4a28], dancer: [0x0c0808, 0xe0b080] };
// actor('phantom_beckon', { rim: 0x553a20, dis: 1 })  →  Group; appears once loaded.
export function actor(name, o = {}) {
  const holder = new THREE.Group(); holder.name = name;
  const U = {
    uDis: { value: o.dis ?? 0 }, uTime: { value: 0 }, uRim: { value: new THREE.Color(o.rim ?? 0x2a1d10) }, uEdge: { value: new THREE.Color(o.edge ?? 0xffa040) },
    uBase: { value: new THREE.Vector3() }, uFlutter: { value: o.flutter ?? 0.012 },
    uSil: { value: o.sil ?? 1 }, uSilCol: { value: new THREE.Color(o.silColor ?? SIL[name.split('_')[0]]?.[0] ?? 0x060505) }, uSilRim: { value: new THREE.Color(o.silRim ?? SIL[name.split('_')[0]]?.[1] ?? 0xd8a060) },
  };
  holder.userData.U = U; holder.userData.ready = false;
  loadGLB(`assets/chars/${name}.glb`).then((gltf) => {
    const root = gltf.scene.clone(true);
    const meshes = [];
    root.traverse((c) => {
      if (!c.isMesh) return;
      c.material = Array.isArray(c.material) ? c.material.map((m) => styleMaterial(m.clone(), U)) : styleMaterial(c.material.clone(), U);
      c.frustumCulled = false; meshes.push(c);
    });
    if (o.scale) root.scale.setScalar(o.scale);
    holder.add(root); holder.updateMatrixWorld(true);
    // dust is computed in the holder's local frame
    const inv = new THREE.Matrix4().copy(holder.matrixWorld).invert();
    meshes.forEach((m) => m.updateMatrixWorld(true));
    const d = dust(meshes.map((m) => { const c = m.clone(); c.matrixWorld = inv.clone().multiply(m.matrixWorld); return c; }), U, o.dust ?? 9000, o.dustColor ?? 0xffd9a0);
    holder.add(d);
    holder.userData.meshes = meshes; holder.userData.ready = true;
    holder.userData.onReady?.(holder);
  }).catch((e) => console.error('actor', name, e));
  holder.userData.update = (t) => { U.uTime.value = t; holder.getWorldPosition(U.uBase.value); };
  holder.userData.dis = (v) => { U.uDis.value = v; };
  return holder;
}
