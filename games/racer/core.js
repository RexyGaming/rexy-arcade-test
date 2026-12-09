// ============================================================
// Rexy Racer core — level geometry and collision, shared by the game engine
// (games/racer/index.html) and the level editor (editor/). One copy of the
// maths means the editor's "is this completable / is this coin tight" checks
// are answered by exactly the code the game plays with.
//
// A level's road is the union of:
//   roads : [{w, p:[[x,y]...]}]   open polylines, drivable within w/2
//   kerbs : [[[x,y]...]]          closed polygons, drivable inside (even-odd)
// Furniture is circles {t,x,y,h} or oriented boxes {t,x,y,hx,hy,a(deg)}.
// ============================================================
(function (root) {
'use strict';

const RULES = {
  markerR: 44,        // Clappy's radius: touching anything with it runs the penalty clock
  warnBand: 26,       // red glow this far before contact
  obsKillDepth: 0,    // centre inside furniture = out
  finishR: 190,       // centre within this of the finish point ends the run
  cpR: 320,           // centre within this of a checkpoint ticks it
  coinGrabExtra: 0.5, // coin collected when centre within coinR + markerR*this
  gateLead: 0           // a gate is crossed the moment the marker's centre passes its line
};

// Rexy Racer League plays by different rules from a time trial. Nothing is fatal:
// the course is continuous, and everything that goes wrong costs you speed rather
// than the run. Trial levels are untouched - a level opts in with mode:'league'.
const LEAGUE = {
  // A League car is a racing car, not a marker: it takes up a real share of the
  // road, so there is a line to hold rather than a whole lane to wander in.
  carScale:  1.35,    // how much bigger than the time-trial marker it is
  grassGrip: 0.25,    // fully off the road you keep going, at a quarter of the speed
  coneGrip:  0.40,    // and at 40% while you are shouldering a cone aside
  stopTime:  0.50,    // a barrel or a concrete barrier does not move: you stop dead
  rampTime:  1.00,    // ...then wind back up to full speed over this

  // A wall of tyres gives, so touching one costs you far less than hitting
  // anything that does not. It does not throw you back and it does not hold on:
  // it knocks the speed out of you for a quarter of a second and then lets you
  // wind back up. Enough to be a reason to stay off them, not enough to be
  // annoying - and only on real contact, so lining a corner with them marks
  // the edge of the road without punishing anyone who gets close to it.
  tyreGrip:  0.25,    // what reaches the road while the tyres have the speed out of you
  tyreTime:  0.25,    // how long that lasts
  tyreRamp:  0.25,    // ...and how long to wind back up to full speed afterwards

  // A solid barrier met square-on stops you dead. Met at a glance it deflects
  // you along its face instead, because being stopped dead by a wall you only
  // brushed is the kind of thing that makes a course feel unfair.
  squareOn:   0.55,   // how much of your travel must be INTO the face to count as square-on
  slideKeep:  0.80,   // how much speed a glancing blow leaves you

  // Ice. Nothing here slows you down: the cost is that the car no longer goes
  // where the hand goes, and that left and right stop meaning what they did.
  iceSlide:   0.90,   // how much of last frame's travel carries into this one
  iceTurn:    2.20,   // radians a second the control grid follows the slide
  iceSnap:    9.00    // ...and how fast it snaps back square once you are off the ice
};

// What each piece of furniture does to you in League.
//   soft   - you shoulder it aside and it costs you grip        (cones)
//   tyres  - they give: a short, cheap loss of speed on contact  (tyre walls)
//   solid  - it does not move: square-on stops you dead, a glance deflects you
//            (barrels, concrete barriers, trees, street furniture)
// Anything not listed here is solid, so a new piece of furniture is a wall
// until somebody decides otherwise, rather than silently being driveable.
const LEAGUE_HIT = { cone: 'soft', tyres: 'tyres' };
const LEAGUE_SOFT = { cone: true };          // kept: older levels and the editor read it
const hitKind = (t) => LEAGUE_HIT[t] || 'solid';

// The ground you are driving on, beyond the road itself. A level paints these
// as zones; the road is 'road' and everything off it is 'grass' without anyone
// having to draw anything.
const SURFACES = {
  road:  { name: 'Road',   grip: 1,    slide: 0 },
  grass: { name: 'Grass',  grip: LEAGUE.grassGrip, slide: 0 },
  ice:   { name: 'Slippery', grip: 1,  slide: LEAGUE.iceSlide }
};

const DEFAULTS = {
  format: 'rexy-racer-level', version: 1,
  id: 'untitled', title: 'Untitled', byline: '', blurb: 'Steady hands. Follow the track, don\'t touch the walls.',
  tips: [], badges: ['rexy', 'aco', 'tinytape'],
  roads: [], kerbs: [], obstacles: [], coins: [], checkpoints: [],
  // Painted ground: [{t:'ice', p:[[x,y]...]}] for an area, or {t,x,y,r} for a
  // round patch. The road and the grass either side of it need no zone - these
  // are for the places that behave differently from both.
  zones: [],
  mode: 'trial',        // 'trial' = the original one-way run; 'league' = laps of a loop
  laps: 3,              // League only: how many times round
  gates: [],            // League only: [[[x1,y1],[x2,y2]]...] lines across the track.
                        // gates[0] is the start/finish line and sits on the start
                        // position; the rest are the lap's checkpoints, and all of
                        // them have to be crossed before the line counts a lap.
  start: [0, 0], finish: [1000, 0], finishYaw: 0, startStyle: 'dot',
  coinR: 55, coinBonus: 0.5, edgePad: 50,
  gold: 30, silver: 45, bronze: 60
};

function normalise(src) {
  const L = Object.assign({}, DEFAULTS, src || {});
  // older extracts used halfWidthPad for the same thing
  if (src && src.halfWidthPad != null && src.edgePad == null) L.edgePad = src.halfWidthPad;
  for (const k of ['roads', 'kerbs', 'obstacles', 'coins', 'checkpoints', 'gates', 'tips', 'badges'])
    if (!Array.isArray(L[k])) L[k] = [];
  if (L.mode !== 'league') L.mode = 'trial';
  L.laps = Math.max(1, Math.round(+L.laps || 1));
  return L;
}

// ---------- road sources -> polylines (the editor keeps sources, the game plays polylines) ----------

// Centripetal Catmull-Rom through the control points: smooth, passes through every
// point you click, and never loops or overshoots on uneven spacing.
function sampleCurve(ctrl, step) {
  step = step || 30;
  const n = ctrl.length;
  if (n < 2) return ctrl.map(p => [p[0], p[1]]);
  if (n === 2) return lineSample(ctrl[0], ctrl[1], step, true);
  const P = [mirror(ctrl[1], ctrl[0])].concat(ctrl, [mirror(ctrl[n - 2], ctrl[n - 1])]);
  const out = [[ctrl[0][0], ctrl[0][1]]];
  for (let i = 1; i < P.length - 2; i++) {
    const p0 = P[i - 1], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2];
    const t0 = 0;
    const t1 = t0 + Math.pow(Math.max(1e-6, dist(p0, p1)), 0.5);
    const t2 = t1 + Math.pow(Math.max(1e-6, dist(p1, p2)), 0.5);
    const t3 = t2 + Math.pow(Math.max(1e-6, dist(p2, p3)), 0.5);
    const segs = Math.max(2, Math.ceil(dist(p1, p2) / step));
    for (let s = 1; s <= segs; s++) {
      const t = t1 + (t2 - t1) * s / segs;
      const A1 = lerpT(p0, p1, t0, t1, t), A2 = lerpT(p1, p2, t1, t2, t), A3 = lerpT(p2, p3, t2, t3, t);
      const B1 = lerpT(A1, A2, t0, t2, t), B2 = lerpT(A2, A3, t1, t3, t);
      out.push(lerpT(B1, B2, t1, t2, t));
    }
  }
  return out;
}
function mirror(a, b) { return [2 * b[0] - a[0], 2 * b[1] - a[1]]; }
function lerpT(a, b, ta, tb, t) {
  const k = (tb - ta) ? (t - ta) / (tb - ta) : 0;
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}
function lineSample(a, b, step, withFirst) {
  const n = Math.max(1, Math.ceil(dist(a, b) / step)), out = [];
  for (let i = withFirst ? 0 : 1; i <= n; i++) out.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);
  return out;
}

// Track pieces: an origin {x,y,deg} then a chain of straights {t:'S',len} and
// arcs {t:'A',r,deg} (deg > 0 turns right on screen, < 0 left). Headings in degrees,
// 0 = +x, increasing clockwise because screen y points down.
function buildPieces(origin, pieces) {
  let x = origin.x, y = origin.y, h = (origin.deg || 0) * Math.PI / 180;
  const out = [[x, y]], ends = [{ x, y, deg: origin.deg || 0 }];
  for (const pc of pieces || []) {
    if (pc.t === 'S') {
      const n = Math.max(1, Math.ceil(pc.len / 50));
      for (let i = 1; i <= n; i++) out.push([x + Math.cos(h) * pc.len * i / n, y + Math.sin(h) * pc.len * i / n]);
      x += Math.cos(h) * pc.len; y += Math.sin(h) * pc.len;
    } else {
      const s = pc.deg >= 0 ? 1 : -1, th = pc.deg * Math.PI / 180;
      const cx = x + pc.r * Math.cos(h + s * Math.PI / 2), cy = y + pc.r * Math.sin(h + s * Math.PI / 2);
      const a0 = h - s * Math.PI / 2;
      const n = Math.max(2, Math.ceil(Math.abs(th) * pc.r / 36));
      for (let i = 1; i <= n; i++) {
        const a = a0 + th * i / n;
        out.push([cx + pc.r * Math.cos(a), cy + pc.r * Math.sin(a)]);
      }
      x = cx + pc.r * Math.cos(a0 + th); y = cy + pc.r * Math.sin(a0 + th); h += th;
    }
    ends.push({ x, y, deg: h * 180 / Math.PI });
  }
  return { pts: out, ends };
}

// editor road source -> game polyline
function compileRoad(src) {
  let p;
  if (src.kind === 'pieces') p = buildPieces(src.origin, src.pieces).pts;
  else if (src.kind === 'curve') p = sampleCurve(src.ctrl, 30);
  else p = src.ctrl.map(q => [q[0], q[1]]);
  return { w: src.w, p: p.map(q => [round1(q[0]), round1(q[1])]) };
}
function round1(v) { return Math.round(v * 10) / 10; }
function dist(a, b) { return Math.hypot(b[0] - a[0], b[1] - a[1]); }

// ---------- collision world ----------
// A uniform hash where every segment / obstacle is filed into every cell within its
// reach (its own size plus the widest threshold the game ever tests). A query then
// reads ONE cell. If a cell holds nothing, the point is further out than any rule
// cares about, so "far" is the exact answer the rules need.
const CELL = 250, FAR = 1e6;

function makeHash() { return new Map(); }
function hkey(ix, iy) { return ix * 73856093 ^ iy * 19349663; }
function hput(H, x0, y0, x1, y1, item) {
  const ix0 = Math.floor(x0 / CELL), ix1 = Math.floor(x1 / CELL);
  const iy0 = Math.floor(y0 / CELL), iy1 = Math.floor(y1 / CELL);
  for (let ix = ix0; ix <= ix1; ix++) for (let iy = iy0; iy <= iy1; iy++) {
    const k = hkey(ix, iy);
    let b = H.get(k);
    if (!b) { b = []; H.set(k, b); }
    b.push(item);
  }
}
function hget(H, x, y) { return H.get(hkey(Math.floor(x / CELL), Math.floor(y / CELL))); }

function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
  let t = L ? ((px - ax) * dx + (py - ay) * dy) / L : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

// ---------- gate lines (League) ----------
// A gate is a line drawn right across the track, so unlike a checkpoint circle you
// can sail past the end of it and miss it. Crossing is tested against the segment
// the marker actually travelled this frame, which is what stops a big mouse jump
// from tunnelling through the line.
// Returns 0 for no crossing, or +1 / -1 for which way it was crossed, so a lap
// cannot be farmed by reversing back over the start line.
function crossGate(gate, from, to) {
  const [g0, g1] = gate;
  const gx = g1[0] - g0[0], gy = g1[1] - g0[1];
  const mx = to[0] - from[0], my = to[1] - from[1];
  const den = gx * my - gy * mx;
  if (Math.abs(den) < 1e-9) return 0;            // travelling along the line
  const dx = from[0] - g0[0], dy = from[1] - g0[1];
  const t = (dx * gy - dy * gx) / den;           // along the move, 0..1
  const u = (dx * my - dy * mx) / den;           // along the gate, 0..1
  if (t < 0 || t > 1 || u < 0 || u > 1) return 0;
  return den > 0 ? 1 : -1;
}

// Where a gate sits and which way it faces, for drawing it and for the editor.
// (nx,ny) is the way through the gate that counts - the line turned 90 degrees -
// so a gate's own winding is what decides its direction, and the editor, the
// drawing and the game all read it from here.
function gateInfo(gate) {
  const [a, b] = gate;
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
  return { mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], len,
           deg: Math.atan2(dy, dx) * 180 / Math.PI, nx: -dy / len, ny: dx / len };
}

// How much of a disc of radius R lies past a straight edge, where d is the
// signed distance from the disc's centre to that edge - negative inside, zero
// on it, positive outside. The area of a circular segment, over the area of the
// circle. This is what makes the grass fair: a wheel on the verge should not
// cost what all four wheels on it costs, and a car is a circle here, so the
// answer is exact rather than sampled.
function discFraction(d, R) {
  const t = Math.max(-1, Math.min(1, d / Math.max(1e-6, R)));
  return (Math.acos(-t) + t * Math.sqrt(Math.max(0, 1 - t * t))) / Math.PI;
}

function buildWorld(levelIn) {
  const L = normalise(levelIn);
  const reach = Math.max(L.edgePad, RULES.markerR + RULES.warnBand) + 12;

  const roadH = makeHash();
  for (const r of L.roads) {
    const m = r.w / 2 + reach;
    for (let i = 0; i < r.p.length - 1; i++) {
      const a = r.p[i], b = r.p[i + 1];
      hput(roadH, Math.min(a[0], b[0]) - m, Math.min(a[1], b[1]) - m,
                  Math.max(a[0], b[0]) + m, Math.max(a[1], b[1]) + m,
                  [a[0], a[1], b[0], b[1], r.w / 2]);
    }
    if (r.p.length === 1) {
      const a = r.p[0];
      hput(roadH, a[0] - m, a[1] - m, a[0] + m, a[1] + m, [a[0], a[1], a[0], a[1], r.w / 2]);
    }
  }

  // kerbs: distance hash, plus a y-band index of edges for the inside test
  const kerbH = makeHash(), BAND = 100, kerbBands = new Map();
  for (const poly of L.kerbs) {
    const n = poly.length;
    for (let i = 0; i < n; i++) {
      const a = poly[i], b = poly[(i + 1) % n];
      hput(kerbH, Math.min(a[0], b[0]) - reach, Math.min(a[1], b[1]) - reach,
                  Math.max(a[0], b[0]) + reach, Math.max(a[1], b[1]) + reach, [a[0], a[1], b[0], b[1]]);
      const j0 = Math.floor(Math.min(a[1], b[1]) / BAND), j1 = Math.floor(Math.max(a[1], b[1]) / BAND);
      for (let j = j0; j <= j1; j++) {
        let e = kerbBands.get(j);
        if (!e) { e = []; kerbBands.set(j, e); }
        e.push([a[0], a[1], b[0], b[1]]);
      }
    }
  }

  const obsH = makeHash();
  for (const o of L.obstacles) {
    const size = o.h != null ? o.h : Math.hypot(o.hx, o.hy);
    const m = size + reach;
    hput(obsH, o.x - m, o.y - m, o.x + m, o.y + m, o);
  }

  function insideKerb(px, py) {
    const e = kerbBands.get(Math.floor(py / BAND));
    if (!e) return false;
    let c = false;
    for (const s of e) {
      if (((s[1] > py) !== (s[3] > py)) && (px < (s[2] - s[0]) * (py - s[1]) / (s[3] - s[1]) + s[0])) c = !c;
    }
    return c;
  }

  // signed: negative inside the road, positive once outside
  function edgeOvershoot(px, py) {
    let best = FAR;
    const rb = hget(roadH, px, py);
    if (rb) for (const s of rb) {
      const o = segDist(px, py, s[0], s[1], s[2], s[3]) - s[4];
      if (o < best) best = o;
    }
    if (L.kerbs.length) {
      let d = FAR;
      const kb = hget(kerbH, px, py);
      if (kb) for (const s of kb) { const q = segDist(px, py, s[0], s[1], s[2], s[3]); if (q < d) d = q; }
      const k = insideKerb(px, py) ? -d : d;
      if (k < best) best = k;
    }
    return best;
  }

  function obsGapOne(o, px, py) {
    if (o.h != null) return Math.max(0, Math.hypot(px - o.x, py - o.y) - o.h);
    const dx = px - o.x, dy = py - o.y, r = (o.a || 0) * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    const lx = Math.abs(dx * c + dy * s), ly = Math.abs(-dx * s + dy * c);
    return Math.hypot(Math.max(lx - o.hx, 0), Math.max(ly - o.hy, 0));
  }
  function obsPenOne(o, px, py) {
    if (o.h != null) return Math.max(0, o.h - Math.hypot(px - o.x, py - o.y));
    const dx = px - o.x, dy = py - o.y, r = (o.a || 0) * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    const lx = Math.abs(dx * c + dy * s), ly = Math.abs(-dx * s + dy * c);
    return (lx <= o.hx && ly <= o.hy) ? Math.min(o.hx - lx, o.hy - ly) : 0;
  }
  function obstacleGap(px, py) {
    let best = FAR;
    const b = hget(obsH, px, py);
    if (b) for (const o of b) { const g = obsGapOne(o, px, py); if (g < best) { best = g; if (best <= 0) return 0; } }
    return best;
  }
  // League: what is this marker of radius r in contact with? In a time trial
  // furniture is fatal so nothing needs to know; in League it has to hold you up
  // instead, which means knowing which pieces and how deep.
  function obstacleContacts(px, py, r) {
    const out = [];
    const b = hget(obsH, px, py);
    if (b) for (const o of b) { const g = obsGapOne(o, px, py); if (g < r) out.push({ o: o, gap: g }); }
    return out;
  }
  // The point on a piece of furniture nearest (px,py) - what a solid piece pushes
  // you away from. Inside a box it leaves by its nearest face, so you are never
  // sucked through to the far side.
  function obstacleNearest(o, px, py) {
    if (o.h != null) {
      const dx = px - o.x, dy = py - o.y, d = Math.hypot(dx, dy) || 1;
      return [o.x + dx / d * o.h, o.y + dy / d * o.h];
    }
    const r = (o.a || 0) * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    const dx = px - o.x, dy = py - o.y;
    let lx = dx * c + dy * s, ly = -dx * s + dy * c;
    if (Math.abs(lx) <= o.hx && Math.abs(ly) <= o.hy) {
      if (o.hx - Math.abs(lx) < o.hy - Math.abs(ly)) lx = (lx < 0 ? -1 : 1) * o.hx;
      else ly = (ly < 0 ? -1 : 1) * o.hy;
    } else {
      lx = Math.max(-o.hx, Math.min(o.hx, lx));
      ly = Math.max(-o.hy, Math.min(o.hy, ly));
    }
    return [o.x + lx * c - ly * s, o.y + lx * s + ly * c];
  }

  function obstaclePenetration(px, py) {
    let deep = 0;
    const b = hget(obsH, px, py);
    if (b) for (const o of b) { const d = obsPenOne(o, px, py); if (d > deep) deep = d; }
    return deep;
  }

  // everything the rules decide at one point
  function probe(px, py) {
    const over = edgeOvershoot(px, py), gap = obstacleGap(px, py), pen = obstaclePenetration(px, py);
    const R = RULES.markerR;
    const dead = over > L.edgePad || pen > RULES.obsKillDepth;
    const touching = !dead && (over + R > 0 || gap < R);
    return { over, gap, pen, dead, touching, clean: !dead && !touching,
             room: Math.min(-(over + R), gap - R) };   // spare clearance for Clappy, <0 = contact
  }

  // road direction + width near a point (for finish strips, barrier placement)
  function roadAt(px, py) {
    let best = null, bd = Infinity;
    for (const r of L.roads) for (let i = 0; i < r.p.length - 1; i++) {
      const a = r.p[i], b = r.p[i + 1], d = segDist(px, py, a[0], a[1], b[0], b[1]);
      if (d < bd) { bd = d; best = { deg: Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, w: r.w, kerb: false, d }; }
    }
    for (const poly of L.kerbs) for (let i = 0, n = poly.length; i < n; i++) {
      const a = poly[i], b = poly[(i + 1) % n], d = segDist(px, py, a[0], a[1], b[0], b[1]);
      // a kerb runs alongside the road, so its direction is the road's
      if (d < bd) { bd = d; best = { deg: Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, w: null, kerb: true, d }; }
    }
    return best;
  }

  // ---- painted ground ----
  // Zones are areas of a surface that is neither road nor grass: ice, so far.
  // A zone is a polygon {t, p:[[x,y]...]} or a round patch {t, x, y, r}.
  const zoneH = makeHash();
  for (const z of L.zones || []) {
    let x0, y0, x1, y1;
    if (z.p && z.p.length) {
      x0 = y0 = Infinity; x1 = y1 = -Infinity;
      for (const q of z.p) {
        if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0];
        if (q[1] < y0) y0 = q[1]; if (q[1] > y1) y1 = q[1];
      }
    } else if (z.r) { x0 = z.x - z.r; x1 = z.x + z.r; y0 = z.y - z.r; y1 = z.y + z.r; }
    else continue;
    hput(zoneH, x0 - reach, y0 - reach, x1 + reach, y1 + reach, z);
  }
  function inZone(z, px, py) {
    if (z.r) return Math.hypot(px - z.x, py - z.y) <= z.r;
    const p = z.p; let hit = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const a = p[i], b = p[j];
      if ((a[1] > py) !== (b[1] > py) &&
          px < (b[0] - a[0]) * (py - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit;
    }
    return hit;
  }
  // Which surface is under a single point, or null for none painted.
  function zoneAt(px, py) {
    const b = hget(zoneH, px, py);
    if (b) for (let i = b.length - 1; i >= 0; i--) if (inZone(b[i], px, py)) return b[i].t;
    return null;                       // the last one painted is the one on top
  }
  // How much of a car of radius R is standing on each painted surface. Sampled
  // on a ring rather than solved, because a zone is any shape at all - nine
  // points is enough to tell a wheel on the ice from the whole car on it.
  const RING = [];
  for (let i = 0; i < 8; i++) RING.push([Math.cos(i / 8 * Math.PI * 2), Math.sin(i / 8 * Math.PI * 2)]);
  function zoneCover(px, py, R) {
    const out = {};
    const add = (t) => { if (t) out[t] = (out[t] || 0) + 1 / 9; };
    add(zoneAt(px, py));
    for (const u of RING) add(zoneAt(px + u[0] * R * 0.72, py + u[1] * R * 0.72));
    return out;
  }

  function bounds(margin) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    const eat = (p) => { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; };
    for (const r of L.roads) for (const p of r.p) eat(p);
    for (const k of L.kerbs) for (const p of k) eat(p);
    if (!isFinite(x0)) { eat(L.start); eat(L.finish); }
    const m = margin || 0;
    return { x0: x0 - m, y0: y0 - m, x1: x1 + m, y1: y1 + m };
  }

  return { L, RULES, edgeOvershoot, obstacleGap, obstaclePenetration, obstacleContacts, obstacleNearest,
           probe, roadAt, bounds, insideKerb, crossGate, gateInfo, zoneAt, zoneCover };
}

root.RacerCore = { RULES, LEAGUE, LEAGUE_SOFT, LEAGUE_HIT, hitKind, SURFACES, DEFAULTS,
                   normalise, sampleCurve, buildPieces, compileRoad, buildWorld,
                   segDist, crossGate, gateInfo, discFraction };
})(typeof window !== 'undefined' ? window : self);
