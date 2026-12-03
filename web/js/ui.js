import * as THREE from 'three';
import { T } from './content.js';
import { NIGHTS, LOC } from './game/world.js';
import { VP, store, TOUCH } from './platform.js';

const $ = (s, r = document) => r.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const v3 = new THREE.Vector3();

export class UI {
  constructor() {
    this.lang = 'both';
    this.cardOpen = false; this.progOpen = false;
    this.subKey = null; this.hots = new Map(); this.hintKey = null;
  }
  async init(ctx) {
    this.ctx = ctx;
    const q = ctx.Q.get('lang');
    let saved = null; try { saved = await store.get('pho.lang'); } catch (e) {}
    this.lang = q || saved || 'both';
    document.body.dataset.lang = this.lang;
    if (ctx.Q.has('clean')) document.body.classList.add('clean');
    this.sub = $('#sub'); this.hint = $('#hint'); this.hotsEl = $('#hots'); this.card = $('#card');
    this.chap = $('#chapter'); this.nextBtn = $('#next'); this.ring = $('#ring'); this.prog = $('#prog');
    this.where = $('#where');
    this.chapterContinue = $('#chapterContinue');
    this.chapterContinue.addEventListener('click', () => this.finishPrologueTitle());
    // language toggle
    for (const b of document.querySelectorAll('[data-setlang]')) b.addEventListener('click', () => this.setLang(b.dataset.setlang));
    this.setLang(this.lang);
    $('#snd').addEventListener('click', () => { const on = ctx.audio.toggle(); $('#snd').classList.toggle('off', !on); });
    $('#progBtn').addEventListener('click', () => this.toggleProg());
    $('#prog .x').addEventListener('click', () => this.toggleProg(false));
    this.prog.addEventListener('click', (e) => { if (e.target === this.prog) this.toggleProg(false); });
    this.card.addEventListener('click', (e) => { if (e.target === this.card || e.target.closest('.x')) this.closeCard(); });
    this.nextBtn.addEventListener('click', () => this.onNext?.());
    this.fill();
    // load every face the first screens use (fonts.ready alone resolves early when nothing visible needs them yet), then reveal the title
    try {
      const F = document.fonts, want = ['500 24px NotoSerifSC', '400 16px NotoSerifSC', '400 20px Cormorant', 'italic 400 20px Cormorant', '500 14px Cinzel'];
      await Promise.race([Promise.all(want.map((f) => F.load(f, f.includes('Noto') ? '五号包厢歌剧魅影今晚为你留着入场' : 'The Phantom of the Opera'))).then(() => F.ready), new Promise((r) => setTimeout(r, 4000))]);
    } catch (e) {}
    document.documentElement.classList.add('fonts');
  }
  t(o) { // bilingual object -> html according to lang
    if (o == null) return '';
    if (typeof o === 'string') return o;
    if (this.lang === 'zh') return `<span class="zh">${o.zh}</span>`;
    if (this.lang === 'en') return `<span class="en">${o.en}</span>`;
    return `<span class="zh">${o.zh}</span><span class="en">${o.en}</span>`;
  }
  setLang(l) {
    this.lang = l; store.set('pho.lang', l); document.body.dataset.lang = l;
    for (const b of document.querySelectorAll('[data-setlang]')) b.classList.toggle('on', b.dataset.setlang === l);
    this.fill();
    this.subKey = null; this.hintKey = null;
    for (const [, h] of this.hots) h.lab.innerHTML = this.t(h.def.label || T.cards[h.def.card]?.title);
    if (this.cardOpen && this.cardKey) this.openCard(this.cardKey);
  }
  fill() { for (const e of document.querySelectorAll('[data-t]')) { const k = e.dataset.t.split('.'); let o = T; for (const p of k) o = o?.[p]; e.innerHTML = this.t(o); } this.buildProg(); }
  buildProg() {
    // the programme lists the five nights; once you have reached an ending you can replay from any of them
    const list = $('#prog ol'); if (!list) return;
    list.innerHTML = '';
    const G = this.ctx?.game, cleared = G && G.s.endings.length > 0;
    for (let n = 1; n <= 5; n++) {
      const N = NIGHTS[n], ok = cleared && G.s.snaps[n];
      const li = el('li', (G && G.s.night === n ? 'on' : '') + (ok ? '' : ' locked'), `<b>${n}</b>${this.t(N.t)}`);
      if (ok) li.addEventListener('click', () => { this.toggleProg(false); this.onNav?.(n); });
      list.appendChild(li);
    }
    if (!cleared) list.appendChild(el('li', 'note', this.t(T.ui.progLocked)));
  }
  toggleProg(v = !this.progOpen) {
    this.progOpen = v; if (v) this.buildProg(); this.prog.classList.toggle('open', v);
    // after an ending there is nothing to go back to: closing the programme without picking a night returns to the ending
    const G = this.ctx?.game; if (!v && G?.endedId) setTimeout(() => { if (G.endedId && !G.endEl.classList.contains('open')) G.ending(G.endedId, true); }, 60);
  }
  sceneChange(i, def, list) {
    delete document.body.dataset.intro;
    this.chapterContinue.hidden = true;
    this.chap.classList.remove('on');
    if (def.id === 'prologue') {
      document.body.dataset.intro = 'burn';
      this.chapterContinue.innerHTML = this.t({ zh: '点击屏幕继续', en: 'Tap to continue' });
    }
    this.scenes = list; this.cur = i; this.buildProg();
    this.clearHots(); this.sub.classList.remove('on'); document.body.classList.remove('chapon', 'subon'); this.subKey = null; this.hintKey = null; this.hint.classList.remove('on');
    this.nextBtn.classList.remove('on');
    const S = T.scenes[def.id] || {}, v = this.ctx?.visit || {}, N = NIGHTS[v.night || 0], L = LOC[v.loc];
    document.body.dataset.scene = def.id;
    // hierarchy: night (small) › story scene or place (big) › where (small). Free visits name the place, not an act.
    let act, ttl, whr;
    if (def.hidden) { act = ttl = whr = null; }
    else if (!N) { act = S.act; ttl = S.title; whr = S.where; }                       // the 1911 prologue
    else if (v.mode === 'roam') { act = { zh: N.k.zh + ' · 自由探索', en: N.k.en + ' · Explore' }; ttl = L ? L.name : S.title; whr = null; }
    else { act = { zh: N.k.zh + ' · ' + N.t.zh, en: N.k.en + ' · ' + N.t.en }; ttl = S.title; whr = L ? L.name : S.where; }
    this.where.innerHTML = def.hidden ? '' : `<i>${N ? this.t(N.k) : (def.act || '')}</i> ${this.t(v.mode === 'roam' && L ? L.name : S.title)}`;
    if (ttl && !def.noChapter) {
      this.chap.innerHTML = `<div class="act">${this.t(act)}</div><div class="ttl">${this.t(ttl)}</div>${whr ? `<div class="whr">${this.t(whr)}</div>` : ''}`;
      this.chap.classList.remove('on'); void this.chap.offsetWidth;
      this.chapUntil = (def.chapterAt || 0.6);
      this.chapShown = false;
    } else this.chapUntil = -1;
  }
  finishPrologueTitle() {
    if (document.body.dataset.intro !== 'title') return;
    document.body.dataset.intro = 'help';
    this.chapterContinue.hidden = true;
    this.chap.classList.remove('on');
    document.body.classList.remove('chapon');
    this.ctx.game.openHelp(true);
  }
  clearHots() { for (const [, h] of this.hots) h.el.remove(); this.hots.clear(); }
  update(dt, s, ctx) {
    const def = s.def, S = T.scenes[def.id] || {};
    const intro = document.body.dataset.intro;
    if (intro) {
      if (intro === 'burn' && s.t >= this.chapUntil + (s.hold || 0)) {
        document.body.dataset.intro = 'title';
        this.chapShown = true;
        this.chapHide = s.t + (def.chapterDur || 4.2);
        this.chap.classList.add('on');
        document.body.classList.add('chapon');
        this.chapterContinue.hidden = false;
      } else if (intro === 'title' && s.t >= this.chapHide) {
        this.finishPrologueTitle();
      }
      return;
    }
    // chapter card
    if (this.chapUntil >= 0 && !this.chapShown && s.t > this.chapUntil + (s.hold || 0)) {
      this.chap.classList.add('on'); this.chapShown = true; this.chapHide = s.t + (def.chapterDur || 4.2);
      // the title card comes first: the story clock (subtitles, timed beats) waits until it has faded
      if (s.kt) s.hold = this.chapHide + 0.8;   // after the card has fully faded (and after the how-to-play card, which pauses the clock)
      document.body.classList.add('chapon');
    }
    if (this.chapShown && s.t > this.chapHide && this.chap.classList.contains('on')) { this.chap.classList.remove('on'); document.body.classList.remove('chapon'); this.ctx.game?.afterTitle?.(s); }
    // subtitles: s.sub (key set by scene) or timed lines
    let key = s.sub ?? null;
    if (key == null && S.lines) for (const [t0, d, k] of S.lines) if (s.t >= t0 && s.t < t0 + d) key = k;
    if (key !== this.subKey) {
      this.subKey = key;
      const line = key != null ? (typeof key === 'object' ? key : S.sub?.[key]) : null;
      if (line) { this.sub.innerHTML = this.t(line); this.sub.classList.add('on'); }
      else this.sub.classList.remove('on');
      document.body.classList.toggle('subon', !!line);
    }
    // hint
    const hk = s.hint ?? null;
    if (hk !== this.hintKey) {
      this.hintKey = hk;
      const h = hk ? (S.hints?.[hk] || T.ui.hints?.[TOUCH && hk === 'move' ? 'moveTouch' : hk] || T.ui.hints?.[hk]) : null;
      if (h) { this.hint.innerHTML = this.t(h); this.hint.classList.add('on'); } else this.hint.classList.remove('on');
    }
    // next button
    this.nextBtn.classList.toggle('on', !!s.ready && !this.cardOpen && !s.items);
    if (key !== null && typeof key === 'object' && this._lastObjKey !== key) { this._lastObjKey = key; }
    // hotspots
    const want = new Set();
    for (const hd of s.hotspots || []) {
      if (hd.when && !hd.when(s)) continue;
      want.add(hd.id);
      let h = this.hots.get(hd.id);
      if (!h) {
        const e = el('button', 'hot' + (hd.cls ? ' ' + hd.cls : ''), `<span class="dot"></span><span class="lab"></span>`);
        e.addEventListener('click', (ev) => { ev.stopPropagation(); ctx.audio.sfx?.('tick'); if (hd.onClick) hd.onClick(ctx); if (hd.card) this.openCard(hd.card); });
        e.addEventListener('pointerdown', (ev) => ev.stopPropagation());
        this.hotsEl.appendChild(e);
        h = { el: e, def: hd, lab: e.querySelector('.lab'), seen: false };
        h.lab.innerHTML = this.t(hd.label || T.cards[hd.card]?.title);
        this.hots.set(hd.id, h);
        requestAnimationFrame(() => e.classList.add('on'));
      }
      const p = typeof hd.pos === 'function' ? hd.pos(s) : hd.pos;
      v3.copy(p).project(s.camera);
      const vis = v3.z < 1 && Math.abs(v3.x) < 1.05 && Math.abs(v3.y) < 1.05;
      h.el.style.transform = `translate(${(v3.x * 0.5 + 0.5) * VP.w}px, ${(-v3.y * 0.5 + 0.5) * VP.h}px)`;
      h.el.classList.toggle('off', !vis);
      h.el.classList.toggle('left', v3.x > 0.45);
    }
    for (const [id, h] of this.hots) if (!want.has(id)) { h.el.remove(); this.hots.delete(id); }
    // hold ring
    const hp = s.holdProgress || 0;
    this.ring.classList.toggle('on', hp > 0.001);
    if (hp > 0.001) {
      this.ring.style.transform = `translate(${ctx.pointer.px}px, ${ctx.pointer.py}px)`;
      this.ring.style.setProperty('--p', hp.toFixed(3));
    }
  }
  openCard(key) {
    const c = T.cards[key]; if (!c) return;
    this.cardKey = key; this.cardOpen = true;
    const body = this.lang === 'en' ? `<p class="en">${c.body.en}</p>` : this.lang === 'zh' ? `<p class="zh">${c.body.zh}</p>` : `<p class="zh">${c.body.zh}</p><p class="en">${c.body.en}</p>`;
    const facts = (c.facts || []).map((f) => `<li><b>${typeof f.v === "object" ? (this.lang === "en" ? f.v.en : f.v.zh) : f.v}</b>${this.t(f.k)}</li>`).join("");
    $('.inner', this.card).innerHTML = `
      <button class="x" aria-label="close">×</button>
      ${c.img ? `<figure><img src="${c.img}" alt=""><figcaption>${c.credit || ''}</figcaption></figure>` : ''}
      <div class="kick">${this.t(c.kicker)}</div>
      <h2>${this.t(c.title)}</h2>
      ${facts ? `<ul class="facts">${facts}</ul>` : ''}
      <div class="body">${body}</div>
      ${c.src ? `<div class="src">${c.src}</div>` : ''}`;
    this.card.classList.add('open');
    this.ctx.audio.duck?.(true);
  }
  openLetter(L) {
    this.cardKey = null; this.cardOpen = true;
    const body = this.lang === 'en' ? `<p class="en">${L.body.en}</p>` : this.lang === 'zh' ? `<p class="zh">${L.body.zh}</p>` : `<p class="zh">${L.body.zh}</p><p class="en">${L.body.en}</p>`;
    $('.inner', this.card).innerHTML = `<button class="x" aria-label="close">×</button>
      <div class="letter"><div class="seal"></div><div class="kick">${this.t(T.ui.letterK)}</div><h2>${this.t(L.title)}</h2><div class="body">${body}</div><div class="sig">${L.sig || 'O.G.'}</div></div>`;
    this.card.classList.add('open'); this.ctx.audio.duck?.(true);
  }
  closeCard() { this.cardOpen = false; this.card.classList.remove('open'); this.ctx.audio.duck?.(false); }
}
