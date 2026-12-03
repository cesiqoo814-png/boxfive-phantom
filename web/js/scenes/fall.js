import * as THREE from 'three';
import { dust, tick, damp, getEnv, smooth, ease, clamp, lerp, rnd, glow, smoke } from '../fx/core.js';
import { auditorium } from '../fx/auditorium.js';
import { stageSet } from './thinkofme.js';
import { explorer, item, floorPlane } from '../game/kit.js';

// End of Act One: the chandelier comes down.
export default {
  id: 'fall', act: 'ACT I', num: 'I · 6', mixDur: 2.2,
  build(ctx) {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x030202); scene.environment = getEnv(ctx.renderer);
    scene.fog = new THREE.FogExp2(0x050403, 0.012);
    const camera = new THREE.PerspectiveCamera(46, ctx.aspect, 0.05, 200);
    const A = auditorium(); scene.add(A.group); A.sheets.visible = false;
    const { ch, STAGE_Y } = stageSet(scene, A);
    const hang = new THREE.Vector3(0, 15.9, 12.4), land = new THREE.Vector3(0.4, STAGE_Y + 3.6, 0.6);
    const lights = [[-7, 7, 8], [7, 7, 8], [0, 9, 20], [-6, 4, 16], [6, 4, 16]].map(([x, y, z]) => { const l = new THREE.PointLight(0xffb878, 16, 26, 1.2); l.position.set(x, y, z); scene.add(l); return l; });
    const wash = new THREE.SpotLight(0xffc890, 60, 30, 0.7, 0.6, 1.2); wash.position.set(0, 13, 6); wash.target.position.set(0, 1, -4); scene.add(wash, wash.target);
    const hemi = new THREE.HemisphereLight(0x806040, 0x100804, 0.15); scene.add(hemi);
    // shards
    const N = 700, shardMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.6, 2.1) });
    const shards = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.035, 0), shardMat, N); shards.visible = false; scene.add(shards);
    const sp = [], sv = [], M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (let i = 0; i < N; i++) { sp.push(new THREE.Vector3()); sv.push(new THREE.Vector3()); }
    const puffs = []; for (let i = 0; i < 8; i++) { const p = smoke(6, 6, { color: 0x8a7a68, alpha: 0.0 }); p.position.copy(land).add(new THREE.Vector3(rnd(-3, 3), rnd(-2, 1), rnd(-1, 1))); p.lookAt(0, 3, 30); scene.add(p); puffs.push(p); }
    const embers = glow(0xff7a30, 9, 0); embers.position.copy(land).add(new THREE.Vector3(0, -2.5, 0)); scene.add(embers);
    const D = dust(2500, new THREE.Box3(new THREE.Vector3(-9, 0.5, -4), new THREE.Vector3(9, 15, 22)), { size: 40, base: 0.02 }); scene.add(D);
    const S = { scene, camera, hotspots: [], fell: -1 };
    const Pl = explorer(S, camera, { pos: [0, 0, 19], yaw: 0, eye: 1.62, speed: 3.2, limits: { pitch: [-0.85, Math.PI / 2 - 0.01] }, bounds: [{ rect: [-1.0, 3.2, 1.0, 19.5] }, { rect: [-8, 2.3, 8, 3.4] }, { rect: [-8.2, 2.3, -6.6, 19.8] }, { rect: [6.6, 2.3, 8.2, 19.8] }, { rect: [-8.2, 18.4, 8.2, 19.8] }] });
    floorPlane(S, 30, 30, 0, 12, 0);
    item(S, { id: 'gch', at: hang.clone().add(new THREE.Vector3(2.8, -2.2, 0)), hr: 1.2, reach: 99, card: 'garnierchandelier', when: () => S.fell < 0 });
    item(S, { id: 'acc', at: [-3.5, 4.5, 2], hr: 0.6, reach: 99, card: 'accident1896', when: () => S.fell > 0 && S.t - S.fell > 5 });
    item(S, { id: 'stg', at: [3.5, 3.5, 1], hr: 0.6, reach: 99, card: 'stagechandelier', when: () => S.fell > 0 && S.t - S.fell > 6 });
    S.enter = (ctx) => {
      ctx.audio.music('waltz', { gain: 0.35, verb: 0.6 }); ctx.audio.amb('crowd', { gain: 0.4 }); ch.group.position.copy(hang);
      S.say('l1', 5);
      S.later(2, (ctx) => {
        if (S.swayT) return;
        S.goal = S.goalItem.at;
        ctx.game.objective({ zh: '抬头看：点击那盏吊灯', en: 'Look up — click the chandelier' });
      });
    };
    S.goalItem = item(S, { id: 'chand', at: hang.clone().add(new THREE.Vector3(0, -2.6, 0)), hr: 2.2, reach: 99, walk: false, label: { zh: '吊灯', en: 'The chandelier' }, verb: { zh: '点击', en: 'Click' }, face: false, once: true, when: () => !S.swayT, use: (ctx) => sway(ctx) });
    S.goTo = () => { Pl.stop(); Pl.face(S.goalItem.at); };
    S.goTo();
    Pl.pitch = Pl.lookPitch;
    async function sway(ctx) {
      if (S.swayT) return; S.swayT = S.t; ctx.audio.sfx('rattle'); ctx.audio.sfx('rattle', { delay: 1 }); S.sayNow('sway', 4);
      const G = ctx.game;
      S.goal = null; G.objective(null);
      // if you stood with him on the roof, you see him up there — and can call his name
      if (G.flag('roofStay') && !S.called) {
        S.called = true; S.awaitingCallChoice = true;
        await new Promise((r) => setTimeout(r, 1600));
        const r = await G.choice({ title: { zh: '吊灯上方，那个熟悉的影子正在解开配重的绳子。', en: 'Above the chandelier, a familiar shadow is untying the counterweight.' }, options: [
          { id: 'call', label: { zh: '喊他的名字', en: 'Call his name' }, note: { zh: '“埃里克！”', en: '“Erik!”' } },
          { id: 'quiet', label: { zh: '不出声', en: 'Say nothing' }, note: { zh: '他不会听你的', en: 'He would not listen' } }] });
        S.awaitingCallChoice = false; G.flag('called', r);
        if (r === 'call') { G.flag('spared', true); G.rel('E', 1); S.sayNow('call', 5); }
      }
      ctx.game.objective({ zh: '它要掉下来了！跑到左边的侧过道', en: 'It is coming down! Run to the side aisle on the left' });
      S.goal = new THREE.Vector3(-7.4, 0, 18.8);
      // "Go" follows the aisles (never through the seats) and ends looking up at the chandelier
      S.goTo = () => {
        const p = Pl.pos, front = p.z < 10, zA = front ? 2.85 : 18.95, look = hang.clone().add(new THREE.Vector3(0, -2.5, 0));
        const toAisle = () => Pl.walkTo(new THREE.Vector3(-7.25, 0, zA), () => Pl.face(look, 1));
        if (Math.abs(p.x) <= 1.05 || Math.abs(p.z - zA) < 0.5) Pl.walkTo(new THREE.Vector3(Math.max(-0.6, Math.min(0.6, p.x)), 0, zA), toAisle); else toAisle();
        Pl.face(look, 1);
      };
      S.later(8, (ctx) => drop(ctx));
    }
    function drop(ctx) {
      if (S.fell > 0) return;
      S.fell = S.t; ctx.audio.stopMusic(0.4); ctx.audio.sfx('rattle'); ctx.audio.sfx('scream');
      ctx.audio.sfx('crash', { delay: 2.1 }); ctx.audio.amb(null); ctx.game.objective(null);
      const G = ctx.game;
      // sat in his seat on the first night? then it falls nearer to you
      S.goal = null; const zoneW = G.flag('box5') === 'stay' ? 6.4 : 5; const under = !G.flag('spared') && Math.abs(Pl.pos.x) < zoneW;
      G.flag('dodged', !under);
      if (under) { G.flag('hurt', true); if (G.quest('giry') === undefined) G.quest('giry', 0); }
      S.later(2.4, () => {
        S.sayNow(G.flag('spared') ? 'spared' : under ? 'hurt' : 'safe', 5);
        S.say('end', 5);
        S.afterLines((ctx) => ctx.next());
      });
    }
    const look = new THREE.Vector3();
    S.update = (dt, ctx) => {
      const t = S.t, P = ctx.pointer, u = S.fell > 0 ? t - S.fell : -1;
      if (S.awaitingCallChoice) S.swayT = S.t - 0.01;
      if (S.fell < 0 && S.swayT) { ch.group.rotation.z = Math.sin(t * 2.3) * 0.06 * smooth(S.swayT, S.swayT + 3, t); if (Pl.pos.x < -6.5 && S.once('reach')) S.later(0.6, drop); }
      let house = 1, lit = 1, flash = 0, shake = 0;
      if (u < 0) {
        const sw = smooth(4, 9, t);
        ch.group.position.copy(hang); ch.group.rotation.z = Math.sin(t * 1.3) * 0.03 * sw; ch.group.rotation.x = Math.sin(t * 0.9) * 0.02 * sw;
        lit = 1 - (sw > 0.3 && Math.random() < 0.06 * sw ? 0.6 : 0);
      } else {
        const f = clamp(u / 2.1), ff = f * f;
        ch.group.position.lerpVectors(hang, land, ff); ch.group.position.y += Math.sin(f * Math.PI) * 0.8;
        ch.group.rotation.z = 0.25 * ff + Math.sin(u * 8) * 0.04 * (1 - f); ch.group.rotation.x = -0.18 * ff;
        lit = u < 2.1 ? (Math.random() < 0.3 ? 0.2 : 1) : Math.max(0, 1 - (u - 2.1) * 3);
        house = u < 2.1 ? 1 - f * 0.4 : Math.max(0.0, 0.6 - (u - 2.1) * 1.5);
        if (u >= 2.1 && !shards.visible) {
          shards.visible = true;
          for (let i = 0; i < N; i++) { sp[i].copy(land).add(new THREE.Vector3(rnd(-2, 2), rnd(-4, -1), rnd(-2, 2))); sv[i].set(rnd(-1, 1), rnd(0.2, 1.2), rnd(-0.6, 1.4)).normalize().multiplyScalar(rnd(2, 11)); }
        }
        if (shards.visible) {
          for (let i = 0; i < N; i++) {
            sv[i].y -= 9.8 * dt; sp[i].addScaledVector(sv[i], dt);
            const fl = sp[i].z < 0.9 ? STAGE_Y : 0; if (sp[i].y < fl) { sp[i].y = fl; sv[i].multiplyScalar(0.35); sv[i].y = Math.abs(sv[i].y) * 0.4; }
            e.set(u * (3 + i % 5), u * (2 + i % 3), 0); q.setFromEuler(e); M.compose(sp[i], q, new THREE.Vector3(1, 1.6, 1)); shards.setMatrixAt(i, M);
          }
          shards.instanceMatrix.needsUpdate = true;
          shardMat.color.setRGB(3, 2.6, 2.1).multiplyScalar(Math.max(0.15, Math.exp(-(u - 2.1) * 0.8)));
        }
        const h = u - 2.1; flash = h > 0 ? Math.exp(-h * 3) * 0.8 : 0; shake = h > 0 ? Math.exp(-h * 2) * 0.25 : 0;
        puffs.forEach((p, i) => { p.material.uniforms.uA.value = h > 0 ? 0.35 * smooth(0, 1.5, h) * (1 - smooth(4, 10, h)) : 0; p.scale.setScalar(1 + Math.max(0, h) * 0.4); p.position.y += h > 0 ? dt * 0.3 : 0; });
        embers.material.opacity = h > 0 ? 0.5 * Math.exp(-h * 0.3) : 0;
      }
      ch.setLit(lit, t); A.setHouse(house); lights.forEach((l) => (l.intensity = 16 * house)); wash.intensity = 60 * house;
      // the classic shot: follow it down, hold on the crash, then hand the view back facing the stage
      // a fixed vantage halfway down the left aisle, raised above the seat backs, whatever route you ran:
      // the chandelier comes down over the stalls and smashes onto the stage in full view
      const VANT = new THREE.Vector3(-6.7, 2.75, 11.5);
      if (u >= 0 && u < 2.1) Pl.shot({ pos: VANT, look: ch.group.position.clone().add(new THREE.Vector3(0, -1.5, 0)), speed: 3.5, fov: 60 });
      else if (u >= 2.1 && u < 30) Pl.shot({ pos: VANT, look: land.clone().add(new THREE.Vector3(0, -1.0, 0)), speed: 2.5, fov: 56 });
      if (u > 30 && S.once('rel')) {
        if (Pl.pos.x < -6.4) Pl.pos.set(-7.0, 0, 11.5);
        Pl.face(land.clone().add(new THREE.Vector3(0, -1.0, 0)), 1); Pl.yaw = Pl.lookYaw; Pl.pitch = Pl.lookPitch; Pl.shot(null);
      }
      Pl.update(dt, ctx.keys); S.tickKit(dt, ctx);
      camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake;
      S.dof = { focus: 6, aper: 0.12 };
      tick(scene, t, dt);
      Object.assign(ctx.grade, { exposure: 1.0, sat: 1, vig: 0.6, grain: 0.05, old: 0, tint: [1, 0.95, 0.88], flash: [flash, flash * 0.85, flash * 0.7], ca: 1 + shake * 10, bloom: 0.8, bloomR: 0.6, bloomT: 0.85 });
    };
    return S;
  },
};
