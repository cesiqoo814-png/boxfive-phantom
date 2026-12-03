// Map-segment options: node mapopt.mjs <1|2|3> [--still f,f]  → ../out/map<opt>.mp4 (opaque, 30 fps)
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { FF } from './lib.mjs';
const G = '/Users/rentamac/Documents/boxfive-trailer/game/web/js/';
const { LOC, MAP_SVG } = await import(G + 'game/world.js');
const opt = +process.argv[2] || 1, still = process.argv[3] === '--still' ? process.argv[4].split(',').map(Number) : null;
const loc = {}; for (const [id, l] of Object.entries(LOC)) loc[id] = { x: l.x, y: l.y, ax: l.ax, zh: l.name.zh, en: l.name.en };
export const MECH = { k: { zh: '开放世界', en: 'OPEN WORLD' }, zh: '主线之外，整座歌剧院任你自由探索', en: 'Beyond the story, the whole opera house is yours to explore' };
const DATA = { svg: MAP_SVG, loc, mech: MECH };
const N = opt === 2 ? 133 : 61;
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
await p.goto('file:///Users/rentamac/Documents/boxfive-trailer/gfx/map.html'); await p.evaluate(([d, o]) => window.setup(d, o), [DATA, opt]);
await p.evaluate(async () => { await Promise.all(['500 40px NotoSerifSC', '400 40px NotoSerifSC', 'italic 400 40px Cormorant', '500 20px Cinzel'].map((f) => document.fonts.load(f, '主线之外整座歌剧院任你自由探索屋顶马厩 Night'))); await document.fonts.ready; }); await p.waitForTimeout(500);
if (still) { for (const f of still) { await p.evaluate((f) => window.render(f), f); await p.screenshot({ path: `../shots/map${opt}_${f}.jpg`, type: 'jpeg', quality: 85 }); } await b.close(); process.exit(0); }
const ff = spawn(FF, ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'png', '-i', '-', '-c:v', 'libx264', '-crf', '14', '-pix_fmt', 'yuv420p', `../out/map${opt}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
for (let f = 0; f < N; f++) { await p.evaluate((f) => window.render(f), f); const buf = await p.screenshot({ type: 'png' }); if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r)); }
ff.stdin.end(); await new Promise((r) => ff.on('close', r)); await b.close(); console.log('map', opt, N);
