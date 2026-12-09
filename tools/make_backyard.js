// Draws the "Backyard Buddies" world backgrounds (story-guide/visual-direction-prompt.md):
// flat pastel shapes, no outlines, soft round shadows, and the light tells the time of day.
// Run: node tools/make_backyard.js   ->  brand/kit/world/backyard.svg + yard-*.svg
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', 'brand', 'kit', 'world');

const cloud = (x, y, s, c = '#fff', o = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}" opacity="${o}"><ellipse rx="70" ry="22"/><ellipse cx="-28" cy="-16" rx="34" ry="24"/><ellipse cx="22" cy="-22" rx="42" ry="30"/></g>`;
const grad = (id, stops) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const pickets = (id, c) => `<pattern id="${id}" width="44" height="90" patternUnits="userSpaceOnUse"><path d="M8 90 V14 L18 4 L28 14 V90 Z" fill="${c}"/></pattern>`;
const fence = (x, y, w, c, id) => `<rect x="${x}" y="${y + 35}" width="${w}" height="10" rx="3" fill="${c}"/><rect x="${x}" y="${y}" width="${w}" height="90" fill="url(#${id})"/>`;
const tree = (x, y, s, [a, b, c]) => `<g transform="translate(${x} ${y}) scale(${s})">
  <ellipse cx="0" cy="0" rx="120" ry="16" fill="#2b5a40" opacity=".12"/>
  <rect x="-17" y="-250" width="34" height="252" rx="12" fill="#a97b52"/>
  <circle cx="0" cy="-280" r="120" fill="${a}"/><circle cx="-75" cy="-230" r="80" fill="${a}"/>
  <circle cx="85" cy="-240" r="85" fill="${b}"/><circle cx="15" cy="-340" r="80" fill="${c}"/></g>`;
const flowers = pts => pts.map(([x, y, p, m]) => `<circle cx="${x}" cy="${y}" r="8" fill="${p}"/><circle cx="${x}" cy="${y}" r="3.5" fill="${m}"/>`).join('');
const tufts = (pts, c) => `<g fill="${c}">${pts.map(([x, y]) => `<path d="M${x} ${y} l6 -18 l6 18 z"/>`).join('')}</g>`;
const rainbow = (cx, cy, r0, o) => `<g fill="none" stroke-width="26" opacity="${o}">${['#f7a1a1', '#ffd08a', '#fff0a0', '#b6e3a0', '#a9d4f5', '#c8b6ef']
  .map((c, i) => `<circle cx="${cx}" cy="${cy}" r="${r0 - i * 26}" stroke="${c}"/>`).join('')}</g>`;
// The family's raised house on stilts with a terracotta roof (origin = left foot of the stilts).
const house = (x, y, s, { wall = '#f8e6c8', roof = '#e98a6b', win = '#bfe6f2', door = '#7fb8d9', glow = false } = {}) => `<g transform="translate(${x} ${y}) scale(${s})">
  <ellipse cx="200" cy="0" rx="230" ry="16" fill="#2b5a40" opacity=".10"/>
  ${[10, 130, 250, 370].map(px => `<rect x="${px}" y="-130" width="14" height="130" fill="#c9a27a"/>`).join('')}
  <rect x="0" y="-280" width="400" height="160" rx="6" fill="${wall}"/>
  <polygon points="-20,-275 200,-390 420,-275" fill="${roof}" stroke="${roof}" stroke-width="10" stroke-linejoin="round"/>
  <rect x="40" y="-245" width="80" height="70" rx="6" fill="#fff"/><rect x="47" y="-238" width="66" height="56" rx="4" fill="${win}"/>
  <rect x="280" y="-245" width="80" height="70" rx="6" fill="#fff"/><rect x="287" y="-238" width="66" height="56" rx="4" fill="${win}"/>
  <rect x="165" y="-240" width="70" height="120" rx="6" fill="${door}"/><circle cx="222" cy="-176" r="4" fill="#ffcf3f"/>
  <rect x="0" y="-160" width="400" height="10" fill="#fff"/>
  <g fill="#fff">${[10, 40, 70, 100, 130, 260, 290, 320, 350, 380].map(px => `<rect x="${px}" y="-150" width="6" height="30"/>`).join('')}</g>
  <polygon points="165,-120 235,-120 285,0 215,0" fill="#d9b48a"/>
  ${glow ? '<circle cx="80" cy="-210" r="70" fill="#ffe29a" opacity=".18"/><circle cx="320" cy="-210" r="70" fill="#ffe29a" opacity=".18"/>' : ''}</g>`;
const chapel = (x, y, s, c = '#fffaf2', r = '#e98a6b') => `<g transform="translate(${x} ${y}) scale(${s})">
  <rect x="-40" y="-70" width="80" height="70" rx="4" fill="${c}"/><polygon points="-50,-68 0,-112 50,-68" fill="${r}" stroke="${r}" stroke-width="6" stroke-linejoin="round"/>
  <rect x="-14" y="-150" width="28" height="44" fill="${c}"/><polygon points="-18,-148 0,-170 18,-148" fill="${r}"/>
  <rect x="-2.5" y="-196" width="5" height="28" fill="#f2b84b"/><rect x="-10" y="-188" width="20" height="5" fill="#f2b84b"/>
  <rect x="-10" y="-36" width="20" height="36" rx="10" fill="#9fcbe6"/></g>`;
const stars = (n, seed, c) => {
  let s = seed; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  return Array.from({ length: n }, () => `<circle cx="${(r() * 1600).toFixed(0)}" cy="${(r() * 560).toFixed(0)}" r="${(1.5 + r() * 2.5).toFixed(1)}" fill="${c}" opacity="${(.5 + r() * .5).toFixed(2)}"/>`).join('');
};
const svg = (body, defs) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice"><defs>${defs}</defs>${body}</svg>`;

// ---------- Home: the whole backyard on a bright morning ----------
const home = svg(`
<rect width="1600" height="1000" fill="url(#sky)"/>
<circle cx="1330" cy="170" r="150" fill="#fff" opacity=".35"/><circle cx="1330" cy="170" r="88" fill="#ffe59a"/>
${rainbow(800, 780, 560, .36)}
${cloud(300, 170, 1.15)}${cloud(1080, 110, .9)}${cloud(760, 270, .6)}
<path d="M0 640 Q240 560 480 610 T960 600 T1440 590 T1600 600 V1000 H0 Z" fill="#c5e6a6"/>
${chapel(560, 606, .55)}
${tree(250, 744, .95, ['#5aaa63', '#64b56c', '#6dbf74'])}
${fence(0, 660, 960, '#fffaf2', 'pk')}
${house(960, 740, 1)}
<path d="M0 740 Q400 715 800 735 T1600 730 V1000 H0 Z" fill="url(#grass)"/>
<ellipse cx="800" cy="975" rx="300" ry="40" fill="#8fcb72" opacity=".55"/>
${tufts([[90, 820], [330, 930], [1080, 950], [1450, 830], [640, 960], [1500, 950], [210, 880], [1260, 880]], '#7bb862')}
${flowers([[60, 780, '#fff', '#ffcf3f'], [1540, 790, '#f7a1bd', '#fff'], [480, 800, '#fff', '#ffcf3f'], [1180, 830, '#c8b6ef', '#fff'], [150, 940, '#f7a1bd', '#fff'], [1380, 960, '#fff', '#ffcf3f']])}`,
  grad('sky', [[0, '#a9dcf5'], [.55, '#d6f0fb'], [1, '#fff3dc']]) + grad('grass', [[0, '#a6d985'], [1, '#86c46a']]) + pickets('pk', '#fffaf2'));

// ---------- Inner screens: a quiet strip of backyard so the content stays clear ----------
// sky: gradient stops; lawn/hill/fence colours; extra: sun / moon / stars.
function yard({ sky, hill, lawn, fenceC, tuft, extra = '', clouds = ['#fff', 1], flower = ['#fff', '#ffcf3f'] }) {
  return svg(`
<rect width="1600" height="1000" fill="url(#sky)"/>
${extra}
${cloud(220, 150, 1, clouds[0], clouds[1])}${cloud(1240, 230, .75, clouds[0], clouds[1])}
<path d="M0 860 Q300 800 640 840 T1280 830 T1600 840 V1000 H0 Z" fill="${hill}"/>
${fence(0, 862, 1600, fenceC, 'pk')}
<path d="M0 935 Q400 918 800 930 T1600 926 V1000 H0 Z" fill="url(#grass)"/>
${tufts([[120, 975], [520, 990], [980, 980], [1420, 985]], tuft)}
${flowers([[70, 960, ...flower], [1530, 965, ...flower], [860, 985, '#f7a1bd', '#fff']])}`,
  grad('sky', sky) + grad('grass', lawn) + pickets('pk', fenceC));
}
const files = {
  'backyard.svg': home,
  // Morning: bright and clear.
  'yard-morning.svg': yard({ sky: [[0, '#b4e1f7'], [.6, '#def3fc'], [1, '#fff8ea']], hill: '#c8e8ab', lawn: [[0, '#a6d985'], [1, '#8fcb72']], fenceC: '#fffaf2', tuft: '#7bb862',
    extra: '<circle cx="1390" cy="130" r="110" fill="#fff" opacity=".4"/><circle cx="1390" cy="130" r="62" fill="#ffe59a"/>' }),
  // Afternoon: golden.
  'yard-golden.svg': yard({ sky: [[0, '#ffd9a8'], [.55, '#ffe9c8'], [1, '#fff5e4']], hill: '#d3e3a0', lawn: [[0, '#b8dc8a'], [1, '#a3cf78']], fenceC: '#fff6e6', tuft: '#93bf68',
    extra: '<circle cx="1250" cy="640" r="260" fill="#ffe6a8" opacity=".55"/><circle cx="1250" cy="640" r="120" fill="#ffd47a" opacity=".9"/>' }),
  // Prayer time: soft sunset, lavender into peach.
  'yard-sunset.svg': yard({ sky: [[0, '#d9cbf3'], [.5, '#f7c9d6'], [1, '#ffe3c6']], hill: '#cdd9a8', lawn: [[0, '#b2d394'], [1, '#9cc681']], fenceC: '#fff3ea', tuft: '#8fb873',
    clouds: ['#fff6f2', .9], flower: ['#fff', '#f7a1bd'],
    extra: '<circle cx="800" cy="860" r="300" fill="#ffe0b0" opacity=".45"/><circle cx="800" cy="860" r="150" fill="#ffd39a" opacity=".85"/>' }),
  // Bedtime: soft lavender, never dark or scary.
  'yard-bedtime.svg': yard({ sky: [[0, '#8c7cc6'], [.6, '#b2a2de'], [1, '#d8cbef']], hill: '#a597d4', lawn: [[0, '#9a90cc'], [1, '#8a80c0']], fenceC: '#e9e1f8', tuft: '#7d73b5',
    clouds: ['#c9bdee', .7], flower: ['#f3eefc', '#ffe29a'],
    extra: stars(46, 7, '#fff6d5') + '<circle cx="1350" cy="150" r="120" fill="#fff6d5" opacity=".14"/><circle cx="1350" cy="150" r="58" fill="#fff3c4"/><circle cx="1378" cy="132" r="52" fill="#8f80c8"/>' }),
};
for (const [f, s] of Object.entries(files)) fs.writeFileSync(path.join(OUT, f), s.replace(/\n\s*/g, ''));
console.log('wrote', Object.keys(files).join(', '));
