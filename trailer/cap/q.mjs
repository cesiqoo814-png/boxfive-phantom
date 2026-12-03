// evaluate an expression in a scene: node q.mjs <scene> "<query>" <warm> "<js expr returning something JSON-able>"
import { open, step, settle } from './lib.mjs';
const [, , scene, query = '', warm = '60', expr = '1'] = process.argv;
const { browser, page, errs } = await open({ query: `scene=${scene}&${query}` });
await settle(page, 2000); await step(page, +warm);
console.log(JSON.stringify(await page.evaluate(expr)), errs.slice(0, 3).join('\n'));
await browser.close();
