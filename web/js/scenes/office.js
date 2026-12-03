import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { dust, glow, tick, getEnv, smooth, lerp, gold } from '../fx/core.js';
import { velvet } from '../fx/auditorium.js';
import { damask } from '../fx/surfaces.js';
import { textPlane } from '../fx/tags.js';
import { explorer, item, floorPlane, talk } from '../game/kit.js';
import { npc } from '../fx/npc.js';

// The managers' office: a desk under a green lamp, a safe, the ledger, the Ghost's letters.
export default {
  id: 'office', act: 'OFFICE', num: '', mixDur: 2.4,
  build(ctx) {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x030202); scene.environment = getEnv(ctx.renderer);
    scene.fog = new THREE.FogExp2(0x060403, 0.04);
    const camera = new THREE.PerspectiveCamera(46, ctx.aspect, 0.05, 60);
    const S = { scene, camera, hotspots: [] };
    const G = ctx.game, N = ctx.visit?.night || 1;
    const P = explorer(S, camera, { pos: [0, 0, 3.4], yaw: 0, eye: 1.62, speed: 1.8, bounds: [{ rect: [-3.6, -1.6, 3.6, 3.9] }] });
    floorPlane(S, 9, 8, 0, 1, 0);
    // room: damask walls, wainscot, parquet, a tall window with the night outside
    const wt = damask('#1c2a1e', '#243626').clone(); wt.needsUpdate = true; wt.repeat.set(5, 2);
    const wall = new THREE.MeshStandardMaterial({ map: wt, roughness: 0.85 });
    const wood = new THREE.MeshStandardMaterial({ color: 0x2a160c, roughness: 0.5 });
    const box = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); scene.add(o); return o; };
    box(8.4, 4, 0.1, 0, 2, -2.6, wall); box(0.1, 4, 7, -4.2, 2, 0.9, wall); box(0.1, 4, 7, 4.2, 2, 0.9, wall);
    box(8.4, 1.0, 0.12, 0, 0.5, -2.52, wood); box(0.12, 1.0, 7, -4.12, 0.5, 0.9, wood); box(0.12, 1.0, 7, 4.12, 0.5, 0.9, wood);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 7), new THREE.MeshStandardMaterial({ color: 0x3a2214, roughness: 0.35 })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 0.9); scene.add(floor);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 7), new THREE.MeshStandardMaterial({ color: 0x120c08, roughness: 0.9 })); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 4, 0.9); scene.add(ceil);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.4), new THREE.MeshBasicMaterial({ color: 0x0a1424 })); win.position.set(4.14, 2.1, -0.6); win.rotation.y = -Math.PI / 2; scene.add(win);
    for (let i = 0; i < 30; i++) { const s = glow(0xffd8a0, 0.06 + Math.random() * 0.08, 0.8); s.position.set(4.13, 1.2 + Math.random() * 1.6, -1.2 + Math.random() * 1.2); scene.add(s); }
    const curtain = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 2.8), velvet(0x3a0808)); curtain.position.set(4.1, 2.1, -1.5); curtain.rotation.y = -Math.PI / 2; scene.add(curtain);
    const c2 = curtain.clone(); c2.position.z = 0.3; scene.add(c2);
    // the desk with two chairs, a green lamp, papers, an inkwell
    box(2.4, 0.08, 1.1, 0, 0.78, -1.2, wood); box(2.3, 0.72, 1.0, 0, 0.38, -1.2, new THREE.MeshStandardMaterial({ color: 0x1e0f08, roughness: 0.6 }));
    const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.2, 0.14, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0x1a6a3a, emissive: 0x0a3a1a, emissiveIntensity: 0.6, side: THREE.DoubleSide, roughness: 0.3 })); lampShade.position.set(-0.7, 1.22, -1.3); scene.add(lampShade);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.03, 0.4, 8), gold()); stem.position.set(-0.7, 1.0, -1.3); scene.add(stem);
    const lamp = new THREE.PointLight(0xffd7a0, 7, 6, 1.6); lamp.position.set(-0.7, 1.12, -1.3); scene.add(lamp);
    const lg = glow(0xffd0a0, 0.6, 0.8); lg.position.set(-0.7, 1.14, -1.3); scene.add(lg);
    const paper = new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.9 });
    for (let i = 0; i < 5; i++) { const p = box(0.24, 0.004, 0.32, 0.2 + i * 0.12, 0.825 + i * 0.002, -1.2 + (i % 2) * 0.05, paper); p.rotation.y = (i - 2) * 0.15; }
    const ledger = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.06, 0.3, 2, 0.01), new THREE.MeshStandardMaterial({ color: 0x4a1a10, roughness: 0.6 })); ledger.position.set(0.85, 0.85, -1.1); scene.add(ledger);
    const news = textPlane([['LE FIGARO', '700 90px Cinzel, serif', '#1a120a', 0.3], ['LE LUSTRE TOMBE', '600 60px Cinzel, serif', '#1a120a', 0.7]], { w: 0.5, bg: '#e2d6bc' });
    news.rotation.x = -Math.PI / 2; news.position.set(-0.2, 0.83, -0.95); news.visible = N >= 4; scene.add(news);
    // the safe
    const safe = new THREE.Group(); safe.position.set(-3.4, 0, -1.6); safe.rotation.y = Math.PI / 4; scene.add(safe);
    const sb = new THREE.Mesh(new RoundedBoxGeometry(0.9, 1.1, 0.8, 2, 0.04), new THREE.MeshStandardMaterial({ color: 0x1a1c1e, metalness: 0.7, roughness: 0.4 })); sb.position.y = 0.55; safe.add(sb);
    const door = new THREE.Group(); door.position.set(-0.42, 0.55, 0.41); safe.add(door);
    const dp = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.96, 0.05), new THREE.MeshStandardMaterial({ color: 0x24282a, metalness: 0.75, roughness: 0.35 })); dp.position.x = 0.42; door.add(dp);
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 20), gold()); dial.rotation.x = Math.PI / 2; dial.position.set(0.42, 0.05, 0.04); door.add(dial);
    const env = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.02, 0.18), new THREE.MeshStandardMaterial({ color: 0xd8c8a0, roughness: 0.9 })); env.position.set(0, 0.35, 0.1); safe.add(env);
    const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.006, 12), new THREE.MeshStandardMaterial({ color: 0x8a120c })); seal.position.set(0, 0.362, 0.1); safe.add(seal);
    // manuscript (appears once you have every letter)
    const ms = new THREE.Group(); ms.position.set(0.45, 0.83, -1.35); scene.add(ms);
    for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.006, 0.3), new THREE.MeshStandardMaterial({ color: 0xd8c8a0, roughness: 0.95 })); m.position.y = i * 0.007; m.rotation.y = (Math.random() - 0.5) * 0.1; ms.add(m); }
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.05, 0.31), new THREE.MeshStandardMaterial({ color: 0x5a1010 })); tie.position.y = 0.02; ms.add(tie);
    // a portrait of Charles Garnier above the fireplace
    const frame = box(0.9, 1.15, 0.06, -1.9, 2.4, -2.5, gold({ rough: 0.4 }));
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 1.0), new THREE.MeshStandardMaterial({ color: 0x2a2018, roughness: 0.9 })); pic.position.set(-1.9, 2.4, -2.46); scene.add(pic);
    scene.add(new THREE.HemisphereLight(0x303848, 0x0a0604, 0.15));
    const sconce = new THREE.PointLight(0xffb070, 3, 8, 1.6); sconce.position.set(2.6, 2.4, -2.2); scene.add(sconce);
    const sg = glow(0xffb070, 0.5, 0.9); sg.position.set(2.6, 2.4, -2.4); scene.add(sg);
    const D = dust(700, new THREE.Box3(new THREE.Vector3(-4, 0.2, -2.5), new THREE.Vector3(4, 4, 4)), { size: 20, base: 0.04 }); scene.add(D);
    scene.updateMatrixWorld(true);

    // the managers (first three nights)
    const quest = G.quest('salary');
    let doorOpen = 0, openT = -1;
    if (N <= 3) {
      const r1 = npc('manager'); r1.position.set(0.9, 0, -1.9); scene.add(r1);
      const r2 = npc('manager2'); r2.position.set(-1.2, 0, -0.2); scene.add(r2);
      const lines = N === 1 ? ['m1', 'm2', 'm3'] : ['m4', 'm1', 'm3'];
      talk(S, { id: 'managers', at: [0, 1.4, -1.0], hr: 0.9, label: { zh: '两位经理在吵架', en: 'The managers are arguing' }, verb: { zh: '偷听', en: 'Listen in' }, lines, dur: 6, onLine: () => { G.seen('managers'); if (G.quest('salary') === undefined) G.quest('salary', 0); } });
    } else { S.later(1, () => S.sayNow('m5', 7)); }
    item(S, { id: 'demand', at: [0.35, 0.9, -1.15], hr: 0.2, gs: 0.12, reach: 1.8, label: { zh: '桌上的信', en: 'A letter on the desk' }, verb: { zh: '读一读', en: 'Read it' }, use: (ctx, it) => {
      it.done = false; ctx.ui.openLetter({ title: { zh: '致经理先生们的备忘录', en: 'A memorandum to the managers' }, body: { zh: '一、五号包厢永远留给我。二、每月薪水两万法郎，按时放进五号包厢。三、克里斯汀·戴伊必须唱玛格丽特。若有违背，后果自负。', en: 'One: Box Five is reserved for me in perpetuity. Two: my salary of twenty thousand francs a month is to be left in Box Five. Three: Christine Daaé shall sing Marguerite. Disregard this at your peril.' }, sig: 'O.G.' });
      if (G.quest('salary') === undefined) G.quest('salary', 0); G.seen('managers');
    } });
    item(S, { id: 'ledger', at: [0.85, 0.92, -1.1], hr: 0.2, gs: 0.12, reach: 1.8, card: 'ledger' });
    item(S, { id: 'safe', at: [-3.2, 0.9, -1.3], hr: 0.45, reach: 2.2, label: { zh: '保险箱', en: 'The safe' }, verb: { zh: '试试门', en: 'Try the door' }, use: async (ctx, it) => {
      it.done = false;
      if (N < 2 || G.quest('salary') === 'done' || G.has('envelope') || G.flag('envTaken')) { S.sayNow('safe0', 3); ctx.audio.sfx('tick'); return; }
      openT = S.t; ctx.audio.sfx('rattle', { v: 0.2 }); S.sayNow('safe', 5); G.flag('envTaken', true);
      await new Promise((r) => setTimeout(r, 2200));
      const r = await G.choice({ title: { zh: '信封上写着“O.G. 先生收”。', en: 'The envelope reads “To Monsieur O.G.”' }, options: [
        { id: 'take', label: { zh: '带走，放进五号包厢', en: 'Take it to Box Five' }, note: { zh: '照他的规矩办', en: 'Play by his rules' } },
        { id: 'give', label: { zh: '交还给经理', en: 'Give it back to the managers' }, note: { zh: '别惯着幽灵', en: 'Don’t indulge the Ghost' } }] });
      env.visible = false;
      if (r === 'take') { G.give('envelope'); G.quest('salary', 1); }
      else { G.quest('salary', 'done'); G.rel('R', 1); S.sayNow('gave', 6); }
    } });
    item(S, { id: 'giry', at: [0, 1.1, -0.6], hr: 0.3, gs: 0.12, reach: 2, quest: true, label: { zh: '吉里太太的信', en: 'Madame Giry’s letter' }, verb: { zh: '交给经理', en: 'Hand it to the managers' }, once: true, when: () => G.has('girynote') && N <= 3,
      use: (ctx) => { G.take('girynote'); G.quest('giry', 'done'); G.rel('R', 1); G.rel('E', -1); S.sayNow('girygave', 6); } });
    item(S, { id: 'ms', at: [0.45, 0.9, -1.35], hr: 0.2, gs: 0.14, reach: 1.8, quest: true, label: { zh: '波斯人的手稿', en: 'The Persian’s manuscript' }, verb: { zh: '收好', en: 'Take it' }, once: true, when: () => G.s.letters.length >= 8 && !G.has('manuscript'),
      use: (ctx) => { G.give('manuscript'); G.quest('persian', 'done'); S.sayNow('ms', 6); G.seen('persian'); ms.visible = false; } });
    ms.visible = G.s.letters.length >= 8 && !G.has('manuscript');

    S.enter = (ctx) => {
      ctx.audio.stopMusic(2); ctx.audio.amb('room');
      S.say('r1', 6);
      S.later(3, (ctx) => ctx.game.objective({ zh: '四处看看 · 想去别处就打开地图', en: 'Look around — open the map to go elsewhere' }));
    };
    S.update = (dt, ctx) => {
      const t = S.t;
      doorOpen = openT >= 0 ? smooth(openT, openT + 1.4, t) : 0; door.rotation.y = -doorOpen * 1.6;
      lamp.intensity = 7 * (0.96 + 0.04 * Math.sin(t * 9));
      P.update(dt, ctx.keys); S.tickKit(dt, ctx);
      S.dof = { focus: 3, aper: 0.14 };
      tick(scene, t, dt);
      Object.assign(ctx.grade, { exposure: 1.15, sat: 0.92, vig: 0.66, grain: 0.05, old: 0, tint: [0.96, 1, 0.9], flash: [0, 0, 0], ca: 1, bloom: 0.7, bloomR: 0.55, bloomT: 0.88 });
    };
    return S;
  },
};
