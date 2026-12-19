/* ==============================================================
   render-biyeon-fx2.js — 비연 폭풍 이펙트 강화 (render-biyeon-fx.js 의 상승 기류 · 폭풍의 눈 위에 덧그림) + 번개 공용 도구
   · 모양만 담당 (판정·피해 없음). 세기·개수는 config-biyeon.js BIYEON_FX 로 조절 (배율, 0 = 끔, on:false = 기술 전체 끔)
   · drawBiyeonFx2Floor : 바닥 구간(main.js, drawBiyeonEyeFloor 바로 뒤) — 상승 기류 · 폭풍의 눈의 바닥/기둥/구름 이펙트
   · drawBiyeonFx2Front : 캐릭터 위(main.js, drawBiyeonFront 바로 뒤) — 앞쪽 나뭇잎 · 폭풍우 · 화면 번쩍임 · 비네트
   · 공용: fx2Lightning(가지 치는 번개) · fx2Impact(땅에 닿는 충격파·불꽃) — render-field.js 의 랜덤 번개도 이걸 씀
   · 입자는 '월드에 고정된 칸(cell)' 마다 해시로 만들어서, 카메라가 움직여도 미끄러지지 않고 화면 안에 보이는 것만 그림
   ============================================================== */
"use strict";

const fx2Q = () => bfxQ() * (typeof BIYEON_FX !== 'undefined' && BIYEON_FX.quality != null ? BIYEON_FX.quality : 1);
function fx2H(a, b, c){   // 정수 3개 → 0~1 해시
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
const fx2Count = (d, a, b, c) => Math.floor(d) + (fx2H(a, b, c + 99) < d - Math.floor(d) ? 1 : 0);
function fx2Perim(u, X, Y, W, H){   // 사각형 둘레(시계 방향, 왼쪽 위에서 시작) u(px) 지점
  const per = 2 * (W + H); u = ((u % per) + per) % per;
  if (u < W) return [X + u, Y]; u -= W;
  if (u < H) return [X + W, Y + u]; u -= H;
  if (u < W) return [X + W - u, Y + H]; u -= W;
  return [X, Y + H - u];
}

/* ---------- 스프라이트 (빛기둥) ---------- */
const fx2Sprites = {};
function fx2Beam(kind){   // 아래가 진하고 위로 사라지는 부드러운 빛기둥
  if (fx2Sprites[kind]) return fx2Sprites[kind];
  const C = { cyan: '150,225,255', violet: '190,140,255', red: '255,90,70', white: '255,255,255', pink: '255,110,180', gold: '255,215,110' }[kind];
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d');
  const hg = g.createLinearGradient(0, 0, 64, 0); hg.addColorStop(0, 'rgba(' + C + ',0)'); hg.addColorStop(.5, 'rgba(' + C + ',1)'); hg.addColorStop(1, 'rgba(' + C + ',0)');
  g.fillStyle = hg; g.fillRect(0, 0, 64, 256);
  g.globalCompositeOperation = 'destination-in';
  const vg = g.createLinearGradient(0, 0, 0, 256); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(.55, 'rgba(0,0,0,.45)'); vg.addColorStop(1, 'rgba(0,0,0,1)');
  g.fillStyle = vg; g.fillRect(0, 0, 64, 256);
  return fx2Sprites[kind] = c;
}
function fx2BeamAt(kind, x, bottomY, w, h, a){ if (a <= .01) return; ctx.globalAlpha = Math.min(1, a); ctx.drawImage(fx2Beam(kind), x - w / 2, bottomY - h, w, h); ctx.globalAlpha = 1; }

/* ==============================================================
   번개 (가지 치는 번개 · 땅에 닿는 충격파)
   ============================================================== */
const FX2_TINT = {
  blue:   { glow: 'rgba(80,130,255,',  mid: 'rgba(150,190,255,', hot: 'rgba(255,255,255,', rgb: '160,195,255' },
  violet: { glow: 'rgba(150,80,255,',  mid: 'rgba(195,145,255,', hot: 'rgba(255,248,255,', rgb: '195,150,255' },
  warm:   { glow: 'rgba(255,110,90,',  mid: 'rgba(255,175,145,', hot: 'rgba(255,255,255,', rgb: '255,175,135' },
};
function fx2Path(x0, y0, x1, y1, seed, rough, levels){   // 중점 변위로 만든 들쭉날쭉한 경로
  let pts = [[x0, y0], [x1, y1]], off = Math.hypot(x1 - x0, y1 - y0) * rough;
  const sd = Math.floor(seed * 7) | 0;
  for (let L = 0; L < levels; L++) {
    const out = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, o = (fx2H(sd, L * 131 + i, 3) * 2 - 1) * off;
      out.push([(a[0] + b[0]) / 2 - dy / l * o, (a[1] + b[1]) / 2 + dx / l * o], b);
    }
    pts = out; off *= .55;
  }
  return pts;
}
function fx2Poly(p){ ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]); }
/* 번개 한 줄기 (x0,y0 → x1,y1). a = 밝기 0~1, s = 굵기 배율. o: {branches 가지 수, sub 가지의 가지 확률, rough, tint, branchLen} */
function fx2Lightning(x0, y0, x1, y1, seed, a, s, o){
  if (a <= .01) return;
  o = o || {};
  const T = FX2_TINT[o.tint || 'blue'], lo = typeof lowSpec !== 'undefined' && lowSpec, sd = Math.floor(seed * 7) | 0;
  const main = fx2Path(x0, y0, x1, y1, seed, o.rough || .12, lo ? 5 : 7), len = Math.hypot(x1 - x0, y1 - y0), th = Math.atan2(y1 - y0, x1 - x0);
  const polys = [{ p: main, w: 1 }], nb = Math.round((o.branches == null ? 4 : o.branches) * (lo ? .4 : 1));
  for (let j = 0; j < nb; j++) {
    const idx = Math.min(main.length - 2, Math.floor(main.length * (.16 + .66 * fx2H(sd, j, 11)))), p = main[idx];
    const side = fx2H(sd, j, 12) < .5 ? -1 : 1, ang = th + side * (.35 + .75 * fx2H(sd, j, 13)), bl = len * (.1 + .17 * fx2H(sd, j, 14)) * (o.branchLen || 1);
    const bp = fx2Path(p[0], p[1], p[0] + Math.cos(ang) * bl, p[1] + Math.sin(ang) * bl, seed + j * 17.3, .16, 4);
    polys.push({ p: bp, w: .55 });
    if (!lo && o.sub && fx2H(sd, j, 15) < o.sub) {
      const q = bp[Math.floor(bp.length * .45)], a2 = ang + side * (.4 + .5 * fx2H(sd, j, 16));
      polys.push({ p: fx2Path(q[0], q[1], q[0] + Math.cos(a2) * bl * .55, q[1] + Math.sin(a2) * bl * .55, seed + j * 29.7, .18, 3), w: .3 });
    }
  }
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.globalCompositeOperation = 'lighter';
  const layers = lo ? [[6, T.mid, .5], [2, T.hot, 1]] : [[24, T.glow, .12], [11, T.glow, .26], [4.8, T.mid, .75], [2, T.hot, 1]];
  for (const [lw, col, al] of layers) {
    ctx.strokeStyle = col + Math.min(1, al * a) + ')';
    for (const q of polys) { ctx.lineWidth = Math.max(.6, lw * s * q.w); fx2Poly(q.p); ctx.stroke(); }
  }
  ctx.restore();
}
/* 땅에 닿는 자리: 번쩍임 · 충격파 고리 · 튀는 불꽃 · 흙먼지. age = 내리친 뒤 지난 시간(초), s = 크기 배율 */
function fx2Impact(x, y, s, age, seed, o){
  o = o || {};
  const T = FX2_TINT[o.tint || 'blue'], lo = typeof lowSpec !== 'undefined' && lowSpec, sd = Math.floor(seed * 7) | 0;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const fa = Math.max(0, 1 - age / .38);
  if (fa > 0) { ctx.save(); ctx.translate(x, y); ctx.scale(1, .5); bfxPuff('mist', 0, 0, 150 * s, .95 * fa); bfxPuff('violet', 0, 0, 210 * s, .35 * fa); ctx.restore(); }
  for (let i = 0; i < (lo ? 1 : 2); i++) {
    const e = bClamp01((age - i * .09) / .5); if (e <= 0 || e >= 1) continue;
    const r = 20 + (190 + i * 90) * s * (1 - Math.pow(1 - e, 2.4));
    ctx.strokeStyle = 'rgba(' + T.rgb + ',' + (.7 * (1 - e)) + ')'; ctx.lineWidth = (6 - 5 * e) * Math.max(.7, s);
    ctx.beginPath(); ctx.ellipse(x, y, r, r * .5, 0, 0, Math.PI * 2); ctx.stroke();
  }
  if (!lo && age < .75) {
    const n = o.big ? 22 : 12; ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const ang = fx2H(sd, i, 21) * Math.PI * 2, v = (110 + 300 * fx2H(sd, i, 22)) * s, v0 = (150 + 260 * fx2H(sd, i, 23)) * s, t = age, t0 = Math.max(0, age - .035);
      const P = (tt) => [x + Math.cos(ang) * v * tt, y + Math.sin(ang) * v * tt * .4 - v0 * tt + 560 * tt * tt];
      const A = P(t0), B = P(t), al = Math.max(0, 1 - age / .75);
      ctx.strokeStyle = (i % 3 ? 'rgba(255,240,210,' : 'rgba(' + T.rgb + ',') + al + ')'; ctx.lineWidth = 1.7;
      ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke();
    }
  }
  ctx.restore();
  if (!lo && age < .9) {   // 흙먼지
    for (let i = 0; i < 3; i++) { const u = age / .9, dx = (fx2H(sd, i, 31) - .5) * 90 * s; bfxPuff('dark', x + dx * (.4 + u), y - 14 * s - u * 34 * s, (26 + 30 * u) * s, .34 * (1 - u)); }
  }
}
/* 번개 슬롯: 초당 rate 개의 후보 중 chance 확률로 침. 한 번 치면 번쩍(1) → 잠깐 꺼짐 → 되받아침 → 잦아듦. {k 밝기, seed, age 시작 뒤 초} / 안 치면 null */
function fx2Strike(now, rate, salt, chance){
  const t = now * rate + salt * .37, slot = Math.floor(t), ph = t - slot;
  if (fx2H(slot, salt, 1) > chance || ph >= .9) return null;
  const k = ph < .12 ? 1 : ph < .2 ? 1 - (ph - .12) / .08 * .7 : ph < .38 ? .3 + .65 * Math.min(1, (ph - .2) / .06) : .95 * Math.pow(1 - (ph - .38) / .52, 1.6);
  return k > .01 ? { k, seed: slot * 7 + salt * 131, age: ph / rate, slot } : null;
}

/* ---------- 월드 고정 칸 순회 ---------- */
// 사각형(화면 좌표 rx,ry,rw,rh)과 보이는 화면이 겹치는 칸마다 fn(gx, gy, ox, oy) 호출 (ox,oy = 칸 왼쪽 위의 화면 좌표). padB = 아래쪽으로 더 볼 길이(올라오는 입자용)
function fx2Cells(rx, ry, rw, rh, cx, cy, vb, cell, padB, fn){
  const x0 = Math.max(rx, -cell), x1 = Math.min(rx + rw, vb.w + cell), y0 = Math.max(ry, -cell), y1 = Math.min(ry + rh, vb.h + padB);
  if (x1 <= x0 || y1 <= y0) return;
  const a0 = Math.floor((x0 + cx) / cell), a1 = Math.floor((x1 + cx) / cell), b0 = Math.floor((y0 + cy) / cell), b1 = Math.floor((y1 + cy) / cell);
  for (let gy = b0; gy <= b1; gy++) for (let gx = a0; gx <= a1; gx++) fn(gx, gy, gx * cell - cx, gy * cell - cy);
}
const fx2In = (x, y, S) => x >= S[0] && x <= S[0] + S[2] && y >= S[1] && y <= S[1] + S[3] && (!S.ell || bfxEllDist(x, y, S.ell) > 12);   // S.ell 이 있으면(타원 구역) 타원 안쪽은 제외

/* ---------- 나뭇잎 · 깃털 ---------- */
function fx2Leaf(x, y, sz, rot, col, a){
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = a; ctx.fillStyle = col;
  ctx.beginPath(); ctx.moveTo(-sz, 0); ctx.quadraticCurveTo(0, -sz * .62, sz, 0); ctx.quadraticCurveTo(0, sz * .62, -sz, 0); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-sz * .8, 0); ctx.lineTo(sz * .8, 0); ctx.stroke();
  ctx.restore();
}
function fx2Feather(x, y, sz, rot, a){
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(235,245,255,.9)'; ctx.beginPath(); ctx.moveTo(-sz, 0); ctx.quadraticCurveTo(0, -sz * .3, sz, 0); ctx.quadraticCurveTo(0, sz * .3, -sz, 0); ctx.fill();
  ctx.restore();
}

/* ==============================================================
   ⑤ 상승 기류
   ============================================================== */
function fx2UpLeaves(strips, cx, cy, vb, now, dens, scale, aMul){   // 소용돌이치며 올라가는 나뭇잎 · 깃털 · 빛 알갱이
  const cell = 120;
  for (const S of strips) fx2Cells(S[0], S[1], S[2], S[3], cx, cy, vb, cell, 360, (gx, gy, ox, oy) => {
    const n = fx2Count(dens, gx, gy, 1);
    for (let j = 0; j < n; j++) {
      const h = (k) => fx2H(gx * 31 + j, gy, k), bx = ox + h(3) * cell, by = oy + h(4) * cell;
      if (!fx2In(bx, by, S)) continue;
      const u = (now * (.16 + .2 * h(1)) + h(2)) % 1, rise = 190 + 230 * h(5), ang = now * (1.3 + 1.7 * h(6)) + h(7) * 6.28, rad = (8 + 34 * u) * (.6 + h(8));
      const px = bx + Math.cos(ang) * rad, py = by - u * rise + Math.sin(ang) * rad * .3, a = Math.sin(Math.PI * u) * aMul;
      if (px < -30 || px > vb.w + 30 || py < -30 || py > vb.h + 30) continue;
      const t = (j + gx + gy) & 3, sz = (5 + 5 * h(9)) * scale, rot = now * (2 + 3 * h(10)) + h(11) * 6.28;
      if (t === 0) fx2Leaf(px, py, sz, rot, '#5fbf5a', a * .85);
      else if (t === 1) fx2Leaf(px, py, sz, rot, '#a8e07a', a * .8);
      else if (t === 2) fx2Feather(px, py, sz * 1.2, rot, a * .85);
      else { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(200,245,255,' + a + ')'; ctx.beginPath(); ctx.arc(px, py, 1.4 + 1.6 * h(12), 0, 6.3); ctx.fill(); ctx.restore(); }
    }
  });
}
function fx2UpRibbons(strips, cx, cy, vb, now, dens, p){   // 위로 휘감아 오르는 바람 리본
  const cell = 120; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const S of strips) fx2Cells(S[0], S[1], S[2], S[3], cx, cy, vb, cell, 320, (gx, gy, ox, oy) => {
    const n = fx2Count(dens, gx, gy, 5);
    for (let j = 0; j < n; j++) {
      const h = (k) => fx2H(gx * 17 + j, gy, 40 + k), bx = ox + h(1) * cell, by = oy + h(2) * cell;
      if (!fx2In(bx, by, S)) continue;
      const head = (now * (.22 + .25 * h(3)) + h(4)) % 1, tail = .38, H = 250 + 130 * h(5), ph = h(6) * 6.28, dir = h(7) < .5 ? -1 : 1, pts = [];
      for (let i = 0; i <= 9; i++) { const v = Math.max(0, head - tail * (1 - i / 9)); pts.push([bx + Math.sin(v * 6 + ph + now * 1.4 * dir) * (14 + 34 * v) * dir, by - v * H]); }
      if (pts[9][1] > vb.h + 40 || pts[0][1] < -40 || pts[0][0] < -80 || pts[0][0] > vb.w + 80) continue;
      const col = h(8) < .4 ? '205,175,255' : '160,235,255';
      for (const [lw, al] of [[9, .1], [4, .22], [1.6, .6]]) { ctx.strokeStyle = 'rgba(' + col + ',' + al * p + ')'; ctx.lineWidth = lw; fx2Poly(pts); ctx.stroke(); }
    }
  });
  ctx.restore();
}
function fx2UpBeams(strips, cx, cy, vb, now, dens, kind, amp){   // 바닥에서 하늘로 솟는 빛기둥
  const cell = 200; ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const S of strips) fx2Cells(S[0], S[1], S[2], S[3], cx, cy, vb, cell, 520, (gx, gy, ox, oy) => {
    if (fx2H(gx, gy, 60) > dens) return;
    const bx = ox + fx2H(gx, gy, 61) * cell, by = oy + fx2H(gx, gy, 62) * cell; if (!fx2In(bx, by, S)) return;
    const w = (28 + 40 * fx2H(gx, gy, 63)) * biyeonScale, h = (210 + 220 * fx2H(gx, gy, 64)) * (.8 + .2 * biyeonScale);
    const a = amp * (.5 + .5 * Math.sin(now * (1.6 + fx2H(gx, gy, 65)) + fx2H(gx, gy, 66) * 6.28));
    if (bx < -80 || bx > vb.w + 80 || by - h > vb.h || by < -10) return;
    fx2BeamAt(kind === 'warn' ? 'red' : fx2H(gx, gy, 67) < .35 ? 'violet' : 'cyan', bx, by, w, h, a);
    if (kind !== 'warn') fx2BeamAt('white', bx, by, w * .3, h * .85, a * .8);
  });
  ctx.restore();
}
function fx2Comets(X, Y, W, H, tx, ty, now, n, p){   // 테두리 띠 가운데를 따라 달리는 빛의 혜성
  const rx = X + tx * .5, ry = Y + ty * .5, rw = W - tx, rh = H - ty, per = 2 * (rw + rh); if (rw < 10 || rh < 10) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  for (let j = 0; j < n; j++) {
    const dir = j % 2 ? -1 : 1, sp = 760 + 160 * (j % 3), u = (((now * sp * dir + j * per / n) % per) + per) % per, L = 420 * (.8 + .2 * biyeonScale);
    const hd = fx2Perim(u, rx, ry, rw, rh), cyan = j % 2 === 0;
    ctx.setLineDash([L, per]);
    for (const [f, lw, al] of [[1, 15, .09], [1, 5, .22], [.6, 3.4, .5], [.28, 2, .95]]) {
      ctx.lineDashOffset = dir > 0 ? (L * f) - u : -u; ctx.setLineDash([L * f, per]);
      ctx.strokeStyle = 'rgba(' + (cyan ? '170,235,255' : '215,185,255') + ',' + al * p + ')'; ctx.lineWidth = lw; ctx.strokeRect(rx, ry, rw, rh);
    }
    ctx.setLineDash([]);
    if (hd[0] > -80 && hd[0] < vb_w() + 80 && hd[1] > -80 && hd[1] < vb_h() + 80) { bfxPuff('mist', hd[0], hd[1], 52, .85 * p); bfxPuff(cyan ? 'mist' : 'violet', hd[0], hd[1], 22, 1); }
  }
  ctx.restore();
}
const vb_w = () => bfxViewBox().w, vb_h = () => bfxViewBox().h;

function fx2WallEdges(ix, iy, iw, ih, cx, cy, vb, cell, fn){   // 안쪽 벽(즉사선) 4변을 월드 고정 칸으로 나눠 fn(gx, px, py, tx, ty, nx, ny, edge) 호출. (tx,ty)=변 방향, (nx,ny)=벽에서 안쪽(전투 구역 쪽)
  const edges = [[ix, iy, 1, 0, 0, 1, iw], [ix, iy + ih, 1, 0, 0, -1, iw], [ix, iy, 0, 1, 1, 0, ih], [ix + iw, iy, 0, 1, -1, 0, ih]];
  edges.forEach((E, ei) => {
    const horiz = E[2] === 1;
    if (horiz && (E[1] < -60 || E[1] > vb.h + 60)) return; if (!horiz && (E[0] < -60 || E[0] > vb.w + 60)) return;
    const base = horiz ? cx : cy, from = horiz ? E[0] : E[1], to = from + E[6], vmin = horiz ? -cell : -cell, vmax = (horiz ? vb.w : vb.h) + cell;
    const s0 = Math.max(from, vmin), s1 = Math.min(to, vmax); if (s1 <= s0) return;
    for (let g = Math.floor((s0 + base) / cell); g <= Math.floor((s1 + base) / cell); g++) {
      const pos = g * cell - base; if (pos < from || pos > to) continue;
      fn(g * 4 + ei, horiz ? pos : E[0], horiz ? E[1] : pos, E[2], E[3], E[4], E[5], ei);
    }
  });
}
function fx2UpArcs(ix, iy, iw, ih, cx, cy, vb, now, dens, p){   // 즉사선 벽을 타고 튀는 전기 아크
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  fx2WallEdges(ix, iy, iw, ih, cx, cy, vb, 80, (g, px, py, tx, ty, nx, ny, ei) => {
    const slot = Math.floor(now * 7 + fx2H(g, 0, 70) * 9);
    if (fx2H(g, slot, 71) > .32 * dens) return;
    const len = 50 + 120 * fx2H(g, slot, 72), off = fx2H(g, slot, 73) * 60, bulge = (fx2H(g, slot, 74) < .6 ? 1 : -1) * (12 + 46 * fx2H(g, slot, 75));
    const x0 = px + tx * off, y0 = py + ty * off, x1 = x0 + tx * len, y1 = y0 + ty * len, sd = g * 13 + slot;
    const mid = fx2Path(x0, y0, x1, y1, sd, .22, 4).map((q, i, A) => { const u = i / (A.length - 1), b = Math.sin(Math.PI * u) * bulge; return [q[0] + nx * b, q[1] + ny * b]; });
    const fl = .55 + .45 * fx2H(g, slot, 76);
    for (const [lw, col] of [[9, 'rgba(120,150,255,' + .16 * fl * p + ')'], [3.2, 'rgba(190,225,255,' + .7 * fl * p + ')'], [1.2, 'rgba(255,255,255,' + fl * p + ')']]) { ctx.lineWidth = lw; ctx.strokeStyle = col; fx2Poly(mid); ctx.stroke(); }
  });
  ctx.restore();
}
function fx2UpSparks(ix, iy, iw, ih, cx, cy, vb, now, dens, p){   // 즉사선에서 튀어 오르는 불꽃
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  fx2WallEdges(ix, iy, iw, ih, cx, cy, vb, 70, (g, px, py, tx, ty, nx, ny) => {
    const n = fx2Count(2.2 * dens, g, 0, 80);
    for (let j = 0; j < n; j++) {
      const h = (k) => fx2H(g * 7 + j, 0, 80 + k), u = (now * (.7 + .9 * h(1)) + h(2)) % 1, along = h(3) * 70, v = 40 + 110 * h(4);
      const x = px + tx * along + nx * v * u + Math.sin(now * 5 + h(5) * 6) * 3, y = py + ty * along + ny * v * u - 110 * u * (.4 + h(6)) + 140 * u * u, a = Math.sin(Math.PI * u) * p;
      const x2 = x - nx * 6 - 0, y2 = y + 7;
      ctx.strokeStyle = (j % 3 ? 'rgba(210,245,255,' : 'rgba(220,190,255,') + a + ')'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke();
    }
  });
  ctx.restore();
}
function fx2UpClouds(strips, cx, cy, vb, now, dens, fl, p){   // 회오리 위 먹구름 (번쩍이면 구름 속이 환해짐)
  const cell = 150;
  for (const S of strips) fx2Cells(S[0], S[1], S[2], S[3], cx, cy, vb, cell, -120, (gx, gy, ox, oy) => {
    const n = fx2Count(dens * .6, gx, gy, 90);
    for (let j = 0; j < n; j++) {
      const h = (k) => fx2H(gx * 5 + j, gy, 90 + k), bx = ox + h(1) * cell, by = oy + h(2) * cell; if (!fx2In(bx, by, S)) continue;
      const x = bx + Math.sin(now * .25 + h(3) * 6.28) * 26, y = by - 140 * biyeonScale + Math.sin(now * .4 + h(4) * 6.28) * 8, r = (70 + 60 * h(5)) * (.8 + .2 * biyeonScale);
      if (x < -r || x > vb.w + r || y < -r || y > vb.h + r) continue;
      bfxPuff('dark', x, y, r, .55 * p);
      if (fl) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; bfxPuff(h(6) < .5 ? 'violet' : 'mist', x, y, r * .9, .5 * fl.k * p); ctx.restore(); }
    }
  });
}

function fx2Updraft(b, cx, cy, front){
  if (typeof upEllMode === 'function' && upEllMode()) { fx2UpdraftEll(b, cx, cy, front); return; }   // 타원 구역 (render-biyeon-fx-ellipse.js)
  const U = b.up, C = BIYEON_AI.updraft, F = BIYEON_FX.updraft, R = biyeonRoom(), now = performance.now() / 1000, q = fx2Q(), vb = bfxViewBox();
  const warn = U.phase === 'warn', p = warn ? bClamp01(U.t / C.warn) : 1;
  const tx = warn ? C.insetX : U.ix, ty = warn ? C.insetY : U.iy;
  if (tx < 1 && ty < 1) return;
  const X = R.x - cx, Y = R.y - cy, W = R.w, H = R.h;
  if (X > vb.w + 40 || Y > vb.h + 40 || X + W < -40 || Y + H < -40) return;
  const strips = [[X, Y, W, ty], [X, Y + H - ty, W, ty], [X, Y + ty, tx, H - 2 * ty], [X + W - tx, Y + ty, tx, H - 2 * ty]];
  const grow = U.phase === 'grow' ? 1 + 1.6 * (1 - bClamp01(U.t / C.grow)) : 1;
  ctx.save();
  if (front) {   // 캐릭터 앞쪽: 큼직한 나뭇잎·깃털이 위로 날아오름 (깊이감)
    if (!warn && F.leaves > 0) fx2UpLeaves(strips, cx, cy, vb, now + 7.7, F.leaves * q * .22, 1.5, .8);
    ctx.restore(); return;
  }
  const bscale = .8 + .2 * biyeonScale;
  if (warn) {   // 예고: 붉은 불기둥 · 안→밖으로 번지는 경고 파동
    if (F.warnPulse > 0) {
      fx2UpBeams(strips, cx, cy, vb, now, .12 * F.warnPulse * q, 'warn', .15 + .6 * p);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let j = 0; j < 3; j++) {
        const f = (now * .9 + j / 3) % 1; ctx.strokeStyle = 'rgba(255,120,90,' + Math.sin(Math.PI * f) * .5 * p + ')'; ctx.lineWidth = 7;
        ctx.strokeRect(X + tx * f, Y + ty * f, W - tx * f * 2, H - ty * f * 2);
      }
      ctx.restore();
    }
    ctx.restore(); return;
  }
  if (F.clouds > 0) { const fl = fx2Strike(now, .9, 51, .6); fx2UpClouds(strips, cx, cy, vb, now, F.clouds * q, fl, 1); }
  if (F.beams > 0) fx2UpBeams(strips, cx, cy, vb, now, .07 * F.beams * q, 'on', .5 * Math.min(1.5, grow));
  if (F.ribbons > 0) fx2UpRibbons(strips, cx, cy, vb, now, .24 * F.ribbons * q, 1);
  if (F.leaves > 0) fx2UpLeaves(strips, cx, cy, vb, now, 1.0 * F.leaves * q, 1, .95);
  if (F.comets > 0) fx2Comets(X, Y, W, H, tx, ty, now, Math.round(F.comets * (q < 1 ? .5 : 1)), 1);
  const ix = X + tx, iy = Y + ty, iw = W - tx * 2, ih = H - ty * 2;
  if (F.arcs > 0) fx2UpArcs(ix, iy, iw, ih, cx, cy, vb, now, F.arcs * q, 1);
  if (F.sparks > 0) fx2UpSparks(ix, iy, iw, ih, cx, cy, vb, now, F.sparks * q * grow, 1);
  if (F.lightning > 0) {   // 띠 안에 내리치는 큰 번개 (보이는 화면 안에서만)
    const nS = q < 1 ? 1 : 2;
    for (let s = 0; s < nS; s++) {
      const st = fx2Strike(now, 1.1 * F.lightning, 40 + s, .6); if (!st) continue;
      let tx_ = 0, ty_ = 0, ok = false;
      for (let i = 0; i < 10 && !ok; i++) {
        tx_ = fx2H(st.slot, s, 100 + i) * vb.w; ty_ = (.25 + .7 * fx2H(st.slot, s, 120 + i)) * vb.h;
        ok = !(tx_ > ix && tx_ < ix + iw && ty_ > iy && ty_ < iy + ih) && tx_ > X && tx_ < X + W && ty_ > Y && ty_ < Y + H;
      }
      if (!ok) continue;
      fx2Lightning(tx_ + (fx2H(st.slot, s, 3) - .5) * 160, ty_ - 360 * bscale, tx_, ty_, st.seed, st.k, 1.15, { branches: 5, sub: .5, tint: s ? 'violet' : 'blue' });
      fx2Impact(tx_, ty_, .8 * bscale, st.age, st.seed, { tint: s ? 'violet' : 'blue' });
    }
  }
  ctx.restore();
}

/* ==============================================================
   ⑥ 폭풍의 눈
   ============================================================== */
function fx2EyePal(mode){
  return mode === 'lethal' ? { a: '255,100,170', b: '255,190,120', beam: 'pink' } : mode === 'warn' ? { a: '255,215,110', b: '255,240,180', beam: 'gold' } : { a: '130,205,255', b: '215,235,255', beam: 'cyan' };
}
function fx2EyeFloor(b, cx, cy){
  const E = b.eye, C = BIYEON_AI.eye, F = BIYEON_FX.eye, R = biyeonRoom(), c = eyeCenter(), now = performance.now() / 1000, q = fx2Q(), vb = bfxViewBox();
  const x = c.x - cx, y = c.y - cy, s = E.s, ER = C.eyeRadius, maxR = Math.min(R.w * .5, 560 * biyeonScale), H = C.airZ * s, yt = y - H * .92;
  if (x + maxR < -60 || x - maxR > vb.w + 60 || y - H > vb.h + 80 || y + maxR * .6 < -60) return;
  const mode = E.phase === 'stun' ? 'off' : s >= C.killFrom ? 'lethal' : 'warn', pal = fx2EyePal(mode);
  const TAU = Math.PI * 2, bs = Math.sqrt(biyeonScale), HC = typeof fx3Active === 'function' && fx3Active();   // HC: 허리케인 모드(render-biyeon-fx3.js)가 나선·기둥을 따로 그리므로 겹치는 것은 줄임
  ctx.save();
  /* ① 바닥(눌린 타원 공간): 빛살 · 퍼지는 충격파 · 마법진 · 말려드는 바람 */
  ctx.save(); ctx.translate(x, y); ctx.scale(1, .6); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  if (F.pulse > 0) {
    for (let i = 0; i < 18; i++) {   // 눈에서 뻗는 가느다란 빛살
      const a0 = now * .22 + i * TAU / 18, w = .05 + .03 * Math.sin(now * 2 + i), r0 = ER * 1.15, r1 = maxR * (.7 + .25 * fx2H(i, 0, 201));
      ctx.fillStyle = 'rgba(' + (i % 2 ? '190,150,255' : '150,225,255') + ',' + .07 * s * F.pulse + ')';
      ctx.beginPath(); ctx.moveTo(Math.cos(a0 - w) * r0, Math.sin(a0 - w) * r0); ctx.lineTo(Math.cos(a0) * r1, Math.sin(a0) * r1); ctx.lineTo(Math.cos(a0 + w) * r0, Math.sin(a0 + w) * r0); ctx.closePath(); ctx.fill();
    }
    for (let j = 0; j < 3; j++) {   // 눈에서 바깥으로 퍼지는 충격파
      const u = (now * .55 + j / 3) % 1, r = ER * 1.1 + (maxR - ER * 1.1) * u;
      ctx.strokeStyle = 'rgba(' + pal.b + ',' + Math.pow(1 - u, 1.4) * .55 * s * F.pulse + ')'; ctx.lineWidth = 2 + 7 * (1 - u); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
    }
  }
  if (F.runes > 0) {
    const rings = [1.55, 2.15, 2.8];
    rings.forEach((m, i) => {
      const r = Math.min(ER * m, maxR * .96), dir = i % 2 ? -1 : 1, rot = now * (.5 + .25 * i) * dir, a = s * F.runes * (HC ? .28 : 1), col = i % 2 ? '195,150,255' : pal.a;
      ctx.strokeStyle = 'rgba(' + col + ',' + .26 * a + ')'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
      const segs = 3 + i * 2; ctx.strokeStyle = 'rgba(' + col + ',' + .55 * a + ')'; ctx.lineWidth = 4.2 - i;
      for (let k = 0; k < segs; k++) { const a0 = rot + k * TAU / segs; ctx.beginPath(); ctx.arc(0, 0, r, a0, a0 + TAU / segs * .5); ctx.stroke(); }
      const nT = 12 + i * 8; ctx.strokeStyle = 'rgba(' + pal.b + ',' + .6 * a + ')'; ctx.lineWidth = 1.8; ctx.beginPath();
      for (let k = 0; k < nT; k++) {   // 룬 문자 (눈금 · 삼각 · 십자 · 점)
        const ang = -rot * 1.3 + k * TAU / nT, ca = Math.cos(ang), sa = Math.sin(ang), r0 = r + 10, t = k & 3, g = 11 + 3 * i;
        if (t === 0) { ctx.moveTo(ca * r0, sa * r0); ctx.lineTo(ca * (r0 + g), sa * (r0 + g)); }
        else if (t === 1) { ctx.moveTo(ca * r0 - sa * 6, sa * r0 + ca * 6); ctx.lineTo(ca * (r0 + g), sa * (r0 + g)); ctx.lineTo(ca * r0 + sa * 6, sa * r0 - ca * 6); ctx.closePath(); }
        else if (t === 2) { ctx.moveTo(ca * (r0 + g * .5) - sa * 6, sa * (r0 + g * .5) + ca * 6); ctx.lineTo(ca * (r0 + g * .5) + sa * 6, sa * (r0 + g * .5) - ca * 6); ctx.moveTo(ca * r0, sa * r0); ctx.lineTo(ca * (r0 + g), sa * (r0 + g)); }
        else { ctx.moveTo(ca * (r0 + g * .5) + 2.5, sa * (r0 + g * .5)); ctx.arc(ca * (r0 + g * .5), sa * (r0 + g * .5), 2.5, 0, TAU); }
      }
      ctx.stroke();
    });
    const rs = Math.min(ER * 2.15, maxR * .96), rot2 = -now * .35;   // 일곱 꼭짓점 별 {7/3}
    ctx.strokeStyle = 'rgba(' + pal.a + ',' + .32 * s * F.runes * (HC ? .28 : 1) + ')'; ctx.lineWidth = 1.8; ctx.beginPath();
    for (let i = 0; i <= 7; i++) { const a2 = rot2 + ((i * 3) % 7) * TAU / 7; i ? ctx.lineTo(Math.cos(a2) * rs, Math.sin(a2) * rs) : ctx.moveTo(Math.cos(a2) * rs, Math.sin(a2) * rs); }
    ctx.stroke();
  }
  if (F.streaks > 0) {   // 눈으로 말려드는 바람 줄기
    ctx.lineWidth = 2;
    for (let i = 0, n = Math.round(64 * F.streaks * q * (HC ? .35 : 1)); i < n; i++) {
      const u = 1 - ((now * (.2 + .2 * fx2H(i, 0, 210)) + fx2H(i, 0, 211)) % 1), r = ER * 1.15 + (maxR - ER * 1.15) * u, a0 = (i % 4) * TAU / 4 + now * 1.8 - u * 5.8 + (fx2H(i, 0, 212) - .5) * .8;
      ctx.strokeStyle = 'rgba(' + (i % 3 ? '225,248,255' : '215,185,255') + ',' + (.12 + .6 * (1 - u)) * s + ')'; ctx.lineWidth = 1 + 2.4 * (1 - u);
      ctx.beginPath(); ctx.arc(0, 0, r, a0, a0 + .06 + .2 * (1 - u)); ctx.stroke();
    }
  }
  ctx.restore();
  /* ② 휘말려 도는 파편 · 나뭇잎 (화면 좌표) */
  if (F.debris > 0) {
    for (let i = 0, n = Math.round(26 * F.debris * q); i < n; i++) {
      const h = (k) => fx2H(i, 0, 220 + k), r = ER * 1.2 + (maxR * .9 - ER * 1.2) * ((h(1) + now * .03 * (h(2) - .5)) % 1), ang = now * (2.4 / Math.sqrt(r / ER)) * (.8 + .4 * h(3)) + h(4) * TAU, z = 14 + 90 * h(5) * (1 - r / maxR * .4);
      const px = x + Math.cos(ang) * r, py = y + Math.sin(ang) * r * .6 - z, a = s * (.5 + .5 * (Math.sin(ang) + 1) / 2), sz = (4 + 6 * h(6)) * bs, t = i & 3, rot = now * (3 + 4 * h(7)) + i;
      if (px < -40 || px > vb.w + 40 || py < -40 || py > vb.h + 40) continue;
      if (t === 0) fx2Leaf(px, py, sz * 1.1, rot, '#58b052', a);
      else if (t === 1) { ctx.save(); ctx.translate(px, py); ctx.rotate(rot); ctx.globalAlpha = a; ctx.fillStyle = '#7b756a'; ctx.beginPath(); ctx.moveTo(-sz, -sz * .3); ctx.lineTo(sz * .2, -sz * .8); ctx.lineTo(sz, sz * .1); ctx.lineTo(-sz * .3, sz * .7); ctx.closePath(); ctx.fill(); ctx.restore(); }
      else if (t === 2) { ctx.save(); ctx.translate(px, py); ctx.rotate(rot); ctx.globalAlpha = a; ctx.fillStyle = '#6b4a26'; ctx.fillRect(-sz * 1.4, -1.3, sz * 2.8, 2.6); ctx.restore(); }
      else { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(' + pal.b + ',' + a + ')'; ctx.beginPath(); ctx.arc(px, py, 1.6 + 1.4 * h(8), 0, TAU); ctx.fill(); ctx.restore(); }
    }
  }
  /* ③ 하늘로 솟는 빛기둥 */
  if (F.skyBeam > 0 && H > 20 && !HC) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const pu = .75 + .25 * Math.sin(now * 6);
    fx2BeamAt(pal.beam, x, y, ER * (1.05 + .15 * Math.sin(now * 3)), H * .95, .5 * s * pu * F.skyBeam);
    fx2BeamAt('white', x, y, ER * .3, H * .95, .7 * s * pu * F.skyBeam);
    ctx.restore();
  }
  /* ④ 번개 (구름 → 바닥) */
  if (F.lightning > 0 && s > .3) {
    const nS = q < 1 ? 1 : 2;
    for (let j = 0; j < nS; j++) {
      const st = fx2Strike(now, 1.0 * F.lightning, 90 + j, .65); if (!st) continue;
      const a = fx2H(st.slot, j, 230) * TAU, r = ER * 1.35 + (maxR * .8 - ER * 1.35) * fx2H(st.slot, j, 231);
      const gx = x + Math.cos(a) * r, gy = y + Math.sin(a) * r * .6, sx = x + Math.cos(a) * ER * .9, sy = yt + Math.sin(a) * ER * .25, tint = j ? 'violet' : 'blue';
      fx2Lightning(sx, sy, gx, gy, st.seed, st.k * s, 1.5, { branches: 6, sub: .6, tint, rough: .1 });
      fx2Impact(gx, gy, 1.1 * bs, st.age, st.seed, { tint, big: true });
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; bfxPuff('violet', sx, sy, 160 * bs, .5 * st.k * s); bfxPuff('mist', sx, sy, 90 * bs, .6 * st.k * s); ctx.restore();
    }
  }
  /* ⑤ 벽구름 고리 + 구름 한가운데 뚫린 '하늘의 눈' */
  if (F.cloudRing > 0 && H > 20) {
    const rx = ER * 1.15, ry = rx * .3, n = Math.round(16 * q);
    ctx.save();
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + now * .28 * (i % 2 ? 1 : -1), rr = rx * (1.05 + .4 * fx2H(i, 0, 240));
      bfxPuff('dark', x + Math.cos(a) * rr, yt + Math.sin(a) * rr * .3, (58 + 46 * fx2H(i, 0, 241)) * bs * 1.2, .8 * s * F.cloudRing);
    }
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) { const a = i / n * TAU + now * .28 * (i % 2 ? 1 : -1) + .2; bfxPuff(i % 3 ? 'violet' : 'mist', x + Math.cos(a) * rx * 1.05, yt + Math.sin(a) * ry * 1.05, 46 * bs, .22 * s * F.cloudRing * (.7 + .3 * Math.sin(now * 3 + i))); }
    ctx.save(); ctx.translate(x, yt); ctx.scale(1, .3);   // 구름이 뚫린 자리: 환한 하늘
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx * .95); g.addColorStop(0, 'rgba(255,255,255,' + .95 * s * F.cloudRing + ')'); g.addColorStop(.45, 'rgba(' + pal.b + ',' + .55 * s * F.cloudRing + ')'); g.addColorStop(1, 'rgba(160,110,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx * .95, 0, TAU); ctx.fill(); ctx.restore();
    for (let i = 0; i < 9; i++) {   // 반짝이는 별빛
      const sx = x + (fx2H(i, 0, 250) - .5) * rx * 1.3, sy = yt + (fx2H(i, 0, 251) - .5) * ry * 1.3, tw = .5 + .5 * Math.sin(now * (3 + 3 * fx2H(i, 0, 252)) + i), z = 4 + 8 * tw;
      ctx.strokeStyle = 'rgba(255,255,255,' + .8 * tw * s + ')'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(sx - z, sy); ctx.lineTo(sx + z, sy); ctx.moveTo(sx, sy - z); ctx.lineTo(sx, sy + z); ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}
function fx2EyeFront(b, cx, cy){
  const E = b.eye, C = BIYEON_AI.eye, F = BIYEON_FX.eye, c = eyeCenter(), now = performance.now() / 1000, q = fx2Q(), vb = bfxViewBox(), s = E.s;
  if (s <= .02) return;
  const mode = E.phase === 'stun' ? 'off' : s >= C.killFrom ? 'lethal' : 'warn', pal = fx2EyePal(mode), x = c.x - cx, y = c.y - cy;
  ctx.save();
  if (F.vignette > 0) {   // 화면 가장자리가 폭풍색으로 어두워짐
    const g = ctx.createRadialGradient(vb.w / 2, vb.h / 2, Math.min(vb.w, vb.h) * .35, vb.w / 2, vb.h / 2, Math.hypot(vb.w, vb.h) * .6);
    g.addColorStop(0, 'rgba(30,8,70,0)'); g.addColorStop(1, 'rgba(30,8,70,' + .5 * s * F.vignette + ')');
    ctx.fillStyle = g; ctx.fillRect(0, 0, vb.w, vb.h);
  }
  if (F.rain > 0) {   // 폭풍우
    const area = Math.max(.5, Math.min(3, vb.w * vb.h / (1280 * 720))), n = Math.round(150 * F.rain * s * q * area), sl = .3;
    ctx.lineCap = 'round';
    for (let pass = 0; pass < 2; pass++) {
      ctx.strokeStyle = pass ? 'rgba(215,230,255,.34)' : 'rgba(170,195,240,.2)'; ctx.lineWidth = pass ? 1.5 : 1; ctx.beginPath();
      for (let i = pass; i < n; i += 2) {
        const sp = 1200 + 600 * fx2H(i, 0, 260), len = 20 + 32 * fx2H(i, 0, 261) + pass * 8, y0 = ((now * sp + fx2H(i, 0, 262) * (vb.h + 200)) % (vb.h + 200)) - 100, x0 = fx2H(i, 0, 263) * (vb.w + 400) - 200 - y0 * sl;
        ctx.moveTo(x0, y0); ctx.lineTo(x0 - len * sl, y0 + len);
      }
      ctx.stroke();
    }
  }
  if (F.streaks > 0) {   // 눈 쪽으로 쏠리는 긴 바람줄 (끌려가는 방향을 알려 줌)
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (let i = 0, n = Math.round(26 * F.streaks * q * s); i < n; i++) {
      const ang = fx2H(i, 0, 270) * Math.PI * 2, u = (now * (.5 + .5 * fx2H(i, 0, 271)) + fx2H(i, 0, 272)) % 1, d0 = 700 + 500 * fx2H(i, 0, 273), d = d0 * (1 - u), len = 70 + 90 * fx2H(i, 0, 274);
      const px = x + Math.cos(ang) * d, py = y + Math.sin(ang) * d * .6; if (px < -120 || px > vb.w + 120 || py < -120 || py > vb.h + 120) continue;
      const dx = -Math.cos(ang), dy = -Math.sin(ang) * .6, l = Math.hypot(dx, dy);
      ctx.strokeStyle = 'rgba(215,235,255,' + Math.sin(Math.PI * u) * .22 * s + ')'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + dx / l * len, py + dy / l * len); ctx.stroke();
    }
    ctx.restore();
  }
  if (F.screenFlash > 0 && F.lightning > 0) {   // 큰 번개가 칠 때 화면 전체가 번쩍
    const st = fx2Strike(now, 1.0 * F.lightning, 90, .65);
    if (st) { ctx.fillStyle = 'rgba(' + (mode === 'lethal' ? '255,215,235' : '215,225,255') + ',' + st.k * F.screenFlash * s * .5 + ')'; ctx.fillRect(0, 0, vb.w, vb.h); }
  }
  ctx.restore();
}

/* ---------- 진입점 (main.js) ---------- */
function drawBiyeonFx2Floor(cx, cy){
  const b = biyeonCur(); if (!b || typeof BIYEON_FX === 'undefined') return;
  if (b.up && BIYEON_FX.updraft.on) fx2Updraft(b, cx, cy, false);
  if (b.eye && b.eye.s > .01 && BIYEON_FX.eye.on) fx2EyeFloor(b, cx, cy);
}
function drawBiyeonFx2Front(cx, cy){
  const b = biyeonCur(); if (!b || typeof BIYEON_FX === 'undefined') return;
  if (b.up && BIYEON_FX.updraft.on) fx2Updraft(b, cx, cy, true);
  if (b.eye && b.eye.s > .01 && BIYEON_FX.eye.on) fx2EyeFront(b, cx, cy);
}
