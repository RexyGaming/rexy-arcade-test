// =====================================================================
//  BEN'S MAN CAVE — a garage workshop with a bar in the corner. Layout (items, guns) is levels/mancave.json.
//  The pea shooter sits on a folding workbench in the middle of the room, facing the main workbench (north).
//    North wall: long workbench with a pegboard of tools and a shelf over it; the hammer perched on its left end.
//                Axe on a nail over a chopping block with a log on it (north-east corner).
//    East wall:  open window (night garden outside), table saw with a shelf over it (a tub of nails on it).
//    South wall: metal shelving, a steel wall cabinet (3 frozen peas: the gun part's in there).
//    West wall:  dartboard cabinet (two doors), the bar (counter, back bar of spirits, REXY LIGHT neon over it).
//    Overhead:   a model railway on a shelf right round the room, model aeroplanes on strings, fluorescent tubes.
//  Secrets:
//    🪓 Axe          — shoot the nail the axe hangs on: it drops onto the log and splits it
//    🐈 Cat          — shoot the string of the Spitfire by the window: it glides out into the garden… a cat shrieks
//    ✈️ Planes       — every model aeroplane shot down
//    🚂 Derailed     — one link of the railway wobbles: shoot it out and the train comes off over the bar
//    🔥 Bar fire     — every bottle of spirits smashed, then the train crashes into the bar: it all goes up
//    🪚 Nails        — switch the table saw on, shoot the shelf over it: the tub of nails lands on the blade and
//                      nails fly into every wall
//    🎯 Bullseye     — open the dartboard doors before the nails fly: one of them hits the bullseye
//    🔨 Hammer       — shoot the football along the floor until it's under the hammer, then shoot the hammer: it
//                      bounces off the ball and sticks in the dartboard (doors open)
//    🍺 Stools       — all three bar stools knocked over
//    💡 Tubes        — every fluorescent tube shot out
//    🍻 Neon         — the REXY LIGHT neon shot out, letter by letter
// =====================================================================

let X = null;
const S = {};
const cache = new Map();
const once = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
const B = { x0: -2.6, x1: 2.6, z0: -2.2, z1: 2.2 }, H = 2.8;
const BENCH = { x0: -2.15, x1: 0.75, z0: B.z0, z1: -1.6, top: 0.9 };
const HAMMER = { x: -1.88, z: -1.6 };                 // perched on the bench's front edge
const SPOT = { x: -1.88, z: -1.47, r: 0.15 };         // where the football has to be (against the bench front)
const DART = { x: B.x0 + 0.07, y: 1.55, z: -0.95 };   // the bullseye
const AXE = { x: 1.8, z: -1.82 };                     // the chopping block
const SAW = { x: 2.2, z: 0.55, top: 0.85 };
const BAR = { cx0: -2.05, cx1: -1.6, z0: 0.7, z1: B.z1, top: 1.0, sx1: -2.38, shelves: [1.2, 1.5, 1.8] };
const RAIL = { y: 2.26, inset: 0.065, r: 0.3, speed: 0.7, looseZ: 1.45 };
const WIN = { z0: -1.45, z1: -0.25, y0: 1.2, y1: 2.0 };
const SPIRITS = /^Bottle of /;

// ---------- textures ----------
const tex = {
  concrete: X => once('concrete', () => X.canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#8e8c88'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4000; i++) { const v = 120 + Math.random() * 40 | 0; g.fillStyle = `rgba(${v},${v - 2},${v - 6},.35)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    g.fillStyle = 'rgba(60,50,40,.18)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 20 + Math.random() * 50, 10 + Math.random() * 30, Math.random() * 3, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(40,40,40,.35)'; g.lineWidth = 2; for (const p of [0, 256]) { g.beginPath(); g.moveTo(p, 0); g.lineTo(p, h); g.stroke(); g.beginPath(); g.moveTo(0, p); g.lineTo(w, p); g.stroke(); }
  }, [4, 3])),
  blocks: X => once('blocks', () => X.canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#d8d4c8'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#b8b2a4'; g.lineWidth = 3;
    for (let r = 0; r < 4; r++) { const y = r * 64; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let c = 0; c < 2; c++) { const x = c * 128 + (r % 2) * 64; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 64); g.stroke(); } }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.05})`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
  }, [6, 3])),
  peg: X => once('peg', () => X.canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#b8936a'; g.fillRect(0, 0, w, h); g.fillStyle = '#6a4e32';
    for (let y = 6; y < h; y += 12) for (let x = 6; x < w; x += 12) { g.beginPath(); g.arc(x, y, 2, 0, 7); g.fill(); }
  }, [3, 2])),
  wood: X => once('wood', () => X.canvasTex(256, 64, (g, w, h) => {
    g.fillStyle = '#a8784a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(80,50,25,${0.15 + Math.random() * 0.2})`; g.lineWidth = 1 + Math.random() * 2; g.beginPath(); const y = Math.random() * h; g.moveTo(0, y); g.bezierCurveTo(w * .3, y + 6, w * .6, y - 6, w, y + 2); g.stroke(); }
  })),
  dart: X => once('dart', () => X.canvasTex(256, 256, (g, w, h) => {
    const c = w / 2; g.fillStyle = '#111'; g.fillRect(0, 0, w, h);
    const ring = (r0, r1, a, b) => { for (let i = 0; i < 20; i++) { const s = (i - 0.5) / 20 * Math.PI * 2, e = (i + 0.5) / 20 * Math.PI * 2; g.fillStyle = i % 2 ? a : b; g.beginPath(); g.arc(c, c, r1, s, e); g.arc(c, c, r0, e, s, true); g.fill(); } };
    ring(0, 120, '#f0e6c8', '#111'); ring(96, 104, '#1a8a3a', '#c0202a'); ring(56, 64, '#1a8a3a', '#c0202a');
    g.fillStyle = '#1a8a3a'; g.beginPath(); g.arc(c, c, 14, 0, 7); g.fill(); g.fillStyle = '#c0202a'; g.beginPath(); g.arc(c, c, 6, 0, 7); g.fill();
    g.strokeStyle = '#ccc'; g.lineWidth = 1; for (const r of [6, 14, 56, 64, 96, 104]) { g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke(); }
  })),
  garden: X => once('garden', () => X.canvasTex(512, 256, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#0a1430'); sky.addColorStop(1, '#2a3a5a'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff'; for (let i = 0; i < 60; i++) g.fillRect(Math.random() * w, Math.random() * h * 0.5, 1.5, 1.5);
    g.fillStyle = '#f4f0d8'; g.beginPath(); g.arc(w * 0.75, h * 0.22, 18, 0, 7); g.fill();
    g.fillStyle = '#1a2418'; g.beginPath(); g.moveTo(0, h * .62); for (let x = 0; x <= w; x += 32) g.lineTo(x, h * .55 + Math.sin(x * .05) * 12); g.lineTo(w, h); g.lineTo(0, h); g.fill();
    g.fillStyle = '#4a3a2a'; for (let x = 0; x < w; x += 22) g.fillRect(x, h * 0.66, 18, h * 0.34);
    g.fillStyle = '#2a2a2a'; g.fillRect(0, h * .9, w, h * .1);
  })),
  label: (X, bg, fg, text) => once('lab' + bg + fg + text, () => X.canvasTex(128, 64, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = 'bold 22px Arial Black, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    text.split('\n').forEach((t, i, a) => g.fillText(t, w / 2, h / 2 + (i - (a.length - 1) / 2) * 24, w - 8));
  })),
  scorch: X => once('scorch', () => X.canvasTex(128, 128, g => {
    const r = g.createRadialGradient(64, 64, 4, 64, 64, 62); r.addColorStop(0, 'rgba(10,8,6,.9)'); r.addColorStop(0.6, 'rgba(30,20,10,.5)'); r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  })),
};

// ---------- props (the movable things) ----------
const cyl = (X, r1, r2, h, n = 14) => new X.THREE.CylinderGeometry(r1, r2, h, n);
const mk = (X, g, geo, mat, x = 0, y = 0, z = 0, o = {}) => { const m = new X.THREE.Mesh(geo, mat); m.position.set(x, y, z); if (o.rx) m.rotation.x = o.rx; if (o.ry) m.rotation.y = o.ry; if (o.rz) m.rotation.z = o.rz; m.castShadow = true; g.add(m); return m; };
const SPIRIT = {
  whisky: { col: 0xb8701a, name: 'whisky', label: ['#111', '#e8c04a', 'SCOTCH'], sq: true, h: 0.24 },
  gin: { col: 0x3a8a5a, name: 'gin', label: ['#e8f0e8', '#2a5a3a', 'GIN'], h: 0.27 },
  vodka: { col: 0xd8e4ec, name: 'vodka', label: ['#c02030', '#fff', 'VODKA'], h: 0.28 },
  rum: { col: 0x4a2410, name: 'rum', label: ['#e8d8a8', '#5a2a10', 'DARK\nRUM'], h: 0.23 },
  tequila: { col: 0xe8dca8, name: 'tequila', label: ['#2a6a3a', '#ffe8a0', 'TEQUILA'], sq: true, h: 0.2 },
  brandy: { col: 0x8a3a10, name: 'brandy', label: ['#2a1a10', '#d8a84a', 'BRANDY'], h: 0.21 },
};
const props = {
  spirit(o, X) {
    const { THREE, CANNON, std } = X, K = SPIRIT[o.kind] || SPIRIT.whisky, g = new THREE.Group(), h = K.h, r = 0.038;
    const glass = new THREE.MeshStandardMaterial({ color: K.col, transparent: true, opacity: 0.85, roughness: 0.08, metalness: 0.1 });
    const lab = std(0xffffff, { map: tex.label(X, ...K.label), roughness: 0.6 });
    if (K.sq) { mk(X, g, new THREE.BoxGeometry(r * 1.8, h * 0.7, r * 1.8), glass, 0, -h * 0.15, 0); mk(X, g, new THREE.BoxGeometry(r * 1.84, h * 0.3, 0.002), lab, 0, -h * 0.15, r * 0.92); }
    else { mk(X, g, cyl(X, r, r, h * 0.7, 16), glass, 0, -h * 0.15, 0); mk(X, g, new THREE.CylinderGeometry(r + 0.001, r + 0.001, h * 0.3, 16, 1, true), lab, 0, -h * 0.15, 0); }
    mk(X, g, cyl(X, 0.013, r * 0.95, h * 0.2, 12), glass, 0, h * 0.3, 0);
    mk(X, g, cyl(X, 0.014, 0.014, h * 0.1, 10), std(0x222222), 0, h * 0.45, 0);
    return { g, shapes: [[K.sq ? new CANNON.Box(new CANNON.Vec3(r * 0.9, h * 0.35, r * 0.9)) : new CANNON.Cylinder(r, r, h * 0.7, 10), [0, -h * 0.15, 0]], [new CANNON.Cylinder(0.014, r * 0.9, h * 0.3, 8), [0, h * 0.35, 0]]],
      mass: 0.5, base: h / 2, name: 'Bottle of ' + K.name, pts: 300, brk: { glass: true, shard: K.col, n: 14, spill: K.col, spillR: 0.24 } };
  },
  pint(o, X) {
    const { THREE, CANNON } = X, g = new THREE.Group();
    mk(X, g, cyl(X, 0.04, 0.032, 0.15, 16), new THREE.MeshStandardMaterial({ color: 0xe8f4ff, transparent: true, opacity: 0.35, roughness: 0.05 }));
    if (o.full !== false) { mk(X, g, cyl(X, 0.037, 0.03, 0.12, 16), new THREE.MeshStandardMaterial({ color: 0xd8901a, transparent: true, opacity: 0.85 }), 0, -0.012, 0); mk(X, g, cyl(X, 0.038, 0.037, 0.02, 16), X.std(0xfff8e8), 0, 0.058, 0); }
    return { g, shapes: [[new CANNON.Cylinder(0.04, 0.032, 0.15, 10)]], mass: 0.4, base: 0.075, name: 'Pint', pts: 200, brk: { glass: true, shard: 0xe8f4ff, n: 12, spill: 0xd8901a, spillR: 0.18 } };
  },
  beercan(o, X) {
    const { THREE, CANNON, std } = X, g = new THREE.Group();
    mk(X, g, cyl(X, 0.033, 0.033, 0.12, 18), std(0xffffff, { map: tex.label(X, '#1a5ad8', '#ffe02a', 'REXY\nLIGHT'), roughness: 0.3, metalness: 0.4 }));
    for (const y of [0.06, -0.06]) mk(X, g, cyl(X, 0.03, 0.03, 0.006, 18), std(0xc8ccd0, { metalness: 0.8, roughness: 0.3 }), 0, y, 0);
    return { g, shapes: [[new CANNON.Cylinder(0.033, 0.033, 0.12, 10)]], mass: 0.35, base: 0.06, name: 'Can of Rexy Light', pts: 150, metal: true };
  },
  peanuts(o, X) {
    const { THREE, CANNON, std } = X, g = new THREE.Group();
    mk(X, g, new THREE.SphereGeometry(0.07, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), std(0xe8e0d0, { side: THREE.DoubleSide }), 0, 0.045, 0);
    for (let i = 0; i < 14; i++) mk(X, g, new THREE.SphereGeometry(0.012, 6, 4), std(0xc89a5a), X.rnd(-0.04, 0.04), 0.03, X.rnd(-0.04, 0.04));
    return { g, shapes: [[new CANNON.Cylinder(0.07, 0.04, 0.045, 10)]], mass: 0.3, base: 0.0, name: 'Bowl of peanuts', pts: 120, brk: { shard: 0xe8e0d0, n: 8, spill: 0xc89a5a, spillR: 0.12 } };
  },
  drill(o, X) {
    const { THREE, CANNON, std } = X, g = new THREE.Group(), body = std(o.color ?? 0xe8b01a, { roughness: 0.45 }), dark = std(0x222222, { roughness: 0.6 });
    mk(X, g, new THREE.BoxGeometry(0.06, 0.07, 0.17), body, 0, 0.05, 0);
    mk(X, g, new THREE.BoxGeometry(0.045, 0.11, 0.05), dark, 0, -0.035, -0.03);
    mk(X, g, new THREE.BoxGeometry(0.07, 0.035, 0.08), body, 0, -0.095, -0.03);
    mk(X, g, cyl(X, 0.018, 0.018, 0.04, 10), dark, 0, 0.05, 0.1, { rx: Math.PI / 2 });
    mk(X, g, cyl(X, 0.004, 0.004, 0.07, 6), std(0xc8ccd0, { metalness: 0.9 }), 0, 0.05, 0.15, { rx: Math.PI / 2 });
    return { g, shapes: [[new CANNON.Box(new CANNON.Vec3(0.035, 0.055, 0.09)), [0, 0, 0]]], mass: 0.9, base: 0.115, name: 'Power drill', pts: 400, slide: true };
  },
  spanner(o, X) {
    const { THREE, CANNON, std } = X, g = new THREE.Group(), st = std(0xb8bcc4, { metalness: 0.85, roughness: 0.3 });
    const L = o.len || 0.2;
    mk(X, g, new THREE.BoxGeometry(L, 0.008, 0.02), st);
    for (const s of [-1, 1]) mk(X, g, new THREE.TorusGeometry(0.017, 0.006, 6, 12), st, s * L / 2, 0, 0, { rx: Math.PI / 2 });
    return { g, shapes: [[new CANNON.Box(new CANNON.Vec3(L / 2 + 0.02, 0.008, 0.02))]], mass: 0.25, base: 0.006, name: 'Spanner', pts: 100, slide: true, metal: true };
  },
  screwdriver(o, X) {
    const { THREE, CANNON, std } = X, g = new THREE.Group();
    mk(X, g, cyl(X, 0.014, 0.012, 0.09, 10), std(o.color ?? 0xd8202a, { roughness: 0.35 }), -0.045, 0, 0, { rz: Math.PI / 2 });
    mk(X, g, cyl(X, 0.0035, 0.0035, 0.1, 6), std(0xc8ccd0, { metalness: 0.9 }), 0.05, 0, 0, { rz: Math.PI / 2 });
    return { g, shapes: [[new CANNON.Box(new CANNON.Vec3(0.095, 0.014, 0.014))]], mass: 0.12, base: 0.014, name: 'Screwdriver', pts: 80, slide: true };
  },
  tape(o, X) {
    const { THREE, CANNON, std } = X, g = new THREE.Group();
    mk(X, g, new THREE.BoxGeometry(0.075, 0.075, 0.035), std(0xf2c81a, { roughness: 0.4 }));
    mk(X, g, cyl(X, 0.026, 0.026, 0.037, 14), std(0x222222), 0, 0, 0, { rx: Math.PI / 2 });
    return { g, shapes: [[new CANNON.Box(new CANNON.Vec3(0.038, 0.038, 0.018))]], mass: 0.25, base: 0.038, name: 'Tape measure', pts: 120, slide: true };
  },
  oilcan(o, X) {
    const { THREE, CANNON, std } = X, g = new THREE.Group(), m = std(0x2a6a3a, { metalness: 0.5, roughness: 0.4 });
    mk(X, g, cyl(X, 0.05, 0.055, 0.06, 16), m);
    mk(X, g, cyl(X, 0.012, 0.04, 0.05, 12), m, 0, 0.055, 0);
    mk(X, g, cyl(X, 0.004, 0.008, 0.16, 6), std(0xd8a84a, { metalness: 0.8 }), 0.05, 0.12, 0, { rz: -0.8 });
    return { g, shapes: [[new CANNON.Cylinder(0.05, 0.055, 0.06, 10)]], mass: 0.4, base: 0.03, name: 'Oil can', pts: 150, metal: true };
  },
  paint(o, X) {
    const { THREE, CANNON, std } = X, g = new THREE.Group(), col = o.color ?? 0x3a7ad8;
    mk(X, g, new THREE.CylinderGeometry(0.06, 0.06, 0.12, 18), [std(0xffffff, { map: tex.label(X, '#f4f4f4', '#' + col.toString(16).padStart(6, '0'), o.text || 'GLOSS'), roughness: 0.4 }), std(0xb8bcc4, { metalness: 0.7 }), std(0xb8bcc4)]);
    mk(X, g, cyl(X, 0.061, 0.061, 0.01, 18), std(col, { roughness: 0.4 }), 0, 0.062, 0);
    mk(X, g, new THREE.TorusGeometry(0.05, 0.002, 4, 16, Math.PI), std(0xb8bcc4, { metalness: 0.9 }), 0, 0.065, 0);
    return { g, shapes: [[new CANNON.Cylinder(0.06, 0.06, 0.12, 10)]], mass: 0.6, base: 0.06, name: 'Tin of paint', pts: 200, metal: true, brk: { shard: 0xb8bcc4, n: 4, spill: col, spillR: 0.26 } };
  },
  screwjar(o, X) {
    const { THREE, CANNON, std } = X, g = new THREE.Group();
    mk(X, g, cyl(X, 0.04, 0.04, 0.1, 16), new THREE.MeshStandardMaterial({ color: 0xe8f4ff, transparent: true, opacity: 0.4, roughness: 0.05 }));
    mk(X, g, cyl(X, 0.036, 0.036, 0.06, 12), std(0x9aa0a8, { metalness: 0.8, roughness: 0.5 }), 0, -0.018, 0);
    mk(X, g, cyl(X, 0.042, 0.042, 0.018, 16), std(o.color ?? 0xd8202a), 0, 0.058, 0);
    return { g, shapes: [[new CANNON.Cylinder(0.04, 0.04, 0.1, 10)]], mass: 0.45, base: 0.05, name: 'Jar of screws', pts: 200, brk: { glass: true, shard: 0xe8f4ff, n: 10, spill: 0x9aa0a8, spillR: 0.14 } };
  },
  spray(o, X) {
    const { THREE, CANNON, std } = X, g = new THREE.Group();
    mk(X, g, cyl(X, 0.03, 0.03, 0.16, 14), std(o.color ?? 0x1a5ad8, { metalness: 0.4, roughness: 0.3 }));
    mk(X, g, cyl(X, 0.03, 0.03, 0.03, 14), std(0xf4f4f4), 0, 0.095, 0);
    return { g, shapes: [[new CANNON.Cylinder(0.03, 0.03, 0.19, 10), [0, 0.015, 0]]], mass: 0.3, base: 0.08, name: 'Spray can', pts: 120, metal: true };
  },
  mallet(o, X) {
    const { THREE, CANNON, std } = X, g = new THREE.Group();
    mk(X, g, new THREE.BoxGeometry(0.11, 0.06, 0.06), std(0xc89a5a, { roughness: 0.7 }), 0.08, 0, 0);
    mk(X, g, cyl(X, 0.012, 0.012, 0.22, 8), std(0xd8b07a), -0.05, 0, 0, { rz: Math.PI / 2 });
    return { g, shapes: [[new CANNON.Box(new CANNON.Vec3(0.055, 0.03, 0.03)), [0.08, 0, 0]], [new CANNON.Box(new CANNON.Vec3(0.11, 0.012, 0.012)), [-0.05, 0, 0]]], mass: 0.5, base: 0.03, name: 'Mallet', pts: 150 };
  },
  level(o, X) {
    const { THREE, CANNON, std } = X, g = new THREE.Group();
    mk(X, g, new THREE.BoxGeometry(0.4, 0.04, 0.025), std(0xf2c81a, { roughness: 0.4 }));
    mk(X, g, new THREE.BoxGeometry(0.05, 0.012, 0.027), std(0x7aff6a, { emissive: 0x2a8a1a, emissiveIntensity: 0.4 }), 0, 0, 0);
    return { g, shapes: [[new CANNON.Box(new CANNON.Vec3(0.2, 0.02, 0.013))]], mass: 0.4, base: 0.02, name: 'Spirit level', pts: 150, slide: true };
  },
  earmuffs(o, X) {
    const { THREE, CANNON, std } = X, g = new THREE.Group(), red = std(0xd8202a, { roughness: 0.5 });
    for (const s of [-1, 1]) mk(X, g, cyl(X, 0.04, 0.04, 0.03, 14), red, s * 0.07, 0.04, 0, { rz: Math.PI / 2 });
    mk(X, g, new THREE.TorusGeometry(0.075, 0.008, 6, 16, Math.PI), std(0x222222), 0, 0.04, 0);
    return { g, shapes: [[new CANNON.Box(new CANNON.Vec3(0.09, 0.05, 0.04)), [0, 0.04, 0]]], mass: 0.25, base: 0.01, name: 'Ear defenders', pts: 150 };
  },
  radio(o, X) {
    const { THREE, CANNON, std } = X, g = new THREE.Group(), y = std(0xf2a81a, { roughness: 0.5 }), k = std(0x222222);
    mk(X, g, new THREE.BoxGeometry(0.26, 0.17, 0.1), k);
    for (const s of [-1, 1]) mk(X, g, cyl(X, 0.012, 0.012, 0.2, 8), y, 0, 0.1, s * 0.055, { rz: Math.PI / 2 });
    for (const s of [-1, 1]) mk(X, g, cyl(X, 0.05, 0.05, 0.012, 16), std(0x444444), s * 0.07, 0, 0.051, { rx: Math.PI / 2 });
    mk(X, g, new THREE.BoxGeometry(0.06, 0.03, 0.005), std(0x7affd8, { emissive: 0x2aa88a, emissiveIntensity: 0.6 }), 0, 0.05, 0.051);
    return { g, shapes: [[new CANNON.Box(new CANNON.Vec3(0.13, 0.085, 0.05))]], mass: 1.0, base: 0.085, name: 'Site radio', pts: 300, slide: true };
  },
  toolbox(o, X) {
    const { THREE, CANNON, std } = X, g = new THREE.Group(), red = std(o.color ?? 0xc0202a, { metalness: 0.4, roughness: 0.4 });
    mk(X, g, new THREE.BoxGeometry(0.32, 0.13, 0.16), red);
    mk(X, g, new THREE.BoxGeometry(0.2, 0.015, 0.02), std(0x222222), 0, 0.09, 0);
    for (const s of [-1, 1]) mk(X, g, new THREE.BoxGeometry(0.015, 0.03, 0.02), std(0x222222), s * 0.1, 0.075, 0);
    return { g, shapes: [[new CANNON.Box(new CANNON.Vec3(0.16, 0.065, 0.08))]], mass: 1.2, base: 0.065, name: 'Toolbox', pts: 300, slide: true, metal: true };
  },
  coolbox(o, X) {
    const { THREE, CANNON, std } = X, g = new THREE.Group();
    mk(X, g, new THREE.BoxGeometry(0.24, 0.16, 0.16), std(0x2a6ad8, { roughness: 0.5 }));
    mk(X, g, new THREE.BoxGeometry(0.25, 0.04, 0.17), std(0xf4f4f4, { roughness: 0.5 }), 0, 0.09, 0);
    return { g, shapes: [[new CANNON.Box(new CANNON.Vec3(0.12, 0.1, 0.08)), [0, 0.02, 0]]], mass: 0.7, base: 0.08, name: 'Cool box', pts: 200, slide: true };
  },
  clamp(o, X) {
    const { THREE, CANNON, std } = X, g = new THREE.Group(), m = std(0x2a4ad8, { metalness: 0.4, roughness: 0.4 });
    mk(X, g, new THREE.BoxGeometry(0.02, 0.14, 0.02), m, -0.05, 0, 0);
    for (const s of [-1, 1]) mk(X, g, new THREE.BoxGeometry(0.1, 0.02, 0.02), m, 0, s * 0.06, 0);
    mk(X, g, cyl(X, 0.005, 0.005, 0.13, 6), std(0xc8ccd0, { metalness: 0.9 }), 0.04, 0, 0);
    return { g, shapes: [[new CANNON.Box(new CANNON.Vec3(0.06, 0.07, 0.012))]], mass: 0.5, base: 0.07, name: 'G-clamp', pts: 150 };
  },
  // the football: not a target (it starts on the floor); shoot it along to sit under the hammer
  football(o, X) {
    const { THREE, CANNON, std } = X, g = new THREE.Group();
    const t = X.canvasTex(128, 64, (c, w, h) => { c.fillStyle = '#f8f8f4'; c.fillRect(0, 0, w, h); c.fillStyle = '#1a1a1a'; for (let i = 0; i < 10; i++) { const x = (i * 29) % w, y = (i * 23) % h; c.beginPath(); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; c.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9); } c.fill(); } });
    mk(X, g, new THREE.SphereGeometry(0.11, 20, 14), std(0xffffff, { map: t, roughness: 0.5 }));
    return { g, shapes: [[new CANNON.Sphere(0.11)]], mass: 0.32, base: 0.11, name: 'Football', pts: 0, course: true, angDamp: 0.3 };
  },
};

// ---------- little helpers ----------
const V = (x = 0, y = 0, z = 0) => new X.THREE.Vector3(x, y, z);
function staticBox(sx, sy, sz, x, y, z, mat, pmat) { return X.staticBox(sx, sy, sz, x, y, z, mat, pmat); }
function boxBody(sx, sy, sz, pos, quat, label, mat) {
  const { CANNON, mats } = X, b = new CANNON.Body({ mass: 0, material: mat || mats.mWall, shape: new CANNON.Box(new CANNON.Vec3(sx / 2, sy / 2, sz / 2)) });
  b.position.set(pos.x, pos.y, pos.z); if (quat) b.quaternion.set(quat.x, quat.y, quat.z, quat.w); b.label = label; b.aabbNeedsUpdate = true; X.world.addBody(b);
  // a pea that only clips the edge of a small target still counts as a hit
  b.addEventListener('collide', e => {
    const pb = e.body; if (!b.onPea || b.noSplat || !pb.isPea || pb.marked || (pb.glanced ||= new Set()).has(b)) return;
    pb.glanced.add(b); pb.marked = true;
    const c = e.contact, pt = V().copy(c.bi === b ? c.bi.position : c.bj.position).add(V().copy(c.bi === b ? c.ri : c.rj));
    (S.glance ||= []).push(() => { if (!b.world) return; X.actor = pb.owner; b.onPea({ body: pb, kind: pb.kind, owner: pb.owner }, pt, V(0, 1, 0), pb.kind === 'f' ? X.FROZEN : X.PEA); });
  });
  return b;
}
const drop = b => { if (b && b.world) X.world.removeBody(b); };
// something knocked off: tumbles and settles on whatever is below (out: it's gone out of the window)
function flyOff(obj, v, r = 0.02, o = {}) {
  X.scene.attach(obj);
  const f = { m: obj, v, av: o.av || V(X.rnd(-9, 9), X.rnd(-9, 9), X.rnd(-9, 9)), r, rest: false, out: !!o.out, onLand: o.onLand };
  (S.fly ||= []).push(f); return f;
}
function updateFly(dt) {
  for (const f of S.fly || []) {
    if (f.rest) continue;
    const p = f.m.position; f.v.y -= 9.8 * dt; p.addScaledVector(f.v, dt);
    f.m.rotation.x += f.av.x * dt; f.m.rotation.y += f.av.y * dt; f.m.rotation.z += f.av.z * dt;
    if (!f.out) {
      const e = 0.03;
      if (p.x < B.x0 + e) { p.x = B.x0 + e; f.v.x *= -0.3; } if (p.x > B.x1 - e) { p.x = B.x1 - e; f.v.x *= -0.3; }
      if (p.z < B.z0 + e) { p.z = B.z0 + e; f.v.z *= -0.3; } if (p.z > B.z1 - e) { p.z = B.z1 - e; f.v.z *= -0.3; }
    }
    const fl = (f.out ? -5 : X.surfaceAt(p.x, p.z, p.y)) + f.r;
    if (p.y <= fl && f.v.y < 0) {
      p.y = fl;
      const first = !f.landed; f.landed = true;
      if (f.v.y < -1.2) { f.v.y *= -0.3; f.v.x *= 0.5; f.v.z *= 0.5; f.av.multiplyScalar(0.4); }
      else { f.rest = true; const q = Math.PI / 2; f.m.rotation.x = Math.round(f.m.rotation.x / q) * q; f.m.rotation.z = Math.round(f.m.rotation.z / q) * q; }
      if (first && f.onLand) f.onLand(f);
    }
  }
}
function scorch(pos, normal, size) {
  const { THREE } = X;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ map: tex.scorch(X), transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4 }));
  m.position.copy(pos).addScaledVector(normal, 0.003); m.lookAt(pos.clone().add(normal)); m.rotateZ(Math.random() * 6); m.renderOrder = 2; X.scene.add(m);
}
function flame(at, scale = 1, up = 0.4) {
  X.puff(at, [0xffd24a, 0xff8a1f, 0xff4a1f][(Math.random() * 3) | 0], X.rnd(0.025, 0.05) * scale, X.rnd(0.25, 0.5), V(X.rnd(-0.08, 0.08), X.rnd(0.2, 0.5) * up / 0.4, X.rnd(-0.08, 0.08)), { glow: true, grow: 1.2, lift: up });
}
function smoke(at, scale = 1) { X.puff(at, 0x3a3634, X.rnd(0.05, 0.1) * scale, X.rnd(1.6, 2.6), V(X.rnd(-0.1, 0.1), X.rnd(0.2, 0.5), X.rnd(-0.1, 0.1)), { grow: 3, lift: 0.25 }); }
function smashAt(pos, cols, n = 14, size = 0.03, up = 1.2) {
  for (let i = 0; i < n; i++) {
    const d = X.addDebris(X.geoShard, X.dmat(cols[i % cols.length]), pos.clone().add(V(X.rnd(-0.03, 0.03), X.rnd(-0.03, 0.03), X.rnd(-0.03, 0.03))), X.rnd(size * 0.5, size), V(X.rnd(-1.2, 1.4), X.rnd(0.2, up), X.rnd(-1.2, 1.2)));
    if (d) d.out = false;
  }
}
const ease = u => u * u * (3 - 2 * u);
function bigFlash(text) {
  const d = document.createElement('div');
  d.textContent = text;
  d.style.cssText = 'position:fixed;left:50%;top:42%;transform:translate(-50%,-50%) scale(.4);z-index:60;pointer-events:none;white-space:pre;text-align:center;' +
    'font:900 clamp(28px,7vw,84px)/1.05 Fredoka,system-ui,sans-serif;color:#ffd24a;-webkit-text-stroke:3px #8a0a14;text-shadow:0 0 24px #ff4a1f,0 6px 0 #5a0a10;opacity:0;transition:transform .5s cubic-bezier(.2,1.6,.4,1),opacity .3s';
  document.body.appendChild(d);
  requestAnimationFrame(() => { d.style.opacity = 1; d.style.transform = 'translate(-50%,-50%) scale(1)'; });
  let n = 0; const blink = setInterval(() => { d.style.color = ++n % 2 ? '#ffffff' : '#ffd24a'; if (n > 9) clearInterval(blink); }, 220);
  setTimeout(() => { d.style.opacity = 0; setTimeout(() => d.remove(), 400); }, 4200);
}

// ---------- 🪓 the axe on its nail, over the chopping block ----------
function buildAxe() {
  const { THREE, std, scene, addMesh, mats } = X, wy = 1.62, wz = B.z0 + 0.04;
  // chopping block (a tree stump) and the log stood on it
  const bark = std(0x6a4a2a, { roughness: 1 }), end = std(0xd8b07a, { roughness: 0.9 });
  addMesh(new THREE.CylinderGeometry(0.2, 0.22, 0.45, 18), bark, AXE.x, 0.225, AXE.z);
  addMesh(new THREE.CircleGeometry(0.2, 18), end, AXE.x, 0.451, AXE.z, { rx: -Math.PI / 2, cast: false });
  staticBox(0.38, 0.45, 0.38, AXE.x, 0.225, AXE.z, null, mats.mWall).label = 'Chopping block';
  const halves = [-1, 1].map(s => {
    const g = new THREE.Group(); g.position.set(AXE.x, 0.45, AXE.z); scene.add(g);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.3, 14, 1, false, s > 0 ? 0 : Math.PI, Math.PI), [bark, end, end]); m.position.y = 0.15; m.castShadow = true; g.add(m);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.3), end); face.rotation.y = Math.PI / 2 * (s > 0 ? -1 : 1); face.position.y = 0.15; g.add(face);
    return { g, s };
  });
  for (const h of halves) h.g.visible = false;
  const whole = addMesh(new THREE.CylinderGeometry(0.09, 0.09, 0.3, 16), [bark, end, end], AXE.x, 0.6, AXE.z);
  const logBody = staticBox(0.18, 0.3, 0.18, AXE.x, 0.6, AXE.z, null, X.mats.mWall); logBody.label = 'Log';
  logBody.onPea = () => { X.sfx.tink('n'); return true; };
  // the axe: hung head-up on a nail through the head
  const axe = new THREE.Group(); axe.position.set(AXE.x, wy, wz); scene.add(axe);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.62, 10), std(0xc8a070, { roughness: 0.6 })); handle.position.y = -0.31; handle.castShadow = true; axe.add(handle);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.07, 0.03), std(0x5a5e66, { metalness: 0.8, roughness: 0.35 })); head.position.set(0.04, 0.0, 0); head.castShadow = true; axe.add(head);
  const edge = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.1, 0.03), std(0xd8dce4, { metalness: 0.95, roughness: 0.15 })); edge.position.set(0.13, 0, 0); axe.add(edge);
  addMesh(new THREE.CylinderGeometry(0.006, 0.006, 0.06, 6), std(0xb8bcc4, { metalness: 0.9 }), AXE.x - 0.02, wy + 0.0, wz + 0.01, { rx: Math.PI / 2 });   // the nail
  const nail = boxBody(0.1, 0.1, 0.1, V(AXE.x - 0.02, wy, wz + 0.02), null, 'Nail');
  const axeBody = boxBody(0.2, 0.7, 0.06, V(AXE.x, wy - 0.28, wz), null, 'Axe');
  axeBody.onPea = () => { X.sfx.tink('n'); return true; };
  const A = S.axe = { axe, halves, whole, nail, axeBody, logBody, t: -1, done: false, wy, wz };
  nail.onPea = (p, pt) => { if (A.t >= 0) return true; A.t = 0; drop(nail); drop(axeBody); X.sfx.clunk(); X.award(50, pt); return true; };
}
function updateAxe(dt) {
  const A = S.axe; if (!A || A.t < 0 || A.split) return;
  A.t += dt; const u = Math.min(1, A.t / 0.5), e = u * u;
  // falls away from the wall and swings over: head comes down onto the top of the log
  const p0 = V(AXE.x, A.wy, A.wz), p1 = V(AXE.x - 0.13, 0.8, AXE.z + 0.02);
  A.axe.position.lerpVectors(p0, p1, e); A.axe.position.y += Math.sin(u * Math.PI) * 0.06;
  A.axe.rotation.set(-1.2 * e, 0, Math.PI / 2 * e);   // tips forward, blade down
  if (u >= 1) {
    A.split = true; X.sfx.crash(0.6); X.shake = 0.25;
    A.axe.position.set(AXE.x, 0.62, AXE.z + 0.04); A.axe.rotation.set(-1.25, 0, Math.PI / 2);
    drop(A.logBody); X.scene.remove(A.whole); for (const h of A.halves) h.g.visible = true;
    for (const h of A.halves) { const f = flyOff(h.g, V(h.s * 0.9, 1.0, X.rnd(-0.2, 0.2)), 0.05, { av: V(0, 0, -h.s * 6) }); f.m.rotation.z = 0; }
    for (let i = 0; i < 14; i++) X.addDebris(X.geoShard, X.dmat(0xd8b07a), V(AXE.x, 0.75, AXE.z), X.rnd(0.01, 0.025), V(X.rnd(-1.5, 1.5), X.rnd(0.5, 2), X.rnd(-0.5, 1.5)));
    X.secret('axe', 2500, '🪓 TIMBER! LOG SPLIT CLEAN IN TWO! +£250');
  }
}

// ---------- 🔨 the hammer on the edge of the bench, the football and the dartboard ----------
function buildHammer() {
  const { THREE, std, scene } = X, top = BENCH.top;
  const g = new THREE.Group(); g.position.set(HAMMER.x, top + 0.02, HAMMER.z - 0.06); scene.add(g);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.025, 0.28), std(0xc8a070, { roughness: 0.6 })); handle.position.z = -0.08; handle.castShadow = true; g.add(handle);
  const head = new THREE.Group(); head.position.set(0, 0, 0.09); g.add(head);
  const st = std(0x3a3e46, { metalness: 0.8, roughness: 0.35 });
  const face = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.07, 12), st); face.position.x = -0.035; face.rotation.z = Math.PI / 2; face.castShadow = true; head.add(face);
  const claw = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.03), st); claw.position.set(0.045, 0.01, 0); claw.rotation.z = 0.4; claw.castShadow = true; head.add(claw);
  const body = boxBody(0.16, 0.1, 0.34, V(HAMMER.x, top + 0.03, HAMMER.z - 0.04), null, 'Hammer');
  const Hm = S.hammer = { g, body, state: 'perched', t: 0, wob: 0 };
  body.onPea = (p, pt) => {
    if (Hm.state !== 'perched') return true;
    if (ballUnder()) { Hm.state = 'drop'; Hm.t = 0; drop(body); X.sfx.clunk(); }
    else { Hm.wob = 0.5; X.sfx.tink('n'); const now = performance.now(); if (!(now - (Hm.told || 0) < 2500)) { Hm.told = now; X.floatText('🔨 it wobbles…', pt); } }
    return true;
  };
}
function ballUnder() {
  const b = S.ball && S.ball.body; if (!b) return false;
  return Math.hypot(b.position.x - SPOT.x, b.position.z - SPOT.z) < SPOT.r && b.position.y < 0.2 && b.velocity.length() < 0.6;
}
function buildDartboard() {
  const { THREE, std, scene, addMesh } = X, w = 0.64, h = 0.64, d = 0.1, x = B.x0;
  const wood = std(0x5a3a1e, { roughness: 0.6 });
  // the cabinet: back, sides, top and bottom
  addMesh(new THREE.BoxGeometry(0.02, h, w), wood, x + 0.01, DART.y, DART.z);
  for (const s of [-1, 1]) addMesh(new THREE.BoxGeometry(d, h, 0.02), wood, x + d / 2, DART.y, DART.z + s * (w / 2 - 0.01));
  for (const s of [-1, 1]) addMesh(new THREE.BoxGeometry(d, 0.02, w), wood, x + d / 2, DART.y + s * (h / 2 - 0.01), DART.z);
  const board = addMesh(new THREE.CircleGeometry(0.24, 40), std(0xffffff, { map: tex.dart(X), roughness: 0.8 }), x + 0.022, DART.y, DART.z, { ry: Math.PI / 2, cast: false });
  addMesh(new THREE.TorusGeometry(0.24, 0.012, 6, 40), std(0x222222), x + 0.024, DART.y, DART.z, { ry: Math.PI / 2 });
  // two doors: one shot each and they swing open
  const doorMat = std(0x6a4422, { roughness: 0.55 });
  const Dt = S.dart = { doors: [], open: false };
  for (const s of [-1, 1]) {
    const D = X.makeDoor({ hinge: [x + d + 0.005, DART.y, DART.z + s * w / 2], dir: [0, -s], n: [1, 0], w: w / 2, h, t: 0.02, mat: doorMat, label: 'Dartboard cabinet', openAng: 2.0,
      handle: { size: [0.015, 0.05, 0.015], fromEdge: 0.03, y: 0, mat: std(0xd8a84a, { metalness: 0.8 }) },
      onHit(Dr) { if (Dr.isOpen) return; Dr.openDoor(); X.award(50, V(x + 0.15, DART.y, DART.z + s * 0.15)); if (Dt.doors.every(q => q.isOpen)) Dt.open = true; } });
    Dt.doors.push(D);
  }
  Dt.board = board;
}
// a thing stuck in the dartboard (the hammer, a nail)
function thunk(what) { X.sfx.clunk(); X.tone(180, 0.15, { type: 'triangle', vol: 0.2, to: 90 }); X.flash(V(DART.x + 0.1, DART.y, DART.z), 0xffe08a, 3, 0.3); X.shake = 0.15; }
function updateHammer(dt) {
  const Hm = S.hammer; if (!Hm) return;
  if (Hm.state === 'perched') { if (Hm.wob > 0) { Hm.wob -= dt; Hm.g.rotation.x = Math.sin(Hm.wob * 30) * 0.08 * Hm.wob; } return; }
  Hm.t += dt;
  const bp = S.ball.body.position;
  if (Hm.state === 'drop') {   // tips off the edge, head first onto the ball
    const u = Math.min(1, Hm.t / 0.3);
    Hm.g.position.set(HAMMER.x, BENCH.top + 0.02 - (BENCH.top - 0.2) * u * u, HAMMER.z - 0.06 + 0.1 * u);
    Hm.g.rotation.set(1.4 * u, 0, 0);
    if (u >= 1) {
      Hm.state = 'fly'; Hm.t = 0; X.sfx.boing?.(); X.sfx.clunk();
      const b = S.ball.body; b.wakeUp(); b.velocity.set(X.rnd(0.4, 0.8), 0.6, X.rnd(0.8, 1.2));   // the ball squirts away
      Hm.from = Hm.g.position.clone();
      Hm.open = S.dart.open;
      Hm.to = Hm.open ? V(DART.x + 0.1, DART.y + 0.02, DART.z + 0.03) : V(B.x0 + 0.14, DART.y - 0.05, DART.z + 0.12);
    }
    return;
  }
  if (Hm.state === 'fly') {   // bounces up off the ball and across into the dartboard
    const u = Math.min(1, Hm.t / 0.55);
    Hm.g.position.lerpVectors(Hm.from, Hm.to, u); Hm.g.position.y += Math.sin(u * Math.PI) * 0.35;
    Hm.g.rotation.set(1.4 + u * 9, u * 1.2, 0);
    if (u >= 1) {
      if (Hm.open) {   // claw first into the board, handle sticking out
        Hm.state = 'stuck'; Hm.g.position.copy(Hm.to); Hm.g.rotation.set(0, -Math.PI / 2, 0.5); thunk();
        X.secret('hammer', 4000, '🔨🎯 HAMMER IN THE DARTBOARD! +£400');
      } else {   // the doors were shut: it clangs off them and drops
        Hm.state = 'down'; X.sfx.clunk(); S.dart.doors.forEach(D => D.rattle());
        flyOff(Hm.g, V(0.6, 0.2, 0.3), 0.03);
      }
    }
  }
}

// ---------- 🪚 the table saw, the shelf over it and the tub of nails ----------
function buildSaw() {
  const { THREE, std, scene, addMesh, SURF, mats } = X, top = SAW.top, w = 0.6, d = 0.8;
  const green = std(0x2a7a4a, { metalness: 0.3, roughness: 0.5 }), steel = std(0xb8bcc4, { metalness: 0.8, roughness: 0.3 });
  staticBox(w, top - 0.05, d - 0.1, SAW.x, (top - 0.05) / 2, SAW.z, green, mats.mWall).label = 'Table saw';
  staticBox(w + 0.06, 0.05, d, SAW.x, top - 0.025, SAW.z, steel).label = 'Table saw';
  SURF.push({ x0: SAW.x - w / 2 - 0.03, x1: SAW.x + w / 2 + 0.03, z0: SAW.z - d / 2, z1: SAW.z + d / 2, y: top });
  addMesh(new THREE.BoxGeometry(0.02, 0.008, d), std(0x222222), SAW.x - 0.02, top + 0.004, SAW.z, { cast: false });   // the slot
  // the blade (spins when it's on)
  const blade = new THREE.Group(); blade.position.set(SAW.x - 0.02, top - 0.03, SAW.z); scene.add(blade);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.004, 32), std(0xd8dce4, { metalness: 0.9, roughness: 0.2 })); disc.rotation.z = Math.PI / 2; blade.add(disc);
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, t = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.02, 0.02), std(0xe8c04a, { metalness: 0.8 })); t.position.set(0, Math.cos(a) * 0.135, Math.sin(a) * 0.135); t.rotation.x = -a; blade.add(t); }
  // the switch on its front (facing the room): green ON / red OFF
  const box = addMesh(new THREE.BoxGeometry(0.03, 0.12, 0.1), std(0xe8c01a, { roughness: 0.5 }), SAW.x - w / 2 - 0.015, 0.62, SAW.z - 0.2);
  const btn = addMesh(new THREE.CylinderGeometry(0.025, 0.025, 0.02, 12), std(0x1a8a2a, { emissive: 0x1aff3a, emissiveIntensity: 0 }), SAW.x - w / 2 - 0.035, 0.645, SAW.z - 0.2, { rz: Math.PI / 2 });
  addMesh(new THREE.CylinderGeometry(0.02, 0.02, 0.02, 12), std(0xc0202a), SAW.x - w / 2 - 0.035, 0.595, SAW.z - 0.2, { rz: Math.PI / 2 });
  const sw = boxBody(0.08, 0.16, 0.14, V(SAW.x - w / 2 - 0.03, 0.62, SAW.z - 0.2), null, 'Saw switch');
  // the shelf on the wall above it, on two brackets; the tub of nails sits on its front edge
  const sh = new THREE.Group(); sh.position.set(B.x1, 1.55, SAW.z); scene.add(sh);   // pivots on the wall
  const plank = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.025, 0.62), std(0xffffff, { map: tex.wood(X), roughness: 0.8 })); plank.position.x = -0.14; plank.castShadow = plank.receiveShadow = true; sh.add(plank);
  for (const s of [-1, 1]) addMesh(new THREE.BoxGeometry(0.2, 0.14, 0.015), std(0x444444, { metalness: 0.6 }), B.x1 - 0.1, 1.47, SAW.z + s * 0.25);
  const tub = new THREE.Group(); tub.position.set(-0.2, 0.075, 0); sh.add(tub);
  const tubM = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.12, 16), std(0xffffff, { map: tex.label(X, '#d8202a', '#fff', 'NAILS'), roughness: 0.45 })); tubM.castShadow = true; tub.add(tubM);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.012, 16), std(0xd8202a)); lid.position.y = 0.065; tub.add(lid);
  const shelf = boxBody(0.3, 0.06, 0.66, V(B.x1 - 0.14, 1.56, SAW.z), null, 'Shelf');
  const tubBody = boxBody(0.16, 0.14, 0.16, V(B.x1 - 0.2, 1.63, SAW.z), null, 'Tub of nails');
  const Sw = S.saw = { sw, blade, btn, on: false, sh, tub, shelf, tubBody, t: -1, tubT: -1, fired: false, hum: 0 };
  sw.onPea = (p, pt) => {
    if (Sw.on) return true;
    Sw.on = true; btn.material.emissiveIntensity = 1.2; X.sfx.clunk(); X.floatText('🪚 ON', pt);
    X.tone(80, 0.6, { type: 'sawtooth', vol: 0.12, to: 220 });
    return true;
  };
  const tipIt = (p, pt) => { if (Sw.t >= 0) return true; Sw.t = 0; drop(shelf); drop(tubBody); X.sfx.creak(); X.award(50, pt); return true; };
  shelf.onPea = tipIt; tubBody.onPea = tipIt;
}
function updateSaw(dt) {
  const Sw = S.saw; if (!Sw) return;
  if (Sw.on) {
    Sw.blade.rotation.x -= dt * 40;
    if ((Sw.hum -= dt) <= 0) { Sw.hum = 0.22; X.tone(220 + Math.random() * 6, 0.24, { type: 'sawtooth', vol: 0.025 }); }
  }
  if (Sw.t >= 0 && Sw.t < 1) {   // the shelf drops at the front, hanging off its back edge
    Sw.t = Math.min(1, Sw.t + dt * 3); Sw.sh.rotation.z = 1.1 * ease(Sw.t);
    if (Sw.t > 0.3 && Sw.tubT < 0) {   // the tub slides off onto the saw table, right by the blade
      Sw.tubT = 0; X.scene.attach(Sw.tub); Sw.tub0 = Sw.tub.position.clone();
    }
  }
  if (Sw.tubT >= 0 && Sw.tubT < 1) {
    Sw.tubT = Math.min(1, Sw.tubT + dt * 2.2); const u = Sw.tubT;
    Sw.tub.position.set(Sw.tub0.x + (SAW.x - 0.02 - Sw.tub0.x) * u, Sw.tub0.y + (SAW.top + 0.07 - Sw.tub0.y) * u * u, SAW.z);
    Sw.tub.rotation.z = u * 1.6;
    if (u >= 1) X.sfx.clunk();
  }
  if (Sw.tubT >= 1 && Sw.on && !Sw.fired) nailsFly();
}
// the blade bites the tub: nails everywhere, stuck in every wall (and one in the bullseye, if the doors are open)
function nailsFly() {
  const Sw = S.saw, { THREE, std } = X; Sw.fired = true;
  const at = V(SAW.x - 0.02, SAW.top + 0.1, SAW.z);
  X.sfx.crash(1); X.sfx.shatter?.(); X.shake = 0.4; X.tone(1400, 0.4, { type: 'sawtooth', vol: 0.12, to: 300 });
  X.scene.remove(Sw.tub);
  for (let i = 0; i < 20; i++) X.addDebris(X.geoShard, X.dmat(0xd8202a), at, X.rnd(0.01, 0.025), V(X.rnd(-2, 1), X.rnd(0.5, 3), X.rnd(-2, 2)));
  const nailGeo = new THREE.CylinderGeometry(0.0025, 0.0015, 0.06, 5), headGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.003, 8), m = std(0xb8bcc4, { metalness: 0.9, roughness: 0.3 });
  S.nails = [];
  const N = 90, bull = S.dart && S.dart.open;
  for (let i = 0; i < N; i++) {
    let dir;
    if (bull && i === 0) dir = V(DART.x + 0.01, DART.y, DART.z).sub(at).normalize();
    else { const a = Math.random() * Math.PI * 2, y = X.rnd(-0.2, 0.9); dir = V(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y)); if (dir.x > 0.2 && Math.random() < 0.7) dir.x = -dir.x; }
    // where it meets a wall, the ceiling or the floor
    let t = 99;
    for (const [c, lo, hi] of [['x', B.x0 + 0.005, B.x1 - 0.005], ['y', 0.005, H - 0.005], ['z', B.z0 + 0.005, B.z1 - 0.005]]) {
      const v = dir[c]; if (Math.abs(v) < 1e-4) continue; const tt = ((v > 0 ? hi : lo) - at[c]) / v; if (tt > 0 && tt < t) t = tt;
    }
    if (bull && i === 0) t = at.distanceTo(V(DART.x + 0.01, DART.y, DART.z));
    const g = new THREE.Group(); const sh = new THREE.Mesh(nailGeo, m); sh.position.y = -0.03; g.add(sh); const hd = new THREE.Mesh(headGeo, m); g.add(hd);
    g.position.copy(at); g.quaternion.setFromUnitVectors(V(0, -1, 0), dir); X.scene.add(g);
    S.nails.push({ g, from: at.clone(), to: at.clone().addScaledVector(dir, t - 0.02), t: 0, T: t / X.rnd(9, 13), bull: bull && i === 0 });
  }
  X.secret('nails', 3000, '🪚 NAILS IN EVERY WALL! +£300');
}
function updateNails(dt) {
  for (const n of S.nails || []) {
    if (n.t >= n.T) continue;
    n.t = Math.min(n.T, n.t + dt); n.g.position.lerpVectors(n.from, n.to, n.t / n.T);
    if (n.t >= n.T) {
      if (Math.random() < 0.3) X.tone(2600 + Math.random() * 800, 0.03, { vol: 0.04 });
      if (n.bull) { thunk(); X.secret('bullseye', 5000, '🎯 ONE HUNDRED AND EIGHTY!! A NAIL IN THE BULLSEYE! +£500'); bigFlash('BULLSEYE!'); }
    }
  }
}

// ---------- 🍸 the bar: counter, back bar, stools, REXY LIGHT neon ----------
function buildBar() {
  const { THREE, std, addMesh, SURF, mats } = X, { cx0, cx1, z0, z1, top, sx1, shelves } = BAR;
  const front = std(0x4a2a18, { roughness: 0.6 }), topM = std(0x2a1a10, { roughness: 0.25, metalness: 0.1 });
  staticBox(cx1 - cx0, top - 0.04, z1 - z0, (cx0 + cx1) / 2, (top - 0.04) / 2, (z0 + z1) / 2, front, mats.mWall).label = 'Bar';
  staticBox(cx1 - cx0 + 0.08, 0.04, z1 - z0 + 0.04, (cx0 + cx1) / 2 + 0.02, top - 0.02, (z0 + z1) / 2 - 0.02, topM).label = 'Bar';
  SURF.push({ x0: cx0, x1: cx1 + 0.06, z0: z0 - 0.04, z1, y: top });
  addMesh(new THREE.CylinderGeometry(0.012, 0.012, z1 - z0, 8), std(0xd8a84a, { metalness: 0.9, roughness: 0.2 }), cx1 + 0.08, 0.18, (z0 + z1) / 2, { rx: Math.PI / 2 });   // foot rail
  // back bar: a mirror and three glass shelves on the west wall
  const bz0 = z0 + 0.15, bz1 = z1 - 0.1;
  addMesh(new THREE.PlaneGeometry(bz1 - bz0, 0.8), std(0x8aa0b8, { metalness: 0.9, roughness: 0.15 }), B.x0 + 0.006, 1.55, (bz0 + bz1) / 2, { ry: Math.PI / 2, cast: false });
  const glassM = new THREE.MeshStandardMaterial({ color: 0xd8f0ff, transparent: true, opacity: 0.45, roughness: 0.1 });
  for (const y of shelves) {
    staticBox(sx1 - B.x0, 0.02, bz1 - bz0, (B.x0 + sx1) / 2, y - 0.01, (bz0 + bz1) / 2, glassM).label = 'Shelf';
    SURF.push({ x0: B.x0, x1: sx1, z0: bz0, z1: bz1, y });
  }
  for (const z of [bz0, bz1]) addMesh(new THREE.BoxGeometry(0.22, 0.62, 0.02), std(0x2a1a10), (B.x0 + sx1) / 2, 1.5, z);
  const glow = new THREE.PointLight(0xffb060, 1.0, 2.6, 1.5); glow.position.set(-2.0, 1.7, 1.45); X.scene.add(glow);
  // three bar stools in front of the counter: two hits (or one frozen pea) and over they go
  S.stools = [];
  for (const z of [0.98, 1.43, 1.88]) buildStool(-1.32, z);
  buildBarNeon();
}
function buildStool(x, z) {
  const { THREE, std } = X;
  const G = new THREE.Group(); G.position.set(x, 0, z); X.scene.add(G);
  const piv = new THREE.Group(); G.add(piv);
  const chrome = std(0xc8ccd0, { metalness: 0.9, roughness: 0.2 });
  const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.16, 0.07, 20), std(0xb0202a, { roughness: 0.45 })); seat.position.y = 0.74; seat.castShadow = true; piv.add(seat);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.7, 10), chrome); post.position.y = 0.36; post.castShadow = true; piv.add(post);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.03, 20), chrome); base.position.y = 0.015; base.castShadow = true; piv.add(base);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.01, 6, 20), chrome); ring.position.y = 0.3; ring.rotation.x = Math.PI / 2; piv.add(ring);
  const body = boxBody(0.34, 0.8, 0.34, V(x, 0.4, z), null, 'Bar stool');
  const St = { G, piv, body, hits: 0, a: 0, av: 0, down: false, dir: 1 };
  body.onPea = (p, pt) => {
    if (St.down || St.falling) return true;
    St.hits += p.kind === 'f' ? 2 : 1; X.sfx.clunk();
    if (St.hits < 2) { St.wob = 0.4; return true; }
    St.falling = true; drop(body);
    // over it goes, away from whoever shot it
    const from = p.body ? p.body.position : V(0, 0.6, 0.3), d = V(x - from.x, 0, z - from.z).normalize();
    St.axis = V(d.z, 0, -d.x); X.award(400, pt);
    return true;
  };
  S.stools.push(St);
}
function updateStools(dt) {
  for (const St of S.stools || []) {
    if (St.wob > 0) { St.wob -= dt; St.piv.rotation.z = Math.sin(St.wob * 40) * 0.05 * St.wob; }
    if (!St.falling || St.down) continue;
    St.av += dt * 9; St.a = Math.min(Math.PI / 2 - 0.12, St.a + St.av * dt);
    St.piv.quaternion.setFromAxisAngle(St.axis, -St.a);
    St.piv.position.copy(V().crossVectors(V(0, 1, 0), St.axis).multiplyScalar(-0.2 * Math.sin(St.a)));
    if (St.a >= Math.PI / 2 - 0.12) {
      St.down = true; X.sfx.crash(0.4); X.shake = 0.1;
      if (S.stools.every(q => q.down)) X.secret('stools', 1500, '🍺 ALL THE BAR STOOLS KNOCKED OVER! +£150');
    }
  }
}
// REXY LIGHT in neon on the wall over the back bar, one letter at a time
const FONT = {
  R: [[[0, 0], [0, 1], [0.7, 1], [0.85, 0.85], [0.85, 0.65], [0.7, 0.5], [0, 0.5]], [[0.4, 0.5], [0.85, 0]]],
  E: [[[0.85, 1], [0, 1], [0, 0], [0.85, 0]], [[0, 0.5], [0.6, 0.5]]],
  X: [[[0, 1], [0.85, 0]], [[0.85, 1], [0, 0]]],
  Y: [[[0, 1], [0.42, 0.5], [0.85, 1]], [[0.42, 0.5], [0.42, 0]]],
  L: [[[0, 1], [0, 0], [0.8, 0]]],
  I: [[[0.2, 1], [0.2, 0]]],
  G: [[[0.85, 0.85], [0.7, 1], [0.15, 1], [0, 0.85], [0, 0.15], [0.15, 0], [0.7, 0], [0.85, 0.15], [0.85, 0.45], [0.45, 0.45]]],
  H: [[[0, 1], [0, 0]], [[0.85, 1], [0.85, 0]], [[0, 0.5], [0.85, 0.5]]],
  T: [[[0, 1], [0.85, 1]], [[0.42, 1], [0.42, 0]]],
};
function buildBarNeon() {
  const { THREE } = X, x = B.x0 + 0.03, y0 = 2.06, lh = 0.15, lw = 0.11, z0 = 1.98;
  const N = S.neon = { pieces: [], left: 0 };
  N.light = new THREE.PointLight(0xff4a8a, 0.5, 2.5, 1.5); N.light.position.set(x + 0.4, y0 + 0.1, 1.45); X.scene.add(N.light);
  let u = 0;
  for (const ch of 'REXY LIGHT') {
    if (ch === ' ') { u += 0.1; continue; }
    const col = 'REXY'.includes(ch) && u < 0.7 ? 0xff2a6a : 0x3ae8ff;
    const strokes = FONT[ch].map(s => s.map(([a, b]) => V(x, y0 + b * lh, z0 - u - a * lw)));
    const P = { meshes: [], c: col, out: false, bodies: [] };
    for (const pts of strokes) {
      const path = new THREE.CurvePath(); for (let i = 0; i < pts.length - 1; i++) path.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
      const core = new THREE.Mesh(new THREE.TubeGeometry(path, pts.length * 6, 0.007, 6, false), new THREE.MeshBasicMaterial({ color: col }));
      const glow = new THREE.Mesh(new THREE.TubeGeometry(path, pts.length * 6, 0.02, 6, false), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false }));
      X.scene.add(core, glow); P.meshes.push({ core, glow });
    }
    const b = boxBody(0.06, lh + 0.04, (ch === 'I' ? 0.06 : lw) + 0.03, V(x + 0.02, y0 + lh / 2, z0 - u - lw * 0.42), null, 'Neon sign');
    b.onPea = (p, pt) => { neonOut(P, pt); return true; }; P.bodies.push(b);
    N.pieces.push(P); N.left++;
    u += (ch === 'I' ? 0.07 : lw + 0.035);
  }
}
function neonOut(P, pt) {
  const N = S.neon; if (P.out) return;
  P.out = true; P.flick = 0.45; N.left--;
  for (const b of P.bodies) drop(b);
  for (let i = 0; i < 10; i++) X.spark(pt, P.c); X.sfx.pop(); X.tone(1200, 0.12, { type: 'square', vol: 0.05, to: 300 });
  X.award(100, pt);
  N.light.intensity = 0.5 * N.left / N.pieces.length;
  if (!N.left) X.secret('neon', 1000, '🍻 REXY LIGHT SHOT OUT! +£100');
}
function updateNeon(dt) {
  for (const P of (S.neon && S.neon.pieces) || []) {
    if (!P.out || P.flick === undefined) continue;
    P.flick -= dt; const on = P.flick > 0 && Math.random() < 0.5;
    for (const q of P.meshes) { q.glow.visible = on; q.core.material.color.setHex(on ? P.c : 0x4a4448); }
    if (P.flick <= 0) P.flick = undefined;
  }
}
// the spirits: anything knocked off smashes; all of them gone = the floor's swimming in it
const spirits = () => X.items.filter(it => SPIRITS.test(it.name));
const allSpilt = () => { const l = spirits(); return l.length > 0 && l.every(it => it.gone || it.knocked); };
function updateBar(dt) {
  for (const it of spirits()) if (it.knocked && !it.gone && it.brk && it.body.position.y < 0.3) X.shatter(it);
  const F = S.barFire;
  if (!F && S.wreck > 0) {   // the crashed train fizzes and sparks for a while
    S.wreck -= dt;
    if (Math.random() < dt * 14) X.spark(S.wreckAt.clone().add(V(X.rnd(-0.1, 0.1), 0.05, X.rnd(-0.1, 0.1))), Math.random() < 0.5 ? 0xbfe6ff : 0xffd24a);
    if (allSpilt()) igniteBar();
  }
  if (F && F.t < 26) {
    F.t += dt; const k = F.t < 1 ? F.t : F.t < 20 ? 1 : (26 - F.t) / 6;
    for (let i = 0; i < 40 * dt * k * 10; i++) {
      const at = V(X.rnd(B.x0 + 0.05, BAR.cx1), 0, X.rnd(BAR.z0 - 0.3, B.z1 - 0.05)); at.y = X.surfaceAt(at.x, at.z, 2.2) + 0.02;
      flame(at, 1.6, 0.6); if (Math.random() < 0.25) smoke(at.clone().add(V(0, 0.4, 0)), 1.4);
    }
    F.light.intensity = k * (4 + Math.random() * 2);
    if (Math.random() < dt * 5) X.sfx.crackle();
    if ((F.sc += dt) > 0.4 && F.t < 18) { F.sc = 0; scorch(V(X.rnd(B.x0 + 0.1, BAR.cx1 + 0.2), 0.003, X.rnd(BAR.z0, B.z1 - 0.1)), V(0, 1, 0), X.rnd(0.3, 0.6)); scorch(V(B.x0 + 0.003, X.rnd(0.5, 2.2), X.rnd(BAR.z0, B.z1 - 0.1)), V(1, 0, 0), X.rnd(0.3, 0.6)); }
  }
}
function igniteBar() {
  if (S.barFire) return;
  const { THREE } = X, c = V(-2.0, 0.8, 1.45);
  S.barFire = { t: 0, sc: 0, light: new THREE.PointLight(0xff7a2a, 0, 6, 1.3) }; S.barFire.light.position.set(-1.7, 1.0, 1.45); X.scene.add(S.barFire.light);
  X.sfx.boom(); X.flash(c, 0xff8a2a, 9, 0.6); X.shake = 0.6;
  X.explode?.(c, { radius: 0.8, power: 1.5, flash: 40, fire: 40, smoke: 30, sparks: 40 });
  X.secret('barfire', 5000, "🔥 THE BAR'S ON FIRE! +£500"); bigFlash('LAST ORDERS!');
}

// ---------- 🚂 the model railway round the room, above head height ----------
function railPath() {
  const x0 = B.x0 + RAIL.inset, x1 = B.x1 - RAIL.inset, z0 = B.z0 + RAIL.inset, z1 = B.z1 + -RAIL.inset, r = RAIL.r;
  // a rounded rectangle, clockwise from above starting on the north side heading east
  const segs = [];
  const line = (ax, az, bx, bz) => segs.push({ len: Math.hypot(bx - ax, bz - az), at: u => [ax + (bx - ax) * u, az + (bz - az) * u] });
  const arc = (cx, cz, a0) => segs.push({ len: r * Math.PI / 2, at: u => { const a = a0 + u * Math.PI / 2; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r]; } });
  line(x0 + r, z0, x1 - r, z0); arc(x1 - r, z0 + r, -Math.PI / 2);
  line(x1, z0 + r, x1, z1 - r); arc(x1 - r, z1 - r, 0);
  line(x1 - r, z1, x0 + r, z1); arc(x0 + r, z1 - r, Math.PI / 2);
  line(x0, z1 - r, x0, z0 + r); arc(x0 + r, z0 + r, Math.PI);
  const L = segs.reduce((a, s) => a + s.len, 0);
  const at = s => { s = ((s % L) + L) % L; for (const g of segs) { if (s <= g.len) { const [x, z] = g.at(s / g.len); return V(x, RAIL.y, z); } s -= g.len; } return V(); };
  return { L, at };
}
function buildRailway() {
  const { THREE, std, scene, addMesh } = X, P = S.rail = railPath();
  const shelf = std(0xffffff, { map: tex.wood(X), roughness: 0.8 }), dp = 0.12, y = RAIL.y;   // narrow, so the train shows over its edge
  // the shelf it runs on, right round the walls on brackets
  addMesh(new THREE.BoxGeometry(B.x1 - B.x0, 0.02, dp), shelf, 0, y - 0.01, B.z0 + dp / 2);
  addMesh(new THREE.BoxGeometry(B.x1 - B.x0, 0.02, dp), shelf, 0, y - 0.01, B.z1 - dp / 2);
  addMesh(new THREE.BoxGeometry(dp, 0.02, B.z1 - B.z0 - 2 * dp), shelf, B.x0 + dp / 2, y - 0.01, 0);
  addMesh(new THREE.BoxGeometry(dp, 0.02, B.z1 - B.z0 - 2 * dp), shelf, B.x1 - dp / 2, y - 0.01, 0);
  const brk = std(0x2a2a2a, { metalness: 0.5 });
  for (let x = -2.2; x <= 2.2; x += 1.1) for (const z of [B.z0, B.z1]) addMesh(new THREE.BoxGeometry(0.02, 0.1, 0.14), brk, x, y - 0.07, z + (z < 0 ? 0.07 : -0.07), { cast: false });
  for (let z = -1.6; z <= 1.6; z += 1.1) for (const x of [B.x0, B.x1]) if (!(x < 0 && z > 0.5)) addMesh(new THREE.BoxGeometry(0.14, 0.1, 0.02), brk, x + (x < 0 ? 0.07 : -0.07), y - 0.07, z, { cast: false });
  // track: straight sections of a fixed length (chords round the corners)
  const n = 40, len = P.L / n, wood = std(0x8a6a4a, { roughness: 0.8 }), rail = std(0x9aa0a8, { metalness: 0.8, roughness: 0.3 }), loosew = std(0xc8a070, { roughness: 0.7 });
  S.track = [];
  let looseK = 0, best = 9;
  for (let k = 0; k < n; k++) { const m = P.at((k + 0.5) * len); const d = Math.abs(m.x - (B.x0 + RAIL.inset)) + Math.abs(m.z - RAIL.looseZ); if (d < best) { best = d; looseK = k; } }
  for (let k = 0; k < n; k++) {
    const a = P.at(k * len), b = P.at((k + 1) * len), mid = a.clone().add(b).multiplyScalar(0.5), d = b.clone().sub(a), l = d.length(), ry = Math.atan2(d.x, d.z);
    const g = new THREE.Group(); g.position.copy(mid); g.rotation.y = ry; scene.add(g);
    const loose = k === looseK;
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.015, l - 0.006), loose ? loosew : wood); base.position.y = 0.008; base.castShadow = true; g.add(base);
    for (let s = -0.4; s <= 0.4; s += 0.1) { const sl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.006, 0.012), std(0x5a3a22)); sl.position.set(0, 0.018, s * l); g.add(sl); }
    for (const o of [-0.025, 0.025]) { const rl = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.01, l - 0.004), rail); rl.position.set(o, 0.025, 0); g.add(rl); }
    const T = { k, g, s0: k * len, s1: (k + 1) * len, loose, out: false, t: 0 };
    if (loose) {   // the one link that wobbles: a big target (the whole edge of the shelf under it too)
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0));
      const body = boxBody(0.2, 0.12, l, V(mid.x + 0.04, y - 0.02, mid.z), q, 'Train track');
      body.onPea = (p, pt) => { if (T.out) return true; T.out = true; drop(body); X.sfx.clunk(); X.award(50, pt); return true; };
      T.body = body;
    }
    S.track.push(T);
  }
  S.looseT = S.track[looseK];
  // the train: an engine, a coal tender and three wagons
  const cars = [[0x1a5a2a, 'engine'], [0x1a1a1a, 'tender'], [0xc0202a], [0x2a5ad8], [0xe8b01a]].map(([col, kind]) => {
    const g = new THREE.Group(); scene.add(g);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.05, kind === 'engine' ? 0.16 : 0.12), std(col, { roughness: 0.4 })); body.position.y = 0.06; body.castShadow = true; g.add(body);
    if (kind === 'engine') {
      const boiler = new THREE.Mesh(cyl(X, 0.028, 0.028, 0.1, 12), std(col, { roughness: 0.35 })); boiler.rotation.x = Math.PI / 2; boiler.position.set(0, 0.09, 0.03); g.add(boiler);
      const ch = new THREE.Mesh(cyl(X, 0.01, 0.014, 0.04, 8), std(0x1c1c1e)); ch.position.set(0, 0.13, 0.065); g.add(ch);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.06, 0.05), std(col)); cab.position.set(0, 0.11, -0.05); g.add(cab);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 4), std(0xffe08a, { emissive: 0xffd24a, emissiveIntensity: 1 })); lamp.position.set(0, 0.07, 0.082); g.add(lamp);
    } else if (kind === 'tender') { const coal = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.02, 0.1), std(0x111111, { roughness: 1 })); coal.position.y = 0.09; g.add(coal); }
    else { const load = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.03, 0.1), std(0xc89a5a)); load.position.y = 0.1; g.add(load); }
    for (const [wx, wz] of [[-0.035, -0.04], [0.035, -0.04], [-0.035, 0.04], [0.035, 0.04]]) { const w = new THREE.Mesh(cyl(X, 0.016, 0.016, 0.01, 10), std(0x1c1c1e)); w.rotation.z = Math.PI / 2; w.position.set(wx, 0.022, wz); g.add(w); }
    return { g, off: false };
  });
  S.train = { cars, s: 0.5, gap: 0.17, derailed: false, crashed: false };
  placeTrain(0);
}
function placeTrain(dt) {
  const Tr = S.train, P = S.rail;
  if (!Tr.derailed) Tr.s += RAIL.speed * dt;
  Tr.cars.forEach((C, i) => {
    if (C.off) return;
    const s = Tr.s - i * Tr.gap, p = P.at(s), q = P.at(s + 0.02);
    C.g.position.copy(p); C.g.rotation.set(0, Math.atan2(q.x - p.x, q.z - p.z), 0);
    // the loose link: off the rails, off the shelf and down into the bar
    const L = S.looseT, sm = ((s % P.L) + P.L) % P.L;
    if (i === 0 && L.out && sm > L.s0 && sm < L.s1) {
      Tr.derailed = true; X.sfx.crash(0.3);
      Tr.cars.forEach((K, j) => {
        K.off = true;
        const f = flyOff(K.g, V(X.rnd(1.0, 1.3), X.rnd(0.1, 0.3), X.rnd(-0.25, 0.25)), 0.03, { onLand: j === 0 ? trainCrash : null });
        f.delay = j * 0.1;
      });
    }
  });
}
function trainCrash(f) {
  const Tr = S.train; if (Tr.crashed) return; Tr.crashed = true;
  const at = f.m.position.clone();
  X.sfx.crash(1); X.shake = 0.3; X.flash(at, 0xbfe6ff, 4, 0.3);
  for (let i = 0; i < 20; i++) X.spark(at, i % 2 ? 0xbfe6ff : 0xffd24a);
  // it takes the nearest bottles with it
  spirits().filter(it => !it.gone).sort((a, b) => a.body.position.distanceTo(at) - b.body.position.distanceTo(at)).slice(0, 4).forEach(it => { if (it.brk) X.shatter(it); });
  X.secret('derailed', 2000, '🚂 TRAIN DERAILED INTO THE BAR! +£200');
  S.wreck = 15; S.wreckAt = at;
  if (allSpilt()) igniteBar();
}
function updateTrain(dt) {
  const Tr = S.train; if (!Tr) return;
  const L = S.looseT; L.t += dt;
  if (!L.out) { L.g.position.y = RAIL.y + Math.max(0, Math.sin(L.t * 6)) * 0.008; L.g.rotation.z = Math.sin(L.t * 6) * 0.05; }
  else if (!L.moved) { L.moved = true; flyOff(L.g, V(0.6, 0.3, 0.1), 0.01); }
  placeTrain(dt);
  if (!Tr.derailed && ((Tr.chuff = (Tr.chuff || 0) - dt) <= 0)) { Tr.chuff = 0.45; X.noise(0.06, { vol: 0.015, freq: 1800, q: 1 }); }
}

// ---------- ✈️ model aeroplanes on strings ----------
function buildPlane(x, y, z, col, ry, kind) {
  const { THREE, std, scene, addMesh } = X, g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g);
  const body = std(col, { roughness: 0.45 }), dark = std(0x2a2a2a);
  const fus = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.018, 0.36, 10), body); fus.rotation.x = Math.PI / 2; fus.castShadow = true; g.add(fus);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), body); nose.position.z = 0.18; g.add(nose);
  const prop = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.012, 0.006), dark); prop.position.z = 0.21; g.add(prop);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.01, 0.09), body); wing.position.set(0, kind === 'bi' ? -0.03 : 0, 0.05); wing.castShadow = true; g.add(wing);
  if (kind === 'bi') { const top = wing.clone(); top.position.y = 0.05; g.add(top); for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.08, 0.006), dark); st.position.set(s * 0.17, 0.01, 0.05); g.add(st); } }
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.008, 0.05), body); tail.position.set(0, 0, -0.16); g.add(tail);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.07, 0.05), body); fin.position.set(0, 0.035, -0.16); g.add(fin);
  if (kind === 'spit') for (const s of [-1, 1]) { const rd = new THREE.Mesh(new THREE.CircleGeometry(0.025, 14), std(0x1a3a8a)); rd.rotation.x = -Math.PI / 2; rd.position.set(s * 0.17, 0.006, 0.05); g.add(rd); const r2 = new THREE.Mesh(new THREE.CircleGeometry(0.012, 12), std(0xc0202a)); r2.rotation.x = -Math.PI / 2; r2.position.set(s * 0.17, 0.007, 0.05); g.add(r2); }
  const string = addMesh(new THREE.CylinderGeometry(0.0015, 0.0015, H - y - 0.05, 4), std(0xf4f4f4), x, (H + y) / 2, z, { cast: false });
  const hit = boxBody(0.5, 0.16, 0.42, V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), 'Model aeroplane');
  const Pl = { g, string, hit, prop, down: false, kind, t: 0 };
  hit.onPea = (p, pt) => { if (Pl.down) return true; planeDown(Pl, p, pt); return true; };
  (S.planes ||= []).push(Pl);
  return Pl;
}
function planeDown(Pl, p, pt) {
  Pl.down = true; drop(Pl.hit); X.scene.remove(Pl.string); X.sfx.pop(); X.award(150, pt);
  if (Pl.window) {   // it glides out of the open window, and somewhere out there…
    Pl.glide = 0; Pl.from = Pl.g.position.clone();
  } else {
    flyOff(Pl.g, V(X.rnd(-0.5, 0.5), 0, X.rnd(-0.5, 0.5)), 0.03, { onLand: () => { X.sfx.crash(0.2); smashAt(Pl.g.position.clone(), [0xc8c0b0, 0x2a2a2a], 6, 0.02, 0.6); } });
  }
  if (S.planes.every(q => q.down)) X.secret('planes', 1500, '✈️ EVERY MODEL AEROPLANE SHOT DOWN! +£150');
}
function updatePlanes(dt) {
  for (const Pl of S.planes || []) {
    Pl.t += dt;
    if (!Pl.down) { Pl.g.rotation.y += Math.sin(Pl.t * 0.7) * dt * 0.08; Pl.prop.rotation.z += dt * 2; continue; }
    if (Pl.glide === undefined || Pl.glide > 3) continue;
    Pl.glide += dt; Pl.prop.rotation.z += dt * 30;
    const u = Pl.glide / 1.6, wx = B.x1 + 0.05, w = V(wx, (WIN.y0 + WIN.y1) / 2, Pl.from.z), far = V(5.2, 0.6, Pl.from.z + 0.3);
    if (u <= 1) { Pl.g.position.lerpVectors(Pl.from, w, ease(u)); Pl.g.position.y = Pl.from.y + (w.y - Pl.from.y) * u; }
    else { const v = Math.min(1, (u - 1) / 0.8); Pl.g.position.lerpVectors(w, far, v); }
    Pl.g.rotation.set(0.25, Math.PI / 2, Math.sin(Pl.glide * 4) * 0.2);
    if (Pl.glide > 2.9 && !Pl.cat) {
      Pl.cat = true; Pl.g.visible = false;
      // MRRROWWW!
      X.tone(700, 0.35, { type: 'sawtooth', vol: 0.16, to: 1700 }); X.tone(1700, 0.55, { type: 'sawtooth', vol: 0.14, to: 520, delay: 0.33 });
      X.tone(1100, 0.3, { type: 'square', vol: 0.05, to: 1900, delay: 0.05 }); X.noise(0.8, { vol: 0.12, freq: 2600, q: 3 });
      X.noise(0.5, { vol: 0.08, freq: 900, q: 1, delay: 0.9 });
      X.floatText('🐈 MRRROWWW!', V(B.x1 - 0.3, 1.7, Pl.from.z));
      X.secret('cat', 3000, '🐈 SPITFIRE DOWN IN THE GARDEN… THE CAT WAS NOT AMUSED! +£300');
    }
  }
}

// ---------- 💡 fluorescent tubes on the ceiling ----------
function buildTubes() {
  const { THREE, std, scene, addMesh } = X;
  S.tubes = [];
  for (const z of [-1.1, 0.15, 1.4]) {
    const y = H - 0.04;
    addMesh(new THREE.BoxGeometry(1.3, 0.04, 0.09), std(0xf4f4f0, { roughness: 0.5 }), 0, y, z, { cast: false });
    const glass = std(0xffffff, { emissive: 0xf4fbff, emissiveIntensity: 1.2, roughness: 0.2 });
    const tube = addMesh(new THREE.CylinderGeometry(0.017, 0.017, 1.2, 10), glass, 0, y - 0.04, z, { rz: Math.PI / 2, cast: false });
    const light = new THREE.PointLight(0xeef6ff, 1.7, 5.5, 1.2); light.position.set(0, y - 0.15, z); scene.add(light);
    const body = boxBody(1.25, 0.08, 0.08, V(0, y - 0.04, z), null, 'Fluorescent tube');
    const T = { body, tube, light, glass, out: false, fl: 0, t: Math.random() * 9 };
    body.onPea = (p, pt) => {
      if (T.out) return true; T.out = true; drop(body); T.fl = 0.6;
      X.sfx.shatter?.(); X.sfx.pop(); X.award(100, pt);
      smashAt(V(pt.x, y - 0.05, z), [0xffffff, 0xe8f4ff], 18, 0.025, 0.2);
      if (S.tubes.every(q => q.out)) X.secret('tubes', 1500, '💡 EVERY STRIP LIGHT SHOT OUT! +£150');
      return true;
    };
    S.tubes.push(T);
  }
}
function updateTubes(dt) {
  for (const T of S.tubes || []) {
    T.t += dt;
    if (!T.out) { if (Math.random() < dt * 0.15) T.fl = -0.12; if (T.fl < 0) { T.fl += dt; T.light.intensity = Math.random() < 0.5 ? 0.3 : 1.7; if (T.fl >= 0) { T.fl = 0; T.light.intensity = 1.7; } } continue; }
    if (T.fl > 0) { T.fl -= dt; const on = Math.random() < 0.4; T.light.intensity = on ? 1.4 : 0; T.glass.emissiveIntensity = on ? 1 : 0; if (T.fl <= 0) { T.light.intensity = 0; T.glass.emissiveIntensity = 0; T.tube.visible = false; } }
  }
}

export default {
  noun: 'man cave',
  goal: 'off the workbench, shelves and bar',
  bounds: B,
  secrets: {
    axe: '🪓 Log split by the axe', cat: '🐈 Spitfire out of the window (and the cat)', planes: '✈️ Every model aeroplane shot down',
    derailed: '🚂 Train derailed into the bar', barfire: "🔥 The bar's on fire", nails: '🪚 Nails in every wall',
    bullseye: '🎯 A nail in the bullseye', hammer: '🔨 Hammer in the dartboard', stools: '🍺 All the bar stools knocked over',
    tubes: '💡 Every strip light shot out', neon: '🍻 REXY LIGHT neon shot out',
  },
  sun: { pos: [6, 5, -2], target: [0, 0, 0], intensity: 0.35, color: 0xb8c8ff },
  hemi: { sky: 0xf0f0ff, ground: 0x5a544a, intensity: 0.9 },
  background: 0x0a1430,
  tour: { c: [0, 0], r: 1.0, h: 1.6, corner: [2.2, 2.3, 1.9], look: [-1.0, 0.8, -1.2] },
  props,

  build(XX) {
    X = XX;
    const { THREE, CANNON, addMesh, staticBody, std, SURF, mats, scene, world } = X;
    for (const k in S) delete S[k];
    window.__room = S; S.X = X;
    const W = B.x1 - B.x0, D = B.z1 - B.z0;

    // ---- shell: concrete floor, painted block walls, ceiling ----
    addMesh(new THREE.PlaneGeometry(W, D), std(0xffffff, { map: tex.concrete(X), roughness: 0.9 }), 0, 0, 0, { rx: -Math.PI / 2, cast: false });
    const fb = new CANNON.Body({ mass: 0, material: mats.mStatic, shape: new CANNON.Plane() }); fb.quaternion.setFromEuler(-Math.PI / 2, 0, 0); world.addBody(fb);
    addMesh(new THREE.PlaneGeometry(W, D), std(0xe8e6e0, { roughness: 1 }), 0, H, 0, { rx: Math.PI / 2, cast: false });
    const wall = std(0xffffff, { map: tex.blocks(X), roughness: 0.95 });
    addMesh(new THREE.PlaneGeometry(W, H), wall, 0, H / 2, B.z0, { cast: false });
    addMesh(new THREE.PlaneGeometry(W, H), wall, 0, H / 2, B.z1, { ry: Math.PI, cast: false });
    addMesh(new THREE.PlaneGeometry(D, H), wall, B.x0, H / 2, 0, { ry: Math.PI / 2, cast: false });
    // east wall with the window opening
    const ew = (z0, z1, y0, y1) => addMesh(new THREE.PlaneGeometry(z1 - z0, y1 - y0), wall, B.x1, (y0 + y1) / 2, (z0 + z1) / 2, { ry: -Math.PI / 2, cast: false });
    ew(B.z0, WIN.z0, 0, H); ew(WIN.z1, B.z1, 0, H); ew(WIN.z0, WIN.z1, 0, WIN.y0); ew(WIN.z0, WIN.z1, WIN.y1, H);
    staticBody(W + 1, H, 0.4, 0, H / 2, B.z0 - 0.2, mats.mWall); staticBody(W + 1, H, 0.4, 0, H / 2, B.z1 + 0.2, mats.mWall);
    staticBody(0.4, H, D + 1, B.x0 - 0.2, H / 2, 0, mats.mWall);
    staticBody(0.4, H, B.z1 - WIN.z1 + 0.5, B.x1 + 0.2, H / 2, (WIN.z1 + B.z1 + 0.5) / 2, mats.mWall);
    staticBody(0.4, H, WIN.z0 - B.z0 + 0.5, B.x1 + 0.2, H / 2, (B.z0 - 0.5 + WIN.z0) / 2, mats.mWall);
    staticBody(0.4, WIN.y0, WIN.z1 - WIN.z0, B.x1 + 0.2, WIN.y0 / 2, (WIN.z0 + WIN.z1) / 2, mats.mWall);
    staticBody(0.4, H - WIN.y1, WIN.z1 - WIN.z0, B.x1 + 0.2, (H + WIN.y1) / 2, (WIN.z0 + WIN.z1) / 2, mats.mWall);
    staticBody(W, 0.2, D, 0, H + 0.1, 0, mats.mWall);
    // the window: frame, an open casement, the night garden outside
    {
      const fr = std(0xf4f4f0, { roughness: 0.5 }), wz = (WIN.z0 + WIN.z1) / 2, ww = WIN.z1 - WIN.z0, wh = WIN.y1 - WIN.y0;
      for (const [y, h] of [[WIN.y0, 0.05], [WIN.y1, 0.05]]) addMesh(new THREE.BoxGeometry(0.2, h, ww + 0.1), fr, B.x1 + 0.05, y, wz);
      for (const z of [WIN.z0, WIN.z1]) addMesh(new THREE.BoxGeometry(0.2, wh, 0.05), fr, B.x1 + 0.05, (WIN.y0 + WIN.y1) / 2, z);
      addMesh(new THREE.BoxGeometry(0.22, 0.03, ww), fr, B.x1 - 0.02, WIN.y0 - 0.01, wz);   // sill
      const cas = new THREE.Group(); cas.position.set(B.x1 + 0.12, (WIN.y0 + WIN.y1) / 2, WIN.z1); cas.rotation.y = -1.1; scene.add(cas);   // swung wide open, outwards
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(ww - 0.06, wh - 0.06), new THREE.MeshStandardMaterial({ color: 0xa8c8e8, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false })); gl.position.z = -ww / 2; gl.rotation.y = Math.PI / 2; cas.add(gl);
      for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, ww), fr); b.position.set(0, s * wh / 2, -ww / 2); cas.add(b); }
      addMesh(new THREE.PlaneGeometry(9, 4.5), new THREE.MeshBasicMaterial({ map: tex.garden(X) }), 5.4, 1.4, wz, { ry: -Math.PI / 2, cast: false });
      const moon = new THREE.PointLight(0x9ab0ff, 0.6, 5, 1.5); moon.position.set(B.x1 - 0.3, 1.7, wz); scene.add(moon);
    }

    // ---- north: the workbench, pegboard of tools and a shelf ----
    {
      const { x0, x1, z0, z1, top } = BENCH;
      const ply = std(0xffffff, { map: tex.wood(X), roughness: 0.75 }), dark = std(0x5a4a3a, { roughness: 0.8 });
      staticBox(x1 - x0, 0.06, z1 - z0, (x0 + x1) / 2, top - 0.03, (z0 + z1) / 2, ply).label = 'Workbench';
      SURF.push({ x0, x1, z0, z1, y: top });
      // a solid front underneath (dead, so the ball stops against it), with drawers drawn on
      staticBox(x1 - x0, top - 0.06, 0.03, (x0 + x1) / 2, (top - 0.06) / 2, z1 - 0.015, dark).label = 'Workbench';
      for (let x = x0 + 0.35; x < x1; x += 0.7) for (const y of [0.25, 0.6]) {
        addMesh(new THREE.BoxGeometry(0.6, 0.3, 0.01), std(0x6a5a48, { roughness: 0.7 }), x, y, z1 + 0.006, { cast: false });
        addMesh(new THREE.BoxGeometry(0.12, 0.02, 0.02), std(0xb8bcc4, { metalness: 0.8 }), x, y + 0.08, z1 + 0.015);
      }
      staticBox(x1 - x0, top, 0.6, (x0 + x1) / 2, top / 2, (z0 + z1) / 2 - 0.02, null);   // fill (nothing rolls under)
      // a vice on the right-hand end
      const vm = std(0x2a4a8a, { metalness: 0.5, roughness: 0.4 });
      addMesh(new THREE.BoxGeometry(0.14, 0.1, 0.16), vm, x1 - 0.15, top + 0.05, z1 - 0.06);
      addMesh(new THREE.BoxGeometry(0.16, 0.08, 0.03), vm, x1 - 0.15, top + 0.07, z1 + 0.03);
      addMesh(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 8), std(0xc8ccd0, { metalness: 0.9 }), x1 - 0.15, top + 0.05, z1 + 0.08, { rz: Math.PI / 2 });
      staticBody(0.16, 0.12, 0.22, x1 - 0.15, top + 0.06, z1 - 0.04, mats.mWall).label = 'Vice';
      // pegboard with tools hung on it (scenery)
      addMesh(new THREE.PlaneGeometry(x1 - x0 - 0.2, 0.75), std(0xffffff, { map: tex.peg(X), roughness: 0.9 }), (x0 + x1) / 2 + 0.05, top + 0.47, B.z0 + 0.012, { cast: false });
      const st = std(0xb8bcc4, { metalness: 0.85, roughness: 0.3 }), hnd = [0xd8202a, 0x2a5ad8, 0xe8b01a, 0x1a8a3a];
      for (let i = 0; i < 9; i++) { const x = x0 + 0.4 + i * 0.25; addMesh(new THREE.BoxGeometry(0.02, 0.22 + (i % 3) * 0.04, 0.008), st, x, top + 0.5, B.z0 + 0.02, { cast: false }); }
      for (let i = 0; i < 6; i++) { const x = x0 + 0.45 + i * 0.38; addMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 8), std(hnd[i % 4]), x, top + 0.23, B.z0 + 0.025, { cast: false }); addMesh(new THREE.CylinderGeometry(0.003, 0.003, 0.1, 6), st, x, top + 0.13, B.z0 + 0.025, { cast: false }); }
      for (let i = 0; i < 4; i++) { const x = x0 + 0.7 + i * 0.55; addMesh(new THREE.TorusGeometry(0.06, 0.008, 6, 16, Math.PI * 1.4), std(0x222222), x, top + 0.68, B.z0 + 0.025, { cast: false }); }
      // the shelf over the bench (items sit on it)
      staticBox(x1 - x0, 0.03, 0.27, (x0 + x1) / 2, 1.435, B.z0 + 0.135, ply).label = 'Shelf';
      SURF.push({ x0, x1, z0: B.z0, z1: B.z0 + 0.27, y: 1.45 });
      staticBox(x1 - x0, 0.05, 0.02, (x0 + x1) / 2, 1.475, B.z0 + 0.28, null).label = 'Shelf';   // a little lip
      for (let x = x0 + 0.2; x < x1; x += 0.9) addMesh(new THREE.BoxGeometry(0.02, 0.18, 0.22), std(0x333333, { metalness: 0.5 }), x, 1.33, B.z0 + 0.12, { cast: false });
      buildHammer();
      addMesh(new THREE.PlaneGeometry(0.5, 0.36), std(0x2a2a2a, { roughness: 1 }), SPOT.x, 0.003, SPOT.z - 0.02, { rx: -Math.PI / 2, cast: false });   // rubber mat
    }
    buildAxe();
    buildDartboard();
    buildSaw();
    buildBar();
    buildRailway();
    buildTubes();
    // ---- the aeroplanes: a Spitfire by the window, a biplane and a yellow trainer ----
    buildPlane(1.95, 2.12, -0.85, 0x6a7a4a, -Math.PI / 2 + 0.25, 'spit').window = true;
    buildPlane(-0.7, 2.05, -0.55, 0xc0202a, 0.6, 'bi');
    buildPlane(0.55, 2.1, 1.05, 0xf2c81a, -2.2, 'mono');

    // ---- south: metal shelving, a steel wall cabinet (the gun part) ----
    {
      const steel = std(0x5a6a7a, { metalness: 0.5, roughness: 0.5 }), x0 = 0.25, x1 = 1.95, z0 = B.z1 - 0.36, z1 = B.z1;
      for (const x of [x0 + 0.02, x1 - 0.02]) for (const z of [z0 + 0.02, z1 - 0.02]) addMesh(new THREE.BoxGeometry(0.03, 1.6, 0.03), steel, x, 0.8, z);
      for (const y of [0.45, 0.95, 1.45]) {
        staticBox(x1 - x0, 0.03, z1 - z0, (x0 + x1) / 2, y - 0.015, (z0 + z1) / 2, steel).label = 'Shelving';
        SURF.push({ x0, x1, z0, z1, y });
      }
      // the wall cabinet: 3 frozen peas open it
      const cx = -0.75, cy = 1.55, cw = 0.55, ch = 0.55, cd = 0.28, red = std(0xb0202a, { metalness: 0.45, roughness: 0.4 });
      addMesh(new THREE.BoxGeometry(cw, ch, 0.02), red, cx, cy, B.z1 - 0.01);
      for (const s of [-1, 1]) staticBox(0.02, ch, cd, cx + s * (cw / 2 - 0.01), cy, B.z1 - cd / 2, red, mats.mWall);
      for (const s of [-1, 1]) staticBox(cw, 0.02, cd, cx, cy + s * (ch / 2 - 0.01), B.z1 - cd / 2, red);
      SURF.push({ x0: cx - cw / 2, x1: cx + cw / 2, z0: B.z1 - cd, z1: B.z1, y: cy - ch / 2 + 0.02 });
      let hits = 0;
      const door = X.makeDoor({ hinge: [cx + cw / 2, cy, B.z1 - cd - 0.005], dir: [-1, 0], n: [0, -1], w: cw, h: ch, t: 0.02, mat: red, label: 'Tool cabinet', openAng: 1.8,
        handle: { size: [0.02, 0.1, 0.02], fromEdge: 0.05, y: 0, mat: std(0xc8ccd0, { metalness: 0.9 }) },
        onHit(D, p) { if (D.isOpen) return; if (p.kind === 'f' && ++hits >= 3) { D.openDoor(); S.part.reveal(); } else D.rattle(); } });
      addMesh(new THREE.PlaneGeometry(0.3, 0.08), std(0xffffff, { map: tex.label(X, '#f4f4f4', '#b0202a', 'TOOLS'), roughness: 0.6 }), cx, cy + 0.17, B.z1 - cd - 0.03, { ry: Math.PI, cast: false });
      S.part = X.hidePart(cx, cy - 0.12, B.z1 - 0.15, Math.PI, 0.2);
      S.cabDoor = door;
      // a big red tool chest on the floor (scenery)
      staticBox(0.7, 0.75, 0.45, -1.7, 0.375, B.z1 - 0.23, std(0xc0202a, { metalness: 0.4, roughness: 0.4 }), mats.mWall).label = 'Tool chest';
      for (let i = 0; i < 5; i++) addMesh(new THREE.BoxGeometry(0.5, 0.015, 0.01), std(0xc8ccd0, { metalness: 0.9 }), -1.7, 0.15 + i * 0.13, B.z1 - 0.455, { cast: false });
    }
    // a work lamp on the bench's left (scenery light)
    const lamp = new THREE.PointLight(0xffe0b0, 0.8, 3, 1.4); lamp.position.set(-1.2, 1.3, -1.7); scene.add(lamp);
  },

  tick(dt) {
    if (S.glance && S.glance.length) { const q = S.glance; S.glance = []; for (const f of q) f(); }
    if (!S.ball) { const b = X.items.find(i => i.name === 'Football'); if (b) { S.ball = b; b.noBump = true; b.body.linearDamping = 0.45; b.body.angularDamping = 0.45; } }
    // the old rubber mat under the hammer: a ball rolling slowly over it settles in the middle
    if (S.ball && S.hammer && S.hammer.state === 'perched') {
      const b = S.ball.body, dx = SPOT.x - b.position.x, dz = SPOT.z - b.position.z, d = Math.hypot(dx, dz);
      if (d < 0.32 && d > 0.02 && b.position.y < 0.2 && b.velocity.length() < 1.2) { b.wakeUp(); b.velocity.x += dx / d * dt * 1.6; b.velocity.z += dz / d * dt * 1.6; b.velocity.x *= 1 - dt * 2; b.velocity.z *= 1 - dt * 2; }
    }
    updateFly(dt); updateAxe(dt); updateHammer(dt); updateSaw(dt); updateNails(dt); updateStools(dt); updateNeon(dt);
    updateBar(dt); updateTrain(dt); updatePlanes(dt); updateTubes(dt);
  },
  always(dt) {
    if (S.saw && !S.saw.on) S.saw.blade.rotation.x -= dt * 0;
  },
};
