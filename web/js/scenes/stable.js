import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dust, glow, tick, getEnv, smooth, lerp, gold, flames } from '../fx/core.js';
import { bricks } from '../fx/surfaces.js';
import { textPlane } from '../fx/tags.js';
import { explorer, item, floorPlane, talk } from '../game/kit.js';
import { npc } from '../fx/npc.js';

// The stables on the first cellar level: brick vaults, lanterns, horses for the stage — and an empty stall.
export default {
  id: 'stable', act: 'STABLES', num: '', mixDur: 2.4,
  build(ctx) {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x020201); scene.environment = getEnv(ctx.renderer);
    scene.fog = new THREE.FogExp2(0x060403, 0.045);
    const camera = new THREE.PerspectiveCamera(48, ctx.aspect, 0.05, 60);
    const S = { scene, camera, hotspots: [] };
    const G = ctx.game, N = ctx.visit?.night || 2;
    const P = explorer(S, camera, { pos: [0, 0, 5.5], yaw: 0, eye: 1.62, speed: 1.9, bounds: [{ rect: [-1.6, -9, 1.6, 6.2] }] });
    floorPlane(S, 6, 18, 0, -1.5, 0);
    // brick barrel vault
    const bt = bricks().clone(); bt.needsUpdate = true; bt.repeat.set(6, 3);
    const bm = new THREE.MeshStandardMaterial({ map: bt, roughness: 0.95, color: 0x8a7060 });
    const vault = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 18, 28, 1, true, -Math.PI / 2, Math.PI), bm); vault.rotation.x = Math.PI / 2; vault.rotation.z = Math.PI / 2; vault.scale.set(1, 1, 0.8); vault.position.set(0, 1.0, -1.5);
    vault.material.side = THREE.BackSide; scene.add(vault);
    const wallEnd = new THREE.Mesh(new THREE.PlaneGeometry(9, 6), bm); wallEnd.position.set(0, 2, 7.4); wallEnd.rotation.y = Math.PI; scene.add(wallEnd);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(9, 18), new THREE.MeshStandardMaterial({ color: 0x2a2216, roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -1.5); scene.add(floor);
    // straw
    const straw = []; const sm = new THREE.MeshStandardMaterial({ color: 0xb89a58, roughness: 1 });
    for (let i = 0; i < 260; i++) straw.push(new THREE.CylinderGeometry(0.004, 0.004, 0.25 + Math.random() * 0.2, 3).rotateZ(Math.PI / 2).rotateY(Math.random() * 6).translate((Math.random() - 0.5) * 7, 0.01, -9 + Math.random() * 15).toNonIndexed());
    scene.add(new THREE.Mesh(mergeGeometries(straw), sm));
    // stalls on both sides: wooden partitions with name boards
    const wood = new THREE.MeshStandardMaterial({ color: 0x3a2414, roughness: 0.7 });
    const names = ['FAUST', 'ROLAND', 'BIJOU', 'SULTAN', 'CÉSAR', 'TITUS'];
    const stallZ = [3.0, -0.4, -3.8];
    names.forEach((nm, i) => {
      const side = i % 2 ? 1 : -1, z = stallZ[Math.floor(i / 2)];
      for (const dz of [-1.6, 1.6]) { const part = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.5, 0.08), wood); part.position.set(side * 2.9, 0.75, z + dz); scene.add(part); }
      const front = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 3.2), wood); front.position.set(side * 1.95, 0.45, z); scene.add(front);
      const board = textPlane([[nm, '600 120px Cinzel, serif', '#e8d0a0', 0.55]], { w: 0.7, bg: '#2a1408' }); board.position.set(side * 1.9, 1.25, z); board.rotation.y = -side * Math.PI / 2; scene.add(board);
    });
    // horses in three of the stalls (César's is empty)
    const horses = [];
    [[-2.7, 3.0], [2.7, -0.4], [2.7, -3.8]].forEach(([x, z]) => { const h = npc('horse', { count: 40000 }); h.position.set(x, 0, z); h.scale.setScalar(0.95); scene.add(h); horses.push(h); });
    // hoofprints from César's stall to the dark ramp at the far end
    const printM = new THREE.MeshBasicMaterial({ color: 0x0a0806, transparent: true, opacity: 0.7, depthWrite: false }), pg = new THREE.RingGeometry(0.05, 0.085, 12, 1, 0.5, Math.PI * 2 - 1);
    for (let i = 0; i < 18; i++) { const f = new THREE.Mesh(pg, printM); f.rotation.x = -Math.PI / 2; f.rotation.z = Math.PI; f.position.set(-2.4 + Math.min(1, i / 5) * 2.2 + (i % 2 ? 0.16 : -0.16), 0.015, -3.0 - i * 0.36); scene.add(f); }
    const ramp = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3), new THREE.MeshBasicMaterial({ color: 0x000000 })); ramp.position.set(0, 0.6, -10.3); scene.add(ramp);
    // lanterns
    const lampP = [[-1.7, 2.3, 4.2], [1.7, 2.3, 1.0], [-1.7, 2.3, -2.2], [1.7, 2.3, -5.4]];
    const fl = flames(lampP.map(([x, y, z]) => ({ x, y, z, s: 1.4 })), { size: 0.035, intensity: 5 }); scene.add(fl);
    lampP.forEach(([x, y, z]) => { const l = new THREE.PointLight(0xffa850, 7, 8, 1.5); l.position.set(x, y, z); scene.add(l); const g = glow(0xffa850, 0.7, 0.8); g.position.set(x, y, z); scene.add(g); });
    scene.add(new THREE.HemisphereLight(0x5a4a38, 0x100c08, 0.45));
    const fillL = new THREE.PointLight(0xffc890, 8, 14, 1.4); fillL.position.set(0, 3.2, 0); scene.add(fillL);
    const D = dust(900, new THREE.Box3(new THREE.Vector3(-3, 0.2, -9), new THREE.Vector3(3, 4, 6)), { size: 22, base: 0.06, color: 0xd8c098 }); scene.add(D);
    scene.updateMatrixWorld(true);

    talk(S, { id: 'groom', at: [1.3, 1.2, 4.6], hr: 0.5, label: { zh: '马夫', en: 'The groom' }, lines: ['groom'], dur: 6, onLine: () => { if (G.quest('cesar') === undefined) G.quest('cesar', 0); } });
    const groom = npc('buquet', { count: 36000 }); groom.position.set(1.3, 0, 4.6); scene.add(groom);
    item(S, { id: 'feed', at: [-2.2, 1.4, 3.0], hr: 0.5, reach: 2.0, label: { zh: '马槽边的马', en: 'A horse at the manger' }, verb: { zh: '喂一把燕麦', en: 'Give it oats' }, use: (ctx, it) => { it.done = false; S.sayNow('feed', 5); ctx.audio.sfx('whoosh', { dur: 0.8, f0: 300, f1: 200, f2: 250, v: 0.15 }); } });
    item(S, { id: 'empty', at: [-1.95, 1.25, -0.4], hr: 0.35, gs: 0.12, reach: 2.2, label: { zh: '空着的马栏', en: 'An empty stall' }, card: 'cesar', use: (ctx, it) => { S.sayNow('empty', 5); if (G.quest('cesar') === undefined) G.quest('cesar', 0); } });
    item(S, { id: 'prints', at: [0, 0.2, -6.5], hr: 0.6, reach: 2.4, quest: true, label: { zh: '稻草上的马蹄印', en: 'Hoofprints in the straw' }, verb: { zh: '顺着走', en: 'Follow them' }, once: true, when: () => G.quest('cesar') !== 'done',
      use: (ctx) => { S.sayNow('prints', 6); if (G.quest('cesar') === undefined) G.quest('cesar', 0); G.quest('cesar', 1); } });

    S.enter = (ctx) => {
      ctx.audio.stopMusic(2); ctx.audio.amb('room');
      S.say('r1', 6);
      S.later(3, (ctx) => ctx.game.objective({ zh: '四处看看 · 想去别处就打开地图', en: 'Look around — open the map to go elsewhere' }));
    };
    S.update = (dt, ctx) => {
      const t = S.t;
      horses.forEach((h, i) => { h.position.y = Math.sin(t * 0.8 + i) * 0.01; });
      P.update(dt, ctx.keys); S.tickKit(dt, ctx);
      S.dof = { focus: 3.5, aper: 0.16 };
      fl.material.uniforms.uWind.value = Math.sin(t * 0.6) * 0.2;
      tick(scene, t, dt);
      Object.assign(ctx.grade, { exposure: 1.2, sat: 0.9, vig: 0.72, grain: 0.06, old: 0, tint: [1, 0.92, 0.8], flash: [0, 0, 0], ca: 1, bloom: 0.8, bloomR: 0.6, bloomT: 0.82 });
    };
    return S;
  },
};
