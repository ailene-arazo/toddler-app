// 3D "things" for the letter cards (A = Apple … Z = Zebra), in the same plush style as the cast.
// Each builder returns a THREE.Group roughly 2.4 units tall, standing on y = 0, facing +Z.
// Animals reuse the cast kit (body, face, ears) so they feel like members of the same world.
import {
  THREE, fur, gloss, matte, furVC, ball, mesh, lathe, tube, plump, gradeY, stick, face, body, feet, arms, eye,
} from './kit3d.js';
import { create as createCast } from './cast.js';

const G = () => new THREE.Group();
const cyl = (r1, r2, h, seg = 40) => new THREE.CylinderGeometry(r1, r2, h, seg);
const box = (w, h, d, r = 0.12) => {            // soft rounded box
  const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r;
  s.moveTo(-x, -h / 2); s.lineTo(x, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -y); s.lineTo(w / 2, y);
  s.quadraticCurveTo(w / 2, h / 2, x, h / 2); s.lineTo(-x, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, y);
  s.lineTo(-w / 2, -y); s.quadraticCurveTo(-w / 2, -h / 2, -x, -h / 2);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelSize: r * 0.9, bevelThickness: r, bevelSegments: 4, curveSegments: 12 });
  g.translate(0, 0, -(d - 2 * r) / 2); return g;
};
const leaf = (hex, pos, rot, s = 1) => ball(fur(hex), pos, [0.22 * s, 0.09 * s, 0.12 * s], rot);
const stem = (pos, h = 0.3, rot = [0, 0, 0.2]) => mesh(cyl(0.04, 0.05, h, 12), fur(0x7a4a2a), pos, 1, rot);
// little happy face for objects (eyes + smile) on the +Z side of `parts`
function cute(g, parts, y = 0, gap = 0.28, size = 0.75) {
  g.updateMatrixWorld(true);
  return face(g, parts, { eyeX: gap, eyeY: y, eyeSize: size, blushX: gap + 0.22, blushY: y - 0.16, mouth: y - 0.2, mouthSize: size * 0.8 });
}
// a small four-legged animal from the cast kit, with a custom head
function critter({ coat, belly, paw, headScale = [1.15, 1, 1], headY = 1.75, bw = 0.95, bh = 0.9, armLen = 0.24, footSpread = 0.3, build }) {
  const g = G(), b = body(coat, { tummy: belly, w: bw, h: bh }); b.add(feet(paw || coat, { spread: footSpread }));
  for (const a of arms(coat, { paw: paw || coat, len: armLen, x: 0.52 * bw / 0.95, y: 0.78 * bh / 0.9 })) b.add(a);
  const head = G(), skull = ball(fur(coat), [0, 0, 0], headScale), parts = [skull]; head.add(skull);
  const add = (m, onFace = true) => { head.add(m); if (onFace) parts.push(m); return m; };
  build({ head, parts, add, body: b });
  head.position.y = headY;
  g.add(b, head); g.scale.setScalar(0.8);
  return g;
}
const pointEar = (hex, inner, side, x = 0.6, y = 0.62, h = 0.75) => {
  const e = G(); e.position.set(side * x, y, -0.05); e.rotation.set(-0.1, 0, -side * 0.35);
  const o = lathe([[0, 0], [0.3, 0.02], [0.28, h * 0.35], [0.16, h * 0.75], [0, h]]);
  e.add(mesh(o, fur(hex), [0, 0, 0], [1, 1, 0.5]));
  e.add(mesh(lathe([[0, 0], [0.18, 0.02], [0.16, h * 0.3], [0.08, h * 0.6], [0, h * 0.7]]), fur(inner), [0, 0.04, 0.1], [1, 1, 0.3]));
  return e;
};

export const THINGS = {
  apple() {
    const g = G(), body = mesh(lathe([[0, 0.1], [0.5, 0.05], [0.85, 0.45], [0.82, 1.05], [0.45, 1.35], [0.12, 1.25], [0, 1.18]]), gloss(0xf0393f), [0, 0.15, 0]);
    g.add(body, stem([0.03, 1.45, 0]), leaf(0x6cc24a, [0.28, 1.5, 0], [0, 0, 0.5]));
    cute(g, [body], 0.8, 0.27);
    return g;
  },
  ball() {
    const g = G(), cols = [0xff4f6d, 0xffd123, 0x2ccfd3, 0x8a3ffc];
    const r = 0.95, s = mesh(new THREE.SphereGeometry(r, 64, 32), gloss(0xffffff), [0, r + 0.05, 0]);
    const pos = s.geometry.attributes.position, c = new THREE.Color(), arr = [];
    for (let i = 0; i < pos.count; i++) { const a = Math.atan2(pos.getZ(i), pos.getX(i)); c.set(cols[((Math.floor(((a + Math.PI) / (Math.PI * 2)) * 8)) % 4)]); arr.push(c.r, c.g, c.b); }
    s.geometry.setAttribute('color', new THREE.Float32BufferAttribute(arr, 3));
    s.material = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.25, clearcoat: 1 });
    g.add(s, ball(gloss(0xffffff), [0, 2 * r + 0.05, 0], [0.2, 0.06, 0.2]));
    s.rotation.set(0.3, 0.4, 0.25);
    return g;
  },
  cat() {
    return critter({ coat: 0xffb35c, belly: 0xfff1dc, paw: 0xfff1dc, bw: 0.78, bh: 1.05, headY: 1.9, headScale: [1.1, 0.95, 0.95], footSpread: 0.22, build: ({ head, parts, add, body: b }) => {
      // long tail curling up behind, striped tip
      b.add(mesh(tube([[0.2, 0.25, -0.45], [0.55, 0.4, -0.6], [0.7, 0.95, -0.55], [0.5, 1.35, -0.45], [0.3, 1.3, -0.4]], t => 0.1 - 0.03 * t), fur(0xffb35c)));
      b.add(ball(fur(0xe58a2e), [0.3, 1.3, -0.4], 0.09));
      add(ball(fur(0xfff1dc), [0, -0.3, 0.6], [0.5, 0.34, 0.4]));
      for (const s of [-1, 1]) head.add(pointEar(0xffb35c, 0xffc9b5, s));
      for (const [x, y] of [[-0.25, 0.75], [0, 0.82], [0.25, 0.75]]) add(ball(fur(0xe58a2e), [x, y, 0.45], [0.09, 0.2, 0.05], [0.5, 0, x * -1]), false);
      face(head, parts, { eyeX: 0.4, eyeY: 0.1, blushX: 0.66, blushY: -0.15, nose: -0.18, noseColor: 0xff7c98, noseSize: 0.7, mouth: -0.34 });
      for (const s of [-1, 1]) for (const dy of [-0.04, 0.06]) head.add(mesh(cyl(0.012, 0.012, 0.5, 6), matte(0x6e4a2a), [s * 0.62, -0.25 + dy, 0.75], 1, [0, 0, Math.PI / 2 + s * dy * 2]));
    } });
  },
  dog() {
    return critter({ coat: 0xc98a52, belly: 0xfff1dc, paw: 0x8a5a33, bw: 1.05, bh: 0.85, headY: 1.62, footSpread: 0.34, build: ({ head, parts, add, body: b }) => {
      b.add(mesh(new THREE.TorusGeometry(0.42, 0.06, 12, 40), gloss(0xf0393f), [0, 0.98, 0.02], 1, [Math.PI / 2 - 0.15, 0, 0]));
      b.add(ball(gloss(0xffd123), [0, 0.86, 0.47], [0.11, 0.11, 0.05]));
      const tail = mesh(new THREE.CapsuleGeometry(0.09, 0.3, 6, 16), fur(0xc98a52), [0, 0.5, -0.55], 1, [-0.9, 0, 0.3]); tail.name = 'wag'; b.add(tail);
      add(ball(fur(0xfff1dc), [0, -0.32, 0.6], [0.55, 0.38, 0.45]));
      add(ball(fur(0x8a5a33), [0.42, 0.25, 0.68], [0.28, 0.3, 0.12]), false);   // eye patch
      for (const s of [-1, 1]) { const e = ball(fur(0x8a5a33), [s * 1.08, -0.05, 0], [0.24, 0.5, 0.2], [0, 0, s * 0.25]); head.add(e); }
      face(head, parts, { eyeX: 0.4, eyeY: 0.12, blushX: 0.68, blushY: -0.15, nose: -0.2, noseSize: 1.2, mouth: -0.38 });
    } });
  },
  elephant() {
    return critter({ coat: 0x9fb4d8, belly: 0xbfcde6, build: ({ head, parts, add }) => {
      face(head, parts, { eyeX: 0.4, eyeY: 0.2, blushX: 0.68, blushY: -0.1 });
      const tr = [[0, -0.12, 0.85], [0, -0.4, 1.1], [0.05, -0.62, 1.22], [0.22, -0.68, 1.3]];
      add(mesh(tube(tr, t => 0.2 - 0.08 * t), fur(0xafc2e2)), false);
      for (const s of [-1, 1]) add(ball(fur(0xb6c7e6), [s * 1.25, 0, -0.1], [0.5, 0.62, 0.12], [0, s * 0.4, 0]), false);
    } });
  },
  grapes() {
    const g = G(), m = gloss(0x8a3ffc);
    const rows = [[3, 1.7], [3, 1.35], [2, 1.0], [1, 0.68]];
    const grapes = [];
    rows.forEach(([n, y], ri) => { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.42; const gr = ball(m, [x, y, ri % 2 ? 0.12 : 0], 0.24); grapes.push(gr); g.add(gr); } });
    g.add(stem([0, 2.05, 0], 0.32, [0, 0, -0.25]), leaf(0x6cc24a, [0.28, 2.12, 0], [0, 0, 0.4], 1.3));
    cute(g, grapes, 1.36, 0.16, 0.55);
    return g;
  },
  horse() {
    return critter({ coat: 0xb0703f, belly: 0xe9c9a5, paw: 0x5e3a20, headScale: [1, 1.05, 1.05], build: ({ head, parts, add }) => {
      add(ball(fur(0xe9c9a5), [0, -0.42, 0.55], [0.55, 0.42, 0.52]));
      for (const s of [-1, 1]) head.add(pointEar(0xb0703f, 0xe9a58a, s, 0.42, 0.72, 0.55));
      for (let i = 0; i < 5; i++) add(ball(fur(0x4a2c18), [0, 0.95 - i * 0.18, -0.2 - i * 0.12], [0.16, 0.22, 0.18]), false);
      face(head, parts, { eyeX: 0.36, eyeY: 0.2, blushX: 0.62, blushY: -0.08, mouth: -0.6, mouthSize: 0.9 });
      for (const s of [-1, 1]) stick(head, parts, ball(gloss(0x7a4a2a), [0, 0, 0], [0.05, 0.035, 0.03]), s * 0.16, -0.38, 0);
    } });
  },
  icecream() {
    const g = G();
    const cone = mesh(lathe([[0, 0], [0.12, 0.05], [0.55, 1.3], [0.6, 1.35], [0, 1.36]], 40), fur(0xe8b06a), [0, 0, 0]);
    g.add(cone);
    for (let i = 0; i < 6; i++) g.add(mesh(new THREE.TorusGeometry(0.12 + i * 0.075, 0.012, 6, 40), matte(0xc9894a), [0, 0.22 + i * 0.19, 0], 1, [Math.PI / 2, 0, 0]));
    const scoop1 = ball(fur(0xff9fc0), [0, 1.55, 0], [0.62, 0.52, 0.62]), scoop2 = ball(fur(0xfff4e0), [0, 2.05, 0], [0.5, 0.42, 0.5]);
    g.add(scoop1, scoop2, ball(gloss(0xf0393f), [0, 2.5, 0], 0.13));
    for (let i = 0; i < 8; i++) { const a = i * 0.8; g.add(mesh(new THREE.CapsuleGeometry(0.025, 0.08, 3, 6), gloss([0xffd123, 0x2ccfd3, 0x8a3ffc][i % 3]), [Math.cos(a) * 0.35, 2.15 + Math.sin(i) * 0.1, Math.sin(a) * 0.3 + 0.12], 1, [i, a, 0])); }
    cute(g, [scoop1], 1.55, 0.22, 0.65);
    return g;
  },
  juice() {
    const g = G(), b = mesh(box(1.05, 1.6, 0.75, 0.12), fur(0xffa63d), [0, 0.85, 0]);
    g.add(b, mesh(box(0.85, 0.62, 0.05, 0.06), fur(0xfff4e0), [0, 0.65, 0.39]));
    g.add(ball(gloss(0xffa63d), [0, 0.66, 0.43], [0.18, 0.18, 0.06]), leaf(0x6cc24a, [0.12, 0.84, 0.43], [0, 0, 0.6], 0.7));
    g.add(mesh(cyl(0.045, 0.045, 0.85, 12), gloss(0x2ccfd3), [0.25, 1.95, 0], 1, [0, 0, -0.2]));
    cute(g, [b], 1.25, 0.24, 0.6);
    return g;
  },

  lion() {
    return critter({ coat: 0xfdd2a0, belly: 0xfff0d8, paw: 0xf6c98e, build: ({ head, parts, add }) => {
      add(ball(fur(0xfff0d8), [0, -0.3, 0.68], [0.46, 0.3, 0.32]));
      add(ball(fur(0xf58a4f), [0, 0, -0.3], [1.3, 1.2, 0.5]), false);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; add(ball(fur(i % 2 ? 0xf58a4f : 0xf07a3c), [Math.cos(a) * 1.15, Math.sin(a) * 1.05, -0.25], 0.36), false); }
      face(head, parts, { eyeX: 0.38, eyeY: 0.14, blushX: 0.66, blushY: -0.1, blush: 0xf48f6b, nose: -0.14, noseColor: 0x8b4a1f, mouth: -0.38 });
    } });
  },
  nose() {
    // Kit's face close-up, nose glowing (the body-part link: N is for Nose)
    const g = G(), head = ball(fur(0xff8a3d), [0, 1.2, 0], [1.1, 0.95, 0.9]);
    const muzzle = ball(fur(0xfff4e4), [0, 0.9, 0.5], [0.7, 0.5, 0.55]);
    g.add(head, muzzle);
    const n = ball(gloss(0x2b1a14), [0, 1.08, 1.02], [0.3, 0.22, 0.2]);
    g.add(n, ball(new THREE.MeshBasicMaterial({ color: 0xffffff }), [-0.1, 1.15, 1.18], 0.06));
    for (const s of [-1, 1]) g.add(ball(fur(0xff8a3d), [s * 0.6, 1.95, -0.1], [0.3, 0.5, 0.15], [0, 0, -s * 0.4]));
    face(g, [head, muzzle], { eyeX: 0.38, eyeY: 1.42, blushX: 0.68, blushY: 1.1, mouth: 0.72 });
    return g;
  },
  orange() {
    const g = G(), o = ball(fur(0xff9a1f), [0, 1.05, 0], 0.95);
    g.add(o, stem([0, 2.02, 0], 0.18, [0, 0, 0]), leaf(0x6cc24a, [0.25, 2.06, 0], [0, 0, 0.3], 1.1));
    cute(g, [o], 1.05, 0.28);
    return g;
  },
  pig() {
    return critter({ coat: 0xffb3c6, belly: 0xffd1dd, paw: 0xf58aa8, bw: 1.25, bh: 0.78, headY: 1.5, headScale: [1.2, 1.05, 1.05], armLen: 0.16, footSpread: 0.42, build: ({ head, parts, add, body: b }) => {
      const curl = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI * 3.2; curl.push([Math.cos(a) * 0.12, 0.55 + Math.sin(a) * 0.12 + i * 0.006, -0.7 - i * 0.012]); }
      b.add(mesh(tube(curl, () => 0.035), fur(0xf58aa8)));
      for (const s of [-1, 1]) { const e = pointEar(0xffb3c6, 0xf58aa8, s, 0.6, 0.62, 0.5); e.rotation.x = 0.4; head.add(e); }
      const snout = add(mesh(cyl(0.3, 0.32, 0.25, 32), fur(0xff98b4), [0, -0.22, 0.95], 1, [Math.PI / 2, 0, 0]), false);
      for (const s of [-1, 1]) head.add(ball(matte(0xc75a7c), [s * 0.11, -0.22, 1.08], [0.06, 0.08, 0.03]));
      face(head, parts, { eyeX: 0.4, eyeY: 0.18, blushX: 0.68, blushY: -0.1, mouth: -0.5, mouthSize: 0.85 });
    } });
  },
  queen() {
    const g = G(), b = body(0x8a3ffc, { tummy: 0xffd1f0, w: 0.95 });
    g.add(b); b.add(feet(0x6a2fd6));
    for (const a of arms(0xfde0c8, { len: 0.22 })) b.add(a);
    const head = G(), skull = ball(fur(0xfde0c8), [0, 0, 0], [1.05, 1, 0.95]); head.add(skull);
    head.add(ball(fur(0x6b3a1f), [0, 0.25, -0.15], [1.12, 0.95, 0.9]));
    for (const s of [-1, 1]) head.add(ball(fur(0x6b3a1f), [s * 0.95, -0.4, -0.1], [0.3, 0.5, 0.3]));
    const crown = G(); crown.position.y = 0.92; crown.name = 'crown';
    crown.add(mesh(cyl(0.55, 0.6, 0.28, 40), gloss(0xffc93a)));
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.3; crown.add(mesh(new THREE.ConeGeometry(0.12, 0.3, 16), gloss(0xffc93a), [Math.cos(a) * 0.5, 0.25, Math.sin(a) * 0.5])); crown.add(ball(gloss([0xff4f6d, 0x2ccfd3][i % 2]), [Math.cos(a) * 0.58, 0, Math.sin(a) * 0.58], 0.07)); }
    head.add(crown);
    face(head, [skull], { eyeX: 0.36, eyeY: 0.05, blushX: 0.62, blushY: -0.2, mouth: -0.38, mouthSize: 0.85 });
    head.position.y = 1.85; g.add(head); g.scale.setScalar(0.8);
    return g;
  },
  rocket() {
    const g = G(), b = mesh(lathe([[0, 0.3], [0.45, 0.35], [0.55, 0.9], [0.5, 1.6], [0.28, 2.15], [0, 2.4]], 48), gloss(0xf4f6ff), [0, 0, 0]);
    g.add(b, mesh(lathe([[0, 0.3], [0.46, 0.34], [0.5, 0.55], [0, 0.56]]), gloss(0xff4f6d)));
    g.add(mesh(lathe([[0, 1.9], [0.37, 1.92], [0.28, 2.15], [0, 2.41]]), gloss(0xff4f6d)));
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + Math.PI / 2; g.add(mesh(box(0.08, 0.6, 0.45, 0.03), gloss(0x2ccfd3), [Math.cos(a) * 0.55, 0.55, Math.sin(a) * 0.55], 1, [0, -a + Math.PI / 2, 0])); }
    g.add(mesh(new THREE.TorusGeometry(0.22, 0.05, 12, 32), gloss(0x8a3ffc), [0, 1.45, 0.5]), ball(gloss(0x8fd8ff), [0, 1.45, 0.48], [0.2, 0.2, 0.06]));
    const flame = mesh(lathe([[0, 0], [0.25, 0.15], [0.3, 0.32], [0, 0.34]]), new THREE.MeshBasicMaterial({ color: 0xffb21e }), [0, 0.0, 0], [1, -1, 1]);
    flame.position.y = 0.32; g.add(flame);
    cute(g, [b], 0.95, 0.2, 0.55);
    return g;
  },
  sun() {
    const g = G(), core = ball(gloss(0xffcf2a), [0, 1.2, 0], [0.8, 0.8, 0.6]);
    g.add(core);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; g.add(mesh(new THREE.ConeGeometry(0.16, 0.38, 16), gloss(0xffa61e), [Math.cos(a) * 1.02, 1.2 + Math.sin(a) * 1.02, 0], 1, [0, 0, a - Math.PI / 2])); }
    cute(g, [core], 1.25, 0.26);
    return g;
  },
  train() {
    const g = G();
    const cab = mesh(box(0.85, 1.0, 0.9, 0.1), gloss(0xff4f6d), [-0.45, 1.05, 0]);
    const boiler = mesh(cyl(0.38, 0.38, 1.0, 32), gloss(0x2ccfd3), [0.42, 0.85, 0], 1, [0, 0, Math.PI / 2]);
    g.add(cab, boiler, mesh(box(1.9, 0.22, 0.95, 0.06), gloss(0x2a1b5e), [0, 0.42, 0]));
    g.add(mesh(box(1.05, 0.14, 1.05, 0.06), gloss(0xffd123), [-0.45, 1.62, 0]), mesh(cyl(0.12, 0.17, 0.4, 20), gloss(0x2a1b5e), [0.6, 1.38, 0]));
    g.add(mesh(box(0.5, 0.4, 0.05, 0.05), gloss(0x8fd8ff), [-0.45, 1.15, 0.47]));
    for (const x of [-0.6, 0, 0.6]) for (const z of [-0.47, 0.47]) { g.add(mesh(cyl(0.22, 0.22, 0.1, 28), gloss(0xffd123), [x, 0.25, z], 1, [Math.PI / 2, 0, 0])); g.add(mesh(cyl(0.08, 0.08, 0.12, 12), gloss(0x2a1b5e), [x, 0.25, z * 1.02], 1, [Math.PI / 2, 0, 0])); }
    for (let i = 0; i < 3; i++) g.add(ball(fur(0xffffff), [0.75 + i * 0.12, 1.75 + i * 0.25, 0], 0.13 + i * 0.05));
    const front = G(); front.position.set(0.92, 0.85, 0); front.rotation.y = Math.PI / 2; g.add(front);
    const fp = ball(gloss(0x2ccfd3), [0, 0, 0], [0.38, 0.38, 0.06]); front.add(fp);
    face(front, [fp], { eyeX: 0.15, eyeY: 0.06, eyeSize: 0.55, mouth: -0.14, mouthSize: 0.55 });
    g.rotation.y = -0.45;
    return g;
  },
  umbrella() {
    const g = G(), cols = [0xff4f6d, 0xffd123, 0x2ccfd3, 0x8a3ffc];
    const canopy = new THREE.SphereGeometry(1.15, 64, 16, 0, Math.PI * 2, 0, Math.PI / 2.4);
    const pos = canopy.attributes.position, c = new THREE.Color(), arr = [];
    for (let i = 0; i < pos.count; i++) { const a = Math.atan2(pos.getZ(i), pos.getX(i)); c.set(cols[Math.floor(((a + Math.PI) / (Math.PI * 2)) * 8) % 4]); arr.push(c.r, c.g, c.b); }
    canopy.setAttribute('color', new THREE.Float32BufferAttribute(arr, 3));
    const top = mesh(canopy, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.35, clearcoat: 0.8, side: THREE.DoubleSide }), [0, 1.35, 0]);
    g.add(top, mesh(cyl(0.04, 0.04, 1.6, 12), gloss(0x2a1b5e), [0, 1.15, 0]), ball(gloss(0xffd123), [0, 2.55, 0], 0.08));
    g.add(mesh(new THREE.TorusGeometry(0.16, 0.045, 12, 32, Math.PI), gloss(0x2a1b5e), [0.16, 0.35, 0], 1, [0, 0, Math.PI]));
    g.rotation.z = 0.12;
    return g;
  },
  van() {
    const g = G(), b = mesh(box(1.9, 1.15, 1.0, 0.22), gloss(0x2ccfd3), [0, 0.95, 0]);
    g.add(b, mesh(box(0.55, 0.42, 0.05, 0.08), gloss(0x8fd8ff), [0.55, 1.2, 0.51]), mesh(box(0.7, 0.42, 0.05, 0.08), gloss(0x8fd8ff), [-0.3, 1.2, 0.51]));
    g.add(mesh(box(1.92, 0.12, 1.02, 0.05), gloss(0xffd123), [0, 0.75, 0]));
    for (const x of [-0.6, 0.6]) for (const z of [-0.5, 0.5]) { g.add(mesh(cyl(0.27, 0.27, 0.16, 28), gloss(0x2a1b5e), [x, 0.35, z], 1, [Math.PI / 2, 0, 0])); g.add(mesh(cyl(0.11, 0.11, 0.18, 16), gloss(0xe6e9f5), [x, 0.35, z], 1, [Math.PI / 2, 0, 0])); }
    const front = G(); front.position.set(0.96, 0.95, 0); front.rotation.y = Math.PI / 2; g.add(front);
    const fp = ball(gloss(0x2ccfd3), [0, 0, 0], [0.42, 0.38, 0.05]); front.add(fp);
    face(front, [fp], { eyeX: 0.17, eyeY: 0.1, eyeSize: 0.55, mouth: -0.12, mouthSize: 0.55 });
    g.add(ball(gloss(0xffd123), [0.98, 0.72, 0.36], [0.03, 0.08, 0.08]), ball(gloss(0xffd123), [0.98, 0.72, -0.36], [0.03, 0.08, 0.08]));
    g.rotation.y = -0.55;
    return g;
  },
  watermelon() {
    const g = G();
    const geo = (r, d) => { const sh = new THREE.Shape(); sh.absarc(0, 0, r, Math.PI, Math.PI * 2, false); sh.lineTo(-r, 0); return new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 4, curveSegments: 48 }); };
    const rind = mesh(geo(1.15, 0.4), fur(0x3fae4a), [0, 1.4, -0.2]);
    const white = mesh(geo(1.03, 0.4), fur(0xe8f7d0), [0, 1.4, -0.17]);
    const flesh = mesh(geo(0.93, 0.4), fur(0xff4f6d), [0, 1.4, -0.14]);
    g.add(rind, white, flesh);
    for (const [x, y] of [[-0.55, 1.2], [0.55, 1.2], [-0.3, 0.85], [0.3, 0.85], [0, 0.65]]) g.add(ball(gloss(0x2a1b14), [x, y, 0.33], [0.045, 0.07, 0.03]));
    cute(g, [flesh], 1.15, 0.22, 0.6);
    return g;
  },

  banana() {
    const g = G(), pts = [[-0.85, 1.7, 0], [-0.55, 1.05, 0], [0, 0.75, 0], [0.55, 1.05, 0], [0.85, 1.65, 0]];
    const b = mesh(tube(pts, plump(0.32, 0.12, 0.7)), fur(0xffd93a));
    g.add(b, ball(fur(0x6b4a2a), [-0.86, 1.72, 0], 0.06), mesh(cyl(0.05, 0.06, 0.22, 10), fur(0x8a6a3a), [0.9, 1.78, 0], 1, [0, 0, -0.4]));
    cute(g, [b], 0.85, 0.22, 0.6);
    return g;
  },
  zebra() {
    return critter({ coat: 0xffffff, belly: 0xffffff, paw: 0x2a2a3a, build: ({ head, parts, add, body: b }) => {
      add(ball(fur(0x3a3a4a), [0, -0.42, 0.55], [0.55, 0.42, 0.5]));
      for (const s of [-1, 1]) head.add(pointEar(0xffffff, 0xffc9d8, s, 0.42, 0.72, 0.55));
      for (const [y, w] of [[0.55, 0.9], [0.25, 1.15], [-0.05, 1.2]]) add(mesh(new THREE.TorusGeometry(w * 0.92, 0.07, 8, 40, Math.PI * 0.55), fur(0x2a2a3a), [0, y, 0], [1, 0.25, 1], [Math.PI / 2, 0, Math.PI * 0.22 + Math.PI]), false);
      for (let i = 0; i < 5; i++) add(ball(fur(0x2a2a3a), [0, 0.95 - i * 0.18, -0.2 - i * 0.12], [0.14, 0.2, 0.16]), false);
      for (const y of [0.35, 0.6, 0.85]) b.add(mesh(new THREE.TorusGeometry(0.56, 0.05, 8, 40), fur(0x2a2a3a), [0, y, 0], [1, 1, 0.9], [Math.PI / 2, 0, 0]));
      face(head, parts, { eyeX: 0.36, eyeY: 0.2, blushX: 0.62, blushY: -0.08, mouth: -0.62, mouthSize: 0.85 });
      for (const s of [-1, 1]) stick(head, parts, ball(gloss(0x111111), [0, 0, 0], [0.05, 0.035, 0.03]), s * 0.16, -0.4, 0);
    } });
  },
};

// Clownfish: a chubby orange body with three white bands edged in black (head, middle, tail), orange fins with black
// tips, a rounded tail fan, big shiny eyes and a smile. Turned three-quarter so the child sees the face and the stripes.
THINGS.fish = () => {
  const g = G(), f = G(); f.position.set(0, 1.25, 0); g.add(f);
  const OR = 0xff6a10, WH = 0xffffff, BK = 0x1a1240;
  // body: a sphere with its poles on the X axis, so the texture's rows run nose to tail and the bands are clean rings
  const geo = new THREE.SphereGeometry(1, 64, 48); geo.rotateZ(Math.PI / 2);
  const H = 512, cv = document.createElement('canvas'); cv.width = 4; cv.height = H; const cx = cv.getContext('2d');
  const bands = [[0.55, 0.12], [-0.02, 0.15], [-0.62, 0.09]];          // [centre x along the body, half width]
  for (let r = 0; r < H; r++) {
    const x = Math.cos(Math.PI * (1 - (r + 0.5) / H)); let hex = '#FF6A10';
    for (const [m, w] of bands) { const d = Math.abs(x - m); if (d < w) hex = '#FFFFFF'; else if (d < w + 0.05) hex = '#1A1240'; }
    cx.fillStyle = hex; cx.fillRect(0, r, 4, 1);
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const skin = new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.2 });
  const body = mesh(geo, skin, [0, 0, 0], [1.05, 0.8, 0.62]); f.add(body);
  // a fin = an orange paddle with a slightly bigger black one behind it (the black tip)
  const fin = (p, sc, r) => { const h = G(); h.position.set(...p); h.rotation.set(...r);
    h.add(ball(gloss(BK), [0, 0, 0], [sc[0] * 1.12, sc[1] * 1.14, sc[2] * 0.8]), ball(gloss(OR), [0.02, -0.02, 0], [sc[0], sc[1], sc[2]])); f.add(h); return h; };
  fin([-1.12, 0, 0], [0.34, 0.46, 0.1], [0, 0, 0]);                            // tail fan
  fin([-0.15, 0.74, 0], [0.5, 0.2, 0.08], [0, 0, -0.12]);                      // back fin
  fin([-0.35, -0.68, 0], [0.26, 0.14, 0.08], [0, 0, 0.35]);                    // belly fin
  for (const sd of [-1, 1]) fin([0.3, -0.22, sd * 0.6], [0.22, 0.13, 0.06], [sd * 0.5, 0, 0.6]);   // side fins
  f.add(ball(gloss(OR), [-0.95, 0, 0], [0.2, 0.26, 0.22]));                  // tail stalk
  // face on the front (+X), stuck onto the body so the eyes sit on its curve
  const head = G(); head.rotation.y = Math.PI / 2; f.add(head); f.updateMatrixWorld(true);
  face(head, [body], { eyeX: 0.3, eyeY: 0.18, eyeSize: 0.95, blushX: 0.46, blushY: -0.1, mouth: -0.2, mouthSize: 0.7 });
  f.rotation.y = -0.45;                                                       // three-quarter view: face and stripes both show
  return g;
};
// Crescent moon: a fat sphere with a bite taken out (a second sphere carves it via the shape), sleepy smile, two stars.
THINGS.moon = () => {
  const g = G();
  // crescent outline as a lathe-free extrusion with deep rounded bevels so it reads as a soft 3D moon, not a letter C
  const s = new THREE.Shape(), R = 1.05, r = 0.86, off = 0.52;
  s.absarc(0, 0, R, Math.PI * 0.28, Math.PI * 1.72, false);
  s.absarc(off, 0, r, Math.PI * 1.62, Math.PI * 0.38, true);
  const m = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.55, bevelEnabled: true, bevelSize: 0.22, bevelThickness: 0.28, bevelSegments: 10, curveSegments: 64 }), gloss(0xffd75e), [0.1, 1.25, -0.28]);
  g.add(m);
  // closed happy eye + smile + blush on the fat part, facing the child
  const fz = 0.56;
  g.add(mesh(new THREE.TorusGeometry(0.11, 0.028, 10, 24, Math.PI), matte(0x3a2410), [-0.62, 1.45, fz], 1, [0, 0, 0]));
  g.add(ball(matte(0xff8fb0, { transparent: true, opacity: 0.85 }), [-0.5, 1.16, fz - 0.02], [0.13, 0.08, 0.02]));
  g.add(mesh(new THREE.TorusGeometry(0.11, 0.028, 10, 24, Math.PI), matte(0x6e1d2c), [-0.74, 1.14, fz], 1, [0, 0, Math.PI]));
  // two clear little stars beside it
  const star = (x, y, sz, c) => {
    const sh = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? 0.45 : 1; i ? sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    const st = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 3 }), gloss(c), [x, y, 0], sz);
    g.add(st);
  };
  star(0.78, 2.05, 0.16, 0xffffff); star(0.95, 0.62, 0.11, 0xfff1a8);
  g.rotation.z = 0.12;
  return g;
};

// Kite: bright diamond with a cross frame, a bow-tie tail, flying at an angle.
THINGS.kite = () => {
  const g = G(), k = G(); k.position.set(0, 1.55, 0); k.rotation.z = -0.25; g.add(k);
  const quad = (pts, c, z) => { const s = new THREE.Shape(); s.moveTo(...pts[0]); pts.slice(1).forEach(p => s.lineTo(...p)); s.closePath();
    k.add(mesh(new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }), gloss(c), [0, 0, z])); };
  const T = [0, 0.95], R = [0.68, 0.2], B = [0, -0.85], L = [-0.68, 0.2], C = [0, 0.2];
  quad([T, R, C], 0xff4f6d, 0); quad([R, B, C], 0xffd123, 0); quad([B, L, C], 0x2ccfd3, 0); quad([L, T, C], 0x8a3ffc, 0);
  k.add(mesh(cyl(0.025, 0.025, 1.8, 8), fur(0xf4e6cf), [0, 0.05, 0.1]), mesh(cyl(0.025, 0.025, 1.36, 8), fur(0xf4e6cf), [0, 0.2, 0.1], 1, [0, 0, Math.PI / 2]));
  const tail = [[0, -0.85, 0.05], [0.25, -1.15, 0.05], [-0.05, -1.45, 0.05], [0.2, -1.7, 0.05]];
  k.add(mesh(tube(tail, () => 0.018), matte(0x5a4a7a)));
  tail.slice(1).forEach(([x, y], i) => { const c = [0xff4f6d, 0xffd123, 0x2ccfd3][i];
    for (const s of [-1, 1]) k.add(ball(gloss(c), [x + s * 0.09, y, 0.05], [0.1, 0.06, 0.04], [0, 0, s * 0.5])); });
  const fp = ball(gloss(0xffd123), [0, -0.25, 0.05], [0.22, 0.2, 0.04]); k.add(fp);
  face(k, [fp], { eyeX: 0.08, eyeY: -0.2, eyeSize: 0.38, mouth: -0.31, mouthSize: 0.35 });
  return g;
};

// Xylophone: chunky toy, rainbow bars getting shorter, on a frame seen from the front, two mallets crossed.
THINGS.xylophone = () => {
  const g = G(), cols = [0xff4f6d, 0xff9a1f, 0xffd123, 0x6cc24a, 0x2ccfd3, 0x8a3ffc];
  const x0 = -1.0, step = 0.4;
  g.add(mesh(box(2.5, 0.16, 0.16, 0.06), fur(0xc98a52), [0, 0.95, 0.55], 1, [0, 0, 0.12]), mesh(box(2.5, 0.16, 0.16, 0.06), fur(0xc98a52), [0, 0.85, -0.2], 1, [0, 0, 0.12]));
  for (const x of [-1.15, 1.15]) for (const z of [0.55, -0.2]) g.add(mesh(cyl(0.07, 0.07, 0.6, 12), fur(0xb07443), [x, 0.55 + (x > 0 ? 0.14 : -0.14), z]));
  cols.forEach((c, i) => { const x = x0 + i * step, len = 1.25 - i * 0.1; g.add(mesh(box(0.32, 0.16, len, 0.07), gloss(c), [x, 1.02 + i * 0.048, 0.18 - (1.25 - len) * 0.1], 1, [0, 0, 0.12]));
    g.add(ball(gloss(0xe6e9f5), [x, 1.12 + i * 0.048, 0.18 + len * 0.38], 0.04)); });
  for (const s of [-1, 1]) { g.add(mesh(cyl(0.035, 0.035, 1.1, 10), fur(0xc98a52), [s * 0.35, 1.75, 0.7], 1, [0.3, 0, s * 0.75])); g.add(ball(gloss(s < 0 ? 0xff4f6d : 0x2ccfd3), [s * 0.75, 2.12, 0.86], 0.15)); }
  g.rotation.x = 0.45; g.position.y = -0.2;
  return g;
};

// ---------- review fixes (toddler-recognisable silhouettes) ----------
// Yo-yo: two fat glossy discs, a gap with the axle, a visible string loop; face on the front disc.
THINGS.yoyo = () => {
  const g = G(), y = G(); y.position.y = 1.0; y.rotation.z = 0.15; g.add(y);
  const disc = (z, c) => { const d = mesh(cyl(0.8, 0.8, 0.32, 56), gloss(c), [0, 0, z], 1, [Math.PI / 2, 0, 0]); y.add(d);
    y.add(mesh(new THREE.TorusGeometry(0.8, 0.09, 16, 56), gloss(c), [0, 0, z]));  return d; };
  const front = disc(0.3, 0xff4f6d); disc(-0.3, 0xff4f6d);
  y.add(mesh(cyl(0.22, 0.22, 0.3, 24), gloss(0xffd123), [0, 0, 0], 1, [Math.PI / 2, 0, 0]));
  y.add(mesh(new THREE.TorusGeometry(0.55, 0.035, 10, 48), gloss(0xffd123), [0, 0, 0.47]));
  const fp = ball(gloss(0xff4f6d), [0, 0, 0.44], [0.5, 0.5, 0.04]); y.add(fp);
  face(y, [fp], { eyeX: 0.2, eyeY: 0.1, eyeSize: 0.75, blushX: 0.38, blushY: -0.06, mouth: -0.14, mouthSize: 0.7 });
  // string from the axle up to a finger loop
  g.add(mesh(tube([[0, 1.0, 0], [0.05, 1.6, 0], [0, 2.2, 0], [0.02, 2.45, 0]], () => 0.022), matte(0xffffff)));
  g.add(mesh(new THREE.TorusGeometry(0.12, 0.03, 8, 24), matte(0xffffff), [0, 2.55, 0]));
  return g;
};
// Nest: a woven bowl with three eggs (one cracked with a chick peeking) – reads instantly as "nest".
THINGS.nest = () => {
  const g = G(), brown = [0x9a6a3a, 0x7a5028, 0xb07c44];
  g.add(mesh(lathe([[0, 0.25], [0.7, 0.2], [1.05, 0.45], [1.15, 0.75], [0.95, 0.8], [0.7, 0.6], [0, 0.55]], 48), fur(0x8a5a30), [0, 0, 0]));
  for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2, rr = 1.05 + Math.sin(i * 1.7) * 0.06;
    g.add(mesh(new THREE.CapsuleGeometry(0.06, 0.45, 4, 8), fur(brown[i % 3]), [Math.cos(a) * rr, 0.66 + Math.sin(i * 2.3) * 0.06, Math.sin(a) * rr], 1, [Math.PI / 2, 0, a + 0.4])); }
  const egg = (x, z, c, r = 0) => g.add(mesh(lathe([[0, 0], [0.2, 0.04], [0.27, 0.22], [0.22, 0.45], [0.1, 0.56], [0, 0.58]], 32), gloss(c), [x, 0.5, z], 1, [0.2, 0, r]));
  egg(-0.42, 0.05, 0x9fd8ff, 0.2); egg(0.42, 0.0, 0xfff4e0, -0.2);
  // chick peeking out of the middle egg
  g.add(mesh(lathe([[0, 0], [0.24, 0.04], [0.3, 0.25], [0.29, 0.38], [0, 0.38]], 32), gloss(0xfff4e0), [0, 0.5, 0.25]));
  const chick = ball(fur(0xffd75e), [0, 1.05, 0.25], [0.3, 0.28, 0.28]); g.add(chick);
  face(g, [chick], { eyeX: 0.11, eyeY: 1.08, eyeSize: 0.5, beak: 0.98, beakColor: 0xf5a04a, beakSize: 0.55 });
  for (let i = 0; i < 5; i++) { const a = -0.3 + i * 0.15; g.add(mesh(new THREE.ConeGeometry(0.05, 0.1, 6), gloss(0xfff4e0), [Math.sin(a) * 0.29 * 3 - 0, 0.9, 0.25 + Math.cos(a) * 0.29 * 0.2], 1, [0, 0, 0])); }
  g.add(ball(fur(0xffc94a), [0.02, 1.32, 0.25], [0.06, 0.1, 0.04], [0, 0, 0.4]));
  return g;
};
// Moon: crescent tipped so the horns point up (not a "C"), round tips, nightcap, a cloud and bigger stars.
THINGS.moon = () => {
  const g = G(), m = G(); m.position.set(0.05, 1.35, 0); m.rotation.z = -0.62; g.add(m);
  const s = new THREE.Shape(), R = 1.0, r = 0.78, off = 0.42;
  s.absarc(0, 0, R, Math.PI * 0.22, Math.PI * 1.78, false);
  s.absarc(off, 0, r, Math.PI * 1.66, Math.PI * 0.34, true);
  m.add(mesh(new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.2, bevelSegments: 8, curveSegments: 72 }), gloss(0xffd75e), [0, 0, -0.25]));
  // face on the fat (left) side
  const fz = 0.48;
  m.add(mesh(new THREE.TorusGeometry(0.1, 0.03, 10, 24, Math.PI), matte(0x3a2410), [-0.66, 0.12, fz], 1, [0, 0, 0.62]));
  m.add(ball(matte(0xff8fb0, { transparent: true, opacity: 0.85 }), [-0.58, -0.17, fz - 0.02], [0.12, 0.08, 0.02], [0, 0, 0.62]));
  m.add(mesh(new THREE.TorusGeometry(0.1, 0.03, 10, 24, Math.PI), matte(0x6e1d2c), [-0.82, -0.12, fz], 1, [0, 0, Math.PI + 0.62]));
  // nightcap on the top horn
  const cap = G(); cap.position.set(0.3, 0.92, 0); cap.rotation.z = -0.3; m.add(cap);
  cap.add(mesh(new THREE.ConeGeometry(0.28, 0.7, 24), fur(0x6a8cff), [0, 0.32, 0]), mesh(new THREE.TorusGeometry(0.26, 0.08, 10, 24), fur(0xffffff), [0, 0, 0], 1, [Math.PI / 2, 0, 0]), ball(fur(0xffffff), [0.12, 0.7, 0], 0.11));
  // soft cloud below
  for (const [x, y, r] of [[-0.55, 0.28, 0.32], [-0.1, 0.22, 0.4], [0.4, 0.28, 0.32], [0.75, 0.25, 0.22]]) g.add(ball(fur(0xf2f4ff), [x, y, 0.3], [r, r * 0.8, r * 0.7]));
  const star = (x, y, sz) => { const sh = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? 0.48 : 1; i ? sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    g.add(mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: true, bevelSize: 0.15, bevelThickness: 0.12, bevelSegments: 3 }), gloss(0xffe9a0), [x, y, 0], sz)); };
  star(1.0, 2.2, 0.22); star(-1.05, 2.05, 0.15);
  return g;
};
// Four-legged animal (horse, zebra): long body, four legs, neck, long muzzle head – distinct from the seated cast body.
// Horse, toy style: a big friendly head with a long rounded muzzle, nostrils, tall pointed ears, a thick mane and
// forelock, a round barrel body on four sturdy legs with dark hooves, and a full tail. Turned three-quarter to the child.
function horse({ coat, muzzle, hoof, mane }) {
  const g = G(), c = fur(coat), mn = fur(mane);
  g.add(ball(c, [0, 1.15, 0], [0.92, 0.56, 0.54]));                                     // barrel body
  for (const [x, z] of [[-0.55, 0.27], [-0.55, -0.27], [0.55, 0.27], [0.55, -0.27]]) {
    g.add(mesh(new THREE.CapsuleGeometry(0.16, 0.42, 8, 16), c, [x, 0.52, z]));          // sturdy legs
    g.add(mesh(cyl(0.18, 0.2, 0.2, 24), gloss(hoof), [x, 0.1, z]));
    g.add(ball(gloss(hoof), [x, 0.2, z], [0.18, 0.04, 0.18]));
  }
  g.add(mesh(new THREE.CapsuleGeometry(0.3, 0.45, 8, 20), c, [0.72, 1.68, 0], [1, 1, 0.9], [0, 0, -0.45]));   // neck
  // head: built facing +Z, then turned to look forward and towards the child
  const head = G(); head.position.set(0.98, 2.2, 0); head.rotation.set(0.2, 0.35, 0, 'YXZ'); g.add(head);
  const skull = ball(c, [0, 0.05, 0], [0.5, 0.52, 0.48]); head.add(skull);
  const nose1 = ball(c, [0, -0.14, 0.4], [0.34, 0.32, 0.4]); head.add(nose1);
  const snout = ball(fur(muzzle), [0, -0.24, 0.7], [0.33, 0.27, 0.26]); head.add(snout);
  for (const sd of [-1, 1]) head.add(ball(matte(0x6a4232), [sd * 0.13, -0.17, 0.93], [0.06, 0.045, 0.03]));      // nostrils
  for (const sd of [-1, 1]) {
    head.add(mesh(lathe([[0, 0], [0.11, 0.02], [0.1, 0.16], [0.04, 0.32], [0, 0.36]], 24), c, [sd * 0.2, 0.4, -0.06], [1, 1, 0.6], [-0.2, 0, -sd * 0.25]));
    head.add(mesh(lathe([[0, 0], [0.06, 0.02], [0.05, 0.12], [0, 0.24]], 24), fur(0xf3c6b0), [sd * 0.2, 0.43, -0.02], [1, 1, 0.4], [-0.2, 0, -sd * 0.25]));
  }
  face(head, [skull, nose1], { eyeX: 0.27, eyeY: 0.16, eyeSize: 1.0, blushX: 0.36, blushY: -0.12, mouth: -0.4, mouthSize: 0.6 });
  // forelock and a thick mane down the back of the neck
  head.add(ball(mn, [0, 0.44, 0.12], [0.16, 0.13, 0.12], [0.5, 0, 0]), ball(mn, [0.07, 0.36, 0.24], [0.1, 0.13, 0.08], [0.9, 0, -0.3]));
  for (let k = 0; k < 6; k++) g.add(ball(mn, [0.8 - k * 0.1, 2.3 - k * 0.15, 0], [0.15, 0.2, 0.16], [0, 0, 0.45]));
  // full tail
  g.add(mesh(tube([[-0.88, 1.4, 0], [-1.12, 1.28, 0], [-1.22, 0.95, 0.02], [-1.15, 0.6, 0.04]], t => 0.13 + Math.sin(t * Math.PI) * 0.07), mn));
  g.position.x = -0.15; g.rotation.y = 0.5;
  return g;
}
function quadruped({ coat, muzzle, hoof, mane, stripes = false }) {
  const g = G(), c = fur(coat);
  const torso = ball(c, [0, 1.05, 0], [0.95, 0.55, 0.5]); g.add(torso);
  for (const [x, z] of [[-0.6, 0.25], [-0.6, -0.25], [0.6, 0.25], [0.6, -0.25]]) {
    g.add(mesh(new THREE.CapsuleGeometry(0.13, 0.5, 6, 16), c, [x, 0.48, z]));
    g.add(mesh(cyl(0.15, 0.16, 0.14, 20), gloss(hoof), [x, 0.08, z]));
  }
  const neck = mesh(new THREE.CapsuleGeometry(0.24, 0.55, 8, 20), c, [0.72, 1.55, 0], 1, [0, 0, -0.55]); g.add(neck);
  const head = G(); head.position.set(1.05, 2.0, 0); head.rotation.y = -0.9; g.add(head);
  const skull = ball(c, [0, 0, 0], [0.42, 0.4, 0.4]); head.add(skull);
  const snout = ball(fur(muzzle), [0, -0.18, 0.38], [0.3, 0.26, 0.34]); head.add(snout);
  for (const s of [-1, 1]) { head.add(ball(matte(0x2a1b14), [s * 0.1, -0.16, 0.7], [0.04, 0.03, 0.02]));
    const ear = mesh(lathe([[0, 0], [0.09, 0.02], [0.08, 0.15], [0.03, 0.3], [0, 0.33]], 24), c, [s * 0.2, 0.34, -0.05], [1, 1, 0.6], [-0.1, 0, -s * 0.25]); head.add(ear); }
  face(head, [skull, snout], { eyeX: 0.2, eyeY: 0.1, eyeSize: 0.6, blushX: 0.3, blushY: -0.08, mouth: -0.32, mouthSize: 0.6 });
  // mane: forelock + crest along the neck
  const mn = fur(mane);
  head.add(ball(mn, [0, 0.36, 0.18], [0.14, 0.12, 0.1]));
  for (let i = 0; i < 6; i++) g.add(ball(mn, [0.9 - i * 0.12, 2.15 - i * 0.16, 0], [0.11, 0.17, 0.09]));
  // tail
  g.add(mesh(tube([[-0.9, 1.15, 0], [-1.15, 1.0, 0], [-1.25, 0.7, 0]], t => 0.07 + t * 0.06), mn));
  if (stripes) {
    const k = fur(0x232330);
    for (let i = 0; i < 7; i++) g.add(mesh(new THREE.TorusGeometry(0.5, 0.045, 8, 32, Math.PI * 1.2), k, [-0.7 + i * 0.22, 1.05, 0], [1, 1.08, 1], [0, Math.PI / 2, Math.PI * 0.4]));
    for (let i = 0; i < 3; i++) g.add(mesh(new THREE.TorusGeometry(0.26, 0.035, 8, 24), k, [0.62 + i * 0.12, 1.45 + i * 0.17, 0], 1, [0, Math.PI / 2, -0.55]));
    for (const x of [-0.6, 0.6]) for (const z of [0.25, -0.25]) for (const y of [0.35, 0.6]) g.add(mesh(new THREE.TorusGeometry(0.135, 0.03, 6, 20), k, [x, y, z], 1, [Math.PI / 2, 0, 0]));
    for (const dx of [-0.12, 0, 0.12]) head.add(ball(k, [dx, 0.18, 0.33], [0.025, 0.12, 0.03], [0.4, 0, 0]));
  }
  g.position.x = -0.1;
  g.rotation.y = 0.25;
  return g;
}
THINGS.horse = () => horse({ coat: 0xb0703f, muzzle: 0xf0d6b8, hoof: 0x3a2410, mane: 0x3e2412 });
THINGS.zebra = () => quadruped({ coat: 0xfafafa, muzzle: 0x9a9aa8, hoof: 0x232330, mane: 0x232330, stripes: true });
// Van: rounded two-tone camper van, turned so its smiling front faces the child.
THINGS.van = () => {
  const g = G(), v = G(); g.add(v);
  const top = mesh(box(1.9, 0.62, 1.0, 0.25), gloss(0xffffff), [-0.05, 1.4, 0]);
  const bot = mesh(box(2.0, 0.62, 1.05, 0.22), gloss(0x2ccfd3), [0, 0.85, 0]);
  const nose = ball(gloss(0x2ccfd3), [0.92, 0.95, 0], [0.32, 0.45, 0.52]);
  v.add(top, bot, nose, mesh(box(0.06, 0.38, 0.85, 0.05), gloss(0x8fd8ff), [0.92, 1.42, 0]));
  for (const x of [-0.55, 0.05]) v.add(mesh(box(0.45, 0.3, 0.04, 0.06), gloss(0x8fd8ff), [x, 1.42, 0.51]));
  for (const x of [-0.6, 0.6]) for (const z of [-0.52, 0.52]) { v.add(mesh(cyl(0.27, 0.27, 0.18, 28), gloss(0x2a1b5e), [x, 0.4, z], 1, [Math.PI / 2, 0, 0])); v.add(mesh(cyl(0.11, 0.11, 0.2, 16), gloss(0xe6e9f5), [x, 0.4, z], 1, [Math.PI / 2, 0, 0])); }
  const front = G(); front.position.set(1.18, 0.98, 0); front.rotation.y = Math.PI / 2; v.add(front);
  const fp = ball(gloss(0x2ccfd3), [0, 0, 0], [0.4, 0.36, 0.04]); front.add(fp);
  face(front, [fp], { eyeX: 0.2, eyeY: 0.08, eyeSize: 0.6, blushX: 0.3, blushY: -0.1, mouth: -0.14, mouthSize: 0.6 });
  for (const s of [-1, 1]) front.add(ball(gloss(0xffe27a), [s * 0.32, -0.12, 0.05], [0.08, 0.07, 0.04]));
  v.rotation.y = -0.85;
  return g;
};
// Apple: taller, top dimple, brown stem, bigger leaf (not a tomato).
THINGS.apple = () => {
  const g = G(), body = mesh(lathe([[0, 0.12], [0.42, 0.04], [0.78, 0.4], [0.86, 0.95], [0.72, 1.45], [0.4, 1.62], [0.12, 1.5], [0, 1.42]]), gloss(0xf0393f), [0, 0.1, 0]);
  g.add(body, mesh(cyl(0.05, 0.06, 0.4, 12), fur(0x6b3f1f), [0.03, 1.72, 0], 1, [0, 0, 0.15]));
  g.add(ball(fur(0x5cb83a), [0.34, 1.78, 0], [0.32, 0.12, 0.17], [0, 0, 0.45]));
  cute(g, [body], 0.85, 0.27);
  return g;
};
// Watermelon: drop the face so the seeds don't read as extra eyes.
THINGS.watermelon = (orig => () => { const g = orig(); g.children.slice().forEach(c => { if (!c.isMesh) g.remove(c); }); return g; })(THINGS.watermelon);
// Queen: bigger crown and a gown.
THINGS.queen = (orig => () => { const g = orig(); const cr = g.getObjectByName('crown'); if (cr) { cr.scale.setScalar(1.5); cr.position.y = 1.02; }
  g.add(mesh(lathe([[0, 0], [0.85, 0.02], [0.7, 0.5], [0.5, 0.95], [0, 1.0]], 48), fur(0x8a3ffc), [0, 0, 0], 1));
  return g; })(THINGS.queen);
// Juice: thick bendy straw.
THINGS.juice = (orig => () => { const g = orig(); g.children.filter(c => c.isMesh && c.geometry.type === 'CylinderGeometry' && c.position.y > 1.8).forEach(c => g.remove(c));
  g.add(mesh(tube([[0.25, 1.6, 0], [0.25, 2.1, 0], [0.32, 2.3, 0], [0.55, 2.4, 0]], () => 0.07), gloss(0xff4f6d)));
  return g; })(THINGS.juice);
// Rocket: bigger flame.
THINGS.rocket = (orig => () => { const g = orig();
  for (const [r, h, c] of [[0.32, 0.6, 0xffb21e], [0.2, 0.42, 0xfff1a8]]) g.add(mesh(lathe([[0, 0], [r, 0.12], [r * 0.9, h * 0.6], [0, h]]), new THREE.MeshBasicMaterial({ color: c }), [0, 0.32, 0], [1, -1, 1]));
  return g; })(THINGS.rocket);
// Kite: bigger in frame, thicker tail.
THINGS.kite = (orig => () => { const g = orig(); g.scale.setScalar(1.3); return g; })(THINGS.kite);
// Xylophone: drop the legs, lay the mallets in front.
THINGS.xylophone = () => {
  const g = G(), cols = [0xff4f6d, 0xff9a1f, 0xffd123, 0x6cc24a, 0x2ccfd3, 0x8a3ffc];
  g.add(mesh(box(2.5, 0.18, 0.18, 0.07), fur(0xc98a52), [0, 0.35, 0.5], 1, [0, 0, 0.1]), mesh(box(2.5, 0.18, 0.18, 0.07), fur(0xc98a52), [0, 0.3, -0.25], 1, [0, 0, 0.1]));
  cols.forEach((c, i) => { const x = -1.0 + i * 0.4, len = 1.3 - i * 0.1; g.add(mesh(box(0.34, 0.17, len, 0.07), gloss(c), [x, 0.5 + i * 0.04, 0.12], 1, [0, 0, 0.1]));
    g.add(ball(gloss(0xe6e9f5), [x, 0.6 + i * 0.04, 0.12 + len * 0.38], 0.045)); });
  for (const [x, c, a] of [[-0.5, 0xff4f6d, 0.25], [0.45, 0x2ccfd3, -0.35]]) { g.add(mesh(cyl(0.04, 0.04, 1.1, 10), fur(0xc98a52), [x, 0.3, 1.05], 1, [0, a, Math.PI / 2])); g.add(ball(gloss(c), [x + Math.cos(a) * 0.55, 0.3, 1.05 - Math.sin(a) * 0.55], 0.16)); }
  g.rotation.x = 0.55; g.position.y = 0.5;
  return g;
};

// ---------- Animals topic: farm & garden animals, same seated plush body as Kit, each with the features a toddler knows it by ----------
// A bird on the cast body: wing arms, bird feet, its own head colour.
function birdie({ coat, head: headCoat = coat, belly, legs, wing = coat, headY = 1.75, bw = 1, bh = 0.95, headScale = [1.1, 1, 1], build }) {
  const g = G(), b = body(coat, { tummy: belly, w: bw, h: bh }); b.add(feet(legs, { bird: true, spread: 0.28 }));
  for (const a of arms(wing, { wing: true, x: 0.56 * bw, y: 0.76 * bh })) b.add(a);
  const head = G(), skull = ball(fur(headCoat), [0, 0, 0], headScale), parts = [skull]; head.add(skull);
  const add = (m, onFace = true) => { head.add(m); if (onFace) parts.push(m); return m; };
  build({ head, parts, add, body: b });
  head.position.y = headY; g.add(b, head); g.scale.setScalar(0.8);
  return g;
}
const roundHorn = (hex, pos, rot, s = 1) => mesh(lathe([[0, 0], [0.11 * s, 0.02], [0.1 * s, 0.16 * s], [0.06 * s, 0.28 * s], [0, 0.32 * s]], 24), gloss(hex), pos, 1, rot);

// Cow: white with black patches, big pink muzzle with nostrils, little horns, floppy side ears, bell, tufted tail.
THINGS.cow = () => critter({ coat: 0xffffff, belly: 0xffe3ea, paw: 0x3a3340, bw: 1.1, bh: 0.9, headY: 1.68, headScale: [1.15, 1, 1], footSpread: 0.36, build: ({ head, parts, add, body: b }) => {
  const K = fur(0x2e2a36);
  for (const [x, y, z, r] of [[0.48, 0.62, 0.22, 0.24], [-0.5, 0.78, 0.05, 0.2], [-0.25, 0.38, -0.42, 0.26], [0.3, 0.92, -0.35, 0.18]]) b.add(ball(K, [x, y, z], [r, r * 0.8, r]));
  b.add(mesh(new THREE.TorusGeometry(0.42, 0.06, 12, 40), gloss(0xf0393f), [0, 0.98, 0.02], 1, [Math.PI / 2 - 0.15, 0, 0]));
  b.add(ball(gloss(0xffc93a), [0, 0.82, 0.5], [0.15, 0.17, 0.15]), ball(gloss(0x8a6a1a), [0, 0.68, 0.55], [0.05, 0.04, 0.05]));
  b.add(mesh(tube([[0, 0.5, -0.52], [0.25, 0.45, -0.72], [0.38, 0.18, -0.74]], () => 0.045), fur(0xffffff)), ball(K, [0.38, 0.12, -0.74], [0.1, 0.15, 0.1]));
  add(ball(fur(0xffb3c6), [0, -0.38, 0.62], [0.66, 0.42, 0.44]));
  add(ball(K, [-0.5, 0.52, 0.55], [0.36, 0.3, 0.2], [0, 0, 0.4]), false);
  for (const s of [-1, 1]) {
    head.add(roundHorn(0xe8b468, [s * 0.5, 0.78, 0.05], [0, 0, -s * 0.7], 1.6));
    head.add(ball(fur(0xffffff), [s * 1.12, 0.22, 0], [0.34, 0.14, 0.2], [0, 0, s * 0.3]), ball(fur(0xffb3c6), [s * 1.16, 0.21, 0.07], [0.22, 0.08, 0.1], [0, 0, s * 0.3]));
  }
  face(head, parts, { eyeX: 0.38, eyeY: 0.24, blushX: 0.72, blushY: -0.02, mouth: -0.66, mouthSize: 0.8 });
  for (const s of [-1, 1]) stick(head, parts, ball(matte(0xc75a7c), [0, 0, 0], [0.07, 0.1, 0.03]), s * 0.2, -0.32, 0);
} });

// Duck: yellow, a wide flat orange bill, orange webbed feet, a little tail flick and head curl.
THINGS.duck = () => birdie({ coat: 0xffd84a, belly: 0xfff1b0, legs: 0xff9a1f, wing: 0xffc72e, bw: 1.12, bh: 0.85, headY: 1.62, build: ({ head, parts, add, body: b }) => {
  b.add(ball(fur(0xffc72e), [0, 0.7, -0.6], [0.22, 0.16, 0.32], [-0.7, 0, 0]));
  add(ball(fur(0xffd84a), [0.05, 0.98, 0.05], [0.12, 0.2, 0.12], [0, 0, -0.4]), false);
  face(head, parts, { eyeX: 0.36, eyeY: 0.26, blushX: 0.68, blushY: -0.08 });
  const bill = G(); bill.position.set(0, -0.2, 0.86); head.add(bill);
  bill.add(ball(gloss(0xff9a1f), [0, 0.04, 0.22], [0.46, 0.11, 0.36]), ball(gloss(0xf07f12), [0, -0.08, 0.16], [0.38, 0.08, 0.28]));
  for (const s of [-1, 1]) bill.add(ball(matte(0xc25a08), [s * 0.11, 0.14, 0.36], [0.035, 0.015, 0.05]));
} });

// Rooster: tall red comb and wattle, golden neck, red body and a big arched tail of green and blue feathers.
THINGS.rooster = () => { const g = birdie({ coat: 0xd9472b, head: 0xffb43a, belly: 0xffc24a, legs: 0xffb21e, wing: 0xb8361f, bw: 1.05, headY: 1.82, build: ({ head, parts, add, body: b }) => {
  [[-1.1, 0x1f9a62, 0.9], [-0.7, 0x2a5fd6, 1.05], [-0.3, 0x1f9a62, 1.2], [0.3, 0x2a5fd6, 1.2], [0.7, 0x1f9a62, 1.05], [1.1, 0x2a5fd6, 0.9]].forEach(([a, c, l]) =>
    b.add(mesh(tube([[Math.sin(a) * 0.25, 0.6, -0.4], [Math.sin(a) * 0.75, 1.0 * l, -0.6], [Math.sin(a) * 1.0, 1.45 * l, -0.45], [Math.sin(a) * 0.95, 1.6 * l, -0.2]], plump(0.13, 0.1, 0.8)), fur(c))));
  b.add(mesh(new THREE.TorusGeometry(0.44, 0.13, 14, 40), fur(0xffb43a), [0, 1.02, 0], 1, [Math.PI / 2, 0, 0]));
  for (const [z, y, r] of [[0.42, 0.96, 0.24], [0.14, 1.2, 0.3], [-0.18, 1.18, 0.28], [-0.46, 0.98, 0.22]]) add(ball(gloss(0xff2f45), [0, y, z], [0.22, r * 1.5, r]), false);
  face(head, parts, { eyeX: 0.38, eyeY: 0.16, blushX: 0.66, blushY: -0.12, beak: -0.12, beakColor: 0xffc21e, beakSize: 1.1 });
  for (const s of [-1, 1]) stick(head, parts, ball(gloss(0xff2f45), [0, 0, 0], [0.11, 0.2, 0.09]), s * 0.09, -0.55, 0.03);
} }); g.rotation.y = 0.45; return g; };

// Frog: squat and green, a wide flat head with eyes on top bumps, a big wide smile, folded legs and webbed feet.
THINGS.frog = () => {
  const g = G(), GR = 0x5ccf5a, GD = 0x3fae48;
  const b = body(GR, { tummy: 0xdff7b0, w: 1.15, h: 0.72 }); g.add(b);
  for (const s of [-1, 1]) {
    b.add(ball(fur(GR), [s * 0.66, 0.3, -0.05], [0.32, 0.28, 0.44]));
    for (const a of [-0.45, 0, 0.45]) b.add(ball(fur(GD), [s * 0.58 + Math.sin(a) * 0.18, 0.04, 0.44 + Math.cos(a) * 0.12], [0.08, 0.05, 0.17], [0, a, 0]));
  }
  for (const a of arms(GR, { paw: GD, len: 0.18, x: 0.52, y: 0.58 })) b.add(a);
  const head = G(); head.position.y = 1.1; g.add(head);
  const skull = ball(fur(GR), [0, 0, 0], [1.28, 0.72, 0.95]), parts = [skull]; head.add(skull);
  for (const s of [-1, 1]) { const bump = ball(fur(GR), [s * 0.5, 0.58, 0.3], [0.38, 0.36, 0.34]); head.add(bump); parts.push(bump); }
  face(head, parts, { eyeX: 0.5, eyeY: 0.62, eyeSize: 1.15, blushX: 0.85, blushY: -0.05, mouth: -0.16, mouthSize: 1.5 });
  g.scale.setScalar(0.9);
  return g;
};

// Bird: a little bluebird with an orange tummy, a crest, a fan tail and a small yellow beak.
THINGS.bird = () => birdie({ coat: 0x4fa8f7, belly: 0xff9b5c, legs: 0xff9a1f, wing: 0x2f7fd8, bw: 0.9, headY: 1.72, build: ({ head, parts, add, body: b }) => {
  for (const a of [-0.4, 0, 0.4]) b.add(ball(fur(0x2f7fd8), [Math.sin(a) * 0.22, 0.42, -0.62], [0.13, 0.08, 0.42], [0.45, a, 0]));
  for (const [x, rz] of [[-0.06, 0.35], [0.1, -0.2]]) add(ball(fur(0x2f7fd8), [x, 0.95, 0.05], [0.11, 0.22, 0.12], [0, 0, rz]), false);
  face(head, parts, { eyeX: 0.36, eyeY: 0.14, blushX: 0.64, blushY: -0.12, beak: -0.16, beakColor: 0xffc21e, beakSize: 0.9 });
} });

// Bee: a round fuzzy yellow bee with black stripes, clear wings, two antennae with bobbles, tiny black feet.
THINGS.bee = () => {
  const g = G(), K = fur(0x2e2436), bee = G(); bee.position.y = 1.2; g.add(bee);
  const bod = ball(fur(0xffd123), [0, 0, 0], [0.95, 1.0, 0.88]); bee.add(bod);
  for (const y of [-0.2, -0.58]) { const r = 0.95 * Math.sqrt(1 - y * y); bee.add(mesh(new THREE.TorusGeometry(r, 0.1, 12, 48), K, [0, y, 0], [1, 1, 0.93], [Math.PI / 2, 0, 0])); }
  const wingMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, roughness: 0.15, clearcoat: 1 });
  for (const s of [-1, 1]) {
    bee.add(ball(wingMat, [s * 0.62, 0.72, -0.42], [0.55, 0.32, 0.06], [0.35, s * 0.55, s * 0.55]));
    bee.add(mesh(tube([[s * 0.2, 0.9, 0.2], [s * 0.3, 1.25, 0.3], [s * 0.5, 1.4, 0.25]], () => 0.03), K), ball(K, [s * 0.52, 1.42, 0.25], 0.1));
    g.add(ball(K, [s * 0.3, 0.12, 0.2], [0.14, 0.1, 0.18]));
  }
  face(bee, [bod], { eyeX: 0.32, eyeY: 0.3, eyeSize: 0.95, blushX: 0.6, blushY: 0.06, mouth: 0.04, mouthSize: 0.85 });
  return g;
};

// Monkey: brown, a big cream face and muzzle, round ears, a hair tuft and a long curly tail.
THINGS.monkey = () => critter({ coat: 0x9a6236, belly: 0xf3d2a8, paw: 0xf3d2a8, bw: 0.85, bh: 0.95, headY: 1.75, headScale: [1.08, 1, 0.98], footSpread: 0.26, build: ({ head, parts, add, body: b }) => {
  const curl = []; for (let i = 0; i <= 24; i++) { const t = i / 24, a = t * Math.PI * 2.6; curl.push([0.25 + t * 0.4 + Math.cos(a) * 0.16 * t, 0.3 + t * 1.0 + Math.sin(a) * 0.16 * t, -0.55 - t * 0.1]); }
  b.add(mesh(tube(curl, () => 0.065), fur(0x9a6236)));
  add(ball(fur(0xf3d2a8), [0, -0.32, 0.58], [0.66, 0.46, 0.46]));
  for (const s of [-1, 1]) add(ball(fur(0xf3d2a8), [s * 0.3, 0.14, 0.62], [0.36, 0.38, 0.32]));
  for (const s of [-1, 1]) head.add(ball(fur(0x9a6236), [s * 1.08, 0.08, -0.05], [0.34, 0.34, 0.14]), ball(fur(0xf3d2a8), [s * 1.12, 0.08, 0.04], [0.22, 0.22, 0.08]));
  for (const [x, rz] of [[-0.12, 0.4], [0.08, -0.2], [0.24, -0.6]]) add(ball(fur(0x7a4a26), [x, 0.95, 0.1], [0.1, 0.22, 0.1], [0, 0, rz]), false);
  face(head, parts, { eyeX: 0.3, eyeY: 0.16, blushX: 0.6, blushY: -0.2, nose: -0.16, noseColor: 0x6b3f1f, noseSize: 0.7, mouth: -0.42 });
} });

// Goat: creamy white, curved horns swept back, droopy side ears, a pink-grey muzzle and a little beard.
THINGS.goat = () => critter({ coat: 0xf6f1e8, belly: 0xffffff, paw: 0x7a6a5a, bw: 0.95, headY: 1.75, headScale: [1.0, 1.05, 1.0], build: ({ head, parts, add }) => {
  add(ball(fur(0xf0d8d0), [0, -0.42, 0.52], [0.5, 0.42, 0.48]));
  for (const s of [-1, 1]) {
    head.add(mesh(tube([[s * 0.3, 0.7, 0.2], [s * 0.42, 1.18, 0.12], [s * 0.62, 1.42, -0.12], [s * 0.78, 1.38, -0.42]], t => 0.15 - 0.09 * t), gloss(0x8a6a48)));
    head.add(ball(fur(0xf6f1e8), [s * 0.98, 0.05, 0], [0.38, 0.13, 0.2], [0, 0, -s * 0.45]), ball(fur(0xf7b6c8), [s * 1.0, 0.04, 0.08], [0.25, 0.07, 0.1], [0, 0, -s * 0.45]));
  }
  add(mesh(lathe([[0, 0], [0.16, 0.06], [0.13, 0.3], [0.05, 0.52], [0, 0.56]], 24), fur(0x8a7a66), [0, -0.78, 0.6], 1, [Math.PI, 0, 0]), false);
  face(head, parts, { eyeX: 0.36, eyeY: 0.22, blushX: 0.64, blushY: -0.06, mouth: -0.66, mouthSize: 0.75 });
  for (const s of [-1, 1]) stick(head, parts, ball(matte(0x8a5a5a), [0, 0, 0], [0.05, 0.04, 0.03]), s * 0.14, -0.36, 0);
} });

// Animals topic key (data.js ANIMALS[].i) → model. Animals that are members of the cast use the cast character itself.
const CAST_ANIMAL = { sheep: 'pip', chicken: 'hettie', owl: 'hoot', donkey: 'dusty', elephant: 'ellie', lion: 'leo' };
export const createAnimal = key => CAST_ANIMAL[key] ? createCast(CAST_ANIMAL[key]) : THINGS[key] ? createThing(key) : null;

// LETTERS item → builder key
export const THING_FOR = {
  Apple: 'apple', Ball: 'ball', Cat: 'cat', Dog: 'dog', Elephant: 'elephant', Fish: 'fish', Grapes: 'grapes', Horse: 'horse',
  'Ice cream': 'icecream', Juice: 'juice', Kite: 'kite', Lion: 'lion', Moon: 'moon', Nest: 'nest', Orange: 'orange', Pig: 'pig',
  Queen: 'queen', Rocket: 'rocket', Sun: 'sun', Train: 'train', Umbrella: 'umbrella', Van: 'van', Watermelon: 'watermelon',
  Xylophone: 'xylophone', 'Yo-yo': 'yoyo', Zebra: 'zebra',
};

// A Thing behaves like a Character for mount(): gentle turntable sway, a soft bounce when tapped.
export class Thing {
  constructor(name, group) {
    this.name = name; this.root = G(); this.spin = G(); this.root.add(this.spin); this.spin.add(group);
    group.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    this.t = Math.random() * 6; this.react = -1; this.wag = group.getObjectByName('wag');
    // frame tightly around the object: [height, width, aim y] for mount()'s camera
    const bb = new THREE.Box3().setFromObject(group), sz = bb.getSize(new THREE.Vector3());
    const w = Math.max(sz.x, sz.z) * 1.12 + 0.3, h = sz.y * 1.15 + 0.3;
    this.frame = [h, w, (bb.min.y + bb.max.y) / 2];
  }
  play() {}
  tap() { if (this.react < 0 || this.react > 0.5) this.react = 0; }
  update(dt) {
    const t = (this.t += dt);
    let y = Math.sin(t * 1.8) * 0.03, sq = 0, wob = 0;
    if (this.react >= 0) {
      const p = (this.react += dt) / 0.8;
      if (p >= 1) this.react = -1;
      else { y += Math.sin(Math.PI * Math.min(p / 0.7, 1)) * 0.25; sq = p > 0.7 ? Math.sin(Math.PI * (p - 0.7) / 0.3) * 0.06 : 0; wob = Math.sin(p * Math.PI * 2) * 0.25 * (1 - p); }
    }
    this.spin.position.y = y;
    this.spin.rotation.y = Math.sin(t * 0.6) * 0.35 + wob;
    this.spin.scale.set(1 + sq * 0.6, 1 - sq, 1 + sq * 0.6);
    if (this.wag) this.wag.rotation.z = Math.sin(t * (this.react >= 0 ? 16 : 7)) * 0.5;
  }
}
export const createThing = key => new Thing(key, THINGS[key]());
