import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { tick, getEnv, smooth, ease, clamp, lerp, gold, beam, glow } from '../fx/core.js';
import { velvet } from '../fx/auditorium.js';
import { actor, loadGLB } from '../fx/actor.js';
import { lairSet } from './lair.js';
import { explorer, item, floorPlane, zone, tickZones } from '../game/kit.js';

// The final lair. Three endings, chosen by you — the third only if he has come to trust you.
export default {
  id: 'finale', act: 'ACT II', num: 'II · 2', mixDur: 3,
  build(ctx) {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x020101); scene.environment = getEnv(ctx.renderer);
    scene.fog = new THREE.FogExp2(0x060202, 0.05);
    const camera = new THREE.PerspectiveCamera(44, ctx.aspect, 0.05, 80);
    const S = { scene, camera, hotspots: [] };
    const { org, fl, lights } = lairSet(scene);
    const P = explorer(S, camera, { pos: [3.0, 0, 3.6], yaw: 0, eye: 1.62, speed: 2.0, bounds: [{ rect: [-4.2, -3.2, 4.4, 6.5] }] });
    P.face(new THREE.Vector3(-0.6, 1.4, -2.2), 0.6); P.yaw = P.lookYaw; P.pitch = P.lookPitch;
    const G = ctx.game;
    // the last night looks different from the first: the mob is coming, a mirror lies smashed, red light from the passage
    const torch = new THREE.PointLight(0xff4a20, 9, 10, 1.4); torch.position.set(4.2, 2.2, 2.6); scene.add(torch);
    const shardM = new THREE.MeshStandardMaterial({ color: 0xb8c0c8, metalness: 1, roughness: 0.06 });
    for (let i = 0; i < 26; i++) { const sh = new THREE.Mesh(new THREE.CircleGeometry(0.05 + Math.random() * 0.09, 3), shardM); sh.rotation.set(-Math.PI / 2, 0, Math.random() * 6); sh.position.set(1.6 + Math.random() * 1.8, 0.01, -2.6 + Math.random() * 1.6); scene.add(sh); }
    floorPlane(S, 30, 30, 0, 0, 0);
    const vel = velvet(0x2a0306), g = gold({ rough: 0.35 });
    const throne = new THREE.Group(); throne.position.set(-2.2, 0, -3.6); throne.rotation.y = 0.45; scene.add(throne);
    const seat = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.18, 0.8, 3, 0.05), vel); seat.position.y = 0.5; throne.add(seat);
    const back = new THREE.Mesh(new RoundedBoxGeometry(0.9, 1.7, 0.14, 3, 0.05), vel); back.position.set(0, 1.35, -0.36); throne.add(back);
    for (const s of [-1, 1]) { const arm = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.32, 0.8, 2, 0.03), g); arm.position.set(s * 0.48, 0.72, 0); throne.add(arm); const top = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), g); top.position.set(s * 0.45, 2.22, -0.36); throne.add(top); }
    throne.updateMatrixWorld(true); const seatTop = new THREE.Vector3(); seat.getWorldPosition(seatTop); seatTop.y += 0.13;
    const port = new THREE.Group(); const iron = new THREE.MeshStandardMaterial({ color: 0x15110e, metalness: 0.8, roughness: 0.5 });
    for (let i = 0; i < 11; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.4, 6), iron); b.position.set(-2.5 + i * 0.5, 1.7, 0); port.add(b); }
    for (let j = 0; j < 4; j++) { const b = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.05, 0.05), iron); b.position.set(0, 0.4 + j * 0.95, 0); port.add(b); }
    port.position.set(3.6, 0, 1.2); port.rotation.y = -1.25; scene.add(port);
    const raoul = actor('raoul_hold', { dis: 1, rim: 0x202838 }); raoul.position.set(4.5, 0, 1.8); raoul.rotation.y = -2.0; scene.add(raoul);
    const ph = actor('phantom_stand', { dis: 1, rim: 0x3a2410 }); ph.position.set(-0.6, 0, -2.2); ph.rotation.y = 0.5; scene.add(ph);
    const chr = actor('christine_veil_clasp', { dis: 1, rim: 0x2a2018 }); const chrHome = new THREE.Vector3(0.9, 0, -1.4); chr.position.copy(chrHome); chr.rotation.y = -1.2; scene.add(chr);
    const mask = new THREE.Group(); mask.visible = false; scene.add(mask);
    loadGLB('assets/chars/mask.glb').then((gg) => { const m = gg.scene.clone(true); m.scale.setScalar(1.5); m.traverse((c) => { if (c.isMesh) c.material = new THREE.MeshPhysicalMaterial({ color: 0xf2ede4, roughness: 0.25, clearcoat: 0.8, side: THREE.DoubleSide }); }); mask.add(m); });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.0025, 10, 32), gold({ color: 0xffc860, rough: 0.2 })); ring.visible = false; scene.add(ring);
    const spot = new THREE.SpotLight(0xfff0dc, 0, 12, 0.22, 0.5, 1.4); spot.position.set(-1.6, 6, -1.9); spot.target.position.copy(seatTop); scene.add(spot, spot.target);
    const sb = beam({ h: 6.4, r0: 0.08, r1: 1.1, k: 0, color: 0xfff0dc }); sb.userData.aim(spot.position, seatTop); scene.add(sb);
    const key = new THREE.SpotLight(0xffd0a0, 20, 9, 0.45, 0.6, 1.5); key.position.set(1.6, 3.4, 1.2); key.target.position.set(0, 1.4, -1.8); scene.add(key, key.target);
    const veilGlow = glow(0xfff2e0, 3, 0); veilGlow.position.set(0.2, 1.6, -1.8); scene.add(veilGlow);

    item(S, { id: 'tune', at: [-0.9, 1.75, -4.6], hr: 0.4, reach: 2.4, quest: true, label: { zh: '三页乐谱', en: 'Three pages of music' }, verb: { zh: '在管风琴上弹出来', en: 'Play them on the organ' }, once: true, when: () => !S.decided && G.pages() >= 3 && G.quest('score') !== 'done',
      use: (ctx) => { S.sayNow('tune', 6); ctx.audio.music('musicbox', { gain: 0.9, verb: 0.6, restart: true }); S.later(6, () => { G.quest('score', 'done'); G.rel('E', 1); }); } });
    item(S, { id: 'urns', at: [3.4, 2.6, -5], hr: 0.5, reach: 99, card: 'urns' });
    item(S, { id: 'ending', at: seatTop.clone().add(new THREE.Vector3(0.6, 0.4, 0)), hr: 0.4, reach: 99, card: 'ending', when: () => S.ended });
    zone(S, [0.4, 0, -0.6], 1.8, (ctx) => decide(ctx));
    S.enter = (ctx) => {
      ctx.audio.music('drone', { gain: 0.6 }); ctx.audio.amb('candles');
      S.say('l1', 7); S.say('l2', 6.5); S.say('l3', 7);
      S.later(4, (ctx) => { ctx.game.objective({ zh: '走到他们中间', en: 'Walk up to them' }); S.goal = new THREE.Vector3(0.4, 0, -0.6); });
    };
    async function decide(ctx) {
      if (S.decided) return; S.decided = true; ctx.game.objective(null); S.goal = null;
      P.locked = true; P.shot({ look: [0.15, 1.5, -1.8], fov: 36, speed: 1.4 });
      await new Promise((r) => setTimeout(r, 1500));
      const E = G.E, seatOk = G.flag('box5') === 'leave', okBox = E >= 4 && seatOk;
      const okGhost = G.has('musicbox') && E >= 4 && G.R >= 2 && G.questsDone() >= 5;
      const boxWhy = !seatOk ? { zh: '第一夜，你没有把他的座位空出来', en: 'On the first night you did not leave his seat empty' } : { zh: '他还不够信任你', en: 'He does not trust you enough yet' };
      const r = await ctx.game.choice({ title: { zh: '克里斯汀回头看你。她该怎么做？', en: 'Christine looks back at you. What should she do?' }, options: [
        { id: 'mask', label: { zh: '吻他', en: 'Kiss him' }, note: { zh: '音乐剧的结局', en: 'As the musical ends' } },
        { id: 'ring', label: { zh: '把戒指还给他', en: 'Give him back the ring' }, note: { zh: '小说的结局', en: 'As the novel ends' } },
        { id: 'box', label: { zh: '让我留下来陪他', en: 'Let me stay with him' }, note: okBox ? { zh: '只属于你的结局', en: 'An ending of your own' } : boxWhy, locked: !okBox },
        { id: 'truth', hidden: !G.has('manuscript'), label: { zh: '把波斯人的手稿交给他', en: 'Give him the Persian’s manuscript' }, note: { zh: '他自己的一生', en: 'His own life' } },
        { id: 'ghost', hidden: !G.has('musicbox'), label: { zh: '打开那只八音盒', en: 'Open the music box' }, note: okGhost ? { zh: '1911 年你买下的那一只', en: 'The one you bought in 1911' } : { zh: '还差一点什么', en: 'Something is still missing' }, locked: !okGhost }] });
      S.end = r; S.endT = S.t; ctx.game.flag('ending', r);
      if (r === 'mask') {
        ctx.audio.pad([62, 66, 69, 74], ctx.audio.now, 6, 0.08, ctx.audio.sfxBus, { att: 1.5, rel: 4, lp: 2400 });
        S.sayNow('kiss', 5); S.say('free', 6);
        S.afterLines(vanish, 0);
      } else if (r === 'ring') {
        S.sayNow('ring', 6); S.say('ring2', 6);
        ctx.audio.sfx('glass', { n: 4, spread: 0.2, v: 0.05 });
        S.afterLines(() => {
          ctx.audio.stopMusic(3); S.sayNow('dead', 7);
          S.afterLines(finish, 0);
        }, 0);
      } else {
        if (r === 'box') { S.sayNow('stay1', 6); S.say('stay2', 6); }
        if (r === 'truth') { S.sayNow('ms', 9); ctx.audio.stopMusic(3); }
        if (r === 'ghost') { S.sayNow('box7', 9); ctx.audio.music('musicbox', { gain: 0.95, verb: 0.6, restart: true }); }
        S.afterLines(finish, 0);
      }
    }
    function vanish(ctx) {
      S.gone = S.t; ctx.audio.sfx('cloth'); ctx.audio.sfx('blowout', { delay: 0.4 });
      mask.visible = true; mask.position.set(-0.62, 1.72, -2.1); ph.userData.unmask();
      ctx.audio.stopMusic(2); S.later(2.5, () => ctx.audio.music('musicboxSlow', { gain: 0.8, verb: 0.5 }));
      S.later(3, () => {
        S.sayNow('gone', 6); S.say('end1', 8);
        S.afterLines(finish, 0);
      });
    }
    function finish(ctx) {
      S.ended = true;
      P.shot({ look: seatTop.clone().add(new THREE.Vector3(0, 0.2, 0)), fov: 30, speed: 0.8 });
      ctx.game.ending(S.end);
    }
    const qEnd = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + 0.3, 0.4, 0.2)), q0 = new THREE.Quaternion();
    S.update = (dt, ctx) => {
      const t = S.t, e = S.endT ? t - S.endT : -1;
      let phDis = 1 - smooth(1, 5, t), chDis = 1 - smooth(2, 6, t), raDis = 1 - smooth(3, 7, t);
      if (S.end === 'mask') {
        const toward = ease(smooth(0, 3, e)) * (1 - ease(smooth(5, 8, e)));
        chr.position.lerpVectors(chrHome, new THREE.Vector3(-0.15, 0, -1.85), toward);
        veilGlow.material.opacity = 0.35 * smooth(1.5, 3, e) * (1 - smooth(5, 7, e));
        chDis = smooth(7, 10, e); raDis = smooth(7, 10, e);
        if (S.gone) {
          const gn = t - S.gone; phDis = smooth(0, 3, gn);
          const f = ease(smooth(0.3, 2.2, gn)); mask.position.lerpVectors(new THREE.Vector3(-0.62, 1.72, -2.1), seatTop, f); mask.position.y += Math.sin(f * Math.PI) * 0.25;
          mask.quaternion.slerpQuaternions(q0, qEnd, f);
          spot.intensity = 20 * smooth(2, 4, gn); sb.material.uniforms.uK.value = 0.2 * smooth(2, 4, gn);
          lights.forEach((l, i) => (l.intensity = 6 * (1 - smooth(1 + i * 0.4, 3 + i * 0.4, gn) * 0.9)));
          fl.material.uniforms.uI.value = 6 * (1 - smooth(1, 5, gn) * 0.8);
        }
      }
      if (S.end === 'ring') {
        ring.visible = e > 2 && e < 30; const rp = new THREE.Vector3(0.5, 1.15, -1.6).lerp(new THREE.Vector3(-0.35, 1.05, -2.0), ease(smooth(2, 5, e)));
        ring.position.copy(rp); ring.rotation.set(t, t * 0.7, 0);
        chDis = smooth(9, 12, e); raDis = smooth(9, 12, e); phDis = smooth(14, 19, e);
        lights.forEach((l, i) => (l.intensity = 6 * (1 - smooth(12 + i * 0.6, 15 + i * 0.6, e))));
        fl.material.uniforms.uI.value = 6 * (1 - smooth(12, 18, e) * 0.9);
        if (e > 14) spot.intensity = 14 * smooth(14, 16, e);
      }
      if (S.end === 'truth' || S.end === 'ghost') { chDis = smooth(5, 9, e); raDis = smooth(5, 9, e); if (e > 7 && !S.ended) P.shot({ look: ph.position.clone().add(new THREE.Vector3(0, 1.6, 0)), fov: 34, speed: 1 }); }
      if (S.end === 'box') { chDis = smooth(6, 10, e); raDis = smooth(6, 10, e); if (e > 8 && !S.ended) P.shot({ look: ph.position.clone().add(new THREE.Vector3(0, 1.6, 0)), fov: 34, speed: 1 }); }
      ph.userData.dis(phDis); chr.userData.dis(chDis); raoul.userData.dis(raDis);
      if (!S.end) lights.forEach((l, i) => (l.intensity = 6 * (0.9 + 0.1 * Math.sin(t * 7 + i * 2))));
      P.update(dt, ctx.keys); S.tickKit(dt, ctx); tickZones(S, ctx);
      S.dof = { focus: 3, aper: 0.22 };
      org.userData.update(t, dt);
      tick(scene, t, dt);
      Object.assign(ctx.grade, { exposure: 1.15, sat: 0.9, vig: 0.75, grain: 0.05, old: 0, tint: [1.05, 0.88, 0.82], flash: [0, 0, 0], ca: 1, bloom: 0.8, bloomR: 0.6, bloomT: 0.85 });
    };
    return S;
  },
};
