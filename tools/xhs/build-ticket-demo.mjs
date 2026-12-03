// From the repo root: node tools/xhs/build-ticket-demo.mjs --out <directory>
// Requires the same python fontTools + brotli environment as build.mjs.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { build, transform } from 'esbuild';
import { parse } from 'acorn';
import { T } from '../../web/js/content.js';
import '../../web/js/content2.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const web = path.join(root, 'web');
const template = path.join(here, 'ticket-demo');
const index = process.argv.indexOf('--out');
if (index !== -1 && !process.argv[index + 1]) throw Error('--out requires a directory');
const out = path.resolve(index === -1 ? path.join(root, 'dist-ticket-demo') : process.argv[index + 1]);
const skill = process.env.MINITOOL_SKILL_DIR || path.join(os.homedir(), '.codex/skills/minitool-zip-builder');
const audit = path.join(skill, 'scripts/audit_artifact.py');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'phantom-ticket-demo-'));
const pkg = path.join(temp, 'pkg');
const fonts = path.join(pkg, 'fonts');
const zip = path.join(temp, 'ticket-demo.zip');
const read = (file) => fs.readFileSync(file, 'utf8');

function run(cmd, args, cwd) {
  const result = spawnSync(cmd, args, { cwd, encoding: 'utf8' });
  if (result.error || result.status !== 0) {
    throw Error(result.error?.message || (result.stdout + result.stderr));
  }
  return result.stdout;
}

try {
  fs.mkdirSync(fonts, { recursive: true });
  const publicEndings = Object.fromEntries(Object.entries(T.endings).map(([id, ending]) =>
    [id, { num: ending.num, title: ending.title }]));
  const target = ['es2017', 'chrome61'];
  const result = await build({
    entryPoints: [path.join(template, 'main.js')], bundle: true, platform: 'browser',
    format: 'iife', target, charset: 'utf8', minify: true, legalComments: 'none',
    define: { __TICKET_DEMO_ENDINGS__: JSON.stringify(publicEndings), 'window.PHO_PLATFORM': '"xhs"' },
    write: false
  });
  const js = result.outputFiles[0].text;
  parse(js, { ecmaVersion: 2017, sourceType: 'script' });
  fs.writeFileSync(path.join(pkg, 'app.js'), js);
  const styles = read(path.join(template, 'fonts.css')) + '\n' + read(path.join(web, 'ticket-share.css'));
  const css = await transform(styles, { loader: 'css', target: ['chrome61'], minify: true });
  fs.writeFileSync(path.join(pkg, 'style.css'), css.code);
  const html = read(path.join(template, 'index.html'));
  fs.writeFileSync(path.join(pkg, 'index.html'), html);

  // The CJK source in the repo is a subset; glyphs it lacks use the CSS system serif.
  // Set NOTO_SERIF_SC to the full game font to cover new note text and ticket captions.
  const alphabet = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('');
  const glyphs = [...new Set(alphabet + js + html + '·—’éÉàœ')].sort().join('');
  const textFile = path.join(temp, 'text.txt');
  fs.writeFileSync(textFile, glyphs);
  const gameFonts = path.join(web, 'fonts');
  const inputs = {
    Cormorant: path.join(gameFonts, 'CormorantGaramond.ttf'),
    'Cormorant-Italic': path.join(gameFonts, 'CormorantGaramond-Italic.ttf'),
    Cinzel: path.join(gameFonts, 'Cinzel.ttf'),
    NotoSerifSC: process.env.NOTO_SERIF_SC || path.join(gameFonts, 'NotoSerifSC-sub.woff2')
  };
  for (const [name, font] of Object.entries(inputs)) {
    run('python3', ['-m', 'fontTools.subset', font, '--text-file=' + textFile,
      '--flavor=woff2', '--layout-features=*', '--no-hinting', '--drop-tables+=DSIG',
      '--output-file=' + path.join(fonts, name + '.woff2')]);
  }

  console.log(run('python3', ['-I', audit, pkg]).trim());
  const files = ['index.html', 'app.js', 'style.css', ...fs.readdirSync(fonts).sort().map(f => 'fonts/' + f)];
  run('zip', ['-X', '-D', '-9', zip, ...files], pkg);
  console.log(run('python3', ['-I', audit, zip]).trim());
  const destination = path.join(out, 'pkg');
  fs.mkdirSync(out, { recursive: true });
  fs.cpSync(pkg, destination, { recursive: true });
  fs.copyFileSync(zip, path.join(out, 'ticket-demo.zip'));
  console.log('ZIP', path.join(out, 'ticket-demo.zip'), fs.statSync(zip).size, 'bytes');
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
