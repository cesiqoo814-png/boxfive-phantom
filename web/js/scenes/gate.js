import * as THREE from 'three';
import { dust, glow, tick, damp, getEnv, gold, smooth, ease, clamp, lerp, smoke } from '../fx/core.js';
import { planks, bricks } from '../fx/surfaces.js';
import { chandelier } from '../fx/chandelier.js';

// The ghost light: one bare bulb left burning on an empty stage (used in the prologue).
export function ghostLight() {
  const G = new THREE.Group();
  const iron = new THREE.MeshStandardMaterial({ color: 0x1a1612, metalness: 0.8, roughness: 0.45 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 1.7, 10), iron); pole.position.y = 0.85; G.add(pole);
  for (let i = 0; i < 3; i++) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.62, 8), iron); const a = (i / 3) * Math.PI * 2; leg.position.set(Math.cos(a) * 0.24, 0.12, Math.sin(a) * 0.24); leg.rotation.set(Math.sin(a) * 0.95, 0, -Math.cos(a) * 0.95); G.add(leg); }
  const cage = new THREE.Group(); cage.position.y = 1.86; G.add(cage);
  for (let i = 0; i < 6; i++) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.003, 4, 24, Math.PI), iron); w.rotation.y = (i / 6) * Math.PI; w.rotation.z = Math.PI / 2; cage.add(w); }
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(30, 20, 11) })); bulb.scale.y = 1.25; cage.add(bulb);
  const fil = glow(0xffc27a, 0.9, 2.2); cage.add(fil);
  const halo = glow(0xff9b4a, 4.5, 0.35); cage.add(halo);
  const light = new THREE.PointLight(0xffb36b, 18, 22, 1.5); light.position.y = 1.86; G.add(light);
  G.userData.flick = (t) => { const f = 0.94 + 0.06 * Math.sin(t * 31) * Math.sin(t * 7.7) + (Math.random() < 0.004 ? -0.4 : 0); light.intensity = 18 * f; bulb.material.color.setRGB(30 * f, 20 * f, 11 * f); fil.material.opacity = f; };
  G.userData.light = light;
  return G;
}
export function stageBox(o = {}) {
  const G = new THREE.Group();
  const fl = planks().clone(); fl.needsUpdate = true; fl.repeat.set(o.rx ?? 3, o.rz ?? 3);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(o.w ?? 24, o.d ?? 18), new THREE.MeshStandardMaterial({ map: fl, roughness: 0.62, metalness: 0, envMapIntensity: 0.35 }));
  floor.rotation.x = -Math.PI / 2; G.add(floor);
  const br = bricks().clone(); br.needsUpdate = true; br.repeat.set(5, 3);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(o.w ?? 24, 14), new THREE.MeshStandardMaterial({ map: br, roughness: 0.95 })); back.position.set(0, 7, -(o.d ?? 18) / 2); G.add(back);
  return G;
}

export default {
  id: 'gate', hidden: true, noChapter: true, mixDur: 2.2,
  build(ctx) {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x020101); scene.environment = getEnv(ctx.renderer);
    scene.fog = new THREE.FogExp2(0x030202, 0.025);
    const camera = new THREE.PerspectiveCamera(42, ctx.aspect, 0.05, 120);
    // the great chandelier, seen from below in a dark house
    const CH = chandelier({ lit: 1 }); CH.group.position.set(0, 8.6, 0); scene.add(CH.group);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(9, 0.25, 10, 128), gold({ rough: 0.5, env: 0.4 })); ring.rotation.x = Math.PI / 2; ring.position.y = 10.4; scene.add(ring);
    const ring2 = ring.clone(); ring2.scale.setScalar(0.62); ring2.position.y = 10.9; scene.add(ring2);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; const rib = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 3.6), gold({ rough: 0.4 })); rib.position.set(Math.cos(a) * 7.4, 10.7, Math.sin(a) * 7.4); rib.rotation.y = -a + Math.PI / 2; scene.add(rib); }
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 4, 6), gold()); chain.position.y = 10.6; scene.add(chain);
    const fill = new THREE.HemisphereLight(0x402818, 0x050302, 0.25); scene.add(fill);
    const D = dust(1400, new THREE.Box3(new THREE.Vector3(-8, 0, -8), new THREE.Vector3(8, 12, 8)), { size: 30, base: 0.0 });
    D.material.uniforms.uConeA.value[0].set(0, 6.5, 0); D.material.uniforms.uConeK.value.set(1.4, 0, 0); D.material.uniforms.uConeC.value.set(-1, 1, 1); scene.add(D);
    let dive = -1, sent = false;
    const S = {
      scene, camera, hotspots: [], noDragLook: true, noZoom: true,
      enter(ctx) {
        dive = -1; sent = false; document.getElementById('gate').classList.remove('gone');
        document.getElementById('enter').onclick = () => {
          if (dive >= 0) return;
          ctx.audio.unlock(); ctx.audio.sfx('glass', { n: 26, spread: 2, v: 0.05 }); ctx.audio.sfx('whoosh', { dur: 3.2, v: 0.35 });
          dive = S.t; document.getElementById('gate').classList.add('gone');
        };
      },
    };
    S.update = (dt, ctx) => {
      const t = S.t, P = ctx.pointer;
      camera.userData.sx = damp(camera.userData.sx || 0, P.x, 1.4, dt); camera.userData.sy = damp(camera.userData.sy || 0, P.y, 1.4, dt);
      CH.group.rotation.y = t * 0.05 + camera.userData.sx * 0.25;
      CH.group.rotation.z = Math.sin(t * 0.7) * 0.012 + camera.userData.sx * 0.02;
      const u = dive < 0 ? 0 : ease(clamp((t - dive) / 3));
      // dive straight into the heart of the chandelier (never past it to the chain above)
      camera.position.set(camera.userData.sx * 0.6 * (1 - u), lerp(1.4, 7.4, u), lerp(9.5, 1.5, u));
      camera.lookAt(camera.userData.sx * 0.4 * (1 - u), lerp(5.0, 8.5, u) + camera.userData.sy * 0.4 * (1 - u), 0);
      CH.setLit(0.62 + u * 1.6, t);
      // the burn transition starts early and plays over the rest of the dive
      if (dive >= 0 && t - dive > 0.85 && !sent) { sent = true; ctx.next(); }
      S.dof = { focus: 6, aper: 0 };
      tick(scene, t, dt);
      Object.assign(ctx.grade, { exposure: 1.05 + u * 0.8, sat: 1, vig: 0.7, grain: 0.025, old: 0, tint: [1, 0.95, 0.88], flash: [u * u * 0.4, u * u * 0.32, u * u * 0.22], ca: 0.3, bloom: 0.55, bloomR: 0.5, bloomT: 0.92 });
    };
    return S;
  },
};
