// Little Learners: offline-first toddler learning app. No tracking, no ads, no accounts.
// The only network call is the optional license-key check, inside the parent area.

// ---------- Config (edit these when your store is ready) ----------
const CONFIG = {
  FREE_NUMBERS: 3,                 // numbers 1-3 free
  FREE_LETTERS: 5,                 // letters A-E free
  FREE_CATS: ['animals'],          // free vocabulary sets
  FREE_PRAYERS: ['mealtime'],      // free prayers
  PRICE_TEXT: '$3.99, one time',
  BUY_URL: '',                     // e.g. your Lemon Squeezy / Gumroad checkout link
  LICENSE_API: 'https://api.lemonsqueezy.com/v1/licenses/activate', // Lemon Squeezy: public, no secret needed
};

const app = document.getElementById('app');
const PRAISE = ['Great job!', 'Yay!', 'Wonderful!', 'You did it!'];
const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
let unlocked = localStorage.getItem('unlocked') === '1';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rand = a => a[Math.floor(Math.random() * a.length)];

// ---------- Tiny DOM helper ----------
function el(tag, cls, text, kids) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined && text !== null) e.textContent = text;
  if (kids) e.append(...kids);
  return e;
}
function button(cls, text, onclick) { const b = el('button', cls, text); b.onclick = onclick; return b; }

// ---------- Parent voice recordings (IndexedDB, stays on the device) ----------
const recs = new Map(); // phrase -> blob URL
const idb = new Promise(res => {
  const r = indexedDB.open('little-learners', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('rec');
  r.onsuccess = () => res(r.result);
  r.onerror = () => res(null);
});
async function idbDo(mode, fn) {
  const db = await idb; if (!db) return;
  return new Promise(res => { const t = db.transaction('rec', mode); const out = fn(t.objectStore('rec')); t.oncomplete = () => res(out && out.result); t.onerror = () => res(); });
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
// Generated files are decoded into memory so playback starts instantly (no network, no speech-engine warm-up).
let manifest = {}, voice = null, stopCurrent = () => {};
const buffers = new Map();            // key -> Promise<AudioBuffer|null>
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
    buffers.set(key, file
      ? fetch(file).then(r => r.arrayBuffer()).then(b => ctx().decodeAudioData(b)).catch(() => null)
      : Promise.resolve(null));
  }
  return buffers.get(key);
}
function preload(keys) { keys.forEach(k => load(k)); }

function stopSpeech() {
  if (window.speechSynthesis) speechSynthesis.cancel();
  stopCurrent(); stopCurrent = () => {};
}
function say(text) {
  stopSpeech();
  return new Promise(async resolve => {
    let done = false; const fin = () => { if (!done) { done = true; resolve(); } };
    const mine = stopCurrent = () => { done = true; resolve(); };
    const rec = recs.get(text);
    if (rec) {
      const a = new Audio(rec); a.onended = fin; a.onerror = fin; a.play().catch(fin);
      stopCurrent = () => { a.pause(); fin(); }; return;
    }
    const buf = await load(text);
    if (done || stopCurrent !== mine) return fin();      // a newer say() already took over
    if (buf) {
      const c = ctx(); if (c.state === 'suspended') await c.resume();
      const src = c.createBufferSource(); src.buffer = buf; src.connect(c.destination);
      src.onended = fin; stopCurrent = () => { try { src.stop(); } catch {} fin(); };
      src.start(); return;
    }
    if (!window.speechSynthesis) return fin();           // last resort: device voice
    const u = new SpeechSynthesisUtterance(text);
    if (voice) u.voice = voice;
    u.lang = 'en-US'; u.rate = 0.8; u.pitch = 1.3; u.onend = fin; u.onerror = fin;
    speechSynthesis.speak(u); setTimeout(fin, 2000 + text.length * 140);
  });
}

// ---------- Sound effects (generated, no files needed) ----------
function tone(freq, dur = 0.14, type = 'sine', vol = 0.18, when = 0) {
  try {
    const c = ctx(); if (c.state === 'suspended') c.resume();
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + when;
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur);
  } catch { /* audio not available */ }
}
const sfx = {
  pop: () => { tone(520, .1, 'sine', .2); tone(780, .08, 'sine', .12, .04); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, .18, 'triangle', .16, i * .09)),
  nope: () => { tone(300, .12, 'sine', .12); tone(240, .16, 'sine', .1, .1); },
};

function burst(n = 14) {
  for (let i = 0; i < n; i++) {
    const s = el('div', 'confetti', rand(['⭐', '✨', '🎉', '💛', '🌈', '💫']));
    s.style.left = Math.random() * 100 + 'vw';
    s.style.animationDelay = Math.random() * .3 + 's';
    s.style.fontSize = 1.5 + Math.random() * 2 + 'rem';
    document.body.append(s); setTimeout(() => s.remove(), 2200);
  }
}
function shake(node) { node.classList.add('shake'); setTimeout(() => node.classList.remove('shake'), 400); }
function bounce(node) { node.classList.remove('bounce'); void node.offsetWidth; node.classList.add('bounce'); }

// ---------- Instant reactions: every press sparkles, squishes and pops before the finger lifts ----------
const SPARK = ['✨', '⭐', '💛', '🌟', '💫', '🎈'];
document.addEventListener('pointerdown', e => {
  const t = e.target.closest('button, .mascot'); if (!t || t.classList.contains('gear')) return;
  sfx.pop();
  for (let i = 0; i < 5; i++) {
    const p = el('div', 'spark', rand(SPARK)), a = Math.random() * Math.PI * 2, d = 50 + Math.random() * 60;
    p.style.left = e.clientX + 'px'; p.style.top = e.clientY + 'px';
    p.style.setProperty('--dx', Math.cos(a) * d + 'px'); p.style.setProperty('--dy', Math.sin(a) * d - 30 + 'px');
    document.body.append(p); setTimeout(() => p.remove(), 650);
  }
  if (navigator.vibrate) navigator.vibrate(12);
}, { passive: true });

// ---------- Screen plumbing ----------
let run = 0, cleanups = [];
function onLeave(fn) { cleanups.push(fn); }
function go(render) {
  run++; stopSpeech();
  cleanups.forEach(f => f()); cleanups = [];
  document.querySelectorAll('.overlay, .confetti').forEach(n => n.remove());
  app.replaceChildren(); render();
}
function screen(title, back, ...content) {
  const bar = el('div', 'topbar');
  const spacer = el('div'); spacer.style.width = '76px';
  bar.append(button('back', '⬅', back), el('h1', 'title', title), spacer);
  app.append(bar, ...content);
}
const locked = tile => { tile.classList.add('locked'); tile.append(el('span', 'lock', '🔒')); };
function tryLocked(tile) { shake(tile); sfx.nope(); say('Ask a grown-up'); }

// ---------- Home ----------
function home() {
  go(() => {
    const grid = el('div', 'grid home');
    const mk = (icon, label, color, fn) => {
      const t = button('tile hello', null, fn); t.style.setProperty('--c', color);
      t.append(el('span', 'ico', icon), el('span', 'lab', label)); return t;
    };
    grid.append(
      mk('123', 'Numbers', '#2a9d8f', numbersMenu),
      mk('ABC', 'Letters', '#e8508a', () => lettersMenu(LETTERS, 'Letters', home)),
      mk('🐶', 'Words', '#f4a261', wordsMenu),
      mk('🎈', 'Games', '#457b9d', gamesMenu),
      mk('🕊️', 'Faith', '#7b4bd8', faithMenu),
    );
    const gear = button('gear', '⚙️', null);
    holdGate(gear, parentMenu);
    const mascot = el('img', 'mascot'); mascot.src = 'brand/mascot.svg'; mascot.alt = 'Lumi the lamb';
    mascot.onclick = () => { bounce(mascot); sfx.pop(); say('Hi! I am Lumi. Let us learn together!'); };
    app.append(mascot, el('h1', 'hero hello', 'Little Learners'), grid, gear);
  });
}

// ---------- Parent gate: press and hold 3 seconds ----------
function holdGate(node, onPass) {
  let t = null;
  const start = e => {
    e.preventDefault(); node.classList.add('holding');
    t = setTimeout(() => { node.classList.remove('holding'); onPass(); }, 2500);
  };
  const stop = () => { clearTimeout(t); node.classList.remove('holding'); };
  node.addEventListener('pointerdown', start);
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => node.addEventListener(ev, stop));
  node.addEventListener('contextmenu', e => e.preventDefault());
}

// ---------- Numbers ----------
function numbersMenu() {
  go(() => {
    const grid = el('div', 'grid');
    for (let n = 1; n <= 10; n++) {
      const lock = !unlocked && n > CONFIG.FREE_NUMBERS;
      const t = button('tile', String(n), () => lock ? tryLocked(t) : countScreen(n));
      t.style.setProperty('--c', COLORS[n - 1]);
      if (lock) locked(t);
      grid.append(t);
    }
    screen('Numbers', home, grid);
  });
}

function countScreen(n) {
  go(() => {
    const me = run;
    const big = button('big', String(n), () => count());
    const stage = el('div', 'stage');
    const emoji = THINGS[(n - 1) % THINGS.length];
    const objs = [];
    for (let i = 0; i < n; i++) { const o = button('obj', emoji, () => { bounce(o); sfx.pop(); say(String(i + 1)); }); objs.push(o); stage.append(o); }
    const next = button('next', '➡', () => n < 10 && (unlocked || n < CONFIG.FREE_NUMBERS) ? countScreen(n + 1) : (n < 10 ? tryLocked(next) : numbersMenu()));
    screen('Count', numbersMenu, big, stage, el('div', 'nav', null, [next]));
    count();

    // Counts every object aloud, one by one, bouncing each as its number is said.
    async function count() {
      const mine = ++run; cleanups.length = 0; // restart-safe
      objs.forEach(o => o.classList.remove('lit'));
      await sleep(250);
      for (let i = 0; i < n; i++) {
        if (mine !== run) return;
        objs[i].classList.add('lit'); bounce(objs[i]); sfx.pop();
        await say(String(i + 1)); await sleep(40);
      }
      if (mine !== run) return;
      burst(8); sfx.win(); await say(String(n)); if (mine === run) await say(rand(PRAISE));
    }
  });
}

// ---------- Letters (ABC, also used by the faith ABC) ----------
function lettersMenu(set, title, back) {
  go(() => {
    const grid = el('div', 'grid');
    set.forEach((item, i) => {
      const L = String.fromCharCode(65 + i);
      const lock = !unlocked && i >= CONFIG.FREE_LETTERS;
      const t = button('tile', L, () => lock ? tryLocked(t) : letterScreen(set, i, title, back));
      t.style.setProperty('--c', COLORS[i % COLORS.length]);
      if (lock) locked(t);
      grid.append(t);
    });
    screen(title, back, grid);
  });
}
function letterScreen(set, i, title, back) {
  go(() => {
    const L = String.fromCharCode(65 + i), item = set[i];
    const letter = button('big', L + ' ' + L.toLowerCase(), () => speak());
    const pic = button('obj hero-pic', item.e, () => { bounce(pic); speak(); });
    const word = el('p', 'word', item.w);
    const open = j => (j >= 0 && j < 26) ? ((unlocked || j < CONFIG.FREE_LETTERS) ? letterScreen(set, j, title, back) : tryLocked(letter)) : null;
    const nav = el('div', 'nav', null, [button('next', '⬅', () => open(i - 1)), button('next', '➡', () => open(i + 1))]);
    screen(title, () => lettersMenu(set, title, back), letter, el('div', 'stage', null, [pic]), word, nav);
    async function speak() {
      const mine = run; sfx.pop();
      await say(L); if (mine !== run) return; await say(item.w);
    }
    speak();
  });
}

// ---------- Words (vocabulary) ----------
function wordsMenu() {
  go(() => {
    const grid = el('div', 'grid');
    CATS.forEach(c => {
      const lock = !unlocked && !CONFIG.FREE_CATS.includes(c.id);
      const t = button('tile', null, () => lock ? tryLocked(t) : wordsScreen(c));
      t.style.setProperty('--c', c.color);
      t.append(el('span', 'ico', c.icon), el('span', 'lab', c.name));
      if (lock) locked(t);
      grid.append(t);
    });
    screen('Words', home, grid);
  });
}
function wordsScreen(cat) {
  go(() => {
    const grid = el('div', 'grid cards');
    cat.items.forEach(it => {
      const card = button('card', null, () => { bounce(card); sfx.pop(); say(it.w); });
      if (it.c) { const sw = el('span', 'swatch'); sw.style.background = it.c; card.append(sw); }
      else card.append(el('span', 'cardico', it.e));
      card.append(el('span', 'cardlab', it.w));
      grid.append(card);
    });
    screen(cat.name, wordsMenu, grid);
  });
}

// ---------- Games ----------
function gamesMenu() {
  go(() => {
    const grid = el('div', 'grid');
    const a = button('tile', null, findIt), b = button('tile', null, bubbles);
    a.style.setProperty('--c', '#f4a261'); b.style.setProperty('--c', '#118ab2');
    a.append(el('span', 'ico', '🔍'), el('span', 'lab', 'Find it'));
    b.append(el('span', 'ico', '🫧'), el('span', 'lab', 'Bubbles'));
    grid.append(a, b);
    screen('Games', home, grid);
  });
}

function findIt() {
  go(() => {
    const pool = CATS.filter(c => c.items[0].e && (unlocked || CONFIG.FREE_CATS.includes(c.id))).flatMap(c => c.items.filter(i => i.e));
    const q = el('p', 'question'), stage = el('div', 'stage choices');
    screen('Find it', gamesMenu, q, stage);
    let answer;
    const round = async () => {
      const mine = run; stage.replaceChildren();
      const picks = [...pool].sort(() => Math.random() - .5).slice(0, 3);
      answer = rand(picks); q.textContent = `Where is the ${answer.w}?`;
      picks.forEach(p => {
        const b = button('obj choice', p.e, async () => {
          if (p === answer) {
            bounce(b); burst(); sfx.win(); await say(`Yes! ${p.w}!`);
            if (mine === run) { await sleep(500); if (mine === run) round(); }
          } else { shake(b); sfx.nope(); say('Try again'); }
        });
        stage.append(b);
      });
      await say(q.textContent);
    };
    round();
  });
}

function bubbles() {
  go(() => {
    let popped = 0;
    const field = el('div', 'field'), score = el('p', 'score', '0');
    screen('Bubbles', gamesMenu, score, field);
    const spawn = () => {
      const b = button('bubble', null, async () => {
        if (b.dataset.p) return; b.dataset.p = 1; b.classList.add('burst'); sfx.pop();
        score.textContent = ++popped; say(String(popped)); setTimeout(() => b.remove(), 250);
      });
      const size = 90 + Math.random() * 70;
      b.style.cssText = `left:${Math.random() * 82}%;width:${size}px;height:${size}px;animation-duration:${6 + Math.random() * 4}s;--h:${Math.floor(Math.random() * 360)}`;
      field.append(b); setTimeout(() => b.remove(), 11000);
    };
    spawn(); const id = setInterval(spawn, 900);
    onLeave(() => clearInterval(id));
  });
}

// ---------- Faith pack ----------
function faithMenu() {
  go(() => {
    const grid = el('div', 'grid');
    const mk = (icon, label, fn) => { const t = button('tile', null, fn); t.style.setProperty('--c', '#7b4bd8'); t.append(el('span', 'ico', icon), el('span', 'lab', label)); return t; };
    grid.append(
      mk('👼', 'Faith ABC', () => lettersMenu(FAITH_ABC, 'Faith ABC', faithMenu)),
      mk('🙏', 'Prayers', prayersMenu),
      mk('📖', 'Stories', storiesMenu),
      mk('🐘', 'Noah Count', noahMenu),
    );
    screen('Faith', home, grid);
  });
}
function prayersMenu() {
  go(() => {
    const grid = el('div', 'grid');
    PRAYERS.forEach(p => {
      const lock = !unlocked && !CONFIG.FREE_PRAYERS.includes(p.id);
      const t = button('tile', null, () => lock ? tryLocked(t) : prayerScreen(p));
      t.style.setProperty('--c', '#9b5de5'); t.append(el('span', 'ico', p.e), el('span', 'lab', p.name));
      if (lock) locked(t); grid.append(t);
    });
    screen('Prayers', faithMenu, grid);
  });
}
function prayerScreen(p) {
  go(() => {
    const pic = button('obj hero-pic', '🙏', () => { bounce(pic); say(p.text); });
    screen(p.name, prayersMenu, el('div', 'stage', null, [pic]), el('p', 'verse', p.text));
    say(p.text);
  });
}
function storiesMenu() {
  go(() => {
    const grid = el('div', 'grid');
    STORIES.forEach(s => {
      const t = button('tile', null, () => unlocked ? storyScreen(s, 0) : tryLocked(t));
      t.style.setProperty('--c', '#7b4bd8'); t.append(el('span', 'ico', s.e), el('span', 'lab', s.name));
      if (!unlocked) locked(t); grid.append(t);
    });
    screen('Stories', faithMenu, grid);
  });
}
function storyScreen(s, i) {
  go(() => {
    const pg = s.pages[i];
    const pic = button('scene', pg.s, () => { bounce(pic); say(pg.t); });
    const nav = el('div', 'nav', null, [
      button('next', '⬅', () => i > 0 && storyScreen(s, i - 1)),
      button('next', i < s.pages.length - 1 ? '➡' : '🏠', () => i < s.pages.length - 1 ? storyScreen(s, i + 1) : storiesMenu()),
    ]);
    screen(s.name, storiesMenu, pic, el('p', 'verse', pg.t), nav);
    say(pg.t);
  });
}
function noahMenu() {
  go(() => {
    const grid = el('div', 'grid');
    for (let n = 1; n <= 10; n++) {
      const lock = !unlocked && n > CONFIG.FREE_NUMBERS;
      const t = button('tile', String(n), () => lock ? tryLocked(t) : noahCount(n));
      t.style.setProperty('--c', COLORS[n - 1]); if (lock) locked(t); grid.append(t);
    }
    screen("Noah's Animals", faithMenu, grid);
  });
}
function noahCount(n) {
  go(() => {
    const stage = el('div', 'stage'), objs = [];
    for (let i = 0; i < n; i++) { const o = button('obj', NOAH[i], () => { bounce(o); sfx.pop(); say(String(i + 1)); }); objs.push(o); stage.append(o); }
    screen('Noah', noahMenu, button('big', String(n), () => {}), stage);
    (async () => {
      const mine = run; await say('Noah took the animals on the ark.');
      for (let i = 0; i < n; i++) { if (mine !== run) return; bounce(objs[i]); sfx.pop(); await say(String(i + 1)); await sleep(40); }
      if (mine === run) { burst(8); sfx.win(); await say(`${n} animals! ${rand(PRAISE)}`); }
    })();
  });
}

// ---------- Parent area ----------
function parentMenu() {
  go(() => {
    const list = el('div', 'plist');
    list.append(
      unlocked ? el('div', 'pnote ok', '✅ Full version unlocked. Thank you!') : button('pbtn gold', '🔓 Unlock everything (' + CONFIG.PRICE_TEXT + ')', unlockScreen),
      button('pbtn', '🎙️ Record my voice', recordScreen),
      button('pbtn', '🔒 Privacy', privacyScreen),
    );
    if (isLocal) list.append(button('pbtn', unlocked ? '🧪 Dev: lock again' : '🧪 Dev: unlock for testing', () => { unlocked = !unlocked; localStorage.setItem('unlocked', unlocked ? '1' : '0'); parentMenu(); }));
    screen('For grown-ups', home, el('div', 'scroll', null, [list]));
  });
}

function unlockScreen() {
  go(() => {
    const key = el('input', 'pinput'); key.placeholder = 'Paste your license key'; key.autocomplete = 'off';
    const msg = el('p', 'pnote');
    const buy = CONFIG.BUY_URL
      ? el('a', 'pbtn gold', '🛒 Buy the full version (' + CONFIG.PRICE_TEXT + ')') : el('p', 'pnote', 'Purchase link coming soon.');
    if (CONFIG.BUY_URL) { buy.href = CONFIG.BUY_URL; buy.target = '_blank'; buy.rel = 'noopener'; }
    const act = button('pbtn', 'Activate', async () => {
      const k = key.value.trim(); if (!k) return;
      msg.textContent = 'Checking...';
      try {
        const r = await fetch(CONFIG.LICENSE_API, { method: 'POST', headers: { Accept: 'application/json' }, body: new URLSearchParams({ license_key: k, instance_name: 'little-learners-' + Math.random().toString(36).slice(2, 8) }) });
        const d = await r.json();
        if (d.activated || d.valid) { unlocked = true; localStorage.setItem('unlocked', '1'); localStorage.setItem('licenseKey', k); msg.textContent = 'Unlocked! Thank you 💛'; burst(); setTimeout(parentMenu, 1200); }
        else msg.textContent = d.error || 'That key did not work. Please check it and try again.';
      } catch { msg.textContent = 'Could not reach the license server. Please connect to the internet once to activate.'; }
    });
    screen('Unlock', parentMenu, el('div', 'scroll', null, [el('div', 'plist', null, [
      el('p', 'pnote', 'One purchase unlocks all numbers, letters, words, games and the whole Faith pack. No subscription. No ads.'),
      buy, key, act, msg])]));
  });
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
    list.append(el('p', 'pnote', 'Tap 🔴 and speak, then tap ⏹. Your toddler will hear YOUR voice instead of the computer voice. Recordings never leave this device.'));
    groups.forEach(([name, phrases]) => {
      list.append(el('h2', 'ph', name));
      phrases.forEach(ph => list.append(recRow(ph)));
    });
    screen('My voice', parentMenu, el('div', 'scroll', null, [list]));
  });
}
function recRow(phrase) {
  const row = el('div', 'rrow'), label = el('span', 'rlab', phrase.length > 40 ? phrase.slice(0, 38) + '…' : phrase);
  const play = button('rbtn', '▶️', () => say(phrase));
  const rec = button('rbtn', '🔴', null);
  const del = button('rbtn', '🗑️', async () => { await delRec(phrase); sync(); });
  const sync = () => { const has = recs.has(phrase); row.classList.toggle('has', has); del.style.visibility = has ? 'visible' : 'hidden'; };
  let mr, chunks, active = false;
  rec.onclick = async () => {
    if (active) { mr.stop(); return; }
    try {
      stopSpeech();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mr = new MediaRecorder(stream); chunks = []; active = true; rec.textContent = '⏹'; rec.classList.add('live');
      mr.ondataavailable = e => chunks.push(e.data);
      mr.onstop = async () => {
        stream.getTracks().forEach(t => t.stop()); active = false; rec.textContent = '🔴'; rec.classList.remove('live');
        await saveRec(phrase, new Blob(chunks, { type: mr.mimeType || 'audio/webm' })); sync(); say(phrase);
      };
      mr.start();
    } catch { alert('Microphone permission is needed to record your voice.'); }
  };
  row.append(label, play, rec, del); sync(); return row;
}

function privacyScreen() {
  go(() => {
    screen('Privacy', parentMenu, el('div', 'scroll', null, [el('div', 'plist', null, [
      el('p', 'pnote', 'Little Learners collects nothing. There are no accounts, no ads, no analytics and no trackers.'),
      el('p', 'pnote', 'Your progress, unlock status and any voice recordings are stored only on this device. The only time the app uses the internet is to check a license key when you activate the full version.'),
      el('p', 'pnote', 'The parent area is protected by a press-and-hold so little fingers cannot reach purchases or settings.'),
    ])]));
  });
}

// ---------- Boot ----------
home();
loadRecs().catch(() => {});
fetch('audio/manifest.json').then(r => r.json()).then(m => {
  manifest = m;
  preload([...Object.keys(m).filter(k => /^(\d+|[A-Z]|Great job!|Yay!|Wonderful!|You did it!|Try again|Ask a grown-up)$/.test(k))]);
  setTimeout(() => preload(Object.keys(m)), 1500);   // then the rest, quietly in the background
}).catch(() => {}); // recordings load in the background; the app never waits on them
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
