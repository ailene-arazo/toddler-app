// Foxlings 3D character kit: shared materials, shape helpers, face parts, limbs, moods and a mount() helper.
// Every character in cast.js is built from these pieces so they all look and move like one family.
import * as THREE from '../vendor/three.module.min.js';
export { THREE };

// ---------- materials (soft plush look) ----------
const cache = new Map();
const memo = (key, make) => cache.get(key) || (cache.set(key, make()), cache.get(key));
export const fur = hex => memo('f' + hex, () => new THREE.MeshPhysicalMaterial({
  color: hex, roughness: 0.7, sheen: 0.6, sheenRoughness: 0.5,
  sheenColor: new THREE.Color(0xffffff).lerp(new THREE.Color(hex), 0.85),
}));
export const gloss = hex => memo('g' + hex, () => new THREE.MeshPhysicalMaterial({ color: hex, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.2 }));
export const matte = (hex, o = {}) => memo('m' + hex + JSON.stringify(o), () => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.6, ...o }));
export const furVC = () => memo('vc', () => new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.7, sheen: 0.4, sheenRoughness: 0.5, sheenColor: 0xffffff }));
export const SHINE = new THREE.MeshBasicMaterial({ color: 0xffffff });
const EYE = gloss(0x231510), MOUTH = matte(0x6e1d2c), TONGUE = matte(0xff7c98, { roughness: 0.5 });

// ---------- shape helpers ----------
const UNIT = new THREE.SphereGeometry(1, 48, 24);
export function mesh(geo, material, pos = [0, 0, 0], scale = [1, 1, 1], rot = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(...pos); m.scale.set(...(typeof scale === 'number' ? [scale, scale, scale] : scale)); m.rotation.set(...rot);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
export const ball = (material, pos, scale = 1, rot) => mesh(UNIT, material, pos, scale, rot);

// Smooth solid of revolution from [radius, height] points (along +Y).
export function lathe(profile, segs = 48) {
  const curve = new THREE.SplineCurve(profile.map(([r, y]) => new THREE.Vector2(r, y)));
  return new THREE.LatheGeometry(curve.getPoints(40).map(p => new THREE.Vector2(Math.max(p.x, 0), p.y)), segs);
}
// Recompute normals and average them across UV seams so deformed shapes shade smoothly.
export function smoothNormals(g) {
  g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, sum = new Map(), key = i => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
  for (let i = 0; i < p.count; i++) { const k = key(i), s = sum.get(k) || [0, 0, 0]; s[0] += n.getX(i); s[1] += n.getY(i); s[2] += n.getZ(i); sum.set(k, s); }
  for (let i = 0; i < p.count; i++) { const s = sum.get(key(i)), l = Math.hypot(...s) || 1; n.setXYZ(i, s[0] / l, s[1] / l, s[2] / l); }
  return g;
}
// Tube along points whose radius follows r(t), t = 0..1. Optional colour blend a→b between t = from..to.
export function tube(points, r, { color, tubular = 56, radial = 24 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(curve, tubular, 1, radial, false);
  const pos = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3(), cols = [];
  const A = color && new THREE.Color(color.a), B = color && new THREE.Color(color.b), mix = new THREE.Color();
  for (let k = 0; k < pos.count; k++) {
    const t = Math.floor(k / (radial + 1)) / tubular;
    curve.getPointAt(t, c); v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(r(t)).add(c);
    pos.setXYZ(k, v.x, v.y, v.z);
    if (color) { mix.copy(A).lerp(B, THREE.MathUtils.smoothstep(t, color.from, color.to)); cols.push(mix.r, mix.g, mix.b); }
  }
  if (color) g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  return smoothNormals(g);
}
// Rounded "puffy cone" radius: fat in the middle, closes smoothly at the tip.
export const plump = (rmax, start = 0.15, power = 0.6) => t => rmax * Math.pow(Math.sin(Math.PI * (start + (1 - start) * t)), power);
// Colour vertices by height (used for dark ear tips).
export function gradeY(g, a, b, from, to) {
  const A = new THREE.Color(a), B = new THREE.Color(b), c = new THREE.Color(), p = g.attributes.position, cols = [];
  for (let i = 0; i < p.count; i++) { c.copy(A).lerp(B, THREE.MathUtils.smoothstep(p.getY(i), from, to)); cols.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  return g;
}

// ---------- face ----------
// Places obj on the surface of `parts` (meshes inside an un-transformed head group) at face coords x, y.
// Works in head-local space, so the head (or its parents) may already be moved or rotated.
export function stick(head, parts, obj, x, y, lift = 0) {
  head.updateWorldMatrix(true, true);
  const toWorld = head.matrixWorld, toLocal = toWorld.clone().invert();
  const from = new THREE.Vector3(x, y, 6).applyMatrix4(toWorld);
  const dir = new THREE.Vector3(0, 0, -1).transformDirection(toWorld);
  const hit = new THREE.Raycaster(from, dir).intersectObjects(parts, false)[0];
  if (!hit) { console.warn('stick: missed face at', x, y); return obj; }
  const p = hit.point.clone().applyMatrix4(toLocal);
  const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld).transformDirection(toLocal);
  obj.position.copy(p).addScaledVector(n, lift);
  obj.lookAt(obj.position.clone().add(n));   // lookAt uses world space only when obj has a parent; it has none yet
  head.add(obj);
  return obj;
}
export function eye(size = 1) {
  const g = new THREE.Group();
  g.add(ball(EYE, [0, 0, 0], [0.16 * size, 0.2 * size, 0.08 * size]));
  g.add(ball(SHINE, [-0.045 * size, 0.07 * size, 0.07 * size], 0.06 * size));
  g.add(ball(SHINE, [0.05 * size, -0.07 * size, 0.07 * size], 0.028 * size));
  return g;
}
export function smile(size = 1) {
  const s = size, sh = new THREE.Shape();
  sh.moveTo(-0.16 * s, 0); sh.quadraticCurveTo(0, 0.04 * s, 0.16 * s, 0);
  sh.bezierCurveTo(0.15 * s, -0.14 * s, -0.15 * s, -0.14 * s, -0.16 * s, 0);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.01, bevelSegments: 3, curveSegments: 24 });
  const g = new THREE.Group();
  g.add(mesh(geo, MOUTH, [0, 0, -0.025]));
  g.add(ball(TONGUE, [0, -0.075 * s, 0.005], [0.085 * s, 0.04 * s, 0.02]));
  return g;
}
export function nose(hex = 0x2b1a14, size = 1) {
  const g = new THREE.Group();
  g.add(ball(gloss(hex), [0, 0, 0], [0.13 * size, 0.09 * size, 0.09 * size]));
  g.add(ball(SHINE, [-0.04 * size, 0.035 * size, 0.08 * size], 0.025 * size));
  return g;
}
// Soft rounded beak pointing out of the face (+Z), slightly open in a smile.
export function beak(hex, size = 1) {
  const g = new THREE.Group(), m = gloss(hex), s = size;
  const cone = (r, h) => lathe([[0, 0], [r, 0.01], [r * 0.85, h * 0.35], [r * 0.35, h * 0.8], [0, h]], 32);
  g.add(mesh(cone(0.17 * s, 0.3 * s), m, [0, 0.02 * s, -0.04], [1.3, 1, 0.75], [Math.PI / 2 - 0.15, 0, 0]));
  g.add(mesh(cone(0.12 * s, 0.18 * s), m, [0, -0.07 * s, -0.04], [1.25, 1, 0.7], [Math.PI / 2 + 0.35, 0, 0]));
  return g;
}
const blushMat = hex => memo('b' + hex, () => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.9, transparent: true, opacity: 0.8 }));
// Standard toddler face: big sparkly eyes, blush, then nose + smile or a beak.
export function face(head, parts, o) {
  const eyes = [];
  for (const s of [-1, 1]) eyes.push(stick(head, parts, eye(o.eyeSize || 1), s * o.eyeX, o.eyeY, -0.02));
  if (o.blushX) for (const s of [-1, 1]) stick(head, parts, ball(blushMat(o.blush || 0xff8fb0), [0, 0, 0], [0.14, 0.09, 0.02]), s * o.blushX, o.blushY, 0);
  if (o.nose != null) eyes.nose = stick(head, parts, nose(o.noseColor, o.noseSize), 0, o.nose, 0.02);
  if (o.mouth != null) eyes.mouth = stick(head, parts, smile(o.mouthSize || 1), 0, o.mouth, -0.005);
  if (o.beak != null) eyes.mouth = stick(head, parts, beak(o.beakColor, o.beakSize || 1), 0, o.beak, 0);
  return eyes;
}

// ---------- body & limbs ----------
export function body(hex, { tummy, w = 1, h = 1 } = {}) {
  const g = new THREE.Group();
  g.add(mesh(lathe([[0, 0], [0.45, 0.04], [0.6, 0.28], [0.6, 0.6], [0.48, 0.92], [0.28, 1.12], [0, 1.18]]), fur(hex), [0, 0.05, 0], [w, h, 0.9 * w]));
  if (tummy) g.add(ball(fur(tummy), [0, 0.52 * h, 0.28 * w], [0.4 * w, 0.42 * h, 0.3 * w]));
  return g;
}
export function feet(hex, { bird = false, spread = 0.3 } = {}) {
  const g = new THREE.Group(), m = fur(hex);
  g.userData.isFeet = true;
  for (const s of [-1, 1]) {
    if (!bird) { const f = ball(m, [s * spread, 0.06, 0.16], [0.24, 0.17, 0.3]); f.userData.foot = s; g.add(f); }
    else {
      g.add(mesh(new THREE.CapsuleGeometry(0.06, 0.12, 6, 12), gloss(hex), [s * spread * 0.8, 0.12, 0.05]));
      for (const a of [-0.45, 0, 0.45]) g.add(ball(gloss(hex), [s * spread * 0.8 + Math.sin(a) * 0.1, 0.03, 0.08 + Math.cos(a) * 0.12], [0.06, 0.04, 0.12], [0, a, 0]));
    }
  }
  return g;
}
// Two arm groups pivoting at the shoulder. wing: flattened feather paddles instead of paws.
export function arms(hex, { paw, wing = false, x = 0.52, y = 0.78, z = 0.16, len = 0.3, r = 0.14 } = {}) {
  return [-1, 1].map(s => {
    const a = new THREE.Group(); a.position.set(s * x, y, z);
    if (wing) a.add(ball(fur(hex), [s * 0.03, -0.26, -0.02], [0.13, 0.34, 0.26], [0, 0, s * 0.1]));
    else {
      a.add(mesh(new THREE.CapsuleGeometry(r, len, 8, 24), fur(hex), [0, -len * 0.66, 0]));
      a.add(ball(fur(paw || hex), [0, -len * 1.4, 0.02], r * 1.14));
    }
    a.rotation.z = s * (wing ? 0.25 : 0.35);
    a.userData.side = s;
    return a;
  });
}

// ---------- moods & animation ----------
// Gentle, toddler-calm motion: everything is a slow sine or an eased one-shot, and pose changes blend smoothly
// (no stacking of effects, no fast jitter). Moods: idle, wave, dance, cheer (one-shot), sleep. tap() = happy hop.
const ease = t => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));   // smoothstep
const bump = t => (t <= 0 || t >= 1 ? 0 : Math.sin(Math.PI * t));      // 0 → 1 → 0
export class Character {
  constructor(name, rig) {
    Object.assign(this, rig); this.name = name;
    this.mood = 'idle'; this.t = Math.random() * 10;
    this.react = -1; this.reactLen = 0.9;          // one-shot happy reaction (tap or cheer)
    this.w = { dance: 0, sleep: 0, wave: 0 };       // blended mood weights
    this.nextBlink = 1 + Math.random() * 2; this.blinkT = -1;
    this.base = new Map();
    const keep = o => o && this.base.set(o, o.rotation.clone());
    [this.head, this.tail, ...this.arms, ...this.ears.map(e => e.obj)].forEach(keep);
  }
  play(mood) { if (mood === 'cheer') this.startReact(1.3); else this.mood = mood; }
  tap() {
    if (this.mood === 'sleep') this.mood = 'idle';
    if (this.react < 0 || this.react > 0.6) this.startReact(0.9);   // ignore rapid re-taps mid-hop
  }
  startReact(len) { this.react = 0; this.reactLen = len; }
  // act('clap' | 'jump' | 'stomp' | 'march' | 'spin' | 'turn' | 'reach' | 'nod' | 'shake' | 'hug' | 'flap' | null): loop an action for
  // "Do as I do" until act(null). Blends in over ~0.35 s; moods (wave, dance, sleep) still come from play().
  act(name) { if (name && name !== this.lastAct) this.actT = 0; this.action = name || null; if (name) { this.lastAct = name; this.react = -1; this.mood = 'idle'; } }
  // show('nose' | 'eyes' | 'mouth' | 'ears' | 'hand' | 'arm' | 'foot' | 'tooth'): Kit points the part out on itself
  // for ~2.4 s: the part glows softly and moves (blink, wiggle, wave, stomp, big smile, strong arms).
  show(part) { this.part = part; this.partT = 0; this.mood = 'idle'; this.react = -1; this.glow(this.partObjs(part), true); }
  partObjs(part) {
    return { eyes: this.eyes, nose: [this.nose], mouth: [this.mouth], tooth: [this.mouth], ears: this.ears.map(e => e.obj),
      hand: [this.arms[1]], arm: this.arms, foot: this.feet }[part]?.filter(Boolean) || [];
  }
  glow(objs, on) {
    for (const o of objs) o.traverse(m => {
      if (!m.isMesh || !m.material.emissive) return;
      if (on) { if (!m.userData.mat0) { m.userData.mat0 = m.material; m.material = m.material.clone(); } }
      else if (m.userData.mat0) { m.material.dispose(); m.material = m.userData.mat0; delete m.userData.mat0; }
    });
    this.glowing = on ? objs : null;
  }
  update(dt) {
    const t = (this.t += dt), B = o => this.base.get(o);
    // blend mood weights towards their targets (~0.4 s)
    const k = 1 - Math.exp(-dt * 6);
    for (const m of ['dance', 'sleep', 'wave']) this.w[m] += ((this.mood === m ? 1 : 0) - this.w[m]) * k;
    const { dance: D, sleep: S, wave: W } = this.w, I = Math.max(0, 1 - D - S);

    // idle breathing / sway
    const br = Math.sin(t * 2);
    let y = 0, squash = br * 0.015 * I, headZ = Math.sin(t * 1.1) * 0.05 * I, headX = Math.sin(t * 0.7) * 0.03 * I;
    let earX = Math.sin(t * 1.6) * 0.04 * I, tailY = Math.sin(t * 1.2) * 0.15 * I, spin = Math.sin(t * 0.4) * 0.12 * I;
    let armL = br * 0.04 * I, armR = -br * 0.04 * I;
    // dance: steady bounce to a calm beat
    if (D > 0.01) {
      const beat = t * 2.6, b = Math.abs(Math.sin(beat));
      y += b * 0.08 * D; squash += -(1 - b) * 0.04 * D; headZ += Math.sin(beat) * 0.07 * D; headX += Math.sin(beat * 2) * 0.025 * D;
      earX += Math.sin(beat * 2) * 0.06 * D; tailY += Math.sin(beat) * 0.28 * D; spin += Math.sin(t * 0.6) * 0.15 * D;
      armL += -Math.sin(beat) * 0.18 * D; armR += Math.sin(beat) * 0.18 * D;
    }
    // sleep: slow breathing, head tilted down
    if (S > 0.01) { const sb = Math.sin(t * 1.2); squash += sb * 0.02 * S; headZ += 0.2 * S; headX += (0.16 + sb * 0.02) * S; tailY += Math.sin(t * 0.7) * 0.05 * S; }
    // wave: right paw up, slow friendly wave
    if (W > 0.01) armR = armR * (1 - W) + (1.5 + Math.sin(t * 4.5) * 0.3) * W;

    // one-shot happy reaction: a single soft hop with arms up and a little head tilt
    if (this.react >= 0) {
      const p = (this.react += dt) / this.reactLen;
      if (p >= 1) this.react = -1;
      else {
        const up = bump(p), land = p > 0.75 ? bump((p - 0.75) / 0.25) : 0;
        const hop = Math.sin(Math.PI * ease(Math.min(p / 0.7, 1)));
        y += hop * 0.22;
        squash += -land * 0.06 + (p < 0.12 ? -bump(p / 0.12) * 0.05 : 0);   // tiny crouch before, squash on landing
        armL = armL * (1 - up) + 1.9 * up; armR = armR * (1 - up) + 1.9 * up;
        headZ += Math.sin(p * Math.PI * 2) * 0.08 * up;
        earX += 0.12 * up; tailY += Math.sin(p * Math.PI * 2) * 0.35 * up;
        S && (headX *= 1 - up);
      }
    }

    // body-part demo (show())
    let partScale = null, footLift = 0, mouthScale = 1, noseWig = 0, headTurn = 0;
    // looping action (act()): arms can also swing forward (fwd, rotation.x) so hands meet in front for clap and hug
    let fwd = 0, footL = 0, tilt = 0;
    this.actW = (this.actW || 0) + ((this.action ? 1 : 0) - (this.actW || 0)) * (1 - Math.exp(-dt * 7));   // blend in and out
    if (this.lastAct && this.actW > 0.005) {
      const at = (this.actT += dt), u = ease(this.actW), mix = (a, b) => a * (1 - u) + b * u;
      switch (this.lastAct) {
        case 'clap': { const c = Math.abs(Math.sin(at * 5)); fwd = -1.25 * u; armL = armR = mix(armL, -1.3 + c * 1.0); y += 0.02 * c * u; headX += 0.04 * c * u; break; }
        case 'jump': { const j = Math.abs(Math.sin(at * 3.4)); y += j * 0.5 * u; squash += (j < 0.25 ? -(0.25 - j) * 0.28 : 0.02) * u; armL = armR = mix(armL, 1.5 + j * 0.8); earX += j * 0.15 * u; break; }
        case 'stomp': { const st = Math.sin(at * 5.5); footLift = Math.max(0, st) * u; footL = Math.max(0, -st) * u; y += Math.abs(st) * 0.03 * u; armL = mix(armL, 0.25 + st * 0.25); armR = mix(armR, 0.25 - st * 0.25); tilt = st * 0.06 * u; break; }
        case 'march': { const st = Math.sin(at * 3.6); footLift = Math.max(0, st) * 1.4 * u; footL = Math.max(0, -st) * 1.4 * u; armL = mix(armL, 0.5 - st * 0.6); armR = mix(armR, 0.5 + st * 0.6); y += Math.abs(st) * 0.04 * u; break; }
        case 'turn': spin = mix(spin, at * 1.3); armL = armR = mix(armL, 0.7); break;   // slow, one turn every ~5 s
        case 'spin': spin = mix(spin, at * 3.6); y += Math.abs(Math.sin(at * 3.6)) * 0.05 * u; armL = armR = mix(armL, 1.1); break;
        case 'reach': { const r = Math.sin(at * 2.2); armL = armR = mix(armL, 2.75 + r * 0.12); squash += 0.05 * u; y += (0.06 + r * 0.03) * u; headX -= 0.14 * u; tilt = r * 0.05 * u; break; }
        case 'nod': headX += Math.sin(at * 5) * 0.28 * u; break;
        case 'shake': headTurn = Math.sin(at * 6) * 0.5 * u; break;
        case 'hug': fwd = -1.05 * u; armL = armR = mix(armL, -1.5); tilt = Math.sin(at * 2.2) * 0.1 * u; headZ += Math.sin(at * 2.2) * 0.1 * u; squash -= 0.02 * u; break;
        case 'flap': { const f = Math.sin(at * 9); armL = armR = mix(armL, 0.75 + f * 0.75); y += (0.5 + 0.5 * f) * 0.07 * u; break; }
      }
    }
    if (this.part) {
      const p = (this.partT += dt) / 2.4, u = ease(Math.min(p / 0.15, 1)) * ease(Math.min((1 - p) / 0.15, 1));
      spin *= 1 - u; // face the child
      const pulse = 0.5 + 0.5 * Math.sin(this.partT * 7);
      if (this.glowing) for (const o of this.glowing) o.traverse(m => { if (m.isMesh && m.userData.mat0) m.material.emissive.setRGB(1, 0.82, 0.25).multiplyScalar((0.35 + 0.5 * pulse) * u); });
      switch (this.part) {
        case 'eyes': this.blinkT = -1; partScale = 1 - 0.9 * bump(((this.partT * 2.2) % 1)) * u; break;
        case 'nose': noseWig = Math.sin(this.partT * 16) * u; this.noseGrow = 0.35 * u; break;
        case 'ears': earX += Math.sin(this.partT * 12) * 0.35 * u; headTurn = Math.sin(this.partT * 2.5) * 0.25 * u; break;
        case 'mouth': case 'tooth': mouthScale = 1 + 0.45 * u * (0.7 + 0.3 * Math.sin(this.partT * 6)); break;
        case 'hand': armR = armR * (1 - u) + (1.6 + Math.sin(this.partT * 8) * 0.35) * u; break;
        case 'arm': armL = armL * (1 - u) + 1.35 * u; armR = armR * (1 - u) + 1.35 * u; squash += 0.03 * u * Math.sin(this.partT * 8); break;
        case 'foot': footLift = Math.max(0, Math.sin(this.partT * 7)) * u; break;
      }
      if (p >= 1) { this.glow(this.glowing || [], false); this.part = null; }
    }

    this.bob.position.y = y;
    this.bob.rotation.y = spin;
    this.bob.rotation.z = tilt;
    this.body.scale.set(1 - squash * 0.8, 1 + squash, 1 - squash * 0.8);
    this.head.position.y = this.headY + squash * 1.2;
    this.head.rotation.set(B(this.head).x + headX, B(this.head).y + headTurn, B(this.head).z + headZ);
    if (this.nose) { this.nose.userData.p0 = this.nose.userData.p0 || this.nose.position.clone(); this.nose.position.copy(this.nose.userData.p0); this.nose.position.y += noseWig * 0.025; this.nose.scale.setScalar(1 + (this.part === 'nose' ? this.noseGrow || 0 : 0) + Math.abs(noseWig) * 0.15); }
    if (this.mouth) this.mouth.scale.set(mouthScale, mouthScale, 1);
    this.feet.forEach((f, i) => { f.userData.y0 ??= f.position.y; const side = i ? 1 : -1; const lift = side > 0 ? footLift : footL; f.position.y = f.userData.y0 + lift * 0.22; f.rotation.x = -lift * 0.5; });
    this.ears.forEach(({ obj, axis = 'x' }, i) => { obj.rotation[axis] = B(obj)[axis] + (i ? earX : -earX) * (axis === 'y' ? 2.5 : 1); });
    if (this.tail) this.tail.rotation.y = B(this.tail).y + tailY;
    this.arms.forEach(a => { a.rotation.z = B(a).z + a.userData.side * (a.userData.side > 0 ? armR : armL); a.rotation.x = B(a).x + fwd; });

    // eyes: blink, or closed while asleep
    let open = 1;
    if (t > this.nextBlink) { this.blinkT = 0; this.nextBlink = t + 2.5 + Math.random() * 3; }
    if (this.blinkT >= 0) { this.blinkT += dt; open = Math.max(0.1, Math.abs(1 - this.blinkT / 0.08)); if (this.blinkT > 0.16) this.blinkT = -1; }
    open = Math.min(open, 1 - 0.9 * ease(S));
    if (partScale != null) open = Math.min(open, partScale);
    this.eyes.forEach(e => (e.scale.y = open));
  }
}

// Wrap built parts into the standard rig.
export function rig({ bodyGroup, head, headY = 1.95, arms = [], ears = [], tail, eyes = [], scale = 1, extras = [], headphones }) {
  const root = new THREE.Group(), bob = new THREE.Group();
  root.add(bob); bob.add(bodyGroup, head, ...extras);
  arms.forEach(a => bodyGroup.add(a));
  if (tail) bodyGroup.add(tail);
  head.position.y = headY;
  root.scale.setScalar(scale);
  const feetObjs = [];
  bodyGroup.traverse(o => { if (o.userData.foot) feetObjs.push(o); });
  return { root, bob, body: bodyGroup, head, headY, arms, ears, tail, eyes, nose: eyes.nose, mouth: eyes.mouth, feet: feetObjs, headphones };
}

// ---------- staging ----------
export function lights(scene) {
  scene.add(new THREE.HemisphereLight(0xfff4e6, 0x6a50b8, 1.3));
  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(2.5, 6, 6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 5;
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 5, bottom: -2 });
  const rim = new THREE.DirectionalLight(0xd2b4ff, 1.6); rim.position.set(-4, 4, -5);
  const fill = new THREE.DirectionalLight(0xffd9c0, 0.6); fill.position.set(-5, 1, 4);
  scene.add(key, rim, fill);
  return key;
}
export function groundShadow(r = 1.6) {
  const g = new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.ShadowMaterial({ opacity: 0.25 }));
  g.rotation.x = -Math.PI / 2; g.receiveShadow = true; return g;
}
// Checked once: every probe would otherwise open (and leak) a real WebGL context.
let glOK = null;
export function webglOK() {
  if (glOK !== null) return glOK;
  try {
    const c = document.createElement('canvas'), gl = c.getContext('webgl2') || c.getContext('webgl');
    glOK = !!gl; gl && gl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch { glOK = false; }
  return glOK;
}

// One WebGL renderer shared by every character on the page (browsers allow only a handful of contexts).
// Each mounted character draws into its own plain 2D canvas, so any number can be on screen.
let shared = null;
function sharedRenderer() {
  if (shared) return shared;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);
  const stages = new Set(), clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05);
    if (document.hidden) return;
    for (const st of stages) st.frame(dt);
  });
  return (shared = { renderer, stages });
}

// mount(container, character, { mood, onTap }) → { char, play, dispose } or null when WebGL is missing.
// Transparent, taps only (no drag/zoom for little hands), pauses when the tab is hidden or the stage is off screen.
// still: true draws a few frames and then holds the pose (wakes for a moment when tapped or resized). Menu tiles use
// it: every live stage costs a GPU render plus a GPU-to-2D copy each frame, and 4+ live stages froze low-end tablets.
const probe = document.createElement('canvas'); probe.width = probe.height = 16;
const probeCtx = probe.getContext('2d', { willReadFrequently: true });
function hasPixels(c) {
  probeCtx.clearRect(0, 0, 16, 16); probeCtx.drawImage(c, 0, 0, 16, 16);
  const d = probeCtx.getImageData(0, 0, 16, 16).data;
  for (let i = 3; i < d.length; i += 4) if (d[i] > 8) return true;
  return false;
}
export function mount(container, char, { mood = 'idle', onTap, tappable = true, still = false } = {}) {
  if (!webglOK()) return null;
  const { renderer, stages } = sharedRenderer();
  const canvas = document.createElement('canvas'), ctx2d = canvas.getContext('2d');
  Object.assign(canvas.style, { width: '100%', height: '100%', display: 'block', touchAction: 'manipulation' });
  container.append(canvas);

  const scene = new THREE.Scene(); lights(scene); scene.add(groundShadow(), char.root);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  const fit = () => {
    wake(400);
    const dpr = Math.min(devicePixelRatio, still ? 1.5 : 2), w = container.clientWidth || 1, h = container.clientHeight || 1;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); camera.aspect = w / h;
    const [H, W, aimY] = char.frame || [4.2, 4.0, 1.75], half = THREE.MathUtils.degToRad(15);
    const dist = Math.max(H / 2 / Math.tan(half), W / 2 / (Math.tan(half) * camera.aspect));
    camera.position.set(0, aimY + 0.15, dist); camera.lookAt(0, aimY, 0); camera.updateProjectionMatrix();
  };
  let awakeUntil = 0, framesLeft = 0;
  function wake(ms) { awakeUntil = Math.max(awakeUntil, performance.now() + ms); framesLeft = Math.max(framesLeft, Math.ceil(ms / 50)); }
  const ro = new ResizeObserver(fit); ro.observe(container); fit();
  let visible = true;
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(400); }); io.observe(container);   // a still tile scrolled into view draws again

  // Shaders compile in the background (KHR_parallel_shader_compile) before the stage joins the render loop, so the
  // first draw doesn't freeze the page for a second; `ready` resolves on the first frame actually drawn.
  canvas.style.opacity = '0'; canvas.style.transition = 'opacity .35s ease-out';
  let shown, drawn = false; const ready = new Promise(r => (shown = r));
  const stage = {
    frame(dt) {
      // A still stage keeps drawing until it has shown a real frame and its wake time AND a few frames have passed
      // (counting frames too, so a slow or throttled device still gets to draw the pose).
      if (still && drawn && performance.now() > awakeUntil && framesLeft <= 0) return;
      framesLeft--;
      char.update(dt);
      if (!visible || !canvas.width) return;
      const sz = renderer.getSize(new THREE.Vector2());
      if (sz.x !== canvas.width || sz.y !== canvas.height) renderer.setSize(canvas.width, canvas.height, false);
      renderer.render(scene, camera);
      ctx2d.clearRect(0, 0, canvas.width, canvas.height);
      ctx2d.drawImage(renderer.domElement, 0, 0);
      // The first frames after loading can come out empty while the GPU finishes its shaders. Count a frame as drawn only
      // once a 16x16 probe of it has visible pixels, so a still stage never freezes on an empty frame.
      if (!drawn && hasPixels(canvas)) { drawn = true; canvas.style.opacity = '1'; shown(); wake(700); }
    },
  };
  let gone = false;
  const join = () => { if (!gone) stages.add(stage); };
  (renderer.compileAsync ? renderer.compileAsync(scene, camera).catch(() => {}) : Promise.resolve()).then(join);

  char.play(mood); wake(700);
  const tap0 = char.tap.bind(char);
  char.tap = () => { wake(1800); tap0(); };
  const ray = new THREE.Raycaster(), p = new THREE.Vector2();
  const down = e => {
    const r = canvas.getBoundingClientRect();
    p.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(p, camera);
    if (ray.intersectObject(char.root, true).length) { char.tap(); onTap && onTap(char); }
  };
  if (tappable) canvas.addEventListener('pointerdown', down);

  return {
    char, ready, play: m => char.play(m),
    dispose() {
      gone = true; stages.delete(stage); ro.disconnect(); io.disconnect(); canvas.removeEventListener('pointerdown', down); canvas.remove();
      scene.traverse(o => o.geometry && o.geometry.dispose());
    },
  };
}
