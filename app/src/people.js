import * as THREE from 'three';
import { put, paint, merge } from './lib.js';
import { clamp } from './state.js';

// Everyone in town, drawn as instanced body parts (one draw call per part type),
// posed every frame with simple forward kinematics. Characters face +z at yaw 0.
const MAX = 64;
const lathe = (p, s = 14) => new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0004), y)), s);
const limb = (len, r0, r1) => lathe([[0, r0 * 0.7], [r0 * 0.75, r0 * 0.5], [r0, 0], [r0 * 1.02, -len * 0.3], [r1 * 1.05, -len * 0.75], [r1, -len], [r1 * 0.7, -len - r1 * 0.6], [0, -len - r1 * 0.8]].reverse(), 12);
const ball = (r, x, y, z, sx = 1, sy = 1, sz = 1, c = 0xffffff, w = 14) => paint(put(new THREE.SphereGeometry(r, w, Math.ceil(w * 0.75)), x, y, z, 0, 0, 0, sx, sy, sz), c);
const box = (w, h, d, x, y, z, c = 0xffffff, rx = 0, ry = 0, rz = 0) => paint(put(new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz), c);

function eyes(mood) {
  const g = [];
  for (const s of [-1, 1]) {
    if (mood === 'laugh') g.push(paint(put(new THREE.TorusGeometry(0.02, 0.005, 6, 10, Math.PI), s * 0.05, 0.028, 0.127), 0x1d1511));
    else { g.push(ball(0.026, s * 0.05, 0.03, 0.108, 1, 1.15, 0.6)); g.push(ball(0.013, s * 0.048, 0.03, 0.122, 1, 1.15, 0.6, 0x2a1a12, 8)); }
    g.push(box(0.05, 0.011, 0.012, s * 0.052, mood === 'angry' ? 0.07 : 0.08, 0.122, 0x33211a, 0, s * 0.35, s * (mood === 'angry' ? 0.5 : -0.12)));
  }
  if (mood === 'calm') g.push(paint(put(new THREE.TorusGeometry(0.03, 0.005, 6, 12, Math.PI), 0, -0.045, 0.121, 0.25, 0, Math.PI), 0x7a3328));
  else g.push(ball(0.033, 0, -0.058, 0.11, 1.1, mood === 'angry' ? 0.6 : 0.95, 0.5, 0x4a1218));
  if (mood === 'laugh') g.push(box(0.045, 0.012, 0.008, 0, -0.038, 0.127));
  return merge(g);
}
const cap = (r, y, z, t, sx = 1, sy = 1, sz = 1) => paint(put(new THREE.SphereGeometry(r, 18, 10, 0, 6.2832, 0, t), 0, y, z, -0.25, 0, 0, sx, sy, sz), 0xffffff);
function hair(k) {
  if (k === 0) return merge([cap(0.146, 0.015, -0.012, 1.55, 1, 1.12, 1.02), ball(0.05, 0.05, 0.13, 0.085, 1.4, 0.6, 0.8), ball(0.05, -0.04, 0.135, 0.08, 1.3, 0.6, 0.8)]);
  if (k === 1) return merge([cap(0.148, 0.012, -0.012, 1.65, 1.02, 1.12, 1.03), ball(0.12, 0, -0.1, -0.075, 1.12, 1.5, 0.6), ball(0.045, 0.125, -0.08, 0.01, 0.6, 2.4, 1), ball(0.045, -0.125, -0.08, 0.01, 0.6, 2.4, 1)]);
  if (k === 2) return merge([cap(0.147, 0.012, -0.012, 1.6, 1.01, 1.12, 1.03), ball(0.062, 0, 0.13, -0.1)]);
  if (k === 3) { const g = [cap(0.142, 0.012, -0.014, 1.5, 1, 1.1, 1.02)]; for (let i = 0; i < 13; i++) { const a = i * 2.4, r = 0.03 + (i % 5) * 0.022; g.push(paint(put(new THREE.ConeGeometry(0.035, 0.11, 6), Math.cos(a) * r, 0.165 - r * 0.55, Math.sin(a) * r - 0.01, Math.sin(a) * r * 5 + 0.2, 0, -Math.cos(a) * r * 5), 0xffffff)); } return merge(g); }
  if (k === 4) return merge([cap(0.15, 0.018, -0.01, 1.42, 1, 1.1, 1.03), paint(put(new THREE.CylinderGeometry(0.105, 0.115, 0.014, 18), 0, 0.055, 0.12, 0.12, 0, 0, 1, 1, 0.95), 0xdddddd), ball(0.014, 0, 0.18, -0.03)]);
  const g = []; for (const s of [-1, 1]) g.push(ball(0.05, s * 0.122, 0.0, -0.03, 0.5, 1.2, 1.4)); g.push(ball(0.1, 0, -0.01, -0.075, 1.15, 0.7, 0.75)); return merge(g); // bald on top
}
const PARTS = {
  torso: merge([paint(put(lathe([[0, -0.03], [0.14, -0.02], [0.152, 0.03], [0.146, 0.14], [0.166, 0.3], [0.172, 0.4], [0.135, 0.475], [0.07, 0.51], [0, 0.515]], 18), 0, 0, 0, 0, 0, 0, 1.12, 1, 0.76), 0xffffff), paint(put(new THREE.TorusGeometry(0.062, 0.019, 8, 16), 0, 0.5, 0.004, Math.PI / 2 - 0.12), 0xd8d8d8), box(0.004, 0.44, 0.004, 0, 0.23, 0.128, 0xaaaaaa)]),
  pelvis: paint(put(lathe([[0, -0.12], [0.1, -0.11], [0.143, -0.04], [0.148, 0.02], [0, 0.03]], 16), 0, 0, 0, 0, 0, 0, 1.1, 1, 0.8), 0xffffff),
  neck: paint(put(new THREE.CylinderGeometry(0.046, 0.054, 0.12, 12), 0, 0.03, 0), 0xffffff),
  head: merge([ball(0.135, 0, 0, 0, 0.94, 1.12, 0.97, 0xffffff, 22), ball(0.022, 0, -0.008, 0.13, 0.9, 0.9, 1.1), ball(0.03, 0.127, 0, 0, 0.5, 1.1, 0.8), ball(0.03, -0.127, 0, 0, 0.5, 1.1, 0.8), ball(0.085, 0, -0.075, 0.035, 1, 0.75, 0.95)]),
  calm: eyes('calm'), angry: eyes('angry'), laugh: eyes('laugh'),
  hair0: hair(0), hair1: hair(1), hair2: hair(2), hair3: hair(3), hair4: hair(4), hair5: hair(5),
  arm: paint(limb(0.27, 0.058, 0.046), 0xffffff), fore: paint(limb(0.24, 0.045, 0.036), 0xffffff),
  hand: merge([ball(0.042, 0, -0.03, 0, 0.75, 1.15, 1), ball(0.016, 0, -0.02, 0.04, 1, 1.5, 1, 0xffffff, 8)]),
  thigh: paint(limb(0.42, 0.083, 0.06), 0xffffff), shin: paint(limb(0.4, 0.062, 0.05), 0xffffff),
  shoe: merge([ball(0.062, 0, -0.035, 0.045, 0.85, 0.75, 1.9), box(0.1, 0.022, 0.235, 0, -0.077, 0.045, 0xf4f4f4)]),
  glasses: merge([...[-1, 1].map((s) => paint(put(new THREE.TorusGeometry(0.036, 0.0055, 6, 18), s * 0.051, 0.028, 0.134), 0xffffff)), box(0.03, 0.007, 0.006, 0, 0.03, 0.137), box(0.005, 0.007, 0.13, 0.105, 0.03, 0.07), box(0.005, 0.007, 0.13, -0.105, 0.03, 0.07)]),
  tie: merge([box(0.035, 0.035, 0.02, 0, 0.455, 0.115), box(0.055, 0.27, 0.012, 0, 0.3, 0.132)]),
  tache: merge([ball(0.028, 0.024, -0.036, 0.127, 1.3, 0.55, 0.5), ball(0.028, -0.024, -0.036, 0.127, 1.3, 0.55, 0.5)]),
  pack: merge([paint(put(new THREE.CapsuleGeometry(0.13, 0.17, 6, 14), 0, 0.25, -0.17, 0, 0, 0, 1, 1, 0.62), 0xffffff), box(0.17, 0.13, 0.04, 0, 0.18, -0.25, 0xcccccc), ...[-1, 1].map((s) => box(0.03, 0.34, 0.02, s * 0.1, 0.31, 0.125, 0x999999, -0.1))]),
  pie: merge([ball(0.12, 0, 0.0, 0.08, 1.05, 1.1, 0.62, 0xfff4dc), ball(0.05, 0.05, 0.06, 0.13), ball(0.05, -0.055, -0.01, 0.135), ball(0.04, 0.02, -0.1, 0.12, 0.8, 1.8, 0.7), ball(0.02, 0, 0.03, 0.175, 1, 1, 1, 0xd8283b)]),
  shadow: paint(new THREE.CircleGeometry(0.34, 20).rotateX(-Math.PI / 2), 0x000000),
};
const DOUBLE = new Set(['arm', 'fore', 'hand', 'thigh', 'shin', 'shoe']), CAST = new Set(['torso', 'pelvis', 'head', 'arm', 'fore', 'thigh', 'shin', 'shoe', 'hair1', 'pack']);

const pool = Array.from({ length: 24 }, () => new THREE.Matrix4()); let pi = 0;
const I = new THREE.Matrix4(), L = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), Z = new THREE.Matrix4().makeScale(0, 0, 0), C = new THREE.Color(), WHITE = new THREE.Color(1, 1, 1);
const joint = (m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = pool[pi++ % 24]; Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')); L.compose(P.set(x, y, z), Q, S); return o.multiplyMatrices(m, L); };

const INV = new THREE.Matrix4(), GRIP = new THREE.Vector3();
export class People {
  constructor(scene) {
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 });
    this.im = {}; this.list = [];
    for (const [k, g] of Object.entries(PARTS)) {
      const m = new THREE.InstancedMesh(g, k === 'shadow' ? new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.3, depthWrite: false }) : mat, MAX * (DOUBLE.has(k) ? 2 : 1));
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = CAST.has(k); m.receiveShadow = k !== 'shadow';
      for (let i = 0; i < m.count; i++) { m.setMatrixAt(i, Z); m.setColorAt(i, C.set(0xffffff)); } scene.add(m); this.im[k] = m;
    }
  }
  add(o) {
    const c = { i: this.list.length, pos: new THREE.Vector3(), yaw: 0, spd: 0, ph: Math.random() * 6, pose: 'stand', mood: 'calm', size: 1, look: 0, lookY: 0, lie: 0, throwT: 0, pie: 0, hand: new THREE.Vector3(), headP: new THREE.Vector3(), ...o };
    this.list.push(c); c.cols = {}; this.dress(c); return c;
  }
  dress(c) {
    const s = (k, col) => { c.cols[k] = new THREE.Color(col); };
    s('torso', c.shirt); s('arm', c.shirt); s('fore', c.sleeve ? c.shirt : c.skin); s('pelvis', c.pants); s('thigh', c.pants); s('shin', c.shorts ? c.skin : c.pants);
    for (const k of ['head', 'neck', 'hand']) s(k, c.skin); s('shoe', c.shoes || 0x2a2d33); s('hair' + c.hair, c.hairC); if (c.pack) s('pack', c.pack); if (c.tie) s('tie', c.tie); if (c.glasses) s('glasses', 0x22262b); if (c.tache) s('tache', c.hairC);
  }
  // Only the parts in use are written, so hidden hair styles, faces and far-away people cost nothing.
  update(dt, t, eye) {
    const all = Object.values(this.im); for (const m of all) m.n = 0; this.eye = eye;
    for (const c of this.list) this.pose(c, dt, t);
    for (const m of all) { m.count = m.n; m.visible = m.n > 0; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; }
  }
  pose(c, dt, t) {
    const im = this.im, i = c.i, far = this.eye && (c.pos.x - this.eye.x) ** 2 + (c.pos.z - this.eye.z) ** 2 > 95 * 95, set = (k, m) => { if (m === Z || far) return; const q = im[k]; q.setMatrixAt(q.n, m); q.setColorAt(q.n++, c.cols[k] || WHITE); };
    if (c.hidden) { c.headP.set(c.pos.x, c.pos.y + 1.5, c.pos.z); return; }
    c.ph += dt * (c.spd * 2.7 / c.size + (c.spd > 0.1 ? 1.5 : 0)); c.throwT = Math.max(0, c.throwT - dt * 2.6);
    c.lieA = (c.lieA || 0) + ((c.lie > 0 ? 1 : 0) - (c.lieA || 0)) * Math.min(1, dt * 9);
    const w = clamp(c.spd / 1.6, 0, 1), run = clamp((c.spd - 2.2) / 3, 0, 1), sn = Math.sin(c.ph), amp = w * (0.5 + run * 0.45);
    // joint angles: hip, knee, shoulder x / z, elbow for [left, right]
    let hip = [sn * amp, -sn * amp], knee = [Math.max(0, Math.cos(c.ph)) * w * (0.75 + run * 0.9) + 0.06, Math.max(0, -Math.cos(c.ph)) * w * (0.75 + run * 0.9) + 0.06];
    let sx = [-sn * amp * 0.9, sn * amp * 0.9], sz = [0.12, 0.12], el = [-0.2 - run * 1.25, -0.2 - run * 1.25];
    let hy = 0.9 - Math.abs(sn) * w * 0.035 * (1 + run), lean = 0.03 + run * 0.17, tw = sn * w * 0.12, hx = 0, roll = 0; const br = Math.sin(t * 1.8 + i) * 0.012;
    if (c.pose === 'sit') { hip = [-1.5, -1.5]; knee = [1.45, 1.45]; hy = 0.5; lean = 0.1 + br; sx = [-0.75, -0.8]; el = [-0.85, -0.75]; sz = [0, 0]; hx = 0.12; tw = 0; if (c.write) { sx[1] += Math.sin(t * 7 + i) * 0.05; } }
    else if (c.pose === 'write') { sx = [0, -2.05 + Math.sin(t * 6) * 0.12]; el = [-0.3, -0.45 + Math.cos(t * 7) * 0.12]; sz[1] = 0.12 + Math.sin(t * 1.3) * 0.2; hx = -0.1; }
    else if (c.pose === 'talk') { sx[1] = -0.75 + Math.sin(t * 3.1 + i) * 0.25; el[1] = -1.1 + Math.sin(t * 4.3) * 0.3; hx = Math.sin(t * 2.7 + i) * 0.06; }
    else if (c.pose === 'dance') { const b = t * 7.2 + (i % 3); hy -= 0.05 + Math.abs(Math.sin(b)) * 0.07; hip = [-0.25 - Math.sin(b) * 0.2, -0.25 + Math.sin(b) * 0.2]; knee = [0.5, 0.5]; sx = [-2.2 + Math.sin(b) * 0.7, -2.2 - Math.sin(b) * 0.7]; el = [-0.9, -0.9]; tw = Math.sin(b / 2) * 0.4; roll = Math.sin(b) * 0.09; }
    else if (c.pose === 'ride') { hip = [-0.12, 0.2]; knee = [0.22, 0.25]; sx = [-0.84, -0.84]; el = [-0.42, -0.42]; sz = [0.02, 0.02]; lean = 0.08 + clamp(c.spd / 14, 0, 1) * 0.12; tw = 0; roll = c.roll || 0; const k = clamp((c.tilt || 0) / 0.8, 0, 1.3); hip = [-0.12 - k * 0.42, 0.2 - k * 0.5]; knee = [0.22 + k * 0.45, 0.25 + k * 0.4]; hy -= k * 0.07; lean += k * 0.12; hx = k * 0.35; const q = clamp(0.08 + (c.sq || 0) * 7, 0, 0.55); hip = hip.map((v) => v - q); knee = knee.map((v) => v + q * 2); hy -= 0.82 * (1 - Math.cos(q)); lean += q * 0.35; }
    else if (c.pose === 'air') { hip = [-0.6, 0.15]; knee = [0.9, 0.5]; sx = [-0.5, -0.5]; sz = [0.9, 0.9]; }
    else if (c.pose === 'gag') { lean = 0.55 + Math.sin(t * 9) * 0.05; sx = [-1.6, -1.6]; el = [-1.9, -1.9]; hx = 0.3; }
    if (c.mood === 'laugh' && c.pose !== 'dance') { lean += 0.12 + Math.sin(t * 16 + i) * 0.03; hx -= 0.18; if (c.pose !== 'sit' && w < 0.3) { sx = [-0.5, -0.5]; el = [-1.7, -1.7]; } }
    if (c.mood === 'angry' && c.spd > 2.5) { sx[1] = -2.5 + Math.sin(t * 13) * 0.3; el[1] = -0.6; }
    if (c.holding && c.throwT <= 0) { sx[1] = -0.9; el[1] = -1.15; }
    if (c.throwT > 0) { const k = 1 - c.throwT; sx[1] = k < 0.25 ? -0.8 - k * 9 : -3 + (k - 0.25) * 3.4; el[1] = k < 0.25 ? -1.3 : -0.35; tw += k < 0.3 ? -0.4 : 0.45 * c.throwT; }
    pi = 0; const la = c.lieA;
    S.setScalar(c.size); const tilt = c.pose === 'ride' ? c.tilt || 0 : 0, rd = c.pose === 'ride', sp = rd ? c.sp || 0 : 0, rf = rd ? -0.5 + 0.42 * Math.cos(tilt) - 0.131 * Math.sin(tilt) : 0, m = joint(I, c.pos.x + Math.sin(c.yaw) * rf, c.pos.y + la * 0.12 + (rd ? 0.13 + 0.131 * Math.cos(tilt) + Math.sin(tilt) * 0.42 + (c.sy || 0) : 0), c.pos.z + Math.cos(c.yaw) * rf, -la * 1.5 - tilt + sp, c.yaw, roll); S.setScalar(1);
    if (la > 0.02) { sz = sz.map((v) => v + la * 0.9); hip = hip.map((v, j) => v - la * (j ? 0.5 : 0.15)); knee = knee.map((v, j) => v + la * (j ? 0.7 : 0.2)); hy = hy * (1 - la) + 0.9 * la; }
    if (!rd) set('shadow', joint(m, 0, 0.012 + la * 0.03, 0, la * 1.5));
    const pel = joint(m, 0, hy, 0, lean * 0.3, -tw * 0.5); set('pelvis', pel);
    for (const j of [0, 1]) { const s = j ? -1 : 1; const th = joint(pel, s * 0.083, -0.05, 0, hip[j], 0, 0); set('thigh', th); const sh = joint(th, 0, -0.42, 0, knee[j]); set('shin', sh); set('shoe', joint(sh, 0, -0.4, 0, clamp(-hip[j] - knee[j], -0.5, 0.4) * (c.pose === 'sit' ? 0.2 : 0.7))); }
    const tor = joint(pel, 0, 0.02, 0, lean, tw); set('torso', tor); set('pack', c.pack ? tor : Z); set('tie', c.tie ? tor : Z); set('neck', joint(tor, 0, 0.5, 0));
    const hd = joint(tor, 0, 0.665, 0.012, hx - lean * 0.8 + (c.lookY || 0) + br, clamp(c.look, -1.2, 1.2) - tw * 0.6); set('head', hd);
    for (const k of ['calm', 'angry', 'laugh']) set(k, k === c.mood && c.pie <= 0 ? hd : Z); set('hair' + c.hair, hd); set('glasses', c.glasses ? hd : Z); set('tache', c.tache ? hd : Z); set('pie', c.pie > 0 ? hd : Z); c.headP.setFromMatrixPosition(hd);
    // Riding: bend each arm so the hand lands exactly on its handlebar grip.
    if (c.pose === 'ride' && c.grips) { INV.copy(tor).invert(); for (const j of c.throwT > 0 ? [0] : [0, 1]) { const s = j ? -1 : 1, d = GRIP.copy(c.grips[j]).applyMatrix4(INV); d.x -= s * 0.197; d.y -= 0.415; const A = 0.27, B = 0.29, D = clamp(d.length(), 0.2, A + B - 0.004), e = Math.acos(clamp((D * D - A * A - B * B) / (2 * A * B), -1, 1)), vy = -(A + B * Math.cos(e)), vz = B * Math.sin(e), rz = Math.asin(clamp(d.x / -vy, -0.9, 0.9)); el[j] = -e; sz[j] = s * rz; sx[j] = Math.atan2(d.z, d.y) - Math.atan2(vz, vy * Math.cos(rz)); } }
    for (const j of [0, 1]) { const s = j ? -1 : 1; const a = joint(tor, s * 0.197, 0.415, 0, sx[j], 0, s * sz[j]); set('arm', a); const f = joint(a, 0, -0.27, 0, el[j]); set('fore', f); const h = joint(f, 0, -0.24, 0); set('hand', h); if (j) c.hand.set(0, -0.07, 0.04).applyMatrix4(h); }
  }
}
