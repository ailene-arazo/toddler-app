// Collects every phrase the app speaks into tools/phrases.json.   Run: node tools/phrases.js
// key = what app.js passes to say(); text = what the voice actually reads out.
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'data.js'), 'utf8');
const D = new Function(src + '; return { LETTERS, FAITH_ABC, CATS, PRAYERS, STORIES, COUNT_THINGS, NUM_WORDS, LINES, PRAISE };')();

const NUM = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const LET = ['ay', 'bee', 'see', 'dee', 'ee', 'eff', 'gee', 'aitch', 'eye', 'jay', 'kay', 'ell', 'em', 'en', 'oh', 'pee', 'cue', 'are',
  'ess', 'tee', 'you', 'vee', 'double you', 'ex', 'why', 'zee'];

const out = new Map();
const add = (key, text = key) => { if (!out.has(key)) out.set(key, text); };

NUM.forEach((w, i) => add(String(i + 1), w));
LET.forEach((w, i) => add(String.fromCharCode(65 + i), w));
[...D.PRAISE, ...Object.values(D.LINES)].forEach(p => add(p));
D.COUNT_THINGS.forEach(t => {
  add(`How many ${t.w}?`);
  for (let n = 1; n <= 5; n++) add(`You found ${D.NUM_WORDS[n]} ${t.w}! Yay!`);
});
[...D.LETTERS, ...D.FAITH_ABC].forEach(i => add(i.w));
D.CATS.forEach(c => c.items.forEach(i => {
  add(i.w);
  if (i.e) { add(`Where is the ${i.w}?`); add(`Yes! ${i.w}!`); }
}));
D.PRAYERS.forEach(p => add(p.text));
D.STORIES.forEach(s => s.pages.forEach(p => add(p.t)));
for (let n = 1; n <= 10; n++) add(`${n} ${n === 1 ? 'animal' : 'animals'}!`, `${NUM[n - 1]} ${n === 1 ? 'animal' : 'animals'}!`);

const list = [...out].map(([key, text]) => ({ key, text }));
fs.writeFileSync(path.join(__dirname, 'phrases.json'), JSON.stringify(list, null, 1));
console.log(list.length + ' phrases');
