// Shared game state. Every system reads and writes this one object.
export const G = {
  mode: 'menu', // menu | play | pause | caught
  time: 0, score: 0, combo: 0, comboT: 0, heat: 0,
  phase: 'class', phaseT: 90, alarm: 0, party: 0, fight: 0, flood: 0,
  colliders: [], npcs: [], uses: [], stinks: [], hazards: [],
};
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const rnd = (a, b) => a + Math.random() * (b - a);
export const pick = (a) => a[(Math.random() * a.length) | 0];
export const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

// Nearest hit of a segment with the static world: { t, c, nx, ny, nz } or null.
export function raycast(ox, oy, oz, dx, dy, dz, skip) {
  let best = null, bt = 1;
  for (const c of G.colliders) {
    if (c.off || (skip && skip(c))) continue;
    let t0 = 0, t1 = bt, ax = -1, s = 0;
    const o = [ox, oy, oz], d = [dx, dy, dz], lo = [c.x0, c.y0, c.z0], hi = [c.x1, c.y1, c.z1];
    let ok = true;
    for (let i = 0; i < 3; i++) {
      if (Math.abs(d[i]) < 1e-9) { if (o[i] < lo[i] || o[i] > hi[i]) { ok = false; break; } continue; }
      let a = (lo[i] - o[i]) / d[i], b = (hi[i] - o[i]) / d[i], sg = -1;
      if (a > b) { const q = a; a = b; b = q; sg = 1; }
      if (a > t0) { t0 = a; ax = i; s = sg; }
      if (b < t1) t1 = b;
      if (t0 > t1) { ok = false; break; }
    }
    if (ok && ax >= 0 && t0 < bt) { bt = t0; best = { t: t0, c, nx: ax === 0 ? s : 0, ny: ax === 1 ? s : 0, nz: ax === 2 ? s : 0 }; }
  }
  return best;
}
const seeThrough = (c) => c.glass || c.thin;
export const clearView = (a, b) => !raycast(a.x, a.y, a.z, b.x - a.x, b.y - a.y, b.z - a.z, seeThrough);

// Push a standing cylinder out of walls; returns the floor height under it.
export function collide(p, r, h, step = 0.4) {
  let floor = 0;
  for (let pass = 0; pass < 2; pass++) for (const c of G.colliders) {
    if (c.off || p.x < c.x0 - r || p.x > c.x1 + r || p.z < c.z0 - r || p.z > c.z1 + r) continue;
    if (c.y1 <= p.y + step) { if (p.x > c.x0 - r * 0.5 && p.x < c.x1 + r * 0.5 && p.z > c.z0 - r * 0.5 && p.z < c.z1 + r * 0.5) floor = Math.max(floor, c.y1); continue; }
    if (c.y0 >= p.y + h) continue;
    const nx = clamp(p.x, c.x0, c.x1), nz = clamp(p.z, c.z0, c.z1);
    let dx = p.x - nx, dz = p.z - nz; const d = Math.hypot(dx, dz);
    if (d >= r) continue;
    if (d > 1e-5) { p.x = nx + dx / d * r; p.z = nz + dz / d * r; }
    else { // centre is inside: leave by the closest side
      const m = [p.x - c.x0, c.x1 - p.x, p.z - c.z0, c.z1 - p.z], i = m.indexOf(Math.min(...m));
      if (i === 0) p.x = c.x0 - r; else if (i === 1) p.x = c.x1 + r; else if (i === 2) p.z = c.z0 - r; else p.z = c.z1 + r;
    }
  }
  return floor;
}
