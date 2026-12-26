import * as THREE from 'three';
import { put, paint, merge } from './lib.js';
import { G, raycast, rnd, pick } from './state.js';
import { fx } from './audio.js';

const sph = (r, x, y, z, sx, sy, sz, c, d = 14) => paint(put(new THREE.SphereGeometry(r, d, 10), x, y, z, 0, 0, 0, sx, sy, sz), c), cyl = (a, b, h, x, y, z, rx, rz, c, n = 14) => paint(put(new THREE.CylinderGeometry(a, b, h, n), x, y, z, rx, 0, rz), c);
function crumple() { const g = new THREE.IcosahedronGeometry(0.06, 1), p = g.attributes.position, m = {}; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(3)).join(), s = m[k] ||= rnd(0.75, 1.15); p.setXYZ(i, p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s); } g.computeVertexNormals(); return paint(g, 0xf6f5ef); }
function football() { const g = paint(new THREE.IcosahedronGeometry(0.13, 4), 0xffffff), p = g.attributes.position, c = g.attributes.color, v = new THREE.Vector3(), f = (1 + 5 ** 0.5) / 2, dirs = []; for (const a of [-1, 1]) for (const b of [-f, f]) dirs.push([0, a, b], [a, b, 0], [b, 0, a]); const D = dirs.map((d) => new THREE.Vector3(...d).normalize()); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); if (D.some((d) => d.dot(v) > 0.93)) c.setXYZ(i, 0.02, 0.02, 0.025); } return g; }
export const ITEMS = [
  { id: 'paper', n: 'Paper ball', pts: 40, r: 0.06, bounce: 0.35, geo: crumple() },
  { id: 'egg', n: 'Egg', pts: 70, r: 0.05, splat: 0xffd23f, geo: sph(0.045, 0, 0, 0, 1, 1.3, 1, 0xf3dcc0) },
  { id: 'pie', n: 'Cream pie', pts: 120, r: 0.12, splat: 0xfff1d2, geo: merge([cyl(0.13, 0.1, 0.05, 0, 0, 0, 0, 0, 0xc98a3f, 20), sph(0.12, 0, 0.025, 0, 1, 0.42, 1, 0xfff6e2), ...[0, 1, 2, 3, 4, 5].map((i) => sph(0.035, Math.cos(i * 1.047) * 0.08, 0.055, Math.sin(i * 1.047) * 0.08, 1, 1, 1, 0xffffff, 8)), sph(0.025, 0, 0.09, 0, 1, 1, 1, 0xd8283b)]) },
  { id: 'banana', n: 'Banana', pts: 80, r: 0.05, geo: merge([0, 1, 2, 3, 4, 5, 6].map((i) => { const a = -1 + i / 3; return sph(0.03 - Math.abs(i - 3) * 0.0035, Math.sin(a) * 0.11, 0.11 - Math.cos(a) * 0.11, 0, 1.35, 1, 1, i === 0 || i === 6 ? 0x5a3c14 : 0xffd42e, 10); })) },
  { id: 'chicken', n: 'Chicken', pts: 90, r: 0.09, bounce: 0.6, geo: merge([sph(0.075, 0, 0, 0, 1, 1.35, 0.95, 0xffcf33), cyl(0.03, 0.045, 0.14, 0, 0.13, 0.01, 0, 0, 0xffcf33), sph(0.043, 0, 0.21, 0.015, 1, 1, 1.1, 0xffcf33), paint(put(new THREE.ConeGeometry(0.018, 0.05, 8), 0, 0.2, 0.075, 1.57), 0xff7a1f), ...[-0.02, 0, 0.02].map((z) => sph(0.017, 0, 0.255, z, 0.6, 1.2, 1, 0xe0302e, 8)), ...[-1, 1].map((s) => sph(0.007, s * 0.032, 0.22, 0.045, 1, 1, 1, 0x111111, 6)), ...[-1, 1].map((s) => cyl(0.008, 0.008, 0.12, s * 0.03, -0.14, 0, 0, 0, 0xff7a1f, 6)), ...[-1, 1].map((s) => sph(0.045, s * 0.072, 0.01, -0.01, 0.35, 1.3, 1, 0xf0b81f, 8))]) },
  { id: 'roll', n: 'Toilet roll', pts: 60, r: 0.07, bounce: 0.3, geo: merge([cyl(0.075, 0.075, 0.11, 0, 0, 0, 0, 0, 0xffffff, 22), cyl(0.026, 0.026, 0.113, 0, 0, 0, 0, 0, 0x8c6a48, 14), paint(put(new THREE.BoxGeometry(0.002, 0.108, 0.1), 0.074, 0, -0.045), 0xf2f2f2)]) },
  { id: 'stink', n: 'Stink bomb', pts: 100, r: 0.06, geo: merge([sph(0.055, 0, 0, 0, 1, 1, 1, 0x57a639), cyl(0.02, 0.024, 0.05, 0, 0.065, 0, 0, 0, 0x9bd17a), cyl(0.024, 0.024, 0.02, 0, 0.1, 0, 0, 0, 0x8a5a34)]) },
  { id: 'ball', n: 'Football', pts: 90, r: 0.13, bounce: 0.68, geo: football() },
];
const CAP = 20, o = new THREE.Object3D(), Z = new THREE.Matrix4().makeScale(0, 0, 0), C = new THREE.Color();

export class Items {
  constructor(scene, world, on) {
    this.world = world; this.on = on; this.list = []; const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
    const inst = (g, m, n) => { const q = new THREE.InstancedMesh(g, m, n); q.frustumCulled = false; for (let i = 0; i < n; i++) q.setMatrixAt(i, Z); scene.add(q); return q; };
    this.im = ITEMS.map((t) => { const m = inst(t.geo, mat, CAP + 1); m.castShadow = true; return m; });
    // splats that stick to walls and floors
    const blob = new THREE.Shape(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.2832, r = 0.5 * (0.72 + 0.2 * Math.sin(a * 5) + 0.12 * Math.sin(a * 9 + 1)); i ? blob.lineTo(Math.cos(a) * r, Math.sin(a) * r) : blob.moveTo(r, 0); }
    this.dec = inst(new THREE.ShapeGeometry(blob), new THREE.MeshStandardMaterial({ roughness: 0.3, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 }), 60); this.di = 0;
    for (let i = 0; i < 60; i++) this.dec.setColorAt(i, C.set(0xffffff));
    // small flying bits, and big soft puffs for the stink cloud
    this.bits = inst(new THREE.TetrahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 0.6 }), 260); this.puffs = inst(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ color: 0x9fd14a, transparent: true, opacity: 0.2, depthWrite: false, roughness: 1 }), 90);
    this.P = { bits: { m: this.bits, a: [], n: 260 }, puffs: { m: this.puffs, a: [], n: 90 } }; for (let i = 0; i < 260; i++) this.bits.setColorAt(i, C.set(0xffffff));
  }
  burst(p, color, n, v = 2.5, size = 0.025, g = 9, life = 0.8) { for (let i = 0; i < n; i++) this.part('bits', p, [rnd(-v, v), rnd(0, v * 1.2), rnd(-v, v)], rnd(0.5, 1.3) * size, life * rnd(0.6, 1.3), g, color); }
  part(k, p, v, s, life, g, color) { const q = this.P[k]; if (q.a.length >= q.n) q.a.shift(); q.a.push({ x: p.x, y: p.y, z: p.z, v, s, life, t: 0, g, color, r: rnd(0, 6) }); }
  splat(p, n, color, size) { o.position.set(p.x + n[0] * 0.012, p.y + n[1] * 0.012, p.z + n[2] * 0.012); o.rotation.set(0, 0, 0); o.lookAt(o.position.x + n[0], o.position.y + n[1], o.position.z + n[2] + 1e-5); o.rotateZ(rnd(0, 6)); o.scale.setScalar(size); o.updateMatrix(); this.dec.setMatrixAt(this.di, o.matrix); this.dec.setColorAt(this.di, C.set(color)); this.di = (this.di + 1) % 60; this.dec.instanceMatrix.needsUpdate = this.dec.instanceColor.needsUpdate = true; }
  throwAt(kind, from, to, speed, owner) {
    const g = 9.8, dx = to.x - from.x, dz = to.z - from.z, d = Math.hypot(dx, dz) || 0.01, dy = to.y - from.y, v2 = speed * speed, k = v2 * v2 - g * (g * d * d + 2 * dy * v2), th = k >= 0 ? Math.atan2(v2 - Math.sqrt(k), g * d) : 0.75, c = Math.cos(th) * speed;
    this.launch(kind, from, new THREE.Vector3(dx / d * c, Math.sin(th) * speed, dz / d * c), owner);
  }
  launch(kind, from, vel, owner) { const same = this.list.filter((q) => q.k === kind); if (same.length >= CAP) this.list.splice(this.list.indexOf(same[0]), 1); this.list.push({ k: kind, p: new THREE.Vector3().copy(from), v: vel, t: 0, rot: rnd(0, 6), owner, live: true }); fx('throw', from); }
  clear() { this.list = []; G.stinks = []; G.hazards = []; }
  update(dt, hold) {
    const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n;
    for (let i = this.list.length - 1; i >= 0; i--) { const q = this.list[i]; q.t += dt; let dead = q.t > (q.rest ? 25 : 12); for (let s = 0; s < n && !dead && !q.rest; s++) dead = this.step(q, h); if (dead) this.list.splice(i, 1); }
    ITEMS.forEach((t, k) => { let j = 0; const m = this.im[k]; for (const q of this.list) if (q.k === k) { o.position.copy(q.p); q.rest ? o.rotation.set(k === 5 ? 1.57 : 0, q.rot, k === 4 ? 1.5 : 0) : o.rotation.set(q.t * 9, q.rot, q.t * 5); o.scale.setScalar(1.25); o.updateMatrix(); m.setMatrixAt(j++, o.matrix); } if (hold && hold.k === k) { o.position.copy(hold.p); o.rotation.set(0, hold.yaw, 0); o.scale.setScalar(1.1); o.updateMatrix(); m.setMatrixAt(j++, o.matrix); } m.count = j; m.visible = j > 0; m.instanceMatrix.needsUpdate = true; });
    for (const s of G.stinks) { s.t -= dt; if (Math.random() < dt * 11) this.part('puffs', { x: s.x + rnd(-1.6, 1.6), y: s.y + 0.2, z: s.z + rnd(-1.6, 1.6) }, [rnd(-0.3, 0.3), rnd(0.2, 0.6), rnd(-0.3, 0.3)], rnd(0.4, 0.8), 3.2, 0, 0); } G.stinks = G.stinks.filter((s) => s.t > 0);
    for (const q of Object.values(this.P)) { const puff = q.m === this.puffs; q.a = q.a.filter((b) => (b.t += dt) < b.life); let j = 0; for (const b of q.a) { b.v[1] -= b.g * dt; b.x += b.v[0] * dt; b.y += b.v[1] * dt; b.z += b.v[2] * dt; if (b.y < 0.03) { b.y = 0.03; b.v = [0, 0, 0]; } const k = b.t / b.life; o.position.set(b.x, b.y, b.z); o.rotation.set(b.r + b.t * 5, b.r, b.t * 4); o.scale.setScalar(b.s * (puff ? Math.sin(Math.min(1, k * 1.05) * 3.14) * 1.2 : 1 - k * k)); o.updateMatrix(); q.m.setMatrixAt(j, o.matrix); if (!puff) q.m.setColorAt(j, C.set(b.color)); j++; } q.m.count = j; q.m.visible = j > 0; q.m.instanceMatrix.needsUpdate = true; if (!puff) q.m.instanceColor.needsUpdate = true; }
  }
  step(q, h) {
    const T = ITEMS[q.k], p = q.p, v = q.v; v.y -= 9.8 * h; const dx = v.x * h, dy = v.y * h, dz = v.z * h;
    if (T.id === 'roll' && Math.random() < h * 40) this.part('bits', p, [rnd(-0.3, 0.3), 0.2, rnd(-0.3, 0.3)], 0.06, 4, 1.4, 0xffffff);
    if (q.live) for (const c of G.npcs.concat(G.player ? [G.player] : [])) {
      if (c === q.owner || c.hidden) continue; const ht = (c.lie > 0 ? 0.5 : c.pose === 'sit' ? 1.3 : 1.75) * c.size, r = 0.27 + T.r; if (p.y < c.pos.y - 0.1 || p.y > c.pos.y + ht + T.r) continue;
      if ((p.x - c.pos.x) ** 2 + (p.z - c.pos.z) ** 2 < r * r) { const head = p.y > c.pos.y + ht - 0.42 * c.size; q.live = false; this.on('hit', { c, item: T, head, p, owner: q.owner }); if (T.id === 'stink') { this.gas(p); return true; } if (T.splat) { this.burst(p, T.splat, 16); fx('splat', p); return true; } fx(T.id === 'chicken' ? 'squeak' : 'tap', p); v.set(-v.x * 0.25, 1.5, -v.z * 0.25); return false; }
    }
    if (T.id === 'ball' || T.id === 'paper') for (const k of this.world.hoops) if (v.y < 0 && p.y > k.y && p.y + dy <= k.y && Math.hypot(p.x - k.x, p.z - k.z) < 0.27 && q.owner === G.player) this.on('basket', { p });
    const r = raycast(p.x, p.y, p.z, dx, dy, dz);
    if (!r && p.y + dy > T.r + 0.04) { p.x += dx; p.y += dy; p.z += dz; return false; }
    const nm = r ? [r.nx, r.ny, r.nz] : [0, 1, 0], t = r ? Math.max(0, r.t - 0.02) : 1; if (r) { p.x += dx * t; p.y += dy * t; p.z += dz * t; } else p.y = T.r + 0.045;
    const sp = v.length();
    if (r?.c.pane && sp > 7 && ['ball', 'egg', 'chicken'].includes(T.id)) { this.world.breakPane(r.c.pane); this.burst(p, 0xcdeef7, 40, 3, 0.05, 9, 1.4); fx('glass', p, 1, 25); this.on('window', { p, owner: q.owner }); return T.splat ? true : (v.multiplyScalar(0.6), false); }
    if (r?.c.car) this.on('car', { car: r.c.car, item: T, p, owner: q.owner });
    if (T.id === 'stink') { this.gas(p); this.on('stink', { p, owner: q.owner }); return true; }
    if (T.splat) { this.splat({ x: p.x, y: r ? p.y : 0.05, z: p.z }, nm, T.splat, T.id === 'pie' ? 0.75 : 0.4); if (T.id === 'egg') this.splat({ x: p.x, y: r ? p.y : 0.052, z: p.z }, nm, 0xffffff, 0.5); this.burst(p, T.splat, 12); fx('splat', p); if (q.live) this.on('miss', { p, item: T, owner: q.owner }); return true; }
    if (T.id === 'banana' && nm[1] > 0.5) { q.rest = true; p.y += 0.02; G.hazards.push({ q, x: p.x, z: p.z, y: p.y }); q.t = 0; fx('tap', p, 0.5); return false; }
    const e = T.bounce || 0.2, d = v.x * nm[0] + v.y * nm[1] + v.z * nm[2]; v.x -= (1 + e) * d * nm[0]; v.y -= (1 + e) * d * nm[1]; v.z -= (1 + e) * d * nm[2]; v.x *= 0.8; v.z *= 0.8;
    p.x += nm[0] * 0.01; p.y += nm[1] * 0.01; p.z += nm[2] * 0.01;
    if (q.live && sp > 3) { this.on('miss', { p, item: T, owner: q.owner }); } if (nm[1] > 0.5) q.live = false; if (sp > 1.4) fx(T.id === 'chicken' ? 'squeak' : T.id === 'ball' ? 'bounce' : 'tap', p, Math.min(1, sp / 9)); else if (nm[1] > 0.5) { q.rest = true; q.t = 0; }
    return false;
  }
  gas(p) { G.stinks.push({ x: p.x, y: p.y, z: p.z, t: 9 }); fx('gas', p); }
}
export function thumbs() { // little pictures of the real models for the hotbar
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(96, 96); const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(30, 1, 0.01, 5); s.add(new THREE.HemisphereLight(0xffffff, 0x998877, 2.4)); const l = new THREE.DirectionalLight(0xffffff, 2.6); l.position.set(1, 2, 2); s.add(l);
  const out = ITEMS.map((t) => { t.geo.computeBoundingSphere(); const b = t.geo.boundingSphere, m = new THREE.Mesh(t.geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })); m.rotation.y = 0.6; s.add(m); c.position.set(0, b.center.y + b.radius * 2.2, b.radius * 4); c.lookAt(0, b.center.y, 0); r.render(s, c); const u = r.domElement.toDataURL(); s.remove(m); return u; }); r.dispose(); r.forceContextLoss(); return out;
}
