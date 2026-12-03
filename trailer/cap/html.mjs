// record a local HTML animation frame by frame: node html.mjs <file.html> <out.mp4> <frames> [outAtFrame]
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { FF } from './lib.mjs';
const [, , file, out, frames = '90', outAt = '-1'] = process.argv;
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
await p.addInitScript(() => { let now = 0; performance.now = () => now; window.__step = (ms) => { now += ms; for (const a of document.getAnimations()) { if (a.__v === undefined) a.__v = 0; a.pause(); a.__v += ms; a.currentTime = a.__v; } }; });
await p.goto('file://' + file, { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
await p.evaluate(() => { for (const a of document.getAnimations()) { a.pause(); a.__v = 0; a.currentTime = 0; } });
const ff = spawn(FF, ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'png', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '12', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
for (let f = 0; f < +frames; f++) {
  if (f === +outAt) await p.evaluate(() => document.getElementById('w').classList.add('out'));
  await p.evaluate(() => window.__step(1000 / 30));
  const buf = await p.screenshot({ type: 'png' }); if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
}
ff.stdin.end(); await new Promise((r) => ff.on('close', r)); await b.close(); console.log('ok', out);
