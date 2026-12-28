import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { Batch, tex, speckle, put, paint, merge } from './lib.js';
import { G, rnd, pick } from './state.js';

// Everything is in metres. +x east, +z south. The school sits around the origin.
export const H = 3.4;
const col = (x0, x1, y0, y1, z0, z1, o) => { const c = { x0, x1, y0, y1, z0, z1, ...o }; G.colliders.push(c); return c; };

function materials() {
  const std = (t, o) => new THREE.MeshStandardMaterial({ ...t, vertexColors: true, roughness: 0.85, ...o });
  const brick = tex(512, 2, (c, h, s) => {
    c.fillStyle = '#b9ab9b'; c.fillRect(0, 0, s, s); h.fillStyle = '#404040'; h.fillRect(0, 0, s, s);
    const rows = 26, bh = s / rows, bw = s / 8;
    for (let r = 0; r < rows; r++) for (let i = -1; i < 9; i++) {
      const x = i * bw + (r % 2) * bw / 2, l = 34 + ((i * 7 + r * 13 + 80) % 8) * 2.1;
      c.fillStyle = `hsl(${12 + (r * i + 40) % 6},${42 + (r % 3) * 5}%,${l}%)`; c.fillRect(x + 2, r * bh + 2, bw - 4, bh - 4);
      h.fillStyle = '#c0c0c0'; h.fillRect(x + 2, r * bh + 2, bw - 4, bh - 4);
    }
    speckle(c, s, 5000, ['#000', '#fff'], 0.4, 1.2, 0.09); speckle(h, s, 5000, ['#000', '#fff'], 0.5, 1.5, 0.12);
  }, 0.9);
  const plaster = tex(256, 2, (c, h, s) => { c.fillStyle = '#fff'; c.fillRect(0, 0, s, s); speckle(c, s, 2500, ['#d8d8d8', '#fff'], 0.5, 1.5, 0.25); speckle(h, s, 4000, ['#666', '#aaa'], 0.5, 1.6, 0.3); }, 0.25);
  const lino = tex(512, 2, (c, h, s) => {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#d9d2c0' : '#c6c3b4'; c.fillRect(i * s / 4, j * s / 4, s / 4, s / 4); }
    speckle(c, s, 5000, ['#8a8576', '#fff', '#5f7f86'], 0.4, 1.4, 0.28);
    c.strokeStyle = '#8f8a7c'; h.strokeStyle = '#404040'; c.lineWidth = 1.5; h.lineWidth = 2;
    for (let i = 0; i <= 4; i++) for (const k of [c, h]) { k.beginPath(); k.moveTo(i * s / 4, 0); k.lineTo(i * s / 4, s); k.moveTo(0, i * s / 4); k.lineTo(s, i * s / 4); k.stroke(); }
  }, 0.4);
  const planks = tex(512, 2, (c, h, s) => {
    for (let r = 0; r < 16; r++) { const y = r * s / 16; let x = -((r * 97) % 200); while (x < s) { const w = 150 + (r * 53 + x + 400) % 90; c.fillStyle = `hsl(31,48%,${55 + ((r * 31 + (x | 0) + 900) % 7) * 1.6}%)`; c.fillRect(x, y, w, s / 16); c.fillStyle = 'rgba(70,35,10,.45)'; c.fillRect(x, y, 1.5, s / 16); h.fillStyle = '#303030'; h.fillRect(x, y, 2, s / 16); x += w; } c.fillStyle = 'rgba(70,35,10,.4)'; c.fillRect(0, y, s, 1.5); h.fillStyle = '#303030'; h.fillRect(0, y, s, 2); }
    c.globalAlpha = 0.07; for (let i = 0; i < 700; i++) { c.fillStyle = i % 2 ? '#3a1c06' : '#fff'; c.fillRect(Math.random() * s, Math.random() * s, 60 + Math.random() * 90, 1); } c.globalAlpha = 1;
  }, 0.35);
  const wood = tex(256, 1, (c, h, s) => { c.fillStyle = '#fff'; c.fillRect(0, 0, s, s); c.globalAlpha = 0.16; for (let i = 0; i < 260; i++) { c.fillStyle = i % 3 ? '#7a4a20' : '#fff'; c.fillRect(Math.random() * s, Math.random() * s, 40 + Math.random() * 160, 1.2); } }, 0);
  const grass = tex(512, 5, (c, h, s) => { c.fillStyle = '#5f8a3a'; c.fillRect(0, 0, s, s); speckle(c, s, 30000, ['#3f6b27', '#7ca548', '#54802f', '#93b455', '#48702c'], 0.5, 1.8, 0.45); speckle(h, s, 24000, ['#222', '#ddd'], 0.6, 1.7, 0.35); }, 0.8);
  const asphalt = tex(512, 4, (c, h, s) => { c.fillStyle = '#5a5c60'; c.fillRect(0, 0, s, s); speckle(c, s, 26000, ['#33353a', '#8a8c90', '#6b6d72'], 0.4, 1.5, 0.4); speckle(h, s, 26000, ['#333', '#ddd'], 0.4, 1.4, 0.4); }, 0.7);
  const pave = tex(512, 2.4, (c, h, s) => {
    c.fillStyle = '#8f8a80'; c.fillRect(0, 0, s, s); h.fillStyle = '#404040'; h.fillRect(0, 0, s, s);
    for (let r = 0; r < 8; r++) for (let i = -1; i < 5; i++) { const x = i * 128 + (r % 2) * 64; c.fillStyle = `hsl(36,9%,${67 + ((r * 5 + i * 11 + 50) % 6) * 1.7}%)`; c.fillRect(x + 2, r * 64 + 2, 124, 60); h.fillStyle = '#b8b8b8'; h.fillRect(x + 2, r * 64 + 2, 124, 60); }
    speckle(c, s, 8000, ['#555', '#fff'], 0.4, 1.3, 0.15);
  }, 0.7);
  const roof = tex(256, 3, (c, h, s) => { c.fillStyle = '#fff'; c.fillRect(0, 0, s, s); for (let r = 0; r < 8; r++) for (let i = 0; i < 8; i++) { c.fillStyle = `hsl(0,0%,${78 + (r * 7 + i * 5) % 9 * 2}%)`; c.fillRect(i * 32 + (r % 2) * 16, r * 32, 31, 30); h.fillStyle = '#aaa'; h.fillRect(i * 32 + (r % 2) * 16, r * 32, 30, 28); } }, 1);
  const ceil = tex(256, 1.2, (c, h, s) => { c.fillStyle = '#f4f3ee'; c.fillRect(0, 0, s, s); speckle(c, s, 900, ['#b5b2a8'], 0.4, 1.1, 0.6); c.strokeStyle = '#c9c7bf'; c.lineWidth = 6; c.strokeRect(0, 0, s, s); }, 0);
  return {
    brick: std(brick), paint: std(plaster, { roughness: 0.7 }), lino: std(lino, { roughness: 0.35 }), planks: std(planks, { roughness: 0.3 }), wood: std(wood, { roughness: 0.55 }),
    grass: std(grass, { roughness: 1 }), asphalt: std(asphalt, { roughness: 0.95 }), pave: std(pave), roof: std(roof), ceil: std(ceil),
    plain: std({}, { roughness: 0.6 }), metal: std({}, { roughness: 0.35, metalness: 0.55 }), line: std({}, { roughness: 0.9 }),
    lamp: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4dd, emissiveIntensity: 1.6 }),
  };
}

// Drawn sign / board / poster on a plane.
function sign(scene, w, h, x, y, z, ry, draw, px = 128) {
  const c = document.createElement('canvas'); c.width = w * px; c.height = h * px; draw(c.getContext('2d'), c.width, c.height);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }));
  m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; scene.add(m); return m;
}

export const ROOMS = [
  { id: 'maths', name: 'Maths', x: -36, z: -12, text: ['2 + 2 = 5 ?', 'x = where is x?', 'SHOW YOUR WORK'] },
  { id: 'science', name: 'Science', x: -24, z: -12, text: ['H2O = wet', 'Frogs: why?', 'do NOT lick it'] },
  { id: 'music', name: 'Music', x: 0, z: -12, text: ['do re mi fa', 'NO recorders', 'quiet please!'] },
  { id: 'history', name: 'History', x: -36, z: 2, text: ['1492: boats', '1493: more boats', 'Quiz on Friday'] },
  { id: 'art', name: 'Art', x: -24, z: 2, text: ['Today: draw a', 'NORMAL horse', '(not a cursed one)'] },
];
export const PLACES = [['Toilets', -6, -7], ['Gym', 24, -12], ['Cafeteria', 12, 7], ['Principal', 30, 7], ['Pitch', -28, -30], ['Car park', 33, 27], ['Playground', -34, 28], ['Park', 0, 82]];
export const inSchool = (x, z) => x > -36 && x < 36 && z < 12 && (z > -12 || (x > 12 && z > -22));

export function buildWorld(scene, quality) {
  const M = materials(), B = new Batch(M), panes = [], seats = [], W = { seats, panes, spots: {}, boards: {} };
  const cream = 0xf2ead6, teal = 0x4b93a0, trim = 0x2f5560;

  /* ---- walls ---- */
  // axis 'x' runs along x at z = c. ext: 0 inside wall, +1 / -1 = which side is outdoors.
  function wall(axis, c, a0, a1, h, ops = [], ext = 0) {
    const seg = (mat, a, b, y0, y1, off, t, color, ao) => axis === 'x' ? B.box(mat, (a + b) / 2, y0, c + off, b - a, y1 - y0, t, color, { ao }) : B.box(mat, c + off, y0, (a + b) / 2, t, y1 - y0, b - a, color, { ao });
    const solid = (a, b, y0, y1, o) => axis === 'x' ? col(a, b, y0, y1, c - 0.13, c + 0.13, o) : col(c - 0.13, c + 0.13, y0, y1, a, b, o);
    const piece = (a, b, y0, y1) => {
      if (b - a < 0.01 || y1 - y0 < 0.01) return;
      const inner = ext ? -ext * 0.06 : 0, t = ext ? 0.13 : 0.24;
      if (y0 < 1.1) { const m = Math.min(1.1, y1); seg('paint', a, b, y0, m, inner, t, teal, [0.68, 0.95]); if (y0 === 0) seg('plain', a, b, 0, 0.12, inner - (ext ? ext * 0.015 : 0), t + 0.03, trim); }
      if (y1 > 1.1) { const m = Math.max(1.1, y0), top = Math.min(y1, h); seg('paint', a, b, m, top, inner, t, cream, [1, 0.8]); }
      if (ext) seg('brick', a, b, y0, y1 + (y1 >= h ? 0.75 : 0), ext * 0.08, 0.16);
      solid(a, b, y0, y1 >= h ? h + 0.3 : y1);
    };
    let at = a0;
    for (const o of ops.sort((p, q) => p.c - q.c)) {
      const l = o.c - o.w / 2, r = o.c + o.w / 2, y0 = o.y0 || 0, y1 = o.y1 || 2.35;
      piece(at, l, 0, h); piece(l, r, 0, y0); piece(l, r, y1, h); at = r;
      const f = o.glass ? 0xf4f4f0 : 0x7a4a28, t = 0.34;
      seg('plain', l - 0.03, l + 0.05, y0, y1, 0, t, f); seg('plain', r - 0.05, r + 0.03, y0, y1, 0, t, f); seg('plain', l, r, y1 - 0.06, y1 + 0.03, 0, t, f);
      if (o.glass) {
        seg('plain', l, r, y0 - 0.05, y0 + 0.04, 0, 0.46, f); seg('plain', o.c - 0.03, o.c + 0.03, y0, y1, 0, 0.1, f);
        const pane = { x: axis === 'x' ? o.c : c, z: axis === 'x' ? c : o.c, y: (y0 + y1) / 2, w: o.w, h: y1 - y0, ry: axis === 'x' ? 0 : Math.PI / 2 };
        pane.col = axis === 'x' ? col(l, r, y0, y1, c - 0.03, c + 0.03, { glass: true }) : col(c - 0.03, c + 0.03, y0, y1, l, r, { glass: true });
        pane.col.pane = pane; panes.push(pane);
      } else if (o.leaf) { // open door resting against the wall
        const s = o.leaf; axis === 'x' ? B.box('wood', r + o.w / 2, 0, c + s * 0.2, o.w - 0.1, 2.25, 0.05, 0xc98a4e) : B.box('wood', c + s * 0.2, 0, r + o.w / 2, 0.05, 2.25, o.w - 0.1, 0xc98a4e);
      }
    }
    piece(at, a1, 0, h);
  }
  const win = (c, w = 2.4) => ({ c, w, y0: 1.1, y1: 2.8, glass: true }), door = (c, w = 1.4, leaf = 0) => ({ c, w, leaf });
  const row = (a, b, n) => Array.from({ length: n }, (_, i) => win(a + (b - a) * (i + 0.5) / n));

  // outer shell
  wall('x', -12, -36, 12, H, [...row(-36, -24, 3), ...row(-24, -12, 3), { c: -9, w: 1.4, y0: 2, y1: 2.8, glass: true }, { c: -3, w: 1.4, y0: 2, y1: 2.8, glass: true }, ...row(0, 12, 3)], -1);
  wall('z', -36, -12, 12, H, [door(0, 2.2)], -1);
  wall('x', 12, -36, 36, H, [...row(-36, -24, 3), ...row(-24, -12, 3), win(-10.6, 1.6), door(-6, 3.4), win(-1.4, 1.6), ...row(0, 18, 5), door(20.5, 1.8), ...row(25, 35, 3)], 1);
  wall('z', 36, -2, 12, H, [door(0, 2.2), win(5.5), win(9)], 1);
  const gh = 6.6;
  wall('z', 12, -22, -12, gh, [], -1); wall('z', 36, -22, -2, gh, [door(-6, 1.8), win(-11, 3), win(-15, 3), win(-19, 3)], 1);
  wall('x', -22, 12, 36, gh, [win(16, 3), win(21, 3), win(27, 3), win(32, 3)], -1);
  // inside walls
  wall('x', -2, -36, 12, H, [door(-25.4), door(-13.4), door(-6), door(10.6)]);
  wall('x', -2, 12, 36, gh, [door(24, 2.4)]); wall('z', 12, -12, -2, gh);
  B.box('brick', 24, H + 0.3, -1.85, 24, gh - H + 0.4, 0.16); B.box('brick', 11.85, H + 0.3, -7, 0.16, gh - H + 0.4, 10);
  wall('x', 2, -36, -12, H, [door(-25.4), door(-13.4)]); wall('x', 2, 0, 36, H, [door(4, 2.2), door(18, 2.2), door(26)]);
  for (const x of [-24, -12, 0]) { wall('z', x, -12, -2, H); wall('z', x, 2, 12, H); }
  wall('z', 24, 2, 12, H);

  /* ---- floors, ceilings, roof ---- */
  const floor = (mat, x0, x1, z0, z1, c = 0xffffff) => B.box(mat, (x0 + x1) / 2, -0.1, (z0 + z1) / 2, x1 - x0, 0.14, z1 - z0, c);
  floor('lino', -36, 36, -2, 2); floor('lino', -12, 0, 2, 12); floor('planks', -36, -12, -12, -2); floor('planks', -36, -12, 2, 12); floor('planks', 0, 12, -12, -2);
  floor('lino', -12, 0, -12, -2, 0xbfe0e6); floor('planks', 12, 36, -22, -2, 0xffe2b0); floor('lino', 0, 24, 2, 12, 0xffe6c0); floor('planks', 24, 36, 2, 12, 0xb88a70);
  const roofs = [[-36, 36, -2, 12, H], [-36, 12, -12, -2, H], [12, 36, -22, -2, gh]];
  for (const [x0, x1, z0, z1, h] of roofs) {
    B.box('ceil', (x0 + x1) / 2, h, (z0 + z1) / 2, x1 - x0, 0.1, z1 - z0); B.box('asphalt', (x0 + x1) / 2, h + 0.1, (z0 + z1) / 2, x1 - x0, 0.2, z1 - z0, 0xb9bcc2);
    col(x0, x1, h, h + 0.3, z0, z1);
  }
  const lamp = (x, y, z, w, d) => { B.box('lamp', x, y - 0.05, z, w, 0.06, d); B.box('plain', x, y - 0.03, z, w + 0.1, 0.05, d + 0.1, 0xdddddd); };
  for (let x = -33; x < 36; x += 6) lamp(x, H, 0, 1.8, 0.35);
  for (const r of ROOMS) for (const i of [3, 9]) for (const j of [3, 7]) lamp(r.x + i, H, r.z + j, 1.8, 0.4);
  for (let x = 3; x < 24; x += 6) for (const z of [4.5, 9.5]) lamp(x, H, z, 1.8, 0.4);
  lamp(-6, H, 7, 1.8, 0.4); lamp(-6, H, -7, 1.8, 0.4); lamp(30, H, 7, 1.8, 0.4);
  for (let x = 16; x < 36; x += 8) for (const z of [-17, -7]) lamp(x, gh, z, 2.4, 0.6);
  // rooftop bits and the fire stairs up to it
  for (const [x, z] of [[-28, -6], [-10, 6], [8, 8]]) { B.box('metal', x, H + 0.3, z, 2.2, 1.1, 1.6, 0xb6bcc2); col(x - 1.1, x + 1.1, H + 0.3, H + 1.4, z - 0.8, z + 0.8); }
  for (let i = 0; i < 22; i++) { const y = (i + 1) * 0.17, x = -37.1, z = 10.5 - i * 0.32; B.box('metal', x, y - 0.06, z, 1.6, 0.06, 0.34, 0x9aa3ab); col(x - 0.8, x + 0.8, Math.max(0, y - 0.2), y, z - 0.17, z + 0.17, { thin: true }); if (i % 3 === 0) B.box('metal', -37.88, y, z, 0.05, 1, 0.05, 0xf2b530); }
  B.box('metal', -37.1, 3.64, 2.7, 1.6, 0.08, 1.4, 0x9aa3ab); col(-37.9, -36, 3.4, 3.72, 2, 3.5, { thin: true });
  B.box('metal', -37.88, 2.87, 7, 0.06, 0.06, 7.9, 0xf2b530, { rx: 0.488 }); B.box('metal', -37.88, 0, 2.2, 0.1, 3.6, 0.1, 0x9aa3ab);

  /* ---- furniture ---- */
  const desk = (x, z, c = 0xe0b070) => {
    B.box('wood', x, 0.7, z, 0.62, 0.05, 1.1, c); for (const i of [-1, 1]) for (const j of [-1, 1]) B.box('metal', x + i * 0.26, 0, z + j * 0.49, 0.04, 0.7, 0.04, 0x555b63);
    B.box('plain', x + 0.02, 0.54, z, 0.5, 0.03, 0.95, 0x777d85); if (Math.random() < 0.6) B.box('plain', x + 0.05, 0.75, z + 0.2, 0.22, 0.03, 0.3, pick([0xd8453b, 0x3b7dd8, 0xf2c33b, 0x4aa564]), { ry: rnd(-0.4, 0.4) });
    col(x - 0.31, x + 0.31, 0.5, 0.75, z - 0.55, z + 0.55, { thin: true });
  };
  const chair = (x, z, ry, c) => { // ry: direction the sitter faces
    const s = Math.sin(ry), k = Math.cos(ry), at = (f, l) => [x + s * f + k * l, z + k * f - s * l];
    B.box('plain', x, 0.43, z, 0.42, 0.04, 0.42, c, { ry }); const [bx, bz] = at(-0.21, 0); B.box('plain', bx, 0.62, bz, 0.4, 0.3, 0.04, c, { ry });
    for (const f of [-0.18, 0.18]) for (const l of [-0.18, 0.18]) { const [a, b] = at(f, l); B.box('metal', a, 0, b, 0.03, f < 0 ? 0.65 : 0.43, 0.03, 0x555b63); }
  };
  const chalk = '"Schoolbell","Comic Sans MS",cursive';
  for (const r of ROOMS) {
    const cz = r.z + 5; r.cx = r.x + 6; r.cz = cz; r.seats = [];
    [4, 5.9, 7.8, 9.7].forEach((dx, i) => [1.4, 3.8, 6.2, 8.6].forEach((dz) => { desk(r.x + dx, r.z + dz); chair(r.x + dx + 0.62, r.z + dz, -Math.PI / 2, [0x2f74b5, 0xc7503c, 0x3d8f6a, 0xd99a2b][i]); const s = { x: r.x + dx + 0.62, z: r.z + dz, yaw: -Math.PI / 2, room: r }; r.seats.push(s); seats.push(s); }));
    B.box('wood', r.x + 2.1, 0.74, r.z + 8.1, 0.9, 0.06, 1.8, 0x9b6238); B.box('wood', r.x + 2.45, 0, r.z + 8.1, 0.06, 0.74, 1.7, 0x8a5530); col(r.x + 1.65, r.x + 2.55, 0, 0.8, r.z + 7.2, r.z + 9);
    B.box('plain', r.x + 2.1, 0.8, r.z + 7.7, 0.3, 0.12, 0.22, 0xd8453b); B.box('plain', r.x + 2, 0.8, r.z + 8.5, 0.05, 0.34, 0.5, 0x222831, { ry: 0.2 });
    const bd = sign(scene, 5.4, 1.5, r.x + 0.17, 1.95, cz, Math.PI / 2, (c, w, h) => {
      c.fillStyle = '#1f5a49'; c.fillRect(0, 0, w, h); c.globalAlpha = 0.07; c.fillStyle = '#fff'; for (let i = 0; i < 26; i++) c.fillRect(Math.random() * w, Math.random() * h, 150, 24); c.globalAlpha = 1;
      c.fillStyle = '#f5f8f0'; c.font = `46px ${chalk}`; c.fillText(r.name, 30, 56); c.font = `40px ${chalk}`; r.text.forEach((t, i) => c.fillText(t, 250, 62 + i * 52)); c.strokeStyle = '#f5e27a'; c.lineWidth = 3; c.beginPath(); c.moveTo(30, 68); c.lineTo(160, 68); c.stroke();
    });
    W.boards[r.id] = bd; for (const [y, h] of [[1.14, 0.06], [2.7, 0.06]]) B.box('wood', r.x + 0.17, y, cz, 0.1, h, 5.5, 0x8a5530); B.box('wood', r.x + 0.24, 1.14, cz, 0.16, 0.03, 5.2, 0x8a5530);
    // back wall: shelves with books, a plant
    const bz = r.z < 0 ? r.z + 1.2 : r.z + 8.8;
    for (let y = 0; y < 4; y++) { B.box('wood', r.x + 11.72, 0.05 + y * 0.45, bz, 0.35, 0.04, 1.8, 0xb27a45); let z = bz - 0.85; while (z < bz + 0.8) { const w = rnd(0.04, 0.09); B.box('plain', r.x + 11.7, 0.09 + y * 0.45, z, 0.22, rnd(0.24, 0.36), w, pick([0xc9483d, 0x2e6fa7, 0xe0a83a, 0x4b8f5d, 0x7a4d8f, 0xe8e0cf])); z += w + (Math.random() < 0.12 ? 0.15 : 0.005); } }
    col(r.x + 11.5, r.x + 11.9, 0, 1.7, bz - 0.9, bz + 0.9);
    const pz = r.z < 0 ? 1 : -1; sign(scene, 1.1, 1.5, r.x + 7, 1.95, r.z < 0 ? r.z + 9.87 : r.z + 0.13, r.z < 0 ? Math.PI : 0, (c, w, h) => { c.fillStyle = pick(['#ffc42e', '#ff6b81', '#5bc0de', '#8fd16a']); c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.beginPath(); c.arc(w / 2, h * 0.42, w * 0.3, 0, 7); c.fill(); c.fillStyle = '#23303a'; c.textAlign = 'center'; c.font = '700 30px "Lilita One",Impact'; c.fillText(pick(['READ!', 'BE NICE', 'NO GUM', 'THINK']), w / 2, h * 0.45); c.font = '18px sans-serif'; c.fillText('School rules', w / 2, h * 0.85); });
  }
  if (true) { // science bottles, music piano, art easels
    for (let i = 0; i < 6; i++) { const x = -21.9, z = -4.6 + i * 0.22; B.add('plain', put(new THREE.CylinderGeometry(0.03, 0.08, 0.2, 10), x, 0.9, z), [0x55d0a0, 0xe85d75, 0x5aa9e6, 0xf4d35e, 0xb06ee0, 0xff9f43][i]); }
    B.box('plain', 1.2, 0, -11, 1.5, 1.2, 0.7, 0x17181b); B.box('plain', 1.2, 0.72, -10.55, 1.4, 0.06, 0.25, 0xf7f5ee); col(0.4, 2, 0, 1.2, -11.4, -10.4);
    for (const z of [3.2, 5.4]) { B.box('wood', -22.6, 0, z, 0.06, 1.7, 0.06, 0xa87444, { rz: 0.12 }); }
  }
  // corridor lockers (hide in them), benches, notice boards
  const locker = (x, z, side) => {
    const c = [0x3f86c6, 0xe2a32e, 0xc9523f][(Math.abs(x * 2) | 0) % 3];
    B.box('metal', x, 0.04, z, 0.48, 1.86, 0.42, c); B.box('metal', x, 0.08, z + side * 0.215, 0.43, 1.78, 0.012, new THREE.Color(c).multiplyScalar(0.86).getHex());
    for (let i = 0; i < 4; i++) B.box('plain', x, 1.5 + i * 0.06, z + side * 0.224, 0.24, 0.018, 0.006, 0x1c2730); B.box('metal', x + 0.15, 0.95, z + side * 0.23, 0.03, 0.12, 0.03, 0xe8e8e8);
  };
  const lockers = (x0, n, z, side) => { for (let i = 0; i < n; i++) locker(x0 + i * 0.5, z, side); col(x0 - 0.25, x0 + n * 0.5 - 0.25, 0, 1.9, z - 0.22, z + 0.22); G.uses.push({ id: 'locker', x: x0 + n * 0.25 - 0.25, y: 0, z: z + side * 0.6, r: n * 0.25 + 0.5, face: side > 0 ? 0 : Math.PI, wall: z }); };
  lockers(-35, 15, -1.64, 1); lockers(-23, 15, -1.64, 1); lockers(1, 15, -1.64, 1); lockers(-35, 15, 1.64, -1); lockers(-23, 15, 1.64, -1); lockers(7, 16, 1.64, -1);
  const bench = (x, z, ry = 0) => { B.box('wood', x, 0.42, z, ry ? 0.42 : 1.8, 0.06, ry ? 1.8 : 0.42, 0xb0733c); for (const s of [-0.7, 0.7]) B.box('metal', x + (ry ? 0 : s), 0, z + (ry ? s : 0), ry ? 0.36 : 0.06, 0.42, ry ? 0.06 : 0.36, 0x3b4148); col(x - (ry ? 0.21 : 0.9), x + (ry ? 0.21 : 0.9), 0, 0.48, z - (ry ? 0.9 : 0.21), z + (ry ? 0.9 : 0.21), { thin: true }); };
  bench(-11.4, 6, 1); bench(-0.6, 6, 1);
  sign(scene, 2.4, 1.2, -11.86, 1.9, 9, Math.PI / 2, (c, w, h) => { c.fillStyle = '#b98652'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { c.save(); c.translate(25 + (i % 5) * 58, 18 + (i / 5 | 0) * 70); c.rotate(rnd(-0.1, 0.1)); c.fillStyle = pick(['#fff', '#ffe58a', '#bfe6ff', '#ffc3cf']); c.fillRect(0, 0, 44, 54); c.fillStyle = '#555'; for (let j = 0; j < 4; j++) c.fillRect(6, 10 + j * 10, 30, 2); c.restore(); } });
  // room names over the doors
  const plate = (t, x, z, ry) => sign(scene, 1.5, 0.34, x, 2.6, z, ry, (c, w, h) => { c.fillStyle = '#21414b'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '30px "Lilita One",Impact'; c.fillText(t, w / 2, h / 2 + 2); });
  for (const [t, x, n] of [['Maths', -25.4, 1], ['Science', -13.4, 1], ['Toilets', -6, 1], ['Music', 10.6, 1], ['Gym', 24, 1], ['History', -25.4, 0], ['Art', -13.4, 0], ['Cafeteria', 4, 0], ['Cafeteria', 18, 0], ['Principal', 26, 0]]) plate(t, x, n ? -1.86 : 1.86, n ? 0 : Math.PI);
  // toilets
  for (let i = 0; i < 4; i++) { const x = -10.8 + i * 1.5; B.box('plain', x - 0.75, 0.15, -11, 0.05, 1.9, 1.9, 0xe28c3c); col(x - 0.78, x - 0.72, 0, 2, -12, -10.05); B.add('plain', put(new THREE.CylinderGeometry(0.2, 0.15, 0.4, 14), x, 0.24, -11.2), 0xffffff); B.add('plain', put(new THREE.TorusGeometry(0.17, 0.045, 8, 18), x, 0.45, -11.2, Math.PI / 2), 0xf4f4f4); B.box('plain', x, 0.4, -11.65, 0.42, 0.45, 0.2, 0xffffff); }
  B.box('plain', -5.55, 0.15, -11, 0.05, 1.9, 1.9, 0xe28c3c); col(-5.58, -5.52, 0, 2, -12, -10.05);
  for (let i = 0; i < 3; i++) { const z = -9.5 + i * 1.6; B.box('plain', -0.45, 0.75, z, 0.6, 0.16, 0.7, 0xffffff); B.box('metal', -0.3, 0.9, z, 0.05, 0.22, 0.05, 0xd0d4d8); B.box('metal', -0.4, 1.1, z, 0.22, 0.04, 0.04, 0xd0d4d8); B.box('metal', -0.135, 1.3, z, 0.02, 0.9, 0.8, 0xdfeaf0); col(-0.78, -0.12, 0, 0.92, z - 0.35, z + 0.35); }
  // cafeteria
  W.cafe = [];
  for (const x of [4, 9, 14]) for (const z of [5.4, 9.2]) {
    B.box('plain', x, 0.72, z, 3, 0.05, 0.9, 0xf0ede4); for (const s of [-1.2, 1.2]) B.box('metal', x + s, 0, z, 0.08, 0.72, 0.6, 0x6b727a); col(x - 1.5, x + 1.5, 0.45, 0.77, z - 0.45, z + 0.45, { thin: true });
    for (const s of [-1, 1]) { B.box('plain', x, 0.42, z + s * 0.85, 3, 0.05, 0.34, 0xe2792f); for (const q of [-1.2, 1.2]) B.box('metal', x + q, 0, z + s * 0.85, 0.05, 0.42, 0.25, 0x6b727a); for (const q of [-1, 0, 1]) W.cafe.push({ x: x + q, z: z + s * 0.85, yaw: s > 0 ? Math.PI : 0 }); }
    for (const q of [-0.9, 0.2, 1]) { B.box('plain', x + q, 0.77, z + rnd(-0.2, 0.2), 0.4, 0.02, 0.28, 0x5c8fb8); B.add('plain', put(new THREE.SphereGeometry(0.05, 8, 6), x + q, 0.83, z), pick([0xd8453b, 0xe8b23a, 0x76b34a])); }
  }
  B.box('metal', 21, 0, 8, 0.9, 1, 6, 0xc7ccd1); B.box('plain', 21, 1, 8, 1, 0.05, 6.1, 0xf4f1e8); col(20.5, 21.5, 0, 1.05, 5, 11); for (let i = 0; i < 5; i++) B.box('plain', 21, 1.05, 6 + i, 0.55, 0.08, 0.7, [0xe8a23a, 0xc9523f, 0x7eb04a, 0xf0dfa8, 0x8a5a34][i]);
  // principal
  B.box('wood', 31, 0, 8, 1, 0.78, 2.4, 0x6d3d20); col(30.5, 31.5, 0, 0.8, 6.8, 9.2); B.box('plain', 31, 0.8, 8.6, 0.06, 0.4, 0.6, 0x1c2126); chair(32.2, 8, -Math.PI / 2, 0x7a2430); chair(28.8, 7.2, Math.PI / 2, 0x7a2430); chair(28.8, 8.8, Math.PI / 2, 0x7a2430);
  B.box('metal', 31.1, 0.8, 7.2, 0.24, 0.05, 0.24, 0x2b2f35); B.add('metal', put(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 6), 31.1, 1, 7.2), 0x9aa0a8); B.add('plain', put(new THREE.SphereGeometry(0.045, 10, 8), 31.1, 1.2, 7.2), 0xe8453c);
  sign(scene, 1.6, 1.1, 35.86, 2, 7.2, -Math.PI / 2, (c, w, h) => { c.fillStyle = '#c9a13b'; c.fillRect(0, 0, w, h); c.fillStyle = '#efe6cf'; c.fillRect(12, 12, w - 24, h - 24); c.fillStyle = '#4a3527'; c.textAlign = 'center'; c.font = '26px "Lilita One",Impact'; c.fillText('BEST PRINCIPAL', w / 2, 60); c.font = '18px sans-serif'; c.fillText('(voted by himself)', w / 2, 92); });
  // gym
  const line = (x, z, w, d, c = 0xffffff, y = 0.045) => B.box('line', x, y, z, w, 0.006, d, c);
  const court = (x0, x1, z0, z1, y, c) => { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; line(cx, z0, x1 - x0, 0.08, c, y); line(cx, z1, x1 - x0, 0.08, c, y); line(x0, cz, 0.08, z1 - z0, c, y); line(x1, cz, 0.08, z1 - z0, c, y); line(cx, cz, 0.08, z1 - z0, c, y); B.add('line', put(new THREE.RingGeometry(1.7, 1.78, 40), cx, y + 0.006, cz, -Math.PI / 2), c); };
  court(14, 34, -20, -4, 0.042, 0xffffff);
  W.hoops = [];
  const hoop = (x, z, s) => {
    B.box('plain', x, 2.75, z, 0.06, 1.05, 1.7, 0xffffff); B.box('plain', x + s * 0.035, 2.9, z, 0.01, 0.45, 0.6, 0xe8453c); B.box('plain', x + s * 0.042, 2.95, z, 0.01, 0.35, 0.5, 0xffffff);
    B.add('metal', put(new THREE.TorusGeometry(0.28, 0.02, 8, 24), x + s * 0.36, 3.05, z, Math.PI / 2), 0xf0622d); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; B.add('plain', put(new THREE.CylinderGeometry(0.006, 0.006, 0.42, 4), x + s * 0.36 + Math.cos(a) * 0.23, 2.84, z + Math.sin(a) * 0.23, Math.sin(a) * -0.2, 0, Math.cos(a) * 0.2), 0xffffff); }
    col(x - 0.05, x + 0.05, 2.75, 3.8, z - 0.85, z + 0.85); W.hoops.push({ x: x + s * 0.36, y: 3.05, z });
  };
  hoop(12.5, -12, 1); hoop(35.4, -12, -1);
  B.box('plain', 14.2, 0, -20.8, 2.6, 0.3, 1.5, 0x2f74b5); col(12.9, 15.5, 0, 0.3, -21.55, -20.05, { thin: true });

  /* ---- grounds ---- */
  const g = new THREE.PlaneGeometry(700, 700, 1, 1).rotateX(-Math.PI / 2); { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i), p.getZ(i)); } B.add('grass', g);
  const hard = []; const flat = (mat, x0, x1, z0, z1, y, c) => { B.box(mat, (x0 + x1) / 2, y - 0.05, (z0 + z1) / 2, x1 - x0, 0.05, z1 - z0, c); hard.push([x0, x1, z0, z1]); };
  flat('pave', -39, 39, 12, 16, 0.03); flat('pave', -9, -3, 16, 50, 0.035); flat('pave', -39.5, -36, -14, 16, 0.03); flat('pave', 36, 39, -24, 16, 0.03); flat('pave', -58, -39.5, -2, 2, 0.03); flat('pave', -39.5, 39, -26, -22, 0.028); flat('pave', -39.5, 12, -15, -12, 0.03); flat('pave', 8, 12, -22, -15, 0.03);
  flat('asphalt', 16, 54, 18, 38, 0.03); flat('asphalt', 32, 39, 38, 50, 0.032); flat('asphalt', 40, 56, -22, -2, 0.03, 0x9fc3d6); court(41, 55, -21, -3, 0.034, 0xffffff); hoop(40.4, -12, 1); hoop(55.6, -12, -1); for (const x of [40.2, 55.8]) { B.box('metal', x, 0, -12, 0.12, 3.2, 0.12, 0x6b727a); col(x - 0.06, x + 0.06, 0, 3.2, -12.06, -11.94, { thin: true }); }
  hard.push([-52, -4, -45, -27]); court(-51, -5, -44, -28, 0.02, 0xffffff);
  for (const [x, s] of [[-51, -1], [-5, 1]]) { for (const z of [-38.5, -33.5]) { B.box('plain', x, 0, z, 0.1, 2.2, 0.1, 0xffffff); col(x - 0.05, x + 0.05, 0, 2.2, z - 0.05, z + 0.05, { thin: true }); } B.box('plain', x, 2.15, -36, 0.1, 0.1, 5.1, 0xffffff); for (let i = 0; i <= 20; i++) B.box('plain', x + s * 1, 0, -38.5 + i * 0.25, 0.012, 2.1, 0.012, 0xffffff); for (let i = 0; i <= 8; i++) B.box('plain', x + s * 1, i * 0.26, -36, 0.012, 0.012, 5, 0xffffff); }
  // roads: a loop around the school
  const RX = 70, RN = -58, RS = 56, w = 4;
  for (const z of [RN, RS]) { flat('pave', -RX - 7, RX + 7, z - 6.5, z + 6.5, 0.02); } for (const x of [-RX, RX]) flat('pave', x - 6.5, x + 6.5, RN, RS, 0.021);
  for (const z of [RN, RS]) flat('asphalt', -RX - w, RX + w, z - w, z + w, 0.05); for (const x of [-RX, RX]) flat('asphalt', x - w, x + w, RN, RS, 0.051);
  for (let i = -66; i < 66; i += 4) for (const z of [RN, RS]) line(i, z, 2, 0.12, 0xf2f2ea, 0.055); for (let i = RN + 6; i < RS - 4; i += 4) for (const x of [-RX, RX]) line(x, i, 0.12, 2, 0xf2f2ea, 0.055);
  for (let i = -3; i <= 3; i++) line(-6 + i * 0.9, RS, 0.5, 7.4, 0xffffff, 0.056);
  for (let i = 0; i < 12; i++) for (const z of [20.6, 35.4]) line(18 + i * 3, z, 0.1, 4.8, 0xffffff, 0.035);
  // fence with two gates
  const fence = (x0, z0, x1, z1) => {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 2.5), hz = z0 === z1;
    for (let i = 0; i <= n; i++) B.box('metal', x0 + (x1 - x0) * i / n, 0, z0 + (z1 - z0) * i / n, 0.09, 1.7, 0.09, 0x2e5d4c);
    for (const y of [0.25, 1.5]) B.box('metal', (x0 + x1) / 2, y, (z0 + z1) / 2, hz ? L : 0.05, 0.05, hz ? 0.05 : L, 0x2e5d4c);
    for (let i = 0; i < L / 0.25; i++) B.box('metal', x0 + (x1 - x0) * i * 0.25 / L, 0.1, z0 + (z1 - z0) * i * 0.25 / L, 0.025, 1.5, 0.025, 0x3b7360);
    col(Math.min(x0, x1) - 0.05, Math.max(x0, x1) + 0.05, 0, 1.7, Math.min(z0, z1) - 0.05, Math.max(z0, z1) + 0.05, { thin: true });
  };
  fence(-60, 47, -10, 47); fence(-2, 47, 31, 47); fence(40, 47, 60, 47); fence(-60, -49, 60, -49); fence(-60, -49, -60, -3); fence(-60, 3, -60, 47); fence(60, -49, 60, 47);
  for (const x of [-10.3, -1.7]) { B.box('brick', x, 0, 47, 0.7, 2.6, 0.7); B.box('pave', x, 2.6, 47, 0.9, 0.12, 0.9); col(x - 0.35, x + 0.35, 0, 2.7, 46.65, 47.35); }
  const banner = (c, w, h) => { c.fillStyle = '#21414b'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffc42e'; c.lineWidth = 8; c.strokeRect(8, 8, w - 16, h - 16); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${h * 0.55}px "Lilita One",Impact`; c.fillText('GRIMSHAW SCHOOL', w / 2, h / 2 + 4); };
  B.box('metal', -6, 2.72, 47, 8.7, 0.95, 0.1, 0x21414b); sign(scene, 8.4, 0.85, -6, 3.2, 47.07, 0, banner, 96); sign(scene, 8.4, 0.85, -6, 3.2, 46.93, Math.PI, banner, 96);
  B.box('plain', -6, 2.95, 13.1, 6, 0.22, 2.3, 0x21414b); for (const x of [-8.7, -3.3]) { B.box('plain', x, 0, 14, 0.18, 2.95, 0.18, 0xf4f1e8); col(x - 0.1, x + 0.1, 0, 3, 13.9, 14.1, { thin: true }); } sign(scene, 5.6, 0.7, -6, 3.62, 12.2, 0, banner, 96);
  // playground
  const px = -34, pz = 28; flat('pave', px - 8, px + 8, pz - 7, pz + 7, 0.026, 0xe8a87a);
  for (const x of [px - 5, px - 1]) for (const z of [pz - 1.2, pz + 1.2]) B.add('metal', put(new THREE.CylinderGeometry(0.05, 0.05, 2.7, 8), x, 1.25, z, z > pz ? -0.42 : 0.42), 0xe8453c);
  B.box('metal', px - 3, 2.42, pz, 4.3, 0.1, 0.1, 0xe8453c); for (const x of [px - 4, px - 2]) { for (const s of [-0.22, 0.22]) B.box('metal', x + s, 0.5, pz, 0.015, 1.92, 0.015, 0x444444); B.box('plain', x, 0.46, pz, 0.5, 0.05, 0.22, 0x23272c); }
  B.box('wood', px + 4, 1.6, pz - 2, 1.4, 0.1, 1.4, 0xb0733c); col(px + 3.3, px + 4.7, 1.55, 1.7, pz - 2.7, pz - 1.3, { thin: true }); for (const x of [px + 3.4, px + 4.6]) for (const z of [pz - 2.6, pz - 1.4]) B.box('metal', x, 0, z, 0.09, 2.6, 0.09, 0x3b7dd8);
  B.box('plain', px + 4, 0.83, pz + 0.45, 0.8, 0.05, 4, 0xffc42e, { rx: 0.41 }); for (let i = 0; i < 9; i++) { const y = (i + 1) * 0.18; B.box('wood', px + 4, y - 0.05, pz - 4.7 + i * 0.24, 1, 0.05, 0.24, 0xb0733c); col(px + 3.5, px + 4.5, y - 0.18, y, pz - 4.82 + i * 0.24, pz - 4.58 + i * 0.24, { thin: true }); }
  for (const [x, z] of [[-14, 20], [-20, 20], [-14, 30], [-20, 40], [3, 22], [3, 32], [10, 22], [-45, 14], [-10, 78], [10, 78], [-10, 90]]) bench(x, z);
  for (const [x, z] of [[-11, 18], [5, 18], [-11, 44], [38.4, 10], [-41, 5], [6, 76]]) { B.add('metal', put(new THREE.CylinderGeometry(0.28, 0.24, 0.85, 14), x, 0.43, z), 0x3b7360); col(x - 0.25, x + 0.25, 0, 0.86, z - 0.25, z + 0.25); }
  // pond park and kiosk south of the road
  W.pond = { x: 18, z: 88, r: 9 }; const water = new THREE.Mesh(new THREE.CircleGeometry(9, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2f6f86, roughness: 0.06, metalness: 0.2 })); water.position.set(18, 0.05, 88); water.receiveShadow = true; scene.add(water);
  for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; B.add('plain', put(new THREE.IcosahedronGeometry(0.5, 0), 18 + Math.cos(a) * 9.1, 0, 88 + Math.sin(a) * 9.1, i, i * 2, 0, rnd(0.7, 1.3), 0.6, 1), pick([0x9a978f, 0x86837c, 0xaaa79d])); }
  flat('pave', -9, -3, 62, 98, 0.024); B.box('plain', -16, 0, 70, 4, 2.7, 3, 0xe8453c); B.box('plain', -16, 2.7, 70, 4.8, 0.2, 3.8, 0xffffff); col(-18, -14, 0, 2.9, 68.5, 71.5); sign(scene, 3.4, 0.8, -16, 2.2, 71.52, 0, (c, w, h) => { c.fillStyle = '#ffc42e'; c.fillRect(0, 0, w, h); c.fillStyle = '#2b1b12'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '58px "Lilita One",Impact'; c.fillText('SNACKS', w / 2, h / 2 + 4); }); B.box('plain', -16, 0.9, 71.51, 3, 0.9, 0.05, 0x263238); B.box('wood', -16, 0.84, 71.65, 3.3, 0.06, 0.4, 0xb0733c);
  sign(scene, 1.5, 0.45, -36, 2.75, 67.9, Math.PI, (c, w, h) => { c.fillStyle = '#ffc42e'; c.fillRect(0, 0, w, h); c.fillStyle = '#2b1b12'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '40px "Lilita One",Impact'; c.fillText('HOME', w / 2, h / 2 + 3); });
  flat('pave', -37.2, -32.6, 62, 67.8, 0.026); flat('pave', -18, -3, 71.4, 74, 0.023);
  for (let i = 0; i < 7; i++) { B.add('metal', put(new THREE.CylinderGeometry(0.035, 0.035, 0.13, 12), -17 + i * 0.13, 1.89, 71.5), 0x2fc27a); }
  // striped speed bumps on the road and the school path
  G.bumps = [...[42, 36.5, 31, 25.5].map((z) => ({ x: -6, z, w: 6, along: true })), { x: -24, z: 56, w: 8 }, { x: 10, z: 56, w: 8 }];
  for (const b of G.bumps) for (let i = 0; i < b.w * 2; i++) { const d = -b.w / 2 + 0.25 + i * 0.5, g = new THREE.CylinderGeometry(0.42, 0.42, 0.5, 20); B.add('plain', b.along ? put(g, b.x + d, 0.02, b.z, 0, 0, Math.PI / 2, 0.055 / 0.42, 1, 1) : put(g, b.x, 0.02, b.z + d, Math.PI / 2, 0, 0, 1, 1, 0.055 / 0.42), i % 2 ? 0x2a2d31 : 0xf2b51d); }
  // houses
  const house = (x, z, ry, c) => {
    const gw = ry % Math.PI ? 8 : 10, gd = ry % Math.PI ? 10 : 8, s = Math.sin(ry), k = Math.cos(ry), P = (a, b) => [x + k * a + s * b, z - s * a + k * b];
    B.box('paint', x, 0, z, 10, 5.4, 8, c, { ry, ao: [0.8, 1] }); B.box('pave', x, 0, z, 10.1, 0.5, 8.1, 0xaaaaaa, { ry }); col(x - gw / 2, x + gw / 2, 0, 5.4, z - gd / 2, z + gd / 2); hard.push([x - gw / 2 - 1, x + gw / 2 + 1, z - gd / 2 - 1, z + gd / 2 + 1]);
    const sh = new THREE.Shape([[-5.1, 0], [5.1, 0], [0, 3.1]].map((q) => new THREE.Vector2(...q))), gb = new THREE.ExtrudeGeometry(sh, { depth: 7.9, bevelEnabled: false }); put(gb, 0, 5.4, -3.95); put(gb, x, 0, z, 0, ry); B.add('paint', gb, c);
    const rc = pick([0xa14b38, 0x5b5f69, 0x8a4a2f, 0x465062]); for (const q of [-1, 1]) { const [rx, rz] = P(q * 2.75, 0), rg = new THREE.BoxGeometry(6.4, 0.18, 9); put(rg, 0, 0, 0, 0, 0, -q * 0.545); put(rg, rx, 6.95, rz, 0, ry); B.add('roof', rg, rc); }
    const wn = (a, y) => { const [wx, wz] = P(a, 4.02); B.box('plain', wx, y - 0.08, wz, 1.5, 1.46, 0.08, 0xffffff, { ry }); const [vx, vz] = P(a, 4.06); B.box('metal', vx, y, vz, 1.3, 1.3, 0.05, 0x4a6a80, { ry }); B.box('plain', vx, y, vz, 0.06, 1.3, 0.09, 0xffffff, { ry }); };
    wn(-3, 1.1); wn(3, 1.1); wn(-3, 3.6); wn(0, 3.6); wn(3, 3.6); const [dx, dz] = P(0, 4.04); B.box('wood', dx, 0, dz, 1.1, 2.2, 0.1, pick([0x9b3b3b, 0x2e5d7a, 0x3d6b45]), { ry }); const [px2, pz2] = P(0, 5); B.box('pave', px2, 0, pz2, 1.8, 0.16, 1.8, 0xffffff, { ry }); const [hx, hz] = P(2.6, -1.5); B.box('brick', hx, 6, hz, 0.8, 2.8, 0.8);
  };
  const hc = [0xf3e3c3, 0xdfe8ea, 0xf0cfae, 0xcfdcc0, 0xf2d6d0, 0xe8dcc8];
  for (let i = 0; i < 9; i++) house(-64 + i * 16, -73, 0, hc[i % 6]);
  for (let i = 0; i < 6; i++) { house(-86, -42 + i * 17, Math.PI / 2, hc[(i + 2) % 6]); house(86, -42 + i * 17, -Math.PI / 2, hc[(i + 4) % 6]); }
  for (const x of [-68, -52, -36, 40, 56, 72]) house(x, 72, Math.PI, hc[(x + 100) % 6 | 0]);
  for (const [x, z] of [[-30, 62.3], [10, 62.3], [45, 62.3], [-45, 49.8], [20, 49.8], [-63.7, -20], [-63.7, 25], [63.7, -20], [63.7, 25], [-40, -51.7], [0, -51.7], [40, -51.7]]) { B.add('metal', put(new THREE.CylinderGeometry(0.06, 0.09, 5.4, 8), x, 2.7, z), 0x39424a); B.add('metal', put(new THREE.SphereGeometry(0.24, 12, 8), x, 5.5, z, 0, 0, 0, 1, 0.7, 1), 0xf7f0d8); col(x - 0.08, x + 0.08, 0, 5, z - 0.08, z + 0.08, { thin: true }); }
  B.build(scene, ['grass', 'ceil', 'lamp', 'line', 'lino', 'planks']);

  /* ---- glass ---- */
  const gm = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0xbfe3ef, transparent: true, opacity: 0.22, roughness: 0.03, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }), panes.length), o = new THREE.Object3D();
  panes.forEach((p, i) => { p.i = i; o.position.set(p.x, p.y, p.z); o.rotation.y = p.ry; o.scale.set(p.w, p.h, 1); o.updateMatrix(); gm.setMatrixAt(i, o.matrix); }); gm.frustumCulled = false; scene.add(gm);
  W.breakPane = (p) => { p.col.off = true; gm.setMatrixAt(p.i, new THREE.Matrix4().makeScale(0, 0, 0)); gm.instanceMatrix.needsUpdate = true; };
  W.fixPanes = () => { panes.forEach((p, i) => { p.col.off = false; o.position.set(p.x, p.y, p.z); o.rotation.y = p.ry; o.scale.set(p.w, p.h, 1); o.updateMatrix(); gm.setMatrixAt(i, o.matrix); }); gm.instanceMatrix.needsUpdate = true; };

  /* ---- trees and grass ---- */
  const trees = [[-54, 20], [-54, 40], [-46, 42], [-24, 42], [-15, 25], [-15, 36], [3, 27], [3, 42], [12, 42], [-22, 24], [-44, 18], [-55, -12], [-46, -18], [-56, -25], [0, -30], [4, -44], [20, -32], [30, -44], [44, -34], [54, -44], [57, 10], [46, 6], [48, 43], [-28, 90], [-20, 96], [2, 96], [32, 80], [34, 97], [-1, 70], [-14, 84], [-34, 82], [44, 88]];
  for (let i = 0; i < 90; i++) { const a = rnd(0, 6.28), r = rnd(118, 190); trees.push([Math.cos(a) * r, Math.sin(a) * r]); }
  const trunk = [paint(put(new THREE.CylinderGeometry(0.16, 0.3, 3, 8), 0, 1.5, 0), 0xffffff)];
  for (const [a, b, r] of [[0.7, 0.5, 0.08], [2.8, 0.6, 0.07], [4.7, 0.5, 0.07]]) trunk.push(paint(put(new THREE.CylinderGeometry(r * 0.6, r, 1.6, 6), Math.cos(a) * 0.45, 3, Math.sin(a) * 0.45, Math.sin(a) * b, 0, -Math.cos(a) * b), 0xffffff));
  const crown = (det) => { const leaf = []; for (const [x, y, z, r] of [[0, 4.5, 0, 1.6], [1.1, 3.9, 0.4, 1.15], [-1, 4, 0.6, 1.2], [0.2, 3.8, -1.1, 1.2], [0.3, 5.5, 0.2, 1.1], [-0.6, 5, -0.6, 1.1]]) { const ico = new THREE.IcosahedronGeometry(r, det); ico.deleteAttribute('normal'); ico.deleteAttribute('uv'); const s = mergeVertices(ico), p = s.attributes.position; s.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.count * 2), 2)); const v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + 0.13 * Math.sin(v.x * 7 + x) * Math.sin(v.y * 6 + y) + 0.09 * Math.sin(v.z * 11 + v.x * 5); p.setXYZ(i, v.x * k, v.y * k, v.z * k); } s.computeVertexNormals(); const q = paint(put(s, x, y, z), 0xffffff), c = q.attributes.color, qp = q.attributes.position; for (let i = 0; i < c.count; i++) { const k = 0.45 + 0.55 * Math.min(1, Math.max(0, (qp.getY(i) - 2.6) / 3.4)); c.setXYZ(i, k, k, k); } leaf.push(q); } return merge(leaf); };
  // trees near the school are detailed and cast shadows, the far ones are cheap
  const cc = new THREE.Color(), leafMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), barkMat = new THREE.MeshStandardMaterial({ color: 0x6b4a30, vertexColors: true, roughness: 1 }), bark = merge(trunk);
  for (const [list, det] of [[trees.slice(0, -90), 3], [trees.slice(-90), 1]]) {
    const tl = new THREE.InstancedMesh(crown(det), leafMat, list.length), tt = new THREE.InstancedMesh(bark, barkMat, list.length);
    list.forEach(([x, z], i) => { const s = rnd(0.85, 1.35); o.position.set(x, -0.05, z); o.rotation.y = i * 1.7; o.scale.set(s, s * rnd(0.9, 1.15), s); o.updateMatrix(); tl.setMatrixAt(i, o.matrix); tt.setMatrixAt(i, o.matrix); tl.setColorAt(i, cc.setHSL(rnd(0.22, 0.3), rnd(0.42, 0.58), rnd(0.27, 0.36))); if (det > 1) col(x - 0.25, x + 0.25, 0, 3, z - 0.25, z + 0.25); });
    for (const m of [tl, tt]) { m.castShadow = det > 1; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); }
  }
  const blades = []; for (let i = 0; i < 5; i++) { const b = new THREE.BufferGeometry(), a = i * 1.26, r = 0.07, lx = Math.cos(a) * 0.05, lz = Math.sin(a) * 0.05; b.setAttribute('position', new THREE.Float32BufferAttribute([Math.cos(a) * r - 0.012, 0, Math.sin(a) * r, Math.cos(a) * r + 0.012, 0, Math.sin(a) * r, Math.cos(a) * r + lx, 0.15 + (i % 3) * 0.05, Math.sin(a) * r + lz], 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); blades.push(b); }
  const count = { low: 0, medium: 9000, high: 24000 }[quality.tier], tuft = new THREE.InstancedMesh(merge(blades), tuftMat(), Math.max(1, count)); let n = 0;
  hard.push([-37, 37, -23, 13]); for (let i = 0; i < count * 2 && n < count; i++) { const x = rnd(-60, 60), z = rnd(-49, 100); if (hard.some((h) => x > h[0] && x < h[1] && z > h[2] && z < h[3]) || Math.hypot(x - 18, z - 88) < 9.6) continue; const s = rnd(0.6, 1.3); o.position.set(x, 0, z); o.rotation.set(0, i, 0); o.scale.setScalar(s); o.updateMatrix(); tuft.setMatrixAt(n, o.matrix); tuft.setColorAt(n++, cc.setHSL(rnd(0.23, 0.28), 0.45, rnd(0.2, 0.31))); }
  tuft.count = n; tuft.receiveShadow = true; tuft.frustumCulled = false; scene.add(tuft);
  // far hills
  for (const [r, h, c] of [[330, 34, 0x5f9150], [420, 62, 0x6d9a84]]) { const q = new THREE.CylinderGeometry(r, r + 30, 1, 120, 1, true), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); p.setY(i, p.getY(i) > 0 ? h * (0.45 + 0.3 * Math.sin(a * 5 + r) + 0.2 * Math.sin(a * 11) + 0.08 * Math.sin(a * 23)) : -3); } q.computeVertexNormals(); scene.add(new THREE.Mesh(q, new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 1 }))); }

  W.yard = [[-14, 21.5], [-20, 21.5], [-12, 30], [-5, 26], [-7, 36], [3, 24], [5, 33], [10, 25], [-30, 24], [-36, 31], [-28, 31], [-42, 26], [-25, 38], [-2, 40], [-17, 34], [8, 38], [-6, 19], [-24, 27], [-48, 34], [0, 18]];
  W.road = { RX, RN, RS };
  return W;
}

// Blades are lit as if they pointed up, whichever side faces the camera.
function tuftMat() { const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 1, envMapIntensity: 0.6 }); m.onBeforeCompile = (h) => { h.fragmentShader = h.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); }; return m; }

/* ---- sun, sky, haze ---- */
const TIMES = { day: { dir: [0.42, 0.62, 0.66], sun: 0xffeccc, i: 4.4, fog: 0xc4d8e6, env: 0.5, ray: 1.1, turb: 2.2 }, sunset: { dir: [0.75, 0.2, 0.6], sun: 0xffb06a, i: 4.2, fog: 0xe6bd9c, env: 0.45, ray: 2.4, turb: 5 } };
export function buildLight(scene, renderer, quality) {
  const sun = new THREE.DirectionalLight(0xffffff, 3); const c = sun.shadow.camera, R = 34; c.left = c.bottom = -R; c.right = c.top = R; c.near = 1; c.far = 160;
  sun.castShadow = quality.shadows; sun.shadow.mapSize.set(quality.shadowMapSize, quality.shadowMapSize); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xfff0dc, 0xc9b79c, 0.75); scene.add(hemi); scene.fog = new THREE.Fog(0xc4d8e6, 90, 460);
  const mk = (s) => { const k = new Sky(); k.scale.setScalar(s); k.material.onBeforeCompile = (h) => { h.fragmentShader = h.fragmentShader.replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = min(gl_FragColor.rgb, vec3(3.0));\n#include <tonemapping_fragment>'); }; return k; };
  const sky = mk(900), esky = mk(60), env = new THREE.Scene(); sky.frustumCulled = false; scene.add(sky); env.add(esky); const gr = new THREE.Mesh(new THREE.CircleGeometry(80, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x8a8a70 })); gr.position.y = -1; env.add(gr);
  const pm = new THREE.PMREMGenerator(renderer), dir = new THREE.Vector3(); let rt, T;
  return {
    sun, hemi, sky,
    set(name) {
      T = TIMES[name]; dir.set(...T.dir).normalize(); sun.color.set(T.sun); sun.intensity = T.i; scene.fog.color.set(T.fog);
      for (const s of [sky, esky]) { const u = s.material.uniforms; u.sunPosition.value.copy(dir); u.rayleigh.value = T.ray; u.turbidity.value = T.turb; u.mieCoefficient.value = 0.003; u.mieDirectionalG.value = 0.8; if (u.cloudCoverage) { u.cloudCoverage.value = 0.38; u.cloudDensity.value = 0.5; u.cloudElevation.value = 0.55; } }
      if (esky.material.uniforms.showSunDisc) esky.material.uniforms.showSunDisc.value = 0;
      const n = pm.fromScene(env, 0.02, 0.1, 200, { size: 128 }); scene.environment = n.texture; rt?.dispose(); rt = n;
    },
    follow(p, inside, dt) {
      const t = 2 * R / sun.shadow.mapSize.x, x = Math.round(p.x / t) * t, z = Math.round(p.z / t) * t; sun.target.position.set(x, 0, z); sun.position.set(x, 0, z).addScaledVector(dir, 80); sky.position.set(p.x, 0, p.z); if (sky.material.uniforms.time) sky.material.uniforms.time.value += dt;
      const k = Math.min(1, dt * 3); scene.environmentIntensity += ((inside ? 0.42 : T.env) - scene.environmentIntensity) * k; hemi.intensity += ((inside ? 2.1 : 0.55) - hemi.intensity) * k;
    },
  };
}
