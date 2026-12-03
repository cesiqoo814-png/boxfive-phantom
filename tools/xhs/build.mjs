#!/usr/bin/env node
// BOX FIVE -> Xiaohongshu (小红书) 小工具 offline package.
//
//   cd tools/xhs && npm install      (once)
//   node tools/xhs/build.mjs         (from repo root; ~20 s cold, a few s with cache)
//     --web <dir>    site source (default <repo>/web)
//     --out <dir>    output root (default <repo>/dist-xhs) -> <out>/pkg and <out>/boxfive-xhs.zip
//     --no-cache     re-encode audio / re-process GLBs
//     --ending-page-demo   an isolated preview of the real ending screen with an in-memory playthrough
//
// Pipeline (see the skill minitool-zip-builder for the rules this enforces):
//   esbuild  web/js/main.js -> app.js          classic IIFE, chrome61, minified, no source map, meshopt WASM stubbed out
//   index.html  generated from web/index.html  no importmap / inline handlers / module script / og meta, static boot note
//   style.css   esbuild css chrome61 + clamp()/min()/max() fallbacks, @font-face -> woff2
//   fonts/      Latin fonts + NotoSerifSC re-subset to the glyphs the game actually uses (every build)
//   audio/<stem>.js  mono AAC-LC, trimmed to loopable excerpts, base64 -> window.PHO_AUDIO (lazy <script>, see web/js/audio.js)
//   glb/<stem>.js    meshopt-decoded (+ simplified to a size budget) GLB, base64 -> window.PHO_GLB (lazy, see web/js/fx/actor.js)
//   env.js      window.PHO_PLATFORM='xhs', PHO_AUDIO_MANIFEST, boot-note watchdog
// then audits (skill's audit_artifact.py on the folder and the zip), greps for banned APIs, prints a size table.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';
import * as acorn from 'acorn';
import sharp from 'sharp';
import { NodeIO, Logger } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, simplify, dequantize, quantize, prune } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const WEB = path.resolve(arg('--web', path.join(ROOT, 'web')));
const endingPageDemo = argv.includes('--ending-page-demo');
const OUT = path.resolve(arg('--out', path.join(ROOT, endingPageDemo ? 'dist-xhs-ending-page-demo' : 'dist-xhs')));
const NO_CACHE = argv.includes('--no-cache');
const PKG = path.join(OUT, 'pkg');
const ZIP = path.join(OUT, endingPageDemo ? 'ending-page-demo.zip' : 'boxfive-xhs.zip');
const CACHE = path.join(OUT, 'cache');

const FFMPEG = process.env.FFMPEG || path.join(os.homedir(), '.local/bin/ffmpeg');
const SKILL = process.env.MINITOOL_SKILL_DIR || path.join(os.homedir(), '.claude/skills/minitool-zip-builder');
const AUDIT = path.join(SKILL, 'scripts/audit_artifact.py');
const NOTO_SRC = process.env.NOTO_SERIF_SC || path.join(os.homedir(), '.local/share/media-tools/fonts/NotoSerifSC.ttf');

// ---------------------------------------------------------------- tuning
const MiB = 1024 * 1024, KiB = 1024;
const TUNE = {
  // music cues: loop:true -> seamless excerpt (tail crossfaded into head); loop:false -> head excerpt with fade-out
  loopMusic: { dur: 72, xfade: 2.5, kbps: 40 },
  oneShotMusic: { dur: 80, fade: 3, kbps: 40 },
  ambience: { dur: 45, xfade: 3, kbps: 32 },   // amb_* are always looped by audio.js
  sfx: { kbps: 32 },                           // sfx_* are one-shots, kept whole
  rate: 32000,                                 // encode rate; decodeAudioData resamples to the context rate
  // per-file overrides keyed by file stem: { start, dur, xfade, kbps, fade }
  files: { toccata: { dur: null }, jewel: { dur: null }, danse: { dur: null } },
  audioBudget: 4.5 * MiB,
  glbBudget: 450 * KiB, glbNormalBits: 10,
  glb: { dustsheet: { budget: 400 * KiB, normalBits: 8 } },
};
const B64_WARN = 100 * KiB, B64_MAX = 1 * MiB;
const ALLOWED_EXT = new Set(['.html', '.css', '.js', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.woff', '.woff2', '.json']);

// ---------------------------------------------------------------- helpers
const t0 = Date.now();
const log = (...a) => console.log(...a);
const step = (n) => log(`\n== ${n}  (+${((Date.now() - t0) / 1000).toFixed(1)}s)`);
const warnings = [], errors = [];
const warn = (m) => { warnings.push(m); log('  WARN  ' + m); };
const fail = (m) => { errors.push(m); log('  ERROR ' + m); };
const fmt = (n) => n >= MiB ? (n / MiB).toFixed(2) + ' MiB' : n >= KiB ? (n / KiB).toFixed(1) + ' KiB' : n + ' B';
const sha1 = (...parts) => { const h = crypto.createHash('sha1'); for (const p of parts) h.update(p); return h.digest('hex').slice(0, 20); };
const stem = (f) => path.basename(f).replace(/\.[^.]+$/, '');
const mkdirp = (d) => fs.mkdirSync(d, { recursive: true });
const write = (rel, data) => { const f = path.join(PKG, rel); mkdirp(path.dirname(f)); fs.writeFileSync(f, data); return f; };
const walk = (dir, filter = () => true) => fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(dir, e.name), filter) : (filter(path.join(dir, e.name)) ? [path.join(dir, e.name)] : [])) : [];
function run(cmd, args, opt = {}) {
  return new Promise((res, rej) => {
    const p = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'], ...opt }); let out = '', err = '';
    p.stdout.on('data', (d) => out += d); p.stderr.on('data', (d) => err += d);
    p.on('error', rej); p.on('close', (code) => code === 0 ? res({ out, err }) : rej(new Error(`${cmd} ${args.slice(0, 4).join(' ')} ... exit ${code}\n${err.slice(-1500)}`)));
  });
}
async function pool(items, n, fn) { const q = items.map((x, i) => [x, i]); const res = []; await Promise.all(Array.from({ length: n }, async () => { for (let it; (it = q.shift());) res[it[1]] = await fn(it[0]); })); return res; }
const b64chunk = (global, key, buf) => `(window.${global}=window.${global}||{})['${key}']='${buf.toString('base64')}';\n`;
// every .js file below web/js, as [relative path, text]
const readTree = (dir, exts) => walk(dir, (f) => exts.some((e) => f.endsWith(e))).map((f) => [path.relative(WEB, f), fs.readFileSync(f, 'utf8')]);

if (!fs.existsSync(path.join(WEB, 'index.html'))) { console.error('no index.html in ' + WEB); process.exit(2); }
log(`web   ${WEB}\nout   ${OUT}`);

// ---------------------------------------------------------------- 0. clean
fs.rmSync(PKG, { recursive: true, force: true }); fs.rmSync(ZIP, { force: true });
mkdirp(PKG); mkdirp(CACHE);

// ---------------------------------------------------------------- 1. JS bundle
step('1/8 esbuild: web/js/main.js -> app.js');
const three = path.join(WEB, 'lib/three.module.js'), addons = path.join(WEB, 'lib/addons');
const resolvePlugin = {
  name: 'xhs-resolve',
  setup(b) {
    // meshopt decoder = inline WASM: not allowed in the container; the XHS GLBs ship already decoded, so stub the module
    b.onResolve({ filter: /meshopt_decoder\.module\.js$/ }, () => ({ path: 'meshopt-stub', namespace: 'xhs-stub' }));
    b.onLoad({ filter: /.*/, namespace: 'xhs-stub' }, () => ({ loader: 'js', contents: 'export const MeshoptDecoder = { supported: false, ready: Promise.resolve() };' }));
    // the importmap of index.html, replayed at build time
    b.onResolve({ filter: /^three(\/|$)/ }, (a) => ({ path: a.path === 'three' ? three : path.join(addons, a.path.replace(/^three\/addons\//, '')) }));
  },
};
let appJs;
try {
  const r = await esbuild.build({
    entryPoints: [endingPageDemo ? path.join(HERE, 'ending-page-demo.js') : path.join(WEB, 'js/main.js')], bundle: true, format: 'iife', target: ['es2017', 'chrome61'], platform: 'browser',
    minify: true, charset: 'utf8', legalComments: 'none', sourcemap: false, write: false, plugins: [resolvePlugin], logLevel: 'warning',
    define: { 'process.env.NODE_ENV': '"production"', AbortController: 'window.PHO_ABORT_CONTROLLER' },
  });
  appJs = r.outputFiles[0].text;
} catch (e) { console.error('\nesbuild failed (is the game source mid-edit?):\n' + (e.errors || []).map((x) => `  ${x.location?.file}:${x.location?.line}  ${x.text}`).join('\n')); process.exit(1); }
log(`  app.js ${fmt(Buffer.byteLength(appJs))} minified`);

// ES2017 syntax gate (Chrome 61): acorn parses the final bundle as a classic script
try { acorn.parse(appJs, { ecmaVersion: 2017, sourceType: 'script' }); log('  syntax: parses as ES2017 classic script'); }
catch (e) { fail(`app.js is not ES2017: ${e.message} (near "${appJs.slice(Math.max(0, e.pos - 60), e.pos + 40)}")`); }
// newer runtime APIs the bundle calls (syntax lowering does not polyfill these) -> report only
{
  const api = [[/\bglobalThis\b/, 'globalThis (Chrome 71)'], [/\.replaceAll\(/, 'String.replaceAll (85)'], [/\bstructuredClone\(/, 'structuredClone (98)'], [/Object\.hasOwn\(/, 'Object.hasOwn (93)'], [/\.flatMap\(|\.flat\(/, 'Array.flat/flatMap (69)'], [/Object\.fromEntries/, 'Object.fromEntries (73)'], [/\bqueueMicrotask\(/, 'queueMicrotask (71)'], [/\.findLast\(/, 'findLast (97)'], [/new ResizeObserver/, 'ResizeObserver (64)'], [/\(\?<[=!]/, 'regex lookbehind (62)'], [/\\p\{/, 'regex \\p{} (64)'], [/\bAbortController\b/, 'AbortController (66)'], [/\bPointerEvent\b|\bpointerdown\b/, 'Pointer Events (55)'], [/\.matchAll\(/, 'matchAll (73)'], [/\.trimStart\(|\.trimEnd\(/, 'trimStart/End (66)'], [/\bBigInt\b/, 'BigInt (67)']];
  for (const [re, name] of api) if (re.test(appJs)) log(`  note  bundle references ${name}${/Pointer/.test(name) ? '' : ' - check it is feature-detected'}`);
}

// ---------------------------------------------------------------- 2. audio
step('2/8 audio: mono AAC-LC -> audio/<stem>.js');
const srcTexts = readTree(path.join(WEB, 'js'), ['.js']);
const allSrc = srcTexts.map((x) => x[1]).join('\n');
const audioDir = path.join(WEB, 'audio');
const readJson = (f) => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
const tracksRaw = { ...readJson(path.join(audioDir, 'manifest.json')), ...readJson(path.join(audioDir, 'override.json')) };
const items = new Map(); // stem -> { file, kind, loop, ... }
const manifestOut = {};
for (const [cue, t0_] of Object.entries(tracksRaw)) {
  const t = typeof t0_ === 'string' ? { file: t0_ } : { ...t0_ };
  const file = t.file; const key = stem(file);
  const loop = t.loop ?? true;
  const custom = t.loopStart != null || t.offset != null;
  if (custom) warn(`cue "${cue}" uses offset/loopStart: excerpt starts at 0 and is not crossfaded, check the loop points`);
  items.set(key, { key, file: path.join(audioDir, file), kind: 'music', loop, custom });
  manifestOut[cue] = { ...t, file: key + '.m4a' };
}
for (const m of allSrc.matchAll(/['"`]((?:sfx|amb)_[A-Za-z0-9_]+)['"`]/g)) {
  const key = m[1]; if (items.has(key)) continue;
  const f = path.join(audioDir, key + '.m4a');
  if (!fs.existsSync(f)) { warn(`audio.js refers to ${key} but audio/${key}.m4a is missing`); continue; }
  items.set(key, { key, file: f, kind: key.startsWith('amb_') ? 'amb' : 'sfx', loop: key.startsWith('amb_') });
}
const encoders = (await run(FFMPEG, ['-hide_banner', '-encoders'])).out;
const AAC = process.env.XHS_AAC === 'native' || !/aac_at/.test(encoders) ? 'aac' : 'aac_at';
log(`  encoder ${AAC} (${items.size} files)`);
const probe = async (f) => { const e = (await run(FFMPEG, ['-hide_banner', '-i', f]).catch((x) => ({ err: x.message }))).err || ''; const d = e.match(/Duration: (\d+):(\d+):([\d.]+)/); return { dur: d ? +d[1] * 3600 + +d[2] * 60 + +d[3] : 0, ch: /\bstereo\b|2 channels/.test(e.split('Stream')[1] || '') ? 2 : 1 }; };
const num = (x) => +x.toFixed(3);
const audioFiles = await pool([...items.values()], 4, async (it) => {
  if (!fs.existsSync(it.file)) { fail(`audio source missing: ${it.file}`); return null; }
  const { dur, ch } = await probe(it.file);
  const base = it.kind === 'sfx' ? TUNE.sfx : it.kind === 'amb' ? TUNE.ambience : it.loop ? TUNE.loopMusic : TUNE.oneShotMusic;
  const o = { ...base, ...(TUNE.files[it.key] || {}) }; const S = o.start ?? 0;
  let mode = 'whole', D = dur - S, X = 0, F = 0;
  if (o.dur && dur - S > o.dur + 0.5) {
    D = o.dur;
    if (it.loop && !it.custom && o.xfade && S + D + o.xfade <= dur) { mode = 'loop'; X = o.xfade; } else { mode = 'cut'; F = o.fade ?? 2; }
  } else if (it.kind === 'sfx') mode = 'whole';
  const kbps = (it.kind === 'sfx' && dur < 4 ? 48 : o.kbps);
  const pan = ch >= 2 ? 'pan=mono|c0=0.5*c0+0.5*c1' : 'anull';
  let fc;
  if (mode === 'loop') // seamless loop: body, then the tail crossfaded into the head (head ends exactly where the body starts)
    fc = `[0:a]${pan},asplit=3[a][b][c];[a]atrim=start=${num(S)}:end=${num(S + X)},asetpts=PTS-STARTPTS[h];[b]atrim=start=${num(S + X)}:end=${num(S + D)},asetpts=PTS-STARTPTS[bd];[c]atrim=start=${num(S + D)}:end=${num(S + D + X)},asetpts=PTS-STARTPTS[t];[t][h]acrossfade=d=${X}:c1=qsin:c2=qsin[cf];[bd][cf]concat=n=2:v=0:a=1[out]`;
  else if (mode === 'cut')
    fc = `[0:a]${pan},atrim=start=${num(S)}:end=${num(S + D)},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st=${num(D - F)}:d=${F}[out]`;
  else fc = `[0:a]${pan}[out]`;
  const enc = AAC === 'aac_at' ? ['-c:a', 'aac_at', '-aac_at_mode', 'cvbr', '-aac_at_quality', '2', '-b:a', kbps + 'k'] : ['-c:a', 'aac', '-b:a', kbps + 'k'];
  const args = ['-hide_banner', '-loglevel', 'error', '-y', '-i', it.file, '-filter_complex', fc, '-map', '[out]', '-ar', String(TUNE.rate), ...enc, '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', '-movflags', '+faststart', '-f', 'mp4'];
  const ck = sha1(fs.readFileSync(it.file), JSON.stringify(args.slice(5)), AAC); const cf = path.join(CACHE, 'audio', ck + '.m4a');
  if (NO_CACHE || !fs.existsSync(cf)) { mkdirp(path.dirname(cf)); await run(FFMPEG, [...args, cf + '.tmp']); fs.renameSync(cf + '.tmp', cf); }
  const buf = fs.readFileSync(cf);
  return { ...it, mode, srcDur: dur, outDur: mode === 'whole' ? dur - S : D, kbps, buf };
});
let audioRaw = 0; const audioRows = [];
for (const a of audioFiles.filter(Boolean)) {
  write(`audio/${a.key}.js`, b64chunk('PHO_AUDIO', a.key, a.buf));
  audioRaw += a.buf.length; audioRows.push(a);
  if (a.buf.length > B64_MAX) fail(`audio/${a.key}.js: base64 payload ${fmt(a.buf.length)} > 1 MiB`);
  else if (a.buf.length > B64_WARN) log(`  note  audio/${a.key}.js base64 payload ${fmt(a.buf.length)} (> 100 KiB)`);
}
audioRows.sort((x, y) => y.buf.length - x.buf.length);
for (const a of audioRows) log(`  ${a.key.padEnd(14)} ${a.kind.padEnd(5)} ${a.mode.padEnd(5)} ${a.srcDur.toFixed(1).padStart(6)}s -> ${a.outDur.toFixed(1).padStart(5)}s  ${(a.kbps + 'k').padStart(4)}  ${fmt(a.buf.length).padStart(10)}`);
log(`  audio total ${fmt(audioRaw)} decoded (${fmt(audioRaw * 4 / 3)} as base64 text)`);
if (audioRaw > TUNE.audioBudget) warn(`audio set is ${fmt(audioRaw)} > budget ${fmt(TUNE.audioBudget)}: shorten TUNE.* durations in tools/xhs/build.mjs`);

// ---------------------------------------------------------------- 3. GLB
step('3/8 glb: meshopt -> plain GLB -> glb/<stem>.js');
await MeshoptDecoder.ready; await MeshoptSimplifier.ready;
const glbRefs = [...new Set([...allSrc.matchAll(/['"`]([\w./-]+\.glb)['"`]/g)].map((m) => m[1]))];
const ioR = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const ioW = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const quiet = new Logger(Logger.Verbosity.WARN); ioR.setLogger(quiet); ioW.setLogger(quiet);
const glbRows = [];
for (const ref of glbRefs) {
  const f = path.join(WEB, ref); if (!fs.existsSync(f)) { fail(`GLB referenced but missing: ${ref}`); continue; }
  const key = stem(ref); if (glbRows.some((g) => g.key === key)) { fail(`two GLBs share the stem "${key}"`); continue; }
  const o = { budget: TUNE.glbBudget, normalBits: TUNE.glbNormalBits, ...(TUNE.glb[key] || {}) };
  const src = fs.readFileSync(f);
  const ck = sha1(src, JSON.stringify(o), 'v1'); const cf = path.join(CACHE, 'glb', ck + '.glb');
  let info;
  if (!NO_CACHE && fs.existsSync(cf)) info = JSON.parse(fs.readFileSync(cf + '.json', 'utf8'));
  else {
    const make = async (ratio) => {
      const doc = await ioR.read(f); doc.setLogger(quiet);
      for (const e of doc.getRoot().listExtensionsUsed()) if (e.extensionName === 'EXT_meshopt_compression') e.dispose();
      await doc.transform(dequantize(), weld(), ...(ratio < 1 ? [simplify({ simplifier: MeshoptSimplifier, ratio, error: 0.02 })] : []), quantize({ quantizePosition: 14, quantizeNormal: o.normalBits }), prune());
      let tris = 0; for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) tris += (p.getIndices()?.getCount() ?? 0) / 3;
      return { bin: Buffer.from(await ioW.writeBinary(doc)), tris };
    };
    let r = await make(1); const full = r; let ratio = 1;
    for (let i = 0; i < 5 && r.bin.length > o.budget; i++) { ratio = Math.max(0.03, ratio * (o.budget / r.bin.length) * 0.97); r = await make(ratio); }
    mkdirp(path.dirname(cf)); fs.writeFileSync(cf, r.bin);
    info = { bytes: r.bin.length, tris: r.tris, fullBytes: full.bin.length, fullTris: full.tris, ratio: +ratio.toFixed(3) };
    fs.writeFileSync(cf + '.json', JSON.stringify(info));
  }
  const bin = fs.readFileSync(cf);
  write(`glb/${key}.js`, b64chunk('PHO_GLB', key, bin));
  glbRows.push({ key, ...info, src: src.length });
  if (bin.length > B64_MAX) fail(`glb/${key}.js: payload ${fmt(bin.length)} > 1 MiB`);
  else if (bin.length > B64_WARN) log(`  note  glb/${key}.js base64 payload ${fmt(bin.length)} (> 100 KiB)`);
  log(`  ${key.padEnd(10)} meshopt ${fmt(src.length)} -> plain ${fmt(info.fullBytes)} (${info.fullTris} tris) -> shipped ${fmt(bin.length)} (${Math.round(info.tris)} tris, ratio ${info.ratio})`);
}
if (!glbRefs.length) log('  no .glb referenced');

// ---------------------------------------------------------------- 4. fonts + css
step('4/8 css + fonts');
let css = fs.readFileSync(path.join(WEB, 'style.css'), 'utf8')
  .replace('@import "./ticket-share.css";', () => fs.readFileSync(path.join(WEB, 'ticket-share.css'), 'utf8'));
const html0 = fs.readFileSync(path.join(WEB, 'index.html'), 'utf8');
// glyph census: text the game ships = the bundle (comments gone, utf8) + index.html + css, plus the raw sources as a safety net
const isCJK = (c) => (c >= 0x2e80 && c <= 0x9fff) || (c >= 0xf900 && c <= 0xfaff) || (c >= 0xfe30 && c <= 0xfe4f) || (c >= 0xff00 && c <= 0xffef) || (c >= 0x20000 && c <= 0x2ffff);
const census = (txt) => { const s = new Set(); for (const ch of txt) s.add(ch.codePointAt(0)); return s; };
const shipped = census(appJs + html0 + css), raw = census(allSrc);
const cjkShipped = [...shipped].filter((c) => c > 0x2000), cjkRaw = [...raw].filter((c) => c > 0x2000);
const used = new Set([...shipped, ...raw]);
const ascii = []; for (let c = 0x20; c <= 0x7e; c++) ascii.push(c);
const latin = new Set([...ascii, ...[...used].filter((c) => c >= 0xa0 && c < 0x2e80), 0x2010, 0x2011, 0x2012, 0x2013, 0x2014, 0x2018, 0x2019, 0x201c, 0x201d, 0x2026, 0x00b7, 0x00d7]);
const cjk = new Set([...ascii, ...[...used].filter((c) => c >= 0xa0)]);
log(`  glyph census: ${cjkShipped.length} non-ASCII glyphs in shipped text, +${[...cjkRaw].filter((c) => !shipped.has(c)).length} only in raw sources (comments / dead code), subsetting ${cjk.size} for CJK`);
const fontJobs = new Map();
const outFonts = [];
css = css.replace(/url\(\s*(['"]?)([^'")]+\.(?:ttf|otf|woff2?))\1\s*\)(\s*format\([^)]*\))?/gi, (m0, q, url) => {
  const base = path.basename(url); const name = base.replace(/\.(ttf|otf|woff2?)$/i, '').replace(/-sub$/, '');
  const dst = `fonts/${name}.woff2`;
  if (!fontJobs.has(dst)) {
    const isNoto = /NotoSerif/i.test(base);
    fontJobs.set(dst, { dst, src: isNoto ? NOTO_SRC : path.join(WEB, url), chars: isNoto ? cjk : latin, orig: url });
  }
  return `url(./${dst}) format("woff2")`;
});
for (const j of fontJobs.values()) {
  if (!fs.existsSync(j.src)) { fail(`font source missing for ${j.orig}: ${j.src}`); continue; }
  const txt = path.join(CACHE, 'chars-' + sha1(j.dst) + '.txt'); fs.writeFileSync(txt, String.fromCodePoint(...[...j.chars].sort((a, b) => a - b)));
  const ck = sha1(fs.readFileSync(j.src), fs.readFileSync(txt), 'v1'); const cf = path.join(CACHE, 'font-' + ck + '.woff2');
  if (NO_CACHE || !fs.existsSync(cf)) await run('python3', ['-m', 'fontTools.subset', j.src, `--text-file=${txt}`, '--flavor=woff2', '--layout-features=*', '--no-hinting', '--drop-tables+=DSIG', '--notdef-outline', `--output-file=${cf}`]);
  const buf = fs.readFileSync(cf); write(j.dst, buf); outFonts.push([j.dst, buf.length, fs.statSync(j.src).size]);
  log(`  ${j.dst.padEnd(34)} ${fmt(fs.statSync(j.src).size).padStart(10)} -> ${fmt(buf.length).padStart(10)}  (${j.chars.size} chars)`);
}
// css: lower to chrome61 (inset -> top/right/bottom/left, colour syntax, ...), then fallbacks for clamp()/min()/max() (Chrome 79)
const cssOut = esbuild.transformSync(css, { loader: 'css', minify: true, target: 'chrome61', charset: 'utf8', legalComments: 'none' }).code;
function fallbackOf(v) {
  for (let guard = 0; guard < 20; guard++) {
    const m = /(^|[^\w-])(clamp|min|max)\(/.exec(v); if (!m) return v;
    const open = m.index + m[1].length + m[2].length; let d = 0, end = -1;
    for (let i = open; i < v.length; i++) { if (v[i] === '(') d++; else if (v[i] === ')' && --d === 0) { end = i; break; } }
    if (end < 0) return v;
    const args = []; let depth = 0, cur = '';
    for (const ch of v.slice(open + 1, end)) { if (ch === '(') depth++; if (ch === ')') depth--; if (ch === ',' && !depth) { args.push(cur.trim()); cur = ''; } else cur += ch; }
    args.push(cur.trim());
    const pick = m[2] === 'min' ? (args.find((a) => /(vw|vh|vmin|vmax|%)\s*$/.test(a)) ?? args[0]) : args[0];
    v = v.slice(0, m.index + m[1].length) + pick + v.slice(end + 1);
  }
  return v;
}
let fbCount = 0;
const cssFinal = cssOut.replace(/([a-zA-Z][\w-]*):([^;{}]+)/g, (m0, prop, val) => { if (!/(^|[^\w-])(clamp|min|max)\(/.test(val) || /^--/.test(prop)) return m0; const fb = fallbackOf(val); if (fb === val) return m0; fbCount++; return `${prop}:${fb};${prop}:${val}`; });
log(`  style.css ${fmt(Buffer.byteLength(css))} -> ${fmt(Buffer.byteLength(cssFinal))}; ${fbCount} clamp()/min()/max() declarations got a Chrome-61 fallback`);
const cssNotes = [[/(?:display:\s*flex[^}]*|[;{])gap:/, 'flex gap (Chrome 84): items collapse together on old kernels'], [/aspect-ratio:/, 'aspect-ratio (88)'], [/:is\(|:where\(|:has\(/, ':is/:where/:has selectors'], [/backdrop-filter/, 'backdrop-filter (76, cosmetic)'], [/env\(safe-area/, 'env(safe-area-inset) (69)'], [/\bdvh\b|\bsvh\b/, 'dvh/svh units (108)']];
for (const [re, n] of cssNotes) if (re.test(cssFinal)) log(`  note  css uses ${n}`);

// ---------------------------------------------------------------- 5. images
step('5/8 images');
const imgRe = /(["'`(])((?:\.\/)?[\w\-./]+\.(?:png|jpe?g|gif|webp|svg))\1?/g;
const imgRefs = new Map(); // ref -> { fromFirst }
const scanImgs = (txt, base, first) => { for (const m of txt.matchAll(imgRe)) { const ref = m[2]; const f = path.resolve(base, ref); if (fs.existsSync(f) && f.startsWith(WEB)) { const r = imgRefs.get(f) || { refs: new Set(), first: false }; r.refs.add(ref); r.first ||= first; imgRefs.set(f, r); } } };
scanImgs(html0.replace(/<link[^>]*rel=["'](?:icon|apple-touch-icon)[^>]*>/gi, '').replace(/<meta[^>]*og:image[^>]*>/gi, ''), WEB, true);
scanImgs(fs.readFileSync(path.join(WEB, 'style.css'), 'utf8'), WEB, true);
scanImgs(appJs, WEB, false);
let appFinal = appJs, cssShip = cssFinal; const imgRows = [];
for (const [f, r] of imgRefs) {
  const ext = path.extname(f).toLowerCase(); const buf = fs.readFileSync(f); let out = buf, newExt = ext;
  if (/\.(png|jpe?g)$/.test(ext) && buf.length > 6 * KiB) { const w = await sharp(buf).webp({ quality: 82, effort: 5 }).toBuffer(); if (w.length < buf.length * 0.9) { out = w; newExt = '.webp'; } }
  const big = out.length > 50 * KiB && !r.first; const rel = `${big ? 'assets/img' : 'img'}/${stem(f)}${newExt}`;
  write(rel, out); imgRows.push([rel, buf.length, out.length]);
  for (const ref of r.refs) { const pre = ref.startsWith('./') ? './' : ''; appFinal = appFinal.split(ref).join(pre + rel); cssShip = cssShip.split(ref).join('./' + rel); }
}
log(imgRows.length ? imgRows.map(([r, a, b]) => `  ${r}  ${fmt(a)} -> ${fmt(b)}`).join('\n') : '  no images referenced (the game draws everything procedurally; favicon/og.jpg are not shipped)');

// ---------------------------------------------------------------- 6. html, env.js, write
step('6/8 index.html + env.js');
const BOOT_CSS = '#xhs-boot{position:absolute;left:0;right:0;bottom:calc(var(--vh,1vh)*11);text-align:center;z-index:60;pointer-events:none;font:12px/1.7 Georgia,"Songti SC",serif;letter-spacing:.34em;color:rgba(216,180,106,.85);padding-left:.34em}#xhs-boot ~ * #enter{visibility:hidden}';
let html = html0;
html = html.replace(/<html\b/i, '<html data-xhs');
html = html.replace(/<script\b[^>]*type=["']importmap["'][^>]*>[\s\S]*?<\/script>\s*/gi, '');
html = html.replace(/<script\b[^>]*type=["']module["'][^>]*>\s*<\/script>\s*/gi, '');
html = html.replace(/<script\b(?![^>]*\bsrc=)[^>]*>[\s\S]*?<\/script>\s*/gi, ''); // any other inline script
html = html.replace(/\s+on[a-z]+=("[^"]*"|'[^']*')/gi, '');
html = html.replace(/<meta\b[^>]*property=["']og:[^>]*>\s*/gi, '').replace(/<meta\b[^>]*name=["']twitter:[^>]*>\s*/gi, '');
html = html.replace(/<link\b[^>]*rel=["'](?:icon|shortcut icon|apple-touch-icon|manifest)["'][^>]*>\s*/gi, '');
if (fs.existsSync(path.join(WEB, 'favicon.svg'))) {
  write('favicon.svg', fs.readFileSync(path.join(WEB, 'favicon.svg')));
  html = html.replace('</head>', '<link rel="icon" href="./favicon.svg">\n</head>');
}
html = html.replace(/<a\b([^>]*)>/gi, (m0, a) => /href=["']https?:/i.test(a) ? '<a' + a.replace(/\s+(href|target|rel)=("[^"]*"|'[^']*')/gi, '') + '>' : m0); // external links: inert in the container
html = html.replace(/<meta\b[^>]*name=["']viewport["'][^>]*>/i, '<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover">');
html = html.replace(/href=(["'])(?:\.\/)?style\.css\1/i, 'href="./style.css"');
// fonts: start fetching at once (not when text first needs them), so the first screen can wait for them and never swap
html = html.replace(/<link\b[^>]*rel=["']preload["'][^>]*as=["']font["'][^>]*>\s*/gi, ''); // the web build's own font preloads (other file names)
{ const fontFiles = (cssShip.match(/url\(\.\/fonts\/[^)]+\.woff2\)/g) || []).map((u) => u.slice(4, -1));
  const pre = [...new Set(fontFiles)].map((f) => `<link rel="preload" href="${f}" as="font" type="font/woff2" crossorigin>`).join('\n');
  html = html.replace(/<link\b[^>]*href="\.\/style\.css"[^>]*>/i, (m) => pre + '\n' + m); }
cssShip = cssShip.replace(/font-display:swap/g, 'font-display:block');
html = html.replace('</head>', `<style>${BOOT_CSS}</style>\n<script src="./env.js"></script>\n<script defer src="./app.js"></script>\n</head>`);
// static first screen: the gate (title) is shown by CSS only when body[data-scene=gate], which JS normally sets -> set it statically; the Enter button stays hidden while the boot note exists
// the boot note lives inside #app so it is rotated with everything else on a portrait phone (even before JS runs)
html = html.replace(/(<body\b)([^>]*)>/i, (m0, a, b) => `${a}${/data-scene=/.test(b) ? b : b + ' data-scene="gate"'}>`);
html = html.replace(/<div id="app">/, '<div id="app">\n<div id="xhs-boot" role="status" aria-live="polite">载入中 · Loading…</div>');
if (!/<canvas/i.test(html)) warn('index.html has no <canvas>');
const manifestJson = JSON.stringify(manifestOut);
const envJs = `window.PHO_PLATFORM='xhs';window.PHO_AUDIO=window.PHO_AUDIO||{};window.PHO_GLB=window.PHO_GLB||{};window.PHO_AUDIO_MANIFEST=${manifestJson};
(function(){
  // Chrome 61 predates Promise.finally. Audio loading uses it to release cache entries.
  if(!Promise.prototype.finally)Object.defineProperty(Promise.prototype,'finally',{configurable:true,writable:true,value:function(done){
    if(typeof done!=='function')return this.then(done,done);
    var C=this.constructor;
    return this.then(function(value){return C.resolve(done()).then(function(){return value;});},
      function(error){return C.resolve(done()).then(function(){throw error;});});
  }});
  // Three's GLB parser creates a controller even for embedded, fully offline buffers.
  function PackedAbortController(){this.signal=document.createDocumentFragment();this.signal.aborted=false;}
  PackedAbortController.prototype.abort=function(reason){
    var s=this.signal;if(s.aborted)return;s.aborted=true;s.reason=reason;s.dispatchEvent(new Event('abort'));
  };
  window.PHO_ABORT_CONTROLLER=window.AbortController||PackedAbortController;
  var t0=Date.now();
  function boot(){return document.getElementById('xhs-boot');}
  function note(s){var n=boot();if(n)n.textContent=s;}
  function poll(){
    if(window.__ready){var n=boot();if(n&&n.parentNode)n.parentNode.removeChild(n);return;}
    if(Date.now()-t0>25000)note('加载较慢，如长时间无响应请退出后重新打开 · Still loading, reopen if it stalls');
    setTimeout(poll,150);
  }
  window.addEventListener('error',function(){if(!window.__ready)note('加载失败，请退出后重新打开 · Failed to load, please reopen');},true);
  setTimeout(poll,150);
})();
`;
write('index.html', html); write('style.css', cssShip); write('app.js', appFinal); write('env.js', envJs);
log(`  index.html ${fmt(Buffer.byteLength(html))}, style.css ${fmt(Buffer.byteLength(cssShip))}, app.js ${fmt(Buffer.byteLength(appFinal))}, env.js ${fmt(Buffer.byteLength(envJs))}`);

// ---------------------------------------------------------------- 7. package checks
step('7/8 package checks');
const pkgFiles = walk(PKG);
const rel = (f) => path.relative(PKG, f).split(path.sep).join('/');
for (const f of pkgFiles) { const e = path.extname(f).toLowerCase(); if (!ALLOWED_EXT.has(e) || /\.map$/.test(f) || path.basename(f) === '.DS_Store') fail(`file type not allowed in the zip: ${rel(f)}`); }
if (!fs.existsSync(path.join(PKG, 'index.html'))) fail('index.html missing from the package root');
// references from html / css must exist in the package
const exists = (p) => fs.existsSync(path.join(PKG, p.replace(/^\.\//, '').split(/[?#]/)[0]));
for (const m of html.matchAll(/\b(?:src|href)=["']([^"'#]+)["']/gi)) { if (/^(https?:|data:|mailto:|#)/i.test(m[1])) fail(`index.html loads an external/unsupported resource: ${m[1]}`); else if (!exists(m[1])) fail(`index.html references a file that is not in the package: ${m[1]}`); }
for (const m of cssShip.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) { if (/^data:/i.test(m[1])) continue; if (/^https?:/i.test(m[1])) fail(`style.css loads an external resource: ${m[1]}`); else if (!exists(m[1])) fail(`style.css references a missing file: ${m[1]}`); }
// string literals in app.js that look like file paths and are not shipped as a file (.glb/.m4a go through the PHO_* chunks)
{
  const miss = new Set();
  for (const m of appFinal.matchAll(/["'`]((?:\.\/)?[\w\-]+(?:\/[\w\-.]+)*\.(?:png|jpe?g|gif|webp|svg|woff2?|json|glb|m4a|mp3|ogg|wav|mp4|webm|ttf|bin))["'`]/g)) {
    const p = m[1]; if (/^audio\/(manifest|override)\.json$/.test(p)) continue;
    const e = path.extname(p); const k = stem(p);
    if (e === '.glb' && fs.existsSync(path.join(PKG, `glb/${k}.js`))) continue;
    if (e === '.m4a' && fs.existsSync(path.join(PKG, `audio/${k}.js`))) continue;
    if (!exists(p)) miss.add(p);
  }
  for (const p of miss) warn(`app.js mentions "${p}" which is not in the package (dead code, or a missing asset?)`);
}
// Base64 payload gate (.js chunks): decoded size from the literal
for (const f of pkgFiles.filter((f) => /^(audio|glb)\//.test(rel(f)))) { const m = /='([A-Za-z0-9+/=]+)';\s*$/.exec(fs.readFileSync(f, 'utf8')); if (!m) fail(`${rel(f)}: unexpected chunk format`); else { const n = Buffer.from(m[1], 'base64').length; if (n > B64_MAX) fail(`${rel(f)}: ${fmt(n)} decoded > 1 MiB`); } }

// banned-pattern report
const BANNED = [
  [/new\s+Function\s*\(/, 'new Function('], [/\beval\s*\(/, 'eval('], [/WebAssembly/, 'WebAssembly'], [/\bimport\s*\(/, 'import('], [/import\.meta/, 'import.meta'], [/type=["']module["']/, 'type="module"'],
  [/\bfetch\s*\(/, 'fetch('], [/XMLHttpRequest/, 'XMLHttpRequest'], [/\b(?:local|session)Storage\b|\bindexedDB\b/, 'localStorage / sessionStorage / indexedDB'], [/new\s+(?:Shared)?Worker\s*\(|serviceWorker/, 'Worker / serviceWorker'],
  [/new\s+(?:WebSocket|EventSource|RTCPeerConnection)\s*\(/, 'WebSocket / EventSource / RTC'], [/navigator\.clipboard|execCommand\(/, 'clipboard'], [/geolocation/, 'geolocation'], [/requestFullscreen|webkitRequestFullscreen/, 'requestFullscreen'],
  [/window\.open\(|\.target\s*=\s*["']_blank|target=["']_blank["']/, 'window.open / target=_blank'], [/DeviceMotionEvent|DeviceOrientationEvent|["']devicemotion["']|["']deviceorientation["']/, 'device sensors'], [/getBattery|navigator\.connection|enumerateDevices|getDisplayMedia/, 'battery/connection/enumerateDevices'],
  [/<iframe|<object|<base\b/i, '<iframe>/<object>/<base>'],
];
const lineOf = (txt, idx) => txt.slice(0, idx).split('\n').length;
const ctx = (txt, idx) => txt.slice(Math.max(0, idx - 45), idx + 55).replace(/\s+/g, ' ');
const hasInline = [...html.matchAll(/<script\b(?![^>]*\bsrc=)[^>]*>/gi)].length, hasOn = [...html.matchAll(/\son[a-z]+=["']/gi)].length;
log('  -- package (what the container will load):');
log(`     index.html: inline <script> x${hasInline}, on*= handlers x${hasOn}, importmap ${/importmap/.test(html) ? 'PRESENT' : 'none'}, type=module ${/type=["']module/.test(html) ? 'PRESENT' : 'none'}`);
if (hasInline || hasOn || /importmap|type=["']module/.test(html)) fail('index.html still has inline script / handler / importmap / module script');
const pkgText = [['app.js', appFinal], ['index.html', html], ['style.css', cssShip], ['env.js', envJs]];
const urls = new Map();
for (const [name, txt] of pkgText) for (const m of txt.matchAll(/https?:\/\/[^\s"'`)<>\\]+/g)) { const u = m[0]; const k = name + ' ' + u; urls.set(k, (urls.get(k) || 0) + 1); }
for (const [re, label] of BANNED) {
  const hits = pkgText.map(([n, t]) => [n, [...t.matchAll(new RegExp(re.source, re.flags + 'g'))]]).filter(([, h]) => h.length);
  if (!hits.length) { log(`     ok     ${label}`); continue; }
  log(`     FOUND  ${label}: ` + hits.map(([n, h]) => `${n} x${h.length}`).join(', '));
  const t = pkgText.find(([n]) => n === hits[0][0])[1]; log(`            e.g. ...${ctx(t, hits[0][1][0].index)}...`);
}
const libUrls = new Set(); for (const [, t] of readTree(path.join(WEB, 'lib'), ['.js'])) for (const m of t.matchAll(/https?:\/\/[^\s"'`)<>\\]+/g)) libUrls.add(m[0]);
const NS = /^https?:\/\/www\.w3\.org\//;
const urlRows = [...urls.keys()].map((k) => k.split(' ')); const inert = urlRows.filter(([, u]) => NS.test(u) || (libUrls.has(u) && !allSrc.includes(u)));
const resUrls = urlRows.filter((r) => !inert.includes(r));
log(`     http(s) URLs: ${inert.length} namespace / three.js doc strings (inert), ${resUrls.length} other${resUrls.length ? ' (game text, e.g. the agent.space links; not fetched)' : ''}`); for (const [n, u] of resUrls) log(`            ${n} ${u}`);
log('  -- game source (web/js, index.html, style.css) with line numbers: fix these in the game code, not here');
const gameFiles = [...srcTexts, ['style.css', fs.readFileSync(path.join(WEB, 'style.css'), 'utf8')]]; // index.html is rewritten by this build (handlers, importmap, module script, external links)
let gameHits = 0;
const gameBanned = BANNED.filter(([, l]) => !/import\(|import\.meta/.test(l)).concat([[/target=["']_blank["']/, 'external link target=_blank'], [/href=["']https?:/, 'external href']]);
for (const [re, label] of gameBanned) for (const [name, txt] of gameFiles) for (const m of txt.matchAll(new RegExp(re.source, re.flags + 'g'))) { if (name.endsWith('audio.js') && label.startsWith('fetch')) continue; /* web-only path, guarded by PHO_AUDIO */ gameHits++; log(`     ${label.padEnd(30)} web/${name}:${lineOf(txt, m.index)}  ${ctx(txt, m.index).slice(0, 100)}`); }
if (!gameHits) log('     none');

// ---------------------------------------------------------------- 8. audit + zip
step('8/8 audit + zip');
const audit = (target) => { const r = spawnSync('python3', ['-I', AUDIT, target], { encoding: 'utf8' }); const out = (r.stdout + r.stderr).trim(); log(out.split('\n').map((l) => '  ' + l).join('\n')); if (r.status !== 0 || /^ERROR/m.test(out)) fail(`audit_artifact.py reported errors for ${path.basename(target)}`); return out; };
log('  audit_artifact.py on pkg/'); audit(PKG);
if (errors.length) { log(`\nBUILD FAILED: ${errors.length} error(s) before zipping`); process.exit(1); }
{
  const names = pkgFiles.map(rel).sort((a, b) => (a === 'index.html' ? -1 : b === 'index.html' ? 1 : a.localeCompare(b)));
  const z = spawnSync('zip', ['-X', '-D', '-9', ZIP, ...names], { cwd: PKG, encoding: 'utf8' });
  if (z.status !== 0) { console.error(z.stderr); process.exit(1); }
}
log('  audit_artifact.py on ' + path.basename(ZIP)); audit(ZIP);
const zsize = fs.statSync(ZIP).size;
if (zsize > 8 * MiB) warn(`zip is ${fmt(zsize)}: over the 8 MiB working target (hard limit 10 MiB)`);

// size table (compressed sizes straight from the zip directory)
const zinfo = spawnSync('unzip', ['-v', ZIP], { encoding: 'utf8' }).stdout.split('\n').map((l) => l.trim().split(/\s+/)).filter((c) => c.length >= 8 && /^\d+$/.test(c[0]) && c[7] !== undefined && /^[0-9a-f]{8}$/.test(c[6]));
const zmap = new Map(zinfo.map((c) => [c.slice(7).join(' '), { raw: +c[0], zip: +c[2] }]));
const cat = (n) => n === 'index.html' ? 'index.html + style.css + env.js' : n === 'style.css' || n === 'env.js' ? 'index.html + style.css + env.js' : n === 'app.js' ? 'app.js' : n.startsWith('audio/') ? 'audio (base64 .js)' : n.startsWith('glb/') ? 'glb (base64 .js)' : n.startsWith('fonts/') ? 'fonts (woff2)' : 'images';
const rows = {}; let textRaw = 0;
for (const [n, v] of zmap) { const c = cat(n); rows[c] ||= { files: 0, raw: 0, zip: 0 }; rows[c].files++; rows[c].raw += v.raw; rows[c].zip += v.zip; if (/\.(html|css|js|json)$/.test(n)) textRaw += v.raw; }
log('\n  size            files    on disk    in zip');
for (const [c, v] of Object.entries(rows)) log(`  ${c.padEnd(32)} ${String(v.files).padStart(3)}  ${fmt(v.raw).padStart(10)}  ${fmt(v.zip).padStart(10)}`);
log(`  ${('TOTAL ' + path.basename(ZIP)).padEnd(32)} ${String(zmap.size).padStart(3)}  ${fmt([...zmap.values()].reduce((a, v) => a + v.raw, 0)).padStart(10)}  ${fmt(zsize).padStart(10)}   (limit 10 MiB, target <= 8 MiB)`);
log(`  audio decoded (AAC): ${fmt(audioRaw)}   text (html/css/js) uncompressed: ${fmt(textRaw)}`);
fs.writeFileSync(path.join(OUT, 'build-report.json'), JSON.stringify({
  zipBytes: zsize, audioDecodedBytes: audioRaw, textBytes: textRaw, warnings,
  audio: audioRows.map((a) => ({ key: a.key, kind: a.kind, mode: a.mode, loop: a.loop, srcDur: a.srcDur, outDur: a.outDur, bytes: a.buf.length })), glb: glbRows,
  cues: manifestOut, files: Object.fromEntries([...zmap]),
}, null, 1));
log(`\nzip   ${ZIP}\npkg   ${PKG}`);
log(`${warnings.length} warning(s), ${errors.length} error(s), ${((Date.now() - t0) / 1000).toFixed(1)}s`);
process.exit(errors.length ? 1 : 0);
