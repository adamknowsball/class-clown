import * as THREE from 'three';
import { G, clamp, rnd, pick, angDiff, raycast, collide } from './state.js';
import { detectQuality, AdaptiveQuality, FrameLimiter, MODES } from './quality.js';
import { PostFX } from './postfx.js';
import { buildWorld, buildLight, inSchool, PLACES } from './world.js';
import { put, paint, merge } from './lib.js';
import { People } from './people.js';
import { Items, ITEMS, thumbs } from './items.js';
import { Vehicles } from './vehicles.js';
import { buildNav } from './nav.js';
import * as ai from './ai.js';
import { A, wake, mute, fx, sounds, playSound, stopClips, loadMine, addMine, removeMine } from './audio.js';

const $ = (i) => document.getElementById(i), store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('cc3.' + k)); localStorage.setItem('cc3.' + k, JSON.stringify(v)); } catch { return null; } };
const quality = detectQuality(), canvas = $('game'), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, 0.12, 900);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: quality.antialias, powerPreference: 'high-performance' }); renderer.setPixelRatio(quality.pixelRatio); renderer.shadowMap.enabled = quality.shadows; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
try { await Promise.race([Promise.all([document.fonts.load('40px Schoolbell'), document.fonts.load('40px "Lilita One"')]), new Promise((r) => setTimeout(r, 1500))]); } catch { /* fallback fonts are fine */ }
const light = buildLight(scene, renderer, quality), world = buildWorld(scene, quality), cars = new Vehicles(scene, world); buildNav();
const people = new People(scene), post = new PostFX(renderer, scene, cam, quality), adaptive = new AdaptiveQuality({ renderer, scene, lights: light, quality }), limiter = new FrameLimiter(quality.mobile);
adaptive.onChange((q) => { post.setQuality(q); resize(); }); post.setGrade({ gradeLo: [0.98, 0.99, 1.02], gradeHi: [1.03, 1.0, 0.97], sat: 1.12, vignette: 0.3, bloom: 1 }); let timeName = store('time') || 'day'; light.set(timeName);
const P = G.player = people.add({ skin: 0xf0bf96, hairC: 0xd8362f, hair: 4, shirt: 0xffc42e, sleeve: true, pants: 0x33486e, shoes: 0xf4f4f4, pack: 0xe0415f, size: 0.94 }); Object.assign(P, { vy: 0, vx: 0, vz: 0, stam: 1, ground: true, hid: null, ride: null }); P.pos.set(-6, 0, 30); P.yaw = Math.PI;
const items = new Items(scene, world, event), look = { yaw: Math.PI, pitch: -0.08, fp: false }; ai.spawn(people, world, event);
let item = 0, snd = sounds()[0], cool = 0, shake = 0, stepT = 0, escapeOk = false;

/* ---------- things you can use ---------- */
const boxAt = (x, y, z, w, h, d, c, e) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: c, emissive: e || 0 })); m.position.set(x, y, z); scene.add(m); return m; };
boxAt(-11.4, 1.45, -1.84, 0.26, 0.26, 0.08, 0xd8202a); boxAt(-11.4, 1.45, -1.795, 0.12, 0.12, 0.02, 0xffffff); const beacon = boxAt(-11.4, 1.75, -1.82, 0.16, 0.1, 0.1, 0x8a1218);
const flood = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8fd0e6, transparent: true, opacity: 0.5, roughness: 0.02, metalness: 0.1, depthWrite: false })); flood.position.set(-1.4, 0.06, -7.9); flood.visible = false; scene.add(flood);
G.uses.push({ id: 'alarm', x: -11.4, y: 0, z: -1.4, r: 1.1 }, { id: 'tap', x: -1.1, y: 0, z: -7.9, r: 1.3 }, { id: 'pa', x: 30.2, y: 0, z: 7.2, r: 1.2 });
const LABEL = { locker: 'Hide in the locker', alarm: 'Pull the fire alarm', tap: 'Flood the toilets', pa: 'Hijack the school speakers', seat: 'Sit down and act innocent', scooter: 'Take the e-scooter' };
function nearest() {
  if (P.hid) return { id: 'out', label: P.hid === 'locker' ? 'Climb out' : 'Stand up' }; if (P.ride) return { id: 'off', label: 'Get off' }; let b = null, bd = 9; const p = P.pos;
  for (const u of G.uses) { const d = Math.hypot(u.x - p.x, u.z - p.z); if (d < u.r && d < bd && Math.abs(p.y - u.y) < 1 && !(u.id === 'alarm' && G.alarm > 0) && !(u.id === 'tap' && G.flood > 0) && !(u.id === 'pa' && G.pa > 0)) { b = u; bd = d; } }
  for (const s of cars.scooters) { const d = Math.hypot(s.x - p.x, s.z - p.z); if (d < 1.4 && d < bd) { b = { id: 'scooter', s }; bd = d; } } for (const s of world.seats) if (!s.taken) { const d = Math.hypot(s.x - p.x, s.z - p.z); if (d < 0.9 && d < bd) { b = { id: 'seat', s }; bd = d; } }
  return b && { ...b, label: LABEL[b.id] };
}
function use() {
  const u = nearest(); if (!u) return; const p = P.pos;
  if (u.id === 'out') { if (P.hid === 'locker') { p.z += Math.cos(P.yaw) * 0.6; p.x += Math.sin(P.yaw) * 0.6; } else p.x -= 0.1; P.hid = null; P.hidden = false; P.pose = 'stand'; }
  else if (u.id === 'locker') { P.hid = 'locker'; P.hidden = true; P.yaw = u.face; look.yaw = u.face; p.x = clamp(p.x, u.x - u.r + 0.5, u.x + u.r - 0.5); p.z = u.z; fx('tap', p); }
  else if (u.id === 'seat') { P.hid = 'seat'; P.pose = 'sit'; P.write = true; p.set(u.s.x, 0, u.s.z); P.yaw = u.s.yaw; look.yaw = u.s.yaw; P.spd = 0; const seen = G.npcs.some((c) => c.st === 'chase' && c.sees); if (!seen) pop('So innocent'); else { P.hid = null; P.pose = 'stand'; pop('They saw you sit down!'); } }
  else if (u.id === 'scooter') { P.ride = u.s; P.pose = 'ride'; p.set(u.s.x, 0, u.s.z); look.yaw = u.s.yaw; fx('ding', p); } else if (u.id === 'off') dismount();
  else if (u.id === 'alarm') { G.alarm = 26; prank('Fire alarm!', 300, 8); did('alarm'); } else if (u.id === 'tap') { G.flood = 0.01; flood.visible = true; fx('water', p); prank('Splish splash', 200, 6); did('flood'); }
  else if (u.id === 'pa') { G.pa = 22; pop('You are live! Play a sound', 1); fx('ding', null); }
}
function dismount() { const s = P.ride; if (!s) return; P.ride = null; P.pose = 'stand'; s.v = 0; s.roll = 0.16; s.steer = 0.4; cars.drawScooter(s, 0); P.pos.x += Math.cos(s.yaw) * 0.55; P.pos.z -= Math.sin(s.yaw) * 0.55; }

/* ---------- score and missions ---------- */
const MISSIONS = [['pie', 'Pie a teacher in the face', 1], ['behind', 'Blast a sound right behind a teacher', 1], ['locker', 'Lose a teacher who is chasing you', 1], ['alarm', 'Pull the fire alarm', 1], ['slip', 'Make people slip on bananas', 3], ['fight', 'Start a food fight in the cafeteria', 1], ['window', 'Smash windows with the football', 5], ['car', "Egg the principal's red car", 5], ['basket', 'Score a basket with the football', 1], ['flood', 'Flood the toilets', 1], ['stink', "Stink bomb the principal's office", 1], ['roof', 'Hit someone from the school roof', 1], ['pa', 'Play a sound on the school speakers', 1], ['ram', 'Bump people with the e-scooter', 3]];
const prog = store('prog') || {}; let best = store('best') || 0;
function lists() { const open = MISSIONS.filter((m) => (prog[m[0]] || 0) < m[2]), line = (m) => m[1] + (m[2] > 1 ? ` ${Math.min(m[2], prog[m[0]] || 0)}/${m[2]}` : ''); const li = (m, d) => { const e = document.createElement('li'); e.textContent = line(m); if (d) e.className = 'done'; return e; }; $('todo').replaceChildren(...(open.length ? open.slice(0, 3).map((m) => li(m)) : [Object.assign(document.createElement('li'), { textContent: 'Every prank done. Legend.' })])); $('m-list').replaceChildren(...MISSIONS.map((m) => li(m, !open.includes(m)))); }
function did(id, n = 1) { const m = MISSIONS.find((q) => q[0] === id), was = prog[id] || 0; if (was >= m[2]) return; prog[id] = was + n; store('prog', prog); lists(); if (prog[id] >= m[2]) { G.score += 500; pop('Prank complete +500', 1); fx('win', null); if (MISSIONS.every((q) => (prog[q[0]] || 0) >= q[2])) setTimeout(() => pop('LEGEND OF THE SCHOOL', 1), 1500); } }
function pop(t, big) { const d = document.createElement('div'); d.textContent = t; if (big) d.className = 'big'; $('pops').append(d); while ($('pops').children.length > 4) $('pops').firstChild.remove(); setTimeout(() => d.remove(), 1900); }
function points(t, n) { G.combo = Math.min(8, G.combo + 1); G.comboT = 6; const m = 1 + Math.floor(G.combo / 3), v = Math.round(n * m); G.score += v; if (G.score > best) store('best', best = G.score); pop(`${t} +${v}${m > 1 ? ' x' + m : ''}`); }
function prank(t, n, loud) { points(t, n); return ai.witness(P.pos, loud); }
function event(type, e) {
  if (type === 'hit') {
    const { c, item: T, head, owner } = e; if (T.id === 'pie' && head) c.pie = 6; if (c === P) { shake = 0.35; fx('ouch', null, 0.6); return; } if (T.splat) c.spd = 0;
    const grown = ai.adult(c), down = (T.id === 'ball' && head) || (T.id === 'chicken' && head); if (down) ai.knock(c, 2.2); else if (c.role === 'town') { c.scare = 5; fx('hey', c.pos); } else if (!grown) fx('ouch', c.pos, 0.5);
    if (owner !== P) return; const cafe = c.pos.x > 0 && c.pos.x < 24 && c.pos.z > 2 && c.pos.z < 12; points(head ? 'Headshot' : `${T.n} hit`, T.pts * (head ? 2 : 1) * (grown ? 1.5 : 1));
    if (grown) { if (T.id === 'pie' && head) did('pie'); if (!down && c.st !== 'chase') { c.angryIn = c.pie > 0 ? 0 : 0.7; c.pose = 'stand'; c.moving = false; if (c.pie > 0) { ai.investigate(c, P.pos.x, P.pos.z); c.wait = 3.2; c.pose = 'gag'; } fx('hey', c.pos); } } else if (cafe && c.role === 'student' && G.phase === 'break' && G.fight <= 0) { G.fight = 28; pop('FOOD FIGHT!', 1); did('fight'); }
    if (P.pos.y > 3) did('roof'); ai.witness(P.pos, 5);
  } else if (type === 'miss') { if (e.owner === P) ai.witness(e.p, e.item.id === 'paper' ? 3 : 6); }
  else if (type === 'window') { if (e.owner === P) { points('Smash!', 120); did('window'); ai.witness(e.p, 22); } } else if (type === 'car') { if (e.owner === P && e.car.id && e.item.id === 'egg') { points('Egged the boss', 80); did('car'); } }
  else if (type === 'stink') { if (e.owner === P) { points('Stink bomb', 100); if (e.p.x > 24 && e.p.x < 36 && e.p.z > 2 && e.p.z < 12) did('stink'); ai.witness(e.p, 7); } } else if (type === 'basket') { points('Swish!', 200); did('basket'); }
  else if (type === 'slip') { points('Slipped!', 150); did('slip'); } else if (type === 'chase') { pop(`${e.name} is after you!`); escapeOk = true; } else if (type === 'lost') { if (!G.npcs.some((c) => c.st === 'chase') && escapeOk) { escapeOk = false; points('Got away', 250); did('locker'); } }
  else if (type === 'npcThrow') items.throwAt(pick([0, 1, 3, 2]), e.c.headP, e.foe.headP, 10, e.c); else if (type === 'caught') caught(e);
}
function caught(c) { if (G.mode !== 'play') return; G.mode = 'caught'; const lose = Math.round(G.score * 0.15); G.score -= lose; G.combo = 0; stopClips(); fx('caught', null); $('fade').firstChild.textContent = 'Detention!'; $('fade').lastChild.textContent = `${c.name} got you. You lost ${lose} points.`; $('fade').classList.add('on'); setTimeout(() => { dismount(); ai.calmAll(); G.heat = 0; G.chased = false; escapeOk = false; P.hid = null; P.hidden = false; P.pose = 'stand'; P.pos.set(27, 0, 8); P.yaw = look.yaw = -Math.PI / 2; const b = G.npcs.find((q) => q.role === 'principal'); if (Math.hypot(b.pos.x - 27, b.pos.z - 8) < 6) { b.pos.set(0, 0, 0); b.st = 'back'; } $('fade').classList.remove('on'); G.mode = 'play'; }, 2600); }
function noise(s) {
  if (G.mode !== 'play') return; snd = s; const speakers = G.pa > 0; playSound(s, null, 1); if (cool > 0) return; cool = 0.7;
  if (speakers) { G.party = 14; G.pa = 0; points('The whole school heard that', 400); did('pa'); ai.witness(P.pos, 9); return; }
  const near = G.npcs.find((c) => ai.adult(c) && c.st !== 'chase' && !c.sees && Math.hypot(c.pos.x - P.pos.x, c.pos.z - P.pos.z) < 4), crowd = G.npcs.filter((c) => !ai.adult(c) && Math.hypot(c.pos.x - P.pos.x, c.pos.z - P.pos.z) < 13).length; if (near) did('behind');
  if (near || crowd) prank(near ? 'Right behind them' : s.n, near ? 150 : 15 + crowd * 8, 11); else ai.witness(P.pos, 11);
}
/* ---------- throwing ---------- */
const V = () => new THREE.Vector3(), dir = V(), tmp = V(), aimP = V();
function aim() {
  dir.set(Math.sin(look.yaw) * Math.cos(look.pitch), Math.sin(look.pitch), Math.cos(look.yaw) * Math.cos(look.pitch)); const o = cam.position, r = raycast(o.x, o.y, o.z, dir.x * 60, dir.y * 60, dir.z * 60); let t = r ? r.t * 60 : dir.y < 0 ? Math.min(60, -o.y / dir.y) : 60; aimP.copy(o).addScaledVector(dir, t);
  let bs = document.body.classList.contains('touch') ? 0.13 : 0.045; for (const c of G.npcs) { if (c.hidden) continue; tmp.copy(c.headP).sub(o); const d = tmp.length(); if (d > 38 || d > t + 1.5) continue; const a = Math.acos(clamp(tmp.dot(dir) / d, -1, 1)); if (a < bs + 0.12 / d) { bs = a; aimP.copy(c.headP); const fl = d / 17; aimP.x += Math.sin(c.yaw) * c.spd * fl; aimP.z += Math.cos(c.yaw) * c.spd * fl; } } return aimP;
}
function toss() { if (G.mode !== 'play' || cool > 0 || P.hid === 'locker' || P.lie > 0) return; if (P.hid) use(); cool = 0.42; P.throwT = 1; P.turnT = 0.5; const from = V().set(P.pos.x + Math.sin(look.yaw) * 0.35 - Math.cos(look.yaw) * 0.25, P.pos.y + 1.5, P.pos.z + Math.cos(look.yaw) * 0.35 + Math.sin(look.yaw) * 0.25); const w = raycast(P.pos.x, P.pos.y + 1.5, P.pos.z, from.x - P.pos.x, 0, from.z - P.pos.z); if (w) from.set(P.pos.x, P.pos.y + 1.5, P.pos.z); items.throwAt(item, from, aim(), ITEMS[item].id === 'ball' ? 19 : 17, P); }

/* ---------- input ---------- */
const keys = new Set(), touch = { x: 0, y: 0, on: false }; let locked = false, noLock = false;
const picked = (i) => { item = (i + ITEMS.length) % ITEMS.length; [...$('bar').children].forEach((b, j) => b.classList.toggle('on', j === item)); };
addEventListener('keydown', (e) => { if (e.repeat || e.target.tagName === 'INPUT') return; if (G.mode !== 'play') { if (e.code === 'Escape' && G.mode === 'pause') play(); return; } keys.add(e.code); const c = e.code; if (c.startsWith('Digit')) picked(+c[5] - 1); else if (c === 'Space') { e.preventDefault(); jump(); } else if (c === 'KeyE') use(); else if (c === 'KeyQ') noise(snd); else if (c === 'KeyF' || c === 'Tab') { e.preventDefault(); board(); } else if (c === 'KeyV') look.fp = !look.fp; else if (c === 'Escape' || c === 'KeyP') { if (!$('sounds').hidden) board(); else pause(); } });
addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear()); addEventListener('contextmenu', (e) => e.preventDefault());
const turn = (dx, dy, k) => { look.yaw -= dx * k; look.pitch = clamp(look.pitch - dy * k, -1.25, 1.1); };
const lock = () => { if (noLock || document.body.classList.contains('touch')) return; try { const r = canvas.requestPointerLock(); r?.catch?.(() => { noLock = true; }); } catch { noLock = true; } };
document.addEventListener('pointerlockchange', () => { const was = locked; locked = document.pointerLockElement === canvas; if (was && !locked && G.mode === 'play' && $('sounds').hidden) pause(); }); document.addEventListener('pointerlockerror', () => { noLock = true; });
document.addEventListener('mousemove', (e) => { if (locked && G.mode === 'play') turn(e.movementX, e.movementY, 0.0023); });
let drag = null, stick = null, lookId = null;
canvas.addEventListener('pointerdown', (e) => {
  if (G.mode !== 'play') return; if (!$('sounds').hidden) { board(); return; }
  if (e.pointerType === 'mouse') { if (locked) { if (e.button === 0) toss(); } else if (noLock) drag = { x: e.clientX, y: e.clientY, m: 0 }; else lock(); return; }
  document.body.classList.add('touch'); if (e.clientX < innerWidth * 0.45 && !stick) { stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; $('stick').style.transform = `translate(${e.clientX}px,${e.clientY}px)`; $('stick').firstChild.style.transform = ''; $('stick').classList.add('on'); } else if (lookId === null) { lookId = e.pointerId; drag = { x: e.clientX, y: e.clientY, m: 0 }; }
});
addEventListener('pointermove', (e) => {
  if (stick && e.pointerId === stick.id) { let dx = e.clientX - stick.x, dy = e.clientY - stick.y; const d = Math.hypot(dx, dy), k = Math.min(1, 52 / (d || 1)); dx *= k; dy *= k; touch.x = dx / 52; touch.y = -dy / 52; $('stick').firstChild.style.transform = `translate(${dx}px,${dy}px)`; return; }
  if (drag && (e.pointerType === 'mouse' || e.pointerId === lookId)) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.m += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY; turn(dx, dy, e.pointerType === 'mouse' ? 0.005 : 0.0062); }
});
const up = (e) => { if (stick && e.pointerId === stick.id) { stick = null; touch.x = touch.y = 0; $('stick').classList.remove('on'); } else if (e.pointerId === lookId) { lookId = null; drag = null; } else if (drag && e.pointerType === 'mouse') { if (drag.m < 6) toss(); drag = null; } }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
canvas.addEventListener('wheel', (e) => { if (G.mode === 'play') picked(item + Math.sign(e.deltaY)); }, { passive: true });
const press = (id, f) => $(id).addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); f(); }); press('t-throw', toss); press('t-jump', jump); press('t-use', use); press('t-snd', () => noise(snd)); $('b-snd').onclick = board; $('b-pause').onclick = pause; $('s-close').onclick = board;
if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');
function jump() { if (P.ride || P.hid || G.mode !== 'play') return; if (P.ground) { P.vy = 4.9; P.ground = false; fx('jump', null); } }
function board() { const h = $('sounds').hidden; $('sounds').hidden = !h; if (h) { keys.clear(); renderSounds(); document.exitPointerLock?.(); } else lock(); }
function renderSounds() { $('s-list').replaceChildren(...sounds().flatMap((s) => { const b = document.createElement('button'); b.textContent = s.n; if (s === snd) b.classList.add('on'); if (s.id) b.classList.add('mine'); b.onclick = () => { noise(s); renderSounds(); }; if (!s.id) return [b]; const x = document.createElement('button'); x.textContent = 'Remove'; x.setAttribute('aria-label', 'Remove ' + s.n); x.onclick = () => { removeMine(s); if (snd === s) snd = sounds()[0]; renderSounds(); }; return [b, x]; })); }
$('s-file').onchange = async (e) => { const f = [...e.target.files]; let ok = true; for (const q of f) ok = await addMine({ n: q.name.replace(/\.\w+$/, '').replace(/[-_]+/g, ' ').slice(0, 24), blob: q }) && ok; $('s-msg').textContent = ok ? `Added ${f.length}.` : 'Added, but this browser will forget them when you close the page.'; e.target.value = ''; renderSounds(); };

/* ---------- menu ---------- */
function play() { wake(); if (G.mode === 'menu') fx('bell', null, 0.7); G.mode = 'play'; document.body.classList.add('play'); $('play').blur(); lock(); }
function pause() { if (G.mode !== 'play') return; G.mode = 'pause'; keys.clear(); stopClips(); document.body.classList.remove('play'); $('sounds').hidden = true; $('play').textContent = 'Resume'; $('m-text').textContent = `Score ${G.score}. Best ${best}.`; document.exitPointerLock?.(); }
$('play').onclick = play; $('m-time').onclick = () => { timeName = timeName === 'day' ? 'sunset' : 'day'; store('time', timeName); light.set(timeName); names(); }; $('m-gfx').onclick = () => { adaptive.setMode(MODES[(MODES.indexOf(quality.mode) + 1) % MODES.length]); names(); }; $('m-mute').onclick = () => { mute(!A.muted); names(); };
const cap = (s) => s[0].toUpperCase() + s.slice(1); function names() { $('m-time').textContent = 'Time: ' + cap(timeName); $('m-gfx').textContent = 'Graphics: ' + cap(quality.mode); $('m-mute').textContent = 'Sound: ' + (A.muted ? 'Off' : 'On'); }
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
$('bar').append(...thumbs().map((u, i) => { const b = document.createElement('button'), m = new Image(), s = document.createElement('small'); m.src = u; m.alt = ITEMS[i].n; b.title = ITEMS[i].n; s.textContent = i + 1; b.append(m, s); b.addEventListener('pointerdown', (e) => { e.stopPropagation(); picked(i); pop(ITEMS[i].n); }); return b; })); picked(0); lists(); names(); loadMine();

/* ---------- player ---------- */
function movePlayer(dt) {
  let mx = touch.x, my = touch.y; if (keys.has('KeyW') || keys.has('ArrowUp')) my += 1; if (keys.has('KeyS') || keys.has('ArrowDown')) my -= 1; if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1; if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1; let l = Math.hypot(mx, my); if (l > 1) { mx /= l; my /= l; l = 1; } const p = P.pos;
  if (P.ride) return ride(dt, mx, my); if (P.hid) { P.spd = 0; if (P.hid === 'seat' && l > 0.6) use(); return; }
  const sprint = l > 0.1 && P.stam > 0.02 && !P.tired && (keys.has('ShiftLeft') || keys.has('ShiftRight') || Math.hypot(touch.x, touch.y) > 0.97); P.stam = clamp(P.stam + (sprint ? -dt / 6 : dt / 5), 0, 1); if (P.stam <= 0.02) P.tired = true; if (P.stam > 0.3) P.tired = false; let sp = (sprint ? 6.9 : 4) * l; if (G.flood > 0 && inFlood(p)) sp *= 0.75;
  const f = [Math.sin(look.yaw), Math.cos(look.yaw)], wx = (f[0] * my - f[1] * mx) / (l || 1) * sp, wz = (f[1] * my + f[0] * mx) / (l || 1) * sp, a = Math.min(1, dt * (P.ground ? 12 : 3)); P.vx += (wx - P.vx) * a; P.vz += (wz - P.vz) * a;
  const ox = p.x, oz = p.z, n = Math.ceil(Math.hypot(P.vx, P.vz) * dt / 0.12) || 1; let fl = 0; for (let i = 0; i < n; i++) { p.x += P.vx * dt / n; p.z += P.vz * dt / n; fl = collide(p, 0.27, 1.6, P.ground ? 0.4 : 0.15); } for (const c of G.npcs) { if (c.lie > 0 || c.pose === 'sit' || c.st === 'chase') continue; const dx = p.x - c.pos.x, dz = p.z - c.pos.z, d = Math.hypot(dx, dz); if (d < 0.48 && d > 1e-3 && Math.abs(p.y - c.pos.y) < 1.5) { p.x += dx / d * (0.48 - d); p.z += dz / d * (0.48 - d); } }
  bounds(p); P.vy -= 14 * dt; let ny = p.y + P.vy * dt; if (P.vy > 0) { const h = raycast(p.x, p.y + 1.5, p.z, 0, 0.2 + P.vy * dt, 0); if (h) { P.vy = 0; ny = p.y; } }
  if (ny <= fl || (P.ground && P.vy <= 0 && p.y - fl < 0.42)) { if (!P.ground && P.vy < -6) { fx('thud', null); shake = 0.2; } const up2 = fl - p.y; p.y = Math.abs(up2) < 0.45 && P.ground ? p.y + up2 * Math.min(1, dt * 16) : fl; P.vy = 0; P.ground = true; } else { p.y = ny; P.ground = false; }
  const real = Math.hypot(p.x - ox, p.z - oz) / dt; P.spd += (Math.min(real, 7.5) - P.spd) * Math.min(1, dt * 12); P.pose = P.ground ? 'stand' : 'air'; P.turnT = Math.max(0, (P.turnT || 0) - dt); if (P.turnT > 0 || look.fp) P.yaw += angDiff(look.yaw, P.yaw) * Math.min(1, dt * 20); else if (l > 0.1) P.yaw += angDiff(Math.atan2(P.vx, P.vz), P.yaw) * Math.min(1, dt * 11); P.look = clamp(angDiff(look.yaw, P.yaw), -0.9, 0.9) * (Math.abs(angDiff(look.yaw, P.yaw)) < 2 ? 1 : 0);
  stepT -= P.spd * dt; if (stepT < 0 && P.ground && P.spd > 1) { stepT = 1.35; fx('step', null, 0.7); }
}
const bounds = (p) => { p.x = clamp(p.x, -108, 108); p.z = clamp(p.z, -96, 104); const w = world.pond, d = Math.hypot(p.x - w.x, p.z - w.z); if (d < w.r + 0.4) { p.x = w.x + (p.x - w.x) / d * (w.r + 0.4); p.z = w.z + (p.z - w.z) / d * (w.r + 0.4); } }, inFlood = (p) => Math.hypot(p.x - flood.position.x, p.z + 7.9) < flood.scale.x;
function ride(dt, mx, my) {
  const s = P.ride, p = P.pos, want = my > 0 ? 12.5 * my : my * 3; s.v += (want - s.v) * Math.min(1, dt * (my < -0.1 && s.v > 0 ? 3.5 : my > 0 ? 0.75 : 0.9)); s.steer += (-mx * 0.55 / (1 + Math.abs(s.v) * 0.09) - s.steer) * Math.min(1, dt * 7); s.yaw += s.steer * s.v * dt / 1.15; s.roll += (-s.steer * s.v * 0.055 - s.roll) * Math.min(1, dt * 7);
  const ox = p.x, oz = p.z; for (let i = 0; i < 4; i++) { p.x += Math.sin(s.yaw) * s.v * dt / 4; p.z += Math.cos(s.yaw) * s.v * dt / 4; p.y += (collide(p, 0.36, 1.7, 0.19) - p.y) * Math.min(1, dt * 5); } bounds(p); const real = Math.hypot(p.x - ox, p.z - oz) / dt; if (real < Math.abs(s.v) * 0.5 && Math.abs(s.v) > 5) { fx('thud', null); shake = 0.5; s.v *= -0.25; }
  else if (real < Math.abs(s.v) * 0.7) s.v *= 0.9; for (const c of G.npcs) if (c.lie <= 0 && Math.abs(s.v) > 4 && Math.hypot(c.pos.x - p.x, c.pos.z - p.z) < 0.75) { ai.knock(c, 2.8); points('Coming through!', 130); did('ram'); ai.witness(p, 9); s.v *= 0.8; shake = 0.25; }
  s.x = p.x; s.z = p.z; s.y = p.y; P.yaw = s.yaw; P.spd = Math.abs(s.v); P.roll = s.roll; P.look = 0; p.y += 0; cars.drawScooter(s, dt); if (!drag && !locked) look.yaw += angDiff(s.yaw, look.yaw) * Math.min(1, dt * 2.5); else look.yaw += angDiff(s.yaw, look.yaw) * Math.min(1, dt * 1.2 * Math.min(1, Math.abs(s.v) / 5));
}

/* ---------- camera ---------- */
const camP = V(), head = V(); let camD = 3.4;
function camera(dt) {
  if (G.mode === 'menu') { const t = performance.now() / 1000 * 0.05 + 0.5, a = Math.sin(t) * 0.75 + 0.15; cam.position.set(Math.sin(a) * 58 - 6, 13 + Math.sin(t * 1.3) * 3, Math.cos(a) * 52 + 2); cam.lookAt(innerWidth > 800 ? -14 : -4, 2, 4); return; }
  const inside = inSchool(P.pos.x, P.pos.z) && P.pos.y < 3, rx = -Math.cos(look.yaw), rz = Math.sin(look.yaw); head.set(P.pos.x, P.pos.y + (P.hid === 'seat' ? 1.25 : P.ride ? 1.75 : 1.52), P.pos.z); dir.set(Math.sin(look.yaw) * Math.cos(look.pitch), Math.sin(look.pitch), Math.cos(look.yaw) * Math.cos(look.pitch));
  if (P.hid === 'locker') { cam.position.set(head.x + dir.x * 0.1, head.y, head.z + Math.cos(P.yaw) * 0.1); cam.lookAt(cam.position.x + dir.x, cam.position.y + dir.y, cam.position.z + dir.z); return; }
  if (look.fp && !P.ride) { cam.position.set(head.x + Math.sin(P.yaw) * 0.12, head.y + 0.06, head.z + Math.cos(P.yaw) * 0.12); } else {
    const want = P.ride ? 4.4 : inside ? 2.5 : 3.5, so = P.ride ? 0 : 0.5, sr = raycast(head.x, head.y, head.z, rx * (so + 0.2), 0, rz * (so + 0.2)), s = sr ? Math.max(0, sr.t * (so + 0.2) - 0.2) : so; const bx = head.x + rx * s, bz = head.z + rz * s, r = raycast(bx, head.y, bz, -dir.x * (want + 0.25), -dir.y * (want + 0.25), -dir.z * (want + 0.25), (c) => c.thin), d = Math.max(0.35, r ? r.t * (want + 0.25) - 0.25 : want); camD = d < camD ? d : camD + (d - camD) * Math.min(1, dt * 5); cam.position.set(bx - dir.x * camD, Math.max(0.2, head.y - dir.y * camD), bz - dir.z * camD);
  }
  shake = Math.max(0, shake - dt); if (shake > 0) { cam.position.x += Math.sin(G.time * 71) * shake * 0.12; cam.position.y += Math.sin(G.time * 83) * shake * 0.12; } cam.lookAt(cam.position.x + dir.x, cam.position.y + dir.y, cam.position.z + dir.z); P.hidden = (look.fp && !P.ride) || camD < 0.6; const fov = 62 + (P.ride ? clamp(P.spd - 5, 0, 8) * 1.4 : clamp(P.spd - 5, 0, 2) * 2); cam.fov += (fov - cam.fov) * Math.min(1, dt * 5); cam.updateProjectionMatrix();
}
/* ---------- marks over heads, minimap, HUD ---------- */
const mark = (t, bg, fg) => { const c = document.createElement('canvas'); c.width = c.height = 96; const k = c.getContext('2d'); k.fillStyle = bg; k.beginPath(); k.roundRect(10, 6, 76, 70, 20); k.fill(); k.beginPath(); k.moveTo(36, 74); k.lineTo(60, 74); k.lineTo(48, 92); k.fill(); k.fillStyle = fg; k.font = '58px "Lilita One",Impact'; k.textAlign = 'center'; k.fillText(t, 48, 62); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; return new THREE.SpriteMaterial({ map: x, toneMapped: false, fog: false }); }, MK = { chase: mark('!', '#e0263c', '#fff'), look: mark('?', '#ffc42e', '#2b1b12') }, sprites = Array.from({ length: 9 }, () => { const s = new THREE.Sprite(MK.look); s.visible = false; scene.add(s); return s; });
function marks() { let i = 0; for (const c of G.npcs) if (ai.adult(c) && MK[c.st] && i < 9 && c.lie <= 0) { const s = sprites[i++]; s.visible = true; s.material = MK[c.st]; s.position.copy(c.headP); s.position.y += 0.48; s.scale.setScalar(0.42); } for (; i < 9; i++) sprites[i].visible = false; }
const plan = document.createElement('canvas'), PS = 4; plan.width = 230 * PS; plan.height = 230 * PS; { const k = plan.getContext('2d'), R = (c, x0, x1, z0, z1) => { k.fillStyle = c; k.fillRect((x0 + 115) * PS, (z0 + 105) * PS, (x1 - x0) * PS, (z1 - z0) * PS); }; R('#7fa85a', -115, 115, -105, 125); for (const z of [-58, 56]) R('#6b7076', -74, 74, z - 4, z + 4); for (const x of [-70, 70]) R('#6b7076', x - 4, x + 4, -58, 56); R('#d3cdbf', -39, 39, -26, 16); R('#d3cdbf', -9, -3, 16, 50); R('#6b7076', 16, 54, 18, 50); R('#93c06a', -51, -5, -44, -28); R('#f2ead6', -36, 36, -12, 12); R('#f2ead6', 12, 36, -22, -2); R('#ffe9b8', -36, 36, -2, 2); k.fillStyle = '#3f8aa3'; k.beginPath(); k.arc(133 * PS, 193 * PS, 9 * PS, 0, 7); k.fill(); for (const c of G.colliders) if (c.y0 < 1 && c.y1 > 1.2 && !c.moving) R(c.car ? '#8b9299' : c.glass ? '#8fd0e6' : '#4d3a33', c.x0, c.x1, c.z0, c.z1); k.fillStyle = '#1d2a30'; k.font = '800 12px Nunito,sans-serif'; k.textAlign = 'center'; for (const [n, x, z] of [...PLACES, ['Maths', -30, -7], ['Science', -18, -7], ['Music', 6, -7], ['History', -30, 7], ['Art', -18, 7]]) k.fillText(n, (x + 115) * PS, (z + 105) * PS + 4); }
const mk = $('map').getContext('2d');
function minimap() { const z = P.ride ? 1.1 : 1.6, x = P.pos.x, y = P.pos.z; mk.save(); mk.clearRect(0, 0, 300, 300); mk.beginPath(); mk.arc(150, 150, 147, 0, 7); mk.clip(); mk.fillStyle = '#7fa85a'; mk.fillRect(0, 0, 300, 300); mk.translate(150, 150); mk.rotate(look.yaw - Math.PI); mk.scale(z, z); mk.translate(-(x + 115) * PS, -(y + 105) * PS); mk.drawImage(plan, 0, 0); const dot = (a, b, r, c) => { mk.fillStyle = c; mk.beginPath(); mk.arc((a + 115) * PS, (b + 105) * PS, r, 0, 7); mk.fill(); }; for (const s of cars.scooters) dot(s.x, s.z, 3.5, '#35c4ff'); for (const c of G.npcs) if (Math.abs(c.pos.x - x) < 40 && Math.abs(c.pos.z - y) < 40) { if (ai.adult(c)) { mk.fillStyle = c.st === 'chase' ? '#e0263c66' : '#ffffff70'; mk.beginPath(); const a = Math.PI / 2 - c.yaw - c.look, px = (c.pos.x + 115) * PS, py = (c.pos.z + 105) * PS; mk.moveTo(px, py); mk.arc(px, py, 26, a - 0.9, a + 0.9); mk.fill(); dot(c.pos.x, c.pos.z, 4.2, c.st === 'chase' ? '#e0263c' : '#7a1f8a'); } else dot(c.pos.x, c.pos.z, 2.4, '#ffffff'); } mk.restore(); mk.save(); mk.translate(150, 150); mk.fillStyle = '#ffc42e'; mk.strokeStyle = '#1d2a30'; mk.lineWidth = 3; mk.beginPath(); mk.moveTo(0, -13); mk.lineTo(9, 10); mk.lineTo(0, 5); mk.lineTo(-9, 10); mk.closePath(); mk.fill(); mk.stroke(); mk.restore(); mk.lineWidth = 6; mk.strokeStyle = '#fff'; mk.beginPath(); mk.arc(150, 150, 146, 0, 7); mk.stroke(); }
let hudT = 0; const text = (e, t) => { if (e.textContent !== t) e.textContent = t; };
function hud(dt) {
  minimap(); if ((hudT -= dt) > 0) return; hudT = 0.1; const ch = G.npcs.some((c) => c.st === 'chase'), see = G.npcs.some((c) => c.sees), chip = $('chip'); text($('score'), G.score.toLocaleString('en')); const t = Math.max(0, Math.ceil(G.phaseT)); text($('clock'), G.alarm > 0 ? 'Fire drill' : `${G.phase === 'class' ? 'Lesson' : 'Break'} ${t / 60 | 0}:${String(t % 60).padStart(2, '0')}`); chip.className = ch ? 'chase' : P.hid ? 'hid' : see ? 'watch' : ''; text(chip, ch ? 'Run!' : P.hid ? 'Hidden' : see ? 'A teacher is watching' : 'Unseen'); const u = nearest(), tc = document.body.classList.contains('touch'); text($('ctx'), u ? (tc ? u.label : 'E  ' + u.label) : G.pa > 0 ? 'Speakers are live: play a sound' : ''); $('t-use').classList.toggle('on', !!u); $('stam').classList.toggle('on', P.stam < 0.98); $('stam').firstChild.style.transform = `scaleX(${P.stam})`;
}
/* ---------- loop ---------- */
function rules(dt) {
  G.time += dt; cool = Math.max(0, cool - dt); G.phaseT -= dt; if (G.comboT > 0 && (G.comboT -= dt) <= 0) G.combo = 0; if (G.phaseT <= 0) { G.phase = G.phase === 'class' ? 'break' : 'class'; G.phaseT = 80; fx('bell', null, 0.7); pop(G.phase === 'break' ? 'Break time!' : 'Back to lessons'); }
  for (const k of ['alarm', 'party', 'fight', 'pa']) if (G[k] > 0) G[k] = Math.max(0, G[k] - dt); if (G.alarm > 0) { G.beep = (G.beep || 0) - dt; if (G.beep < 0) { G.beep = 1; fx('alarm', { x: -11, z: 0 }, 1, 40); } } beacon.material.emissive.setHex(G.alarm > 0 && Math.sin(G.time * 12) > 0 ? 0xff2020 : 0);
  if (G.flood > 0) { G.flood += dt; const r = Math.min(4.6, 0.4 + G.flood * 0.35); flood.scale.set(r, 1, r); flood.position.x = -0.4 - r; if (G.flood > 70) { G.flood = 0; flood.visible = false; } } if (!G.npcs.some((c) => c.st === 'chase')) G.heat = Math.max(0, G.heat - dt * 0.12);
}
function frame(dt) {
  if (G.mode === 'play' || G.mode === 'menu' || G.mode === 'caught') { if (G.mode !== 'menu') rules(dt); else G.time += dt; if (G.mode === 'play') movePlayer(dt); ai.updateAI(dt); cars.update(dt); const hold = G.mode === 'play' && P.throwT < 0.75 && cool < 0.2 && !P.ride && P.hid !== 'locker' && !P.hidden ? { k: item, p: P.hand, yaw: P.yaw } : null; P.holding = !!hold; people.update(dt, G.time, cam.position); items.update(dt, hold); marks(); }
  camera(dt); A.setEars(cam.position.x, cam.position.z, look.yaw); const f = G.mode === 'menu' ? { x: -6, z: 14 } : P.pos; light.follow(f, G.mode !== 'menu' && inSchool(f.x, f.z) && f.y < 3, dt); if (G.mode === 'play') hud(dt); if (!window.game.skip) post.render(dt);
}
function resize() { const w = innerWidth, h = innerHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); post.setSize(); } addEventListener('resize', resize); resize();
let last = performance.now(); renderer.setAnimationLoop((t) => { if (!limiter.shouldDraw(t) || window.game.manual) return; const dt = (t - last) / 1000; last = t; adaptive.sample(dt); frame(Math.min(0.05, Math.max(0.001, dt))); });
window.game = { G, P, look, items, cars, world, ai, frame, play, pause, use, toss, noise, picked, sounds, prog, adaptive, renderer, cam, manual: false };
