import * as THREE from 'three';
import { Player } from './player.js';

// Small helpers shared by the explorable scenes.
export function explorer(S, camera, o) {
  S.player = new Player(camera, o);
  S.items = [];
  S.floor = [];
  S._q = []; S._sayUntil = -1; S._sayKey = null; S._once = new Set();
  S.say = (key, dur = 6) => { S._q.push([key, dur]); };
  S.sayNow = (key, dur = 6) => { S._q = []; S._sayKey = key; S._sayUntil = S.t + dur; };
  S.once = (k) => { if (S._once.has(k)) return false; S._once.add(k); return true; };
  S.later = (sec, fn) => { (S._timers ||= []).push([S.t + sec, fn]); };
  // Space / click: next subtitle now; if none is showing, bring the next story beat forward
  S.skip = () => {
    if (S.sub) { S._sayUntil = S.t; return true; }
    if (S._q.length) { S._sayUntil = S.t; return true; }
    if (S._timers?.length) { let m = S._timers[0]; for (const x of S._timers) if (x[0] < m[0]) m = x; if (m[0] - S.t < 30) { m[0] = S.t; return true; } }
    return false;
  };
  S.tickKit = (dt, ctx) => {
    if (S.t >= S._sayUntil && S._q.length) { const [k, d] = S._q.shift(); S._sayKey = k; S._sayUntil = S.t + d; }
    S.sub = S.t < S._sayUntil ? S._sayKey : null;
    if (S._timers) for (let i = S._timers.length - 1; i >= 0; i--) if (S.t >= S._timers[i][0]) { const f = S._timers[i][1]; S._timers.splice(i, 1); f(ctx); }
  };
  return S.player;
}

export function item(S, def) { def.at = def.at.isVector3 ? def.at : new THREE.Vector3(...def.at); S.items.push(def); return def; }

export function floorPlane(S, w, d, x = 0, z = 0, y = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ visible: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.001, z); S.scene.add(m); S.floor.push(m); return m;
}

// proximity trigger: fires once when the player comes within r of p
export function zone(S, p, r, fn, key) {
  (S._zones ||= []).push({ p: new THREE.Vector3(...(p.isVector3 ? p.toArray() : p)), r, fn, key, done: false });
}
export function tickZones(S, ctx) {
  if (!S._zones) return;
  for (const z of S._zones) {
    if (z.done) continue;
    if (Math.hypot(S.player.pos.x - z.p.x, S.player.pos.z - z.p.z) < z.r) { z.done = true; z.fn(ctx); }
  }
}
