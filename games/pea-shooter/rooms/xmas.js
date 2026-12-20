// =====================================================================
//  CHRISTMAS EVE — a living room decorated for Christmas. Layout (items, guns) is levels/christmas.json.
//  The pea shooter sits on the coffee table in the middle, facing the fireplace.
//    North wall: chimney breast with an open fire, mantelpiece (cards, candles, clock, nutcrackers), four stockings,
//                a tinsel garland pinned along the wall from the chimney breast to the corner.
//    North-east: the Christmas tree (baubles, lights, angel), presents piled round its stand.
//    East wall:  big bay window with a window seat; snowy garden outside with a snowman.
//    West wall:  Welsh dresser with the nativity scene on it; Santa's little table (cocoa, carrot, mince pie) by the hearth.
//    Floor:      a toy train going round and round its track.
//  Puzzles (no written clues):
//    ✨ Tinsel       — shoot all four pins out (one on the end of the mantel, three on the wall). Mantel pin last and the end
//                      drops onto the hearth in front of the fire; shoot it earlier and the falling tinsel drags it away
//    🧦 Stockings    — shoot them down smallest to biggest: the biggest one flops off the hearth into the fire
//    🔥 Tinsel fire  — a stocking burning in the fire + the tinsel's end on the hearth: it catches and burns round the room
//    🎄 Tree         — shoot all three feet off the stand (hidden among the presents): it falls with a mighty smash.
//                      Down before the tinsel burns, and the fire reaches it: the tree goes up too
//    💀 All three fires burning at once: CONGRATULATIONS, YOU'VE RUINED CHRISTMAS
//    💡 Lights       — every Christmas light (tree, mantel, window) shot out: takes ages, small bonus
//    ⭐ Nativity     — every figure off the dresser, the star shot off and the stable roof shot down
//    ⛄ Snowman      — smash a window pane, then 4 hits in a row along his neck (anything else on him resets it):
//                      his head comes off, and a moment later you're straight into the bonus game: the ❄️ snowflake shoot
//                      in the garden (see flakeBonus). The round's clock waits, then you carry on
//    🚂 Train        — one piece of track wobbles. Shoot it loose and the train derails, rolls on into Santa's table,
//                      breaks its leg and tips the cocoa, carrot and mince pie onto the floor
//    🔴 Tree stripped — every bauble and the angel shot off the tree
//    🎅 Inflatable Santa (beside the fire, west side) — peas bounce clean off him (frozen ones harder), no splat, and
//                      carry on to hit other things. Shoot the wall socket on the chimney breast: the pump stops, he
//                      deflates and flops across the hearth. Then ANY stocking shot down lands on him and slides into
//                      the fire, he catches light, and if the tinsel is all down the flame runs along it to the tree
//                      (standing or not): the other way to ruin Christmas
//    🛷 Neon         — a giant Santa-on-his-sleigh neon over the sofa (south wall): 28 pieces, each shot out on its own
//    📅 Advent       — calendar on the wall left of the fire: 24 doors numbered in a random order. All 24 opened in order
//                      1 to 24 = big prize (one out of order and that's gone for the game)
//    🍽️ Heirlooms    — dresser: frozen peas smash the rack plates, 3 frozen peas shove the stack of plates off (they all
//                      smash), any pea smashes the 5 china ornaments. All of them: FAMILY HEIRLOOMS DESTROYED
//    🍾 Drinks       — the dresser's left cupboard (3 frozen peas) is the drinks cabinet: 10 bottles, each one shot spills
//                      and the trail of booze creeps further towards the fire. Trail at the hearth + the fire roaring
//                      when the Santa → stocking → tinsel chain sets the tree alight: the flame runs back and the
//                      cabinet blows up (and blows the gun part out to you if you hadn't found it)
//  🔧 Gun part (part 4 of 6): behind one of the dresser's two cupboard doors. 3 frozen peas open either door;
//     they rattle the same.
// =====================================================================
let X = null;
const S = {};
const cache = new Map();
const once = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
const B = { x0: -2.6, x1: 2.6, z0: -2.2, z1: 2.2 }, H = 2.5;
const FIRE = { x: 0, y: 0.1, z: -2.0 };                       // the middle of the grate
const HEARTH = { x0: -0.92, x1: 0.92, z0: -1.85, z1: -1.42, y: 0.04 };
const TREE = { x: 2.02, z: -1.62, fall: [-0.86, 0.51] };       // where it stands; which way it falls (into the room)
const TRACK = { x: -1.15, z: -0.45, r: 0.42, n: 12, loose: 6 }; // the loose piece is at the west side (it aims the train at Santa's table)
const SANTA = { x: -1.57, z: -1.5, r: 0.24, top: 0.55 };

// ---------- textures ----------
const tex = {
  boards: X => once('boards', () => X.canvasTex(512, 512, (g, w, h) => {
    const rows = 8, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      let x = -Math.random() * 200;
      while (x < w) {
        const len = 160 + Math.random() * 220, c = 120 + Math.random() * 30 | 0;
        g.fillStyle = `rgb(${c + 40},${c - 5},${c - 50})`; g.fillRect(x, r * rh, len, rh);
        for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(60,30,10,.12)'; g.beginPath(); g.moveTo(x, r * rh + Math.random() * rh); g.lineTo(x + len, r * rh + Math.random() * rh); g.stroke(); }
        g.fillStyle = 'rgba(40,20,5,.5)'; g.fillRect(x, r * rh, 2, rh); x += len;
      }
      g.fillStyle = 'rgba(40,20,5,.45)'; g.fillRect(0, r * rh, w, 2);
    }
  }, [3, 4])),
  rug: X => once('rug', () => X.canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#9a1f2a'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#e8c26a'; g.lineWidth = 6; g.strokeRect(14, 14, w - 28, h - 28); g.lineWidth = 2; g.strokeRect(26, 26, w - 52, h - 52);
    g.fillStyle = '#2a5a3a'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.save(); g.translate(56 + i * 48, 56 + j * 48); g.rotate(Math.PI / 4); g.fillRect(-9, -9, 18, 18); g.restore(); }
  })),
  wall: X => once('wall', () => X.canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#f4e8d2'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) { g.fillStyle = 'rgba(190,150,100,.13)'; g.fillRect(x, 0, 12, h); }
    g.fillStyle = 'rgba(170,40,50,.18)'; for (let x = 16; x < w; x += 64) for (let y = 20; y < h; y += 64) { g.beginPath(); g.arc(x + (y / 64 % 2) * 32, y, 4, 0, 7); g.fill(); }
  }, [6, 2])),
  bricks: X => once('bricks', () => X.canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#2a1c16'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 8; r++) for (let c = -1; c < 4; c++) { const v = 70 + Math.random() * 30 | 0; g.fillStyle = `rgb(${v + 30},${v - 20},${v - 30})`; g.fillRect(c * 40 + (r % 2) * 20 + 2, r * 16 + 2, 36, 12); }
    g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, 0, w, h);
  }, [2, 2])),
  wrap: (X, col, kind) => once('wrap' + col + kind, () => X.canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = col; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,.75)';
    if (kind === 0) for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) { if ((i + j) % 2) continue; g.beginPath(); g.arc(i * 13 + 6, j * 13 + 6, 2.6, 0, 7); g.fill(); }
    else if (kind === 1) for (let i = -4; i < 12; i++) { g.save(); g.translate(i * 16, 0); g.rotate(0.6); g.fillRect(0, -20, 5, 200); g.restore(); }
    else { g.font = '20px serif'; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) g.fillText('★', i * 26 + (j % 2) * 12, j * 26 + 20); }
  })),
  card: (X, k) => once('card' + k, () => X.canvasTex(100, 130, (g, w, h) => {
    const bgs = ['#1f5a3a', '#f4efe2', '#1b2a5a', '#b02030', '#f4efe2'];
    g.fillStyle = bgs[k % 5]; g.fillRect(0, 0, w, h); g.strokeStyle = '#d8b04a'; g.lineWidth = 4; g.strokeRect(5, 5, w - 10, h - 10);
    if (k % 5 === 0) { g.fillStyle = '#3aa05a'; g.beginPath(); g.moveTo(50, 22); g.lineTo(80, 100); g.lineTo(20, 100); g.fill(); g.fillStyle = '#ffd24a'; g.font = '22px serif'; g.fillText('★', 39, 28); for (const [x, y, c] of [[42, 60, '#e0283a'], [60, 80, '#4a8ae8'], [36, 88, '#ffd24a']]) { g.fillStyle = c; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); } }
    else if (k % 5 === 1) { g.fillStyle = '#6a3a22'; g.beginPath(); g.ellipse(50, 72, 26, 22, 0, 0, 7); g.fill(); g.fillStyle = '#e04a2a'; g.beginPath(); g.ellipse(56, 76, 16, 14, 0, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(40, 62, 3, 0, 7); g.fill(); g.fillStyle = '#d8a030'; g.beginPath(); g.moveTo(26, 64); g.lineTo(18, 68); g.lineTo(27, 70); g.fill(); }
    else if (k % 5 === 2) { g.fillStyle = '#ffe080'; g.font = '64px serif'; g.fillText('★', 22, 84); g.fillStyle = '#fff'; for (let i = 0; i < 18; i++) g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    else if (k % 5 === 3) { g.fillStyle = '#fff'; g.beginPath(); g.arc(50, 90, 22, 0, 7); g.arc(50, 56, 15, 0, 7); g.fill(); g.fillStyle = '#111'; g.fillRect(38, 30, 24, 12); g.fillRect(32, 40, 36, 3); g.fillStyle = '#f2802a'; g.fillRect(50, 55, 10, 3); }
    else { g.fillStyle = '#2a7a3a'; for (const a of [-0.6, 0.6]) { g.save(); g.translate(50, 70); g.rotate(a); g.beginPath(); g.ellipse(0, -18, 10, 22, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = '#d0202a'; for (const [x, y] of [[46, 70], [55, 72], [50, 63]]) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); } }
  })),
  garden: X => once('garden', () => X.canvasTex(512, 256, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#5a6fa8'); sky.addColorStop(0.7, '#b8c4e0'); sky.addColorStop(1, '#e8ecf6');
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) { const x = i * 60 + Math.random() * 30, s = 40 + Math.random() * 50; g.fillStyle = '#2a4a3a'; g.beginPath(); g.moveTo(x, h - 40 - s * 2); g.lineTo(x + s * 0.6, h - 40); g.lineTo(x - s * 0.6, h - 40); g.fill(); g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.moveTo(x, h - 40 - s * 2); g.lineTo(x + s * 0.2, h - 40 - s * 1.4); g.lineTo(x - s * 0.2, h - 40 - s * 1.4); g.fill(); }
    g.fillStyle = '#6a5a7a'; for (let i = 0; i < 4; i++) g.fillRect(40 + i * 130, h - 90, 70, 50);
    g.fillStyle = '#ffd88a'; for (let i = 0; i < 4; i++) { g.fillRect(52 + i * 130, h - 78, 14, 14); g.fillRect(84 + i * 130, h - 78, 14, 14); }
    g.fillStyle = '#f4f6fb'; g.fillRect(0, h - 42, w, 42);
  })),
  scorch: X => once('scorch', () => X.canvasTex(128, 128, g => {
    for (let i = 0; i < 6; i++) {
      const x = 64 + (Math.random() - 0.5) * 30, y = 64 + (Math.random() - 0.5) * 30, r = 28 + Math.random() * 26, gr = g.createRadialGradient(x, y, 2, x, y, r);
      gr.addColorStop(0, 'rgba(12,8,6,.6)'); gr.addColorStop(0.55, 'rgba(36,22,12,.35)'); gr.addColorStop(1, 'rgba(90,55,20,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    }
  })),
  pane: (X, broken) => once('pane' + broken, () => X.canvasTex(128, 128, (g, w, h) => {
    if (!broken) {
      g.fillStyle = 'rgba(220,235,255,.12)'; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(18, h); g.lineTo(44, h); g.lineTo(w, 30); g.lineTo(w, 8); g.fill();
      g.fillStyle = 'rgba(255,255,255,.6)'; for (const [x, y] of [[0, h], [w, h]]) { g.beginPath(); g.arc(x, y, 26, 0, 7); g.fill(); }   // frost in the corners
      return;
    }
    g.fillStyle = 'rgba(225,242,255,.5)'; g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.2;
    const edge = (x0, y0, x1, y1, nx, ny) => { g.beginPath(); g.moveTo(x0, y0); for (let i = 1; i < 7; i++) { const t = i / 7, d = 6 + Math.random() * 22; g.lineTo(x0 + (x1 - x0) * t + nx * d, y0 + (y1 - y0) * t + ny * d); } g.lineTo(x1, y1); g.closePath(); g.fill(); g.stroke(); };
    edge(0, 0, w, 0, 0, 1); edge(w, 0, w, h, -1, 0); edge(w, h, 0, h, 0, -1); edge(0, h, 0, 0, 1, 0);
  })),
  crack: X => once('crack', () => X.canvasTex(128, 128, g => {
    g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 1.6;
    for (let i = 0; i < 9; i++) { let x = 64, y = 64, a = i / 9 * Math.PI * 2 + Math.random() * 0.4; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { a += (Math.random() - 0.5) * 0.7; x += Math.cos(a) * 12; y += Math.sin(a) * 12; g.lineTo(x, y); } g.stroke(); }
  })),
  tinsel: X => once('tinsel', () => X.canvasTex(64, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const x = Math.random() * w, y = Math.random() * h; g.strokeStyle = `rgba(255,${200 + Math.random() * 55 | 0},${90 + Math.random() * 120 | 0},${0.6 + Math.random() * 0.4})`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 10, y + 14); g.stroke(); }
  }, [1, 30])),
};

// ---------- props (the movable things) ----------
const cyl = (X, r1, r2, h, n = 14) => new X.THREE.CylinderGeometry(r1, r2, h, n);
const props = {
  // a Christmas card standing open (o.kind 0–4 picks the picture)
  xcard(o, X) {
    const { THREE, CANNON, std } = X, w = 0.1, h = 0.13, g = new THREE.Group(), inner = std(0xfbf8f0, { roughness: 0.9 });
    const face = std(0xffffff, { map: tex.card(X, o.kind | 0), roughness: 0.8 });
    const front = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.003), [inner, inner, inner, inner, face, inner]); front.position.z = 0.012; front.rotation.y = 0.18; g.add(front);
    const back = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.003), inner); back.position.set(0.012, 0, -0.014); back.rotation.y = -0.4; g.add(back);
    return { g, shapes: [[new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, 0.022))]], mass: 0.07, base: h / 2, name: 'Christmas card', pts: 80, slide: true };
  },
  candle(o, X) {
    const { THREE, CANNON, std } = X, g = new THREE.Group(), brass = std(0xd8a84a, { metalness: 0.7, roughness: 0.3 });
    const m = (geo, mat, y) => { const k = new THREE.Mesh(geo, mat); k.position.y = y; g.add(k); return k; };
    m(cyl(X, 0.032, 0.036, 0.015), brass, -0.072); m(cyl(X, 0.008, 0.012, 0.03), brass, -0.05); m(cyl(X, 0.02, 0.016, 0.01), brass, -0.032);
    m(cyl(X, 0.012, 0.012, 0.11, 10), std(o.color ?? 0xc0202a, { roughness: 0.5 }), 0.025);
    m(new THREE.ConeGeometry(0.006, 0.022, 8), new THREE.MeshBasicMaterial({ color: 0xffd060 }), 0.092);
    return { g, shapes: [[new CANNON.Cylinder(0.03, 0.034, 0.16, 8)]], mass: 0.18, base: 0.08, name: 'Candle', pts: 100 };
  },
  clock(o, X) {
    const { THREE, CANNON, std } = X, g = new THREE.Group(), brass = std(0xd8a84a, { metalness: 0.75, roughness: 0.3 });
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 0.06), brass));
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.03, 20), std(0xfbf6e8)); face.position.set(0, -0.005, 0.031); g.add(face);
    for (const [l, a] of [[0.022, 0.3], [0.015, 2.1]]) { const hnd = new THREE.Mesh(new THREE.BoxGeometry(0.002, l, 0.001), std(0x111111)); hnd.position.set(Math.sin(a) * l / 2, -0.005 + Math.cos(a) * l / 2, 0.032); hnd.rotation.z = -a; g.add(hnd); }
    const hd = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.003, 6, 14, Math.PI), brass); hd.position.y = 0.055; g.add(hd);
    return { g, shapes: [[new CANNON.Box(new CANNON.Vec3(0.045, 0.055, 0.03))]], mass: 0.4, base: 0.055, name: 'Carriage clock', pts: 150, slide: true, metal: true };
  },
  // a nutcracker soldier (o.small: a little toy soldier)
  nutcracker(o, X) {
    const { THREE, CANNON, std } = X, s = o.small ? 0.7 : 1, g = new THREE.Group();
    const m = (geo, col, y, x = 0) => { const k = new THREE.Mesh(geo, std(col, { roughness: 0.45 })); k.position.set(x * s, y * s, 0); k.scale.setScalar(s); g.add(k); return k; };
    m(new THREE.BoxGeometry(0.05, 0.012, 0.04), 0x111111, -0.094);
    for (const x of [-0.011, 0.011]) m(cyl(X, 0.009, 0.009, 0.05, 8), 0xf4f0e8, -0.065, x);
    m(cyl(X, 0.022, 0.02, 0.06), o.color ?? 0xc0202a, -0.013);
    m(cyl(X, 0.023, 0.023, 0.008), 0xd8a84a, -0.04);
    m(cyl(X, 0.016, 0.016, 0.03, 12), 0xf2c8a0, 0.032);
    m(new THREE.BoxGeometry(0.02, 0.012, 0.012), 0xf4f4f4, 0.022).position.z = 0.016 * s;   // beard
    m(cyl(X, 0.018, 0.02, 0.045, 12), 0x111111, 0.07);
    m(new THREE.SphereGeometry(0.006, 6, 4), 0xd8a84a, 0.072).position.z = 0.019 * s;
    return { g, shapes: [[new CANNON.Cylinder(0.025 * s, 0.025 * s, 0.2 * s, 8)]], mass: 0.12 * s, base: 0.1 * s, name: o.small ? 'Toy soldier' : 'Nutcracker', pts: 120 };
  },
  reindeer(o, X) {
    const { THREE, CANNON, std } = X, g = new THREE.Group(), fur = std(o.color ?? 0x8a5a32, { roughness: 0.8 }), dk = std(0x3a2414);
    const m = (geo, mat, x, y, z) => { const k = new THREE.Mesh(geo, mat); k.position.set(x, y, z); g.add(k); return k; };
    m(new THREE.BoxGeometry(0.09, 0.04, 0.035), fur, 0, 0.0, 0);
    for (const [x, z] of [[-0.035, -0.012], [-0.035, 0.012], [0.035, -0.012], [0.035, 0.012]]) m(cyl(X, 0.005, 0.004, 0.05, 6), fur, x, -0.045, z);
    m(new THREE.BoxGeometry(0.014, 0.04, 0.014), fur, 0.045, 0.03, 0);
    m(new THREE.BoxGeometry(0.032, 0.02, 0.02), fur, 0.058, 0.055, 0);
    m(new THREE.SphereGeometry(0.006, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff2020 }), 0.076, 0.055, 0);   // red nose
    for (const z of [-0.008, 0.008]) { const a = m(new THREE.BoxGeometry(0.004, 0.035, 0.004), dk, 0.05, 0.08, z); a.rotation.x = z * 30; }
    return { g, shapes: [[new CANNON.Box(new CANNON.Vec3(0.05, 0.065, 0.02)), [0, -0.005, 0]]], mass: 0.08, base: 0.07, name: 'Reindeer', pts: 100 };
  },
  // nativity figures: o.kind mary, joseph, king, shepherd, sheep, donkey, manger
  nativity(o, X) {
    const { THREE, CANNON, std } = X, g = new THREE.Group(), k = o.kind || 'mary';
    const m = (geo, col, x, y, z = 0) => { const q = new THREE.Mesh(geo, std(col, { roughness: 0.55 })); q.position.set(x, y, z); g.add(q); return q; };
    let h = 0.095, r = 0.022;
    if (k === 'sheep' || k === 'donkey') {
      h = 0.06; r = 0.024;
      const col = k === 'sheep' ? 0xf6f2ea : 0x8a8680, body = m(new THREE.SphereGeometry(0.024, 12, 8), col, 0, 0.0); body.scale.set(1.4, 0.9, 0.9);
      for (const [x, z] of [[-0.018, -0.01], [-0.018, 0.01], [0.018, -0.01], [0.018, 0.01]]) m(cyl(X, 0.004, 0.004, 0.025, 6), 0x2a2420, x, -0.022, z);
      m(new THREE.SphereGeometry(k === 'sheep' ? 0.012 : 0.013, 8, 6), k === 'sheep' ? 0x2a2420 : col, 0.036, 0.016);
      if (k === 'donkey') for (const z of [-0.005, 0.005]) m(new THREE.BoxGeometry(0.004, 0.02, 0.006), col, 0.034, 0.034, z);
    } else if (k === 'manger') {
      h = 0.05; r = 0.035;
      m(new THREE.BoxGeometry(0.07, 0.03, 0.04), 0x8a5a2a, 0, -0.005);
      m(new THREE.BoxGeometry(0.066, 0.008, 0.036), 0xe8c860, 0, 0.012);
      m(new THREE.CapsuleGeometry(0.01, 0.025, 4, 8), 0xf8f4ea, 0, 0.02).rotation.z = Math.PI / 2;
      m(new THREE.SphereGeometry(0.009, 8, 6), 0xf2c8a0, 0.024, 0.022);
    } else {
      const robe = { mary: 0x3a6ad8, joseph: 0x8a5a2a, shepherd: 0x9a8a6a, king: o.color ?? 0x8a2a9a }[k] ?? 0x888888;
      m(new THREE.ConeGeometry(0.024, 0.075, 14), robe, 0, -0.01);
      m(new THREE.SphereGeometry(0.013, 10, 8), 0xf2c8a0, 0, 0.036);
      if (k === 'mary') { const v = m(new THREE.SphereGeometry(0.016, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), 0xf4f4fa, 0, 0.038); v.rotation.x = -0.3; }
      if (k === 'joseph' || k === 'shepherd') { m(cyl(X, 0.002, 0.002, 0.1, 5), 0x5a3a1a, 0.024, 0.0); m(new THREE.SphereGeometry(0.0145, 10, 8, 0, Math.PI * 2, 0, 1.2), k === 'joseph' ? 0xc8a86a : 0xd8d0c0, 0, 0.04); }
      if (k === 'king') { m(cyl(X, 0.011, 0.009, 0.014, 8), 0xe8c04a, 0, 0.052); m(new THREE.BoxGeometry(0.014, 0.012, 0.012), 0xe8c04a, 0.02, 0.005, 0.01); }
    }
    return { g, shapes: [[new CANNON.Cylinder(r, r, h, 8)]], mass: 0.05, base: h / 2, name: 'Nativity figure', pts: 120 };
  },
  cocoa(o, X) {
    const { THREE, CANNON, std } = X, r = 0.04, h = 0.09, g = new THREE.Group(), white = std(0xf6f2ea, { roughness: 0.3 });
    g.add(new THREE.Mesh(cyl(X, r, r * 0.9, h, 20), [white, std(0x5a3220, { roughness: 0.2 }), white]));
    const band = new THREE.Mesh(cyl(X, r + 0.001, r * 0.95 + 0.001, 0.018, 20, 1), std(0xc0202a)); band.position.y = 0.01; g.add(band);
    const hd = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.007, 8, 14, Math.PI), white); hd.position.x = r - 0.004; hd.rotation.z = -Math.PI / 2; g.add(hd);
    for (const [x, z] of [[-0.012, 0.006], [0.01, -0.01], [0.008, 0.014]]) { const mm = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.01, 0.012), std(0xfff4f4)); mm.position.set(x, h / 2 + 0.002, z); mm.rotation.y = x * 50; g.add(mm); }
    return { g, shapes: [[new CANNON.Cylinder(r, r * 0.9, h, 10)]], mass: 0.3, base: h / 2, name: 'Cocoa for Santa', pts: 200, brk: { shard: 0xf6f2ea, n: 12, spill: 0x5a3220, spillR: 0.16 } };
  },
  carrot(o, X) {
    const { THREE, CANNON, std } = X, g = new THREE.Group();
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.15, 10), std(0xf2802a, { roughness: 0.6 })); c.rotation.z = Math.PI / 2; g.add(c);
    for (const a of [-0.4, 0, 0.4]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.004, 0.008), std(0x3f8f3a)); l.position.set(-0.098, 0, 0); l.rotation.y = a; g.add(l); }
    return { g, shapes: [[new CANNON.Box(new CANNON.Vec3(0.075, 0.018, 0.018))]], mass: 0.05, base: 0.018, name: 'Carrot for Rudolph', pts: 150 };
  },
  mincepie(o, X) {
    const { THREE, CANNON, std } = X, g = new THREE.Group();
    const plate = new THREE.Mesh(cyl(X, 0.085, 0.07, 0.012, 24), std(0xfbfbf6, { roughness: 0.25 })); plate.position.y = -0.012; g.add(plate);
    for (const [x, z] of [[-0.03, 0.01], [0.033, -0.01]]) {
      const p = new THREE.Mesh(cyl(X, 0.028, 0.024, 0.018, 14), std(0xd89a52, { roughness: 0.8 })); p.position.set(x, 0.003, z); g.add(p);
      const t = new THREE.Mesh(new THREE.CircleGeometry(0.02, 10), std(0xf6f0e4, { roughness: 1 })); t.rotation.x = -Math.PI / 2; t.position.set(x, 0.013, z); g.add(t);   // icing sugar
    }
    return { g, shapes: [[new CANNON.Box(new CANNON.Vec3(0.08, 0.02, 0.08))]], mass: 0.25, base: 0.02, name: 'Mince pies', pts: 150, slide: true, brk: { shard: 0xfbfbf6, n: 10, grains: 0xc8964a, grainN: 30 } };
  },
  poinsettia(o, X) {
    const { THREE, CANNON, std } = X, g = new THREE.Group();
    const pot = new THREE.Mesh(cyl(X, 0.055, 0.042, 0.09, 16), std(o.pot ?? 0xd0a040, { metalness: 0.5, roughness: 0.35 })); pot.position.y = -0.055; g.add(pot);
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * Math.PI * 2 + (i % 2) * 0.2, tier = i % 2, l = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), std(i < 3 ? 0x2f7a3a : 0xc8102a, { roughness: 0.6 }));
      l.scale.set(1.6, 0.25, 0.7); l.position.set(Math.cos(a) * (0.05 - tier * 0.02), 0.01 + tier * 0.02, Math.sin(a) * (0.05 - tier * 0.02)); l.rotation.y = -a; g.add(l);
    }
    const mid = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), std(0xe8c04a)); mid.position.y = 0.04; g.add(mid);
    return { g, shapes: [[new CANNON.Cylinder(0.06, 0.045, 0.18, 10)]], mass: 0.5, base: 0.1, name: 'Poinsettia', pts: 150, brk: { shard: 0xd0a040, n: 8, dirt: true, petals: 0xc8102a } };
  },
  snowglobe(o, X) {
    const { THREE, CANNON, std } = X, g = new THREE.Group();
    const base = new THREE.Mesh(cyl(X, 0.04, 0.046, 0.03, 18), std(0x6a3a1a, { roughness: 0.4 })); base.position.y = -0.04; g.add(base);
    const glass = new THREE.Mesh(new THREE.SphereGeometry(0.045, 20, 14), std(0xdff4ff, { transparent: true, opacity: 0.35, roughness: 0.05 })); glass.position.y = 0.015; g.add(glass);
    const t = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.045, 10), std(0x2f7a3a)); t.position.y = 0.0; g.add(t);
    const sn = new THREE.Mesh(cyl(X, 0.035, 0.035, 0.008, 16), std(0xffffff)); sn.position.y = -0.022; g.add(sn);
    return { g, shapes: [[new CANNON.Cylinder(0.045, 0.046, 0.11, 10)]], mass: 0.35, base: 0.055, name: 'Snow globe', pts: 200, brk: { glass: true, shard: 0xdff4ff, n: 14, spill: 0xeef8ff, spillR: 0.1, grains: 0xffffff, grainN: 30 } };
  },
  lantern(o, X) {
    const { THREE, CANNON, std } = X, g = new THREE.Group(), blk = std(0x1c1c1e, { metalness: 0.6, roughness: 0.4 });
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, 0.08), std(0xfff2d0, { transparent: true, opacity: 0.35, emissive: 0xffb040, emissiveIntensity: 0.4 })); g.add(glass);
    for (const y of [-0.06, 0.06]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.012, 0.09), blk); p.position.y = y; g.add(p); }
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.04, 4), blk); roof.position.y = 0.085; roof.rotation.y = Math.PI / 4; g.add(roof);
    const c = new THREE.Mesh(cyl(X, 0.016, 0.016, 0.05, 10), std(0xfbf4e4, { emissive: 0xffa040, emissiveIntensity: 0.5 })); c.position.y = -0.03; g.add(c);
    return { g, shapes: [[new CANNON.Box(new CANNON.Vec3(0.045, 0.07, 0.045)), [0, 0.005, 0]]], mass: 0.3, base: 0.066, name: 'Lantern', pts: 150, slide: true, brk: { glass: true, shard: 0xfff2d0, n: 10 } };
  },
  pudding(o, X) {
    const { THREE, CANNON, std } = X, g = new THREE.Group();
    const plate = new THREE.Mesh(cyl(X, 0.08, 0.065, 0.012, 22), std(0xfbfbf6, { roughness: 0.25 })); plate.position.y = -0.04; g.add(plate);
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.058, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), std(0x3a2010, { roughness: 0.9 })); p.position.y = -0.034; p.scale.y = 1.1; g.add(p);
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.06, 18, 10, 0, Math.PI * 2, 0, 0.7), std(0xfaf4e0, { roughness: 0.4 })); c.position.y = -0.03; g.add(c);
    for (const a of [-0.5, 0.5]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), std(0x2a7a3a)); l.scale.set(2, 0.3, 0.8); l.position.set(Math.cos(a) * 0.012, 0.035, Math.sin(a) * 0.012); l.rotation.y = a; g.add(l); }
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.007, 6, 4), std(0xd0101a)); b.position.y = 0.038; g.add(b);
    return { g, shapes: [[new CANNON.Cylinder(0.06, 0.075, 0.09, 10)]], mass: 0.5, base: 0.045, name: 'Christmas pudding', pts: 200, brk: { shard: 0xfbfbf6, n: 10, grains: 0x3a2010, grainN: 30 } };
  },
  chocs(o, X) {
    const { THREE, CANNON, std } = X, g = new THREE.Group(), tin = std(0x5a2a8a, { metalness: 0.6, roughness: 0.3 });
    g.add(new THREE.Mesh(cyl(X, 0.075, 0.075, 0.07, 24), [tin, std(0xd8a84a, { metalness: 0.7, roughness: 0.3 }), tin]));
    return { g, shapes: [[new CANNON.Cylinder(0.075, 0.075, 0.07, 12)]], mass: 0.35, base: 0.035, name: 'Tin of chocolates', pts: 150, metal: true,
      brk: { coins: true } };
  },
  jug(o, X) {
    const { THREE, CANNON, std } = X, g = new THREE.Group(), w = std(0xf4efe2, { roughness: 0.3 });
    g.add(new THREE.Mesh(cyl(X, 0.035, 0.045, 0.11, 18), w));
    const hd = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.007, 8, 14, Math.PI), w); hd.position.x = 0.04; hd.rotation.z = -Math.PI / 2; g.add(hd);
    for (const [y, c] of [[0.02, 0xc0202a], [-0.01, 0x2a7a3a]]) { const b = new THREE.Mesh(cyl(X, 0.04 - y * 0.2 + 0.002, 0.04 - y * 0.2 + 0.002, 0.008, 18, 1), std(c)); b.position.y = y; g.add(b); }
    return { g, shapes: [[new CANNON.Cylinder(0.035, 0.045, 0.11, 10)]], mass: 0.3, base: 0.055, name: 'Jug', pts: 150, brk: { shard: 0xf4efe2, n: 12 } };
  },
  // presents round the tree: never targets (they're on the floor already), but they shove about and hide the tree stand's feet
  present(o, X) {
    const { THREE, CANNON, std } = X, w = o.w ?? 0.2, h = o.h ?? 0.14, d = o.d ?? 0.16, g = new THREE.Group();
    const paper = std(0xffffff, { map: tex.wrap(X, o.color ?? '#c0202a', o.kind ?? 0), roughness: 0.6 }), rib = std(o.rib ?? 0xe8c04a, { roughness: 0.35, metalness: 0.3 });
    g.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), paper));
    g.add(new THREE.Mesh(new THREE.BoxGeometry(w + 0.003, h + 0.003, 0.02), rib)); g.add(new THREE.Mesh(new THREE.BoxGeometry(0.02, h + 0.003, d + 0.003), rib));
    for (const a of [0.7, -0.7]) { const bw = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.007, 6, 12), rib); bw.position.y = h / 2 + 0.012; bw.rotation.set(0, a + Math.PI / 2, 0.5 * Math.sign(a)); g.add(bw); }
    return { g, shapes: [[new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, d / 2))]], mass: 0.25 + w * h * d * 30, base: h / 2, name: 'Present', pts: 0, slide: true, course: true };
  },
};

// ---------- little helpers ----------
const V = (x = 0, y = 0, z = 0) => new X.THREE.Vector3(x, y, z);
function boxBody(sx, sy, sz, pos, quat, label, mat) {
  const { CANNON, mats } = X, b = new CANNON.Body({ mass: 0, material: mat || mats.mWall, shape: new CANNON.Box(new CANNON.Vec3(sx / 2, sy / 2, sz / 2)) });
  b.position.set(pos.x, pos.y, pos.z); if (quat) b.quaternion.set(quat.x, quat.y, quat.z, quat.w); b.label = label; b.aabbNeedsUpdate = true; X.world.addBody(b);
  // a pea that only clips the edge of a small target (its centre's ray goes just past) still bumps into it: count that as a hit too
  b.addEventListener('collide', e => {
    const pb = e.body; if (!b.onPea || b.noSplat || !pb.isPea || pb.marked || (pb.glanced ||= new Set()).has(b)) return;
    pb.glanced.add(b); pb.marked = true;
    const c = e.contact, pt = V().copy(c.bi === b ? c.bi.position : c.bj.position).add(V().copy(c.bi === b ? c.ri : c.rj));
    (S.glance ||= []).push(() => { if (!b.world) return; X.actor = pb.owner; b.onPea({ body: pb, kind: pb.kind, owner: pb.owner }, pt, V(0, 1, 0), pb.kind === 'f' ? X.FROZEN : X.PEA); });   // (after the physics step)
  });
  return b;
}
// a body that follows a mesh (things on the tree move with it when it falls)
function anchored(obj, sx, sy, sz, label) { const b = boxBody(sx, sy, sz, V()); b.label = label; b.anchor = obj; obj.updateMatrixWorld(true); X.syncBodyTo(b, obj); return b; }
// something shot off: tumbles away and settles on whatever is below (out: it's outside, in the garden)
function flyOff(obj, v, r = 0.02, out = false) {
  X.scene.attach(obj);
  (S.fly ||= []).push({ m: obj, v, av: V(X.rnd(-9, 9), X.rnd(-9, 9), X.rnd(-9, 9)), r, rest: false, out });
}
function updateFly(dt) {
  for (const f of S.fly || []) {
    if (f.rest) continue;
    const p = f.m.position; f.v.y -= 9.8 * dt; p.addScaledVector(f.v, dt);
    f.m.rotation.x += f.av.x * dt; f.m.rotation.y += f.av.y * dt; f.m.rotation.z += f.av.z * dt;
    if (!f.out) {
      const e = 0.02;
      if (p.x < B.x0 + e) { p.x = B.x0 + e; f.v.x *= -0.3; } if (p.x > B.x1 - e) { p.x = B.x1 - e; f.v.x *= -0.3; }
      if (p.z < B.z0 + e) { p.z = B.z0 + e; f.v.z *= -0.3; } if (p.z > B.z1 - e) { p.z = B.z1 - e; f.v.z *= -0.3; }
    }
    const fl = (f.out ? 0 : X.surfaceAt(p.x, p.z, p.y)) + f.r;
    if (p.y <= fl && f.v.y < 0) {
      p.y = fl;
      if (f.v.y < -1.2) { f.v.y *= -0.3; f.v.x *= 0.5; f.v.z *= 0.5; f.av.multiplyScalar(0.4); }
      else if (f.roll) { f.v.y = 0; f.v.x *= 0.985; f.v.z *= 0.985; f.m.rotation.z -= Math.hypot(f.v.x, f.v.z) / f.r * dt; if (Math.hypot(f.v.x, f.v.z) < 0.05) f.rest = true; }
      else { f.rest = true; const q = Math.PI / 2; f.m.rotation.x = Math.round(f.m.rotation.x / q) * q; f.m.rotation.z = Math.round(f.m.rotation.z / q) * q; }
    }
  }
}
function scorch(pos, normal, size) {
  const { THREE } = X;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ map: tex.scorch(X), transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4 }));
  m.position.copy(pos).addScaledVector(normal, 0.003); m.lookAt(pos.clone().add(normal)); m.rotateZ(Math.random() * 6); m.renderOrder = 2; X.scene.add(m);
  return m;
}
function flame(at, scale = 1, up = 0.4) {
  X.puff(at, [0xffd24a, 0xff8a1f, 0xff4a1f][(Math.random() * 3) | 0], X.rnd(0.025, 0.05) * scale, X.rnd(0.25, 0.5), V(X.rnd(-0.08, 0.08), X.rnd(0.2, 0.5) * up / 0.4, X.rnd(-0.08, 0.08)), { glow: true, grow: 1.2, lift: up });
}
function smoke(at, scale = 1) { X.puff(at, 0x3a3634, X.rnd(0.05, 0.1) * scale, X.rnd(1.6, 2.6), V(X.rnd(-0.1, 0.1), X.rnd(0.2, 0.5), X.rnd(-0.1, 0.1)), { grow: 3, lift: 0.25 }); }

// ---------- 💡 Christmas lights: every bulb can be shot out ----------
const BULB_COLS = [0xff3a3a, 0x3aff6a, 0x4aa8ff, 0xffd24a, 0xff6ad8];
function bulb(parent, x, y, z, col, where) {
  const { THREE } = X;
  const mats = S.bulbMats ||= BULB_COLS.map(c => new THREE.MeshBasicMaterial({ color: c }));
  const dead = S.deadBulb ||= new THREE.MeshStandardMaterial({ color: 0x2a2a2e, roughness: 0.3 });
  const m = new THREE.Mesh(once('bulbGeo', () => new THREE.SphereGeometry(0.014, 8, 6)), mats[col % mats.length]); m.position.set(x, y, z); m.scale.y = 1.4; parent.add(m);
  const b = anchored(m, 0.045, 0.05, 0.045, 'Christmas light');
  const L = { m, b, out: false, dead, where };
  b.onPea = (p, pt) => { popBulb(L, pt, true); return false; };   // a tiny thing: the pea carries on past it
  (S.bulbs ||= []).push(L); return L;
}
function popBulb(L, pt, shot) {
  if (L.out) return;
  L.out = true; L.m.material = L.dead; X.world.removeBody(L.b);
  const at = pt || L.m.getWorldPosition(V());
  for (let i = 0; i < 5; i++) X.spark(at, 0xfff0a0);
  if (shot) { X.sfx.tink('n'); X.award(20, at); }
  if (S.bulbs.every(q => q.out)) X.secret('lights', 500, '💡 EVERY LIGHT SHOT OUT! +£50');
}

// ---------- the open fire (it burns all the time; a stocking in it makes it roar) ----------
function buildFire() {
  const { THREE, addMesh, std, scene } = X;
  const grate = std(0x1c1c1e, { metalness: 0.7, roughness: 0.4 });
  addMesh(new THREE.BoxGeometry(0.46, 0.02, 0.22), grate, FIRE.x, 0.06, FIRE.z);
  for (let i = 0; i < 6; i++) addMesh(new THREE.BoxGeometry(0.012, 0.1, 0.012), grate, FIRE.x - 0.2 + i * 0.08, 0.1, FIRE.z + 0.1, { cast: false });
  const log = std(0x5a3a22, { roughness: 1 }), ember = std(0x3a1a0a, { emissive: 0xff4a10, emissiveIntensity: 0.6, roughness: 1 });
  for (const [x, ry, y] of [[-0.06, 0.25, 0.1], [0.07, -0.3, 0.1], [0, 1.4, 0.15]]) addMesh(cyl(X, 0.035, 0.035, 0.32, 10), y > 0.12 ? log : ember, FIRE.x + x, y, FIRE.z, { rz: Math.PI / 2, ry, cast: false });
  const light = new THREE.PointLight(0xff8a3a, 2.2, 4.5, 1.4); light.position.set(FIRE.x, 0.45, FIRE.z + 0.5); scene.add(light);
  S.fire = { light, acc: 0, roar: 0 };
}
function updateFire(dt) {
  const F = S.fire; if (!F) return;
  const roar = F.roar > 0 ? Math.min(1, F.roar) : 0;
  F.acc += dt * (14 + roar * 40);
  while (F.acc > 1) {
    F.acc--;
    const at = V(FIRE.x + X.rnd(-0.16, 0.16), FIRE.y + X.rnd(0.02, 0.08), FIRE.z + X.rnd(-0.06, 0.06));
    flame(at, 0.9 + roar * 0.9, 0.35 + roar * 0.4);
    if (roar > 0.2 && Math.random() < 0.15) smoke(at.clone().add(V(0, 0.3, 0)), 0.8);
  }
  F.light.intensity = (2 + roar * 3) * (0.85 + Math.random() * 0.3);
}

// ---------- 🧦 stockings: shoot them down smallest to biggest, and the biggest goes in the fire ----------
function buildStockings() {
  const { THREE, std } = X;
  const cols = [0xc0202a, 0x2a7a3a, 0xc0202a, 0x2a7a3a], sizes = [0.82, 1.18, 0.64, 1.0], xs = [-0.6, -0.2, 0.2, 0.6];
  S.stock = { list: [], order: [], bad: false, burning: -1, burnT: 0 };
  xs.forEach((x, i) => {
    const s = sizes[i], g = new THREE.Group(); g.position.set(x, 1.17, -1.655); X.scene.add(g);
    const knit = std(cols[i], { roughness: 1 }), cuff = std(0xfaf8f2, { roughness: 1 });
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1 * s, 0.24 * s, 0.035 * s), knit); leg.position.y = -0.15 * s; g.add(leg);
    const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.05 * s, 0.07 * s, 4, 8), knit); foot.rotation.z = Math.PI / 2; foot.scale.z = 0.7; foot.position.set(0.04 * s, -0.27 * s, 0); g.add(foot);
    const c = new THREE.Mesh(new THREE.BoxGeometry(0.11 * s, 0.06 * s, 0.045 * s), cuff); c.position.y = -0.035 * s; g.add(c);
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.003, 6, 10, Math.PI * 1.4), std(0xd8a84a, { metalness: 0.7, roughness: 0.3 })); hook.position.set(x, 1.168, -1.66); X.scene.add(hook);
    const b = boxBody(0.12 * s, 0.3 * s, 0.05, V(x + 0.01 * s, 1.17 - 0.16 * s, -1.655), null, 'Stocking');
    const St = { i, s, g, b, mats: [knit, cuff], down: false, t: 0, path: null };
    b.onPea = (p, pt) => { dropStocking(St, p); return true; };
    S.stock.list.push(St);
  });
}
function dropStocking(St, p) {
  const K = S.stock; if (St.down) return;
  St.down = true; X.world.removeBody(St.b); X.sfx.swing();
  // the right order: smallest first. Any other order and they just land on the hearth.
  const left = K.list.filter(q => !q.down || q === St).sort((a, b) => a.s - b.s);
  if (left[0] !== St) K.bad = true;
  K.order.push(St.i);
  X.award(150, St.g.position);
  const onSanta = S.inf && S.inf.state === 'down';   // the deflated Santa: it lands on him and slides off into the fire
  const into = onSanta || (!K.bad && K.list.every(q => q.down));   // or the last one, all down in order: into the fire
  const x = St.g.position.x;
  St.path = onSanta ? [[0, x, 1.17, -1.655, 0], [0.4, x, 0.4, -1.6, 0.6], [0.62, x * 0.7, S.inf.lying.top + 0.04, -1.62, 1.0], [1.0, FIRE.x + X.rnd(-0.08, 0.08), 0.16, FIRE.z + 0.06, 1.5]]
          : into ? [[0, x, 1.17, -1.655, 0], [0.42, x, 0.36, -1.62, 0.6], [0.62, x * 0.6, 0.22, -1.78, 1.3], [0.95, FIRE.x + 0.04, 0.16, FIRE.z + 0.06, 1.5]]
                 : [[0, x, 1.17, -1.655, 0], [0.42, x, 0.36, -1.62, 0.6], [0.7, x + X.rnd(-0.05, 0.05), 0.09, -1.55 + X.rnd(-0.05, 0.05), 1.5]];
  St.into = into;
}
function updateStockings(dt) {
  const K = S.stock; if (!K) return;
  for (const St of K.list) {
    if (!St.path || St.landed) continue;
    St.t += dt; const P = St.path, t = Math.min(St.t, P[P.length - 1][0]);
    let k = 0; while (k < P.length - 2 && t > P[k + 1][0]) k++;
    const a = P[k], b = P[k + 1], u = Math.min(1, (t - a[0]) / (b[0] - a[0])), e = u * u * (3 - 2 * u);
    St.g.position.set(a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e, a[3] + (b[3] - a[3]) * e); St.g.rotation.x = -(a[4] + (b[4] - a[4]) * e);
    if (St.t >= P[P.length - 1][0]) {
      St.landed = true; X.sfx.clunk();
      if (St.into) { if (K.burning >= 0 && K.burning !== St.i) { const o = K.list[K.burning]; o.g.scale.setScalar(0.3); for (const m of o.mats) m.color.setHex(0x140c08); }
        K.burning = St.i; K.burnT = 0; S.fire.roar = 1; X.sfx.boom(); X.flash(V(FIRE.x, 0.4, FIRE.z + 0.3), 0xff8a2a, 8, 0.5);
        X.secret('stocking', 1500, '🧦🔥 STOCKING IN THE FIRE! +£150'); }
      else if (K.list.every(q => q.landed)) X.floatText('🧦 all down', V(0, 0.4, -1.5), 'hint');
    }
  }
  if (K.burning >= 0) {   // the stocking burns for half a minute: the fire roars, the stocking chars and shrinks
    const St = K.list[K.burning]; K.burnT += dt;
    const f = K.burnT;
    S.fire.roar = f < 25 ? 1 : Math.max(0, (30 - f) / 5);
    for (const m of St.mats) m.color.lerp(new X.THREE.Color(0x140c08), dt * 0.25);
    if (f > 8) St.g.scale.setScalar(Math.max(0.2, 1 - (f - 8) / 22));
    if (f > 30) { K.burning = -2; S.fire.roar = 0; }
    if (Math.random() < dt * 3) X.sfx.crackle();
  }
}
const stockingBurning = () => S.stock && S.stock.burning >= 0;

// ---------- ✨ the tinsel garland: a rope of nodes pinned along the north wall ----------
const TN = 56;
function buildTinsel() {
  const { THREE, std } = X;
  // the chimney end is pinned to the end of the mantel shelf; from there it goes up to the picture rail and along the
  // wall to the corner over the tree. Shoot all four pins out and the mantel end drops onto the hearth.
  const zw = B.z0 + 0.03, at = [V(0.86, 1.155, -1.605), V(1.45, 2.08, zw), V(2.0, 2.08, zw), V(2.55, 2.08, zw)];
  const lens = [0, 1, 2].map(k => at[k].distanceTo(at[k + 1])), total = lens[0] + lens[1] + lens[2], seg = total * 1.1 / (TN - 1);
  const pinIdx = [0, Math.round(lens[0] / total * (TN - 1)), Math.round((lens[0] + lens[1]) / total * (TN - 1)), TN - 1];
  const nodes = [];
  for (let i = 0; i < TN; i++) {
    const k = i < pinIdx[1] ? 0 : i < pinIdx[2] ? 1 : 2, u = (i - pinIdx[k]) / (pinIdx[k + 1] - pinIdx[k]), p = at[k].clone().lerp(at[k + 1], u);
    nodes.push({ p, o: p.clone(), pin: null, burn: -1 });
  }
  const pins = at.map((P, k) => {
    const { x, y, z } = P;
    const head = X.addMesh(new THREE.SphereGeometry(0.014, 8, 6), std(0xd8a84a, { metalness: 0.8, roughness: 0.25 }), x, y, z + 0.005);
    const b = boxBody(0.06, 0.06, 0.04, V(x, y, z + 0.005), null, "Tinsel pin");
    const Pn = { k, x, y, z, head, b, idx: pinIdx[k], out: false };
    nodes[Pn.idx].pin = V(x, y, z); nodes[Pn.idx].p.set(x, y, z);
    b.onPea = (p, pt) => { pullPin(Pn, p); return true; };
    return Pn;
  });
  const core = std(0xe8c04a, { metalness: 0.85, roughness: 0.25, emissive: 0x3a2a00, vertexColors: true });
  const fuzz = new THREE.MeshStandardMaterial({ map: tex.tinsel(X), transparent: true, depthWrite: false, side: THREE.DoubleSide, metalness: 0.7, roughness: 0.3, vertexColors: true });
  const T = S.tin = { nodes, seg, pins, core, fuzz, mesh: null, fz: null, still: 0, settled: false, down: false, fire: -1, front: 0, acc: 0, marks: 0, done: false, burnt: false };
  for (let k = 0; k < 300; k++) stepTinsel(1 / 60);   // let it hang in its swags
  T.settled = true; drawTinsel();
}
function pullPin(Pn, p) {
  const T = S.tin; if (Pn.out) return;
  Pn.out = true; X.world.removeBody(Pn.b); T.nodes[Pn.idx].pin = null; T.settled = false; T.still = 0; T.since = 0;
  const v = p.body.velocity; flyOff(Pn.head, V(v.x * 0.1, X.rnd(0.3, 0.8), v.z * 0.1 + 0.4), 0.014);
  X.sfx.tick(); X.award(50, Pn.head.position);
  if (T.pins.every(q => q.out)) T.down = true;
}
// verlet rope: gravity, fixed length links, the floor, the walls, the chimney breast, mantel and hearth
function stepTinsel(dt) {
  const T = S.tin, N = T.nodes, g = 9.8 * dt * dt;
  for (const n of N) {
    if (n.pin) { n.p.copy(n.pin); n.o.copy(n.pin); continue; }
    const vx = (n.p.x - n.o.x) * 0.985, vy = (n.p.y - n.o.y) * 0.985, vz = (n.p.z - n.o.z) * 0.985;
    n.o.copy(n.p); n.p.x += vx; n.p.y += vy - g; n.p.z += vz;
  }
  for (let it = 0; it < 14; it++) {
    for (let i = 0; i < N.length - 1; i++) {
      const a = N[i], b = N[i + 1], dx = b.p.x - a.p.x, dy = b.p.y - a.p.y, dz = b.p.z - a.p.z, d = Math.hypot(dx, dy, dz) || 1e-6, k = (d - T.seg) / d * 0.5;
      const wa = a.pin ? 0 : 1, wb = b.pin ? 0 : 1, s = wa + wb; if (!s) continue;
      a.p.x += dx * k * 2 * wa / s; a.p.y += dy * k * 2 * wa / s; a.p.z += dz * k * 2 * wa / s;
      b.p.x -= dx * k * 2 * wb / s; b.p.y -= dy * k * 2 * wb / s; b.p.z -= dz * k * 2 * wb / s;
    }
    for (const n of N) if (!n.pin) collideNode(n);
  }
}
function collideNode(n) {
  const p = n.p, r = 0.015;
  const floorAt = (p.x > HEARTH.x0 && p.x < HEARTH.x1 && p.z > HEARTH.z0 - 0.4 && p.z < HEARTH.z1) ? HEARTH.y : 0;
  if (p.y < floorAt + r) { p.y = floorAt + r; n.o.x = p.x - (p.x - n.o.x) * 0.12; n.o.z = p.z - (p.z - n.o.z) * 0.12; n.o.y = p.y; }   // friction on the floor
  if (p.z < B.z0 + r) p.z = B.z0 + r; if (p.x > B.x1 - r) p.x = B.x1 - r;
  const Lb = S.inf && S.inf.lying;   // the deflated Santa lying on the hearth
  if (Lb && p.x > Lb.x0 && p.x < Lb.x1 && p.z > Lb.z0 && p.z < Lb.z1 && p.y < Lb.top + r) { p.y = Lb.top + r; n.o.y = p.y; }
  // the chimney breast (x −0.75…0.75, out to z −1.85) and the mantel shelf (out to −1.66 at 1.15…1.2)
  if (p.x > -0.75 - r && p.x < 0.75 + r && p.z < -1.85 + r && (p.y > 0.64 || Math.abs(p.x) > 0.36)) { if (0.75 + r - p.x < (-1.85 + r) - p.z) p.x = 0.75 + r; else p.z = -1.85 + r; }
  if (p.x > -0.86 && p.x < 0.86 + r && p.z < -1.66 + r && p.y > 1.14 && p.y < 1.2 + r) { if (p.y > 1.17) p.y = 1.2 + r; else if (p.x > 0.8) p.x = 0.86 + r; }
}
function drawTinsel() {
  const { THREE } = X, T = S.tin;
  const pts = T.nodes.map(n => n.p.clone());
  const curve = new THREE.CatmullRomCurve3(pts), segs = TN * 2;
  const mk = (r, rad) => {
    const geo = new THREE.TubeGeometry(curve, segs, r, rad, false), cnt = geo.attributes.position.count, col = new Float32Array(cnt * 3);
    for (let i = 0; i < cnt; i++) {
      const ring = Math.floor(i / (rad + 1)), n = T.nodes[Math.min(TN - 1, Math.round(ring / segs * (TN - 1)))], c = n.burn < 0 ? 1 : Math.max(0.05, 1 - n.burn * 0.6);
      col[i * 3] = c; col[i * 3 + 1] = c * (n.burn < 0 ? 1 : 0.8); col[i * 3 + 2] = c * (n.burn < 0 ? 1 : 0.7);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); return geo;
  };
  if (!T.mesh) { T.mesh = new THREE.Mesh(mk(0.008, 5), T.core); T.fz = new THREE.Mesh(mk(0.032, 7), T.fuzz); T.mesh.castShadow = true; X.scene.add(T.mesh, T.fz); }
  else { T.mesh.geometry.dispose(); T.fz.geometry.dispose(); T.mesh.geometry = mk(0.008, 5); T.fz.geometry = mk(0.032, 7); }
}
function updateTinsel(dt) {
  const T = S.tin; if (!T) return;
  if (!T.settled) {
    const before = T.nodes.map(n => n.p.clone());
    stepTinsel(Math.min(dt, 1 / 30));
    let mv = 0; T.nodes.forEach((n, i) => { mv = Math.max(mv, n.p.distanceTo(before[i])); });
    T.still = mv < 0.0006 ? T.still + dt : 0;
    T.since = (T.since || 0) + dt;
    if (T.still > 0.6 || T.since > 4) {
      T.settled = true;
      if (T.down && !T.done) {
        T.done = true;
        T.onHearth = T.nodes.slice(0, 6).some(n => n.p.y < 0.1 && n.p.x > HEARTH.x0 && n.p.x < HEARTH.x1 + 0.12 && n.p.z > HEARTH.z0 - 0.3 && n.p.z < HEARTH.z1 + 0.1);
        if (T.onHearth) X.secret('tinsel', 1000, '✨ TINSEL IN FRONT OF THE FIRE! +£100');
        else X.floatText('✨ tinsel down', T.nodes[0].p, 'hint');
      }
    }
    drawTinsel();
  }
  // 🔥 a stocking burning in the fire and the tinsel's end on the hearth: it catches
  if (T.onHearth && T.fire < 0 && stockingBurning()) {
    T.fire = 0; X.sfx.boom(); X.flash(T.nodes[0].p.clone(), 0xff8a2a, 5, 0.4);
    X.secret('tinselfire', 2000, '🔥 THE TINSEL CAUGHT FIRE! +£200');
  }
  const I = S.inf;
  if (T.down && T.settled && T.fire < 0 && I && I.fire > 0 && I.fire < 30) {
    T.fire = 0; T.viaSanta = true; X.sfx.boom(); X.flash(T.nodes[0].p.clone(), 0xff8a2a, 5, 0.4);
    X.secret('tinselfire', 2000, '🔥 THE TINSEL CAUGHT FIRE! +£200');
  }
  if (T.fire >= 0 && !T.burnt) burnTinsel(dt);
}
function burnTinsel(dt) {
  const T = S.tin; T.fire += dt;
  T.front = Math.min(TN - 1, T.fire * 5);   // the flame runs along it, five links a second
  let alight = 0;
  for (let i = 0; i < TN; i++) {
    const n = T.nodes[i];
    if (i <= T.front && n.burn < 0) { n.burn = 0; if (i % 7 === 0) scorch(V(n.p.x, 0.001, n.p.z), V(0, 1, 0), X.rnd(0.25, 0.4)); if (i % 9 === 4) scorch(V(n.p.x, 0.25, B.z0 + 0.001), V(0, 0, 1), 0.45); }
    if (n.burn >= 0) { n.burn += dt; if (n.burn < 4) alight++; }
  }
  T.acc += dt * alight * 3;
  while (T.acc > 1) {
    T.acc--;
    const cand = T.nodes.filter(n => n.burn >= 0 && n.burn < 4); if (!cand.length) break;
    const n = cand[(Math.random() * cand.length) | 0];
    flame(n.p.clone().add(V(X.rnd(-0.02, 0.02), 0.02, X.rnd(-0.02, 0.02))), 1.1, 0.5);
    if (Math.random() < 0.2) smoke(n.p.clone().add(V(0, 0.15, 0)), 0.7);
  }
  if (Math.random() < dt * 4) X.sfx.crackle();
  T.burning = alight > 0;
  T.fuzz.opacity = Math.max(0.15, 1 - T.fire / 14);
  if ((T.redraw = (T.redraw || 0) + dt) > 0.15) { T.redraw = 0; drawTinsel(); }
  if (!S.tinLight) { S.tinLight = new X.THREE.PointLight(0xff7a2a, 0, 3, 1.5); X.scene.add(S.tinLight); }
  const fr = T.nodes[Math.floor(T.front)].p; S.tinLight.position.set(fr.x, 0.3, fr.z + 0.2); S.tinLight.intensity = alight ? 2.5 + Math.random() : 0;
  if (T.front >= TN - 1 && !alight) { T.burnt = true; T.burning = false; drawTinsel(); }
  // lit by the burning Santa, the flame runs all the way to the tree: it goes up, standing or not
  if (T.viaSanta && T.front >= TN - 1 && S.tree && S.tree.fire < 0) igniteTree();
  // the flame reaches a fallen tree: it goes up
  if (S.tree && S.tree.down && S.tree.fire < 0) {
    for (const n of T.nodes) if (n.burn >= 0 && n.burn < 4 && Math.hypot(n.p.x - TREE.x, n.p.z - TREE.z) < 0.85) { igniteTree(); break; }
  }
}
const tinselBurning = () => S.tin && !!S.tin.burning;

// ---------- 🎄 the Christmas tree ----------
function buildTree() {
  const { THREE, std, scene } = X;
  const root = new THREE.Group(); root.position.set(TREE.x, 0, TREE.z); scene.add(root);   // the pivot it falls about
  const tree = new THREE.Group(); root.add(tree);
  const red = std(0xb0202a, { roughness: 0.4, metalness: 0.2 }), green = std(0x1f6a3a, { roughness: 0.4 });
  // the stand: a bowl, three legs and feet (hidden among the presents)
  const bowl = new THREE.Mesh(cyl(X, 0.12, 0.1, 0.12, 18), red); bowl.position.y = 0.06; root.add(bowl);
  const gunDir = Math.atan2(0.4 - TREE.z, 0 - TREE.x);   // one foot points at the guns, the other two either side
  const feet = [0, 1, 2].map(k => {
    const a = gunDir + (k - 1) * (Math.PI * 2 / 3), cx = Math.cos(a), cz = Math.sin(a);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.025, 0.035), red); leg.position.set(cx * 0.2, 0.0125, cz * 0.2); leg.rotation.y = -a; root.add(leg);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.035, 0.06), green); foot.position.set(cx * 0.33, 0.0175, cz * 0.33); foot.rotation.y = -a; root.add(foot);
    const b = boxBody(0.07, 0.05, 0.07, V(TREE.x + cx * 0.33, 0.025, TREE.z + cz * 0.33), null, 'Tree stand foot');
    const Ft = { leg, foot, b, off: false };
    b.onPea = (p) => { footOff(Ft, p); return true; };
    return Ft;
  });
  const trunk = new THREE.Mesh(cyl(X, 0.035, 0.045, 0.2, 10), std(0x5a3a22, { roughness: 1 })); trunk.position.y = 0.2; tree.add(trunk);
  // the branches: stacked cones
  const needles = std(0x1f5a2e, { roughness: 0.9 }), tiers = [[0.62, 0.55, 0.42], [0.52, 0.5, 0.78], [0.42, 0.45, 1.12], [0.32, 0.42, 1.45], [0.2, 0.38, 1.76]];
  S.needles = needles;
  for (const [r, h, y] of tiers) { const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 18, 1, true), needles); c.position.y = y; c.castShadow = true; tree.add(c); const bot = new THREE.Mesh(new THREE.CircleGeometry(r, 18), needles); bot.rotation.x = Math.PI / 2; bot.position.y = y - h / 2; tree.add(bot); }
  const rAt = y => Math.max(0.05, 0.6 * (1 - (y - 0.2) / 1.85));
  // bodies inside the branches so peas hit the tree, not the wall behind it
  const T = S.tree = { root, tree, feet, bodies: [], baubles: [], angel: null, down: false, fall: 0, av: 0, fire: -1, burnT: 0, acc: 0, light: null };
  for (const [y, hh] of [[0.45, 0.3], [0.8, 0.35], [1.15, 0.35], [1.5, 0.35], [1.8, 0.25]]) {
    const a = new THREE.Object3D(); a.position.y = y; tree.add(a);
    const w = rAt(y + hh / 2) * 1.2, b = anchored(a, w, hh, w, 'Christmas tree'); b.onPea = (p, pt) => { for (let i = 0; i < 3; i++) X.puff(pt, 0x2a6a3a, 0.01, 0.6, V(X.rnd(-0.3, 0.3), X.rnd(-0.4, 0.1), X.rnd(-0.3, 0.3)), { grow: 0, lift: -4 }); return true; };
    T.bodies.push(b);
  }
  // tinsel spiral (decoration only)
  const spiral = []; for (let i = 0; i <= 80; i++) { const u = i / 80, y = 0.3 + u * 1.65, a = u * Math.PI * 7; spiral.push(V(Math.cos(a) * rAt(y) * 1.02, y, Math.sin(a) * rAt(y) * 1.02)); }
  tree.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiral), 200, 0.012, 5), std(0xd8d8e8, { metalness: 0.9, roughness: 0.2 })));
  // baubles: glass balls, shot off one at a time (all on the side you can see from the guns: the back of the tree is in the corner)
  const bcols = [0xc0202a, 0xe8c04a, 0x2a6ad8, 0xd8d8e8, 0xc0202a, 0x8a2a9a];
  for (let i = 0; i < 26; i++) {
    const y = 0.4 + (i / 26) * 1.45 + X.rnd(-0.04, 0.04), a = gunDir + Math.sin(i * 2.4) * 1.35 + X.rnd(-0.1, 0.1), r = rAt(y) * 0.98, s = y > 1.5 ? 0.032 : 0.042;
    const m = new THREE.Mesh(new THREE.SphereGeometry(s, 14, 10), std(bcols[i % bcols.length], { metalness: 0.6, roughness: 0.18 })); m.position.set(Math.cos(a) * r, y - 0.04, Math.sin(a) * r); tree.add(m);
    const cap = new THREE.Mesh(cyl(X, 0.008, 0.008, 0.012, 8), std(0xd8a84a, { metalness: 0.8 })); cap.position.y = s; m.add(cap);
    const b = anchored(m, s * 2.2, s * 2.2, s * 2.2, 'Bauble');
    const Bb = { m, b, off: false, s };
    b.onPea = (p, pt) => { baubleOff(Bb, p, pt); return true; };
    T.baubles.push(Bb);
  }
  // lights: a spiral of bulbs
  for (let i = 0; i < 36; i++) { const u = i / 36, y = 0.35 + u * 1.55, a = gunDir + Math.sin(u * Math.PI * 9) * 1.2; bulb(tree, Math.cos(a) * rAt(y) * 1.03, y, Math.sin(a) * rAt(y) * 1.03, i, 'tree'); }
  // the angel on top
  const ang = new THREE.Group(); ang.position.y = 2.0; tree.add(ang);
  const white = std(0xfbf8f2, { roughness: 0.5 });
  const dress = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 14), white); dress.position.y = 0.08; ang.add(dress);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 8), std(0xf2c8a0)); head.position.y = 0.18; ang.add(head);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.004, 6, 16), std(0xffd24a, { emissive: 0xffb020, emissiveIntensity: 0.6, metalness: 0.6 })); halo.position.y = 0.22; halo.rotation.x = Math.PI / 2; ang.add(halo);
  for (const sd of [-1, 1]) { const w = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 6), std(0xf4f0ff, { roughness: 0.3, metalness: 0.2 })); w.scale.set(0.9, 0.6, 0.15); w.position.set(sd * 0.05, 0.13, -0.03); w.rotation.z = sd * 0.5; ang.add(w); }
  ang.rotation.y = gunDir - Math.PI / 2 + Math.PI;   // facing the room
  const ab = anchored(ang, 0.14, 0.24, 0.14, 'Angel'); ab.position.y += 0; T.angel = { g: ang, b: ab, off: false };
  // (the body sits on the group's origin: lift it to the middle of the angel)
  const mid = new THREE.Object3D(); mid.position.y = 0.11; ang.add(mid); ab.anchor = mid;
  ab.onPea = (p, pt) => {
    const A = T.angel; if (A.off) return true;
    A.off = true; X.world.removeBody(ab);
    const v = p.body.velocity; flyOff(ang, V(v.x * 0.08, X.rnd(0.6, 1.2), v.z * 0.08), 0.06);
    X.sfx.ding(); X.award(500, pt, '😇 +' + '£50'); strippedCheck(); return true;
  };
  T.light = new THREE.PointLight(0xffe0a0, 1.6, 3.2, 1.5); T.light.position.set(TREE.x - 0.3, 1.1, TREE.z + 0.3); scene.add(T.light);
  syncTree();
}
function syncTree() {
  const T = S.tree; T.root.updateMatrixWorld(true);
  for (const b of [...T.bodies, ...T.baubles.map(q => q.b), ...(S.bulbs || []).filter(L => L.where === 'tree').map(L => L.b), T.angel.b]) if (b.world && b.anchor) X.syncBodyTo(b, b.anchor);
}
function baubleOff(Bb, p, pt) {
  if (Bb.off) return; Bb.off = true; X.world.removeBody(Bb.b);
  const at = Bb.m.getWorldPosition(V()); Bb.m.visible = false;
  for (let i = 0; i < 10; i++) X.addDebris(X.geoShard, X.dmat(Bb.m.material.color.getHex(), { metal: 1 }), at, X.rnd(0.008, 0.02), V(X.rnd(-1, 1), X.rnd(0, 1.2), X.rnd(-1, 1)), { sy: 0.35 });
  X.sfx.shatter(); X.award(100, at); strippedCheck();
}
function strippedCheck() {
  const T = S.tree;
  if (T.baubles.every(q => q.off) && T.angel.off) X.secret('stripped', 1000, '🔴 TREE STRIPPED BARE! +£100');
}
function footOff(Ft, p) {
  const T = S.tree; if (Ft.off) return;
  Ft.off = true; X.world.removeBody(Ft.b);
  const v = p.body.velocity; flyOff(Ft.foot, V(v.x * 0.1, X.rnd(0.4, 0.8), v.z * 0.1), 0.02);
  X.sfx.crunch(); X.award(100, Ft.foot.position);
  T.wob = 0.6;   // the tree shudders
  if (T.feet.every(q => q.off)) { T.down = true; T.av = 0.15; T.fall = 0.02; X.sfx.creak(); }
}
function updateTree(dt) {
  const T = S.tree; if (!T) return;
  const { THREE } = X, axis = new THREE.Vector3(TREE.fall[1], 0, -TREE.fall[0]);   // up × fall direction: tips the top towards the fall direction
  if (T.wob > 0 && !T.down) { T.wob = Math.max(0, T.wob - dt); T.tree.rotation.z = Math.sin(T.wob * 30) * T.wob * 0.03; syncTree(); }
  if (T.down && !T.landed) {
    T.av += 5.5 * Math.sin(T.fall + 0.05) * dt; T.fall += T.av * dt;
    if (T.fall >= 1.43) { T.fall = 1.43; T.landed = true; treeCrash(); }
    T.tree.quaternion.setFromAxisAngle(axis.normalize(), T.fall); syncTree();
  }
  if (T.landed && T.bounce !== undefined && T.bounce < 0.5) {   // a little bounce after it hits
    T.bounce += dt; const k = Math.sin(T.bounce * 18) * (0.5 - T.bounce) * 0.06;
    T.tree.quaternion.setFromAxisAngle(axis.normalize(), T.fall - Math.abs(k)); syncTree();
  }
  // a tree falls onto tinsel that's still burning: it catches too
  if (T.landed && T.fire < 0 && S.tin && S.tin.fire >= 0) for (const n of S.tin.nodes) if (n.burn >= 0 && n.burn < 4 && Math.hypot(n.p.x - TREE.x, n.p.z - TREE.z) < 0.85) { igniteTree(); break; }
  if (T.fire >= 0) burnTree(dt);
}
function treeCrash() {
  const T = S.tree; T.bounce = 0;
  const top = V(TREE.x + TREE.fall[0] * 1.9, 0.25, TREE.z + TREE.fall[1] * 1.9);
  X.shake = 0.6; X.sfx.boom(); X.sfx.shatter(); X.sfx.crash(3);
  for (let i = 0; i < 30; i++) X.addDebris(X.geoShard, X.dmat([0xc0202a, 0xe8c04a, 0x2a6ad8][i % 3], { metal: 1 }), top.clone().lerp(V(TREE.x, 0.2, TREE.z), Math.random()), X.rnd(0.01, 0.025), V(X.rnd(-1.5, 1.5), X.rnd(0.3, 1.6), X.rnd(-1.5, 1.5)), { sy: 0.35 });
  for (let i = 0; i < 20; i++) X.puff(top.clone().lerp(V(TREE.x, 0.2, TREE.z), Math.random()), 0x2a6a3a, 0.012, 1, V(X.rnd(-1, 1), X.rnd(0.2, 1.2), X.rnd(-1, 1)), { grow: 0, lift: -5 });
  // half the baubles smash as it lands
  for (const Bb of T.baubles) if (!Bb.off && Math.random() < 0.5) { Bb.off = true; X.world.removeBody(Bb.b); Bb.m.visible = false; }
  // knocks anything nearby flying
  for (const it of X.items) { if (it.gone) continue; const d = it.body.position.distanceTo(new X.CANNON.Vec3(top.x, 0.2, top.z)); if (d < 0.7) { it.body.wakeUp(); it.body.velocity.set(X.rnd(-1, 1), 1.5, X.rnd(-1, 1)); } }
  X.secret('treefall', 1500, '🎄💥 TIMBER! A MIGHTY SMASH! +£150');
  strippedCheck();
}
function igniteTree() {
  const T = S.tree; if (T.fire >= 0) return;
  T.fire = 0; X.sfx.boom(); X.flash(V(TREE.x - 0.5, 0.4, TREE.z + 0.3), 0xff8a2a, 8, 0.6);
  X.secret('treefire', 2500, '🎄🔥 THE TREE IS ON FIRE! +£250');
}
function burnTree(dt) {
  const T = S.tree, { THREE } = X; T.burnT += dt; const f = T.burnT;
  const k = f < 1 ? f : f < 26 ? 1 : Math.max(0, (32 - f) / 6);
  T.burning = k > 0.05;
  T.acc += dt * 70 * k;
  T.tree.updateMatrixWorld(true);
  while (T.acc > 1) {
    T.acc--;
    const y = X.rnd(0.3, 1.9), a = Math.random() * 6.283, r = Math.max(0.05, 0.6 * (1 - (y - 0.2) / 1.85)) * Math.random();
    const at = T.tree.localToWorld(V(Math.cos(a) * r, y, Math.sin(a) * r));
    flame(at, 1.6, 0.6);
    if (Math.random() < 0.2) smoke(at.clone().add(V(0, 0.2, 0)), 1.2);
  }
  S.needles.color.lerp(new THREE.Color(0x1a1410), dt * 0.12);
  if (Math.random() < dt * 6) X.sfx.crackle();
  for (const L of S.bulbs) if (L.where === 'tree' && !L.out && Math.random() < dt * 0.5) popBulb(L, null, false);
  for (const Bb of T.baubles) if (!Bb.off && Math.random() < dt * 0.3) { Bb.off = true; X.world.removeBody(Bb.b); Bb.m.visible = false; X.sfx.pop(); }
  const fl = T.landed ? 1 : 0;   // a standing tree burns where it stands
  if (!T.fireLight) { T.fireLight = new THREE.PointLight(0xff7a2a, 0, 6, 1.4); X.scene.add(T.fireLight); for (let i = 0; i < 4; i++) scorch(V(TREE.x + TREE.fall[0] * i * 0.45 * fl + (fl ? 0 : X.rnd(-0.4, 0.2)), 0.001, TREE.z + TREE.fall[1] * i * 0.45 * fl + (fl ? 0 : X.rnd(-0.1, 0.4))), V(0, 1, 0), 0.7); }
  T.fireLight.position.set(TREE.x + TREE.fall[0] * 0.9 * fl, fl ? 0.6 : 1.0, TREE.z + TREE.fall[1] * 0.9 * fl + (fl ? 0 : 0.4)); T.fireLight.intensity = k * (4 + Math.random() * 2);
  if (T.light) T.light.intensity = Math.max(0, T.light.intensity - dt);
}

// ---------- ⛄ the snowman in the garden ----------
function buildSnowman() {
  const { THREE, std, scene } = X, snow = std(0xfbfcff, { roughness: 1 });
  const x = 4.7, z = 0.2, g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = -Math.PI / 2; scene.add(g);   // faces the house (−x)
  const r1 = 0.4, r2 = 0.29, r3 = 0.2, y1 = 0.34, y2 = y1 + r1 + r2 * 0.65, neck = y2 + r2 * 0.92, y3 = neck + r3 * 0.85;
  const m = (geo, mat, px, py, pz, parent = g) => { const k = new THREE.Mesh(geo, mat); k.position.set(px, py, pz); k.castShadow = true; parent.add(k); return k; };
  m(new THREE.SphereGeometry(r1, 22, 16), snow, 0, y1, 0); m(new THREE.SphereGeometry(r2, 20, 14), snow, 0, y2, 0);
  for (const yy of [y2 - 0.08, y2 + 0.06, y1 + 0.12]) m(new THREE.SphereGeometry(0.025, 8, 6), std(0x1c1c1e), 0, yy, (yy > y1 + 0.2 ? r2 : r1) * 0.97);
  for (const sd of [-1, 1]) { const arm = m(cyl(X, 0.012, 0.018, 0.5, 6), std(0x5a3a22, { roughness: 1 }), sd * (r2 + 0.18), y2 + 0.08, 0); arm.rotation.z = sd * 1.0; }
  const scarf = m(new THREE.TorusGeometry(r3 * 0.95, 0.04, 8, 20), std(0xc0202a, { roughness: 1 }), 0, neck, 0); scarf.rotation.x = Math.PI / 2;
  const tail = m(new THREE.BoxGeometry(0.08, 0.28, 0.025), std(0xc0202a, { roughness: 1 }), 0.12, neck - 0.15, r3 * 0.85); tail.rotation.z = 0.2;
  const head = new THREE.Group(); head.position.set(0, y3, 0); g.add(head);
  m(new THREE.SphereGeometry(r3, 18, 14), snow, 0, 0, 0, head);
  m(new THREE.ConeGeometry(0.03, 0.16, 10), std(0xf2802a), 0, 0, r3 + 0.07, head).rotation.x = Math.PI / 2;
  for (const sd of [-1, 1]) m(new THREE.SphereGeometry(0.02, 8, 6), std(0x1c1c1e), sd * 0.07, 0.06, r3 * 0.9, head);
  m(cyl(X, 0.17, 0.17, 0.015, 18), std(0x1c1c1e), 0, r3 * 0.8, 0, head); m(cyl(X, 0.11, 0.11, 0.17, 18), std(0x1c1c1e), 0, r3 * 0.8 + 0.09, 0, head);
  m(cyl(X, 0.112, 0.112, 0.03, 18), std(0xc0202a), 0, r3 * 0.8 + 0.03, 0, head);
  const at = (lx, ly, lz) => V(x - lz, ly, z + lx);   // snowman space → world (he's turned to face −x)
  const bod = boxBody(r1 * 1.5, r1 * 1.5, r1 * 1.5, at(0, y1, 0), null, 'Snowman'), mid = boxBody(r2 * 1.5, r2 * 1.3, r2 * 1.5, at(0, y2 - 0.03, 0), null, 'Snowman');
  const nb = boxBody(r3 * 2.1, 0.11, r3 * 2.1, at(0, neck, 0), null, "Snowman's neck"), hb = boxBody(r3 * 1.5, r3 * 1.3, r3 * 1.5, at(0, y3 + 0.03, 0), null, 'Snowman');
  const Sn = S.snowman = { g, head, scarf, nb, hb, hits: 0, notches: [], off: false, at };
  const puffAt = (pt, n) => { for (let i = 0; i < n; i++) X.puff(pt, 0xffffff, 0.03, 0.9, V(X.rnd(-0.6, 0.1), X.rnd(0.1, 0.6), X.rnd(-0.4, 0.4))); };
  const miss = (p, pt) => {   // a hit anywhere else on him: the snow packs back into his neck, start again
    puffAt(pt, 6); X.sfx.splat();
    if (Sn.off || !Sn.hits) return true;
    Sn.hits = 0; for (const q of Sn.notches) q.visible = false; Sn.notches = []; X.sfx.poof();
    return true;
  };
  for (const b of [bod, mid, hb]) b.onPea = miss;
  nb.onPea = (p, pt) => {
    puffAt(pt, 10);
    if (Sn.off) return true;
    Sn.hits++; X.sfx.crunch();
    const notch = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), std(0xc8d4e8, { roughness: 1 })); notch.scale.set(1, 0.55, 0.5);
    notch.position.copy(pt); X.scene.add(notch); Sn.notches.push(notch);
    if (Sn.hits >= 4) snowmanHeadOff(p);
    return true;
  };
}
function snowmanHeadOff(p) {
  const Sn = S.snowman; Sn.off = true;
  X.world.removeBody(Sn.hb); X.world.removeBody(Sn.nb);
  const v = p.body.velocity, h = Math.hypot(v.x, v.z) || 1;
  const f = { m: Sn.head, v: V(v.x / h * 1.2, 1.4, v.z / h * 1.2), av: V(0, 0, 0), r: 0.2, rest: false, out: true, roll: true };
  X.scene.attach(Sn.head); (S.fly ||= []).push(f);
  for (let i = 0; i < 20; i++) X.puff(Sn.head.position, 0xffffff, 0.04, 1.2, V(X.rnd(-0.8, 0.8), X.rnd(0.2, 1), X.rnd(-0.8, 0.8)));
  X.sfx.pop(); X.sfx.poof();
  X.secret('snowman', 2000, "⛄ OFF WITH HIS HEAD! +£200");
  S.bonusGame = true; S.bonusIn = 2.6;   // a moment to watch his head roll, then straight out to the snowflake shoot
}

// ---------- 🚂 the toy train and the one loose piece of track ----------
function buildTrain() {
  const { THREE, std, scene } = X, { x: cx, z: cz, r, n } = TRACK;
  const rail = std(0x9aa0a8, { metalness: 0.8, roughness: 0.3 }), wood = std(0xc89a5a, { roughness: 0.8 });
  S.track = [];
  for (let k = 0; k < n; k++) {
    const a0 = k / n * Math.PI * 2, a1 = (k + 1) / n * Math.PI * 2, am = (a0 + a1) / 2;
    const g = new THREE.Group(); g.position.set(cx + Math.cos(am) * r, 0, cz + Math.sin(am) * r); g.rotation.y = -am; scene.add(g);
    // a piece of wooden track (local x is outwards from the circle's middle, z along the track)
    const arcLen = r * (a1 - a0);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.012, arcLen - 0.004), wood); base.position.y = 0.006; g.add(base);
    for (const off of [-0.025, 0.025]) { const rl = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.008, arcLen - 0.004), rail); rl.position.set(off, 0.016, 0); g.add(rl); }
    const b = boxBody(0.085, 0.03, arcLen, V(g.position.x, 0.015, g.position.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -am, 0)), 'Train track');
    const P = { k, g, b, a0, a1, am, loose: k === TRACK.loose, out: false, t: Math.random() * 6 };
    b.onPea = (p, pt) => { if (P.loose && !P.out) { P.out = true; X.sfx.clunk(); X.award(50, pt); } else X.sfx.tink('n'); return true; };
    S.track.push(P);
  }
  // the train: an engine and two carriages
  const cars = [[0xc0202a, true], [0x2a6ad8], [0x2a8a4a]].map(([col, eng]) => {
    const g = new THREE.Group(); scene.add(g);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.045, 0.11), std(col, { roughness: 0.4 })); body.position.y = 0.05; g.add(body);
    if (eng) {
      const boiler = new THREE.Mesh(cyl(X, 0.025, 0.025, 0.07, 12), std(0x1c1c1e, { roughness: 0.4 })); boiler.rotation.x = Math.PI / 2; boiler.position.set(0, 0.075, 0.03); g.add(boiler);
      const ch = new THREE.Mesh(cyl(X, 0.01, 0.014, 0.04, 8), std(0x1c1c1e)); ch.position.set(0, 0.11, 0.05); g.add(ch);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.04), std(col)); cab.position.set(0, 0.095, -0.035); g.add(cab);
    } else { const load = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.08), std(0xe8c04a)); load.position.y = 0.085; g.add(load); }
    for (const [wx, wz] of [[-0.033, -0.035], [0.033, -0.035], [-0.033, 0.035], [0.033, 0.035]]) { const w = new THREE.Mesh(cyl(X, 0.016, 0.016, 0.01, 12), std(0x1c1c1e)); w.rotation.z = Math.PI / 2; w.position.set(wx, 0.022, wz); g.add(w); }
    return { g, a: 0, off: false, pos: V(), dir: V(), v: 0, tip: 0 };
  });
  S.train = { cars, a: 0.3, speed: 0.55, gap: 0.3, derailed: false, crashed: false };
  placeTrain(0);
}
function placeTrain(dt) {
  const Tr = S.train, { x: cx, z: cz, r } = TRACK;
  if (!Tr.derailed) Tr.a += Tr.speed * dt;
  Tr.cars.forEach((C, i) => {
    if (C.off) {   // off the rails: rolls on in a straight line, slowing, and wobbles over
      C.pos.addScaledVector(C.dir, C.v * dt); C.v = Math.max(0, C.v - dt * 0.05);
      C.tip = Math.min(C.tip + dt * (C.v > 0.05 ? 0.3 : 2), C.v > 0.05 ? 0.25 : 1.4);
      C.g.position.copy(C.pos); C.g.rotation.set(0, Math.atan2(C.dir.x, C.dir.z), 0); C.g.rotateZ(C.tip * (i % 2 ? -1 : 1));
      return;
    }
    const a = Tr.a - i * Tr.gap; C.a = a;
    C.pos.set(cx + Math.cos(a) * r, 0, cz + Math.sin(a) * r); C.dir.set(-Math.sin(a), 0, Math.cos(a));
    C.g.position.copy(C.pos); C.g.rotation.set(0, Math.atan2(C.dir.x, C.dir.z), 0);
    // the knocked piece: anything reaching it comes off the rails
    const L = S.track[TRACK.loose], am = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    if (i === 0 && L.out && am > L.am - 0.05 && am < L.am + 0.25) {
      // the engine comes off the rails heading for Santa's table (straight at its nearest leg), and drags the carriages with it
      Tr.derailed = true; X.sfx.crash(0.3);
      const leg = S.santa.legs.reduce((p, q) => (p.p.distanceTo(C.pos) < q.p.distanceTo(C.pos) ? p : q));
      const dir = leg.p.clone().sub(C.pos).setY(0).normalize();
      for (const K of Tr.cars) { K.off = true; K.v = 0.42; K.dir.copy(dir); }
    }
  });
}
function updateTrain(dt) {
  const Tr = S.train; if (!Tr) return;
  // the loose piece rocks as the train goes round (the only one that moves)
  const L = S.track[TRACK.loose]; L.t += dt;
  if (!L.out) { L.g.position.y = Math.max(0, Math.sin(L.t * 5)) * 0.006; L.g.rotation.x = Math.sin(L.t * 5) * 0.03; }
  else if (!L.moved) { L.moved = true; L.g.position.y = 0.01; L.g.rotation.x = 0.12; L.g.rotation.z = 0.15; L.g.position.x += Math.cos(L.am) * 0.05; L.g.position.z += Math.sin(L.am) * 0.05; }
  placeTrain(dt);
  // the engine reaches Santa's table: it breaks the leg it hits and tips everything off
  const E = Tr.cars[0];
  if (E.off && !Tr.crashed) {
    const leg = S.santa.legs.reduce((a, b) => (a.p.distanceTo(E.pos) < b.p.distanceTo(E.pos) ? a : b));
    if (leg.p.distanceTo(E.pos) < 0.09) { Tr.crashed = true; E.v = 0; for (const C of Tr.cars) C.v *= 0.3; breakSanta(leg); }
  }
  updateSanta(dt);
}

// ---------- 🥕 Santa's little table by the hearth ----------
function buildSanta() {
  const { THREE, std, scene } = X, { x, z, r, top } = SANTA;
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  const wood = std(0x6a3a1a, { roughness: 0.5 });
  const tt = new THREE.Mesh(cyl(X, r, r, 0.025, 24), wood); tt.position.y = top - 0.0125; g.add(tt);
  const note = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.06), std(0xffffff, { map: X.canvasTex(80, 60, (c, w, h) => { c.fillStyle = '#fbf6e8'; c.fillRect(0, 0, w, h); c.fillStyle = '#c0202a'; c.font = 'italic 13px serif'; c.fillText('For Santa', 8, 24); c.fillText('& Rudolph', 6, 44); }) }));
  note.rotation.x = -Math.PI / 2; note.rotation.z = 0.4; note.position.set(0.12, top + 0.001, 0.08); g.add(note);
  const legDir = Math.atan2(TRACK.z - z, TRACK.x - TRACK.r - x);   // one leg points at the train's run-off
  const legs = [0, 1, 2].map(k => {
    const a = legDir + k * Math.PI * 2 / 3, lx = Math.cos(a) * r * 0.75, lz = Math.sin(a) * r * 0.75;
    const m = new THREE.Mesh(cyl(X, 0.014, 0.01, top - 0.025, 8), wood); m.position.set(lx, (top - 0.025) / 2, lz); g.add(m);
    return { m, p: V(x + lx, 0, z + lz), a };
  });
  const b = boxBody(r * 1.6, 0.025, r * 1.6, V(x, top - 0.0125, z), null, "Santa's table", X.mats.mStatic);
  X.SURF.push({ x0: x - r, x1: x + r, z0: z - r, z1: z + r, y: top });
  S.santa = { g, legs, b, tip: 0, tipping: false, axis: null };
}
function breakSanta(leg) {
  const Sa = S.santa; Sa.tipping = true;
  X.world.removeBody(Sa.b);
  const s = X.SURF.findIndex(q => q.y === SANTA.top && Math.abs(q.x0 - (SANTA.x - SANTA.r)) < 1e-6); if (s >= 0) X.SURF.splice(s, 1);
  flyOff(leg.m, V(Math.cos(leg.a) * 0.5, 0.6, Math.sin(leg.a) * 0.5), 0.015);
  X.sfx.crunch(); X.sfx.crash(1);
  // it tips over towards the broken leg: everything on it slides off onto the floor
  Sa.dir = V(Math.cos(leg.a), 0, Math.sin(leg.a));
  for (const it of X.items) {
    if (it.gone || it.knocked) continue;
    const p = it.body.position;
    if (Math.hypot(p.x - SANTA.x, p.z - SANTA.z) < SANTA.r + 0.05 && p.y > SANTA.top - 0.05) { it.body.wakeUp(); it.body.velocity.set(Sa.dir.x * 1.2 + X.rnd(-0.3, 0.3), 0.6, Sa.dir.z * 1.2 + X.rnd(-0.3, 0.3)); it.body.angularVelocity.set(X.rnd(-6, 6), 0, X.rnd(-6, 6)); }
  }
  Sa.checkT = 0;
}
function updateSanta(dt) {
  const Sa = S.santa; if (!Sa || !Sa.tipping) return;
  if (Sa.tip < 1.0) {
    Sa.tip = Math.min(1.0, Sa.tip + dt * 2.5);
    Sa.g.quaternion.setFromAxisAngle(V(Sa.dir.z, 0, -Sa.dir.x), Sa.tip);
    Sa.g.position.set(SANTA.x + Sa.dir.x * Sa.tip * 0.18, 0, SANTA.z + Sa.dir.z * Sa.tip * 0.18);
    if (Sa.tip >= 1.0) X.sfx.clunk();
  }
  Sa.checkT += dt;
  if (Sa.checkT > 2.5 && !Sa.done) {
    Sa.done = true;
    X.secret('santa', 2000, "🚂🥕 SANTA'S SNACKS DERAILED! +£200");
  }
}

// ---------- ⭐ the nativity stable on the dresser ----------
function buildStable(x, y, z) {   // x, z: middle of its back wall (against the west wall); it faces +x
  const { THREE, std, scene } = X, wood = std(0x7a4a22, { roughness: 0.9 }), straw = std(0xd8b860, { roughness: 1 });
  const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
  const part = (sx, sy, sz, px, py, pz, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat); m.position.set(px, py, pz); m.castShadow = true; g.add(m); return m; };
  part(0.02, 0.2, 0.42, 0, 0.1, 0, wood);
  for (const sz of [-0.2, 0.2]) part(0.02, 0.2, 0.02, 0.14, 0.1, sz, wood);
  part(0.16, 0.01, 0.42, 0.07, 0.003, 0, straw);
  boxBody(0.03, 0.2, 0.42, V(x, y + 0.1, z), null, 'Stable');
  // the roof: two thatched slopes on a ridge (3 hits and it comes down)
  const roof = new THREE.Group(); roof.position.set(0.07, 0.2, 0); g.add(roof);
  for (const sd of [-1, 1]) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.012, 0.25), straw); s.position.set(0, 0.04, sd * 0.11); s.rotation.x = sd * 0.45; roof.add(s); }
  const rb = boxBody(0.2, 0.09, 0.46, V(x + 0.07, y + 0.24, z), null, 'Stable roof');
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.03, 0), std(0xffd24a, { emissive: 0xffb020, emissiveIntensity: 0.7, metalness: 0.5 })); star.position.set(0.07, 0.33, 0); star.scale.set(1, 1.3, 0.4); star.rotation.y = Math.PI / 2; g.add(star);
  const sb = boxBody(0.06, 0.08, 0.06, V(x + 0.07, y + 0.33, z), null, 'Star');
  const St = S.stable = { roof, rb, star, sb, hits: 0, roofOff: false, starOff: false, done: false };
  sb.onPea = (p, pt) => { if (St.starOff) return true; St.starOff = true; X.world.removeBody(sb); flyOff(star, V(X.rnd(0.2, 0.6), 0.9, X.rnd(-0.3, 0.3)), 0.03); X.sfx.ding(); X.award(200, pt, '⭐ +£20'); return true; };
  rb.onPea = (p, pt) => {
    for (let i = 0; i < 4; i++) X.addDebris(X.geoGrain, X.dmat(0xd8b860), pt, 0.012, V(X.rnd(-0.5, 0.8), X.rnd(0.2, 0.9), X.rnd(-0.5, 0.5)), { sy: 0.3 });
    if (St.roofOff) return true;
    if (++St.hits < 3) { X.sfx.crunch(); return true; }
    St.roofOff = true; X.world.removeBody(rb); X.sfx.crash(0.5);
    for (const c of [...roof.children]) flyOff(c, V(X.rnd(0.3, 1), X.rnd(0.3, 0.8), X.rnd(-0.6, 0.6)), 0.01);
    if (!St.starOff) { St.starOff = true; X.world.removeBody(sb); flyOff(star, V(0.5, 0.8, 0), 0.03); }
    return true;
  };
}

// ---------- 🪟 the bay window: smashable panes, the snowy garden outside ----------
function buildBay() {
  const { THREE, std, addMesh, staticBody, mats, scene } = X;
  const x0 = B.x1, x1 = 3.1, zs = 0.9, zf = 0.6, y0 = 0.45, y1 = 2.15;
  const white = std(0xfbfaf6, { roughness: 0.45 });
  // seat, ceiling of the bay, and the sides of the opening
  staticBox(x1 - x0 + 0.02, y0, zs * 2, (x0 + x1) / 2, y0 / 2, 0, std(0xf2ece0, { roughness: 0.7 }));
  X.SURF.push({ x0, x1: x1 - 0.02, z0: -zs + 0.05, z1: zs - 0.05, y: y0 });
  addMesh(new THREE.BoxGeometry(x1 - x0 - 0.04, 0.08, zs * 2 - 0.1), std(0xb0303a, { roughness: 1 }), (x0 + x1) / 2 - 0.01, y0 + 0.04 - 0.08, 0, { cast: false });   // the cushion's edge
  staticBox(x1 - x0 + 0.05, H - y1, zs * 2, (x0 + x1) / 2, (H + y1) / 2, 0, white, mats.mWall);
  // the glazing: front (2 big panes + 2 top lights), and an angled side each with a big pane + a top light
  const yT = 1.65, panes = [];
  const pane = (ax, az, bx, bz, ya, yb) => {
    const cx = (ax + bx) / 2, cz = (az + bz) / 2, len = Math.hypot(bx - ax, bz - az), ry = Math.atan2(-(bz - az), bx - ax), cy = (ya + yb) / 2, h = yb - ya;
    const glass = addMesh(new THREE.PlaneGeometry(len - 0.03, h - 0.03), new THREE.MeshBasicMaterial({ map: tex.pane(X, false), transparent: true, depthWrite: false, side: THREE.DoubleSide }), cx, cy, cz, { ry, cast: false }); glass.renderOrder = 3;
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), body = boxBody(len - 0.02, h - 0.02, 0.012, V(cx, cy, cz), q, 'Window pane'); body.decalParent = glass;
    // frame
    for (const yy of [ya, yb]) addMesh(new THREE.BoxGeometry(len, 0.04, 0.05), white, cx, yy, cz, { ry, cast: false });
    for (const [px, pz] of [[ax, az], [bx, bz]]) addMesh(new THREE.BoxGeometry(0.05, h, 0.05), white, px, cy, pz, { ry, cast: false });
    const Pn = { glass, body, cracked: false, broken: false };
    body.onPea = (p, pt) => {
      if (Pn.broken) return false;
      if (p.kind !== 'f' && !Pn.cracked) { Pn.cracked = true; const c = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.25), once('crackMat', () => new THREE.MeshBasicMaterial({ map: tex.crack(X), transparent: true, depthWrite: false }))); glass.add(c); c.position.copy(glass.worldToLocal(pt.clone())); c.position.z = 0.002; c.renderOrder = 5; X.sfx.tink('n'); return true; }
      Pn.broken = true; X.world.removeBody(body); glass.material = once('brokeMat', () => new THREE.MeshBasicMaterial({ map: tex.pane(X, true), transparent: true, depthWrite: false, side: THREE.DoubleSide }));
      for (const c of [...glass.children]) glass.remove(c);
      for (let i = 0; i < 12; i++) { const d = X.addDebris(X.geoShard, X.dmat(0xdff4ff, { op: 0.55 }), pt, X.rnd(0.01, 0.03), V(X.rnd(0.3, 1.4), X.rnd(-0.2, 0.8), X.rnd(-0.6, 0.6)), { sy: 0.35 }); d.out = true; }
      X.sfx.shatter(); X.award(60, pt);
      return false;   // the pea carries on through, out into the garden
    };
    panes.push(Pn);
  };
  pane(x1, -zf, x1, 0, y0, yT); pane(x1, 0, x1, zf, y0, yT); pane(x1, -zf, x1, 0, yT, y1); pane(x1, 0, x1, zf, yT, y1);
  pane(x0, -zs, x1, -zf, y0, yT); pane(x0, -zs, x1, -zf, yT, y1); pane(x0, zf, x1, zs, y0, yT); pane(x0, zf, x1, zs, yT, y1);
  S.panes = panes;
  // a garland of lights round the opening (room side)
  const wl = new THREE.Group(); scene.add(wl);
  for (let i = 0; i < 11; i++) bulb(wl, x0 - 0.02, y1 + 0.03 - Math.sin(i / 10 * Math.PI) * 0.03, -zs + i * (zs * 2 / 10), i + 2, 'window');
  for (const sz of [-1, 1]) for (let i = 1; i < 7; i++) bulb(wl, x0 - 0.02, y1 - i * 0.26, sz * (zs + 0.04), i + (sz > 0 ? 3 : 0), 'window');
  // the garden: snow, a fence, the houses over the back, the snowman, snow falling
  addMesh(new THREE.PlaneGeometry(14, 14), std(0xf4f6fb, { roughness: 1 }), x1 + 7, 0, 0, { rx: -Math.PI / 2, cast: false });
  addMesh(new THREE.PlaneGeometry(14, 6), new THREE.MeshBasicMaterial({ map: tex.garden(X) }), 10, 2.6, 0, { ry: -Math.PI / 2, cast: false });
  for (const sz of [-1, 1]) addMesh(new THREE.PlaneGeometry(10, 6), new THREE.MeshBasicMaterial({ map: tex.garden(X) }), x1 + 5, 2.6, sz * 5, { ry: sz > 0 ? Math.PI : 0, cast: false });
  // the sky over the garden: the same blue as the top of the backdrops, so their edges don't show when you look up
  addMesh(new THREE.SphereGeometry(30, 20, 12), new THREE.MeshBasicMaterial({ color: 0x5a6fa8, side: THREE.BackSide }), 8, 0, 0, { cast: false });
  const fence = std(0x6a4a2a, { roughness: 1 });
  for (let z = -4; z <= 4; z += 0.18) addMesh(new THREE.BoxGeometry(0.03, 0.9, 0.14), fence, 7.5, 0.45, z, { cast: false });
  addMesh(new THREE.BoxGeometry(0.04, 0.03, 8.2), std(0xffffff), 7.5, 0.92, 0, { cast: false });
  for (const [px, pz, s] of [[6.2, -2.2, 1], [5.5, 2.4, 0.8], [8.6, 1, 1.3]]) {
    addMesh(new THREE.ConeGeometry(0.6 * s, 1.6 * s, 12), std(0x2a4a3a, { roughness: 1 }), px, 0.8 * s + 0.15, pz);
    addMesh(new THREE.ConeGeometry(0.35 * s, 0.6 * s, 12), std(0xffffff, { roughness: 1 }), px, 1.45 * s + 0.15, pz, { cast: false });
  }
  buildSnowman();
  // the garden table the guns stand on for the snowflake shoot
  X.staticBox(0.6, 0.48, 1.5, FLAKE.gx, 0.24, FLAKE.gz, std(0x6a4a2a, { roughness: 1 }));
  addMesh(new THREE.BoxGeometry(0.64, 0.04, 1.54), std(0xf8faff, { roughness: 1 }), FLAKE.gx, 0.5, FLAKE.gz, { cast: false });
  // falling snow (outside only)
  const n = 400, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos[i * 3] = X.rnd(x1 + 0.1, 9); pos[i * 3 + 1] = X.rnd(0, 4); pos[i * 3 + 2] = X.rnd(-4, 4); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  S.snow = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.03, transparent: true, opacity: 0.9 })); scene.add(S.snow);
  const glow = new THREE.PointLight(0xdfe8ff, 1.2, 4, 1.4); glow.position.set(2.1, 1.4, 0); scene.add(glow);
}
function staticBox(sx, sy, sz, x, y, z, mat, pmat) { return X.staticBox(sx, sy, sz, x, y, z, mat, pmat); }

// ---------- 🎅 the big inflatable Santa beside the fire ----------
// Peas (frozen ones harder) bounce clean off him, no splat, and carry on to do damage somewhere else. Shoot the wall
// socket on the chimney breast next to him: the pump stops, he slowly deflates and flops down in front of the fire.
// Lying there, any stocking shot down lands on him and slides into the fire; the burning stocking sets him alight,
// and if the tinsel's down the flame runs along it to the tree.
const INF = { x: -1.07, z: -1.95, r: 0.2 }, SOCK = { x: -0.6, y: 0.27, z: -1.85 };
function buildInflatable() {
  const { THREE, std, scene, addMesh } = X;
  const red = std(0xd41e2a, { roughness: 0.32 }), white = std(0xfbfbfb, { roughness: 0.4 }), skin = std(0xf4c8a4, { roughness: 0.4 }),
    black = std(0x1a1a1c, { roughness: 0.35 }), gold = std(0xe8b84a, { roughness: 0.3, metalness: 0.4 });
  const g = new THREE.Group(); g.position.set(INF.x, 0, INF.z); g.rotation.y = 0.35; scene.add(g);   // turned a little towards the room
  const body = new THREE.Group(); g.add(body);
  const m = (geo, mat, x, y, z, parent = body) => { const k = new THREE.Mesh(geo, mat); k.position.set(x, y, z); k.castShadow = true; parent.add(k); return k; };
  for (const sx of [-1, 1]) {
    m(new THREE.SphereGeometry(0.075, 12, 8), black, sx * 0.08, 0.05, 0.03).scale.set(1, 0.65, 1.4);
    m(new THREE.CylinderGeometry(0.075, 0.085, 0.3, 12), red, sx * 0.08, 0.24, 0);
  }
  m(new THREE.SphereGeometry(0.22, 20, 14), red, 0, 0.62, 0).scale.set(1, 1.22, 0.95);
  m(new THREE.CylinderGeometry(0.218, 0.214, 0.06, 20), black, 0, 0.56, 0).scale.z = 0.95;
  m(new THREE.BoxGeometry(0.08, 0.07, 0.02), gold, 0, 0.56, 0.21);
  m(new THREE.BoxGeometry(0.06, 0.42, 0.02), white, 0, 0.7, 0.195).rotation.x = -0.12;
  m(new THREE.TorusGeometry(0.2, 0.035, 8, 20), white, 0, 0.36, 0).rotation.x = Math.PI / 2;
  const arms = [];
  for (const sx of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(sx * 0.21, 0.86, 0); body.add(arm); arms.push(arm);
    m(new THREE.CapsuleGeometry(0.06, 0.26, 4, 10), red, 0, -0.16, 0, arm);
    m(new THREE.SphereGeometry(0.06, 10, 8), black, 0, -0.33, 0, arm);
    arm.rotation.z = sx < 0 ? -2.3 : 0.45;   // left arm up, waving (the right one would swing through the chimney breast)
  }
  const head = new THREE.Group(); head.position.set(0, 1.02, 0); body.add(head);
  m(new THREE.SphereGeometry(0.13, 16, 12), skin, 0, 0, 0, head);
  m(new THREE.SphereGeometry(0.13, 14, 10), white, 0, -0.07, 0.05, head).scale.set(1, 0.95, 0.75);
  m(new THREE.SphereGeometry(0.028, 8, 6), std(0xf0a090, { roughness: 0.4 }), 0, 0.0, 0.13, head);
  for (const sx of [-1, 1]) m(new THREE.SphereGeometry(0.016, 8, 6), black, sx * 0.045, 0.04, 0.115, head);
  m(new THREE.TorusGeometry(0.125, 0.035, 8, 18), white, 0, 0.07, 0, head).rotation.x = Math.PI / 2;
  const hat = m(new THREE.ConeGeometry(0.125, 0.32, 16), red, 0, 0.22, -0.02, head); hat.rotation.x = -0.35;
  m(new THREE.SphereGeometry(0.045, 10, 8), white, 0, 0.36, -0.08, head);
  // the pump at his feet, its cable along the hearth to the socket on the chimney breast
  addMesh(new THREE.BoxGeometry(0.16, 0.1, 0.12), std(0x5a5e66, { roughness: 0.5 }), INF.x - 0.07, 0.05, INF.z - 0.17);   // stays put when he falls
  addMesh(new THREE.CylinderGeometry(0.035, 0.035, 0.01, 12), std(0x2a2a2e), INF.x + 0.011, 0.05, INF.z - 0.17, { rz: Math.PI / 2 });
  const cab = [V(-0.9, 0.02, -2.15), V(-0.8, 0.045, -1.86), V(-0.66, 0.045, -1.84), V(SOCK.x - 0.01, SOCK.y - 0.06, SOCK.z + 0.02)];
  addMesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cab), 20, 0.006, 5), std(0x1a1a1a), 0, 0, 0, { cast: false });
  // the wall socket: switched on, red light lit
  addMesh(new THREE.BoxGeometry(0.1, 0.1, 0.014), std(0xf4f2ea, { roughness: 0.4 }), SOCK.x, SOCK.y, SOCK.z + 0.007);
  const rocker = addMesh(new THREE.BoxGeometry(0.026, 0.04, 0.012), std(0xf8f8f4), SOCK.x + 0.028, SOCK.y + 0.01, SOCK.z + 0.017);
  const lamp = addMesh(new THREE.SphereGeometry(0.006, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2a1a }), SOCK.x + 0.028, SOCK.y + 0.04, SOCK.z + 0.016, { cast: false });
  addMesh(new THREE.BoxGeometry(0.04, 0.05, 0.03), std(0x1a1a1a), SOCK.x - 0.015, SOCK.y - 0.01, SOCK.z + 0.03);   // the plug
  rocker.rotation.x = -0.3;
  const I = S.inf = { g, body, head, arms, rocker, lamp, mats: [red, white, skin], state: 'up', t: 0, d: 0, wob: 0, fire: 0, acc: 0 };
  I.stand = boxBody(0.3, 1.32, 0.3, V(INF.x, 0.68, INF.z), null, 'Inflatable Santa');
  I.stand.noSplat = true; I.stand.onPea = (p, pt, n, P) => bounceOff(p, pt, n, P);
  const sb = boxBody(0.1, 0.1, 0.05, V(SOCK.x, SOCK.y, SOCK.z + 0.02), null, 'Wall socket');
  sb.onPea = (p, pt) => {
    if (I.state !== 'up') return true;
    I.state = 'deflating'; rocker.rotation.x = 0.3; lamp.material.color.setHex(0x3a0a08);
    X.sfx.clunk(); X.tone(220, 0.5, { type: 'sawtooth', vol: 0.05, to: 60 });   // the pump winds down
    X.award(100, pt, '🔌 pump off');
    return true;
  };
}
// a pea that hits him bounces straight off: off a round body (standing) or a round sausage (lying down)
function bounceOff(p, pt, n, P) {
  const I = S.inf, b = p.body, v = b.velocity;
  const nn = I.lying ? V(0, pt.y - I.lying.cy, pt.z - I.lying.cz) : V(pt.x - INF.x, 0, pt.z - INF.z);
  if (nn.lengthSq() < 1e-6) nn.set(n.x, n.y, n.z);
  nn.normalize(); if (!I.lying) { nn.y = n.y * 0.6 + 0.1; nn.normalize(); }
  const vn = v.x * nn.x + v.y * nn.y + v.z * nn.z; if (vn >= 0) return false;
  const e = p.kind === 'f' ? 1.2 : 0.85;   // frozen peas bounce off harder
  v.x -= (1 + e) * vn * nn.x; v.y -= (1 + e) * vn * nn.y; v.z -= (1 + e) * vn * nn.z;
  b.position.set(pt.x + nn.x * (P.r + 0.012), pt.y + nn.y * (P.r + 0.012), pt.z + nn.z * (P.r + 0.012));
  I.wob = 1; X.tone(p.kind === 'f' ? 140 : 180, 0.18, { type: 'sine', vol: 0.12, to: p.kind === 'f' ? 320 : 380 });   // boing
  return false;
}
function updateInflatable(dt) {
  const I = S.inf; if (!I) return;
  I.t += dt; I.wob = Math.max(0, I.wob - dt * 2.2);
  const wb = Math.sin(I.t * 24) * I.wob * 0.05;
  I.arms[0].rotation.z = -2.3 - Math.sin(I.t * 2) * 0.25 * (I.state === 'up' ? 1 : 0);   // waving while the pump's on
  if (I.state === 'up') { I.body.scale.set(1 + wb, 1 - wb * 0.6 + Math.sin(I.t * 1.7) * 0.008, 1 + wb); return; }
  if (I.state === 'deflating') {
    I.d += dt; const t = I.d, Kf = santaKeys();
    if (t < 6.6 && Math.random() < dt * 2) X.noise(0.6, { vol: 0.04, freq: 3000, q: 0.5 });   // hiss
    const ez = u => u * u * (3 - 2 * u), cl = u => Math.max(0, Math.min(1, u));
    if (t < 5) {                // sagging, wrinkling, slowly leaning over till he rests against the chimney breast
      const u = t / 5;
      I.body.scale.set(1 + 0.08 * u + wb, 1 - 0.14 * u, 1 + 0.06 * u);
      I.g.quaternion.slerpQuaternions(Kf.q0, Kf.q1, ez(cl((t - 1.5) / 3.5)));
      I.head.rotation.x = 0.45 * u; I.arms[0].rotation.z = -(2.3 - 2.0 * u);
    } else if (t < 6.6) {       // bump against the wall, then he rolls round along it, out in front of the breast
      if (!I.bumped) { I.bumped = true; I.wob = 1; X.tone(120, 0.25, { vol: 0.1, to: 80 }); }
      const u = ez((t - 5) / 1.6);
      I.g.quaternion.slerpQuaternions(Kf.q1, Kf.q2, u);
      I.g.position.lerpVectors(Kf.p0, Kf.p2, u);
      I.body.scale.set(1.08 + wb, 0.86, 1.06);
    } else if (t < 7.4) {       // and topples flat on his face, falling faster and faster
      const u = cl((t - 6.6) / 0.8), e = u * u;
      I.g.quaternion.slerpQuaternions(Kf.q2, Kf.q3, e);
      I.g.position.lerpVectors(Kf.p2, Kf.p3, e);
      I.body.scale.set(1.08 + 0.07 * e, 0.86 + 0.12 * e, 1.06 - 0.51 * e);
      I.arms[1].rotation.z = 0.45 - 0.3 * e; I.arms[0].rotation.z = -(0.3 - 0.15 * e);
    } else {                    // flump: a squashy bounce on the hearth
      I.g.quaternion.copy(Kf.q3); I.g.position.copy(Kf.p3);
      const u = cl((t - 7.4) / 0.6), sq = Math.sin(u * Math.PI * 2) * (1 - u) * 0.12;
      I.body.scale.set(1.15 + sq, 0.98, 0.55 - sq);
      if (!I.flumped) { I.flumped = true; X.sfx.splat(); X.shake = 0.15; for (let i = 0; i < 8; i++) X.puff(V(X.rnd(-0.9, 0.3), 0.06, -1.62 + X.rnd(-0.25, 0.25)), 0xb8b0a8, 0.04, 0.8, V(X.rnd(-0.5, 0.5), 0.3, X.rnd(-0.2, 0.4))); }
    }
    if (t >= 8) {
      I.state = 'down'; X.world.removeBody(I.stand);
      I.lying = { x0: -1.0, x1: 0.36, z0: -1.87, z1: -1.37, top: 0.28, cy: 0.16, cz: -1.62 };
      const L = I.lying; I.lie = boxBody(L.x1 - L.x0, 0.22, L.z1 - L.z0, V((L.x0 + L.x1) / 2, 0.16, L.cz), null, 'Inflatable Santa');
      I.lie.noSplat = true; I.lie.onPea = (p, pt, n, P) => bounceOff(p, pt, n, P);
      X.secret('deflated', 1000, '🎅 SANTA DEFLATED IN FRONT OF THE FIRE! +£100');
    }
    return;
  }
  // lying face down in front of the fire: a stocking burning on/next to him sets him alight
  I.body.scale.set(1.15 + wb, 0.98, 0.55 - wb * 0.3);
  if (!I.fire && stockingBurning()) { I.fire = 0.001; X.sfx.boom(); X.flash(V(-0.4, 0.3, -1.6), 0xff8a2a, 6, 0.5); X.floatText('🎅🔥', V(-0.4, 0.4, -1.6)); }
  if (I.fire > 0 && I.fire < 30) {
    I.fire += dt; const k = I.fire < 1 ? I.fire : I.fire < 24 ? 1 : (30 - I.fire) / 6;
    for (const mt of I.mats) mt.color.lerp(new X.THREE.Color(0x1a1210), dt * 0.15);
    if (I.fire > 4) I.body.scale.z = Math.max(0.28, 0.55 - (I.fire - 4) * 0.012);   // melting flat
    I.acc += dt * 30 * k;
    while (I.acc > 1) { I.acc--; const at = V(X.rnd(I.lying.x0 + 0.05, I.lying.x1), I.lying.top - 0.06, I.lying.cz + X.rnd(-0.14, 0.14)); flame(at, 1.2, 0.5); if (Math.random() < 0.25) smoke(at.clone().add(V(0, 0.2, 0)), 1); }
    if (Math.random() < dt * 3) X.sfx.crackle();
    if (I.fire > 3 && !I.scorched) { I.scorched = true; for (let i = 0; i < 3; i++) scorch(V(-0.9 + i * 0.45, 0.041, -1.62), V(0, 1, 0), 0.45); }
  }
}
// his fall, as key poses for the group (it pivots at his feet)
function santaKeys() {
  return once('santaKeys', () => {
    const { THREE } = X, q = (ax, a) => new THREE.Quaternion().setFromAxisAngle(ax, a), Y = V(0, 1, 0), Z = V(0, 0, 1);
    const q0 = q(Y, 0.35), q1 = q(Z, -0.17).multiply(q(Y, 0.35)), q2 = q(Z, -0.34).multiply(q(Y, 0.35 + 2.6));
    // face down, head towards the fire's far side: his up (y) → +x, his front (z) → down
    const q3 = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, -1), V(1, 0, 0), V(0, -1, 0)));
    return { q0, q1, q2, q3, p0: V(INF.x, 0, INF.z), p2: V(-1.03, 0, -1.74), p3: V(-1.0, 0.16, -1.62) };
  });
}
const santaBurning = () => S.inf && S.inf.fire > 0 && S.inf.fire < 30;

// ---------- 🛷 the giant neon of Santa on his sleigh (over the sofa): shoot it out a bit at a time ----------
const NEON = { xl: 0.5, y0: 1.05, pts: 50, all: 1000 };
function buildNeon() {
  const { THREE } = X, z = B.z1 - 0.03;
  const W = (u, v) => V(NEON.xl - u, NEON.y0 + v, z);
  const circ = (cu, cv, r, ry = r, n = 18) => { const o = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; o.push([cu + Math.cos(a) * r, cv + Math.sin(a) * ry]); } return o; };
  const star = (cu, cv, s) => { const o = [], q = s * 0.28; for (const [a, b] of [[0, s], [q, q], [s, 0], [q, -q], [0, -s], [-q, -q], [-s, 0], [-q, q], [0, s]]) o.push([cu + a, cv + b]); return o; };
  const C = { red: 0xff2a3c, white: 0xf2f8ff, gold: 0xffa818, pink: 0xffa890, green: 0x3aff6a, amber: 0xff6a12, yellow: 0xffe02a };
  const deer = (du, dv, nose) => {
    const o = (pts) => pts.map(([u, v]) => [u + du, v + dv]);
    const L = [
      { c: C.amber, pts: o(circ(0.6, 0.44, 0.17, 0.065)), round: true },
      { c: C.amber, pts: o([[0.74, 0.48], [0.8, 0.6], [0.88, 0.63], [0.91, 0.58]]) },
      { c: C.gold, pts: o([[0.73, 0.79], [0.78, 0.74], [0.8, 0.64], [0.84, 0.73], [0.89, 0.76]]) },
      { c: C.amber, pts: o([[0.7, 0.4], [0.79, 0.32], [0.84, 0.25]]) },
      { c: C.amber, pts: o([[0.49, 0.4], [0.41, 0.32], [0.37, 0.26]]) },
    ];
    if (nose) L.push({ c: C.red, pts: o(circ(0.93, 0.585, 0.024)), round: true });
    return L;
  };
  const list = [
    { c: C.red, pts: [[1.1, 0.36], [1.06, 0.44], [1.1, 0.52], [1.17, 0.5], [1.2, 0.41], [1.3, 0.4]] },
    { c: C.red, pts: [[1.1, 0.36], [1.18, 0.2], [1.75, 0.2], [1.9, 0.3]] },
    { c: C.red, pts: [[1.9, 0.3], [1.97, 0.56], [1.85, 0.58], [1.77, 0.42], [1.3, 0.4]] },
    { c: C.gold, pts: [[1.0, 0.16], [0.98, 0.1], [1.03, 0.06], [1.98, 0.06], [2.05, 0.11]] },
    { c: C.gold, pts: [[1.3, 0.06], [1.3, 0.2]] }, { c: C.gold, pts: [[1.7, 0.06], [1.7, 0.2]] },
    { c: C.red, pts: circ(1.55, 0.55, 0.12), round: true },
    { c: C.pink, pts: circ(1.55, 0.76, 0.065), round: true },
    { c: C.white, pts: [[1.485, 0.75], [1.5, 0.685], [1.55, 0.655], [1.6, 0.685], [1.615, 0.75]] },
    { c: C.red, pts: [[1.49, 0.82], [1.53, 0.94], [1.63, 0.96], [1.61, 0.82]] },
    { c: C.white, pts: circ(1.67, 0.955, 0.026), round: true },
    { c: C.red, pts: [[1.45, 0.6], [1.38, 0.54], [1.31, 0.52]] },
    { c: C.green, pts: circ(1.83, 0.67, 0.1, 0.09), round: true },
    { c: C.white, pts: [[1.31, 0.52], [1.0, 0.5], [0.79, 0.52], [0.34, 0.58]] },
    ...deer(0, 0, false), ...deer(-0.45, 0.06, true),
    { c: C.yellow, pts: star(0.2, 0.92, 0.05), round: true }, { c: C.yellow, pts: star(1.05, 0.88, 0.04), round: true }, { c: C.yellow, pts: star(2.0, 0.9, 0.05), round: true },
  ];
  const N = S.neon = { pieces: [], left: list.length };
  N.light = new THREE.PointLight(0xff6a7a, 0.8, 3.2, 1.5); N.light.position.set(NEON.xl - 1.05, NEON.y0 + 0.5, z - 0.35); X.scene.add(N.light);
  for (const pc of list) {
    const pts = pc.pts.map(([u, v]) => W(u, v)), path = new THREE.CurvePath();
    for (let i = 0; i < pts.length - 1; i++) path.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
    const segs = Math.max(8, pts.length * 4);
    const core = new THREE.Mesh(new THREE.TubeGeometry(path, segs, 0.009, 6, false), new THREE.MeshBasicMaterial({ color: pc.c }));
    const glow = new THREE.Mesh(new THREE.TubeGeometry(path, segs, 0.024, 6, false), new THREE.MeshBasicMaterial({ color: pc.c, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false }));
    X.scene.add(core, glow);
    const P = { core, glow, c: pc.c, out: false, bodies: [] };
    const hit = (p, pt) => { neonOut(P, pt); return true; };
    const add = (b) => { b.onPea = hit; P.bodies.push(b); };
    if (pc.round) {   // round bits: one box round the lot
      const us = pc.pts.map(q => q[0]), vs = pc.pts.map(q => q[1]), u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs);
      add(boxBody(u1 - u0 + 0.03, v1 - v0 + 0.03, 0.05, W((u0 + u1) / 2, (v0 + v1) / 2), null, 'Neon sign'));
    } else for (let i = 0; i < pts.length - 1; i++) {   // lines: a thin box along each stretch
      const a = pts[i], b = pts[i + 1], d = b.clone().sub(a), q = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.atan2(d.y, d.x));
      add(boxBody(d.length() + 0.02, 0.045, 0.05, a.clone().add(b).multiplyScalar(0.5), q, 'Neon sign'));
    }
    N.pieces.push(P);
  }
}
function neonOut(P, pt) {
  const N = S.neon; if (P.out) return;
  P.out = true; P.flick = 0.45; N.left--;
  for (const b of P.bodies) if (b.world) X.world.removeBody(b);   // a dead piece lets peas through to whatever's behind it
  for (let i = 0; i < 10; i++) X.spark(pt, P.c); X.sfx.pop(); X.tone(1200, 0.12, { type: 'square', vol: 0.05, to: 300 });
  X.award(NEON.pts, pt);
  N.light.intensity = 0.8 * N.left / N.pieces.length;
  if (!N.left) X.secret('neon', NEON.all, "🛷 SANTA'S SLEIGH SHOT OUT! +£100");
}
function updateNeon(dt) {
  const N = S.neon; if (!N) return;
  for (const P of N.pieces) {
    if (!P.out || P.flick === undefined) continue;
    P.flick -= dt; const on = P.flick > 0 && Math.random() < 0.5;   // flickers, then dies
    P.glow.visible = on; P.core.material.color.setHex(on ? P.c : 0x4a4448);
    if (P.flick <= 0) { P.flick = undefined; P.glow.visible = false; P.core.material.color.setHex(0x4a4448); }
  }
}

// smashed china/glass: shards flying out from a point
function smashAt(pos, cols, n = 14, size = 0.03, up = 1.2) {
  for (let i = 0; i < n; i++) {
    const d = X.addDebris(X.geoShard, X.dmat(cols[i % cols.length]), pos.clone().add(V(X.rnd(-0.03, 0.03), X.rnd(-0.03, 0.03), X.rnd(-0.03, 0.03))), X.rnd(size * 0.5, size), V(X.rnd(-1.2, 1.4), X.rnd(0.2, up), X.rnd(-1.2, 1.2)));
    if (d) d.out = false;
  }
}

// ---------- 📅 the advent calendar (on the wall left of the fire): 24 doors, numbered in a random order ----------
// Shoot a door and it swings open (a chocolate behind each). Open all 24 in order, 1 to 24, for the big prize; one
// out of order and that chance is gone for this game.
const ADV = { x: -1.72, y: 1.76, z: B.z0 + 0.012, w: 0.74, h: 0.64, dw: 0.095, dh: 0.112, pts: 50, prize: 5000 };
function buildAdvent() {
  const { THREE, std, addMesh } = X;
  const face = X.canvasTex(512, 448, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#16224a'); sky.addColorStop(1, '#3a4a8a'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff'; for (let i = 0; i < 70; i++) { g.globalAlpha = Math.random() * 0.8 + 0.2; g.fillRect(Math.random() * w, Math.random() * h * 0.7, 2, 2); } g.globalAlpha = 1;
    g.fillStyle = '#f4f6fb'; g.beginPath(); g.moveTo(0, h * 0.82); g.quadraticCurveTo(w * 0.3, h * 0.72, w * 0.6, h * 0.8); g.quadraticCurveTo(w * 0.85, h * 0.86, w, h * 0.76); g.lineTo(w, h); g.lineTo(0, h); g.fill();
    for (const [x, s] of [[60, 1], [440, 1.2], [300, 0.8]]) { g.fillStyle = '#1f4a32'; g.beginPath(); g.moveTo(x, h * 0.55 - 60 * s); g.lineTo(x + 34 * s, h * 0.8); g.lineTo(x - 34 * s, h * 0.8); g.fill(); }
    g.strokeStyle = '#c0202a'; g.lineWidth = 22; g.strokeRect(11, 11, w - 22, h - 22);
    g.strokeStyle = '#e8c04a'; g.lineWidth = 4; g.strokeRect(24, 24, w - 48, h - 48);
    g.fillStyle = '#ffd24a'; g.font = '900 46px Fredoka, system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('ADVENT', w / 2, 72);
  });
  addMesh(new THREE.BoxGeometry(ADV.w, ADV.h, 0.02), std(0xffffff, { map: face, roughness: 0.7 }), ADV.x, ADV.y, ADV.z, { cast: false });
  const nums = Array.from({ length: 24 }, (_, i) => i + 1);
  for (let i = nums.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [nums[i], nums[j]] = [nums[j], nums[i]]; }
  const cols = ['#c0202a', '#1f6a3a', '#c8962a', '#2a4a9a'], A = S.adv = { doors: [], next: 1, broken: false, opened: 0 };
  const gx = (ADV.w - 0.08 - 6 * ADV.dw) / 5, gy = (ADV.h - 0.15 - 4 * ADV.dh) / 3, recess = std(0x2a1a10, { roughness: 1 }), choc = std(0xd8a84a, { metalness: 0.7, roughness: 0.3 });
  nums.forEach((n, k) => {
    const c = k % 6, r = (k / 6) | 0;
    const cx = ADV.x - ADV.w / 2 + 0.04 + ADV.dw / 2 + c * (ADV.dw + gx), cy = ADV.y + ADV.h / 2 - 0.11 - ADV.dh / 2 - r * (ADV.dh + gy);
    const tex = X.canvasTex(64, 76, (g, w, h) => {
      g.fillStyle = cols[(n + r) % 4]; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 3; g.setLineDash([5, 4]); g.strokeRect(4, 4, w - 8, h - 8);
      g.fillStyle = '#fff'; g.font = '900 34px Fredoka, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), w / 2, h / 2 + 2);
    });
    addMesh(new THREE.PlaneGeometry(ADV.dw, ADV.dh), recess, cx, cy, ADV.z + 0.0105, { cast: false });
    addMesh(new THREE.CylinderGeometry(0.03, 0.03, 0.008, 14), choc, cx, cy, ADV.z + 0.014, { rx: Math.PI / 2, cast: false });
    const hinge = new THREE.Group(); hinge.position.set(cx - ADV.dw / 2, cy, ADV.z + 0.014); X.scene.add(hinge);
    const door = new THREE.Mesh(new THREE.BoxGeometry(ADV.dw, ADV.dh, 0.004), [recess, recess, recess, recess, std(0xffffff, { map: tex, roughness: 0.6 }), std(0xe8dcc0)]);
    door.position.x = ADV.dw / 2; hinge.add(door);
    const D = { n, hinge, open: false, a: 0 };
    D.b = boxBody(ADV.dw, ADV.dh, 0.03, V(cx, cy, ADV.z + 0.02), null, 'Advent door');
    D.b.onPea = (p, pt) => { openAdvent(D, pt); return true; };
    A.doors.push(D);
  });
}
function openAdvent(D, pt) {
  const A = S.adv; if (D.open) return;
  D.open = true; A.opened++; X.world.removeBody(D.b); X.sfx.tick(); X.tone(660 + D.n * 20, 0.12, { vol: 0.06 });
  X.award(ADV.pts, pt, '+' + X.money(ADV.pts));
  if (!A.broken && D.n === A.next) {
    A.next++; X.floatText('📅 ' + D.n + ' ✓', V(pt.x, pt.y + 0.08, pt.z + 0.1), 'gold');
    if (A.next > 24) X.secret('advent', ADV.prize, '📅 ADVENT CALENDAR, 1 TO 24 IN ORDER! +£500');
  } else A.broken = true;
}
function updateAdvent(dt) {
  const A = S.adv; if (!A) return;
  for (const D of A.doors) if (D.open && D.a > -2.0) { D.a = Math.max(-2.0, D.a - dt * 9); D.hinge.rotation.y = D.a; }
}

// ---------- 🍽️ the family heirlooms on the dresser: plates on the rack, a stack of plates, china ornaments ----------
// Frozen peas smash the plates; 3 frozen peas on the stack knock it off and the lot smash on the floor; any pea
// smashes an ornament. Every last one gone: FAMILY HEIRLOOMS DESTROYED.
function rackPlate(x0, y, z) {
  const { THREE, std } = X, g = new THREE.Group(); g.position.set(x0 + 0.04, y + 0.11, z); X.scene.add(g);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.012, 24), std(0xf4f4fa, { roughness: 0.25 })); plate.rotation.z = Math.PI / 2 - 0.15; g.add(plate);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.006, 6, 24), std(0x2a5ab0)); rim.position.x = 0.007; rim.rotation.set(0.15, Math.PI / 2, 0); g.add(rim);
  const mid = new THREE.Mesh(new THREE.CircleGeometry(0.045, 16), std(0x2a5ab0)); mid.position.x = 0.0075; mid.rotation.set(0, Math.PI / 2, 0.15); g.add(mid);
  const H = (S.heir ||= { plates: [], orn: [], stack: null });
  const P = { g, wob: 0, gone: false };
  P.b = boxBody(0.05, 0.22, 0.22, V(x0 + 0.045, y + 0.11, z), null, 'Plate');
  P.b.onPea = (p, pt) => {
    if (P.gone) return true;
    if (p.kind !== 'f') { P.wob = 1; X.sfx.tink('n'); return true; }   // ordinary peas just rattle it
    P.gone = true; X.world.removeBody(P.b); X.scene.remove(g); X.sfx.shatter();
    smashAt(g.position.clone().add(V(0.05, 0, 0)), [0xf4f4fa, 0xf4f4fa, 0x2a5ab0], 16, 0.035);
    X.award(200, pt, '🍽️ +£20'); heirloomsCheck(); return true;
  };
  H.plates.push(P);
}
function buildHeirlooms(x0, z0, z1, top) {
  const { THREE, std } = X, H = (S.heir ||= { plates: [], orn: [], stack: null });
  // the stack of plates at the end of the dresser top
  const sx = -2.27, sz = 1.13, sg = new THREE.Group(); sg.position.set(sx, top, sz); X.scene.add(sg);
  const china = std(0xf4f4fa, { roughness: 0.25 }), blue = std(0x2a5ab0);
  for (let i = 0; i < 8; i++) {
    const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.085, 0.012, 24), china); pl.position.set(X.rnd(-0.006, 0.006), 0.007 + i * 0.014, X.rnd(-0.006, 0.006)); pl.castShadow = true; sg.add(pl);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.004, 5, 24), blue); rim.rotation.x = Math.PI / 2; rim.position.copy(pl.position).add(V(0, 0.006, 0)); sg.add(rim);
  }
  const St = H.stack = { g: sg, hits: 0, wob: 0, t: -1, gone: false };
  St.b = boxBody(0.22, 0.12, 0.22, V(sx, top + 0.06, sz), null, 'Stack of plates');
  St.b.onPea = (p, pt) => {
    if (St.t >= 0) return true;
    St.wob = 1; X.sfx.tink(p.kind);
    if (p.kind === 'f' && ++St.hits >= 3) { St.t = 0; X.world.removeBody(St.b); X.sfx.swing(); }
    else if (p.kind === 'f') { sg.position.x += 0.03; X.sfx.clunk(); }   // each frozen pea shoves it nearer the edge
    return true;
  };
  // china ornaments: on the top shelf (in front of the plates) and up on the cornice
  const orn = (kind, x, y, z) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = Math.PI / 2; X.scene.add(g);
    const m = (geo, col, px, py, pz, o = {}) => { const k = new THREE.Mesh(geo, std(col, { roughness: 0.22, metalness: o.metal || 0 })); k.position.set(px, py, pz); if (o.s) k.scale.set(...o.s); if (o.r) k.rotation.set(...o.r); k.castShadow = true; g.add(k); return k; };
    let cols, h;
    if (kind === 'dog') {   // a Staffordshire spaniel
      m(new THREE.SphereGeometry(0.045, 14, 10), 0xfaf8f2, 0, 0.05, 0, { s: [1, 1.2, 0.9] }); m(new THREE.SphereGeometry(0.032, 12, 10), 0xfaf8f2, 0, 0.115, 0.012);
      for (const sd of [-1, 1]) m(new THREE.SphereGeometry(0.016, 8, 6), 0xb8742a, sd * 0.03, 0.105, 0.005, { s: [0.6, 1.6, 0.8] });
      m(new THREE.TorusGeometry(0.03, 0.004, 5, 16), 0xd8a84a, 0, 0.085, 0, { r: [Math.PI / 2 - 0.3, 0, 0], metal: 0.7 }); cols = [0xfaf8f2, 0xb8742a]; h = 0.15;
    } else if (kind === 'vase' || kind === 'vase2') {
      const c = kind === 'vase' ? 0x2a5ab0 : 0x1f6a4a;
      m(new THREE.CylinderGeometry(0.03, 0.045, 0.12, 16), c, 0, 0.06, 0); m(new THREE.SphereGeometry(0.05, 16, 10), c, 0, 0.12, 0, { s: [1, 0.7, 1] });
      m(new THREE.CylinderGeometry(0.022, 0.028, 0.07, 14), c, 0, 0.18, 0); m(new THREE.TorusGeometry(0.05, 0.005, 5, 18), 0xfaf8f2, 0, 0.12, 0, { r: [Math.PI / 2, 0, 0] });
      m(new THREE.TorusGeometry(0.023, 0.004, 5, 14), 0xd8a84a, 0, 0.215, 0, { r: [Math.PI / 2, 0, 0], metal: 0.7 }); cols = [c, 0xfaf8f2]; h = 0.22;
    } else if (kind === 'teapot') {
      m(new THREE.SphereGeometry(0.06, 16, 12), 0xfaf8f2, 0, 0.055, 0, { s: [1, 0.85, 1] }); m(new THREE.SphereGeometry(0.018, 10, 8), 0xd8a84a, 0, 0.11, 0, { metal: 0.7 });
      m(new THREE.CylinderGeometry(0.008, 0.016, 0.07, 8), 0xfaf8f2, 0.075, 0.07, 0, { r: [0, 0, -0.9] }); m(new THREE.TorusGeometry(0.03, 0.007, 6, 14), 0xfaf8f2, -0.065, 0.06, 0);
      m(new THREE.TorusGeometry(0.058, 0.004, 5, 20), 0xc0202a, 0, 0.055, 0, { r: [Math.PI / 2, 0, 0] }); cols = [0xfaf8f2, 0xc0202a]; h = 0.13;
    } else {   // a china shepherdess
      m(new THREE.ConeGeometry(0.045, 0.11, 16), 0xf0a8c0, 0, 0.055, 0); m(new THREE.CylinderGeometry(0.014, 0.02, 0.04, 10), 0xfaf8f2, 0, 0.12, 0);
      m(new THREE.SphereGeometry(0.018, 10, 8), 0xf4d8c4, 0, 0.155, 0); m(new THREE.CylinderGeometry(0.03, 0.03, 0.004, 14), 0xf8e08a, 0, 0.172, 0);
      m(new THREE.CylinderGeometry(0.002, 0.002, 0.15, 5), 0xd8a84a, 0.035, 0.09, 0, { metal: 0.7 }); cols = [0xf0a8c0, 0xfaf8f2]; h = 0.18;
    }
    const O = { g, gone: false, cols };
    O.b = boxBody(0.1, h, 0.1, V(x, y + h / 2, z), null, 'China ornament');
    O.b.onPea = (p, pt) => { smashOrnament(O, pt); return true; };
    H.orn.push(O);
  };
  orn('dog', -2.45, 1.7, 0.13); orn('shepherdess', -2.45, 1.7, 0.86);
  orn('vase', -2.35, top + 1.28, -0.05); orn('teapot', -2.34, top + 1.28, 0.5); orn('vase2', -2.35, top + 1.28, 1.05);   // near the front: the cornice lip hides anything further back
}
function smashOrnament(O, pt) {
  if (O.gone) return;
  O.gone = true; X.world.removeBody(O.b); X.scene.remove(O.g); X.sfx.shatter();
  smashAt(O.g.position.clone().add(V(0.02, 0.06, 0)), O.cols, 14, 0.028);
  X.award(300, pt || O.g.position, '🏺 +£30'); heirloomsCheck();
}
function updateHeirlooms(dt) {
  const H = S.heir; if (!H) return;
  for (const P of H.plates) if (P.wob > 0 && !P.gone) { P.wob = Math.max(0, P.wob - dt * 3); P.g.rotation.x = Math.sin(P.wob * 40) * P.wob * 0.08; }
  const St = H.stack;
  if (St && !St.gone) {
    if (St.t < 0) { if (St.wob > 0) { St.wob = Math.max(0, St.wob - dt * 3); St.g.rotation.z = Math.sin(St.wob * 35) * St.wob * 0.05; } }
    else {   // off the edge: tips and drops to the floor
      St.t += dt; const u = Math.min(1, St.t / 0.55);
      St.g.position.set(-2.27 + 0.06 + 0.32 * u, 0.85 * (1 - u * u), 1.13 + 0.05 * u); St.g.rotation.z = -1.5 * u;
      if (u >= 1) {
        St.gone = true; X.scene.remove(St.g); X.sfx.shatter(); setTimeout(() => X.sfx.shatter(), 90); X.sfx.crash(1); X.shake = 0.12;
        smashAt(V(-1.9, 0.05, 1.18), [0xf4f4fa, 0xf4f4fa, 0x2a5ab0], 40, 0.04, 1.6);
        X.award(1500, V(-1.9, 0.1, 1.18), '🍽️ +£150'); heirloomsCheck();
      }
    }
  }
}
function heirloomsCheck() {
  const H = S.heir; if (!H || H.done) return;
  if (H.plates.every(P => P.gone) && H.stack.gone && H.orn.every(O => O.gone)) {
    H.done = true; X.secret('heirlooms', 3000, '🍽️ FAMILY HEIRLOOMS DESTROYED! +£300');
    bigFlash('FAMILY HEIRLOOMS\nDESTROYED'); X.sfx.boom();
  }
}

// ---------- 🍾 the drinks cabinet (behind the dresser's left-hand door) ----------
// Every bottle shot spills, and the trail of booze creeps one step further across the floor towards the fire. Once
// it reaches the hearth, anything that makes the fire roar (a stocking in it, Santa or the tinsel burning) lights the
// trail: the flame runs back along it into the cupboard, and the whole drinks cabinet goes up.
const BOOZE = [[-2.1, 0.12], [-1.96, -0.35], [-1.84, -0.85], [-1.4, -1.15], [-1.1, -1.42], [-0.86, -1.58], [-0.5, -1.62]];
function buildDrinks(x0, x1, z0) {
  const { THREE, std } = X;
  const kinds = [
    { c: 0x1f4a2a, liq: 0x6a1a2a, h: 0.28, r: 0.032, name: 'wine' }, { c: 0xc87a2a, liq: 0xc87a2a, h: 0.22, r: 0.04, sq: true, name: 'whisky' },
    { c: 0x9ad8e8, liq: 0xe8f4f8, h: 0.26, r: 0.034, name: 'gin' }, { c: 0xe8eef2, liq: 0xf4f8fa, h: 0.27, r: 0.03, name: 'vodka' },
    { c: 0x4a0a1a, liq: 0x6a0a1a, h: 0.24, r: 0.035, name: 'port' }, { c: 0x6a3a14, liq: 0x8a4a1a, h: 0.23, r: 0.036, name: 'rum' },
    { c: 0xb8862a, liq: 0xc89a3a, h: 0.25, r: 0.033, name: 'sherry' }, { c: 0x2a6a3a, liq: 0xe0d070, h: 0.29, r: 0.03, name: 'champagne' },
    { c: 0xd8b050, liq: 0xe0b050, h: 0.21, r: 0.04, sq: true, name: 'brandy' }, { c: 0x5a1a4a, liq: 0x8a2a6a, h: 0.24, r: 0.033, name: 'liqueur' },
  ];
  const glow = new THREE.PointLight(0xffd890, 0.9, 0.9, 1.5); glow.position.set(x1 - 0.12, 0.72, z0 + 0.37); X.scene.add(glow);   // a little cabinet light
  const L = S.drinks = { bottles: [], n: 0, len: 0, want: 0, laid: 0, total: 0, full: false, lit: -1 };
  for (let i = 1; i < BOOZE.length; i++) L.total += Math.hypot(BOOZE[i][0] - BOOZE[i - 1][0], BOOZE[i][1] - BOOZE[i - 1][1]);
  kinds.forEach((k, i) => {
    const back = i % 2 === 0, x = back ? x0 + 0.13 : x0 + 0.3, z = z0 + 0.07 + Math.floor(i / 2) * 0.14 + (back ? 0 : 0.07), y = 0.06;
    const g = new THREE.Group(); g.position.set(x, y, z); X.scene.add(g);
    const glass = std(k.c, { roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.85 });
    const body = new THREE.Mesh(k.sq ? new THREE.BoxGeometry(k.r * 1.8, k.h * 0.62, k.r * 1.8) : new THREE.CylinderGeometry(k.r, k.r, k.h * 0.62, 14), glass); body.position.y = k.h * 0.31; g.add(body);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(k.r * 0.35, k.r * (k.sq ? 0.5 : 0.9), k.h * 0.34, 10), glass); neck.position.y = k.h * 0.79; g.add(neck);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(k.r * 0.4, k.r * 0.4, 0.025, 10), std(k.name === 'champagne' ? 0xd8a84a : 0x1a1a1a, { metalness: 0.5, roughness: 0.4 })); cap.position.y = k.h - 0.005; g.add(cap);
    const label = new THREE.Mesh(k.sq ? new THREE.BoxGeometry(k.r * 1.84, k.h * 0.25, k.r * 1.84) : new THREE.CylinderGeometry(k.r * 1.02, k.r * 1.02, k.h * 0.25, 14), std([0xf4ecd8, 0xfaf8f2, 0xe8c04a, 0xc0202a][i % 4], { roughness: 0.6 })); label.position.y = k.h * 0.3; g.add(label);
    const Bt = { g, k, gone: false };
    Bt.b = boxBody(k.r * 2.2, k.h, k.r * 2.2, V(x, y + k.h / 2, z), null, 'Bottle');
    Bt.b.onPea = (p, pt) => { smashBottle(Bt, pt); return true; };
    L.bottles.push(Bt);
  });
}
function smashBottle(Bt, pt) {
  const L = S.drinks; if (Bt.gone) return;
  Bt.gone = true; X.world.removeBody(Bt.b); X.scene.remove(Bt.g); X.sfx.shatter(); X.sfx.splat();
  const at = Bt.g.position.clone().add(V(0, Bt.k.h * 0.4, 0));
  smashAt(at, [Bt.k.c, Bt.k.c, 0xe8f4f8], 12, 0.025, 0.8);
  for (let i = 0; i < 8; i++) X.puff(at, Bt.k.liq, X.rnd(0.015, 0.03), 0.6, V(X.rnd(-0.6, 0.9), X.rnd(0.2, 1), X.rnd(-0.6, 0.6)), { grow: 1 });
  if (pt) X.award(200, pt, '🍾 +£20');
  L.n++; L.want = L.total * L.n / L.bottles.length;   // the trail creeps one step further towards the fire
  L.col = Bt.k.liq;
}
function boozeAt(d) {   // a point d metres along the trail
  for (let i = 1; i < BOOZE.length; i++) {
    const a = BOOZE[i - 1], b = BOOZE[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d <= l || i === BOOZE.length - 1) { const u = Math.min(1, d / l); return V(a[0] + (b[0] - a[0]) * u, 0, a[1] + (b[1] - a[1]) * u); }
    d -= l;
  }
}
function updateDrinks(dt) {
  const L = S.drinks; if (!L) return;
  if (L.len < L.want) {   // the spill spreading
    L.len = Math.min(L.want, L.len + dt * 0.45);
    while (L.laid < L.len) { const p = boozeAt(L.laid); X.puddle(p.x + X.rnd(-0.02, 0.02), p.z + X.rnd(-0.02, 0.02), 0xb8862a, X.rnd(0.06, 0.09), 0.55, 0.3); L.laid += 0.09; }
    if (L.len >= L.total - 1e-3) L.full = true;
  }
  // the Santa → stocking → tinsel chain has set the tree going (and it's still burning): the booze goes up too
  const chain = S.tin && S.tin.viaSanta && S.tree && S.tree.fire >= 0 && S.tree.burnT < 26;
  if (L.full && L.lit < 0 && chain) { L.lit = 0; X.sfx.boom(); X.flash(V(-0.5, 0.2, -1.62), 0x6ab0ff, 6, 0.4); }
  if (L.lit >= 0 && !L.blown) {   // a blue-orange flame racing back along the trail into the cupboard
    L.lit += dt; const d = Math.max(0, L.total - L.lit * 1.1), p = boozeAt(d);
    for (let i = 0; i < 3; i++) flame(p.clone().add(V(X.rnd(-0.05, 0.05), 0.02, X.rnd(-0.05, 0.05))), 0.9, 0.35);
    if ((L.sc = (L.sc || 0) + dt) > 0.25) { L.sc = 0; scorch(V(p.x, 0.002, p.z), V(0, 1, 0), 0.22); }
    if (Math.random() < dt * 5) X.sfx.crackle();
    if (d <= 0) blowCabinet();
  }
  if (L.partIn > 0 && (L.partIn -= dt) <= 0 && S.part && S.part.take) S.part.take(null, V(-2.3, 0.5, 0.6));
  if (L.blown && L.burnT < 14) {   // it burns on in the wreck for a while
    L.burnT += dt;
    if (Math.random() < dt * 25) { const at = V(X.rnd(-2.5, -2.15), X.rnd(0.08, 0.6), X.rnd(-0.2, 0.45)); flame(at, 1.3, 0.5); if (Math.random() < 0.3) smoke(at.clone().add(V(0, 0.3, 0)), 1.2); }
  }
}
function blowCabinet() {
  const L = S.drinks; L.blown = true; L.burnT = 0;
  const at = V(-2.3, 0.4, 0.12);
  X.explode(at, { radius: 1.3, power: 3.5, flash: 90, white: 0.75, fire: 50, smoke: 35, sparks: 60 });
  X.sfx.boom(); setTimeout(() => X.sfx.boom(), 120); X.shake = 1.0;
  for (const Bt of L.bottles) if (!Bt.gone) smashBottle(Bt, null);
  for (const D of S.cupDoors || []) D.openDoor();
  if (S.part && S.part.reveal) S.part.reveal();
  L.partIn = 0.9;   // the gun part's blown out of the cupboard to you a moment later
  const H = S.heir;   // the blast takes the china with it
  if (H) {
    for (const P of H.plates) if (!P.gone) { P.gone = true; X.world.removeBody(P.b); X.scene.remove(P.g); smashAt(P.g.position.clone(), [0xf4f4fa, 0x2a5ab0], 8, 0.035, 2); }
    for (const O of H.orn) if (!O.gone) { O.gone = true; X.world.removeBody(O.b); X.scene.remove(O.g); smashAt(O.g.position.clone(), O.cols, 8, 0.028, 2); }
    if (H.stack && H.stack.t < 0) { H.stack.t = 0; X.world.removeBody(H.stack.b); }
    X.sfx.shatter(); heirloomsCheck();
  }
  for (let i = 0; i < 40; i++) X.addDebris(X.geoShard, X.dmat(i % 2 ? 0x6a4220 : 0x8a5a2a), at.clone().add(V(X.rnd(0, 0.15), X.rnd(-0.2, 0.3), X.rnd(-0.3, 0.3))), X.rnd(0.03, 0.07), V(X.rnd(0.5, 3.5), X.rnd(0.5, 3), X.rnd(-2, 2)));
  scorch(V(-2.11, 0.45, 0.12), V(1, 0, 0), 1.1); scorch(V(-1.8, 0.002, 0.1), V(0, 1, 0), 1.0);
  X.secret('booze', 3000, '🍾💥 THE DRINKS CABINET BLEW UP! +£300');
}

// ---------- ❄️ the bonus game: the snowflake shoot (unlocked by knocking the snowman's head off) ----------
// As soon as the head's off the guns go out onto the garden table (the round's clock stops till you're back). Big snowflakes drift down; the aim only turns 45° either
// way, endless peas. Hard on purpose: each flake is worth a lot.
//   1 player:  1 minute, as many flakes as you can.
//   2 players: the shoot-off. 10 flakes, one at a time somewhere random: whoever hits it first gets it.
const FLAKE = { gx: 3.55, gz: -0.9, pts: 1000, r: 0.085, hit: 0.1, n2: 10 };
function flakeGeo() {
  return once('flakeGeo', () => {
    const { THREE } = X, parts = [];
    for (let k = 0; k < 6; k++) {   // six arms, each with two pairs of little branches
      const a = k * Math.PI / 3, arm = new THREE.BoxGeometry(0.012, FLAKE.r, 0.004); arm.translate(0, FLAKE.r / 2, 0); arm.rotateZ(a); parts.push(arm);
      for (const [d, l] of [[0.5, 0.032], [0.75, 0.022]]) for (const sd of [-1, 1]) {
        const b = new THREE.BoxGeometry(0.008, l, 0.004); b.translate(0, l / 2, 0); b.rotateZ(sd * 0.8); b.translate(0, FLAKE.r * d, 0); b.rotateZ(a); parts.push(b);
      }
    }
    parts.push(new THREE.CircleGeometry(0.016, 6));
    return mergeGeos(parts);
  });
}
function mergeGeos(list) {   // a tiny merge (no addons): positions + normals, non-indexed
  const { THREE } = X, pos = [], nor = [];
  for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g;
}
function makeFlake(two) {
  const { THREE } = X, W = S.flakes, F = W.list;
  // somewhere in front of the guns: inside the 90° they can turn, 1.6–4.5 m out, high up
  const a = X.rnd(-0.5, 0.5), d = X.rnd(1.8, 4.5);
  const m = new THREE.Mesh(flakeGeo(), once('flakeMat', () => new THREE.MeshBasicMaterial({ color: 0xf4fbff, side: THREE.DoubleSide })));
  m.position.set(FLAKE.gx + Math.cos(a) * d, X.rnd(2.6, 3.8), FLAKE.gz + Math.sin(a) * d);
  m.scale.setScalar(X.rnd(0.9, 1.15)); X.scene.add(m);
  // it drifts down like a feather: a gentle swing one way, quickest through the middle, a 0.2 s pause at the end of
  // the swing, then back the other way
  const f = { m, v: X.rnd(0.2, 0.28) * (two ? 1.15 : 1), A: X.rnd(0.16, 0.28), T: X.rnd(1.3, 1.8), s: Math.random(), dir: Math.random() < 0.5 ? 1 : -1, hold: 0,
    spin: X.rnd(-1.5, 1.5), lat: V(-Math.sin(a), 0, Math.cos(a)), base: m.position.clone(), t: 0 };
  F.push(f); return f;
}
function removeFlake(f) { X.scene.remove(f.m); S.flakes.list.splice(S.flakes.list.indexOf(f), 1); }
function flakeHit(f, pea) {
  const W = S.flakes, pl = pea.owner, p = f.m.position.clone();
  removeFlake(f);
  for (let i = 0; i < 16; i++) X.puff(p, 0xffffff, 0.02, 0.8, V(X.rnd(-0.9, 0.9), X.rnd(-0.5, 0.9), X.rnd(-0.9, 0.9)), { grow: 1.5 });
  X.sfx.frost?.(); X.sfx.ding();
  X.actor = pl; W.got[pl.idx] = (W.got[pl.idx] || 0) + 1;
  X.award(FLAKE.pts, p, (W.two ? 'P' + (pl.idx + 1) + ' ' : '') + '❄️ +' + X.money(FLAKE.pts));
  if (W.two) { X.banner(`❄️ P${pl.idx + 1} GOT FLAKE ${W.n} OF ${FLAKE.n2}!`, true); W.wait = 1.8; }
  else X.banner(`❄️ SNOWFLAKE! ${W.got[pl.idx]} so far`, true);
}
const flakeBonus = {
  ready: () => !!S.bonusGame,   // (only asked if the round ended before it could start)
  spots: two => (two ? [-0.33, 0.33] : [0]).map(dz => ({ x: FLAKE.gx, y: 0.52, z: FLAKE.gz + dz, yaw: -Math.PI / 2 })),
  clock: two => (two ? 0 : 60),
  yawLim: Math.PI / 4,
  start(X0, o) {
    S.flakes = { two: o.twoP, finish: o.finish, list: [], got: [], n: 0, wait: 2.5, spawn: 0, prev: new Map(), over: 0 };
    X.banner(o.twoP ? '❄️ SNOWFLAKE SHOOT-OFF! 10 flakes' : '❄️ BONUS GAME: SNOWFLAKE SHOOT! 1 minute', true);
    X.sfx.fanfare?.();
    if (!o.twoP) for (let i = 0; i < 4; i++) { const f = makeFlake(false); f.base.y -= i * 0.55; f.m.position.y = f.base.y; }
  },
  update(dt) {
    const W = S.flakes; if (!W) return;
    // the flakes drift down, swaying and turning
    for (const f of [...W.list]) {
      f.t += dt; let fall;
      if (f.hold > 0) { f.hold -= dt; fall = 0.1; }   // the pause at the end of a swing
      else { f.s += dt / f.T; if (f.s >= 1) { f.s = 0; f.dir = -f.dir; f.hold = 0.2; } fall = 0.35 + 1.3 * Math.sin(Math.PI * f.s); }
      f.base.y -= f.v * fall * dt;
      const e = f.s * f.s * (3 - 2 * f.s), tilt = f.dir * Math.sin(Math.PI * f.s) * 0.45;
      f.m.position.copy(f.base).addScaledVector(f.lat, f.A * f.dir * (2 * e - 1));
      f.m.lookAt(FLAKE.gx, 1.0, FLAKE.gz); f.m.rotateZ(f.t * f.spin * 0.3 + tilt); f.m.rotateX(tilt * 0.6);   // tips into each swing
      if (f.base.y < 0.05) { removeFlake(f); if (W.two) { X.banner(`Flake ${W.n} of ${FLAKE.n2} landed: nobody got it`); W.wait = 1.5; } }
    }
    // peas: anything that passed within reach of a flake since last frame
    const seen = new Set();
    for (const p of X.peas) {
      const b = p.body; seen.add(b); const now = V(b.position.x, b.position.y, b.position.z), was = W.prev.get(b) || now;
      W.prev.set(b, now);
      if (p.age > 4) continue;
      const seg = now.clone().sub(was), L2 = seg.lengthSq();
      for (const f of W.list) {
        const c = f.m.position, k = L2 ? Math.max(0, Math.min(1, c.clone().sub(was).dot(seg) / L2)) : 0;
        if (was.clone().addScaledVector(seg, k).distanceTo(c) < FLAKE.hit) { flakeHit(f, p); break; }
      }
    }
    for (const b of [...W.prev.keys()]) if (!seen.has(b)) W.prev.delete(b);
    if (W.two) {   // the shoot-off: one flake at a time, ten of them
      if (W.list.length) return;
      if (W.wait > 0) { W.wait -= dt; return; }
      if (W.n < FLAKE.n2) { W.n++; makeFlake(true); X.sfx.tick?.(); return; }
      if (!W.over) {
        const [a, b] = [W.got[0] || 0, W.got[1] || 0]; W.over = 1;
        X.banner(a === b ? `❄️ SHOOT-OFF DRAWN ${a}–${b}!` : `❄️ P${a > b ? 1 : 2} WINS THE SHOOT-OFF ${Math.max(a, b)}–${Math.min(a, b)}!`, true); X.sfx.fanfare?.();
      }
      if ((W.over += dt) > 3) W.finish();
    } else if ((W.spawn -= dt) <= 0 && W.list.length < 9) { W.spawn = X.rnd(0.9, 1.6); makeFlake(false); }
  },
  hud() { const W = S.flakes; return W.two ? `❄️ Flake ${Math.max(1, W.n)} of ${FLAKE.n2} · P1 ${W.got[0] || 0} · P2 ${W.got[1] || 0}` : `❄️ Snowflakes: ${W.got[0] || 0}`; },
  timer() { return '❄️ ' + Math.max(1, S.flakes.n) + '/' + FLAKE.n2; },
  card() {
    const W = S.flakes; if (!W) return '';
    const m = n => X.money(n * FLAKE.pts);
    return W.two ? `<div class="stat">❄️ Snowflake shoot-off: <span class="p1">P1</span> <b>${W.got[0] || 0}</b> (${m(W.got[0] || 0)}) · <span class="p2">P2</span> <b>${W.got[1] || 0}</b> (${m(W.got[1] || 0)})</div>`
                 : `<div class="stat">❄️ Snowflake shoot: <b>${W.got[0] || 0}</b> flakes = <b>${m(W.got[0] || 0)}</b></div>`;
  },
  stop() { for (const f of [...(S.flakes?.list || [])]) removeFlake(f); },
};

// ---------- 💀 all three fires at once ----------
function ruinedCheck() {
  if (S.ruined) return;
  if (stockingBurning() && tinselBurning() && S.tree && S.tree.burning) {
    S.ruined = true;
    X.secret('ruined', 5000, "💀 YOU'VE RUINED CHRISTMAS! +£500");
    bigFlash("CONGRATULATIONS\nYOU'VE RUINED CHRISTMAS");
    X.sfx.boom(); X.shake = 0.5;
  }
}
function bigFlash(text) {
  {
    const d = document.createElement('div');
    d.textContent = text;
    d.style.cssText = 'position:fixed;left:50%;top:42%;transform:translate(-50%,-50%) scale(.4);z-index:60;pointer-events:none;white-space:pre;text-align:center;' +
      'font:900 clamp(28px,7vw,84px)/1.05 Fredoka,system-ui,sans-serif;color:#ffd24a;-webkit-text-stroke:3px #8a0a14;text-shadow:0 0 24px #ff4a1f,0 6px 0 #5a0a10;opacity:0;transition:transform .5s cubic-bezier(.2,1.6,.4,1),opacity .3s';
    document.body.appendChild(d);
    requestAnimationFrame(() => { d.style.opacity = 1; d.style.transform = 'translate(-50%,-50%) scale(1)'; });
    let n = 0; const blink = setInterval(() => { d.style.color = ++n % 2 ? '#ffffff' : '#ffd24a'; if (n > 9) clearInterval(blink); }, 220);
    setTimeout(() => { d.style.opacity = 0; setTimeout(() => d.remove(), 400); }, 4200);
  }
}

export default {
  noun: 'living room',
  goal: 'off the mantelpiece, dresser, window seat and Santa\'s table',
  bounds: B,
  secrets: {
    tinsel: '✨ Tinsel down, its end in front of the fire', stocking: '🧦 Stocking in the fire', tinselfire: '🔥 Tinsel burnt round the room',
    treefall: '🎄 Tree felled (all three feet shot off)', treefire: '🎄🔥 Christmas tree on fire', ruined: "💀 You've ruined Christmas (all three fires at once)",
    lights: '💡 Every Christmas light shot out', nativity: '⭐ Nativity scene shot up', snowman: "⛄ Snowman's head shot off",
    santa: "🚂 Train derailed into Santa's table", stripped: '🔴 Every bauble and the angel shot off the tree',
    deflated: '🎅 Inflatable Santa deflated in front of the fire', neon: "🛷 Santa's sleigh neon shot out",
    advent: '📅 Advent calendar opened in order, 1 to 24', heirlooms: '🍽️ Family heirlooms destroyed', booze: '🍾 Drinks cabinet blown up',
  },
  sun: { pos: [6, 5, 1], target: [0, 0, 0], intensity: 1.0, color: 0xe6eeff },
  hemi: { sky: 0xfff0dc, ground: 0x7a5a44, intensity: 1.15 },
  background: 0x8a9cc8,
  bonus: flakeBonus,
  tour: { c: [0, -0.4], r: 1.0, h: 1.5, corner: [-2.1, 2.0, 1.85], look: [1.0, 0.7, -1.4] },
  props,

  build(XX) {
    X = XX;
    const { THREE, CANNON, addMesh, staticBody, std, SURF, mats, scene, world } = X;
    for (const k in S) delete S[k];
    window.__room = S; S.X = X;
    const W = B.x1 - B.x0, D = B.z1 - B.z0;

    // ---- shell: floorboards, a red rug, cream walls, ceiling ----
    addMesh(new THREE.PlaneGeometry(W, D), std(0xffffff, { map: tex.boards(X), roughness: 0.7 }), 0, 0, 0, { rx: -Math.PI / 2, cast: false });
    addMesh(new THREE.PlaneGeometry(2.6, 1.9), std(0xffffff, { map: tex.rug(X), roughness: 1 }), 0, 0.002, 0.3, { rx: -Math.PI / 2, cast: false });
    const fb = new CANNON.Body({ mass: 0, material: mats.mStatic, shape: new CANNON.Plane() }); fb.quaternion.setFromEuler(-Math.PI / 2, 0, 0); world.addBody(fb);
    addMesh(new THREE.PlaneGeometry(W, D), std(0xfbf8f2, { roughness: 1 }), 0, H, 0, { rx: Math.PI / 2, cast: false });
    const wall = std(0xffffff, { map: tex.wall(X), roughness: 0.95 });
    addMesh(new THREE.PlaneGeometry(W, H), wall, 0, H / 2, B.z0, { cast: false });
    addMesh(new THREE.PlaneGeometry(W, H), wall, 0, H / 2, B.z1, { ry: Math.PI, cast: false });
    addMesh(new THREE.PlaneGeometry(D, H), wall, B.x0, H / 2, 0, { ry: Math.PI / 2, cast: false });
    // east wall, with the bay opening (z −0.9…0.9, 0.45…2.15 up)
    const ew = (z0, z1, y0, y1) => addMesh(new THREE.PlaneGeometry(z1 - z0, y1 - y0), wall, B.x1, (y0 + y1) / 2, (z0 + z1) / 2, { ry: -Math.PI / 2, cast: false });
    ew(B.z0, -0.9, 0, H); ew(0.9, B.z1, 0, H); ew(-0.9, 0.9, 0, 0.45); ew(-0.9, 0.9, 2.15, H);
    staticBody(W + 1, H, 0.4, 0, H / 2, B.z0 - 0.2, mats.mWall); staticBody(W + 1, H, 0.4, 0, H / 2, B.z1 + 0.2, mats.mWall);
    staticBody(0.4, H, D + 1, B.x0 - 0.2, H / 2, 0, mats.mWall);
    staticBody(0.4, H, B.z1 - 0.9 + 0.5, B.x1 + 0.2, H / 2, (0.9 + B.z1 + 0.5) / 2, mats.mWall); staticBody(0.4, H, -0.9 - B.z0 + 0.5, B.x1 + 0.2, H / 2, (B.z0 - 0.5 - 0.9) / 2, mats.mWall);
    staticBody(W, 0.2, D, 0, H + 0.1, 0, mats.mWall);
    const skirt = std(0xfbfaf6, { roughness: 0.5 });
    addMesh(new THREE.BoxGeometry(W, 0.1, 0.015), skirt, 0, 0.05, B.z1 - 0.008, { cast: false });
    addMesh(new THREE.BoxGeometry(0.015, 0.1, D), skirt, B.x0 + 0.008, 0.05, 0, { cast: false });
    addMesh(new THREE.BoxGeometry(W, 0.03, 0.02), skirt, 0, 2.15, B.z1 - 0.01, { cast: false });   // picture rail

    // ---- north wall: chimney breast, open fire, mantelpiece ----
    {
      const green = std(0x2f5a46, { roughness: 0.9 }), white = std(0xfbfaf6, { roughness: 0.4 }), zb = -1.85;
      // the breast round the fire opening (x −0.36…0.36, 0…0.62 up)
      staticBox(0.39, H, 0.35, -0.555, H / 2, (B.z0 + zb) / 2, green, mats.mWall);
      staticBox(0.39, H, 0.35, 0.555, H / 2, (B.z0 + zb) / 2, green, mats.mWall);
      staticBox(0.72, H - 0.62, 0.35, 0, (H + 0.62) / 2, (B.z0 + zb) / 2, green, mats.mWall);
      addMesh(new THREE.PlaneGeometry(0.72, 0.62), std(0xffffff, { map: tex.bricks(X), roughness: 1 }), 0, 0.31, B.z0 + 0.01, { cast: false });
      for (const sx of [-1, 1]) addMesh(new THREE.PlaneGeometry(0.3, 0.62), std(0xffffff, { map: tex.bricks(X), roughness: 1 }), sx * 0.36, 0.31, (B.z0 + zb) / 2, { ry: -sx * Math.PI / 2, cast: false });
      addMesh(new THREE.PlaneGeometry(0.72, 0.3), std(0x1a1410), 0, 0.62, (B.z0 + zb) / 2, { rx: Math.PI / 2, cast: false });
      staticBody(0.72, 0.02, 0.35, 0, -0.005, (B.z0 + zb) / 2);   // the floor of the fire (peas land in it)
      SURF.push({ x0: -0.36, x1: 0.36, z0: B.z0, z1: zb, y: HEARTH.y });
      // the white surround and the mantel shelf
      for (const sx of [-1, 1]) addMesh(new THREE.BoxGeometry(0.12, 1.12, 0.05), white, sx * 0.43, 0.56, zb + 0.025);
      addMesh(new THREE.BoxGeometry(0.98, 0.16, 0.05), white, 0, 0.7, zb + 0.025);
      staticBox(1.72, 0.05, 0.24, 0, 1.175, zb + 0.09, white);
      SURF.push({ x0: -0.86, x1: 0.86, z0: B.z0, z1: zb + 0.21, y: 1.2 });
      // the hearth
      staticBox(HEARTH.x1 - HEARTH.x0, HEARTH.y, HEARTH.z1 - HEARTH.z0, 0, HEARTH.y / 2, (HEARTH.z0 + HEARTH.z1) / 2, std(0x3a3634, { roughness: 0.6 }));
      SURF.push({ x0: HEARTH.x0, x1: HEARTH.x1, z0: HEARTH.z0, z1: HEARTH.z1, y: HEARTH.y });
      // a greenery garland along the mantel's front with a string of lights in it
      const gl = new THREE.Group(); scene.add(gl);
      const pts = []; for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push(V(-0.84 + u * 1.68, 1.16 - Math.sin(u * Math.PI * 4) ** 2 * 0.05, -1.62)); }
      gl.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.025, 6), std(0x2a6a3a, { roughness: 1 })));
      for (let i = 0; i < 14; i++) { const p = pts[Math.round(i / 13 * 20)]; bulb(gl, p.x, p.y - 0.025, p.z + 0.02, i, 'mantel'); }
      buildFire();
      buildStockings();
      buildInflatable();
      buildAdvent();
      // a snowy painting over the mantel
      addMesh(new THREE.BoxGeometry(0.9, 0.6, 0.03), std(0xd8a84a, { metalness: 0.6, roughness: 0.35 }), 0, 1.75, zb + 0.015);
      addMesh(new THREE.PlaneGeometry(0.8, 0.5), std(0xffffff, { map: tex.garden(X), roughness: 0.8 }), 0, 1.75, zb + 0.032, { cast: false });
    }
    buildTinsel();
    buildTree();

    // ---- west wall: the Welsh dresser, with the nativity on it ----
    {
      const x0 = B.x0, x1 = -2.12, z0 = -0.25, z1 = 1.25, top = 0.85, oak = std(0x8a5a2a, { roughness: 0.6 }), dk = std(0x6a4220, { roughness: 0.7 });
      // the base is a hollow cupboard: sides, a middle divider, a floor and the wall at the back
      for (const z of [z0 + 0.015, 0.5, z1 - 0.015]) staticBox(x1 - x0, top - 0.03, 0.03, (x0 + x1) / 2, (top - 0.03) / 2, z, dk, mats.mWall);
      staticBox(x1 - x0, 0.06, z1 - z0, (x0 + x1) / 2, 0.03, (z0 + z1) / 2, dk);
      addMesh(new THREE.PlaneGeometry(z1 - z0, top), std(0x3a2414, { roughness: 1 }), x0 + 0.005, top / 2, (z0 + z1) / 2, { ry: Math.PI / 2, cast: false });
      staticBox(x1 - x0 + 0.02, 0.03, z1 - z0 + 0.04, (x0 + x1) / 2, top - 0.015, (z0 + z1) / 2, oak);
      SURF.push({ x0, x1: x1 + 0.01, z0: z0 - 0.02, z1: z1 + 0.02, y: top });
      // the rack on top: back boards, two shelves and a cornice (shelves are shallow)
      const sx1 = -2.34;
      staticBox(0.02, 1.25, z1 - z0, x0 + 0.01, top + 0.625, (z0 + z1) / 2, oak, mats.mWall);
      for (const z of [z0 + 0.015, z1 - 0.015]) staticBox(sx1 - x0, 1.25, 0.03, (x0 + sx1) / 2, top + 0.625, z, oak, mats.mWall);
      for (const y of [1.3, 1.7]) { staticBox(sx1 - x0, 0.025, z1 - z0, (x0 + sx1) / 2, y - 0.0125, (z0 + z1) / 2, oak); SURF.push({ x0, x1: sx1, z0, z1, y }); }
      staticBox(sx1 - x0 + 0.06, 0.06, z1 - z0 + 0.06, (x0 + sx1) / 2 + 0.03, top + 1.25, (z0 + z1) / 2, oak);
      // plates on the rack (decoration)
      // plates on the rack: frozen peas smash them (ordinary ones just make them rattle)
      for (const y of [1.3, 1.7]) for (let i = 0; i < 4; i++) { const z = z0 + 0.2 + i * 0.36; if (y === 1.3 && i % 2 === 0) continue; rackPlate(x0, y, z); }
      buildHeirlooms(x0, z0, z1, top);
      // the cupboard doors underneath: 3 frozen peas open either one, and they rattle the same (the gun part's behind one)
      const doorMat = std(0x7a4a22, { roughness: 0.6 });
      const mk = (hz, dz, hidden) => {
        let hits = 0;
        const D = X.makeDoor({ hinge: [x1 + 0.005, 0.42, hz], dir: [0, dz], n: [1, 0], w: 0.7, h: 0.7, t: 0.02, mat: doorMat, label: 'Cupboard door', openAng: 1.6,
          handle: { size: [0.02, 0.06, 0.02], fromEdge: 0.06, y: 0.15, mat: std(0xd8a84a, { metalness: 0.8, roughness: 0.25 }) },
          onHit(Dr, p) { if (Dr.isOpen) return; if (p.kind === 'f' && ++hits >= 3) { Dr.openDoor(); if (hidden) S.part.reveal(); } else Dr.rattle(); } });
        return D;
      };
      S.part = X.hidePart(x0 + 0.22, 0.2, 0.85, Math.PI / 2, 0.22);
      S.cupDoors = [mk(z0 + 0.03, 1, false), mk(z1 - 0.03, -1, true)];
      buildDrinks(x0, x1, z0);
      buildStable(x0 + 0.04, top, 0.5);
    }

    // ---- by the hearth: Santa's table; on the floor: the train ----
    buildSanta();
    buildTrain();

    // ---- east wall: the bay window ----
    buildBay();

    // ---- south wall: sofa, door with a wreath, a standard lamp ----
    {
      const red = std(0x8a1a24, { roughness: 0.9 });
      staticBox(2.0, 0.42, 0.75, -0.6, 0.21, B.z1 - 0.375, red);
      staticBox(2.0, 0.45, 0.2, -0.6, 0.65, B.z1 - 0.1, red, mats.mWall);
      for (const sx of [-1, 1]) staticBox(0.18, 0.6, 0.75, -0.6 + sx * 1.0, 0.3, B.z1 - 0.375, red, mats.mWall);
      for (let i = 0; i < 3; i++) addMesh(new THREE.BoxGeometry(0.6, 0.12, 0.55), std(0x9a2a34, { roughness: 1 }), -1.25 + i * 0.65, 0.48, B.z1 - 0.43, { cast: false });
      const cush = [[0xe8c04a, -1.4], [0x2a6a3a, 0.2]];
      for (const [c, x] of cush) addMesh(new THREE.BoxGeometry(0.32, 0.32, 0.1), std(c, { roughness: 1 }), x, 0.68, B.z1 - 0.24, { rx: -0.25, cast: false });
      // door
      const dx = 1.75;
      addMesh(new THREE.BoxGeometry(0.85, 2.0, 0.04), std(0xfbfaf6, { roughness: 0.4 }), dx, 1.0, B.z1 - 0.02);
      for (const [y, h] of [[1.45, 0.8], [0.5, 0.7]]) for (const xo of [-0.2, 0.2]) addMesh(new THREE.BoxGeometry(0.3, h, 0.01), std(0xf2f0ea), dx + xo, y, B.z1 - 0.045, { cast: false });
      addMesh(new THREE.SphereGeometry(0.03, 10, 8), std(0xd8a84a, { metalness: 0.8, roughness: 0.25 }), dx - 0.33, 1.0, B.z1 - 0.07);
      // the wreath: shoot it and it drops off its nail
      const wr = new THREE.Group(); wr.position.set(dx, 1.55, B.z1 - 0.07); scene.add(wr);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.055, 10, 24), std(0x1f5a2e, { roughness: 1 })); wr.add(ring);
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, b = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), std(0xc0101a)); b.position.set(Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0.05); wr.add(b); }
      const bow = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.03), std(0xc0202a)); bow.position.set(0, -0.19, 0.04); wr.add(bow);
      const wb = boxBody(0.44, 0.44, 0.08, V(dx, 1.55, B.z1 - 0.07), null, 'Wreath');
      wb.onPea = (p, pt) => { if (S.wreathOff) return true; S.wreathOff = true; X.world.removeBody(wb); flyOff(wr, V(X.rnd(-0.2, 0.2), 0.3, -0.6), 0.05); X.sfx.clunk(); X.award(200, pt); return true; };
      buildNeon();
      // standard lamp in the corner
      addMesh(new THREE.CylinderGeometry(0.14, 0.16, 0.03, 20), std(0x2a2420), -2.35, 0.015, 1.95);
      addMesh(new THREE.CylinderGeometry(0.012, 0.012, 1.5, 8), std(0xd8a84a, { metalness: 0.7 }), -2.35, 0.75, 1.95);
      addMesh(new THREE.CylinderGeometry(0.14, 0.22, 0.25, 20, 1, true), std(0xf4e4c4, { side: THREE.DoubleSide, emissive: 0xffc070, emissiveIntensity: 0.4 }), -2.35, 1.58, 1.95);
      const lamp = new THREE.PointLight(0xffd8a0, 1.6, 4.5, 1.3); lamp.position.set(-2.3, 1.5, 1.8); scene.add(lamp);
    }

    // ---- the ceiling light, with a sprig of mistletoe hanging under it ----
    {
      addMesh(new THREE.CylinderGeometry(0.004, 0.004, 0.4, 5), std(0x2a2420), 0, H - 0.2, -0.3, { cast: false });
      addMesh(new THREE.CylinderGeometry(0.1, 0.22, 0.18, 20, 1, true), std(0xc8a050, { side: THREE.DoubleSide, roughness: 0.5 }), 0, H - 0.45, -0.3, { cast: false });
      const ceil = new THREE.PointLight(0xfff0d8, 1.4, 6, 1.2); ceil.position.set(0, H - 0.6, -0.3); scene.add(ceil);
      const mg = new THREE.Group(); mg.position.set(0, H - 0.62, -0.3); scene.add(mg);
      for (let i = 0; i < 6; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), std(0x6a8a3a, { roughness: 0.8 })); l.scale.set(2, 0.4, 0.8); l.position.set(Math.cos(i) * 0.03, -0.02 - (i % 2) * 0.02, Math.sin(i) * 0.03); l.rotation.y = i; mg.add(l); }
      for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 4), std(0xfbfaf0)); b.position.set(X.rnd(-0.02, 0.02), -0.04, X.rnd(-0.02, 0.02)); mg.add(b); }
      const red = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.01), std(0xc0202a)); red.position.y = 0.005; mg.add(red);
      const mb = boxBody(0.1, 0.1, 0.1, V(0, H - 0.65, -0.3), null, 'Mistletoe');
      mb.onPea = (p, pt) => { if (S.mistOff) return true; S.mistOff = true; X.world.removeBody(mb); const v = p.body.velocity; flyOff(mg, V(v.x * 0.05, 0.2, v.z * 0.05), 0.02); X.sfx.swing(); X.award(150, pt, '💋 +£15'); return true; };
    }
    syncTree();
  },

  tick(dt) {
    if (S.bonusIn > 0 && (S.bonusIn -= dt) <= 0) X.startBonus();
    if (S.glance && S.glance.length) { const q = S.glance; S.glance = []; for (const f of q) f(); }
    updateInflatable(dt); updateNeon(dt); updateAdvent(dt); updateHeirlooms(dt); updateDrinks(dt); updateTinsel(dt); updateStockings(dt); updateTree(dt); updateTrain(dt); updateFly(dt);
    ruinedCheck();
    // the nativity: every figure off the dresser, the star shot off and the stable roof down
    const St = S.stable;
    if (St && !St.done && St.starOff && St.roofOff) {
      const figs = X.items.filter(it => it.name === 'Nativity figure');
      if (figs.length && figs.every(it => it.knocked || it.gone)) { St.done = true; X.secret('nativity', 1500, '⭐ NATIVITY SCENE SHOT UP! +£150'); }
    }
    // anything that's gone out through a smashed window (into the garden, onto the snowman…) is knocked off too
    for (const it of X.items) if (!it.knocked && !it.gone && !it.course && it.body.position.x > 3.15) X.knock(it);
    // …and so is anything shoved up against the bay window's glass, once it's stopped there
    for (const it of X.items) if (!it.knocked && !it.gone && !it.course) {
      const b = it.body; if (b.position.x > 3.0 && b.position.y < 1.0 && (b.sleepState === 2 || b.velocity.lengthSquared() < 0.01)) { if ((it.atGlass = (it.atGlass || 0) + dt) > 0.6) X.knock(it); } else it.atGlass = 0;
    }
  },
  always(dt) {
    updateFire(dt);
    if (!S.fire) return;
    S.t = (S.t || 0) + dt;
    if (S.bulbMats) S.bulbMats.forEach((m, i) => { const k = 0.65 + 0.35 * Math.sin(S.t * 2.2 + i * 1.3); m.color.setHex(BULB_COLS[i]).multiplyScalar(k); });
    if (S.snow) { const a = S.snow.geometry.attributes.position; for (let i = 0; i < a.count; i++) { let y = a.getY(i) - dt * 0.35; if (y < 0) y += 4; a.setY(i, y); a.setX(i, a.getX(i) + Math.sin(S.t + i) * dt * 0.05); } a.needsUpdate = true; }
  },
};
