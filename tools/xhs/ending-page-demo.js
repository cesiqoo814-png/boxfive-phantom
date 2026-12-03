// Loaded only by --ending-page-demo. The real game, scenes, controls and share UI
// run normally; the example and all subsequent replays have no persistent storage.
import { Game } from '../../web/js/game/game.js';
import { store } from '../../web/js/platform.js';

const memory = new Map();
store.get = async key => memory.get(key) || null;
store.set = async (key, value) => { memory.set(key, JSON.parse(JSON.stringify(value))); return true; };

function beginNight(game, night) {
  const state = game.s;
  state.night = night;
  state.chainI = 0;
  state.mainDone = false;
  state.snaps[night] = JSON.parse(JSON.stringify({ ...state, snaps: undefined }));
}

function visited(game, loc) {
  game.s.visits[loc] = (game.s.visits[loc] || 0) + 1;
}

Game.prototype.boot = function previewEnding() {
  const game = this, state = game.s;
  state.help = true;
  game.flag('auction', 'bid');
  game.give('musicbox', true);
  state.letters.push('l1');
  game.seen('lot666');

  beginNight(game, 1);
  visited(game, 'box5');
  game.flag('box5', 'leave');
  game.flag('mirror', 'take');
  game.flag('siren', 'ears');
  game.flag('unmask', 'leave');
  game.flag('passage', true);
  game.rel('E', 3, true);
  game.rel('C', 1, true);
  state.letters.push('l2', 'l3');
  game.seen('mirrortrick');
  game.seen('cistern');

  state.quests.cesar = 0;
  beginNight(game, 2);
  visited(game, 'roof');
  game.flag('roof', 'stay');
  game.flag('roofStay', true);
  game.rel('E', 1, true);
  state.letters.push('l6');

  beginNight(game, 3);
  visited(game, 'box5');
  game.flag('called', 'call');
  game.flag('spared', true);
  game.flag('dodged', true);
  game.rel('E', 1, true);

  beginNight(game, 4);
  visited(game, 'foyer');
  game.flag('mask', 'white');
  game.give('mask_white', true);
  game.flag('redDeath', 'follow');
  game.flag('knowsRoute', true);
  state.quests.persian = 0;

  // This route followed Red Death, so the cellar chain is lake → finale.
  game.flag('raoulTrapped', false);
  beginNight(game, 5);
  visited(game, 'lake');
  state.chainI = 1;
  game.flag('ending', 'box');
  game.count();

  const ctx = game.ctx;
  ctx.goTo('finale', { cut: true, visit: { mode: 'event', loc: 'lair', night: 5 } });
  const scene = ctx.cur();
  ctx.ui.releaseChapter(scene);
  scene.t = 5;
  scene.tickKit(0, ctx);
  scene.sayNow(null, 0);
  scene.end = 'box';
  scene.endT = 5;
  scene.ended = scene.decided = true;
  scene.player.locked = true;
  scene.t = 18;
  const seat = scene.items.find(item => item.id === 'ending').at;
  scene.player.shot({ look: [seat.x - 0.6, seat.y - 0.2, seat.z], fov: 30, speed: 0.8 });
  game.ending('box');
};

// Boot only after storage has been isolated, including the language preference
// read in UI.init before the game constructs its save state.
import('../../web/js/main.js');
