import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dust, beam, glow, tick, getEnv, smooth, ease, lerp, clamp, gold, finishBuild } from '../fx/core.js';
import { prepareAuditorium, velvet } from '../fx/auditorium.js';
import { chandelier } from '../fx/chandelier.js';
import { loadGLB } from '../fx/actor.js';
import { musicBox } from '../fx/props.js';
import { lotTag, textPlane } from '../fx/tags.js';
import { ghostLight } from './gate.js';
import { explorer, item, floorPlane, zone, tickZones } from '../game/kit.js';

// 1911. The shuttered opera house sells its past. Walk the stalls, climb onto the stage, inspect the lots,
// wind the music box, light the chandelier — then find your way to Box Five.
function poster() {
  const c = document.createElement('canvas'); c.width = 600; c.height = 900; const g = c.getContext('2d');
  g.fillStyle = '#c9b48a'; g.fillRect(0, 0, 600, 900);
  g.fillStyle = '#7a1a10'; g.fillRect(30, 30, 540, 840); g.fillStyle = '#d8c79e'; g.fillRect(44, 44, 512, 812);
  g.fillStyle = '#3a2410'; g.textAlign = 'center';
  g.font = '600 34px Cinzel, serif'; g.fillText('OPÉRA', 300, 120);
  g.font = '700 86px Cinzel, serif'; g.fillText('HANNIBAL', 300, 230);
  g.font = 'italic 34px Cormorant, serif'; g.fillText('grand opéra en cinq actes', 300, 285);
  g.fillStyle = '#5a3a1e'; g.beginPath(); g.ellipse(300, 520, 150, 95, 0, 0, 7); g.fill();
  g.beginPath(); g.ellipse(180, 470, 70, 60, 0, 0, 7); g.fill();
  g.fillRect(200, 560, 40, 130); g.fillRect(270, 580, 40, 115); g.fillRect(350, 580, 40, 115); g.fillRect(410, 560, 40, 130);
  g.beginPath(); g.moveTo(120, 470); g.quadraticCurveTo(70, 600, 110, 660); g.lineWidth = 26; g.strokeStyle = '#5a3a1e'; g.stroke();
  g.fillStyle = '#3a2410'; g.font = '600 30px Cinzel, serif'; g.fillText('LA CARLOTTA', 300, 770);
  g.font = 'italic 28px Cormorant, serif'; g.fillText('Théâtre de l’Opéra · Paris', 300, 815);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }));
}
function skull() {
  const bone = new THREE.MeshStandardMaterial({ color: 0xcfc2a2, roughness: 0.7 }), dark = new THREE.MeshBasicMaterial({ color: 0x050403 });
  const G = new THREE.Group();
  const cr = new THREE.Mesh(new THREE.SphereGeometry(0.075, 18, 14), bone); cr.scale.set(1, 0.95, 1.15); G.add(cr);
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), bone); jaw.scale.set(1, 0.7, 1); jaw.position.set(0, -0.06, 0.04); G.add(jaw);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), dark); e.position.set(s * 0.028, -0.005, 0.075); G.add(e); }
  return G;
}
function wheelchair() {
  const G = new THREE.Group(), w = new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: 0.6 }), m = gold({ color: 0x6a5a40, rough: 0.5 });
  for (const s of [-1, 1]) { const wh = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.018, 8, 32), m); wh.rotation.y = Math.PI / 2; wh.position.set(s * 0.3, 0.32, 0); G.add(wh); }
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.45), w); seat.position.y = 0.5; G.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.05), w); back.position.set(0, 0.82, -0.22); G.add(back);
  const rug = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.04, 0.6), velvet(0x3a2a20)); rug.position.set(0, 0.54, 0.05); rug.rotation.x = 0.3; G.add(rug);
  return G;
}
const T_OBJ = {
  musicbox: { zh: '给舞台上的 665 号猴子音乐盒上弦', en: 'Wind Lot 665, the monkey music box on stage' },
  box: { zh: '去五号包厢：走到池座左侧那扇发光的门', en: 'Go to Box Five — the glowing door at the left of the stalls' },
  light: { zh: '走上舞台，点亮 666 号吊灯', en: 'Climb onto the stage and light Lot 666, the chandelier' },
};

export default {
  id: 'prologue', act: 'PROLOGUE', num: '0', mixDur: 3.0,
  build(ctx) { return finishBuild(this.prepare(ctx)); },
  *prepare(ctx) {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x020202); scene.environment = getEnv(ctx.renderer);
    scene.fog = new THREE.FogExp2(0x040302, 0.03);
    const camera = new THREE.PerspectiveCamera(48, ctx.aspect, 0.05, 200);
    const S = { scene, camera, hotspots: [], phase: 'explore' };
    const STAGE_Y = 1.1;
    const P = explorer(S, camera, {
      pos: [0, 0, 16.5], yaw: 0, eye: 1.62, speed: 2.6,
      bounds: [{ rect: [-1.0, 3.2, 1.0, 19.5] }, { rect: [-10.6, 2.3, 8, 3.4] }, { rect: [-1.0, 1.0, 1.0, 3.3] }, { rect: [-7.4, -7.5, 7.4, 1.4] }],
      floorY: (x, z) => (z < 1.0 ? STAGE_Y : z < 2.3 && Math.abs(x) < 1.0 ? STAGE_Y * smooth(2.3, 1.0, z) : 0),
    });
    floorPlane(S, 30, 30, 0, 12, 0); floorPlane(S, 17, 9, 0, -3, STAGE_Y);
    const A = yield* prepareAuditorium(); scene.add(A.group); A.setHouse(0);
    yield;
    const stepMat = new THREE.MeshStandardMaterial({ color: 0x22150d, roughness: 0.7 });
    for (let i = 0; i < 5; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(2, STAGE_Y * (i + 1) / 5, 0.26), stepMat); st.position.set(0, STAGE_Y * (i + 1) / 10, 2.2 - i * 0.26); scene.add(st); }
    const gl = ghostLight(); gl.position.set(-4.2, STAGE_Y, -2.4); scene.add(gl);
    const tableAt = (x, z) => { const t = new THREE.Group(); t.position.set(x, STAGE_Y, z); const cloth = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.5, 0.78, 40, 1, true), velvet(0x070404, { side: THREE.DoubleSide, sheen: 0x3a2a24 })); cloth.position.y = 0.39; t.add(cloth); const top = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.03, 40), cloth.material); top.position.y = 0.78; t.add(top); scene.add(t); return t; };
    const t665 = tableAt(1.4, -0.6), t664 = tableAt(-1.5, -1.0);
    yield;
    const box = musicBox(); box.position.y = 0.795; box.rotation.y = -0.35; box.scale.setScalar(1.15); t665.add(box);
    const tag665 = lotTag(665); tag665.position.set(0.23, 0.92, 0.1); tag665.rotation.set(0, -0.3, -0.5); t665.add(tag665);
    yield;
    for (let i = 0; i < 3; i++) { const sk = skull(); sk.position.set(-0.16 + i * 0.16, 0.86, (i % 2) * 0.05); sk.rotation.y = 0.3 - i * 0.3; t664.add(sk); }
    const pistol = new THREE.Group(); const wood = new THREE.MeshStandardMaterial({ color: 0x4a2c14, roughness: 0.6 });
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.22, 10), wood); barrel.rotation.z = Math.PI / 2; barrel.position.x = 0.08; pistol.add(barrel);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.1, 0.03), wood); grip.position.set(-0.03, -0.04, 0); grip.rotation.z = 0.4; pistol.add(grip);
    pistol.position.set(0.05, 0.81, 0.18); pistol.rotation.y = 0.6; t664.add(pistol);
    const tag664 = lotTag(664); tag664.position.set(0.25, 0.9, 0.12); tag664.rotation.set(0, -0.4, -0.4); t664.add(tag664);
    yield;
    const easel = new THREE.Group(); easel.position.set(-3.3, STAGE_Y, -2.2); easel.rotation.y = 0.45; scene.add(easel);
    for (const s of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.9, 0.04), wood); leg.position.set(s * 0.32, 0.95, 0); leg.rotation.z = s * 0.08; easel.add(leg); }
    const pst = poster(); pst.position.set(0, 1.35, 0.04); pst.rotation.x = -0.08; easel.add(pst);
    const tag663 = lotTag(663); tag663.position.set(0.42, 0.7, 0.05); easel.add(tag663);
    const wc = wheelchair(); wc.position.set(2.6, STAGE_Y, 0.2); wc.rotation.y = -0.6; scene.add(wc);
    const chairParts = []; const bx = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
    chairParts.push(bx(0.42, 0.03, 0.4, 0, 0.46, 0)); for (const [x, z] of [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]]) chairParts.push(bx(0.025, 0.46, 0.025, x, 0.23, z));
    for (const x of [-0.19, 0.19]) chairParts.push(bx(0.025, 0.5, 0.025, x, 0.72, -0.19)); chairParts.push(bx(0.42, 0.06, 0.02, 0, 0.95, -0.19), bx(0.42, 0.03, 0.02, 0, 0.75, -0.19));
    const chairGeo = mergeGeometries(chairParts);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) { const ch = new THREE.Mesh(chairGeo, wood); ch.position.set(-2.6 + c * 0.75 + r * 0.3, STAGE_Y, -3.4 - r * 1.0); ch.rotation.y = (Math.random() - 0.5) * 0.3; scene.add(ch); }
    const catalogue = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.3), new THREE.MeshStandardMaterial({ color: 0xc8b48a, roughness: 0.9 })); catalogue.position.set(-0.75, 0.47, 7.0); catalogue.rotation.y = 0.3; scene.add(catalogue);
    yield;
    const CH = chandelier({ lit: 0 }); scene.add(CH.group);
    const restPos = new THREE.Vector3(0.2, STAGE_Y + 4.25, -5.2), hangPos = new THREE.Vector3(0, 15.9, 12.4);
    CH.group.position.copy(restPos); CH.group.scale.setScalar(0.92);
    const sheet = new THREE.Group(); CH.group.add(sheet); const sheetMat = new THREE.MeshStandardMaterial({ color: 0x8a857c, roughness: 0.95, side: THREE.DoubleSide, transparent: true });
    loadGLB('assets/chars/dustsheet.glb').then((g) => { const o = g.scene.clone(true); o.traverse((c) => { if (c.isMesh) c.material = sheetMat; }); sheet.add(o); });
    const tag666 = lotTag(666, { w: 0.34 }); tag666.position.set(1.9, -3.2, 1.4); tag666.rotation.set(0, -0.2, -0.3); CH.group.add(tag666);
    yield;
    const door = new THREE.Group(); door.position.set(-10.3, 0, 2.85); door.rotation.y = Math.PI / 2; scene.add(door);
    const dframe = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.5, 0.12), gold({ rough: 0.4 })); dframe.position.y = 1.25; door.add(dframe);
    const dpanel = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.3, 0.14), velvet(0x3a0608)); dpanel.position.y = 1.2; door.add(dpanel);
    const plate = textPlane([['LOGES', '600 120px Cinzel, serif', '#e8c88a', 0.5]], { w: 0.6, bg: '#1a0c08' }); plate.position.set(0, 2.62, 0.08); door.add(plate);
    const dglow = glow(0xffc070, 2.4, 0); dglow.position.set(0, 1.3, 0.3); door.add(dglow);
    const hemi = new THREE.HemisphereLight(0x2a3444, 0x060504, 0.07); scene.add(hemi);
    const work = new THREE.SpotLight(0xfff1dc, 90, 22, 0.42, 0.65, 1.4); work.position.set(0.2, 9.5, 2.2); work.target.position.set(0, STAGE_Y, -1.0); scene.add(work, work.target);
    const workBeam = beam({ h: 9, r0: 0.12, r1: 3.6, k: 0.14, color: 0xfff0d8 }); workBeam.userData.aim(work.position, work.target.position); scene.add(workBeam);
    const back = new THREE.SpotLight(0xa8b8d0, 40, 30, 0.5, 0.8, 1.4); back.position.set(-3, 12, -9); back.target.position.copy(restPos).add(new THREE.Vector3(0, -2, 0)); scene.add(back, back.target);
    const aisle = new THREE.PointLight(0x8090a8, 4, 14, 1.4); aisle.position.set(0, 3, 12); scene.add(aisle);
    const houseLights = [[-7, 7, 8], [7, 7, 8], [0, 9, 20], [-6, 4, 16], [6, 4, 16]].map(([x, y, z]) => { const l = new THREE.PointLight(0xffb878, 0, 26, 1.2); l.position.set(x, y, z); scene.add(l); return l; });
    const stageWash = new THREE.SpotLight(0xffc890, 0, 30, 0.7, 0.6, 1.2); stageWash.position.set(0, 13, 6); stageWash.target.position.set(0, 1, -4); scene.add(stageWash, stageWash.target);
    const D = dust(5000, new THREE.Box3(new THREE.Vector3(-10, 0, -9), new THREE.Vector3(10, 16, 22)), { size: 55, base: 0.025, wind: [0.01, 0.02, 0.0] });
    const du = D.material.uniforms; du.uConeA.value[0].copy(work.position); du.uConeD.value[0].subVectors(work.target.position, work.position).normalize(); du.uConeK.value.set(2.2, 0, 0); du.uConeC.value.set(Math.cos(0.42), 1, 1);
    scene.add(D);

    // ---------- interactables ----------
    scene.updateMatrixWorld(true);
    const W = (o, v) => o.localToWorld(new THREE.Vector3(...v));
    item(S, { id: 'catalogue', at: catalogue.position.clone().add(new THREE.Vector3(0, 0.1, 0)), letter: 'l1', label: { zh: '拍卖目录', en: 'Auction catalogue' }, once: true, reach: 2.4 });
    item(S, { id: 'ghost', at: W(gl, [0, 1.9, 0]), card: 'ghostlight', reach: 3 });
    item(S, { id: 'lot663', at: W(easel, [0, 1.4, 0.1]), card: 'lot663', reach: 3 });
    item(S, { id: 'lot664', at: W(t664, [0, 0.95, 0]), card: 'lot664', reach: 2.6 });
    item(S, { id: 'wheel', at: W(wc, [0, 0.9, 0]), card: 'oldraoul', reach: 2.6 });
    const boxItem = item(S, { id: 'lot665', at: W(t665, [0, 1.15, 0]), label: { zh: '665 号：猴子音乐盒', en: 'Lot 665: the monkey music box' }, verb: { zh: '给它上弦', en: 'Wind it' }, reach: 2.4, use: (ctx) => playBox(ctx) });
    item(S, { id: 'lot665c', at: W(t665, [0.35, 0.95, 0.25]), card: 'musicbox', reach: 2.6, gs: 0.14, when: () => !!ctx.game.flag('auction') });
    item(S, { id: 'lot666', at: restPos.clone().add(new THREE.Vector3(0, -2.6, 2.4)), hr: 1.2, label: { zh: '666 号：盖着布的吊灯', en: 'Lot 666: the shrouded chandelier' }, verb: { zh: '点亮它', en: 'Light it' }, reach: 4.5, once: true, when: () => S.phase === 'explore' && !!ctx.game.flag('auction'), use: (ctx) => restore(ctx) });
    item(S, { id: 'door', at: W(door, [0, 1.3, 0.2]), hr: 1.1, walk: false, label: { zh: '通往包厢的门', en: 'Door to the boxes' }, verb: { zh: '去五号包厢', en: 'Go to Box Five' }, reach: 2.2, once: true, when: () => S.phase === 'restored', use: (ctx) => { ctx.audio.sfx('cloth'); ctx.next(); } });
    item(S, { id: 'ch2', at: hangPos.clone().add(new THREE.Vector3(2.6, -2.4, 0)), hr: 1.4, card: 'lot666', reach: 40, when: () => S.phase === 'restored' });

    function playBox(ctx) {
      ctx.audio.sfx('wind_up'); box.userData.playing = true;
      ctx.audio.music('musicbox', {
        gain: 0.9, verb: 0.35, restart: true,
        onBeat: () => { box.userData.crash(); ctx.audio.sfx('cymbal'); },
      });
      S.sayNow('boxplays', 6);
      if (!S.asked) {
        S.asked = true;
        ctx.game.objective(null); S.goal = null;
        S.later(5.5, async (ctx) => {
          const r = await ctx.game.choice({ title: { zh: '“665 号，起拍三十法郎。”', en: '“Lot 665. Thirty francs to start.”' }, sub: { zh: '轮椅上的老先生正要举牌。', en: 'The old man in the wheelchair is raising his paddle.' },
            options: [{ id: 'bid', label: { zh: '举牌出价', en: 'Raise your paddle' }, note: { zh: '把它带走', en: 'Take it home' } }, { id: 'let', label: { zh: '让给他', en: 'Let him have it' }, note: { zh: '它本来就该是他的', en: 'It was always his' } }] });
          ctx.game.flag('auction', r); if (r === 'bid') ctx.game.give('musicbox'); else ctx.game.flag('oldRaoul', true); S.sayNow(r === 'bid' ? 'bought' : 'letgo', 6);
          ctx.game.objective(T_OBJ.light); S.goal = new THREE.Vector3(0.2, 0, -1.6);
        });
      }
    }
    function restore(ctx) {
      if (S.phase !== 'explore') return;
      S.phase = 'restore'; S.restoreT = S.t; P.locked = true;
      ctx.audio.music('toccata', { gain: 1, verb: 0.3, restart: true, xfade: 0.5, fadeIn: 0.08 }); ctx.audio.sfx('glass', { n: 30, spread: 2 });
      ctx.audio.preloadOpening('jewel');
      ctx.audio.sfx('whoosh', { dur: 4, v: 0.45, delay: 1.2 }); ctx.audio.amb('crowd', { gain: 0.5 });
      ctx.game.objective(null);
    }
    S.enter = (ctx) => {
      ctx.audio.amb('room'); ctx.audio.stopMusic(2);
      ctx.audio.preloadOpening('toccata');
      S.say('l1', 6.5); S.say('l2', 6.5);
      S.later(1.5, (ctx) => {
        if (!S.asked) { ctx.game.objective(T_OBJ.musicbox); S.goal = boxItem.at; }
      });
      if (ctx.Q.get('ph') === 'r') S.later(0.5, restore);
    };
    zone(S, [0, 0, 3.2], 1.6, () => S.say('stage', 6));
    const flyCurve = new THREE.CubicBezierCurve3(restPos, new THREE.Vector3(1.2, 10.5, -3), new THREE.Vector3(1.0, 15.5, 5), hangPos);
    S.update = (dt, ctx) => {
      const t = S.t;
      let house = 0, sat = 0.0, old = 1;
      if (S.phase !== 'explore') {
        const r = t - S.restoreT;
        if (S.phase === 'restore') {
          if (r > 4 && S.once('rem')) S.sayNow('remember', 7);
          if (r > 11 && S.once('ov')) S.sayNow('overture', 6);
          const chp = CH.group.position.clone(); chp.y -= 2.0;
          P.shot({ look: chp, speed: 1.2, fov: 58 });
          if (r > 16) { S.phase = 'restored'; P.locked = false; P.face(chp, 0.4); P.shot(null); ctx.game.objective(T_OBJ.box); S.goal = new THREE.Vector3(-9.5, 0, 2.85); }
        }
        const lit = r < 1.6 ? (Math.random() < 0.5 ? 0.3 + r * 0.4 : 0.05) : smooth(1.6, 3, r);
        CH.setLit(lit, t);
        { const f = smooth(1.2, 5.5, r); sheet.position.set(f * f * 1.5, f * f * 9 + f * 2, -f * 3); sheet.rotation.set(f * 0.6, f * 1.2, f * 0.4); sheetMat.opacity = 1 - smooth(0.5, 1, f); sheet.visible = f < 1; }
        A.sheetMat.uniforms.uFly.value = smooth(3, 9, r);
        const f = ease(smooth(2.5, 13, r));
        flyCurve.getPoint(f, CH.group.position);
        CH.group.rotation.y = f * 0.8; CH.group.rotation.z = Math.sin(r * 1.2) * 0.04 * (1 - f) + Math.sin(r * 0.8) * 0.01;
        CH.group.scale.setScalar(lerp(0.92, 1.0, f));
        house = smooth(4, 11, r); sat = smooth(3.5, 10, r); old = 1 - smooth(2.5, 7, r);
        tag666.visible = r < 3;
        dglow.material.opacity = 0.35 * smooth(14, 17, r) * (0.7 + 0.3 * Math.sin(t * 2.5));
      }
      P.update(dt, ctx.keys);
      S.tickKit(dt, ctx); tickZones(S, ctx);
      S.dof = { focus: 4, aper: 0.12 };
      A.setHouse(house); A.giltMat.envMapIntensity = 0.25 + house * 1.0;
      houseLights.forEach((l) => (l.intensity = house * 16)); stageWash.intensity = house * 40;
      hemi.intensity = 0.07 + house * 0.12; work.intensity = 90 * (1 - house * 0.7); workBeam.material.uniforms.uK.value = 0.14 * (1 - house); aisle.intensity = 4 * (1 - house);
      gl.userData.flick(t); gl.userData.light.intensity *= 1 - house;
      box.userData.update(t, dt);
      tick(scene, t, dt);
      Object.assign(ctx.grade, { exposure: 1.1 - house * 0.1, sat: lerp(0.0, 1.0, sat), vig: 0.7 - house * 0.15, grain: 0.07 - house * 0.03, old, tint: [1, lerp(0.97, 0.95, house), lerp(0.92, 0.86, house)], flash: [0, 0, 0], ca: 1, bloom: 0.75, bloomR: 0.55, bloomT: 0.9 });
    };
    P.update(0, new Set());
    return S;
  },
};
