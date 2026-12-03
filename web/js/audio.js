// Web Audio engine: sample cues (public-domain recordings) + synthesized organ, music box, pads and SFX.
// Licensed tracks can replace any cue: put files in audio/ and list them in audio/override.json {"cueName": "file.mp3"}.
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
// XHS offline build (tools/xhs): audio ships as base64 chunk scripts audio/<file stem>.js that fill window.PHO_AUDIO[<stem>];
// each chunk is injected the first time its cue is needed. The web build never defines PHO_AUDIO and keeps using fetch().
const packed = (url) => {
  const P = window.PHO_AUDIO, key = url.replace(/^.*\//, '').replace(/\.\w+$/, '');
  return (P[key] ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'audio/' + key + '.js'; s.onload = () => { s.remove(); ok(); }; s.onerror = no; document.head.appendChild(s); }))
    .then(() => { const b = atob(P[key]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; });
};

export class Audio {
  constructor() {
    this.on = true; this.ready = false; this.buffers = new Map(); this.cur = null; this.ambCur = null;
    this.tracks = {}; this.loading = new Map(); this.cachedBytes = 0;
    this.pendingMusic = null; this.holdMusic = false; this.sceneNumber = 0;
    this.effects = new Set();
  }
  unlock() {
    // iOS: play as media (not ringer audio) so the silent switch does not mute the piece (Safari / WKWebView 16.4+)
    try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch (e) {}
    // the system suspends / interrupts audio (background, a call, screen lock): any later gesture brings it back
    if (this.ac) { if (this.ac.state !== 'running') { try { const r = this.ac.resume(); if (r && r.catch) r.catch(() => {}); } catch (e) {} } return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const ac = this.ac = new AC({ latencyHint: 'interactive' });
    this.master = ac.createGain(); this.master.gain.value = this.on ? 1 : 0;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.25;
    this.master.connect(comp).connect(ac.destination);
    this.an = ac.createAnalyser(); this.an.fftSize = 2048; comp.connect(this.an);
    this.musicBus = ac.createGain(); this.duckG = ac.createGain(); this.musicBus.connect(this.duckG).connect(this.master);
    this.sfxBus = ac.createGain(); this.sfxBus.gain.value = 0.9; this.sfxBus.connect(this.master);
    this.ambBus = ac.createGain(); this.ambBus.gain.value = 0.6; this.ambBus.connect(this.duckG);
    this.verb = ac.createConvolver();
    this.verbG = ac.createGain(); this.verbG.gain.value = 0.55; this.verb.connect(this.verbG).connect(this.master);
    this.hall = ac.createConvolver();
    this.hallG = ac.createGain(); this.hallG.gain.value = 0.7; this.hall.connect(this.hallG).connect(this.master);
    this.ready = true;
    if (ac.state !== 'running') ac.resume().catch(() => {});
    const responses = this.roomResponses();
    if (window.PHO_AUDIO) {
      // Unlock and play on the gesture. Build the room reflections between frames.
      const fill = () => {
        const end = performance.now() + 3;
        do { if (responses.next().done) return; } while (performance.now() < end);
        setTimeout(fill, 0);
      };
      setTimeout(fill, 0);
    } else {
      while (!responses.next().done) { /* prepare both rooms before playback */ }
    }
    if (this.pendingAmb) { this.amb(...this.pendingAmb); this.pendingAmb = null; }
    const loaded = tracks => {
      this.tracks = tracks;
      this.tracksLoaded = true;
      if (this.nextOpening) this.preloadOpening(this.nextOpening.name);
      this.prepareMusic(this.pendingMusic);
    };
    if (window.PHO_AUDIO_MANIFEST) { loaded(window.PHO_AUDIO_MANIFEST); return; }
    const readTracks = async (file, optional = false) => {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const r = await fetch('audio/' + file);
          if (optional && r.status === 404) return {};
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return await r.json();
        } catch (e) { if (attempt) console.warn('Audio track list unavailable:', file, e); }
      }
      return {};
    };
    Promise.all([readTracks('manifest.json'), readTracks('override.json', true)])
      .then(([tracks, overrides]) => loaded({ ...tracks, ...overrides }));
  }
  toggle() { this.on = !this.on; if (this.master) this.master.gain.setTargetAtTime(this.on ? 1 : 0, this.ac.currentTime, 0.2); return this.on; }
  duck(v) { if (this.duckG) this.duckG.gain.setTargetAtTime(v ? 0.35 : 1, this.ac.currentTime, 0.4); }
  get now() { return this.ac ? this.ac.currentTime : 0; }
  *roomResponses() {
    const ac = this.ac;
    for (const [node, sec, decay] of [[this.verb, 3.6, 2.2], [this.hall, 6.5, 2.8]]) {
      const n = Math.floor(ac.sampleRate * sec), buffer = ac.createBuffer(2, n, ac.sampleRate);
      for (let c = 0; c < 2; c++) {
        const data = buffer.getChannelData(c);
        let lp = 0;
        for (let start = 0; start < n; start += 2048) {
          const end = Math.min(start + 2048, n);
          for (let i = start; i < end; i++) {
            const t = i / n;
            lp += (Math.random() * 2 - 1 - lp) * (0.5 - 0.42 * t);
            data[i] = lp * Math.pow(1 - t, decay) * (i < 300 ? i / 300 : 1);
          }
          yield;
        }
      }
      node.buffer = buffer;
      yield;
    }
  }
  async buf(url) {
    if (this.buffers.has(url)) {
      const b = this.buffers.get(url);
      this.buffers.delete(url); this.buffers.set(url, b);
      return b;
    }
    if (!this.loading.has(url)) {
      const load = async () => {
        let bytes;
        if (window.PHO_AUDIO) bytes = await packed(url);
        else {
          const r = await fetch(url);
          if (!r.ok) throw new Error('HTTP ' + r.status);
          bytes = await r.arrayBuffer();
        }
        const b = await this.ac.decodeAudioData(bytes);
        const size = b.length * b.numberOfChannels * 4;
        // Only cache fully decoded buffers. Active sources retain their own audio.
        while (this.buffers.size && this.cachedBytes + size > 96 * 1024 * 1024) {
          const [key, old] = this.buffers.entries().next().value;
          this.cachedBytes -= old.length * old.numberOfChannels * 4;
          this.buffers.delete(key);
        }
        this.buffers.set(url, b); this.cachedBytes += size;
        return b;
      };
      this.loading.set(url, load().catch(e => { console.warn('Audio unavailable:', url, e); return null; })
        .finally(() => this.loading.delete(url)));
    }
    return this.loading.get(url);
  }
  // Load the incoming cue during the title, then start it from the beginning on release.
  beginScene(holdMusic) {
    this.sceneNumber++;
    this.stopMusic(1);
    this.holdMusic = holdMusic;
    for (const source of this.effects) source.stop(this.now);
    this.effects.clear();
  }
  releaseSceneMusic() {
    this.holdMusic = false;
    this.startPreparedMusic(this.pendingMusic);
  }
  music(name, o = {}) {
    if (this.cur?.name === name && !o.restart) {
      if (o.gain != null) this.cur.g.gain.setTargetAtTime(o.gain, this.now, 0.15);
      return this.cur;
    }
    this.stopMusic(o.xfade ?? 2.5);
    const cue = { name, options: o, onBeat: o.onBeat, nodes: [] };
    this.pendingMusic = cue;
    this.prepareMusic(cue);
    return cue;
  }
  // Keep the next scene's short opening available even if a large ambience evicts it from the cache.
  preloadOpening(name) {
    if (window.PHO_AUDIO) return;
    if (!this.tracksLoaded) { this.nextOpening = { name }; return; }
    const file = this.tracks[name]?.opening;
    if (!file) return;
    if (this.nextOpening?.file !== file) {
      const url = 'audio/' + file;
      const buffer = this.buf(url).then(first => first || this.buf(url));
      this.nextOpening = { name, file, buffer };
    }
    return this.nextOpening.buffer;
  }
  async prepareOpening(cue, url) {
    // Both files start on the same AAC packet. Whichever arrives first can start the performance.
    const opening = this.preloadOpening(cue.name);
    this.nextOpening = null;
    let openingFailed = false, failures = 0;
    const trySynth = () => {
      if (!openingFailed || failures < 2 || cue.name !== 'toccata' || cue.prepared || this.pendingMusic !== cue) return;
      cue.prepared = true;
      this.startPreparedMusic(cue);
    };
    opening.then(buffer => {
      if (!buffer) { openingFailed = true; trySynth(); return; }
      if (cue.prepared || this.pendingMusic !== cue) return;
      cue.opening = true; cue.buffer = buffer; cue.prepared = true;
      this.startPreparedMusic(cue);
    });
    let retryMs = 1000;
    while (this.pendingMusic === cue || this.cur === cue) {
      const buffer = await this.buf(url);
      if (this.pendingMusic !== cue && this.cur !== cue) return;
      if (buffer) {
        cue.opening = false;
        if (this.cur === cue) {
          // Do not replay the opening. If a connection outlasted it, resume at its last sample.
          const when = Math.max(this.now + 0.1, cue.synthEndsAt || 0);
          const playedDuration = cue.buffer?.duration ?? (cue.synthEndsAt - cue.startedAt);
          const offset = Math.min(playedDuration, Math.max(0, when - cue.startedAt));
          if (cue.buffer) cue.nodes[0].stop(when);
          this.playRecording(cue, buffer, when, offset);
        } else {
          cue.buffer = buffer; cue.prepared = true;
          this.startPreparedMusic(cue);
        }
        return;
      }
      // The opening can still play. Recover the original recording after connectivity returns.
      failures++; trySynth();
      await new Promise(ok => setTimeout(ok, retryMs));
      retryMs = Math.min(15000, retryMs * 2);
    }
  }
  async prepareMusic(cue) {
    if (!cue || !this.tracksLoaded) return;
    const t = this.tracks[cue.name];
    if (t) {
      const url = 'audio/' + (t.file || t);
      if (t.opening && !window.PHO_AUDIO && !(cue.options.loop ?? t.loop ?? true) &&
          !(cue.options.offset ?? t.offset) && !this.buffers.has(url)) return this.prepareOpening(cue, url);
      cue.buffer = await this.buf(url);
      if (this.pendingMusic !== cue) return;
      if (!cue.buffer) cue.buffer = await this.buf(url);
    }
    cue.prepared = true;
    this.startPreparedMusic(cue);
  }
  startPreparedMusic(cue) {
    if (!cue?.prepared || this.holdMusic || this.pendingMusic !== cue) return;
    this.pendingMusic = null;
    const { name, options: o, buffer } = cue;
    if (!buffer && !SYNTH[name]) {
      if (this.bed && this.bed[0] !== name) this.playBed();
      return;
    }
    const t = this.tracks[name];
    const g = cue.g = this.ac.createGain(); g.gain.value = 0; g.connect(this.musicBus);
    const send = this.ac.createGain(); send.gain.value = o.verb ?? 0.25; g.connect(send).connect(this.verb);
    this.cur = cue;
    g.gain.setTargetAtTime(o.gain ?? t?.gain ?? 0.8, this.now, (o.fadeIn ?? 1.5) / 3);
    cue.startedAt = this.now + (buffer ? 0.05 : 0.1);
    if (!buffer) { SYNTH[name](this, g, cue.startedAt, cue); return; }
    this.playRecording(cue, buffer, cue.startedAt, o.offset ?? t.offset ?? 0);
  }
  playRecording(cue, buffer, when, offset) {
    const { name, options: o } = cue, t = this.tracks[name];
    cue.buffer = buffer;
    const source = this.ac.createBufferSource(); source.buffer = buffer; source.loop = o.loop ?? t.loop ?? true;
    if (t.loopStart != null) { source.loopStart = t.loopStart; source.loopEnd = t.loopEnd || buffer.duration; }
    source.connect(cue.g); cue.nodes.push(source);
    if (!source.loop && !cue.opening) source.onended = () => {
      if (this.cur !== cue) return;
      this.stopMusic(0.2);
      if (this.bed && this.bed[0] !== name) this.playBed();
    };
    source.start(when, offset);
  }
  // bed: the quiet loop a scene falls back to (and plays on free visits)
  setBed(name, gain = 0.4) { this.bed = name ? [name, gain] : null; }
  playBed() { if (this.bed) this.music(this.bed[0], { gain: this.bed[1], fadeIn: 4 }); }
  stopMusic(fade = 2) {
    this.pendingMusic = null;
    const c = this.cur; if (!c) return; this.cur = null;
    c.dead = true; clearTimeout(c.to);
    c.g.gain.cancelScheduledValues(this.now); c.g.gain.setTargetAtTime(0, this.now, fade / 4);
    setTimeout(() => { for (const n of c.nodes) try { n.stop(); } catch {} c.g.disconnect(); }, fade * 1000 + 600);
  }
  amb(name, o = {}) {
    if (!this.ready) { this.pendingAmb = [name, o]; return; }
    if (this.ambCur?.name === name) {
      this.ambCur.g.gain.setTargetAtTime(o.gain ?? 1, this.now, 0.4);
      return;
    }
    const old = this.ambCur; if (old) { old.g.gain.setTargetAtTime(0, this.now, 1); setTimeout(() => { for (const n of old.nodes) try { n.stop(); } catch {} old.g.disconnect(); }, 5000); }
    if (!name) { this.ambCur = null; return; }
    const g = this.ac.createGain(); g.gain.value = 0; g.connect(this.ambBus); g.gain.setTargetAtTime(o.gain ?? 1, this.now, 1.2);
    const a = this.ambCur = { name, g, nodes: [] };
    AMB[name]?.(this, g, a);
  }
  noise(sec = 2) {
    if (!this._nb) { const n = this.ac.sampleRate * 4, b = this.ac.createBuffer(1, n, this.ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this._nb = b; }
    const s = this.ac.createBufferSource(); s.buffer = this._nb; s.loop = true; return s;
  }
  // ---------- instruments ----------
  organ(midi, t, dur, vel = 0.5, out, o = {}) {
    if (!this.ac) return { release() {} };
    const ac = this.ac; out = out || this.sfxBus;
    const g = ac.createGain(); g.gain.value = 0;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + (o.att ?? 0.035)); g.gain.setValueAtTime(vel, t + dur); g.gain.setTargetAtTime(0, t + dur, o.rel ?? 0.18);
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(9000, 2200 + midi * 40); lp.Q.value = 0.3;
    g.connect(lp); lp.connect(out); const s = ac.createGain(); s.gain.value = o.verb ?? 0.9; lp.connect(s).connect(this.hall);
    const f = mtof(midi);
    const ranks = o.ranks || [[0.5, 0.35], [1, 0.5], [2, 0.32], [3, 0.12], [4, 0.16], [6, 0.06], [8, 0.07]];
    const oscs = [];
    for (const [m, a] of ranks) {
      if (f * m > 12000) continue;
      for (const det of [-3, 4]) {
        const os = ac.createOscillator(); os.type = m >= 4 ? 'sine' : 'triangle'; os.frequency.value = f * m; os.detune.value = det;
        const og = ac.createGain(); og.gain.value = a * 0.22; os.connect(og).connect(g); os.start(t); os.stop(t + dur + 1.6); oscs.push(os);
      }
    }
    // chiff: breathy attack transient
    const n = this.noise(); const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * 3; bp.Q.value = 4;
    const ng = ac.createGain(); ng.gain.setValueAtTime(0, t); ng.gain.linearRampToValueAtTime(vel * 0.25, t + 0.012); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    n.connect(bp).connect(ng).connect(lp); n.start(t, Math.random() * 3); n.stop(t + 0.2);
    return { g, oscs, release: (tt) => { g.gain.cancelScheduledValues(tt); g.gain.setTargetAtTime(0, tt, o.rel ?? 0.18); for (const os of oscs) os.stop(tt + 1.4); } };
  }
  tine(midi, t, vel = 0.3, out) { // music-box comb tooth (FM)
    if (!this.ac) return;
    const ac = this.ac; out = out || this.sfxBus;
    const f = mtof(midi), car = ac.createOscillator(), mod = ac.createOscillator(), mg = ac.createGain(), g = ac.createGain();
    car.frequency.value = f; mod.frequency.value = f * 3.5; mg.gain.setValueAtTime(f * 1.6, t); mg.gain.exponentialRampToValueAtTime(f * 0.05, t + 0.5);
    mod.connect(mg).connect(car.frequency);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0008, t + 2.6);
    const h = ac.createOscillator(); h.frequency.value = f * 5.4; const hg = ac.createGain(); hg.gain.setValueAtTime(vel * 0.12, t); hg.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    h.connect(hg).connect(out);
    car.connect(g).connect(out); const s = ac.createGain(); s.gain.value = 0.35; g.connect(s).connect(this.verb);
    for (const o of [car, mod, h]) { o.start(t); o.stop(t + 2.8); }
  }
  pad(midis, t, dur, vel = 0.12, out, o = {}) { // soft choir / strings pad
    if (!this.ac) return;
    const ac = this.ac; out = out || this.sfxBus;
    const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + (o.att ?? 2)); g.gain.setValueAtTime(vel, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + (o.rel ?? 3));
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o.lp ?? 1400; lp.Q.value = 0.5;
    const f1 = ac.createBiquadFilter(); f1.type = 'peaking'; f1.frequency.value = 800; f1.gain.value = 6; f1.Q.value = 1.4;
    g.connect(f1).connect(lp).connect(out); const s = ac.createGain(); s.gain.value = 1; lp.connect(s).connect(this.hall);
    for (const m of midis) for (const det of [-9, -2, 6, 11]) {
      const os = ac.createOscillator(); os.type = 'sawtooth'; os.frequency.value = mtof(m); os.detune.value = det;
      const og = ac.createGain(); og.gain.value = 0.08; os.connect(og).connect(g); os.start(t); os.stop(t + dur + (o.rel ?? 3) + 0.2);
    }
    return g;
  }
  boom(t, vel = 0.9, out) {
    if (!this.ac) return;
    const ac = this.ac; out = out || this.sfxBus; t = t ?? this.now;
    const o = ac.createOscillator(); o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(32, t + 1.2);
    const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + 3);
    o.connect(g).connect(out); const s = ac.createGain(); s.gain.value = 0.6; g.connect(s).connect(this.hall); o.start(t); o.stop(t + 3.2);
    const n = this.noise(), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(1800, t); lp.frequency.exponentialRampToValueAtTime(120, t + 1);
    const ng = ac.createGain(); ng.gain.setValueAtTime(vel * 0.5, t); ng.gain.exponentialRampToValueAtTime(0.001, t + 1.6); n.connect(lp).connect(ng).connect(out); n.start(t); n.stop(t + 1.8);
  }
  sample(file, o = {}) {
    if (!this.ready) return;
    const scene = this.sceneNumber;
    this.buf('audio/' + file + '.m4a').then((b) => {
      if (!b || (o.loop ? this.ambCur?.g !== o.bus : this.sceneNumber !== scene)) return;
      const s = this.ac.createBufferSource(); s.buffer = b; s.playbackRate.value = o.rate ?? 1; s.loop = !!o.loop;
      const g = this.ac.createGain(); g.gain.value = o.v ?? 1; s.connect(g).connect(o.bus || this.sfxBus);
      if (o.verb) { const v = this.ac.createGain(); v.gain.value = o.verb; g.connect(v).connect(this.hall); }
      s.start(this.now + (o.delay || 0), o.offset || 0); if (o.dur) s.stop(this.now + (o.delay || 0) + o.dur);
      if (!o.loop) {
        this.effects.add(s);
        s.onended = () => this.effects.delete(s);
      }
      o.node?.(s, g);
    });
  }
  sfx(name, o = {}) {
    if (!this.ready || !this.on) return;
    const smp = SAMPLED[name];
    if (smp) { for (const [f, v] of smp) this.sample(f, { v: (o.v ?? 1) * v, delay: o.delay, dur: o.dur, verb: 0.25 }); if (!SFX[name] || SAMPLED_ONLY.has(name)) return; }
    SFX[name]?.(this, this.now + (o.delay || 0), o);
  }
}

// recorded effects (CC0) — layered over / replacing the synthesized ones
const SAMPLED = { applause: [['sfx_applause', 1]], wind_up: [['sfx_windup', 0.9]], match: [['sfx_match', 0.9]], crash: [['sfx_fall', 0.55], ['sfx_shatter', 0.5]], shatter: [['sfx_shatter', 0.8]], thunder: [['sfx_thunder', 1]], blowout: [['sfx_blowout', 0.8]], rattle: [['sfx_rattle', 0.7]], oars: [['sfx_oars', 0.8]] };
const SAMPLED_ONLY = new Set(['applause', 'wind_up', 'match', 'shatter', 'thunder', 'blowout', 'rattle', 'oars']);
// ---------- SFX ----------
const SFX = {
  tick(a, t) { const ac = a.ac, o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 2400; g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06); o.connect(g).connect(a.sfxBus); o.start(t); o.stop(t + 0.08); },
  gavel(a, t) {
    const ac = a.ac;
    for (const [dt, v] of [[0, 1], [0.32, 0.8], [0.62, 1]]) {
      const o = ac.createOscillator(); o.frequency.setValueAtTime(220, t + dt); o.frequency.exponentialRampToValueAtTime(70, t + dt + 0.08);
      const g = ac.createGain(); g.gain.setValueAtTime(0.7 * v, t + dt); g.gain.exponentialRampToValueAtTime(0.001, t + dt + 0.25);
      o.connect(g).connect(a.sfxBus); const s = ac.createGain(); s.gain.value = 0.7; g.connect(s).connect(a.verb); o.start(t + dt); o.stop(t + dt + 0.3);
      const n = a.noise(), bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 1.2;
      const ng = ac.createGain(); ng.gain.setValueAtTime(0.35 * v, t + dt); ng.gain.exponentialRampToValueAtTime(0.001, t + dt + 0.05); n.connect(bp).connect(ng).connect(a.sfxBus); n.start(t + dt); n.stop(t + dt + 0.08);
    }
  },
  whoosh(a, t, o) {
    const ac = a.ac, n = a.noise(), bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.8;
    const d = o.dur || 2.2; bp.frequency.setValueAtTime(o.f0 || 200, t); bp.frequency.exponentialRampToValueAtTime(o.f1 || 2400, t + d * 0.6); bp.frequency.exponentialRampToValueAtTime(o.f2 || 500, t + d);
    const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.v || 0.4, t + d * 0.5); g.gain.linearRampToValueAtTime(0, t + d);
    n.connect(bp).connect(g).connect(a.sfxBus); const s = ac.createGain(); s.gain.value = 0.5; g.connect(s).connect(a.verb); n.start(t, Math.random() * 2); n.stop(t + d + 0.1);
  },
  glass(a, t, o) { // shimmering crystal pings
    const n = o.n || 24;
    for (let i = 0; i < n; i++) {
      const tt = t + Math.random() * (o.spread || 1.6), ac = a.ac, os = ac.createOscillator(), g = ac.createGain();
      os.type = 'sine'; os.frequency.value = 2200 + Math.random() * 5200;
      g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime((o.v || 0.06) * (0.4 + Math.random()), tt + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.4 + Math.random() * 1.2);
      os.connect(g).connect(a.sfxBus); const s = ac.createGain(); s.gain.value = 0.8; g.connect(s).connect(a.verb); os.start(tt); os.stop(tt + 1.8);
    }
  },
  crash(a, t) {
    a.boom(t, 0.55); SFX.glass(a, t, { n: 110, spread: 2.6, v: 0.045 });
    const ac = a.ac, n = a.noise(), hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
    const g = ac.createGain(); g.gain.setValueAtTime(0.35, t); g.gain.exponentialRampToValueAtTime(0.001, t + 3.5); n.connect(hp).connect(g).connect(a.sfxBus);
    const s = ac.createGain(); s.gain.value = 0.6; g.connect(s).connect(a.hall); n.start(t); n.stop(t + 3.6);
  },
  applause(a, t, o) {
    const ac = a.ac, d = o.dur || 6, g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.v || 0.5, t + 1.2); g.gain.setValueAtTime(o.v || 0.5, t + d - 2); g.gain.linearRampToValueAtTime(0, t + d);
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1700; bp.Q.value = 0.6; g.connect(bp).connect(a.sfxBus); const s = ac.createGain(); s.gain.value = 0.9; bp.connect(s).connect(a.hall);
    for (let i = 0; i < d * 90; i++) {
      const tt = t + Math.random() * d, n = a.noise(), cg = ac.createGain();
      cg.gain.setValueAtTime(0, tt); cg.gain.linearRampToValueAtTime(0.25 + Math.random() * 0.5, tt + 0.002); cg.gain.exponentialRampToValueAtTime(0.001, tt + 0.03 + Math.random() * 0.03);
      n.connect(cg).connect(g); n.start(tt, Math.random() * 3); n.stop(tt + 0.08);
    }
  },
  drip(a, t) {
    const ac = a.ac, o = ac.createOscillator(), g = ac.createGain(), f = 900 + Math.random() * 900;
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 2.2, t + 0.08);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.08, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    o.connect(g).connect(a.sfxBus); const s = ac.createGain(); s.gain.value = 1.4; g.connect(s).connect(a.hall); o.start(t); o.stop(t + 0.2);
  },
  splash(a, t) {
    const ac = a.ac, n = a.noise(), bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(600, t); bp.frequency.exponentialRampToValueAtTime(2600, t + 0.3); bp.Q.value = 0.7;
    const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.25, t + 0.03); g.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
    n.connect(bp).connect(g).connect(a.sfxBus); const s = ac.createGain(); s.gain.value = 0.8; g.connect(s).connect(a.hall); n.start(t, Math.random() * 3); n.stop(t + 1.3);
    SFX.drip(a, t + 0.25); SFX.drip(a, t + 0.4);
  },
  match(a, t) {
    const ac = a.ac, n = a.noise(), bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3000; bp.Q.value = 0.9;
    const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.3, t + 0.02); g.gain.exponentialRampToValueAtTime(0.02, t + 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    n.connect(bp).connect(g).connect(a.sfxBus); n.start(t, Math.random() * 3); n.stop(t + 1);
  },
  cloth(a, t) { SFX.whoosh(a, t, { dur: 1.4, f0: 300, f1: 1400, f2: 300, v: 0.28 }); },
  shatter(a, t) { SFX.glass(a, t, { n: 70, spread: 0.9, v: 0.1 }); const ac = a.ac, n = a.noise(), hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2500; const g = ac.createGain(); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.8); n.connect(hp).connect(g).connect(a.sfxBus); n.start(t); n.stop(t + 1); },
  heart(a, t) { for (const dt of [0, 0.28]) { const ac = a.ac, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(62, t + dt); o.frequency.exponentialRampToValueAtTime(38, t + dt + 0.15); g.gain.setValueAtTime(0.0, t + dt); g.gain.linearRampToValueAtTime(dt ? 0.35 : 0.5, t + dt + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + dt + 0.3); o.connect(g).connect(a.sfxBus); o.start(t + dt); o.stop(t + dt + 0.35); } },
  wind(a, t) { SFX.whoosh(a, t, { dur: 3.5, f0: 150, f1: 700, f2: 200, v: 0.25 }); },
  wind_up(a, t) { // music-box key winding: ratchet clicks
    const ac = a.ac;
    for (let i = 0; i < 9; i++) { const tt = t + i * 0.085, n = a.noise(), bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 4200 + (i % 3) * 400; bp.Q.value = 6; const g = ac.createGain(); g.gain.setValueAtTime(0.25, tt); g.gain.exponentialRampToValueAtTime(0.001, tt + 0.03); n.connect(bp).connect(g).connect(a.sfxBus); n.start(tt, Math.random() * 3); n.stop(tt + 0.05); }
  },
  cymbal(a, t) { const ac = a.ac, n = a.noise(), hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 6000; const g = ac.createGain(); g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35); n.connect(hp).connect(g).connect(a.sfxBus); n.start(t, Math.random() * 3); n.stop(t + 0.4); },
  scream(a, t) { // the Phantom's anguished cry, rendered as a howling organ cluster + wind
    for (const m of [38, 44, 50, 51, 57]) a.organ(m, t, 2.6, 0.12, a.sfxBus, { att: 0.25, rel: 1.2 });
    SFX.whoosh(a, t, { dur: 3, f0: 400, f1: 3000, f2: 200, v: 0.35 });
  },
};

// ---------- ambiences ----------
const AMB = {
  room(a, out, st) { // dusty empty house: low rumble
    const n = a.noise(), lp = a.ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 180; const g = a.ac.createGain(); g.gain.value = 0.35;
    n.connect(lp).connect(g).connect(out); n.start(); st.nodes.push(n);
    const o = a.ac.createOscillator(); o.frequency.value = 55; const og = a.ac.createGain(); og.gain.value = 0.012; o.connect(og).connect(out); o.start(); st.nodes.push(o);
  },
  murmur(a, out, st) { // crowd murmur in a hall: band-limited noise with slow formant motion
    AMB.room(a, out, st);
    const n = a.noise(); const bp = a.ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 500; bp.Q.value = 1.2;
    const lfo = a.ac.createOscillator(); lfo.frequency.value = 0.23; const lg = a.ac.createGain(); lg.gain.value = 180; lfo.connect(lg).connect(bp.frequency);
    const g = a.ac.createGain(); g.gain.value = 0.16; n.connect(bp).connect(g).connect(out); const s = a.ac.createGain(); s.gain.value = 0.5; g.connect(s).connect(a.hall);
    n.start(0, 1.3); lfo.start(); st.nodes.push(n, lfo);
  },
  lake(a, out, st) { a.sample('amb_lake', { loop: true, bus: out, v: 1, node: (n) => st.nodes.push(n) }); AMB.water(a, out, st); },
  windrec(a, out, st) { a.sample('amb_wind', { loop: true, bus: out, v: 1, node: (n) => st.nodes.push(n) }); },
  crowd(a, out, st) { a.sample('amb_crowd', { loop: true, bus: out, v: 1, node: (n) => st.nodes.push(n) }); AMB.room(a, out, st); },
  water(a, out, st) {
    const n = a.noise(), lp = a.ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    const lfo = a.ac.createOscillator(); lfo.frequency.value = 0.17; const lg = a.ac.createGain(); lg.gain.value = 0.18; const g = a.ac.createGain(); g.gain.value = 0.22;
    lfo.connect(lg).connect(g.gain); n.connect(lp).connect(g).connect(out); const s = a.ac.createGain(); s.gain.value = 0.7; g.connect(s).connect(a.hall);
    n.start(0, 2.1); lfo.start(); st.nodes.push(n, lfo);
    const drip = () => { if (a.ambCur !== st) return; SFX.drip(a, a.now); st.to = setTimeout(drip, 900 + Math.random() * 2600); }; drip();
  },
  wind(a, out, st) {
    const n = a.noise(), bp = a.ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 380; bp.Q.value = 0.6;
    const lfo = a.ac.createOscillator(); lfo.frequency.value = 0.09; const lg = a.ac.createGain(); lg.gain.value = 220; lfo.connect(lg).connect(bp.frequency);
    const g = a.ac.createGain(); g.gain.value = 0.3; n.connect(bp).connect(g).connect(out); n.start(0, 0.4); lfo.start(); st.nodes.push(n, lfo);
  },
  candles(a, out, st) { AMB.room(a, out, st); },
};

// ---------- synthesized cues (fallbacks when no recording is listed) ----------
// Original music-box waltz (A minor) — written for this piece.
const BOX_MEL = [[76, 1], [81, 1], [84, 1], [83, 2], [81, 1], [80, 1], [81, 1], [83, 1], [76, 3], [77, 1], [81, 1], [86, 1], [84, 2], [83, 1], [81, 1], [80, 1], [81, 1], [83, 3],
  [76, 1], [81, 1], [84, 1], [88, 2], [86, 1], [84, 1], [83, 1], [81, 1], [89, 2], [88, 1], [86, 1], [84, 1], [83, 1], [81, 1], [84, 1], [80, 1], [81, 3], [0, 3]];
const BOX_BASS = [[45, [57, 60, 64]], [45, [57, 60, 64]], [40, [56, 59, 64]], [40, [56, 59, 62]], [38, [57, 62, 65]], [45, [57, 60, 64]], [40, [56, 59, 64]], [40, [56, 59, 62]],
  [45, [57, 60, 64]], [48, [60, 64, 67]], [45, [57, 60, 64]], [38, [57, 62, 65]], [44, [59, 62, 64]], [40, [57, 60, 64]], [45, [57, 60, 64]], [45, [57, 64]]];
function musicBox(a, out, t0, cur, beat = 0.62, loops = 99) {
  let t = t0;
  const play = () => {
    if (cur.dead) return;
    let tt = t;
    for (const [m, d] of BOX_MEL) { if (m) a.tine(m, tt + (Math.random() - 0.5) * 0.012, 0.22, out); tt += d * beat; }
    BOX_BASS.forEach(([b, ch], i) => { const bt = t + i * 3 * beat; a.tine(b + 12, bt, 0.16, out); a.tine(ch[0], bt + beat, 0.07, out); a.tine(ch[1], bt + beat * 2, 0.07, out); });
    t = tt; if (--loops > 0) cur.to = setTimeout(play, (t - a.now - 1) * 1000);
  };
  play();
  // cymbal taps of the monkey on beat 1 of every second bar
  if (cur.onBeat) for (let i = 0; i < 64; i++) setTimeout(() => !cur.dead && cur.onBeat(i), (t0 - a.now + i * 3 * beat) * 1000);
}
// Bach, Toccata in D minor BWV 565 (opening), arranged for our synthesized organ. Public-domain composition.
function toccata(a, out, t0, cur) {
  const O = (m, t, d, v = 0.32) => a.organ(m, t0 + t, d, v, out, { verb: 1 });
  const phrase = (base, t, oct2 = true) => { // mordent A-G-A, then G F E D C# D
    const seq = [[9, 0.09], [7, 0.09], [9, 1.0], [7, 0.13], [5, 0.13], [4, 0.13], [2, 0.13], [1, 0.55], [2, 1.3]];
    let tt = t; for (const [n, d] of seq) { O(base + n, tt, d * 0.97); if (oct2) O(base + n - 12, tt, d * 0.97, 0.26); tt += d; } return tt;
  };
  let t = phrase(69, 0); t = phrase(57, t + 0.35); t = phrase(45, t + 0.35, false);
  // low D pedal, diminished seventh rising, resolves to D minor
  const T = t + 0.4; O(26, T, 5.6, 0.4); O(38, T, 5.6, 0.3);
  [49, 52, 55, 58, 61, 64, 67, 70].forEach((m, i) => O(m, T + 0.5 + i * 0.11, 3.0 - i * 0.11, 0.2));
  [50, 53, 57, 62, 65, 69].forEach((m) => O(m, T + 3.4, 2.4, 0.22));
  a.boom(t0 + T + 3.4, 0.5, out);
  cur.synthEndsAt = t0 + T + 7.4;
}
const SYNTH = {
  musicbox(a, out, t0, cur) { musicBox(a, out, t0, cur); },
  musicboxSlow(a, out, t0, cur) { musicBox(a, out, t0, cur, 0.8); },
  toccata(a, out, t0, cur) { toccata(a, out, t0, cur); },
  drone(a, out, t0, cur) { // dark sustained organ + choir pad (D minor)
    const loop = () => { if (cur.dead) return; const t = a.now + 0.05; a.pad([50, 57, 62, 65], t, 14, 0.13, out, { att: 4, rel: 5, lp: 1100 }); for (const m of [26, 38]) a.organ(m, t, 14, 0.2, out, { att: 3, rel: 4, ranks: [[1, 0.6], [2, 0.3]] }); cur.to = setTimeout(loop, 15000); };
    loop();
  },
  angel(a, out, t0, cur) { // airy choir pad cycling D – Bb – Gm – A
    const ch = [[62, 69, 74, 77], [58, 65, 70, 74], [55, 62, 67, 70], [57, 64, 69, 73]]; let i = 0;
    const loop = () => { if (cur.dead) return; a.pad(ch[i++ % 4], a.now + 0.05, 7, 0.06, out, { att: 2.5, rel: 4, lp: 2200 }); cur.to = setTimeout(loop, 7500); };
    loop();
  },
  rooftop(a, out, t0, cur) { // warm strings in F major
    const ch = [[53, 60, 65, 69], [50, 57, 62, 65], [46, 53, 58, 62], [48, 55, 60, 64]]; let i = 0;
    const loop = () => { if (cur.dead) return; a.pad(ch[i++ % 4], a.now + 0.05, 6.5, 0.07, out, { att: 2, rel: 3.5, lp: 1800 }); cur.to = setTimeout(loop, 7000); };
    loop();
  },
  waltz(a, out, t0, cur) { // masquerade fallback: organ waltz in D minor
    const beat = 0.42, bars = [[38, [57, 62, 65]], [38, [57, 62, 65]], [45, [57, 61, 64]], [45, [57, 61, 67]], [43, [58, 62, 67]], [38, [57, 62, 65]], [45, [57, 61, 64]], [38, [57, 62, 65]]];
    const mel = [74, 77, 76, 74, 73, 74, 76, 69, 70, 74, 79, 77, 76, 73, 74, 0];
    let t = t0, k = 0;
    const loop = () => { if (cur.dead) return; for (let b = 0; b < 8; b++) { const [bs, ch] = bars[b]; a.organ(bs, t, beat * 0.9, 0.2, out); for (const m of ch) { a.organ(m, t + beat, beat * 0.5, 0.08, out); a.organ(m, t + beat * 2, beat * 0.5, 0.08, out); } const m1 = mel[(b * 2) % 16], m2 = mel[(b * 2 + 1) % 16]; if (m1) a.organ(m1, t, beat * 1.6, 0.14, out); if (m2) a.organ(m2, t + beat * 2, beat * 0.9, 0.12, out); t += beat * 3; } k++; cur.to = setTimeout(loop, (t - a.now - 1.5) * 1000); };
    loop();
  },
};
