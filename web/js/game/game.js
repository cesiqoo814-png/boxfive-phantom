import * as THREE from 'three';
import { glow } from '../fx/core.js';
import { T } from '../content.js';

// Game layer: persistent state, interactables, objectives, letters, choices, endings.
const SAVE = 'pho.save.v2';
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const v3 = new THREE.Vector3();

export class Game {
  constructor(ctx) {
    this.ctx = ctx;
    try { this.s = JSON.parse(localStorage.getItem(SAVE)) || null; } catch { this.s = null; }
    this.s = this.s || { flags: {}, favor: 0, letters: [], seen: [], endings: [] };
    this.items = []; this.hover = null; this.choiceOpen = false;
    this.dom();
  }
  save() { localStorage.setItem(SAVE, JSON.stringify(this.s)); }
  newGame() { this.s.flags = {}; this.s.favor = 0; this.save(); }
  flag(k, v) { if (v === undefined) return this.s.flags[k]; this.s.flags[k] = v; this.save(); }
  favor(n) { this.s.favor += n; this.save(); }
  t(o) { return this.ctx.ui.t(o); }
  // ---------------- DOM ----------------
  dom() {
    document.body.append(
      this.obj = el('div', 'gobj'),
      this.lab = el('div', 'glab'),
      this.toastEl = el('div', 'gtoast'),
      this.choiceEl = el('section', 'gchoice', '<div class="gc"></div>'),
      this.jour = el('section', 'gjour', '<div class="gj"><button class="x">×</button><div class="gjh"></div><div class="gjl"></div></div>'),
      this.endEl = el('section', 'gend', '<div class="ge"></div>'),
      this.dot = el('div', 'gdot'),
      this.beacon = el('div', 'gbeacon', '<span class="pin"></span><span class="arr"></span><b></b>'),
    );
    const nav = document.querySelector('#top nav');
    this.jbtn = el('button', 'gjbtn', '<span class="ic"></span><b>0</b>');
    nav.insertBefore(this.jbtn, nav.firstChild);
    this.jbtn.addEventListener('click', () => this.openJournal());
    this.jour.querySelector('.x').addEventListener('click', () => this.jour.classList.remove('open'));
    this.jour.addEventListener('click', (e) => { if (e.target === this.jour) this.jour.classList.remove('open'); });
    this.count();
  }
  count() { this.jbtn.querySelector('b').textContent = this.s.letters.length; }
  objective(o) {
    const k = o ? JSON.stringify(o) : '';
    if (k === this._obj) return; this._obj = k;
    this.obj.classList.remove('on');
    clearTimeout(this._ot);
    if (!o) return;
    this._ot = setTimeout(() => { this.obj.innerHTML = `<i></i><div class="ot">${this.t(o)}</div><button class="ogo">${this.t({ zh: '前往', en: 'Go' })} →</button>`; this.obj.classList.add('on');
      this.obj.querySelector('.ogo').onclick = (e) => { e.stopPropagation(); this.goTo(this.S); }; }, 450);
  }
  toast(o, ms = 2600) {
    this.toastEl.innerHTML = this.t(o); this.toastEl.classList.add('on');
    clearTimeout(this._tt); this._tt = setTimeout(() => this.toastEl.classList.remove('on'), ms);
  }
  collect(id) {
    if (this.s.letters.includes(id)) return false;
    this.s.letters.push(id); this.save(); this.count();
    this.jbtn.classList.remove('pulse'); void this.jbtn.offsetWidth; this.jbtn.classList.add('pulse');
    this.toast(T.ui.letterGot); this.ctx.audio.sfx('match', { v: 0.4 });
    return true;
  }
  seen(card) { if (!this.s.seen.includes(card)) { this.s.seen.push(card); this.save(); } }
  openJournal() {
    const L = T.letters, ids = Object.keys(L);
    this.jour.querySelector('.gjh').innerHTML = `<div class="k">${this.t(T.ui.journal)}</div><div class="n">${this.s.letters.length} / ${ids.length}</div>`;
    const list = this.jour.querySelector('.gjl'); list.innerHTML = '';
    for (const id of ids) {
      const got = this.s.letters.includes(id), it = el('button', 'gji' + (got ? '' : ' locked'), got ? `<span class="seal"></span>${this.t(L[id].title)}` : `<span class="seal"></span>${this.t(T.ui.letterMissing)}`);
      if (got) it.addEventListener('click', () => this.readLetter(id));
      list.appendChild(it);
    }
    const seen = this.s.seen.filter((c) => T.cards[c]);
    if (seen.length) {
      list.appendChild(el('div', 'gjs', this.t(T.ui.discoveries) + ` · ${seen.length}`));
      for (const c of seen) { const it = el('button', 'gji card', this.t(T.cards[c].title)); it.addEventListener('click', () => this.ctx.ui.openCard(c)); list.appendChild(it); }
    }
    this.jour.classList.add('open');
  }
  readLetter(id) {
    const L = T.letters[id]; this.ctx.ui.openLetter(L);
  }
  choice(c) {
    return new Promise((res) => {
      this.choiceOpen = true; document.body.classList.add('choosing'); this.ctx.audio.sfx('heart', { v: 0.5 });
      const box = this.choiceEl.querySelector('.gc');
      box.innerHTML = `<div class="q">${this.t(c.title)}</div>${c.sub ? `<div class="s">${this.t(c.sub)}</div>` : ''}<div class="opts"></div>`;
      const opts = box.querySelector('.opts');
      c.options.forEach((o) => {
        const b = el('button', 'opt' + (o.locked ? ' locked' : ''), `<span class="l">${this.t(o.label)}</span>${o.note ? `<span class="n">${this.t(o.note)}</span>` : ''}`);
        if (!o.locked) b.addEventListener('click', (e) => { e.stopPropagation(); this.choiceEl.classList.remove('open'); this.choiceOpen = false; document.body.classList.remove('choosing'); this.ctx.audio.sfx('tick'); setTimeout(() => res(o.id), 200); });
        opts.appendChild(b);
      });
      this.choiceEl.classList.add('open');
    });
  }
  ending(id) {
    if (!this.s.endings.includes(id)) { this.s.endings.push(id); this.save(); }
    const E = T.endings[id], all = Object.keys(T.endings);
    const box = this.endEl.querySelector('.ge');
    box.innerHTML = `<div class="k">${this.t(T.ui.endingK)} · ${E.num}</div><h3>${this.t(E.title)}</h3><div class="d">${this.t(E.text)}</div>
      <div class="ends">${all.map((k) => `<span class="${this.s.endings.includes(k) ? 'on' : ''}">${T.endings[k].num}</span>`).join('')}<em>${this.t(T.ui.endingsFound)} ${this.s.endings.length} / ${all.length}</em></div>
      <div class="ticket">
        <div class="tl"><i>ADMIT ONE</i><b>LOGE Nº 5</b><span>${this.t(T.ui.ticketSub)}</span></div>
        <a class="tr" href="https://agent.space/" target="_blank" rel="noopener"><i>${this.t(T.ui.boxOffice)}</i><b>agent.space</b></a>
      </div>
      <div class="pbb"><button class="again">${this.t(T.ui.again)}</button><button class="cred">${this.t(T.ui.credits)}</button></div>`;
    box.querySelector('.again').onclick = () => { this.endEl.classList.remove('open'); this.newGame(); this.ctx.go(1, { force: true }); };
    box.querySelector('.cred').onclick = () => this.ctx.ui.openCard('sources');
    this.endEl.classList.add('open');
  }
  hideEnding() { this.endEl.classList.remove('open'); }
  // ---------------- interactables ----------------
  setScene(S) {
    this.items = S.items || []; this.S = S; this.hover = null; this.lab.classList.remove('on');
    for (const it of this.items) this.prepare(S, it);
  }
  prepare(S, it) {
    if (it._ready) return; it._ready = true;
    it.reach = it.reach ?? 2.4;
    if (!it.hit) { it.hit = new THREE.Mesh(new THREE.SphereGeometry(it.hr ?? 0.4, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); it.hit.position.copy(it.at); S.scene.add(it.hit); }
    if (it.glint !== false) { it.g = glow(it.letter ? 0xff6a50 : 0xffd9a0, it.gs ?? 0.22, 1); it.g.position.copy(it.at); it.g.renderOrder = 20; it.g.material.depthTest = false; S.scene.add(it.g); }
  }
  active(it) { return !(it.done && it.once) && (!it.when || it.when(this.S)); }
  update(dt, S, ctx) {
    if (!S.items || S !== this.S) return;
    const P = S.player?.pos; const t = ctx.time;
    let best = null;
    if (!this.choiceOpen && !ctx.ui.cardOpen && !S.player?.locked && (ctx.pointer.px || ctx.pointer.py)) {
      const hits = this.items.filter((it) => this.active(it)).map((it) => it.hit);
      const h = hits.length ? ctx.pick(S.camera, hits) : null;
      if (h) best = this.items.find((it) => it.hit === h.object || it.hit === h.object.parent || (it.hit.getObjectById && it.hit.getObjectById(h.object.id)));
    }
    this.hover = best;
    for (const it of this.items) {
      if (!it.g) continue;
      const on = this.active(it), near = P ? Math.hypot(it.at.x - P.x, it.at.z - P.z) : 0;
      const target = on && !S.player?.locked ? (it === best ? 1.9 : (near < 7 ? 1 : 0.55)) * (it.seenOnce ? 0.6 : 1) : 0;
      it.gk = (it.gk ?? 0) + (target - (it.gk ?? 0)) * (1 - Math.exp(-dt * 6));
      const pulse = 0.75 + 0.25 * Math.sin(t * 3 + it.at.x * 3);
      it.g.material.opacity = it.gk * pulse; it.g.visible = it.gk > 0.01;
      it.g.scale.setScalar((it.gs ?? 0.22) * (0.8 + it.gk * 0.5));
    }
    if (best) {
      const far = P && Math.hypot(best.at.x - P.x, best.at.z - P.z) > best.reach;
      const L = best.label || T.cards[best.card]?.title || (best.letter ? T.ui.letterLabel : null);
      this.lab.innerHTML = `${L ? this.t(L) : ''}<small>${this.t(far ? T.ui.walkTo : (best.verb || (best.card && !best.use ? T.ui.examine : T.ui.interact)))}</small>`;
      this.lab.style.transform = `translate(${ctx.pointer.px + 18}px, ${ctx.pointer.py + 14}px)`;
      this.lab.classList.add('on'); document.body.style.cursor = 'pointer';
    } else { this.lab.classList.remove('on'); document.body.style.cursor = ''; }
    // waypoint for the current objective
    const g = typeof S.goal === 'function' ? S.goal() : S.goal;
    const show = g && this._obj && !this.choiceOpen && !S.player?.locked;
    this.beacon.classList.toggle('on', !!show);
    this.obj.classList.toggle('hasgo', !!(g && S.player && S.player.speed > 0));
    if (show) {
      v3.copy(g); if (v3.y === 0) v3.y = 1.2; v3.project(S.camera);
      const behind = v3.z > 1; let x = v3.x, y = v3.y; if (behind) { x = -x; y = -y; }
      const off = behind || Math.abs(x) > 0.9 || Math.abs(y) > 0.85;
      const k = off ? 0.9 / Math.max(Math.abs(x) / 0.9, Math.abs(y) / 0.85, 1e-3) : 1; if (off) { x *= k / 0.9 * 0.9; y *= k / 0.9 * 0.85 / 0.85; x = Math.max(-0.9, Math.min(0.9, x)); y = Math.max(-0.85, Math.min(0.85, y)); }
      this.beacon.style.transform = `translate(${(x * 0.5 + 0.5) * innerWidth}px, ${(-y * 0.5 + 0.5) * innerHeight}px)`;
      this.beacon.classList.toggle('off', off);
      this.beacon.querySelector('.arr').style.transform = `rotate(${Math.atan2(-y, x)}rad)`;
      const d = P ? Math.hypot(g.x - P.x, g.z - P.z) : 0; this.beacon.querySelector('b').textContent = d > 1.5 ? `${d.toFixed(0)} m` : '';
    }
  }
  click(S, ctx) {
    if (!S.items || this.choiceOpen || S.player?.locked) return false;
    // re-pick at the moment of the click (touch screens have no hover)
    const hits = this.items.filter((i) => this.active(i)).map((i) => i.hit);
    const h = hits.length ? ctx.pick(S.camera, hits) : null;
    const it = h ? this.items.find((i) => i.hit === h.object || (i.hit.getObjectById && i.hit.getObjectById(h.object.id))) : null;
    if (!it) return false;
    const P = S.player?.pos;
    if (P && Math.hypot(it.at.x - P.x, it.at.z - P.z) > it.reach && it.walk !== false && S.player.speed > 0) {
      this.ret = { pos: P.clone(), yaw: S.player.lookYaw, pitch: S.player.lookPitch };
      const d = v3.set(it.at.x - P.x, 0, it.at.z - P.z); const L = d.length(); d.multiplyScalar((L - it.reach * 0.7) / L);
      S.player.walkTo(new THREE.Vector3(P.x + d.x, 0, P.z + d.z));
    }
    this.use(it, S, ctx);
    return true;
  }
  use(it, S, ctx) {
    if (!this.active(it)) return;
    if (it.face !== false && S.player) S.player.face(it.at, 0.6);
    it.done = true; it.seenOnce = true;
    if (it.letter) { this.collect(it.letter); this.readLetter(it.letter); }
    if (it.use) it.use(ctx, it);
    if (it.card && !it.use) { this.seen(it.card); ctx.ui.openCard(it.card); }
    else if (it.card) this.seen(it.card);
    ctx.audio.sfx('tick');
  }
  // Esc: leave a close-up / step back to where you were
  back(S, ctx) {
    if (!S?.player || this.choiceOpen) return false;
    if (S.player.cine && !S.player.locked) { S.player.shot(null); S.zoomed = false; S.scope = false; return true; }
    if (S.seatedStand) { S.seatedStand(ctx); return true; }
    if (this.ret && !S.player.locked) { S.player.walkTo(this.ret.pos); S.player.lookYaw = this.ret.yaw; S.player.lookPitch = this.ret.pitch; this.ret = null; return true; }
    S.player.zoomK = 1; return false;
  }
  // goal: a waypoint the current objective points at (Vector3 or function)
  goal(p, label) { this.S && (this.S.goal = p); this._gl = label; }
  goTo(S) { const g = typeof S.goal === 'function' ? S.goal() : S.goal; if (g && S.player && !S.player.locked) { this.ret = null; S.player.walkTo(g); S.player.face(g.clone ? g.clone().setY(1.4) : g, 0.3); } }
  floorClick(S, ctx) {
    if (!S.player || !S.floor || S.player.locked || this.choiceOpen) return false;
    const h = ctx.pick(S.camera, S.floor); if (!h) return false;
    if (!S.player.inside(h.point.x, h.point.z)) return false;
    S.player.walkTo(h.point); this.marker(h.point, S); return true;
  }
  marker(p, S) {
    v3.copy(p); v3.y = (S.player?.floorY(p.x, p.z) || 0) + 0.02; v3.project(S.camera);
    this.dot.style.transform = `translate(${(v3.x * 0.5 + 0.5) * innerWidth}px, ${(-v3.y * 0.5 + 0.5) * innerHeight}px)`;
    this.dot.classList.remove('on'); void this.dot.offsetWidth; this.dot.classList.add('on');
  }
}
