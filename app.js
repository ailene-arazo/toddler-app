// Foxlings: offline-first toddler app (ABC, 123, songs, stories, and the Little Lights faith corner).
// No tracking, no ads, no accounts, no purchases. Look: brand/BRAND-FOX.md and foxlings.css.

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
// A target that floats or moves (bubbles, balloons). iPhone/iPad Safari only fires "click" when the finger lifts on the same
// spot it went down; a rising balloon has moved by then, so the tap is lost. These fire the moment a finger touches.
// The browser's own hit-test is not trusted here (iOS Safari can miss a target that is mid-animation, and Kit's 3D
// corner can sit over the spot where they rise in). Instead one listener for the whole screen looks at where each
// target really is right now and pops the one under the finger, with a little extra room for small fingers.
function touchButton(cls, text, onTouch) {
  const b = el('button', cls, text);
  b._touch = onTouch;
  b.onclick = e => { if (e.detail === 0) onTouch(e); };        // keyboard / switch access only; touch is handled below
  b.addEventListener('contextmenu', e => e.preventDefault());
  return b;
}
function floatTargets(field, sel) {
  const SLOP = 18;
  const hit = (x, y, e) => {
    const r = field.getBoundingClientRect();
    if (x < r.left || x > r.right || y < r.top - 60 || y > r.bottom) return false;
    const list = [...field.querySelectorAll(sel)].filter(b => !b.dataset.p);
    let best = null, bestD = Infinity;
    for (const b of list) {
      const q = b.getBoundingClientRect();
      if (x < q.left - SLOP || x > q.right + SLOP || y < q.top - SLOP || y > q.bottom + SLOP) continue;
      const d = Math.hypot(x - (q.left + q.right) / 2, y - (q.top + q.bottom) / 2);
      if (d < bestD) { bestD = d; best = b; }
    }
    if (!best) return false;
    e.preventDefault(); best._touch(e); return true;
  };
  const onPointer = e => { if (e.button > 0) return; if (e.target.closest && e.target.closest('.topbar')) return; hit(e.clientX, e.clientY, e); };
  const onTouch = e => { if (e.target.closest && e.target.closest('.topbar')) return; for (const t of e.changedTouches) hit(t.clientX, t.clientY, e); };
  const [type, fn] = window.PointerEvent ? ['pointerdown', onPointer] : ['touchstart', onTouch];
  document.addEventListener(type, fn, { capture: true, passive: false });
  onLeave(() => document.removeEventListener(type, fn, { capture: true }));
}
function img(src, cls, alt = '') { const i = el('img', cls); i.src = src; i.alt = alt; i.draggable = false; return i; }
// Cast drawn in the "Backyard Buddies" style (tools/make_buddies.js). Kit the Fox (brand/foxlings/build_kit.py)
// is the guide now and stands in wherever Pip used to: pip, pip-giggle and pip-sleepy all show Kit.
const C = name => name.startsWith('pip') ? 'brand/kit/buddies/kit.svg' : `brand/kit/buddies/${name}.svg`;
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

// iPad/iPhone Safari: audio stays muted until it is unlocked *synchronously inside* a touch.
// Only touchend/click count as a real gesture on iOS (touchstart does not), so unlock there, once.
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
let unlockedAudio = false;
// Throw the audio engine away; the next tap builds a new one. Decoded sounds (AudioBuffers) still work with it.
function freshCtx() { const old = actx; actx = null; unlockedAudio = false; try { if (old && old.state !== 'closed') old.close(); } catch {} }
function unlockAudio() {
  if (typeof unlockPlayer === 'function') unlockPlayer();
  if (actx && actx.state === 'closed') freshCtx();
  const c = ctx();
  if (c.state !== 'running') {
    unlockedAudio = false;
    // An engine iOS "interrupted" sometimes never wakes again: if it does not start, use a new one on the next tap.
    c.resume().then(() => { if (c.state !== 'running' && actx === c) freshCtx(); }, () => { if (actx === c) freshCtx(); });
  }
  if (!unlockedAudio) {
    const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource();   // a silent blip starts the engine
    s.buffer = b; s.connect(c.destination); s.start(0);
  }
  if (c.state === 'running') unlockedAudio = true;
}
['touchend', 'click', 'keydown'].forEach(ev => document.addEventListener(ev, unlockAudio, { capture: true, passive: true }));
// iOS stops audio when the iPad locks, the app goes to the background, a call or Siri comes in, or another app plays
// sound. After that the old engine can say "running" yet stay silent, so start a new one; the next tap unlocks it.
let hiddenAt = 0;
function backFromBackground() { if (IS_IOS && Date.now() - hiddenAt > 1000) { if (actx) freshCtx(); freshPlayer(); } }
document.addEventListener('visibilitychange', () => { if (document.hidden) hiddenAt = Date.now(); else backFromBackground(); });
window.addEventListener('pageshow', e => { if (e.persisted && IS_IOS) { hiddenAt = 0; freshCtx(); freshPlayer(); } });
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
let player, playerUnlocked = false;
// After an interruption iOS can leave the <audio> element dead (play() refused or silent forever): build a new
// one, and the next tap unlocks it again.
function freshPlayer() {
  if (player) { try { player.onended = player.onerror = player.onplaying = player.onloadedmetadata = null; player.pause(); player.removeAttribute('src'); player.load(); } catch {} }
  player = new Audio(); player.setAttribute('playsinline', ''); player.preload = 'auto'; playerUnlocked = false;
}
freshPlayer();
// Must be called synchronously inside a tap. Plays the shortest real clip at volume 0 (NOT muted: muted
// playback does not count as a user-started sound on iOS). The first real sound then follows straight on.
function unlockPlayer() {
  if (playerUnlocked) return;
  playerUnlocked = true;
  player.src = 'audio/fec3758308.mp3'; player.volume = 0;
  const p = player.play();
  const done = () => { if (player.src.endsWith('fec3758308.mp3')) player.pause(); player.volume = 1; };
  if (p && p.then) p.then(done, () => { playerUnlocked = false; player.volume = 1; }); else done();
}
function playUrl(url, vol = 1) {
  return new Promise(resolve => {
    const pl = player;
    let done = false, started = false, viaBuffer = false, timer, startTimer;
    const end = () => { if (!done) { done = true; clearTimeout(timer); clearTimeout(startTimer); pl.onended = pl.onerror = pl.onplaying = pl.onloadedmetadata = null; resolve(); } };
    // The media player would not play (iOS refused it after an interruption): play the same clip through Web Audio,
    // which the tap has just woken, and build a new player for next time.
    const fallback = async () => {
      if (done || started || viaBuffer) return;
      viaBuffer = true; clearTimeout(startTimer); try { pl.pause(); } catch {}
      if (pl === player) freshPlayer();
      const buf = await loadFile(url);
      if (done) return;
      if (!buf) return end();
      clearTimeout(timer); timer = setTimeout(end, buf.duration * 1000 + 800);
      await playBuffer(buf, vol); end();
    };
    pl.onended = end; pl.onerror = fallback; pl.onplaying = () => { started = true; clearTimeout(startTimer); };
    pl.muted = false; pl.volume = vol; pl.src = url;
    const p = pl.play(); if (p && p.catch) p.catch(fallback);
    stopCurrent = () => { try { pl.pause(); } catch {} end(); };
    // safety net only: end shortly after the clip's real length (or 9 s if unknown)
    pl.onloadedmetadata = () => { if (viaBuffer) return; clearTimeout(timer); timer = setTimeout(end, (isFinite(pl.duration) ? pl.duration : 8) * 1000 + 800); };
    timer = setTimeout(end, 9000);
    startTimer = setTimeout(fallback, 2500);   // stuck: never started playing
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

// 3D picture of a letter word (chars3d/things.js), e.g. thing3d({ w: 'Apple', i: 'apple' }). Falls back to pic().
// 3D animal for the Animals topic and its games (chars3d/things.js createAnimal). Many sit on one screen, so they hold still
// until tapped (see mount's `still`). The flat picture shows only while 3D loads or without WebGL.
function animal3d(a, cls = 'art') {
  const box = el('div', cls + ' thing3d animal3d'), flat = pic(a); box.append(flat);
  box.live = live3d(box, flat, lib => lib.createAnimal && lib.createAnimal(a.i), 'idle', true);
  box.tap = () => { if (box.live.stage) box.live.stage.char.tap(); };
  return box;
}
function thing3d(item, cls = 'art') {
  const box = el('div', cls + ' thing3d'), flat = pic(item); box.append(flat);
  box.live = live3d(box, flat, lib => lib.THING_FOR[item.w] && lib.createThing(lib.THING_FOR[item.w]));
  box.tap = () => { if (box.live.stage) box.live.stage.char.tap(); };
  return box;
}

// 3D cast (chars3d/). buddy3d('leo-brave', 'host', alt, { onTap, mood }) shows the flat SVG at once, then swaps in
// the live 3D character when it has loaded. If the device has no WebGL (or the module fails), the SVG simply stays.
// The SVG name picks the 3D species and its mood: -sleepy → sleep, -giggle → dance, -brave → wave, others → idle.
let cast3d = null;
const loadCast3d = () => (cast3d = cast3d || Promise.all([import('./chars3d/kit3d.js'), import('./chars3d/cast.js'), import('./chars3d/things.js')])
  .then(([kit, cast, things]) => ({ mount: kit.mount, create: cast.create, createThing: things.createThing, THING_FOR: things.THING_FOR, createAnimal: things.createAnimal }))
  .catch(e => { console.warn('3D cast unavailable', e); return null; }));
// Live 3D stage inside `box`, built by make(lib) once the 3D code has loaded; `fallback` stays if it can't.
// Returns a handle whose .stage appears later (null until then, or forever without WebGL).
function live3d(box, fallback, make, mood = 'idle', still = false) {
  const h = { stage: null }, myScreen = screenNo;
  loadCast3d().then(lib => {
    if (!lib || myScreen !== screenNo || !box.isConnected) return;
    const obj = make(lib); if (!obj) return;
    h.stage = lib.mount(box, obj, { mood, tappable: false, still });
    if (!h.stage) return;
    const st = h.stage;      // keep the flat picture until the 3D one has drawn, then cross-fade (no blank gap)
    (st.ready || Promise.resolve()).then(() => { if (h.stage !== st) return; box.classList.add('live3d'); if (fallback) { fallback.classList.add('fadeout'); setTimeout(() => fallback.remove(), 380); } });
  });
  onLeave(() => { if (h.stage) h.stage.dispose(); h.stage = null; });
  return h;
}
const MOOD_OF = { sleepy: 'sleep', giggle: 'dance', brave: 'wave' };
function buddy3d(svgName, cls, alt, { onTap, mood, still } = {}) {
  const [species, feel] = svgName.split('-');
  const box = el('div', cls + ' buddy3d tapme'); box.setAttribute('role', 'img'); box.setAttribute('aria-label', alt || species);
  box.style.aspectRatio = species === 'kit' ? '276 / 284' : '250 / 282';
  const flat = img(C(svgName), 'flat', alt || species); box.append(flat);
  const h = live3d(box, flat, lib => lib.create(species), mood || MOOD_OF[feel] || 'idle', still);
  box.onclick = () => { if (h.stage) h.stage.char.tap(); else hop(box); onTap && onTap(); };
  box.live = h;
  return box;
}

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
let run = 0, cleanups = [], screenNo = 0;   // run also bumps when speech restarts; screenNo only when the screen changes
const onLeave = fn => cleanups.push(fn);
function go(render, theme = 'day') {
  run++; screenNo++; stopSpeech();
  cleanups.forEach(f => f()); cleanups = [];
  document.querySelectorAll('.floaty, .spark, .overlay, .lltoast').forEach(n => n.remove());
  document.body.dataset.theme = theme;
  skyFor(theme);
  app.replaceChildren(); render();
}

// ---------- Little Lights sky (faith screens) ----------
// A calm sky behind every Pray screen: a beam of warm light, a cloud bank, a dove that glides by now and then,
// and one star for every prayer, story or feeling the child finishes. Stars are saved, so the sky fills up over days.
const MAX_LIGHTS = 80;
function skyFor(theme) {
  const want = theme === 'pray' || theme === 'night';
  let sky = document.querySelector('.llsky');
  if (!want) { if (sky) sky.remove(); return; }
  if (!sky) {
    sky = el('div', 'llsky'); sky.setAttribute('aria-hidden', 'true');
    sky.append(el('div', 'llbeam'), img(I('bird'), 'lldove'));
    store.get('lights', []).forEach(l => sky.append(starNode(l)));
    document.body.prepend(sky);
  }
  sky.classList.toggle('night', theme === 'night');
}
function starNode(l, fresh = false) {
  const s = el('span', 'llstar' + (fresh ? ' fresh' : ''));
  s.style.left = l.x + '%'; s.style.top = l.y + '%';
  s.style.setProperty('--sz', l.s + 'px');
  s.style.setProperty('--tw', (6 + (l.x * 7 + l.y * 3) % 6) + 's');        // each star twinkles at its own slow pace
  s.style.setProperty('--td', -((l.x * 13 + l.y) % 9) + 's');
  return s;
}
// One light per prayer/story/feeling per day, so replaying a prayer doesn't flood the sky.
async function addLight(key) {
  const day = new Date().toISOString().slice(0, 10);
  const lights = store.get('lights', []);
  if (lights.some(l => l.k === key && l.d === day)) return;
  const l = { k: key, d: day, x: Math.round(6 + Math.random() * 88), y: Math.round(4 + Math.random() * 56), s: 10 + Math.floor(Math.random() * 9) };
  lights.push(l); store.set('lights', lights.slice(-MAX_LIGHTS));
  const sky = document.querySelector('.llsky');
  if (sky) { const old = sky.querySelectorAll('.llstar'); if (old.length >= MAX_LIGHTS) old[0].remove(); sky.append(starNode(l, true)); }
  const toast = el('div', 'lltoast', LINES.lightAdded); document.body.append(toast);
  sfx.chime();
  await say(LINES.lightAdded);
  await sleep(600); toast.remove();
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
    pencil: '<path d="M4 20l1.2-4.6L15.8 4.8a2 2 0 0 1 2.8 0l.6.6a2 2 0 0 1 0 2.8L8.6 18.8Z"/>',
    balloon: '<path d="M12 2.5c3.9 0 6.5 3 6.5 6.6 0 3.9-3.2 7.4-5.6 8.2l.9 1.7h-3.6l.9-1.7C8.7 16.5 5.5 13 5.5 9.1 5.5 5.5 8.1 2.5 12 2.5Z"/><path d="M12 19.5c0 1.5-1.5 1.5-1.5 3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
    puzzle: '<path d="M10 3.5a2 2 0 0 1 4 0V5h4a1 1 0 0 1 1 1v4h-1.5a2 2 0 0 0 0 4H19v4a1 1 0 0 1-1 1h-4v-1.5a2 2 0 0 0-4 0V19H6a1 1 0 0 1-1-1v-4h1.5a2 2 0 0 0 0-4H5V6a1 1 0 0 1 1-1h4Z"/>',
    book: '<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H11v17H5.5A1.5 1.5 0 0 1 4 18.5Zm9-1.5h5.5A1.5 1.5 0 0 1 20 4.5v14a1.5 1.5 0 0 1-1.5 1.5H13Z"/>',
    openbook: '<path d="M12 6.2C9.6 4.6 6.4 4 3 4.3v14.4c3.4-.3 6.6.3 9 1.9 2.4-1.6 5.6-2.2 9-1.9V4.3c-3.4-.3-6.6.3-9 1.9Zm-1 2v9.6c-1.9-.8-4.1-1.2-6.4-1.2V6.2c2.3 0 4.5.6 6.4 2Zm2 0c1.9-1.4 4.1-2 6.4-2v10.4c-2.3 0-4.5.4-6.4 1.2Z"/>',
    note: '<ellipse cx="8" cy="18" rx="4.2" ry="3.4" transform="rotate(-20 8 18)"/><rect x="10.4" y="3" width="2.4" height="15" rx="1.2"/><path d="M11.6 3c4 1.2 6.6 3.6 6 8-1-2.6-3.2-3.8-6-3.8Z"/>',
    candle: '<path d="M12 2.5c2.2 2.4 3.2 4.2 3.2 5.8a3.2 3.2 0 0 1-6.4 0c0-1.6 1-3.4 3.2-5.8Z"/><rect x="8.5" y="12" width="7" height="9.5" rx="2"/>',
    star: '<path d="M12 2.8c.8 0 1.2 4.6 2.4 5.5s5.9.4 6.2 1.3-3.4 3.6-3.8 5 1.6 5.6.9 6.2-4.6-2.3-5.7-2.3-5 2.9-5.7 2.3 1.4-4.8.9-6.2-4.1-4.1-3.8-5 5-.4 6.2-1.3S11.2 2.8 12 2.8Z"/>',
    study: '<rect x="3" y="3.5" width="8" height="8" rx="2.4"/><rect x="13" y="3.5" width="8" height="8" rx="2.4"/><rect x="8" y="12.5" width="8" height="8" rx="2.4"/>',
    gamepad: '<path d="M7 6.5h10a5.5 5.5 0 0 1 5.3 7l-.9 3.3a2.6 2.6 0 0 1-4.4 1.1L14.8 16H9.2L7 17.9a2.6 2.6 0 0 1-4.4-1.1l-.9-3.3A5.5 5.5 0 0 1 7 6.5Zm.2 3.2v1.6H5.6v1.8h1.6v1.6H9v-1.6h1.6v-1.8H9V9.7Zm9.3.1a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4Zm-2.2 2.4a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4Z"/>',
    parents: '<circle cx="8.5" cy="7.5" r="3.6"/><circle cx="16.6" cy="9" r="2.9"/><path d="M2 20.5c0-4 2.9-6.6 6.5-6.6s6.5 2.6 6.5 6.6Zm13.6 0c.2-2.3-.4-4.2-1.4-5.6.8-.5 1.6-.7 2.4-.7 2.9 0 5 2.4 5.4 6.3Z"/>',
    medal: '<path d="M7.5 2.5h3.2l2 4.2-2.6 2.2Zm9 0h-3.2l-1.1 2.3 1.9 3.9 2.4-1.8Z"/><circle cx="12" cy="14.5" r="6.6"/>',
  };
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.classList.add('ico'); s.innerHTML = paths[name]; return s;
}
function host(name, line) {          // a cast member standing in the corner; tap to hear them
  return buddy3d(name, 'host', name.split('-')[0], { onTap: () => say(line || LINES[name.split('-')[0]] || rand(PRAISE)) });
}
function tile(art, label, color, fn, cls = '') {
  const t = button('tile ' + cls, null, fn); t.style.setProperty('--c', color);
  const buddy = typeof art === 'string' && /buddies\/([a-z-]+)\.svg$/.exec(art);
  if (buddy) t.append(buddy3d(buddy[1], 'tart', label, { still: true }));   // tiles hold still; only the host animates
  else if (typeof art === 'string') t.append(img(art, 'tart'));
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

// ================= HOME: Kit, the logo, the section buttons and the bottom nav (brand/foxlings-brand.html) =================
function wordmark(cls = '') {
  const w = el('h1', 'wordmark ' + cls); w.setAttribute('aria-label', 'Foxlings');
  [...'Foxlings'].forEach(ch => w.append(el('span', null, ch))); return w;
}
function doodles(box) {
  [['1 2 3', '6%', '8%'], ['a b c', '82%', '6%'], ['A B', '4%', '58%'], ['♪', '90%', '44%'], ['★', '12%', '34%']]
    .forEach(([t, x, y]) => { const d = el('span', 'doodle', t); d.style.left = x; d.style.top = y; box.append(d); });
}
// Picture door: the guide who lives behind a button, with a small badge saying what's inside, so non-readers can choose.
function door(who, badge) {
  const d = el('span', 'door'); d.append(img(C(who), 'doorart', ''));
  const b = el('span', 'badge'); if (typeof badge === 'string') b.textContent = badge; else b.append(badge);
  d.append(b); return d;
}
function sectionPill(cls, pic, label, fn, line) {
  const b = button('pill ' + cls, null, async () => { if (line) await say(line); fn(); });
  const p = el('span', 'pic' + (pic.classList && pic.classList.contains('door') ? ' haspic' : '')); if (typeof pic === 'string') p.textContent = pic; else p.append(pic);
  b.append(p, el('span', null, label)); return b;
}
function tabbar(active) {
  const bar = el('nav', 'tabbar');
  const tab = (id, ico, label, fn) => { const t = button('tab' + (id === active ? ' on' : ''), null, fn); t.append(icon(ico), el('span', null, label)); return t; };
  const parents = tab('parents', 'parents', 'PARENTS', null);
  parents.setAttribute('aria-label', 'Grown-ups: hold for 3 seconds'); holdGate(parents, grownUpGate);
  bar.append(tab('study', 'study', 'STUDY', home), tab('play', 'gamepad', 'PLAY', playMenu), parents, tab('awards', 'medal', 'AWARDS', stickerBook));
  return bar;
}
function home() {
  go(() => {
    const page = el('div', 'foxhome');
    doodles(page);
    const kit = buddy3d('kit', 'kit', 'Kit the Fox', { mood: 'wave', onTap: () => say(LINES.hello) });
    const tag = el('p', 'tagline'); tag.innerHTML = 'LETTERS <b>•</b> NUMBERS <b>•</b> BEATS';
    const hero = el('div', 'foxhero', null, [kit, el('div', 'brand', null, [wordmark(), tag])]);
    const sections = el('div', 'sections', null, [
      sectionPill('p-violet', door('ellie', 'ABC'), 'ABC & Letters', () => lettersMenu(LETTERS, 'Letters', home), LINES.learn),
      sectionPill('p-coral', door('dusty', '123'), '123 & Counting', numbersMenu, LINES.learn),
      sectionPill('p-teal', door('leo-giggle', icon('note')), 'Phonics Songs', phonicsScreen),
      sectionPill('p-yellow', door('hoot-wonder', icon('openbook')), 'Story Beats', storiesMenu),
      sectionPill('p-light', door('dovey-pray', icon('candle')), 'Little Lights', prayMenu, LINES.pray),
      sectionPill('p-light', door('chick-giggle', icon('star')), 'More to learn', learnMenu, LINES.learn),
    ]);
    page.append(hero, sections);
    app.append(page, tabbar('study'));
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
  // The sum is written in words (pre-readers can't read it) and has 6 two-digit choices, so a lucky tap passes 1 time in 6.
  const WORDS = ['', '', '', '', '', '', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen'];
  const a = 11 + Math.floor(Math.random() * 5), b = 6 + Math.floor(Math.random() * 4), sum = a + b;
  const ov = el('div', 'overlay grownup');
  const lock = el('div', 'gatelock'); lock.append(icon('lock'));
  const box = el('div', 'gatebox', null, [lock, el('h2', null, 'Grown-ups only'), el('p', null, `What is ${WORDS[a]} plus ${WORDS[b]}?`)]);
  const row = el('div', 'gateopts');
  shuffle([sum, sum + 1, sum - 1, sum + 2, sum - 2, sum + 10]).forEach(v => row.append(button('gopt', String(v), () => { ov.remove(); if (v === sum) after(); })));
  box.append(row, button('gclose', 'Not now', () => ov.remove()));
  ov.append(box); document.body.append(ov);
}

// ================= LEARN =================
// Chips for the letter-game tiles. The Learn tiles use pictures in brand/kit/items/, matching the Play tiles.
const chip = (txt, bg, cls = '') => { const c = el('span', 'chip ' + cls, txt); c.style.background = bg; return c; };
function learnMenu() {
  go(() => {
    const grid = el('div', 'grid big');
    grid.append(
      tile(C('pip'), 'Animals', '#FF6B1A', animalsMeet),
      tile(C('hoot'), 'Sky & Space', '#6A3FD6', skyMenu, 'dark'),
      tile(I('number-blocks'), 'Numbers', '#00E5C8', numbersMenu),
      tile(I('letter-blocks'), 'Letters', '#FF407D', () => lettersMenu(LETTERS, 'Letters', learnMenu)),
      tile(I('palette'), 'Colors', '#FFD123', colorsMeet),
      tile(I('shapes'), 'Shapes', '#8A3FFC', shapesMeet),
      tile(I('apple'), 'Words', '#FF8A3D', wordsMenu),
      tile(C('hettie'), 'Read with Hettie', '#8A3FFC', readMenu),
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
      const pict = art(it);
      const card = button('card', null, async () => { hop(card); pict.tap && pict.tap(); seen.add(it); await onTap(it, lab); if (seen.size >= Math.min(3, items.length)) playBtn.classList.add('ready'); });
      card.append(pict, lab); grid.append(card);
    });
    screen(titleText, back, {}, grid, playBtn, host(hostName));
  }, theme);
}

// ---------- Animals (Pip meets, Ellie plays) ----------
function animalsMeet() {
  meet('Animals', ANIMALS, {
    back: learnMenu, hostName: 'pip', play: whoSays, art: a => animal3d(a),
    onTap: async (a, lab) => { await say(a.w, lab); await sound(a.s, .9); await say(`The ${a.w} says ${a.say}!`); },
  });
}
function whoSays() {
  quiz({
    topic: 'animals', titleText: 'Who says that?', back: animalsMeet, hostName: 'ellie', pool: ANIMALS, keyOf: a => a.i,
    ask: async a => { await sound(a.s, .9); await say(`Who says ${a.say}?`); },
    right: a => `Yes! The ${a.w}!`, draw: a => animal3d(a),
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
      tile(I('sun'), 'Sun, Moon, Stars', '#00E5C8', skyMeet),
      tile(I('saturn'), 'The Planets', '#4B2FB0', planetsMeet, 'dark'),
      tile(I('rocket'), 'Planet Parade', '#A574FF', planetParade),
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
    const extra = [];
    if (!faith) { const play = button('playnow ready', null, async () => { await say(LINES.letterGames); letterGames(); }); play.append(icon('play'), el('span', null, "Let's play!")); extra.push(play); }
    screen(titleText, back, {}, grid, ...extra, host('ellie'));
  }, faith ? 'pray' : 'day');
}
function letterScreen(set, i, titleText, back) {
  const faith = set !== LETTERS;
  go(() => {
    const L = String.fromCharCode(65 + i), item = set[i];
    const letter = button('bigletter', L + L.toLowerCase(), () => speak());
    const pict = faith ? pic(item) : thing3d(item);
    const art = button('obj hero', null, () => { if (pict.live && pict.live.stage) pict.tap(); else hop(art); speak(); }); art.append(pict);
    const word = el('p', 'word', item.w);
    const open = j => (j >= 0 && j < 26) ? letterScreen(set, j, titleText, back) : null;
    const prev = button('rbtn side', null, () => open(i - 1)); prev.append(icon('prev')); prev.setAttribute('aria-label', 'Previous letter');
    const next = button('rbtn side', null, () => open(i + 1)); next.append(icon('next')); next.setAttribute('aria-label', 'Next letter');
    if (i === 0) prev.classList.add('off');
    if (i === 25) next.classList.add('off');
    const body = el('div', 'letterview', null, [
      letter, el('div', 'letterrow', null, [prev, art, next]), word]);
    if (!faith) {        // play with THIS letter: trace it, pop it, build it
      const here = () => letterScreen(set, i, titleText, back);
      const g = (ic, c, label, fn) => { const b = button('lgame', null, fn); b.style.setProperty('--c', c); b.append(icon(ic)); b.setAttribute('aria-label', label); return b; };
      body.append(el('div', 'lgames', null, [
        g('pencil', '#00E5C8', 'Trace ' + L, () => traceScreen(L, here)),
        g('balloon', '#FFD123', 'Pop the balloons', () => balloonPop(L, here)),
        g('puzzle', '#FF6B1A', 'Letter puzzle', () => puzzleScreen(L, here)),
      ]));
    }
    screen(titleText, () => lettersMenu(set, titleText, back), { replay: () => speak() }, body, host('ellie'));
    async function speak() { const mine = run; await say(L, letter); if (mine === run) await say(item.w, word); }
    speak();
  }, faith ? 'pray' : 'day');
}

// ---------- Letter games (Ellie): trace, pop the balloons, build the letter, find it, big & little ----------
const SVGNS = 'http://www.w3.org/2000/svg';
function svgEl(tag, attrs = {}, kids = []) { const n = document.createElementNS(SVGNS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); n.append(...kids); return n; }
const LKEYS = LETTERS.map((_, i) => String.fromCharCode(65 + i));
const letterItem = L => LETTERS[L.charCodeAt(0) - 65];
const nextLetter = L => LKEYS[(L.charCodeAt(0) - 64) % 26];
const STROKE_HUES = ['#FF6B1A', '#00C4AB', '#00C4AB', '#FF407D', '#FFD123'];
const BALLOON_HUES = ['#FF407D', '#00E5C8', '#FFD123', '#A574FF', '#FF6B1A', '#FF6B1A', '#00E5C8'];
const LBOX = '-8 -8 116 116';                       // letters are drawn on a 100 x 100 grid, plus room for the thick pen
const pts2str = pts => pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
let measurer;
// Turn one stroke (an SVG path) into evenly spaced points, so we can follow a finger along it or cut it into pieces.
function samplePath(d, step = 2.5) {
  if (!measurer) { measurer = svgEl('svg', { width: 1, height: 1, style: 'position:absolute;left:-99px;top:-99px' }); document.body.append(measurer); }
  const p = svgEl('path', { d }); measurer.append(p);
  const len = p.getTotalLength(), n = Math.max(2, Math.ceil(len / step)), pts = [];
  for (let i = 0; i <= n; i++) { const q = p.getPointAtLength(len * i / n); pts.push([q.x, q.y]); }
  p.remove(); return pts;
}
// Small pictures for the game tiles.
function letterArt(L, mode) {
  const s = svgEl('svg', { viewBox: LBOX, class: 'lart ' + mode });
  LETTER_STROKES[L].forEach((d, i) => s.append(svgEl('path', mode === 'pieces' ? { d, stroke: STROKE_HUES[i % STROKE_HUES.length] } : { d })));
  return s;
}
function balloonEl(txt, color) { const b = el('span', 'balloon', null, [el('span', 'bl', txt)]); b.style.setProperty('--b', color); return b; }
const gameArt = {
  trace: () => letterArt('A', 'dash'),
  balloons: () => el('div', 'tart-row', null, [balloonEl('a', '#FF407D'), balloonEl('A', '#00E5C8')]),
  puzzle: () => letterArt('E', 'pieces'),
  find: () => el('div', 'tart-row', null, [chip('B', '#FFFFFF', 'ltr'), chip('D', '#FFE680', 'ltr glow')]),
  match: () => el('div', 'tart-row', null, [chip('G', '#FFFFFF', 'ltr'), chip('g', '#FFFFFF', 'ltr')]),
  read: () => el('div', 'tart-row', null, [chip('c', '#FFFFFF', 'ltr'), chip('a', '#FFFFFF', 'ltr'), chip('t', '#FFFFFF', 'ltr')]),
};
function letterGames() {
  go(() => {
    const seq = k => LKEYS[store.get(k, 0) % 26];          // trace and puzzle walk through the alphabet, A to Z
    const grid = el('div', 'grid big');
    grid.append(
      tile(gameArt.trace(), 'Trace', '#00E5C8', () => traceScreen(seq('trace.next'), letterGames, true)),
      tile(gameArt.balloons(), 'Pop the balloons', '#FFD123', () => balloonPop(pickTarget('balloons', LKEYS, x => x), letterGames)),
      tile(gameArt.puzzle(), 'Letter puzzle', '#FF6B1A', () => puzzleScreen(seq('puzzle.next'), letterGames, true)),
      tile(gameArt.find(), 'Find the letter', '#FF407D', () => findLetter(letterGames)),
      tile(gameArt.match(), 'Big & little', '#8A3FFC', () => letterMatch(letterGames)),
      tile(gameArt.read(), 'Read words', '#00E5C8', readMenu),
    );
    screen('Letter games', () => lettersMenu(LETTERS, 'Letters', learnMenu), {}, grid, host('ellie'));
  });
}

// Trace: follow the dots with a finger, one stroke at a time, starting at the big glowing dot.
let tracedThisSession = 0;
function traceScreen(L, back, inOrder = false) {
  go(() => {
    const strokes = LETTER_STROKES[L].map(d => samplePath(d));
    const board = svgEl('svg', { viewBox: LBOX, class: 'traceboard nopop' });
    strokes.forEach(pts => board.append(svgEl('polyline', { points: pts2str(pts), class: 'tguide' })));
    const dots = svgEl('g', { class: 'tdots' }), ink = svgEl('g'), ghost = svgEl('circle', { r: 5, class: 'tghost' });
    const pen = svgEl('circle', { r: 8, class: 'tpen' });
    board.append(dots, ink, ghost, pen);
    const badge = el('div', 'tracepic', null, [pic(letterItem(L)), el('span', 'tracelab', L + ' ' + L.toLowerCase())]);
    const next = button('rbtn', null, () => traceScreen(nextLetter(L), back, inOrder)); next.append(icon('next')); next.setAttribute('aria-label', 'Next letter');
    const line = `Let's trace ${L}!`;
    screen('Trace ' + L, back, { replay: () => { say(line); demo(); } },
      el('div', 'stage trace', null, [badge, board]), el('div', 'nav', null, [next]), host('ellie'));
    let si = 0, pi = 0, live, drawing = false, finished = false, demoRun = 0;
    const TOL = 15, AHEAD = 14;
    const setPen = ([x, y]) => { pen.setAttribute('cx', x); pen.setAttribute('cy', y); };
    function setup() {
      const pts = strokes[si]; pi = 0;
      live = svgEl('polyline', { points: pts2str(pts.slice(0, 1)), class: 'tink', stroke: STROKE_HUES[si % STROKE_HUES.length] }); ink.append(live);
      dots.replaceChildren(...pts.filter((_, k) => k % 4 === 2).map(([x, y]) => svgEl('circle', { cx: x, cy: y, r: 2.3 })));
      const end = pts[pts.length - 1];
      dots.append(svgEl('circle', { cx: end[0], cy: end[1], r: 4, class: 'tend' }));
      setPen(pts[0]);
    }
    // Show the way: a little dot glides along the stroke.
    function demo() {
      if (finished || reduceMotion) return;
      const mine = ++demoRun, pts = strokes[si], t0 = performance.now(), dur = Math.max(900, pts.length * 22);
      ghost.style.opacity = 1;
      const step = now => {
        if (mine !== demoRun || drawing) { ghost.style.opacity = 0; return; }
        const k = Math.min(pts.length - 1, Math.floor((now - t0) / dur * pts.length));
        ghost.setAttribute('cx', pts[k][0]); ghost.setAttribute('cy', pts[k][1]);
        if (k < pts.length - 1) requestAnimationFrame(step); else setTimeout(() => { ghost.style.opacity = 0; }, 300);
      };
      requestAnimationFrame(step);
    }
    const toBoard = e => { const p = board.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(board.getScreenCTM().inverse()); return [q.x, q.y]; };
    const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    // The ink only grows forward along the stroke, and only while the finger stays close to it.
    function follow(e) {
      const f = toBoard(e), pts = strokes[si];
      let best = pi;
      for (let k = pi + 1; k < Math.min(pts.length, pi + AHEAD); k++) if (dist(pts[k], f) < TOL) best = k;
      if (best === pi) return;
      if (Math.floor(best / 8) > Math.floor(pi / 8)) tone(midi(64 + Math.min(16, Math.floor(best / 8) * 2)), .08, 'sine', .07);
      pi = best; live.setAttribute('points', pts2str(pts.slice(0, pi + 1))); setPen(pts[pi]);
      if (pi >= pts.length - 3) strokeDone();
    }
    async function strokeDone() {
      live.setAttribute('points', pts2str(strokes[si])); drawing = false;
      sfx.chime(); si++;
      if (si < strokes.length) { setup(); demo(); return; }
      finished = true; pen.style.display = 'none'; dots.replaceChildren(); board.classList.add('traced'); hop(board);
      const mine = run; sfx.win(); stars(10); record('trace', L, true);
      if (inOrder) store.set('trace.next', (L.charCodeAt(0) - 64) % 26);
      next.classList.add('glow');
      await say(`You wrote ${L}!`);
      if (mine === run && ++tracedThisSession % 3 === 0) await giveSticker('trace');
    }
    board.addEventListener('pointerdown', e => {
      if (finished) return;
      e.preventDefault(); board.setPointerCapture(e.pointerId);
      drawing = true; demoRun++; follow(e);
    });
    board.addEventListener('pointermove', e => { if (drawing) follow(e); });
    ['pointerup', 'pointercancel'].forEach(ev => board.addEventListener(ev, () => { drawing = false; }));
    setup();
    (async () => { const mine = run; await say(line); if (mine === run) { say(LINES.traceHow); demo(); } })();
  });
}

// Pop the balloons: only the balloons with the letter pop. Other letters just say their name and float on.
function balloonPop(L, back) {
  go(() => {
    const GOAL = 5, mixed = prog('balloons').level >= 3;   // later on, little letters float by too
    let got = 0, sinceTarget = 0, over = false;
    const line = `Pop the balloons with ${L}!`;
    const starRow = el('div', 'starrow'), field = el('div', 'field');
    const paint = () => starRow.replaceChildren(...Array.from({ length: GOAL }, (_, i) => el('span', i < got ? 'st on' : 'st', '★')));
    const want = el('div', 'qpill wantpill', null, [el('span', null, 'Pop'), el('span', 'wantl', mixed ? L + ' ' + L.toLowerCase() : L)]);
    screen('Pop the balloons!', back, { replay: () => say(line) }, want, starRow, field, host('leo-giggle'));
    paint();
    const spawn = () => {
      if (over) return;
      const isT = sinceTarget >= 2 || Math.random() < .42;
      sinceTarget = isT ? 0 : sinceTarget + 1;
      const ch = isT ? L : rand(LKEYS.filter(x => x !== L));
      const txt = mixed && Math.random() < .5 ? ch.toLowerCase() : ch;
      const b = touchButton('balloon fly', null, async () => {
        if (b.dataset.p || over) return;
        if (isT) {
          b.dataset.p = 1; b.classList.add('burst'); setTimeout(() => b.remove(), 260);
          got++; paint(); tone(midi(67 + got * 2), .2, 'triangle', .12);
          if (got >= GOAL) {
            over = true; const mine = run; record('balloons', L, true); sfx.win(); stars(12);
            await say(rand(PRAISE)); if (mine !== run) return;
            await giveSticker('balloons'); if (mine === run) back();
          } else say(L);
        } else { wobble(b.firstChild); sfx.soft(); say(ch); }
      });
      b.append(el('span', 'bl', txt));
      const size = 104 + Math.random() * 34;
      b.style.cssText = `left:${4 + Math.random() * 76}%;width:${size}px;height:${size * 1.2}px;animation-duration:${8 + Math.random() * 3}s;--b:${rand(BALLOON_HUES)}`;
      field.append(b); setTimeout(() => b.remove(), 12000);
    };
    floatTargets(field, '.balloon.fly');
    spawn(); const id = setInterval(spawn, 1150);
    onLeave(() => clearInterval(id));
    say(line);
  });
}

// Letter puzzle: the letter is cut into pieces. Drag each piece onto its place (a tap also works).
let builtThisSession = 0;
function puzzleScreen(L, back, inOrder = false) {
  go(() => {
    const pieces = LETTER_STROKES[L].map(d => samplePath(d, 2));
    const want = Math.min(prog('puzzle').level + 1, 5);       // 3 pieces to start, up to 5
    while (pieces.length < want) {
      const i = pieces.reduce((b, p, k) => p.length > pieces[b].length ? k : b, 0), p = pieces[i];
      if (p.length < 24) break;
      const m = Math.floor(p.length / 2); pieces.splice(i, 1, p.slice(0, m + 1), p.slice(m));
    }
    const board = svgEl('svg', { viewBox: LBOX, class: 'pboard' });
    pieces.forEach(pts => board.append(svgEl('polyline', { points: pts2str(pts), class: 'pslot' })));
    const placed = svgEl('g'); board.append(placed);
    const tray = el('div', 'ptray');
    const next = button('rbtn', null, () => puzzleScreen(nextLetter(L), back, inOrder)); next.append(icon('next')); next.setAttribute('aria-label', 'Next letter');
    screen('Build ' + L, back, { replay: () => say(LINES.puzzleHow) }, el('div', 'stage puzzle', null, [board, tray]), el('div', 'nav', null, [next]), host('dusty'));
    const scale = board.getBoundingClientRect().width / 116;
    let left = pieces.length;
    shuffle(pieces.map((pts, k) => ({ pts, k }))).forEach(({ pts, k }) => {
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), pad = 8;
      const bx = Math.min(...xs) - pad, by = Math.min(...ys) - pad, bw = Math.max(...xs) - bx + pad, bh = Math.max(...ys) - by + pad;
      const color = STROKE_HUES[k % STROKE_HUES.length];
      const s = svgEl('svg', { viewBox: `${bx} ${by} ${bw} ${bh}`, width: bw * scale, height: bh * scale });
      s.append(svgEl('polyline', { points: pts2str(pts), class: 'ppath', stroke: color }));
      const p = el('div', 'ppiece tapme nopop', null, [s]);
      let sx = 0, sy = 0, dragging = false, moved = false;
      // where the piece's top-left corner must go on screen (the board has a -8 offset in its viewBox)
      const target = () => { const r = board.getBoundingClientRect(); return [r.left + (bx + 8) * scale, r.top + (by + 8) * scale]; };
      const place = () => {
        const r = p.getBoundingClientRect(), [tx, ty] = target(), cur = new DOMMatrix(getComputedStyle(p).transform);
        p.style.transition = 'transform .28s ease-out'; p.style.transform = `translate(${cur.e + tx - r.left}px, ${cur.f + ty - r.top}px)`;
        p.classList.add('placing');
        setTimeout(async () => {
          p.style.visibility = 'hidden';
          placed.append(svgEl('polyline', { points: pts2str(pts), class: 'ppath', stroke: color }));
          tone(midi(60 + (pieces.length - left) * 4), .3, 'triangle', .13); left--;
          if (left) return;
          const mine = run; board.classList.add('done'); hop(board); sfx.win(); stars(12); record('puzzle', L, true);
          if (inOrder) store.set('puzzle.next', (L.charCodeAt(0) - 64) % 26);
          next.classList.add('glow');
          await say(`You built ${L}!`);
          if (mine === run && ++builtThisSession % 2 === 0) await giveSticker('puzzle');
        }, 300);
      };
      p.addEventListener('pointerdown', e => { if (p.classList.contains('placing')) return; dragging = true; moved = false; sx = e.clientX; sy = e.clientY; p.setPointerCapture(e.pointerId); p.classList.add('lift'); sfx.pop(); });
      p.addEventListener('pointermove', e => {
        if (!dragging) return; const dx = e.clientX - sx, dy = e.clientY - sy;
        if (Math.abs(dx) + Math.abs(dy) > 8) moved = true;
        p.style.transform = `translate(${dx}px, ${dy}px)`;
      });
      p.addEventListener('pointerup', () => {
        if (!dragging) return; dragging = false; p.classList.remove('lift');
        const r = p.getBoundingClientRect(), [tx, ty] = target(), snap = Math.max(40, board.getBoundingClientRect().width * .16);
        if (!moved || Math.hypot(r.left - tx, r.top - ty) < snap) return place();
        p.style.transition = 'transform .25s'; p.style.transform = ''; setTimeout(() => { p.style.transition = ''; }, 260);
        wobble(p); sfx.soft(); record('puzzle', L, false);
      });
      p.addEventListener('pointercancel', () => { dragging = false; p.style.transform = ''; p.classList.remove('lift'); });
      tray.append(p);
    });
    (async () => { const mine = run; await say(`Let's build ${L}!`); if (mine === run) say(LINES.puzzleHow); })();
  });
}

// Find the letter: hear it, tap it. Choices grow from 2 to 4.
function findLetter(back) {
  quiz({
    topic: 'findletter', titleText: 'Find the letter!', back, hostName: 'ellie', pool: LKEYS, keyOf: x => x,
    ask: x => say(`Find the letter ${x}!`), right: x => `Yes! ${x} is for ${letterItem(x).w}!`, draw: x => el('span', 'qletter', x),
  });
}
// Big & little: memory pairs that match a capital with its small letter.
function letterMatch(back) {
  memory({
    topic: 'lettermatch', titleText: 'Big & little', back, hostName: 'ellie', pool: LKEYS, intro: LINES.matchLetters, outro: rand(PRAISE),
    draw: (x, side) => el('span', 'mletter', side ? x.toLowerCase() : x), speak: (x, side) => side ? `little ${x}` : `big ${x}`,
    onMatch: x => say(`Yes! ${x} is for ${letterItem(x).w}!`),
  });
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
// Real child photo of a body part (brand/kit/photos/body/<id>.jpg); falls back to the drawn icon if it's missing.
const bodyPhotoSrc = it => `brand/kit/photos/body/${it.i}.jpg`;
function bodyPhoto(it, cls = 'art photo') {
  const p = img(bodyPhotoSrc(it), cls, it.w);
  p.onerror = () => { p.onerror = null; p.className = 'art'; p.src = I(it.i); };
  return p;
}
// My Body: Kit stands at the top and shows each part on itself (glows + moves) while the voice names it.
const BODY_PART = { eyes: 'eyes', nose: 'nose', mouth: 'mouth', ear: 'ears', hand: 'hand', foot: 'foot', tooth: 'tooth', arm: 'arm' };
function bodyMeet(set) {
  go(() => {
    const kit = buddy3d('kit', 'bodykit', 'Kit the Fox', { onTap: () => say(LINES.hello) });
    const seen = new Set();
    const playBtn = button('playnow', null, () => quiz({ topic: 'words-' + set.id, titleText: 'Find it!', back: () => bodyMeet(set), hostName: 'ellie',
      pool: set.items, keyOf: x => x.i, ask: x => say(`Where is the ${x.w}?`), right: x => `Yes! ${x.w}!`, draw: x => bodyPhoto(x) }));
    playBtn.append(icon('play'), el('span', null, "Let's play!"));
    const grid = el('div', 'grid bodyparts');
    set.items.forEach(it => {
      const lab = el('span', 'cardlab', it.w);
      const card = button('card', null, async () => {
        hop(card); seen.add(it);
        grid.querySelectorAll('.card.on').forEach(c => c.classList.remove('on')); card.classList.add('on');
        if (kit.live.stage) kit.live.stage.char.show(BODY_PART[it.i]); else hop(kit);
        await say(it.w, lab); if (it.f) await say(it.f);
        card.classList.remove('on');
        if (seen.size >= Math.min(3, set.items.length)) playBtn.classList.add('ready');
      });
      card.append(bodyPhoto(it), lab); grid.append(card);
    });
    screen(set.name, wordsMenu, {}, el('div', 'bodyview', null, [kit, grid]), playBtn);
  });
}
function wordsMeet(set) {
  if (set.id === 'body') return bodyMeet(set);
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
      tile(I('drum'), 'Music', '#FFD123', musicScreen),
      tile(I('elephant'), 'Big & Small', '#FF8A3D', bigSmall),
      tile(I('cherries'), 'Match Two', '#FF407D', matchPairs),
      tile(I('apple'), 'How many?', '#FF6B1A', howMany),
      tile(I('bubbles'), 'Bubbles', '#00E5C8', bubbles),
      tile(I('cow'), 'Who says that?', '#8A3FFC', whoSays),
      tile(I('popit'), 'Pop It', '#FF407D', popItMenu),
      tile(C('kit'), 'Do as I do', '#FF6B1A', () => doAsIDo()),
    );
    screen('Play', home, {}, grid, host('kit'));
  });
}

// ---------- Phonics Songs (Ellie): what SOUND does each letter make? ----------
function phonicsScreen() {
  go(() => {
    const screenRun = run; let song = 0;          // song: bumps when a tap interrupts the sing-along
    const live = mine => mine === song && screenRun === run;
    const big = el('div', 'phbig'), lyric = el('div', 'qpill lyric', phonicsLine(0));
    const show = i => { const L = String.fromCharCode(65 + i); big.replaceChildren(el('span', 'phl', L + L.toLowerCase()), pic(phonicsPic(i), 'art')); };
    const grid = el('div', 'phgrid');
    const tiles = LETTERS.map((_, i) => {
      const L = String.fromCharCode(65 + i);
      const t = button('phtile', L, async () => {
        song++; tiles.forEach(x => x.classList.remove('on')); hop(t); show(i); lyric.textContent = phonicsLine(i);
        jingle(i, .09); await say(phonicsLine(i), lyric);
      });
      t.style.setProperty('--c', COLORS[i % COLORS.length]); grid.append(t); return t;
    });
    const sing = button('playnow ready', null, () => singAll()); sing.append(icon('play'), el('span', null, "Let's sing!"));
    show(0);
    screen('Phonics Songs', home, { replay: () => say(lyric.textContent, lyric) }, el('div', 'phstage', null, [big, lyric]), grid, sing, host('ellie'));
    say(LINES.phonics);
    // a little four-note tune under each line, rising through the alphabet in steps
    function jingle(i, vol = .1) {
      const base = [60, 62, 64, 65, 67][Math.floor(i / 6) % 5];
      [base + 7, base + 4, base + 4, base + 7, base + 12].forEach((n, j) => tone(midi(n), .28, 'triangle', vol, j * .3));
    }
    async function singAll() {
      const mine = ++song; await say(LINES.songTime);
      for (let i = 0; i < 26; i++) {
        if (!live(mine)) return;
        tiles.forEach((t, j) => t.classList.toggle('on', j === i));
        tiles[i].scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
        show(i); lyric.textContent = phonicsLine(i); jingle(i);
        await say(phonicsLine(i), lyric);
        await sleep(250);
      }
      tiles.forEach(t => t.classList.remove('on'));
      if (live(mine)) { stars(12); await say(LINES.phonicsEnd); if (live(mine)) await giveSticker('phonics'); }
    }
  });
}

// ---------- Music (Leo): pick an instrument card, then play it for real ----------
function musicScreen() {
  go(() => {
    const row = el('div', 'instruments');
    INSTRUMENTS.forEach(ins => {
      const b = button('instr', null, async () => { hop(b); if (ins.s) sound(ins.s, .8); else if (ins.kit === 'guitar') strum(GUITAR_CHORDS[0].notes, 1, .7); else [60, 64, 67].forEach(n => pianoNote(n, .7)); await sleep(250); instrumentScreen(ins); });
      b.append(img(I(ins.i), 'art'), el('span', 'cardlab', ins.w)); row.append(b);
    });
    screen('Music', playMenu, {}, row, host('leo'));
    say(LINES.music);
  });
}

// ---------- Instrument sounds: real clips where we have them, the rest built in Web Audio ----------
// All fire on pointerdown (not click) so fast little fingers can play rhythms without lag.
const inst = {
  out() { const c = ctx(); if (c.state !== 'running') c.resume().catch(() => {}); return c; },
  noise(c, dur) {
    const b = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(); s.buffer = b; return s;
  },
  env(c, t, peak, dur, attack = .002) {
    const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur); g.connect(c.destination); return g;
  },
  // hit of filtered noise: snare wires, hi-hats, cymbals, shakers
  hiss(type, freq, peak, dur, q = .8) {
    const c = inst.out(), t = c.currentTime, n = inst.noise(c, dur + .05), f = c.createBiquadFilter();
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    n.connect(f); f.connect(inst.env(c, t, peak, dur)); n.start(t); n.stop(t + dur + .05);
  },
  // pitched body that drops in pitch: kick drum and toms
  boom(from, to, peak, dur) {
    const c = inst.out(), t = c.currentTime, o = c.createOscillator();
    o.type = 'sine'; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + dur * .6);
    o.connect(inst.env(c, t, peak, dur)); o.start(t); o.stop(t + dur + .05);
  },
  // metal: a cluster of inharmonic square waves, high-passed (classic 808-style cymbal/cowbell)
  metal(ratios, base, peak, dur, hp = 7000) {
    const c = inst.out(), t = c.currentTime, f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp;
    const g = inst.env(c, t, peak, dur); f.connect(g);
    ratios.forEach(r => { const o = c.createOscillator(); o.type = 'square'; o.frequency.value = base * r; o.connect(f); o.start(t); o.stop(t + dur + .05); });
  },
  // a struck bar or bell: sine partials that fade at different speeds
  strike(freq, partials, peak, dur) {
    const c = inst.out(), t = c.currentTime;
    partials.forEach(([r, v, d]) => { const o = c.createOscillator(); o.frequency.value = freq * r; o.connect(inst.env(c, t, peak * v, dur * d)); o.start(t); o.stop(t + dur * d + .05); });
  },
  // a real recorded clip, re-pitched (rate 2 = one octave up)
  async clip(id, rate = 1, vol = 1) {
    const buf = await loadFile(`sounds/${id}.mp3`); if (!buf) return false;
    const c = inst.out(), s = c.createBufferSource(), g = c.createGain(); g.gain.value = vol;
    s.buffer = buf; s.playbackRate.value = rate; s.connect(g); g.connect(c.destination); s.start(); return true;
  },
};
const CYMBAL = [2, 3, 4.16, 5.43, 6.79, 8.21];
const KITS = {
  drums: [
    { w: 'Crash', k: 'crash', c: '#FFD123', play: () => { inst.metal(CYMBAL, 40, .22, 1.8, 6000); inst.hiss('highpass', 5000, .25, 1.6); } },
    { w: 'Hi-hat', k: 'hat', c: '#FFE14D', play: () => { inst.metal(CYMBAL, 40, .16, .09, 8000); inst.hiss('highpass', 9000, .12, .07); } },
    { w: 'Ride', k: 'ride', c: '#FFD123', play: () => { inst.metal(CYMBAL, 52, .14, .9, 5000); inst.strike(1300, [[1, .3, 1], [2.7, .2, .6]], .3, .8); } },
    { w: 'Tom', k: 'tom1', c: '#00E5C8', play: () => inst.clip('drum', 1.35, .9).then(ok => ok || inst.boom(260, 180, .7, .35)) },
    { w: 'Tom', k: 'tom2', c: '#2EF0D6', play: () => inst.clip('drum', 1.1, .9).then(ok => ok || inst.boom(210, 150, .7, .4)) },
    { w: 'Floor tom', k: 'floor', c: '#00E5C8', play: () => inst.clip('drum', .75, 1).then(ok => ok || inst.boom(140, 90, .8, .6)) },
    { w: 'Snare', k: 'snare', c: '#FF407D', play: () => { inst.boom(220, 160, .5, .12); inst.hiss('bandpass', 3000, .7, .22, .6); } },
    { w: 'Big drum', k: 'kick', c: '#FF6B1A', play: () => { inst.boom(150, 45, 1, .5); inst.hiss('lowpass', 900, .15, .03); } },
  ],
  xylophone: [72, 74, 76, 77, 79, 81, 83, 84].map((n, i) => ({
    w: ['do', 're', 'mi', 'fa', 'so', 'la', 'ti', 'do'][i], k: 'bar', c: COLORS[[3, 0, 1, 2, 9, 4, 8, 3][i]],
    play: () => inst.strike(midi(n), [[1, 1, 1], [3.93, .3, .25], [9.5, .08, .1]], .35, 1.1),
  })),
  bells: [72, 74, 76, 79, 81, 84].map((n, i) => ({
    w: ['do', 're', 'mi', 'so', 'la', 'do'][i], k: 'bell', c: ['#FF407D', '#FF6B1A', '#FFD123', '#00E5C8', '#A574FF', '#FF6F9C'][i],
    play: () => inst.strike(midi(n), [[1, 1, 1], [2.76, .35, .5], [5.4, .18, .3], [8.9, .08, .2]], .22, 2.2),
  })),
  shakers: [
    { w: 'Maraca', k: 'maraca', c: '#FF6B1A', play: () => inst.clip('shaker', 1, 1).then(ok => ok || inst.hiss('highpass', 4000, .4, .15)) },
    { w: 'Egg shaker', k: 'egg', c: '#FFD123', play: () => { inst.hiss('bandpass', 6000, .35, .08, 1.5); setTimeout(() => inst.hiss('bandpass', 6000, .25, .07, 1.5), 90); } },
    { w: 'Tambourine', k: 'tamb', c: '#00E5C8', play: () => { inst.metal([1, 1.48, 1.97, 2.63], 2400, .1, .35, 4000); inst.hiss('highpass', 7000, .25, .3); } },
    { w: 'Triangle', k: 'tri', c: '#A574FF', play: () => inst.strike(2100, [[1, 1, 1], [2.4, .5, .7], [3.9, .3, .5]], .12, 2.4) },
    { w: 'Cowbell', k: 'cowbell', c: '#FF407D', play: () => inst.metal([1, 1.48], 560, .18, .35, 400) },
    { w: 'Woodblock', k: 'wood', c: '#FF8A3D', play: () => inst.strike(900, [[1, 1, 1], [2.1, .3, .5]], .45, .12) },
  ],
};
// ---------- Drum kit drawing: a real kit seen from the front (bass drum, toms, snare, floor tom, cymbals on stands) ----------
function drumKitSvg(kit) {
  const S = (tag, attrs, kids) => svgEl(tag, attrs, kids);
  const CHROME = '#DCE1EE', CHROME_D = '#9AA3BC', HEAD = '#FFF8EC', HEAD_D = '#E8DCC6', SHELL = '#FF6B1A', SHELL_D = '#C24A05';
  const svg = S('svg', { viewBox: '0 0 1000 640', class: 'drumsvg', role: 'group', 'aria-label': 'Drum kit' });
  const defs = S('defs');
  defs.innerHTML = `
    <radialGradient id="dkCym" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFF4B8"/><stop offset=".14" stop-color="#E8B400"/>
      <stop offset=".18" stop-color="#FFD84D"/><stop offset=".6" stop-color="#F2C21B"/><stop offset="1" stop-color="#C99C00"/></radialGradient>
    <linearGradient id="dkShell" x1="0" x2="1"><stop offset="0" stop-color="${SHELL_D}"/><stop offset=".22" stop-color="${SHELL}"/>
      <stop offset=".45" stop-color="#FF9A5C"/><stop offset=".7" stop-color="${SHELL}"/><stop offset="1" stop-color="${SHELL_D}"/></linearGradient>
    <radialGradient id="dkHead" cx="45%" cy="40%" r="65%"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".7" stop-color="${HEAD}"/><stop offset="1" stop-color="${HEAD_D}"/></radialGradient>`;
  svg.append(defs);
  const line = (x1, y1, x2, y2, w = 8, c = CHROME_D) => S('line', { x1, y1, x2, y2, stroke: c, 'stroke-width': w, 'stroke-linecap': 'round' });
  const tripod = (x, top, spread = 60, floor = 620) => S('g', {}, [line(x, top, x, floor - 40, 9, CHROME), line(x, floor - 40, x - spread, floor), line(x, floor - 40, x + spread, floor)]);
  // a drum seen from slightly above: shell (cylinder), drum head on top, chrome hoops and tuning lugs
  const drum = (cx, top, w, h, tilt = 0) => {
    const rx = w / 2, ry = w * .17, g = S('g', { transform: `rotate(${tilt} ${cx} ${top + h / 2})` });
    g.append(S('path', { d: `M${cx - rx} ${top} V${top + h} A${rx} ${ry} 0 0 0 ${cx + rx} ${top + h} V${top} Z`, fill: 'url(#dkShell)' }));
    g.append(S('path', { d: `M${cx - rx} ${top + h - 4} A${rx} ${ry} 0 0 0 ${cx + rx} ${top + h - 4}`, fill: 'none', stroke: CHROME, 'stroke-width': 9 }));
    const lugs = Math.max(3, Math.round(w / 55));
    for (let i = 0; i < lugs; i++) {
      const x = cx - rx + (w / (lugs + 1)) * (i + 1), drop = Math.sqrt(Math.max(0, 1 - ((x - cx) / rx) ** 2)) * ry;
      g.append(S('rect', { x: x - 7, y: top + drop + h * .22, width: 14, height: h * .5, rx: 6, fill: CHROME, stroke: CHROME_D, 'stroke-width': 2 }));
    }
    g.append(S('ellipse', { cx, cy: top, rx, ry, fill: 'url(#dkHead)', stroke: CHROME, 'stroke-width': 10, class: 'dhead' }));
    return g;
  };
  // a cymbal: thin gold disc, slightly tilted, with a raised bell in the middle
  const cymbal = (cx, cy, rx, tilt = 0) => S('g', { transform: `rotate(${tilt} ${cx} ${cy})` }, [
    S('ellipse', { cx, cy: cy + 4, rx, ry: rx * .16, fill: '#B38600' }),
    S('ellipse', { cx, cy, rx, ry: rx * .16, fill: 'url(#dkCym)' }),
    S('ellipse', { cx, cy: cy - 3, rx: rx * .2, ry: rx * .07, fill: '#FFE680', stroke: '#C99C00', 'stroke-width': 2 }),
    S('ellipse', { cx, cy, rx: rx * .62, ry: rx * .1, fill: 'none', stroke: 'rgba(160,110,0,.35)', 'stroke-width': 2 }),
  ]);
  const label = (x, y, text) => S('g', { class: 'dlab' }, [S('rect', { x: x - text.length * 7.5 - 14, y: y - 20, width: text.length * 15 + 28, height: 38, rx: 19, fill: '#fff' }),
    S('text', { x, y: y + 7, 'text-anchor': 'middle' }, [document.createTextNode(text)])]);
  const piece = (k, art, lx, ly) => {
    const p = kit.find(d => d.k === k), g = S('g', { class: 'dpiece dp-' + k, role: 'button', 'aria-label': p.w, tabindex: 0 }, [S('g', { class: 'dart' }, art), label(lx, ly, p.w)]);
    g._hit = () => { p.play(); g.classList.remove('hit'); void g.getBBox(); g.classList.add('hit'); if (navigator.vibrate) navigator.vibrate(12); };
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); g._hit(); } });
    return g;
  };
  // stands go in first so the drums sit in front of them
  svg.append(tripod(255, 150, 55), tripod(790, 170, 55), line(700, 520, 790, 170, 9, CHROME), line(300, 520, 255, 150, 9, CHROME));
  svg.append(
    piece('crash', [cymbal(255, 150, 140, -10)], 255, 82),
    piece('ride', [cymbal(790, 170, 150, 9)], 790, 98),
    // bass drum, seen from the front: orange shell ring, chrome hoop, cream front head with the fox mark
    piece('kick', [
      S('rect', { x: 395, y: 560, width: 26, height: 66, rx: 8, fill: CHROME_D, transform: 'rotate(18 408 560)' }),
      S('rect', { x: 579, y: 560, width: 26, height: 66, rx: 8, fill: CHROME_D, transform: 'rotate(-18 592 560)' }),
      S('circle', { cx: 500, cy: 450, r: 165, fill: SHELL_D }),
      S('circle', { cx: 500, cy: 450, r: 156, fill: 'url(#dkShell)' }),
      ...Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2; return S('rect', { x: 500 + Math.cos(a) * 150 - 8, y: 450 + Math.sin(a) * 150 - 14, width: 16, height: 28, rx: 5, fill: CHROME, stroke: CHROME_D, 'stroke-width': 2, transform: `rotate(${a * 180 / Math.PI + 90} ${500 + Math.cos(a) * 150} ${450 + Math.sin(a) * 150})` }); }),
      S('circle', { cx: 500, cy: 450, r: 136, fill: CHROME, class: 'dhoop' }),
      S('circle', { cx: 500, cy: 450, r: 126, fill: 'url(#dkHead)', class: 'dhead' }),
      S('circle', { cx: 500, cy: 450, r: 74, fill: 'none', stroke: SHELL, 'stroke-width': 8 }),
      S('image', { href: 'brand/kit/logo/mark.svg', x: 450, y: 398, width: 100, height: 100 }),
    ], 500, 612),
    piece('tom1', [line(470, 330, 452, 270, 10, CHROME_D), drum(410, 225, 170, 95, -8)], 395, 196),
    piece('tom2', [line(530, 330, 548, 270, 10, CHROME_D), drum(590, 225, 170, 95, 8)], 605, 196),
    piece('snare', [tripod(250, 420, 70), drum(250, 380, 210, 62, -4)], 250, 350),
    piece('floor', [line(670, 470, 662, 620, 9, CHROME), line(890, 470, 898, 620, 9, CHROME), drum(780, 370, 230, 165, 0)], 780, 340),
    piece('hat', [tripod(85, 280, 50), line(85, 280, 85, 230, 7, CHROME), cymbal(85, 262, 92, 0), cymbal(85, 246, 92, 0)], 85, 205),
  );
  // One listener for the whole kit: a tap ON a drum plays that drum; a tap in a gap, on a stand or a label edge
  // plays the nearest drum, so small fingers never hit "nothing".
  const pieces = [...svg.querySelectorAll('.dpiece')];
  svg.addEventListener('pointerdown', e => {
    e.preventDefault();
    const on = e.target.closest && e.target.closest('.dpiece');
    if (on) return on._hit();
    let best = null, bd = Infinity;
    pieces.forEach(g => { const r = g.querySelector('.dart').getBoundingClientRect(), d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)); if (d < bd) { bd = d; best = g; } });
    if (best) best._hit();
  });
  return svg;
}

// ---------- Piano: a warm synthesised piano (no recording needed) ----------
// Each note = a few harmonics through a closing low-pass filter, with a fast hammer attack and a long fade,
// so it sounds like a soft upright piano rather than a beep. Higher notes fade faster, like a real piano.
function pianoNote(n, vel = 1) {
  const c = inst.out(), t = c.currentTime, f = midi(n), dur = Math.max(1.2, 3.2 - (n - 48) * .05);
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = .7;
  lp.frequency.setValueAtTime(Math.min(f * 9, 9000), t); lp.frequency.exponentialRampToValueAtTime(Math.max(f * 2, 500), t + dur * .6);
  const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.26 * vel, t + .006);
  g.gain.exponentialRampToValueAtTime(.09 * vel, t + .35); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  lp.connect(g); g.connect(c.destination);
  [[1, 1, 'triangle'], [2, .45, 'sine'], [3, .2, 'sine'], [4, .1, 'sine']].forEach(([h, v, type], i) => {
    const o = c.createOscillator(), og = c.createGain(); o.type = type;
    o.frequency.value = f * h; o.detune.value = i ? (i % 2 ? 3 : -3) : 0;   // tiny detune = the slight shimmer of real strings
    og.gain.value = v; o.connect(og); og.connect(lp); o.start(t); o.stop(t + dur + .05);
  });
  const k = inst.noise(c, .03), kf = c.createBiquadFilter(); kf.type = 'bandpass'; kf.frequency.value = 2500;   // the felt hammer "tok"
  k.connect(kf); kf.connect(inst.env(c, t, .05 * vel, .03)); k.start(t);
}
// Two octaves, C to C. White keys show a colour dot and the note name; slide a finger to glide along the keys.
const PIANO_WHITE = [48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72];
const NOTE_NAMES = { 0: 'C', 2: 'D', 4: 'E', 5: 'F', 7: 'G', 9: 'A', 11: 'B' };
const NOTE_COLORS = { 0: '#FF407D', 2: '#FF6B1A', 4: '#FFD123', 5: '#4FD86B', 7: '#00E5C8', 9: '#3D8BF2', 11: '#A574FF' };
const PIANO_SONGS = [   // tap-along tunes: the next key to play glows
  { name: 'Twinkle Twinkle', notes: [60, 60, 67, 67, 69, 69, 67, 65, 65, 64, 64, 62, 62, 60] },
  { name: 'Mary Had a Little Lamb', notes: [64, 62, 60, 62, 64, 64, 64, 62, 62, 62, 64, 67, 67] },
];
function pianoBoard() {
  const wrap = el('div', 'piano'), keys = el('div', 'pkeys');
  const byNote = new Map();
  const add = (n, black, left) => {
    const k = el('div', black ? 'pkey black' : 'pkey white'); k.dataset.n = n;
    if (black) k.style.left = left + '%';
    else { const pc = n % 12; k.style.setProperty('--d', NOTE_COLORS[pc]); k.append(el('span', 'pdot'), el('span', 'pname', NOTE_NAMES[pc])); }
    k.setAttribute('role', 'button'); k.setAttribute('aria-label', 'Note ' + (NOTE_NAMES[n % 12] || '') + (black ? ' sharp' : ''));
    keys.append(k); byNote.set(n, k);
  };
  PIANO_WHITE.forEach(n => add(n, false));
  const w = 100 / PIANO_WHITE.length;
  PIANO_WHITE.forEach((n, i) => { if ([0, 2, 5, 7, 9].includes(n % 12) && i < PIANO_WHITE.length - 1) add(n + 1, true, (i + 1) * w - w * .3); });
  // pointer handling: each finger plays the key under it, and plays again when it slides onto a new key
  const fingers = new Map();
  const press = k => { pianoNote(+k.dataset.n); k.classList.add('down'); onNote(+k.dataset.n); };
  const keyAt = (x, y) => { const t = document.elementFromPoint(x, y); return t && t.closest && t.closest('.pkey'); };
  keys.addEventListener('pointerdown', e => {
    e.preventDefault(); const k = keyAt(e.clientX, e.clientY); if (!k) return;
    try { keys.setPointerCapture(e.pointerId); } catch {}
    fingers.set(e.pointerId, k); press(k);
  });
  keys.addEventListener('pointermove', e => {
    if (!fingers.has(e.pointerId)) return;
    const k = keyAt(e.clientX, e.clientY), was = fingers.get(e.pointerId);
    if (k && k !== was) { was && was.classList.remove('down'); fingers.set(e.pointerId, k); press(k); }
  });
  const lift = e => { const k = fingers.get(e.pointerId); if (k) k.classList.remove('down'); fingers.delete(e.pointerId); };
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => keys.addEventListener(ev, lift));
  // tap-along songs
  let song = null, step = 0;
  const glow = () => { byNote.forEach(k => k.classList.remove('next')); if (song) byNote.get(song.notes[step]).classList.add('next'); };
  const onNote = n => {
    if (!song || n !== song.notes[step]) return;
    step++;
    if (step >= song.notes.length) { song = null; glow(); stars(10); sfx.win(); say(rand(PRAISE)); songBtns.forEach(b => b.classList.remove('on')); return; }
    glow();
  };
  const songBtns = PIANO_SONGS.map(s => {
    const b = button('psong', null, () => {
      const on = song !== s; song = on ? s : null; step = 0; glow();
      songBtns.forEach(x => x.classList.toggle('on', x === b && on));
      if (on) s.notes.slice(0, 4).forEach((n, i) => setTimeout(() => pianoNote(n, .6), i * 380));   // hum the start of the tune
    });
    b.append(icon('note'), el('span', null, s.name)); return b;
  });
  wrap.append(el('div', 'psongs', null, songBtns), el('div', 'pcase', null, [keys]));
  return wrap;
}

// ---------- Guitar: plucked strings simulated with Karplus-Strong (a burst of noise fed round a tuned delay line) ----------
// That is how a real string behaves: the pluck starts bright and noisy and settles into a warm, fading tone.
const stringBufs = new Map();
function stringBuf(n) {
  if (stringBufs.has(n)) return stringBufs.get(n);
  const c = ctx(), sr = c.sampleRate, len = Math.round(sr * 3.2), buf = c.createBuffer(1, len, sr), y = buf.getChannelData(0);
  const D = sr / midi(n) - .5, decay = .996 - Math.max(0, n - 55) * .0004;   // higher strings ring a little shorter
  const P = Math.ceil(D) + 2;
  for (let i = 0; i < P; i++) y[i] = (Math.random() * 2 - 1) * (1 - i / P * .5);   // the pick: noise, softer at the end
  for (let i = 1; i < P; i++) y[i] = .5 * (y[i] + y[i - 1]);                          // round off the pick (a felt pick, not a wire)
  const at = x => { const a = Math.floor(x), f = x - a; return (y[a] || 0) * (1 - f) + (y[a + 1] || 0) * f; };
  for (let i = P; i < len; i++) { const x = i - D; y[i] = decay * .5 * (at(x) + at(x - 1)); }
  let peak = 0; for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(y[i]));
  const k = .9 / (peak || 1); for (let i = 0; i < len; i++) y[i] *= k;
  stringBufs.set(n, buf); return buf;
}
const ringing = new Map();          // string index -> its current voice, so re-plucking a string stops the old note
function pluck(n, s = 0, vel = 1, when = 0) {
  const c = inst.out(), t = c.currentTime + when;
  const old = ringing.get(s); if (old) { old.g.gain.setTargetAtTime(.0001, t, .015); old.src.stop(t + .1); }
  const src = c.createBufferSource(), g = c.createGain(), body = c.createBiquadFilter();
  body.type = 'peaking'; body.frequency.value = 180; body.gain.value = 6; body.Q.value = 1;   // the warm boom of a wooden body
  src.buffer = stringBuf(n); g.gain.value = .3 * vel;
  src.connect(body); body.connect(g); g.connect(c.destination); src.start(t);
  ringing.set(s, { src, g });
}
// strum: every string in turn, 22 ms apart; dir 1 = down (low to high), -1 = up
function strum(notes, dir = 1, vel = 1) {
  const order = notes.map((n, s) => [n, s]); if (dir < 0) order.reverse();
  order.forEach(([n, s], i) => pluck(n, s, vel * (1 - i * .04), i * .022));
}
// Easy open chords, low E string first (MIDI notes). Colours match the chord buttons and the strings light up in them.
const GUITAR_CHORDS = [
  { w: 'C', c: '#FF407D', notes: [43, 48, 52, 55, 60, 64] },
  { w: 'G', c: '#00E5C8', notes: [43, 47, 50, 55, 59, 67] },
  { w: 'D', c: '#FFD123', notes: [42, 45, 50, 57, 62, 66] },
  { w: 'Am', c: '#A574FF', notes: [40, 45, 52, 57, 60, 64] },
  { w: 'Em', c: '#FF6B1A', notes: [40, 47, 52, 55, 59, 64] },
];
// The guitar drawing: an acoustic guitar lying on its side (headstock left, body right), seen from the front.
// Strings run from the nut to the bridge; low E is the top string, as a child holding it would see.
const G_NUT = 132, G_BRIDGE = 884;
function guitarSvg() {
  const S = svgEl, svg = S('svg', { viewBox: '0 0 1000 380', class: 'gsvg', role: 'group', 'aria-label': 'Guitar strings' });
  const defs = S('defs');
  defs.innerHTML = `
    <linearGradient id="gWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7C47A"/><stop offset=".45" stop-color="#EFA54E"/><stop offset="1" stop-color="#C9772C"/></linearGradient>
    <linearGradient id="gNeck" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6B3F24"/><stop offset=".5" stop-color="#4E2C18"/><stop offset="1" stop-color="#3A2010"/></linearGradient>
    <radialGradient id="gHole" cx="50%" cy="45%" r="55%"><stop offset="0" stop-color="#2A160A"/><stop offset="1" stop-color="#140A04"/></radialGradient>`;
  svg.append(defs);
  // body: upper bout near the neck, a waist, then the bigger lower bout
  const bodyPath = 'M545 110 C565 74 590 66 618 66 C658 66 682 92 708 102 C736 112 752 24 848 24 C940 24 990 104 990 190 '
    + 'C990 276 940 356 848 356 C752 356 736 268 708 278 C682 288 658 314 618 314 C590 314 565 306 545 270 Z';
  svg.append(
    S('path', { d: bodyPath, fill: '#7A3E16', transform: 'translate(0 7)' }),                     // edge / shadow
    S('path', { d: bodyPath, fill: 'url(#gWood)', stroke: '#7A3E16', 'stroke-width': 7 }),
    S('path', { d: bodyPath, fill: 'none', stroke: '#FFE3B0', 'stroke-width': 3, transform: 'translate(767 190) scale(.955) translate(-767 -190)', opacity: .7 }),   // binding
    S('ellipse', { cx: 840, cy: 92, rx: 70, ry: 22, fill: '#fff', opacity: .18 }),                 // shine
    // pickguard under the sound hole, then the hole and its rosette rings
    S('path', { d: 'M640 236 C690 300 770 292 770 232 C770 214 752 204 732 212 Z', fill: '#5A2E12', opacity: .55 }),
    S('circle', { cx: 668, cy: 190, r: 74, fill: 'none', stroke: '#FFD123', 'stroke-width': 9 }),
    S('circle', { cx: 668, cy: 190, r: 64, fill: 'none', stroke: '#FF6B1A', 'stroke-width': 5 }),
    S('circle', { cx: 668, cy: 190, r: 57, fill: 'url(#gHole)' }),
  );
  // neck + fretboard (frets get closer together up the neck, like a real one), fret dots at 3, 5, 7, 9 and 12
  svg.append(S('rect', { x: 118, y: 158, width: 470, height: 64, rx: 6, fill: 'url(#gNeck)' }));
  const fret = k => G_NUT + (G_BRIDGE - G_NUT) * (1 - Math.pow(2, -k / 12));
  for (let k = 1; k <= 13; k++) svg.append(S('rect', { x: fret(k) - 2.5, y: 158, width: 5, height: 64, fill: '#DCE1EE' }));
  [3, 5, 7, 9].forEach(k => svg.append(S('circle', { cx: (fret(k) + fret(k - 1)) / 2, cy: 190, r: 7, fill: '#FFF8EC' })));
  [176, 204].forEach(cy => svg.append(S('circle', { cx: (fret(12) + fret(11)) / 2, cy, r: 6, fill: '#FFF8EC' })));
  // headstock with six tuning pegs, and the nut
  svg.append(
    S('path', { d: 'M126 156 L40 128 C22 124 12 134 12 150 V230 C12 246 22 256 40 252 L126 224 Z', fill: '#7A3E16' }),
    S('path', { d: 'M118 164 L46 142 C34 140 28 146 28 156 V224 C28 234 34 240 46 238 L118 216 Z', fill: '#5A2E12' }),
  );
  [[42, 128], [74, 138], [106, 148], [42, 252], [74, 242], [106, 232]].forEach(([x, y]) => {
    const up = y < 190;
    svg.append(S('rect', { x: x - 4, y: up ? y - 22 : y, width: 8, height: 22, fill: '#B9AEE6' }),
      S('ellipse', { cx: x, cy: up ? y - 26 : y + 26, rx: 13, ry: 10, fill: '#FFF8EC', stroke: '#B9AEE6', 'stroke-width': 3 }),
      S('circle', { cx: x, cy: up ? y + 14 : y - 14, r: 6, fill: '#DCE1EE' }));
  });
  svg.append(S('rect', { x: G_NUT - 6, y: 156, width: 10, height: 68, rx: 3, fill: '#FFF8EC' }));
  // bridge with its six pins
  svg.append(S('rect', { x: G_BRIDGE - 14, y: 128, width: 40, height: 124, rx: 12, fill: '#4E2C18' }),
    S('rect', { x: G_BRIDGE - 4, y: 136, width: 6, height: 108, rx: 3, fill: '#FFF8EC' }));
  // the six strings: low E on top. Bronze wound strings, silver plain ones; they fan out a little toward the bridge.
  const strings = S('g', { class: 'gstrs' });
  for (let s = 0; s < 6; s++) {
    const y1 = 170 + s * 8, y2 = 158 + s * 12.8;
    strings.append(S('line', { x1: G_NUT, y1, x2: G_BRIDGE, y2, class: 'gstr', 'data-s': s, stroke: s < 3 ? '#E9C27A' : '#EEF1F8', 'stroke-width': 5.5 - s * .7, 'stroke-linecap': 'round' }));
    svg.append(S('circle', { cx: G_BRIDGE + 14, cy: y2, r: 4.5, fill: '#FFF8EC' }));
  }
  svg.append(strings);
  return svg;
}

function guitarBoard() {
  let chord = GUITAR_CHORDS[0];
  const wrap = el('div', 'guitar');
  // chord buttons
  const chordRow = el('div', 'gchords');
  const chordBtns = GUITAR_CHORDS.map(ch => {
    const b = button('gchord', ch.w, () => { chord = ch; sync(); strum(ch.notes, 1, .8); });
    b.style.setProperty('--c', ch.c); chordRow.append(b); return b;
  });
  // the guitar drawing; a finger anywhere on it plays the strings
  const body = el('div', 'gbody'), svg = guitarSvg(); body.append(svg);
  const strings = [...svg.querySelectorAll('.gstr')];
  const sync = () => {
    chordBtns.forEach((b, i) => b.classList.toggle('on', GUITAR_CHORDS[i] === chord));
    body.style.setProperty('--chord', chord.c);
  };
  const ring = s => { const st = strings[s]; st.classList.remove('ring'); void st.getBoundingClientRect(); st.classList.add('ring'); };
  const hitString = s => { pluck(chord.notes[s], s); ring(s); };
  // a finger plucks every string it crosses; a tap plucks the nearest string
  const centres = () => strings.map(st => { const r = st.getBoundingClientRect(); return r.top + r.height / 2; });
  const fingers = new Map();
  body.addEventListener('pointerdown', e => {
    e.preventDefault(); try { body.setPointerCapture(e.pointerId); } catch {}
    const cs = centres(); let best = 0;
    cs.forEach((y, i) => { if (Math.abs(y - e.clientY) < Math.abs(cs[best] - e.clientY)) best = i; });
    fingers.set(e.pointerId, { y: e.clientY, cs, moved: false });
    hitString(best);
    fingers.get(e.pointerId).last = best;
  });
  body.addEventListener('pointermove', e => {
    const f = fingers.get(e.pointerId); if (!f) return;
    const lo = Math.min(f.y, e.clientY), hi = Math.max(f.y, e.clientY), down = e.clientY > f.y;
    const crossed = f.cs.map((y, i) => i).filter(i => f.cs[i] > lo && f.cs[i] <= hi && i !== f.last);
    if (!down) crossed.reverse();
    crossed.forEach((s, k) => { pluck(chord.notes[s], s, 1, k * .012); ring(s); f.last = s; });
    f.y = e.clientY;
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => body.addEventListener(ev, e => fingers.delete(e.pointerId)));
  // a big strum button for little ones who tap rather than swipe
  const strumBtn = button('gstrum', null, () => { strum(chord.notes, 1); strings.forEach((_, s) => setTimeout(() => ring(s), s * 22)); });
  strumBtn.append(icon('note'), el('span', null, 'Strum!'));
  wrap.append(chordRow, body, strumBtn);
  sync();
  setTimeout(() => new Set(GUITAR_CHORDS.flatMap(c => c.notes)).forEach(stringBuf), 0);   // build every string sound up front
  return wrap;
}

// One screen per instrument. Big pads shaped like the real thing; each pad flashes and bounces when hit.
function instrumentScreen(ins) {
  go(() => {
    const pads = el('div', 'kit kit-' + ins.kit + ' nopop');
    if (ins.kit === 'drums') pads.append(drumKitSvg(KITS.drums));
    else if (ins.kit === 'piano') pads.append(pianoBoard());
    else if (ins.kit === 'guitar') pads.append(guitarBoard());
    else KITS[ins.kit].forEach((p, i) => {
      const b = button('pad pad-' + p.k, null, null);
      b.style.setProperty('--c', p.c);
      if (ins.kit === 'xylophone') b.style.setProperty('--h', (100 - i * 7) + '%');
      if (ins.kit === 'bells') b.style.setProperty('--s', (1.15 - i * .06).toFixed(2));
      b.setAttribute('aria-label', p.w);
      b.append(el('span', 'padart'), el('span', 'padlab', p.w));
      b.addEventListener('pointerdown', e => {
        e.preventDefault(); p.play();
        b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit');
        if (navigator.vibrate) navigator.vibrate(12);
      });
      pads.append(b);
    });
    // The drum kit, guitar and bells fill the whole width, so Leo would cover the hi-hat, headstock or first bell: leave him out.
    const wide = ['drums', 'guitar', 'bells'].includes(ins.kit);
    screen(ins.name, musicScreen, { replay: () => say(ins.line) }, pads, ...(wide ? [] : [host('leo', ins.line)]));
    say(ins.line);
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

// ---------- Memory pairs: Match Two (animals) and Big & little (letters) ----------
// Each item makes two cards (side 0 and side 1). Two by two, like Noah's ark.
function memory({ topic, titleText, back, hostName, pool, draw, speak, onMatch, intro, outro }) {
  go(() => {
    const pairs = Math.min(prog(topic).level + 1, 4) + 1;           // 4 to 5 pairs as the child grows
    const deck = shuffle(shuffle(pool).slice(0, pairs).flatMap(it => [[it, 0], [it, 1]]));
    let open = [], found = 0, busy = false;
    const grid = el('div', 'memory');
    grid.style.setProperty('--cols', deck.length <= 6 ? 3 : 4);
    deck.forEach(([it, side]) => {
      const card = button('mcard', null, async () => {
        if (busy || card.classList.contains('up')) return;
        card.classList.add('up'); open.push([card, it]); say(speak(it, side));
        const pict = card.querySelector('.mfront > *'); if (pict && pict.tap) pict.tap();   // a 3D animal hops as its card turns over
        if (open.length < 2) return;
        busy = true;
        const [[c1, a1], [c2, a2]] = open; open = [];
        const mine = run;
        if (a1 === a2) {
          await sleep(450); if (mine !== run) return;
          c1.classList.add('done'); c2.classList.add('done'); sfx.win(); found++; record(topic, String(a1.i || a1), true);
          await onMatch(a1); if (mine !== run) return;
          if (found === pairs) { stars(12); await say(outro); await giveSticker(topic); if (mine === run) back(); return; }
        } else { await sleep(900); c1.classList.remove('up'); c2.classList.remove('up'); sfx.soft(); }
        busy = false;
      });
      card.append(el('span', 'mback', null, [img('brand/kit/logo/mark.svg', 'mflame')]), el('span', 'mfront', null, [draw(it, side)]));
      grid.append(card);
    });
    screen(titleText, back, {}, grid, host(hostName));
    say(intro);
  });
}
function matchPairs() {
  memory({
    topic: 'match', titleText: 'Match Two', back: playMenu, hostName: 'ellie', pool: ANIMALS, intro: LINES.matchTwo, outro: LINES.ellie,
    draw: a => animal3d(a), speak: a => a.w, onMatch: a => sound(a.s, .8),
  });
}

function bubbles() {
  go(() => {
    let popped = 0;
    const field = el('div', 'field'), score = el('p', 'score', '0');
    screen('Bubbles', playMenu, {}, score, field);
    const hues = BALLOON_HUES;
    const spawn = () => {
      const b = touchButton('bubble', null, () => {
        if (b.dataset.p) return; b.dataset.p = 1; b.classList.add('burst');
        score.textContent = ++popped; if (popped <= 10) say(String(popped)); setTimeout(() => b.remove(), 250);
      });
      const size = 100 + Math.random() * 60;
      b.style.cssText = `left:${Math.random() * 80}%;width:${size}px;height:${size}px;animation-duration:${7 + Math.random() * 4}s;--b:${rand(hues)}`;
      field.append(b); setTimeout(() => b.remove(), 12000);
    };
    floatTargets(field, '.bubble');
    spawn(); const id = setInterval(spawn, 1000);
    onLeave(() => clearInterval(id));
  });
}

// ================= PRAY =================
function prayMenu() {
  go(() => {
    const grid = el('div', 'grid big');
    grid.append(
      tile(C('dovey-pray'), 'Prayers', '#8A3FFC', prayersMenu),
      tile(C('chick-calm'), 'Feelings', '#FF7FA0', feelingsMenu),
      tile(C('hoot-wonder'), 'Stories', '#00E5C8', storiesMenu),
      tile(C('leo-pray'), 'Faith ABC', '#00E5C8', () => lettersMenu(FAITH_ABC, 'Faith ABC', prayMenu)),
      tile(C('dusty-giggle'), 'Noah', '#FFD123', noahMenu),
      tile(C('hettie-pray'), 'Bedtime', '#6A3FD6', () => bedtime(PRAYERS.find(p => p.id === 'bedtime')), 'dark'),
    );
    screen('Pray', home, {}, grid);
  }, 'pray');
}
function prayersMenu() {
  go(() => {
    const grid = el('div', 'grid big');
    PRAYERS.forEach(p => grid.append(tile(I(p.i), p.name, '#8A3FFC', () => prayerScreen(p))));
    screen('Prayers', prayMenu, {}, grid, host('dovey'));
  }, 'pray');
}
function prayerScreen(p) {
  if (p.id === 'bedtime') return bedtime(p);
  go(() => {
    const d = buddy3d('dovey-pray', 'bighost', 'Dovey', { onTap: () => say(p.text, verse) });
    const verse = el('p', 'verse', p.text);
    screen(p.name, prayersMenu, { replay: () => say(p.text, verse) }, el('div', 'stage', null, [d]), verse);
    const mine = run; say(p.text, verse).then(() => mine === run && addLight('prayer-' + p.id));
  }, 'pray');
}
// Feelings with Dovey: name the feeling, then a calm breathing game.
function feelingsMenu() {
  go(() => {
    const grid = el('div', 'grid cards');
    FEELINGS.forEach(f => {
      const lab = el('span', 'cardlab', f.w);
      const card = button('card', null, async () => { hop(card); const mine = run; await say(f.w, lab); await say(f.f); if (mine !== run) return; await addLight('feeling-' + f.id); if (f.id === 'calm' && mine === run) breathe(); });
      card.append(img(C(f.id === 'happy' ? 'dovey' : 'dovey-' + f.id), 'art'), lab); grid.append(card);
    });
    const play = button('playnow ready', null, breathe); play.append(icon('play'), el('span', null, 'Breathe with Dovey'));
    screen('Feelings', prayMenu, {}, grid, play);
  }, 'pray');
}
function breathe() {
  go(() => {
    const ring = el('div', 'breath', null, [buddy3d('dovey-calm', 'art', 'Dovey')]);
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
      if (mine === run) { await addLight('breathe'); await giveSticker('breathe'); feelingsMenu(); }
    })();
  }, 'pray');
}
// Brand Kit p.17 "Bedtime: prayer with Hettie": night palette, slow narration, one big play button.
function bedtime(p) {
  go(() => {
    const pill = el('div', 'qpill night', 'Thank you, God, for today.');
    const scene = el('div', 'nightscene', null, [buddy3d('chick-sleepy', 'chick l'), buddy3d('hettie-pray', 'hettie', 'Mama Hettie', { mood: 'sleep' }), buddy3d('chick-sleepy', 'chick r')]);
    const play = button('playbig', null, async () => { const mine = run; await say(LINES.snuggle); await say(p.text, pill); if (mine === run) addLight('prayer-' + p.id); }); play.append(icon('play'));
    screen('Bedtime', prayMenu, {}, pill, scene, play);
  }, 'night');
}
function storiesMenu() {
  go(() => {
    const grid = el('div', 'grid big');
    STORIES.forEach(s => grid.append(tile(I(s.i), s.name, '#00E5C8', () => storyScreen(s, 0))));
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
    const next = button('rbtn', null, async () => { if (last) { await addLight('story-' + s.id); await giveSticker('story-' + s.id); storiesMenu(); } else storyScreen(s, i + 1); });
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
      o.append(animal3d(a)); objs.push(o); stage.append(o);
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
    const scene = el('div', 'nightscene', null, [buddy3d('chick-sleepy', 'chick l'), buddy3d('hettie-sleepy', 'hettie', 'Mama Hettie'), buddy3d('pip-sleepy', 'chick r big', 'Pip')]);
    const again = button('pbtn', 'Keep playing (grown-up)', null); holdGate(again, () => { sessionStart = Date.now(); goodbyeShown = false; home(); });
    screen('Goodnight', home, {}, el('div', 'qpill night', 'See you tomorrow, little fox!'), scene, el('p', 'holdhint', 'Grown-ups: hold the button to keep playing'), again);
    say(LINES.goodbye);
  }, 'night');
}

// ================= Grown-ups area (behind the gate) =================
const TOPIC_NAMES = { animals: 'Animal sounds', sky: 'Sun, moon & stars', planets: 'Planets', parade: 'Planet order', count: 'Counting',
  colors: 'Colors', shapes: 'Shapes', 'words-food': 'Food words', 'words-go': 'Things that go', 'words-body': 'My body',
  bigsmall: 'Big & small', match: 'Memory pairs', music: 'Music', phonics: 'Phonics songs', breathe: 'Calm breathing',
  trace: 'Letter tracing', balloons: 'Letter balloons', puzzle: 'Letter puzzles', findletter: 'Find the letter', lettermatch: 'Big & little letters' };
function parentMenu() {
  go(() => {
    const list = el('div', 'plist');
    list.append(
      button('pbtn', 'This week', progressScreen),
      button('pbtn', 'Test sound', soundTest),
      button('pbtn', 'Record my voice', recordScreen),
      button('pbtn', 'Privacy', privacyScreen),
      el('p', 'pnote small', `Session timer: ${CONFIG.SESSION_MINUTES} minutes, then the app says goodnight. Sounds: CC0 recordings from Freesound via Openverse.`),
    );
    screen('Grown-ups', home, {}, el('div', 'scroll', null, [list]));
  }, 'grown');
}
// Sound check for grown-ups: plays each audio path and shows what the device reports.
function soundTest() {
  go(() => {
    const out = el('pre', 'pnote'); out.style.cssText = 'white-space:pre-wrap;background:#fff;border-radius:14px;padding:14px;font-size:18px;color:#2E3A59;opacity:1;min-height:6em';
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
      ['Reading sounds (say the sound, not the letter name)', Object.keys(READ_SOUNDS).map(SK)],
      ['Prayers', PRAYERS.map(p => p.text)],
    ];
    const list = el('div', 'plist');
    list.append(el('p', 'pnote', 'Tap record and speak, then tap stop. Your child will hear your voice instead of the computer voice. Recordings never leave this device.'));
    groups.forEach(([name, phrases]) => { list.append(el('h2', 'ph', name)); phrases.forEach(ph => list.append(recRow(ph))); });
    screen('My voice', parentMenu, {}, el('div', 'scroll', null, [list]));
  }, 'grown');
}
function recRow(phrase) {
  const shown = phrase.startsWith('sound|') ? READ_SOUND_HINT[phrase.slice(6)] : phrase;     // reading sounds show a word to copy from
  const row = el('div', 'rrow'), label = el('span', 'rlab', shown.length > 40 ? shown.slice(0, 38) + '…' : shown);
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
      el('p', 'pnote', 'Foxlings collects nothing from your child. No accounts, no ads, no analytics, no trackers, no chat, no purchases and no links out.'),
      el('p', 'pnote', 'Progress, stickers and any voice recordings stay on this device. The app does not use the internet after it has loaded.'),
      el('p', 'pnote', 'The grown-ups area is behind a hold-and-sum gate so little fingers cannot reach settings.'),
    ])]));
  }, 'grown');
}

// ---------- Boot ----------
// Music notes and stars that drift and twinkle around Kit on the start screen (pure CSS motion, no extra files).
const NOTE_SVG = {
  note: '<path d="M14 3v11.2A3.6 3.6 0 1 0 16 17V8h4V3Z"/>',
  beam: '<path d="M7 6.2 20 3.4v12.1a3.2 2.6 0 1 1-2-2.4V7.6L9 9.5v8.3a3.2 2.6 0 1 1-2-2.4Z"/>',
  star: '<path d="M12 2.8c.8 0 1.2 4.6 2.4 5.5s5.9.4 6.2 1.3-3.4 3.6-3.8 5 1.6 5.6.9 6.2-4.6-2.3-5.7-2.3-5 2.9-5.7 2.3 1.4-4.8.9-6.2-4.1-4.1-3.8-5 5-.4 6.2-1.3S11.2 2.8 12 2.8Z"/>',
};
function confetti() {
  const box = el('div', 'startfx'); box.setAttribute('aria-hidden', 'true');
  // [shape, colour, left %, top %, size px, delay s]
  [['beam', '#5EC8F2', 16, 18, 64, 0], ['beam', '#FF5C8A', 10, 32, 76, 1.2], ['note', '#5EC8F2', 22, 46, 50, 2.1],
   ['note', '#B48CFF', 80, 34, 60, .6], ['note', '#FFD123', 84, 16, 48, 1.8], ['note', '#FFD123', 88, 52, 34, 2.6],
   ['star', '#FFD123', 8, 64, 58, .3], ['star', '#FFD123', 86, 70, 40, 1.5], ['star', '#FFD123', 26, 8, 30, 2.4],
   ['star', '#FFE88A', 70, 6, 26, .9], ['note', '#FF8A3D', 6, 50, 36, 3.1], ['star', '#FFE88A', 93, 40, 24, 2]]
    .forEach(([k, c, x, y, sz, d], i) => {
      const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      s.setAttribute('viewBox', '0 0 24 24'); s.innerHTML = NOTE_SVG[k];
      s.classList.add('fx', k === 'star' ? 'fxstar' : 'fxnote');
      Object.assign(s.style, { left: x + '%', top: y + '%', width: 'clamp(' + Math.round(sz * .85) + 'px, ' + (sz / 5).toFixed(1) + 'vmin, ' + Math.round(sz * 1.7) + 'px)', fill: c, animationDelay: -d + 's, ' + (-d * 1.3) + 's' });
      s.style.setProperty('--r', ((i * 37) % 30 - 15) + 'deg');
      box.append(s);
    });
  return box;
}
// A big "Tap to start" with Kit: the first tap unlocks sound on every browser (required on iPad/iPhone).
function startScreen() {
  go(() => {
    const s = el('div', 'foxstart');
    doodles(s); s.append(confetti());
    const kit = buddy3d('kit', 'kit', 'Kit the Fox', { mood: 'dance' });
    const b = button('startbtn', null, () => { unlockAudio(); home(); setTimeout(() => say(LINES.hello), 150); });
    b.append(icon('play'), el('span', null, 'Tap to start'));
    s.append(kit, wordmark(), b);
    app.append(s);
  });
}
startScreen();
loadRecs().catch(() => {});
fetch('audio/manifest.json').then(r => r.json()).then(async m => {
  manifest = m;
  await sleep(1500);      // let Kit's 3D warm up first; voices aren't needed until the first tap
  // Only the common lines are decoded ahead of time; everything else decodes on first use (iPad memory).
  preload(Object.keys(m).filter(k => /^(\d+|[A-Z])$/.test(k) || PRAISE.includes(k) || Object.values(LINES).includes(k)));
}).catch(() => {});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
