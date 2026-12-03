import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { NOISE } from '../glsl.js';
import { gold, glow, rnd, finishBuild } from './core.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Ornament relief painted on a canvas: used as bump map for the gilt parapets.
let ORN = null;
export function ornamentTex() {
  if (ORN) return ORN;
  const W = 512, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = '#5a5a5a'; g.fillRect(0, 0, W, H);
  const bead = (y) => { for (let x = 6; x < W; x += 12) { const r = g.createRadialGradient(x - 1, y - 1, 0, x, y, 5); r.addColorStop(0, '#fff'); r.addColorStop(1, '#5a5a5a'); g.fillStyle = r; g.beginPath(); g.arc(x, y, 4.5, 0, 7); g.fill(); } };
  g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, W, 18); g.fillRect(0, H - 18, W, 18); bead(28); bead(H - 28);
  g.fillStyle = '#383838'; g.fillRect(0, 36, W, 3); g.fillRect(0, H - 39, W, 3);
  // central cartouche
  const cx = W / 2, cy = H / 2; const r = g.createRadialGradient(cx - 10, cy - 10, 5, cx, cy, 70); r.addColorStop(0, '#f2f2f2'); r.addColorStop(0.7, '#8a8a8a'); r.addColorStop(1, '#3a3a3a');
  g.fillStyle = r; g.beginPath(); g.ellipse(cx, cy, 52, 62, 0, 0, 7); g.fill();
  g.strokeStyle = '#d0d0d0'; g.lineWidth = 5; g.beginPath(); g.ellipse(cx, cy, 60, 70, 0, 0, 7); g.stroke();
  // acanthus scrolls either side
  g.lineCap = 'round';
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      g.lineWidth = 14 - k * 4; g.strokeStyle = k ? '#c8c8c8' : '#a8a8a8';
      g.beginPath(); g.moveTo(cx + s * 70, cy + 10);
      g.bezierCurveTo(cx + s * 120, cy + 60 - k * 6, cx + s * 170, cy - 60 + k * 8, cx + s * 220, cy - 10);
      g.bezierCurveTo(cx + s * 245, cy + 20, cx + s * 215, cy + 45, cx + s * 198, cy + 18); g.stroke();
    }
    for (let i = 0; i < 7; i++) { const x = cx + s * (95 + i * 20), y = cy + Math.sin(i * 1.2) * 30; const rr = g.createRadialGradient(x, y - 3, 0, x, y, 12); rr.addColorStop(0, '#eee'); rr.addColorStop(1, 'rgba(90,90,90,0)'); g.fillStyle = rr; g.beginPath(); g.ellipse(x, y, 13, 8, s * 0.6, 0, 7); g.fill(); }
  }
  ORN = new THREE.CanvasTexture(c); ORN.wrapS = ORN.wrapT = THREE.RepeatWrapping; ORN.anisotropy = 8;
  return ORN;
}

// velvet: diffuse + soft sheen at grazing angles
export function velvet(color = 0x6e0a10, o = {}) {
  return new THREE.MeshPhysicalMaterial({ color, roughness: 0.85, sheen: 1, sheenRoughness: 0.45, sheenColor: new THREE.Color(o.sheen ?? 0xff5a4a), envMapIntensity: 0.2, side: o.side ?? THREE.FrontSide });
}

// Horseshoe auditorium with four tiers of boxes, stalls, proscenium and painted ceiling.
export function auditorium(o = {}) {
  return finishBuild(prepareAuditorium(o));
}
export function* prepareAuditorium(o = {}) {
  const G = new THREE.Group();
  const orn = ornamentTex();
  const giltMat = gold({ rough: 0.36, env: 1.1, extra: { bumpMap: orn, bumpScale: 2.2 } });
  const plainGilt = gold({ rough: 0.4, env: 1 });
  const redMat = velvet(0x4a070b); redMat.emissive = new THREE.Color(0x2c0405); redMat.emissiveIntensity = 0;
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1a0d08, roughness: 0.9 });
  // horseshoe path (x, z) from stage-left front, around the back, to stage-right front
  const path = [];
  const N = 220;
  for (let i = 0; i <= N; i++) {
    const s = i / N; // 0..1
    let x, z;
    if (s < 0.22) { const k = s / 0.22; x = -9.2 - 1.8 * k; z = 1.2 + 10.8 * k; }
    else if (s > 0.78) { const k = (1 - s) / 0.22; x = 9.2 + 1.8 * k; z = 1.2 + 10.8 * k; }
    else { const a = ((s - 0.22) / 0.56) * Math.PI; x = -11 * Math.cos(a); z = 12 + 11.5 * Math.sin(a); }
    path.push(new THREE.Vector2(x, z));
  }
  const len = []; let L = 0; for (let i = 0; i < path.length; i++) { if (i) L += path[i].distanceTo(path[i - 1]); len.push(L); }
  const at = (d) => { let i = 1; while (i < len.length - 1 && len[i] < d) i++; const t = (d - len[i - 1]) / (len[i] - len[i - 1] || 1); return path[i - 1].clone().lerp(path[i], t); };
  const boxW = 2.05, nBox = Math.floor(L / boxW);
  const tiers = o.tiers || [0.4, 3.25, 6.1, 8.95, 11.8];
  const parapets = [], rails = [], pillars = [], backs = [], soffits = [], lampsP = [], boxes = [], sheetsP = [];
  for (let ti = 0; ti < tiers.length; ti++) {
    yield;
    const y = tiers[ti], h = ti === tiers.length - 1 ? 2.6 : 2.85;
    for (let b = 0; b < nBox; b++) {
      const d0 = (b + 0.5) * boxW + (L - nBox * boxW) / 2;
      const p = at(d0), pa = at(d0 - 0.1), pb = at(d0 + 0.1);
      const tan = new THREE.Vector2(pb.x - pa.x, pb.y - pa.y).normalize();
      const nrm = new THREE.Vector2(tan.y, -tan.x); // points inward
      if (nrm.x * -p.x + nrm.y * (12 - p.y) < 0) nrm.multiplyScalar(-1);
      const ang = Math.atan2(nrm.x, nrm.y);
      const place = (geo, dx, dy, dz) => { geo.rotateY(ang); geo.translate(p.x + nrm.x * dz + tan.x * dx, y + dy, p.y + nrm.y * dz + tan.y * dx); return geo; };
      if (ti > 0) {
        const par = new THREE.BoxGeometry(boxW * 0.98, 0.95, 0.14, 1, 1, 1); place(par, 0, 0.48, 0.1); parapets.push(par);
        const rail = new THREE.CylinderGeometry(0.09, 0.09, boxW, 10); rail.rotateZ(Math.PI / 2); place(rail, 0, 0.98, 0.12); rails.push(rail);
        const bottom = new THREE.CylinderGeometry(0.06, 0.06, boxW, 8); bottom.rotateZ(Math.PI / 2); place(bottom, 0, 0.0, 0.14); rails.push(bottom);
        const sheet = new THREE.PlaneGeometry(boxW * 1.02, 1.5, 6, 4); place(sheet, 0, 0.35, 0.22); sheetsP.push(sheet);
      }
      const pil = new THREE.CylinderGeometry(0.075, 0.09, h, 10); place(pil, boxW / 2, h / 2, 0.05); pillars.push(pil);
      const back = new THREE.PlaneGeometry(boxW, h); place(back, 0, h / 2, -1.6); backs.push(back);
      const sof = new THREE.BoxGeometry(boxW, 0.22, 1.9); place(sof, 0, h + 0.05, -0.75); soffits.push(sof);
      const wallL = new THREE.PlaneGeometry(1.6, h); wallL.rotateY(Math.PI / 2); place(wallL, -boxW / 2 + 0.02, h / 2, -0.8); backs.push(wallL);
      const lp = new THREE.Vector3(p.x + nrm.x * 0.2 + tan.x * (boxW / 2), y + (ti ? 1.55 : 2.1), p.y + nrm.y * 0.2 + tan.y * (boxW / 2));
      lampsP.push(lp);
      boxes.push({ tier: ti, i: b, pos: new THREE.Vector3(p.x, y, p.y), nrm: new THREE.Vector3(nrm.x, 0, nrm.y), ang });
    }
  }
  yield;
  const M = (arr, mat) => { const m = new THREE.Mesh(mergeGeometries(arr), mat); G.add(m); return m; };
  M(parapets, giltMat);
  // box-front uv: map ornament across each parapet front
  M(rails, plainGilt); M(pillars, plainGilt); M(backs, redMat); M(soffits, darkMat);
  // lamps (globes with halos)
  const lampGeo = new THREE.SphereGeometry(0.075, 10, 8);
  const lampMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0, 0, 0) });
  const lamps = new THREE.InstancedMesh(lampGeo, lampMat, lampsP.length);
  const Mx = new THREE.Matrix4(); lampsP.forEach((p, i) => { Mx.makeTranslation(p.x, p.y, p.z); lamps.setMatrixAt(i, Mx); }); G.add(lamps);
  const halos = new THREE.Group(), lampGlow = glow(0xffb469, 0.5, 0.7);
  lampsP.forEach((p) => { const s = lampGlow.clone(); s.position.copy(p); halos.add(s); }); G.add(halos);

  // dust sheets hung over each parapet (1911), flutter away when uFly → 1
  const sheetMat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, transparent: true,
    uniforms: { uFly: { value: 0 }, uTime: { value: 0 } },
    vertexShader: /* glsl */`uniform float uFly, uTime; varying float vA; varying vec3 vW; ${NOISE}
      void main(){ vec3 p = position; float r = vnoise(p*.4)*1.; float f = clamp(uFly*1.6 - r*.6, 0., 1.); vA = 1.-smoothstep(.4,1.,f);
        p.y += f*f*14. + f*3.; p.x += sin(p.y*.5+uTime)*f*2.; p.z += cos(p.x*.5+uTime*.7)*f*2.;
        p += (vec3(vnoise(p+uTime), vnoise(p+uTime+3.), vnoise(p+uTime+7.))-.5)*f*3.;
        vec4 w = modelMatrix*vec4(p,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */`varying float vA; varying vec3 vW; ${NOISE}
      void main(){ float n = fbm3(vW*2.)*.3+.7; gl_FragColor = vec4(vec3(.34,.32,.3)*n, vA); if (vA < .01) discard; }`,
  });
  const sheets = new THREE.Mesh(mergeGeometries(sheetsP), sheetMat); G.add(sheets);

  // stalls: rows of seats
  yield;
  const seatParts = [
    new RoundedBoxGeometry(0.46, 0.11, 0.44, 3, 0.04).translate(0, 0.44, -0.02),
    new RoundedBoxGeometry(0.46, 0.56, 0.1, 3, 0.045).translate(0, 0.76, 0.22).rotateX(-0.12),
    new RoundedBoxGeometry(0.06, 0.24, 0.42, 2, 0.02).translate(-0.27, 0.5, 0.02),
    new RoundedBoxGeometry(0.06, 0.24, 0.42, 2, 0.02).translate(0.27, 0.5, 0.02),
  ];
  yield;
  const seatGeo = mergeVertices(mergeGeometries(seatParts));
  const seatPos = [];
  for (let r = 0; r < 16; r++) { const z = 3.8 + r * 1.0, w = 6.4 + r * 0.25; for (let x = -w; x <= w; x += 0.58) { if (Math.abs(x) < 1.1) continue; seatPos.push([x, r * 0.09, z]); } }
  const seats = new THREE.InstancedMesh(seatGeo, velvet(0x3e070a, { sheen: 0xa83028 }), seatPos.length);
  seatPos.forEach(([x, y, z], i) => { const ang = Math.atan2(x, z + 6) * 0.6; Mx.makeRotationY(ang); Mx.setPosition(x, y, z); seats.setMatrixAt(i, Mx); }); G.add(seats);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ color: 0x241510, roughness: 0.85 })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, -0.01, 13); G.add(floor);

  // proscenium: gilt frame, columns, valance
  const pro = [];
  const colL = new THREE.BoxGeometry(1.4, 15, 1.2); colL.translate(-8.9, 7.5, 0.2); pro.push(colL);
  const colR = colL.clone(); colR.translate(17.8, 0, 0); pro.push(colR);
  const top = new THREE.BoxGeometry(19.2, 2.2, 1.2); top.translate(0, 14.1, 0.2); pro.push(top);
  for (const sx of [-1, 1]) for (let k = 0; k < 2; k++) { const c = new THREE.CylinderGeometry(0.28, 0.32, 13, 16); c.translate(sx * (8.15 + k * 1.55), 6.5, 0.9); pro.push(c); }
  M(pro, giltMat);
  // stage floor
  const stage = new THREE.Mesh(new THREE.BoxGeometry(17, 1.1, 16), new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: 0.6, metalness: 0 })); stage.position.set(0, 0.55, -7.6); G.add(stage);
  const apron = new THREE.Mesh(new THREE.CylinderGeometry(8.4, 8.4, 1.1, 48, 1, false, -Math.PI / 2, Math.PI), stage.material); apron.scale.z = 0.18; apron.position.set(0, 0.55, 0.3); G.add(apron);
  // ceiling: painted dome ring + gilt ribs
  const dome = new THREE.Mesh(new THREE.SphereGeometry(13, 64, 20, 0, Math.PI * 2, 0, Math.PI * 0.36), ceilingMat());
  dome.scale.set(0.95, 0.35, 0.98); dome.position.set(0, 12.6, 12.5); G.add(dome);
  const cornice = new THREE.Mesh(new THREE.TorusGeometry(11.6, 0.35, 8, 96), plainGilt); cornice.rotation.x = Math.PI / 2; cornice.scale.set(1, 1.06, 1); cornice.position.set(0, 14.4, 12.2); G.add(cornice);

  return { group: G, boxes, lamps, lampMat, halos, sheets, sheetMat, giltMat, seats, dome,
    setHouse(v, t = 0) { // house lights 0..1
      lampMat.color.setRGB(3.2 * v, 2.1 * v, 1.0 * v); redMat.emissiveIntensity = v;
      lampGlow.material.opacity = v;
      halos.visible = v > 0.01;
      dome.material.uniforms.uLit.value = v;
    },
    boxAt(tier, i, side = -1) { const list = boxes.filter((b) => b.tier === tier); return side < 0 ? list[i] : list[list.length - 1 - i]; },
  };
}

// Painted ceiling (stand-in for Lenepveu's 1875 ceiling): ring of warm figures-in-clouds with gilt ribs.
function ceilingMat() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { uLit: { value: 1 } },
    vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: /* glsl */`uniform float uLit; varying vec3 vP; ${NOISE}
      void main(){
        float a = atan(vP.z, vP.x); float r = length(vP.xz)/13.;
        float ribs = smoothstep(.985,1.,abs(cos(a*8.)))*step(.25,r);
        float ring = smoothstep(.02,.0,abs(r-.25))+smoothstep(.02,.0,abs(r-.86));
        float n = fbm(vec3(cos(a)*3., sin(a)*3., r*6.));
        vec3 sky = mix(vec3(.18,.22,.32), vec3(.55,.45,.36), n);
        vec3 figs = mix(vec3(.6,.25,.15), vec3(.85,.7,.45), fbm(vec3(a*6., r*12., 2.)));
        vec3 col = mix(sky, figs, smoothstep(.55,.75,n)*smoothstep(.3,.5,r));
        col = mix(col, vec3(.8,.6,.3), max(ribs, ring)*.6);
        col *= step(.12, r);
        gl_FragColor = vec4(col*(.015+.16*uLit), 1.);
      }`,
  });
}
