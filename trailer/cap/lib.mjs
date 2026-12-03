// Frame-accurate capture of the game: a virtual clock drives timers, rAF and CSS animations; every frame is a screenshot piped to ffmpeg.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
export const PORT = process.env.PORT || 8797;
export const FF = process.env.FFMPEG || `${process.env.HOME}/.local/bin/ffmpeg`;

const SHIM = () => {
  let now = 0, id = 1, raf = []; const timers = new Map();
  window.setTimeout = (fn, ms = 0, ...a) => { const k = id++; timers.set(k, { at: now + Math.max(0, +ms || 0), fn, a }); return k; };
  window.clearTimeout = (k) => { timers.delete(k); };
  window.setInterval = (fn, ms = 0, ...a) => { const k = id++; timers.set(k, { at: now + ms, fn, a, every: Math.max(1, ms) }); return k; };
  window.clearInterval = window.clearTimeout;
  window.requestAnimationFrame = (cb) => { raf.push(cb); return id++; };
  window.cancelAnimationFrame = () => {};
  performance.now = () => now;
  window.__vt = {
    get now() { return now; },
    step(ms = 1000 / 60) {
      now += ms;
      for (let guard = 0; guard < 50; guard++) {
        const due = [...timers.entries()].filter(([, t]) => t.at <= now).sort((a, b) => a[1].at - b[1].at);
        if (!due.length) break;
        for (const [k, t] of due) { if (!timers.has(k)) continue; if (t.every) t.at += t.every; else timers.delete(k); try { t.fn(...t.a); } catch (e) { console.error('timer', e); } }
      }
      const q = raf; raf = []; for (const cb of q) { try { cb(now); } catch (e) { console.error('raf', e && e.stack || e); } }
      // CSS transitions / animations follow the virtual clock too
      for (const a of document.getAnimations()) { try { if (a.__v === undefined) a.__v = 0; a.pause(); a.__v += ms; a.currentTime = a.__v; } catch (e) {} }
    },
  };
};

export async function open({ w = 1024, h = 576, scale = 1.875, query = '', save = null, lang = 'both' } = {}) {
  const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--disable-frame-rate-limit'] });
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
  const errs = [];
  page.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
  page.on('console', (m) => { if (m.type() === 'error') errs.push('ERR ' + m.text().slice(0, 300)); });
  const base = { v: 3, help: true, letters: [], seen: [], endings: [], snaps: {}, ever: {}, everItems: [], everQuests: [], flags: {}, items: [], quests: {}, visits: {}, night: 1, E: 0, C: 0, R: 0 };
  await page.addInitScript((l) => { window.__LANG = l; }, lang);
  await page.addInitScript((sv) => { try { localStorage.setItem('pho.save.v3', JSON.stringify(sv)); localStorage.setItem('pho.lang', JSON.stringify(window.__LANG || 'both')); } catch (e) {} }, { ...base, ...(save || {}) });
  await page.addInitScript(SHIM);
  const dpr = scale > 1 ? `&dpr=${scale}&pix=${Math.ceil(w * h * scale * scale * 1.05)}` : `&pix=${Math.ceil(w * h * 1.05)}`;
  await page.goto(`http://127.0.0.1:${PORT}/?fixed&lang=${lang}${dpr}&${query}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  // no audio in capture; quiet stub for the engine
  await page.evaluate(() => { const c = window.__ctx; const stub = new Proxy({}, { get: (t, k) => (k === 'now' ? 0 : k === 'ac' || k === 'bed' || k === 'cur' ? null : k === 'on' ? true : () => undefined) }); c.audio = stub; });
  await page.addStyleTag({ content: `
    body.cine #top, body.cine #where, body.cine #hint, body.cine .gobj, body.cine .gbeacon, body.cine .gmarks, body.cine #tctl, body.cine .gtoast, body.cine .glab, body.cine #sub, body.cine #chapter, body.cine:not(.ui-gate) #gate, body.cine #hots, body.cine .gdot { display: none !important; }
    body.cine.ui-marks .gmarks { display: block !important; } body.cine.ui-obj .gobj { display: flex !important; } body.cine.ui-sub #sub { display: block !important; } body.cine.ui-top #top { display: flex !important; } body.cine.ui-lab .glab { display: block !important; }
    body.cine .gchoice { transition: opacity .4s; } body.cine .gchoice .opt.hov { background: rgba(216, 180, 106, .14); box-shadow: 0 0 40px rgba(216, 180, 106, .2); transform: translateY(-2px); }
    body.cine .gmk i { transform: scale(1.5); } body.cine .gmk.hot i { transform: scale(2.3); }
    body.cine.ui-toast .gtoast { display: block !important; top: auto; bottom: calc(var(--vh, 1vh) * 15); } body.cine .gtoast .zh { font-size: 19px; } body.cine .gtoast .en { font-size: 12.5px; margin-top: 7px; } body.cine.ui-hint #hint { display: flex !important; } body.cine.ui-card #card { display: flex !important; } body.cine:not(.ui-card) #card { display: none !important; }
    body.cine.ui-gate #gate { display: flex !important; } #enter.hov { background: rgba(216, 180, 106, .1); letter-spacing: .05em; box-shadow: 0 0 40px rgba(216, 180, 106, .18); } #map .mgo.hov { filter: brightness(1.25); }
    body.cine #gate .pre, body.cine #gate h1, body.cine #gate .zhT { animation-delay: 0s; animation-duration: .5s; } body.cine #gate .rule, body.cine #gate .tag { animation-delay: 1.5s; animation-duration: .9s; } body.cine #enter { animation-delay: 2.5s; animation-duration: .7s; } body.cine #gate .snd { display: none; }
    body.cine .gtoast { text-shadow: 0 0 14px #000, 0 0 5px #000, 0 0 2px #000; }
    * { cursor: none !important; }
    #fakecur { position: fixed; left: 0; top: 0; width: 24px; height: 24px; margin: -2px 0 0 -3px; z-index: 9999; pointer-events: none; opacity: 0; transition: opacity .25s; filter: drop-shadow(0 1px 3px rgba(0,0,0,.6)); }
    #fakecur i { position: absolute; left: 3px; top: 2px; width: 0; height: 0; border-radius: 50%; border: 1.5px solid rgba(255, 226, 170, .95); transform: translate(-50%, -50%); opacity: 0; }
    #fakecur.click i { animation: fcl .5s ease-out; }
    @keyframes fcl { 0% { width: 4px; height: 4px; opacity: 1; } 100% { width: 54px; height: 54px; opacity: 0; } }
    #fakecur.on { opacity: 1; }
  ` });
  await page.evaluate(() => { document.body.classList.add('cine'); const c = document.createElement('div'); c.id = 'fakecur';
    c.innerHTML = '<svg viewBox="0 0 22 22" width="24" height="24"><path d="M3 2 L3 17 L7.2 13.2 L10 19.4 L12.6 18.2 L9.8 12.2 L15.4 12.2 Z" fill="#fff" stroke="#111" stroke-width="1.2" stroke-linejoin="round"/></svg><i></i>'; (document.getElementById('app') || document.body).appendChild(c); });
  return { browser, page, errs };
}

// step n game frames (1/60 s each); returns nothing
// (a real macrotask between steps lets the game's async code — awaits after timers — continue in step)
export const step = (page, n = 1) => page.evaluate(async (n) => {
  const tick = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });
  for (let i = 0; i < n; i++) { window.__vt.step(); if (n > 1) await tick(); }
}, n);
// let real async work finish (figures, GLBs, fonts) without advancing the virtual clock
export const settle = (page, ms = 1500) => page.waitForTimeout(ms);

// record frames to an mp4: sub = game steps per output frame (2 = real time at 30 fps, 1 = half speed)
export async function record(page, out, { frames, sub = 2, fps = 30, before = null, w = 1920, h = 1080, crf = 12, shotScale = 1 } = {}) {
  const ff = spawn(FF, ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-', '-vf', `scale=${w}:${h}:flags=lanczos`, '-c:v', 'libx264', '-preset', 'medium', '-crf', String(crf), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let f = 0; f < frames; f++) {
    if (before) await before(f, page);
    const subs = typeof sub === 'function' ? sub(f) : sub;
    await step(page, subs);
    const buf = await page.screenshot({ type: 'png' });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r));
  return ((Date.now() - t0) / 1000 / frames).toFixed(2);
}
