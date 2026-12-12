// Pop It, Do as I do, and Read with Mama Hettie. Loaded after app.js and uses its helpers (go, screen, say, live3d …).
// Content lives in data.js (POP_ROWS, POP_LETTERS, ACTIONS, READ_WORDS). Styles: play-learn.css.

Object.assign(TOPIC_NAMES, { popcolors: 'Pop It colors', popletters: 'Pop It letters', popcount: 'Pop It counting',
  actions: 'Do as I do', read: 'Reading words', readfind: 'Finding words' });

// The 3D stage of a buddy3d()/live3d() box appears once three.js has loaded; wait for it (null without WebGL).
async function stageOf(box, ms = 6000) {
  const t0 = Date.now(), myScreen = screenNo;
  while (!box.live.stage && Date.now() - t0 < ms && myScreen === screenNo) await sleep(80);
  return myScreen === screenNo ? box.live.stage : null;
}

// ================= POP IT =================
// A pop it board in the Foxlings palette, on the same indigo panel as the other boards. Each dome pops down with a
// soft pop and flips back up. Colours are the brand hues (COLOR_ITEMS only for the colour names the voice says).
const POP_HUE = { red: '#FF407D', orange: '#FF6B1A', yellow: '#FFD123', green: '#4FD86B', blue: '#3D8BF2', purple: '#A574FF' };
const popColor = w => POP_HUE[w];
function popSound(n = 0) {             // a short, soft bubble pop that rises a little with n
  try {
    const c = ctx(); if (c.state === 'suspended') c.resume();
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime, f = 300 + n * 28;
    o.type = 'sine'; o.frequency.setValueAtTime(f * 2.2, t); o.frequency.exponentialRampToValueAtTime(f, t + .07);
    g.gain.setValueAtTime(.22, t); g.gain.exponentialRampToValueAtTime(.001, t + .12);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + .13);
  } catch {}
  if (navigator.vibrate) navigator.vibrate(12);
}
function popDome(color, label, onPop) {
  const b = button('pop', null, () => onPop(b)); b.style.setProperty('--p', color);
  if (label) b.append(el('span', 'popl', label));
  return b;
}
const pressPop = b => { b.classList.add('down'); popSound(b.parentNode ? [...b.parentNode.children].indexOf(b) % 12 : 0); };
// cols on a wide screen, phoneCols in portrait on a phone (so every dome stays at least 80 px)
function popBoard(n, cols, phoneCols = 2) {
  const g = el('div', 'popit nopop'), narrow = matchMedia('(max-width: 600px)').matches, c = narrow ? phoneCols : cols;
  g.style.setProperty('--cols', c); g.style.setProperty('--rows', Math.ceil(n / c)); return g;
}
function popItMenu() {
  go(() => {
    const grid = el('div', 'grid big');
    grid.append(
      tile(I('number-blocks'), 'Pop & count', '#8A3FFC', popCount),
      tile(I('palette'), 'Pop the colors', '#8A3FFC', popColors),
      tile(I('letter-blocks'), 'Pop the sounds', '#8A3FFC', popLetters),
    );
    screen('Pop It', playMenu, {}, grid, host('kit', LINES.popPick));
    say(LINES.popPick);
  });
}

// Count: every pop says the next number. Ten pops fills the board, then we flip it and go again.
function popCount() {
  go(() => {
    let n = 0, busy = false, rewarded = false;
    const big = el('div', 'bignum popcount', '0'), board = popBoard(10, 5, 2);   // a ten-frame: two rows of five
    const COLS = ['red', 'orange', 'yellow', 'green', 'blue'];
    const fill = () => board.replaceChildren(...Array.from({ length: 10 }, (_, i) => popDome(popColor(COLS[i % 5]), null, async b => {
      if (busy || b.classList.contains('down')) return;
      pressPop(b); n++; big.textContent = n; hop(big);
      if (n < 10) { say(String(n)); return; }
      busy = true; const mine = run;
      await say('10'); if (mine !== run) return;
      sfx.win(); stars(12); await say(LINES.popTen); if (mine !== run) return;
      if (!rewarded) { rewarded = true; record('popcount', 'ten', true); await giveSticker('popcount'); if (mine !== run) return; }
      await say(LINES.popFlip); if (mine !== run) return;
      board.classList.add('flip'); await sleep(450); if (mine !== run) return;
      n = 0; big.textContent = '0'; fill(); board.classList.remove('flip'); busy = false;
    })));
    fill();
    screen('Pop & count', popItMenu, { replay: () => say(LINES.popCount) }, big, el('div', 'stage popstage', null, [board]), host('kit', LINES.popCount));
    say(LINES.popCount);
  });
}

// Shared "pop the one I say" game: Kit names a target, the child pops a matching dome.
function popFind({ topic, titleText, cols, domes, keyOf, ask, right, nameOf, want }) {
  go(() => {
    const GOAL = 5; let got = 0, target = null, busy = false;
    const starRow = el('div', 'starrow'), pill = el('div', 'qpill wantpill'), board = popBoard(domes.length, cols, 3);
    const paint = () => starRow.replaceChildren(...Array.from({ length: GOAL }, (_, i) => el('span', i < got ? 'st on' : 'st', '★')));
    const next = () => {
      const left = [...board.children].filter(b => !b.classList.contains('down')).map(b => b.key);
      if (!left.length) { [...board.children].forEach(b => b.classList.remove('down')); return next(); }
      target = pickTarget(topic, [...new Set(left)], k => k);
      pill.replaceChildren(...want(target)); return ask(target);
    };
    board.append(...domes.map(d => {
      const b = popDome(d.color, d.label, async b => {
        if (busy || b.classList.contains('down')) return;
        if (b.key !== target) { wobble(b); sfx.soft(); record(topic, target, false); say(nameOf(b.key)); return; }
        busy = true; pressPop(b); record(topic, target, true); got++; paint(); stars(4);
        const mine = run; await say(right(target)); if (mine !== run) return;
        if (got >= GOAL) { sfx.win(); stars(12); await say(rand(PRAISE)); if (mine !== run) return; await giveSticker(topic); if (mine === run) popItMenu(); return; }
        busy = false; next();
      });
      b.key = keyOf(d); return b;
    }));
    paint();
    const pickNext = () => {
      const left = [...board.children].filter(b => !b.classList.contains('down')).map(b => b.key);
      target = pickTarget(topic, [...new Set(left)], k => k); pill.replaceChildren(...want(target));
    };
    pickNext();                                       // the pill shows the first target at once, before the voice starts
    screen(titleText, popItMenu, { replay: () => target && ask(target) }, pill, starRow, el('div', 'stage popstage', null, [board]), host('kit'));
    (async () => { const mine = run; await say(titleText === 'Pop the colors' ? LINES.popColors : LINES.popLetters); if (mine === run) ask(target); })();
  });
}
function popColors() {
  const domes = shuffle(POP_ROWS.flatMap(w => [{ color: popColor(w), w }, { color: popColor(w), w }]));   // 12 domes, like the sounds board
  popFind({
    topic: 'popcolors', titleText: 'Pop the colors', cols: 4, domes, keyOf: d => d.w, nameOf: w => w,
    ask: w => say(`Find ${w}!`), right: w => `Yes! ${w}!`,
    want: w => { const s = el('span', 'popswatch'); s.style.background = popColor(w); return [s, el('span', null, w)]; },
  });
}
function popLetters() {
  const six = shuffle(POP_LETTERS).slice(0, 6), hues = POP_ROWS.map(popColor);
  const domes = shuffle([...six, ...six]).map((L, i) => ({ color: hues[i % hues.length], label: i % 2 ? L.toLowerCase() : L, L }));
  popFind({
    topic: 'popletters', titleText: 'Pop the sounds', cols: 4, domes, keyOf: d => d.L, nameOf: L => L,
    ask: L => say(popAsk(L)), right: L => phonicsLine(L.charCodeAt(0) - 65),      // "S says sss, sss, Sun!"
    want: L => [el('span', null, 'Pop'), el('span', 'wantl', L + L.toLowerCase())],
  });
}

// ================= DO AS I DO (short phrases) =================
// Kit acts each phrase out in 3D while saying it, then it's the child's turn: four soft beats to copy along.
let actionsDone = 0;
function doAsIDo(start) {
  go(() => {
    const order = shuffle(ACTIONS.map((_, i) => i));
    let pos = start == null ? 0 : order.indexOf(start), inSet = 0;
    const phrase = el('div', 'qpill actpill', LINES.doAsIDo);
    const kit = buddy3d('kit', 'actkit', 'Kit the Fox', { onTap: () => perform() });   // tap Kit to start again
    const beats = el('div', 'beats', null, Array.from({ length: 4 }, () => el('span')));
    const turn = el('div', 'yourturn', LINES.yourTurn);
    const prev = button('rbtn', null, () => { pos = (pos + order.length - 1) % order.length; perform(); }); prev.append(icon('prev'));
    const next = button('rbtn', null, () => { pos = (pos + 1) % order.length; perform(); }); next.append(icon('next'));
    const stageBox = el('div', 'actstage', null, [kit, turn, beats]);
    screen('Do as I do', playMenu, { replay: () => perform() }, phrase, stageBox, el('div', 'nav', null, [prev, next]), host('pip', LINES.doAsIDo));
    const words = t => t.split(' ').map(w => el('span', 'aw', w));
    const still = st => { if (!st) return; st.char.act && st.char.act(null); st.play('idle'); };
    async function perform() {
      const mine = ++run, a = ACTIONS[order[pos]];
      phrase.replaceChildren(...words(a.t)); turn.classList.remove('show'); beats.classList.remove('show');
      [...beats.children].forEach(b => b.classList.remove('on'));
      const st = await stageOf(kit); if (mine !== run) return;
      still(st);
      const show = () => { if (!st) return hop(kit); if (a.act) st.char.act(a.act); else if (a.mood) st.play(a.mood); else if (a.part) st.char.show(a.part); };
      show();
      await say(a.t, phrase); if (mine !== run) return;          // 1. watch Kit and listen
      await sleep(500); if (mine !== run) return;
      turn.classList.add('show'); beats.classList.add('show');   // 2. your turn: Kit keeps going so the child can copy
      await say(LINES.yourTurn); if (mine !== run) return;
      for (let b = 0; b < 4; b++) {
        beats.children[b].classList.add('on'); tone(midi(67 + b * 2), .16, 'triangle', .12);
        if (a.part && b === 2) st && st.char.show(a.part);
        if (!st) hop(kit);
        await sleep(850); if (mine !== run) return;
      }
      still(st); turn.classList.remove('show'); beats.classList.remove('show');   // 3. well done
      if (st) st.play('cheer');
      sfx.win(); stars(6); record('actions', a.t, true);
      await say(a.p); if (mine !== run) return;
      actionsDone++;
      await sleep(700); if (mine !== run) return;
      pos = (pos + 1) % order.length;
      if (++inSet < ACTION_SET) return perform();
      inSet = 0; rest(mine);
    }
    // cool-down after each set: Kit lies down to sleep, calm, no jingle; then a sticker and a big "again" button
    async function rest(mine) {
      phrase.replaceChildren(...words(ACTION_REST.t));
      const st = await stageOf(kit); if (mine !== run) return;
      still(st); if (st) st.play('sleep');
      await say(ACTION_REST.t, phrase); if (mine !== run) return;
      await sleep(2500); if (mine !== run) return;
      await say(LINES.restDone); if (mine !== run) return;
      await giveSticker('actions'); if (mine !== run) return;
      if (st) st.play('wave');
      phrase.replaceChildren(el('span', 'aw', LINES.doAsIDo));
    }
    (async () => { const mine = run; await say(LINES.doAsIDo); if (mine === run) perform(); })();
  });
}

// ================= READ WITH MAMA HETTIE =================
// A warm, patient teacher. Phonics first: tap each letter to hear its sound, then slide the arrow to blend the
// sounds into the word, and the word comes alive as a 3D picture. Never "wrong": "That says dog. Let's look again."
// flat fallback (while 3D loads, or without WebGL): the item SVG, or the letter-word picture used by the Letters cards
const READ_FLAT = { cat: 'cat', dog: 'dog', pig: 'pig', sun: 'sun', bee: 'bee', moon: 'moon', fish: 'fish', duck: 'duck', frog: 'frog', 'cast:hettie': 'chicken' };
function readPic(w, cls = 'art') {
  const flatOf = () => READ_FLAT[w.m] ? img(I(READ_FLAT[w.m]), 'art', w.w) : pic(LETTERS.find(l => l.w.toLowerCase() === w.w) || { e: '', w: w.w }, 'art');
  const box = el('div', cls + ' thing3d readpic'), flat = flatOf();
  box.append(flat);
  box.live = live3d(box, flat, lib => w.m.startsWith('cast:') ? lib.create(w.m.slice(5)) : lib.createAnimal(w.m));
  box.tap = () => { if (box.live.stage) box.live.stage.char.tap(); };
  return box;
}
const readDone = () => store.get('read.done', []);
let readsThisSession = 0, readGreeted = false;

function readMenu() {
  go(() => {
    const done = readDone(), wrap = el('div', 'scroll readmenu');
    READ_LEVELS.forEach(([lvl, name]) => {
      const grid = el('div', 'grid readgrid');
      READ_WORDS.forEach((w, i) => {
        if (w.lvl !== lvl) return;
        const t = tile(el('span', 'rwtile', w.w), done.includes(w.w) ? '★' : '☆', '#8A3FFC', () => readWord(i));   // ABC section violet
        grid.append(t);
      });
      wrap.append(el('h2', 'readhead', name), grid);
    });
    const find = button('playnow' + (done.length >= 3 ? ' ready' : ''), null, () => done.length >= 3 ? readFind() : say(LINES.readFirst)); find.append(icon('play'), el('span', null, 'Find the words'));
    const n = unrecorded();
    if (n) wrap.prepend(el('p', 'readnote', `Grown-ups: record the ${n} reading sounds in Parents > Record my voice, so your child hears real sounds.`));
    screen("Let's read", letterGames, {}, wrap, find, host('hettie', LINES.readPick));
    say(readGreeted ? LINES.readPick : LINES.readHello); readGreeted = true;
  });
}

// One lesson, in teaching order:
//  1. I do:  the child taps the letters LEFT TO RIGHT (only the next one is live); each tap says that letter's sound.
//            A two-letter tile (sh, ck, oo, ee) first says "Two letters, one sound!".
//  2. We do: tap the arrow; Hettie says the sounds again, closer and closer together (sound, sound, sound... then
//            quicker), lighting each letter. She does NOT say the word.
//  3. You do: "What word is it?" and a quiet wait, so the child blends it themselves.
//  4. Check: Hettie says the word, the picture appears, praise. A letter tile always says its own sound, never the word.
// how many of the sounds still come from the computer voice (shown to grown-ups on the menu)
const unrecorded = () => Object.keys(READ_SOUNDS).filter(g => !recs.has(SK(g))).length;
const sayRun = async (keys, gap, mine, onEach) => { for (const [k, key] of keys.entries()) { onEach && onEach(k); await say(key); if (mine !== run) return false; if (gap) await sleep(gap); } return mine === run; };
function readWord(i) {
  go(() => {
    const w = READ_WORDS[i], L = READ_LINES(w);
    let next = 0, blended = false, saidTwo = false;
    const teacher = buddy3d('hettie', 'teacher', 'Mama Hettie', { mood: 'wave', onTap: () => talk(blended ? L.proud[0] : LINES.readTap) });
    const bubble = el('div', 'rbubble');
    const talk = (t, hl) => { bubble.textContent = t; bubble.classList.add('show'); return say(t, hl); };
    const live = () => tiles.forEach((t, k) => { t.classList.toggle('hint', !blended && k === next); t.classList.toggle('wait', !blended && k > next); });
    const tiles = w.g.map((g, k) => {
      const t = button('rtile' + (g.length > 1 ? ' two' : ''), null, async () => {
        if (!blended && k > next) { wobble(tiles[next]); return; }       // left to right, like our eyes read
        const mine = ++run, first = !blended && k === next;
        t.classList.add('lit'); hop(t);
        if (first) { next++; live(); }                           // move on at once, so a quick tapper is never blocked
        if (g.length > 1 && !saidTwo) { saidTwo = true; await talk(LINES.readTwo); if (mine !== run) return; }
        await say(SK(g)); if (mine !== run) return;
        if (first && next === w.g.length) { arrow.classList.add('ready'); talk(LINES.readFast); }
      });
      t.append(el('span', 'rg', g), el('span', 'rsnd', null, [icon('sound')]));
      return t;
    });
    const letters = el('div', 'rletters', null, tiles);
    const arrow = button('rarrow', null, blend); arrow.append(el('span', 'rdot'), icon('next'));
    arrow.setAttribute('aria-label', 'Blend the sounds');
    const picBox = el('div', 'rpicbox');
    const nextBtn = button('rbtn rnext', null, () => readWord((i + 1) % READ_WORDS.length)); nextBtn.append(icon('next'));
    const board = el('div', 'rboard', null, [letters, arrow, picBox]);
    screen("Let's read", readMenu, { replay: () => blended ? say(HK(w.w)) : talk(LINES.readTap) },
      el('div', 'readview', null, [el('div', 'teachbox', null, [bubble, teacher]), board]), el('div', 'nav', null, [nextBtn]));
    live();

    const sweep = k => { tiles.forEach(t => t.classList.remove('sweep')); if (k != null) tiles[k].classList.add('sweep'); };
    async function blend() {
      if (next < w.g.length) { talk(LINES.readTap); wobble(tiles[next]); return; }
      if (blended) return;
      blended = true; live(); const mine = ++run;
      arrow.classList.remove('ready'); arrow.classList.add('slide');
      const keys = w.g.map(SK);
      if (!await sayRun(keys, 450, mine, sweep)) return;           // sounds, with space between
      if (!await sayRun(keys, 0, mine, sweep)) return;             // sounds, pushed together
      sweep(null); letters.classList.add('joined');
      await talk(LINES.readSayIt); if (mine !== run) return;       // you do: the child blends and says it
      await sleep(3000); if (mine !== run) return;
      await say(HK(w.w)); if (mine !== run) return;                // then Hettie says the word to check
      picBox.append(readPic(w)); picBox.classList.add('show');
      sfx.win(); stars(10);
      const st = await stageOf(teacher, 1500); if (st) st.play('cheer');
      if (mine !== run) return;
      const done = readDone(); if (!done.includes(w.w)) { done.push(w.w); store.set('read.done', done); }
      record('read', w.w, true);
      await talk(rand(L.proud)); if (mine !== run) return;
      nextBtn.classList.add('ready');
      if (++readsThisSession % 3 === 0) await giveSticker('read');
    }
    (async () => { const mine = run; await talk(LINES.readTap); })();
  });
}

// Find the word: Hettie says the sounds of a word the child has read; the child blends them and picks the written word.
function readFind() {
  go(() => {
    const ROUNDS = 5; let done = 0, target = null;
    const starRow = el('div', 'starrow'), picBox = el('div', 'rfindpic'), choices = el('div', 'stage choices');
    const paint = () => starRow.replaceChildren(...Array.from({ length: ROUNDS }, (_, i) => el('span', i < done ? 'st on' : 'st', '★')));
    screen('Find it!', readMenu, { replay: () => target && sayRun(target.g.map(SK), 350, run) }, starRow, picBox, choices, host('hettie', LINES.readFind));
    const pool = READ_WORDS.filter(w => readDone().includes(w.w)), keyOf = w => w.w;   // the menu opens this only after 3 words
    const round = async () => {
      const mine = run; paint();
      target = pickTarget('readfind', pool, keyOf);
      // distractors from words already read; prefer ones sharing the first letter or vowel, so the whole word must be read
      const vowel = x => x.g.find(g => /[aeiou]/.test(g)), near = x => x.g[0] === target.g[0] || vowel(x) === vowel(target);
      const others = shuffle(pool.filter(x => x !== target)).sort((a, b) => near(b) - near(a));
      const fill = shuffle(READ_WORDS.filter(x => x !== target && !others.includes(x)));
      const opts = shuffle([target, ...[...others, ...fill].slice(0, 2)]);
      const hear = () => sayRun(target.g.map(SK), 350, run);
      const ear = button('rfindear', null, hear); ear.append(icon('sound'));
      picBox.replaceChildren(ear);                    // listen and decode first; the picture is the reward, not the clue
      choices.replaceChildren(...opts.map(o => {
        const b = button('choice rword', o.w, async () => {
          if (b.dataset.busy) return;
          if (o === target) {
            b.dataset.busy = 1; b.classList.add('right'); hop(b); sfx.win(); stars(5); record('readfind', o.w, true);
            picBox.replaceChildren(readPic(o, 'art'));
            done++; paint(); await say(READ_LINES(o).yes); if (mine !== run) return;
            if (done >= ROUNDS) { await say(LINES.readAll); if (mine !== run) return; await giveSticker('readfind'); if (mine === run) readMenu(); }
            else round();
          } else { wobble(b); sfx.soft(); record('readfind', target.w, false); await say(READ_LINES(o).look); if (mine === run) hear(); }
        });
        return b;
      }));
      await say(LINES.readListen); if (mine === run) hear();
    };
    (async () => { const mine = run; await say(LINES.readFind); if (mine === run) round(); })();
  });
}
