// Collects every phrase the app speaks into tools/phrases.json.   Run: node tools/phrases.js
// key = what app.js passes to say(); text = what the voice reads; voice = which cast member says it.
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'data.js'), 'utf8');
const D = new Function(src + '; return { ANIMALS, SKY_ITEMS, PLANETS, COLOR_ITEMS, SHAPE_ITEMS, WORD_SETS, LETTERS, COUNT_THINGS, INSTRUMENTS, PHONICS, phonicsLine, SONG, FEELINGS, FAITH_ABC, PRAYERS, STORIES, LINES, PRAISE, NUM_WORDS, BIG_SMALL };')();

const LET = ['ay', 'bee', 'see', 'dee', 'ee', 'eff', 'gee', 'aitch', 'eye', 'jay', 'kay', 'ell', 'em', 'en', 'oh', 'pee', 'cue', 'are',
  'ess', 'tee', 'you', 'vee', 'double you', 'ex', 'why', 'zee'];

const out = new Map();
const add = (key, voice = 'pip', text = key) => { if (!out.has(key)) out.set(key, { voice, text }); };

for (let n = 1; n <= 10; n++) add(String(n), 'pip', D.NUM_WORDS[n]);
LET.forEach((w, i) => add(String.fromCharCode(65 + i), 'ellie', w));
D.PRAISE.forEach(p => add(p));
const HOST_LINE = { pip: 'pip', ellie: 'ellie', leo: 'leo', dovey: 'dovey', hoot: 'hoot', hettie: 'hettie', dusty: 'dusty',
  snuggle: 'hettie', goodbye: 'hettie', breathe: 'dovey', in: 'dovey', out: 'dovey', pray: 'dovey', lightAdded: 'dovey',
  planetsOrder: 'hoot', matchTwo: 'ellie', letterGames: 'ellie', traceHow: 'ellie', puzzleHow: 'dusty', matchLetters: 'ellie', sunFirst: 'hoot', skyFact: 'hoot', shapes: 'dusty', music: 'leo', songTime: 'leo', phonics: 'ellie', phonicsEnd: 'ellie', bigger: 'leo', smaller: 'leo', noah: 'ellie' };
Object.entries(D.LINES).forEach(([k, v]) => add(v, HOST_LINE[k] || 'pip'));

// Animals (Pip meets, Ellie plays)
D.ANIMALS.forEach(a => {
  add(a.w); add(`The ${a.w} says ${a.say}!`); add(`Who says ${a.say}?`, 'ellie'); add(`Yes! The ${a.w}!`, 'ellie');
});
// Sky and planets (Professor Hoot)
[...D.SKY_ITEMS, ...D.PLANETS].forEach(p => {
  add(p.w, 'hoot'); add(p.f, 'hoot'); add(`Where is the ${p.w}?`, 'hoot'); add(`Find ${p.w}!`, 'hoot'); add(`Yes! That's ${p.w}!`, 'hoot');
});
D.PLANETS.forEach(p => add(`Find the ${p.c} planet!`, 'hoot'));
// Colours (Pip)
D.COLOR_ITEMS.forEach(c => { add(c.w); add(`Find ${c.w}!`); add(`Yes! ${c.w}!`); });
// Shapes (Dusty)
D.SHAPE_ITEMS.forEach(s => { add(s.w, 'dusty'); add(`Where does the ${s.w} go?`, 'dusty'); add(`Yes! The ${s.w}!`, 'dusty'); });
// Words
D.WORD_SETS.forEach(set => set.items.forEach(i => { add(i.w); add(`Where is the ${i.w}?`, 'ellie'); add(`Yes! ${i.w}!`, 'ellie'); if (i.f) add(i.f); }));
// Letters (Ellie)
[...D.LETTERS, ...D.FAITH_ABC].forEach(i => add(i.w, 'ellie'));
// Letter games (Ellie; Leo hosts the balloons, Dusty the puzzle). The letter name is spelled out so the voice says "ay", not "a".
LET.forEach((w, i) => {
  const L = String.fromCharCode(65 + i), item = D.LETTERS[i].w;
  add(`Let's trace ${L}!`, 'ellie', `Let's trace ${w}!`); add(`You wrote ${L}!`, 'ellie', `You wrote ${w}!`);
  add(`Pop the balloons with ${L}!`, 'leo', `Pop the balloons with ${w}!`);
  add(`Let's build ${L}!`, 'dusty', `Let's build ${w}!`); add(`You built ${L}!`, 'dusty', `You built ${w}!`);
  add(`Find the letter ${L}!`, 'ellie', `Find the letter ${w}!`); add(`Yes! ${L} is for ${item}!`, 'ellie', `Yes! ${w} is for ${item}!`);
  add(`big ${L}`, 'ellie', `big ${w}`); add(`little ${L}`, 'ellie', `little ${w}`);
});
// Counting (Pip)
D.COUNT_THINGS.forEach(t => {
  add(`How many ${t.w}?`);
  for (let n = 1; n <= 5; n++) add(`You found ${D.NUM_WORDS[n]} ${t.w}! Yay!`);
});
for (let n = 1; n <= 10; n++) add(`${n} ${n === 1 ? 'animal' : 'animals'}!`, 'ellie', `${D.NUM_WORDS[n]} ${n === 1 ? 'animal' : 'animals'}!`);
// Big and small (Leo)
D.BIG_SMALL.forEach(b => { add(`Yes! The big ${b.replace('-', ' ')}!`, 'leo'); add(`Yes! The small ${b.replace('-', ' ')}!`, 'leo'); });
// Music (Leo)
D.INSTRUMENTS.forEach(i => { add(i.w, 'leo'); add(i.line, 'leo'); });
// Phonics song (Ellie): the letter NAME is spelled out for the voice, the letter SOUND is said as written.
LET.forEach((w, i) => {
  const L = String.fromCharCode(65 + i), line = D.phonicsLine(i);
  add(line, 'ellie', line.replace(L + ' says', w + ' says')); add(`${L} says ${D.PHONICS[i].s}!`, 'ellie', `${w} says ${D.PHONICS[i].s}!`);
});
D.SONG.lines.forEach(l => add(l, 'leo'));
// Feelings (Dovey)
D.FEELINGS.forEach(f => { add(f.w, 'dovey'); add(f.f, 'dovey'); add(`Who feels ${f.w}?`, 'dovey'); });
// Prayers and stories
D.PRAYERS.forEach(p => add(p.text, p.id === 'bedtime' ? 'hettie' : 'dovey'));
D.STORIES.forEach(s => s.pages.forEach(p => add(p.t, 'hoot')));

const list = [...out].map(([key, v]) => ({ key, ...v }));
fs.writeFileSync(path.join(__dirname, 'phrases.json'), JSON.stringify(list, null, 1));
const by = list.reduce((m, p) => (m[p.voice] = (m[p.voice] || 0) + 1, m), {});
console.log(list.length + ' phrases', JSON.stringify(by));
