// Letter games with Ellie: ABC cards, Trace, Pop the balloons, Letter puzzle, Find the letter.
// Loaded after app.js and uses its helpers (go, screen, say, tile, record, giveSticker...).

// Each capital letter as finger strokes, in writing order, inside a 100 x 120 box (x 6..94, y 10..116).
const LETTER_STROKES = {
  A: ['M50 10 L16 110', 'M50 10 L84 110', 'M29 74 L71 74'],
  B: ['M22 10 V110', 'M22 10 H54 C80 10 80 58 54 58 H22', 'M22 58 H58 C86 58 86 110 58 110 H22'],
  C: ['M82 30 C74 14 62 10 52 10 C28 10 16 34 16 60 C16 86 28 110 52 110 C62 110 74 106 82 90'],
  D: ['M22 10 V110', 'M22 10 H44 C96 10 96 110 44 110 H22'],
  E: ['M24 10 V110', 'M24 10 H80', 'M24 60 H72', 'M24 110 H80'],
  F: ['M24 10 V110', 'M24 10 H80', 'M24 60 H72'],
  G: ['M82 30 C74 14 62 10 52 10 C28 10 16 34 16 60 C16 86 28 110 52 110 C70 110 84 98 84 76 V66 H56'],
  H: ['M20 10 V110', 'M80 10 V110', 'M20 60 H80'],
  I: ['M50 10 V110', 'M30 10 H70', 'M30 110 H70'],
  J: ['M68 10 V82 C68 102 58 110 46 110 C34 110 24 102 22 90'],
  K: ['M24 10 V110', 'M78 10 L24 68', 'M42 50 L80 110'],
  L: ['M26 10 V110 H78'],
  M: ['M14 110 V10 L50 72 L86 10 V110'],
  N: ['M20 110 V10 L80 110 V10'],
  O: ['M50 10 C24 10 14 36 14 60 C14 84 24 110 50 110 C76 110 86 84 86 60 C86 36 76 10 50 10'],
  P: ['M24 10 V110', 'M24 10 H54 C84 10 84 64 54 64 H24'],
  Q: ['M50 10 C24 10 14 36 14 60 C14 84 24 110 50 110 C76 110 86 84 86 60 C86 36 76 10 50 10', 'M60 86 L86 116'],
  R: ['M24 10 V110', 'M24 10 H54 C84 10 84 62 54 62 H24', 'M50 62 L82 110'],
  S: ['M80 28 C74 14 62 10 50 10 C32 10 22 20 22 34 C22 50 36 55 50 59 C66 64 80 70 80 86 C80 102 66 110 50 110 C36 110 24 104 18 92'],
  T: ['M14 10 H86', 'M50 10 V110'],
  U: ['M20 10 V74 C20 96 32 110 50 110 C68 110 80 96 80 74 V10'],
  V: ['M14 10 L50 110 L86 10'],
  W: ['M6 10 L28 110 L50 36 L72 110 L94 10'],
  X: ['M18 10 L82 110', 'M82 10 L18 110'],
  Y: ['M16 10 L50 60', 'M84 10 L50 60', 'M50 60 V110'],
  Z: ['M18 10 H82 L18 110 H82'],
};
const ABC = Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i));
const LETTER_INK = ['#FF6B1A', '#00E5C8', '#FF6B1A', '#FFD123', '#FF407D', '#8A3FFC'];
const BALLOON_COLS = ['#FF6B1A', '#00E5C8', '#FF6B1A', '#FFD123', '#FF407D', '#8A3FFC', '#FF8A3D'];
const SVGNS = 'http://www.w3.org/2000/svg';
const LETTER_BOX = '-12 -8 124 136';

function svgEl(tag, attrs = {}) {
  const e = document.createElementNS(SVGNS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  return e;
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const ptsToD = pts => 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L');
function svgPoint(svg, e) {
  const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
  const p = pt.matrixTransform(svg.getScreenCTM().inverse()); return [p.x, p.y];
}
// Turn a stroke into evenly spaced points (the path must be inside a rendered <svg>).
function sample(svg, d, step = 2.5) {
  const p = svgEl('path', { d, fill: 'none' }); svg.append(p);
  const len = p.getTotalLength(), n = Math.max(2, Math.ceil(len / step)), pts = [];
  for (let i = 0; i <= n; i++) { const q = p.getPointAtLength(len * i / n); pts.push([q.x, q.y]); }
  p.remove();
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + dist(pts[i - 1], pts[i]));
  return { pts, cum, len: cum[cum.length - 1] };
}
const letterOf = L => LETTERS[ABC.indexOf(L)];
const isFor = L => `${L} is for ${letterOf(L).w}!`;
async function celebrateLetter(L, wordNode) {
  const mine = run;
  sfx.win(); stars(10);
  await say(L); if (mine === run) await say(isFor(L), wordNode);
}
// A sticker after every few finished letters, so tracing and puzzles stay quick.
async function maybeSticker(topic, every = 3) {
  const n = store.get(topic + '.n', 0) + 1; store.set(topic + '.n', n);
  if (n % every === 0) await giveSticker(topic);
}

// ---------- tile art for the Letters hub ----------
function miniSvg(inner, vb = LETTER_BOX, cls = 'gart') {
  const s = svgEl('svg', { viewBox: vb, class: cls }); s.innerHTML = inner; return s;
}
const gameArt = {
  abc: () => el('div', 'tart-row', null, [chip('A', '#FFFFFF', 'ltr'), chip('B', '#FFFFFF', 'ltr'), chip('C', '#FFFFFF', 'ltr')]),
  trace: () => miniSvg(
    LETTER_STROKES.A.map(d => `<path d="${d}" fill="none" stroke="#fff" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>`).join('') +
    LETTER_STROKES.A.map(d => `<path d="${d}" fill="none" stroke="#BFD9E8" stroke-width="2.5" stroke-dasharray="4 6" stroke-linecap="round"/>`).join('') +
    '<path d="M50 10 L16 110" fill="none" stroke="#FF6B1A" stroke-width="13" stroke-linecap="round"/>' +
    '<path d="M50 10 L33 60" fill="none" stroke="#FF6B1A" stroke-width="13" stroke-linecap="round"/>' +
    '<circle cx="50" cy="10" r="9" fill="#FF6B1A" stroke="#fff" stroke-width="3"/>'),
  balloons: () => miniSvg([['A', 20, 52, '#FF6B1A'], ['B', 62, 30, '#00E5C8'], ['A', 98, 58, '#8A3FFC']].map(([t, x, y, c]) =>
    `<path d="M${x} ${y + 34} q-4 18 4 34" fill="none" stroke="#B7A898" stroke-width="2"/>` +
    `<ellipse cx="${x}" cy="${y}" rx="24" ry="29" fill="${c}"/><path d="M${x - 5} ${y + 30} h10 l-5 6z" fill="${c}"/>` +
    `<ellipse cx="${x - 9}" cy="${y - 12}" rx="5" ry="8" fill="#fff" opacity=".5"/>` +
    `<text x="${x}" y="${y + 11}" text-anchor="middle" font-family="Andika, sans-serif" font-weight="700" font-size="32" fill="#fff">${t}</text>`).join(''), '-8 -4 136 116'),
  puzzle: () => miniSvg(
    `<path d="M50 10 L16 110" fill="none" stroke="#FF6B1A" stroke-width="16" stroke-linecap="round" transform="translate(-6 0)"/>` +
    `<path d="M50 10 L84 110" fill="none" stroke="#00E5C8" stroke-width="16" stroke-linecap="round" transform="translate(8 -4)"/>` +
    `<path d="M29 74 L71 74" fill="none" stroke="#FFD123" stroke-width="16" stroke-linecap="round" transform="translate(4 14) rotate(-12 50 74)"/>`),
  find: () => miniSvg(
    `<rect x="4" y="16" width="70" height="78" rx="18" fill="#fff"/>` +
    `<text x="39" y="78" text-anchor="middle" font-family="Andika, sans-serif" font-weight="700" font-size="62" fill="#3B2B26">A</text>` +
    `<circle cx="82" cy="72" r="24" fill="#FFF7D6" fill-opacity=".55" stroke="#fff" stroke-width="9"/>` +
    `<path d="M99 90 L116 108" stroke="#fff" stroke-width="12" stroke-linecap="round"/>`, '-4 0 128 120'),
};

// ---------- Letters hub ----------
function lettersHub() {
  go(() => {
    const grid = el('div', 'grid big');
    grid.append(
      tile(gameArt.abc(), 'ABC', '#FF407D', () => lettersMenu(LETTERS, 'Letters', lettersHub)),
      tile(gameArt.trace(), 'Trace', '#00E5C8', () => traceGame()),
      tile(gameArt.balloons(), 'Pop!', '#FFD123', () => balloonPop()),
      tile(gameArt.puzzle(), 'Puzzle', '#FF6B1A', () => letterPuzzle()),
      tile(gameArt.find(), 'Find it', '#8A3FFC', findLetter),
    );
    screen('Letters', learnMenu, {}, grid, host('ellie'));
  });
}

// ---------- 1. Trace: follow the green dot with a finger ----------
function traceGame(idx) {
  const i = idx ?? store.get('trace.last', 0);
  store.set('trace.last', i);
  go(() => {
    const L = ABC[i], item = LETTERS[i], color = LETTER_INK[i % LETTER_INK.length];
    const svg = svgEl('svg', { viewBox: LETTER_BOX, class: 'tracesvg' });
    const board = el('div', 'traceboard nopop', null, [svg]);
    const word = el('span', 'tword', item.w);
    const cap = button('tracecap', null, () => say(isFor(L), word)); cap.append(pic(item, 'art tpic'), word);
    const prev = button('rbtn side', null, () => traceGame((i + 25) % 26)); prev.append(icon('prev')); prev.setAttribute('aria-label', 'Previous letter');
    const next = button('rbtn side', null, () => traceGame((i + 1) % 26)); next.append(icon('next')); next.setAttribute('aria-label', 'Next letter');
    const intro = async () => { const mine = run; await say(LINES.trace); if (mine === run) say(L); };
    screen('Trace', lettersHub, { replay: intro }, el('div', 'traceview', null, [prev, el('div', 'tracecol', null, [board, cap]), next]), host('ellie'));

    const strokes = LETTER_STROKES[L].map(d => sample(svg, d));
    const guide = svgEl('g'), ink = svgEl('g'), dots = svgEl('g');
    svg.append(guide, ink, dots);
    strokes.forEach(s => {
      guide.append(svgEl('path', { d: ptsToD(s.pts), class: 'tguide' }));
      guide.append(svgEl('path', { d: ptsToD(s.pts), class: 'tdash' }));
    });
    const inks = strokes.map(s => {
      const p = svgEl('path', { d: ptsToD(s.pts), class: 'tink', stroke: color });
      p.style.strokeDasharray = s.len; p.style.strokeDashoffset = s.len; ink.append(p); return p;
    });
    // A little ghost dot runs along the current stroke to show the way; the green dot is where to put your finger.
    const ghost = svgEl('circle', { r: 4.5, class: 'tghost' });
    const motion = svgEl('animateMotion', { dur: '1.8s', repeatCount: 'indefinite' }); ghost.append(motion);
    const head = svgEl('circle', { r: 9, class: 'thead' });
    dots.append(ghost, head);

    let si = 0, k = 0, active = false, done = false, lastNudge = 0;
    const TOL = 14;
    const paint = () => {
      const s = strokes[si];
      inks[si].style.strokeDashoffset = s.len - s.cum[k];
      head.setAttribute('cx', s.pts[k][0]); head.setAttribute('cy', s.pts[k][1]);
    };
    const showGhost = on => {
      ghost.style.display = on && !done ? '' : 'none';
      if (on && !done) { motion.setAttribute('path', ptsToD(strokes[si].pts)); try { svg.setCurrentTime(0); } catch {} }
    };
    paint(); showGhost(true);

    svg.addEventListener('pointerdown', e => {
      if (done) return;
      e.preventDefault();
      const p = svgPoint(svg, e);
      if (dist(p, strokes[si].pts[k]) < TOL * 1.7) {
        active = true; svg.setPointerCapture(e.pointerId); showGhost(false); head.classList.add('on'); move(p);
      } else if (Date.now() - lastNudge > 2500) {
        lastNudge = Date.now(); wobble(board); say(LINES.startDot);
      }
    });
    svg.addEventListener('pointermove', e => { if (active) move(svgPoint(svg, e)); });
    const lift = () => { if (!active) return; active = false; head.classList.remove('on'); showGhost(true); };
    svg.addEventListener('pointerup', lift); svg.addEventListener('pointercancel', lift);

    function move(p) {
      const s = strokes[si];
      let best = k;   // jump to the furthest nearby point a little ahead, so curves and corners feel smooth
      for (let j = k + 1; j < Math.min(s.pts.length, k + 9); j++) if (dist(p, s.pts[j]) < TOL) best = j;
      if (best === k) return;
      k = best; paint();
      if (k >= s.pts.length - 2) strokeDone();
    }
    async function strokeDone() {
      const s = strokes[si];
      k = s.pts.length - 1; paint();
      tone(midi(64 + si * 3), .25, 'triangle', .14);
      si++; k = 0; active = false; head.classList.remove('on');
      if (si < strokes.length) { paint(); showGhost(true); return; }
      done = true; showGhost(false); head.style.display = 'none';
      svg.classList.add('tdone'); board.classList.add('glowing'); next.classList.add('ready');
      record('trace', L, true);
      await celebrateLetter(L, word);
      await maybeSticker('trace');
    }
    intro();
  });
}

// ---------- 2. Pop the balloons: only the ones with the letter ----------
function balloonPop() {
  go(() => {
    const lvl = prog('balloons').level;                          // 2 to 4: more different letters as the child grows
    const L = pickTarget('balloons', ABC, x => x);
    const others = shuffle(ABC.filter(x => x !== L)).slice(0, lvl - 1);
    const GOAL = 5;
    let got = 0, finished = false;
    const marks = Array.from({ length: GOAL }, () => el('span', 'bmark'));
    const pill = el('div', 'qpill bpill', null, [el('span', null, 'Pop'), el('b', 'bletter', L), el('span', 'bmarks', null, marks)]);
    const field = el('div', 'field bfield nopop');
    const line = `Pop the ${L} balloons!`;
    screen('Pop the balloons!', lettersHub, { replay: () => say(line) }, pill, field, host('ellie'));
    const spawn = () => {
      if (finished) return;
      const onScreen = field.querySelectorAll('.balloon:not(.burst)');
      if (onScreen.length > 7) return;
      const hasTarget = [...onScreen].some(b => b.dataset.ch === L);
      const ch = (!hasTarget || Math.random() < .5) ? L : rand(others);
      const b = button('balloon', null, async () => {
        if (b.dataset.p || finished) return;
        if (ch === L) {
          b.dataset.p = 1; b.classList.add('burst'); sfx.pop(); tone(midi(67 + got * 2), .18, 'triangle', .12);
          marks[got].classList.add('on'); got++; record('balloons', L, true);
          setTimeout(() => b.remove(), 300);
          if (got >= GOAL) {
            finished = true; const mine = run;
            field.querySelectorAll('.balloon').forEach(x => x.classList.add('away'));
            await celebrateLetter(L);
            if (mine !== run) return;
            await giveSticker('balloons');
            if (mine === run) balloonPop();
          } else say(L);
        } else {
          wobble(b); sfx.soft(); record('balloons', L, false); say(ch);
        }
      });
      b.dataset.ch = ch;
      b.append(el('span', 'bl', ch));
      b.style.left = (4 + Math.random() * 76) + '%';
      b.style.setProperty('--b', rand(BALLOON_COLS));
      b.style.animationDuration = `${9 + Math.random() * 4}s, ${2.4 + Math.random()}s`;
      b.addEventListener('animationend', ev => { if (ev.animationName === 'rise-up') b.remove(); });
      field.append(b);
    };
    spawn(); setTimeout(spawn, 500);
    const id = setInterval(spawn, 1150);
    onLeave(() => clearInterval(id));
    say(line);
  });
}

// ---------- 3. Letter puzzle: drag the pieces into the letter ----------
function letterPuzzle(idx) {
  const i = idx ?? store.get('puzzle.last', 0);
  store.set('puzzle.last', i);
  go(() => {
    const L = ABC[i], item = LETTERS[i];
    const wide = innerWidth > innerHeight * .95;
    const vb = wide ? [-12, -8, 316, 136] : [-12, -8, 124, 252];
    const svg = svgEl('svg', { viewBox: vb.join(' '), class: 'puzzlesvg ' + (wide ? 'wide' : 'tall') });
    const word = el('span', 'tword', item.w);
    const cap = button('tracecap hidden', null, () => say(isFor(L), word)); cap.append(pic(item, 'art tpic'), word);
    const next = button('rbtn side', null, () => letterPuzzle((i + 1) % 26)); next.append(icon('next')); next.setAttribute('aria-label', 'Next letter');
    const intro = async () => { const mine = run; await say(LINES.puzzle); if (mine === run) say(L); };
    screen('Letter puzzle', lettersHub, { replay: intro },
      el('div', 'puzzleview', null, [el('div', 'puzzlecol', null, [el('div', 'puzzleboard nopop', null, [svg]), cap]), next]), host('ellie'));

    // board + tray backgrounds
    svg.append(svgEl('rect', { x: -10, y: -6, width: 120, height: 132, rx: 16, class: 'pboard' }));
    const tray = wide ? { x: 120, y: -6, w: 182, h: 132 } : { x: -10, y: 132, w: 120, h: 112 };
    svg.append(svgEl('rect', { x: tray.x, y: tray.y, width: tray.w, height: tray.h, rx: 16, class: 'ptray' }));

    // Cut long strokes into 2 or 3 pieces so every letter has at least two pieces.
    const pieces = [];
    LETTER_STROKES[L].forEach(d => {
      const s = sample(svg, d, 2);
      const parts = Math.min(3, Math.max(LETTER_STROKES[L].length === 1 ? 2 : 1, Math.ceil(s.len / 90)));
      for (let p = 0; p < parts; p++) {
        const a = s.cum.findIndex(c => c >= s.len * p / parts), b = s.cum.findIndex(c => c >= s.len * (p + 1) / parts - .01);
        pieces.push(s.pts.slice(Math.max(0, a), (b < 0 ? s.pts.length : b + 1)));
      }
    });
    const slots = svgEl('g'), layer = svgEl('g');
    svg.append(slots, layer);
    pieces.forEach(pts => {
      slots.append(svgEl('path', { d: ptsToD(pts), class: 'pslot' }));
      slots.append(svgEl('path', { d: ptsToD(pts), class: 'tdash' }));
    });
    // tray layout
    const n = pieces.length, cols = wide ? 2 : Math.min(n, 3), rows = Math.ceil(n / cols);
    const cw = tray.w / cols, ch = tray.h / rows;
    const order = shuffle(pieces.map((_, j) => j));
    let placed = 0, solved = false;
    pieces.forEach((pts, j) => {
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
      const bx0 = Math.min(...xs), bx1 = Math.max(...xs), by0 = Math.min(...ys), by1 = Math.max(...ys);
      const c = [(bx0 + bx1) / 2, (by0 + by1) / 2];
      const slot = order.indexOf(j), sc = [tray.x + cw * (slot % cols + .5), tray.y + ch * (Math.floor(slot / cols) + .5)];
      const scale = Math.max(.38, Math.min(1, (cw - 16) / (bx1 - bx0 + 16), (ch - 16) / (by1 - by0 + 16)));
      const home = [sc[0] - c[0], sc[1] - c[1]];
      const g = svgEl('g', { class: 'ppiece' });
      const col = LETTER_INK[(i + j) % LETTER_INK.length];
      g.append(svgEl('path', { d: ptsToD(pts), class: 'pbody', stroke: col }),
        svgEl('path', { d: ptsToD(pts), class: 'pshine', transform: 'translate(-1.6 -1.8)' }),
        svgEl('path', { d: ptsToD(pts), class: 'phit' }));
      let t = [...home], s = scale, drag = null;
      const set = () => { g.style.transform = `translate(${t[0]}px, ${t[1]}px) scale(${s})`; };
      set(); layer.append(g);
      g.addEventListener('pointerdown', e => {
        if (g.classList.contains('placed') || solved) return;
        e.preventDefault(); e.stopPropagation();
        drag = { p0: svgPoint(svg, e), t0: [...t], moved: false };
        g.setPointerCapture(e.pointerId); g.classList.add('lift'); layer.append(g);
        s = 1; set(); sfx.pop();
      });
      g.addEventListener('pointermove', e => {
        if (!drag) return;
        const p = svgPoint(svg, e), dx = p[0] - drag.p0[0], dy = p[1] - drag.p0[1];
        if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
        t = [drag.t0[0] + dx, drag.t0[1] + dy]; set();
      });
      const drop = () => {
        if (!drag) return;
        const moved = drag.moved; drag = null; g.classList.remove('lift');
        if (!moved || Math.hypot(t[0], t[1]) < 24) return place();       // a tap also sends the piece home
        t = [...home]; s = scale; set(); wobble(g); sfx.soft(); record('puzzle', L, false);
      };
      const place = async () => {
        t = [0, 0]; s = 1; set(); g.classList.add('placed');
        tone(midi(62 + placed * 3), .25, 'triangle', .14); placed++;
        if (placed < n) return;
        solved = true; record('puzzle', L, true);
        await sleep(450);
        svg.classList.add('solved'); cap.classList.remove('hidden'); next.classList.add('ready');
        await celebrateLetter(L, word);
        await maybeSticker('puzzle');
      };
      g.addEventListener('pointerup', drop); g.addEventListener('pointercancel', drop);
    });
    intro();
  });
}

// ---------- 4. Find the letter: listen, then tap it ----------
function findLetter() {
  quiz({
    topic: 'findletter', titleText: 'Find the letter!', back: lettersHub, hostName: 'ellie', pool: ABC, keyOf: x => x,
    ask: L => say(`Find the letter ${L}!`), right: isFor,
    draw: L => { const t = el('span', 'qletter', L + L.toLowerCase()); t.style.color = mix(LETTER_INK[ABC.indexOf(L) % LETTER_INK.length], '#3B2B26', .35); return t; },
  });
}
function mix(a, b, t) {
  const h = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
  const [x, y] = [h(a), h(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
