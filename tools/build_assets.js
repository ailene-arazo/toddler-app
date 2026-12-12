// Builds assets.json (the offline cache list) and checks that nothing the app needs is missing.
// Run: node tools/build_assets.js
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const D = new Function(read('data.js') + '; return { ANIMALS, SKY_ITEMS, PLANETS, COLOR_ITEMS, SHAPE_ITEMS, WORD_SETS, LETTERS, COUNT_THINGS, BIG_SMALL, INSTRUMENTS, FAITH_ABC, NOAH, PRAYERS, STORIES, STICKERS, LINES, PRAISE, FEELINGS, SONG, NUM_WORDS };')();
const app = read('app.js') + read('play-learn.js'), css = read('style.css') + read('foxlings.css');

const files = new Set(['index.html', 'style.css', 'foxlings.css', 'data.js', 'app.js', 'manifest.webmanifest', 'play-learn.js', 'play-learn.css']);
// 3D cast (loaded on demand by buddy3d in app.js)
['chars3d/kit3d.js', 'chars3d/cast.js', 'chars3d/things.js', 'vendor/three.module.min.js'].forEach(f => files.add(f));
// My Body photos (bodyPhoto in app.js), only those that exist
D.WORD_SETS.find(s => s.id === 'body').items.forEach(x => { const f = `brand/kit/photos/body/${x.i}.jpg`; if (fs.existsSync(path.join(ROOT, f))) files.add(f); });
// fonts referenced by the stylesheet
for (const m of css.matchAll(/url\("([^"]+)"\)/g)) files.add(m[1]);
// brand logo/world used by name
['brand/kit/logo/mark.svg', 'brand/foxlings/app-icon.svg', 'brand/foxlings/icon-180.png', 'brand/foxlings/icon-192.png', 'brand/foxlings/icon-512.png', 'brand/foxlings/icon-maskable-512.png', 'brand/kit/buddies/kit.svg', 'brand/kit/buddies/kit-head.svg'].forEach(f => files.add(f));
// cast: C('name') in app.js, plus feelings faces
for (const m of app.matchAll(/C\('([a-z-]+)'\)/g)) files.add(`brand/kit/buddies/${m[1]}.svg`);
for (const m of app.matchAll(/(?:host\(|hostName: |buddy3d\()'([a-z-]+)'/g)) files.add(`brand/kit/buddies/${m[1]}.svg`);   // hosts named by string
['cat', 'dog', 'pig', 'sun', 'bee', 'moon', 'fish', 'duck', 'frog'].forEach(i => files.add(`brand/kit/items/${i}.svg`));   // Read with Hettie fallbacks
D.FEELINGS.forEach(f => files.add(`brand/kit/buddies/${f.id === 'happy' ? 'dovey' : 'dovey-' + f.id}.svg`));
// items: I('name') in app.js and every i/icon in the data
for (const m of app.matchAll(/I\('([a-z-]+)'\)/g)) files.add(`brand/kit/items/${m[1]}.svg`);
const items = new Set();
const walk = v => { if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') { if (v.i) items.add(v.i); if (v.icon) items.add(v.icon); if (v.s && Array.isArray(v.s)) v.s.forEach(x => items.add(x)); Object.values(v).forEach(walk); } };
walk([D.ANIMALS, D.SKY_ITEMS, D.PLANETS, D.COLOR_ITEMS, D.SHAPE_ITEMS, D.WORD_SETS, D.LETTERS, D.COUNT_THINGS, D.INSTRUMENTS, D.FAITH_ABC, D.PRAYERS, D.STORIES]);
[...D.BIG_SMALL, ...D.NOAH, ...D.STICKERS].forEach(x => items.add(x));
D.SHAPE_ITEMS.forEach(s => items.add(s.i + '-slot'));
items.forEach(i => files.add(`brand/kit/items/${i}.svg`));
// real sounds
[...D.ANIMALS, ...D.INSTRUMENTS].filter(a => a.s).forEach(a => files.add(`sounds/${a.s}.mp3`));   // piano has no clip: it is synthesised

const list = [...files].sort();
const missing = list.filter(f => !fs.existsSync(path.join(ROOT, f)));
fs.writeFileSync(path.join(ROOT, 'assets.json'), JSON.stringify(list, null, 1));

// every literal say('...') / LINES value / data phrase must have a voice file
const man = JSON.parse(read('audio/manifest.json'));
const lit = [...app.matchAll(/say\('([^']+)'\)/g)].map(m => m[1]);
const noVoice = [...new Set([...lit, ...Object.values(D.LINES), ...D.PRAISE, ...D.SONG.lines])].filter(k => !man[k]);
console.log(`${list.length} assets, missing files: ${JSON.stringify(missing)}, lines without voice: ${JSON.stringify(noVoice)}`);
if (missing.length || noVoice.length) process.exitCode = 1;
