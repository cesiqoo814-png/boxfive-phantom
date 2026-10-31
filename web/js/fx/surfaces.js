import * as THREE from 'three';

// Canvas-painted textures (no external downloads needed).
const cache = {};
function canvas(w, h, draw, key, o = {}) {
  if (cache[key]) return cache[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (o.srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
  cache[key] = t; return t;
}
const R = (a, b) => a + Math.random() * (b - a);

export function planks() {
  return canvas(1024, 1024, (g, W, H) => {
    const n = 8, pw = W / n;
    for (let i = 0; i < n; i++) {
      let y = 0;
      while (y < H) {
        const len = R(260, 700), base = R(28, 46);
        g.fillStyle = `rgb(${base + 14},${base * 0.62},${base * 0.38})`; g.fillRect(i * pw, y, pw, len);
        for (let k = 0; k < 40; k++) { g.strokeStyle = `rgba(${R(0, 30)},${R(0, 15)},0,${R(0.05, 0.25)})`; g.lineWidth = R(0.5, 2); const x = i * pw + R(2, pw - 2); g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + R(-6, 6), y + len * 0.3, x + R(-6, 6), y + len * 0.6, x + R(-4, 4), y + len); g.stroke(); }
        g.fillStyle = 'rgba(0,0,0,.65)'; g.fillRect(i * pw, y + len - 2, pw, 3);
        y += len;
      }
      g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(i * pw, 0, 3, H);
    }
    for (let k = 0; k < 220; k++) { g.fillStyle = `rgba(255,240,220,${R(0, 0.05)})`; g.beginPath(); g.ellipse(R(0, W), R(0, H), R(5, 60), R(1, 6), R(0, 3), 0, 7); g.fill(); }
  }, 'planks');
}
export function bricks() {
  return canvas(1024, 1024, (g, W, H) => {
    g.fillStyle = '#120c09'; g.fillRect(0, 0, W, H);
    const bh = 32, bw = 96;
    for (let r = 0; r < H / bh; r++) for (let c = -1; c < W / bw + 1; c++) {
      const x = c * bw + (r % 2) * bw / 2, y = r * bh, v = R(18, 40);
      g.fillStyle = `rgb(${v + 10},${v * 0.6},${v * 0.45})`; g.fillRect(x + 2, y + 2, bw - 4, bh - 4);
      g.fillStyle = `rgba(0,0,0,${R(0, 0.4)})`; g.fillRect(x + 2, y + 2, bw - 4, bh - 4);
    }
    for (let k = 0; k < 400; k++) { g.fillStyle = `rgba(0,0,0,${R(0, 0.2)})`; g.beginPath(); g.arc(R(0, W), R(0, H), R(4, 50), 0, 7); g.fill(); }
  }, 'bricks');
}
export function stone() {
  return canvas(1024, 1024, (g, W, H) => {
    g.fillStyle = '#26221d'; g.fillRect(0, 0, W, H);
    for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) { const v = R(28, 52); g.fillStyle = `rgb(${v},${v * 0.92},${v * 0.82})`; const x = c * 256 + (r % 2) * 128, y = r * 128; g.fillRect(x + 3, y + 3, 250, 122); g.fillRect(x + 3 - 1024, y + 3, 250, 122); }
    for (let k = 0; k < 2500; k++) { g.fillStyle = `rgba(${R(0, 255) > 128 ? 255 : 0},${R(0, 1) > 0.5 ? 240 : 0},${200},${R(0, 0.04)})`; g.fillRect(R(0, W), R(0, H), R(1, 8), R(1, 8)); }
    for (let k = 0; k < 160; k++) { g.fillStyle = `rgba(20,30,20,${R(0, 0.15)})`; g.beginPath(); g.ellipse(R(0, W), R(0, H), R(10, 90), R(10, 40), 0, 0, 7); g.fill(); }
  }, 'stone');
}
export function marble(base = [235, 228, 214], vein = [120, 100, 80], key = 'marble') {
  return canvas(1024, 1024, (g, W, H) => {
    g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 90; k++) {
      g.strokeStyle = `rgba(${vein},${R(0.05, 0.35)})`; g.lineWidth = R(0.5, 4);
      let x = R(0, W), y = R(0, H); g.beginPath(); g.moveTo(x, y);
      for (let s = 0; s < 14; s++) { x += R(-60, 90); y += R(-50, 50); g.lineTo(x, y); } g.stroke();
    }
    for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(${vein},${R(0, 0.06)})`; g.beginPath(); g.ellipse(R(0, W), R(0, H), R(30, 200), R(10, 60), R(0, 3), 0, 7); g.fill(); }
  }, key);
}
export function damask(c1 = '#4a0a0e', c2 = '#5e1015') {
  return canvas(512, 512, (g, W, H) => {
    g.fillStyle = c1; g.fillRect(0, 0, W, H); g.fillStyle = c2;
    for (const [cx, cy] of [[128, 128], [384, 384], [384, -128], [-128, 384], [128, 640], [640, 128]]) {
      g.save(); g.translate(cx, cy);
      for (let k = 0; k < 8; k++) { g.rotate(Math.PI / 4); g.beginPath(); g.ellipse(0, 46, 16, 46, 0, 0, 7); g.fill(); }
      g.beginPath(); g.arc(0, 0, 18, 0, 7); g.fill(); g.restore();
    }
  }, 'damask' + c1);
}
