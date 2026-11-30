// Little Lights: offline-first toddler app (Learn · Play · Pray). No tracking, no ads, no accounts, no purchases.
// Follows brand/Little_Lights_Brand_Kit.pdf. Everything is open: there is no locked version.

const CONFIG = {
  SESSION_MINUTES: 15,    // Brand Kit p.19: default 15-minute session, then Mama Hettie says goodbye
};

const app = document.getElementById('app');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rand = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => [...a].sort(() => Math.random() - .5);
const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem('ll.' + k)) ?? d; } catch { return d; } },
  set: (k, v) => localStorage.setItem('ll.' + k, JSON.stringify(v)),
};

// ---------- DOM helpers ----------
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
const I = name => `brand/kit/items/${name}.svg`;
// A picture: brand art if we have it, otherwise an emoji placeholder.
function pic(item, cls = 'art') { return item.i ? img(I(item.i), cls, item.w) : el('span', cls + ' emoji', item.e); }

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

// ---------- Audio: one shared context, everything decoded into memory for instant playback ----------
let manifest = {}, voice = null, stopCurrent = () => {};
const buffers = new Map();
let actx;
const ctx = () => (actx = actx || new (window.AudioContext || window.webkitAudioContext)());

// iPad/iPhone Safari: audio stays muted until it is unlocked *synchronously inside* a touch, and Web Audio
// follows the silent switch unless the page is marked as media playback. Unlock on every touch until it sticks.
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
const SILENT_WAV = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
let unlockedAudio = false;
function unlockAudio() {
  if (typeof unlockPlayer === 'function') unlockPlayer();
  const c = ctx();
  if (c.state !== 'running') c.resume();
  if (!unlockedAudio) {
    const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource();   // a silent blip starts the engine
    s.buffer = b; s.connect(c.destination); s.start(0);
    const a = new Audio(SILENT_WAV); a.setAttribute('playsinline', ''); a.play().catch(() => {}); // media channel: ignore silent switch
  }
  if (c.state === 'running') unlockedAudio = true;
}
['touchstart', 'touchend', 'pointerdown', 'click', 'keydown'].forEach(ev => document.addEventListener(ev, unlockAudio, { capture: true, passive: true }));
// iOS suspends ("interrupted") audio when the app goes to the background; wake it again on return.
document.addEventListener('visibilitychange', () => { if (!document.hidden && actx && actx.state !== 'running') actx.resume().catch(() => {}); });
function pickVoice() {
  const all = (window.speechSynthesis ? speechSynthesis.getVoices() : []).filter(v => v.lang.startsWith('en'));
  voice = all.find(v => /Aria|Jenny|Samantha|Google US/.test(v.name)) || all.find(v => v.lang === 'en-US') || all[0] || null;
}
if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }

// Callback form of decodeAudioData: older iPad Safari does not return a promise from it.
const decode = b => new Promise((ok, no) => { try { const p = ctx().decodeAudioData(b, ok, no); if (p && p.then) p.then(ok, no); } catch (e) { no(e); } });
function loadFile(url) {
  if (!buffers.has(url)) buffers.set(url, fetch(url).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(decode).catch(() => { buffers.delete(url); return null; }));
  return buffers.get(url);
}
const load = key => manifest[key] ? loadFile(manifest[key]) : Promise.resolve(null);
// Preload a few at a time: decoding hundreds of files at once runs iPads out of audio memory.
const preloadQ = [];
let preloading = 0;
function pump() {
  while (preloading < 4 && preloadQ.length) { preloading++; load(preloadQ.shift()).finally(() => { preloading--; pump(); }); }
}
const preload = keys => { preloadQ.push(...keys); pump(); };
// ---------- iPad / iPhone: play voices and sounds through ONE reused <audio> element ----------
// Safari only lets an <audio> element play without a tap after it has played once inside a tap. Reusing a
// single element (unlocked on the "Tap to start" button) is the most reliable way on iOS, and media
// playback is not muted by Silent mode the way Web Audio is.
const IS_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const player = new Audio();
player.setAttribute('playsinline', ''); player.preload = 'auto';
let playerUnlocked = false;
// Must be called synchronously inside a tap. Safari marks the element "user-activated" by the play() call
// itself, so we do not wait for it: later play() calls on the same element are then allowed.
function unlockPlayer() {
  if (playerUnlocked) return;
  playerUnlocked = true;
  player.muted = true; player.src = 'audio/fec3758308.mp3';
  const p = player.play();
  const unmute = () => { player.pause(); player.muted = false; };
  if (p && p.then) p.then(unmute, () => { playerUnlocked = false; player.muted = false; }); else unmute();
}
function playUrl(url, vol = 1) {
  return new Promise(resolve => {
    let done = false, timer;
    const end = () => { if (!done) { done = true; clearTimeout(timer); player.onended = player.onerror = null; resolve(); } };
    player.onended = end; player.onerror = end;
    player.muted = false; player.volume = vol; player.src = url;
    const p = player.play(); if (p && p.catch) p.catch(end);
    stopCurrent = () => { player.pause(); end(); };
    // safety net only: end shortly after the clip's real length (or 9 s if unknown)
    player.onloadedmetadata = () => { clearTimeout(timer); timer = setTimeout(end, (isFinite(player.duration) ? player.duration : 8) * 1000 + 800); };
    timer = setTimeout(end, 9000);
  });
}
function playBuffer(buf, vol = 1) {
  return new Promise(async resolve => {
    const c = ctx(); if (c.state !== 'running') await c.resume().catch(() => {});
    const src = c.createBufferSource(), g = c.createGain(); g.gain.value = vol;
    src.buffer = buf; src.connect(g); g.connect(c.destination); src.onended = resolve; src.start();
    stopCurrent = () => { try { src.stop(); } catch {} resolve(); };
  });
}
function stopSpeech() { if (window.speechSynthesis) speechSynthesis.cancel(); stopCurrent(); stopCurrent = () => {}; }

// say(): parent recording > generated character voice > device voice. Highlights the spoken word if given.
function say(text, hl) {
  stopSpeech();
  if (hl) { hl.classList.add('speaking'); }
  const done = () => hl && hl.classList.remove('speaking');
  return new Promise(async resolve => {
    let fin = false; const end = () => { if (!fin) { fin = true; done(); resolve(); } };
    const mine = stopCurrent = end;
    const rec = recs.get(text);
    if (rec) { const a = new Audio(rec); a.onended = end; a.onerror = end; a.play().catch(end); stopCurrent = () => { a.pause(); end(); }; return; }
    if (IS_IOS && manifest[text]) { await playUrl(manifest[text]); return end(); }   // iOS: media element path
    const buf = await load(text);
    if (fin || stopCurrent !== mine) return end();
    if (buf) { await playBuffer(buf); return end(); }
    if (!window.speechSynthesis) return end();
    const u = new SpeechSynthesisUtterance(text);
    if (voice) u.voice = voice;
    u.lang = 'en-US'; u.rate = .8; u.pitch = 1.3; u.onend = end; u.onerror = end;
    speechSynthesis.speak(u); setTimeout(end, 2000 + text.length * 140);
  });
}
// Real recorded sounds (animals, instruments). CC0, see sounds/LICENSES.md.
async function sound(id, vol = 1) {
  if (IS_IOS) { stopSpeech(); await playUrl(`sounds/${id}.mp3`, vol); return; }
  const buf = await loadFile(`sounds/${id}.mp3`);
  if (!buf) return;
  const c = ctx(); if (c.state !== 'running') await c.resume().catch(() => {});
  const src = c.createBufferSource(), g = c.createGain(); g.gain.value = vol;
  src.buffer = buf; src.connect(g); g.connect(c.destination); src.start();
  await new Promise(r => { src.onended = r; setTimeout(r, Math.min(buf.duration, 3.2) * 1000); });
  try { src.stop(); } catch {}
}

// ---------- Sound effects (generated) ----------
function tone(freq, dur = .14, type = 'sine', vol = .18, when = 0) {
  try {
    const c = ctx(); if (c.state === 'suspended') c.resume();
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + when;
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur);
  } catch {}
}
const midi = n => 440 * Math.pow(2, (n - 69) / 12);
const sfx = {
  pop: () => { tone(520, .1, 'sine', .16); tone(780, .08, 'sine', .09, .04); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, .2, 'triangle', .14, i * .1)),
  soft: () => { tone(392, .14, 'sine', .1); tone(330, .18, 'sine', .08, .1); },   // a gentle "oh", never a buzzer
  chime: () => [1046, 1318, 1568].forEach((f, i) => tone(f, .5, 'sine', .08, i * .08)),
};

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

document.addEventListener('pointerdown', e => {
  const t = e.target.closest && e.target.closest('button, .tapme'); if (!t || t.closest('.gate, .grownup, .nopop')) return;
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
  document.querySelectorAll('.floaty, .spark, .overlay').forEach(n => n.remove());
  document.body.dataset.theme = theme;
  app.replaceChildren(); render();
}
// Sticker-style title (Brand Kit: Poppins, made playful with a white outline and soft shadow).
function title(text) { const t = el('h1', 'title'); t.dataset.text = text; t.textContent = text; return t; }
// Brand Kit p.17: round icon buttons in the same spot on every screen (home top-left, replay top-right).
function screen(name, back, { replay } = {}, ...content) {
  const bar = el('div', 'topbar');
  const h = button('ibtn', null, back); h.append(icon('home')); h.setAttribute('aria-label', 'Back');
  const r = replay ? button('ibtn sun', null, replay) : el('div', 'ibtn ghost');
  if (replay) { r.append(icon('sound')); r.setAttribute('aria-label', 'Hear it again'); }
  bar.append(h, title(name), r);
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
    book: '<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H11v17H5.5A1.5 1.5 0 0 1 4 18.5Zm9-1.5h5.5A1.5 1.5 0 0 1 20 4.5v14a1.5 1.5 0 0 1-1.5 1.5H13Z"/>',
  };
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.classList.add('ico'); s.innerHTML = paths[name]; return s;
}
function host(name, line) {          // a cast member standing in the corner; tap to hear them
  const h = img(C(name), 'host tapme', name);
  h.onclick = () => { hop(h); say(line || LINES[name.split('-')[0]] || rand(PRAISE)); };
  return h;
}
function tile(art, label, color, fn, cls = '') {
  const t = button('tile ' + cls, null, fn); t.style.setProperty('--c', color);
  if (typeof art === 'string') t.append(img(art, 'tart'));
  else t.append(art);
  t.append(el('span', 'tlab', label)); return t;
}

// ---------- Progress (on this device only) + adaptive difficulty ----------
// Each topic remembers its level (choices shown) and which items were missed, so those come back more.
function prog(topic) { return store.get('prog.' + topic, { level: 2, streak: 0, miss: {}, plays: 0 }); }
function record(topic, itemKey, right) {
  const p = prog(topic);
  if (right) { p.streak++; if (p.streak >= 3 && p.level < 4) { p.level++; p.streak = 0; } if (p.miss[itemKey]) p.miss[itemKey]--; }
  else { p.streak = 0; if (p.level > 2) p.level--; p.miss[itemKey] = (p.miss[itemKey] || 0) + 2; }
  store.set('prog.' + topic, p);
  const week = store.get('week', {}); const d = new Date().toISOString().slice(0, 10);
  week[d] = week[d] || {}; week[d][topic] = (week[d][topic] || 0) + 1; store.set('week', week);
}
// Pick the answer, favouring items the child missed before.
function pickTarget(topic, pool, keyOf) {
  const miss = prog(topic).miss, weighted = pool.flatMap(x => Array(1 + (miss[keyOf(x)] || 0)).fill(x));
  return rand(weighted);
}
function choicesFor(topic, pool, target, keyOf) {
  const n = Math.min(prog(topic).level, pool.length);
  return shuffle([target, ...shuffle(pool.filter(x => keyOf(x) !== keyOf(target))).slice(0, n - 1)]);
}

// ---------- Sticker book ----------
async function giveSticker(fromTopic) {
  const have = store.get('stickers', []), left = STICKERS.filter(s => !have.includes(s));
  const s = left.length ? rand(left) : rand(STICKERS);
  if (!have.includes(s)) { have.push(s); store.set('stickers', have); }
  const p = prog(fromTopic); p.plays++; store.set('prog.' + fromTopic, p);
  const ov = el('div', 'overlay reward');
  const card = el('div', 'stickercard', null, [img(I(s), 'stickerart'), el('p', 'stickertext', LINES.sticker)]);
  ov.append(card); document.body.append(ov);
  sfx.chime(); stars(10);
  await say(LINES.sticker);
  await sleep(900);
  ov.remove();
}

// ---------- Session timer (Brand Kit p.19) ----------
let sessionStart = Date.now(), goodbyeShown = false;
setInterval(() => {
  if (!goodbyeShown && Date.now() - sessionStart > CONFIG.SESSION_MINUTES * 60000) { goodbyeShown = true; goodbye(); }
}, 20000);

// ================= HOME: the meadow map =================
function home() {
  go(() => {
    const scene = el('div', 'meadow');
    const logo = img('brand/kit/logo/wordmark.svg', 'homelogo', 'Little Lights');
    const pillars = el('div', 'pillars');
    [['learn', 'Learn', learnMenu, LINES.learn], ['play', 'Play', playMenu, LINES.play], ['pray', 'Pray', prayMenu, LINES.pray]]
      .forEach(([id, label, fn, line]) => {
        const b = button('pillar ' + id, null, async () => { await say(line); fn(); });
        const disc = el('span', 'disc');
        if (id === 'learn') disc.append(el('span', 'blocks', null, [el('i', 'b1', 'A'), el('i', 'b2', 'B'), el('i', 'b3', 'C')]));
        if (id === 'play') disc.append(el('span', 'ball'));
        if (id === 'pray') disc.append(img('brand/kit/logo/mark.svg', 'flame'));
        b.append(disc, el('span', 'plabel', label)); pillars.append(b);
      });
    const pip = img(C('pip'), 'pip tapme', 'Pip the lamb');
    pip.onclick = () => { hop(pip); say(LINES.hello); };
    const book = button('bookbtn', null, stickerBook); book.append(icon('book')); book.setAttribute('aria-label', 'Sticker book');
    const gate = button('gate', null, null); gate.append(icon('lock')); gate.setAttribute('aria-label', 'Grown-ups');
    holdGate(gate, grownUpGate);
    scene.append(logo, pillars, pip, book, gate);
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
function grownUpGate(after = parentMenu) {
  const a = 3 + Math.floor(Math.random() * 6), b = 3 + Math.floor(Math.random() * 6);
  const ov = el('div', 'overlay grownup');
  const lock = el('div', 'gatelock'); lock.append(icon('lock'));
  const box = el('div', 'gatebox', null, [lock, el('h2', null, 'Grown-ups only'), el('p', null, `What is ${a} + ${b}?`)]);
  const row = el('div', 'gateopts');
  shuffle([a + b, a + b + 1, a + b - 2]).forEach(v => row.append(button('gopt', String(v), () => { ov.remove(); if (v === a + b) after(); })));
  box.append(row, button('gclose', 'Not now', () => ov.remove()));
  ov.append(box); document.body.append(ov);
}

// ================= LEARN =================
function learnMenu() {
  go(() => {
    const grid = el('div', 'grid big');
    grid.append(
      tile(C('pip'), 'Animals', '#6CC04A', animalsMeet),
      tile(C('hoot'), 'Sky & Space', '#2E3A59', skyMenu, 'dark'),
      tile(C('pip-wonder'), 'Numbers', '#5EC8F2', numbersMenu),
      tile(C('ellie'), 'Letters', '#FF8FB1', () => lettersMenu(LETTERS, 'Letters', learnMenu)),
      tile(C('pip-giggle'), 'Colors', '#FFC93C', colorsMeet),
      tile(C('dusty'), 'Shapes', '#9FA9C9', shapesMeet),
      tile(I('apple'), 'Words', '#FF7A59', wordsMenu),
    );
    screen('Learn', home, {}, grid);
  });
}

// Generic "Meet" screen: tap each card to hear it, then a big Play button leads into the game.
function meet(titleText, items, { onTap, back, play, hostName, art = it => pic(it), label = it => it.w, theme }) {
  go(() => {
    const grid = el('div', 'grid cards');
    const seen = new Set();
    const playBtn = button('playnow', null, play); playBtn.append(icon('play'), el('span', null, "Let's play!"));
    items.forEach(it => {
      const lab = el('span', 'cardlab', label(it));
      const card = button('card', null, async () => { hop(card); seen.add(it); await onTap(it, lab); if (seen.size >= Math.min(3, items.length)) playBtn.classList.add('ready'); });
      card.append(art(it), lab); grid.append(card);
    });
    screen(titleText, back, {}, grid, playBtn, host(hostName));
  }, theme);
}

// ---------- Animals (Pip meets, Ellie plays) ----------
function animalsMeet() {
  meet('Animals', ANIMALS, {
    back: learnMenu, hostName: 'pip', play: whoSays,
    onTap: async (a, lab) => { await say(a.w, lab); await sound(a.s, .9); await say(`The ${a.w} says ${a.say}!`); },
  });
}
function whoSays() {
  quiz({
    topic: 'animals', titleText: 'Who says that?', back: animalsMeet, hostName: 'ellie', pool: ANIMALS, keyOf: a => a.i,
    ask: async a => { await sound(a.s, .9); await say(`Who says ${a.say}?`); },
    right: a => `Yes! The ${a.w}!`, draw: a => pic(a),
  });
}

// Generic quiz: listen, pick the right card. Choices grow from 2 to 4 as the child succeeds.
function quiz({ topic, titleText, back, hostName, pool, keyOf, ask, right, draw, rounds = 5, theme }) {
  go(() => {
    let done = 0, current;
    const starRow = el('div', 'starrow'), stage = el('div', 'stage choices');
    const paint = () => starRow.replaceChildren(...Array.from({ length: rounds }, (_, i) => el('span', i < done ? 'st on' : 'st', '★')));
    screen(titleText, back, { replay: () => current && ask(current) }, starRow, stage, host(hostName));
    const round = async () => {
      const mine = run; paint();
      current = pickTarget(topic, pool, keyOf);
      const opts = choicesFor(topic, pool, current, keyOf);
      stage.replaceChildren(...opts.map(o => {
        const b = button('choice', null, async () => {
          if (b.dataset.busy) return;
          if (keyOf(o) === keyOf(current)) {
            b.dataset.busy = 1; b.classList.add('right'); hop(b); sfx.win(); stars(5); record(topic, keyOf(o), true);
            done++; paint(); await say(right(o));
            if (mine !== run) return;
            if (done >= rounds) { await giveSticker(topic); if (mine === run) back(); }
            else round();
          } else { wobble(b); sfx.soft(); record(topic, keyOf(current), false); say(LINES.tryAnother); }
        });
        b.append(draw(o)); return b;
      }));
      await ask(current);
    };
    round();
  }, theme);
}

// ---------- Sky & Space (Professor Hoot) ----------
function skyMenu() {
  go(() => {
    const grid = el('div', 'grid big');
    grid.append(
      tile(I('sun'), 'Sun, Moon, Stars', '#5EC8F2', skyMeet),
      tile(I('saturn'), 'The Planets', '#2E3A59', planetsMeet, 'dark'),
      tile(I('rocket'), 'Planet Parade', '#A98BEA', planetParade),
    );
    screen('Sky & Space', learnMenu, {}, grid, host('hoot'));
  }, 'space');
}
function skyMeet() {
  meet('Sun, Moon, Stars', SKY_ITEMS, {
    back: skyMenu, hostName: 'hoot', theme: 'space', play: () => quiz({
      topic: 'sky', titleText: 'Find it!', back: skyMenu, hostName: 'hoot', pool: SKY_ITEMS, keyOf: s => s.i, theme: 'space',
      ask: s => say(`Where is the ${s.w}?`), right: s => `Yes! That's ${s.w}!`, draw: s => pic(s),
    }),
    onTap: async (s, lab) => { await say(s.w, lab); await say(s.f); },
  });
}
function planetsMeet() {
  meet('The Planets', PLANETS, {
    back: skyMenu, hostName: 'hoot', theme: 'space', play: () => quiz({
      topic: 'planets', titleText: 'Find the planet!', back: skyMenu, hostName: 'hoot', pool: PLANETS, keyOf: p => p.i, theme: 'space',
      ask: p => say(Math.random() < .5 ? `Find the ${p.c} planet!` : `Find ${p.w}!`), right: p => `Yes! That's ${p.w}!`, draw: p => pic(p),
    }),
    onTap: async (p, lab) => { await say(p.w, lab); await say(p.f); },
  });
}
// Tap the planets in order from the sun; each one rises up into its orbit with a note.
function planetParade() {
  go(() => {
    let next = 0;
    const track = el('div', 'track', null, [img(I('sun'), 'tsun')]);
    const slots = PLANETS.map(() => el('div', 'tslot'));
    track.append(...slots);
    const tray = el('div', 'tray planets');
    shuffle(PLANETS).forEach(p => {
      const b = button('pbig', null, async () => {
        if (b.disabled) return;
        if (p === PLANETS[next]) {
          b.disabled = true; b.classList.add('gone'); slots[next].append(img(I(p.i), 'tplanet')); hop(slots[next]);
          tone(midi(60 + [0, 2, 4, 5, 7, 9, 11, 12][next]), .35, 'triangle', .14); record('parade', p.i, true);
          next++; await say(p.w);
          if (next === PLANETS.length) { sfx.win(); stars(12); await say(LINES.skyFact); await giveSticker('parade'); skyMenu(); }
        } else { wobble(b); sfx.soft(); await say(`Find ${PLANETS[next].w}!`); }
      });
      b.append(img(I(p.i), 'art')); tray.append(b);
    });
    screen('Planet Parade', skyMenu, { replay: () => say(LINES.planetsOrder) }, track, tray, host('hoot'));
    say(LINES.planetsOrder);
  }, 'space');
}

// ---------- Numbers (Pip) ----------
function numbersMenu() {
  go(() => {
    const grid = el('div', 'grid nums');
    for (let n = 1; n <= 10; n++) {
      const t = button('tile num', String(n), () => countScreen(n));
      t.style.setProperty('--c', COLORS[n - 1]); grid.append(t);
    }
    const play = button('playnow ready', null, howMany); play.append(icon('play'), el('span', null, "Let's play!"));
    screen('Numbers', learnMenu, {}, grid, play, host('pip'));
  });
}
function countScreen(n) {
  go(() => {
    const thing = COUNT_THINGS[(n - 1) % COUNT_THINGS.length];
    const big = button('bignum', String(n), () => count());
    const stage = el('div', 'stage'), objs = [];
    for (let i = 0; i < n; i++) { const o = button('obj', null, () => { hop(o); say(String(i + 1)); }); o.append(img(I(thing.i), 'art')); objs.push(o); stage.append(o); }
    const next = button('rbtn', null, () => n < 10 ? countScreen(n + 1) : numbersMenu()); next.append(icon('next'));
    screen('Count with Pip!', numbersMenu, { replay: () => count() }, big, stage, el('div', 'nav', null, [next]), host('pip'));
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
// Brand Kit p.17 "Activity: count with Pip": spoken question, replay, big answers, stars given never taken.
function howMany() {
  go(() => {
    let done = 0, ask = () => {};
    const ROUNDS = 5;
    const q = el('div', 'qpill'), tray = el('div', 'tray count'), answers = el('div', 'answers'), starRow = el('div', 'starrow');
    const paint = () => starRow.replaceChildren(...Array.from({ length: ROUNDS }, (_, i) => el('span', i < done ? 'st on' : 'st', '★')));
    screen('How many?', numbersMenu, { replay: () => ask() }, q, starRow, tray, answers, host('pip'));
    const round = async () => {
      const mine = run, thing = rand(COUNT_THINGS), lvl = prog('count').level;
      const n = 1 + Math.floor(Math.random() * (lvl + 1));
      const question = `How many ${thing.w}?`;
      q.textContent = question; paint();
      tray.replaceChildren(...Array.from({ length: n }, () => img(I(thing.i), 'tobj')));
      const opts = [n]; while (opts.length < Math.min(lvl, 4)) { const v = 1 + Math.floor(Math.random() * 6); if (!opts.includes(v)) opts.push(v); }
      answers.replaceChildren(...shuffle(opts).map(v => {
        const b = button('ans', String(v), async () => {
          if (b.dataset.busy) return;
          if (v === n) {
            b.dataset.busy = 1; b.classList.add('right'); hop(b); sfx.win(); stars(5); record('count', String(n), true);
            done++; paint(); await say(`You found ${NUM_WORDS[n]} ${thing.w}! Yay!`);
            if (mine !== run) return;
            if (done >= ROUNDS) { await giveSticker('count'); if (mine === run) numbersMenu(); } else round();
          } else { wobble(b); sfx.soft(); record('count', String(n), false); say(LINES.tryAnother); }
        });
        return b;
      }));
      ask = () => say(question);
      await say(question);
    };
    round();
  });
}

// ---------- Letters (Ellie) ----------
function lettersMenu(set, titleText, back) {
  const faith = set !== LETTERS;
  go(() => {
    const grid = el('div', 'grid letters');
    set.forEach((item, i) => {
      const t = button('tile letter', String.fromCharCode(65 + i), () => letterScreen(set, i, titleText, back));
      t.style.setProperty('--c', COLORS[i % COLORS.length]); grid.append(t);
    });
    screen(titleText, back, {}, grid, host('ellie'));
  }, faith ? 'pray' : 'day');
}
function letterScreen(set, i, titleText, back) {
  const faith = set !== LETTERS;
  go(() => {
    const L = String.fromCharCode(65 + i), item = set[i];
    const letter = button('bigletter', L + L.toLowerCase(), () => speak());
    const art = button('obj hero', null, () => { hop(art); speak(); }); art.append(pic(item));
    const word = el('p', 'word', item.w);
    const open = j => (j >= 0 && j < 26) ? letterScreen(set, j, titleText, back) : null;
    const prev = button('rbtn', null, () => open(i - 1)); prev.append(icon('prev'));
    const next = button('rbtn', null, () => open(i + 1)); next.append(icon('next'));
    screen(titleText, () => lettersMenu(set, titleText, back), { replay: () => speak() },
      letter, el('div', 'stage', null, [art]), word, el('div', 'nav', null, [prev, next]), host('ellie'));
    async function speak() { const mine = run; await say(L, letter); if (mine === run) await say(item.w, word); }
    speak();
  }, faith ? 'pray' : 'day');
}

// ---------- Colors (Pip): meet, then "Find red!" ----------
function swatchArt(c) {
  const w = el('span', 'colorart'); w.style.setProperty('--sw', c.c);
  w.append(el('span', 'blot'), img(I(c.i), 'colorobj')); return w;
}
function colorsMeet() {
  meet('Colors', COLOR_ITEMS, {
    back: learnMenu, hostName: 'pip-giggle', art: swatchArt,
    play: () => quiz({ topic: 'colors', titleText: 'Find the color!', back: colorsMeet, hostName: 'pip', pool: COLOR_ITEMS, keyOf: c => c.w,
      ask: c => say(`Find ${c.w}!`), right: c => `Yes! ${c.w}!`, draw: swatchArt }),
    onTap: async (c, lab) => { await say(c.w, lab); },
  });
}

// ---------- Shapes (Dusty): meet, then drag each shape into its home ----------
function shapesMeet() {
  meet('Shapes', SHAPE_ITEMS, {
    back: learnMenu, hostName: 'dusty', play: shapeSort,
    onTap: async (s, lab) => { await say(s.w, lab); },
  });
}
// Brand Kit p.16: tap and drag only. A tap on a shape also works (it flies to its home).
function shapeSort() {
  go(() => {
    const lvl = prog('shapes').level, set = shuffle(SHAPE_ITEMS).slice(0, Math.min(lvl + 1, 4));
    let left = set.length;
    const homes = el('div', 'homes'), pieces = el('div', 'pieces');
    const slotOf = new Map();
    shuffle(set).forEach(s => { const h = el('div', 'slot', null, [img(I(s.i + '-slot'), 'art')]); h.dataset.k = s.i; slotOf.set(s.i, h); homes.append(h); });
    screen('Shape homes', shapesMeet, { replay: () => say(LINES.shapes) }, homes, pieces, host('dusty'));
    const place = async (s, piece) => {
      const h = slotOf.get(s.i); h.classList.add('filled'); h.replaceChildren(img(I(s.i), 'art')); hop(h);
      piece.remove(); sfx.win(); record('shapes', s.i, true); left--;
      await say(`Yes! The ${s.w}!`);
      if (!left) { stars(10); await giveSticker('shapes'); shapesMeet(); }
    };
    set.forEach(s => {
      const p = el('div', 'piece tapme nopop', null, [img(I(s.i), 'art')]);
      let sx = 0, sy = 0, dragging = false, moved = false;
      p.addEventListener('pointerdown', e => { dragging = true; moved = false; sx = e.clientX; sy = e.clientY; p.setPointerCapture(e.pointerId); p.classList.add('lift'); sfx.pop(); say(s.w); });
      p.addEventListener('pointermove', e => {
        if (!dragging) return; const dx = e.clientX - sx, dy = e.clientY - sy;
        if (Math.abs(dx) + Math.abs(dy) > 8) moved = true;
        p.style.transform = `translate(${dx}px, ${dy}px) scale(1.08)`;
      });
      const drop = async e => {
        if (!dragging) return; dragging = false; p.classList.remove('lift');
        const target = document.elementsFromPoint(e.clientX, e.clientY).find(n => n.classList && n.classList.contains('slot'));
        if (!moved || (target && target.dataset.k === s.i)) return place(s, p);   // a tap counts as "put it home"
        p.style.transform = ''; wobble(p); sfx.soft(); record('shapes', s.i, false);
        await say(`Where does the ${s.w} go?`);
      };
      p.addEventListener('pointerup', drop); p.addEventListener('pointercancel', () => { dragging = false; p.style.transform = ''; p.classList.remove('lift'); });
      pieces.append(p);
    });
    say(LINES.shapes);
  });
}

// ---------- Words (Food, Things that go, My Body) ----------
function wordsMenu() {
  go(() => {
    const grid = el('div', 'grid big');
    WORD_SETS.forEach(set => grid.append(tile(I(set.icon), set.name, set.color, () => wordsMeet(set))));
    screen('Words', learnMenu, {}, grid, host('pip'));
  });
}
function wordsMeet(set) {
  meet(set.name, set.items, {
    back: wordsMenu, hostName: 'pip',
    play: () => quiz({ topic: 'words-' + set.id, titleText: 'Find it!', back: () => wordsMeet(set), hostName: 'ellie', pool: set.items, keyOf: x => x.i,
      ask: x => say(`Where is the ${x.w}?`), right: x => `Yes! ${x.w}!`, draw: x => pic(x) }),
    onTap: async (x, lab) => { await say(x.w, lab); if (x.f) await say(x.f); },
  });
}

// ================= PLAY =================
function playMenu() {
  go(() => {
    const grid = el('div', 'grid big');
    grid.append(
      tile(C('leo'), 'Music', '#FFC93C', musicScreen),
      tile(C('leo-brave'), 'Big & Small', '#FF7A59', bigSmall),
      tile(C('ellie-giggle'), 'Match Two', '#FF8FB1', matchPairs),
      tile(I('apple'), 'How many?', '#6CC04A', howMany),
      tile(I('balloon'), 'Bubbles', '#5EC8F2', bubbles),
      tile(I('cow'), 'Who says that?', '#A98BEA', whoSays),
    );
    screen('Play', home, {}, grid, host('leo'));
  });
}

// ---------- Music & Move (Leo): real instruments + "This Little Light of Mine" ----------
function musicScreen() {
  go(() => {
    const row = el('div', 'instruments');
    INSTRUMENTS.forEach(ins => {
      const b = button('instr', null, () => { hop(b); sound(ins.s); });
      b.append(img(I(ins.i), 'art'), el('span', 'cardlab', ins.w)); row.append(b);
    });
    const keys = el('div', 'keys');
    const KEYC = ['#FF7A59', '#FF9A2A', '#FFC93C', '#6CC04A', '#5EC8F2', '#A98BEA', '#FF8FB1', '#FF7A59'];
    [60, 62, 64, 65, 67, 69, 71, 72].forEach((n, i) => {
      const k = button('key', null, () => { hop(k); tone(midi(n), .5, 'triangle', .16); });
      k.style.setProperty('--c', KEYC[i]); k.style.height = (190 - i * 12) + 'px'; keys.append(k);
    });
    const sing = button('playnow ready', null, () => singAlong()); sing.append(icon('play'), el('span', null, "Let's sing!"));
    const lyric = el('div', 'qpill lyric', 'This Little Light of Mine');
    screen('Music', playMenu, {}, row, keys, lyric, sing, host('leo'));
    say(LINES.music);
    async function singAlong() {
      const mine = ++run; await say(LINES.songTime);
      for (let i = 0; i < SONG.lines.length; i++) {
        if (mine !== run) return;
        lyric.textContent = SONG.lines[i];
        SONG.notes[i].forEach((n, j) => tone(midi(n), .3, 'triangle', .11, j * .34));
        await say(SONG.lines[i], lyric);
        await sleep(Math.max(0, SONG.notes[i].length * 340 - 600));
      }
      if (mine === run) { stars(10); await giveSticker('music'); }
    }
  });
}

// ---------- Big & Small (Leo) ----------
function bigSmall() {
  go(() => {
    let done = 0, ask = () => {};
    const ROUNDS = 5;
    const q = el('div', 'qpill'), stage = el('div', 'stage choices bs'), starRow = el('div', 'starrow');
    const paint = () => starRow.replaceChildren(...Array.from({ length: ROUNDS }, (_, i) => el('span', i < done ? 'st on' : 'st', '★')));
    screen('Big & Small', playMenu, { replay: () => ask() }, q, starRow, stage, host('leo'));
    const round = async () => {
      const mine = run, thing = rand(BIG_SMALL), wantBig = Math.random() < .5, line = wantBig ? LINES.bigger : LINES.smaller;
      q.textContent = line; paint();
      stage.replaceChildren(...shuffle([true, false]).map(isBig => {
        const b = button('choice ' + (isBig ? 'isbig' : 'issmall'), null, async () => {
          if (b.dataset.busy) return;
          if (isBig === wantBig) {
            b.dataset.busy = 1; b.classList.add('right'); hop(b); sfx.win(); stars(5); record('bigsmall', wantBig ? 'big' : 'small', true);
            done++; paint(); await say(`Yes! The ${isBig ? 'big' : 'small'} ${thing.replace('-', ' ')}!`);
            if (mine !== run) return;
            if (done >= ROUNDS) { await giveSticker('bigsmall'); if (mine === run) playMenu(); } else round();
          } else { wobble(b); sfx.soft(); record('bigsmall', wantBig ? 'big' : 'small', false); say(LINES.tryAnother); }
        });
        b.append(img(I(thing), 'art')); return b;
      }));
      ask = () => say(line);
      await say(line);
    };
    round();
  });
}

// ---------- Match Two (Ellie): memory pairs, two by two like Noah's ark ----------
function matchPairs() {
  go(() => {
    const pairs = Math.min(prog('match').level + 1, 4) + 1;           // 3 to 5 pairs as the child grows
    const pool = shuffle(ANIMALS).slice(0, pairs);
    const deck = shuffle([...pool, ...pool]);
    let open = [], found = 0, busy = false;
    const grid = el('div', 'memory');
    grid.style.setProperty('--cols', deck.length <= 6 ? 3 : 4);
    deck.forEach(a => {
      const card = button('mcard', null, async () => {
        if (busy || card.classList.contains('up')) return;
        card.classList.add('up'); open.push([card, a]); say(a.w);
        if (open.length < 2) return;
        busy = true;
        const [[c1, a1], [c2, a2]] = open; open = [];
        if (a1 === a2) {
          await sleep(350); c1.classList.add('done'); c2.classList.add('done'); sfx.win(); sound(a1.s, .8); found++; record('match', a1.i, true);
          if (found === pairs) { stars(12); await say(LINES.ellie); await giveSticker('match'); playMenu(); return; }
        } else { await sleep(900); c1.classList.remove('up'); c2.classList.remove('up'); sfx.soft(); }
        busy = false;
      });
      card.append(el('span', 'mback', null, [img('brand/kit/logo/mark.svg', 'mflame')]), el('span', 'mfront', null, [img(I(a.i), 'art')]));
      grid.append(card);
    });
    screen('Match Two', playMenu, {}, grid, host('ellie'));
    say(LINES.matchTwo);
  });
}

function bubbles() {
  go(() => {
    let popped = 0;
    const field = el('div', 'field'), score = el('p', 'score', '0');
    screen('Bubbles', playMenu, {}, score, field);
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
    const grid = el('div', 'grid big');
    grid.append(
      tile(C('dovey-pray'), 'Prayers', '#A98BEA', prayersMenu),
      tile(C('dovey-calm'), 'Feelings', '#CDBDF7', feelingsMenu),
      tile(C('hoot'), 'Stories', '#4FA37A', storiesMenu),
      tile(C('ellie'), 'Faith ABC', '#FF8FB1', () => lettersMenu(FAITH_ABC, 'Faith ABC', prayMenu)),
      tile(C('ellie-giggle'), 'Noah', '#FFC93C', noahMenu),
      tile(C('hettie-pray'), 'Bedtime', '#2E3A59', () => bedtime(PRAYERS.find(p => p.id === 'bedtime')), 'dark'),
    );
    screen('Pray', home, {}, grid);
  }, 'pray');
}
function prayersMenu() {
  go(() => {
    const grid = el('div', 'grid big');
    PRAYERS.forEach(p => grid.append(tile(I(p.i), p.name, '#A98BEA', () => prayerScreen(p))));
    screen('Prayers', prayMenu, {}, grid, host('dovey'));
  }, 'pray');
}
function prayerScreen(p) {
  if (p.id === 'bedtime') return bedtime(p);
  go(() => {
    const d = img(C('dovey-pray'), 'bighost tapme', 'Dovey'); d.onclick = () => { hop(d); say(p.text, verse); };
    const verse = el('p', 'verse', p.text);
    screen(p.name, prayersMenu, { replay: () => say(p.text, verse) }, el('div', 'stage', null, [d]), verse);
    say(p.text, verse);
  }, 'pray');
}
// Feelings with Dovey: name the feeling, then a calm breathing game.
function feelingsMenu() {
  go(() => {
    const grid = el('div', 'grid cards');
    FEELINGS.forEach(f => {
      const lab = el('span', 'cardlab', f.w);
      const card = button('card', null, async () => { hop(card); await say(f.w, lab); await say(f.f); if (f.id === 'calm') breathe(); });
      card.append(img(C(f.id === 'happy' ? 'dovey' : 'dovey-' + f.id), 'art'), lab); grid.append(card);
    });
    const play = button('playnow ready', null, breathe); play.append(icon('play'), el('span', null, 'Breathe with Dovey'));
    screen('Feelings', prayMenu, {}, grid, play);
  }, 'pray');
}
function breathe() {
  go(() => {
    const ring = el('div', 'breath', null, [img(C('dovey-calm'), 'art')]);
    const word = el('div', 'qpill', LINES.breathe);
    screen('Breathe', feelingsMenu, {}, word, el('div', 'stage', null, [ring]));
    (async () => {
      const mine = run; await say(LINES.breathe);
      for (let i = 0; i < 3; i++) {
        if (mine !== run) return;
        word.textContent = LINES.in; ring.classList.add('in'); say(LINES.in); await sleep(3500);
        if (mine !== run) return;
        word.textContent = LINES.out; ring.classList.remove('in'); say(LINES.out); await sleep(3500);
      }
      if (mine === run) { await giveSticker('breathe'); feelingsMenu(); }
    })();
  }, 'pray');
}
// Brand Kit p.17 "Bedtime: prayer with Hettie": night palette, slow narration, one big play button.
function bedtime(p) {
  go(() => {
    const pill = el('div', 'qpill night', 'Thank you, God, for today.');
    const scene = el('div', 'nightscene', null, [img(C('chick-sleepy'), 'chick l'), img(C('hettie-pray'), 'hettie'), img(C('chick-sleepy'), 'chick r')]);
    const play = button('playbig', null, async () => { await say(LINES.snuggle); await say(p.text, pill); }); play.append(icon('play'));
    screen('Bedtime', prayMenu, {}, pill, scene, play);
  }, 'night');
}
function storiesMenu() {
  go(() => {
    const grid = el('div', 'grid big');
    STORIES.forEach(s => grid.append(tile(I(s.i), s.name, '#4FA37A', () => storyScreen(s, 0))));
    screen('Stories', prayMenu, {}, grid, host('hoot'));
  }, 'pray');
}
function storyScreen(s, i) {
  go(() => {
    const pg = s.pages[i];
    const scene = button('storyscene', null, () => { hop(scene); say(pg.t, verse); });
    scene.append(...pg.s.map(x => img(I(x), 'art')));
    const verse = el('p', 'verse', pg.t);
    const prev = button('rbtn', null, () => i > 0 && storyScreen(s, i - 1)); prev.append(icon('prev'));
    const last = i === s.pages.length - 1;
    const next = button('rbtn', null, async () => { if (last) { await giveSticker('story-' + s.id); storiesMenu(); } else storyScreen(s, i + 1); });
    next.append(icon(last ? 'home' : 'next'));
    screen(s.name, storiesMenu, { replay: () => say(pg.t, verse) }, scene, verse, el('p', 'ref', s.ref), el('div', 'nav', null, [prev, next]), host('hoot'));
    say(pg.t, verse);
  }, 'pray');
}
function noahMenu() {
  go(() => {
    const grid = el('div', 'grid nums');
    for (let n = 1; n <= 10; n++) {
      const t = button('tile num', String(n), () => noahCount(n));
      t.style.setProperty('--c', COLORS[n - 1]); grid.append(t);
    }
    screen("Noah's Animals", prayMenu, {}, grid, host('ellie'));
  }, 'pray');
}
function noahCount(n) {
  go(() => {
    const stage = el('div', 'stage'), objs = [];
    for (let i = 0; i < n; i++) {
      const a = ANIMALS.find(x => x.i === NOAH[i]);
      const o = button('obj', null, () => { hop(o); sound(a.s, .8); say(String(i + 1)); });
      o.append(img(I(NOAH[i]), 'art')); objs.push(o); stage.append(o);
    }
    const tell = async () => {
      const mine = ++run; await say(LINES.noah);
      for (let i = 0; i < n; i++) { if (mine !== run) return; hop(objs[i]); await say(String(i + 1)); await sleep(40); }
      if (mine === run) { stars(6); sfx.win(); await say(`${n} ${n === 1 ? 'animal' : 'animals'}!`); }
    };
    screen("Noah's Animals", noahMenu, { replay: tell }, button('bignum', String(n), tell), stage, host('ellie'));
    tell();
  }, 'pray');
}

// ---------- Sticker book ----------
function stickerBook() {
  go(() => {
    const have = store.get('stickers', []);
    const grid = el('div', 'grid stickers');
    STICKERS.forEach(s => {
      const got = have.includes(s);
      const c = button('stk' + (got ? ' got' : ''), null, () => got && hop(c));
      c.append(got ? img(I(s), 'art') : el('span', 'qmark', '?')); grid.append(c);
    });
    screen(`Stickers ${have.length}/${STICKERS.length}`, home, {}, grid, host('pip-giggle', LINES.stickerBook));
    say(LINES.stickerBook);
  });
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

// ================= Grown-ups area (behind the gate) =================
const TOPIC_NAMES = { animals: 'Animal sounds', sky: 'Sun, moon & stars', planets: 'Planets', parade: 'Planet order', count: 'Counting',
  colors: 'Colors', shapes: 'Shapes', 'words-food': 'Food words', 'words-go': 'Things that go', 'words-body': 'My body',
  bigsmall: 'Big & small', match: 'Memory pairs', music: 'Music', breathe: 'Calm breathing' };
function parentMenu() {
  go(() => {
    const list = el('div', 'plist');
    list.append(
      button('pbtn', 'This week', progressScreen),
      button('pbtn', 'Test sound', soundTest),
      button('pbtn', 'Record my voice', recordScreen),
      button('pbtn', 'Privacy', privacyScreen),
      el('p', 'pnote small', `Session timer: ${CONFIG.SESSION_MINUTES} minutes, then Mama Hettie says goodbye. Sounds: CC0 recordings from Freesound via Openverse.`),
    );
    screen('Grown-ups', home, {}, el('div', 'scroll', null, [list]));
  }, 'grown');
}
// Sound check for grown-ups: plays each audio path and shows what the device reports.
function soundTest() {
  go(() => {
    const out = el('pre', 'pnote small'); out.style.whiteSpace = 'pre-wrap';
    const log = t => { out.textContent += t + String.fromCharCode(10); };
    const row = el('div', 'plist', null, [
      button('pbtn', '1. Voice (media player)', () => { unlockAudio(); log('voice...'); playUrl(manifest['Yay!'] || 'audio/fec3758308.mp3').then(() => log('voice finished')); }),
      button('pbtn', '2. Cow (media player)', () => { unlockAudio(); log('cow...'); playUrl('sounds/cow.mp3').then(() => log('cow finished')); }),
      button('pbtn', '3. Beep (Web Audio)', () => { unlockAudio(); sfx.win(); log('beep, audio engine: ' + (actx && actx.state)); }),
      out,
    ]);
    log(`device: ${IS_IOS ? 'iPad/iPhone' : 'other'} | audio engine: ${actx ? actx.state : 'not started'} | voices loaded: ${Object.keys(manifest).length}`);
    screen('Test sound', parentMenu, {}, el('div', 'scroll', null, [row]));
  }, 'grown');
}
function progressScreen() {
  go(() => {
    const week = store.get('week', {}), since = Date.now() - 7 * 864e5, tot = {};
    Object.entries(week).forEach(([d, topics]) => { if (new Date(d).getTime() >= since) Object.entries(topics).forEach(([t, n]) => tot[t] = (tot[t] || 0) + n); });
    const list = el('div', 'plist');
    const rows = Object.entries(tot).sort((a, b) => b[1] - a[1]);
    list.append(el('p', 'pnote', rows.length ? 'Correct answers in the last 7 days. Stored only on this device.' : 'Nothing yet this week. Play together and it will show here.'));
    const max = Math.max(1, ...rows.map(r => r[1]));
    rows.forEach(([t, n]) => {
      const bar = el('div', 'pbar'); bar.style.width = (n / max * 100) + '%';
      const p = prog(t), lvl = el('span', 'plvl', `level ${p.level - 1}`);
      list.append(el('div', 'prow', null, [el('span', 'pname', TOPIC_NAMES[t] || t), el('div', 'ptrack', null, [bar]), el('span', 'pnum', String(n)), lvl]));
    });
    const have = store.get('stickers', []).length;
    list.append(el('p', 'pnote small', `Stickers collected: ${have} of ${STICKERS.length}.`));
    screen('This week', parentMenu, {}, el('div', 'scroll', null, [list]));
  }, 'grown');
}
function recordScreen() {
  go(() => {
    const groups = [
      ['Numbers', Array.from({ length: 10 }, (_, i) => String(i + 1))],
      ['Praise', PRAISE],
      ['Letters', Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i))],
      ['Animals', ANIMALS.map(a => a.w)],
      ['Prayers', PRAYERS.map(p => p.text)],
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
      el('p', 'pnote', 'Little Lights collects nothing from your child. No accounts, no ads, no analytics, no trackers, no chat, no purchases and no links out.'),
      el('p', 'pnote', 'Progress, stickers and any voice recordings stay on this device. The app does not use the internet after it has loaded.'),
      el('p', 'pnote', 'The grown-ups area is behind a hold-and-sum gate so little fingers cannot reach settings.'),
    ])]));
  }, 'grown');
}

// ---------- Boot ----------
// A big "Tap to start" with Pip: the first tap unlocks sound on every browser (required on iPad/iPhone).
function startScreen() {
  go(() => {
    const s = el('div', 'meadow start');
    const pip = img(C('pip'), 'pip', 'Pip the lamb');
    const b = button('startbtn', null, () => { unlockAudio(); home(); setTimeout(() => say(LINES.hello), 150); });
    b.append(icon('play'), el('span', null, 'Tap to start'));
    s.append(img('brand/kit/logo/wordmark.svg', 'homelogo', 'Little Lights'), b, pip);
    app.append(s);
  });
}
startScreen();
loadRecs().catch(() => {});
fetch('audio/manifest.json').then(r => r.json()).then(m => {
  manifest = m;
  // Only the common lines are decoded ahead of time; everything else decodes on first use (iPad memory).
  preload(Object.keys(m).filter(k => /^(\d+|[A-Z])$/.test(k) || PRAISE.includes(k) || Object.values(LINES).includes(k)));
}).catch(() => {});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
