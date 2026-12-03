import * as THREE from 'three';
import { buildFigure, figureMesh } from './figure.js';
import * as F2 from '../figures2.js';
import { TIER } from '../platform.js';

// People of the opera house as light figures (same renderer as actor.js), always turned to face the camera.
const GLOW = { mode: 'glow', size: 2.1, rimK: 0.9, silA: 0.3 };
const SHADOW = { mode: 'shadow', size: 2.2, rimK: 1.5, silA: 0.94, silColor: 0x020101 };
export const PEOPLE = {
  giry: { svg: F2.GIRY, h: 1.6, count: 50000, ...SHADOW, color: 0x4a3828, lineColor: 0xe8c890, hiColor: 0xfff3e0, wLine: 7, wHi: 4 },
  manager: { svg: F2.MANAGER, h: 1.84, count: 50000, ...SHADOW, color: 0x2a2a34, lineColor: 0xd8d0c0, hiColor: 0xfff6ea, wLine: 7, wHi: 4 },
  manager2: { svg: F2.MANAGER, h: 1.78, count: 46000, ...SHADOW, color: 0x30242a, lineColor: 0xe0c8a8, hiColor: 0xfff0e0, wLine: 7, wHi: 4 },
  buquet: { svg: F2.STAGEHAND, h: 1.76, count: 50000, ...SHADOW, color: 0x3a3024, lineColor: 0xd8b880, hiColor: 0xffecd0, wLine: 7, wHi: 4 },
  persian: { svg: F2.PERSIAN, h: 1.86, count: 50000, ...SHADOW, color: 0x1c2a24, lineColor: 0x9ad8b0, hiColor: 0xf0fff4, wLine: 7, wHi: 4 },
  ratcatcher: { svg: F2.RATCATCHER, h: 1.7, count: 46000, ...SHADOW, color: 0x2a2018, lineColor: 0xffb060, hiColor: 0xffe8b0, wLine: 7, wHi: 5, wSpark: 6 },
  horse: { svg: F2.HORSE, h: 1.75, count: 60000, ...GLOW, color: 0xf0ece4, lineColor: 0xffffff, hiColor: 0xffffff, wLine: 6 },
};
const _c = new THREE.Vector3(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _hq = new THREE.Quaternion(), _e = new THREE.Euler();
export function npc(name, o = {}) {
  const look = PEOPLE[name];
  const holder = new THREE.Group(); holder.name = name;
  const pivot = new THREE.Group(); holder.add(pivot);
  let dis = o.dis ?? 0, fig = null, lastFrame = -1, lastCam = null;
  const apply = () => { if (fig) { fig.userData.set('uGone', dis); fig.userData.set('uForm', 1 - dis * 0.45); } };
  function face(renderer, scene, camera) {
    const fr = renderer.info.render.frame; if (fr === lastFrame && camera === lastCam) return; lastFrame = fr; lastCam = camera;
    camera.getWorldPosition(_c); holder.getWorldPosition(_p);
    _q.setFromEuler(_e.set(0, Math.atan2(_c.x - _p.x, _c.z - _p.z), 0));
    holder.getWorldQuaternion(_hq); pivot.quaternion.copy(_hq.invert().multiply(_q)); pivot.updateMatrixWorld(true);
  }
  const k = TIER === 'low' ? 0.55 : 1;
  buildFigure(look.svg, { res: o.res ?? 800, count: Math.round((o.count ?? look.count) * k), height: look.h, wLine: look.wLine, wHi: look.wHi, wSpark: look.wSpark }).then((d) => {
    fig = figureMesh(d, { ...look, form: 1 }); pivot.add(fig);
    fig.traverse((c) => { if (c.isMesh || c.isPoints) c.onBeforeRender = face; });
    apply(); holder.userData.ready = true;
  });
  holder.userData.update = (t) => { if (fig) fig.userData.update(t); };
  holder.userData.dis = (v) => { dis = v; apply(); };
  return holder;
}
