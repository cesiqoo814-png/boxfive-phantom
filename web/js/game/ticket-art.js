// A two-ink theatre print. The same canvas is displayed, shared and attached to the note.
const editions = {
  mask:  { ink: '#372a3d', shade: '#211925', line: '灯光熄灭，那张面具还在。' },
  ring:  { ink: '#514132', shade: '#29221b', line: '把戒指放在掌心，再听他唱一次。' },
  box:   { ink: '#743138', shade: '#301c22', line: '散场以后，这个座位还为你留着。' },
  bride: { ink: '#2b514f', shade: '#182c32', line: '湖面静下来，歌声还在水底。' },
  ruin:  { ink: '#86452d', shade: '#3e2422', line: '最后一盏灯，照亮了大楼梯。' },
  truth: { ink: '#3d5047', shade: '#202d29', line: '翻开手稿，故事还有另一面。' },
  ghost: { ink: '#374762', shade: '#1f2534', line: '那支圆舞曲，你一定还记得。' },
};
const ids = Object.keys(editions);
const paper = '#f0e0bb';
const black = '#382a22';
const gold = '#d9af73';
const pale = '#f3d5a0';
const latin = 'Cormorant, Georgia, serif';
const caps = 'Cinzel, Georgia, serif';
const chinese = 'NotoSerifSC, "Songti SC", "STSong", serif';

export function ticketLine(id) {
  return (editions[id] || editions.box).line;
}

function shape(c, path, fill, stroke, width = 1) {
  const p = new Path2D(path);
  if (fill) { c.fillStyle = fill; c.fill(p); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(p); }
}

function ellipse(c, x, y, rx, ry, fill, stroke, width = 1) {
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
}

function label(c, text, x, y, font, color, align = 'center', maxWidth) {
  c.font = font; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'alphabetic';
  if (maxWidth) c.fillText(text, x, y, maxWidth);
  else c.fillText(text, x, y);
}

function paperGrain(c, width, height) {
  let state = 25071;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  for (let i = 0; i < 10500; i++) {
    const x = random() * width, y = random() * height;
    c.fillStyle = i % 3 ? 'rgba(75,45,25,.07)' : 'rgba(255,247,210,.3)';
    c.fillRect(x, y, 0.5 + random() * 1.2, 0.8 + random() * 1.5);
  }
}

// An engraved opera box: scalloped velvet, a lit seat, a carved balustrade.
function drawBox(c, edition) {
  const ink = edition.ink, dark = edition.shade;
  c.save();
  c.translate(72, 211);
  c.beginPath(); c.rect(0, 0, 756, 425); c.clip();
  const wall = c.createRadialGradient(378, 216, 12, 378, 205, 405);
  wall.addColorStop(0, ink); wall.addColorStop(1, dark);
  c.fillStyle = wall; c.fillRect(0, 0, 756, 425);
  // The fan of engraved lines makes the direction of the stage light visible.
  c.save();
  c.beginPath(); c.ellipse(378, 238, 267, 194, 0, Math.PI, 2 * Math.PI); c.lineTo(645, 378); c.lineTo(111, 378); c.closePath(); c.clip();
  c.strokeStyle = 'rgba(241,201,140,.16)'; c.lineWidth = 0.8;
  for (let x = -640; x < 1430; x += 18) {
    c.beginPath(); c.moveTo(381 + (x - 381) * .14, 27); c.lineTo(x, 390); c.stroke();
  }
  c.restore();

  // Draw one half of the house and take its mirror impression.
  function curtain() {
    shape(c, 'M0 2H369C312 66 265 101 208 119C171 130 150 142 131 166C95 208 65 220 33 219L0 235Z', ink, gold, 2.4);
    for (let i = 0; i < 12; i++) {
      const y = 12 + i * 12;
      c.beginPath(); c.moveTo(-8, y);
      c.bezierCurveTo(63, 239 - i * 4, 153 + i * 10, 106 + i * 3, 363 - i * 17, 2);
      c.strokeStyle = i % 3 === 0 ? gold : 'rgba(245,210,159,.44)';
      c.lineWidth = i % 3 === 0 ? 2 : 0.8; c.stroke();
    }
    shape(c, 'M0 135C23 191 61 215 109 208C99 236 91 246 70 251C74 296 104 331 110 378L0 381Z', ink, gold, 2);
    for (let i = 1; i <= 7; i++) {
      c.beginPath(); c.moveTo(13 + i * 10, 233 - i * 2);
      c.bezierCurveTo(31 + i * 4, 261, 26 + i * 8, 309, 7 + i * 13, 372);
      c.strokeStyle = i % 2 ? 'rgba(246,220,164,.58)' : dark; c.lineWidth = 1.6; c.stroke();
    }
    shape(c, 'M31 226Q64 247 94 220M32 231Q64 252 93 225M68 242Q72 264 79 268L84 283L72 282L75 269', null, pale, 2.2);
    // Curled foliate spandrels of the proscenium.
    shape(c, 'M16 17Q64 62 103 58Q126 56 126 43Q126 32 116 34Q108 37 114 42M31 21Q67 42 95 39Q98 21 83 24Q77 26 79 31M19 24Q32 63 25 94Q44 81 41 66', null, gold, 1.8);
  }
  curtain();
  c.save(); c.translate(756, 0); c.scale(-1, 1); curtain(); c.restore();

  // An upholstered fauteuil. Curved outlines and diamond quilting remain legible in a thumbnail.
  c.save(); c.translate(378, 247);
  shape(c, 'M-76 69Q-84 53 -76 40L-65 31Q-67 8 -71 -39Q-73 -61 -59 -72Q-31 -78 -19 -88Q-2 -101 14 -90Q29 -78 55 -75Q75 -72 73 -48L67 28Q88 37 83 61L75 69Z', gold, dark, 4);
  shape(c, 'M-56 37L-63 -43Q-65 -60 -51 -65Q-24 -70 -11 -81Q0 -89 12 -80Q30 -69 51 -65Q64 -61 63 -44L56 36Z', ink, dark, 3);
  c.save();
  c.clip(new Path2D('M-53 32L-61 -43Q-63 -58 -49 -63Q-23 -68 -10 -80Q0 -86 11 -78Q31 -65 50 -63Q61 -60 61 -43L54 32Z'));
  c.strokeStyle = 'rgba(238,200,145,.35)'; c.lineWidth = .9;
  for (let x = -220; x <= 210; x += 20) {
    c.beginPath(); c.moveTo(x, -88); c.lineTo(x + 104, 42); c.moveTo(x, -88); c.lineTo(x - 104, 42); c.stroke();
  }
  c.restore();
  for (let y = -55; y < 22; y += 25) {
    for (let x = -40 + (y === -30 || y === 20 ? 8 : 0); x < 50; x += 20) {
      ellipse(c, x, y, 1.25, 1.1, pale);
    }
  }
  shape(c, 'M-73 43Q-66 31 -49 30Q3 37 49 30Q70 29 76 45L73 52Q0 65 -72 51Z', ink, pale, 2.1);
  shape(c, 'M-79 45Q-84 24 -93 23Q-103 24 -98 31Q-94 37 -88 32Q-80 37 -79 58M81 44Q86 24 94 23Q104 24 99 31Q95 36 89 32Q83 40 81 57', null, gold, 5);
  shape(c, 'M-70 56L-76 86L-82 87M62 58L74 87L80 87', null, gold, 4);
  c.restore();

  // Sculpted front of the box. The curved railing crosses the foreground like a theatre balcony.
  shape(c, 'M-2 307Q378 362 758 307L758 429H-2Z', dark, gold, 3);
  for (const y of [313, 319, 329, 380, 390, 396, 408]) {
    c.beginPath(); c.moveTo(-2, y); c.quadraticCurveTo(378, y + 56, 758, y); c.strokeStyle = y === 380 ? pale : gold; c.lineWidth = y === 319 || y === 390 ? 3 : 1.1; c.stroke();
  }
  for (let i = 0; i < 24; i++) {
    const x = 8 + i * 32;
    const y = 339 + 100 * (x / 756) * (1 - x / 756);
    c.save(); c.translate(x, y);
    shape(c, 'M0 13Q-8 6 -7 -1Q0 0 0 8Q0 0 7 -1Q8 6 0 13M0 17V22', null, gold, 1.6);
    c.restore();
  }
  ellipse(c, 378, 374, 44, 25, ink, pale, 2.5);
  ellipse(c, 378, 374, 38, 20, null, gold, 1);
  label(c, 'V', 378, 386, 'italic 36px '+latin, pale);

  // Plate registration and inner border.
  c.strokeStyle = gold; c.lineWidth = 1.3; c.strokeRect(6.5, 6.5, 743, 412);
  c.restore();
}

// Seven small devices printed into the counterfoil.
const devices = {
  mask: 'M-21 -21Q3 -29 22 -18L17 6Q13 22 -1 26Q-16 20 -21 5Z M-14 -5Q-8 -12 -3 -5Q-7 -2 -14 -5 M3 -5Q11 -11 16 -5Q10 -3 3 -5 M-5 13Q0 15 5 12',
  ring: 'M0 -13A17 17 0 1 0 .1 -13M-7 -21L0 -27L7 -21L0 -14Z',
  box: 'M-20 11Q0 19 20 11L19 20Q0 27 -19 20Z M-13 9L-12 -11Q-12 -18 0 -21Q12 -18 12 -11L13 9Q0 12 -13 9 M-16 1L-21 -1M16 1L21 -1',
  bride: 'M-24 8Q-17 2 -10 8T4 8T18 8T32 8 M-27 18Q-20 12 -13 18T1 18T15 18T29 18 M-1 0Q-15 -8 -8 -13Q-4 -12 -1 -7Q2 -21 8 -21Q13 -10 -1 0Z',
  ruin: 'M-23 20H22M-17 16V2H-8V-9H3V-19H12V-25M18 12L11 4L17 -2L13 -9',
  truth: 'M-19 -15Q-9 -20 0 -13Q10 -19 20 -13V17Q10 12 0 19Q-10 12 -19 16Z M0 -13V19M7 -5L14 -7M7 2L14 0M-14 -7L-7 -5M-14 0L-7 2',
  ghost: 'M-15 14V-15L14 -22V8 M-15 -10L14 -17 M-15 12Q-28 8 -26 18Q-23 25 -15 18Z M14 7Q2 2 2 12Q6 19 14 12Z',
};

export function renderTicket(canvas, id, ending) {
  const key = ids.indexOf(id) === -1 ? 'box' : id;
  const edition = editions[key], index = ids.indexOf(key) + 1;
  const number = ending.num;
  canvas.width = 900; canvas.height = 1200;
  const c = canvas.getContext('2d');
  const stock = c.createLinearGradient(0, 0, 890, 1200);
  stock.addColorStop(0, '#f3e6ca'); stock.addColorStop(.5, '#ead6ae'); stock.addColorStop(1, '#e2c99d');
  c.fillStyle = edition.shade; c.fillRect(0, 0, 900, 1200);
  // Stock with real die-cut indents where the counterfoil tears off.
  c.save();
  const cut = new Path2D('M31 24H869V953A20 20 0 0 0 869 993V1175H31V993A20 20 0 0 0 31 953Z');
  c.clip(cut);
  c.fillStyle = stock; c.fillRect(30, 24, 840, 1152);
  c.fillStyle = 'rgba(161,114,65,.1)'; c.fillRect(30, 974, 840, 202);
  paperGrain(c, 900, 1200);
  c.lineJoin = 'round'; c.lineCap = 'round';
  c.strokeStyle = edition.ink; c.lineWidth = 1.5; c.strokeRect(47, 40, 806, 1118);
  c.strokeStyle = '#a4865c'; c.lineWidth = .9; c.strokeRect(52, 45, 796, 1108);

  label(c, 'P A R I S', 76, 90, '19px '+caps, black, 'left');
  label(c, '歌剧魅影开放世界', 450, 91, '500 24px '+chinese, black);
  label(c, 'L O G E   N º  5', 824, 90, '17px '+caps, black, 'right');
  shape(c, 'M72 113H828M72 117H828', null, edition.ink, 1);
  label(c, 'The Phantom of the Opera', 450, 177, 'italic 64px '+latin, edition.ink, 'center', 726);
  drawBox(c, edition);
  c.strokeStyle = edition.ink; c.lineWidth = 1.2; c.strokeRect(68, 207, 764, 433);

  label(c, '结 局 藏 票   ·   '+number, 450, 701, '500 23px '+chinese, edition.ink);
  label(c, ending.title.zh, 450, 807, '600 86px '+chinese, black, 'center', 685);
  label(c, ending.title.en, 450, 851, 'italic 33px '+latin, edition.ink, 'center', 700);
  shape(c, 'M315 881H435M465 881H585M450 876L455 881L450 886L445 881Z', null, '#9a7852', 1.3);
  label(c, ticketLine(key), 450, 929, '26px '+chinese, black, 'center', 730);

  c.setLineDash([6, 7]); shape(c, 'M32 973H868', null, edition.ink, 1.8); c.setLineDash([]);
  c.save(); c.translate(128, 1067); c.rotate(-.10);
  ellipse(c, 0, 0, 44, 44, null, edition.ink, 2.6);
  ellipse(c, 0, 0, 38, 38, null, edition.ink, .9);
  shape(c, devices[key], null, edition.ink, 2.5);
  c.restore();
  label(c, '散 场 留 念', 201, 1052, '500 26px '+chinese, black, 'left');
  label(c, 'Souvenir de l’Opéra', 200, 1100, 'italic 37px '+latin, edition.ink, 'left');
  shape(c, 'M570 1019V1123', null, '#ab8d60', 1);
  label(c, '票 根 编 号', 699, 1049, '19px '+chinese, black);
  label(c, '0'+index+' / 07', 699, 1102, '38px '+caps, edition.ink);
  c.restore();
  return canvas;
}
