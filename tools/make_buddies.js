// Redraws the Little Lights cast in the "Backyard Buddies" style (story-guide/visual-direction-prompt.md):
// chibi toddlers, big round head, small bean body, stubby limbs, no outlines, flat pastel fills with one
// darker shade for limbs, dot eyes with a white highlight, pink blush. Sadness = droopy ears, never tears.
// Run: node tools/make_buddies.js   ->  brand/kit/buddies/<name>[-<feeling>].svg  (same names as brand/kit/cast)
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', 'brand', 'kit', 'buddies');
fs.mkdirSync(OUT, { recursive: true });

const INK = '#2b2222', MOUTH = '#8b3a2b', TONGUE = '#f27ba5';
const HC = -142;                       // head centre (feet are at 0,0)
const e = (cx, cy, rx, ry, fill, extra = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
const c = (cx, cy, r, fill, extra = '') => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${extra}/>`;
const rot = (a, x, y) => `transform="rotate(${a} ${x} ${y})"`;
const line = (d, col, w = 3.5) => `<path d="${d}" stroke="${col}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;

// feeling -> face + pose
const FEEL = {
  '':      { eyes: 'dot',   mouth: 'smile', arms: 'down' },
  giggle:  { eyes: 'happy', mouth: 'laugh', arms: 'up' },
  sleepy:  { eyes: 'shut',  mouth: 'o',     arms: 'down', droop: 1, zz: 1 },
  sad:     { eyes: 'dot',   mouth: 'frown', arms: 'down', droop: 1, brows: 'sad' },
  scared:  { eyes: 'wide',  mouth: 'o',     arms: 'pray', droop: 1, brows: 'sad' },
  pray:    { eyes: 'shut',  mouth: 'line',  arms: 'pray' },
  brave:   { eyes: 'dot',   mouth: 'grin',  arms: 'up', brows: 'brave' },
  calm:    { eyes: 'shut',  mouth: 'line',  arms: 'down' },
  wonder:  { eyes: 'wide',  mouth: 'o',     arms: 'down' },
};

function eyes(kind, y, dx = 21) {
  return [-dx, dx].map(x => {
    if (kind === 'happy') return line(`M${x - 8} ${y + 3} Q${x} ${y - 9} ${x + 8} ${y + 3}`, INK, 4);
    if (kind === 'shut') return line(`M${x - 8} ${y - 1} Q${x} ${y + 8} ${x + 8} ${y - 1}`, INK, 4);
    const r = kind === 'wide' ? 7.5 : 6;
    return c(x, y, r, INK) + c(x + 2, y - 2.5, r / 3, '#fff');
  }).join('');
}
function brows(kind, y, dx = 21) {
  if (!kind) return '';
  return [-1, 1].map(s => kind === 'sad'
    ? line(`M${s * (dx - 8)} ${y - 14} L${s * (dx + 6)} ${y - 10}`, INK, 3.2)
    : line(`M${s * (dx - 8)} ${y - 10} L${s * (dx + 6)} ${y - 15}`, INK, 3.2)).join('');
}
function mouth(kind, y) {
  switch (kind) {
    case 'smile': return `<path d="M-13 ${y} Q0 ${y + 23} 13 ${y} Z" fill="${MOUTH}"/>` + e(0, y + 11, 6, 4, TONGUE);
    case 'laugh': return `<path d="M-17 ${y - 2} Q0 ${y + 30} 17 ${y - 2} Z" fill="${MOUTH}"/>` + e(0, y + 14, 8, 5, TONGUE);
    case 'grin': return `<path d="M-16 ${y} Q0 ${y + 18} 16 ${y} Z" fill="${MOUTH}"/><path d="M-12 ${y + 1} H12 V${y + 4} H-12 Z" fill="#fff"/>`;
    case 'o': return e(0, y + 6, 5.5, 6.5, MOUTH);
    case 'line': return line(`M-9 ${y + 2} Q0 ${y + 10} 9 ${y + 2}`, MOUTH);
    case 'frown': return line(`M-9 ${y + 9} Q0 ${y + 1} 9 ${y + 9}`, MOUTH);
  }
}
// Birds: the beak shows the feeling (open = happy / surprised, closed = calm).
function beak(kind, y, col, inner = MOUTH) {
  const open = ['smile', 'laugh', 'grin', 'o'].includes(kind), big = kind === 'laugh' ? 4 : 0;
  if (!open) return `<path d="M-9 ${y} Q0 ${y - 4} 9 ${y} L0 ${y + 11} Z" fill="${col}" stroke="${col}" stroke-width="3" stroke-linejoin="round"/>` + (kind === 'frown' ? line(`M-7 ${y + 20} Q0 ${y + 15} 7 ${y + 20}`, MOUTH, 3) : '');
  return `<path d="M-9 ${y} Q0 ${y - 4} 9 ${y} L0 ${y + 7} Z" fill="${col}" stroke="${col}" stroke-width="3" stroke-linejoin="round"/>` +
    e(0, y + 9 + big / 2, 6 + big, 4 + big, inner) +
    `<path d="M-7 ${y + 12 + big} Q0 ${y + 18 + big} 7 ${y + 12 + big} Z" fill="${col}" stroke="${col}" stroke-width="3" stroke-linejoin="round"/>`;
}
// Stubby arms (or wings). Origin of each arm is the shoulder.
function arms(pose, col, { rx = 11, ry = 25, sx = 33, sy = -86 } = {}) {
  if (pose === 'up') return e(-sx - 21, sy - 14, rx, ry, col, rot(-55, -sx - 21, sy - 14)) + e(sx + 21, sy - 14, rx, ry, col, rot(55, sx + 21, sy - 14));
  if (pose === 'pray') return e(-16, -74, rx - 1, 21, col, rot(-58, -16, -74)) + e(16, -74, rx - 1, 21, col, rot(58, 16, -74)) + e(0, -64, 9, 11, col);
  return e(-sx - 6, sy + 24, rx, ry, col, rot(20, -sx - 6, sy + 24)) + e(sx + 6, sy + 24, rx, ry, col, rot(-20, sx + 6, sy + 24));
}
const legs = (col, foot) => `<rect x="-27" y="-42" width="21" height="44" rx="10" fill="${col}"/><rect x="6" y="-42" width="21" height="44" rx="10" fill="${col}"/>` +
  (foot ? `<rect x="-30" y="-14" width="26" height="16" rx="7" fill="${foot}"/><rect x="4" y="-14" width="26" height="16" rx="7" fill="${foot}"/>` : '');
const birdFeet = col => `<rect x="-20" y="-26" width="11" height="26" rx="5" fill="${col}"/><rect x="9" y="-26" width="11" height="26" rx="5" fill="${col}"/>` +
  e(-16, -2, 15, 6, col) + e(16, -2, 15, 6, col);
const blush = (col = '#f48fb1', o = .55, dx = 40, y = HC + 14) => e(-dx, y, 11, 6.5, col, `opacity="${o}"`) + e(dx, y, 11, 6.5, col, `opacity="${o}"`);
const zz = f => f.zz ? line('M62 -228 h14 l-14 16 h14', '#8c7cc6', 4) + line('M86 -252 h10 l-10 12 h10', '#8c7cc6', 3.5) : '';
const shadow = (rx = 54) => e(0, 0, rx, 9, '#2b5a40', 'opacity=".13"');

// ---------- the cast ----------
const SPECIES = {
  // Pip the lamb: cream wool, peachy face, blue scarf (the host).
  pip(f) {
    const wool = '#fffaf2', woolS = '#efe3cf', face = '#fbe1c9', ear = '#d9a48a', leg = '#8b6a58';
    const eA = f.droop ? 50 : 18;
    const puffs = (cx, cy, r, n, pr, col) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return c((cx + Math.cos(a) * r).toFixed(1), (cy + Math.sin(a) * r * .86).toFixed(1), pr, col); }).join('');
    return shadow() + legs(leg) +
      puffs(0, -64, 30, 9, 14, woolS) + e(0, -64, 34, 34, woolS) + puffs(0, -66, 26, 9, 13, wool) + e(0, -66, 31, 31, wool) +
      arms(f.arms, woolS) +
      e(-62, HC - 4, 24, 11, ear, rot(-eA, -62, HC - 4)) + e(62, HC - 4, 24, 11, ear, rot(eA, 62, HC - 4)) +
      e(-62, HC - 4, 13, 5, '#f7b6c8', rot(-eA, -62, HC - 4)) + e(62, HC - 4, 13, 5, '#f7b6c8', rot(eA, 62, HC - 4)) +
      puffs(0, HC - 22, 46, 11, 20, wool) + e(0, HC + 6, 52, 46, face) +
      `<rect x="-40" y="-104" width="80" height="16" rx="8" fill="#7ab3e0"/><rect x="14" y="-98" width="15" height="34" rx="7" fill="#7ab3e0" ${rot(-10, 21, -98)}/>` +
      eyes(f.eyes, HC - 2) + brows(f.brows, HC - 2) + blush('#f48fb1', .5, 34, HC + 16) + e(0, HC + 8, 6, 4, '#c7867a') + mouth(f.mouth, HC + 15) + zz(f);
  },
  // Ellie the elephant: sky blue with big soft ears and a little flower.
  ellie(f) {
    const b = '#7ab3e0', bS = '#6aa3d4', ear = '#a3cdf0', dy = f.droop ? 16 : 0;
    return shadow() + legs(bS) + e(0, -66, 35, 38, b) + arms(f.arms, bS) +
      e(-64, HC + 4 + dy, 38, f.droop ? 40 : 46, ear, rot(f.droop ? 18 : 0, -64, HC + 4 + dy)) + e(64, HC + 4 + dy, 38, f.droop ? 40 : 46, ear, rot(f.droop ? -18 : 0, 64, HC + 4 + dy)) +
      e(-64, HC + 6 + dy, 22, 28, '#f7c3d4', `opacity=".55" ${rot(f.droop ? 18 : 0, -64, HC + 6 + dy)}`) + e(64, HC + 6 + dy, 22, 28, '#f7c3d4', `opacity=".55" ${rot(f.droop ? -18 : 0, 64, HC + 6 + dy)}`) +
      e(0, HC, 58, 52, '#86bce6') +
      eyes(f.eyes, HC - 12, 23) + brows(f.brows, HC - 12, 23) + blush('#f48fb1', .55, 38, HC + 8) +
      `<rect x="-12" y="${HC - 4}" width="24" height="40" rx="12" fill="#97c7ec"/>` + e(0, HC + 34, 13, 7, '#97c7ec') +
      mouth(f.mouth, HC + 42) +
      c(36, HC - 46, 9, '#ffc94a') + [0, 72, 144, 216, 288].map(a => c((36 + Math.cos(a * Math.PI / 180) * 11).toFixed(1), (HC - 46 + Math.sin(a * Math.PI / 180) * 11).toFixed(1), 6.5, '#fff6d5')).join('') + c(36, HC - 46, 5, '#ffc94a') +
      zz(f);
  },
  // Leo the lion: cream with a fluffy scalloped orange mane, warm smile.
  leo(f) {
    const b = '#fdd8a8', bS = '#f6c98e', mane = '#f58a4f';
    const scallops = Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2; return c((Math.cos(a) * 66).toFixed(1), (HC + Math.sin(a) * 62).toFixed(1), 24, mane); }).join('');
    return shadow(58) + `<path d="M28 -40 Q86 -40 80 -96" stroke="${bS}" stroke-width="9" fill="none" stroke-linecap="round"/>` + c(80, -100, 12, mane) +
      legs(bS) + e(0, -64, 36, 40, b) + arms(f.arms, bS) +
      e(0, HC, 68, 62, mane) + scallops +
      c(-38, HC - 44, 14, bS) + c(38, HC - 44, 14, bS) + c(-38, HC - 44, 7, '#f7b6a0') + c(38, HC - 44, 7, '#f7b6a0') +
      c(0, HC + 2, 54, '#fdd2a0') +
      eyes(f.eyes, HC - 10, 19) + brows(f.brows, HC - 10, 19) + blush('#f48f6b', .45, 36, HC + 12) +
      e(0, HC + 16, 24, 15, '#fff0d8') + `<path d="M-8 ${HC + 5} L8 ${HC + 5} L0 ${HC + 14} Z" fill="#8b4a1f" stroke="#8b4a1f" stroke-width="4" stroke-linejoin="round"/>` +
      mouth(f.mouth, HC + 21) + zz(f);
  },
  // Professor Hoot the owl: sage green, cream face, round glasses, ear tufts.
  hoot(f) {
    const b = '#7fc3a3', bS = '#66ad8b', a = f.droop ? 30 : 0;
    return shadow() + birdFeet('#f5a04a') + e(0, -62, 40, 42, b) + e(0, -58, 26, 30, '#fdf1dc') + arms(f.arms, bS, { rx: 14, ry: 30, sx: 36 }) +
      `<path d="M-52 ${HC - 30} L-58 ${HC - 74} L-22 ${HC - 46} Z" fill="${bS}" stroke="${bS}" stroke-width="10" stroke-linejoin="round" ${rot(-a, -40, HC - 40)}/>` +
      `<path d="M52 ${HC - 30} L58 ${HC - 74} L22 ${HC - 46} Z" fill="${bS}" stroke="${bS}" stroke-width="10" stroke-linejoin="round" ${rot(a, 40, HC - 40)}/>` +
      e(0, HC, 64, 55, b) + e(-24, HC - 2, 30, 30, '#fdf1dc') + e(24, HC - 2, 30, 30, '#fdf1dc') +
      eyes(f.eyes, HC - 4, 24) + brows(f.brows, HC - 8, 24) +
      c(-24, HC - 4, 17, 'none', 'stroke="#e0743a" stroke-width="3.5"') + c(24, HC - 4, 17, 'none', 'stroke="#e0743a" stroke-width="3.5"') + line(`M-7 ${HC - 6} Q0 ${HC - 10} 7 ${HC - 6}`, '#e0743a', 3.5) +
      blush('#f48fb1', .5, 46, HC + 20) + beak(f.mouth, HC + 14, '#f5a04a') + zz(f);
  },
  // Dusty the donkey: soft lilac-grey, long ears, cream muzzle, coral blanket.
  dusty(f) {
    const b = '#aeb0cf', bS = '#9497b8';
    const ear = (s) => f.droop
      ? e(s * 56, HC - 40, 14, 40, b, rot(s * 62, s * 56, HC - 40)) + e(s * 56, HC - 40, 6, 28, '#f7b6c8', rot(s * 62, s * 56, HC - 40))
      : e(s * 28, HC - 78, 15, 44, b, rot(s * 12, s * 28, HC - 78)) + e(s * 28, HC - 76, 7, 31, '#f7b6c8', rot(s * 12, s * 28, HC - 76));
    return shadow() + legs(bS, '#6f6a86') + e(0, -66, 35, 38, b) + `<rect x="-35" y="-76" width="70" height="20" rx="8" fill="#f58a4f"/><rect x="-35" y="-71" width="70" height="5" fill="#ffc94a"/>` +
      arms(f.arms, bS) + ear(-1) + ear(1) + e(0, HC, 60, 54, b) +
      c(-10, HC - 50, 12, '#5d5a78') + c(4, HC - 54, 13, '#5d5a78') + c(16, HC - 48, 10, '#5d5a78') +
      e(0, HC + 26, 38, 26, '#eeeaf4') +
      eyes(f.eyes, HC - 12, 22) + brows(f.brows, HC - 12, 22) + blush('#f48fb1', .5, 44, HC + 6) +
      e(-11, HC + 16, 4, 3, '#8f87a8') + e(11, HC + 16, 4, 3, '#8f87a8') + mouth(f.mouth, HC + 26) + zz(f);
  },
  // Dovey the dove: lavender, crest, olive branch. Wings for arms.
  dovey(f) {
    const b = '#c8b6ef', bS = '#b39fe6';
    return shadow(46) + birdFeet('#f5a04a') + e(0, -62, 38, 40, b) + e(0, -58, 24, 26, '#efe8fd') +
      (f.arms === 'pray' ? '' : `<path d="M44 -100 Q78 -92 92 -60" stroke="#6fae5a" stroke-width="4" fill="none" stroke-linecap="round"/>` + e(64, -100, 9, 5, '#8bc96f', rot(-20, 64, -100)) + e(80, -86, 9, 5, '#8bc96f', rot(30, 80, -86)) + e(88, -70, 8, 5, '#8bc96f', rot(60, 88, -70))) +
      arms(f.arms, bS, { rx: 15, ry: 32, sx: 34 }) +
      c(-10, HC - 52, 10, bS) + c(2, HC - 58, 11, bS) + c(13, HC - 51, 9, bS) +
      e(0, HC, 60, 52, b) +
      eyes(f.eyes, HC - 8, 22) + brows(f.brows, HC - 8, 22) + blush('#f48fb1', .55, 38, HC + 12) + beak(f.mouth, HC + 6, '#ffc94a') + zz(f);
  },
  // Mama Hettie the hen: warm coral, pink comb, cream heart on her tummy.
  hettie(f) {
    const b = '#ff9f80', bS = '#f2866a';
    return shadow(58) + birdFeet('#f5a04a') + e(0, -64, 44, 44, b) + e(0, -58, 28, 28, '#fff3e0') +
      `<path d="M0 -50 C-14 -62 -14 -76 0 -70 C14 -76 14 -62 0 -50 Z" fill="#f7a1bd"/>` +
      `<path d="M30 -70 Q72 -86 74 -54 Q60 -62 40 -50 Z" fill="${bS}"/>` +
      arms(f.arms, bS, { rx: 15, ry: 30, sx: 38 }) +
      c(-16, HC - 52, 13, '#f27ba5') + c(0, HC - 60, 15, '#f27ba5') + c(16, HC - 52, 13, '#f27ba5') +
      e(0, HC, 62, 54, b) +
      eyes(f.eyes, HC - 10, 22) + brows(f.brows, HC - 10, 22) + blush('#f27ba5', .45, 40, HC + 10) +
      beak(f.mouth, HC + 4, '#ffc94a') + e(0, HC + 30, 6, 9, '#f27ba5', 'opacity=".9"') + zz(f);
  },
  // The chicks: little round sunshine-yellow babies.
  chick(f) {
    const b = '#ffd75e', bS = '#ffc94a';
    return `<g transform="scale(.82)">` + shadow(44) + birdFeet('#f5a04a') + e(0, -60, 36, 38, b) + arms(f.arms, bS, { rx: 12, ry: 24, sx: 30 }) +
      `<path d="M-4 ${HC - 50} Q-12 ${HC - 76} 4 ${HC - 72} Q0 ${HC - 62} 8 ${HC - 54}" fill="${bS}"/>` +
      e(0, HC, 60, 54, b) + eyes(f.eyes, HC - 6, 22) + brows(f.brows, HC - 6, 22) + blush('#f48fb1', .55, 38, HC + 12) + beak(f.mouth, HC + 6, '#f5a04a') + zz(f) + '</g>';
  },
};

let n = 0;
for (const [name, draw] of Object.entries(SPECIES)) for (const [feel, f] of Object.entries(FEEL)) {
  const file = name + (feel ? '-' + feel : '') + '.svg';
  fs.writeFileSync(path.join(OUT, file), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-125 -272 250 282">${draw(f)}</svg>`);
  n++;
}
console.log(`wrote ${n} characters to brand/kit/buddies/`);
