import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dust, glow, tick, damp, getEnv, smooth, ease, clamp, lerp, rnd, gold } from '../fx/core.js';
import { rose } from '../fx/props.js';
import { figure } from '../fx/figure.js';
import { actor } from '../fx/actor.js';
import { explorer, item, floorPlane, zone, tickZones } from '../game/kit.js';
import { NOISE } from '../glsl.js';
import { APOLLO } from '../figures.js';

// The roof of the Opéra, winter night. Two lovers; Apollo's lyre; someone listening.
function skyMat() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { uTime: { value: 0 } },
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: /* glsl */`uniform float uTime; varying vec3 vD; ${NOISE}
      void main(){ float h = vD.y;
        vec3 c = mix(vec3(.035,.04,.06), vec3(.008,.01,.02), smoothstep(0.,.6,h));
        c += vec3(.12,.09,.07)*smoothstep(.15,-.02,h);             // city glow on the horizon
        float cl = fbm(vec3(vD.xz/(h+.25)*2., uTime*.01)); c += vec3(.05,.05,.07)*smoothstep(.45,.8,cl)*smoothstep(0.,.3,h);
        vec3 m = normalize(vec3(-.5,.42,-.75)); float md = max(dot(vD,m),0.); c += vec3(.5,.55,.65)*pow(md,900.)*2. + vec3(.1,.11,.14)*pow(md,20.);
        gl_FragColor = vec4(c,1.); }`,
  });
}
function city() {
  const roofs = [], wins = [];
  for (let i = 0; i < 260; i++) {
    const a = rnd(-1.4, 1.4), r = rnd(30, 140), x = Math.sin(a) * r, z = -Math.cos(a) * r - 10;
    const w = rnd(8, 22), d = rnd(8, 16), h = rnd(10, 22), y0 = -26;
    const b = new THREE.BoxGeometry(w, h, d).translate(x, y0 + h / 2, z); b.rotateY(0); roofs.push(b.toNonIndexed());
    const m = new THREE.CylinderGeometry(0.0001, w * 0.62, 4, 4, 1); m.rotateY(Math.PI / 4); m.scale(1, 1, d / w); m.translate(x, y0 + h + 2, z); roofs.push(m.toNonIndexed());
    for (let k = 0; k < 3; k++) roofs.push(new THREE.BoxGeometry(0.7, 2.2, 0.7).translate(x + rnd(-w / 2.5, w / 2.5), y0 + h + 2.5, z + rnd(-d / 3, d / 3)).toNonIndexed());
    for (let k = 0; k < 10; k++) if (Math.random() < 0.35) wins.push([x + rnd(-w / 2, w / 2), y0 + rnd(2, h - 1), z + d / 2 + 0.05]);
  }
  const mesh = new THREE.Mesh(mergeGeometries(roofs), new THREE.MeshStandardMaterial({ color: 0x23262c, roughness: 0.9 }));
  const wg = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.9, 1.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.5, 0.7) }), wins.length);
  const M = new THREE.Matrix4(); wins.forEach(([x, y, z], i) => { M.makeTranslation(x, y, z); wg.setMatrixAt(i, M); });
  const G = new THREE.Group(); G.add(mesh, wg); return G;
}
function snow(n = 6000) {
  const g = new THREE.BufferGeometry(); const p = new Float32Array(n * 3), r = new Float32Array(n);
  for (let i = 0; i < n; i++) { p[i * 3] = rnd(-14, 14); p[i * 3 + 1] = rnd(0, 14); p[i * 3 + 2] = rnd(-16, 8); r[i] = Math.random(); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aR', new THREE.BufferAttribute(r, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: { value: 0 }, uWind: { value: 0.4 } },
    vertexShader: `attribute float aR; uniform float uTime, uWind; varying float vA;
      void main(){ vec3 p = position; p.y = mod(p.y - uTime*(.5+aR*.6), 14.); p.x += sin(uTime*.7+aR*30.)*.3 + uWind*uTime*(.3+aR*.3); p.x = mod(p.x+14., 28.)-14.;
        vec4 mv = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*mv; gl_PointSize = min((1.5+aR*2.5)*10./-mv.z, 6.); vA = (.3+.45*aR)*smoothstep(1.,3.,-mv.z); }`,
    fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(vec3(.85,.88,.95), smoothstep(.5,.1,d)*vA); }` });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.userData.update = (t) => (m.uniforms.uTime.value = t); return pts;
}

export default {
  id: 'roof', act: 'ACT I', num: 'I · 5', mixDur: 3,
  build(ctx) {
    const scene = new THREE.Scene(); scene.environment = getEnv(ctx.renderer);
    scene.fog = new THREE.FogExp2(0x0a0c12, 0.012);
    const camera = new THREE.PerspectiveCamera(38, ctx.aspect, 0.05, 400);
    const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), skyMat()); scene.add(sky);
    scene.add(city());
    // the roof terrace: zinc covered in snow, a stone balustrade at the edge
    const terrace = new THREE.Mesh(new THREE.PlaneGeometry(26, 22), new THREE.MeshStandardMaterial({ color: 0x5a5f68, roughness: 0.9 })); terrace.rotation.x = -Math.PI / 2; terrace.position.z = -4; scene.add(terrace);
    const bal = []; for (let i = 0; i < 60; i++) bal.push(new THREE.CylinderGeometry(0.07, 0.09, 0.8, 8).translate(-12 + i * 0.4, 0.4, -12.5).toNonIndexed());
    bal.push(new THREE.BoxGeometry(24.4, 0.14, 0.32).translate(0, 0.87, -12.5).toNonIndexed());
    scene.add(new THREE.Mesh(mergeGeometries(bal), new THREE.MeshStandardMaterial({ color: 0x8a8580, roughness: 0.8 })));
    // Apollo with the golden lyre, on the gable
    // the stage-house gable, with Apollo on its apex
    const gs = new THREE.Shape(); gs.moveTo(-7, 0); gs.lineTo(7, 0); gs.lineTo(1.7, 4.6); gs.lineTo(-1.7, 4.6); gs.lineTo(-7, 0);
    const gable = new THREE.Mesh(new THREE.ExtrudeGeometry(gs, { depth: 1.2, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: 0x3a3a3e, roughness: 0.85 }));
    gable.position.set(-7.5, 0, -15); gable.rotation.y = 0.35; scene.add(gable);
    const apex = new THREE.Vector3(-7.5, 4.6, -14.4).add(new THREE.Vector3(Math.sin(0.35) * 0.6, 0, Math.cos(0.35) * 0.6));
    const apollo = figure(APOLLO, { mode: 'shadow', height: 7.5, count: 90000, color: 0x7a6a50, lineColor: 0x8a7a60, hiColor: 0xffc860, size: 2.2, form: 1, rimK: 0.7, silA: 0.97, silColor: 0x050608, sway: 0, wHi: 8 });
    apollo.position.copy(apex); apollo.rotation.y = 0.35; scene.add(apollo);
    const lyreGlow = glow(0xffc86a, 4, 0.35); lyreGlow.position.copy(apex).add(new THREE.Vector3(0, 7.1, 0.2)); scene.add(lyreGlow);
    // the lovers, and the Phantom behind the statue
    const raoul = actor('couple_embrace', { dis: 1 }); raoul.position.set(0.4, 0, -3.0); raoul.rotation.y = 0.35; scene.add(raoul);
    const chr = actor('none'); chr.position.set(0.52, 0, -2.66); chr.rotation.y = 0.35 + Math.PI; scene.add(chr);
    const couple = raoul;
    const ph = actor('phantom_stand', { dis: 1, rim: 0x2a3448 }); ph.position.set(-5.4, 0, -11.0); ph.rotation.y = 0.9; scene.add(ph);
    // a telescope at the balustrade, and the beehives
    const tele = new THREE.Group(); tele.position.set(4.2, 0, -11.8); scene.add(tele);
    const brass = gold({ rough: 0.35 });
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.1, 16), brass); tube.rotation.x = Math.PI / 2 - 0.25; tube.position.y = 1.3; tele.add(tube);
    for (let i = 0; i < 3; i++) { const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.3, 6), new THREE.MeshStandardMaterial({ color: 0x2a1a10 })); const a = i * 2.1; lg.position.set(Math.cos(a) * 0.2, 0.6, Math.sin(a) * 0.2); lg.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3); tele.add(lg); }
    const hives = new THREE.Group(); hives.position.set(7.2, 0, -10.6); scene.add(hives);
    for (let k = 0; k < 3; k++) { const hv = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.45), new THREE.MeshStandardMaterial({ color: 0x8a7a5a, roughness: 0.8 })); hv.position.set(k * 0.7, 0.3, 0); hives.add(hv); const lid = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.06, 0.52), new THREE.MeshStandardMaterial({ color: 0x5a4a3a })); lid.position.set(k * 0.7, 0.63, 0); hives.add(lid); }
    const r = rose(); r.position.set(1.6, 0.03, -1.8); r.rotation.set(Math.PI / 2, 0, 0.6); r.scale.setScalar(2.2); scene.add(r);
    const roseHit = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); roseHit.position.copy(r.position); scene.add(roseHit);
    // petals blown by the wind
    const pn = 140, pg = new THREE.BufferGeometry(), pp = new Float32Array(pn * 3), pv = [];
    for (let i = 0; i < pn; i++) { pp.set([r.position.x, 0.1, r.position.z], i * 3); pv.push(new THREE.Vector3(rnd(-1, 1.5), rnd(0.5, 2.5), rnd(-2, 0.5))); }
    pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
    const petals = new THREE.Points(pg, new THREE.PointsMaterial({ color: new THREE.Color(0.5, 0.02, 0.04), size: 0.07, transparent: true, opacity: 0, depthWrite: false })); scene.add(petals);
    const sn = snow(); scene.add(sn);
    const moon = new THREE.DirectionalLight(0x9fb0d0, 0.9); moon.position.set(-5, 8, -8); scene.add(moon);
    const warm = new THREE.PointLight(0xffb070, 4, 12, 1.6); warm.position.set(2, 2.5, -1); scene.add(warm);
    const hemi = new THREE.HemisphereLight(0x3a4458, 0x101014, 0.18); scene.add(hemi);

    const S = { scene, camera, hotspots: [], blown: -1 };
    const roam = ctx.visit?.mode === 'roam', G = ctx.game;
    if (roam) { raoul.visible = false; ph.visible = false; r.visible = false; }
    const Pl = explorer(S, camera, { pos: [3.2, 0, 4.5], yaw: 0.25, eye: 1.62, speed: 2.0, bounds: [{ rect: [-6.5, -11.9, 9.5, 6.5] }] });
    floorPlane(S, 26, 22, 0, -4, 0);
    item(S, { id: 'apollo', at: apex.clone().add(new THREE.Vector3(0.2, 6.8, 0)), hr: 1.2, reach: 99, card: 'apollo' });
    if (!roam) item(S, { id: 'raoul', at: [0.3, 1.6, -3.0], hr: 0.5, reach: 3.5, card: 'raoul' });
    item(S, { id: 'hive', at: [7.9, 0.75, -10.6], hr: 0.6, reach: 2.4, letter: 'l6', once: true, when: () => !roam || !G.s.letters.includes('l6'), label: { zh: '蜂箱', en: 'The beehives' } });
    // footprints in the snow behind you (free visits)
    const prints = [], printGeo = new THREE.CircleGeometry(0.07, 10), printMat = new THREE.MeshBasicMaterial({ color: 0x1a2030, transparent: true, opacity: 0.55, depthWrite: false });
    let lastPrint = null, foot = 0;
    if (roam) {
      item(S, { id: 'lyre', at: apex.clone().add(new THREE.Vector3(0.6, 5.6, 0.4)), hr: 0.8, reach: 99, label: { zh: '阿波罗的竖琴', en: 'Apollo’s lyre' }, verb: { zh: '拨一下', en: 'Pluck it' }, use: (ctx, it) => {
        it.done = false; S.sayNow('lyre', 6); const n = ctx.audio.now; [62, 66, 69, 74, 78].forEach((m, i) => ctx.audio.pad([m], n + i * 0.18, 2.4, 0.05, ctx.audio.sfxBus, { att: 0.01, rel: 2.2, lp: 3200 })); ctx.audio.sfx('wind', { v: 0.2 });
      } });
      item(S, { id: 'page3', at: new THREE.Vector3(-5.3, 0.55, -10.9), hr: 0.3, gs: 0.12, reach: 2.2, quest: true, label: { zh: '雕像底座的缝', en: 'A crack in the plinth' }, verb: { zh: '伸手摸摸', en: 'Reach in' }, once: true, when: () => !G.has('page3'), use: (ctx) => { G.page('page3'); S.sayNow('page', 5); } });
    }
    item(S, { id: 'bees', at: [8.6, 0.9, -10.4], hr: 0.4, reach: 2.6, card: 'bees', gs: 0.14 });
    item(S, { id: 'tele', at: [4.2, 1.45, -11.6], hr: 0.4, reach: 2.2, label: { zh: '望远镜', en: 'The telescope' }, verb: { zh: '看看巴黎', en: 'Look at Paris' }, card: 'noeiffel', use: (ctx) => { S.scope = true; Pl.shot({ look: [26, 4, -70], fov: 14, speed: 2 }); S.later(1.4, () => { if (S.scope) S.sayNow('scope', 7); }); } });
    item(S, { id: 'rose', at: roseHit.position.clone().add(new THREE.Vector3(0, 0.1, 0)), hr: 0.55, walk: false, reach: 2.4, label: { zh: '雪地里的玫瑰', en: 'A rose in the snow' }, verb: { zh: '拾起它', en: 'Pick it up' }, once: true, when: () => !roam, use: (ctx) => blow(ctx) });
    S.onUp = (ctx, e, click) => { if (S.scope && click) { S.scope = false; Pl.shot(null); return true; } return false; };
    if (!roam) zone(S, [-4.6, 0, -9.6], 2.8, (ctx) => meet(ctx));
    async function meet(ctx) {
      if (S.met) return; S.met = true; S.goal = null; ctx.game.objective(null); Pl.locked = true; Pl.shot({ look: ph.position.clone().add(new THREE.Vector3(0, 1.6, 0)), fov: 30, speed: 1.4 });
      S.sayNow('found', 5); await new Promise((r) => setTimeout(r, 2800));
      const r = await ctx.game.choice({ title: { zh: '雕像底下，他一个人站在雪里。', en: 'At the foot of the statue, he stands alone in the snow.' }, options: [
        { id: 'stay', label: { zh: '走过去，陪他站一会儿', en: 'Go and stand beside him' }, note: { zh: '什么也不说', en: 'Say nothing' } },
        { id: 'go', label: { zh: '假装没看见', en: 'Pretend you did not see' }, note: { zh: '回到那对恋人身边', en: 'Go back to the lovers' } }] });
      ctx.game.flag('roof', r); if (r === 'stay') { ctx.game.rel('E', 1); ctx.game.flag('roofStay', true); } else { ctx.game.rel('R', 1); ctx.game.flag('knowsEngagement', true); }
      S.sayNow(r === 'stay' ? 'stayed' : 'left', 6); Pl.shot(null); Pl.locked = false;
      ctx.game.objective({ zh: '雪地里有一枝玫瑰：点击拾起', en: 'There is a rose in the snow — click to pick it up' }); S.goal = roseHit.position.clone();
    }
    S.enter = (ctx) => {
      if (roam) { ctx.audio.stopMusic(2); ctx.audio.amb('windrec', { gain: 0.6 }); S.say('r1', 6); S.later(3, (ctx) => ctx.game.objective({ zh: '四处看看 · 想去别处就打开地图', en: 'Look around — open the map to go elsewhere' })); return; }
      ctx.audio.music('roof', { gain: 0.8, verb: 0.4 }); ctx.audio.amb('windrec', { gain: 0.6 });
      S.say('l1', 7); S.say('l2', 8.5); S.say('l3', 6);
      S.later(4, (ctx) => { ctx.game.objective({ zh: '雕像下的阴影里好像有人：走过去', en: 'Someone is in the shadow under the statue — go there' }); S.goal = new THREE.Vector3(-4.6, 0, -9.6); });
    };
    function blow(ctx) { if (S.blown > 0) return; S.goal = null; S.blown = S.t; ctx.game.objective(null); ctx.audio.sfx('wind'); ctx.audio.stopMusic(3); ctx.audio.sfx('scream', { delay: 2.2 }); S.later(2, (ctx) => S.sayNow('heard', 6)); S.later(9, (ctx) => ctx.next()); }
    S.update = (dt, ctx) => {
      const t = S.t, P = ctx.pointer, u = S.blown > 0 ? t - S.blown : -1;
      raoul.userData.dis(1 - smooth(1, 6, t)); chr.userData.dis(1 - smooth(1.5, 6.5, t));
      ph.userData.dis(1 - smooth(8, 13, t) + (u > 2 ? smooth(4, 8, u) : 0));
      if (u >= 0) {
        r.visible = u < 0.4; petals.material.opacity = 1 - smooth(4, 8, u);
        const a = pg.attributes.position.array; for (let i = 0; i < pn; i++) { const v = pv[i]; a[i * 3] += (v.x + 2.5) * dt * Math.min(1, u * 2); a[i * 3 + 1] += v.y * dt * Math.exp(-u * 0.4) * 0.8 + Math.sin(t * 3 + i) * 0.01; a[i * 3 + 2] += v.z * dt; }
        pg.attributes.position.needsUpdate = true;
        sn.material.uniforms.uWind.value = 0.4 + smooth(0, 3, u) * 2.5;
      }
      Pl.update(dt, ctx.keys); S.tickKit(dt, ctx); tickZones(S, ctx);
      if (roam) { // leave footprints
        const p = Pl.pos; if (!lastPrint || Math.hypot(p.x - lastPrint.x, p.z - lastPrint.z) > 0.42) {
          const f = new THREE.Mesh(printGeo, printMat); f.rotation.x = -Math.PI / 2; f.scale.set(0.8, 1.4, 1); const side = (foot++ % 2 ? 1 : -1) * 0.1;
          f.position.set(p.x + Math.cos(Pl.yaw) * side, 0.012, p.z - Math.sin(Pl.yaw) * side); f.rotation.z = Pl.yaw; scene.add(f); prints.push(f); lastPrint = p.clone();
          if (prints.length > 160) scene.remove(prints.shift());
        }
      }
      S.dof = { focus: S.scope ? 60 : 5, aper: 0.15 };
      sky.material.uniforms.uTime.value = t;
      tick(scene, t, dt);
      Object.assign(ctx.grade, { exposure: 1.0, sat: 0.8, vig: 0.65, grain: 0.05, old: 0, tint: [0.9, 0.95, 1.05], flash: [0, 0, 0], ca: 1, bloom: 0.8, bloomR: 0.6, bloomT: 0.8 });
    };
    return S;
  },
};
