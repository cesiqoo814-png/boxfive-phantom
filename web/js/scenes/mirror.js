import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dust, flames, candleBodies, glow, tick, damp, getEnv, smooth, ease, clamp, lerp, gold, smoke } from '../fx/core.js';
import { ornamentTex } from '../fx/auditorium.js';
import { damask, stone } from '../fx/surfaces.js';
import { rose } from '../fx/props.js';
import { actor } from '../fx/actor.js';
import { explorer, item, floorPlane, zone, tickZones } from '../game/kit.js';
import { NOISE } from '../glsl.js';

function violin() {
  const G = new THREE.Group(), sh = new THREE.Shape();
  sh.moveTo(0, -0.18); sh.bezierCurveTo(0.11, -0.18, 0.11, -0.05, 0.06, -0.02); sh.bezierCurveTo(0.05, 0.0, 0.05, 0.02, 0.06, 0.04);
  sh.bezierCurveTo(0.1, 0.07, 0.09, 0.17, 0, 0.17); sh.bezierCurveTo(-0.09, 0.17, -0.1, 0.07, -0.06, 0.04); sh.bezierCurveTo(-0.05, 0.02, -0.05, 0.0, -0.06, -0.02);
  sh.bezierCurveTo(-0.11, -0.05, -0.11, -0.18, 0, -0.18);
  const wood = new THREE.MeshPhysicalMaterial({ color: 0x6a2a0c, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.2 });
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.01, bevelSegments: 3 }), wood); G.add(body);
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.2, 0.02), new THREE.MeshStandardMaterial({ color: 0x0c0806, roughness: 0.4 })); neck.position.set(0, 0.27, 0.05); G.add(neck);
  const scroll = new THREE.Mesh(new THREE.TorusGeometry(0.015, 0.007, 6, 12), wood); scroll.position.set(0, 0.38, 0.05); scroll.rotation.y = Math.PI / 2; G.add(scroll);
  return G;
}
// Christine's dressing room. Wipe the mist from the mirror: the Angel of Music is standing behind it.
export default {
  id: 'mirror', act: 'ACT I', num: 'I · 2', mixDur: 2.6,
  build(ctx) {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x020101); scene.environment = getEnv(ctx.renderer);
    const camera = new THREE.PerspectiveCamera(36, ctx.aspect, 0.03, 80);
    const W = 1.3, H = 2.3, MY = 0.25; // mirror size, bottom height
    // room
    const wallTex = damask('#2e0709', '#3d0b0e').clone(); wallTex.needsUpdate = true; wallTex.repeat.set(6, 3);
    const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.8 });
    const back = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.2), wallMat); back.position.set(0, 2.1, -0.02);
    // cut a hole for the mirror: build wall as 4 panels around it
    scene.add(...[[-(W / 2 + 2.25), 2.1, 4.5 - 0.05, 4.2], [(W / 2 + 2.25), 2.1, 4.5 - 0.05, 4.2]].map(([x, y, w, h]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w - W / 2 + 0.05, h), wallMat); m.position.set(x, y, 0); return m; }));
    const topP = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.1, 4.2 - (MY + H)), wallMat); topP.position.set(0, MY + H + (4.2 - MY - H) / 2, 0); scene.add(topP);
    const botP = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.1, MY), wallMat); botP.position.set(0, MY / 2, 0); scene.add(botP);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(9, 6), new THREE.MeshStandardMaterial({ color: 0x1a0f0a, roughness: 0.7 })); floor.rotation.x = -Math.PI / 2; floor.position.z = 2.5; scene.add(floor);
    // gilt frame
    const fr = [], orn = ornamentTex();
    const bar = (w, h, x, y) => new THREE.BoxGeometry(w, h, 0.09).translate(x, y, 0.03);
    fr.push(bar(W + 0.32, 0.16, 0, MY + H + 0.08), bar(W + 0.32, 0.12, 0, MY - 0.06), bar(0.16, H + 0.3, -W / 2 - 0.08, MY + H / 2), bar(0.16, H + 0.3, W / 2 + 0.08, MY + H / 2));
    const crest = new THREE.TorusGeometry(0.28, 0.05, 10, 40, Math.PI); crest.translate(0, MY + H + 0.16, 0.04); fr.push(crest.toNonIndexed());
    const shell = new THREE.SphereGeometry(0.16, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2); shell.scale(1, 0.8, 0.35); shell.translate(0, MY + H + 0.2, 0.05); fr.push(shell.toNonIndexed());
    for (const s of [-1, 1]) { const sc = new THREE.TorusGeometry(0.12, 0.035, 8, 24, Math.PI * 1.5); sc.rotateZ(s > 0 ? 0 : Math.PI / 2); sc.translate(s * (W / 2 + 0.12), MY + H + 0.05, 0.05); fr.push(sc.toNonIndexed()); }
    const frame = new THREE.Mesh(mergeGeometries(fr.map((g) => g.index ? g.toNonIndexed() : g)), gold({ rough: 0.34, env: 1.2 }));
    scene.add(frame);
    // vanity table + candles + the rose
    const wood = new THREE.MeshStandardMaterial({ color: 0x24120a, roughness: 0.45 });
    for (const s of [-1, 1]) {
      const tbl = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.06, 0.55), wood); tbl.position.set(s * 1.55, 0.78, 0.35); scene.add(tbl);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.72, 0.5), wood); leg.position.set(s * 1.55, 0.39, 0.33); scene.add(leg);
    }
    const cList = [[-1.2, 0.81, 0.3, 0.26], [-1.35, 0.81, 0.42, 0.18], [-1.9, 0.81, 0.25, 0.3], [1.25, 0.81, 0.32, 0.22], [1.8, 0.81, 0.4, 0.28], [1.95, 0.81, 0.22, 0.16]];
    const cpos = cList.map(([x, y, z, h]) => ({ x, y: y + h, z, h, s: 1.6 }));
    scene.add(candleBodies(cpos, { r: 0.022, glow: 1.2 }));
    const fl = flames(cpos.map((p) => ({ x: p.x, y: p.y + 0.005, z: p.z, s: 1 })), { size: 0.03, intensity: 5 }); scene.add(fl);
    cpos.forEach((p) => { const g = glow(0xff9d50, 0.5, 0.5); g.position.set(p.x, p.y + 0.04, p.z); scene.add(g); });
    const cl = new THREE.PointLight(0xff9a4a, 4, 7, 1.6); cl.position.set(-1.5, 1.3, 0.6); scene.add(cl);
    const cr = new THREE.PointLight(0xff9a4a, 4, 7, 1.6); cr.position.set(1.6, 1.3, 0.6); scene.add(cr);
    const fill = new THREE.HemisphereLight(0x1a1420, 0x050302, 0.08); scene.add(fill);
    const r = rose(); r.position.set(1.0, 0.83, 0.42); r.rotation.set(0, -0.6, Math.PI / 2 + 0.05); r.scale.setScalar(1.3); scene.add(r);

    // ---- behind the glass: a passage and the Phantom with a candle ----
    const behind = new THREE.Group(); scene.add(behind);
    const st = stone().clone(); st.needsUpdate = true; st.repeat.set(2, 1);
    const sm = new THREE.MeshStandardMaterial({ map: st, roughness: 0.95 });
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(8, 3.2), sm); w.rotation.y = -s * Math.PI / 2; w.position.set(s * 0.95, 1.6, -4); behind.add(w); }
    const pfloor = new THREE.Mesh(new THREE.PlaneGeometry(2, 8), sm); pfloor.rotation.x = -Math.PI / 2; pfloor.position.set(0, 0, -4); behind.add(pfloor);
    const arms = []; for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1; arms.push({ x: s * 0.85, y: 1.7, z: -1.6 - Math.floor(i / 2) * 1.7, s: 1 }); }
    const armFl = flames(arms, { size: 0.03, intensity: 4, lit: 0 }); behind.add(armFl);
    const passL = new THREE.PointLight(0xffa860, 0, 8, 1.5); passL.position.set(0, 1.9, -2.5); behind.add(passL);
    const ph = actor('phantom_beckon', { dis: 1, rim: 0x3a2410 });
    ph.position.set(0.15, 0, -0.95); scene.add(ph);
    const phCandle = glow(0xffa050, 0.7, 0); phCandle.position.set(0.62, 1.12, -0.8); scene.add(phCandle);
    const phLight = new THREE.PointLight(0xffa050, 0, 4, 1.5); phLight.position.set(0.5, 1.3, -0.6); scene.add(phLight);

    // ---- the mirror glass: mist, reflection, wipe mask ----
    const wc = document.createElement('canvas'); wc.width = 256; wc.height = 448; const wg = wc.getContext('2d'); wg.fillStyle = '#000'; wg.fillRect(0, 0, 256, 448);
    const wipeTex = new THREE.CanvasTexture(wc);
    const glassMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uWipe: { value: wipeTex }, uTime: { value: 0 }, uBehind: { value: 0 }, uOpen: { value: 0 }, uCand: { value: new THREE.Vector2(0.05, 0.4) } },
      vertexShader: `varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: /* glsl */`uniform sampler2D uWipe; uniform float uTime, uBehind, uOpen; varying vec2 vUv; varying vec3 vW; ${NOISE}
        void main(){
          float wipe = texture2D(uWipe, vUv).r;
          float mist = fbm(vec3(vUv*vec2(3.,5.), uTime*.03))*.6 + .35;
          float drip = smoothstep(.98,1.,sin(vUv.x*140.+fbm(vec3(vUv.x*30.,0.,0.))*6.))*smoothstep(.2,.9,vUv.y)*.3;
          mist = clamp(mist - drip, 0., 1.);
          // reflection: warm candle glints of the room mirrored, dim
          vec3 refl = vec3(.06,.03,.025) + vec3(1.,.55,.25)*.5*(exp(-pow(length((vUv-vec2(.05,.25))*vec2(2.,4.)),2.)*8.) + exp(-pow(length((vUv-vec2(.95,.27))*vec2(2.,4.)),2.)*8.));
          refl += vec3(.9,.8,.7)*.03*fbm(vec3(vUv*8.,2.));
          float clear = clamp(wipe*1.2, 0., 1.);
          // two-way mirror: where it's clear and light burns behind, the glass becomes a window
          float window = clear*uBehind;
          vec3 mistCol = vec3(.30,.27,.25)*mist*(.18+.22*uBehind) + refl*.6;
          vec3 col = mix(mistCol, refl, clear*.7);
          float a = mix(.92, .22, window);
          a *= 1.-uOpen;
          gl_FragColor = vec4(col*(1.-window*.8), a);
        }`,
    });
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(W, H), glassMat); glass.position.set(0, MY + H / 2, 0.005); glass.renderOrder = 9; scene.add(glass);
    const D = dust(900, new THREE.Box3(new THREE.Vector3(-2.5, 0.2, -1), new THREE.Vector3(2.5, 3, 3)), { size: 18, base: 0.05 }); scene.add(D);
    const mist = smoke(3, 1.2, { color: 0x5a4e46, alpha: 0.25 }); mist.position.set(0, 0.3, -1.2); behind.add(mist);

    let cover = 0; const grid = new Uint8Array(16 * 28);
    function paint(u, v) {
      const x = u * 256, y = (1 - v) * 448;
      const g = wg.createRadialGradient(x, y, 0, x, y, 46); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      wg.fillStyle = g; wg.beginPath(); wg.arc(x, y, 46, 0, 7); wg.fill(); wipeTex.needsUpdate = true;
      const gx = Math.floor(u * 16), gy = Math.floor(v * 28);
      for (let dy = -2; dy <= 2; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = gx + dx, yy = gy + dy; if (xx >= 0 && xx < 16 && yy >= 0 && yy < 28 && !grid[yy * 16 + xx]) { grid[yy * 16 + xx] = 1; cover++; } }
    }
    const S = { scene, camera, hotspots: [], opened: -1 };
    const roam = ctx.visit?.mode === 'roam', G = ctx.game, N = ctx.visit?.night || 1;
    const P = explorer(S, camera, { pos: [0.2, 0, 4.2], yaw: 0, eye: 1.6, speed: 1.8, bounds: [{ rect: [-2.6, 0.75, 2.6, 4.6] }, { rect: [-0.5, -3.5, 0.5, 0.8] }] });
    floorPlane(S, 9, 6, 0, 2.5, 0); floorPlane(S, 2, 8, 0, -4, 0);
    const vio = violin(); vio.position.set(-1.75, 0.84, 0.3); vio.rotation.set(-Math.PI / 2 + 0.1, 0, 0.5); scene.add(vio);
    const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.26, 20), new THREE.MeshPhysicalMaterial({ color: 0x1a2a3a, roughness: 0.1, clearcoat: 1 })); vase.position.set(1.45, 0.94, 0.25); scene.add(vase);
    for (let k = 0; k < 5; k++) { const fr = rose(); fr.position.set(1.45 + Math.sin(k * 2.4) * 0.05, 1.08 + k * 0.02, 0.25 + Math.cos(k * 2.4) * 0.05); fr.rotation.set(Math.sin(k) * 0.4, k, Math.cos(k * 1.7) * 0.4); fr.scale.setScalar(0.9); fr.traverse((c) => { if (c.isMesh && c.material.sheen !== undefined && c.material.color.r > 0.3) c.material = c.material.clone(), c.material.color.setHex(0xe8d8c8); }); scene.add(fr); }
    const drawer = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.02), new THREE.MeshStandardMaterial({ color: 0x2e170c, roughness: 0.5 })); drawer.position.set(-1.55, 0.68, 0.61); scene.add(drawer);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), gold()); knob.position.set(-1.55, 0.68, 0.63); scene.add(knob);
    item(S, { id: 'violin', at: [-1.75, 0.9, 0.35], hr: 0.25, reach: 1.8, card: 'violin' });
    item(S, { id: 'flowers', at: [1.45, 1.15, 0.25], hr: 0.25, reach: 1.8, card: 'lotte' });
    if (roam) {
      ph.visible = false; phCandle.visible = false;
      const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.11, 14), new THREE.MeshPhysicalMaterial({ color: 0x8a6ab0, roughness: 0.05, transmission: 0.6, thickness: 0.05, clearcoat: 1 })); bottle.position.set(1.72, 0.865, 0.46); scene.add(bottle);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), new THREE.MeshStandardMaterial({ color: 0x5a1a20, roughness: 0.5 })); bulb.position.set(1.78, 0.9, 0.46); scene.add(bulb);
      let lit = true;
      item(S, { id: 'card', at: [1.5, 1.0, 0.36], hr: 0.12, gs: 0.1, reach: 1.6, label: { zh: '花束上的卡片', en: 'The card on the bouquet' }, verb: { zh: '读一读', en: 'Read it' }, use: (ctx, it) => { it.done = false; S.sayNow('card', 7); } });
      item(S, { id: 'candles', at: [-1.35, 1.1, 0.42], hr: 0.2, gs: 0.12, reach: 1.8, label: { zh: '化妆台上的蜡烛', en: 'Candles on the table' }, verb: { zh: '点亮 / 吹灭', en: 'Light / snuff' }, use: (ctx, it) => {
        it.done = false; lit = !lit; fl.visible = lit; cl.intensity = lit ? 4 : 0.4; cr.intensity = lit ? 4 : 0.4; ctx.audio.sfx(lit ? 'match' : 'blowout', { v: 0.4 }); if (lit) S.sayNow('candle', 4);
      } });
      item(S, { id: 'scent', at: [1.75, 0.92, 0.46], hr: 0.1, gs: 0.08, reach: 1.6, label: { zh: '香水瓶', en: 'Scent bottle' }, verb: { zh: '按一下', en: 'Press it' }, use: (ctx, it) => { it.done = false; S.sayNow('scent', 5); ctx.audio.sfx('whoosh', { dur: 0.6, f0: 3000, f1: 5000, f2: 3500, v: 0.05 }); } });
      if (N >= 2) item(S, { id: 'page2', at: [-1.95, 0.88, 0.45], hr: 0.12, gs: 0.1, reach: 1.6, quest: true, label: { zh: '小提琴盒', en: 'The violin case' }, verb: { zh: '摸一摸衬里', en: 'Feel the lining' }, once: true, when: () => !G.has('page2'), use: (ctx) => { G.page('page2'); S.sayNow('page', 5); } });
    }
    item(S, { id: 'drawer', at: [-1.55, 0.7, 0.66], hr: 0.2, reach: 1.6, letter: 'l3', once: true, when: () => !roam || !G.s.letters.includes('l3'), label: { zh: '化妆台抽屉', en: 'Dressing-table drawer' }, verb: { zh: '拉开', en: 'Open it' }, use: () => { drawer.position.z += 0.18; knob.position.z += 0.18; } });
    item(S, { id: 'rose', at: [1.0, 0.86, 0.42], hr: 0.15, reach: 1.6, card: 'rose' });
    item(S, { id: 'angel', at: [-0.9, MY + H + 0.15, 0.1], hr: 0.2, reach: 3, card: 'angel' });
    item(S, { id: 'trick', at: [0.8, MY + H * 0.62, 0.1], hr: 0.2, reach: 3, card: 'mirrortrick', when: () => S.t > 9 });
    S.enter = (ctx) => {
      if (roam) { ctx.audio.stopMusic(2); ctx.audio.amb('candles'); S.say('r1', 6); S.later(3, (ctx) => ctx.game.objective({ zh: '四处看看 · 想去别处就打开地图', en: 'Look around — open the map to go elsewhere' })); return; }
      ctx.audio.music('angel', { gain: 0.8, verb: 0.5 }); ctx.audio.amb('candles');
      S.say('l1', 7); S.say('l2', 7); S.say('l3', 6);
      S.later(3, (ctx) => { ctx.game.objective({ zh: '走到镜子前，在镜面上来回移动鼠标（或点击）擦掉雾气', en: 'Go up to the mirror and move the mouse over it (or click) to wipe the mist' }); S.goal = new THREE.Vector3(0, 0, 1.4); });
    };
    S.onUp = (ctx, e, click) => { if (!click || S.asked) return false; const h = ctx.pick(camera, [glass]); if (h) { for (let k = 0; k < 6; k++) paint(Math.min(1, Math.max(0, h.uv.x + (Math.random() - 0.5) * 0.3)), Math.min(1, Math.max(0, h.uv.y + (Math.random() - 0.5) * 0.25))); return true; } return false; };
    async function choose(ctx) {
      const r = await ctx.game.choice({ title: { zh: '镜子里的人向她伸出了手。', en: 'The man in the mirror holds out his hand.' }, options: [
        { id: 'take', label: { zh: '握住他的手', en: 'Take his hand' }, note: { zh: '跟着那个声音走', en: 'Follow the voice' } },
        { id: 'raoul', label: { zh: '喊劳尔', en: 'Call for Raoul' }, note: { zh: '他就在门外', en: 'He is just outside the door' } }] });
      ctx.game.flag('mirror', r);
      if (r === 'take') { ctx.game.rel('E', 1); ctx.game.rel('C', 1, true); } else { ctx.game.rel('R', 1); ctx.game.rel('C', -1, true); ctx.game.flag('raoulAlly', true); }
      S.chosen = true; S.opened = S.t; ctx.audio.sfx('glass', { n: 20, spread: 1.5, v: 0.05 }); ctx.audio.sfx('whoosh', { dur: 3, v: 0.3 });
      S.sayNow(r === 'take' ? 'take' : 'raoul', 6);
      ctx.game.objective({ zh: '穿过镜子：一直往前走', en: 'Step through the mirror — walk straight ahead' }); S.goal = new THREE.Vector3(0, 0, 0.1);
    }
    const lastP = new THREE.Vector2(9, 9);
    S.update = (dt, ctx) => {
      const t = S.t, P = ctx.pointer, Pl = S.player;
      // wipe with the pointer (hover or drag)
      const near = Math.hypot(Pl.pos.x, Pl.pos.z - 0) < 2.8;
      if (roam) { // the mist slowly closes over what you wrote
        if (Math.floor(t * 10) % 3 === 0) { wg.fillStyle = 'rgba(0,0,0,0.012)'; wg.fillRect(0, 0, 256, 448); wipeTex.needsUpdate = true; }
        if (cover > 60 && S.once('write')) S.sayNow('write', 5);
      }
      if (S.opened < 0 && !S.asked && near && (Math.abs(P.x - lastP.x) + Math.abs(P.y - lastP.y) > 0.002)) {
        lastP.set(P.x, P.y);
        const h = ctx.pick(camera, [glass]); if (h) { paint(h.uv.x, h.uv.y); if (Math.random() < 0.08) ctx.audio.sfx('whoosh', { dur: 0.5, f0: 2000, f1: 3500, f2: 2500, v: 0.04 }); }
      }
      if (ctx.Q.get('ph') === 'open' && S.opened < 0 && t > 4) cover = 999;
      const frac = cover / (16 * 28);
      const behindLit = roam ? 0 : smooth(5, 9, t);
      if (!roam && S.opened < 0 && !S.asked && frac > 0.22) { S.asked = true; S.wiped = t; ctx.game.objective(null); S.goal = null; S.later(2.5, choose); }
      const op = S.opened > 0 ? smooth(S.opened, S.opened + 3, t) : 0;
      glassMat.uniforms.uBehind.value = behindLit; glassMat.uniforms.uOpen.value = op; glassMat.uniforms.uTime.value = t;
      ph.userData.dis(1 - smooth(5, 9, t));
      if (S.opened > 0 && Pl.pos.z < 0.35 && S.once('go')) { ctx.audio.sfx('whoosh', { dur: 2.5, v: 0.3 }); ctx.next(); }
      phCandle.material.opacity = behindLit; phLight.intensity = behindLit * 3;
      passL.intensity = op * 6; for (let i = 0; i < arms.length; i++) armFl.userData.setLit(i, smooth(i * 0.3, i * 0.3 + 0.6, (t - S.opened) * (S.opened > 0 ? 1 : 0)));
      S.hint = S.opened < 0 && !S.asked && near ? 'wipe' : null;
      Pl.update(dt, ctx.keys); S.tickKit(dt, ctx); tickZones(S, ctx);
      S.dof = { focus: Math.max(1.2, camera.position.z + 0.5), aper: 0.22 };
      fl.material.uniforms.uWind.value = Math.sin(t * 0.7) * 0.2;
      tick(scene, t, dt);
      Object.assign(ctx.grade, { exposure: 1.15, sat: 0.95, vig: 0.7, grain: 0.05, old: 0, tint: [1, 0.93, 0.85], flash: [0, 0, 0], ca: 1, bloom: 0.85, bloomR: 0.6, bloomT: 0.8 });
    };
    return S;
  },
};
