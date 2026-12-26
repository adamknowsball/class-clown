import { G, clamp } from './state.js';
// Grid A* over the school grounds. Cells are 0.4 m.
const S = 0.4, X0 = -62, Z0 = -52, W = 310, H = 262, N = W * H;
const block = new Uint8Array(N), g = new Float32Array(N), from = new Int32Array(N), seen = new Uint32Array(N), done = new Uint32Array(N); let tick = 0;
const cx = (x) => Math.floor((x - X0) / S), cz = (z) => Math.floor((z - Z0) / S), wx = (i) => X0 + (i % W + 0.5) * S, wz = (i) => Z0 + (((i / W) | 0) + 0.5) * S;
const inside = (x, z) => x >= 0 && z >= 0 && x < W && z < H;
export function buildNav() {
  block.fill(0); const r = 0.24;
  for (const c of G.colliders) { if (c.y0 > 1.5 || c.y1 < 0.35) continue; for (let z = Math.max(0, cz(c.z0 - r)); z <= Math.min(H - 1, cz(c.z1 + r)); z++) for (let x = Math.max(0, cx(c.x0 - r)); x <= Math.min(W - 1, cx(c.x1 + r)); x++) { const px = X0 + (x + 0.5) * S, pz = Z0 + (z + 0.5) * S; if (px > c.x0 - r && px < c.x1 + r && pz > c.z0 - r && pz < c.z1 + r) block[z * W + x] = 1; } }
}
function free(x, z) { let i = cx(x), j = cz(z); if (!inside(i, j)) return -1; if (!block[j * W + i]) return j * W + i; let b = -1, bd = 1e9; for (let dz = -5; dz <= 5; dz++) for (let dx = -5; dx <= 5; dx++) { const q = i + dx, w = j + dz; if (!inside(q, w) || block[w * W + q]) continue; const d = dx * dx + dz * dz; if (d < bd) { bd = d; b = w * W + q; } } return b; }
function line(a, b) { const x0 = wx(a), z0 = wz(a), dx = wx(b) - x0, dz = wz(b) - z0, n = Math.ceil(Math.hypot(dx, dz) / (S * 0.45)); for (let i = 1; i < n; i++) if (block[cz(z0 + dz * i / n) * W + cx(x0 + dx * i / n)]) return false; return true; }
const heap = new Int32Array(N), key = new Float32Array(N); let hn = 0;
function push(i, k) { let p = hn++; while (p) { const u = (p - 1) >> 1; if (key[u] <= k) break; heap[p] = heap[u]; key[p] = key[u]; p = u; } heap[p] = i; key[p] = k; }
function pop() { const r = heap[0], i = heap[--hn], k = key[hn]; let p = 0; for (;;) { let c = p * 2 + 1; if (c >= hn) break; if (c + 1 < hn && key[c + 1] < key[c]) c++; if (key[c] >= k) break; heap[p] = heap[c]; key[p] = key[c]; p = c; } heap[p] = i; key[p] = k; return r; }
export function findPath(ax, az, bx, bz) {
  const s = free(ax, az), e = free(bx, bz); if (s < 0 || e < 0) return null; if (s === e) return [{ x: bx, z: bz }];
  tick++; hn = 0; const ex = e % W, ez = (e / W) | 0, h = (i) => { const dx = Math.abs(i % W - ex), dz = Math.abs(((i / W) | 0) - ez); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
  g[s] = 0; seen[s] = tick; from[s] = -1; push(s, h(s)); let guard = 0;
  while (hn && hn < N - 9 && guard++ < 60000) {
    const c = pop(); if (c === e) break; if (done[c] === tick) continue; done[c] = tick; const x = c % W, z = (c / W) | 0;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dz) continue; const X = x + dx, Z = z + dz; if (!inside(X, Z)) continue; const n = Z * W + X; if (block[n] || done[n] === tick) continue; if (dx && dz && (block[z * W + X] || block[Z * W + x])) continue; const v = g[c] + (dx && dz ? 1.414 : 1); if (seen[n] !== tick || v < g[n]) { seen[n] = tick; g[n] = v; from[n] = c; push(n, v + h(n) * 1.05); } }
  }
  if (seen[e] !== tick) return null; const raw = []; for (let i = e; i >= 0; i = from[i]) raw.push(i); raw.reverse();
  const p = []; let a = 0; while (a < raw.length - 1) { let b = Math.min(raw.length - 1, a + 60); while (b > a + 1 && !line(raw[a], raw[b])) b--; p.push({ x: wx(raw[b]), z: wz(raw[b]) }); a = b; } p.push({ x: bx, z: bz }); return p;
}
