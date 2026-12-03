// Platform layer: forced landscape on phones, pointer mapping, viewport size, device tier, storage.
// On a portrait phone screen the whole #app is rotated 90° so the piece always plays in landscape.
const Q = new URLSearchParams(location.search);
export const XHS = typeof window !== 'undefined' && (window.PHO_PLATFORM === 'xhs' || Q.has('xhs'));
const coarse = () => (window.matchMedia && matchMedia('(pointer: coarse)').matches) || 'ontouchstart' in window;
export const TOUCH = Q.has('touch') || coarse();
// phones and small tablets get the light tier unless ?hq
export const MOBILE = Q.has('mobile') || (TOUCH && Math.min(screen.width, screen.height) < 820);
export const TIER = Q.has('low') || (MOBILE && !Q.has('hq')) ? 'low' : 'high';

const app = () => document.getElementById('app');
export const VP = {
  w: 1, h: 1, rot: false,
  // client (screen) coordinates → app coordinates
  map(cx, cy) { return this.rot ? { x: cy, y: innerWidth - cx } : { x: cx, y: cy }; },
  // screen-space movement → app-space movement
  mapDelta(dx, dy) { return this.rot ? { x: dy, y: -dx } : { x: dx, y: dy }; },
  update() {
    const portrait = innerHeight > innerWidth * 1.05;
    this.rot = (MOBILE || Q.has('rot')) && portrait && !Q.has('norot');
    this.w = this.rot ? innerHeight : innerWidth; this.h = this.rot ? innerWidth : innerHeight;
    document.documentElement.classList.add('vp');   // JS has taken over the layout (see the pre-JS rotation in style.css)
    const b = document.body; b.classList.toggle('rot', this.rot);
    b.classList.toggle('touch', TOUCH); b.classList.toggle('xhs', XHS); b.classList.toggle('compact', this.h < 560); b.classList.toggle('narrow', this.w < 720);
    const r = document.documentElement.style;
    r.setProperty('--vw', this.w / 100 + 'px'); r.setProperty('--vh', this.h / 100 + 'px');
    r.setProperty('--appw', this.w + 'px'); r.setProperty('--apph', this.h + 'px');
    const a = app(); if (a) { a.style.width = this.w + 'px'; a.style.height = this.h + 'px'; }
  },
};

// ---------- storage ----------
// Web: localStorage. 小红书 container: its Storage API (client 9.46+); never fall back to browser storage there.
const mt = () => window.xhs && window.xhs.miniTool;
async function clientVersion() {
  const read = (o) => Number(o && o.miniToolEnv && o.miniToolEnv.buildVersion) || 0;
  let v = read(window.xhs && window.xhs.launchOptions);
  if (!v && mt() && typeof mt().getLaunchOptions === 'function') { try { v = read(await mt().getLaunchOptions()); } catch (e) { v = 0; } }
  return Math.floor(v / 1000);
}
let mode = null; // 'xhs' | 'local' | 'legacy' | 'memory'
const mem = new Map();
async function storageMode() {
  if (mode) return mode;
  if (!XHS && !window.xhs) { mode = 'local'; return mode; }
  const v = await clientVersion();
  if (v >= 9460 && mt() && typeof mt().setStorage === 'function') mode = 'xhs';
  else if (v > 0 && v < 9460) mode = 'legacy';   // known old client: browser storage is the documented compatibility path
  else mode = 'memory';                            // unknown version / SDK missing: keep progress in memory only
  return mode;
}
export const store = {
  async get(key) {
    const m = await storageMode();
    try {
      if (m === 'xhs') { const r = await mt().getStorage({ key }); return r && r.data != null ? JSON.parse(r.data) : null; }
      if (m === 'local' || m === 'legacy') { const s = localStorage.getItem(key); return s == null ? null : JSON.parse(s); }
    } catch (e) { return mem.has(key) ? mem.get(key) : null; }
    return mem.has(key) ? mem.get(key) : null;
  },
  async set(key, val) {
    mem.set(key, val);
    const m = await storageMode();
    try {
      if (m === 'xhs') { await mt().setStorage({ key, data: JSON.stringify(val) }); return true; }
      if (m === 'local' || m === 'legacy') { localStorage.setItem(key, JSON.stringify(val)); return true; }
    } catch (e) { return false; }
    return false;
  },
};

export function vibrate() {
  try { const m = mt(); if (m && typeof m.vibrateShort === 'function') m.vibrateShort({ type: 'light' }).catch(() => {}); } catch (e) {}
}

// keep the screen on while playing (container 9.55+), when available
export function keepAwake(on) {
  try { const m = mt(); if (m && typeof m.setKeepScreenOn === 'function') m.setKeepScreenOn({ keepScreenOn: !!on }).catch(() => {}); } catch (e) {}
}
