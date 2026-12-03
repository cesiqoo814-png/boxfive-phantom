import * as THREE from 'three';
import { dust, flames, candleBodies, glow, tick, damp, getEnv, smooth, ease, clamp, lerp, gold, smoke, rnd } from '../fx/core.js';
import { organ, halfMask } from '../fx/props.js';
import { stone } from '../fx/surfaces.js';
import { actor, loadGLB } from '../fx/actor.js';
import { explorer, item, floorPlane, zone, tickZones } from '../game/kit.js';
import { candelabrum } from './lake.js';
import { TOUCH } from '../platform.js';

// The lair. Play the organ; then do what Christine does — take the mask.
export function lairSet(scene, o = {}) {
  const st = stone().clone(); st.needsUpdate = true; st.repeat.set(4, 2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ color: 0x0c0907, roughness: 0.32, metalness: 0.2 })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 14, 32, 1, true, Math.PI * 0.6, Math.PI * 0.8), new THREE.MeshStandardMaterial({ map: st, roughness: 0.95, color: 0x6a5a50, side: THREE.BackSide })); wall.position.set(0, 7, 2); wall.rotation.y = Math.PI; scene.add(wall);
  const org = organ(); org.position.set(0.6, 0, -6.2); scene.add(org);
  // candles: candelabra + clusters on the floor and ledges
  const C = candelabrum(), tips = [];
  [[-3.6, -2.6], [3.4, -2.2], [-5, -4.6], [5.2, -4.2], [-2.2, -5.6], [3.6, -6.2]].forEach(([x, z]) => { const m = C.mesh.clone(); m.position.set(x, 1.6, z); m.scale.setScalar(1.15); scene.add(m); for (const tp of C.tips) tips.push({ x: x + tp[0] * 1.15, y: 1.6 + tp[1] * 1.15 + 0.08, z: z + tp[2] * 1.15, s: 1 }); });
  const loose = [];
  for (let i = 0; i < 90; i++) { const a = rnd(-2.4, 2.4), r = rnd(3, 8); const x = Math.sin(a) * r, z = -Math.cos(a) * r * 0.8 - 1; if (Math.abs(x) < 1.5 && z > -3) continue; const h = rnd(0.12, 0.6); loose.push({ x, y: h, z, h, s: rnd(1, 1.8) }); }
  scene.add(candleBodies(loose, { r: 0.02, glow: 1.2 }));
  const all = tips.concat(loose.map((p) => ({ x: p.x, y: p.y + 0.01, z: p.z, s: 1 })));
  const fl = flames(all, { size: 0.032, intensity: 6 }); scene.add(fl);
  const lights = [[-3.4, 2.3, -2.4], [3.4, 2.3, -2.2], [0, 1.2, -4], [-4, 0.8, -6], [4.5, 0.8, -5]].map(([x, y, z]) => { const l = new THREE.PointLight(0xff9a4a, 6, 12, 1.5); l.position.set(x, y, z); scene.add(l); return l; });
  for (let i = 0; i < 5; i++) { const g = smoke(4, 9, { color: 0xc8a080, alpha: 0.07, additive: true, speed: 0.02 }); g.position.set(-6 + i * 3, 4.5, -7.5 + Math.abs(i - 2) * 0.8); scene.add(g); }
  const D = dust(1400, new THREE.Box3(new THREE.Vector3(-6, 0.2, -8), new THREE.Vector3(6, 6, 3)), { size: 22, base: 0.05 }); scene.add(D);
  return { org, fl, lights, floor };
}

const KEYS = 'asdfghjkl;\'', KEYS2 = 'qwertyuiop[';
const SCALE = [50, 52, 53, 55, 57, 58, 60, 62, 64, 65, 67];
const PROG = [[38, 50, 53, 57, 62], [34, 46, 50, 53, 58], [31, 43, 50, 55, 58], [33, 45, 52, 57, 61]];

export default {
  id: 'lair', act: 'ACT I', num: 'I · 4', mixDur: 2.8,
  build(ctx) {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x020101); scene.environment = getEnv(ctx.renderer);
    scene.fog = new THREE.FogExp2(0x050302, 0.05);
    const camera = new THREE.PerspectiveCamera(44, ctx.aspect, 0.05, 80);
    const S = { scene, camera, hotspots: [] };
    const roam = ctx.visit?.mode === 'roam', G = ctx.game;
    const { org, fl, lights } = lairSet(scene);
    const P = explorer(S, camera, { pos: [0.3, 0, 5.5], yaw: 0, eye: 1.62, speed: 2.0, bounds: [{ rect: [-4.2, -4.6, 4.4, 6.5] }] });
    floorPlane(S, 30, 30, 0, 0, 0);
    // the Phantom at his organ; Christine; the mannequin in a wedding dress
    const ph = actor('phantom_organ', { dis: 1, rim: 0x3a2410 }); ph.position.set(0.4, 0, -4.15); ph.rotation.y = Math.PI; scene.add(ph);
    const chr = actor('christine_robe_reach', { dis: 1, rim: 0x201810 }); chr.position.set(2.1, 0, -1.6); chr.rotation.y = -2.2; scene.add(chr);
    if (roam) { ph.visible = false; chr.visible = false; }
    const man = actor('christine_veil_clasp', { dis: 0, tone: 'wax' }); man.position.set(-3.1, 0, -2.6); man.rotation.y = 0.9; scene.add(man);
    const score = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.01, 0.3), new THREE.MeshStandardMaterial({ color: 0xd8c8a0, roughness: 0.9 })); score.position.set(0.6, 1.42, -4.95); score.rotation.x = -0.25 - Math.PI / 2 + Math.PI / 2; scene.add(score);
    const key = new THREE.SpotLight(0xffd0a0, 22, 9, 0.45, 0.6, 1.5); key.position.set(2.2, 3.4, -1.2); key.target.position.set(0.4, 1.4, -4.1); scene.add(key, key.target);
    const red = new THREE.PointLight(0xff2010, 0, 12, 1.4); red.position.set(-1, 2.5, -2.5); scene.add(red);
    // the real mask, which can be taken
    const mask = new THREE.Group(); scene.add(mask); mask.visible = false;
    loadGLB('assets/chars/mask.glb').then((g) => { const m = g.scene.clone(true); m.traverse((c) => { if (c.isMesh) c.material = new THREE.MeshPhysicalMaterial({ color: 0xf2ede4, roughness: 0.25, clearcoat: 0.8, side: THREE.DoubleSide }); }); mask.add(m); });
    const held = new Map(); let notes = 0;
    const play = (ctx, m, dur) => { notes++; const v = ctx.audio.organ(m, ctx.audio.now, dur ?? 30, 0.22, ctx.audio.sfxBus, { verb: 1.1 }); ctx.audio.organ(m - 12, ctx.audio.now, dur ?? 30, 0.14, ctx.audio.sfxBus, { verb: 1.1 }); const k = Math.round(((m - 38) / 30) * org.userData.n); org.userData.pulse(k, 1); org.userData.pulse(k + 1, 0.7); return v; };
    item(S, { id: 'organ', at: [-0.9, 1.25, -4.4], hr: 0.6, reach: 2.2, label: { zh: '管风琴', en: 'The organ' }, verb: { zh: '坐下来弹', en: 'Sit and play' }, use: (ctx) => sit(ctx) });
    item(S, { id: 'score', at: [0.6, 1.5, -4.95], hr: 0.25, reach: 2.6, letter: 'l5', once: true, when: () => !roam || !G.s.letters.includes('l5'), label: { zh: '琴上的乐谱', en: 'The score on the organ' } });
    if (roam) {
      // a mirror under a cloth; and, with all three pages, the music-box tune on the organ
      const mir = new THREE.Group(); mir.position.set(3.4, 0, -3.6); mir.rotation.y = -0.9; scene.add(mir);
      const glassM = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.8), new THREE.MeshStandardMaterial({ color: 0x9aa0a8, metalness: 1, roughness: 0.08 })); glassM.position.y = 1.1; mir.add(glassM);
      const frameM = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.94, 0.05), gold({ rough: 0.4 })); frameM.position.set(0, 1.1, -0.03); mir.add(frameM);
      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 2.05, 8, 12), new THREE.MeshStandardMaterial({ color: 0x3a1010, roughness: 0.95, side: THREE.DoubleSide })); cloth.position.set(0, 1.1, 0.04); mir.add(cloth);
      { const p = cloth.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 9 + p.getY(i) * 2) * 0.025); cloth.geometry.computeVertexNormals(); }
      item(S, { id: 'mirror', at: [3.4, 1.3, -3.6], hr: 0.5, reach: 2.4, label: { zh: '盖着布的镜子', en: 'A mirror under a cloth' }, verb: { zh: '掀开', en: 'Uncover it' }, once: true, use: (ctx) => { S.tween(1.6, (k) => { cloth.position.y = 1.1 - k * 1.05; cloth.rotation.x = k * 1.2; cloth.material.opacity = 1; }); S.later(1.4, () => S.sayNow('mirror', 6)); ctx.audio.sfx('cloth'); } });
      item(S, { id: 'tune', at: [-0.9, 1.75, -4.6], hr: 0.4, reach: 2.4, quest: true, label: { zh: '三页乐谱', en: 'Three pages of music' }, verb: { zh: '在管风琴上弹出来', en: 'Play them on the organ' }, once: true, when: () => G.pages() >= 3 && G.quest('score') !== 'done',
        use: (ctx) => { S.sayNow('tune', 6); ctx.audio.music('musicbox', { gain: 0.9, verb: 0.6, restart: true }); for (let i = 0; i < 6; i++) S.later(i * 1.2, () => { const c = PROG[i % 4]; for (const m of c) play(ctx, m, 1.6); });
          S.later(9, () => { S.sayNow('tuneDone', 8); G.quest('score', 'done'); G.rel('E', 1); }); } });
    }
    item(S, { id: 'donjuan', at: [1.3, 1.6, -5.0], hr: 0.25, reach: 2.6, card: 'donjuan', gs: 0.14 });
    item(S, { id: 'mannequin', at: [-3.1, 1.3, -2.6], hr: 0.6, reach: 2.6, card: 'mannequin' });
    item(S, { id: 'costume', at: [0.9, 1.0, -3.9], hr: 0.5, reach: 3, card: 'phcostume' });
    item(S, { id: 'mask', at: [0.38, 1.72, -3.95], hr: 0.22, reach: 2.4, card: 'mask', when: () => !S.unmasked });
    // touch screens: on-screen organ keys
    const tk = document.getElementById('tkeys');
    if (TOUCH && tk) {
      tk.innerHTML = '';
      KEYS.slice(0, 9).split('').forEach((k, i) => { const b = document.createElement('button'); b.textContent = 'CDEFGABCD'[i];
        b.addEventListener('pointerdown', (e) => { e.stopPropagation(); b.classList.add('on'); S.onKey?.(ctx, { key: k, repeat: false }); });
        const up = (e) => { e.stopPropagation(); b.classList.remove('on'); S.onKeyUp?.(ctx, { key: k }); };
        b.addEventListener('pointerup', up); b.addEventListener('pointerleave', up); tk.appendChild(b); });
    }
    S.exit = () => document.body.classList.remove('organ');
    const sit = (ctx) => {
      document.body.classList.add('organ');
      S.seated = true; S.captureKeys = true; P.locked = true; ctx.keys.clear(); S.seatedStand = stand;
      P.shot({ pos: [-0.9, 1.45, -3.35], look: [-0.9, 1.6, -6.2], speed: 2.2, fov: 50 });
      ctx.game.objective(TOUCH ? { zh: '点下方琴键弹奏 · 点“返回”起身', en: 'Tap the keys below · Back to stand' } : { zh: '按键盘 A–L / Q–P 弹奏 · Esc 或点击别处起身', en: 'Play with A–L and Q–P · Esc or click to stand' });
    };
    const stand = (ctx) => { document.body.classList.remove('organ'); S.seatedStand = null; S.seated = false; S.captureKeys = false; P.locked = false; P.shot(null); ctx.game.objective(S.unmaskAsked || roam ? null : OBJ.look); };
    S.onKey = (ctx, e) => {
      if (!S.seated || e.repeat) return; const k = e.key.toLowerCase(); let i = KEYS.indexOf(k), m = null;
      if (i >= 0) m = SCALE[i]; else { i = KEYS2.indexOf(k); if (i >= 0) m = SCALE[i] + 12; }
      if (m == null || held.has(k)) return; ctx.audio.unlock(); held.set(k, play(ctx, m));
    };
    S.onKeyUp = (ctx, e) => { const k = e.key.toLowerCase(); const v = held.get(k); if (v) { v.release(ctx.audio.now); held.delete(k); } };
    S.onUp = (ctx, e, click) => {
      if (!click) return false;
      if (S.seated) { const h = ctx.pick(camera, [org]); if (h) { const c = PROG[(S.chord = ((S.chord ?? -1) + 1) % 4)]; for (const m of c) play(ctx, m, 2.2); return true; } stand(ctx); return true; }
      return false;
    };
    // walking up to him brings the question
    if (!roam) zone(S, [0.4, 0, -3.3], 1.5, (ctx) => ask(ctx));
    async function ask(ctx) {
      if (S.unmaskAsked) return; S.unmaskAsked = true; S.goal = null; ctx.game.objective(null); if (S.seated) stand(ctx);
      P.locked = true; P.shot({ look: [0.38, 1.7, -4.0], speed: 1.6, fov: 34 });
      S.sayNow('warn', 6); await new Promise((r) => setTimeout(r, 2600));
      const r = await ctx.game.choice({ title: { zh: '他背对着你，沉浸在音乐里。面具就在眼前。', en: 'His back is to you, lost in the music. The mask is within reach.' }, options: [
        { id: 'take', label: { zh: '摘下他的面具', en: 'Take off his mask' }, note: { zh: '你想知道', en: 'You need to know' } },
        { id: 'leave', label: { zh: '不碰它', en: 'Leave it' }, note: { zh: '让他弹完', en: 'Let him finish playing' } }] });
      ctx.game.flag('unmask', r); ctx.game.rel('E', r === 'leave' ? 1 : -2);
      if (r === 'take') unmask(ctx); else spare(ctx);
    }
    const fly = { v: new THREE.Vector3(), r: new THREE.Vector3() };
    function unmask(ctx) {
      S.unmasked = S.t;
      ph.userData.unmask();
      mask.visible = true; mask.position.set(0.37, 1.72, -4.25); mask.rotation.set(0, Math.PI, 0);
      fly.v.set(1.2, 1.6, 1.8); fly.r.set(4, 3, 2);
      ctx.audio.stopMusic(0.5); ctx.audio.sfx('scream'); ctx.audio.music('tutti', { gain: 0.9, verb: 0.4, loop: false, xfade: 0.3 }); ctx.audio.sfx('heart', { delay: 0.3 });
      S.sayNow('face', 7); S.say('after', 5); S.afterLines((ctx) => ctx.next(), 1.2);
      S.later(4, () => { ph.userData.target = 1; });
    }
    function spare(ctx) {
      S.spared = S.t; P.shot(null); P.locked = false;
      S.sayNow('spare', 7); S.say('spare2', 6); S.say('pass', 7);
      ctx.audio.music('toccata', { gain: 0.7, verb: 0.5, restart: true, offset: 0 });
      ctx.game.flag('passage', true);
      S.afterLines((ctx) => ctx.next(), 1.2);
    }
    S.enter = (ctx) => {
      ctx.audio.music('drone', { gain: 0.7 }); ctx.audio.amb('candles');
      if (roam) { S.say('r1', 6); S.later(3, (ctx) => ctx.game.objective({ zh: '他不在。四处看看 · 想去别处就打开地图', en: 'He is out. Look around — open the map to go elsewhere' })); return; }
      S.say('l1', 6.5);
      S.later(3, (ctx) => { ctx.game.objective(OBJ.look); S.goal = new THREE.Vector3(0.4, 0, -2.9); });
    };
    S.update = (dt, ctx) => {
      const t = S.t, u = S.unmasked ? t - S.unmasked : -1;
      ph.userData.dis(ph.userData.target ? smooth(0, 3, t - S.unmasked - 4) : 1 - smooth(0.5, 4, t)); chr.userData.dis(1 - smooth(2, 6, t));
      if (u >= 0) {
        if (mask.position.y > 0.05) { fly.v.y -= 9.8 * dt; mask.position.addScaledVector(fly.v, dt); mask.rotation.x += fly.r.x * dt; mask.rotation.y += fly.r.y * dt; }
        else mask.position.y = 0.03;
        red.intensity = 20 * Math.exp(-u * 0.6) + 2;
      }
      if (S.spared) org.userData.pulse(Math.floor(Math.random() * org.userData.n), 0.5);
      P.update(dt, ctx.keys); S.tickKit(dt, ctx); if (!S.seated) tickZones(S, ctx);
      S.dof = { focus: 3.5, aper: 0.2 };
      fl.material.uniforms.uWind.value = u >= 0 ? Math.exp(-u) * 2 : Math.sin(t * 0.5) * 0.15;
      lights.forEach((l, i) => (l.intensity = 6 * (0.9 + 0.1 * Math.sin(t * 7 + i * 2))));
      org.userData.update(t, dt);
      tick(scene, t, dt);
      const fla = u >= 0 ? Math.exp(-u * 2.2) * 0.5 : 0;
      Object.assign(ctx.grade, { exposure: 1.15, sat: u >= 0 ? 0.8 : 0.95, vig: 0.72, grain: 0.05, old: 0, tint: u >= 0 ? [1.05, 0.86, 0.8] : [1, 0.92, 0.84], flash: [fla, fla * 0.1, fla * 0.05], ca: 1 + (u >= 0 ? Math.exp(-u) * 4 : 0), bloom: 0.8, bloomR: 0.6, bloomT: 0.85 });
    };
    return S;
  },
};
const OBJ = { look: { zh: '看看他的巢穴 · 走到他身边', en: 'Look around his lair — then go to him' } };
