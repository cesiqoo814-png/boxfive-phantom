import * as THREE from 'three';

// Paper lot tag with a number, hung on string.
export function lotTag(num, o = {}) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#d9cdb2'; g.beginPath(); g.moveTo(30, 0); g.lineTo(256, 0); g.lineTo(256, 128); g.lineTo(30, 128); g.lineTo(0, 64); g.closePath(); g.fill();
  g.fillStyle = '#503c1e';
  for (let i = 0; i < 1400; i++) { g.globalAlpha = Math.random() * 0.08; g.fillRect(Math.random() * 256, Math.random() * 128, 2, 2); }
  g.globalAlpha = 1;
  g.fillStyle = '#3a2a1a'; g.beginPath(); g.arc(26, 64, 8, 0, 7); g.fill();
  g.fillStyle = '#2a1a10'; g.font = '600 22px Cinzel, serif'; g.textAlign = 'center'; g.fillText('LOT', 150, 46);
  g.font = '600 52px Cinzel, serif'; g.fillText(String(num), 150, 102);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(o.w ?? 0.16, (o.w ?? 0.16) / 2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, side: THREE.DoubleSide }));
  const G = new THREE.Group(); G.add(m); m.position.x = (o.w ?? 0.16) / 2;
  const str = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 0.12, 4), new THREE.MeshStandardMaterial({ color: 0x8a7a5a })); str.rotation.z = Math.PI / 2.6; str.position.set(-0.04, 0.03, 0); G.add(str);
  return G;
}

// text drawn on a plane (engraved plaques, posters)
export function textPlane(lines, o = {}) {
  const W = o.pw ?? 1024, H = o.ph ?? 256, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, W, H); }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach(([txt, font, color, y]) => { g.font = font; g.fillStyle = color; g.fillText(txt, W / 2, y * H); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const mat = o.basic ? new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }) : new THREE.MeshStandardMaterial({ map: t, transparent: !o.bg, roughness: o.rough ?? 0.5, metalness: o.metal ?? 0 });
  return new THREE.Mesh(new THREE.PlaneGeometry(o.w ?? 1, (o.w ?? 1) * H / W), mat);
}
