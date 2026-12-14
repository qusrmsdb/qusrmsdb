/* ==============================================================
   render-storm.js — Storm Blade 연출 (붉은 검이 사방으로 펼쳐지며 빙글빙글 도는 검의 바퀴)
   꽃처럼 활짝 펼쳐지지만 꽃은 아니다 — 꽃잎이 아니라 Rising Slash 와 같은 붉은 직선 검이다.
   · 검 한 자루 = render-skills.js 의 Rising Slash 칼과 같은 팔레트/모양(붉은 날 · 가운데 밝은 선 · 뾰족한 끝) + 짧은 손잡이/날밑
   · 4겹(바깥 → 안쪽)이 서로 다른 높이·각도·속도·방향으로 회전: "솟아오른 검 다발 → 사방으로 펼쳐짐 → 휘몰아침 → 다시 모임"
   · 회전 잔상(모션 블러) · 깊이 정렬 · 바닥 그림자 · 마법진 · 불씨
   외부 라이브러리 없이 캔버스 2D 에서 간단한 3D 투영만 계산한다. 게임 규칙은 없고 "모양"만 담당.
   피해 범위(원)는 skills.js 의 storm.tier.radius(= 단계별 STORM_BLADE.radius/upgrades) 이고, 바깥 겹 검 끝이 그 반경에 닿는다.
   ============================================================== */
"use strict";

/* ---------- 투영 ---------- */
// 월드 좌표: x=오른쪽, y=아래(화면 앞쪽), z=위(높이).  비스듬히 위에서 내려다보는 투영이라
// 땅(z=0)은 게임 좌표와 1:1 로 일치하고(피해 범위 원이 그대로 보임), 높이만큼 화면 위로 솟아 보입니다.
const S3_K = .86, S3_PERSP = .0009, S3_TAU = Math.PI * 2;
const s3x = (X, Z) => X * (1 + Z * S3_PERSP);
const s3y = (Y, Z) => Y * (1 + Z * S3_PERSP) - S3_K * Z;
const s3clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/* ---------- 검 색: render-skills.js 의 Rising Slash 칼(#5a0308 → #ff4a32 → #8a070d)과 같은 팔레트 ---------- */
const SB_EDGE_L = [90, 3, 8], SB_MID = [255, 74, 50], SB_EDGE_R = [138, 7, 13];
const SB_GRIP = [48, 4, 9], SB_GUARD = [150, 14, 22], SB_POMMEL = [110, 10, 16];
const sbRgb = (c, k) => 'rgb(' + Math.min(255, (c[0] * k) | 0) + ',' + Math.min(255, (c[1] * k) | 0) + ',' + Math.min(255, (c[2] * k) | 0) + ')';

/* ---------- 설계 ----------
   겹(layer): n 자루, len 검 전체 길이(손잡이 포함), p0 펼친 각도(라디안·수평 기준 · 0 = 수평, π/2 = 수직),
              r0 뿌리 반경, z0 뿌리 높이, rs 회전 배속(부호 = 방향), ph 시작 각, hw 날 반폭(px) */
const SB_WHIRL = 2.4, SB_WHIRL_K = 2.8;       // 펼쳐질 때 추가로 휘몰아치는 각도(라디안)와 잦아드는 속도
function sbLayers(R){
  const nb = storm.tier.blades;               // 단계(Lv)에 따라 바깥 겹 검 수가 늘어남 (skills.js 의 stormTierAt)
  const L = [
    { n: nb,                                p0: .10, r0: 16, z0: 24, rs:  1,    ph: 0,            len: 0 },
    { n: nb,                                p0: .24, r0: 14, z0: 36, rs: -1.35, ph: Math.PI / nb, len: R * .74 },
    { n: Math.max(3, Math.round(nb * .75)), p0: .50, r0: 12, z0: 48, rs:  1.9,  ph: .4,           len: R * .54 },
    { n: Math.max(3, nb >> 1),              p0: .95, r0: 9,  z0: 58, rs: -2.5,  ph: 1.1,          len: R * .36 },
  ];
  L[0].len = Math.max(10, (R - L[0].r0) / Math.cos(L[0].p0));     // 바깥 겹 검 끝 = 피해 범위 반경
  for (const l of L) l.hw = s3clamp(l.len * .075, 4.5, 10.5);      // Rising Slash 칼(반폭 9)과 비슷한 굵기
  return L;
}
// 펼침도 o: 0 = 솟아오른 검 다발(거의 수직) → 1 = 사방으로 활짝 (살짝 넘쳤다 안착). 끝나기 직전 다시 모임
function sbOpen(){
  const t = Math.min(1, storm.age / .75), t2 = t * t * (3 - 2 * t);
  const x = t2 - 1, eob = 1 + 2.70158 * x * x * x + 1.70158 * x * x;
  const c = Math.min(1, storm.left / .6);
  return Math.max(0, Math.min(eob, c * c * (3 - 2 * c)));
}
// 겹 L 의 현재 회전 각속도(rad/s) — 펼쳐질 때 휘몰아쳤다가 기본 속도로 잦아듦. 잔상 길이에 사용
const sbOmega = (L, age) => L.rs * (storm.tier.spinSpeed + SB_WHIRL * SB_WHIRL_K * Math.exp(-age * SB_WHIRL_K));

/* ---------- 검 한 자루의 3D 좌표 → 화면 좌표 ----------
   결과는 객체 f 에 담김: 3D 뿌리(bx,by,bz)·끝(tx,ty,tz), 화면 뿌리(ax,ay)·끝(ex,ey), 깊이 d, 밝기 k */
const SB_LIST = [], SB_TMP = {}; let SB_N = 0;
function sbGeom(L, li, i, o, dyaw, f){
  const age = storm.age;
  const yaw = L.ph + i * S3_TAU / L.n + L.rs * (storm.spin + SB_WHIRL * (1 - Math.exp(-age * SB_WHIRL_K))) + dyaw;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const pitch = 1.5 + (L.p0 - 1.5) * o + Math.sin(age * 4 + i * .9 + li * 1.7) * .035 * o;   // 1.5 = 거의 수직(솟은 다발)
  const cp = Math.cos(pitch), sn = Math.sin(pitch);
  const bx = L.r0 * c, by = L.r0 * s, bz = L.z0 * (.4 + .6 * o) + Math.sin(age * 2.6 + li) * 3 * o;
  const tx = bx + L.len * cp * c, ty = by + L.len * cp * s, tz = bz + L.len * sn;
  f.yaw = yaw; f.li = li; f.hw = L.hw;
  f.bx = bx; f.by = by; f.bz = bz; f.tx = tx; f.ty = ty; f.tz = tz;
  f.ax = s3x(bx, bz); f.ay = s3y(by, bz); f.ex = s3x(tx, tz); f.ey = s3y(ty, tz);
  f.d = (by + ty) / 2 * S3_K + (bz + tz) / 2;                      // 클수록 카메라에 가까움
  f.k = Math.min(1.08, .74 + .26 * (.5 + .5 * s) + li * .04);      // 앞쪽(화면 아래)을 향한 검이 조금 더 밝음 — 돌 때 반짝이는 느낌
  return f;
}
function sbBuild(layers, o){
  SB_N = 0;
  layers.forEach((L, li) => {
    for (let i = 0; i < L.n; i++) sbGeom(L, li, i, o, 0, SB_LIST[SB_N] || (SB_LIST[SB_N] = {})), SB_N++;
  });
}

/* ---------- 검 그리기 ---------- */
// 화면에서 뿌리(ax,ay) → 끝(ex,ey) 로 뻗은 날 모양 하위 경로 (Rising Slash 의 swordPath 와 같은 비율: 직선 날 + 폭의 2.2배 높이의 뾰족한 끝)
function sbBladeSub(ax, ay, ex, ey, hw){
  const dx = ex - ax, dy = ey - ay, Ls = Math.hypot(dx, dy) || 1, ux = dx / Ls, uy = dy / Ls, nx = -uy * hw, ny = ux * hw;
  const th = Math.min(hw * 2.2, Ls * .5), sx = ex - ux * th, sy = ey - uy * th;
  ctx.moveTo(ax + nx, ay + ny); ctx.lineTo(sx + nx, sy + ny); ctx.lineTo(ex, ey); ctx.lineTo(sx - nx, sy - ny); ctx.lineTo(ax - nx, ay - ny); ctx.closePath();
}
function sbDrawSword(f){
  const dx = f.ex - f.ax, dy = f.ey - f.ay, Ls = Math.hypot(dx, dy);
  if (Ls < 5) return;                                              // 거의 정면(또는 뒤)을 향해 점으로 보이면 생략
  const ux = dx / Ls, uy = dy / Ls, hw = f.hw, k = f.k, nx = -uy * hw, ny = ux * hw;
  const gl = Math.min(Ls * .22, hw * 2.6);                         // 손잡이 길이
  const bx = f.ax + ux * gl, by = f.ay + uy * gl;                  // 날이 시작되는 점 (날밑 자리)
  const th = Math.min(hw * 2.2, (Ls - gl) * .6);                   // 뾰족한 끝 높이
  const sx = f.ex - ux * th, sy = f.ey - uy * th;                  // 뾰족한 끝이 시작되는 어깨

  // 손잡이 + 둥근 끝
  ctx.fillStyle = sbRgb(SB_GRIP, k);
  ctx.beginPath();
  ctx.moveTo(f.ax + nx * .34, f.ay + ny * .34); ctx.lineTo(bx + nx * .34, by + ny * .34);
  ctx.lineTo(bx - nx * .34, by - ny * .34); ctx.lineTo(f.ax - nx * .34, f.ay - ny * .34); ctx.closePath(); ctx.fill();
  ctx.fillStyle = sbRgb(SB_POMMEL, k);
  ctx.beginPath(); ctx.arc(f.ax, f.ay, hw * .5, 0, 6.3); ctx.fill();

  // 날: 붉은 빛 번짐(Rising Slash 의 붉은 glow) → Rising Slash 와 같은 3색 그라데이션
  ctx.beginPath();
  ctx.moveTo(bx + nx, by + ny); ctx.lineTo(sx + nx, sy + ny); ctx.lineTo(f.ex, f.ey); ctx.lineTo(sx - nx, sy - ny); ctx.lineTo(bx - nx, by - ny); ctx.closePath();
  ctx.strokeStyle = 'rgba(255,26,10,.16)'; ctx.lineWidth = 5 + hw * .35; ctx.stroke();      // 덧셈 합성(lighter)을 쓰면 겹칠수록 주황/노랑으로 번지므로 일반 합성
  const g = ctx.createLinearGradient(bx + nx, by + ny, bx - nx, by - ny);
  g.addColorStop(0, sbRgb(SB_EDGE_L, k)); g.addColorStop(.5, sbRgb(SB_MID, k)); g.addColorStop(1, sbRgb(SB_EDGE_R, k));
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,190,' + (.85 * (.65 + .35 * k)) + ')'; ctx.lineWidth = 1 + hw * .07;        // 가운데 밝은 선 (Rising Slash 와 동일)
  ctx.beginPath(); ctx.moveTo(bx + ux * 1.5, by + uy * 1.5); ctx.lineTo(f.ex - ux * th * .7, f.ey - uy * th * .7); ctx.stroke();

  // 날밑
  ctx.fillStyle = sbRgb(SB_GUARD, k);
  ctx.beginPath();
  ctx.moveTo(bx - ux * 1.2 + nx * 1.5, by - uy * 1.2 + ny * 1.5); ctx.lineTo(bx + ux * 2.4 + nx * 1.5, by + uy * 2.4 + ny * 1.5);
  ctx.lineTo(bx + ux * 2.4 - nx * 1.5, by + uy * 2.4 - ny * 1.5); ctx.lineTo(bx - ux * 1.2 - nx * 1.5, by - uy * 1.2 - ny * 1.5); ctx.closePath(); ctx.fill();
}

const glowDot = (x, y, r, rgb, a) => {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fill();
};

/* ---------- 바닥 (장판 · 검 그림자 · 마법진) ---------- */
function drawStormFloor(cx, cy){
  if (storm.left <= 0) return;
  const k = Math.min(1, storm.age / .45), ease = 1 - Math.pow(1 - k, 3), fade = Math.min(1, storm.left / .5);
  const R = storm.tier.radius * ease;
  if (R < 4) return;
  const sp = storm.spin, TAU = S3_TAU;
  ctx.save();
  ctx.translate(storm.x - cx, storm.y - cy);
  ctx.globalAlpha = fade;

  // 붉은 장판
  const gl = ctx.createRadialGradient(0, 0, 4, 0, 0, R);
  gl.addColorStop(0, 'rgba(255,70,40,.40)'); gl.addColorStop(.55, 'rgba(200,20,20,.20)'); gl.addColorStop(1, 'rgba(120,0,0,0)');
  ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.3); ctx.fill();

  // 검 그림자: 땅에 드리운 검 모양을 한 번에 채워서 겹쳐도 진해지지 않음
  if (R > 14) {
    const o = sbOpen(), layers = sbLayers(R), pts = [], f = SB_TMP;
    ctx.beginPath();
    layers.forEach((L, li) => {
      for (let i = 0; i < L.n; i++) {
        sbGeom(L, li, i, o, 0, f);
        const c = Math.cos(f.yaw), s = Math.sin(f.yaw), hw = f.hw;
        const ex = f.tx - f.bx, ey = f.ty - f.by, ez = f.tz - f.bz, us = Math.max(0, 1 - hw * 2.2 / (Math.hypot(ex, ey, ez) || 1));
        const mx = f.bx + ex * us, my = f.by + ey * us, mz = f.bz + ez * us;
        pts.length = 0;
        pts.push([f.bx + s * hw, f.by - c * hw, f.bz], [mx + s * hw, my - c * hw, mz], [f.tx, f.ty, f.tz], [mx - s * hw, my + c * hw, mz], [f.bx - s * hw, f.by + c * hw, f.bz]);
        for (const p of pts) { const X = p[0] + p[2] * .3, Y = p[1] + p[2] * .18; p[0] = X; p[1] = Y; }
        let area = 0;
        for (let q = 0; q < pts.length; q++) { const a = pts[q], b = pts[(q + 1) % pts.length]; area += a[0] * b[1] - b[0] * a[1]; }
        if (area < 0) pts.reverse();
        pts.forEach((p, q) => q ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
        ctx.closePath();
      }
    });
    ctx.fillStyle = 'rgba(28,0,6,.34)'; ctx.fill('nonzero');
  }

  // 갈라진 땅 (어두운 금 + 틈새로 새는 붉은 빛)
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let i = 0; i < 9; i++) {
    const a = i * TAU / 9 + .3, j1 = Math.sin(i * 12.9898) * .12, j2 = Math.sin(i * 78.233) * .14;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * R * .14, Math.sin(a) * R * .14);
    ctx.lineTo(Math.cos(a + j1) * R * .38, Math.sin(a + j1) * R * .38);
    ctx.lineTo(Math.cos(a - j2) * R * .62, Math.sin(a - j2) * R * .62);
    ctx.lineTo(Math.cos(a + j1 * .6) * R * .86, Math.sin(a + j1 * .6) * R * .86);
    ctx.strokeStyle = 'rgba(25,4,4,.8)'; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,90,50,.55)'; ctx.lineWidth = 1; ctx.stroke();
  }

  // 회전하는 마법진 별 ({8/3} 별모양)
  ctx.save(); ctx.rotate(-sp * .5);
  ctx.strokeStyle = 'rgba(255,90,60,.55)'; ctx.lineWidth = 1.3;
  ctx.beginPath();
  for (let i = 0; i <= 8; i++) {
    const a = ((i * 3) % 8) * TAU / 8, px = Math.cos(a) * R * .6, py = Math.sin(a) * R * .6;
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.stroke(); ctx.restore();

  // 고리들
  ctx.strokeStyle = 'rgba(255,215,190,.6)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.3); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,80,55,.85)'; ctx.lineWidth = 2; ctx.setLineDash([10, 6]); ctx.lineDashOffset = -sp * 30;
  ctx.beginPath(); ctx.arc(0, 0, R * .92, 0, 6.3); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,170,120,.5)'; ctx.lineWidth = 1.2; ctx.setLineDash([3, 7]); ctx.lineDashOffset = sp * 24;
  ctx.beginPath(); ctx.arc(0, 0, R * .62, 0, 6.3); ctx.stroke();
  ctx.setLineDash([]);

  // 바깥 눈금 (천천히 회전)
  ctx.save(); ctx.rotate(sp * .4);
  ctx.strokeStyle = 'rgba(255,140,100,.75)'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 24; i++) {
    const a = i * TAU / 24, c = Math.cos(a), s = Math.sin(a), e = i % 3 ? 1.06 : 1.12;
    ctx.moveTo(c * R * 1.01, s * R * 1.01); ctx.lineTo(c * R * e, s * R * e);
  }
  ctx.stroke(); ctx.restore();

  // 중심에서 퍼지는 파동
  const pt = (storm.age * 1.6) % 1;
  ctx.globalAlpha = fade * (1 - pt) * .6;
  ctx.strokeStyle = 'rgba(255,120,80,1)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, R * pt, 0, 6.3); ctx.stroke();

  // 발동 순간의 충격파
  if (k < 1) {
    ctx.globalAlpha = fade * (1 - k);
    ctx.strokeStyle = 'rgba(255,235,210,.9)'; ctx.lineWidth = 4 + 6 * (1 - k);
    ctx.beginPath(); ctx.arc(0, 0, R * 1.04, 0, 6.3); ctx.stroke();
  }
  ctx.restore();
}

/* ---------- 본체: 사방으로 펼쳐져 도는 붉은 검 ---------- */
const SB_GHOST_A = [.30, .18, .09];               // 회전 잔상(검 뒤에 남는 흐린 검)의 진하기
// pass 0 = 검 뒤쪽(먼) 장식, pass 1 = 검 앞쪽(가까운) 장식  — 중심면(zc)보다 깊이가 작으면 뒤, 크면 앞
function sbDecor(pass, R, o, fade, zc, layers){
  const age = storm.age, sp = storm.spin, TAU = S3_TAU;
  const isFront = (key) => (key >= zc) === (pass === 1);
  ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';

  if (pass === 0) {
    // 빛기둥 + 뒤쪽 붉은 후광
    const top = s3y(0, zc + 200), base = s3y(0, 0), pw = 26 * (.6 + .4 * o);
    const pg = ctx.createLinearGradient(0, base, 0, top);
    pg.addColorStop(0, 'rgba(255,50,30,' + (.34 * fade) + ')'); pg.addColorStop(.5, 'rgba(255,80,50,' + (.13 * fade) + ')'); pg.addColorStop(1, 'rgba(255,120,90,0)');
    ctx.fillStyle = pg; ctx.beginPath();
    ctx.moveTo(-pw, base); ctx.lineTo(-pw * .25, top); ctx.lineTo(pw * .25, top); ctx.lineTo(pw, base); ctx.closePath(); ctx.fill();
    glowDot(0, s3y(0, zc), 78 + Math.sin(age * 6) * 5, '255,40,24', .5 * fade);

    // 회전 잔상: 바깥 세 겹이 돌아간 반대쪽에 흐린 검을 몇 장 겹쳐 남김 (빠를수록 길고 진하게). 순수한 붉은색 유지를 위해 일반 합성
    ctx.globalCompositeOperation = 'source-over';
    for (let li = 0; li < 3; li++) {
      const L = layers[li], w = sbOmega(L, age), step = Math.sign(w) * Math.min(.2, Math.abs(w) * .03);
      const amp = Math.min(1, Math.abs(w) / 4) * fade * (li ? .85 : 1);
      for (let j = 3; j >= 1; j--) {
        ctx.fillStyle = 'rgba(232,26,22,' + (SB_GHOST_A[j - 1] * amp) + ')';
        ctx.beginPath();
        for (let i = 0; i < L.n; i++) { const f = sbGeom(L, li, i, o, -j * step, SB_TMP); sbBladeSub(f.ax, f.ay, f.ex, f.ey, f.hw); }
        ctx.fill();
      }
    }
    ctx.globalCompositeOperation = 'lighter';
  }

  // 소용돌이 불씨: 아래에서 위로, 안으로 모였다 퍼지며 상승 (붉은 계열)
  const emberN = 30 + (storm.tier.lv - 1) * 8;
  for (let j = 0; j < emberN; j++) {
    const f = (j * .381 + age * .42) % 1, a = j * 2.399 + sp * (.4 + .6 * f);
    const r = 20 + (R * .85 - 20) * Math.sin(f * Math.PI), z = 8 + f * 150;
    const X = r * Math.cos(a), Y = r * Math.sin(a);
    if (!isFront(Y * S3_K + z)) continue;
    glowDot(s3x(X, z), s3y(Y, z), 2.2 + (j % 3) * 1.0, j % 3 ? '255,70,40' : '255,170,110', Math.sin(f * Math.PI) * .9 * fade);
  }

  if (pass === 1) {      // 바깥 검 끝의 반짝임
    for (let n = 0; n < SB_N; n++) {
      const t = SB_LIST[n];
      if (t.li !== 0) continue;
      const tw = .55 + .45 * Math.sin(age * 9 + t.yaw * 3), sz = 5 + 6 * tw;
      glowDot(t.ex, t.ey, 9, '255,120,100', .75 * fade);
      ctx.strokeStyle = 'rgba(255,235,225,' + (.75 * fade * tw) + ')'; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(t.ex - sz, t.ey); ctx.lineTo(t.ex + sz, t.ey); ctx.moveTo(t.ex, t.ey - sz); ctx.lineTo(t.ex, t.ey + sz); ctx.stroke();
    }
    // 검이 모이는 뜨거운 중심
    const cy = s3y(0, zc), pulse = 1 + Math.sin(age * 18) * .08, cr = (20 + 26 * (1 - Math.min(1, age / .45))) * pulse;
    glowDot(0, cy, cr * 1.9, '255,50,30', .55 * fade);
    glowDot(0, cy, cr, '255,150,110', .85 * fade);
    glowDot(0, cy, cr * .5, '255,245,235', .95 * fade);
  }
  ctx.globalCompositeOperation = 'source-over';
}

function drawStorm(cx, cy){
  if (storm.left <= 0) return;
  const k = Math.min(1, storm.age / .45), ease = 1 - Math.pow(1 - k, 3), fade = Math.min(1, storm.left / .5);
  const R = storm.tier.radius * ease;
  if (R < 12) return;
  const o = sbOpen(), layers = sbLayers(R), zc = 52 + 6 * Math.sin(storm.age * 2.6);

  sbBuild(layers, o);
  const vis = SB_LIST.slice(0, SB_N).sort((a, b) => a.d - b.d);       // 먼 검부터 → 가까운 검 순

  ctx.save();
  ctx.translate(storm.x - cx, storm.y - cy);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  ctx.globalAlpha = 1;
  sbDecor(0, R, o, fade, zc, layers);

  ctx.globalAlpha = fade;
  for (const f of vis) sbDrawSword(f);

  ctx.globalAlpha = 1;
  sbDecor(1, R, o, fade, zc, layers);
  ctx.restore();
}
