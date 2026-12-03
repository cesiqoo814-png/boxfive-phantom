// node gen.mjs <A..E> --still f,f | node gen.mjs <A..E> [frames] → ../out/gen<X>.mp4
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { FF } from './lib.mjs';
import { readFileSync } from 'node:fs';
const G = '/Users/rentamac/Documents/boxfive-trailer/gfx/gen/';
const OPT = {
  A: { src: G + '706aab5c-梨花落-GPT.png', bg: 0, box: [0.108, 0.304, 0.873, 0.652], split: 0.6 },
  B: { src: G + 'a0590c60-梨花落-Banana.jpeg', bg: 0.004, box: [0.088, 0.294, 0.875, 0.659], split: 0.615 },
  C: { src: G + '266d867e-风帆-GPT.png', bg: 0, box: [0.06, 0.309, 0.939, 0.654], split: 0.615 },
  D: { src: G + '7bcc48a6-如霜-GPT.png', bg: 0, box: [0.182, 0.311, 0.817, 0.676], split: 0.645 },
  E: { src: G + '650425a3-梨花落-Seedream-1.png', bg: 0.035, box: [0.134, 0.322, 0.854, 0.743], split: 0.63 },
};
const k = process.argv[2] || 'A', still = process.argv[3] === '--still' ? process.argv[4].split(',').map(Number) : null, N = still ? 120 : +(process.argv[3] || 120);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
await p.goto('file:///Users/rentamac/Documents/boxfive-trailer/gfx/gen.html'); const ext = OPT[k].src.endsWith('.png') ? 'png' : 'jpeg', o = { ...OPT[k], src: `data:image/${ext};base64,` + readFileSync(OPT[k].src).toString('base64') };
await p.evaluate(async (o) => { await window.setup(o); }, o);
if (still) { for (const f of still) { await p.evaluate(([f, N]) => window.render(f, N), [f, N]); await p.screenshot({ path: `../shots/gen${k}_${f}.jpg`, type: 'jpeg', quality: 90 }); } await b.close(); process.exit(0); }
const ff = spawn(FF, ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'png', '-i', '-', '-c:v', 'libx264', '-crf', '14', '-pix_fmt', 'yuv420p', `../out/gen${k}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
for (let f = 0; f < N; f++) { await p.evaluate(([f, N]) => window.render(f, N), [f, N]); const buf = await p.screenshot({ type: 'png' }); if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r)); }
ff.stdin.end(); await new Promise((r) => ff.on('close', r)); await b.close(); console.log('gen', k, N);
