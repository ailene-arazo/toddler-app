// Little Learners prototype: Numbers module. No network, no tracking.
const FREE_LIMIT = 3;          // free tier: numbers 1-3
let unlocked = localStorage.getItem('unlocked') === '1'; // TODO: set via license-key check
const COLORS = ['#e63946', '#f4a261', '#2a9d8f', '#457b9d', '#9b5de5', '#06a77d', '#ef476f', '#118ab2', '#fb8500', '#6a4c93'];
const THINGS = ['🍎', '⭐', '🐥', '🎈', '🐟', '🌸', '🚗', '🍪', '🐞', '🦋'];
const app = document.getElementById('app');

// Pick the friendliest English voice the device offers (warm, natural, female-sounding voices read best to toddlers).
const PREFERRED = ['Microsoft Aria', 'Microsoft Jenny', 'Google US English', 'Samantha', 'Ava', 'Allison', 'Karen', 'Moira', 'Zira', 'Natural'];
let voice = null;
function pickVoice() {
  const all = (window.speechSynthesis ? speechSynthesis.getVoices() : []).filter(v => v.lang.startsWith('en'));
  for (const name of PREFERRED) {
    const hit = all.find(v => v.name.includes(name));
    if (hit) return (voice = hit);
  }
  voice = all.find(v => v.lang === 'en-US') || all[0] || null;
}
if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }

function speak(text) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  if (voice) u.voice = voice;
  u.lang = 'en-US'; u.rate = 0.75; u.pitch = 1.25; u.volume = 1; // slow, clear and gently bright
  speechSynthesis.speak(u);
}

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

function topbar(title, onBack) {
  const bar = el('div', 'topbar');
  const back = el('button', 'back', '⬅');
  back.onclick = onBack;
  bar.append(back, el('h1', 'title', title), el('div'));
  bar.lastChild.style.width = '64px';
  return bar;
}

function home() {
  app.replaceChildren(el('h1', 'hero hello', 'Little Learners'));
  const grid = el('div', 'grid');
  const numbers = el('button', 'tile hello', '123');
  numbers.style.setProperty('--c', '#2a9d8f');
  numbers.onclick = numbersMenu;
  grid.append(numbers);
  app.append(grid);
  // Letters, Vocabulary, Faith pack: next modules.
}

function numbersMenu() {
  app.replaceChildren(topbar('Numbers', home));
  const grid = el('div', 'grid');
  for (let n = 1; n <= 10; n++) {
    const locked = !unlocked && n > FREE_LIMIT;
    const t = el('button', 'tile' + (locked ? ' locked' : ''), String(n));
    t.style.setProperty('--c', COLORS[n - 1]);
    if (locked) t.append(el('span', 'lock', '🔒'));
    t.onclick = () => {
      if (locked) { t.classList.add('shake'); setTimeout(() => t.classList.remove('shake'), 400); return; }
      count(n);
    };
    grid.append(t);
  }
  app.append(grid);
}

function count(n) {
  app.replaceChildren(topbar('Count', numbersMenu));
  const big = el('p', 'big', String(n));
  const stage = el('div', 'stage');
  const emoji = THINGS[(n - 1) % THINGS.length];
  let popped = 0;
  for (let i = 0; i < n; i++) {
    const o = el('button', 'obj', emoji);
    o.onclick = () => {
      if (o.classList.contains('pop')) return;
      o.classList.add('pop');
      popped++;
      speak(String(popped));
      if (popped === n) setTimeout(() => speak(`${n}! Great job!`), 900);
    };
    stage.append(o);
  }
  app.append(big, stage);
  speak(String(n));
}

home();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
