import * as THREE from 'three';
import { put, paint, merge } from './lib.js';
import { G } from './state.js';
import { fx } from './audio.js';

const cyl = (a, b, h, x, y, z, rx, rz, c, n = 16) => paint(put(new THREE.CylinderGeometry(a, b, h, n), x, y, z, rx, 0, rz), c), box = (w, h, d, x, y, z, c, rx = 0) => paint(put(new THREE.BoxGeometry(w, h, d), x, y, z, rx), c);
function side(pts, w, bevel) { const s = new THREE.Shape(); pts.forEach((p, i) => (i ? s.lineTo(...p) : s.moveTo(...p))); const g = new THREE.ExtrudeGeometry(s, { depth: w - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3 }); put(g, 0, 0, -w / 2 + bevel); return put(g, 0, 0, 0, 0, -Math.PI / 2); }
const body = merge([paint(side([[-2.05, 0.32], [2.02, 0.32], [2.08, 0.6], [1.95, 0.82], [0.95, 0.95], [-1.75, 0.98], [-2.08, 0.9]], 1.76, 0.07), 0xffffff), paint(side([[-1.35, 1.4], [0.02, 1.42], [0.05, 1.47], [-1.3, 1.46]], 1.36, 0.05), 0xffffff), ...[-1, 1].map((s) => box(0.16, 0.1, 0.12, s * 0.95, 1.02, 0.62, 0xffffff))]);
const glass = paint(side([[-1.82, 0.96], [0.92, 0.94], [0.08, 1.42], [-1.36, 1.41]], 1.5, 0.06), 0x18242c);
const rest = merge([...[[-1.28], [1.28]].flatMap(([z]) => [-1, 1].flatMap((s) => [cyl(0.33, 0.33, 0.22, s * 0.8, 0.33, z, 0, Math.PI / 2, 0x17181a, 22), cyl(0.2, 0.2, 0.235, s * 0.8, 0.33, z, 0, Math.PI / 2, 0xb8bec4, 12), cyl(0.07, 0.07, 0.245, s * 0.8, 0.33, z, 0, Math.PI / 2, 0x555b60, 8)])), box(1.78, 0.16, 0.12, 0, 0.42, 2.08, 0x22262a), box(1.78, 0.16, 0.12, 0, 0.42, -2.1, 0x22262a), box(0.5, 0.12, 0.03, 0, 0.6, -2.18, 0xf2f2f2), box(0.5, 0.12, 0.03, 0, 0.5, 2.16, 0xf2f2f2)]);
const lights = merge([...[-1, 1].map((s) => box(0.36, 0.13, 0.08, s * 0.62, 0.7, 2.06, 0xfff6d8)), ...[-1, 1].map((s) => box(0.32, 0.13, 0.06, s * 0.66, 0.78, -2.12, 0xd81e1e))]);

export class Vehicles {
  constructor(scene, world) {
    const R = world.road, park = [], c = [0x2f6fb0, 0xe8e6df, 0x3c4249, 0x4b8f5d, 0xe0a83a, 0x8d9298, 0x7a3040];
    [[0, 0], [2, 1], [3, 2], [6, 3], [8, 4]].forEach(([i, k]) => park.push([19.5 + i * 3, 20.6, 0, c[k]])); [[1, 5], [4, 1], [5, 6], [9, 2]].forEach(([i, k]) => park.push([19.5 + i * 3, 35.4, Math.PI, c[k]])); park.push([19.5 + 5 * 3, 20.6, Math.PI, 0xd0202a, 'principal']);
    this.cars = park.map(([x, z, yaw, color, id]) => { const q = { x, z, yaw, color, id }; G.colliders.push({ x0: x - 0.88, x1: x + 0.88, y0: 0, y1: 1.44, z0: z - 2.1, z1: z + 2.1, car: q, thin: true }); return q; });
    this.boss = this.cars.find((q) => q.id);
    const a = R.RX - 2, n = R.RN + 2, s = R.RS - 2; this.route = [[-a, n], [a, n], [a, s], [-a, s]]; this.len = [2 * a, s - n, 2 * a, s - n]; const L = 4 * a + 2 * (s - n);
    this.moving = [0, 1, 2, 3].map((i) => { const q = { d: L * i / 4, v: 9, color: c[i], col: { x0: 0, x1: 0, y0: 0, y1: 1.44, z0: 0, z1: 0, thin: true, moving: true } }; q.col.car = q; G.colliders.push(q.col); this.cars.push(q); return q; }); this.L = L;
    const mats = [new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.06, metalness: 0.4 }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, emissive: 0x332a18 })];
    this.im = [body, glass, rest, lights].map((g, i) => { const m = new THREE.InstancedMesh(g, mats[i], this.cars.length); m.castShadow = i < 3; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; }); this.cars.forEach((q, i) => this.im[0].setColorAt(i, new THREE.Color(q.color))); this.o = new THREE.Object3D(); this.cars.forEach((q, i) => this.place(q, i)); this.update(0);
    // e-scooters
    const deck = merge([box(0.17, 0.045, 0.62, 0, 0.14, -0.02, 0x23272c), box(0.13, 0.006, 0.5, 0, 0.166, -0.02, 0x3d444b), box(0.12, 0.02, 0.22, 0, 0.215, -0.47, 0x23272c, 0.2), box(0.05, 0.02, 0.03, 0, 0.22, -0.6, 0xe0201c), cyl(0.028, 0.032, 0.3, 0, 0.22, 0.36, -0.7, 0, 0x23272c)]), wheel = merge([cyl(0.105, 0.105, 0.045, 0, 0, 0, 0, Math.PI / 2, 0x141516, 24), cyl(0.06, 0.06, 0.05, 0, 0, 0, 0, Math.PI / 2, 0xf2b530, 12)]);
    const bar = merge([cyl(0.02, 0.024, 0.98, 0, 0.62, -0.09, -0.18, 0, 0x2b3036), cyl(0.014, 0.014, 0.5, 0, 1.11, -0.18, 0, Math.PI / 2, 0x2b3036), ...[-1, 1].map((s) => cyl(0.02, 0.02, 0.12, s * 0.2, 1.11, -0.18, 0, Math.PI / 2, 0x0f1012)), box(0.07, 0.02, 0.05, 0, 1.13, -0.17, 0x54d0ff), box(0.05, 0.06, 0.04, 0, 0.95, -0.1, 0xfff3cf), ...[-1, 1].map((s) => box(0.012, 0.16, 0.05, s * 0.034, 0.05, 0, 0xf2b530))]);
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.2 }), me = (g) => { const q = new THREE.Mesh(g, m); q.castShadow = true; return q; };
    this.scooters = [[-1.5, 17.5, 0.6], [44, 14, 2], [-12, 66, 1.5]].map(([x, z, yaw]) => { const g = new THREE.Group(), front = new THREE.Group(), w1 = me(wheel), w2 = me(wheel); front.add(me(bar), w1); front.position.set(0, 0.105, 0.52); w2.position.set(0, 0.105, -0.47); g.add(me(deck), front, w2); scene.add(g); return { x, y: 0, z, yaw, v: 0, steer: 0, roll: 0, g, front, w1, w2, hx: x, hz: z, hy: yaw }; }); this.scooters.forEach((q) => this.drawScooter(q, 0));
  }
  place(q, i) { const o = this.o; o.position.set(q.x || 0, 0.02, q.z || 0); o.rotation.y = q.yaw || 0; o.updateMatrix(); for (const m of this.im) m.setMatrixAt(i, o.matrix); }
  update(dt) {
    const P = G.player; for (const q of this.moving) {
      let k = q.d, i = 0; while (k > this.len[i]) { k -= this.len[i]; i = (i + 1) % 4; } const a = this.route[i], b = this.route[(i + 1) % 4], t = k / this.len[i]; q.x = a[0] + (b[0] - a[0]) * t; q.z = a[1] + (b[1] - a[1]) * t; const want = Math.atan2(b[0] - a[0], b[1] - a[1]); q.yaw ??= want; q.yaw += Math.atan2(Math.sin(want - q.yaw), Math.cos(want - q.yaw)) * Math.min(1, dt * 5);
      const fx1 = Math.sin(want), fz = Math.cos(want); let go = 9; const ahead = (x, z, r) => { const dx = x - q.x, dz = z - q.z, f = dx * fx1 + dz * fz, s = Math.abs(dx * fz - dz * fx1); return f > 0 && f < r && s < 1.7; }; if (P && ahead(P.pos.x, P.pos.z, 11)) { go = 0; if (!q.hk) { q.hk = 3; fx('honk', q); } } for (const o of this.moving) if (o !== q && ahead(o.x, o.z, 12)) go = Math.min(go, o.v * 0.8); q.hk = Math.max(0, (q.hk || 0) - dt); const near = Math.min(k, this.len[i] - k); if (near < 8) go = Math.min(go, 5);
      q.v += (go - q.v) * Math.min(1, dt * 4); q.d = (q.d + q.v * dt) % this.L; const c = q.col, ex = Math.abs(fx1) > 0.5 ? 2.1 : 0.88, ez = Math.abs(fx1) > 0.5 ? 0.88 : 2.1; c.x0 = q.x - ex; c.x1 = q.x + ex; c.z0 = q.z - ez; c.z1 = q.z + ez; this.place(q, this.cars.indexOf(q));
    }
    for (const m of this.im) m.instanceMatrix.needsUpdate = true;
  }
  drawScooter(q, dt) { q.g.position.set(q.x, q.y, q.z); q.g.rotation.set(0, q.yaw, q.roll, 'YXZ'); q.front.rotation.y = q.steer; q.w1.rotation.x += q.v * dt / 0.105; q.w2.rotation.x = q.w1.rotation.x; }
}
