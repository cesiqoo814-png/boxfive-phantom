// Render the transparent overlay (subtitles, place captions, the thread of fate, the seven tickets, fades) frame by frame.
// Every string comes from the game's own bilingual copy. usage: node overlay.mjs [from to] → ../out/overlay.mov (or PNG stills with --still f,f,f)
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { FF } from './lib.mjs';
const G = '/Users/rentamac/Documents/boxfive-trailer/game/web/js/';
const { T } = await import(G + 'content.js'); await import(G + 'content2.js'); const { NIGHTS, LOC } = await import(G + 'game/world.js');
// v2: the opening lost 19 frames (two shots instead of four), so every later time moves 19 frames earlier: times below are v1 times, sh() shifts them
// v4: the opening lost 19 frames (sh shifts v1 times); the title shot is 24 frames shorter; then the music-box coda (150) and the end signature (105)
const CUT = 184, D19 = 19, E06_END = 3315 - D19 - 24, CODA_END = E06_END + 150, TOTAL = CODA_END + 105, sh = (f) => (f >= CUT ? f - D19 : f), fr = (s) => sh(Math.round(s * 30));
const night = (n) => ({ zh: `${NIGHTS[n].k.zh} · ${NIGHTS[n].t.zh}`, en: `${NIGHTS[n].k.en} · ${NIGHTS[n].t.en}` });
const roam = (n) => ({ zh: `${NIGHTS[n].k.zh} · 自由探索`, en: `${NIGHTS[n].k.en} · Explore` });                 // the game's own label for free visits (ui.js sceneChange)
const sub = (a, b, o) => ({ a: fr(a), b: fr(b), zh: o.zh, en: o.en });
const second = (o) => ({ zh: o.zh.split('。').filter(Boolean).pop() + '。', en: o.en.split('. ').pop() });   // the last sentence of a two-sentence line
const HELP = { zh: '你的选择会改变后面的故事。', en: 'Your choices change what comes later.' };                // the closing line of the game's how-to-play card (game.js openHelp)
const LIT = { zh: '亮着的地点可以先去逛。', en: 'Lit places are free to explore.' };                           // same card: "…亮着的地点可以先去逛。" / "…lit places are free to explore."
const OFFICE = { zh: '两位经理正为一封信吵架', en: 'The managers are arguing over a letter' };                 // the map's teaser for the office (game.js hintsFor)
const S = T.scenes, E = T.endings;
const TIX0 = sh(2347), HITS = [0, 17, 33, 41, 58, 75, 105].map((d) => TIX0 + d);
export const DATA = {
  black: [[0, 0, 1, 5], [sh(2667), sh(2675), sh(2676), sh(2694)], [E06_END - 30, E06_END - 2, E06_END + 1, E06_END + 11], [CODA_END - 28, CODA_END - 2, CODA_END, CODA_END + 1]],
  subs: [
    { a: 91, b: 164, ...second(T.warn.body) },
    sub(14.9, 17.3, S.prologue.sub.lot666),
    sub(25.5, 27.4, S.prologue.sub.overture),
    sub(43.3, 47.05, T.letters.l4.body),
    sub(50.9, 54.2, T.letters.l5.body),
    sub(63.68, 64.75, OFFICE),
    sub(67.15, 68.56, S.roof.sub.heard),
    sub(70.5, 73.0, T.letters.l7.body),
    sub(89.7, 93.3, S.finale.sub.l3),
    sub(100.5, 103.75, T.ui.gateTag),
  ],
  caps: [
    { a: fr(15.0), b: fr(17.35), n: S.prologue.act, w: S.prologue.where },
    { a: fr(27.7), b: fr(29.95), n: night(1), w: S.thinkofme.where },
    { a: fr(37.6), b: fr(39.8), w: S.mirror.where },
    { a: fr(42.85), b: fr(45.4), w: S.lake.title },
    { a: fr(50.65), b: fr(53.2), w: S.lair.where },
    { a: fr(63.62), b: fr(64.78), n: roam(2), w: LOC.office.name },
    { a: fr(64.82), b: fr(65.98), n: roam(2), w: LOC.stable.name },
    { a: fr(66.05), b: fr(68.5), n: night(2), w: S.roof.where },
    { a: fr(68.75), b: fr(71.3), n: night(4), w: S.masquerade.where },
    { a: fr(82.2), b: fr(84.38), n: night(5), w: S.cell.title },
    { a: fr(89.6), b: fr(92.3), w: S.finale.where },
  ],
  // how the game works: three lines, on their own layer
  mechStyle: process.env.MECH || 'A',
  mech: [
    { a: fr(58.95), b: fr(61.45), k: { zh: '抉择', en: 'CHOICES' }, zh: '每一个选择，都会改写后面的故事', en: 'Every choice rewrites what comes next', y: 690 },
    { a: TIX0 + 41, b: TIX0 + 116, k: { zh: '结局', en: 'ENDINGS' }, zh: '七个结局，五条支线，走哪一条由你决定', en: 'Seven endings, five side quests — which path you take is up to you', y: 872 },
    { a: fr(82.3), b: fr(84.38), k: { zh: '因果', en: 'CONSEQUENCES' }, zh: NIGHTS[5].ev[2].zh, en: NIGHTS[5].ev[2].en, y: 470 },
  ],
  fate: { a: sh(1058), fan: TIX0, z: sh(2463), nodes: [{ f: sh(1052), up: true }, { f: sh(1226) }, { f: sh(1749), up: true }, { f: sh(2314) }], hits: HITS, tix: [[420, 400], [960, 372], [1500, 400], [282, 668], [734, 694], [1186, 694], [1638, 668]] },
  tix: { a: TIX0, b: sh(2463), hits: HITS },
  hideFound: true,
  wm: { a: CODA_END + 2, b: TOTAL - 1, kind: process.env.WM || 'H', font: (process.env.WM || 'H') === 'H' ? 'ZhiMang' : 'MaShan', text: '浪漫人类主编', seal: (process.env.WM || 'H') === 'V' ? '主<br>编' : '', step: 5, dur: 14 },
  endings: Object.values(E).map((e) => ({ num: e.num, zh: e.title.zh, en: e.title.en })), endingK: T.ui.endingK, found: T.ui.endingsFound,
};
{ DATA.subs = DATA.subs.filter((x) => x.zh !== OFFICE.zh); DATA.caps = DATA.caps.filter((c) => !(c.w === LOC.office.name || c.w === LOC.stable.name)); }   // map option 2 (chosen): no separate glimpses
if (process.argv[1].endsWith('overlay.mjs')) {
  const args = process.argv.slice(2), still = args[0] === '--still' ? args[1].split(',').map(Number) : null;
  const from = still ? 0 : +(args[0] || 0), to = still ? 0 : +(args[1] || TOTAL);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await p.goto('file:///Users/rentamac/Documents/boxfive-trailer/gfx/overlay.html'); await p.evaluate((d) => window.setup(d), DATA);
  await p.evaluate(async () => { await Promise.all(['500 40px NotoSerifSC', '400 40px NotoSerifSC', '600 30px NotoSerifSC', 'italic 400 40px Cormorant', '400 20px Cormorant', '500 20px Cinzel', '400 80px ZhiMang', '400 80px MaShan'].map((f) => document.fonts.load(f, '别忘了吊灯很重五号包厢第三夜结局？ Night 浪漫人类主编'))); await document.fonts.ready; });
  if (still) { for (const f of still) { await p.evaluate((f) => window.render(f), f); await p.screenshot({ path: `../shots/ov_${DATA.mechStyle}_${f}.png`, type: 'png', omitBackground: true }); } console.log('stills', still.join(' ')); await b.close(); process.exit(0); }
  const ff = spawn(FF, ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'png', '-i', '-', '-c:v', 'qtrle', '-pix_fmt', 'argb', `../out/overlay_${process.env.TAG || ''}${from}_${to}.mov`], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let f = from; f < to; f++) { await p.evaluate((f) => window.render(f), f); const buf = await p.screenshot({ type: 'png', omitBackground: true }); if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r)); }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r)); await b.close(); console.log('overlay', from, to, ((Date.now() - t0) / 1000).toFixed(0) + 's');
}
