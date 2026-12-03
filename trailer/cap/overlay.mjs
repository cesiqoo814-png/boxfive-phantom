// Render the transparent overlay (subtitles, place captions, the thread of fate, the seven tickets, fades) frame by frame.
// Every string comes from the game's own bilingual copy. usage: node overlay.mjs [from to] → ../out/overlay.mov (or PNG stills with --still f,f,f)
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { FF } from './lib.mjs';
const G = '/Users/rentamac/Documents/boxfive-trailer/game/web/js/';
const { T } = await import(G + 'content.js'); await import(G + 'content2.js'); const { NIGHTS } = await import(G + 'game/world.js');
const TOTAL = 3315, fr = (s) => Math.round(s * 30);
const night = (n) => ({ zh: `${NIGHTS[n].k.zh} · ${NIGHTS[n].t.zh}`, en: `${NIGHTS[n].k.en} · ${NIGHTS[n].t.en}` });
const sub = (a, b, o) => ({ a: fr(a), b: fr(b), zh: o.zh, en: o.en });
const second = (o) => ({ zh: o.zh.split('。').filter(Boolean).pop() + '。', en: o.en.split('. ').pop() });   // the last sentence of a two-sentence line
const HELP = { zh: '你的选择会改变后面的故事。', en: 'Your choices change what comes later.' };                // the closing line of the game's how-to-play card (game.js openHelp)
const S = T.scenes, E = T.endings;
const TIX0 = 2347, HITS = [0, 17, 33, 41, 58, 75, 105].map((d) => TIX0 + d);
export const DATA = {
  black: [[0, 0, 1, 5], [2667, 2675, 2676, 2694], [3258, 3294, TOTAL, TOTAL + 1]],
  subs: [
    sub(3.38, 5.98, second(T.warn.body)),
    sub(14.9, 17.3, S.prologue.sub.lot666),
    sub(25.5, 27.4, S.prologue.sub.overture),
    sub(43.3, 47.05, T.letters.l4.body),
    sub(50.9, 54.2, T.letters.l5.body),
    sub(58.95, 61.4, HELP),
    sub(67.15, 68.56, S.roof.sub.heard),
    sub(70.5, 73.0, T.letters.l7.body),
    sub(89.7, 93.3, S.finale.sub.l3),
    sub(100.5, 103.75, T.ui.gateTag),
  ],
  caps: [
    { a: fr(0.3), b: fr(3.25), n: night(3) },
    { a: fr(15.0), b: fr(17.35), n: S.prologue.act, w: S.prologue.where },
    { a: fr(27.7), b: fr(29.95), n: night(1), w: S.thinkofme.where },
    { a: fr(37.6), b: fr(39.8), w: S.mirror.where },
    { a: fr(42.85), b: fr(45.4), w: S.lake.title },
    { a: fr(50.65), b: fr(53.2), w: S.lair.where },
    { a: fr(66.03), b: fr(68.5), n: night(2), w: S.roof.where },
    { a: fr(68.75), b: fr(71.3), n: night(4), w: S.masquerade.where },
    { a: fr(82.2), b: fr(84.38), n: night(5), w: S.cell.title },
    { a: fr(89.6), b: fr(92.3), w: S.finale.where },
  ],
  fate: { a: 1074, fan: TIX0, z: 2463, nodes: [{ f: 1074, up: true }, { f: 1226 }, { f: 1749, up: true }, { f: 2314 }], hits: HITS, tix: [[420, 400], [960, 372], [1500, 400], [282, 668], [734, 694], [1186, 694], [1638, 668]] },
  tix: { a: TIX0, b: 2463, hits: HITS },
  endings: Object.values(E).map((e) => ({ num: e.num, zh: e.title.zh, en: e.title.en })), endingK: T.ui.endingK, found: T.ui.endingsFound,
};
if (process.argv[1].endsWith('overlay.mjs')) {
  const args = process.argv.slice(2), still = args[0] === '--still' ? args[1].split(',').map(Number) : null;
  const from = still ? 0 : +(args[0] || 0), to = still ? 0 : +(args[1] || TOTAL);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await p.goto('file:///Users/rentamac/Documents/boxfive-trailer/gfx/overlay.html'); await p.evaluate((d) => window.setup(d), DATA);
  await p.evaluate(async () => { await Promise.all(['500 40px NotoSerifSC', '400 40px NotoSerifSC', '600 30px NotoSerifSC', 'italic 400 40px Cormorant', '400 20px Cormorant', '500 20px Cinzel'].map((f) => document.fonts.load(f, '别忘了吊灯很重五号包厢第三夜结局？ Night'))); await document.fonts.ready; });
  if (still) { for (const f of still) { await p.evaluate((f) => window.render(f), f); await p.evaluate(() => { document.body.style.background = '#2a2420'; }); await p.screenshot({ path: `../shots/ov_${f}.jpg`, type: 'jpeg', quality: 85 }); } console.log('stills', still.join(' ')); await b.close(); process.exit(0); }
  const ff = spawn(FF, ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'png', '-i', '-', '-c:v', 'qtrle', '-pix_fmt', 'argb', `../out/overlay_${from}_${to}.mov`], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let f = from; f < to; f++) { await p.evaluate((f) => window.render(f), f); const buf = await p.screenshot({ type: 'png', omitBackground: true }); if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r)); }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r)); await b.close(); console.log('overlay', from, to, ((Date.now() - t0) / 1000).toFixed(0) + 's');
}
