import * as THREE from 'three';
import { getEnv, tick } from '../fx/core.js';
import { explorer, floorPlane } from '../game/kit.js';
export default {
  id: 'backstage', act: '', num: '', mixDur: 2.4,
  build(ctx) {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x050403); scene.environment = getEnv(ctx.renderer);
    const camera = new THREE.PerspectiveCamera(50, ctx.aspect, 0.05, 100);
    const S = { scene, camera, hotspots: [] };
    const P = explorer(S, camera, { pos: [0, 0, 3], bounds: [{ rect: [-4, -4, 4, 4] }] });
    floorPlane(S, 10, 10);
    scene.add(new THREE.HemisphereLight(0x806050, 0x101010, 1));
    S.update = (dt, ctx) => { P.update(dt, ctx.keys); S.tickKit(dt, ctx); tick(scene, S.t, dt); };
    return S;
  },
};
