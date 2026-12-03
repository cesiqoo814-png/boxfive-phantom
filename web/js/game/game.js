import * as THREE from 'three';
import { glow } from '../fx/core.js';
import { T } from '../content.js';
import '../content2.js';
import { LOC, NIGHTS, QUESTS, QUEST_DONE, ITEMS, REL, MAP_SVG, CHOICES, STORY_ITEMS } from './world.js';
import { VP, store, vibrate, XHS, TOUCH } from '../platform.js';

// Game layer: five nights over a map of the opera house; three relationships; quests; seven endings.
const SAVE = 'pho.save.v3';
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const v3 = new THREE.Vector3();
const fresh = () => ({ night: 0, chainI: 0, E: 0, C: 0, R: 0, flags: {}, items: [], quests: {}, visits: {} });
const clone = (o) => JSON.parse(JSON.stringify(o));
const fmt = (o, n) => ({ zh: o.zh.replace('{n}', n), en: o.en.replace('{n}', n) });

export class Game {
  static async load() { try { return await store.get(SAVE); } catch (e) { return null; } }
  constructor(ctx, save) {
    this.ctx = ctx;
    // letters, seen cards, endings and the ever-taken choices/items/quests survive across playthroughs
    const base = { v: 3, letters: [], seen: [], endings: [], snaps: {}, ever: {}, everItems: [], everQuests: [], help: false, ...fresh() };
    this.s = save && save.v === 3 ? { ...base, ...save } : base;
    this.items = []; this.hover = null; this.choiceOpen = false; this.mapOpen = false;
    this.dom();
  }
  save() { store.set(SAVE, this.s); }
  newGame() { Object.assign(this.s, fresh()); this.save(); }
  flag(k, v) {
    if (v === undefined) return this.s.flags[k]; this.s.flags[k] = v;
    if (CHOICES.some((c) => c.key === k) && typeof v === 'string') { const e = (this.s.ever[k] ||= []); if (!e.includes(v)) e.push(v); }
    this.save();
  }
  // relationships: E (Erik's trust), C (Christine: + toward Erik, − toward Raoul), R (Raoul's friendship)
  rel(ax, d, quiet) {
    if (!d) return; this.s[ax] += d; this.save();
    if (!quiet) { const R = REL[ax]; setTimeout(() => this.toast(d > 0 ? R.up : R.down, 3200, 'rel'), 900); }
  }
  get E() { return this.s.E; } get C() { return this.s.C; } get R() { return this.s.R; }
  favor(n) { this.rel('E', n); } // old API
  has(id) { return this.s.items.includes(id); }
  give(id, quiet) { if (this.has(id)) return; this.s.items.push(id); const ev = id.startsWith('mask_') ? 'mask' : id; if (!this.s.everItems.includes(ev)) this.s.everItems.push(ev); this.save(); if (!quiet && ITEMS[id]) this.toast({ zh: '获得：' + ITEMS[id].zh, en: 'You take: ' + ITEMS[id].en }); this.count(); }
  take(id) { this.s.items = this.s.items.filter((x) => x !== id); this.save(); }
  quest(id, step) {
    const q = this.s.quests; if (step === undefined) return q[id];
    if (q[id] === 'done' || (typeof q[id] === 'number' && step !== 'done' && step <= q[id])) return;
    q[id] = step; if (step === 'done' && !this.s.everQuests.includes(id)) this.s.everQuests.push(id); this.save();
    const Q = QUESTS[id]; this.toast({ zh: (step === 'done' ? '支线完成：' : step === 0 ? '新支线：' : '支线更新：') + Q.t.zh, en: (step === 'done' ? 'Quest complete: ' : step === 0 ? 'New quest: ' : 'Quest updated: ') + Q.t.en }, 3000, 'quest');
    this.count();
  }
  questsDone() { return Object.keys(QUESTS).filter((k) => this.s.quests[k] === 'done').length; }
  pages() { return ['page1', 'page2', 'page3'].filter((p) => this.has(p)).length; }
  page(id) { if (this.has(id)) return; this.give(id); if (this.s.quests.score === undefined) this.quest('score', 0); else this.toast(fmt(QUESTS.score.steps[0], this.pages()), 2600, 'quest'); if (this.pages() >= 3) this.quest('score', 1); }
  get night() { return this.s.night; }
  t(o) { return this.ctx.ui.t(o); }

  // ---------------- DOM ----------------
  dom() {
    const root = document.getElementById('app') || document.body;
    this.marks = el('div', 'gmarks'); root.insertBefore(this.marks, document.getElementById('hots'));
    root.append(
      this.help = el('section', 'ghelp', '<div class="gh"><button class="x">×</button><div class="ghc"></div></div>'),
      this.tree = el('section', 'gtree', '<div class="gt"><button class="x">×</button><div class="gtc"></div></div>'),
      this.obj = el('div', 'gobj'),
      this.lab = el('div', 'glab'),
      this.toastEl = el('div', 'gtoast'),
      this.choiceEl = el('section', 'gchoice', '<div class="gc"></div>'),
      this.jour = el('section', 'gjour', '<div class="gj"><button class="x">×</button><div class="gjh"></div><div class="gjtabs"></div><div class="gjl"></div></div>'),
      this.endEl = el('section', 'gend', '<div class="ge"></div>'),
      this.dot = el('div', 'gdot'),
      this.beacon = el('div', 'gbeacon', '<span class="pin"></span><span class="arr"></span><b></b>'),
    );
    const nav = document.querySelector('#top nav');
    this.jbtn = el('button', 'gjbtn', '<span class="ic"></span><b>0</b>');
    nav.insertBefore(this.jbtn, nav.firstChild);
    this.hbtn = el('button', 'ghbtn', '?'); nav.insertBefore(this.hbtn, nav.firstChild);
    this.hbtn.addEventListener('click', () => this.openHelp());
    for (const [o, cls] of [[this.help, 'gh'], [this.tree, 'gt']]) { o.querySelector('.x').addEventListener('click', () => o.classList.remove('open')); o.addEventListener('click', (e) => { if (e.target === o) o.classList.remove('open'); }); }
    this.jbtn.addEventListener('click', () => this.openJournal());
    this.jour.querySelector('.x').addEventListener('click', () => this.jour.classList.remove('open'));
    this.jour.addEventListener('click', (e) => { if (e.target === this.jour) this.jour.classList.remove('open'); });
    // map
    this.mapEl = document.getElementById('map');
    this.mapEl.querySelector('.msvg').innerHTML = MAP_SVG;
    this.mapEl.querySelector('.mx').addEventListener('click', () => this.closeMap());
    this.mapBtn = document.getElementById('mapBtn');
    this.mapBtn.addEventListener('click', () => { if (this.mapOpen) this.closeMap(); else if (this.canMap()) this.openMap(); });
    this.nightEl = document.getElementById('night');
    this.nightEl.addEventListener('click', () => this._nightGo?.());
    this.buildPins();
    this.count();
    // touch: on-screen keys for the organ
    this.tkeys = document.getElementById('tkeys');
  }
  count() { this.jbtn.querySelector('b').textContent = this.s.letters.length; }
  objective(o) {
    const k = o ? JSON.stringify(o) : '';
    if (k === this._obj) return; this._obj = k;
    this.obj.classList.remove('on');
    clearTimeout(this._ot);
    if (!o) return;
    this._ot = setTimeout(() => { this.obj.innerHTML = `<i></i><div class="ot">${this.t(o)}</div><button class="ogo">${this.t({ zh: '前往', en: 'Go' })} →</button>`; this.obj.classList.add('on');
      this.obj.querySelector('.ogo').addEventListener('click', (e) => { e.stopPropagation(); this.goTo(this.S); }); }, 450);
  }
  toast(o, ms = 2600, kind = '') {
    this._tq = this._tq || [];
    this._tq.push([o, ms, kind]);
    if (!this._tbusy) this._nextToast();
  }
  _nextToast() {
    const it = this._tq.shift(); if (!it) { this._tbusy = false; return; }
    this._tbusy = true; const [o, ms, kind] = it;
    this.toastEl.className = 'gtoast ' + kind; this.toastEl.innerHTML = this.t(o); void this.toastEl.offsetWidth; this.toastEl.classList.add('on');
    setTimeout(() => { this.toastEl.classList.remove('on'); setTimeout(() => this._nextToast(), 450); }, ms);
  }
  collect(id) {
    if (this.s.letters.includes(id)) return false;
    this.s.letters.push(id); this.save(); this.count();
    this.jbtn.classList.remove('pulse'); void this.jbtn.offsetWidth; this.jbtn.classList.add('pulse');
    this.toast(T.ui.letterGot); this.ctx.audio.sfx('match', { v: 0.4 }); vibrate();
    if (this.s.quests.persian !== undefined && this.s.letters.length >= 8) this.quest('persian', 1);
    return true;
  }
  seen(card) { if (!this.s.seen.includes(card)) { this.s.seen.push(card); this.save(); } }

  // ---------------- journal ----------------
  openJournal(tab = this._jtab || 'quests') {
    this._jtab = tab;
    const tabs = [['quests', { zh: '支线', en: 'Quests' }], ['people', { zh: '人物', en: 'People' }], ['letters', { zh: '来信', en: 'Letters' }], ['ends', { zh: '结局', en: 'Endings' }]];
    const nk = NIGHTS[this.s.night];
    this.jour.querySelector('.gjh').innerHTML = `<div class="k">${this.t(T.ui.journal)}</div><div class="n">${nk ? this.t(nk.k) : ''}</div>`;
    const tb = this.jour.querySelector('.gjtabs'); tb.innerHTML = '';
    for (const [k, l] of tabs) { const b = el('button', k === tab ? 'on' : '', this.t(l)); b.addEventListener('click', () => this.openJournal(k)); tb.appendChild(b); }
    const list = this.jour.querySelector('.gjl'); list.innerHTML = '';
    if (tab === 'letters') {
      const L = T.letters, ids = Object.keys(L);
      list.appendChild(el('div', 'gjs', `${this.s.letters.length} / ${ids.length}`));
      for (const id of ids) {
        const got = this.s.letters.includes(id), it = el('button', 'gji' + (got ? '' : ' locked'), `<span class="seal"></span>${got ? this.t(L[id].title) : this.t(T.ui.letterMissing)}`);
        if (got) it.addEventListener('click', () => this.readLetter(id));
        list.appendChild(it);
      }
      const seen = this.s.seen.filter((c) => T.cards[c]);
      if (seen.length) {
        list.appendChild(el('div', 'gjs', this.t(T.ui.discoveries) + ` · ${seen.length}`));
        for (const c of seen) { const it = el('button', 'gji card', this.t(T.cards[c].title)); it.addEventListener('click', () => this.ctx.ui.openCard(c)); list.appendChild(it); }
      }
    } else if (tab === 'quests') {
      const ids = Object.keys(QUESTS).filter((k) => this.s.quests[k] !== undefined);
      if (!ids.length) list.appendChild(el('div', 'gje', this.t({ zh: '还没有发现支线。在歌剧院里多走走，和人说说话。', en: 'No quests yet. Walk around the opera house and talk to people.' })));
      for (const k of ids) {
        const st = this.s.quests[k], Q = QUESTS[k];
        const txt = st === 'done' ? QUEST_DONE : fmt(Q.steps[Math.min(st, Q.steps.length - 1)], k === 'score' ? this.pages() : this.s.letters.length);
        list.appendChild(el('div', 'gjq' + (st === 'done' ? ' done' : ''), `<b>${this.t(Q.t)}</b><span>${this.t(txt)}</span>`));
      }
      const inv = this.s.items.filter((i) => ITEMS[i]);
      if (inv.length) { list.appendChild(el('div', 'gjs', this.t({ zh: '随身物品', en: 'Carrying' }))); list.appendChild(el('div', 'gjinv', inv.map((i) => `<span>${this.t(ITEMS[i])}</span>`).join(''))); }
    } else if (tab === 'people') {
      for (const ax of ['E', 'C', 'R']) list.appendChild(el('div', 'gjq', `<b>${this.t(REL[ax].name)}</b><span>${this.t(REL[ax].lv(this.s[ax]))}</span>`));
    } else if (tab === 'ends') {
      const all = Object.keys(T.endings);
      list.appendChild(el('div', 'gjs', `${this.t(T.ui.endingsFound)} ${this.s.endings.length} / ${all.length}`));
      for (const k of all) { const E = T.endings[k], got = this.s.endings.includes(k); list.appendChild(el('div', 'gjq' + (got ? ' done' : ' locked'), `<b>${E.num} · ${got ? this.t(E.title) : '？'}</b><span>${got ? '' : this.t(E.hint || { zh: '尚未发现', en: 'Not yet found' })}</span>`)); }
    }
    this.jour.classList.add('open');
  }
  readLetter(id) { const L = T.letters[id]; this.ctx.ui.openLetter(L); }

  // ---------------- choices & endings ----------------
  choice(c) {
    return new Promise((res) => {
      this.choiceOpen = true; document.body.classList.add('choosing'); this.ctx.audio.sfx('heart', { v: 0.5 });
      const box = this.choiceEl.querySelector('.gc');
      box.innerHTML = `<div class="q">${this.t(c.title)}</div>${c.sub ? `<div class="s">${this.t(c.sub)}</div>` : ''}<div class="opts"></div>`;
      const opts = box.querySelector('.opts');
      c.options.filter((o) => !o.hidden).forEach((o) => {
        const b = el('button', 'opt' + (o.locked ? ' locked' : ''), `<span class="l">${this.t(o.label)}</span>${o.note ? `<span class="n">${this.t(o.note)}</span>` : ''}`);
        if (!o.locked) b.addEventListener('click', (e) => { e.stopPropagation(); this.choiceEl.classList.remove('open'); this.choiceOpen = false; document.body.classList.remove('choosing'); this.ctx.audio.sfx('tick'); vibrate(); setTimeout(() => res(o.id), 200); });
        opts.appendChild(b);
      });
      this.choiceEl.classList.add('open');
    });
  }
  // progress across every playthrough: endings, quests, letters, discoveries (cards opened), story items
  progress() {
    const cards = Object.keys(T.cards).filter((k) => k !== 'sources' && k !== 'ending');
    return [
      { k: { zh: '结局', en: 'Endings' }, n: this.s.endings.length, of: Object.keys(T.endings).length },
      { k: { zh: '支线', en: 'Quests' }, n: this.s.everQuests.length, of: Object.keys(QUESTS).length },
      { k: { zh: '幽灵来信', en: 'Letters' }, n: this.s.letters.filter((l) => T.letters[l]).length, of: Object.keys(T.letters).length },
      { k: { zh: '见闻', en: 'Discoveries' }, n: this.s.seen.filter((c) => cards.includes(c)).length, of: cards.length },
      { k: { zh: '剧情物件', en: 'Story items' }, n: this.s.everItems.filter((i) => STORY_ITEMS.includes(i)).length, of: STORY_ITEMS.length },
      { k: { zh: '分支', en: 'Branches' }, n: CHOICES.reduce((a, c) => a + (this.s.ever[c.key] || []).length, 0), of: CHOICES.reduce((a, c) => a + Object.keys(c.o).length, 0) },
    ];
  }
  ending(id) {
    const first = !this.s.endings.includes(id);
    if (first) { this.s.endings.push(id); this.save(); }
    document.body.classList.add('cleared');
    const E = T.endings[id], all = Object.keys(T.endings);
    const extra = [];
    if (this.s.flags.oldRaoul && id !== 'box') extra.push({ zh: '1911 年，拍卖会上那位坐轮椅的老先生，把八音盒带回了家。', en: 'In 1911 the old man in the wheelchair took the music box home.' });
    if (this.has('musicbox') && id !== 'ghost') extra.push({ zh: '你买下的那只八音盒，至今还会在半夜自己响起来。', en: 'The music box you bought still plays by itself at midnight.' });
    const next = all.find((k) => !this.s.endings.includes(k));
    const box = this.endEl.querySelector('.ge');
    box.innerHTML = `<div class="k">${this.t(T.ui.endingK)} · ${E.num}${first ? ` <b class="new">${this.t({ zh: '新解锁', en: 'New' })}</b>` : ''}</div><h3>${this.t(E.title)}</h3><div class="d">${this.t(E.text)}</div>${extra.map((x) => `<div class="d2">${this.t(x)}</div>`).join('')}
      <div class="ends">${all.map((k) => `<span class="${this.s.endings.includes(k) ? 'on' : ''}${k === id ? ' cur' : ''}"><i>${T.endings[k].num}</i></span>`).join('')}</div>
      <div class="endc">${this.t(T.ui.endingsFound)} ${this.s.endings.length} / ${all.length}</div>
      <div class="stats">${this.progress().map((p) => `<div><b>${p.n}<small>/${p.of}</small></b><span>${this.t(p.k)}</span><i style="width:${Math.round(100 * p.n / Math.max(1, p.of))}%"></i></div>`).join('')}</div>
      ${next ? `<div class="tease">${this.t({ zh: '还有一个结局在等你：', en: 'An ending still waits for you: ' })}<em>${this.t(T.endings[next].hint)}</em></div>` : `<div class="tease">${this.t({ zh: '七个结局你都找到了。五号包厢永远为你留着。', en: 'You have found all seven endings. Box Five is yours for ever.' })}</div>`}
      <div class="pbb"><button class="again primary">${this.t({ zh: '再来一轮', en: 'Play again' })}</button><button class="treeb">${this.t({ zh: '剧情树', en: 'Story tree' })}</button><button class="night">${this.t({ zh: '从某一夜重来', en: 'Replay a night' })}</button><button class="cred">${this.t(T.ui.credits)}</button></div>`;
    box.querySelector('.again').addEventListener('click', () => { this.hideEnding(); this.restart(); });
    box.querySelector('.treeb').addEventListener('click', () => this.openTree(id));
    box.querySelector('.night').addEventListener('click', () => { this.hideEnding(); this.ctx.ui.toggleProg(true); });
    box.querySelector('.cred').addEventListener('click', () => this.ctx.ui.openCard('sources'));
    this.endEl.scrollTop = 0; this.endEl.classList.add('open'); document.body.classList.add('ending'); this.objective(null); vibrate();
  }
  // the story tree: the five nights left to right, each branching choice, the ones you have taken lit up
  openTree(cur) {
    const cols = [{ n: 0, t: { zh: '序幕', en: 'Prologue' } }, ...[1, 2, 3, 4, 5].map((n) => ({ n, t: NIGHTS[n].k }))];
    const ever = this.s.ever, now = this.s.flags;
    const col = (c) => `<div class="tcol"><div class="th">${this.t(c.t)}</div>${CHOICES.filter((x) => x.n === c.n).map((x) => `<div class="tq"><div class="tqq">${this.t(x.q)}</div>${Object.entries(x.o).map(([v, l]) => {
      const got = (ever[x.key] || []).includes(v), run = now[x.key] === v;
      return `<div class="to${got ? ' got' : ''}${run ? ' run' : ''}">${got ? this.t(l) : '？'}</div>`; }).join('')}</div>`).join('')}</div>`;
    const ends = Object.keys(T.endings).map((k) => { const E = T.endings[k], got = this.s.endings.includes(k); return `<div class="te${got ? ' got' : ''}${k === cur ? ' run' : ''}"><b>${E.num}</b>${got ? this.t(E.title) : `<small>${this.t(E.hint)}</small>`}</div>`; }).join('');
    this.tree.querySelector('.gtc').innerHTML = `<div class="tk">${this.t({ zh: '剧情树', en: 'Story tree' })}</div>
      <div class="tsub">${this.t({ zh: '亮起的是你走过的分支，描边的是这一轮的选择。“？”还没人选过。', en: 'Lit branches are ones you have taken; outlined ones are this run. “?” is still untried.' })}</div>
      <div class="tgrid">${cols.map(col).join('')}<div class="tcol ends"><div class="th">${this.t({ zh: '结局', en: 'Endings' })}</div>${ends}</div></div>`;
    this.tree.classList.add('open');
  }
  openHelp(first) {
    const touch = TOUCH;
    const rows = touch ? [
      ['☝', { zh: '单指拖动', en: 'Drag one finger' }, { zh: '环顾四周', en: 'Look around' }],
      ['•', { zh: '点地面', en: 'Tap the floor' }, { zh: '走过去', en: 'Walk there' }],
      ['◇', { zh: '点小标记', en: 'Tap a marker' }, { zh: '查看、交谈、拾起', en: 'Examine, talk, pick up' }],
      ['⤢', { zh: '双指捏合', en: 'Pinch' }, { zh: '拉近 / 拉远', en: 'Zoom in / out' }],
      ['↩', { zh: '“返回”按钮', en: 'The Back button' }, { zh: '退出特写', en: 'Leave a close-up' }],
      ['▤', { zh: '右上角', en: 'Top right' }, { zh: '地图 · 日志 · 节目单', en: 'Map · journal · programme' }],
    ] : [
      ['🖱', { zh: '拖动鼠标', en: 'Drag the mouse' }, { zh: '环顾四周', en: 'Look around' }],
      ['W A S D', { zh: '或方向键', en: 'or arrow keys' }, { zh: '走动；也可以点地面走过去', en: 'Walk — or click the floor' }],
      ['◇', { zh: '点小标记', en: 'Click a marker' }, { zh: '查看、交谈、拾起', en: 'Examine, talk, pick up' }],
      ['⇳', { zh: '滚轮 / 触控板', en: 'Wheel / trackpad' }, { zh: '拉近 / 拉远', en: 'Zoom in / out' }],
      ['M  J', { zh: '快捷键', en: 'Shortcuts' }, { zh: 'M 地图 · J 日志', en: 'M map · J journal' }],
      ['Esc', { zh: '或“返回”按钮', en: 'or the Back button' }, { zh: '退出特写', en: 'Leave a close-up' }],
      ['Space', { zh: '空格', en: 'Space' }, { zh: '下一句字幕', en: 'Next subtitle' }],
    ];
    this.help.querySelector('.ghc').innerHTML = `<div class="hk">${this.t({ zh: '怎么玩', en: 'How to play' })}</div>
      <div class="hrows">${rows.map(([ic, a, b]) => `<div><i>${ic}</i><b>${this.t(a)}</b><span>${this.t(b)}</span></div>`).join('')}</div>
      <p class="hn">${this.t({ zh: '每一夜先打开地图：金色闪烁的是今晚的主线，亮着的地点可以先去逛。你的选择会改变后面的故事。', en: 'Each night starts on the map: the pulsing gold place is tonight’s story; lit places are free to explore. Your choices change what comes later.' })}</p>
      ${first ? `<button class="hgo">${this.t({ zh: '知道了', en: 'Got it' })}</button>` : ''}`;
    const go = this.help.querySelector('.hgo'); if (go) go.addEventListener('click', () => this.help.classList.remove('open'));
    this.help.classList.add('open');
    if (first) { this.s.help = true; this.save(); }
  }
  hideEnding() { this.endEl.classList.remove('open'); document.body.classList.remove('ending'); }

  // ---------------- flow: prologue → nights → endings ----------------
  boot(Q) {
    const sc = Q.get('scene');
    if (sc != null) { // debug / screenshots: ?scene=roof&mode=roam&night=3
      const n = +(Q.get('night') || this.s.night || 1); if (Q.has('night')) this.s.night = n;
      if (Q.has('fresh')) Object.assign(this.s, fresh(), { night: n });
      const id = isNaN(+sc) ? sc : ['gate', 'prologue', 'thinkofme', 'mirror', 'lake', 'lair', 'roof', 'fall', 'masquerade', 'finale'][+sc];
      const mode = Q.get('mode') || 'event', loc = Object.keys(LOC).find((k) => LOC[k].roam === id) || id;
      if (Q.has('map')) { this.startNight(n, true); return; }
      this.ctx.goTo(id, { t: Q.get('t') || 0, cut: true, visit: { mode, loc, night: n } });
      return;
    }
    this.ctx.goTo('gate', { cut: true });
  }
  restart() { this.newGame(); this.closeMap(); this.ctx.goTo('prologue', { force: true }); }
  next(S) {
    const id = S?.def?.id;
    if (id === 'gate') { this.newGame(); this.ctx.goTo('prologue'); return; }
    if (id === 'prologue') { this.startNight(1); return; }
    if (S?.mode === 'roam') { this.openMap(); return; }
    this.eventDone();
  }
  chain() {
    const N = NIGHTS[this.s.night]; if (!N) return [];
    if (N.n === 5) return ['lake', this.s.flags.raoulTrapped ? 'cell' : null, 'finale'].filter(Boolean);
    return N.chain;
  }
  startNight(n, quick) {
    if (n > 5) return;
    this.s.night = n; this.s.chainI = 0; this.s.mainDone = false;
    if (n === 5) this.s.flags.raoulTrapped = !this.s.flags.knowsRoute && this.s.R < 2;
    // quests that open at night start
    if (n >= 2 && this.s.quests.cesar === undefined) this.quest('cesar', 0);
    if (n >= 2 && this.s.flags.box5 === 'stay' && !this.s.flags.warned) { this.s.flags.warned = true; this._warn = true; }
    this.s.snaps[n] = clone({ ...this.s, snaps: undefined });
    this.save();
    const N = NIGHTS[n];
    const go = () => { this._nightGo = null; this.nightEl.classList.remove('on'); this.openMap(); };
    if (quick) { go(); return; }
    this.nightEl.querySelector('.nk').innerHTML = this.t(N.k);
    this.nightEl.querySelector('.nt').innerHTML = this.t(N.t);
    this.nightEl.querySelector('.ns').innerHTML = this.t(N.s);
    this.nightEl.querySelector('.nl').innerHTML = this.t({ zh: '点击继续', en: 'Tap to continue' });
    this.nightEl.classList.add('on'); this.ctx.audio.sfx('glass', { n: 6, spread: 1, v: 0.03 });
    this._nightGo = go; clearTimeout(this._nt); this._nt = setTimeout(() => this._nightGo?.(), 7000);
  }
  replayNight(n) {
    const snap = this.s.snaps[n]; if (!snap) return;
    const keep = { letters: this.s.letters, seen: this.s.seen, endings: this.s.endings, snaps: this.s.snaps };
    this.s = { ...clone(snap), ...keep, v: 3 }; this.save();
    this.hideEnding(); this.startNight(n);
  }
  eventDone() {
    this.s.chainI++; this.save();
    const ch = this.chain();
    if (this.s.chainI < ch.length) { this.goChain(); return; }
    this.s.mainDone = true; this.save();
    const n = this.s.night;
    if (n >= 5) return;
    this.startNight(n + 1);
  }
  goChain() {
    const ch = this.chain(), id = ch[this.s.chainI]; if (!id) return;
    const loc = id === 'cell' ? 'cell' : id === 'finale' ? 'lair' : NIGHTS[this.s.night].main;
    this.ctx.goTo(id, { visit: { mode: 'event', loc, night: this.s.night } });
  }
  visit(loc) {
    const N = NIGHTS[this.s.night]; if (!N) return;
    this.closeMap();
    this.s.visits[loc] = (this.s.visits[loc] || 0) + 1; this.save();
    if (loc === N.main && !this.s.mainDone) { this.s.chainI = 0; this.goChain(); return; }
    const L = LOC[loc]; if (!L?.roam) return;
    this.ctx.goTo(L.roam, { visit: { mode: 'roam', loc, night: this.s.night } });
  }
  open(loc) {
    const N = NIGHTS[this.s.night]; if (!N) return false;
    if (loc === N.main && !this.s.mainDone) return 'main';
    if (N.open.includes(loc)) return 'open';
    if (loc === 'lair' && this.s.flags.passage && this.s.night >= 2 && this.s.night <= 4) return 'open';
    return false;
  }
  canMap() { const S = this.S; return !!(S && S.mode === 'roam' && this.s.night >= 1 && !this.choiceOpen && !S.player?.locked); }

  // ---------------- map ----------------
  buildPins() {
    const g = this.mapEl.querySelector('#mpins'); g.innerHTML = '';
    const NS = 'http://www.w3.org/2000/svg';
    this.pins = {};
    for (const [id, p] of Object.entries(LOC)) {
      const pin = document.createElementNS(NS, 'g'); pin.setAttribute('class', 'pin'); pin.dataset.id = id;
      const fy = p.y < 60 ? p.y + 30 : p.y - 46;
      pin.innerHTML = `<circle class="halo" cx="${p.x}" cy="${p.y}" r="9"/><circle class="c" cx="${p.x}" cy="${p.y}" r="9" stroke-width="2.5"/><circle cx="${p.x}" cy="${p.y}" r="34" fill="transparent"/><text x="${p.x + p.ox}" y="${p.y + p.oy}" text-anchor="${p.ax}"></text>
        <g class="flag"><rect x="${p.x - 46}" y="${fy - 15}" width="92" height="26" rx="13"/><text class="ft" x="${p.x}" y="${fy + 3}" text-anchor="middle"></text></g>`;
      pin.addEventListener('click', (e) => { e.stopPropagation(); this.pick(id); });
      g.appendChild(pin); this.pins[id] = pin;
    }
  }
  openMap() {
    const N = NIGHTS[this.s.night]; if (!N) return;
    this.mapOpen = true; this.sel = null; this.objective(null); this.lab.classList.remove('on');
    const M = this.mapEl;
    M.querySelector('.mk').innerHTML = this.t(N.k);
    M.querySelector('.mt').innerHTML = this.t(N.t);
    M.querySelector('.ms').innerHTML = this.t(N.s);
    const mainOpen = !this.s.mainDone;
    M.querySelector('.mguide').innerHTML = this.t(mainOpen ? { zh: `今晚的主线在「${LOC[N.main].name.zh}」。想先四处逛逛也可以，主线一开始，今晚就不能再回头了。`, en: `Tonight’s story is in ${LOC[N.main].name.en}. Explore first if you like — once the story starts, the night moves on.` } : { zh: '今晚的主线已经结束。', en: 'Tonight’s story is over.' });
    if (!this.sel) this.sel = mainOpen ? N.main : null;
    M.querySelector('.mleg').innerHTML = [['main', { zh: '今晚的主线', en: 'Tonight’s story' }], ['open', { zh: '可以去逛', en: 'Free to explore' }], ['lock', { zh: '还没开放', en: 'Not open yet' }]].map(([c, l]) => `<span class="${c}"><i></i>${this.t(l)}</span>`).join('');
    M.querySelector('#mpass').setAttribute('opacity', this.s.flags.passage ? '0.8' : '0');
    for (const [id, pin] of Object.entries(this.pins)) {
      const st = this.open(id);
      const here = this.S?.mode === 'roam' && this.S?.loc === id;
      pin.setAttribute('class', `pin ${st === 'main' ? 'main' : st ? 'open' : 'lock'}${here ? ' here' : ''}`);
      pin.querySelector('text').textContent = (LOC[id].name[this.ctx.ui.lang === 'en' ? 'en' : 'zh']);
      pin.querySelector('.ft').textContent = here ? (this.ctx.ui.lang === 'en' ? 'You are here' : '你在这里') : (this.ctx.ui.lang === 'en' ? 'Tonight' : '今晚主线');
      pin.classList.toggle('flagged', st === 'main' || here);
    }
    this.panel();
    M.classList.add('open'); document.body.classList.add('mapping');
    if (this._warn) { this._warn = false; setTimeout(() => this.ctx.ui.openLetter(T.warn), 600); }
    M.querySelector('.mx').style.display = this.S?.mode === 'roam' ? '' : 'none';
  }
  closeMap() { this.mapOpen = false; this.mapEl.classList.remove('open'); document.body.classList.remove('mapping'); }
  pick(id) {
    const st = this.open(id);
    if (!st) { this.sel = id; this.panel(); return; }
    if (this.sel === id || TOUCH === false) { this.sel = id; this.panel(); }
    this.sel = id; this.panel();
  }
  panel() {
    const N = NIGHTS[this.s.night], M = this.mapEl, id = this.sel;
    const ev = M.querySelector('.mev'), loc = M.querySelector('.mloc'), rel = M.querySelector('.mrel');
    ev.innerHTML = `<ul>${N.ev.map((e) => `<li>${this.t(e)}</li>`).join('')}</ul>`;
    if (id) {
      const st = this.open(id), L = LOC[id];
      const why = st ? '' : `<p class="why">${this.t(this.lockWhy(id))}</p>`;
      loc.innerHTML = `<div class="lk">${st === 'main' ? this.t({ zh: '今晚的主线', en: 'Tonight’s story' }) : st ? this.t({ zh: '可以去逛', en: 'Free to explore' }) : this.t({ zh: '还去不了', en: 'Not open' })}</div><h4>${this.t(L.name)}</h4>${why}${st ? `<button class="mgo">${this.t(st === 'main' ? { zh: '开始今晚的故事', en: 'Begin tonight’s story' } : { zh: '前往', en: 'Go there' })} →</button>` : ''}`;
      const b = loc.querySelector('.mgo'); if (b) b.addEventListener('click', () => this.visit(id));
      if (st === 'main') loc.insertAdjacentHTML('beforeend', `<p class="warn">${this.t({ zh: '主线开始后，今晚就没法再回头逛了。', en: 'Once the story starts, you cannot come back to explore tonight.' })}</p>`);
    } else loc.innerHTML = `<p class="hint">${this.t({ zh: '点地图上亮着的地点', en: 'Tap a lit place on the map' })}</p>`;
    rel.innerHTML = ['E', 'C', 'R'].map((ax) => `<div><b>${this.t(REL[ax].name)}</b>${this.t(REL[ax].lv(this.s[ax]))}</div>`).join('');
    for (const [pid, pin] of Object.entries(this.pins)) pin.classList.toggle('sel', pid === id);
  }
  lockWhy(id) {
    if (id === 'cell') return { zh: '只有终章那一夜才会去到这里。', en: 'You only come here on the last night.' };
    if (id === 'lair') return this.s.flags.passage ? { zh: '今晚这条密道走不通。', en: 'The passage is closed tonight.' } : { zh: '找到通往湖底的路，才能去巢穴。', en: 'Find the way down to the lake first.' };
    if (id === 'lake') return { zh: '地下湖要到第四夜才对你敞开。', en: 'The lake opens to you on the fourth night.' };
    return { zh: '今晚这里锁着。', en: 'It is locked tonight.' };
  }

  // ---------------- interactables ----------------
  // Each interactable gets a small DOM marker (crisp, never blooms). Tapping the marker uses the item;
  // taps that miss fall back to the nearest marker on screen, so small things are easy to hit on a phone.
  setScene(S) {
    this.items = S.items || []; this.S = S; this.hover = null; this.lab.classList.remove('on');
    this.marks.innerHTML = '';
    S.loc = this.ctx.visit?.loc; S.night = this.ctx.visit?.night || this.s.night;
    for (const it of this.items) this.prepare(S, it);
    document.body.classList.toggle('roam', S.mode === 'roam');
    this.mapBtn.classList.toggle('on', this.s.night >= 1);
    if (S.player && !this.s.help) { clearTimeout(this._ht); this._ht = setTimeout(() => { if (!this.s.help && !this.choiceOpen) this.openHelp(true); }, 2600); }
  }
  prepare(S, it) {
    if (it._ready) return; it._ready = true;
    it.reach = it.reach ?? 2.4;
    if (!it.hit) { it.hit = new THREE.Mesh(new THREE.SphereGeometry((it.hr ?? 0.4) * (TOUCH ? 1.35 : 1), 8, 6), new THREE.MeshBasicMaterial({ visible: false })); it.hit.position.copy(it.at); S.scene.add(it.hit); }
    if (it.glint !== false) {
      const m = el('button', 'gmk' + (it.letter ? ' letter' : it.quest ? ' quest' : it.lines ? ' talk' : ''), '<i></i>');
      m.addEventListener('pointerdown', (e) => e.stopPropagation());
      m.addEventListener('click', (e) => { e.stopPropagation(); if (this.choiceOpen || this.mapOpen || this.S?.player?.locked) return; this.activate(it, this.S, this.ctx); });
      m.addEventListener('pointerenter', () => { this.hoverMk = it; });
      m.addEventListener('pointerleave', () => { if (this.hoverMk === it) this.hoverMk = null; });
      this.marks.appendChild(m); it.mk = m;
    }
  }
  addItem(S, it) { this.prepare(S, it); }
  active(it) { return !(it.done && it.once) && (!it.when || it.when(this.S)); }
  screenOf(it, S) { v3.copy(it.at).project(S.camera); return { x: (v3.x * 0.5 + 0.5) * VP.w, y: (-v3.y * 0.5 + 0.5) * VP.h, front: v3.z < 1 && Math.abs(v3.x) < 1.02 && Math.abs(v3.y) < 1.02 }; }
  update(dt, S, ctx) {
    if (!S.items || S !== this.S) return;
    const P = S.player?.pos;
    let best = null;
    if (!this.choiceOpen && !this.mapOpen && !ctx.ui.cardOpen && !S.player?.locked && !TOUCH && (ctx.pointer.px || ctx.pointer.py)) {
      const hits = this.items.filter((it) => this.active(it)).map((it) => it.hit);
      const h = hits.length ? ctx.pick(S.camera, hits) : null;
      if (h) best = this.items.find((it) => it.hit === h.object || it.hit === h.object.parent || (it.hit.getObjectById && it.hit.getObjectById(h.object.id)));
    }
    if (!best && this.hoverMk && this.active(this.hoverMk)) best = this.hoverMk;
    this.hover = best;
    const hide = this.choiceOpen || this.mapOpen || ctx.ui.cardOpen || S.player?.locked;
    for (const it of this.items) {
      if (!it.mk) continue;
      const on = !hide && this.active(it);
      let show = false;
      if (on) {
        const sp = this.screenOf(it, S), near = P ? Math.hypot(it.at.x - P.x, it.at.z - P.z) : 0;
        show = sp.front && (near < (it.reach > 20 ? 80 : 34));
        if (show) it.mk.style.transform = `translate(${sp.x.toFixed(1)}px, ${sp.y.toFixed(1)}px)`;
      }
      it.mk.classList.toggle('on', show);
      it.mk.classList.toggle('hot', it === best);
      it.mk.classList.toggle('seen', !!it.seenOnce);
    }
    if (best) {
      const far = P && Math.hypot(best.at.x - P.x, best.at.z - P.z) > best.reach;
      const L = best.label || T.cards[best.card]?.title || (best.letter ? T.ui.letterLabel : null);
      this.lab.innerHTML = `${L ? this.t(L) : ''}<small>${this.t(far ? T.ui.walkTo : (best.verb || (best.card && !best.use ? T.ui.examine : T.ui.interact)))}</small>`;
      this.lab.style.transform = `translate(${ctx.pointer.px + 18}px, ${ctx.pointer.py + 14}px)`;
      this.lab.classList.add('on'); document.body.style.cursor = 'pointer';
    } else if (!TOUCH) { this.lab.classList.remove('on'); document.body.style.cursor = ''; }
    // the back button shows whenever you are in a close-up
    document.body.classList.toggle('closeup', !!(S.player && ((S.player.cine && !S.player.locked) || S.seated || S.scope || S.zoomed)));
    // waypoint for the current objective
    const g = typeof S.goal === 'function' ? S.goal() : S.goal;
    const show = g && this._obj && !this.choiceOpen && !S.player?.locked && !this.mapOpen;
    this.beacon.classList.toggle('on', !!show);
    this.obj.classList.toggle('hasgo', !!(g && S.player));
    if (show) {
      v3.copy(g); if (v3.y === 0) v3.y = 1.2; v3.project(S.camera);
      const behind = v3.z > 1; let x = v3.x, y = v3.y; if (behind) { x = -x; y = -y; }
      const off = behind || Math.abs(x) > 0.9 || Math.abs(y) > 0.85;
      if (off) { const k = 1 / Math.max(Math.abs(x) / 0.9, Math.abs(y) / 0.85, 1e-3); x *= k; y *= k; x = Math.max(-0.9, Math.min(0.9, x)); y = Math.max(-0.85, Math.min(0.85, y)); }
      this.beacon.style.transform = `translate(${(x * 0.5 + 0.5) * VP.w}px, ${(-y * 0.5 + 0.5) * VP.h}px)`;
      this.beacon.classList.toggle('off', off);
      this.beacon.querySelector('.arr').style.transform = `rotate(${Math.atan2(-y, x)}rad)`;
      const d = P ? Math.hypot(g.x - P.x, g.z - P.z) : 0; this.beacon.querySelector('b').textContent = d > 1.5 ? `${d.toFixed(0)} m` : '';
    }
  }
  click(S, ctx) {
    if (!S.items || this.choiceOpen || this.mapOpen || S.player?.locked) return false;
    const act = this.items.filter((i) => this.active(i));
    const hits = act.map((i) => i.hit);
    const h = hits.length ? ctx.pick(S.camera, hits) : null;
    let it = h ? this.items.find((i) => i.hit === h.object || (i.hit.getObjectById && i.hit.getObjectById(h.object.id))) : null;
    if (!it) { // nearest marker within reach of the finger
      const R = TOUCH ? 56 : 30; let bd = R;
      for (const i of act) { if (!i.mk || !i.mk.classList.contains('on')) continue; const sp = this.screenOf(i, S); const d = Math.hypot(sp.x - ctx.pointer.px, sp.y - ctx.pointer.py); if (d < bd) { bd = d; it = i; } }
    }
    if (!it) return false;
    this.activate(it, S, ctx);
    return true;
  }
  activate(it, S, ctx) {
    const P = S.player?.pos;
    if (P && Math.hypot(it.at.x - P.x, it.at.z - P.z) > it.reach && it.walk !== false && S.player.speed > 0) {
      this.ret = { pos: P.clone(), yaw: S.player.lookYaw, pitch: S.player.lookPitch };
      const d = v3.set(it.at.x - P.x, 0, it.at.z - P.z); const L = d.length(); d.multiplyScalar((L - it.reach * 0.7) / L);
      S.player.walkTo(new THREE.Vector3(P.x + d.x, 0, P.z + d.z));
    }
    if (TOUCH) { // show the label briefly on tap
      const L = it.label || T.cards[it.card]?.title || (it.letter ? T.ui.letterLabel : null);
      const sp = this.screenOf(it, S);
      if (L) { this.lab.innerHTML = this.t(L); this.lab.style.transform = `translate(${sp.x + 14}px, ${sp.y - 44}px)`; this.lab.classList.add('on'); clearTimeout(this._lt); this._lt = setTimeout(() => this.lab.classList.remove('on'), 1600); }
    }
    this.use(it, S, ctx);
  }
  use(it, S, ctx) {
    if (!this.active(it)) return;
    if (it.face !== false && S.player) S.player.face(it.at, 1);
    it.done = true; it.seenOnce = true;
    if (it.letter) { this.collect(it.letter); this.readLetter(it.letter); }
    if (it.use) it.use(ctx, it);
    if (it.card && !it.use) { this.seen(it.card); ctx.ui.openCard(it.card); }
    else if (it.card) this.seen(it.card);
    ctx.audio.sfx('tick'); vibrate();
  }
  // Esc / back button: leave a close-up / step back to where you were
  back(S, ctx) {
    if (this.mapOpen) { if (S?.mode === 'roam') this.closeMap(); return true; }
    if (!S?.player || this.choiceOpen) return false;
    if (S.player.cine && !S.player.locked) { S.player.shot(null); S.zoomed = false; S.scope = false; return true; }
    if (S.seatedStand) { S.seatedStand(ctx); return true; }
    if (this.ret && !S.player.locked) { S.player.walkTo(this.ret.pos); S.player.lookYaw = this.ret.yaw; S.player.lookPitch = this.ret.pitch; this.ret = null; return true; }
    S.player.zoomK = 1; return false;
  }
  // goal: a waypoint the current objective points at (Vector3 or function)
  goal(p, label) { this.S && (this.S.goal = p); this._gl = label; }
  goTo(S) {
    const g = typeof S.goal === 'function' ? S.goal() : S.goal; const Pl = S.player; if (!g || !Pl || Pl.locked) return;
    this.ret = null;
    const fy = Pl.floorY(g.x, g.z), high = g.y > fy + 2.4, reachable = Pl.speed > 0 && Pl.inside(g.x, g.z);
    const look = new THREE.Vector3(g.x, g.y > 0.01 ? g.y : fy + 1.0, g.z);
    if (high || !reachable) { Pl.face(look, 1); return; }   // out of reach (a chandelier, a seat beyond the rail): just turn to it
    Pl.walkTo(g, () => Pl.face(look, 1)); Pl.face(look, 1);
  }
  floorClick(S, ctx) {
    if (!S.player || !S.floor || S.player.locked || this.choiceOpen || this.mapOpen) return false;
    const h = ctx.pick(S.camera, S.floor); if (!h) return false;
    if (!S.player.inside(h.point.x, h.point.z)) return false;
    S.player.walkTo(h.point); this.marker(h.point, S); return true;
  }
  marker(p, S) {
    v3.copy(p); v3.y = (S.player?.floorY(p.x, p.z) || 0) + 0.02; v3.project(S.camera);
    this.dot.style.transform = `translate(${(v3.x * 0.5 + 0.5) * VP.w}px, ${(-v3.y * 0.5 + 0.5) * VP.h}px)`;
    this.dot.classList.remove('on'); void this.dot.offsetWidth; this.dot.classList.add('on');
  }
}
