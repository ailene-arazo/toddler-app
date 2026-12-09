// The Foxlings cast in 3D, all built from kit3d.js. Usage: create('kit') → Character (see kit3d.js).
import {
  THREE, fur, gloss, furVC, ball, mesh, lathe, tube, plump, gradeY, stick, face, body, feet, arms, rig, Character,
} from './kit3d.js';

// ---------- small shared builders ----------
function headParts(hex, s = [1.22, 1, 1]) {
  const head = new THREE.Group(), parts = [ball(fur(hex), [0, 0, 0], s)];
  head.add(parts[0]);
  return { head, parts, add: (m, onFace = true) => { head.add(m); if (onFace) parts.push(m); return m; } };
}

// pointed fox/cat ear with dark tip and soft inner
function pointyEar(hex, tip, inner, side, { x = 0.6, y = 0.66, tilt = 0.32, w = 0.42, h = 1.03 } = {}) {
  const ear = new THREE.Group();
  ear.position.set(side * x, y, -0.08); ear.rotation.set(-0.1, 0, -side * tilt);
  const outer = lathe([[0, 0], [w, 0.02], [w * 0.98, 0.3 * h], [w * 0.76, 0.6 * h], [w * 0.43, 0.84 * h], [w * 0.14, 0.97 * h], [0, h]]);
  gradeY(outer, hex, tip ?? hex, 0.66 * h, 0.78 * h);
  ear.add(mesh(outer, furVC(), [0, 0, 0], [1, 1, 0.5]));
  ear.add(mesh(lathe([[0, 0], [w * 0.64, 0.02], [w * 0.62, 0.25 * h], [w * 0.43, 0.5 * h], [w * 0.2, 0.66 * h], [0, 0.7 * h]]), fur(inner), [0, 0.06, 0.14], [1, 1, 0.3]));
  return ear;
}
// round teddy ear
function roundEar(hex, inner, side, { x = 0.62, y = 0.72, r = 0.27 } = {}) {
  const ear = new THREE.Group(); ear.position.set(side * x, y, 0);
  ear.add(ball(fur(hex), [0, 0, 0], [r, r, r * 0.55]));
  ear.add(ball(fur(inner), [0, -0.02, r * 0.3], [r * 0.6, r * 0.6, r * 0.25]));
  return ear;
}
// soft hair curl / chick tuft
const curl = (hex, pos, rot, s = 1) => mesh(lathe([[0, 0], [0.16, 0.02], [0.13, 0.15], [0.05, 0.3], [0, 0.34]], 32), fur(hex), pos, [s, s, s * 0.8], rot);
// tail along points, fat in the middle, optional tip colour
function bushyTail(points, rmax, hex, tipHex, at) {
  const g = new THREE.Group(); g.position.set(...at);
  g.add(mesh(tube(points, plump(rmax, 0.2), { color: { a: hex, b: tipHex ?? hex, from: 0.76, to: 0.86 } }), furVC()));
  return g;
}
function ropeTail(points, hex, tuftHex, at, r = 0.06) {
  const g = new THREE.Group(); g.position.set(...at);
  g.add(mesh(tube(points, () => r), fur(hex)));
  g.add(ball(fur(tuftHex), points.at(-1), [0.16, 0.2, 0.16]));
  return g;
}
// fan of feathers behind a bird
function featherFan(hex, at, n = 3, len = 0.42) {
  const g = new THREE.Group(); g.position.set(...at);
  for (let i = 0; i < n; i++) {
    const a = (i - (n - 1) / 2) * 0.45;
    g.add(ball(fur(hex), [Math.sin(a) * len * 0.6, len * 0.6, -0.05], [0.13, len, 0.08], [-0.5, 0, -a]));
  }
  return g;
}
const finish = (name, parts) => new Character(name, rig(parts));

// ---------- the cast ----------
export const CAST = {
  // Kit the Fox – the hero. Orange, cream face, teal headphones.
  kit() {
    const ORANGE = 0xff8a3d, CREAM = 0xfff4e4;
    const b = body(ORANGE, { tummy: CREAM });
    b.add(feet(0x6e3b22));
    const h = headParts(ORANGE);
    h.add(curl(ORANGE, [0.02, 0.9, 0.25], [0.25, 0, -0.35]), false);
    h.add(curl(ORANGE, [-0.14, 0.9, 0.2], [0.2, 0, 0.45], 0.75), false);
    h.add(ball(fur(CREAM), [0, -0.33, 0.3], [0.98, 0.58, 0.74]));
    for (const s of [-1, 1]) {
      h.add(ball(fur(CREAM), [s * 0.98, -0.33, 0.18], [0.36, 0.25, 0.3], [0, 0, s * -0.35]));
      h.add(ball(fur(CREAM), [s * 1.12, -0.18, 0.05], [0.22, 0.15, 0.2], [0, 0, s * -0.6]));
    }
    h.add(ball(fur(CREAM), [0, -0.3, 0.8], [0.44, 0.32, 0.36]));
    const eyes = face(h.head, h.parts, { eyeX: 0.4, eyeY: 0.12, blushX: 0.68, blushY: -0.13, nose: -0.14, mouth: -0.31 });
    const ears = [-1, 1].map(s => { const e = pointyEar(ORANGE, 0x4a2a1c, 0xffc9b5, s); h.head.add(e); return { obj: e }; });
    // headphones
    const TEAL = gloss(0x2ccfd3), PINK = gloss(0xff5aa5);
    h.head.add(mesh(new THREE.TorusGeometry(1.33, 0.12, 24, 80, Math.PI), TEAL, [0, -0.02, -0.15], [1, 1.02, 1], [-0.12, 0, 0]));
    for (const s of [-1, 1]) {
      const cup = new THREE.Group(); cup.position.set(s * 1.22, -0.05, -0.05);
      cup.add(ball(TEAL, [0, 0, 0], [0.3, 0.48, 0.48]));
      cup.add(mesh(new THREE.TorusGeometry(0.36, 0.07, 16, 48), PINK, [s * 0.2, 0, 0], 1, [0, Math.PI / 2, 0]));
      cup.add(ball(gloss(0x1b9aa6), [s * 0.22, 0, 0], [0.08, 0.3, 0.3]));
      cup.add(ball(fur(0x3b3566), [s * -0.14, 0, 0], [0.14, 0.42, 0.42]));
      h.head.add(cup);
    }
    const tail = bushyTail([[0, 0, 0], [0.45, 0.1, -0.2], [0.75, 0.55, -0.3], [0.72, 1.1, -0.25], [0.45, 1.45, -0.15]], 0.46, ORANGE, CREAM, [0.3, 0.3, -0.38]);
    return finish('kit', { bodyGroup: b, head: h.head, arms: arms(ORANGE, { paw: 0x6e3b22 }), ears, tail, eyes });
  },

  // Pip the lamb – cream wool, peachy face, blue scarf.
  pip() {
    const WOOL = 0xfffaf2, WOOLS = 0xf3e9d8, FACE = 0xfbe1c9, HOOF = 0x8b6a58;
    const b = body(WOOLS);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; b.add(ball(fur(i % 2 ? WOOL : WOOLS), [Math.cos(a) * 0.5, 0.42 + (i % 3) * 0.16, Math.sin(a) * 0.45], 0.25)); }
    b.add(feet(HOOF));
    b.add(mesh(new THREE.TorusGeometry(0.4, 0.1, 16, 40), fur(0x7ab3e0), [0, 1.08, 0.02], 1, [Math.PI / 2 + 0.1, 0, 0]));
    b.add(mesh(new THREE.CapsuleGeometry(0.08, 0.28, 6, 16), fur(0x7ab3e0), [0.2, 0.88, 0.38], 1, [0.2, 0, 0.15]));
    const h = headParts(FACE, [1.1, 0.95, 0.95]);
    for (let i = 0; i <= 10; i++) { const a = Math.PI * (i / 10); h.add(ball(fur(i % 2 ? WOOL : WOOLS), [Math.cos(a) * 0.95, 0.3 + Math.sin(a) * 0.55, -0.05], 0.34), false); }
    h.add(ball(fur(WOOL), [0, 0.65, -0.35], [0.9, 0.55, 0.7]), false);
    const eyes = face(h.head, h.parts, { eyeX: 0.36, eyeY: 0.0, blushX: 0.62, blushY: -0.22, nose: -0.2, noseColor: 0xc7867a, noseSize: 0.8, mouth: -0.38 });
    const ears = [-1, 1].map(s => {
      const e = new THREE.Group(); e.position.set(s * 0.98, 0.12, -0.05); e.rotation.z = s * -0.45;
      e.add(ball(fur(0xd9a48a), [s * 0.28, 0, 0], [0.34, 0.13, 0.2]));
      e.add(ball(fur(0xf7b6c8), [s * 0.3, 0, 0.08], [0.22, 0.07, 0.1]));
      h.head.add(e); return { obj: e, axis: 'z' };
    });
    return finish('pip', { bodyGroup: b, head: h.head, headY: 1.9, arms: arms(WOOLS, { paw: HOOF }), ears, eyes });
  },

  // Ellie the elephant – sky blue, big soft ears, curly trunk, little flower.
  ellie() {
    const BLUE = 0x7ab3e0, HEAD = 0x86bce6, EAR = 0xa3cdf0;
    const b = body(BLUE, { tummy: 0xd4e9fb }); b.add(feet(0x6aa3d4));
    const h = headParts(HEAD, [1.15, 1, 1]);
    const eyes = face(h.head, h.parts, { eyeX: 0.4, eyeY: 0.18, blushX: 0.68, blushY: -0.12 });
    const trunk = [[0, -0.12, 0.85], [0, -0.38, 1.12], [0.06, -0.6, 1.25], [0.26, -0.66, 1.3], [0.4, -0.5, 1.3]];
    h.add(mesh(tube(trunk, t => 0.21 - 0.09 * t), fur(0x97c7ec)), false);
    h.add(ball(fur(0x97c7ec), trunk.at(-1), 0.12), false);
    const ears = [-1, 1].map(s => {
      const e = new THREE.Group(); e.position.set(s * 0.95, 0.0, -0.15); e.rotation.y = s * 0.45;
      e.add(ball(fur(EAR), [s * 0.38, 0, 0], [0.55, 0.68, 0.12]));
      e.add(ball(fur(0xf7c3d4), [s * 0.4, -0.02, 0.07], [0.37, 0.48, 0.06]));
      h.head.add(e); return { obj: e, axis: 'y' };
    });
    const flower = new THREE.Group(); flower.position.set(0.45, 0.88, 0.22); flower.rotation.set(-0.5, 0, -0.4);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; flower.add(ball(fur(0xfff6d5), [Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0], [0.09, 0.09, 0.04])); }
    flower.add(ball(gloss(0xffc94a), [0, 0, 0.03], [0.08, 0.08, 0.05]));
    h.head.add(flower);
    return finish('ellie', { bodyGroup: b, head: h.head, arms: arms(BLUE, { paw: 0x6aa3d4 }), ears, eyes });
  },

  // Leo the lion – warm cream with a big fluffy orange mane.
  leo() {
    const B = 0xfdd8a8, BS = 0xf6c98e, MANE = 0xf58a4f, MUZ = 0xfff0d8;
    const b = body(B, { tummy: MUZ }); b.add(feet(BS));
    const h = headParts(0xfdd2a0, [1.12, 1, 0.95]);
    h.add(ball(fur(MUZ), [0, -0.3, 0.72], [0.48, 0.32, 0.34]));
    h.add(ball(fur(MANE), [0, 0, -0.3], [1.3, 1.22, 0.55]), false);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; h.add(ball(fur(i % 2 ? MANE : 0xf07a3c), [Math.cos(a) * 1.2, Math.sin(a) * 1.08, -0.25], 0.36), false); }
    const eyes = face(h.head, h.parts, { eyeX: 0.38, eyeY: 0.15, blushX: 0.66, blushY: -0.1, blush: 0xf48f6b, nose: -0.14, noseColor: 0x8b4a1f, mouth: -0.38 });
    const ears = [-1, 1].map(s => { const e = roundEar(BS, 0xf7b6a0, s, { x: 0.6, y: 0.78, r: 0.25 }); h.head.add(e); return { obj: e, axis: 'z' }; });
    const tail = ropeTail([[0, 0, 0], [0.4, 0, -0.3], [0.75, 0.35, -0.35], [0.8, 0.8, -0.3]], BS, MANE, [0.25, 0.25, -0.4]);
    return finish('leo', { bodyGroup: b, head: h.head, arms: arms(B, { paw: BS }), ears, tail, eyes });
  },

  // Professor Hoot the owl – sage green, cream face discs, round orange glasses, ear tufts.
  hoot() {
    const G = 0x7fc3a3, GS = 0x66ad8b, CREAM = 0xfdf1dc, ORANGE = 0xe0743a;
    const b = body(G, { tummy: CREAM, w: 1.12 }); b.add(feet(0xf5a04a, { bird: true }));
    const h = headParts(G, [1.25, 1, 1]);
    for (const s of [-1, 1]) h.add(ball(fur(CREAM), [s * 0.4, 0.05, 0.62], [0.42, 0.42, 0.38]));
    const eyes = face(h.head, h.parts, { eyeX: 0.4, eyeY: 0.05, blushX: 0.85, blushY: -0.28, beak: -0.3, beakColor: 0xf5a04a, beakSize: 1.35 });
    for (const s of [-1, 1]) stick(h.head, h.parts, mesh(new THREE.TorusGeometry(0.27, 0.035, 12, 40), gloss(ORANGE)), s * 0.4, 0.05, 0.04);
    h.head.add(mesh(new THREE.CapsuleGeometry(0.03, 0.14, 4, 8), gloss(ORANGE), [0, 0.1, 1.0], 1, [0, 0, Math.PI / 2]));
    const ears = [-1, 1].map(s => {
      const e = new THREE.Group(); e.position.set(s * 0.72, 0.72, 0); e.rotation.z = -s * 0.55;
      for (const [dx, dy, r] of [[0, 0.1, 0.17], [s * 0.1, 0.28, 0.13], [s * 0.17, 0.42, 0.09]]) e.add(ball(fur(GS), [dx, dy, 0], [r, r * 1.15, r * 0.7]));
      h.head.add(e); return { obj: e, axis: 'z' };
    });
    return finish('hoot', { bodyGroup: b, head: h.head, headY: 1.92, arms: arms(GS, { wing: true, x: 0.6 }), ears, eyes });
  },

  // Dusty the donkey – lilac grey, long ears, cream muzzle, coral blanket.
  dusty() {
    const B = 0xaeb0cf, BS = 0x9497b8, HOOF = 0x6f6a86, HAIR = 0x5d5a78;
    const b = body(B, { tummy: 0xeeeaf4 }); b.add(feet(HOOF));
    b.add(mesh(new THREE.CylinderGeometry(0.53, 0.58, 0.22, 40), fur(0xf58a4f), [0, 0.78, 0]));
    b.add(mesh(new THREE.CylinderGeometry(0.585, 0.585, 0.05, 40), fur(0xffc94a), [0, 0.74, 0]));
    const h = headParts(B, [1.1, 1, 1]);
    h.add(ball(fur(0xeeeaf4), [0, -0.38, 0.6], [0.66, 0.42, 0.48]));
    for (const [x, y, r] of [[-0.12, 0.88, 0.18], [0.06, 0.94, 0.2], [0.22, 0.86, 0.16]]) h.add(ball(fur(HAIR), [x, y, 0.35], r), false);
    const eyes = face(h.head, h.parts, { eyeX: 0.38, eyeY: 0.2, blushX: 0.72, blushY: -0.05, mouth: -0.56, mouthSize: 0.9 });
    for (const s of [-1, 1]) stick(h.head, h.parts, ball(gloss(0x8f87a8), [0, 0, 0], [0.05, 0.035, 0.03]), s * 0.16, -0.33, 0);
    const ears = [-1, 1].map(s => {
      const e = new THREE.Group(); e.position.set(s * 0.42, 0.72, -0.1); e.rotation.set(-0.1, 0, -s * 0.25);
      e.add(mesh(lathe([[0, 0], [0.2, 0.05], [0.25, 0.5], [0.17, 0.95], [0, 1.1]]), fur(B), [0, 0, 0], [1, 1, 0.55]));
      e.add(mesh(lathe([[0, 0], [0.12, 0.05], [0.15, 0.45], [0.1, 0.8], [0, 0.9]]), fur(0xf7b6c8), [0, 0.06, 0.1], [1, 1, 0.3]));
      h.head.add(e); return { obj: e };
    });
    const tail = ropeTail([[0, 0, 0], [0.3, -0.05, -0.25], [0.55, 0.1, -0.3]], BS, HAIR, [0.2, 0.35, -0.45], 0.05);
    return finish('dusty', { bodyGroup: b, head: h.head, arms: arms(B, { paw: HOOF }), ears, tail, eyes });
  },

  // Dovey the dove – soft white & sky blue, slim and graceful, big feathered wings, olive branch.
  dovey() {
    const B = 0xf4f8ff, BS = 0x8ec9ff, TIP = 0x4fa3f7;
    const b = body(B, { tummy: 0xffffff, w: 0.9, h: 1.05 }); b.add(feet(0xff9a8a, { bird: true, spread: 0.24 }));
    // long, swept-back tail feathers
    const tail = new THREE.Group(); tail.position.set(0, 0.32, -0.45);
    for (const [a, l] of [[-0.35, 0.55], [0, 0.65], [0.35, 0.55]]) tail.add(ball(fur(BS), [Math.sin(a) * 0.25, -0.05, -l * 0.55], [0.13, 0.07, l], [0.35, a, 0]));
    // wings: three layered feathers each, sky blue with deeper tips
    const wings = [-1, 1].map(s => {
      const w = new THREE.Group(); w.position.set(s * 0.5, 0.88, 0.0); w.userData.side = s;
      [[0, 0.42, BS], [0.18, 0.36, BS], [0.34, 0.28, TIP]].forEach(([dy, len, c], i) =>
        w.add(ball(fur(c), [s * (0.18 + i * 0.1), -0.08 - dy * 0.45, -0.05 - i * 0.03], [len, 0.13, 0.22], [0, 0, s * (-0.35 - i * 0.25)])));
      w.rotation.z = s * 0.25; return w;
    });
    const h = headParts(B, [1.08, 0.98, 0.98]);
    // a neat little swept crest
    h.add(curl(BS, [0.02, 0.88, 0.05], [-0.5, 0, -0.15], 1.1), false);
    h.add(curl(TIP, [-0.1, 0.84, 0.02], [-0.6, 0, 0.35], 0.8), false);
    const eyes = face(h.head, h.parts, { eyeX: 0.36, eyeY: 0.12, blushX: 0.62, blushY: -0.14, blush: 0xffa3c4, beak: -0.12, beakColor: 0xff9a8a, beakSize: 0.8 });
    // olive branch held in the beak
    const branch = new THREE.Group();
    branch.add(mesh(new THREE.CapsuleGeometry(0.025, 0.7, 4, 8), fur(0x6fae5a), [0.25, 0, 0], 1, [0, 0, Math.PI / 2]));
    for (const [x, sgn] of [[0.12, 1], [0.3, -1], [0.48, 1], [0.6, -1]]) branch.add(ball(fur(0x7cc45f), [x, sgn * 0.06, 0], [0.09, 0.045, 0.03], [0, 0, sgn * 0.6]));
    branch.position.set(0.38, -0.42, 0.18); branch.rotation.set(0.2, -0.4, 0.9); branch.scale.setScalar(1.15);
    wings[1].add(branch);
    return finish('dovey', { bodyGroup: b, head: h.head, headY: 1.98, arms: wings, ears: [], tail, eyes, scale: 0.95 });
  },

  // Mama Hettie the hen – plump and round, warm russet with a cream tummy, big red comb and wattle, upright tail.
  hettie() {
    const B = 0xe8743c, BS = 0xc95a2a, RED = 0xff3b4f, CREAM = 0xfff1d6;
    const b = body(B, { tummy: CREAM, w: 1.3, h: 0.95 }); b.add(feet(0xffb21e, { bird: true, spread: 0.32 }));
    // tall upright tail of dark feathers
    const tail = new THREE.Group(); tail.position.set(0, 0.6, -0.55);
    [[-0.45, BS], [-0.15, 0x7a3a1d], [0.15, BS], [0.45, 0x7a3a1d]].forEach(([a, c]) =>
      tail.add(ball(fur(c), [Math.sin(a) * 0.35, 0.35, -0.1], [0.14, 0.5, 0.1], [-0.35, 0, -a * 0.9])));
    // cream heart on the tummy
    const heart = new THREE.Shape();
    heart.moveTo(0, -0.12); heart.bezierCurveTo(-0.22, 0.02, -0.12, 0.18, 0, 0.07); heart.bezierCurveTo(0.12, 0.18, 0.22, 0.02, 0, -0.12);
    b.add(mesh(new THREE.ExtrudeGeometry(heart, { depth: 0.02, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3 }), fur(0xff8fb0), [0, 0.55, 0.72], 1.3));
    const h = headParts(B, [1.15, 1.0, 1.0]);
    // big three-lobed red comb
    { const sh = new THREE.Shape(); sh.moveTo(-0.42, 0); sh.bezierCurveTo(-0.5, 0.3, -0.32, 0.42, -0.22, 0.28); sh.bezierCurveTo(-0.2, 0.55, 0.1, 0.6, 0.06, 0.32);
      sh.bezierCurveTo(0.18, 0.52, 0.45, 0.42, 0.4, 0.18); sh.lineTo(0.42, 0); sh.closePath();
      h.add(mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.14, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 4, curveSegments: 20 }), gloss(RED), [0, 0.86, 0.02], 1, [0, Math.PI / 2, 0]), false); }
    const eyes = face(h.head, h.parts, { eyeX: 0.4, eyeY: 0.14, blushX: 0.68, blushY: -0.12, blush: 0xff6f8e, beak: -0.15, beakColor: 0xffb21e, beakSize: 1.1 });
    // red wattle under the beak
    for (const s of [-1, 1]) stick(h.head, h.parts, ball(gloss(RED), [0, 0, 0], [0.08, 0.13, 0.07]), s * 0.07, -0.5, 0.03);
    // little cream "apron" around the neck (mama look)
    b.add(mesh(new THREE.TorusGeometry(0.42, 0.08, 14, 40), fur(CREAM), [0, 1.04, 0.03], 1, [Math.PI / 2 + 0.1, 0, 0]));
    return finish('hettie', { bodyGroup: b, head: h.head, headY: 1.88, arms: arms(BS, { wing: true, x: 0.72, y: 0.72 }), ears: [], tail, eyes, scale: 1.02 });
  },

  // The chick – a little round sunshine-yellow baby.
  chick() {
    const B = 0xffd75e, BS = 0xffc94a;
    const b = body(B, { w: 0.95 }); b.add(feet(0xf5a04a, { bird: true, spread: 0.25 }));
    const h = headParts(B, [1.15, 1, 1]);
    h.add(curl(BS, [0, 0.92, 0.15], [0.3, 0, -0.3]), false);
    const eyes = face(h.head, h.parts, { eyeX: 0.38, eyeY: 0.12, eyeSize: 1.1, blushX: 0.64, blushY: -0.14, beak: -0.16, beakColor: 0xf5a04a });
    return finish('chick', { bodyGroup: b, head: h.head, arms: arms(BS, { wing: true, x: 0.48 }), ears: [], eyes, scale: 0.75 });
  },
};

export const NAMES = { kit: 'Kit the Fox', pip: 'Pip the Lamb', ellie: 'Ellie the Elephant', leo: 'Leo the Lion', hoot: 'Professor Hoot', dusty: 'Dusty the Donkey', dovey: 'Dovey the Dove', hettie: 'Mama Hettie', chick: 'Little Chick' };
export const create = name => CAST[name]();
