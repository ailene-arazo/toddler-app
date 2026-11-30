// Little Lights: offline-first toddler app (Learn · Play · Pray). No tracking, no ads, no accounts.
// Follows brand/Little_Lights_Brand_Kit.pdf. The only network call is the optional license check in the grown-ups area.

// ---------- Config (edit these when your store is ready) ----------
const CONFIG = {
  FREE_NUMBERS: 3,                 // numbers 1-3 free
  FREE_LETTERS: 5,                 // letters A-E free
  FREE_CATS: ['animals'],          // free vocabulary sets
  FREE_PRAYERS: ['mealtime'],      // free prayers
  FREE_STORIES: ['noah'],          // free Bible stories
  SESSION_MINUTES: 15,             // Brand Kit p.19: default 15-minute session, then Hettie says goodbye
  PRICE_TEXT: '$3.99, one time',
  BUY_URL: '',                     // your Lemon Squeezy / Gumroad checkout link
  LICENSE_API: 'https://api.lemonsqueezy.com/v1/licenses/activate',
  TEST_CODE: 'LITTLELIGHT',        // private testing: typing this code in the unlock screen unlocks everything
};

const app = document.getElementById('app');
const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
let unlocked = localStorage.getItem('unlocked') === '1';
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rand = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => [...a].sort(() => Math.random() - .5);

// ---------- Tiny DOM helpers ----------
function el(tag, cls, text, kids) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined && text !== null) e.textContent = text;
  if (kids) e.append(...kids);
  return e;
}
function button(cls, text, onclick) { const b = el('button', cls, text); b.onclick = onclick; return b; }
function img(src, cls, alt = '') { const i = el('img', cls); i.src = src; i.alt = alt; i.draggable = false; return i; }
const C = name => `brand/kit/cast/${name}.svg`;

// ---------- Parent voice recordings (IndexedDB, stays on the device) ----------
const recs = new Map();
const idb = new Promise(res => {
  const r = indexedDB.open('little-lights', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('rec');
  r.onsuccess = () => res(r.result);
  r.onerror = () => res(null);
});
async function idbDo(mode, fn) {
  const db = await idb; if (!db) return;
  return new Promise(res => { const t = db.transaction('rec', mode); fn(t.objectStore('rec')); t.oncomplete = () => res(); t.onerror = () => res(); });
}
async function loadRecs() {
  const db = await idb; if (!db) return;
  await new Promise(res => {
    const t = db.transaction('rec').objectStore('rec').openCursor();
    t.onsuccess = () => { const c = t.result; if (c) { recs.set(c.key, URL.createObjectURL(c.value)); c.continue(); } else res(); };
    t.onerror = () => res();
  });
}
async function saveRec(phrase, blob) { await idbDo('readwrite', s => s.put(blob, phrase)); recs.set(phrase, URL.createObjectURL(blob)); }
async function delRec(phrase) { await idbDo('readwrite', s => s.delete(phrase)); recs.delete(phrase); }

// ---------- Voice: parent recording > generated voice files > device voice (last resort) ----------
let manifest = {}, voice = null, stopCurrent = () => {};
const buffers = new Map();
let actx;
const ctx = () => (actx = actx || new (window.AudioContext || window.webkitAudioContext)());
function pickVoice() {
  const all = (window.speechSynthesis ? speechSynthesis.getVoices() : []).filter(v => v.lang.startsWith('en'));
  voice = all.find(v => /Aria|Jenny|Samantha|Google US/.test(v.name)) || all.find(v => v.lang === 'en-US') || all[0] || null;
}
if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }

function load(key) {
  if (!buffers.has(key)) {
    const file = manifest[key];
    buffers.set(key, file ? fetch(file).then(r => r.arrayBuffer()).then(b => ctx().decodeAudioData(b)).catch(() => null) : Promise.resolve(null));
  }
  return buffers.get(key);
}
const preload = keys => keys.forEach(k => load(k));
function stopSpeech() { if (window.speechSynthesis) speechSynthesis.cancel(); stopCurrent(); stopCurrent = () => {}; }
function say(text) {
  stopSpeech();
  return new Promise(async resolve => {
    let done = false; const fin = () => { if (!done) { done = true; resolve(); } };
    const mine = stopCurrent = () => { done = true; resolve(); };
    const rec = recs.get(text);
    if (rec) { const a = new Audio(rec); a.onended = fin; a.onerror = fin; a.play().catch(fin); stopCurrent = () => { a.pause(); fin(); }; return; }
    const buf = await load(text);
    if (done || stopCurrent !== mine) return fin();
    if (buf) {
      const c = ctx(); if (c.state === 'suspended') await c.resume();
      const src = c.createBufferSource(); src.buffer = buf; src.connect(c.destination);
      src.onended = fin; stopCurrent = () => { try { src.stop(); } catch {} fin(); }; src.start(); return;
    }
    if (!window.speechSynthesis) return fin();
    const u = new SpeechSynthesisUtterance(text);
    if (voice) u.voice = voice;
    u.lang = 'en-US'; u.rate = 0.8; u.pitch = 1.3; u.onend = fin; u.onerror = fin;
    speechSynthesis.speak(u); setTimeout(fin, 2000 + text.length * 140);
  });
}

// ---------- Sound effects (generated, no files) ----------
function tone(freq, dur = .14, type = 'sine', vol = .18, when = 0) {
  try {
    const c = ctx(); if (c.state === 'suspended') c.resume();
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + when;
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur);
  } catch {}
}
const sfx = {
  pop: () => { tone(520, .1, 'sine', .18); tone(780, .08, 'sine', .1, .04); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, .2, 'triangle', .14, i * .1)),
  soft: () => { tone(392, .14, 'sine', .1); tone(330, .18, 'sine', .08, .1); },   // a gentle "oh", never a buzzer
  bell: () => [880, 1320].forEach((f, i) => tone(f, .6, 'sine', .08, i * .12)),
};

// Brand Kit: celebrate with a hop and soft stars, never fireworks or flashing.
function stars(n = 8) {
  if (reduceMotion) return;
  for (let i = 0; i < n; i++) {
    const s = el('div', 'floaty', rand(['⭐', '💛', '✨']));
    s.style.left = 10 + Math.random() * 80 + 'vw'; s.style.animationDelay = Math.random() * .4 + 's';
    document.body.append(s); setTimeout(() => s.remove(), 2400);
  }
}
const wobble = n => { n.classList.remove('wobble'); void n.offsetWidth; n.classList.add('wobble'); };
const hop = n => { n.classList.remove('hop'); void n.offsetWidth; n.classList.add('hop'); };

// Every press: soft pop, a squish and a few sparkles right where the finger is.
document.addEventListener('pointerdown', e => {
  const t = e.target.closest('button, .tapme'); if (!t || t.closest('.gate, .grownup')) return;
  sfx.pop();
  if (reduceMotion) return;
  for (let i = 0; i < 4; i++) {
    const p = el('div', 'spark', rand(['✨', '⭐', '💛'])), a = Math.random() * Math.PI * 2, d = 46 + Math.random() * 46;
    p.style.left = e.clientX + 'px'; p.style.top = e.clientY + 'px';
    p.style.setProperty('--dx', Math.cos(a) * d + 'px'); p.style.setProperty('--dy', Math.sin(a) * d - 24 + 'px');
    document.body.append(p); setTimeout(() => p.remove(), 600);
  }
  if (navigator.vibrate) navigator.vibrate(10);
}, { passive: true });

// ---------- Screen plumbing ----------
let run = 0, cleanups = [];
const onLeave = fn => cleanups.push(fn);
function go(render, theme = 'day') {
  run++; stopSpeech();
  cleanups.forEach(f => f()); cleanups = [];
  document.querySelectorAll('.floaty, .spark').forEach(n => n.remove());
  document.body.dataset.theme = theme;
  app.replaceChildren(); render();
}
// Brand Kit p.17: round icon buttons in the same spot on every screen (home top-left, replay top-right).
function screen(title, back, { replay, pillar } = {}, ...content) {
  const bar = el('div', 'topbar');
  const h = button('ibtn', null, back); h.append(icon('home')); h.setAttribute('aria-label', 'Back');
  const r = replay ? button('ibtn sun', null, replay) : el('div', 'ibtn ghost');
  if (replay) { r.append(icon('sound')); r.setAttribute('aria-label', 'Hear it again'); }
  const t = el('h1', 'title', title); if (pillar) t.dataset.pillar = pillar;
  bar.append(h, t, r);
  app.append(bar, ...content);
}
function icon(name) {
  const paths = {
    home: '<path d="M12 3 2.5 11h3v9h5v-6h3v6h5v-9h3Z"/>',
    sound: '<path d="M4 9v6h4l5 4V5L8 9Z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    play: '<path d="M7 4.5v15l13-7.5Z"/>',
    lock: '<path d="M7 10V8a5 5 0 0 1 10 0v2h1.5A1.5 1.5 0 0 1 20 11.5v8a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19.5v-8A1.5 1.5 0 0 1 5.5 10Zm2.5 0h5V8a2.5 2.5 0 0 0-5 0Z"/>',
    next: '<path d="M9 4.5 16.5 12 9 19.5" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>',
    prev: '<path d="M15 4.5 7.5 12 15 19.5" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>',
  };
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.classList.add('ico'); s.innerHTML = paths[name]; return s;
}
function lockTile(tile) { tile.classList.add('locked'); const l = el('span', 'lockbadge'); l.append(icon('lock')); tile.append(l); }
function tryLocked(tile) { wobble(tile); sfx.soft(); say(LINES.locked); }
function host(name, cls = '') {          // a cast member standing in the corner of a screen
  const h = img(C(name), 'host tapme ' + cls, name);
  h.onclick = () => { hop(h); say(LINES[name.split('-')[0]] || rand(PRAISE)); };
  return h;
}

// ---------- Session timer (Brand Kit p.19) ----------
let sessionStart = Date.now(), goodbyeShown = false;
setInterval(() => {
  if (!goodbyeShown && Date.now() - sessionStart > CONFIG.SESSION_MINUTES * 60000) { goodbyeShown = true; goodbye(); }
}, 20000);

// ---------- Home: the meadow map ----------
function home() {
  go(() => {
    const scene = el('div', 'meadow');
    const logo = img('brand/kit/logo/wordmark.svg', 'homelogo', 'Little Lights');
    const pillars = el('div', 'pillars');
    [['learn', 'Learn', 'ABC', learnMenu, LINES.learn], ['play', 'Play', null, playMenu, LINES.play], ['pray', 'Pray', null, prayMenu, LINES.pray]]
      .forEach(([id, label, txt, fn, line]) => {
        const b = button('pillar ' + id, null, async () => { await say(line); fn(); });
        const disc = el('span', 'disc');
        if (id === 'learn') disc.append(el('span', 'blocks', null, [el('i', 'b1', 'A'), el('i', 'b2', 'B'), el('i', 'b3', 'C')]));
        if (id === 'play') disc.append(el('span', 'ball'));
        if (id === 'pray') disc.append(img('brand/kit/logo/mark.svg', 'flame'));
        b.append(disc, el('span', 'plabel', label)); pillars.append(b);
      });
    const pip = img(C('pip'), 'pip tapme', 'Pip the lamb');
    pip.onclick = () => { hop(pip); say(LINES.hello); };
    const gate = button('gate', null, null); gate.append(icon('lock')); gate.setAttribute('aria-label', 'Grown-ups');
    holdGate(gate, grownUpGate);
    scene.append(logo, pillars, pip, gate);
    app.append(scene);
  });
}

// ---------- Grown-up gate: hold 3 seconds, then a simple sum (Brand Kit p.16-17) ----------
function holdGate(node, onPass) {
  let t = null;
  const start = e => { e.preventDefault(); node.classList.add('holding'); t = setTimeout(() => { node.classList.remove('holding'); onPass(); }, 3000); };
  const stop = () => { clearTimeout(t); node.classList.remove('holding'); };
  node.addEventListener('pointerdown', start);
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => node.addEventListener(ev, stop));
  node.addEventListener('contextmenu', e => e.preventDefault());
}
function grownUpGate() {
  const a = 3 + Math.floor(Math.random() * 6), b = 3 + Math.floor(Math.random() * 6);
  const ov = el('div', 'overlay grownup');
  const box = el('div', 'gatebox');
  const lock = el('div', 'gatelock'); lock.append(icon('lock'));
  box.append(lock, el('h2', null, 'Grown-ups only'), el('p', null, `What is ${a} + ${b}?`));
  const opts = shuffle([a + b, a + b + 1, a + b - 2]);
  const row = el('div', 'gateopts');
  opts.forEach(v => row.append(button('gopt', String(v), () => { ov.remove(); if (v === a + b) parentMenu(); })));
  box.append(row, button('gclose', 'Not now', () => ov.remove()));
  ov.append(box); document.body.append(ov);
}

// ================= LEARN =================
function learnMenu() {
  go(() => {
    const grid = el('div', 'grid');
    grid.append(
      tile('123', 'Numbers', '#5EC8F2', numbersMenu),
      tile('ABC', 'Letters', '#FF8FB1', () => lettersMenu(LETTERS, 'Letters', learnMenu, 'ellie')),
      tile('🐶', 'Words', '#FFC93C', wordsMenu),
    );
    screen('Learn', home, { pillar: 'learn' }, grid, host('pip'));
  });
}
function tile(icoTxt, label, color, fn) {
  const t = button('tile', null, fn); t.style.setProperty('--c', color);
  t.append(el('span', 'tico', icoTxt), el('span', 'tlab', label)); return t;
}

function numbersMenu() {
  go(() => {
    const grid = el('div', 'grid');
    for (let n = 1; n <= 10; n++) {
      const lock = !unlocked && n > CONFIG.FREE_NUMBERS;
      const t = button('tile num', String(n), () => lock ? tryLocked(t) : countScreen(n));
      t.style.setProperty('--c', COLORS[n - 1]);
      if (lock) lockTile(t);
      grid.append(t);
    }
    screen('Numbers', learnMenu, { pillar: 'learn' }, grid);
  });
}

function countScreen(n) {
  go(() => {
    const big = button('bignum', String(n), () => count());
    const stage = el('div', 'stage'), objs = [];
    const emoji = THINGS[(n - 1) % THINGS.length];
    for (let i = 0; i < n; i++) { const o = button('obj', emoji, () => { hop(o); say(String(i + 1)); }); objs.push(o); stage.append(o); }
    const canNext = n < 10 && (unlocked || n < CONFIG.FREE_NUMBERS);
    const next = button('rbtn', null, () => canNext ? countScreen(n + 1) : (n < 10 ? tryLocked(next) : numbersMenu())); next.append(icon('next'));
    screen('Count with Pip!', numbersMenu, { replay: () => count(), pillar: 'learn' }, big, stage, el('div', 'nav', null, [next]), host('pip'));
    count();
    async function count() {
      const mine = ++run;
      objs.forEach(o => o.classList.remove('lit'));
      await sleep(250);
      for (let i = 0; i < n; i++) {
        if (mine !== run) return;
        objs[i].classList.add('lit'); hop(objs[i]);
        await say(String(i + 1)); await sleep(40);
      }
      if (mine !== run) return;
      stars(6); sfx.win(); await say(String(n)); if (mine === run) await say(rand(PRAISE));
    }
  });
}

function lettersMenu(set, title, back, hostName) {
  go(() => {
    const grid = el('div', 'grid letters');
    set.forEach((item, i) => {
      const L = String.fromCharCode(65 + i), lock = !unlocked && i >= CONFIG.FREE_LETTERS;
      const t = button('tile letter', L, () => lock ? tryLocked(t) : letterScreen(set, i, title, back, hostName));
      t.style.setProperty('--c', COLORS[i % COLORS.length]);
      if (lock) lockTile(t);
      grid.append(t);
    });
    screen(title, back, { pillar: set === LETTERS ? 'learn' : 'pray' }, grid);
  }, set === LETTERS ? 'day' : 'pray');
}
function letterScreen(set, i, title, back, hostName) {
  go(() => {
    const L = String.fromCharCode(65 + i), item = set[i];
    const letter = button('bigletter', L + L.toLowerCase(), () => speak());       // Andika: school-style a and g
    const pic = button('obj hero', item.e, () => { hop(pic); speak(); });
    const open = j => (j >= 0 && j < 26) ? ((unlocked || j < CONFIG.FREE_LETTERS) ? letterScreen(set, j, title, back, hostName) : tryLocked(letter)) : null;
    const prev = button('rbtn', null, () => open(i - 1)); prev.append(icon('prev'));
    const next = button('rbtn', null, () => open(i + 1)); next.append(icon('next'));
    screen(title, () => lettersMenu(set, title, back, hostName), { replay: () => speak(), pillar: set === LETTERS ? 'learn' : 'pray' },
      letter, el('div', 'stage', null, [pic]), el('p', 'word', item.w), el('div', 'nav', null, [prev, next]), host(hostName));
    async function speak() { const mine = run; await say(L); if (mine === run) await say(item.w); }
    speak();
  }, set === LETTERS ? 'day' : 'pray');
}

function wordsMenu() {
  go(() => {
    const grid = el('div', 'grid');
    CATS.forEach(c => {
      const lock = !unlocked && !CONFIG.FREE_CATS.includes(c.id);
      const t = tile(c.icon, c.name, c.color, () => lock ? tryLocked(t) : wordsScreen(c));
      if (lock) lockTile(t);
      grid.append(t);
    });
    screen('Words', learnMenu, { pillar: 'learn' }, grid);
  });
}
function wordsScreen(cat) {
  go(() => {
    const grid = el('div', 'grid cards');
    cat.items.forEach(it => {
      const card = button('card', null, () => { hop(card); say(it.w); });
      if (it.c) { const sw = el('span', 'swatch'); sw.style.background = it.c; card.append(sw); }
      else card.append(el('span', 'cardico', it.e));
      card.append(el('span', 'cardlab', it.w));
      grid.append(card);
    });
    screen(cat.name, wordsMenu, { pillar: 'learn' }, grid);
  });
}

// ================= PLAY =================
function playMenu() {
  go(() => {
    const grid = el('div', 'grid');
    grid.append(
      tile('🍎', 'How many?', '#6CC04A', howMany),
      tile('🔍', 'Find it', '#FFC93C', findIt),
      tile('🫧', 'Bubbles', '#5EC8F2', bubbles),
    );
    screen('Play', home, { pillar: 'play' }, grid, host('leo'));
  });
}

// Brand Kit p.17 "Activity: count with Pip": spoken question, replay, three big answers, stars given never taken.
function howMany() {
  go(() => {
    let got = 0;
    const q = el('div', 'qpill'), tray = el('div', 'tray'), answers = el('div', 'answers'), starRow = el('div', 'starrow');
    const paintStars = () => { starRow.replaceChildren(...[0, 1, 2].map(i => el('span', i < got ? 'st on' : 'st', '★'))); };
    let ask = () => {};
    screen('How many?', playMenu, { replay: () => ask(), pillar: 'play' }, q, starRow, tray, answers, host('pip'));
    const round = async () => {
      const mine = run, thing = rand(COUNT_THINGS), n = 1 + Math.floor(Math.random() * (unlocked ? 5 : 3));
      const question = `How many ${thing.w}?`;
      q.textContent = question; paintStars();
      tray.replaceChildren(...Array.from({ length: n }, () => el('span', 'tobj', thing.e)));
      const opts = shuffle([n, n + 1, Math.max(1, n === 1 ? 3 : n - 1)].filter((v, i, a) => a.indexOf(v) === i));
      while (opts.length < 3) opts.push(Math.max(...opts) + 1);
      answers.replaceChildren(...shuffle(opts).map(v => {
        const b = button('ans', String(v), async () => {
          if (v === n) {
            b.classList.add('right'); hop(b); sfx.win(); stars(5);
            got = Math.min(3, got + 1); paintStars();
            await say(`You found ${NUM_WORDS[n]} ${thing.w}! Yay!`);
            if (mine !== run) return;
            if (got === 3) { await say(LINES.stars); if (mine === run) { got = 0; round(); } }
            else round();
          } else { wobble(b); sfx.soft(); say(LINES.tryAnother); }
        });
        return b;
      }));
      ask = () => say(question);
      await say(question);
    };
    round();
  });
}

function findIt() {
  go(() => {
    const pool = CATS.filter(c => c.items[0].e && (unlocked || CONFIG.FREE_CATS.includes(c.id))).flatMap(c => c.items.filter(i => i.e));
    const q = el('div', 'qpill'), stage = el('div', 'stage choices');
    let ask = () => {};
    screen('Find it', playMenu, { replay: () => ask(), pillar: 'play' }, q, stage, host('ellie'));
    const round = async () => {
      const mine = run, picks = shuffle(pool).slice(0, 3), answer = rand(picks);
      q.textContent = `Where is the ${answer.w}?`;
      stage.replaceChildren(...picks.map(p => {
        const b = button('obj choice', p.e, async () => {
          if (p === answer) { hop(b); stars(5); sfx.win(); await say(`Yes! ${p.w}!`); if (mine === run) { await sleep(400); if (mine === run) round(); } }
          else { wobble(b); sfx.soft(); say(LINES.tryAnother); }
        });
        return b;
      }));
      ask = () => say(q.textContent);
      await say(q.textContent);
    };
    round();
  });
}

function bubbles() {
  go(() => {
    let popped = 0;
    const field = el('div', 'field'), score = el('p', 'score', '0');
    screen('Bubbles', playMenu, { pillar: 'play' }, score, field);
    const hues = ['#5EC8F2', '#FF8FB1', '#FFC93C', '#A98BEA', '#6CC04A'];
    const spawn = () => {
      const b = button('bubble', null, () => {
        if (b.dataset.p) return; b.dataset.p = 1; b.classList.add('burst');
        score.textContent = ++popped; if (popped <= 10) say(String(popped)); setTimeout(() => b.remove(), 250);
      });
      const size = 100 + Math.random() * 60;
      b.style.cssText = `left:${Math.random() * 80}%;width:${size}px;height:${size}px;animation-duration:${7 + Math.random() * 4}s;--b:${rand(hues)}`;
      field.append(b); setTimeout(() => b.remove(), 12000);
    };
    spawn(); const id = setInterval(spawn, 1000);
    onLeave(() => clearInterval(id));
  });
}

// ================= PRAY =================
function prayMenu() {
  go(() => {
    const grid = el('div', 'grid castgrid');
    const ct = (src, label, color, fn) => { const t = button('tile cast', null, fn); t.style.setProperty('--c', color); t.append(img(src, 'tcast'), el('span', 'tlab', label)); return t; };
    grid.append(
      ct(C('dovey'), 'Prayers', '#A98BEA', prayersMenu),
      ct(C('hoot'), 'Stories', '#4FA37A', storiesMenu),
      ct(C('ellie'), 'Faith ABC', '#FF8FB1', () => lettersMenu(FAITH_ABC, 'Faith ABC', prayMenu, 'ellie')),
      ct(C('leo'), 'Noah', '#FFC93C', noahMenu),
      ct(C('hettie-pray'), 'Bedtime', '#2E3A59', () => bedtime(PRAYERS.find(p => p.id === 'bedtime'))),
    );
    screen('Pray', home, { pillar: 'pray' }, grid);
  }, 'pray');
}
function prayersMenu() {
  go(() => {
    const grid = el('div', 'grid');
    PRAYERS.forEach(p => {
      const lock = !unlocked && !CONFIG.FREE_PRAYERS.includes(p.id);
      const t = tile(p.e, p.name, '#A98BEA', () => lock ? tryLocked(t) : prayerScreen(p));
      if (lock) lockTile(t); grid.append(t);
    });
    screen('Prayers', prayMenu, { pillar: 'pray' }, grid, host('dovey'));
  }, 'pray');
}
function prayerScreen(p) {
  if (p.id === 'bedtime') return bedtime(p);
  go(() => {
    const d = img(C('dovey-pray'), 'bighost tapme', 'Dovey'); d.onclick = () => { hop(d); say(p.text); };
    screen(p.name, prayersMenu, { replay: () => say(p.text), pillar: 'pray' }, el('div', 'stage', null, [d]), el('p', 'verse', p.text));
    say(p.text);
  }, 'pray');
}
// Brand Kit p.17 "Bedtime: prayer with Hettie": night palette, slow narration, one big play button.
function bedtime(p) {
  go(() => {
    const pill = el('div', 'qpill night', 'Thank you, God, for today.');
    const scene = el('div', 'nightscene', null, [img(C('chick-sleepy'), 'chick l'), img(C('hettie-pray'), 'hettie'), img(C('chick-sleepy'), 'chick r')]);
    const play = button('playbig', null, async () => { await say(LINES.snuggle); await say(p.text); }); play.append(icon('play'));
    screen('Bedtime', prayMenu, { pillar: 'pray' }, pill, scene, play);
  }, 'night');
}
function storiesMenu() {
  go(() => {
    const grid = el('div', 'grid');
    STORIES.forEach(s => {
      const lock = !unlocked && !CONFIG.FREE_STORIES.includes(s.id);
      const t = tile(s.e, s.name, '#4FA37A', () => lock ? tryLocked(t) : storyScreen(s, 0));
      if (lock) lockTile(t); grid.append(t);
    });
    screen('Bible Stories', prayMenu, { pillar: 'pray' }, grid, host('hoot'));
  }, 'pray');
}
function storyScreen(s, i) {
  go(() => {
    const pg = s.pages[i];
    const pic = button('scene', pg.s, () => { hop(pic); say(pg.t); });
    const prev = button('rbtn', null, () => i > 0 && storyScreen(s, i - 1)); prev.append(icon('prev'));
    const last = i === s.pages.length - 1;
    const next = button('rbtn', null, () => last ? storiesMenu() : storyScreen(s, i + 1)); next.append(icon(last ? 'home' : 'next'));
    screen(s.name, storiesMenu, { replay: () => say(pg.t), pillar: 'pray' }, pic, el('p', 'verse', pg.t), el('p', 'ref', s.ref), el('div', 'nav', null, [prev, next]), host('hoot'));
    say(pg.t);
  }, 'pray');
}
function noahMenu() {
  go(() => {
    const grid = el('div', 'grid');
    for (let n = 1; n <= 10; n++) {
      const lock = !unlocked && n > CONFIG.FREE_NUMBERS;
      const t = button('tile num', String(n), () => lock ? tryLocked(t) : noahCount(n));
      t.style.setProperty('--c', COLORS[n - 1]); if (lock) lockTile(t); grid.append(t);
    }
    screen("Noah's Animals", prayMenu, { pillar: 'pray' }, grid);
  }, 'pray');
}
function noahCount(n) {
  go(() => {
    const stage = el('div', 'stage'), objs = [];
    for (let i = 0; i < n; i++) { const o = button('obj', NOAH[i], () => { hop(o); say(String(i + 1)); }); objs.push(o); stage.append(o); }
    const tell = async () => {
      const mine = ++run; await say(LINES.noah);
      for (let i = 0; i < n; i++) { if (mine !== run) return; hop(objs[i]); await say(String(i + 1)); await sleep(40); }
      if (mine === run) { stars(6); sfx.win(); await say(`${n} ${n === 1 ? 'animal' : 'animals'}!`); }
    };
    screen("Noah's Animals", noahMenu, { replay: tell, pillar: 'pray' }, button('bignum', String(n), tell), stage, host('dovey'));
    tell();
  }, 'pray');
}

// ---------- Goodbye (session timer) ----------
function goodbye() {
  go(() => {
    const scene = el('div', 'nightscene', null, [img(C('chick-sleepy'), 'chick l'), img(C('hettie-sleepy'), 'hettie'), img(C('pip-sleepy'), 'chick r big')]);
    const again = button('pbtn', 'Keep playing (grown-up)', null); holdGate(again, () => { sessionStart = Date.now(); goodbyeShown = false; home(); });
    screen('Goodnight', home, {}, el('div', 'qpill night', 'See you tomorrow, little light!'), scene, el('p', 'holdhint', 'Grown-ups: hold the button to keep playing'), again);
    say(LINES.goodbye);
  }, 'night');
}

// ================= Grown-ups area =================
function parentMenu() {
  go(() => {
    const list = el('div', 'plist');
    list.append(
      unlocked ? el('div', 'pnote ok', 'Full version unlocked. Thank you!') : button('pbtn gold', 'Unlock everything (' + CONFIG.PRICE_TEXT + ')', unlockScreen),
      button('pbtn', 'Record my voice', recordScreen),
      button('pbtn', 'Privacy', privacyScreen),
      el('p', 'pnote small', `Session timer: ${CONFIG.SESSION_MINUTES} minutes, then Mama Hettie says goodbye.`),
    );
    if (isLocal) list.append(button('pbtn', unlocked ? 'Dev: lock again' : 'Dev: unlock for testing', () => { unlocked = !unlocked; localStorage.setItem('unlocked', unlocked ? '1' : '0'); parentMenu(); }));
    screen('Grown-ups', home, {}, el('div', 'scroll', null, [list]));
  }, 'grown');
}
function unlockScreen() {
  go(() => {
    const key = el('input', 'pinput'); key.placeholder = 'License key or test code'; key.autocomplete = 'off';
    const msg = el('p', 'pnote');
    const buy = CONFIG.BUY_URL ? el('a', 'pbtn gold', 'Buy the full version (' + CONFIG.PRICE_TEXT + ')') : el('p', 'pnote', 'Purchase link coming soon.');
    if (CONFIG.BUY_URL) { buy.href = CONFIG.BUY_URL; buy.target = '_blank'; buy.rel = 'noopener'; }
    const done = () => { unlocked = true; localStorage.setItem('unlocked', '1'); msg.textContent = 'Unlocked! Thank you.'; stars(); setTimeout(parentMenu, 1200); };
    const act = button('pbtn', 'Activate', async () => {
      const k = key.value.trim(); if (!k) return;
      if (k.toUpperCase() === CONFIG.TEST_CODE) return done();
      msg.textContent = 'Checking...';
      try {
        const r = await fetch(CONFIG.LICENSE_API, { method: 'POST', headers: { Accept: 'application/json' }, body: new URLSearchParams({ license_key: k, instance_name: 'little-lights-' + Math.random().toString(36).slice(2, 8) }) });
        const d = await r.json();
        if (d.activated || d.valid) { localStorage.setItem('licenseKey', k); done(); }
        else msg.textContent = d.error || 'That key did not work. Please check it and try again.';
      } catch { msg.textContent = 'Could not reach the license server. Please connect to the internet once to activate.'; }
    });
    screen('Unlock', parentMenu, {}, el('div', 'scroll', null, [el('div', 'plist', null, [
      el('p', 'pnote', 'One purchase unlocks every Learn, Play and Pray activity. No subscription. No ads.'), buy, key, act, msg])]));
  }, 'grown');
}
function recordScreen() {
  go(() => {
    const groups = [
      ['Numbers', Array.from({ length: 10 }, (_, i) => String(i + 1))],
      ['Praise', PRAISE],
      ['Letters', Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i))],
      ['Prayers', PRAYERS.map(p => p.text)],
      ...CATS.map(c => [c.name, c.items.map(i => i.w)]),
    ];
    const list = el('div', 'plist');
    list.append(el('p', 'pnote', 'Tap record and speak, then tap stop. Your child will hear your voice instead of the computer voice. Recordings never leave this device.'));
    groups.forEach(([name, phrases]) => { list.append(el('h2', 'ph', name)); phrases.forEach(ph => list.append(recRow(ph))); });
    screen('My voice', parentMenu, {}, el('div', 'scroll', null, [list]));
  }, 'grown');
}
function recRow(phrase) {
  const row = el('div', 'rrow'), label = el('span', 'rlab', phrase.length > 40 ? phrase.slice(0, 38) + '…' : phrase);
  const play = button('rsm', '▶', () => say(phrase)), rec = button('rsm rec', '●', null), del = button('rsm', '✕', async () => { await delRec(phrase); sync(); });
  const sync = () => { const has = recs.has(phrase); row.classList.toggle('has', has); del.style.visibility = has ? 'visible' : 'hidden'; };
  let mr, chunks, active = false;
  rec.onclick = async () => {
    if (active) { mr.stop(); return; }
    try {
      stopSpeech();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mr = new MediaRecorder(stream); chunks = []; active = true; rec.textContent = '■'; rec.classList.add('live');
      mr.ondataavailable = e => chunks.push(e.data);
      mr.onstop = async () => {
        stream.getTracks().forEach(t => t.stop()); active = false; rec.textContent = '●'; rec.classList.remove('live');
        await saveRec(phrase, new Blob(chunks, { type: mr.mimeType || 'audio/webm' })); sync(); say(phrase);
      };
      mr.start();
    } catch { alert('Microphone permission is needed to record your voice.'); }
  };
  row.append(label, play, rec, del); sync(); return row;
}
function privacyScreen() {
  go(() => {
    screen('Privacy', parentMenu, {}, el('div', 'scroll', null, [el('div', 'plist', null, [
      el('p', 'pnote', 'Little Lights collects nothing from your child. No accounts, no ads, no analytics, no trackers, no chat and no links out.'),
      el('p', 'pnote', 'Progress, unlock status and any voice recordings stay on this device. The only time the app uses the internet is to check a license key when you activate the full version.'),
      el('p', 'pnote', 'The grown-ups area is behind a hold-and-sum gate so little fingers cannot reach purchases or settings.'),
    ])]));
  }, 'grown');
}

// ---------- Boot ----------
home();
loadRecs().catch(() => {});
fetch('audio/manifest.json').then(r => r.json()).then(m => {
  manifest = m;
  preload(Object.keys(m).filter(k => /^(\d+|[A-Z])$/.test(k) || PRAISE.includes(k) || Object.values(LINES).includes(k)));
  setTimeout(() => preload(Object.keys(m)), 1500);
}).catch(() => {});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
