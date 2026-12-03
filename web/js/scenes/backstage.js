import * as THREE from 'three';
import { dust, glow, tick, getEnv, smooth, lerp, gold, beam } from '../fx/core.js';
import { auditorium, velvet } from '../fx/auditorium.js';
import { stageSet } from './thinkofme.js';
import { ghostLight } from './gate.js';
import { explorer, item, floorPlane, talk } from '../game/kit.js';
import { npc } from '../fx/npc.js';

// On the stage, behind the curtain: fly ropes, painted backdrops, the footlights, the prompter's box.
function painting(kind) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 640; const g = c.getContext('2d');
  const grad = (y0, y1, a, b) => { const l = g.createLinearGradient(0, y0, 0, y1); l.addColorStop(0, a); l.addColorStop(1, b); return l; };
  if (kind === 0) { // Faust: Marguerite's garden at dusk
    g.fillStyle = grad(0, 640, '#2a3448', '#6a5038'); g.fillRect(0, 0, 1024, 640);
    g.fillStyle = 'rgba(255,220,160,.35)'; g.beginPath(); g.arc(760, 170, 70, 0, 7); g.fill();
    g.fillStyle = '#1e2a1c'; for (let i = 0; i < 14; i++) { g.beginPath(); g.ellipse(i * 80 + 20, 470 + Math.sin(i) * 20, 90, 140, 0, 0, 7); g.fill(); }
    g.fillStyle = '#3a2a1c'; g.fillRect(420, 300, 200, 260); g.fillStyle = '#c8a060'; g.fillRect(470, 360, 40, 60); g.fillRect(530, 360, 40, 60);
    g.fillStyle = '#a03040'; for (let i = 0; i < 60; i++) { g.beginPath(); g.arc(Math.random() * 1024, 520 + Math.random() * 110, 5, 0, 7); g.fill(); }
  } else if (kind === 1) { // Le Prophète: the cathedral of Münster
    g.fillStyle = grad(0, 640, '#14100c', '#4a3a28'); g.fillRect(0, 0, 1024, 640);
    g.fillStyle = '#2a2018'; for (let i = 0; i < 6; i++) { g.fillRect(80 + i * 170, 120, 46, 520); g.beginPath(); g.moveTo(80 + i * 170, 120); g.quadraticCurveTo(165 + i * 170, 10, 250 + i * 170, 120); g.lineWidth = 30; g.strokeStyle = '#2a2018'; g.stroke(); }
    g.fillStyle = 'rgba(255,200,120,.25)'; g.beginPath(); g.arc(512, 200, 90, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,210,140,.5)'; g.lineWidth = 3; for (let k = 0; k < 12; k++) { g.beginPath(); g.moveTo(512, 200); g.lineTo(512 + Math.cos(k / 12 * 6.28) * 90, 200 + Math.sin(k / 12 * 6.28) * 90); g.stroke(); }
  } else { // Roméo et Juliette: the balcony under the moon
    g.fillStyle = grad(0, 640, '#0c1428', '#2a2a40'); g.fillRect(0, 0, 1024, 640);
    g.fillStyle = 'rgba(240,240,255,.8)'; g.beginPath(); g.arc(240, 140, 46, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 80; i++) g.fillRect(Math.random() * 1024, Math.random() * 300, 2, 2);
    g.fillStyle = '#3a3448'; g.fillRect(560, 120, 300, 520); g.fillStyle = '#1a1624'; g.fillRect(600, 300, 220, 30);
    for (let i = 0; i < 10; i++) g.fillRect(606 + i * 22, 330, 8, 50);
    g.fillStyle = '#e8c070'; g.fillRect(660, 180, 100, 110);
    g.fillStyle = '#1a2418'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(i * 70, 600, 80, 120, 0, 0, 7); g.fill(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(16, 10), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, side: THREE.DoubleSide }));
}
const NAMES = [{ zh: '《浮士德》：玛格丽特的花园', en: 'Faust: Marguerite’s garden' }, { zh: '《先知》：明斯特大教堂', en: 'Le Prophète: Münster cathedral' }, { zh: '《罗密欧与朱丽叶》：阳台', en: 'Roméo et Juliette: the balcony' }];

export default {
  id: 'backstage', act: 'BACKSTAGE', num: '', mixDur: 2.4,
  build(ctx) {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x030202); scene.environment = getEnv(ctx.renderer);
    scene.fog = new THREE.FogExp2(0x050403, 0.03);
    const camera = new THREE.PerspectiveCamera(50, ctx.aspect, 0.05, 160);
    const S = { scene, camera, hotspots: [] };
    const G = ctx.game, N = ctx.visit?.night || 1;
    const A = auditorium(); scene.add(A.group); A.setHouse(0.04); A.sheets.visible = false;
    const { bd, ch, STAGE_Y } = stageSet(scene, A); ch.group.visible = false; bd.visible = false;
    const P = explorer(S, camera, { pos: [1.5, 0, -2.0], yaw: Math.PI * 0.85, eye: 1.62, speed: 2.2, bounds: [{ rect: [-6.8, -11.5, 6.8, 0.6] }], floorY: () => STAGE_Y });
    floorPlane(S, 16, 14, 0, -5, STAGE_Y);
    P.face(new THREE.Vector3(-3, STAGE_Y + 2, -9), 0.5); P.yaw = P.lookYaw; P.pitch = P.lookPitch;
    const stageFloor = new THREE.Mesh(new THREE.PlaneGeometry(16, 14), new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: 0.75 })); stageFloor.rotation.x = -Math.PI / 2; stageFloor.position.set(0, STAGE_Y + 0.002, -5); scene.add(stageFloor);
    // painted backdrops hanging in the flies; the rope brings the next one down
    const drops = [0, 1, 2].map((k) => { const m = painting(k); m.position.set(0, k === 0 ? STAGE_Y + 5 : STAGE_Y + 16, -11.6 + k * 0.05); scene.add(m); return m; });
    let cur = 0, dropT = -1, prev = -1;
    // the pin rail: ropes, belaying pins, sandbags (stage left)
    const rope = new THREE.MeshStandardMaterial({ color: 0x8a7458, roughness: 0.9 }), wood = new THREE.MeshStandardMaterial({ color: 0x3a2414, roughness: 0.6 });
    const railG = new THREE.Group(); railG.position.set(-6.6, STAGE_Y, -5); scene.add(railG);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 6), wood); rail.position.set(0, 1.0, 0); railG.add(rail);
    for (let i = 0; i < 14; i++) { const z = -2.8 + i * 0.43; const r = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 14, 5), rope); r.position.set(0.02, 7.5, z); railG.add(r); const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 6), wood); pin.rotation.z = Math.PI / 2; pin.position.set(0.1, 1.0, z); railG.add(pin); }
    const bags = []; for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshStandardMaterial({ color: 0x6a5a40, roughness: 0.95 })); b.scale.set(1, 1.3, 1); b.position.set(0.15, 2.4 + i * 0.6, -2 + i * 1.1); railG.add(b); bags.push(b); }
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.01, 6, 12, Math.PI), new THREE.MeshStandardMaterial({ color: 0x222, metalness: 0.8, roughness: 0.4 })); hook.position.set(0.1, 1.7, 2.2); railG.add(hook);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.06, 14), new THREE.MeshStandardMaterial({ color: 0x2a2620, roughness: 0.9 })); cap.position.set(0.14, 1.62, 2.2); cap.rotation.z = 0.5; cap.visible = N >= 2; railG.add(cap);
    // the work light; a weak wash; footlights (off until you switch them on)
    const gl = ghostLight(); gl.position.set(2.8, STAGE_Y, -6.5); scene.add(gl);
    const fls = scene.children.filter((o) => o.isGroup && o !== ch.group && o.children.some((c) => c.isInstancedMesh));
    let footOn = false; fls.forEach((f) => (f.visible = false));
    const footL = new THREE.SpotLight(0xffc98a, 0, 30, 0.9, 0.7, 1.3); footL.position.set(0, STAGE_Y + 0.3, 1.0); footL.target.position.set(0, STAGE_Y + 3, -10); scene.add(footL, footL.target);
    const wash = new THREE.SpotLight(0xfff0d8, 70, 30, 0.7, 0.7, 1.2); wash.position.set(0, STAGE_Y + 12, -2); wash.target.position.set(0, STAGE_Y, -8); scene.add(wash, wash.target);
    scene.add(new THREE.HemisphereLight(0x4a4a58, 0x100a06, 0.35));
    // props table: Mephistopheles' feathered hat, a sword
    const tbl = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 0.7), wood); tbl.position.set(4.8, STAGE_Y + 0.85, -6.5); scene.add(tbl);
    const legs = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.82, 0.6), new THREE.MeshStandardMaterial({ color: 0x1a0e08, roughness: 0.8 })); legs.position.set(4.8, STAGE_Y + 0.41, -6.5); scene.add(legs);
    const hat = new THREE.Group(); hat.position.set(4.5, STAGE_Y + 0.9, -6.5); scene.add(hat);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.12, 16), velvet(0x5a0808)); crown.position.y = 0.06; hat.add(crown);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.015, 20), velvet(0x3a0606)); hat.add(brim);
    const feather = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.4, 6), new THREE.MeshStandardMaterial({ color: 0xc02020, roughness: 0.6 })); feather.position.set(0.08, 0.2, 0); feather.rotation.z = -0.6; hat.add(feather);
    const sword = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.02, 0.04), gold({ color: 0xc8c8d0, rough: 0.2 })); sword.position.set(5.1, STAGE_Y + 0.9, -6.4); sword.rotation.y = 0.3; scene.add(sword);
    // the prompter's box at the front of the stage
    const pbox = new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x241208, roughness: 0.7, side: THREE.DoubleSide })); pbox.scale.set(1, 0.6, 0.8); pbox.position.set(0, STAGE_Y, 0.2); scene.add(pbox);
    const D = dust(2500, new THREE.Box3(new THREE.Vector3(-7, STAGE_Y, -12), new THREE.Vector3(7, STAGE_Y + 12, 2)), { size: 40, base: 0.03 }); scene.add(D);
    scene.updateMatrixWorld(true);

    // ---------- people & things ----------
    let bq = null;
    if (N <= 1) {
      bq = npc('buquet'); bq.position.set(-5.6, STAGE_Y, -4.2); scene.add(bq);
      talk(S, { id: 'buquet', at: [-5.6, STAGE_Y + 1.2, -4.2], hr: 0.6, label: { zh: '布景工头布凯', en: 'Buquet, the chief stagehand' }, lines: ['bq1', 'bq2', 'bq3'], dur: 7, onLine: () => G.seen('buquet') });
    } else {
      item(S, { id: 'cap', at: [-6.46, STAGE_Y + 1.62, -2.8], hr: 0.2, gs: 0.12, reach: 2.2, label: { zh: '钩子上的帽子', en: 'A cap on a hook' }, card: 'buquet', use: (ctx, it) => { S.sayNow('bqgone', 6); G.seen('buquet'); } });
    }
    item(S, { id: 'rope', at: [-6.5, STAGE_Y + 1.3, -5], hr: 0.5, reach: 2.4, label: { zh: '吊杆的绳子', en: 'A fly rope' }, verb: { zh: '拉下一幅布景', en: 'Bring in the next backdrop' }, use: (ctx, it) => {
      it.done = false; if (dropT >= 0 && S.t - dropT < 4) return;
      prev = cur; cur = (cur + 1) % 3; dropT = S.t; ctx.audio.sfx('rattle', { v: 0.25 }); ctx.audio.sfx('whoosh', { dur: 3, v: 0.15 });
      S.sayNow('rope', 3); S.later(3.2, () => { S.sayNow(NAMES[cur], 4); }); G.seen('flies');
    } });
    item(S, { id: 'flies', at: [-6.3, STAGE_Y + 4.5, -3], hr: 0.6, reach: 99, card: 'flies' });
    item(S, { id: 'foot', at: [0, STAGE_Y + 0.25, 1.0], hr: 0.4, reach: 2.6, label: { zh: '脚灯开关', en: 'The footlight valve' }, verb: { zh: '开 / 关', en: 'On / off' }, use: (ctx, it) => {
      it.done = false; footOn = !footOn; fls.forEach((f) => (f.visible = footOn)); ctx.audio.sfx(footOn ? 'match' : 'blowout', { v: 0.3 }); S.sayNow(footOn ? 'foot' : 'footoff', 4);
    } });
    item(S, { id: 'hat', at: [4.5, STAGE_Y + 1.0, -6.5], hr: 0.25, gs: 0.12, reach: 2, label: { zh: '道具桌上的帽子', en: 'A hat on the props table' }, verb: { zh: '戴上试试', en: 'Try it on' }, use: (ctx, it) => { it.done = false; S.sayNow('hat', 5); ctx.audio.sfx('cloth'); } });
    item(S, { id: 'page1', at: [0, STAGE_Y + 0.35, 0.2], hr: 0.3, gs: 0.12, reach: 2.2, quest: true, label: { zh: '提词箱', en: 'The prompter’s box' }, verb: { zh: '往里看', en: 'Look inside' }, once: true, when: () => !G.has('page1'), use: (ctx) => { G.page('page1'); S.sayNow('page', 5); } });
    item(S, { id: 'l8', at: [-6.45, STAGE_Y + 1.9, -6.6], hr: 0.18, reach: 2.2, letter: 'l8', once: true, when: () => !G.s.letters.includes('l8'), label: { zh: '别在绳子上的信', en: 'A letter pinned to a rope' } });

    S.enter = (ctx) => {
      ctx.audio.stopMusic(2); ctx.audio.amb('room');
      S.say('r1', 6);
      S.later(3, (ctx) => ctx.game.objective({ zh: '四处看看 · 想去别处就打开地图', en: 'Look around — open the map to go elsewhere' }));
    };
    S.update = (dt, ctx) => {
      const t = S.t;
      if (dropT >= 0) {
        const k = smooth(dropT, dropT + 3.2, t);
        drops.forEach((d, i) => { const up = STAGE_Y + 16, down = STAGE_Y + 5; if (i === cur) d.position.y = lerp(up, down, k); else if (i === prev) d.position.y = lerp(down, up, k); else d.position.y = up; });
        bags.forEach((b, i) => (b.position.y = 2.4 + i * 0.6 + Math.sin(k * Math.PI) * 0.6 * (i % 2 ? 1 : -1)));
      }
      footL.intensity = footOn ? 110 : 0;
      gl.userData.flick(t);
      P.update(dt, ctx.keys); S.tickKit(dt, ctx);
      S.hint = S.kt() > 1 && S.kt() < 10 ? 'move' : null;
      S.dof = { focus: 5, aper: 0.12 };
      tick(scene, t, dt);
      Object.assign(ctx.grade, { exposure: 1.1, sat: 0.9, vig: 0.68, grain: 0.05, old: 0, tint: [1, 0.94, 0.86], flash: [0, 0, 0], ca: 1, bloom: 0.75, bloomR: 0.55, bloomT: 0.88 });
    };
    return S;
  },
};
