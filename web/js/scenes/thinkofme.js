import * as THREE from 'three';
import { dust, beam, tick, damp, getEnv, smooth, ease, clamp, lerp, glow } from '../fx/core.js';
import { auditorium } from '../fx/auditorium.js';
import { chandelier } from '../fx/chandelier.js';
import { drape, backdrop, footlights } from '../fx/stage.js';
import { rose } from '../fx/props.js';
import { actor } from '../fx/actor.js';
import { explorer, item, talk } from '../game/kit.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { velvet as velv } from '../fx/auditorium.js';
import { gold } from '../fx/core.js';

// "Think of Me" — seen from Box Five. Christine's debut; the seat beside you is not yours.
export function stageSet(scene, A, o = {}) {
  const STAGE_Y = 1.1;
  const bd = backdrop(18, 12); bd.position.set(0, STAGE_Y + 6, -13.5); bd.material.uniforms.uLit.value = 0.35; scene.add(bd);
  for (const s of [-1, 1]) {
    const d = drape(4.2, 12.6, { tie: 0.85, side: s, folds: 1.8 }); d.position.set(s * 6.3, 13.6, 0.35); scene.add(d);
    for (let k = 0; k < 3; k++) { const w = drape(2.2, 11, { folds: 2.2, color: 0x24060a, amp: 0.06 }); w.position.set(s * (7.4 - k * 0.3), 12.6, -3 - k * 3.2); w.rotation.y = s * -1.35; scene.add(w); }
  }
  const val = drape(17.4, 2.0, { folds: 1.2, amp: 0.14 }); val.position.set(0, 14.2, 0.55); scene.add(val);
  const fl = footlights(); scene.add(fl);
  const ch = chandelier({ lit: 1 }); ch.group.position.set(0, 15.9, 12.4); scene.add(ch.group);
  return { bd, ch, STAGE_Y };
}

export default {
  id: 'thinkofme', act: 'ACT I', num: 'I · 1', mixDur: 3,
  build(ctx) {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x030202); scene.environment = getEnv(ctx.renderer);
    scene.fog = new THREE.FogExp2(0x060403, 0.012);
    const camera = new THREE.PerspectiveCamera(32, ctx.aspect, 0.03, 200);
    const S = { scene, camera, hotspots: [] };
    let performanceCue, performanceTime = 0;
    const mode = ctx.visit?.mode || 'event', G = ctx.game, N = ctx.visit?.night || 1, roam = mode === 'roam';
    const A = auditorium(); scene.add(A.group); A.setHouse(roam ? 0.55 : 0.2); A.sheets.visible = false;
    const { ch, STAGE_Y } = stageSet(scene, A);
    const box = A.boxAt(1, 1);
    const tan = new THREE.Vector3(box.nrm.z, 0, -box.nrm.x);
    const seat = box.pos.clone().addScaledVector(box.nrm, -0.3);
    const P = explorer(S, camera, { pos: [seat.x, 0, seat.z], eye: 1.36, speed: 1.2, bounds: [{ circle: [seat.x, seat.z, 0.45] }], floorY: () => box.pos.y, limits: { pitch: [-0.7, 0.6] } });
    const stagePos = new THREE.Vector3(-1.2, STAGE_Y, -1.5);
    P.face(stagePos.clone().add(new THREE.Vector3(0, 1.0, 0)), 1.0); P.yaw = P.lookYaw; P.pitch = P.lookPitch;
    // the empty chair beside you, and what was left on it
    const chair = new THREE.Group(); chair.position.copy(box.pos).addScaledVector(box.nrm, -0.55).addScaledVector(tan, -0.62); chair.rotation.y = Math.atan2(box.nrm.x, box.nrm.z); scene.add(chair);
    const vel = velv(0x5a0a10), g = gold({ rough: 0.4 });
    const cs = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.1, 0.46, 3, 0.04), vel); cs.position.y = 0.46; chair.add(cs);
    const cb = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.6, 0.08, 3, 0.04), vel); cb.position.set(0, 0.82, -0.2); chair.add(cb);
    for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.016, 0.42, 8), g); l.position.set(x, 0.21, z); chair.add(l); }
    const note = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.004, 0.16), new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.9 })); note.position.set(0.02, 0.52, 0.05); note.rotation.y = 0.4; chair.add(note);
    const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.006, 16), new THREE.MeshStandardMaterial({ color: 0x8a120c, roughness: 0.4 })); seal.position.set(0.02, 0.526, 0.05); chair.add(seal);
    const prog = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.006, 0.23), new THREE.MeshStandardMaterial({ color: 0x6a1a14, roughness: 0.7 }));
    prog.position.copy(box.pos).addScaledVector(box.nrm, 0.1).addScaledVector(tan, 0.45); prog.position.y += 1.0; prog.rotation.y = 0.3; scene.add(prog);
    const glasses = new THREE.Group(); glasses.position.copy(box.pos).addScaledVector(box.nrm, 0.11).addScaledVector(tan, 0.15); glasses.position.y += 1.03; scene.add(glasses);
    for (const sx of [-0.022, 0.022]) { const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.019, 0.06, 14), g); tube.rotation.z = Math.PI / 2; tube.position.z = sx; glasses.add(tube); }
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.16, 6), g); handle.rotation.x = Math.PI / 2; handle.position.set(0.02, 0, 0.1); glasses.add(handle);
    const r = rose(); r.position.copy(box.pos).addScaledVector(box.nrm, 0.13).addScaledVector(tan, -0.32); r.position.y += 1.09;
    r.rotation.set(0, Math.atan2(box.nrm.x, box.nrm.z) + 1.2, Math.PI / 2 - 0.1); r.scale.setScalar(1.25); scene.add(r);
    // Christine
    const chr = roam ? new THREE.Group() : actor('christine_star_sing', { dis: 1, rim: 0x100c08, intensity: 0.5 }); chr.position.copy(stagePos); scene.add(chr);
    chr.lookAt(seat.x, STAGE_Y, seat.z); chr.rotation.y += -0.25;
    const spotA = new THREE.Vector3(0, 13.5, 22), spotT = stagePos.clone().add(new THREE.Vector3(0, 0.9, 0));
    const fs = new THREE.SpotLight(0xfff2e0, 38, 50, 0.07, 0.5, 1.2); fs.position.copy(spotA); fs.target.position.copy(stagePos); scene.add(fs, fs.target);
    const fb = beam({ h: spotA.distanceTo(spotT) + 1, r0: 0.2, r1: 1.6, k: 0.1, color: 0xfff0dc, smoke: 0.8 }); fb.userData.aim(spotA, spotT); scene.add(fb);
    const foot = new THREE.SpotLight(0xffc98a, 110, 30, 0.9, 0.7, 1.3); foot.position.set(0, 1.5, 1.5); foot.target.position.set(0, 4, -12); scene.add(foot, foot.target);
    const wash = new THREE.SpotLight(0xffb070, 90, 40, 0.6, 0.6, 1.2); wash.position.set(0, 14, 2); wash.target.position.set(0, 1, -5); scene.add(wash, wash.target);
    const boxLamp = new THREE.PointLight(0xffb070, 2.2, 4, 1.6); boxLamp.position.copy(box.pos).addScaledVector(box.nrm, -0.8); boxLamp.position.y += 2.2; scene.add(boxLamp);
    [[-8, 6, 10], [8, 6, 10], [0, 9, 20]].forEach(([x, y, z]) => { const l = new THREE.PointLight(0xffb070, 5, 30, 1.2); l.position.set(x, y, z); scene.add(l); });
    scene.add(new THREE.HemisphereLight(0x3a3040, 0x0a0604, 0.12));
    const D = dust(3000, new THREE.Box3(new THREE.Vector3(-4, 0.5, -6), new THREE.Vector3(4, 14, 22)), { size: 40, base: 0.0 });
    const du = D.material.uniforms; du.uConeA.value[0].copy(spotA); du.uConeD.value[0].subVectors(spotT, spotA).normalize(); du.uConeK.value.set(3.5, 0, 0); du.uConeC.value.set(Math.cos(0.075), 1, 1);
    scene.add(D);
    scene.updateMatrixWorld(true);
    const head = stagePos.clone().add(new THREE.Vector3(0, 1.55, 0));
    item(S, { id: 'glasses', at: glasses.position.clone(), hr: 0.12, gs: 0.1, reach: 1.5, label: { zh: '看戏望远镜', en: 'Opera glasses' }, verb: { zh: '举起来看', en: 'Raise them' }, card: 'operaglasses', use: (ctx) => zoom(ctx) });
    item(S, { id: 'prog', at: prog.position.clone(), hr: 0.14, gs: 0.1, reach: 1.5, card: 'programme' });
    item(S, { id: 'rose', at: r.position.clone(), hr: 0.12, gs: 0.1, reach: 1.5, card: 'rose' });
    item(S, { id: 'plaque', at: box.pos.clone().addScaledVector(box.nrm, 0.15).addScaledVector(tan, 0.75).add(new THREE.Vector3(0, 0.75, 0)), hr: 0.15, gs: 0.1, reach: 1.6, card: 'boxfive' });
    const chairTop = chair.localToWorld(new THREE.Vector3(0.02, 0.56, 0.05));
    note.visible = seal.visible = !roam;
    if (!roam) {
      item(S, { id: 'note', at: chairTop, hr: 0.15, gs: 0.12, reach: 1.6, letter: 'l2', once: true, use: (ctx) => S.later(1.2, decide) });
      item(S, { id: 'christine', at: head.clone().add(new THREE.Vector3(0, -0.6, 0)), hr: 0.9, reach: 40, card: 'stargown' });
      item(S, { id: 'voice', at: new THREE.Vector3(1.5, STAGE_Y + 0.4, 1.2), hr: 0.6, reach: 40, card: 'voice' });
    } else {
      // the column of the box: hollow; behind it, once he has shown you, the stair down to the lake
      const col = box.pos.clone().addScaledVector(box.nrm, -0.2).addScaledVector(tan, 0.95).add(new THREE.Vector3(0, 1.2, 0));
      item(S, { id: 'column', at: col, hr: 0.25, gs: 0.12, reach: 1.6, label: { zh: '包厢的柱子', en: 'The column of the box' }, verb: { zh: '敲一敲', en: 'Knock on it' }, use: (ctx, it) => {
        it.done = false;
        if (!G.flag('passage')) { S.sayNow('knock', 4); ctx.audio.sfx('tick'); return; }
        if (G.open('lair')) { S.sayNow('pass', 4); ctx.audio.sfx('whoosh', { dur: 2.5, v: 0.3 }); P.locked = true; S.afterLines(() => { P.locked = false; G.visit('lair'); }); }
        else S.sayNow('passno', 5);
      } });
      item(S, { id: 'faust', at: stagePos.clone().add(new THREE.Vector3(0, 1.2, 0)), hr: 1.2, reach: 40, walk: false, label: { zh: '台上在排练', en: 'A rehearsal on stage' }, verb: { zh: '坐下来看一段', en: 'Sit and watch' }, once: true, when: () => N === 2 || N === 4,
        use: (ctx) => { S.watch = S.t; S.sayNow('faust', 7); performanceCue = ctx.audio.music('jewel', { gain: 0.8, verb: 0.3, loop: false, restart: true }); } });
      if (N === 2) item(S, { id: 'fan', at: box.pos.clone().addScaledVector(box.nrm, -0.6).addScaledVector(tan, 0.4).add(new THREE.Vector3(0, 0.15, 0)), hr: 0.15, gs: 0.1, reach: 1.4, label: { zh: '座位底下', en: 'Under a seat' }, once: true, when: () => !G.has('fan'), use: (ctx) => { G.give('fan'); S.sayNow('fan', 5); } });
      item(S, { id: 'env', at: chairTop, hr: 0.18, gs: 0.12, reach: 1.6, quest: true, label: { zh: '他的椅子', en: 'His chair' }, verb: { zh: '把信封留在这里', en: 'Leave the envelope here' }, once: true, when: () => G.has('envelope'),
        use: (ctx) => { G.take('envelope'); G.quest('salary', 'done'); G.rel('E', 1); S.sayNow('env', 6); } });
      item(S, { id: 'girynote', at: chairTop.clone().add(new THREE.Vector3(0, 0.25, 0)), hr: 0.18, gs: 0.12, reach: 1.6, quest: true, label: { zh: '包厢扶手', en: 'The armrest' }, verb: { zh: '放下吉里太太的信', en: 'Leave Madame Giry’s letter' }, once: true, when: () => G.has('girynote'),
        use: (ctx) => { G.take('girynote'); G.quest('giry', 'done'); G.rel('E', 1); S.sayNow('girynote', 6); } });
    }
    function zoom(ctx) { S.zoomed = true; P.shot({ look: head, fov: 10, speed: 2.4 }); ctx.audio.sfx('cloth'); S.sayNow('zoom', 4); }
    S.onUp = (ctx, e, click) => { if (S.zoomed && click) { S.zoomed = false; P.shot(null); return true; } return false; };
    async function decide(ctx) {
      if (S.decided) return; S.decided = true; S.goal = null; while (ctx.ui.cardOpen) await new Promise((r) => setTimeout(r, 200));
      const r = await ctx.game.choice({ title: { zh: '这是他的座位。', en: 'This is his seat.' }, options: [
        { id: 'leave', label: { zh: '起身，把座位空出来', en: 'Stand, and leave it empty' }, note: { zh: '照他说的做', en: 'Do as he asks' } },
        { id: 'stay', label: { zh: '坐着不动', en: 'Stay where you are' }, note: { zh: '包厢是你买的票', en: 'You paid for this box' } }] });
      ctx.game.flag('box5', r); ctx.game.rel('E', r === 'leave' ? 1 : -1);
      S.sayNow(r === 'leave' ? 'leave' : 'stay', 5); if (r === 'leave') { P.pos.addScaledVector(box.nrm, -0.25); }
      S.later(5.5, finale);
    }
    function finale(ctx) {
      ctx.audio.stopMusic(0.6);
      ctx.audio.sfx('applause', { dur: 7, v: 0.45 }); S.sayNow('l4', 6); ctx.game.objective(null);
      S.say('backstage', 4);
      S.afterLines((ctx) => ctx.next());
    }
    S.enter = (ctx) => {
      if (roam) {
        ctx.audio.stopMusic(2); ctx.audio.amb('crowd', { gain: N >= 3 ? 0.05 : 0.12 });
        S.say(N === 5 ? 'r1b' : 'r1', 6);
        S.later(3, (ctx) => ctx.game.objective({ zh: '四处看看 · 想去别处就打开地图', en: 'Look around — open the map to go elsewhere' }));
        return;
      }
      ctx.audio.music('jewel', { gain: 0.9, verb: 0.25, loop: false }); ctx.audio.amb('crowd', { gain: 0.25 });
      S.say('l1', 6.5); S.say('l2', 6.5); S.say('l3', 6.5);
      S.later(4, (ctx) => ctx.game.objective({ zh: '欣赏演出 · 看看包厢里留下了什么', en: 'Enjoy the show — and see what was left in the box' }));
      S.later(18, (ctx) => { if (!S.decided) { ctx.game.objective({ zh: '身边那把空椅子上有一封信，点击它', en: 'There is a letter on the empty chair beside you — click it' }); S.goal = chair.localToWorld(new THREE.Vector3(0, 0.56, 0)); } });
    };
    S.update = (dt, ctx) => {
      const t = S.t;
      if (performanceCue && !document.body.dataset.intro) {
        let elapsed = t - S.watch;
        if (ctx.audio.on && ctx.audio.ac?.state === 'running') {
          if (performanceCue.startedAt != null) elapsed = ctx.audio.now - performanceCue.startedAt;
          else if (ctx.audio.pendingMusic === performanceCue) elapsed = 0;
        }
        performanceTime = Math.max(performanceTime, elapsed);
      }
      if (roam) {
        const w = S.watch ? smooth(0, 3, performanceTime) * (1 - smooth(40, 44, performanceTime)) : 0;
        fs.intensity = 38 * w; fb.visible = w > 0.02;
        const stalled = S.watch && t - S.watch >= 44 && ctx.audio.pendingMusic === performanceCue;
        if (S.watch && (performanceTime >= 44 || stalled)) {
          S.watch = null;
          if (ctx.cur() === S && (ctx.audio.cur === performanceCue || ctx.audio.pendingMusic === performanceCue)) ctx.audio.playBed();
          performanceCue = null;
        }
      } else {
        // Christine takes the stage under the title. Skipping the title reveals her even if the recording is still loading.
        const opening = document.body.dataset.intro ? t : Math.max(t, 6);
        chr.userData.dis(1 - smooth(1.5, 6, opening));
        fs.intensity = 38 * smooth(0.5, 3, opening);
      }
      P.update(dt, ctx.keys); S.tickKit(dt, ctx);
      S.dof = { focus: S.zoomed ? camera.position.distanceTo(head) : 3, aper: S.zoomed ? 0.25 : 0.18 };
      ch.setLit(1, t);
      tick(scene, t, dt);
      Object.assign(ctx.grade, { exposure: 1.05, sat: 1, vig: S.zoomed ? 0.95 : 0.62, grain: 0.04, old: 0, tint: [1, 0.95, 0.88], flash: [0, 0, 0], ca: 1, bloom: 0.7, bloomR: 0.6, bloomT: 0.88 });
    };
    return S;
  },
};
