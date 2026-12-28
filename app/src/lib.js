import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();

// Place a geometry: position, euler rotation, scale.
export function put(g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  return g.applyMatrix4(_m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz)));
}
export function paint(g, color) {
  const geo = g.index ? g.toNonIndexed() : g, n = geo.attributes.position.count, a = new Float32Array(n * 3);
  _c.set(color);
  for (let i = 0; i < n; i++) { a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) geo.deleteAttribute(k);
  return geo;
}
export const merge = (list) => mergeGeometries(list, false);

// Texture with a matching normal map, both drawn on canvas.
export function tex(size, tile, draw, bump = 1) {
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = size; return c; };
  const a = mk(), h = mk(), ca = a.getContext('2d'), ch = h.getContext('2d');
  ch.fillStyle = '#808080'; ch.fillRect(0, 0, size, size);
  draw(ca, ch, size);
  const wrap = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / tile, 1 / tile); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const map = wrap(a, true);
  if (!bump) return { map };
  const src = ch.getImageData(0, 0, size, size).data, n = mk(), cn = n.getContext('2d'), out = cn.createImageData(size, size), at = (x, y) => src[(((y + size) % size) * size + ((x + size) % size)) * 4];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (at(x - 1, y) - at(x + 1, y)) / 255 * bump * 3, dy = (at(x, y + 1) - at(x, y - 1)) / 255 * bump * 3, l = Math.hypot(dx, dy, 1), i = (y * size + x) * 4;
    out.data[i] = (dx / l * 0.5 + 0.5) * 255; out.data[i + 1] = (dy / l * 0.5 + 0.5) * 255; out.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; out.data[i + 3] = 255;
  }
  cn.putImageData(out, 0, 0);
  return { map, normalMap: wrap(n, false) };
}
export function speckle(c, s, n, cols, r0 = 0.5, r1 = 1.5, a = 0.3) {
  c.globalAlpha = a;
  for (let i = 0; i < n; i++) { c.fillStyle = cols[i % cols.length]; const r = r0 + Math.random() * (r1 - r0); c.fillRect(Math.random() * s, Math.random() * s, r * 2, r * 2); }
  c.globalAlpha = 1;
}

// Collects static geometry per material and merges it into one mesh each.
export class Batch {
  constructor(mats) { this.mats = mats; this.lists = {}; }
  add(mat, geo, color = 0xffffff) { (this.lists[mat] ||= []).push(paint(geo, color)); }
  // y is the bottom of the box. ao darkens the lower / upper edge.
  box(mat, x, y, z, w, h, d, color = 0xffffff, o = {}) {
    let g = new THREE.BoxGeometry(w, h, d);
    const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, ox = o.ry ? 0 : x, oz = o.ry ? 0 : z;
    for (let i = 0; i < p.count; i++) {
      const X = p.getX(i) + ox, Y = p.getY(i) + y + h / 2, Z = p.getZ(i) + oz;
      if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, X, Z); else if (Math.abs(n.getX(i)) > 0.5) uv.setXY(i, Z, Y); else uv.setXY(i, X, Y);
    }
    put(g, x, y + h / 2, z, o.rx || 0, o.ry || 0, o.rz || 0);
    g = paint(g, color);
    if (o.ao) { const c = g.attributes.color, q = g.attributes.position; for (let i = 0; i < c.count; i++) { const k = q.getY(i) < y + h / 2 ? o.ao[0] : o.ao[1]; c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); } }
    (this.lists[mat] ||= []).push(g);
  }
  build(scene, noCast = []) {
    for (const [k, l] of Object.entries(this.lists)) {
      const m = new THREE.Mesh(merge(l), this.mats[k]);
      m.castShadow = !noCast.includes(k); m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m);
      l.forEach((g) => g.dispose());
    }
    this.lists = {};
  }
}
