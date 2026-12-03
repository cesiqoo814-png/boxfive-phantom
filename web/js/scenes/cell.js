import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dust, glow, tick, getEnv, smooth, lerp, gold, ease } from '../fx/core.js';
import { actor } from '../fx/actor.js';
import { explorer, item, floorPlane, talk } from '../game/kit.js';
import { TIER } from '../platform.js';

// The torture chamber: six mirrored walls turn one iron tree into a forest. Raoul is trapped here;
// behind the wall Christine must turn the scorpion or the grasshopper.
function ironTree() {
  const parts = [];
  parts.push(new THREE.CylinderGeometry(0.07, 0.13, 3.2, 8).translate(0, 1.6, 0));
  const rnd = (a, b) => a + Math.random() * (b - a);
  for (let i = 0; i < 9; i++) {
    const y = 1.4 + i * 0.2, a = i * 2.4, L = rnd(0.7, 1.3);
    const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0, y, 0), new THREE.Vector3(Math.cos(a) * L * 0.5, y + 0.25, Math.sin(a) * L * 0.5), new THREE.Vector3(Math.cos(a) * L, y + rnd(0.3, 0.7), Math.sin(a) * L)]);
    parts.push(new THREE.TubeGeometry(c, 8, 0.025, 5).toNonIndexed());
  }
  const m = new THREE.Mesh(mergeGeometries(parts.map((p) => p.index ? p.toNonIndexed() : p)), new THREE.MeshStandardMaterial({ color: 0x1a1210, metalness: 0.85, roughness: 0.45, emissive: 0x3a0e04, emissiveIntensity: 0.4 }));
  return m;
}

export default {
  id: 'cell', act: 'ACT II', num: '', mixDur: 2.6,
  build(ctx) {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x020101); scene.environment = getEnv(ctx.renderer);
    scene.fog = new THREE.FogExp2(0x0a0402, 0.06);
    const camera = new THREE.PerspectiveCamera(50, ctx.aspect, 0.05, 80);
    const S = { scene, camera, hotspots: [] };
    const G = ctx.game;
    const R = 3.0;
    const P = explorer(S, camera, { pos: [0, 0, 2.0], yaw: 0, eye: 1.62, speed: 1.6, bounds: [{ circle: [0, 0, 2.3] }] });
    floorPlane(S, 8, 8, 0, 0, 0);
    // the room's contents, repeated outside the glass in a hex lattice: the endless forest
    const content = new THREE.Group();
    const tree = ironTree(); content.add(tree);
    const lampG = glow(0xff8a40, 1.2, 0.9); lampG.position.set(0, 3.4, 0); content.add(lampG);
    scene.add(content);
    const lattice = [];
    const dirs = []; for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + Math.PI / 6; dirs.push(new THREE.Vector2(Math.cos(a), Math.sin(a)).multiplyScalar(R * Math.sqrt(3))); }
    const seen = new Set(['0,0']);
    let ring = [[0, 0]];
    for (let depth = 1; depth <= (TIER === 'low' ? 2 : 3); depth++) {
      const next = [];
      for (const [x, z] of ring) for (const d of dirs) { const nx = +(x + d.x).toFixed(2), nz = +(z + d.y).toFixed(2), key = nx + ',' + nz; if (seen.has(key)) continue; seen.add(key); next.push([nx, nz]); const c = content.clone(); c.position.set(nx, 0, nz); c.traverse((o) => { if (o.material?.opacity !== undefined && o.isSprite) o.material = o.material.clone(); }); scene.add(c); lattice.push({ c, depth }); }
      ring = next;
    }
    // the mirror walls: dark, faintly reflective glass you can see the forest through
    const glassM = new THREE.MeshPhysicalMaterial({ color: 0x8a7a70, metalness: 0.9, roughness: 0.05, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide });
    const frameM = gold({ color: 0x5a4020, rough: 0.5 });
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * Math.PI * 2, x = Math.cos(a) * R * 0.866 * 1.0, z = Math.sin(a) * R * 0.866;
      const w = new THREE.Mesh(new THREE.PlaneGeometry(R, 4.2), glassM); w.position.set(x, 2.1, z); w.lookAt(0, 2.1, 0); scene.add(w);
      const f = new THREE.Mesh(new THREE.BoxGeometry(0.06, 4.2, 0.06), frameM); const a2 = a + Math.PI / 6; f.position.set(Math.cos(a2) * R, 2.1, Math.sin(a2) * R); scene.add(f);
    }
    const floor = new THREE.Mesh(new THREE.CircleGeometry(R * 1.05, 6), new THREE.MeshStandardMaterial({ color: 0x1a120c, roughness: 0.6, metalness: 0.2 })); floor.rotation.x = -Math.PI / 2; floor.rotation.z = Math.PI / 6; scene.add(floor);
    // trapdoor + gunpowder barrels
    const hatch = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.04, 0.8), new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: 0.8 })); hatch.position.set(1.1, 0.02, -0.9); scene.add(hatch);
    const barrels = new THREE.Group(); barrels.position.set(1.1, -0.9, -0.9); barrels.visible = false; scene.add(barrels);
    for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.4, 12), new THREE.MeshStandardMaterial({ color: 0x3a2414, roughness: 0.8 })); b.position.set((i % 3 - 1) * 0.3, 0.6, Math.floor(i / 3) * 0.3 - 0.15); barrels.add(b); }
    const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.4, 4), new THREE.MeshStandardMaterial({ color: 0x1a1008 })); fuse.rotation.z = Math.PI / 2; fuse.position.set(-0.6, 0.85, 0); barrels.add(fuse);
    const heat = new THREE.PointLight(0xff5a20, 6, 9, 1.4); heat.position.set(0, 3.2, 0); scene.add(heat);
    scene.add(new THREE.HemisphereLight(0x402010, 0x080202, 0.18));
    // Raoul
    const raoul = actor('raoul', { dis: 1, rim: 0x202838 }); raoul.position.set(-1.0, 0, -1.0); scene.add(raoul);
    const water = new THREE.Mesh(new THREE.CircleGeometry(R * 1.05, 6), new THREE.MeshPhysicalMaterial({ color: 0x0a1a24, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.85 })); water.rotation.x = -Math.PI / 2; water.position.y = -0.1; water.visible = false; scene.add(water);
    const D = dust(700, new THREE.Box3(new THREE.Vector3(-3, 0.2, -3), new THREE.Vector3(3, 4, 3)), { size: 20, base: 0.06, color: 0xffb070 }); scene.add(D);
    scene.updateMatrixWorld(true);

    let hatchOpen = false, endT = -1, endKind = null;
    talk(S, { id: 'raoul', at: [-1.0, 1.5, -1.0], hr: 0.6, label: { zh: '劳尔', en: 'Raoul' }, lines: ['raoul'], dur: 6 });
    item(S, { id: 'forest', at: [0, 2.4, 0], hr: 0.6, reach: 99, card: 'torture' });
    item(S, { id: 'hatch', at: [1.1, 0.2, -0.9], hr: 0.45, reach: 1.8, label: { zh: '地板上的暗门', en: 'A trapdoor in the floor' }, verb: { zh: '撬开', en: 'Prise it open' }, once: true, use: (ctx) => {
      hatchOpen = true; S.tween(1.2, (k) => { hatch.position.y = 0.02 + k * 0.5; hatch.rotation.x = -k * 1.4; }); barrels.visible = true; barrels.position.y = -0.55; S.sayNow('hatch', 6); ctx.audio.sfx('rattle', { v: 0.3 });
    } });
    item(S, { id: 'fuse', at: [1.1, 0.25, -0.9], hr: 0.35, reach: 1.8, label: { zh: '引信', en: 'The fuse' }, verb: { zh: '拔出来', en: 'Pull it out' }, once: true, when: () => hatchOpen, use: (ctx) => { G.flag('foundPowder', true); fuse.visible = false; S.sayNow('fuse', 5); ctx.audio.sfx('cloth'); } });
    item(S, { id: 'wall', at: [0, 1.7, -R * 0.84], hr: 0.6, reach: 2.4, label: { zh: '墙那边，克里斯汀的声音', en: 'Christine’s voice, behind the wall' }, verb: { zh: '隔着墙告诉她', en: 'Tell her through the wall' }, once: true, use: (ctx) => decide(ctx) });
    async function decide(ctx) {
      G.seen('scorpion'); P.locked = true;
      const r = await G.choice({ title: { zh: '“蝎子，还是蚂蚱？”她在墙那边问你。', en: '“The scorpion, or the grasshopper?” she asks through the wall.' }, sub: { zh: '蝎子：答应嫁给他。蚂蚱：火药会把歌剧院炸上天。', en: 'The scorpion: she will marry him. The grasshopper: the powder will blow up the Opéra.' }, options: [
        { id: 'scorpion', label: { zh: '转蝎子', en: 'Turn the scorpion' }, note: { zh: '救下所有人', en: 'Save everyone' } },
        { id: 'grass', label: { zh: '转蚂蚱', en: 'Turn the grasshopper' }, note: G.flag('foundPowder') ? { zh: '引信已经拔掉了', en: 'You pulled the fuse' } : { zh: '你确定吗？', en: 'Are you sure?' } }] });
      G.flag('cell', r);
      if (r === 'grass') {
        if (G.flag('foundPowder')) { S.sayNow('grassOk', 6); G.rel('E', -1); S.later(7, () => { P.locked = false; ctx.next(); }); }
        else { endKind = 'ruin'; endT = S.t; ctx.audio.sfx('crash'); ctx.audio.boom?.(ctx.audio.now, 1.4); ctx.audio.stopMusic(0.2); S.sayNow(null, 0); }
      } else {
        S.sayNow('scorp', 6); water.visible = true; endT = S.t; endKind = 'flood'; ctx.audio.sfx('whoosh', { dur: 5, v: 0.5 });
        if (G.C >= 1) S.afterLines(() => G.ending('bride'), 0);
        else S.later(6, () => { S.sayNow('saved', 6); G.rel('R', 1); S.afterLines(() => { P.locked = false; ctx.next(); }); });
      }
    }
    S.enter = (ctx) => {
      ctx.audio.music('drone', { gain: 0.7 }); ctx.audio.amb('candles');
      S.say('l1', 7); S.say('l2', 6); S.say('l3', 7);
      S.later(4, (ctx) => { ctx.game.objective({ zh: '看看四周 · 找找出路 · 然后回答她', en: 'Look around, search for a way out — then answer her' }); });
    };
    S.update = (dt, ctx) => {
      const t = S.t, e = endT >= 0 ? t - endT : -1;
      raoul.userData.dis(1 - smooth(1, 5, t));
      const hot = smooth(0, 120, t);
      heat.intensity = 6 + hot * 10 + Math.sin(t * 7) * 0.6;
      lattice.forEach(({ c, depth }) => { c.visible = true; });
      if (endKind === 'flood') water.position.y = lerp(-0.1, 1.2, ease(smooth(0, 6, e)));
      const boom = endKind === 'ruin' ? Math.exp(-Math.max(0, e - 0.4) * 1.2) * smooth(0, 0.4, e) : 0;
      // Show the ticket as the explosion dies away.
      if (endKind === 'ruin' && e > 0.4 && boom < 0.05 && S.once('ruin-ending')) G.ending('ruin');
      P.update(dt, ctx.keys); S.tickKit(dt, ctx);
      S.dof = { focus: 3, aper: 0.16 };
      tick(scene, t, dt);
      Object.assign(ctx.grade, { exposure: 1.15 + boom * 2, sat: 0.95, vig: 0.74, grain: 0.06, old: 0, tint: [1.08, 0.9 - hot * 0.08, 0.8 - hot * 0.12], flash: [boom, boom * 0.6, boom * 0.3], ca: 1 + hot, bloom: 0.9, bloomR: 0.6, bloomT: 0.78 });
    };
    return S;
  },
};
