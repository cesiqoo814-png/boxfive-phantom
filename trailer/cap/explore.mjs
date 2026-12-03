// stills from candidate camera angles: node explore.mjs <scene> "<query>" <warmFrames> '<json cams>' <prefix> [prepJS]
import { open, step, settle } from './lib.mjs';
const [, , scene, query = '', warm = '120', camsJson = '[]', prefix = 'x', prep = ''] = process.argv;
const { browser, page, errs } = await open({ query: `scene=${scene}&${query}` });
await settle(page, 2500);
await page.evaluate(() => { window.__hook = (fn) => { const S = window.__ctx.cur(); if (!S.__u0) { S.__u0 = S.update; S.update = (dt, ctx) => { S.__u0(dt, ctx); if (S.__cam) S.__cam(S, ctx); }; } S.__cam = fn; };
  window.__fix = (c) => window.__hook((S) => { const cam = S.camera; cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); if (c.roll) cam.rotateZ(c.roll); cam.fov = c.fov || 40; cam.updateProjectionMatrix(); if (c.dof) S.dof = c.dof; }); });
if (prep) await page.evaluate(prep);
await step(page, +warm); await settle(page, 600);
const cams = JSON.parse(camsJson);
for (let i = 0; i < cams.length; i++) {
  const c = cams[i];
  if (c.js) await page.evaluate(c.js);
  if (c.steps) await step(page, c.steps);
  await page.evaluate((c) => window.__fix(c), c); await step(page, 2);
  if (c.cls != null) await page.evaluate((c) => { for (const k of ['ui-marks', 'ui-obj', 'ui-sub', 'ui-top', 'ui-lab']) document.body.classList.toggle(k, c.split(' ').includes(k)); }, c.cls);
  if (c.steps2) await step(page, c.steps2);
  await page.screenshot({ path: `../shots/${prefix}_${i}.jpg`, type: 'jpeg', quality: 88 });
}
console.log(prefix, cams.length, 'stills', errs.length ? '\n' + [...new Set(errs)].slice(0, 5).join('\n') : 'no errors');
await browser.close();
