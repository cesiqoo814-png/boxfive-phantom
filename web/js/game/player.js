import * as THREE from 'three';

// First-person explorer: drag to look, click the floor (or WASD / arrows) to walk.
// Scenes can take the camera for a cinematic shot and hand it back.
const v3 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
export class Player {
  constructor(camera, o = {}) {
    this.cam = camera;
    this.pos = new THREE.Vector3(...(o.pos || [0, 0, 0]));
    this.yaw = o.yaw ?? 0; this.pitch = o.pitch ?? 0; this.eye = o.eye ?? 1.62;
    this.speed = o.speed ?? 2.4; this.bounds = o.bounds || null; this.floorY = o.floorY || (() => 0);
    this.target = null; this.onArrive = null; this.vel = new THREE.Vector3(); this.bob = 0;
    this.lookYaw = this.yaw; this.lookPitch = this.pitch; this.locked = false; this.cine = null; this.cineK = 0;
    this.limits = o.limits || { pitch: [-0.85, 0.75] }; this.fov = camera.fov;
  }
  setBounds(b) { this.bounds = b; }
  inside(x, z) {
    if (!this.bounds) return true;
    for (const b of this.bounds) {
      if (b.rect) { const [x0, z0, x1, z1] = b.rect; if (x >= x0 && x <= x1 && z >= z0 && z <= z1) { if (!b.holes || !b.holes.some((h) => Math.hypot(x - h[0], z - h[1]) < h[2])) return true; } }
      else if (b.circle) { const [cx, cz, r] = b.circle; if (Math.hypot(x - cx, z - cz) <= r) return true; }
      else if (b.ring) { const [cx, cz, r0, r1] = b.ring; const d = Math.hypot(x - cx, z - cz); if (d >= r0 && d <= r1) return true; }
    }
    return false;
  }
  walkTo(p, onArrive) { this.target = new THREE.Vector3(p.x, 0, p.z); this.onArrive = onArrive || null; this.walkT = 0; }
  zoom(dy) { this.zoomK = Math.max(0.45, Math.min(1.25, (this.zoomK || 1) * (1 + dy * 0.0015))); }
  stop() { this.target = null; this.onArrive = null; }
  look(dx, dy) { if (this.locked) return; this.lookYaw -= dx; this.lookPitch = Math.max(this.limits.pitch[0], Math.min(this.limits.pitch[1], this.lookPitch + dy)); }
  face(p, k = 1) { const d = v3.set(p.x - this.pos.x, (p.y ?? this.eye) - this.eye - this.floorY(this.pos.x, this.pos.z), p.z - this.pos.z); this.lookYaw = Math.atan2(-d.x, -d.z); this.lookPitch = Math.max(this.limits.pitch[0], Math.min(this.limits.pitch[1], Math.atan2(d.y, Math.hypot(d.x, d.z)) * k)); }
  // cinematic: {pos, look, fov, k} — blends the camera toward a shot; null to release
  shot(s) { this.cine = s; if (s) this.lastCine = s; }
  forward() { return new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); }
  update(dt, keys) {
    // keyboard movement
    const f = this.forward(), r = new THREE.Vector3(-f.z, 0, f.x);
    const mv = new THREE.Vector3();
    if (!this.locked) {
      if (keys.has('w') || keys.has('arrowup')) mv.add(f);
      if (keys.has('s') || keys.has('arrowdown')) mv.sub(f);
      if (keys.has('a') || keys.has('arrowleft')) mv.sub(r);
      if (keys.has('d') || keys.has('arrowright')) mv.add(r);
    }
    if (mv.lengthSq() > 0) { this.target = null; mv.normalize().multiplyScalar(this.speed); }
    else if (this.target && !this.locked && (this.walkT += dt) > 6) { this.target = null; const cb = this.onArrive; this.onArrive = null; cb?.(); }
    else if (this.target && !this.locked) {
      const d = v3.set(this.target.x - this.pos.x, 0, this.target.z - this.pos.z), L = d.length();
      if (L < 0.08) { this.target = null; const cb = this.onArrive; this.onArrive = null; cb?.(); }
      else mv.copy(d).multiplyScalar(Math.min(this.speed, L * 2.5) / L);
    }
    this.vel.lerp(mv, 1 - Math.exp(-dt * 8));
    const nx = this.pos.x + this.vel.x * dt, nz = this.pos.z + this.vel.z * dt;
    if (this.inside(nx, nz)) { this.pos.x = nx; this.pos.z = nz; }
    else if (this.inside(nx, this.pos.z)) this.pos.x = nx;
    else if (this.inside(this.pos.x, nz)) this.pos.z = nz;
    else if (this.target) { this.target = null; const cb = this.onArrive; this.onArrive = null; cb?.(); }
    const spd = this.vel.length(); this.bob += spd * dt * 5.5;
    // smooth look
    const k = 1 - Math.exp(-dt * 10);
    let dy = this.lookYaw - this.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); this.yaw += dy * k; this.pitch += (this.lookPitch - this.pitch) * k;
    const fy = this.floorY(this.pos.x, this.pos.z);
    const camP = new THREE.Vector3(this.pos.x, fy + this.eye + Math.sin(this.bob) * 0.018 * Math.min(1, spd), this.pos.z);
    const dir = new THREE.Vector3(-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch));
    // cinematic blend
    this.cineK += ((this.cine ? 1 : 0) - this.cineK) * (1 - Math.exp(-dt * ((this.cine || this.lastCine)?.speed ?? 1.6)));
    if (this.cineK > 0.001 && (this.cine || this.lastCine)) {
      const c = this.cine || this.lastCine, kk = this.cineK * this.cineK * (3 - 2 * this.cineK);
      const cp = c.pos ? new THREE.Vector3(...(c.pos.isVector3 ? c.pos.toArray() : c.pos)) : camP;
      const lp = c.look ? new THREE.Vector3(...(c.look.isVector3 ? c.look.toArray() : c.look)) : camP.clone().add(dir);
      this.cam.position.lerpVectors(camP, cp, kk);
      const look = camP.clone().add(dir.clone().multiplyScalar(3)).lerp(lp, kk);
      this.cam.lookAt(look);
      if (c.fov) this.cam.fov = this.fov + (c.fov - this.fov) * kk;
    } else {
      this.cam.position.copy(camP); this.cam.lookAt(camP.clone().add(dir)); this.zf = (this.zf ?? 1) + ((this.zoomK || 1) - (this.zf ?? 1)) * (1 - Math.exp(-dt * 8)); this.cam.fov = this.fov * this.zf;
    }
    this.cam.updateProjectionMatrix();
    return spd;
  }
}
