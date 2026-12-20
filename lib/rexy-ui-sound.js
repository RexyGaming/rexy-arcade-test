// Rexy Arcade UI sounds.
//
// One set of clicks for the whole arcade, so the shell and the games sound
// like the same machine. Four of them:
//
//   select   moving onto something - a car, a poster, a row
//   click    pressing an ordinary button
//   confirm  the one that starts the thing: Go, Play, Race. Synthesised: the
//            clip that came with the set is a horn, and a horn is not what
//            picking a level sounds like. Ask for 'honk' to get it back.
//   locked   something you cannot have yet
//   unlock   ...and the moment you can (nothing uses this yet)
//
// Sound follows the same switch the games use, so turning it off in a game
// turns it off everywhere. Nothing loads until the page actually plays
// something, and nothing is ever decoded twice.
const FILES = {
  select:  'ui-select.mp3',
  click:   'ui-click.mp3',
  honk:    'ui-confirm.mp3',      // the original, kept for the asking
  locked:  'ui-locked.mp3',
  unlock:  'ui-unlock.mp3',
};
// Different libraries, different levels: bring them to roughly the same weight.
const GAIN = { select: 0.55, click: 0.60, honk: 0.70, locked: 0.65, unlock: 0.70 };

let base = 'sounds/';
let ctx = null;
const buf = {};
const loading = {};
let last = 0;

export function soundOn() {
  try { return localStorage.getItem('rexySound') !== '0'; } catch (e) { return true; }
}
// Where the files are, relative to the page asking. The shell is at the root;
// a game two folders down is not.
export function setBase(dir) { base = dir; }

function audio() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}
function load(name) {
  const c = audio();
  if (!c || buf[name] || loading[name] || !FILES[name]) return;
  loading[name] = fetch(base + FILES[name])
    .then(r => r.arrayBuffer())
    .then(b => c.decodeAudioData(b))
    .then(b => { buf[name] = b; })
    .catch(() => {});
}
// Fetch them up front so the first click is not the silent one.
export function warm() { for (const k in FILES) load(k); }

// A big switch being thrown: a dull knock with a bit of mechanism behind it,
// and the lever settling a moment later. Nothing is sampled - it is two sine
// thuds and a short hiss through a low filter.
function clunk(c, vol) {
  const t = c.currentTime, v = 0.9 * (vol == null ? 1 : vol);
  const thud = (at, f0, f1, len, g) => {
    const o = c.createOscillator(), gn = c.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(f0, at);
    o.frequency.exponentialRampToValueAtTime(f1, at + len);
    gn.gain.setValueAtTime(0.0001, at);
    gn.gain.exponentialRampToValueAtTime(g * v, at + 0.006);
    gn.gain.exponentialRampToValueAtTime(0.0001, at + len);
    o.connect(gn); gn.connect(c.destination);
    o.start(at); o.stop(at + len + 0.02);
  };
  // the mechanism: a scrape of noise under the knock
  const n = Math.round(c.sampleRate * 0.05);
  const b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
  const src = c.createBufferSource(); src.buffer = b;
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
  const g = c.createGain(); g.gain.value = 0.26 * v;
  src.connect(lp); lp.connect(g); g.connect(c.destination); src.start(t);
  thud(t,        150, 62, 0.11, 0.42);     // the lever going over
  thud(t + 0.07,  96, 54, 0.08, 0.16);     // and settling
}

export function play(name, vol) {
  if (!soundOn()) return;
  const c = audio();
  if (!c) return;
  if (name === 'confirm') {
    const now = c.currentTime;
    if (now - last < 0.035) return;
    last = now;
    return clunk(c, vol);
  }
  const b = buf[name];
  if (!b) { load(name); return; }
  // Two clicks in the same breath is a rattle, not a click.
  const now = c.currentTime;
  if (now - last < 0.035) return;
  last = now;
  const src = c.createBufferSource(); src.buffer = b;
  const g = c.createGain(); g.gain.value = (GAIN[name] || 0.6) * (vol == null ? 1 : vol);
  src.connect(g); g.connect(c.destination);
  src.start(now);
}
