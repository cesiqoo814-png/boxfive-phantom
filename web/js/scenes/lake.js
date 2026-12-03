import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dust, flames, candleBodies, glow, tick, damp, getEnv, smooth, ease, clamp, lerp, gold, smoke, rnd } from '../fx/core.js';
import { lake } from '../fx/water.js';
import { stone } from '../fx/surfaces.js';
import { gondola } from '../fx/props.js';
import { actor } from '../fx/actor.js';
import { explorer, item, talk } from '../game/kit.js';
import { npc } from '../fx/npc.js';

// The underground lake. The boat crosses; candelabra rise from the water.
export function candelabrum() {
  const g = gold({ rough: 0.35 });
  const parts = [];
  parts.push(new THREE.CylinderGeometry(0.035, 0.05, 2.6, 10).translate(0, -1.3, 0));
  parts.push(new THREE.SphereGeometry(0.08, 12, 8).translate(0, -0.25, 0));
  const tips = [[0, 0.28, 0]];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2, r = i % 2 ? 0.3 : 0.24, h = i % 2 ? 0.05 : 0.14;
    const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.22, 0), new THREE.Vector3(Math.cos(a) * r * 0.6, -0.26, Math.sin(a) * r * 0.6), new THREE.Vector3(Math.cos(a) * r, h - 0.05, Math.sin(a) * r)]);
    parts.push(new THREE.TubeGeometry(c, 10, 0.012, 5).toNonIndexed());
    tips.push([Math.cos(a) * r, h, Math.sin(a) * r]);
  }
  parts.push(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 6).translate(0, 0.0, 0));
  const mesh = new THREE.Mesh(mergeGeometries(parts.map((p) => p.index ? p.toNonIndexed() : p)), g);
  return { mesh, tips };
}

export default {
  id: 'lake', act: 'ACT I', num: 'I · 3', mixDur: 3,
  build(ctx) {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x010203); scene.environment = getEnv(ctx.renderer);
    scene.fog = new THREE.FogExp2(0x03060a, 0.055);
    const camera = new THREE.PerspectiveCamera(42, ctx.aspect, 0.05, 120);
    const water = lake(40, 120); water.position.set(0, 0, -40); scene.add(water);
    // vaulted tunnel of stone arches
    const st = stone().clone(); st.needsUpdate = true; st.repeat.set(1, 1);
    const sm = new THREE.MeshStandardMaterial({ map: st, roughness: 0.9, color: 0x8a8a90 });
    const archGeo = [];
    for (let i = 0; i < 16; i++) {
      const z = 6 - i * 5.5;
      for (const s of [-1, 1]) archGeo.push(new THREE.BoxGeometry(1.0, 6, 1.0).translate(s * 5.2, 2.0, z).toNonIndexed());
      const a = new THREE.TorusGeometry(5.2, 0.5, 6, 24, Math.PI); a.scale(1, 0.75, 1); a.translate(0, 5, z); archGeo.push(a.toNonIndexed());
    }
    scene.add(new THREE.Mesh(mergeGeometries(archGeo), sm));
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(95, 9), sm); w.rotation.y = -s * Math.PI / 2; w.position.set(s * 5.9, 3.5, -38); scene.add(w); }
    const vault = new THREE.Mesh(new THREE.CylinderGeometry(5.9, 5.9, 95, 24, 1, true, Math.PI / 2, Math.PI), sm); vault.rotation.x = Math.PI / 2; vault.scale.set(1, 1, 0.75); vault.position.set(0, 5, -38); vault.material.side = THREE.BackSide; scene.add(vault);
    // candelabra in two rows; they rise as the boat passes (or where you click)
    const cands = [], tipsW = [];
    const C = candelabrum();
    for (let i = 0; i < 18; i++) {
      const s = i % 2 ? 1 : -1, z = 2 - Math.floor(i / 2) * 5.2 - (s > 0 ? 2.6 : 0);
      const x = s * rnd(2.6, 3.6), m = C.mesh.clone(); m.position.set(x, -2.6, z); scene.add(m);
      cands.push({ m, x, z, up: 0, t0: -1, base: tipsW.length });
      for (const tp of C.tips) tipsW.push({ x: x + tp[0], y: tp[1], z: z + tp[2], s: 1 });
    }
    const fl = flames(tipsW.map((p) => ({ ...p, y: p.y + 0.05 })), { size: 0.034, intensity: 6, lit: 0 }); scene.add(fl);
    const cb = candleBodies(tipsW.map((p) => ({ ...p, y: p.y + 0.06, h: 0.12, s: 1.2 })), { r: 0.014, glow: 1 }); scene.add(cb);
    const offs = tipsW.map((p) => [p.x, p.y, p.z]);
    const halos = cands.map((c) => { const h = glow(0xffa45a, 1.6, 0); h.position.set(c.x, 0.3, c.z); scene.add(h); return h; });
    const lights = Array.from({ length: 5 }, () => { const l = new THREE.PointLight(0xffa050, 0, 10, 1.6); scene.add(l); return l; });
    // mist on the water
    for (let i = 0; i < 10; i++) { const m = smoke(14, 1.6, { color: 0x6a7a88, alpha: 0.18, speed: 0.05 }); m.rotation.x = -Math.PI / 2 + 0.25; m.position.set(rnd(-2, 2), 0.35, 4 - i * 8); scene.add(m); }
    // the boat, the Phantom poling, Christine seated (her lower half hidden by the hull)
    const boat = new THREE.Group(); scene.add(boat);
    const gd = gondola(); gd.rotation.y = Math.PI / 2; gd.position.y = 0.1; boat.add(gd);
    const ph = actor('phantom_pole', { dis: 1, rim: 0x3a2410 });
    ph.position.set(0, -0.05, 1.55); ph.rotation.y = Math.PI - 0.25; boat.add(ph);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 4.4, 6), new THREE.MeshStandardMaterial({ color: 0x1a120c, roughness: 0.6 })); pole.position.set(0.55, 1.0, 1.4); pole.rotation.z = -0.32; pole.rotation.x = 0.25; boat.add(pole);
    const chr = actor('christine_robe_clasp', { dis: 1, rim: 0x201810 });
    chr.position.set(0, -0.08, -0.45); chr.rotation.y = Math.PI + 0.2; boat.add(chr);
    const lantern = glow(0xffb468, 0.9, 1.2); lantern.position.set(0, 0.95, -2.1); boat.add(lantern);
    const lanL = new THREE.PointLight(0xffa860, 6, 9, 1.6); lanL.position.set(0, 1.0, -2.1); boat.add(lanL);
    const lanPost = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.8, 5), gold()); lanPost.position.set(0, 0.55, -2.1); boat.add(lanPost);
    // portcullis at the far end
    const port = new THREE.Group(); const iron = new THREE.MeshStandardMaterial({ color: 0x15110e, metalness: 0.8, roughness: 0.5 });
    for (let i = 0; i < 15; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 7, 6), iron); b.position.set(-4.9 + i * 0.7, 3.5, 0); port.add(b); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.25, 6), iron); tip.rotation.x = Math.PI; tip.position.set(-4.9 + i * 0.7, -0.1, 0); port.add(tip); }
    for (let j = 0; j < 6; j++) { const b = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.06, 0.06), iron); b.position.set(0, 0.6 + j * 1.1, 0); port.add(b); }
    port.position.set(0, 0, -64); scene.add(port);
    const far = glow(0xff9a50, 14, 0.25); far.position.set(0, 2, -72); scene.add(far);
    const bottle = new THREE.Group(); const glassM = new THREE.MeshPhysicalMaterial({ color: 0x3a5a40, roughness: 0.05, transmission: 0.0, transparent: true, opacity: 0.75, clearcoat: 1 });
    const bb = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.2, 14), glassM); bb.rotation.z = Math.PI / 2.3; bottle.add(bb); const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.03, 0.08, 10), glassM); neck.position.set(0.12, 0.05, 0); neck.rotation.z = Math.PI / 2.3; bottle.add(neck);
    const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 10), new THREE.MeshStandardMaterial({ color: 0xe8dcc0 })); scroll.rotation.z = Math.PI / 2.3; bottle.add(scroll);
    bottle.position.set(1.8, 0.04, -16); scene.add(bottle);
    const D = dust(1500, new THREE.Box3(new THREE.Vector3(-5, 0.2, -70), new THREE.Vector3(5, 6, 8)), { size: 22, base: 0.06, color: 0xd8c8b0 }); scene.add(D);
    const hemi = new THREE.HemisphereLight(0x1a2430, 0x000000, 0.06); scene.add(hemi);

    const S = { scene, camera, hotspots: [], ride: 0 };
    const mode = ctx.visit?.mode || 'event', G = ctx.game, N = ctx.visit?.night || 1, roam = mode === 'roam', n5 = !roam && N === 5;
    if (roam || n5) { ph.visible = false; chr.visible = false; pole.visible = false; }
    if (roam) S.ride = 22;
    const Pl = explorer(S, camera, { pos: [0.5, 0, 6], yaw: Math.PI * 0, eye: 1.25, speed: 0, limits: { pitch: [-0.6, 0.6] } });
    S.floor = []; // you are in the boat: look around, click the water
    item(S, { id: 'cistern', at: [-3.4, 1.0, -6], hr: 0.5, reach: 99, card: 'cistern', when: () => S.t > 6 });
    item(S, { id: 'trap', at: [3.2, 0.9, -24], hr: 0.5, reach: 99, card: 'candelabra', when: () => S.t > 14 });
    item(S, { id: 'bottle', at: bottle.position.clone().add(new THREE.Vector3(0, 0.15, 0)), hr: 0.35, reach: 99, letter: 'l4', once: true, when: () => !G.s.letters.includes('l4') || it4, label: { zh: '漂着的瓶子', en: 'A floating bottle' }, use: () => { bottle.visible = false; } });
    const it4 = false; if (G.s.letters.includes('l4')) bottle.visible = false;
    // free visit: the boat waits mid-lake; a rat-catcher on the ledge; César on the far shore
    let rat = null, horse = null;
    if (roam) {
      const ledge = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.3, 30), sm); ledge.position.set(-4.6, 0.15, -14); scene.add(ledge);
      const ledge2 = ledge.clone(); ledge2.position.set(4.6, 0.15, -20); scene.add(ledge2);
      rat = npc('ratcatcher'); rat.position.set(-4.5, 0.3, -10); scene.add(rat);
      const ratL = new THREE.PointLight(0xffa850, 3, 6, 1.6); rat.add(ratL); ratL.position.set(0.5, 1.2, 0);
      talk(S, { id: 'rat', at: [-4.5, 1.3, -10], hr: 0.7, reach: 99, label: { zh: '提灯的人', en: 'A man with a lantern' }, lines: ['rat'], dur: 8, onLine: () => G.seen('ratcatcher') });
      item(S, { id: 'coin', at: [1.2, 0.2, 0.5], hr: 0.4, reach: 99, label: { zh: '口袋里的硬币', en: 'A coin in your pocket' }, verb: { zh: '扔进湖里', en: 'Toss it in' }, once: true, use: (ctx) => { water.userData.ripple(1.2, 0.5, S.t, 1.6); ctx.audio.sfx('splash'); S.later(2.5, () => S.sayNow('coin', 6)); G.flag('coin', true); } });
      if (G.quest('cesar') !== undefined && G.quest('cesar') !== 'done') {
        horse = npc('horse'); horse.position.set(4.6, 0.3, -16); scene.add(horse);
        item(S, { id: 'cesar', at: [4.6, 1.3, -16], hr: 1.0, reach: 99, quest: true, label: { zh: '岸边的白马', en: 'A white horse on the shore' }, verb: { zh: '走过去', en: 'Go to him' }, once: true, use: async (ctx) => {
          S.sayNow('cesar', 5); G.seen('cesar'); await new Promise((r) => setTimeout(r, 1800));
          const r = await G.choice({ title: { zh: '塞萨尔抬起头看着你。', en: 'César lifts his head and looks at you.' }, options: [
            { id: 'back', label: { zh: '牵它回马厩', en: 'Lead him back to the stables' }, note: { zh: '物归原主', en: 'Return him' } },
            { id: 'stay', label: { zh: '让它留在这里', en: 'Leave him here' }, note: { zh: '有人需要它', en: 'Someone needs him' } }] });
          G.quest('cesar', 'done');
          if (r === 'back') { G.rel('R', 1); S.sayNow('cesarBack', 6); S.tween(3, (k) => horse.userData.dis(k)); } else { G.rel('E', 1); S.sayNow('cesarStay', 6); }
        } });
      }
    }
    S.enter = (ctx) => {
      ctx.audio.amb('lake', { gain: 0.45 });
      if (roam) { ctx.audio.stopMusic(2); S.say('r1', 5); S.later(3, (ctx) => ctx.game.objective({ zh: '点击水面 · 看看岸边 · 想去别处就打开地图', en: 'Click the water, look along the shore — open the map to go elsewhere' })); return; }
      ctx.audio.music('barcarolle', { gain: 0.85, verb: 0.35 });
      if (n5) { S.say('n5a', 6); S.say('n5b', 6); return; }
      S.say('l1', 6);
      S.later(2, (ctx) => ctx.game.objective({ zh: '点击水面，唤起烛台', en: 'Click the water to raise the candles' }));
    };
    // the siren (night one): a voice under the water
    async function siren(ctx) {
      S.pause = true; S.sayNow('siren', 5); G.objective(null);
      await new Promise((r) => setTimeout(r, 2400));
      const r = await G.choice({ title: { zh: '湖面下有人在唱歌。', en: 'Someone is singing under the water.' }, options: [
        { id: 'go', label: { zh: '俯身去听', en: 'Lean over and listen' }, note: { zh: '那声音太美了', en: 'The voice is too beautiful' } },
        { id: 'ears', label: { zh: '捂住耳朵', en: 'Cover your ears' }, note: { zh: '别回头', en: 'Do not look back' } }] });
      G.flag('siren', r);
      if (r === 'go') {
        S.sayNow('sirenGo', 4); S.drown = S.t; ctx.audio.sfx('splash'); ctx.audio.sfx('whoosh', { dur: 2, v: 0.4 });
        S.later(4.2, () => { S.sayNow('sirenSaved', 7); G.flag('metPersian', true); G.seen('siren'); if (G.quest('persian') === undefined) G.quest('persian', 0); });
        S.later(9, () => { S.pause = false; });
      } else { S.sayNow('sirenNo', 5); S.later(3, () => { S.pause = false; }); }
      S.later(r === 'go' ? 15 : 5.5, () => { S.say('l2', 6); S.say('l3', 5); });
    }
    S.onUp = (ctx, e, click) => {
      if (!click) return false;
      const h = ctx.pick(camera, [water]); if (!h) return false;
      water.userData.ripple(h.point.x, h.point.z, S.t, 1.4); ctx.audio.sfx('splash');
      let best = null, bd = 1e9; for (const c of cands) { if (c.t0 >= 0) continue; const d = Math.hypot(c.x - h.point.x, c.z - h.point.z); if (d < bd) { bd = d; best = c; } }
      if (best && bd < 14) { best.t0 = S.t; water.userData.ripple(best.x, best.z, S.t + 0.2, 1); }
      return true;
    };
    const look = new THREE.Vector3();
    S.update = (dt, ctx) => {
      const t = S.t, P = ctx.pointer;
      if (!roam && !S.pause && !document.body.dataset.intro && !G.storyPaused() && S === ctx.cur()) S.ride += dt * (n5 ? 2.1 : 1.7);
      if (n5 && S.ride > 16 && S.once('n5c')) S.sayNow(G.flag('raoulTrapped') ? 'n5c' : 'n5d', 6);
      if (n5 && S.ride > 34 && S.once('n5e')) S.sayNow('n5e', 5);
      if (!roam && !n5 && N === 1 && S.ride > 11 && S.once('siren')) siren(ctx);
      const R = roam ? 22 + Math.sin(t * 0.05) * 1.2 : S.ride;
      const bz = 3 - R * 1.05; boat.position.set(Math.sin(t * 0.12) * 0.5, Math.sin(t * 1.1) * 0.025, Math.max(bz, -58));
      boat.rotation.z = Math.sin(t * 0.9) * 0.012; boat.rotation.y = Math.sin(t * 0.12 + 1) * 0.06;
      if (Math.random() < dt * 0.6) water.userData.ripple(boat.position.x + rnd(-0.6, 0.6), boat.position.z + 2.2, t, 0.5);
      // candelabra: rise when the boat comes within reach
      const pos = fl.geometry.attributes.aOff, cbM = new THREE.Matrix4();
      const lit = [];
      for (const c of cands) {
        if (c.t0 < 0 && c.z > boat.position.z - 9) { c.t0 = t; water.userData.ripple(c.x, c.z, t, 1); }
        const u = c.t0 >= 0 ? ease(smooth(c.t0, c.t0 + 3.2, t)) : 0;
        c.m.position.y = lerp(-2.7, 0.15, u);
        for (let k = 0; k < 7; k++) {
          const i = c.base + k; pos.array[i * 3 + 1] = offs[i][1] + c.m.position.y + 0.05;
          fl.userData.lit.array[i] = smooth(c.t0 + 2.2 + k * 0.12, c.t0 + 2.6 + k * 0.12, t) * (c.t0 >= 0 ? 1 : 0);
          cbM.makeScale(1.2, 0.12, 1.2); cbM.setPosition(offs[i][0], offs[i][1] + c.m.position.y + 0.17, offs[i][2]); cb.setMatrixAt(i, cbM);
        }
        halos[cands.indexOf(c)].position.y = c.m.position.y + 0.15; halos[cands.indexOf(c)].material.opacity = fl.userData.lit.array[c.base] * 0.5;
        if (c.t0 >= 0 && u > 0.6) lit.push(c);
      }
      pos.needsUpdate = true; fl.userData.lit.needsUpdate = true; cb.instanceMatrix.needsUpdate = true;
      lit.sort((a, b) => Math.abs(a.z - boat.position.z) - Math.abs(b.z - boat.position.z));
      lights.forEach((l, i) => { const c = lit[i]; if (c) { l.position.set(c.x, c.m.position.y + 0.4, c.z); l.intensity = 5 * fl.userData.lit.array[c.base]; } else l.intensity = 0; });
      port.position.y = lerp(0, 6.5, smooth(48, 56, R));
      ph.userData.dis(1 - smooth(1, 5, t)); chr.userData.dis(1 - smooth(2, 6, t));
      if (rat) rat.position.z = -10 - Math.sin(t * 0.06) * 6;
      // you ride a second little boat, trailing theirs
      Pl.pos.set(boat.position.x + 1.6 + Math.sin(t * 0.08) * 0.8, 0, boat.position.z + 5.2);
      if (t < 1) { Pl.face(boat.position.clone().add(new THREE.Vector3(0, 1.2, -1)), 0.5); Pl.yaw = Pl.lookYaw; }
      Pl.update(dt, ctx.keys); S.tickKit(dt, ctx);
      if (!roam && R > 50 && S.once('arrive')) { S.sayNow(n5 ? 'n5b' : 'arrive', 4); ctx.game.objective(null); S.afterLines((ctx) => ctx.next()); }
      const dr = S.drown ? smooth(S.drown, S.drown + 0.8, t) * (1 - smooth(S.drown + 3.6, S.drown + 5, t)) : 0;
      S.dof = { focus: camera.position.distanceTo(boat.position) - 0.5, aper: 0.3 };
      tick(scene, t, dt);
      Object.assign(ctx.grade, { exposure: 1.25 * (1 - dr * 0.85), sat: 0.95 - dr * 0.6, vig: 0.72, grain: 0.05, old: 0, tint: [0.92, 0.95, 1.0], flash: [0, 0, 0], ca: 1, bloom: 0.9, bloomR: 0.65, bloomT: 0.75 });
    };
    return S;
  },
};
