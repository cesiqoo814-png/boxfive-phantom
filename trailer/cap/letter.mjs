// node letter.mjs --still f,f   |   node letter.mjs [frames]  → ../out/sign5.mp4 (on black)
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { FF } from './lib.mjs';
const still = process.argv[2] === '--still' ? process.argv[3].split(',').map(Number) : null, N = still ? +(process.env.N || 120) : +(process.argv[2] || 120);
const med = JSON.parse(readFileSync('/Users/rentamac/Documents/boxfive-trailer/gfx/hz/medians.json', 'utf8'));
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
p.on('pageerror', (e) => console.log('PAGEERROR', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.log('ERR', m.text()); });
await p.goto('file:///Users/rentamac/Documents/boxfive-trailer/gfx/letter.html');
await p.evaluate(async () => { await document.fonts.load('italic 30px Cormorant', 'I was created to create'); await document.fonts.ready; });
await p.evaluate((m) => window.setup(m), med); await p.evaluate(() => { document.body.style.background = '#000'; });
if (still) { for (const f of still) { await p.evaluate(([f, N]) => window.render(f, N), [f, N]); await p.screenshot({ path: `../shots/letter_${f}.jpg`, type: 'jpeg', quality: 90 }); } await b.close(); process.exit(0); }
const ff = spawn(FF, ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'png', '-i', '-', '-c:v', 'libx264', '-crf', '14', '-pix_fmt', 'yuv420p', '../out/sign5.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] });
for (let f = 0; f < N; f++) { await p.evaluate(([f, N]) => window.render(f, N), [f, N]); const buf = await p.screenshot({ type: 'png' }); if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r)); }
ff.stdin.end(); await new Promise((r) => ff.on('close', r)); await b.close(); console.log('letter', N);
