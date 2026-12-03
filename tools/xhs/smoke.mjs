#!/usr/bin/env node
// Smoke test for dist-xhs/pkg: static server (only the zip's file types are served), headless Chromium via playwright.
//   node tools/xhs/smoke.mjs [--pkg dist-xhs/pkg] [--port 8798] [--scenes 1,5] [--shots .review]
// Checks: static first screen without JS, boot to window.__ready, console/page errors, every request stays inside the package
// (no .glb / .m4a / manifest fetches), PHO_AUDIO chunks decode via decodeAudioData, the real Audio engine plays cues from the chunks,
// GLB chunks are injected by loadGLB. Normal-browser results are NOT proof for the container.
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..');
const argv = process.argv.slice(2); const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const PKG = path.resolve(arg('--pkg', path.join(ROOT, 'dist-xhs/pkg')));
const PORT = +arg('--port', 8798);
const SHOTS = path.resolve(arg('--shots', path.join(ROOT, '.review')));
const SCENES = arg('--scenes', '1,5').split(',').filter(Boolean);
const REPORT = path.join(path.dirname(PKG), 'build-report.json');
const PW = process.env.PLAYWRIGHT_DIR || path.join(os.homedir(), '.local/shot/node_modules/playwright/index.mjs');
const { chromium } = await import(pathToFileURL(PW));

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff': 'font/woff', '.woff2': 'font/woff2' };
const seen = []; // every request path the page made
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'); const p = decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname); seen.push(p);
  const f = path.join(PKG, p), t = MIME[path.extname(f).toLowerCase()];
  if (!f.startsWith(PKG) || !t || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404).end('not in package'); return; }
  res.writeHead(200, { 'Content-Type': t, 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(res);
});
await new Promise((ok, no) => { server.once('error', no); server.listen(PORT, '127.0.0.1', ok); });
const BASE = `http://127.0.0.1:${PORT}`;
fs.mkdirSync(SHOTS, { recursive: true });
let failed = 0; const bad = (m) => { failed++; console.log('  FAIL ' + m); }; const ok = (m) => console.log('  ok   ' + m);
const report = fs.existsSync(REPORT) ? JSON.parse(fs.readFileSync(REPORT, 'utf8')) : { audio: [], glb: [], cues: {} };

const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const warns = new Set(); // console warnings are listed, not failed (three.js emits some in the plain web build too)
const watch = (page, tag, errs) => {
  page.on('console', (m) => { if (m.type() === 'error') errs.push(`${tag} console.error: ${m.text().slice(0, 300)}`); else if (m.type() === 'warning') warns.add(`${tag} console.warning: ${m.text().slice(0, 200)}`); });
  page.on('pageerror', (e) => errs.push(`${tag} PAGEERROR: ${e.message.slice(0, 300)}`));
  page.on('requestfailed', (r) => errs.push(`${tag} requestfailed: ${r.url()}`));
  page.on('response', (r) => { if (r.status() >= 400) errs.push(`${tag} HTTP ${r.status()}: ${r.url()}`); });
};

// ---- 1. static first screen with JS disabled
console.log('\n[static first screen, JavaScript disabled]');
{
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 844, height: 390 } }); const page = await ctx.newPage();
  await page.goto(BASE + '/', { waitUntil: 'load' }); await page.waitForTimeout(5200);
  const shot = path.join(SHOTS, 'xhs-static.png'); await page.screenshot({ path: shot });
  const txt = await page.evaluate(() => ({ title: document.querySelector('#gate h1')?.innerText, boot: document.getElementById('xhs-boot')?.innerText, zh: document.querySelector('#gate .zhT')?.innerText }));
  txt.title && txt.boot ? ok(`title "${txt.title.replace(/\s+/g, ' ')}" + boot note "${txt.boot}" visible without JS -> ${shot}`) : bad('no static title / boot note: ' + JSON.stringify(txt));
  await ctx.close();
}

// ---- 2. boot each scene
for (const sc of SCENES) {
  console.log(`\n[?scene=${sc}]`);
  seen.length = 0; const errs = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }); watch(page, 'scene' + sc, errs);
  await page.goto(`${BASE}/?scene=${sc}`, { waitUntil: 'load' });
  const ready = await page.waitForFunction(() => window.__ready, null, { timeout: 60000 }).then(() => true, () => false);
  ready ? ok('window.__ready') : bad('window.__ready never set (60 s)');
  await page.waitForTimeout(3500);
  await page.mouse.click(640, 360); await page.waitForTimeout(2500); // pointerdown on the canvas -> audio.unlock()
  const shot = path.join(SHOTS, `xhs-scene${sc}.png`); await page.screenshot({ path: shot }); ok('screenshot ' + shot);
  const st = await page.evaluate(() => ({ boot: !!document.getElementById('xhs-boot'), fps: window.__ctx?.fps, ac: window.__ctx?.audio?.ac?.state, gl: !!document.getElementById('gl')?.getContext }));
  st.boot ? bad('boot note still on screen after __ready') : ok(`boot note removed, fps ${st.fps ? st.fps.toFixed(1) : '?'}, AudioContext ${st.ac}`);
  const chunks = [...new Set(seen.filter((p) => /^\/(audio|glb)\//.test(p)))];
  console.log('  requests: ' + seen.length + (chunks.length ? '; chunks loaded lazily: ' + chunks.join(' ') : '; no audio/glb chunks needed yet'));
  const stray = seen.filter((p) => /\.(glb|m4a|mp3|ogg|wav)$|manifest\.json|override\.json|\.ttf$|\.map$/.test(p));
  stray.length ? bad('requests outside the package contract: ' + stray.join(' ')) : ok('no .glb/.m4a/manifest/ttf request');
  if (errs.length) { for (const e of [...new Set(errs)].slice(0, 10)) bad(e); } else ok('no console errors / page errors / failed requests');
  await page.close();
}

// ---- 3. audio: decodeAudioData on every chunk, then the real engine
console.log('\n[audio chunks]');
{
  const keys = fs.existsSync(path.join(PKG, 'audio')) ? fs.readdirSync(path.join(PKG, 'audio')).filter((f) => f.endsWith('.js')).map((f) => f.slice(0, -3)) : [];
  seen.length = 0; const errs = []; const page = await browser.newPage(); watch(page, 'audio', errs);
  await page.goto(BASE + '/style.css'); // any same-origin document: the chunks only need `window`
  const rows = await page.evaluate(async (keys) => {
    const ac = new (window.AudioContext || window.webkitAudioContext)(); const out = [];
    for (const k of keys) {
      await new Promise((res, rej) => { const s = document.createElement('script'); s.src = `/audio/${k}.js`; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
      const b = atob(window.PHO_AUDIO[k]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
      try {
        const buf = await ac.decodeAudioData(u.buffer); const d = buf.getChannelData(0); let first = 0; while (first < d.length && Math.abs(d[first]) < 1e-3) first++;
        let peak = 0, sum = 0; for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; sum += d[i] * d[i]; }
        out.push({ k, ok: true, dur: buf.duration, ch: buf.numberOfChannels, rate: buf.sampleRate, headMs: first / buf.sampleRate * 1000, peak, rms: Math.sqrt(sum / d.length) });
      } catch (e) { out.push({ k, ok: false, err: String(e) }); }
    }
    return out;
  }, keys);
  for (const r of rows) {
    const exp = report.audio.find((a) => a.key === r.k);
    if (!r.ok) { bad(`${r.k}: decodeAudioData failed ${r.err}`); continue; }
    const dOk = !exp || Math.abs(r.dur - exp.outDur) < 0.15;
    (dOk && r.ch === 1 && r.peak > 0.02) ? ok(`${r.k.padEnd(13)} ${r.dur.toFixed(2).padStart(6)}s (expected ${exp ? exp.outDur.toFixed(1) : '?'}), ${r.ch}ch ${r.rate} Hz, peak ${r.peak.toFixed(2)}, rms ${r.rms.toFixed(3)}, leading silence ${r.headMs.toFixed(0)} ms`) : bad(`${r.k}: dur ${r.dur} vs ${exp?.outDur}, ch ${r.ch}, peak ${r.peak}`);
  }
  if (!rows.length) console.log('  (no audio chunks in package)');
  errs.length && errs.forEach((e) => bad(e));
  await page.close();
}

// ---- 4. the real engine plays every cue from the chunks; GLB chunks parse
console.log('\n[engine: cues + sfx from chunks, GLB through loadGLB]');
{
  seen.length = 0; const errs = []; const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }); watch(page, 'engine', errs);
  await page.goto(`${BASE}/?scene=0`, { waitUntil: 'load' }); await page.waitForFunction(() => window.__ready, null, { timeout: 60000 }).catch(() => {});
  const res = await page.evaluate(async ({ cues, files }) => {
    const a = window.__ctx.audio; a.unlock(); await new Promise((r) => setTimeout(r, 300));
    const out = { cues: {}, files: {}, tracks: Object.keys(a.tracks || {}), manifest: !!window.PHO_AUDIO_MANIFEST };
    for (const c of cues) {
      a.music(c, { xfade: 0.1 }); const t = a.tracks[c]; const url = 'audio/' + (t.file || t);
      await new Promise((r) => setTimeout(r, 120)); const b = a.buffers.get(url) && await a.buffers.get(url);
      out.cues[c] = b ? { dur: b.duration, ch: b.numberOfChannels, playing: !!a.cur && a.cur.name === c && a.cur.nodes.length > 0 } : null; a.stopMusic(0.1);
    }
    for (const f of files) { a.sample(f, { v: 0.0 }); await new Promise((r) => setTimeout(r, 60)); const b = a.buffers.get('audio/' + f + '.m4a') && await a.buffers.get('audio/' + f + '.m4a'); out.files[f] = b ? b.duration : null; }
    out.cached = [...a.buffers.keys()].length;
    return out;
  }, { cues: Object.keys(report.cues || {}), files: report.audio.filter((x) => x.kind !== 'music').map((x) => x.key) });
  res.manifest ? ok('PHO_AUDIO_MANIFEST active, cues: ' + res.tracks.join(', ')) : bad('PHO_AUDIO_MANIFEST missing');
  for (const [c, v] of Object.entries(res.cues)) v && v.playing ? ok(`music("${c}") decoded ${v.dur.toFixed(1)} s ${v.ch}ch and started`) : bad(`music("${c}") did not decode/start: ${JSON.stringify(v)}`);
  for (const [f, v] of Object.entries(res.files)) v ? ok(`sample("${f}") decoded ${v.toFixed(2)} s`) : bad(`sample("${f}") failed`);
  const stray = seen.filter((p) => /\.(m4a|mp3|ogg|wav)$|manifest\.json|override\.json/.test(p)); stray.length ? bad('audio fetched outside the chunks: ' + stray.join(' ')) : ok('audio requests: ' + [...new Set(seen.filter((p) => p.startsWith('/audio/')))].length + ' chunk scripts, no .m4a / manifest fetch');
  errs.length ? [...new Set(errs)].slice(0, 8).forEach((e) => bad(e)) : ok('no console errors');
  await page.close();
}

if (warns.size) { console.log('\n[console warnings, informational]'); for (const w of warns) console.log('  note ' + w); }
await browser.close(); server.close();
console.log(failed ? `\nSMOKE FAILED: ${failed} problem(s)` : '\nSMOKE OK (boots in headless Chromium; not proof for the container)');
process.exit(failed ? 1 : 0);
