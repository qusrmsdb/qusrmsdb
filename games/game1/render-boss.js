/* ==============================================================
   render-boss.js — 비밀 던전 보스 「비연(飛燕)」 그리기 (달빛 설원 던전)
   참고 그림: 검푸른 제비 · 붉은 얼굴과 두건(금빛 문양) · 청록 눈빛 · 청동 어깨 갑옷 · 두 자루 단검을 움켜쥔 발톱 · 푸른 바람 소용돌이.
   (게임 규칙 없이 "모양"만 담당. 보스 자리는 dungeon.js 의 dungeon.boss, 설정은 config.js SECRET_BOSS)
   그림 좌표: 몸통 중심이 (0,0), 새는 왼쪽을 본다. 설계 폭 약 460px → BIYEON.size 로 배율을 줌.
   레이어 순서: 바닥 룬 진·오라 → 뒤 바람 → 꼬리 → 먼 날개 → 몸통 → 단검·발톱 → 머리 → 가까운 날개 → 어깨 갑옷 → 두건 → 앞 바람 → 입자 → 이름표
   ============================================================== */
"use strict";

const BIYEON = { size: 1.0 };   // ★ 화면에 그려지는 크기 배율 (1 = 설계 폭 460px)

const biyeonArt = (() => {
  const TAU = 6.2832;
  const lg = (x0, y0, x1, y1, stops) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
  const rg = (x, y, r0, r1, stops) => { const g = ctx.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
  const glow = (c, b) => { if (!lowSpec) { ctx.shadowColor = c; ctx.shadowBlur = b; } };
  const noGlow = () => { ctx.shadowBlur = 0; ctx.shadowColor = 'transparent'; };

  /* 깃털 한 장: 뿌리(0,0)에서 +x 로 len. 깃대 · 깃가지 결 · 끝 청백 광택 · 윗면 달빛 테두리 */
  function feather(len, wid, c0, c1, tip, rim){
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(len * .25, -wid * 1.05, len * .7, -wid * .8, len, 0);
    ctx.bezierCurveTo(len * .72, wid * .7, len * .3, wid * .95, 0, 0);
    ctx.fillStyle = lg(0, 0, len, 0, [[0, c0], [.7, c1], [1, c1]]); ctx.fill();
    if (tip) { ctx.fillStyle = lg(len * .55, 0, len, 0, [[0, 'rgba(120,220,255,0)'], [1, 'rgba(150,225,255,.42)']]); ctx.fill(); }
    ctx.strokeStyle = 'rgba(4,8,20,.9)'; ctx.lineWidth = 1.2; ctx.stroke();
    if (!lowSpec) {
      ctx.beginPath();
      for (let j = 1; j <= 6; j++) {            // 깃가지(바브) 결
        const x = len * j / 7, h = wid * (.7 - Math.abs(j - 3) * .08);
        ctx.moveTo(x, 0); ctx.lineTo(x + len * .1, -h * .72); ctx.moveTo(x, 0); ctx.lineTo(x + len * .1, h * .62);
      }
      ctx.strokeStyle = 'rgba(150,190,240,.2)'; ctx.lineWidth = .7; ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(len * .04, 0); ctx.lineTo(len * .96, 0);               // 깃대
    ctx.strokeStyle = 'rgba(190,215,250,.55)'; ctx.lineWidth = 1; ctx.stroke();
    if (rim) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(len * .25, -wid * 1.05, len * .7, -wid * .8, len, 0); ctx.strokeStyle = 'rgba(150,215,255,.55)'; ctx.lineWidth = 1.3; ctx.stroke(); }
  }

  /* 날개: 어깨(sx,sy)에서 a0~a1 부채꼴. 풍절깃(가장 길고 끝이 푸르게 빛남) → 이차깃 → 큰 덮깃 → 중간 덮깃 → 작은 덮깃. 앞날개엔 뼈대(앞가장자리) */
  function wing(sx, sy, a0, a1, L, flap, front, t){
    ctx.save(); ctx.translate(sx, sy);
    const layers = [
      { n: 16, k: 1,   w: 30, r: .1,  c0: '#18213d', c1: '#3f5f96', tip: true,  rim: true },
      { n: 15, k: .8,  w: 33, r: .14, c0: '#131b33', c1: '#30496f', tip: false, rim: false },
      { n: 13, k: .56, w: 33, r: .18, c0: '#10172b', c1: '#283e66', tip: false, rim: false },
      { n: 11, k: .38, w: 29, r: .22, c0: '#0d1324', c1: '#223458', tip: false, rim: false },
      { n: 9,  k: .22, w: 24, r: .26, c0: '#0a0f1e', c1: '#1b2a49', tip: false, rim: false },
    ];
    for (const ly of layers) {
      for (let i = 0; i < ly.n; i++) {
        const u = i / (ly.n - 1), wave = Math.sin(t * 4.2 - u * 2.4) * .035 * (1 - ly.k * .4);
        const a = a0 + (a1 - a0) * u + flap * (.4 + u * .6) + wave;
        const len = L * ly.k * (.76 + .24 * Math.sin(u * 3.14 * .92 + .25));
        ctx.save(); ctx.rotate(a); ctx.translate(L * ly.r * ly.k * .5, 0);
        feather(len, ly.w, ly.c0, ly.c1, ly.tip, ly.rim && i % 2 === 0);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  /* 단검: 손잡이 끝(0,0)에서 +x 로 칼날. 휜 은빛 칼날 · 톱날 · 청록 룬 · 금빛 날밑과 보석 */
  function dagger(len, t){
    // 손잡이 (감긴 가죽)
    ctx.fillStyle = '#17131f'; ctx.fillRect(-34, -5, 38, 10);
    ctx.strokeStyle = '#7a5a2a'; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i < 6; i++) { ctx.moveTo(-32 + i * 6, -5); ctx.lineTo(-28 + i * 6, 5); } ctx.stroke();
    ctx.beginPath(); ctx.arc(-36, 0, 7, 0, TAU); ctx.fillStyle = lg(-43, -7, -29, 7, [[0, '#e0bd68'], [1, '#6a4a18']]); ctx.fill(); ctx.strokeStyle = '#2b1f0c'; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.beginPath(); ctx.arc(-36, 0, 2.6, 0, TAU); ctx.fillStyle = '#6ae8ff'; glow('#6ae8ff', 8); ctx.fill(); noGlow();
    // 날밑
    ctx.beginPath(); ctx.moveTo(0, -20); ctx.quadraticCurveTo(14, -10, 16, 0); ctx.quadraticCurveTo(14, 10, 0, 20); ctx.quadraticCurveTo(6, 0, 0, -20);
    ctx.fillStyle = lg(0, -20, 0, 20, [[0, '#f0d58a'], [.5, '#b08a42'], [1, '#6a4a18']]); ctx.fill(); ctx.strokeStyle = '#2b1f0c'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.beginPath(); ctx.arc(8, 0, 3.4, 0, TAU); ctx.fillStyle = '#7cecff'; glow('#6ae8ff', 10); ctx.fill(); noGlow();
    // 칼날
    ctx.beginPath();
    ctx.moveTo(12, -11);
    ctx.bezierCurveTo(len * .3, -34, len * .62, -32, len, 8);               // 등 (볼록)
    ctx.bezierCurveTo(len * .66, 0, len * .5, 8, len * .42, 20);            // 안쪽 날
    ctx.lineTo(len * .34, 14); ctx.lineTo(len * .28, 24); ctx.lineTo(len * .2, 14); ctx.lineTo(len * .14, 22);   // 톱날
    ctx.lineTo(16, 11);
    ctx.closePath();
    ctx.fillStyle = lg(0, -34, 0, 24, [[0, '#ffffff'], [.35, '#c3cddc'], [.7, '#7d899c'], [1, '#3c4454']]); ctx.fill();
    ctx.strokeStyle = '#222a38'; ctx.lineWidth = 1.6; ctx.stroke();
    // 칼등 가시
    ctx.fillStyle = '#8b97aa'; ctx.strokeStyle = '#222a38'; ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) { const x = len * (.2 + i * .15), y = -22 - Math.sin(i * .9) * 4 + i * 2; ctx.beginPath(); ctx.moveTo(x - 8, y + 2 + i); ctx.lineTo(x + 3, y - 12 + i * 2); ctx.lineTo(x + 10, y + 1 + i * 2); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    // 홈과 청록 룬
    ctx.beginPath(); ctx.moveTo(26, -2); ctx.bezierCurveTo(len * .42, -16, len * .66, -14, len * .9, 4);
    ctx.strokeStyle = 'rgba(30,40,60,.85)'; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = .9; ctx.beginPath(); ctx.moveTo(28, -6); ctx.bezierCurveTo(len * .42, -20, len * .66, -18, len * .86, 1); ctx.stroke();
    const pu = .6 + .4 * Math.sin(t * 3);
    ctx.save(); ctx.globalAlpha = pu; glow('#5fe6ff', 8); ctx.strokeStyle = '#7ff0ff'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) { const x = len * (.32 + i * .13), y = -9 + i * 1.8; ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x + 4, y + 1); ctx.lineTo(x - 1, y + 4); ctx.stroke(); }
    ctx.restore(); noGlow();
  }

  /* 발톱: 다리 → 3갈래 발가락 + 갈고리 발톱 */
  function talon(x, y, ang){
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#0c0d12'; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(14, 20); ctx.stroke();
    ctx.strokeStyle = '#2a2c36'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(14, 20); ctx.stroke();
    ctx.strokeStyle = '#555a68'; ctx.lineWidth = 1.2; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(2 + i * 3, -4 + i * 6); ctx.lineTo(8 + i * 3, -1 + i * 6); ctx.stroke(); }   // 비늘
    for (let i = -1; i <= 1; i++) {
      ctx.strokeStyle = '#0c0d12'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(14, 20); ctx.quadraticCurveTo(26 + i * 7, 26 + i * 6, 30 + i * 11, 40 + i * 3); ctx.stroke();
      ctx.strokeStyle = '#2f313c'; ctx.lineWidth = 4.6; ctx.stroke();
      ctx.fillStyle = lg(0, 0, 0, 12, [[0, '#f2f4f8'], [1, '#8b909c']]); ctx.beginPath(); ctx.moveTo(30 + i * 11 - 4, 38 + i * 3); ctx.quadraticCurveTo(34 + i * 11, 48 + i * 3, 30 + i * 11 + 2, 54 + i * 3); ctx.lineTo(30 + i * 11 + 4, 39 + i * 3); ctx.fill();
    }
    ctx.restore();
  }

  /* 바람 소용돌이: 양끝이 가늘어지는 초승달 호 여러 겹 (시간에 따라 천천히 회전) */
  function wind(cx, cy, rx, ry, a0, span, w, alpha, rot){
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
    for (let k = 0; k < 4; k++) {
      const s0 = a0 + k * .1, sp = span - k * .42, th = w * (1 - k * .22), N = 22;
      ctx.beginPath();
      for (let i = 0; i <= N; i++) { const u = i / N, ang = s0 + sp * u, r = 1 + Math.sin(u * Math.PI) * th / rx * .5; ctx.lineTo(Math.cos(ang) * rx * r, Math.sin(ang) * ry * r); }
      for (let i = N; i >= 0; i--) { const u = i / N, ang = s0 + sp * u, r = 1 - Math.sin(u * Math.PI) * th / rx * .5; ctx.lineTo(Math.cos(ang) * rx * r, Math.sin(ang) * ry * r); }
      ctx.closePath();
      ctx.globalAlpha = alpha * (k === 0 ? 1 : k === 3 ? .45 : .72);
      if (k === 0) glow('#9fe8ff', 12);
      ctx.fillStyle = k === 0 ? 'rgba(232,251,255,.95)' : 'rgba(150,222,255,.78)'; ctx.fill();
      noGlow();
    }
    ctx.restore(); ctx.globalAlpha = 1;
  }

  /* 두건(스카프): 목을 감는 매듭 + 길게 휘날리는 천 두 장. 금빛 테두리와 소용돌이 문양, 찢어진 끝 */
  function scarf(t){
    const w1 = Math.sin(t * 3) * 9, w2 = Math.sin(t * 3 + 1.2) * 12, w3 = Math.sin(t * 3.4 + 2.2) * 10;
    // 뒤쪽 천 (어두운 붉은색)
    ctx.beginPath(); ctx.moveTo(-8, 10);
    ctx.bezierCurveTo(34, -14, 86 + w1, -34, 168 + w3, -58);
    ctx.lineTo(186 + w3, -50); ctx.lineTo(170 + w3, -40); ctx.lineTo(188 + w3, -30);
    ctx.bezierCurveTo(120, -22, 60, 8, 14, 30); ctx.closePath();
    ctx.fillStyle = lg(0, 0, 180, -50, [[0, '#7a1218'], [1, '#b8332c']]); ctx.fill(); ctx.strokeStyle = '#3a080c'; ctx.lineWidth = 1.5; ctx.stroke();
    // 목에 감긴 천
    ctx.beginPath(); ctx.moveTo(-70, 2); ctx.quadraticCurveTo(-52, 38, -10, 42); ctx.lineTo(4, 16); ctx.quadraticCurveTo(-34, 14, -54, -14); ctx.closePath();
    ctx.fillStyle = lg(-70, 0, 4, 42, [[0, '#e24a34'], [1, '#8a1a1e']]); ctx.fill(); ctx.strokeStyle = '#3a080c'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,170,120,.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-60, 6); ctx.quadraticCurveTo(-44, 32, -12, 34); ctx.stroke();
    // 매듭
    ctx.beginPath(); ctx.ellipse(-14, 28, 14, 10, .5, 0, TAU); ctx.fillStyle = lg(-28, 18, 0, 38, [[0, '#f0553a'], [1, '#7a1218']]); ctx.fill(); ctx.strokeStyle = '#3a080c'; ctx.lineWidth = 1.6; ctx.stroke();
    // 위로 길게 휘날리는 메인 천
    ctx.beginPath(); ctx.moveTo(-28, -6);
    ctx.bezierCurveTo(-6, -70, 40 + w1, -120, 118 + w2, -150 + w2 * .3);
    ctx.lineTo(150 + w2, -160); ctx.lineTo(134 + w2, -142); ctx.lineTo(168 + w2, -146); ctx.lineTo(142 + w2, -126);     // 찢어진 끝
    ctx.bezierCurveTo(92 + w1, -108, 40, -56, 8, 4);
    ctx.closePath();
    ctx.fillStyle = lg(-20, 0, 150, -150, [[0, '#a41f24'], [.5, '#dd4430'], [1, '#f0715a']]); ctx.fill(); ctx.strokeStyle = '#3a080c'; ctx.lineWidth = 1.8; ctx.stroke();
    // 천 주름
    ctx.strokeStyle = 'rgba(70,6,10,.45)'; ctx.lineWidth = 1.4;
    for (let k = 1; k <= 3; k++) { ctx.beginPath(); ctx.moveTo(-18 + k * 4, -10 - k * 3); ctx.bezierCurveTo(4 + k * 8, -60 - k * 6, 44 + w1 + k * 10, -104 - k * 4, 120 + w2 - k * 6, -140 + k * 4 + w2 * .3); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,200,160,.4)'; ctx.beginPath(); ctx.moveTo(-14, -14); ctx.bezierCurveTo(10, -74, 52 + w1, -118, 124 + w2, -148 + w2 * .3); ctx.stroke();
    // 금빛 테두리 + 소용돌이 문양
    ctx.strokeStyle = '#e8bf5c'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-24, -9); ctx.bezierCurveTo(-2, -72, 42 + w1, -122, 116 + w2, -152 + w2 * .3); ctx.stroke();
    glow('#e8bf5c', 5);
    for (const [x, y, r] of [[8, -38, 8], [34 + w1 * .3, -72, 7.5], [64 + w1 * .6, -98, 7], [96 + w2 * .7, -122, 6.5], [126 + w2 * .8, -142, 5.5]]) {
      ctx.beginPath(); ctx.arc(x, y, r, .3, 4.7); ctx.arc(x + 1, y, r * .55, 4.7, .9, true); ctx.arc(x + 1.5, y, r * .2, .9, 5.2); ctx.stroke();
    }
    noGlow();
  }

  /* 청동 어깨 갑옷: 겹친 3장의 판 + 가시 + 리벳 + 청록 보석 */
  function plate(x, y, rot, s, t){
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
    for (let i = 2; i >= 0; i--) {              // 아래 판일수록 크게
      const k = 1 + i * .26, oy = i * 9;
      ctx.beginPath(); ctx.moveTo(-22 * k, 8 + oy); ctx.quadraticCurveTo(-19 * k, -26 * k + oy, 5 * k, -32 * k + oy); ctx.quadraticCurveTo(26 * k, -25 * k + oy, 24 * k, 6 + oy); ctx.quadraticCurveTo(0, 18 + oy, -22 * k, 8 + oy); ctx.closePath();
      ctx.fillStyle = lg(-22 * k, -32 * k, 24 * k, 14, [[0, '#f0d58a'], [.4, '#b58e46'], [1, '#4f3a16']]); ctx.fill();
      ctx.strokeStyle = '#2b1f0c'; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,240,190,.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-17 * k, 2 + oy); ctx.quadraticCurveTo(-15 * k, -22 * k + oy, 4 * k, -28 * k + oy); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(-6, -32); ctx.lineTo(4, -52); ctx.lineTo(14, -30); ctx.closePath();       // 가시
    ctx.fillStyle = lg(0, -52, 0, -30, [[0, '#f6e2a0'], [1, '#8a6a2a']]); ctx.fill(); ctx.strokeStyle = '#2b1f0c'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.strokeStyle = 'rgba(40,28,10,.8)'; ctx.lineWidth = 1.3;                                           // 새겨진 문양
    ctx.beginPath(); ctx.moveTo(-12, 0); ctx.quadraticCurveTo(-10, -20, 4, -24); ctx.quadraticCurveTo(16, -18, 15, 0); ctx.stroke();
    ctx.fillStyle = '#4a3512'; for (const [rx, ry] of [[-14, 6], [16, 6], [1, -26]]) { ctx.beginPath(); ctx.arc(rx, ry, 2.2, 0, TAU); ctx.fill(); }
    const pu = .7 + .3 * Math.sin(t * 3);
    ctx.beginPath(); ctx.arc(2, -8, 5, 0, TAU); ctx.fillStyle = '#7cecff'; ctx.globalAlpha = pu; glow('#5fe6ff', 12); ctx.fill(); noGlow(); ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.arc(1, -9, 1.8, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.restore();
  }

  return { feather, wing, dagger, talon, wind, scarf, plate, rg, lg, glow, noGlow, TAU };
})();

/* 바닥 룬 마법진 + 달빛 오라 (보스 발밑, 월드 배율 S 적용) */
function drawBiyeonFloor(S, t, pulse){
  const A = biyeonArt, TAU = A.TAU;
  ctx.save(); ctx.translate(0, 150 * S);
  ctx.scale(1, .26);
  const R = 330 * S;
  const g = A.rg(0, 0, R * .1, R * 1.05, [[0, 'rgba(110,200,255,.30)'], [.6, 'rgba(70,140,230,.14)'], [1, 'rgba(70,140,230,0)']]);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R * 1.05, 0, TAU); ctx.fill();
  ctx.lineWidth = 3 / .26 * .35; ctx.strokeStyle = 'rgba(150,225,255,' + (.55 * pulse) + ')';
  ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke();
  ctx.lineWidth = 1.6 / .26 * .35; ctx.strokeStyle = 'rgba(150,225,255,.45)';
  ctx.beginPath(); ctx.arc(0, 0, R * .84, 0, TAU); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, R * .5, 0, TAU); ctx.stroke();
  // 회전하는 룬 눈금 + 별 모양
  ctx.save(); ctx.rotate(t * .25);
  ctx.strokeStyle = 'rgba(170,235,255,.65)'; ctx.lineWidth = 2;
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, r0 = R * .86, r1 = R * (i % 3 === 0 ? .97 : .92); ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.stroke(); }
  ctx.rotate(-t * .5);
  ctx.beginPath(); for (let i = 0; i <= 5; i++) { const a = i * TAU * 2 / 5 - 1.5708, x = Math.cos(a) * R * .5, y = Math.sin(a) * R * .5; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
  ctx.restore();
  ctx.restore();
}

/* 비연 한 마리 그리기. b = {x, y, name} (월드 좌표) */
function drawBiyeon(b, cx, cy){
  const A = biyeonArt, now = performance.now(), t = now / 1000;
  const sx = b.x - cx, sy = b.y - cy, S = BIYEON.size;
  if (sx < -460 * S || sx > vw + 460 * S || sy < -400 * S || sy > vh + 400 * S) return;   // 화면 밖
  const bob = Math.sin(t * 2) * 11, flap = Math.sin(t * 3.6) * .1, TAU = A.TAU, pulse = .75 + .25 * Math.sin(t * 2.4);

  ctx.save();
  ctx.translate(sx, sy);

  // 바닥 그림자 + 룬 마법진 + 오라
  ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.ellipse(0, 150 * S, 190 * S * (1 - bob / 260), 28 * S, 0, 0, TAU); ctx.fill();
  drawBiyeonFloor(S, t, pulse);
  const aura = A.rg(0, -10 * S, 10, 330 * S, [[0, 'rgba(130,210,255,' + (.34 * pulse) + ')'], [.5, 'rgba(70,120,220,.12)'], [1, 'rgba(70,120,220,0)']]);
  ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(0, -10 * S, 330 * S, 0, TAU); ctx.fill();

  ctx.translate(0, bob * S);
  ctx.scale(S, S);
  ctx.scale(1 + Math.sin(t * 2) * .006, 1 + Math.sin(t * 2) * .01);   // 숨쉬기

  // ── 뒤쪽 바람 ──
  A.wind(-20, 10, 240, 150, 3.4, 2.7, 22, .55, t * .3);
  A.wind(30, 40, 255, 130, .1, 2.6, 20, .5, -t * .28 + .4);

  // ── 꼬리 (제비 꼬리: 길게 갈라진 세 가닥) ──
  ctx.save(); ctx.translate(46, 40); ctx.rotate(.05 + Math.sin(t * 2) * .035);
  for (const [dx, dy, wd] of [[190, 118, 12], [150, 160, 10], [96, 150, 8]]) {
    ctx.beginPath(); ctx.moveTo(0, -12); ctx.bezierCurveTo(dx * .4, dy * .1, dx * .75, dy * .5, dx, dy); ctx.bezierCurveTo(dx * .62, dy * .7 + wd, dx * .3, dy * .4 + wd * 1.4, 6, 20); ctx.closePath();
    ctx.fillStyle = A.lg(0, 0, dx, dy, [[0, '#1b2540'], [.7, '#0d1326'], [1, '#2c4268']]); ctx.fill(); ctx.strokeStyle = '#050813'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(12, 2); ctx.bezierCurveTo(dx * .4, dy * .2, dx * .7, dy * .5, dx * .96, dy * .98); ctx.strokeStyle = 'rgba(140,180,230,.35)'; ctx.lineWidth = 1; ctx.stroke();
  }
  ctx.restore();

  // ── 먼 쪽 날개 (왼쪽 위로 치켜든 날개) ──
  A.wing(-38, -30, -3.0 + flap, -1.9 + flap, 270, flap * 2, false, t);

  // ── 몸통 ──
  ctx.beginPath(); ctx.ellipse(8, 16, 64, 46, .32, 0, TAU);
  ctx.fillStyle = A.lg(-40, -36, 56, 70, [[0, '#364772'], [.5, '#1b2545'], [1, '#0b1126']]); ctx.fill(); ctx.strokeStyle = '#060a16'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.ellipse(8, 16, 64, 46, .32, 0, TAU); ctx.clip();
  const rimg = A.rg(-40, -10, 6, 90, [[0, 'rgba(120,190,255,.28)'], [1, 'rgba(120,190,255,0)']]); ctx.fillStyle = rimg; ctx.fillRect(-90, -50, 180, 130);   // 달빛 받는 쪽 광택
  ctx.strokeStyle = 'rgba(130,170,230,.26)'; ctx.lineWidth = 1.1;                                                               // 가슴 깃털 비늘
  for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) { ctx.beginPath(); ctx.arc(-34 + c * 17 + (r % 2) * 8, -6 + r * 12, 8.5, .2, 2.95); ctx.stroke(); }
  ctx.restore();
  // 붉게 타오르는 균열 문양
  const hot = .65 + .35 * Math.sin(t * 3.3);
  ctx.save(); ctx.globalAlpha = hot; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; A.glow('#ff6a2a', 12);
  for (const [w, c, pts] of [[3, '#ff8a3a', [[-14, 40], [0, 28], [-4, 14], [12, 8], [20, -4]]], [2.4, '#ff9a4a', [[24, 44], [34, 30], [48, 26], [58, 12]]], [2, '#ffb060', [[36, -6], [48, 2], [58, -8]]], [2, '#ff8a3a', [[-32, 28], [-44, 16], [-40, 4]]], [1.6, '#ffc080', [[8, 44], [14, 54]]]]) {
    ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke();
  }
  ctx.restore(); A.noGlow();

  // ── 발톱과 단검 (몸 아래, 나란히 왼쪽 아래를 겨눔) ──
  ctx.save(); ctx.translate(-36, 70); ctx.rotate(2.52 + Math.sin(t * 2) * .035); ctx.scale(1.3, 1.3); A.dagger(205, t); ctx.restore();
  ctx.save(); ctx.translate(40, 92); ctx.rotate(2.6 + Math.sin(t * 2 + 1) * .035); ctx.scale(1.3, 1.3); A.dagger(205, t + 1); ctx.restore();
  A.talon(-28, 44, 2.1); A.talon(24, 54, 2.3);

  // ── 머리 ──
  ctx.save(); ctx.translate(-74, -12); ctx.rotate(-.12);
  // 뒤통수 깃 장식(관모)
  for (let i = 0; i < 4; i++) { ctx.save(); ctx.translate(14, -22 + i * 3); ctx.rotate(-.7 - i * .22 + Math.sin(t * 3 + i) * .04); A.feather(46 - i * 6, 8, '#18213d', '#3a5688', false, false); ctx.restore(); }
  ctx.beginPath(); ctx.ellipse(0, 0, 44, 38, 0, 0, TAU);
  ctx.fillStyle = A.lg(-34, -34, 34, 34, [[0, '#3a4d7a'], [1, '#0e152b']]); ctx.fill(); ctx.strokeStyle = '#060a16'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.strokeStyle = 'rgba(130,170,230,.28)'; ctx.lineWidth = 1; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(14 + (i % 2) * 8, -10 + i * 6, 7, 3.3, 5.7); ctx.stroke(); }
  // 붉은 얼굴
  ctx.beginPath(); ctx.moveTo(-42, -2); ctx.quadraticCurveTo(-36, -30, -4, -30); ctx.quadraticCurveTo(14, -6, 8, 16); ctx.quadraticCurveTo(-8, 26, -26, 26); ctx.quadraticCurveTo(-40, 16, -42, -2); ctx.closePath();
  ctx.fillStyle = A.lg(-42, -30, 8, 26, [[0, '#ec5a40'], [.6, '#bd3226'], [1, '#7c1a1c']]); ctx.fill(); ctx.strokeStyle = 'rgba(60,8,10,.85)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,170,130,.35)'; ctx.lineWidth = 1; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-32 + i * 7, -22 + i * 4); ctx.lineTo(-28 + i * 7, -14 + i * 4); ctx.stroke(); }
  // 부리
  ctx.beginPath(); ctx.moveTo(-38, 6); ctx.quadraticCurveTo(-54, 10, -62, 28); ctx.quadraticCurveTo(-46, 26, -30, 18); ctx.closePath();
  ctx.fillStyle = A.lg(-60, 6, -30, 28, [[0, '#7a808c'], [1, '#2c2f38']]); ctx.fill(); ctx.strokeStyle = '#12141a'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-40, 8); ctx.quadraticCurveTo(-52, 12, -58, 24); ctx.stroke();
  // 눈: 청록 광채 + 뒤로 흐르는 빛줄기 + 매서운 눈썹
  ctx.save(); ctx.globalAlpha = .55; ctx.beginPath(); ctx.moveTo(-8, -8); ctx.quadraticCurveTo(30, -20, 78, -34); ctx.quadraticCurveTo(30, -10, -8, -3); ctx.fillStyle = 'rgba(110,230,255,.7)'; A.glow('#6ae8ff', 10); ctx.fill(); ctx.restore(); A.noGlow();
  ctx.save(); A.glow('#6ae8ff', 18); ctx.beginPath(); ctx.ellipse(-14, -7, 9.5, 6, .35, 0, TAU); ctx.fillStyle = '#7eeaff'; ctx.fill(); ctx.restore(); A.noGlow();
  ctx.beginPath(); ctx.ellipse(-14, -7, 3.4, 4.6, .35, 0, TAU); ctx.fillStyle = '#05283a'; ctx.fill();
  ctx.beginPath(); ctx.arc(-16, -9, 1.7, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(-28, -21); ctx.lineTo(4, -9); ctx.lineWidth = 4; ctx.strokeStyle = '#25080a'; ctx.lineCap = 'round'; ctx.stroke();
  ctx.restore();

  // ── 가까운 쪽 날개 (오른쪽 위로 크게 펼침) ──
  A.wing(34, -30, -1.62 - flap, -.05 - flap, 350, -flap * 2, true, t);

  // ── 어깨 갑옷 (양쪽 + 날개 뿌리) ──
  A.plate(-30, -40, -.6, 1.0, t);
  A.plate(30, -42, .15, 1.2, t);
  A.plate(66, -50, .55, .8, t);

  // ── 두건 (목을 감고 날개 위로 휘날림) ──
  A.scarf(t);

  // ── 앞쪽 바람 (몸 앞을 가로지름) ──
  A.wind(0, 14, 270, 140, 3.9, 2.5, 14, .6, t * .45);
  A.wind(10, 36, 225, 170, 1.0, 2.4, 12, .5, -t * .4 + 1);
  A.wind(-10, -10, 300, 110, 5.2, 1.9, 9, .4, t * .6 + 2);

  // 흩날리는 깃털
  for (let i = 0; i < 9; i++) {
    const ph = t * .55 + i * 1.3, fx = Math.sin(ph * 1.2 + i * 1.7) * 260, fy = ((ph * 46 + i * 80) % 420) - 220;
    ctx.save(); ctx.translate(fx, fy); ctx.rotate(ph * 2 + i); ctx.scale(.8, .8); ctx.globalAlpha = .85; A.feather(26, 6, '#10182e', '#2c4268', false, false); ctx.restore();
  }
  // 달빛 입자 (위로 피어오름)
  ctx.save(); A.glow('#aee8ff', 6); ctx.fillStyle = 'rgba(200,240,255,.9)';
  for (let i = 0; i < 22; i++) {
    const ph = (t * .12 + i * .137) % 1, px = Math.sin(i * 12.9898) * 280 + Math.sin(t + i) * 12, py = 170 - ph * 440;
    ctx.globalAlpha = Math.sin(ph * Math.PI) * .85; ctx.beginPath(); ctx.arc(px, py, 1.6 + (i % 3) * .8, 0, TAU); ctx.fill();
  }
  ctx.restore(); A.noGlow();
  ctx.restore();

  // ── 이름표 (보스 체력 장식 바 + 칭호) ──
  ctx.save();
  const ny = Math.max(sy - 360 * S + bob * S + 40, 62), bw = 260;   // 화면 위로 잘리지 않게 고정
  ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  ctx.font = '500 12px Hahmlet, serif'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,8,16,.85)'; ctx.strokeText('— 달빛 설원의 칼제비 —', sx, ny - 28); ctx.fillStyle = '#9fdcff'; ctx.fillText('— 달빛 설원의 칼제비 —', sx, ny - 28);
  ctx.font = '700 26px Hahmlet, serif'; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(10,8,16,.9)'; ctx.strokeText(b.name, sx, ny - 2);
  ctx.fillStyle = A.lg(0, ny - 24, 0, ny, [[0, '#fff1c4'], [1, '#e0a848']]); ctx.fillText(b.name, sx, ny - 2);
  ctx.fillStyle = 'rgba(10,6,12,.85)'; ctx.fillRect(sx - bw / 2 - 2, ny + 6, bw + 4, 12);
  ctx.fillStyle = A.lg(0, ny + 8, 0, ny + 16, [[0, '#ff6a58'], [1, '#a01a24']]); ctx.fillRect(sx - bw / 2, ny + 8, bw, 8);
  ctx.strokeStyle = 'rgba(222,178,92,.9)'; ctx.lineWidth = 1.6; ctx.strokeRect(sx - bw / 2 - 2, ny + 6, bw + 4, 12);
  ctx.fillStyle = '#e8c068'; for (const dx of [-bw / 2 - 8, bw / 2 + 8]) { ctx.beginPath(); ctx.moveTo(sx + dx, ny + 12); ctx.lineTo(sx + dx + (dx < 0 ? 6 : -6), ny + 7); ctx.lineTo(sx + dx + (dx < 0 ? 6 : -6), ny + 17); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}
