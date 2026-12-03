// Run with Playwright installed: node tools/stage-cues.mjs [local or preview URL]
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const base = new URL(process.argv[2] || 'http://127.0.0.1:8797/');
const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_CHROMIUM_CHANNEL || undefined,
  args: ['--mute-audio', '--enable-unsafe-swiftshader', '--autoplay-policy=user-gesture-required'],
});

// Keep a real recording in flight until the scene has been checked. Never substitute audio.
async function holdFile(page, filename) {
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await page.route('**/audio/' + filename, async route => {
    await gate;
    if (!page.isClosed()) await route.continue();
  });
  return release;
}

async function hearCue(page, name, full) {
  await page.waitForFunction(({ name, full }) => {
    const cue = window.__ctx.audio.cur;
    return cue?.name === name && cue.nodes.some(node => node.buffer && (node.buffer.duration > 100) === full);
  }, { name, full });
  // Measure only this cue's gain output: the glass, applause, crowd and previous score cannot pass the test.
  const meter = await page.evaluateHandle(full => {
    const audio = window.__ctx.audio, cue = audio.cur;
    const recording = cue.nodes.find(node => node.buffer && (node.buffer.duration > 100) === full);
    const meters = [recording, cue.g].map(node => {
      const analyser = audio.ac.createAnalyser();
      node.connect(analyser);
      return { node, analyser };
    });
    return { meters, samples: new Float32Array(meters[0].analyser.fftSize) };
  }, full);
  try {
    await page.waitForFunction(({ meters, samples }) => meters.every(({ analyser }) => {
      analyser.getFloatTimeDomainData(samples);
      return samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length > 0.005 ** 2;
    }), meter, { polling: 50, timeout: 8000 });
  } finally {
    await meter.evaluate(({ meters }) => meters.forEach(({ node, analyser }) => node.disconnect(analyser)));
    await meter.dispose();
  }
}

async function checkScene(name, query, enter, checkPerformance) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  page.setDefaultTimeout(60000);
  let fullRequested = false;
  page.on('request', req => { if (new URL(req.url()).pathname.endsWith('/audio/' + name + '.m4a')) fullRequested = true; });
  const releaseFull = await holdFile(page, name + '.m4a');
  const releaseOpening = checkPerformance ? await holdFile(page, name + '-opening.m4a') : () => {};
  try {
    await page.goto(new URL(query, base).href, { waitUntil: 'domcontentloaded' });
    await enter(page);
    if (checkPerformance) await checkPerformance(page);
    releaseOpening();
    await hearCue(page, name, false);
    assert.ok(fullRequested, 'Expected an outstanding request for ' + name + '.m4a');
    releaseFull();
    await hearCue(page, name, true);
    console.log(name + ' passed');
  } finally {
    releaseOpening();
    releaseFull();
    await page.close();
  }
}

async function dismissIntro(page) {
  await page.locator('#chapterContinue:visible').tap();
  await page.locator('.ghelp.open .hgo').tap();
}

async function tapLot(page, id) {
  const marker = await page.waitForFunction(id => {
    const element = window.__ctx.game.items.find(item => item.id === id)?.mk;
    return element?.classList.contains('on') && element;
  }, id);
  await marker.asElement().tap();
  await marker.dispose();
}

async function checkSinger(page) {
  await page.waitForFunction(() => {
    const scene = window.__ctx.cur();
    return scene.mode === 'event' && scene.sub && scene.scene.getObjectByName('christine_star_sing')?.userData.ready;
  });
  const visible = await page.evaluate(() => {
    const { renderer, THREE, cur } = window.__ctx;
    const { scene, camera } = cur(), singer = scene.getObjectByName('christine_star_sing');
    const head = singer.localToWorld(new THREE.Vector3(0, 1.55, 0)).project(camera);
    const width = 400, height = Math.round(width / camera.aspect);
    const target = new THREE.WebGLRenderTarget(width, height), previous = renderer.getRenderTarget();
    // Compare two renders of the same frame. A marker, a spotlight or a loaded but invisible model adds no pixels.
    const render = () => {
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(scene, camera);
      const pixels = new Uint8Array(width * height * 4);
      renderer.readRenderTargetPixels(target, 0, 0, width, height, pixels);
      return pixels;
    };
    const wasVisible = singer.visible;
    try {
      const on = render();
      singer.visible = false;
      const off = render();
      let pixels = 0;
      for (let i = 0; i < on.length; i += 4) {
        if (Math.abs(on[i] - off[i]) > 32 || Math.abs(on[i + 1] - off[i + 1]) > 32 || Math.abs(on[i + 2] - off[i + 2]) > 32) pixels++;
      }
      return { x: head.x, y: head.y, z: head.z, pixels };
    } finally {
      singer.visible = wasVisible;
      renderer.setRenderTarget(previous);
      target.dispose();
    }
  });
  assert.ok(Math.abs(visible.x) < 0.6 && Math.abs(visible.y) < 0.7 && Math.abs(visible.z) < 1 && visible.pixels > 5,
    'Christine should be visible in the central stage view before the recording arrives: ' + JSON.stringify(visible));
}

try {
  await checkScene('toccata', '?lang=zh&dpr=0.75', async page => {
    await page.waitForFunction(() => window.__ready);
    await page.locator('#enter').tap();
    await dismissIntro(page);
    await tapLot(page, 'lot665');
    await page.getByRole('button', { name: /让给他/ }).tap();
    await tapLot(page, 'lot666');
    await page.waitForFunction(() => window.__ctx.cur().phase === 'restore');
  });
  await checkScene('jewel', '?scene=thinkofme&night=1&map&lang=zh&dpr=0.75', async page => {
    // The transparent hit target covers the painted circle and belongs to the same map pin.
    await page.locator('#map.open [data-id="box5"] circle.c').tap({ force: true });
    await page.locator('#map .mgo').tap();
    await dismissIntro(page);
  }, checkSinger);
} finally {
  await browser.close();
}
