import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { buildFigure, figureMesh } from './figure.js';
import * as F from '../figures.js';
import { TIER } from '../platform.js';

// Characters are the original vector "light figures": an SVG drawing sampled into particles, always turned to face the camera.
// (The 3D MakeHuman version lives in archive-v3/.) GLB loading stays for props such as the mask and the dust sheet.
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const cache = new Map();
// XHS offline build (tools/xhs): GLBs ship decoded (no meshopt/WASM) as base64 chunk scripts glb/<file stem>.js that fill window.PHO_GLB[<stem>];
// the chunk is injected on first use. The web build never defines PHO_GLB and keeps loading the .glb URL.
const packedGLB = (url) => {
  const P = window.PHO_GLB, key = url.replace(/^.*\//, '').replace(/\.\w+$/, '');
  return (P[key] ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'glb/' + key + '.js'; s.onload = () => { s.remove(); ok(); }; s.onerror = no; document.head.appendChild(s); }))
    .then(() => new Promise((res, rej) => { const b = atob(P[key]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); delete P[key]; loader.parse(u.buffer, '', res, rej); }));
};
export const loadGLB = (url) => { if (!cache.has(url)) cache.set(url, window.PHO_GLB ? packedGLB(url) : new Promise((res, rej) => loader.load(url, res, undefined, rej))); return cache.get(url); };
export const preloadActor = () => {};

const GLOW = { mode: 'glow', size: 2.1, rimK: 0.9, silA: 0.3 };
const SHADOW = { mode: 'shadow', size: 2.2, rimK: 1.5, silA: 0.94, silColor: 0x020101 };
// name prefix → drawing and look; height is the drawing's full height in metres
const LOOKS = [
  ['phantom', { svg: F.PHANTOM, bare: F.PHANTOM_BARE, h: 1.95, count: 120000, res: 1100, ...SHADOW, color: 0x7a5530, lineColor: 0xffc878, hiColor: 0xfff3e0, wLine: 8, wHi: 4 }],
  ['christine_star', { svg: F.CHRISTINE_STAR, h: 1.72, count: 120000, res: 1100, ...GLOW, color: 0xffe8c8, lineColor: 0xffd8a0, hiColor: 0xffffff, wLine: 7, wSpark: 5 }],
  ['christine_veil', { svg: F.CHRISTINE_VEIL, h: 1.72, count: 80000, ...GLOW, color: 0xe2e8f6, lineColor: 0xcfd8ee, hiColor: 0xffffff, wLine: 7 }],
  ['christine', { svg: F.CHRISTINE_ROBE, h: 1.72, count: 80000, ...GLOW, color: 0xe2e8f6, lineColor: 0xcfd8ee, hiColor: 0xffffff, wLine: 7 }],
  ['raoul', { svg: F.RAOUL, h: 1.84, count: 80000, ...SHADOW, color: 0x34487a, lineColor: 0xa6bff0, hiColor: 0xeef3ff, wLine: 8, wHi: 4 }],
  ['couple', { svg: F.ROOF_COUPLE, h: 1.84, count: 90000, ...GLOW, color: 0xdde4f6, lineColor: 0xbfcdee, hiColor: 0xffffff, wLine: 6 }],
  ['reddeath', { svg: F.RED_DEATH, h: 2.1, count: 80000, ...SHADOW, color: 0x5a0c06, lineColor: 0xff5a34, hiColor: 0xfff0e0, wLine: 8, rimK: 1.8 }],
  ['dancer_m', { svg: F.COUPLE, h: 1.8, count: 34000, ...GLOW, color: 0xffd8b0, lineColor: 0xffc890, hiColor: 0xffffff, wLine: 5, res: 640 }],
];
const WAX = { color: 0xb9b3a6, lineColor: 0xd8d0c0, hiColor: 0xe8e2d4, sway: 0, size: 1.9, intensity: 0.55 };

const _c = new THREE.Vector3(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _hq = new THREE.Quaternion(), _e = new THREE.Euler();

// actor('phantom_beckon', { dis: 1 }) → Group; appears once its particles are built. dis: 1 = dissolved, 0 = present.
export function actor(name, o = {}) {
  const holder = new THREE.Group(); holder.name = name;
  holder.userData.meshes = []; holder.userData.ready = false;
  const look = LOOKS.find(([k]) => name.startsWith(k))?.[1];
  if (!look) { for (const k of ['update', 'dis', 'unmask', 'tint']) holder.userData[k] = () => {}; return holder; }   // 'none': the second dancer, whose pair is one drawing
  const pivot = new THREE.Group(); holder.add(pivot);
  let dis = o.dis ?? 0, fig = null, svg = look.svg, tone = o.tone === 'wax' ? WAX : {}, tintC = null, lastFrame = -1, lastCam = null;
  const apply = () => { if (!fig) return; fig.userData.set('uGone', dis); fig.userData.set('uForm', 1 - dis * 0.45); };
  // turn the pivot to face the camera (yaw only), whatever the holder's own world rotation is
  function face(renderer, scene, camera) {
    const fr = renderer.info.render.frame; if (fr === lastFrame && camera === lastCam) return; lastFrame = fr; lastCam = camera;
    camera.getWorldPosition(_c); holder.getWorldPosition(_p);
    _q.setFromEuler(_e.set(0, Math.atan2(_c.x - _p.x, _c.z - _p.z), 0));
    holder.getWorldQuaternion(_hq); pivot.quaternion.copy(_hq.invert().multiply(_q));
    pivot.updateMatrixWorld(true);
  }
  function build() {
    const bo = { res: TIER === 'low' ? Math.min(look.res ?? 900, 800) : (look.res ?? 900), count: Math.round((o.count ?? look.count) * (TIER === 'low' ? 0.45 : 1)), height: look.h, wLine: look.wLine, wHi: look.wHi, wSpark: look.wSpark };
    const mine = svg;
    buildFigure(mine, bo).then((d) => {
      if (mine !== svg) return;
      const mo = { ...look, ...tone, ...(o.intensity != null ? { intensity: o.intensity } : {}), ...(tintC ? { color: tintC, lineColor: tintC.clone().lerp(new THREE.Color(0xffffff), 0.45) } : {}), form: 1 };
      if (fig) { pivot.remove(fig); fig.traverse((c) => { c.geometry?.dispose(); c.material?.dispose?.(); }); }
      fig = figureMesh(d, mo); pivot.add(fig);
      fig.traverse((c) => { if (c.isMesh || c.isPoints) c.onBeforeRender = face; });
      apply(); holder.userData.ready = true; holder.userData.onReady?.(holder);
    });
  }
  build();
  holder.userData.update = (t) => { if (fig) fig.userData.update(t); };
  holder.userData.dis = (v) => { dis = v; apply(); };
  // the Phantom's mask comes off: the same figure redrawn with a bare face
  holder.userData.unmask = () => { if (look.bare && svg !== look.bare) { svg = look.bare; build(); } };
  // dancers take the colour of their gown
  holder.userData.tint = (c) => { tintC = new THREE.Color(c); if (holder.userData.ready) build(); };
  return holder;
}
