/* ==============================================================
   render-biyeon-fx-ellipse.js — 상승 기류(updraft) 「타원 구역」 그리기 (모양만 — 판정은 biyeon.js stormEll · stormOutside)
   · 안전지대 = 방 한가운데의 가로로 긴 타원, 타원 밖 전부가 회오리 구역. ★ 테두리선(빛의 벽 · 점선 · 모서리 섬광 · 충격파 고리)은 그리지 않음.
     경계는 바닥이 서서히 어두워지고 회오리가 가장자리에서 작게 솟아 자라는 것으로만 느껴짐.
   · config-biyeon.js BIYEON_AI.updraft.shape 가 'rect' 면 이 파일은 쓰이지 않고 예전 사각 띠 그림(render-biyeon-fx.js)이 나옴
   ============================================================== */
"use strict";

/* 점 (x,y)에서 타원 E({x,y,a,b} 화면 좌표) 가장자리까지의 대략적인 거리 (px). 밖이면 +, 안이면 − */
function bfxEllDist(x, y, E){
  const nx = (x - E.x) / E.a, ny = (y - E.y) / E.b, d = Math.sqrt(nx * nx + ny * ny);
  if (d < 1e-6) return -Math.min(E.a, E.b);
  const g = Math.sqrt((nx / E.a) * (nx / E.a) + (ny / E.b) * (ny / E.b)) / d;
  return (d - 1) / g;
}
/* 현재 타원을 화면 좌표로 */
function bfxUpEllipse(U, cx, cy){ const e = U.ell || stormEll(1); return { x: e.cx - cx, y: e.cy - cy, a: e.a, b: e.b }; }

/* 타원 바깥만 칠하는 부드러운 가장자리의 채우기 (선 없음). 타원을 원으로 펴는 변환 안에서 방사형 그라디언트로 칠함 */
function bfxEllFill(E, R, X, Y, rgb, alpha, soft){
  const k = E.a / E.b, f = Math.max(40, E.b * soft);
  ctx.save(); ctx.beginPath(); ctx.rect(X, Y, R.w, R.h); ctx.clip();
  ctx.translate(E.x, E.y); ctx.scale(1, 1 / k);
  const g = ctx.createRadialGradient(0, 0, Math.max(0, E.a - f * .5), 0, 0, E.a + f * .5);
  g.addColorStop(0, 'rgba(' + rgb + ',0)'); g.addColorStop(1, 'rgba(' + rgb + ',' + alpha + ')');
  ctx.fillStyle = g; ctx.fillRect(X - E.x, (Y - E.y) * k, R.w, R.h * k);
  ctx.restore();
}

function drawBiyeonStormEll(b, cx, cy){
  const U = b.up, C = BIYEON_AI.updraft, R = biyeonRoom(), now = performance.now() / 1000, q = bfxQ(), vb = bfxViewBox();
  const X = R.x - cx, Y = R.y - cy, E = bfxUpEllipse(U, cx, cy), warn = U.phase === 'warn', TAU = Math.PI * 2;
  if (X > vb.w + 40 || Y > vb.h + 40 || X + R.w < -40 || Y + R.h < -40) return;

  /* ── 예고: 앞으로 회오리가 될 자리(타원 바깥) = 붉은 경고 빛 + 흘러가는 줄무늬. 아직 안전 ── */
  if (warn) {
    if (typeof fx3UpPrewarm === 'function') fx3UpPrewarm(4);   // 회오리 기둥 그림을 예고 시간 동안 미리 만들어 둠 (시전 순간 끊김 방지)
    const p = bClamp01(U.t / C.warn), blink = .5 + .5 * Math.sin(now * (6 + 14 * p));
    bfxEllFill(E, R, X, Y, '64,6,16', .34 + .26 * p, .6);
    const k = E.a / E.b, f = Math.max(40, E.b * .6);
    ctx.save(); ctx.beginPath(); ctx.rect(X, Y, R.w, R.h); ctx.clip();
    ctx.translate(E.x, E.y); ctx.scale(1, 1 / k);
    const g = ctx.createRadialGradient(0, 0, Math.max(0, E.a - f * .5), 0, 0, E.a + f * .5);   // 줄무늬도 가장자리로 갈수록 옅어져서 선처럼 보이지 않음
    g.addColorStop(0, 'rgba(255,84,64,0)'); g.addColorStop(1, 'rgba(255,84,64,' + (.14 + .22 * p * blink + .06) + ')');
    ctx.strokeStyle = g; ctx.lineWidth = 13;
    const x0 = -E.x, x1 = vb.w - E.x, y0 = -E.y * k, y1 = (vb.h - E.y) * k, hh = y1 - y0, step = 38, off = (now * 46) % step; ctx.beginPath();
    for (let kx = x0 - hh; kx < x1 + step; kx += step) { ctx.moveTo(kx + off, y0); ctx.lineTo(kx + off + hh, y1); }
    ctx.stroke(); ctx.restore();
    ctx.save(); ctx.globalCompositeOperation = 'lighter';   // 바닥에서 솟는 붉은 불씨 (월드에 고정, 타원 바깥에서만)
    const PW = vb.w + 200, PH = vb.h + 300;
    for (let i = 0, n = Math.round(30 * q); i < n; i++) {
      const life = (now * (.4 + .5 * bfxNoise(i, 4)) + bfxNoise(i, 5)) % 1, wx = bfxNoise(i, 2) * PW * 3, wy = bfxNoise(i, 3) * PH * 3;
      const px = ((wx - cx) % PW + PW) % PW - 100 + Math.sin(now * 3 + i) * 4, py = ((wy - cy) % PH + PH) % PH - 150;
      const d = bfxEllDist(px, py, E); if (d < 20) continue;
      ctx.fillStyle = 'rgba(255,' + (110 + 90 * bfxNoise(i, 6) | 0) + ',70,' + Math.sin(Math.PI * life) * (.3 + .6 * p) + ')'; ctx.beginPath(); ctx.arc(px, py - life * 80, 1.4 + 1.8 * (1 - life), 0, TAU); ctx.fill();
    }
    ctx.restore(); return;
  }

  /* ── 폭풍 장판: 타원 밖이 어둡고 푸른 바닥 (가장자리는 부드럽게 번짐, 선 없음) ── */
  bfxEllFill(E, R, X, Y, '5,10,32', .88, .6);

  /* ── 회오리 기둥: 월드에 고정된 엇갈린 격자. 타원 밖에서만 서고, 가장자리에 가까울수록 작아서(0 → 1) 경계가 선처럼 보이지 않음 ── */
  const SP = typeof fx3UpActive === 'function' && fx3UpActive(), tornado = SP ? fx3UpSpout : bfxTornado, spH = SP ? fx3UpHeight(1) : 0;
  const lowS = typeof lowSpec !== 'undefined' && lowSpec, gap = lowS ? 140 : 108, gapY = gap * .7;
  const sizeOf = (t) => Math.min(1, .55 + t / 200) * (t < 60 ? t / 60 : 1);
  const gy0 = Math.floor((-190 + cy) / gapY), gy1 = Math.ceil((vb.h + 70 + spH + cy) / gapY), gx0 = Math.floor((-80 + cx) / gap) - 1, gx1 = Math.ceil((vb.w + 80 + cx) / gap);
  for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
    const px = gx * gap + (gy & 1 ? gap / 2 : 0) - cx + (bfxNoise(gx * 7.1 + gy * 3.3, 1) - .5) * gap * .45, py = gy * gapY - cy + (bfxNoise(gx * 5.3 + gy * 9.1, 3) - .5) * gapY * .4;
    if (px < X - 20 || px > X + R.w + 20 || py < Y - 20 || py > Y + R.h + 20) continue;   // 방 밖에는 세우지 않음
    const d = bfxEllDist(px, py, E); if (d < 6) continue;
    const S = sizeOf(d); if (S <= .03) continue;
    tornado(px, py, S, now, bfxNoise(gx * 13.7 + gy * 5.9, 2) * 40);
  }

  /* ── 상승 기류: 바닥에서 위로 솟구치는 빛줄기 입자 (월드 고정 · 타원 바깥에서만) ── */
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  const PW = vb.w + 200, PH = vb.h + 300;
  for (let i = 0, n = Math.round(55 * q); i < n; i++) {
    const life = (now * (.34 + .5 * bfxNoise(i, 4)) + bfxNoise(i, 5)) % 1, wx = bfxNoise(i, 2) * PW * 3, wy = bfxNoise(i, 3) * PH * 3;
    const bx = ((wx - cx) % PW + PW) % PW - 100, by = ((wy - cy) % PH + PH) % PH - 150;
    if (bfxEllDist(bx, by, E) < 30 || bx < X || bx > X + R.w || by < Y || by > Y + R.h) continue;
    const px = bx + Math.sin(now * 2.4 + i) * 5, py = by - life * (90 + 70 * bfxNoise(i, 7)), len = 9 + 20 * bfxNoise(i, 6), a = Math.sin(Math.PI * life) * .8;
    ctx.strokeStyle = i % 3 ? 'rgba(200,245,255,' + a + ')' : 'rgba(215,190,255,' + a + ')'; ctx.lineWidth = 1.2 + 1.4 * bfxNoise(i, 8);
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py - len); ctx.stroke();
  }
  ctx.restore();

  /* ── 번개: 타원 밖 무작위 지점에 내리침 ── */
  for (let s = 0, n = q < 1 ? 1 : 3; s < n; s++) {
    const f = bfxFlash(now, 1.5, s + 20); if (f.k <= 0) continue;
    const px = (.1 + .8 * bfxNoise(f.seed, 9)) * vb.w, py = (.3 + .6 * bfxNoise(f.seed, 3)) * vb.h;
    if (bfxEllDist(px, py, E) < 60 || px < X || px > X + R.w || py < Y || py > Y + R.h) continue;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; bfxPuff('mist', px, py, 70 * (.6 + .4 * f.k), .7 * f.k); ctx.restore();
    bfxBolt(px + (bfxNoise(f.seed, 5) - .5) * 70, py - 230, px, py, f.seed, f.k, 22);
  }
}

/* ==============================================================
   render-biyeon-fx2.js fx2Updraft 의 타원 버전 — 구름 · 빛기둥 · 리본 · 나뭇잎 · 번개 (모두 타원 바깥에서만, 테두리 장식(혜성 · 아크 · 불꽃 · 경고 고리)은 뺌)
   fx2In 이 strip.ell 을 보고 타원 안쪽 위치를 걸러 줌
   ============================================================== */
function fx2UpdraftEll(b, cx, cy, front){
  const U = b.up, C = BIYEON_AI.updraft, F = BIYEON_FX.updraft, R = biyeonRoom(), now = performance.now() / 1000, q = fx2Q(), vb = bfxViewBox();
  const warn = U.phase === 'warn', p = warn ? bClamp01(U.t / C.warn) : 1, E = bfxUpEllipse(U, cx, cy), X = R.x - cx, Y = R.y - cy;
  if (X > vb.w + 40 || Y > vb.h + 40 || X + R.w < -40 || Y + R.h < -40) return;
  const strip = [X, Y, R.w, R.h]; strip.ell = E; const strips = [strip];
  const grow = U.phase === 'grow' ? 1 + 1.6 * (1 - bClamp01(U.t / C.grow)) : 1;
  ctx.save();
  if (front) { if (!warn && F.leaves > 0) fx2UpLeaves(strips, cx, cy, vb, now + 7.7, F.leaves * q * .22, 1.5, .8); ctx.restore(); return; }
  const bscale = .8 + .2 * biyeonScale;
  if (warn) { if (F.warnPulse > 0) fx2UpBeams(strips, cx, cy, vb, now, .12 * F.warnPulse * q, 'warn', .15 + .6 * p); ctx.restore(); return; }
  if (F.clouds > 0) { const fl = fx2Strike(now, .9, 51, .6); fx2UpClouds(strips, cx, cy, vb, now, F.clouds * q, fl, 1); }
  if (F.beams > 0) fx2UpBeams(strips, cx, cy, vb, now, .07 * F.beams * q, 'on', .5 * Math.min(1.5, grow));
  if (F.ribbons > 0) fx2UpRibbons(strips, cx, cy, vb, now, .24 * F.ribbons * q, 1);
  if (F.leaves > 0) fx2UpLeaves(strips, cx, cy, vb, now, 1.0 * F.leaves * q, 1, .95);
  if (F.lightning > 0) {   // 타원 밖에 내리치는 큰 번개
    const nS = q < 1 ? 1 : 2;
    for (let s = 0; s < nS; s++) {
      const st = fx2Strike(now, 1.1 * F.lightning, 40 + s, .6); if (!st) continue;
      let tx_ = 0, ty_ = 0, ok = false;
      for (let i = 0; i < 10 && !ok; i++) {
        tx_ = fx2H(st.slot, s, 100 + i) * vb.w; ty_ = (.25 + .7 * fx2H(st.slot, s, 120 + i)) * vb.h;
        ok = bfxEllDist(tx_, ty_, E) > 50 && tx_ > X && tx_ < X + R.w && ty_ > Y && ty_ < Y + R.h;
      }
      if (!ok) continue;
      fx2Lightning(tx_ + (fx2H(st.slot, s, 3) - .5) * 160, ty_ - 360 * bscale, tx_, ty_, st.seed, st.k, 1.15, { branches: 5, sub: .5, tint: s ? 'violet' : 'blue' });
      fx2Impact(tx_, ty_, .8 * bscale, st.age, st.seed, { tint: s ? 'violet' : 'blue' });
    }
  }
  ctx.restore();
}
