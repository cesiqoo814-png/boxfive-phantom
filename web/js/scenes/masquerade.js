import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dust, glow, tick, damp, getEnv, smooth, ease, clamp, lerp, rnd, gold, beam } from '../fx/core.js';
import { marble } from '../fx/surfaces.js';
import { halfMask } from '../fx/props.js';
import { actor } from '../fx/actor.js';
import { explorer, item, floorPlane, zone, tickZones, talk } from '../game/kit.js';
import { npc } from '../fx/npc.js';

// Act Two opens: a masked ball on the Grand Staircase. Then Red Death comes down the stairs.
export default {
  id: 'masquerade', act: 'ACT II', num: 'II · 1', mixDur: 3,
  build(ctx) {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x050304); scene.environment = getEnv(ctx.renderer);
    scene.fog = new THREE.FogExp2(0x0a0606, 0.03);
    const camera = new THREE.PerspectiveCamera(40, ctx.aspect, 0.05, 150);
    const wm = marble([228, 222, 210], [150, 130, 110], 'mw').clone(); wm.needsUpdate = true; wm.repeat.set(3, 3);
    const white = new THREE.MeshStandardMaterial({ map: wm, roughness: 0.22, metalness: 0.0, envMapIntensity: 0.5, color: 0x9a948a });
    const onyx = new THREE.MeshStandardMaterial({ color: 0xd8c8a0, roughness: 0.15, envMapIntensity: 1 });
    const redM = new THREE.MeshStandardMaterial({ color: 0x7a1a14, roughness: 0.25, envMapIntensity: 0.8 });
    const cc2 = document.createElement('canvas'); cc2.width = cc2.height = 512; const g2 = cc2.getContext('2d');
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g2.fillStyle = (x + y) % 2 ? '#d8d0c0' : '#121010'; g2.fillRect(x * 64, y * 64, 64, 64); }
    g2.globalAlpha = 0.25; g2.drawImage(wm.image, 0, 0, 512, 512); g2.globalAlpha = 1;
    const chk = new THREE.CanvasTexture(cc2); chk.colorSpace = THREE.SRGBColorSpace; chk.wrapS = chk.wrapT = THREE.RepeatWrapping; chk.repeat.set(5, 4); chk.rotation = Math.PI / 4; chk.anisotropy = 8;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 24), new THREE.MeshStandardMaterial({ map: chk, roughness: 0.12, envMapIntensity: 0.9 })); floor.rotation.x = -Math.PI / 2; floor.position.z = 2; scene.add(floor);
    // main flight: 22 steps up to the landing
    const steps = [], NS = 22, rise = 0.19, run = 0.36, W0 = 8.6, Z0 = -3;
    for (let i = 0; i < NS; i++) { const w = W0 - i * 0.08; steps.push(new THREE.BoxGeometry(w, rise * (i + 1), run).translate(0, rise * (i + 1) / 2, Z0 - i * run - run / 2).toNonIndexed()); }
    const LY = rise * NS, LZ = Z0 - NS * run;
    steps.push(new THREE.BoxGeometry(14, LY, 4).translate(0, LY / 2, LZ - 2).toNonIndexed());
    // the two upper flights
    scene.add(new THREE.Mesh(mergeGeometries(steps), white));
    // balustrades: red-marble balusters and an onyx rail along each side of the main flight
    const bal = [], rails = [];
    const balG = new THREE.LatheGeometry([[0.001, 0], [0.07, 0], [0.07, 0.05], [0.04, 0.1], [0.075, 0.32], [0.04, 0.5], [0.06, 0.56], [0.06, 0.62], [0.001, 0.62]].map(([r, y]) => new THREE.Vector2(r, y)), 10);
    for (const s of [-1, 1]) {
      for (let i = 0; i < NS; i += 0.5) { const w = W0 - i * 0.08; bal.push(balG.clone().translate(s * (w / 2 - 0.12), rise * (Math.floor(i) + 1), Z0 - i * run - run / 2).toNonIndexed()); }
      const a = new THREE.Vector3(s * (W0 / 2 - 0.12), rise + 0.68, Z0), b = new THREE.Vector3(s * ((W0 - NS * 0.08) / 2 - 0.12), LY + 0.68, LZ);
      rails.push(new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 8, 0.09, 10).toNonIndexed());
      const newel = new THREE.CylinderGeometry(0.3, 0.36, 1.3, 16).translate(s * (W0 / 2 - 0.12), 0.65, Z0 + 0.25); rails.push(newel.toNonIndexed());
    }
    scene.add(new THREE.Mesh(mergeGeometries(bal), redM), new THREE.Mesh(mergeGeometries(rails), onyx));
    // torchères at the foot of the stairs: bronze columns crowned with lamp clusters
    const bronze = gold({ color: 0x7a5a2a, rough: 0.4 });
    const lampsP = [];
    for (const s of [-1, 1]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 2.8, 14), bronze); col.position.set(s * (W0 / 2 - 0.12), 2.6, Z0 + 0.25); scene.add(col);
      for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; const p = new THREE.Vector3(s * (W0 / 2 - 0.12) + Math.cos(a) * 0.38, 4.15 + (k % 2) * 0.22, Z0 + 0.25 + Math.sin(a) * 0.38); lampsP.push(p); }
      lampsP.push(new THREE.Vector3(s * (W0 / 2 - 0.12), 4.55, Z0 + 0.25));
    }
    lampsP.forEach((p) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.6, 0.9) })); m.position.copy(p); scene.add(m); const g = glow(0xffc070, 0.5, 0.5); g.position.copy(p); scene.add(g); });
    for (let i = 0; i < 5; i++) { const g = glow(0xffd090, 2.4, 0.5); g.position.set(-6 + i * 3, LY + 6.4, LZ - 5.5); scene.add(g); }
    // galleries behind: gilt arches on dark columns
    const gal = [];
    for (let i = -3; i <= 3; i++) { gal.push(new THREE.CylinderGeometry(0.28, 0.32, 7, 14).translate(i * 3.2, LY + 3.5, LZ - 6.5).toNonIndexed()); const a = new THREE.TorusGeometry(1.6, 0.16, 8, 24, Math.PI); a.translate(i * 3.2 + 1.6, LY + 7, LZ - 6.5); gal.push(a.toNonIndexed()); }
    scene.add(new THREE.Mesh(mergeGeometries(gal), gold({ rough: 0.35 })));
    const backW = new THREE.Mesh(new THREE.PlaneGeometry(30, 16), new THREE.MeshStandardMaterial({ color: 0x1a0c0a, roughness: 0.8 })); backW.position.set(0, LY + 6, LZ - 7.5); scene.add(backW);
    const lights = [[-4.2, 4.3, -2.7], [4.2, 4.3, -2.7], [0, 7, 6], [0, LY + 5, LZ - 4]].map(([x, y, z]) => { const l = new THREE.PointLight(0xffc488, 14, 18, 1.5); l.position.set(x, y, z); scene.add(l); return l; });
    const redSpot = new THREE.SpotLight(0xff2010, 0, 30, 0.35, 0.5, 1.2); redSpot.position.set(0, LY + 10, LZ + 3); redSpot.target.position.set(0, LY, LZ - 1); scene.add(redSpot, redSpot.target);
    const redBeam = beam({ h: 11, r0: 0.3, r1: 2.6, k: 0, color: 0xff3020 }); redBeam.userData.aim(redSpot.position, new THREE.Vector3(0, LY, LZ - 1)); scene.add(redBeam);
    const hemi = new THREE.HemisphereLight(0x806050, 0x200a08, 0.05); scene.add(hemi);
    // the crowd: waltzing couples, each in a different colour
    const tints = [0xffb3c8, 0x9ad8ff, 0xffe08a, 0xb8ffb0, 0xd0a8ff, 0xff9a70];
    const crowd = tints.map((c, i) => {
      const pair = new THREE.Group();
      const m = actor('dancer_m_waltz', { dis: 1, rim: 0x2a1a10 }); m.position.set(-0.22, 0, 0.18); m.rotation.y = Math.PI * 0.85; pair.add(m);
      const f = actor('none'); f.position.set(0.18, 0, -0.18); f.rotation.y = -Math.PI * 0.15; pair.add(f);
      m.userData.tint(c);
      pair.userData.a = (i / tints.length) * Math.PI * 2; pair.userData.r = 2.6 + (i % 3) * 1.3; pair.userData.sp = 0.22 + (i % 4) * 0.05; pair.userData.m = m; pair.userData.f = f;
      scene.add(pair); return pair;
    });
    // floating masks
    const maskCols = [0xd8a84a, 0xb01818, 0x1a6a6a, 0xf4efe6, 0x5a2a7a, 0x111111, 0xd86a8a, 0x2a4ab0];
    const masks = Array.from({ length: 26 }, (_, i) => {
      const m = halfMask({ color: maskCols[i % maskCols.length] }); m.material = m.userData.mat; m.material.metalness = i % 3 === 0 ? 0.9 : 0.1;
      if (i % 2) m.scale.set(-3.4, 3.4, 3.4); else m.scale.setScalar(3.4);
      m.userData.p = new THREE.Vector3(rnd(-5, 5), rnd(1.6, 5), rnd(-6, 5)); m.userData.s = rnd(0, 10); scene.add(m); return m;
    });
    // confetti
    const cn = 1800, cg = new THREE.BufferGeometry(), cp = new Float32Array(cn * 3), cc = new Float32Array(cn * 3);
    const col = new THREE.Color(); for (let i = 0; i < cn; i++) { cp.set([rnd(-9, 9), rnd(0, 10), rnd(-12, 5)], i * 3); col.setHSL(Math.random(), 0.7, 0.6); cc.set([col.r, col.g, col.b], i * 3); }
    cg.setAttribute('position', new THREE.BufferAttribute(cp, 3)); cg.setAttribute('color', new THREE.BufferAttribute(cc, 3));
    const conf = new THREE.Points(cg, new THREE.PointsMaterial({ size: 0.05, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false })); scene.add(conf);
    const rd = actor('reddeath_spread', { dis: 1, rim: 0x401010, edge: 0xff3010 }); rd.position.set(0, LY, LZ + 0.4); rd.scale.setScalar(1.08); scene.add(rd);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.02), new THREE.MeshStandardMaterial({ color: 0xe8dcc0 })); post.position.set(-(W0 / 2 - 0.12), 1.2, Z0 + 0.58); scene.add(post);
    const D = dust(1500, new THREE.Box3(new THREE.Vector3(-8, 0.3, -12), new THREE.Vector3(8, 9, 6)), { size: 24, base: 0.04 }); scene.add(D);

    let spin = 0;
    const S = { scene, camera, hotspots: [], rdT: -1 };
    const roam = ctx.visit?.mode === 'roam', G = ctx.game, N = ctx.visit?.night || 4;
    if (roam) { crowd.forEach((f) => (f.visible = false)); masks.forEach((m) => (m.visible = false)); conf.visible = false; }
    const Pl = explorer(S, camera, { pos: [0.8, 0, 9.5], yaw: 0, eye: 1.62, speed: 2.2, bounds: [{ rect: [-7, -2.8, 7, 12] }, { rect: [-3.6, -11, 3.6, -2.7] }],
      floorY: (x, z) => (z > -3 ? 0 : Math.min(LY, (-3 - z) / run * rise)) });
    floorPlane(S, 30, 24, 0, 2, 0);
    item(S, { id: 'stairs', at: [W0 / 2 + 0.2, 2.2, Z0 - 2], hr: 0.6, reach: 4, card: 'staircase' });
    item(S, { id: 'balls', at: [-5.5, 1.6, 4.5], hr: 0.6, reach: 4, card: 'balls' });
    item(S, { id: 'post', at: post.position.clone(), hr: 0.25, reach: 2.2, letter: 'l7', once: true, when: () => !roam || !G.s.letters.includes('l7'), label: { zh: '楼梯柱上的面具', en: 'A mask on the newel post' } });
    const MASKS = [['white', { zh: '白色半脸面具', en: 'White half mask' }, { zh: '素净，像他那张', en: 'Plain, like his' }], ['sun', { zh: '金色太阳面具', en: 'Gold sun mask' }, { zh: '最显眼的那一张', en: 'The one everyone notices' }], ['skull', { zh: '红色骷髅面具', en: 'Red skull mask' }, { zh: '和今晚的某个人很配', en: 'It suits someone here tonight' }]];
    async function pickMask(ctx) {
      const r = await G.choice({ title: { zh: '挑一张面具。', en: 'Choose a mask.' }, options: MASKS.map(([id, l, n]) => ({ id, label: l, note: n })) });
      G.flag('mask', r); G.give('mask_' + r, true); S.sayNow('maskPick', 4);
    }
    let giry = null, persian = null, slideT = -1;
    if (roam) {
      // Madame Giry at the foot of the stairs
      if (N <= 3 || G.flag('hurt')) {
        giry = npc('giry'); giry.position.set(-2.4, 0, -1.2); scene.add(giry);
        talk(S, { id: 'giry', at: [-2.4, 1.2, -1.2], hr: 0.6, reach: 2.6, label: { zh: '吉里太太', en: 'Madame Giry' }, dur: 7, lines: () => {
          G.seen('giry');
          if (G.flag('hurt') && !G.flag('giryHelped')) { G.flag('giryHelped', true); }
          const q = G.quest('giry');
          if (q === 'done') return ['giry3'];
          if (q === 1) return G.has('girynote') ? ['giry2'] : ['giry3'];
          return [G.flag('hurt') ? 'giryHurt' : 'giry1', 'giry2'];
        }, onLine: (ctx, i) => { if (i >= 2 && G.quest('giry') !== 'done' && !G.has('girynote') && G.quest('giry') !== 1) { if (G.quest('giry') === undefined) G.quest('giry', 0); G.quest('giry', 1); G.give('girynote'); } } });
      }
      // the Persian, in his astrakhan cap, by the galleries
      if (N >= 2 || G.flag('metPersian')) {
        persian = npc('persian'); persian.position.set(5.0, 0, -1.6); scene.add(persian);
        talk(S, { id: 'persian', at: [5.0, 1.3, -1.6], hr: 0.6, reach: 2.6, label: { zh: '戴羔皮帽的人', en: 'A man in an astrakhan cap' }, dur: 7, lines: () => {
          G.seen('persian'); if (G.quest('persian') === undefined) G.quest('persian', 0);
          return G.s.letters.length >= 8 ? ['persian3'] : ['persian1', 'persian2'];
        } });
      }
      // programme seller; the banister; a mask stall
      const stand = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.9, 0.5), new THREE.MeshStandardMaterial({ color: 0x2a140c, roughness: 0.6 })); stand.position.set(4.6, 0.45, 6.2); scene.add(stand);
      const pile = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.32), new THREE.MeshStandardMaterial({ color: 0x6a1a14, roughness: 0.7 })); pile.position.set(4.6, 0.94, 6.2); scene.add(pile);
      item(S, { id: 'progs', at: [4.6, 1.05, 6.2], hr: 0.35, gs: 0.14, reach: 2.2, label: { zh: '卖节目单的小摊', en: 'The programme seller' }, verb: { zh: '买一份', en: 'Buy one' }, card: 'programme', use: (ctx) => { S.sayNow('prog', 5); ctx.audio.sfx('match', { v: 0.15 }); } });
      const rail = new THREE.Vector3(W0 / 2 - 0.12, 0, Z0);
      item(S, { id: 'slide', at: [rail.x, 1.4, Z0 - 1.6], hr: 0.4, reach: 3, label: { zh: '大理石扶手', en: 'The marble banister' }, verb: { zh: '滑下去', en: 'Slide down' }, use: (ctx, it) => { it.done = false; slideT = S.t; Pl.locked = true; S.sayNow('slide', 5); ctx.audio.sfx('whoosh', { dur: 2.4, v: 0.3 }); S.later(3, () => { Pl.locked = false; Pl.shot(null); }); } });
      const mstall = new THREE.Group(); mstall.position.set(-4.6, 0, 6.0); scene.add(mstall);
      const tbl = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.85, 0.5), new THREE.MeshStandardMaterial({ color: 0x1a0c08, roughness: 0.6 })); tbl.position.y = 0.42; mstall.add(tbl);
      [0xf2ede4, 0xd8b46a, 0x9a1810].forEach((c, i) => { const m = halfMask(); m.scale.setScalar(0.5); m.position.set(-0.35 + i * 0.35, 1.0, 0.1); m.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.color?.setHex(c); } }); mstall.add(m); });
      item(S, { id: 'mstall', at: [-4.6, 1.1, 6.0], hr: 0.45, reach: 2.4, label: { zh: '面具摊', en: 'A mask stall' }, verb: { zh: '挑一张', en: 'Choose one' }, once: true, when: () => !G.flag('mask'), use: (ctx) => pickMask(ctx) });
      S.slideRail = rail;
    }
    item(S, { id: 'rd', at: [0.8, LY + 2.4, LZ + 0.4], hr: 0.8, reach: 99, card: 'reddeath', when: () => S.rdT > 0 });
    item(S, { id: 'poe', at: [-1.2, LY + 1.6, LZ + 0.4], hr: 0.5, reach: 99, card: 'poe', when: () => S.rdT > 0 && S.t - S.rdT > 6 });
    S.enter = (ctx) => {
      if (roam) { ctx.audio.stopMusic(2); ctx.audio.amb('crowd', { gain: 0.15 }); S.say('r1', 6); S.later(3, (ctx) => ctx.game.objective({ zh: '四处看看 · 和人说说话 · 想去别处就打开地图', en: 'Look around, talk to people — open the map to go elsewhere' })); return; }
      ctx.audio.music('waltz', { gain: 0.85, verb: 0.3, restart: true }); ctx.audio.amb('crowd', { gain: 0.5 });
      if (!G.flag('mask')) S.later(2.5, (ctx) => { S.sayNow('maskQ', 3); pickMask(ctx); });
      S.say('l1', 7); S.say('l2', 7);
      S.later(5, (ctx) => ctx.game.objective({ zh: '在舞会里走走 · 拖动转身 · 点击面具', en: 'Walk among the dancers — drag to turn, click the masks' }));
      S.later(16, (ctx) => { if (S.rdT < 0) { ctx.game.objective({ zh: '走到大楼梯下', en: 'Walk to the foot of the Grand Staircase' }); S.goal = new THREE.Vector3(0, 0, -2.4); } });
    };
    if (!roam) zone(S, [0, 0, -2.4], 2.2, (ctx) => arrive(ctx));
    function arrive(ctx) {
      if (S.rdT > 0) return; S.rdT = S.t; S.goal = null; ctx.audio.stopMusic(0.2); ctx.audio.amb(null); ctx.audio.boom(ctx.audio.now, 1);
      ctx.audio.music('danse', { gain: 0.9, verb: 0.35, loop: false, xfade: 0.2 });
      ctx.game.objective(null); Pl.shot({ look: [0, LY + 1.8, LZ], speed: 1.3, fov: 40 });
      S.later(3, (ctx) => S.sayNow(G.flag('unmask') === 'take' ? 'rdYou' : 'rd', 7)); S.later(10, (ctx) => S.sayNow('rd2', 6));
      S.later(15, async (ctx) => {
        const r = await ctx.game.choice({ title: { zh: '红死神转身走上楼梯，消失在黑暗里。', en: 'Red Death turns, climbs the stairs, and vanishes into the dark.' }, options: [
          { id: 'follow', label: { zh: '跟上去', en: 'Follow him' }, note: { zh: '上楼', en: 'Up the stairs' } },
          { id: 'stay', label: { zh: '留在灯下', en: 'Stay in the light' }, note: { zh: '守着克里斯汀', en: 'Stay close to Christine' } }] });
        ctx.game.flag('redDeath', r); Pl.shot(null);
        if (r === 'follow') { G.flag('knowsRoute', true); if (G.quest('persian') === undefined) G.quest('persian', 0); } else G.rel('C', -1);
        if (r === 'follow') { S.sayNow('follow', 6); ctx.game.objective({ zh: '走上大楼梯，跟上他', en: 'Climb the Grand Staircase after him' }); S.goal = new THREE.Vector3(0, 0, -9); S.climb = true; }
        else { S.sayNow('stay', 5); S.say('stayRing', 7); S.say('stayEnd', 5); S.afterLines((ctx) => ctx.next()); }
      });
    }
    // at the top of the stairs: the Persian, who knows where Erik went and when he will strike
    // built with the scene (not when you reach the landing) so the beat doesn't stutter
    const per = roam ? null : npc('persian'); if (per) { per.position.set(-1.6, LY, LZ - 1.2); per.visible = false; scene.add(per); }
    function topOfStairs(ctx) {
      Pl.locked = true; ctx.game.objective(null); S.goal = null; per.visible = true;
      Pl.shot({ look: per.position.clone().add(new THREE.Vector3(0, 1.5, 0)), fov: 38, speed: 1.4 });
      S.sayNow('persia', 5); S.say('persTop1', 7); S.say('persTop2', 7); S.say('persTop3', 7);
      ctx.game.seen('persian'); if (ctx.game.quest('persian') === undefined) ctx.game.quest('persian', 0);
      S.say('persTop4', 5); S.afterLines((ctx) => ctx.next());
    }
    S.onUp = (ctx, e, click) => {
      if (!click) return false;
      const h = ctx.pick(camera, masks); if (h) { let m = h.object; while (m.parent && !masks.includes(m)) m = m.parent; m.userData.flip = S.t; ctx.audio.sfx('glass', { n: 6, spread: 0.3 }); return true; }
      return false;
    };
    const look = new THREE.Vector3();
    S.update = (dt, ctx) => {
      const t = S.t, P = ctx.pointer;
      if (ctx.Q.get('ph') === 'rd' && t > 3) arrive(ctx);
      if (S.climb && Pl.pos.z < -8 && S.once('up')) topOfStairs(ctx);
      const r = S.rdT > 0 ? t - S.rdT : -1, freeze = r >= 0 ? smooth(0, 2.5, r) : 0;
      crowd.forEach((f, i) => {
        const d = 1 - smooth(0.5 + i * 0.3, 4 + i * 0.3, t) + freeze * 0.85; f.userData.m.userData.dis(d); f.userData.f.userData.dis(d);
        f.userData.a += f.userData.sp * dt * (1 - freeze);
        const a = f.userData.a, rr = f.userData.r;
        f.position.set(Math.cos(a) * rr * 1.25, 0, 3.5 + Math.sin(a) * rr * 0.7);
        f.rotation.y += dt * 1.6 * (1 - freeze);
      });
      masks.forEach((m, i) => {
        const p = m.userData.p, s = m.userData.s;
        if (r < 0) { m.position.set(p.x + Math.sin(t * 0.3 + s) * 0.8, p.y + Math.sin(t * 0.5 + s * 2) * 0.4, p.z + Math.cos(t * 0.25 + s) * 0.6); }
        else { m.position.y = Math.max(0.02, m.position.y - dt * (2 + i % 3) * smooth(0, 1, r)); }
        const fl = m.userData.flip ? smooth(m.userData.flip, m.userData.flip + 1, t) : 0;
        m.lookAt(camera.position); m.rotateY(Math.sin(t * 0.6 + s) * 0.8 * (1 - fl) + (r >= 0 ? r * 2 : 0)); m.rotateZ(Math.sin(t * 0.4 + s) * 0.3);
      });
      const ca = cg.attributes.position.array; for (let i = 0; i < cn; i++) { ca[i * 3 + 1] -= dt * (0.4 + (i % 7) * 0.08); ca[i * 3] += Math.sin(t + i) * dt * 0.2; if (ca[i * 3 + 1] < 0) ca[i * 3 + 1] = 10; } cg.attributes.position.needsUpdate = true;
      conf.material.opacity = 0.85 * (1 - freeze);
      rd.userData.dis(r >= 0 ? 1 - smooth(0.5, 4, r) + (S.climb ? smooth(1, 4, t - S.rdT - 16) : 0) : 1);
      redSpot.intensity = r >= 0 ? 400 * smooth(0, 1.5, r) : 0; redBeam.material.uniforms.uK.value = r >= 0 ? 0.25 * smooth(0, 1.5, r) : 0;
      lights.forEach((l) => { l.intensity = 14 * (1 - freeze * 0.85); l.color.setRGB(1, lerp(0.77, 0.25, freeze), lerp(0.53, 0.18, freeze)); });
      Pl.update(dt, ctx.keys); S.tickKit(dt, ctx); tickZones(S, ctx);
      if (slideT >= 0 && S.slideRail) { const k = smooth(0, 2.6, t - slideT), x = S.slideRail.x - 0.35; Pl.shot({ pos: [x, lerp(LY + 1.4, 1.5, k), lerp(LZ + 1, Z0 + 1.2, k)], look: [x - 0.3, lerp(LY * 0.6, 0.8, k), lerp(Z0 + 4, Z0 + 9, k)], speed: 6, fov: 56 }); if (k >= 1) slideT = -1; }
      S.dof = { focus: r >= 0 ? camera.position.distanceTo(rd.position) : 5, aper: 0.18 };
      tick(scene, t, dt);
      Object.assign(ctx.grade, { exposure: 0.95, sat: lerp(1.05, 0.7, freeze), vig: 0.6 + freeze * 0.15, grain: 0.04, old: 0, tint: [1, lerp(0.95, 0.82, freeze), lerp(0.88, 0.8, freeze)], flash: [0, 0, 0], ca: 1, bloom: 0.8, bloomR: 0.6, bloomT: 0.85 });
    };
    return S;
  },
};
