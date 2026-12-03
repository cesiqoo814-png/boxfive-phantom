// drive the whole game through the debug hooks and report scene ids, map state and errors
import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; p.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message + ' @ ' + (e.stack || '').split('\n')[1])); p.on('console', (m) => { if (m.type() === 'error') errs.push('ERR ' + m.text().slice(0, 160)); });
await p.goto('http://127.0.0.1:8797/?lang=zh', { waitUntil: 'load' });
await p.waitForFunction(() => window.__ready, null, { timeout: 30000 });
await p.evaluate(() => localStorage.clear());
const st = () => p.evaluate(() => { const c = window.__ctx, g = c.game; return `${c.cur()?.def.id}/${c.cur()?.mode} night=${g.s.night} chainI=${g.s.chainI} map=${g.mapOpen} E=${g.s.E} C=${g.s.C} R=${g.s.R}`; });
const wait = (ms) => p.waitForTimeout(ms);
const next = async () => { await p.evaluate(() => window.__ctx.next()); await wait(3200); console.log('next ->', await st()); };
const visit = async (loc) => { await p.evaluate((l) => window.__ctx.game.visit(l), loc); await wait(3200); console.log('visit', loc, '->', await st()); };
const nightGo = async () => { await wait(800); await p.evaluate(() => window.__ctx.game._nightGo?.()); await wait(900); console.log('night card ->', await st()); };
await next(); // gate -> prologue
await next(); await nightGo(); // -> night 1 map
for (const l of ['stage', 'office', 'foyer']) await visit(l);
await visit('box5'); await next(); await next(); await next(); // thinkofme -> mirror -> lake -> lair
await p.evaluate(() => window.__ctx.game.flag('passage', true));
await next(); await nightGo(); // -> night 2
for (const l of ['stable', 'dress', 'box5', 'lair']) await visit(l);
await visit('roof'); await next(); await nightGo(); // night 3
await visit('roof'); await visit('box5'); await next(); await nightGo(); // night 4
await visit('lake'); await visit('foyer'); await next(); await nightGo(); // night 5
await visit('lake'); await next(); // -> cell or finale
await next();
console.log('final', await st());
console.log(errs.length ? [...new Set(errs)].join('\n') : 'no errors');
await b.close();
