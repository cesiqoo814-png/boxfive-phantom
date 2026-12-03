// End-signature options: node sign.mjs <opt> --still f,f | node sign.mjs <opt> [frames] → ../out/sign<opt>.mov (alpha) + ../out/sign<opt>.mp4 (on its own background)
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { FF } from './lib.mjs';
const opt = +process.argv[2] || 1, still = process.argv[3] === '--still' ? process.argv[4].split(',').map(Number) : null, N = still ? 120 : +(process.argv[3] || 120);
const glyphs = JSON.parse(readFileSync('/Users/rentamac/Documents/boxfive-trailer/gfx/glyphs.json', 'utf8'));
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
await p.goto('file:///Users/rentamac/Documents/boxfive-trailer/gfx/sign.html'); await p.evaluate(([g, o]) => window.setup(g, o), [glyphs, opt]);
await p.evaluate(async () => { await document.fonts.load('500 20px Cinzel', 'LANG MAN'); await document.fonts.ready; }); await p.waitForTimeout(300);
if (still) { await p.evaluate(() => { document.body.style.background = '#040302'; }); for (const f of still) { await p.evaluate(([f, N]) => window.render(f, N), [f, N]); await p.screenshot({ path: `../shots/sign${opt}_${f}.jpg`, type: 'jpeg', quality: 88 }); } await b.close(); process.exit(0); }
await p.evaluate(() => { document.body.style.background = '#000'; });
const ff = spawn(FF, ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'png', '-i', '-', '-c:v', 'libx264', '-crf', '14', '-pix_fmt', 'yuv420p', `../out/sign${opt}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
for (let f = 0; f < N; f++) { await p.evaluate(([f, N]) => window.render(f, N), [f, N]); const buf = await p.screenshot({ type: 'png' }); if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r)); }
ff.stdin.end(); await new Promise((r) => ff.on('close', r)); await b.close(); console.log('sign', opt, N);
