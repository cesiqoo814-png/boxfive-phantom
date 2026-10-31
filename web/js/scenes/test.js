import * as THREE from 'three';
import { tick, getEnv, damp, smooth, glow } from '../fx/core.js';
import { actor } from '../fx/actor.js';
import { lairSet } from './lair.js';
// dev-only: inspect the 3D actors under theatre light
export default {
  id: 'test', hidden: true, noChapter: true,
  build(ctx) {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x020101); scene.environment = getEnv(ctx.renderer);
    scene.fog = new THREE.FogExp2(0x050302, 0.04);
    const camera = new THREE.PerspectiveCamera(32, ctx.aspect, 0.05, 80);
    lairSet(scene);
    const names = (ctx.Q.get('a') || 'phantom_beckon,christine_star_sing').split(',');
    const acts = names.map((n, i) => { const a = actor(n, { dis: 0 }); a.position.set((i - (names.length - 1) / 2) * 1.3, 0, -1.2); a.rotation.y = (i - (names.length - 1) / 2) * -0.25; scene.add(a); return a; });
    const key = new THREE.SpotLight(0xffd2a0, 60, 14, 0.5, 0.6, 1.4); key.position.set(2.5, 4, 2.5); key.target.position.set(0, 1, -1.2); scene.add(key, key.target);
    const rim = new THREE.SpotLight(0xff9a50, 50, 14, 0.6, 0.6, 1.4); rim.position.set(-2.5, 3, -4); rim.target.position.set(0, 1.2, -1.2); scene.add(rim, rim.target);
    const S = { scene, camera, ready: false, hotspots: [] };
    S.update = (dt, ctx) => {
      const t = S.t, d = +(ctx.Q.get('dis') || 0);
      acts.forEach((a) => a.userData.dis(d || Math.max(0, 1 - t / 3)));
      const z = +(ctx.Q.get('z') || 4.2), y = +(ctx.Q.get('y') || 1.25);
      camera.position.set(ctx.pointer.x * 0.6, y, z); camera.lookAt(0, +(ctx.Q.get('ly') || 1.15), -1.2);
      S.dof = { focus: camera.position.distanceTo(new THREE.Vector3(0, 1.2, -1.2)), aper: 0.25 };
      tick(scene, t, dt);
      Object.assign(ctx.grade, { exposure: 1.15, sat: 0.95, vig: 0.7, grain: 0.04, old: 0, tint: [1, 0.93, 0.86], flash: [0, 0, 0], ca: 1, bloom: 0.7, bloomR: 0.6, bloomT: 0.85 });
    };
    return S;
  },
};
