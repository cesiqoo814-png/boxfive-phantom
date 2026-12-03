// node title.mjs <opt> --still f,f  |  node title.mjs <opt> [frames] → ../out/title<opt>.mp4
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { FF } from './lib.mjs';
const opt = +process.argv[2] || 1, still = process.argv[3] === '--still' ? process.argv[4].split(',').map(Number) : null, N = still ? 120 : +(process.argv[3] || 120);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
await p.goto('file:///Users/rentamac/Documents/boxfive-trailer/gfx/title.html'); await p.evaluate((o) => window.setup(o), opt);
await p.evaluate(async () => { await Promise.all(['XiaoWei', 'WenKai', 'Smiley', 'Zhuque', 'NotoSerif'].map((f) => document.fonts.load(`200 100px ${f}`, '浪漫人类主编'))); await document.fonts.load('italic 36px Cormorant', 'I was created'); await document.fonts.ready; }); await p.waitForTimeout(300);
if (still) { for (const f of still) { await p.evaluate(([f, N]) => window.render(f, N), [f, N]); await p.screenshot({ path: `../shots/title${opt}_${f}.jpg`, type: 'jpeg', quality: 90 }); } await b.close(); process.exit(0); }
const ff = spawn(FF, ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'png', '-i', '-', '-c:v', 'libx264', '-crf', '14', '-pix_fmt', 'yuv420p', `../out/title${opt}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
for (let f = 0; f < N; f++) { await p.evaluate(([f, N]) => window.render(f, N), [f, N]); const buf = await p.screenshot({ type: 'png' }); if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r)); }
ff.stdin.end(); await new Promise((r) => ff.on('close', r)); await b.close(); console.log('title', opt, N);
