import { G, angDiff, clamp, clearView, collide, pick, rnd } from './state.js';
import { findPath } from './nav.js';
import { ROOMS, inSchool } from './world.js';
import { fx } from './audio.js';

const SKIN = [0xf3c7a2, 0xe8b18a, 0xc98d62, 0x9a6540, 0x6e4529, 0xf7d3b5], HAIR = [0x2a1c14, 0x5b3a22, 0x8a5a2b, 0xd2a552, 0xb5472a, 0x17171c], SHIRT = [0xd8483c, 0x3b7dd8, 0xf0b52e, 0x46a06a, 0x8858b8, 0xe8783a, 0x2fa8b5, 0xe86a92, 0xf2efe6, 0x39424e], PANTS = [0x34466b, 0x2a2f3a, 0x8b7452, 0x54606c, 0x3a5a86];
const queue = []; let W, on;
export const adult = (c) => c.role !== 'student' && c.role !== 'town';

export function spawn(people, world, events) {
  W = world; on = events; const mk = (o) => { const c = people.add({ skin: pick(SKIN), hairC: pick(HAIR), hair: 0, shirt: 0xffffff, pants: 0x2a2f3a, st: 'idle', wait: rnd(0, 3), path: null, laughT: 0, say: 0, ...o }); G.npcs.push(c); return c; };
  ROOMS.forEach((r, k) => {
    const free = r.seats.slice(); for (let i = 0; i < 7; i++) { const s = free.splice((Math.random() * free.length) | 0, 1)[0]; s.taken = true; const c = mk({ role: 'student', seat: s, size: rnd(0.82, 0.92), hair: (i + k) % 5, shirt: pick(SHIRT), pants: pick(PANTS), sleeve: Math.random() < 0.5, shorts: Math.random() < 0.25, pack: null, glasses: Math.random() < 0.18, shoes: pick([0xf2f2f2, 0xd8483c, 0x2a2d33, 0x3b7dd8]) }); c.pos.set(s.x, 0, s.z); c.yaw = s.yaw; }
    const looks = [{ name: 'Mr Mumbles', shirt: 0x3f6fb0, hair: 5, tie: 0xb8322e, glasses: 1 }, { name: 'Ms Pickle', shirt: 0xf4f4f0, hair: 2, hairC: 0xb5472a, glasses: 1 }, { name: 'Mr Trill', shirt: 0x7a4d8f, hair: 3, hairC: 0x8a8a8a, tie: 0x222222 }, { name: 'Mr Snorewell', shirt: 0x8a6a48, hair: 5, hairC: 0xcfcac0, tache: 1, tie: 0x2f5a46 }, { name: 'Mrs Smudge', shirt: 0x2fa08e, hair: 1, hairC: 0x2a1c14 }][k];
    const t = mk({ role: 'teacher', room: r, sleeve: true, size: 1.02, ...looks }); t.pos.set(r.x + 0.95, 0, r.cz); t.yaw = -Math.PI / 2; t.wait = rnd(3, 8); t.turned = false;
  });
  mk({ role: 'principal', name: 'Principal Grimshaw', sleeve: true, size: 1.1, shirt: 0x26282f, pants: 0x26282f, hair: 5, hairC: 0x77777c, tache: 1, tie: 0xc22f2f }).pos.set(29, 0, 8);
  mk({ role: 'janitor', name: 'The janitor', shirt: 0x4a6a8a, pants: 0x4a6a8a, hair: 4, hairC: 0x2f4a66, sleeve: true, size: 1.04, tache: 1 }).pos.set(-9, 0, -5);
  mk({ role: 'cook', name: 'The cook', shirt: 0xf6f6f2, pants: 0xe8e8e2, hair: 2, hairC: 0x777777, size: 1 }).pos.set(22.6, 0, 8);
  for (let i = 0; i < 7; i++) { const c = mk({ role: 'town', shirt: pick(SHIRT), pants: pick(PANTS), hair: i % 6, sleeve: true, size: rnd(0.96, 1.06), leg: (i * 3) % 4, dir: i % 2 ? 1 : -1 }); const p = loop[c.leg], q = loop[(c.leg + 1) % 4], k = rnd(0.1, 0.9); c.pos.set(p[0] + (q[0] - p[0]) * k, 0, p[1] + (q[1] - p[1]) * k); }
}
const loop = [[-64.8, -52.8], [64.8, -52.8], [64.8, 50.8], [-64.8, 50.8]];
const PATROL = [[-30, 0], [-15, 0], [0, 0], [15, 0], [31, 0], [-6, 8], [-6, 22], [12, 8], [24, -8], [-20, 24], [6, 28], [-38, 0], [38, 6]];

function go(c, x, z, spd) { c.gx = x; c.gz = z; c.gs = spd; c.path = null; c.moving = true; if (!queue.includes(c)) queue.push(c); }
function stop(c) { c.moving = false; c.path = null; c.spd = 0; }
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const face = (c, x, z, dt, k = 7) => { const w = Math.atan2(x - c.pos.x, z - c.pos.z); c.yaw += angDiff(w, c.yaw) * Math.min(1, dt * k); };

export function sees(c, p = G.player) {
  if (c.lie > 0 || c.pie > 0 || p.hid || G.mode !== 'play') return false; const dx = p.pos.x - c.pos.x, dz = p.pos.z - c.pos.z, d = Math.hypot(dx, dz); if (d > 26) return false;
  if (Math.abs(angDiff(Math.atan2(dx, dz), c.yaw + c.look)) > (d < 1.6 ? 1.7 : 1.05)) return false;
  return clearView({ x: c.pos.x, y: c.pos.y + 1.6, z: c.pos.z }, { x: p.pos.x, y: p.pos.y + 1.2, z: p.pos.z });
}
export function alert(c) {
  if (c.st !== 'chase') { c.st = 'chase'; c.lost = 0; c.re = 0; c.mood = 'angry'; c.pose = 'stand'; fx('angry', c.pos); G.chased = true; on('chase', c); } c.lost = 0; c.lastX = G.player.pos.x; c.lastZ = G.player.pos.z;
}
export function investigate(c, x, z) { if (c.st === 'chase' || c.lie > 0) return; c.st = 'look'; c.lookX = x; c.lookZ = z; c.wait = 0.55; c.arr = false; stop(c); c.pose = 'stand'; c.turned = true; }
// Something naughty happened at pos. Adults who see it chase; adults who hear it come to look.
export function witness(pos, loud) {
  let seen = false; for (const c of G.npcs) {
    const d = dist(c.pos, pos); if (adult(c)) { if (sees(c)) { seen = true; alert(c); } else if (d < loud && (d < loud * 0.5 || inSchool(c.pos.x, c.pos.z) === inSchool(pos.x, pos.z))) investigate(c, pos.x, pos.z); }
    else if (d < 13 && c.lie <= 0 && Math.random() < 0.75) { c.laughT = rnd(1.4, 3); if (Math.random() < 0.3) fx('giggle', c.pos, 0.6); }
  }
  if (seen) G.heat = Math.min(5, G.heat + 1); return seen;
}
export function knock(c, t = 2.4) { c.lie = Math.max(c.lie, t); stop(c); c.laughT = 0; fx('ouch', c.pos); }
export function calmAll() { for (const c of G.npcs) { if (['chase', 'look'].includes(c.st)) { c.st = 'back'; c.mood = 'calm'; stop(c); } } G.chased = false; }

function walk(c, dt) {
  if (!c.moving) { c.spd += -c.spd * Math.min(1, dt * 10); return true; }
  let tx = c.gx, tz = c.gz; if (c.path) { const n = c.path[0]; tx = n.x; tz = n.z; } else if (queue.includes(c)) { c.spd *= 0.9; return false; }
  const dx = tx - c.pos.x, dz = tz - c.pos.z, d = Math.hypot(dx, dz), st = c.gs * dt;
  if (d <= Math.max(st, 0.06)) { c.pos.x = tx; c.pos.z = tz; if (c.path && c.path.length > 1) { c.path.shift(); return false; } stop(c); return true; }
  c.pos.x += dx / d * st; c.pos.z += dz / d * st; c.spd += (c.gs - c.spd) * Math.min(1, dt * 8); face(c, tx, tz, dt, 9); return false;
}
const idleLook = (c, dt) => { c.lk = (c.lk || 0) - dt; if (c.lk < 0) { c.lk = rnd(1, 3); c.lt = rnd(-0.7, 0.7); } c.look += ((c.lt || 0) - c.look) * Math.min(1, dt * 4); };

function student(c, dt) {
  const P = G.player; if (c.mood !== 'laugh' && c.laughT > 0) c.mood = 'laugh'; if (c.laughT <= 0 && c.mood === 'laugh') c.mood = 'calm';
  const s = G.stinks.find((q) => Math.hypot(q.x - c.pos.x, q.z - c.pos.z) < 4.2 && Math.abs(q.y - c.pos.y) < 3);
  if (s && c.st !== 'flee') { c.st = 'flee'; c.wait = 6; c.pose = 'stand'; const a = Math.atan2(c.pos.x - s.x, c.pos.z - s.z) + rnd(-0.5, 0.5); const t = inSchool(c.pos.x, c.pos.z) ? { x: rnd(-34, 34), z: rnd(-1, 1) } : { x: clamp(c.pos.x + Math.sin(a) * 12, -56, 56), z: clamp(c.pos.z + Math.cos(a) * 12, -44, 44) }; go(c, t.x, t.z, 4.4); fx('ouch', c.pos, 0.5); }
  if (c.st === 'flee') { if (walk(c, dt)) { c.pose = 'gag'; c.wait -= dt * 2.5; } c.wait -= dt * 0.3; if (c.wait < 0) { c.st = 'idle'; c.pose = 'stand'; } return; }
  if (G.alarm > 0) { if (c.st !== 'alarm') { c.st = 'alarm'; c.pose = 'stand'; const y = pick(W.yard); go(c, y[0] + rnd(-1.5, 1.5), y[1] + rnd(-1.5, 1.5), rnd(3.4, 4.6)); } if (walk(c, dt)) { c.pose = 'talk'; idleLook(c, dt); } return; }
  if (c.st === 'alarm') { c.st = 'idle'; c.pose = 'stand'; c.wait = 0; }
  if (G.party > 0) { stop(c); c.pose = 'dance'; c.st = 'party'; return; } if (c.st === 'party') { c.st = 'idle'; c.pose = 'stand'; c.wait = 0; }
  if (c.rush > 0) { c.rush -= dt; stop(c); c.pose = 'dance'; c.mood = 'laugh'; c.yaw += dt * 5; if (c.rush <= 0) { c.st = 'idle'; c.pose = 'stand'; c.mood = 'calm'; c.wait = 0; c.arr = true; } return; }
  const cafe = c.pos.x > 0 && c.pos.x < 24 && c.pos.z > 2 && c.pos.z < 12;
  if (G.fight > 0 && cafe) { stop(c); c.pose = 'stand'; c.st = 'fight'; c.wait -= dt; const o = c.foe; if (o) face(c, o.pos.x, o.pos.z, dt); if (c.wait < 0) { c.wait = rnd(0.9, 2.4); if (o && c.throwT <= 0) { c.throwT = 1; on('npcThrow', { c, foe: o }); } const all = G.npcs.filter((q) => q !== c && q.pos.x > 0 && q.pos.x < 24 && q.pos.z > 2 && q.pos.z < 12); if (P.pos.x > 0 && P.pos.x < 24 && P.pos.z > 2 && P.pos.z < 12 && !P.hid) all.push(P, P); c.foe = pick(all) || null; } return; }
  if (c.st === 'fight') { c.st = 'idle'; c.wait = 0; }
  if (G.phase === 'class') {
    if (c.st !== 'seat') { c.st = 'seat'; c.pose = 'stand'; c.sat = false; if (Math.hypot(c.pos.x - c.seat.x, c.pos.z - c.seat.z) > 0.3) go(c, c.seat.x, c.seat.z, rnd(2.1, 3.1)); else stop(c); }
    if (!c.sat && walk(c, dt)) c.sat = true; if (c.sat) { c.spd = 0; c.pos.x = c.seat.x; c.pos.z = c.seat.z; c.yaw += angDiff(c.seat.yaw, c.yaw) * Math.min(1, dt * 8); c.pose = 'sit'; c.write = c.laughT <= 0; idleLook(c, dt); if (c.laughT > 0) c.look += angDiff(Math.atan2(P.pos.x - c.pos.x, P.pos.z - c.pos.z), c.yaw + c.look) * dt; }
    return;
  }
  if (c.st !== 'hang') { c.st = 'hang'; c.pose = 'stand'; c.wait = 0; c.sat = false; c.arr = true; }
  if (c.arr) { idleLook(c, dt); c.wait -= dt; if (c.wait < 0) { c.arr = false; c.pose = 'stand'; c.cs = null; const k = Math.random(); if (k < 0.5) { const y = pick(W.yard); go(c, y[0] + rnd(-1.6, 1.6), y[1] + rnd(-1.6, 1.6), rnd(1.4, 2.6)); } else if (k < 0.8) { c.cs = pick(W.cafe); go(c, c.cs.x, c.cs.z, rnd(1.5, 2.4)); } else go(c, rnd(-34, 34), rnd(-0.9, 0.9), rnd(1.3, 2.2)); } }
  else if (walk(c, dt)) { c.arr = true; c.wait = rnd(6, 18); if (c.cs) { c.pose = 'sit'; c.write = false; c.yaw = c.cs.yaw; } else c.pose = Math.random() < 0.7 ? 'talk' : 'stand'; }
}
function grown(c, dt) {
  const P = G.player, v = sees(c); c.sees = v; if (c.st !== 'chase') c.mood = 'calm';
  if (c.st !== 'chase' && G.stinks.some((q) => Math.hypot(q.x - c.pos.x, q.z - c.pos.z) < 3.5)) { if (c.pose !== 'gag') { stop(c); c.pose = 'gag'; } return; } if (c.pose === 'gag') c.pose = 'stand';
  if (c.angryIn > 0) { c.angryIn -= dt; face(c, P.pos.x, P.pos.z, dt, 9); if (c.angryIn <= 0) { if (!P.hid && dist(c.pos, P.pos) < 32 && sees(c)) { alert(c); G.heat = Math.min(5, G.heat + 1); } else investigate(c, P.pos.x, P.pos.z); } return; }
  if (c.st === 'chase') {
    if (v) { c.lost = 0; c.lastX = P.pos.x; c.lastZ = P.pos.z; } else c.lost += dt; c.re -= dt; const d = dist(c.pos, P.pos), run = ({ principal: 5.5, teacher: 4.9, janitor: 4.7, cook: 4.5 })[c.role] + G.heat * 0.08;
    if (d < 0.95 && Math.abs(P.pos.y - c.pos.y) < 1.1 && !P.hid) return on('caught', c); c.look = 0;
    if (v && d < 7) { c.path = null; c.moving = false; const k = queue.indexOf(c); if (k >= 0) queue.splice(k, 1); if (d > 0.5) { c.pos.x += (P.pos.x - c.pos.x) / d * run * dt; c.pos.z += (P.pos.z - c.pos.z) / d * run * dt; collide(c.pos, 0.26, 1.7, 0.4); } c.spd = run; face(c, P.pos.x, P.pos.z, dt, 12); c.re = 0; }
    else { if (c.re <= 0) { c.re = 0.7; go(c, c.lastX, c.lastZ, run); } if (walk(c, dt) && !v) { c.look = Math.sin(G.time * 3) * 1.1; if (!P.hid && d < 3.5 && Math.abs(P.pos.y - c.pos.y) < 1) face(c, P.pos.x, P.pos.z, dt, 3); } }
    if (c.lost > 6 + G.heat * 0.6) { c.st = 'back'; c.mood = 'calm'; stop(c); on('lost', c); } return;
  }
  if (c.st === 'look') { if (c.wait > 0) { c.wait -= dt; face(c, c.lookX, c.lookZ, dt, 6); if (c.wait <= 0) go(c, c.lookX, c.lookZ, 2.7); return; } if (!c.arr) { if (walk(c, dt)) { c.arr = true; c.after = 3; } return; } c.after -= dt; c.look = Math.sin(G.time * 2.4) * 1.2; if (c.after < 0) { c.st = 'back'; c.look = 0; } return; }
  if (G.alarm > 0) { if (c.st !== 'alarm') { c.st = 'alarm'; c.pose = 'stand'; const y = pick(W.yard); go(c, y[0], y[1], 3.4); } if (walk(c, dt)) idleLook(c, dt); return; } if (c.st === 'alarm') c.st = 'back';
  if (c.role === 'teacher' && G.phase === 'class') {
    const x = c.room.x + 0.95; if (c.st !== 'teach') { c.st = 'teach'; c.pose = 'stand'; c.at = false; c.look = 0; go(c, x, c.room.cz + rnd(-1.5, 1.5), 2.6); }
    if (!c.at) { if (walk(c, dt)) { c.at = true; c.turned = false; c.wait = rnd(5, 9); } return; }
    c.wait -= dt; c.spd = 0; if (c.wait < 0) { c.turned = !c.turned; c.wait = c.turned ? rnd(2.5, 5) : rnd(4.5, 9); } c.pose = c.turned ? 'talk' : 'write'; c.look = c.turned ? Math.sin(G.time * 1.6) * 0.5 : 0; c.yaw += angDiff(c.turned ? Math.PI / 2 : -Math.PI / 2, c.yaw) * Math.min(1, dt * 5); return;
  }
  if (c.role === 'cook' && c.st !== 'cook') { c.st = 'cook'; go(c, 22.6, 8, 2); } if (c.role === 'cook') { if (walk(c, dt)) { c.yaw += angDiff(-Math.PI / 2, c.yaw) * dt * 4; idleLook(c, dt); c.pose = 'talk'; } return; }
  if (c.st !== 'patrol') { c.st = 'patrol'; c.pose = 'stand'; c.arr = true; c.wait = rnd(0, 2); } if (c.arr) { idleLook(c, dt); c.wait -= dt; if (c.wait < 0) { c.arr = false; const p = c.role === 'principal' && Math.random() < 0.3 ? [29, 8] : pick(PATROL); go(c, p[0] + rnd(-0.6, 0.6), p[1] + rnd(-0.6, 0.6), 1.5); } } else if (walk(c, dt)) { c.arr = true; c.wait = rnd(2, 6); } else idleLook(c, dt);
}
function town(c, dt) {
  c.scare = Math.max(0, (c.scare || 0) - dt); c.mood = c.laughT > 0 ? 'laugh' : 'calm'; const q = loop[(c.leg + (c.dir > 0 ? 1 : 0)) % 4]; if (Math.hypot(q[0] - c.pos.x, q[1] - c.pos.z) < 0.5) c.leg = (c.leg + (c.dir > 0 ? 1 : 3)) % 4; c.gx = q[0]; c.gz = q[1]; c.gs = c.scare > 0 ? 4.8 : 1.35; c.moving = true; c.path = null; walk(c, dt);
}
export function updateAI(dt) {
  for (let i = 0; i < 2 && queue.length; i++) { const c = queue.shift(); if (c.moving) c.path = findPath(c.pos.x, c.pos.z, c.gx, c.gz); }
  for (const c of G.npcs) {
    c.laughT = Math.max(0, c.laughT - dt); c.pie = Math.max(0, c.pie - dt); c.pos.y += -c.pos.y * Math.min(1, dt * 8);
    if (c.lie > 0) { c.lie -= dt; c.spd = 0; c.sees = false; if (c.lie <= 0) { if (adult(c)) c.angryIn = 0.5; c.pose = 'stand'; c.st = c.st === 'chase' ? 'back' : 'up'; c.wait = 0; c.arr = true; c.mood = 'calm'; } continue; }
    if (c.pose !== 'sit' && c.spd > 0.8) for (const h of G.hazards) if (Math.hypot(h.x - c.pos.x, h.z - c.pos.z) < 0.42) { h.q.rest = false; h.q.t = 99; h.used = true; knock(c, 3); fx('slip', c.pos); on('slip', c); break; }
    if (c.lie > 0) continue; c.role === 'student' ? student(c, dt) : c.role === 'town' ? town(c, dt) : grown(c, dt);
  }
  G.hazards = G.hazards.filter((h) => !h.used && h.q.rest && h.q.t < 25);
  const N = G.npcs; for (let i = 0; i < N.length; i++) for (let j = i + 1; j < N.length; j++) { const a = N[i], b = N[j]; if (a.pose === 'sit' || b.pose === 'sit' || a.lie > 0 || b.lie > 0) continue; const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d2 = dx * dx + dz * dz; if (d2 > 0.25 || d2 < 1e-6) continue; const d = Math.sqrt(d2), k = (0.5 - d) * 0.12 / d; a.pos.x -= dx * k; a.pos.z -= dz * k; b.pos.x += dx * k; b.pos.z += dz * k; }
}
