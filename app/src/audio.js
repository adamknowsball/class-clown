import { G, clamp, rnd } from './state.js';

// All sound: built-in synth effects, bundled MP3 clips, and the player's own clips.
let ac, master, ears = { x: 0, z: 0, yaw: 0 };
export const A = { muted: false, setEars(x, z, yaw) { ears = { x, z, yaw }; } };
export function wake() { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0.6; const cp = ac.createDynamicsCompressor(); master.connect(cp).connect(ac.destination); CLIPS.forEach(load); } if (ac.state !== 'running') ac.resume(); }
export function mute(m) { A.muted = m; if (master) master.gain.value = m ? 0 : 0.6; for (const c of live) if (c.el) c.el.muted = m; }

// Output node placed in the world: quieter with distance, panned left / right.
function out(pos, vol = 1, reach = 14) {
  const g = ac.createGain(), p = ac.createStereoPanner(); g.connect(p).connect(master);
  if (pos) { const dx = pos.x - ears.x, dz = pos.z - ears.z, d = Math.hypot(dx, dz); vol *= 1 / (1 + (d / reach) ** 2); if (d > 1) p.pan.value = clamp((-dx * Math.cos(ears.yaw) + dz * Math.sin(ears.yaw)) / d * 0.7, -0.7, 0.7); }
  g.gain.value = vol; return g;
}
function env(o, t, d, v) { const n = ac.createGain(); n.gain.setValueAtTime(0.0001, t); n.gain.linearRampToValueAtTime(v, t + 0.012); n.gain.setValueAtTime(v, t + d * 0.6); n.gain.exponentialRampToValueAtTime(0.0001, t + d); n.connect(o); return n; }
function tone(o, type, pts, d, v = 0.4, at = 0, wob = 0, wr = 0) {
  const t = ac.currentTime + at, s = ac.createOscillator(); s.type = type; s.frequency.setValueAtTime(pts[0], t); pts.slice(1).forEach((f, i) => s.frequency.linearRampToValueAtTime(f, t + d * (i + 1) / (pts.length - 1)));
  if (wob) { const l = ac.createOscillator(), m = ac.createGain(); l.type = 'square'; l.frequency.value = wr; m.gain.value = wob; l.connect(m).connect(s.frequency); l.start(t); l.stop(t + d); }
  s.connect(env(o, t, d, v)); s.start(t); s.stop(t + d + 0.02);
}
let nb; function noise(o, d, f, q = 1, v = 0.5, at = 0, type = 'bandpass') {
  if (!nb) { nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
  const t = ac.currentTime + at, s = ac.createBufferSource(), k = ac.createBiquadFilter(); s.buffer = nb; s.loop = true; k.type = type; k.frequency.value = f; k.Q.value = q; s.connect(k).connect(env(o, t, d, v)); s.start(t, Math.random()); s.stop(t + d + 0.02);
}
const voice = (o, base, n, v, type = 'sawtooth') => { for (let i = 0; i < n; i++) { const f = base * rnd(0.85, 1.25), t = ac.currentTime + i * 0.17, s = ac.createOscillator(), k = ac.createBiquadFilter(); s.type = type; s.frequency.setValueAtTime(f, t); s.frequency.linearRampToValueAtTime(f * rnd(0.8, 1.1), t + 0.14); k.type = 'bandpass'; k.frequency.value = rnd(600, 1500); k.Q.value = 2; s.connect(k).connect(env(o, t, 0.15, v)); s.start(t); s.stop(t + 0.2); } };

const FX = {
  throw: (o) => noise(o, 0.18, 1500, 0.7, 0.25), splat: (o) => { noise(o, 0.25, 420, 0.8, 0.9); tone(o, 'sine', [190, 60], 0.18, 0.5); }, tap: (o) => noise(o, 0.07, 1900, 1, 0.45), thud: (o) => { tone(o, 'sine', [150, 50], 0.16, 0.7); noise(o, 0.1, 300, 1, 0.5); },
  squeak: (o) => tone(o, 'sine', [700, 1500, 800], 0.25, 0.4), bounce: (o) => tone(o, 'sine', [210, 90], 0.13, 0.6), glass: (o) => { noise(o, 0.5, 5200, 0.7, 0.8, 0, 'highpass'); for (let i = 0; i < 9; i++) tone(o, 'sine', [rnd(2200, 6200)], 0.12, 0.13, i * 0.045); },
  slip: (o) => { tone(o, 'sine', [300, 1100, 250], 0.4, 0.35); noise(o, 0.15, 200, 1, 0.8, 0.4); }, gas: (o) => noise(o, 2.2, 2600, 0.5, 0.35), step: (o) => noise(o, 0.05, 420, 1.4, 0.35), jump: (o) => noise(o, 0.12, 700, 1, 0.2),
  bell: (o) => { for (let i = 0; i < 26; i++) tone(o, 'square', [i % 2 ? 1320 : 1180], 0.06, 0.12, i * 0.055); }, alarm: (o) => { for (let i = 0; i < 4; i++) tone(o, 'square', [i % 2 ? 640 : 920], 0.24, 0.16, i * 0.25); }, angry: (o) => voice(o, 130, 4, 1.1), hey: (o) => voice(o, 170, 2, 1.3),
  giggle: (o) => { const b = rnd(420, 640); for (let i = 0; i < 5; i++) tone(o, 'triangle', [b * 1.15, b * 0.85], 0.09, 0.22, i * 0.13); }, ouch: (o) => tone(o, 'triangle', [520, 760, 360], 0.28, 0.35), win: (o) => [523, 659, 784, 1047].forEach((f, i) => tone(o, 'triangle', [f], 0.2, 0.3, i * 0.1)),
  caught: (o) => { [311, 294, 277].forEach((h, i) => tone(o, 'sawtooth', [h], 0.27, 0.22, i * 0.3)); tone(o, 'sawtooth', [262, 247], 1, 0.22, 0.9, 7, 6); }, honk: (o) => { tone(o, 'square', [330], 0.35, 0.16); tone(o, 'square', [415], 0.35, 0.16); }, ding: (o) => tone(o, 'sine', [1800, 1750], 0.6, 0.35), water: (o) => noise(o, 1.4, 900, 0.5, 0.5),
};
export function fx(n, pos, vol = 1, reach) { if (ac && !A.muted) FX[n](out(pos, vol, reach)); }

const BUILT = [
  { n: 'Fart', f(o) { tone(o, 'sawtooth', [120, 75, 95, 48], 0.85, 0.55, 0, 32, 27); noise(o, 0.8, 240, 1, 0.3); } }, { n: 'Burp', f(o) { tone(o, 'sawtooth', [75, 135, 110, 60], 0.65, 0.5, 0, 38, 36); noise(o, 0.6, 520, 2, 0.3); } },
  { n: 'Air horn', f(o) { [0, 0.2, 0.4].forEach((a, i) => [466, 587, 698].forEach((h) => tone(o, 'sawtooth', [h * 0.97, h], i > 1 ? 0.8 : 0.15, 0.17, a))); } }, { n: 'Boing', f(o) { tone(o, 'sine', [170, 560, 250, 470, 300], 0.7, 0.55, 0, 30, 17); } },
  { n: 'Meow', f(o) { tone(o, 'triangle', [480, 900, 820, 420], 0.75, 0.5); tone(o, 'sawtooth', [482, 904, 822, 422], 0.7, 0.07); } }, { n: 'Phone', f(o) { for (let i = 0; i < 8; i++) tone(o, 'square', [i % 2 ? 1050 : 840], 0.09, 0.2, i * 0.1 + (i > 3 ? 0.25 : 0)); } },
  { n: 'Sneeze', f(o) { tone(o, 'triangle', [280, 430], 0.28, 0.35); noise(o, 0.4, 2600, 0.6, 0.8, 0.34); } }, { n: 'Sad horn', f(o) { FX.caught(o); } },
];
// MP3s in public/sounds. Add a file there and a line here to ship a new clip.
const CLIPS = [['Vine boom', 'vine-boom'], ['Bruh', 'bruh'], ['Dry fart', 'dry-fart'], ['DJ air horn', 'dj-airhorn'], ['Among Us', 'among-us'], ['Emotional damage', 'emotional-damage'], ['Sad violin', 'sad-violin'], ['School bell', 'school-bell'], ['Windows error', 'windows-error'], ['Auugh', 'auugh']].map(([n, f]) => ({ n, clip: 1, src: `./sounds/${f}.mp3` }));
async function load(s) { try { const b = s.blob ? await s.blob.arrayBuffer() : await (await fetch(s.src || s.url)).arrayBuffer(); s.buf = await ac.decodeAudioData(b); } catch { s.buf = null; } }

export let mine = []; export const sounds = () => [...BUILT, ...CLIPS, ...mine];
let live = [];
export function stopClips() { for (const c of live) { try { c.stop(); } catch { /* already ended */ } } live = []; }
export function playSound(s, pos, vol = 1, reach = 20) {
  if (!ac || A.muted) return; if (s.f) return s.f(out(pos, vol, reach)); stopClips();
  if (s.buf) { const b = ac.createBufferSource(); b.buffer = s.buf; b.connect(out(pos, vol, reach)); b.start(0, 0, 6); live.push(b); return; }
  const a = new Audio(s.src || s.url || URL.createObjectURL(s.blob)); a.volume = 0.7; a.play().catch(() => {}); const k = setTimeout(() => a.pause(), 6000); live.push({ el: a, stop() { clearTimeout(k); a.pause(); } });
}
// The player's clips live in this browser (IndexedDB).
const db = new Promise((r) => { try { const q = indexedDB.open('class-clown', 1); q.onupgradeneeded = () => q.result.createObjectStore('s', { keyPath: 'id' }); q.onsuccess = () => r(q.result); q.onerror = () => r(null); } catch { r(null); } });
const tx = async (mode, fn) => { const d = await db; if (!d) return null; return new Promise((r) => { try { const t = d.transaction('s', mode), q = fn(t.objectStore('s')); t.oncomplete = () => r(q.result ?? true); t.onerror = t.onabort = () => r(null); } catch { r(null); } }); };
export async function loadMine() { const a = await tx('readonly', (o) => o.getAll()); if (Array.isArray(a)) mine = a.map((s) => ({ ...s, clip: 1 })); }
export async function addMine(s) { s.id = Date.now() + '-' + Math.random().toString(36).slice(2); const c = { ...s, clip: 1 }; mine.push(c); if (ac) load(c); return (await tx('readwrite', (o) => o.put(s))) !== null; }
export function removeMine(s) { mine = mine.filter((m) => m !== s); tx('readwrite', (o) => o.delete(s.id)); }
