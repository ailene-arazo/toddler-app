// 3D "things" for the letter cards (A = Apple … Z = Zebra), in the same plush style as the cast.
// Each builder returns a THREE.Group roughly 2.4 units tall, standing on y = 0, facing +Z.
// Animals reuse the cast kit (body, face, ears) so they feel like members of the same world.
import {
  THREE, fur, gloss, matte, furVC, ball, mesh, lathe, tube, plump, gradeY, stick, face, body, feet, arms,
} from './kit3d.js';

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
function critter({ coat, belly, paw, headScale = [1.15, 1, 1], headY = 1.75, build }) {
  const g = G(), b = body(coat, { tummy: belly, w: 0.95, h: 0.9 }); b.add(feet(paw || coat));
  for (const a of arms(coat, { paw: paw || coat, len: 0.24 })) b.add(a);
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
    return critter({ coat: 0xffb35c, belly: 0xfff1dc, paw: 0xfff1dc, build: ({ head, parts, add }) => {
      add(ball(fur(0xfff1dc), [0, -0.3, 0.6], [0.5, 0.34, 0.4]));
      for (const s of [-1, 1]) head.add(pointEar(0xffb35c, 0xffc9b5, s));
      for (const [x, y] of [[-0.25, 0.75], [0, 0.82], [0.25, 0.75]]) add(ball(fur(0xe58a2e), [x, y, 0.45], [0.09, 0.2, 0.05], [0.5, 0, x * -1]), false);
      face(head, parts, { eyeX: 0.4, eyeY: 0.1, blushX: 0.66, blushY: -0.15, nose: -0.18, noseColor: 0xff7c98, noseSize: 0.7, mouth: -0.34 });
      for (const s of [-1, 1]) for (const dy of [-0.04, 0.06]) head.add(mesh(cyl(0.012, 0.012, 0.5, 6), matte(0x6e4a2a), [s * 0.62, -0.25 + dy, 0.75], 1, [0, 0, Math.PI / 2 + s * dy * 2]));
    } });
  },
  dog() {
    return critter({ coat: 0xc98a52, belly: 0xfff1dc, paw: 0x8a5a33, build: ({ head, parts, add }) => {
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
  kite() {
    const g = G(), s = new THREE.Shape();
    s.moveTo(0, 0.95); s.lineTo(0.65, 0.15); s.lineTo(0, -0.85); s.lineTo(-0.65, 0.15); s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.04, bevelSegments: 3 });
    const k = mesh(geo, gloss(0xff4f6d), [0, 1.5, 0]);
    const k2 = mesh(new THREE.ShapeGeometry((() => { const t = new THREE.Shape(); t.moveTo(0, 0.95); t.lineTo(0.65, 0.15); t.lineTo(0, 0.15); t.closePath(); return t; })()), gloss(0xffd123), [0, 1.5, 0.12]);
    const k3 = mesh(new THREE.ShapeGeometry((() => { const t = new THREE.Shape(); t.moveTo(0, -0.85); t.lineTo(-0.65, 0.15); t.lineTo(0, 0.15); t.closePath(); return t; })()), gloss(0x2ccfd3), [0, 1.5, 0.12]);
    g.add(k, k2, k3);
    const tailPts = [[0, 0.65, 0.05], [0.25, 0.4, 0.05], [-0.1, 0.15, 0.05], [0.2, -0.1, 0.05]];
    g.add(mesh(tube(tailPts, () => 0.02), matte(0x5a4a7a)));
    tailPts.slice(1).forEach(([x, y], i) => g.add(ball(gloss([0x8a3ffc, 0xffd123, 0xff4f6d][i]), [x, y, 0.05], [0.1, 0.07, 0.04], [0, 0, 0.8])));
    cute(g, [k], 1.62, 0.2, 0.6);
    g.rotation.z = -0.15;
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
    return critter({ coat: 0xffb3c6, belly: 0xffd1dd, paw: 0xf58aa8, build: ({ head, parts, add }) => {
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
    const crown = G(); crown.position.y = 0.92;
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
  xylophone() {
    const g = G(), cols = [0xff4f6d, 0xff9a1f, 0xffd123, 0x6cc24a, 0x2ccfd3, 0x8a3ffc];
    g.add(mesh(box(2.1, 0.12, 0.12, 0.05), fur(0xc98a52), [0, 0.55, 0.42], 1, [0, 0, 0.08]), mesh(box(2.1, 0.12, 0.12, 0.05), fur(0xc98a52), [0, 0.55, -0.42], 1, [0, 0, 0.08]));
    cols.forEach((c, i) => { const x = -0.85 + i * 0.34, h = 1.15 - i * 0.1; g.add(mesh(box(0.27, 0.12, h, 0.05), gloss(c), [x, 0.68 - i * 0.025 + 0.06, 0])); });
    for (const s of [-1, 1]) { g.add(mesh(cyl(0.035, 0.035, 1.0, 10), fur(0xc98a52), [s * 0.4, 1.25, 0.3], 1, [0, 0, s * 0.7])); g.add(ball(gloss(0xff4f6d), [s * 0.75, 1.62, 0.3], 0.12)); }
    g.rotation.x = 0.35;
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

THINGS.fish = () => {
  const g = G(), f = G(); f.position.set(0.15, 1.2, 0); g.add(f);
  const b = ball(gloss(0xff8a2a), [0, 0, 0], [0.95, 0.7, 0.55]); f.add(b);
  for (const x of [-0.15, 0.25]) f.add(ball(gloss(0xffffff), [x, 0, 0.02], [0.08, 0.66, 0.53]));
  f.add(ball(gloss(0xff6a1a), [-1.2, 0.22, 0], [0.38, 0.16, 0.1], [0, 0, 0.6]), ball(gloss(0xff6a1a), [-1.2, -0.22, 0], [0.38, 0.16, 0.1], [0, 0, -0.6]));
  f.add(ball(gloss(0xff6a1a), [0, 0.65, 0], [0.35, 0.18, 0.08], [0, 0, -0.3]));
  face(f, [b], { eyeX: 0.22, eyeY: 0.12, eyeSize: 0.7, blushX: 0.42, blushY: -0.08, mouth: -0.15, mouthSize: 0.7 });
  g.rotation.y = -0.25;
  return g;
};
THINGS.moon = () => {
  const g = G(), s = new THREE.Shape();
  s.absarc(0, 0, 1, Math.PI * 0.3, Math.PI * 1.7, false);
  s.absarc(0.5, 0, 0.82, Math.PI * 1.6, Math.PI * 0.4, true);
  g.add(mesh(new THREE.ExtrudeGeometry(s, { depth: 0.4, bevelEnabled: true, bevelSize: 0.15, bevelThickness: 0.15, bevelSegments: 6, curveSegments: 48 }), gloss(0xffe27a), [0.15, 1.25, -0.2]));
  // sleepy-happy face on the thick left side of the crescent
  const e = G(); e.add(ball(gloss(0x231510), [0, 0, 0], [0.11, 0.14, 0.06]), ball(new THREE.MeshBasicMaterial({ color: 0xffffff }), [-0.03, 0.05, 0.05], 0.04));
  e.position.set(-0.6, 1.45, 0.36); g.add(e);
  g.add(ball(matte(0xff8fb0, { transparent: true, opacity: 0.8 }), [-0.5, 1.13, 0.36], [0.12, 0.07, 0.02]));
  g.add(mesh(new THREE.TorusGeometry(0.1, 0.025, 8, 24, Math.PI), matte(0x6e1d2c), [-0.72, 1.18, 0.37], 1, [0, 0, Math.PI]));
  g.add(ball(gloss(0xffffff), [0.8, 2.3, 0], 0.07), ball(gloss(0xffffff), [0.95, 0.4, 0], 0.05));
  g.rotation.z = 0.15;
  return g;
};

// LETTERS item → builder key
export const THING_FOR = {
  Apple: 'apple', Ball: 'ball', Cat: 'cat', Dog: 'dog', Elephant: 'elephant', Fish: 'fish', Grapes: 'grapes', Horse: 'horse',
  'Ice cream': 'icecream', Juice: 'juice', Kite: 'kite', Lion: 'lion', Moon: 'moon', Nose: 'nose', Orange: 'orange', Pig: 'pig',
  Queen: 'queen', Rocket: 'rocket', Sun: 'sun', Train: 'train', Umbrella: 'umbrella', Van: 'van', Watermelon: 'watermelon',
  Xylophone: 'xylophone', Yellow: 'banana', Zebra: 'zebra',
};

// A Thing behaves like a Character for mount(): gentle turntable sway, a soft bounce when tapped.
export class Thing {
  constructor(name, group) {
    this.name = name; this.root = G(); this.spin = G(); this.root.add(this.spin); this.spin.add(group);
    group.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    this.t = Math.random() * 6; this.react = -1;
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
  }
}
export const createThing = key => new Thing(key, THINGS[key]());
