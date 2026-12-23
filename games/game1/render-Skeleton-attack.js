/**
 * render-Skeleton-attack.js
 * ---------------------------------------------------------------------------
 * Skeleton swordsman: one powerful OVERHEAD SLASH (enemy attack animation).
 * Built from the exact part-drawing code of render-Skeleton.js (same skull, crown
 * band, rusted scimitar, spiked pauldron, cracked vambrace, dented knee plate,
 * tattered cloth). Only the rig is new: pose-driven joints (IK arms + legs),
 * jaw, cloth/cord inertia, motion smear, impact dust + sparks.
 * Faces screen-right (original orientation). Global: SkeletonAttackArt only.
 *
 *   SkeletonAttackArt.render(ctx, { frame: 0..47 })     // or { t: 0..1 }
 *   SkeletonAttackArt.FRAMES (48) / FPS (24) / SIZE {width,height} / ANCHOR (feet pivot)
 *
 * Phases (frame numbers): 0-3 ready | 3-16 wind-up | 16-21 hold | 21-25 strike
 *   25-29 impact | 29-47 recovery. Frame 47 == frame 0 (seamless loop).
 * Options: x,y,scale, background (false = transparent | true | '#color'),
 *   lineWidth, seed, layerScale (paint density, default 1), fx (default true),
 *   draft (skip weathering, fast preview), canvasFactory (Node)
 * Each body part is painted + weathered in its own local space, so stains, rust
 * and pitting travel with the bones instead of sliding over them.
 * ---------------------------------------------------------------------------
 */
(function (root) {
'use strict';

const SKELETON_SIZE = Object.freeze({ width: 930, height: 1100 });

const THEMES = {
  engraving: {
    INK: '#1b1b1b', SHADE: '#1b1b1b', BONE: '#e9e3d3', BONE_HI: '#e9e3d3', BONE_SHADE: '#d8d0be',
    BG: '#ffffff', STEEL_LIGHT: '#d9dcde', STEEL_DARK: '#8a9096', WRAP_DARK: '#2b2a28',
    CORD_HI: '#b9b3a2', GLINT: '#ffffff', HOLE: '#ffffff', POMMEL: '#6d7379',
  },
  painted: {
    INK: '#0b0907', SHADE: 'rgba(16,11,7,0.55)', BONE: '#8c836b', BONE_HI: '#a89f85', BONE_SHADE: '#3d3425',
    BG: '#d9dbde', STEEL_LIGHT: '#585c60', STEEL_DARK: '#1c1e20', WRAP_DARK: '#4a3520',
    CORD_HI: '#b39668', GLINT: '#9fb4c4', HOLE: '#120e0a', POMMEL: '#2c2f32',
  },
};
let INK, SHADE, BONE, BONE_HI, BONE_SHADE, BG, STEEL_LIGHT, STEEL_DARK, WRAP_DARK, CORD_HI, GLINT, HOLE, POMMEL;
let PAINTED = true;
function setTheme(name) {
  PAINTED = name !== 'engraving';
  ({ INK, SHADE, BONE, BONE_HI, BONE_SHADE, BG, STEEL_LIGHT, STEEL_DARK, WRAP_DARK, CORD_HI, GLINT, HOLE, POMMEL } =
    THEMES[PAINTED ? 'painted' : 'engraving']);
}
setTheme('painted');

/* ============================== math utils ============================== */

const lerp = (a, b, t) => a + (b - a) * t;
const lerpP = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const mul = (a, k) => [a[0] * k, a[1] * k];
const vlen = (a) => Math.hypot(a[0], a[1]);
const unit = (a) => { const l = vlen(a) || 1; return [a[0] / l, a[1] / l]; };
const rot90 = (a) => [-a[1], a[0]];
const rad = (d) => (d * Math.PI) / 180;
const dirOf = (deg) => [Math.cos(rad(deg)), Math.sin(rad(deg))];

function qbez(a, c, b, t) {
  const u = 1 - t;
  return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0],
          u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]];
}
function qtan(a, c, b, t) {
  const u = 1 - t;
  return unit([2 * u * (c[0] - a[0]) + 2 * t * (b[0] - c[0]),
               2 * u * (c[1] - a[1]) + 2 * t * (b[1] - c[1])]);
}

/** Deterministic PRNG. */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashSeed(seed, name) {
  let h = 2166136261 ^ seed;
  for (let i = 0; i < name.length; i++) { h ^= name.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function boundsOf(pts, pad = 2) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of pts) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
  return [x0 - pad, y0 - pad, x1 - x0 + pad * 2, y1 - y0 + pad * 2];
}
const polyPath = (pts) => (c) => {
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
};

/* ============================ shared primitives ========================== */

function boneGradient(ctx, b) {
  const g = ctx.createLinearGradient(b[0], b[1], b[0] + b[2], b[1] + b[3]);
  g.addColorStop(0, BONE_HI);
  g.addColorStop(0.35, BONE);
  g.addColorStop(1, BONE_SHADE);
  return g;
}

/** Fill (bone gradient by default) + heavy ink outline for any path function. */
function drawShape(st, pathFn, bounds, opts = {}) {
  const ctx = st.ctx;
  ctx.beginPath(); pathFn(ctx);
  ctx.fillStyle = opts.fill || boneGradient(ctx, bounds);
  ctx.fill();
  ctx.lineWidth = (opts.lw || 1) * st.lw;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

/**
 * Parallel hatch lines clipped to a shape. `from`/`to` (-1..1) select which
 * slice of the shape (across the hatch normal) gets lines, so the dense ink
 * sits on the shadow side only.
 */
function hatch(st, rand, pathFn, bounds, o = {}) {
  const { angle = 45, gap = 4, from = -1, to = 1, lwMul = 0.4, jitter = 0.4 } = o;
  const ctx = st.ctx;
  const [bx, by, bw, bh] = bounds;
  const cx = bx + bw / 2, cy = by + bh / 2, R = Math.hypot(bw, bh) / 2;
  const ux = Math.cos(rad(angle)), uy = Math.sin(rad(angle));
  const nx = -uy, ny = ux;
  ctx.save();
  ctx.beginPath(); pathFn(ctx); ctx.clip();
  ctx.beginPath();
  for (let d = from * R; d <= to * R; d += gap) {
    const dj = d + (rand() - 0.5) * gap * jitter;
    const ox = cx + nx * dj, oy = cy + ny * dj;
    ctx.moveTo(ox - ux * R * (0.9 + 0.1 * rand()), oy - uy * R * (0.9 + 0.1 * rand()));
    ctx.lineTo(ox + ux * R + (rand() - 0.5) * 2, oy + uy * R + (rand() - 0.5) * 2);
  }
  ctx.lineWidth = st.lw * lwMul;
  ctx.strokeStyle = SHADE;
  ctx.stroke();
  ctx.restore();
}

/** Short ink ticks from one edge polyline toward the opposite edge (form shading). */
function edgeShade(st, rand, edgeA, edgeB, frac = 0.4, lwMul = 0.45) {
  const ctx = st.ctx;
  ctx.beginPath();
  for (let i = 0; i < edgeA.length - 1; i++) {
    for (let k = 0; k < 3; k++) {
      const t = k / 3;
      const p = lerpP(edgeA[i], edgeA[i + 1], t);
      const q = lerpP(edgeB[i], edgeB[i + 1], t);
      const e = lerpP(p, q, frac * (0.45 + rand() * 0.9));
      ctx.moveTo(p[0], p[1]); ctx.lineTo(e[0], e[1]);
    }
  }
  ctx.lineWidth = st.lw * lwMul;
  ctx.strokeStyle = SHADE;
  ctx.stroke();
}

/** Tiny ink specks (aged-bone pitting) inside a shape. */
function stipple(st, rand, pathFn, bounds, count = 20, r = 0.7) {
  const ctx = st.ctx;
  ctx.save();
  ctx.beginPath(); pathFn(ctx); ctx.clip();
  ctx.fillStyle = SHADE;
  ctx.beginPath();
  for (let i = 0; i < count; i++) {
    const x = bounds[0] + rand() * bounds[2], y = bounds[1] + rand() * bounds[3];
    const rr = r * (0.5 + rand());
    ctx.moveTo(x + rr, y); ctx.arc(x, y, rr, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.restore();
}

/** Constant-width outlined stroke (ink under, bone over) – ribs, fingers, small bones. */
function boneStroke(st, pathFn, w, fill = BONE) {
  const ctx = st.ctx;
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); pathFn(ctx);
  ctx.strokeStyle = INK; ctx.lineWidth = w + st.lw * 1.7; ctx.stroke();
  ctx.beginPath(); pathFn(ctx);
  ctx.strokeStyle = fill; ctx.lineWidth = w; ctx.stroke();
  // shadow core along the lower edge
  ctx.translate(0, w * 0.2);
  ctx.beginPath(); pathFn(ctx);
  ctx.strokeStyle = BONE_SHADE; ctx.lineWidth = w * 0.35; ctx.stroke();
  ctx.restore();
}
const segment = (st, a, b, w) =>
  boneStroke(st, (c) => { c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }, w);

/** Round articular knob with crescent hatching. */
function knob(st, name, p, r) {
  const ctx = st.ctx, rand = st.rng(name);
  const g = ctx.createRadialGradient(p[0] - r * 0.3, p[1] - r * 0.3, r * 0.1, p[0], p[1], r);
  g.addColorStop(0, BONE_HI); g.addColorStop(0.45, BONE); g.addColorStop(1, BONE_SHADE);
  const path = (c) => c.arc(p[0], p[1], r, 0, Math.PI * 2);
  ctx.beginPath(); path(ctx);
  ctx.fillStyle = g; ctx.fill();
  hatch(st, rand, path, [p[0] - r, p[1] - r, r * 2, r * 2], { angle: 50, gap: Math.max(2.2, r * 0.28), from: 0.15, to: 1 });
  ctx.beginPath(); path(ctx);
  ctx.lineWidth = st.lw; ctx.strokeStyle = INK; ctx.stroke();
}

/**
 * Tapered long bone (humerus, femur, tibia ...). Returns sampled edges.
 * `bow` bends the shaft (design units at mid-length).
 */
function longBone(st, name, a, b, wa, wb, o = {}) {
  const ctx = st.ctx, rand = st.rng(name);
  const bow = o.bow || 0;
  const d = sub(b, a), n0 = unit(rot90(d));
  const c = add(lerpP(a, b, 0.5), mul(n0, bow * 2));
  const N = 16, L = [], R = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const q = qbez(a, c, b, t), tg = qtan(a, c, b, t), nm = rot90(tg);
    const w = (lerp(wa, wb, t) * (1 - 0.3 * Math.sin(Math.PI * t))) / 2;
    L.push(add(q, mul(nm, w)));
    R.push(add(q, mul(nm, -w)));
  }
  const pts = L.concat(R.slice().reverse());
  const path = polyPath(pts);
  const bnd = boundsOf(pts);
  drawShape(st, path, bnd);
  edgeShade(st, rand, R, L, 0.42);               // shade the far (right) side
  stipple(st, rand, path, bnd, Math.round(vlen(d) / 9), 0.6);
  return { L, R, at: (t) => qbez(a, c, b, t), tan: (t) => qtan(a, c, b, t) };
}

/** Small rusted iron rivet. */
function rivet(st, p, r = 2.6) {
  const ctx = st.ctx;
  const g = ctx.createRadialGradient(p[0] - r * 0.4, p[1] - r * 0.4, 0.2, p[0], p[1], r);
  g.addColorStop(0, '#9a8e80'); g.addColorStop(0.6, '#5a4a3b'); g.addColorStop(1, '#6b3a1c');
  ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, Math.PI * 2);
  ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = st.lw * 0.45; ctx.strokeStyle = INK; ctx.stroke();
}

/** Leather cord wrapped round a bone, with rivets and frayed loose ends. */
function band(st, name, p, angleDeg, len, w) {
  const ctx = st.ctx, rand = st.rng(name);
  ctx.save();
  ctx.translate(p[0], p[1]); ctx.rotate(rad(angleDeg));
  const path = (c) => {
    const r = 3;
    c.moveTo(-len / 2 + r, -w / 2); c.lineTo(len / 2 - r, -w / 2);
    c.quadraticCurveTo(len / 2, -w / 2, len / 2, -w / 2 + r); c.lineTo(len / 2, w / 2 - r);
    c.quadraticCurveTo(len / 2, w / 2, len / 2 - r, w / 2); c.lineTo(-len / 2 + r, w / 2);
    c.quadraticCurveTo(-len / 2, w / 2, -len / 2, w / 2 - r); c.lineTo(-len / 2, -w / 2 + r);
    c.quadraticCurveTo(-len / 2, -w / 2, -len / 2 + r, -w / 2); c.closePath();
  };
  ctx.beginPath(); path(ctx);
  if (PAINTED) {
    const g = ctx.createLinearGradient(0, -w / 2, 0, w / 2);
    g.addColorStop(0, '#b0905f'); g.addColorStop(0.5, '#7c5d38'); g.addColorStop(1, '#3d2c19');
    ctx.fillStyle = g;
  } else ctx.fillStyle = WRAP_DARK;
  ctx.fill();
  ctx.lineWidth = st.lw; ctx.strokeStyle = INK; ctx.stroke();
  // twisted cord highlights
  ctx.beginPath();
  for (let x = -len / 2 + 3; x < len / 2 - 2; x += 4.2) {
    ctx.moveTo(x, -w / 2 + 1); ctx.lineTo(x + 2.5 + rand(), w / 2 - 1);
  }
  ctx.strokeStyle = CORD_HI; ctx.lineWidth = st.lw * 0.35; ctx.stroke();
  if (PAINTED) {
    // frayed loose ends hanging off the knot
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const sx = len / 2 - 2 - rand() * 3, sy = (rand() - 0.2) * w * 0.6;
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx + 5 + rand() * 4, sy + 6 + rand() * 6, sx + 3 + rand() * 7, sy + 12 + rand() * 9);
    }
    ctx.strokeStyle = '#4a3520'; ctx.lineWidth = st.lw * 0.45; ctx.stroke();
    rivet(st, [-len * 0.3, 0], 2.2);
    // small battered iron buckle
    ctx.beginPath(); ctx.rect(len * 0.02, -w / 2 - 1, 6, w + 2);
    ctx.fillStyle = '#3b3d40'; ctx.fill(); ctx.lineWidth = st.lw * 0.5; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(len * 0.02 + 3, -1); ctx.lineTo(len * 0.02 + 3, 1);
    ctx.strokeStyle = '#8c4a24'; ctx.stroke();
  }
  ctx.restore();
}

/* =============================== SKULL ================================== */

function drawSkull(st) {
  const ctx = st.ctx, rand = st.rng('skull'), J = st.jaw || 0;

  // mandible
  const jaw = (c) => {
    c.moveTo(497, 250); c.lineTo(557, 247);
    c.bezierCurveTo(559, 262, 553, 273, 540, 273);
    c.lineTo(512, 274);
    c.bezierCurveTo(500, 269, 495, 260, 497, 250); c.closePath();
  };
  ctx.save(); ctx.translate(0, J); ctx.rotate(J * 0.004);
  drawShape(st, jaw, [495, 246, 64, 28]);
  hatch(st, st.rng('jaw'), jaw, [495, 246, 64, 28], { angle: 65, gap: 3, from: 0.0, to: 1 });
  ctx.restore();

  // cranium + face, with chipped crown
  const cran = (c) => {
    c.moveTo(466, 186);
    c.bezierCurveTo(457, 160, 467, 134, 488, 127);
    c.lineTo(489, 106); c.lineTo(494, 99); c.lineTo(497, 111); c.lineTo(502, 107); c.lineTo(507, 128);   // horn #1 (chipped)
    c.bezierCurveTo(516, 122, 528, 121, 538, 125);
    c.lineTo(545, 111); c.lineTo(549, 101); c.lineTo(552, 112); c.lineTo(553, 122); c.lineTo(551, 134); // horn #2 (broken tip)
    c.bezierCurveTo(565, 146, 573, 172, 569, 198);
    c.bezierCurveTo(568, 218, 563, 234, 557, 248);
    c.lineTo(497, 251);
    c.bezierCurveTo(487, 238, 474, 224, 466, 186); c.closePath();
  };
  const cb = [456, 98, 118, 154];
  drawShape(st, cran, cb);
  hatch(st, rand, cran, cb, { angle: 60, gap: 3.4, from: 0.1, to: 1, lwMul: 0.42 });
  stipple(st, rand, cran, cb, 45, 0.8);

  // brow ridge shadow strokes
  ctx.beginPath();
  for (let i = 0; i < 12; i++) {
    const x = 474 + i * 7;
    ctx.moveTo(x, 176 + rand() * 4); ctx.lineTo(x + 2, 184 + rand() * 4);
  }
  ctx.lineWidth = st.lw * 0.5; ctx.strokeStyle = INK; ctx.stroke();

  // deep, angry eye sockets
  const eye = (cx, cy, rx, ry, a) => {
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, a, 0, Math.PI * 2);
    ctx.fillStyle = INK; ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx, cy, rx + 2.5, ry + 2.5, a, 0, Math.PI * 2);
    ctx.lineWidth = st.lw * 0.8; ctx.strokeStyle = INK; ctx.stroke();
  };
  eye(497, 198, 17, 12.5, 0.38);
  eye(541, 193, 15, 12, -0.38);
  // cold glint deep in the sockets
  const glint = (x, y, rx, ry, a) => {
    if (PAINTED) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, 5.5);
      g.addColorStop(0, 'rgba(150,195,225,0.75)'); g.addColorStop(0.4, 'rgba(95,145,190,0.28)'); g.addColorStop(1, 'rgba(70,120,170,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 5.5, 0, Math.PI * 2); ctx.fill();
    } else { ctx.fillStyle = '#6b665c'; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, a, 0, Math.PI * 2); ctx.fill(); }
  };
  glint(503, 201, 3.2, 2, 0.4);
  glint(536, 196, 2.8, 1.8, -0.4);

  // nasal cavity
  ctx.beginPath();
  ctx.moveTo(519, 209);
  ctx.bezierCurveTo(512, 214, 508, 224, 511, 229);
  ctx.lineTo(519, 224); ctx.lineTo(527, 229);
  ctx.bezierCurveTo(530, 224, 526, 214, 519, 209); ctx.closePath();
  ctx.fillStyle = INK; ctx.fill();

  // cheekbone (zygomatic) shading
  hatch(st, st.rng('cheek'), (c) => { c.rect(540, 208, 28, 36); }, [540, 208, 28, 36], { angle: 70, gap: 2.6, from: -0.2, to: 1, lwMul: 0.4 });

  // bared, jagged teeth: dark mouth gap, uneven fangs, a few broken or missing
  ctx.beginPath(); ctx.moveTo(496, 239); ctx.lineTo(558, 238); ctx.lineTo(556, 259 + J); ctx.lineTo(498, 259 + J); ctx.closePath();
  ctx.fillStyle = INK; ctx.fill();
  const tooth = (x, yBase, h, w, dir, lean) => {
    ctx.beginPath();
    ctx.moveTo(x, yBase); ctx.lineTo(x + w * 0.15, yBase + dir * h * 0.6); ctx.lineTo(x + w * 0.5 + lean, yBase + dir * h);
    ctx.lineTo(x + w * 0.85, yBase + dir * h * 0.55); ctx.lineTo(x + w, yBase); ctx.closePath();
    const tg = ctx.createLinearGradient(0, yBase, 0, yBase + dir * h);
    tg.addColorStop(0, BONE_HI); tg.addColorStop(1, BONE_SHADE);
    ctx.fillStyle = tg; ctx.fill();
    ctx.lineWidth = st.lw * 0.55; ctx.strokeStyle = INK; ctx.stroke();
  };
  for (let i = 0; i < 8; i++) {
    const x = 497 + i * 7.3;
    if (i !== 5) tooth(x, 238, (i === 2 || i === 6 ? 7 : 11) + rand() * 6, 7, 1, (rand() - 0.5) * 3);
    if (i !== 2 && i !== 6) tooth(x + 3.4, 260 + J, 9 + rand() * 7, 6.4, -1, (rand() - 0.5) * 3);
  }

  // cracks
  const crack = (pts, w) => {
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.lineWidth = st.lw * w; ctx.strokeStyle = INK; ctx.stroke();
  };
  crack([[512, 128], [506, 142], [514, 152], [507, 168], [511, 176]], 0.8);
  crack([[506, 152], [498, 156], [494, 164]], 0.5);
  crack([[552, 150], [546, 160], [551, 170]], 0.55);
  if (PAINTED) {
    crack([[470, 160], [478, 166], [474, 176]], 0.5);
    crack([[529, 130], [533, 142], [527, 150], [531, 160]], 0.55);
    crack([[498, 252], [500, 262]], 0.5);
    // missing fragments: dark chipped pits in the cranium and brow
    ctx.fillStyle = INK;
    for (const [x, y, r] of [[560, 178, 3.2], [471, 148, 2.6], [520, 139, 2.2], [548, 232, 2.6]]) {
      ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x, y - r * 1.2); ctx.lineTo(x + r, y + r * 0.4); ctx.lineTo(x - r * 0.3, y + r); ctx.closePath(); ctx.fill();
    }
    drawCrownBand(st);
  }
}

/** Rusted iron band wrapped round the brow, with broken crown spikes. */
function drawCrownBand(st) {
  const ctx = st.ctx;
  // broken crown fragments rising from the band
  ironShape(st, 'crownSpikeA', [[466, 166], [478, 160], [470, 148], [474, 138], [459, 150]], { rust: 2 });
  ironShape(st, 'crownSpikeB', [[556, 160], [568, 164], [569, 148], [575, 140], [560, 144]], { rust: 2 });
  ironShape(st, 'crownSpikeC', [[516, 158], [530, 157], [525, 147], [521, 150]], { rust: 1 });
  // the band itself, following the curve of the forehead
  const band = [[461, 166], [498, 157], [540, 154], [573, 163], [574, 175], [541, 170], [500, 173], [462, 178]];
  ironShape(st, 'crownBand', band, { rust: 7 });
  for (const [x, y] of [[480, 166], [519, 162], [556, 165]]) rivet(st, [x, y], 2.4);
  // broken-off end dangling at the temple
  ironShape(st, 'crownShard', [[462, 178], [472, 177], [468, 194], [463, 188]], { rust: 3 });
}

/* ============================ SPINE + RIBCAGE ============================ */

const SPINE = { a: [490, 262], c: [468, 372], b: [402, 478] };

function drawSpine(st) {
  const ctx = st.ctx;
  const N = 16;
  for (let i = N - 1; i >= 0; i--) {                 // bottom → top so upper ones overlap
    const t = i / (N - 1);
    const p = qbez(SPINE.a, SPINE.c, SPINE.b, t);
    const tg = qtan(SPINE.a, SPINE.c, SPINE.b, t);
    const w = lerp(12, 25, t), h = lerp(9, 13, t);
    ctx.save();
    ctx.translate(p[0], p[1]); ctx.rotate(Math.atan2(tg[1], tg[0]) + Math.PI / 2);
    const path = (c) => {
      const r = 3.5;
      c.moveTo(-w / 2 + r, -h / 2); c.lineTo(w / 2 - r, -h / 2);
      c.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); c.lineTo(w / 2, h / 2 - r);
      c.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); c.lineTo(-w / 2 + r, h / 2);
      c.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); c.lineTo(-w / 2, -h / 2 + r);
      c.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2); c.closePath();
    };
    drawShape(st, path, [-w / 2, -h / 2, w, h], { lw: 0.85 });
    // transverse process stubs + shading
    ctx.beginPath();
    ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2 + 3, -1);
    ctx.moveTo(-w / 2, 0); ctx.lineTo(-w / 2 - 3, -1);
    ctx.moveTo(-w / 2 + 3, h / 4); ctx.lineTo(w / 2 - 3, h / 4);
    ctx.lineWidth = st.lw * 0.6; ctx.strokeStyle = INK; ctx.stroke();
    ctx.restore();
  }
}

function drawRibcage(st) {
  const ctx = st.ctx, rand = st.rng('ribs');

  // dark thoracic cavity behind the ribs (engraved depth)
  const cavity = [[372, 262], [470, 252], [548, 292], [548, 384], [500, 432], [402, 442], [352, 384], [356, 300]];
  const cp = polyPath(cavity), cb = boundsOf(cavity);
  if (PAINTED) {
    const cg = ctx.createRadialGradient(452, 352, 10, 452, 352, 90);
    cg.addColorStop(0, 'rgba(12,7,4,0.97)'); cg.addColorStop(0.6, 'rgba(24,14,7,0.85)'); cg.addColorStop(1, 'rgba(30,18,9,0)');
    ctx.fillStyle = cg; ctx.fillRect(cb[0], cb[1], cb[2], cb[3]);
  } else {
    ctx.beginPath(); cp(ctx); ctx.fillStyle = BONE_SHADE; ctx.fill();
    hatch(st, st.rng('cavity'), cp, cb, { angle: 62, gap: 2.6, lwMul: 0.5 });
    hatch(st, st.rng('cavity2'), cp, cb, { angle: -28, gap: 4.2, lwMul: 0.4, from: -0.2 });
  }

  drawSpine(st);

  const stern = (t) => lerpP([482, 282], [436, 398], t);
  const NR = 9;

  // ribs: [side, widthBias, endDrop, ctrlRise]
  const ribSet = (side) => {
    for (let i = 0; i < NR; i++) {
      const t = i / (NR - 1);
      const A = stern(t * 0.94 + 0.03);
      const wid = (side < 0 ? 62 : 54) + (side < 0 ? 40 : 38) * Math.sin(Math.PI * (0.12 + 0.78 * t)) - t * 8;
      const ctrl = [A[0] + side * wid * 0.72, A[1] + (side < 0 ? -8 : -18) + t * 4];
      const end = [A[0] + side * wid, A[1] + (side < 0 ? 30 : 12) + t * 8];
      const w = lerp(9.5, 6.5, t);
      const path = (c) => { c.moveTo(A[0], A[1]); c.quadraticCurveTo(ctrl[0], ctrl[1], end[0], end[1]); };
      boneStroke(st, path, w);
      // underside engraving ticks
      ctx.beginPath();
      for (let k = 1; k < 9; k++) {
        const u = k / 9, q = qbez(A, ctrl, end, u), tg = qtan(A, ctrl, end, u);
        const nm = rot90(tg);
        ctx.moveTo(q[0] + nm[0] * (w / 2), q[1] + nm[1] * (w / 2) * 1);
        const e = 3 + rand() * 3;
        ctx.lineTo(q[0] + nm[0] * (w / 2 + e), q[1] + nm[1] * (w / 2 + e));
      }
      ctx.lineWidth = st.lw * 0.45; ctx.strokeStyle = INK; ctx.stroke();
    }
  };
  ribSet(-1);
  ribSet(1);

  // sternum: manubrium + body + xiphoid
  const sternum = (c) => {
    c.moveTo(471, 272); c.lineTo(499, 284); c.lineTo(497, 300);
    c.lineTo(462, 394); c.lineTo(434, 410); c.lineTo(437, 392);
    c.lineTo(452, 330); c.closePath();
  };
  drawShape(st, sternum, [430, 270, 72, 142]);
  hatch(st, st.rng('sternum'), sternum, [430, 270, 72, 142], { angle: 62, gap: 3.2, from: 0.2, to: 1 });
  ctx.beginPath();
  for (let i = 0; i < 4; i++) { const p = stern(0.2 + i * 0.2); ctx.moveTo(p[0] - 14, p[1]); ctx.lineTo(p[0] + 12, p[1] - 3); }
  ctx.lineWidth = st.lw * 0.5; ctx.strokeStyle = INK; ctx.stroke();

  // clavicles
  segment(st, [478, 276], [408, 224], 8);
  segment(st, [490, 276], [575, 279], 8);
}

/* ================================= PELVIS ================================ */

function drawPelvis(st) {
  const ctx = st.ctx;

  // lower pelvic ring (pubis / ischium)
  const ring = (c) => {
    c.moveTo(350, 515);
    c.bezierCurveTo(342, 566, 386, 580, 406, 568);
    c.bezierCurveTo(430, 580, 472, 560, 460, 522);
    c.lineTo(430, 500); c.lineTo(380, 494); c.closePath();
  };
  drawShape(st, ring, [340, 494, 130, 90]);

  // sacrum
  const sacrum = (c) => { c.moveTo(384, 462); c.lineTo(442, 466); c.lineTo(430, 520); c.quadraticCurveTo(410, 540, 396, 522); c.closePath(); };
  drawShape(st, sacrum, [384, 462, 60, 80]);
  hatch(st, st.rng('sacrum'), sacrum, [384, 462, 60, 80], { angle: 55, gap: 3, from: 0, to: 1 });

  // left (viewer) iliac wing – flared crest
  const ilL = (c) => {
    c.moveTo(322, 454);
    c.bezierCurveTo(320, 434, 346, 428, 374, 436);
    c.lineTo(394, 468);
    c.bezierCurveTo(397, 494, 388, 520, 372, 540);
    c.lineTo(352, 522);
    c.bezierCurveTo(334, 506, 322, 482, 322, 454); c.closePath();
  };
  drawShape(st, ilL, [318, 428, 82, 114]);
  hatch(st, st.rng('ilL'), ilL, [318, 428, 82, 114], { angle: 60, gap: 3.4, from: 0.1, to: 1 });
  // crest lip highlight line
  ctx.beginPath(); ctx.moveTo(330, 446); ctx.quadraticCurveTo(350, 438, 372, 444);
  ctx.lineWidth = st.lw * 0.6; ctx.strokeStyle = INK; ctx.stroke();

  // right (viewer) iliac wing
  const ilR = (c) => {
    c.moveTo(436, 464);
    c.bezierCurveTo(452, 452, 476, 452, 485, 470);
    c.bezierCurveTo(490, 492, 480, 520, 462, 536);
    c.lineTo(430, 548);
    c.bezierCurveTo(424, 520, 428, 490, 436, 464); c.closePath();
  };
  drawShape(st, ilR, [424, 448, 68, 102]);
  hatch(st, st.rng('ilR'), ilR, [424, 448, 68, 102], { angle: 70, gap: 3.2, from: 0.0, to: 1 });

  // obturator foramina (holes)
  for (const [cx, cy, rx, ry, a] of [[376, 541, 12, 17, 0.1], [428, 543, 12, 16, -0.1]]) {
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, a, 0, Math.PI * 2);
    ctx.fillStyle = HOLE; ctx.fill();
    ctx.lineWidth = st.lw * 1.1; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx, cy, rx - 3, ry - 3, a, Math.PI * 0.9, Math.PI * 1.9);
    ctx.lineWidth = st.lw * 0.5; ctx.stroke();
  }
  // pubic symphysis
  ctx.beginPath(); ctx.moveTo(404, 566); ctx.lineTo(405, 540);
  ctx.lineWidth = st.lw * 0.8; ctx.stroke();

  stipple(st, st.rng('pelvisSpeck'), ring, [340, 494, 130, 90], 28, 0.7);
}

function drawFoot(st, name, heel, angleDeg, len, flipCurl = 1) {
  const u = dirOf(angleDeg), v = rot90(u);
  const mid = add(heel, mul(u, len * 0.38));
  // tarsals
  knob(st, name + 't0', add(heel, mul(u, 2)), 12);
  knob(st, name + 't1', add(add(heel, mul(u, len * 0.2)), mul(v, 4)), 10.5);
  knob(st, name + 't2', add(add(heel, mul(u, len * 0.34)), mul(v, -3)), 9.5);
  const offs = [-14, -7, 0, 7, 14], toeLens = [11, 11, 10, 9, 8];
  offs.forEach((off, i) => {
    const base = add(mid, mul(v, off * 0.35));
    const ball = add(add(heel, mul(u, len * 0.68)), mul(v, off));
    segment(st, base, ball, 6);
    // toes (2 phalanges, fanned + curled)
    let p = ball, a = angleDeg + off * 1.3;
    for (let k = 0; k < 2; k++) {
      a += 9 * flipCurl;
      const e = add(p, mul(dirOf(a), toeLens[i] * (k ? 0.8 : 1)));
      segment(st, p, e, 5.2 - k * 0.8);
      p = e;
    }
    knob(st, name + 'k' + i, ball, 4.3);
  });
}

function drawFinger(st, name, base, angDeg, lens, curl, w) {
  let p = base, a = angDeg;
  lens.forEach((l, i) => {
    a += curl;
    const e = add(p, mul(dirOf(a), l));
    segment(st, p, e, w * (1 - 0.14 * i));
    knob(st, name + i, p, w * 0.75);
    p = e;
  });
  knob(st, name + 'tip', p, w * 0.5);
}

function drawClawHand(st) {
  const W = [178, 238];
  const up = dirOf(-112), side = rot90(up);           // `side` points toward the thumb
  const C = add(W, mul(up, 5));
  const pt = (o, u) => add(add(C, mul(side, o)), mul(up, u));

  // metacarpals fan out from the wrist (pinky .. index); their heads are the knuckles
  const hand = [
    { nm: 'pinky',  o: -8,  mc: -127, mcLen: 29, a0: -136, lens: [14, 10, 9],  bend: [4, 20, 30], w: 6.6 },
    { nm: 'ring',   o: -3,  mc: -116, mcLen: 35, a0: -120, lens: [18, 13, 10], bend: [2, 16, 28], w: 7.2 },
    { nm: 'middle', o: 2.5, mc: -105, mcLen: 37, a0: -106, lens: [20, 14, 11], bend: [0, 14, 26], w: 7.4 },
    { nm: 'index',  o: 8,   mc: -95,  mcLen: 33, a0: -92,  lens: [18, 13, 10], bend: [-2, 18, 32], w: 7.2 },
  ];
  hand.forEach((f, i) => {
    f.base = pt(f.o, 12);
    f.K = add(f.base, mul(dirOf(f.mc), f.mcLen));
    longBone(st, 'mcL' + i, f.base, f.K, 8.5, 7, { bow: (i - 1.5) * 0.8 });
  });

  // thumb: splayed out to the side, base set into the carpals
  const T0 = pt(10, 8);
  const t1 = add(T0, mul(dirOf(-60), 22)), t2 = add(t1, mul(dirOf(-46), 17)), t3 = add(t2, mul(dirOf(-24), 15));
  longBone(st, 'thMc', T0, t1, 9, 7.5, { bow: 1.5 });
  longBone(st, 'thPx', t1, t2, 7.6, 6.2, { bow: 1 });
  longBone(st, 'thDs', t2, t3, 6.2, 0.9, { bow: -1 });
  knob(st, 'thJ1', t1, 4.6); knob(st, 'thJ2', t2, 3.8);

  // fingers: tapered phalanges that curl progressively into pointed claws
  hand.forEach((f) => {
    let p = f.K, a = f.a0;
    const joints = [f.K];
    f.lens.forEach((l, i) => {
      a += f.bend[i];
      const e = add(p, mul(dirOf(a), l * 1.25));
      const wa = f.w * (1 - 0.17 * i), wb = i === 2 ? 0.9 : f.w * (1 - 0.17 * (i + 1)) * 0.95;
      longBone(st, f.nm + 'Ph' + i, p, e, wa, wb, { bow: i === 2 ? -1.2 : 0.6 });
      joints.push(e); p = e;
    });
    [4.4, 3.5, 2.8].forEach((r, i) => knob(st, f.nm + 'J' + i, joints[i], r));
  });

  // carpals: two staggered rows where the hand meets the wrist
  [[-10, 5], [-3, 2], [4, 3], [10, 7], [-6, 12], [2, 11]].forEach((o, i) => knob(st, 'carpL' + i, pt(o[0], o[1]), 4.7));
}

const BLADE_W = 31;
const BLADE = { a: [478, 30], c: [685, 65], b: [756, 272] };
const GRIP_T = qtan(BLADE.a, BLADE.c, BLADE.b, 1);
const gripPt = (s) => add(add(BLADE.b, mul(GRIP_T, 12)), mul(GRIP_T, s));

function drawScimitar(st) {
  const ctx = st.ctx, rand = st.rng('blade');
  const N = 30, edge = [], back = [], center = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const q = qbez(BLADE.a, BLADE.c, BLADE.b, t);
    const nm = rot90(qtan(BLADE.a, BLADE.c, BLADE.b, t));
    const w = BLADE_W * Math.pow(t, 0.62) * (t > 0.96 ? 1 : 1);
    center.push(q);
    edge.push(add(q, mul(nm, w * 0.45)));    // concave cutting edge (lower-left)
    back.push(add(q, mul(nm, -w * 0.55)));   // thick spine side (upper-right)
  }
  const pts = back.concat(edge.slice().reverse());
  const path = polyPath(pts), bnd = boundsOf(pts);
  const g = ctx.createLinearGradient(478, 30, 756, 272);
  g.addColorStop(0, STEEL_LIGHT); g.addColorStop(0.5, '#3d4146'); g.addColorStop(1, STEEL_DARK);
  drawShape(st, path, bnd, { fill: g, lw: 1.05 });

  // fuller (blood groove) – two parallel lines
  ctx.beginPath();
  for (const off of [-0.12, -0.02]) {
    for (let i = 3; i <= N - 3; i++) {
      const t = i / N, nm = rot90(qtan(BLADE.a, BLADE.c, BLADE.b, t));
      const p = add(center[i], mul(nm, BLADE_W * Math.pow(t, 0.62) * off));
      if (i === 3) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
    }
  }
  ctx.lineWidth = st.lw * 0.5; ctx.strokeStyle = INK; ctx.stroke();

  // cross-hatched reflections: diagonals both ways on the edge half
  ctx.save(); ctx.beginPath(); path(ctx); ctx.clip();
  ctx.beginPath();
  for (let i = 2; i < N; i += 1) {
    const t = i / N;
    const tg = qtan(BLADE.a, BLADE.c, BLADE.b, t), nm = rot90(tg);
    const w = BLADE_W * Math.pow(t, 0.62);
    const q = center[i];
    const a = add(q, mul(nm, w * 0.46));
    const b = add(add(q, mul(nm, -w * 0.02)), mul(tg, -5 - rand() * 4));
    ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
    if (i % 2 === 0) {
      const b2 = add(add(q, mul(nm, w * 0.05)), mul(tg, 6 + rand() * 4));
      ctx.moveTo(a[0], a[1]); ctx.lineTo(b2[0], b2[1]);
    }
  }
  ctx.lineWidth = st.lw * 0.38; ctx.stroke();
  // dense shading along the spine edge
  ctx.beginPath();
  for (let i = 3; i < N; i++) {
    const t = i / N, nm = rot90(qtan(BLADE.a, BLADE.c, BLADE.b, t));
    const w = BLADE_W * Math.pow(t, 0.62);
    const a = add(center[i], mul(nm, -w * 0.56));
    const b = add(center[i], mul(nm, -w * 0.25));
    ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
  }
  ctx.lineWidth = st.lw * 0.5; ctx.stroke();
  // bright glint on the cutting edge
  ctx.beginPath();
  for (let i = 8; i <= N - 6; i++) {
    const t = i / N, nm = rot90(qtan(BLADE.a, BLADE.c, BLADE.b, t));
    const p = add(center[i], mul(nm, BLADE_W * Math.pow(t, 0.62) * 0.33));
    if (i === 8) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
  }
  ctx.strokeStyle = GLINT; ctx.lineWidth = st.lw * (PAINTED ? 0.5 : 0.7); ctx.stroke();
  ctx.restore();

  if (PAINTED) {
    // rust bloom, drips, oil sheen and pitting, clipped to the blade
    ctx.save(); ctx.beginPath(); path(ctx); ctx.clip();
    const R = st.rng('rust');
    for (let i = 0; i < 38; i++) {
      const k = Math.min(N, Math.round((0.05 + R() * 0.95) * N)), t = k / N;
      const nm = rot90(qtan(BLADE.a, BLADE.c, BLADE.b, t)), w = BLADE_W * Math.pow(t, 0.62);
      const p = add(center[k], mul(nm, w * (R() * 0.9 - 0.5)));
      const rr = 5 + R() * 13;
      const g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], rr);
      g.addColorStop(0, 'rgba(150,68,24,0.34)'); g.addColorStop(0.6, 'rgba(110,48,18,0.13)'); g.addColorStop(1, 'rgba(90,40,14,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p[0], p[1], rr, 0, Math.PI * 2); ctx.fill();
      if (R() < 0.5) {   // rust streak running down from the blotch
        ctx.beginPath(); ctx.moveTo(p[0], p[1]);
        ctx.lineTo(p[0] + (R() - 0.3) * 6, p[1] + 10 + R() * 26);
        ctx.strokeStyle = 'rgba(120,52,18,0.38)'; ctx.lineWidth = 0.7 + R() * 1.3; ctx.stroke();
      }
    }
    // faint oil sheen along the flat
    ctx.beginPath();
    for (let i = 4; i <= N - 2; i++) {
      const t = i / N, nm = rot90(qtan(BLADE.a, BLADE.c, BLADE.b, t));
      const p = add(center[i], mul(nm, BLADE_W * Math.pow(t, 0.62) * 0.2));
      if (i === 4) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
    }
    const sg = ctx.createLinearGradient(478, 30, 756, 272);
    sg.addColorStop(0, 'rgba(120,124,128,0.0)'); sg.addColorStop(0.25, 'rgba(120,124,128,0.20)');
    sg.addColorStop(0.5, 'rgba(110,112,116,0.14)'); sg.addColorStop(0.75, 'rgba(110,112,116,0.12)'); sg.addColorStop(1, 'rgba(120,124,128,0)');
    ctx.strokeStyle = sg; ctx.lineWidth = BLADE_W * 0.16; ctx.stroke();
    // pitting
    ctx.fillStyle = 'rgba(10,6,4,0.5)'; ctx.beginPath();
    for (let i = 0; i < 90; i++) {
      const k = Math.round(R() * N), t = k / N, nm = rot90(qtan(BLADE.a, BLADE.c, BLADE.b, t));
      const p = add(center[k], mul(nm, BLADE_W * Math.pow(t, 0.62) * (R() - 0.5)));
      ctx.moveTo(p[0] + 0.9, p[1]); ctx.arc(p[0], p[1], 0.5 + R() * 0.9, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.restore();

    // chipped cutting edge: bite notches out of the silhouette
    const NR = st.rng('nicks');
    for (const k of [8, 13, 19, 24]) {
      const t = k / N, tg = qtan(BLADE.a, BLADE.c, BLADE.b, t), nm = rot90(tg);
      const e = edge[k], d = 3 + NR() * 3, dep = 3.5 + NR() * 3.5;
      const A = add(add(e, mul(tg, -d)), mul(nm, 3)), B = add(add(e, mul(tg, d * 0.6)), mul(nm, 3));
      const Cp = add(add(e, mul(tg, (NR() - 0.5) * d)), mul(nm, -dep));
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(Cp[0], Cp[1]); ctx.lineTo(B[0], B[1]); ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.beginPath(); ctx.moveTo(add(e, mul(tg, -d))[0], add(e, mul(tg, -d))[1]); ctx.lineTo(Cp[0], Cp[1]); ctx.lineTo(add(e, mul(tg, d * 0.6))[0], add(e, mul(tg, d * 0.6))[1]);
      ctx.lineWidth = st.lw * 0.8; ctx.strokeStyle = INK; ctx.stroke();
    }
  }

  // habaki collar
  const hb = polyPath([add(BLADE.b, mul(rot90(GRIP_T), 12)), add(BLADE.b, mul(rot90(GRIP_T), -14)),
    add(add(BLADE.b, mul(rot90(GRIP_T), -13)), mul(GRIP_T, 12)), add(add(BLADE.b, mul(rot90(GRIP_T), 11)), mul(GRIP_T, 12))]);
  drawShape(st, hb, boundsOf([BLADE.b, gripPt(0)], 16), { fill: STEEL_DARK });

  // guard: small ring (painted) or crossguard with curled ends (engraving)
  const gc = add(BLADE.b, mul(GRIP_T, 8)), gn = rot90(GRIP_T);
  if (PAINTED) {
    ctx.save(); ctx.translate(gc[0], gc[1]); ctx.rotate(Math.atan2(gn[1], gn[0]));
    const ring = (c) => c.ellipse(0, 0, 29, 12, 0, 0, Math.PI * 2);
    ctx.beginPath(); ring(ctx); ctx.strokeStyle = INK; ctx.lineWidth = 8 + st.lw * 1.7; ctx.stroke();
    const rg = ctx.createLinearGradient(0, -12, 0, 12);
    rg.addColorStop(0, '#5d6165'); rg.addColorStop(0.45, '#33373b'); rg.addColorStop(1, '#17191b');
    ctx.beginPath(); ring(ctx); ctx.strokeStyle = rg; ctx.lineWidth = 8; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -0.5, 29, 12, 0, Math.PI * 1.1, Math.PI * 1.9);
    ctx.strokeStyle = 'rgba(150,156,162,0.4)'; ctx.lineWidth = 1.2; ctx.stroke();
    const GR = st.rng('guardRust');
    ctx.fillStyle = 'rgba(150,66,22,0.7)'; ctx.beginPath();
    for (let i = 0; i < 16; i++) { const a2 = GR() * Math.PI * 2; ctx.moveTo(Math.cos(a2) * 29 + 1.6, Math.sin(a2) * 12); ctx.arc(Math.cos(a2) * 29, Math.sin(a2) * 12, 0.8 + GR() * 1.8, 0, Math.PI * 2); }
    ctx.fill();
    ctx.restore();
  } else {
  const gA = add(gc, mul(gn, 40)), gB = add(gc, mul(gn, -40));
  boneStroke(st, (c) => { c.moveTo(gA[0], gA[1]); c.lineTo(gB[0], gB[1]); }, 8, '#7d8389');
  for (const p of [gA, gB]) {
    ctx.beginPath(); ctx.arc(p[0], p[1], 6, 0, Math.PI * 2);
    ctx.fillStyle = '#7d8389'; ctx.fill(); ctx.lineWidth = st.lw; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); ctx.arc(p[0], p[1], 2.2, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
  }
  ctx.beginPath(); // engraved ticks on guard
  for (let s = -30; s <= 30; s += 6) { const p = add(gc, mul(gn, s)); ctx.moveTo(p[0], p[1] - 1); ctx.lineTo(p[0] + 1.5, p[1] + 3.5); }
  ctx.lineWidth = st.lw * 0.4; ctx.strokeStyle = INK; ctx.stroke();

  }

  // grip (tsuka) – cross-hatched wrap
  const g0 = gripPt(0), g1 = gripPt(108), gnn = rot90(GRIP_T), gw = 8.5;
  const grip = polyPath([add(g0, mul(gnn, gw)), add(g1, mul(gnn, gw)), add(g1, mul(gnn, -gw)), add(g0, mul(gnn, -gw))]);
  const gb = boundsOf([add(g0, mul(gnn, gw)), add(g1, mul(gnn, -gw))]);
  drawShape(st, grip, gb, { fill: WRAP_DARK, lw: 1.05 });
  ctx.save(); ctx.beginPath(); grip(ctx); ctx.clip();
  ctx.beginPath();
  for (let s = 0; s < 108; s += 7) {
    const c0 = gripPt(s);
    const a1 = add(c0, mul(gnn, -gw)), b1 = add(gripPt(s + 7), mul(gnn, gw));
    const a2 = add(c0, mul(gnn, gw)), b2 = add(gripPt(s + 7), mul(gnn, -gw));
    ctx.moveTo(a1[0], a1[1]); ctx.lineTo(b1[0], b1[1]);
    ctx.moveTo(a2[0], a2[1]); ctx.lineTo(b2[0], b2[1]);
  }
  ctx.strokeStyle = CORD_HI; ctx.lineWidth = st.lw * 0.55; ctx.stroke();
  ctx.restore();
  // pommel
  const pm = gripPt(112);
  if (PAINTED) rivet(st, add(gripPt(60), [0, 0]), 2.2);
  ctx.beginPath(); ctx.ellipse(pm[0], pm[1], 10.5, 8, Math.atan2(GRIP_T[1], GRIP_T[0]) + Math.PI / 2, 0, Math.PI * 2);
  ctx.fillStyle = POMMEL; ctx.fill(); ctx.lineWidth = st.lw * 1.1; ctx.strokeStyle = INK; ctx.stroke();
}

function drawGrippingHand(st) {
  const W = [752, 342];
  const N = rot90(GRIP_T), M = mul(N, -1);
  // carpals
  [[-6, 8], [4, 2], [-2, -6]].forEach((o, i) => knob(st, 'carpR' + i, add(W, o), 8.5));
  // four fingers curling across the grip
  for (let i = 0; i < 4; i++) {
    const c = gripPt(24 + i * 13);
    const k0 = add(c, mul(N, 17));
    const k1 = add(c, mul(M, 2));
    const k2 = add(add(c, mul(M, 15)), mul(GRIP_T, 4));
    segment(st, add(W, [4, -8]), k0, 5.2);                  // metacarpal
    segment(st, k0, k1, 5.6);
    segment(st, k1, k2, 4.8);
    knob(st, 'gk' + i, k0, 4.8);
    knob(st, 'gj' + i, k1, 4.2);
    knob(st, 'gt' + i, k2, 3.4);
  }
  // thumb hooked on the other side
  const t0 = add(W, [-2, -4]), t1 = add(gripPt(30), mul(N, 12)), t2 = add(gripPt(18), mul(M, 3));
  segment(st, t0, t1, 6); segment(st, t1, t2, 5);
  knob(st, 'thumbR1', t1, 4.6); knob(st, 'thumbR2', t2, 3.6);
}

function drawCloth(st) {
  const ctx = st.ctx, R = st.rng('cloth');
  // [anchor x, anchor y, width, length, sway]
  const strips = [
    [326, 506, 17, 150, -6], [342, 520, 14, 112, 3], [356, 532, 12, 78, -2],
    [452, 540, 14, 96, 4], [466, 532, 17, 148, 8], [480, 522, 12, 104, 12],
    [400, 568, 11, 52, 1], [334, 514, 13, 176, -13], [474, 538, 13, 168, 16], [490, 528, 10, 120, 18],
  ];
  for (let [x0, y0, w, len, sway] of strips) {
    sway += st.cs(len, x0);
    const steps = 9, L = [], Rr = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, ww = w * 1.7 * (1 - 0.25 * t) * (0.85 + R() * 0.3);
      const cx = x0 + sway * t * t + st.cl(t, len, x0) + (R() - 0.5) * 2;
      L.push([cx - ww / 2 - (i > 5 ? R() * 3 : 0), y0 + len * t * 0.96]);
      Rr.push([cx + ww / 2 + (i > 5 ? R() * 3 : 0), y0 + len * t * 0.96 + (R() - 0.5) * 6]);
    }
    const tip = [x0 + sway + (R() - 0.5) * 4, y0 + len + 10 + R() * 8];
    const pts = L.concat([tip], Rr.slice().reverse());
    const path = polyPath(pts), bnd = boundsOf(pts);
    const g = ctx.createLinearGradient(0, y0, 0, y0 + len);
    g.addColorStop(0, '#2c2722'); g.addColorStop(0.5, '#14110e'); g.addColorStop(1, '#0a0807');
    drawShape(st, path, bnd, { fill: g, lw: 0.7 });
    ctx.save(); ctx.beginPath(); path(ctx); ctx.clip();
    ctx.beginPath();
    for (let k = 0; k < 4; k++) {   // woven fold lines
      const fx = x0 - w / 2 + R() * w;
      ctx.moveTo(fx, y0 + 4); ctx.lineTo(fx + sway * 0.8 + (R() - 0.5) * 4, y0 + len);
    }
    ctx.strokeStyle = 'rgba(150,138,118,0.22)'; ctx.lineWidth = 0.8; ctx.stroke();
    ctx.restore();
    // frayed threads along the torn hem
    ctx.beginPath();
    for (let k = 0; k < 20; k++) {
      const p = lerpP(L[steps], Rr[steps], R());
      ctx.moveTo(p[0], p[1] + 2); ctx.lineTo(p[0] + (R() - 0.5) * 8, p[1] + 8 + R() * 20);
    }
    ctx.strokeStyle = 'rgba(24,20,16,0.85)'; ctx.lineWidth = 0.8; ctx.stroke();
  }
  // a rusted rivet where the cloth is pinned at each hip
  rivet(st, [343, 513], 2.8); rivet(st, [468, 534], 2.8);
}

const LEAN_PIVOT = [410, 490], LEAN = -0.09;            // upper body leans forward (to screen left)
const leanPt = (p) => {
  const c = Math.cos(LEAN), s = Math.sin(LEAN), dx = p[0] - LEAN_PIVOT[0], dy = p[1] - LEAN_PIVOT[1];
  return [LEAN_PIVOT[0] + dx * c - dy * s, LEAN_PIVOT[1] + dx * s + dy * c];
};

/** Battered dark iron plate: pitted gradient, rust blooms, scratches, pale worn edge. */
function ironShape(st, name, pts, o = {}) {
  const ctx = st.ctx, R = st.rng(name), bnd = boundsOf(pts), path = polyPath(pts);
  const g = ctx.createLinearGradient(bnd[0], bnd[1], bnd[0] + bnd[2] * 0.4, bnd[1] + bnd[3]);
  g.addColorStop(0, '#464a4e'); g.addColorStop(0.45, '#2b2d30'); g.addColorStop(1, '#141517');
  drawShape(st, path, bnd, { fill: g });
  ctx.save(); ctx.beginPath(); path(ctx); ctx.clip();
  for (let i = 0; i < (o.rust === undefined ? 6 : o.rust); i++) {
    const x = bnd[0] + R() * bnd[2], y = bnd[1] + R() * bnd[3], r = 5 + R() * 10;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, 'rgba(146,74,32,0.6)'); rg.addColorStop(1, 'rgba(146,74,32,0)');
    ctx.fillStyle = rg; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const x = bnd[0] + R() * bnd[2], y = bnd[1] + R() * bnd[3], a = R() * Math.PI, l = 3 + R() * 8;
    ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
  }
  ctx.strokeStyle = 'rgba(150,152,155,0.32)'; ctx.lineWidth = 0.6; ctx.stroke();
  ctx.restore();
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i <= Math.ceil(pts.length / 2); i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.strokeStyle = 'rgba(150,153,158,0.55)'; ctx.lineWidth = st.lw * 0.45; ctx.stroke();
}

const crackLine = (st, pts, w = 0.7) => {
  const c = st.ctx; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.lineWidth = st.lw * w; c.strokeStyle = INK; c.stroke();
};

/** One small spiked pauldron on the sword shoulder. */
function drawPauldron(st) {
  const sp = [[[566, 270], [581, 268], [573, 234]], [[585, 272], [600, 282], [621, 252]], [[598, 292], [606, 306], [634, 293]]];
  sp.forEach((p, i) => ironShape(st, 'pSpike' + i, p, { rust: 1 }));
  ironShape(st, 'pauldron', [[540, 284], [551, 265], [576, 258], [599, 270], [609, 293], [601, 316], [578, 318], [559, 309], [546, 299]], { rust: 8 });
  // overlapping lames
  crackLine(st, [[547, 292], [572, 282], [604, 284]], 0.55);
  crackLine(st, [[552, 305], [578, 297], [606, 302]], 0.55);
  crackLine(st, [[585, 262], [588, 274], [582, 284], [587, 292]], 0.8);   // crack
  for (const p of [[556, 276], [586, 266], [598, 287], [566, 311]]) rivet(st, p, 2.4);
}

/** Cracked rusted vambrace riveted onto the raised forearm. */
function drawVambrace(st) {
  const E = [272, 352], W = [178, 238], d = sub(W, E), n = unit(rot90(d));
  const at = (t, k) => add(add(E, mul(d, t)), mul(n, k));
  const pts = [at(0.2, 15), at(0.45, 14), at(0.7, 12), at(0.7, -12), at(0.46, -15), at(0.2, -15)];
  ironShape(st, 'vambrace', pts, { rust: 9 });
  crackLine(st, [at(0.36, 14), at(0.42, 5), at(0.37, -3), at(0.46, -15)], 0.9);   // split plate
  crackLine(st, [at(0.62, 12), at(0.6, 3)], 0.6);
  for (const [t, k] of [[0.25, 10], [0.25, -10], [0.64, 8], [0.64, -8]]) rivet(st, at(t, k), 2.4);
}

/** Dented knee plate strapped to the planted leg. */
function drawKneePlate(st) {
  const ctx = st.ctx;
  ironShape(st, 'kneePlate', [[299, 724], [322, 714], [343, 727], [346, 752], [327, 770], [304, 757], [297, 739]], { rust: 7 });
  const dg = ctx.createRadialGradient(322, 744, 1, 322, 744, 16);
  dg.addColorStop(0, 'rgba(0,0,0,0.5)'); dg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = dg; ctx.beginPath(); ctx.arc(322, 744, 16, 0, Math.PI * 2); ctx.fill();       // dent
  crackLine(st, [[322, 716], [318, 730], [324, 742], [319, 756]], 0.8);
  crackLine(st, [[302, 740], [312, 744]], 0.5);
  for (const p of [[308, 730], [335, 733], [310, 754], [334, 757]]) rivet(st, p, 2.5);
}

/** Rusted chainmail scraps hanging from the ribs. */
function drawChainmail(st) {
  const ctx = st.ctx;
  const patch = (name, pts) => {
    const bnd = boundsOf(pts), path = polyPath(pts), R = st.rng(name);
    drawShape(st, path, bnd, { fill: '#1d1f21', lw: 0.8 });
    ctx.save(); ctx.beginPath(); path(ctx); ctx.clip();
    ctx.lineWidth = 0.7;
    for (let y = bnd[1]; y < bnd[1] + bnd[3]; y += 4.4) {
      const off = Math.round((y - bnd[1]) / 4.4) % 2 ? 2.5 : 0;
      ctx.beginPath();
      for (let x = bnd[0] + off; x < bnd[0] + bnd[2]; x += 5) { ctx.moveTo(x + 2.2, y); ctx.arc(x, y, 2.2, 0, Math.PI * 2); }
      ctx.strokeStyle = 'rgba(128,126,120,0.55)'; ctx.stroke();
    }
    for (let i = 0; i < 6; i++) {                                    // rust bloom
      const x = bnd[0] + R() * bnd[2], y = bnd[1] + R() * bnd[3], r = 5 + R() * 9;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(150,76,34,0.5)'); g.addColorStop(1, 'rgba(150,76,34,0)');
      ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.restore();
  };
  patch('mailL', [[360, 394], [434, 402], [440, 446], [430, 476], [420, 456], [408, 490], [394, 462], [380, 480], [368, 446]]);
  patch('mailR', [[478, 368], [542, 358], [548, 404], [538, 424], [526, 406], [514, 436], [500, 410], [488, 424]]);
  for (const p of [[372, 398], [424, 403], [490, 369], [536, 362]]) rivet(st, p, 2.4);
}

/** Frayed leather belt with a buckle and a loose tail. */
function drawBelt(st) {
  const ctx = st.ctx, R = st.rng('belt');
  const path = (c) => {
    c.moveTo(316, 484); c.quadraticCurveTo(405, 504, 496, 488); c.lineTo(498, 504);
    c.quadraticCurveTo(405, 521, 318, 501); c.closePath();
  };
  const g = ctx.createLinearGradient(0, 484, 0, 520);
  g.addColorStop(0, '#a78659'); g.addColorStop(0.5, '#6f5333'); g.addColorStop(1, '#33241a');
  ctx.beginPath(); path(ctx); ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = st.lw; ctx.strokeStyle = INK; ctx.stroke();
  ctx.save(); ctx.beginPath(); path(ctx); ctx.clip();
  ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(318, 492); ctx.quadraticCurveTo(405, 512, 497, 496);
  ctx.strokeStyle = 'rgba(210,190,150,0.45)'; ctx.lineWidth = 0.8; ctx.stroke(); ctx.setLineDash([]);
  ctx.restore();
  // frayed edge fibres
  ctx.beginPath();
  for (let i = 0; i < 26; i++) {
    const t = R(), x = 318 + t * 178, y = 501 + 17 * Math.sin(Math.PI * t) * 0.9 - 2 + t * -1;
    ctx.moveTo(x, y); ctx.lineTo(x + (R() - 0.5) * 3, y + 3 + R() * 5);
  }
  ctx.strokeStyle = 'rgba(70,50,30,0.85)'; ctx.lineWidth = 0.7; ctx.stroke();
  // loose tail (swings with inertia)
  ctx.save(); ctx.translate(420, 509); ctx.rotate(st.tail || 0); ctx.translate(-420, -509);
  const tail = [[413, 509], [427, 509], [431, 552], [428, 572], [421, 563], [418, 578], [412, 560]];
  ctx.beginPath(); polyPath(tail)(ctx); ctx.fillStyle = '#6b4f30'; ctx.fill();
  ctx.lineWidth = st.lw * 0.8; ctx.strokeStyle = INK; ctx.stroke();
  ctx.restore();
  // iron buckle
  ctx.beginPath(); ctx.rect(394, 491, 22, 19); ctx.fillStyle = '#2f3134'; ctx.fill();
  ctx.lineWidth = st.lw * 0.8; ctx.stroke();
  ctx.beginPath(); ctx.rect(399, 496, 12, 9); ctx.fillStyle = '#6d4a2c'; ctx.fill(); ctx.stroke();
  rivet(st, [398, 494], 1.8); rivet(st, [412, 507], 1.8);
}

/* ============================== PAINT EFFECTS ============================ */

const JOINTS = [[398, 228], [565, 290], [272, 352], [622, 438], [752, 342], [322, 522], [470, 548],
  [316, 733], [552, 728], [178, 903], [540, 940], [490, 262], [520, 262], [406, 500], [430, 520]];

/** Weathering + lighting painted onto already-drawn pixels only (source-atop). */
function weatherTex(L, st) {
  const R = st.rng('weather');
  const W = SKELETON_SIZE.width, H = SKELETON_SIZE.height;
  L.save();
  L.globalCompositeOperation = 'source-atop';

  // 1. dull brown staining + soot blotches
  for (let i = 0; i < 260; i++) {
    const x = R() * W, y = 80 + R() * 920, r = 8 + R() * 28, soot = R() < 0.45;
    const g = L.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, soot ? 'rgba(14,12,10,0.36)' : 'rgba(78,60,38,0.36)'); g.addColorStop(1, 'rgba(60,45,30,0)');
    L.fillStyle = g; L.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // 2. dried mud + grime packed into the joints
  for (const jp of JOINTS) {
    const [x, y] = jp;
    for (let k = 0; k < 5; k++) {
      const px = x + (R() - 0.5) * 20, py = y + (R() - 0.5) * 20, r = 8 + R() * 12, mud = k % 2 === 0;
      const g = L.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, mud ? 'rgba(66,50,32,0.7)' : 'rgba(16,10,6,0.55)'); g.addColorStop(1, 'rgba(26,14,6,0)');
      L.fillStyle = g; L.fillRect(px - r, py - r, r * 2, r * 2);
    }
  }
  // 3. mud + soot in the rib gaps and spine (rib cage is leaned with the upper body)
  for (let i = 0; i < 90; i++) {
    const p = [372 + R() * 170, 270 + R() * 160], r = 4 + R() * 8, mud = R() < 0.45;
    const g = L.createRadialGradient(p[0], p[1], 0, p[0], p[1], r);
    g.addColorStop(0, mud ? 'rgba(62,46,30,0.55)' : 'rgba(12,8,5,0.5)'); g.addColorStop(1, 'rgba(18,9,4,0)');
    L.fillStyle = g; L.fillRect(p[0] - r, p[1] - r, r * 2, r * 2);
  }
  // 4. drip stains: grey-brown on the long bones, rust-orange seeping from the metal
  L.lineCap = 'round';
  for (let i = 0; i < 50; i++) {
    const x = 160 + R() * 620, y = 120 + R() * 800, len = 14 + R() * 46;
    const g = L.createLinearGradient(x, y, x, y + len);
    g.addColorStop(0, 'rgba(62,46,28,0.45)'); g.addColorStop(1, 'rgba(62,46,28,0)');
    L.strokeStyle = g; L.lineWidth = 1 + R() * 2.4;
    L.beginPath(); L.moveTo(x, y); L.lineTo(x + (R() - 0.5) * 3, y + len); L.stroke();
  }
  const metal = [[585, 316], [575, 300], [600, 306], [232, 330], [215, 300], [250, 340], [322, 766], [308, 756], [336, 760],
    [405, 512], [418, 556], [316, 712], [290, 790]];
  const upper = (p) => p;
  for (const m of metal) {
    const p = upper(m);
    for (let k = 0; k < 4; k++) {
      const x = p[0] + (R() - 0.5) * 26, y = p[1] + R() * 6, len = 16 + R() * 54;
      const g = L.createLinearGradient(x, y, x, y + len);
      g.addColorStop(0, 'rgba(150,72,26,0.62)'); g.addColorStop(1, 'rgba(150,72,26,0)');
      L.strokeStyle = g; L.lineWidth = 1.2 + R() * 2.6;
      L.beginPath(); L.moveTo(x, y); L.lineTo(x + (R() - 0.5) * 4, y + len); L.stroke();
    }
  }
  // 5. pitting, chips and micro-scratches
  L.fillStyle = 'rgba(20,10,4,0.65)'; L.beginPath();
  for (let i = 0; i < 3200; i++) { const x = R() * W, y = R() * H, r = 0.35 + R() * 0.8; L.moveTo(x + r, y); L.arc(x, y, r, 0, Math.PI * 2); }
  L.fill();
  L.fillStyle = 'rgba(245,232,200,0.28)'; L.beginPath();
  for (let i = 0; i < 900; i++) { const x = R() * W, y = R() * H, r = 0.3 + R() * 0.6; L.moveTo(x + r, y); L.arc(x, y, r, 0, Math.PI * 2); }
  L.fill();
  L.lineWidth = 0.6;
  for (const [col, n] of [['rgba(250,240,215,0.22)', 150], ['rgba(20,10,4,0.30)', 150]]) {
    L.strokeStyle = col; L.beginPath();
    for (let i = 0; i < n; i++) {
      const x = R() * W, y = R() * H, a = R() * Math.PI, l = 3 + R() * 9;
      L.moveTo(x, y); L.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    }
    L.stroke();
  }

  L.restore();
}

/** Cool rim light on the upper and right-hand silhouette edges. */
function weatherLight(L) {
  const W = SKELETON_SIZE.width, H = SKELETON_SIZE.height;
  L.save();
  L.globalCompositeOperation = 'source-atop';
  // 6. soft overhead key light: warm on top, falling into deep shadow below
  let g = L.createLinearGradient(0, 90, 0, 1020);
  g.addColorStop(0, 'rgba(225,222,214,0.10)'); g.addColorStop(0.4, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.38)');
  L.fillStyle = g; L.fillRect(-600, -600, 3600, 3600);
  // 7. ambient occlusion: darken toward the centre-line of the figure (inner torso / crotch)
  g = L.createRadialGradient(440, 470, 40, 440, 470, 320);
  g.addColorStop(0, 'rgba(0,0,0,0.16)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  L.fillStyle = g; L.fillRect(-600, -600, 3600, 3600);
  L.restore();
}
function rimLight(layer, L, makeCanvas, r) {
  const pw = layer.width, ph = layer.height;
  const pass = (dx, dy, col, alpha) => {
    const t = makeCanvas(pw, ph), c = t.getContext('2d');
    c.drawImage(layer, 0, 0);
    c.globalCompositeOperation = 'destination-out';
    c.drawImage(layer, dx * r, dy * r);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = col; c.fillRect(0, 0, pw, ph);
    L.save(); L.setTransform(1, 0, 0, 1, 0, 0);
    L.globalCompositeOperation = 'source-atop'; L.globalAlpha = alpha;
    L.drawImage(t, 0, 0);
    L.restore();
  };
  pass(0, 2, '#cfcbc0', 0.16);    // faint neutral top-edge catch light (no coloured rim)
}


/* ====================== 2D AFFINE HELPERS ([a,b,c,d,e,f] as canvas) ====================== */

const I3 = [1, 0, 0, 1, 0, 0];
const mm = (A, B) => [
  A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1],
  A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3],
  A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
const trans = (x, y) => [1, 0, 0, 1, x, y];
const rotM = (a) => [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0];
const rotAbout = (p, a) => mm(trans(p[0], p[1]), mm(rotM(a), trans(-p[0], -p[1])));
const ap = (M, p) => [M[0] * p[0] + M[2] * p[1] + M[4], M[1] * p[0] + M[3] * p[1] + M[5]];
const segM = (a, b, na, nb) =>
  mm(trans(na[0] - a[0], na[1] - a[1]),
     rotAbout(a, Math.atan2(nb[1] - na[1], nb[0] - na[0]) - Math.atan2(b[1] - a[1], b[0] - a[0])));
const angOf = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
const rotv = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];

/* ================================ RIG DATA ================================ */

const FRAMES = 48, FPS = 24;
const FRAME_SIZE = Object.freeze({ width: 1600, height: 1650 });
const CAM = { x: 170, y: 560 };                       // design space -> frame offset
const ANCHOR = Object.freeze({ x: 410 + CAM.x, y: 985 + CAM.y });   // feet pivot (ready stance)

const PELV = [405, 500], NECK = [495, 255];
const ARM_C = { S: [398, 228], E: [272, 352], W: [178, 238] };   // claw (off-hand) arm rest joints
const ARM_S = { S: [565, 290], E: [622, 438], W: [752, 342] };   // sword arm rest joints
const LEGS = {
  L: { H: [322, 522], J: [316, 740], A: [178, 903], heel: [170, 914], phi0: 52, len: 104 },   // rear leg (knee plate)
  R: { H: [470, 548], J: [552, 738], A: [540, 940], heel: [526, 950], phi0: 14, len: 112 },   // front leg
};

/* ================================ KEYFRAMES ================================ */
/* fields: pelvis x,y,rot | torso rot (abs, art rest = -0.09) | head rot (world) | jaw
           sword wrist x,y + blade rot | claw wrist x,y + hand flex | rear ball x,y,angle | front ball x,y,angle */
const FLD = ['px', 'py', 'pr', 'tr', 'hw', 'jaw', 'wx', 'wy', 'sa', 'cx', 'cy', 'ca', 'rbx', 'rby', 'rphi', 'fbx', 'fby', 'fphi'];
const EASE = {
  lin: (t) => t,
  io: (t) => t * t * (3 - 2 * t),
  in: (t) => Math.pow(t, 2.2),
  out: (t) => 1 - Math.pow(1 - t, 2.4),
  back: (t) => { const c = 1.5; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
};
const READY = [20, 45, 0, 0.12, 0.05, 0, 700, 520, 1.2, 600, 380, 0, 213, 970, 50, 600, 968, 14];
const K = (f, ease, v, arc) => ({ f, ease, v, arc });
const KEYS = [
  K(0, 'lin', READY),
  K(3, 'lin', READY),
  // wind-up: slow, menacing
  K(16, 'io', [-45, 58, -0.03, -0.30, -0.02, 5, 380, 40, -0.15, 560, 340, 0.1, 213, 970, 56, 600, 968, 22], [110, -20]),
  // brief hold at the peak
  K(21, 'lin', [-48, 60, -0.03, -0.31, -0.02, 6, 378, 38, -0.17, 560, 342, 0.1, 213, 970, 57, 600, 968, 24]),
  // strike: explosive
  K(22.5, 'in', [-30, 62, 0, -0.12, 0.0, 8, 620, 90, 0.55, 590, 330, 0.1, 213, 970, 58, 650, 900, 0]),
  K(23.75, 'lin', [60, 80, 0.03, 0.26, 0.1, 14, 840, 330, 2.0, 600, 330, 0.0, 213, 970, 60, 710, 940, 6]),
  K(25, 'out', [130, 95, 0.05, 0.50, 0.15, 26, 860, 700, 2.97, 560, 420, -0.2, 213, 970, 66, 740, 968, 10]),
  // impact: body compresses, jaw snapped open
  K(26.5, 'out', [136, 108, 0.05, 0.54, 0.17, 28, 866, 716, 3.0, 556, 430, -0.2, 213, 970, 68, 742, 968, 10]),
  K(29, 'io', [132, 104, 0.05, 0.52, 0.16, 22, 866, 716, 3.0, 556, 430, -0.2, 213, 970, 68, 742, 968, 10]),
  // recovery: drag the blade back, rise to ready
  K(35, 'io', [100, 90, 0.03, 0.40, 0.12, 8, 800, 735, 2.8, 580, 420, -0.1, 213, 970, 62, 742, 968, 10]),
  K(41, 'io', [55, 62, 0.01, 0.24, 0.08, 2, 740, 600, 2.0, 590, 400, 0, 213, 970, 54, 680, 968, 12]),
  K(45, 'io', READY),
  K(47, 'lin', READY),
];

function samplePose(tn) {
  const f = Math.max(0, Math.min(1, tn)) * (FRAMES - 1);
  let i = 0;
  while (i < KEYS.length - 2 && f > KEYS[i + 1].f) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const u = Math.max(0, Math.min(1, (f - a.f) / (b.f - a.f))), e = EASE[b.ease](u);
  const P = { f };
  FLD.forEach((k, j) => { P[k] = a.v[j] + (b.v[j] - a.v[j]) * e; });
  if (b.arc) { const bump = 4 * e * (1 - e); P.wx += b.arc[0] * bump; P.wy += b.arc[1] * bump; }
  if (f > 16 && f < 22.2) {                               // bones tremble during the held peak
    const env = Math.min(1, (f - 16) / 1.2) * Math.min(1, (22.2 - f) / 0.8);
    P.wx += Math.sin(f * 7.3) * 1.8 * env; P.wy += Math.cos(f * 6.1) * 1.8 * env;
    P.tr += Math.sin(f * 8.1) * 0.006 * env; P.jaw += Math.sin(f * 9.0) * 1.4 * env;
    P.cx += Math.sin(f * 5.7) * 1.5 * env; P.py += Math.sin(f * 6.7) * 1.2 * env;
  }
  return P;
}

/* ================================== RIG ==================================== */

function ik2(S, T, l1, l2, sgn) {
  const dx = T[0] - S[0], dy = T[1] - S[1];
  const d = Math.max(Math.abs(l1 - l2) + 1, Math.min(Math.hypot(dx, dy), l1 + l2 - 0.5));
  const a = Math.atan2(dy, dx);
  const A = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const E = [S[0] + Math.cos(a + sgn * A) * l1, S[1] + Math.sin(a + sgn * A) * l1];
  const u = unit([dx, dy]);
  return { E, W: [S[0] + u[0] * d, S[1] + u[1] * d] };
}

function legRig(side, hip, B, phi) {
  const R = LEGS[side], l1 = vlen(sub(R.J, R.H)), l2 = vlen(sub(R.A, R.J));
  const oLocal = rotv(sub(R.A, R.heel), -rad(R.phi0));
  const heel0 = sub(B, mul(dirOf(phi), R.len * 0.68));
  const ankle0 = add(heel0, rotv(oLocal, rad(phi)));
  // two-bone IK, knee bends toward +x (the facing direction)
  const dx = ankle0[0] - hip[0], dy = ankle0[1] - hip[1], d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.5);
  const a = Math.atan2(dy, dx) - Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const k = [hip[0] + Math.cos(a) * l1, hip[1] + Math.sin(a) * l1];
  const dd = Math.atan2(ankle0[1] - k[1], ankle0[0] - k[0]);
  const end = [k[0] + Math.cos(dd) * l2, k[1] + Math.sin(dd) * l2];
  const heel = sub(end, rotv(oLocal, rad(phi)));
  return {
    thigh: segM(R.H, R.J, hip, k), shin: segM(R.J, R.A, k, end),
    foot: mm(trans(heel[0] - R.heel[0], heel[1] - R.heel[1]), rotAbout(R.heel, rad(phi - R.phi0))),
    ball: B, ankle: end, knee: k,
  };
}

function rig(P) {
  const Tp = mm(trans(P.px, P.py), rotAbout(PELV, P.pr));
  const Tt = mm(Tp, rotAbout(LEAN_PIVOT, P.tr - P.pr));
  const Th = mm(Tt, rotAbout(NECK, P.hw - P.tr));
  const out = { Tp, Tt, Th };
  // claw (off-hand) arm
  {
    const r = ARM_C, S = ap(Tt, r.S), s = ik2(S, [P.cx, P.cy], vlen(sub(r.E, r.S)), vlen(sub(r.W, r.E)), -1);
    const fa = angOf(s.E, s.W) - angOf(r.E, r.W);
    out.claw = { S, E: s.E, W: s.W, upper: segM(r.S, r.E, S, s.E), fore: segM(r.E, r.W, s.E, s.W),
      hand: mm(trans(s.W[0] - r.W[0], s.W[1] - r.W[1]), rotAbout(r.W, fa + P.ca)) };
  }
  // sword arm + weapon (blade and gripping hand are one rigid piece pivoting at the wrist)
  {
    const r = ARM_S, S = ap(Tt, r.S), s = ik2(S, [P.wx, P.wy], vlen(sub(r.E, r.S)), vlen(sub(r.W, r.E)), 1);
    const ua = angOf(S, s.E) - angOf(r.S, r.E);
    out.sword = { S, E: s.E, W: s.W, upper: segM(r.S, r.E, S, s.E), fore: segM(r.E, r.W, s.E, s.W),
      weapon: mm(trans(s.W[0] - r.W[0], s.W[1] - r.W[1]), rotAbout(r.W, P.sa)),
      pauldron: mm(Tt, rotAbout(r.S, 0.35 * (ua - P.tr))) };
  }
  out.legR = legRig('R', ap(Tp, LEGS.R.H), [P.fbx, P.fby], P.fphi);
  out.legL = legRig('L', ap(Tp, LEGS.L.H), [P.rbx, P.rby], P.rphi);
  return out;
}

/* blade outline in rest space (for the motion smear) */
const BLADE_POLY = (() => {
  const N = 30, edge = [], back = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, q = qbez(BLADE.a, BLADE.c, BLADE.b, t), nm = rot90(qtan(BLADE.a, BLADE.c, BLADE.b, t));
    const w = BLADE_W * Math.pow(t, 0.62);
    edge.push(add(q, mul(nm, w * 0.45))); back.push(add(q, mul(nm, -w * 0.55)));
  }
  return back.concat(edge.slice().reverse());
})();
const weaponAt = (tn) => rig(samplePose(tn)).sword.weapon;
const tipAt = (tn) => ap(weaponAt(tn), BLADE.a);
const FRAME_T = (f) => f / (FRAMES - 1);
const IMPACT_F = 25, STOMP_F = 25;

/* ============================== SECOND-ORDER MOTION ======================== */

function pelvisVel(f) {                                   // design units per frame
  const e = 0.25, a = samplePose(FRAME_T(f - e)), b = samplePose(FRAME_T(f + e));
  return [(b.px - a.px) / (2 * e), (b.py - a.py) / (2 * e)];
}
const clampN = (v, m) => Math.max(-m, Math.min(m, v));
function clothFns(f) {
  // each node lags the pelvis: lower on the strip = older velocity, so the cloth whips and trails
  const lag = (u) => pelvisVel(f - 1.6 * u);
  return {
    cs: (len, x0) => clampN(-1.5 * pelvisVel(f - 0.8)[0] + 3 * Math.sin(f * 0.21 + x0 / 45), 40),
    cl: (t, len) => clampN(-1.1 * lag(t)[0] * t * (len / 120), 46) + Math.sin(f * 0.35 + t * 3 + len / 50) * 1.2 * t,
    tail: clampN(-0.020 * pelvisVel(f - 1.2)[0], 0.8),
  };
}

/* ================================== FX ===================================== */

function drawSmear(c, f) {
  const sp = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => weaponAt(FRAME_T(f - 1.1 + k * 1.1 / 7)));
  const a0 = samplePose(FRAME_T(f - 1.1)).sa, a1 = samplePose(FRAME_T(f)).sa;
  const speed = Math.min(1, Math.abs(a1 - a0) / 0.5);
  if (speed < 0.15) return;
  c.save();
  sp.forEach((M, k) => {
    const al = speed * 0.5 * Math.pow((k + 1) / sp.length, 2.2);
    c.beginPath();
    BLADE_POLY.forEach((p, i) => { const q = ap(M, p); if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); });
    c.closePath(); c.fillStyle = `rgba(214,224,232,${al * 0.55})`; c.fill();
  });
  // bright streak following the tip
  const tips = sp.map((M) => ap(M, BLADE.a));
  for (let k = 1; k < tips.length; k++) {
    c.beginPath(); c.moveTo(tips[k - 1][0], tips[k - 1][1]); c.lineTo(tips[k][0], tips[k][1]);
    c.lineCap = 'round'; c.strokeStyle = `rgba(235,242,248,${speed * 0.85 * k / tips.length})`;
    c.lineWidth = 2 + 7 * k / tips.length; c.stroke();
  }
  c.restore();
}

function dustPuff(c, x, y, r, a) {
  if (a <= 0.01) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(150,138,118,${a})`); g.addColorStop(0.6, `rgba(118,108,92,${a * 0.55})`); g.addColorStop(1, 'rgba(100,92,80,0)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 6.3); c.fill();
}

function drawImpactFx(c, f, seed) {
  const age = f - IMPACT_F;
  if (age < 0 || age > 16) return;
  const tip = tipAt(FRAME_T(IMPACT_F));
  const gx = tip[0] - 20, gy = Math.min(tip[1], 985) + 4;
  const R = mulberry32(hashSeed(seed, 'impact'));
  for (let i = 0; i < 12; i++) {                          // small dust burst
    const ang = -Math.PI * (0.05 + 0.9 * R()), sp = 3 + 9 * R();
    const t = Math.pow(age, 0.8), x = gx + Math.cos(ang) * sp * t * 1.5 + (R() - 0.5) * 20, y = gy + Math.sin(ang) * sp * t * 0.55 - 4 * age * R();
    dustPuff(c, x, y, 12 + 22 * R() + age * 2.4, 0.5 * Math.max(0, 1 - age / 15));
  }
  c.save(); c.lineCap = 'round';
  for (let i = 0; i < 20; i++) {                          // sparks
    const ang = -Math.PI * (0.06 + 0.88 * R()), sp = 9 + 20 * R(), life = 6 + 8 * R();
    if (age > life) continue;
    const vx = Math.cos(ang) * sp, vy = Math.sin(ang) * sp;
    const px = gx + vx * age, py = gy + vy * age + 0.9 * age * age;
    const vx2 = vx, vy2 = vy + 1.8 * age, l = 0.55;
    c.beginPath(); c.moveTo(px, py); c.lineTo(px - vx2 * l, py - vy2 * l);
    c.strokeStyle = `rgba(255,${190 + 50 * R() | 0},${90 + 90 * R() | 0},${1 - age / life})`; c.lineWidth = 1.6 + 1.6 * (1 - age / life); c.stroke();
  }
  c.restore();
  if (age < 2.5) {                                        // flash at the contact point
    const g = c.createRadialGradient(gx, gy - 6, 0, gx, gy - 6, 46);
    g.addColorStop(0, `rgba(255,238,190,${0.8 * (1 - age / 2.5)})`); g.addColorStop(1, 'rgba(255,200,120,0)');
    c.fillStyle = g; c.beginPath(); c.arc(gx, gy - 6, 46, 0, 6.3); c.fill();
  }
}

function drawStompFx(c, f, rg, seed) {
  const age = f - STOMP_F;
  if (age < 0 || age > 12) return;
  const R = mulberry32(hashSeed(seed, 'stomp'));
  for (let i = 0; i < 6; i++) {
    const dir = i % 2 ? 1 : -1, t = Math.pow(age, 0.75);
    dustPuff(c, rg.ball[0] + 40 + dir * (10 + 20 * R()) * t * 0.9, 980 - 3 * age * R(), 10 + 12 * R() + age * 1.6, 0.4 * Math.max(0, 1 - age / 11));
  }
}

/* ================================== MAIN =================================== */

function renderAttack(ctx, options = {}) {
  const o = { x: 0, y: 0, scale: 1, lineWidth: 2.3, seed: 1337, background: true, style: 'painted', layerScale: 1, fx: true, draft: false, ...options };
  setTheme('painted');
  const fr = o.frame !== undefined ? o.frame : (o.t !== undefined ? o.t * (FRAMES - 1) : 0);
  const tn = FRAME_T(fr);
  const P = samplePose(tn), G = rig(P), cf = clothFns(fr);
  const W = FRAME_SIZE.width, H = FRAME_SIZE.height, r = o.layerScale;
  const makeCanvas = o.canvasFactory || ((w, h) => {
    if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
    const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
  });
  const cam = [r, 0, 0, r, CAM.x * r, CAM.y * r];
  const Mv = makeCanvas(Math.round(W * r), Math.round(H * r)), M = Mv.getContext('2d');
  const Pv = makeCanvas(Math.round(W * r), Math.round(H * r)), Pc = Pv.getContext('2d');
  const setM = (c, T) => { const m = mm(cam, T || I3); c.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]); };
  const mk = (c, ex) => Object.assign({ ctx: c, lw: o.lineWidth, seed: o.seed >>> 0, rng(name) { return mulberry32(hashSeed(this.seed, name)); } }, ex);
  for (const c of [M, Pc]) { c.lineJoin = 'round'; c.lineCap = 'round'; }

  // paint one rigid piece in its own local space, weather it there, then stack it
  const block = (T, fn, ex) => {
    Pc.setTransform(1, 0, 0, 1, 0, 0); Pc.clearRect(0, 0, Pv.width, Pv.height);
    Pc.save(); setM(Pc, T); fn(mk(Pc, ex));
    if (!o.draft) weatherTex(Pc, mk(Pc));
    Pc.restore();
    M.setTransform(1, 0, 0, 1, 0, 0); M.drawImage(Pv, 0, 0);
  };

  // ---- legs (rear leg is behind the front leg, as in the art)
  const legBlocks = (side, g) => {
    const L = side === 'L', Rt = LEGS[side], H = Rt.H, A = Rt.A, J = Rt.J;
    block(g.thigh, (st) => {
      const fem = longBone(st, 'femur' + side, H, L ? [316, 733] : [552, 728], L ? 19 : 18, L ? 17 : 16, { bow: L ? 6 : -5 });
      if (L) band(st, 'bandThigh', fem.at(0.8), 0, 30, 9);
      else { const p = fem.at(0.42), t = fem.tan(0.42); band(st, 'ringFemur', p, Math.atan2(t[1], t[0]) * 180 / Math.PI + 90, 26, 9); }
      knob(st, 'hip' + side, H, L ? 15 : 14);
    });
    block(g.shin, (st) => {
      const KT = L ? [314, 750] : [552, 748];
      if (L) { const d = sub(A, KT), m = unit(rot90(d)); longBone(st, 'fibulaL', add(add(KT, mul(d, .1)), mul(m, 22)), add(A, mul(m, 16)), 8, 9, { bow: 2 }); }
      else longBone(st, 'fibulaR', add(KT, [-20, 22]), add(A, [-17, -8]), 8, 9, { bow: -2 });
      longBone(st, 'tibia' + side, KT, A, 16, 12, { bow: L ? 4 : 3 });
      const y = L ? 737 : 732;
      knob(st, 'condA' + side, [J[0] - 7, y], 14); knob(st, 'condB' + side, [J[0] + 8, y], 13);
      if (L) { knob(st, 'patellaL', [319, 742], 10.5); drawKneePlate(st); }
    });
    block(g.foot, (st) => { drawFoot(st, 'foot' + side, Rt.heel, Rt.phi0, Rt.len, 1); knob(st, 'ankle' + side, A, 12); });
  };

  // ---- background + contact shadows
  ctx.save();
  ctx.translate(o.x, o.y); ctx.scale(o.scale, o.scale);
  if (o.background) { ctx.fillStyle = typeof o.background === 'string' ? o.background : '#35383d'; ctx.fillRect(0, 0, W, H); }
  const shadow = (bx, lift, rx) => {
    const k = 1 - Math.min(0.7, lift / 160);
    ctx.save(); ctx.translate(bx + CAM.x, 984 + CAM.y); ctx.scale(1, 0.15);
    const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, rx * k);
    gr.addColorStop(0, `rgba(0,0,0,${0.62 * k})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, rx * k, 0, 6.3); ctx.fill(); ctx.restore();
  };
  shadow(G.legR.ball[0] - 10, 968 - P.fby, 130); shadow(G.legL.ball[0] + 10, 970 - P.rby, 120);
  { const hx = P.px + 405; shadow(hx, 0, 210); }

  // ---- figure, back to front
  legBlocks('R', G.legR); legBlocks('L', G.legL);
  block(G.Tt, (st) => drawRibcage(st));
  block(G.Tp, (st) => drawPelvis(st));
  block(G.Tt, (st) => drawChainmail(st));
  block(G.Tp, (st) => drawBelt(st), { tail: cf.tail });
  block(G.Tp, (st) => drawCloth(st), { cs: cf.cs, cl: cf.cl });
  block(G.sword.weapon, (st) => drawScimitar(st));
  // claw (off) arm
  const C = G.claw, rc = ARM_C;
  block(C.upper, (st) => {
    const hum = longBone(st, 'humL', rc.S, rc.E, 17, 14, { bow: -5 });
    knob(st, 'shL', rc.S, 14);
    const p = hum.at(0.5), tg = hum.tan(0.5); band(st, 'bandHum', p, Math.atan2(tg[1], tg[0]) * 180 / Math.PI + 90, 24, 10);
  });
  block(C.fore, (st) => {
    const d = sub(rc.W, rc.E), n = unit(rot90(d));
    longBone(st, 'ulnaL', add(rc.E, mul(n, 3)), add(rc.W, mul(n, 3)), 9, 7, { bow: 6 });
    longBone(st, 'radL', add(rc.E, mul(n, -6)), add(rc.W, mul(n, -6)), 8, 8, { bow: 4 });
    knob(st, 'elL', rc.E, 13); knob(st, 'wrL', rc.W, 8.5);
    const fp = lerpP(rc.E, rc.W, 0.8), ft = unit(d);
    band(st, 'bandWrist', fp, Math.atan2(ft[1], ft[0]) * 180 / Math.PI + 90, 17, 8);
    drawVambrace(st);
  });
  block(C.hand, (st) => drawClawHand(st));
  // sword arm
  const S = G.sword, rs = ARM_S;
  block(S.upper, (st) => { longBone(st, 'humR', rs.S, rs.E, 17, 14, { bow: 4 }); knob(st, 'shR', rs.S, 14); });
  block(S.fore, (st) => {
    const d = sub(rs.W, rs.E), n = unit(rot90(d));
    longBone(st, 'ulnaR', add(rs.E, mul(n, 3)), add(rs.W, mul(n, 3)), 9, 7, { bow: -5 });
    longBone(st, 'radR', add(rs.E, mul(n, -6)), add(rs.W, mul(n, -6)), 8, 8, { bow: -3 });
    knob(st, 'elR', rs.E, 13); knob(st, 'wrR', rs.W, 8.5);
  });
  block(S.pauldron, (st) => drawPauldron(st));
  block(S.weapon, (st) => drawGrippingHand(st));
  block(G.Th, (st) => drawSkull(st), { jaw: Math.max(0, P.jaw) });

  // ---- light + rim on the whole figure, then effects
  M.setTransform(1, 0, 0, 1, 0, 0);
  if (!o.draft) { setM(M); weatherLight(M); M.setTransform(1, 0, 0, 1, 0, 0); }
  rimLight(Mv, M, makeCanvas, r);
  if (o.fx) {
    setM(M);
    drawSmear(M, fr);
    drawStompFx(M, fr, G.legR, o.seed >>> 0);
    drawImpactFx(M, fr, o.seed >>> 0);
    M.setTransform(1, 0, 0, 1, 0, 0);
  }
  ctx.drawImage(Mv, 0, 0, W, H);
  ctx.restore();
}

/** Pose bounds helper: furthest points reached by blade / hands / feet (design space), for framing checks. */
function poseExtent(f) {
  const P = samplePose(FRAME_T(f)), G = rig(P), pts = [];
  BLADE_POLY.forEach((p) => pts.push(ap(G.sword.weapon, p)));
  pts.push(G.claw.W, G.legR.ankle, G.legL.ankle, G.legR.ball, G.legL.ball, ap(G.Th, [510, 100]));
  return pts.map((p) => [p[0] + CAM.x, p[1] + CAM.y]);
}

const api = { render: renderAttack, SIZE: FRAME_SIZE, FRAMES, FPS, ANCHOR, poseExtent, samplePose };
root.SkeletonAttackArt = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;

})(typeof window !== 'undefined' ? window : globalThis);
