/* ==============================================================
   render-biyeon-fx.js — 비연 공격 예고 · 이펙트 그리기 (규칙 없이 모양만)
   · drawBiyeonTele : 바닥 예고. 피할 수 있게 하는 정보라 skillFx(스킬 이펙트 ON/OFF)와 무관하게 항상 그림
       'fan'  붉은 부채꼴(베기) · 'line' 붉은 직선 띠(진공 칼날) · 'dive' 붉은 대각선 띠 + 조준점(제비 반환, 조준이 고정되면 선이 굵고 밝아짐)
   · drawBiyeonFront: 할퀴기 궤적 · 바람 고리 · 돌진 번개 궤적(biyeonFx) + 날아가는 진공 칼날(biyeonShots).
     biyeon.js 의 b.tele / biyeonFx / biyeonShots 를 읽음
   · 투창: 예고 'volley'(수리검 길마다 붉은 선 — 선 사이가 빈틈) · 날아가는 수리검(biyeonStars) 은 drawBiyeonFront 가 그림
   · 폭풍의 눈(필살기): drawBiyeonEyeFloor(바닥 소용돌이·회오리 기둥·투사체 예고 길 — main.js 가 바닥 구간에서 부름) · drawBiyeonEyeFront(날아가는 돌·나무 · 그로기 별·타이머 — drawBiyeonFront 가 부름). biyeon.js 의 b.eye · biyeonDebris 를 읽음
   · 상승 기류: drawBiyeonStorm — 전투 구역 테두리의 회오리 구역(예고 붉은 경고 줄무늬 → 폭풍 장판·회오리 기둥·솟는 입자·번개·빛의 벽이 밀려옴 → 영구 유지). 바닥 그리기 구간에서 부름 (biyeon.js b.up)
   · 폭풍 공통 도구(번개 bfxBolt · 번쩍임 bfxFlash · 안개 덩어리 bfxPuff · 둘레 좌표 bfxPerim · 저사양 배율 bfxQ)는 상승 기류 구간 맨 위에 있음
   ============================================================== */
"use strict";

function drawBiyeonTele(cx, cy){
  const b = biyeonCur(); if (!b || !b.tele) return;
  const T = b.tele, g = biyeonGround(b), x = g.x - cx, y = g.y - cy, now = performance.now() / 1000;
  ctx.save();
  if (T.k === 'fan') {
    const a0 = T.aim - T.arc / 2, a1 = T.aim + T.arc / 2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, T.r, a0, a1); ctx.closePath();
    ctx.fillStyle = 'rgba(255,70,60,' + (.10 + .08 * T.p) + ')'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, Math.max(1, T.r * T.p), a0, a1); ctx.closePath();   // 안쪽부터 차오름 = 곧 들어올 타이밍
    ctx.fillStyle = 'rgba(255,90,70,' + (.16 + .24 * T.p) + ')'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, T.r, a0, a1); ctx.closePath();
    ctx.strokeStyle = 'rgba(255,150,120,' + (.55 + .35 * Math.sin(now * 24)) + ')'; ctx.lineWidth = 2; ctx.stroke();
  } else if (T.k === 'line') {   // 진공 칼날: 비연에서 조준 방향으로 뻗는 직선 띠 (칼날 폭만큼)
    ctx.translate(x, y); ctx.rotate(T.aim);
    const hw = T.w / 2;
    ctx.fillStyle = 'rgba(255,70,60,' + (.08 + .07 * T.p) + ')'; ctx.fillRect(0, -hw, T.len, T.w);
    ctx.fillStyle = 'rgba(255,90,70,' + (.12 + .22 * T.p) + ')'; ctx.fillRect(0, -hw * (.35 + .65 * T.p), Math.min(T.len, T.len * (.236 + .673 * T.p)), hw * 2 * (.35 + .65 * T.p));   // 시간이 갈수록 가운데부터 차오름
    ctx.strokeStyle = 'rgba(255,150,120,' + (.5 + .35 * Math.sin(now * 24)) + ')'; ctx.lineWidth = 2; ctx.setLineDash([16, 10]); ctx.lineDashOffset = -now * 120;
    ctx.beginPath(); ctx.moveTo(0, -hw); ctx.lineTo(T.len, -hw); ctx.moveTo(0, hw); ctx.lineTo(T.len, hw); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,190,170,' + (.25 + .35 * T.p) + ')';   // 진행 방향 화살표
    { const k = biyeonScale;   // 스킬이 커지면 화살표도 크고 듬성하게
      for (let i = 0, n = Math.ceil(7 * k); i < n; i++) { const cx0 = (90 + i * 120) * k + ((now * 160 * k) % (120 * k)); if (cx0 > T.len) continue; ctx.beginPath(); ctx.moveTo(cx0, -16 * k); ctx.lineTo(cx0 + 18 * k, 0); ctx.lineTo(cx0, 16 * k); ctx.lineTo(cx0 + 6 * k, 0); ctx.closePath(); ctx.fill(); } }
  } else if (T.k === 'volley') {   // 투창: 수리검마다 길(붉은 선) 하나. 선이 없는 사이가 안전한 빈틈
    const hw = T.w / 2;
    for (const a of T.angs) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(a);
      ctx.fillStyle = 'rgba(255,70,60,' + (.06 + .10 * T.p) + ')'; ctx.fillRect(40 * biyeonScale, -hw, T.len, T.w);
      ctx.strokeStyle = 'rgba(255,150,120,' + (.45 + .35 * Math.sin(now * 24)) + ')'; ctx.lineWidth = 2; ctx.setLineDash([14, 9]); ctx.lineDashOffset = -now * 100;
      ctx.beginPath(); ctx.moveTo(40 * biyeonScale, 0); ctx.lineTo(T.len, 0); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255,200,180,' + (.25 + .45 * T.p) + ')'; const f = 40 * biyeonScale + T.len * .12 * T.p, ak = biyeonScale;   // 곧 날아갈 타이밍: 길 시작에 표식이 차오름
      ctx.beginPath(); ctx.moveTo(f, -10 * ak); ctx.lineTo(f + 16 * ak, 0); ctx.lineTo(f, 10 * ak); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  } else if (T.k === 'dive') {   // 제비 반환: 시작(공중) → 조준점 → 지나친 끝까지의 대각선 띠
    const x1 = T.x1 - cx, y1 = T.y1 - cy, px = T.px - cx, py = T.py - cy, ang = Math.atan2(y1 - y, x1 - x), len = Math.hypot(x1 - x, y1 - y), hw = T.w / 2, lk = T.locked;
    ctx.translate(x, y); ctx.rotate(ang);
    ctx.fillStyle = 'rgba(255,70,60,' + (.07 + .06 * T.p + (lk ? .05 : 0)) + ')'; ctx.fillRect(0, -hw, len, T.w);
    const g = ctx.createLinearGradient(0, 0, len, 0); g.addColorStop(0, 'rgba(255,90,70,0)'); g.addColorStop(.5, 'rgba(255,90,70,' + (.14 + .22 * T.p) + ')'); g.addColorStop(1, 'rgba(255,90,70,' + (.2 + .3 * T.p) + ')');
    ctx.fillStyle = g; ctx.fillRect(0, -hw * (.3 + .7 * T.p), len, hw * 2 * (.3 + .7 * T.p));
    ctx.strokeStyle = lk ? 'rgba(255,225,205,' + (.7 + .3 * Math.sin(now * 40)) + ')' : 'rgba(255,150,120,' + (.45 + .3 * Math.sin(now * 20)) + ')';
    ctx.lineWidth = lk ? 3 : 2; ctx.beginPath(); ctx.moveTo(0, -hw); ctx.lineTo(len, -hw); ctx.moveTo(0, hw); ctx.lineTo(len, hw); ctx.stroke();
    ctx.restore(); ctx.save();
    const rr = (26 + (lk ? 0 : 6 * Math.sin(now * 14))) * biyeonScale;   // 조준점: 고정 전엔 흔들리고, 고정되면 또렷한 과녁
    ctx.strokeStyle = lk ? 'rgba(255,235,215,.95)' : 'rgba(255,150,120,.8)'; ctx.lineWidth = lk ? 3 : 2;
    const tk = biyeonScale;
    ctx.beginPath(); ctx.arc(px, py, rr, 0, Math.PI * 2); ctx.moveTo(px - rr - 8 * tk, py); ctx.lineTo(px - rr + 10 * tk, py); ctx.moveTo(px + rr + 8 * tk, py); ctx.lineTo(px + rr - 10 * tk, py);
    ctx.moveTo(px, py - rr - 8 * tk); ctx.lineTo(px, py - rr + 10 * tk); ctx.moveTo(px, py + rr + 8 * tk); ctx.lineTo(px, py + rr - 10 * tk); ctx.stroke();
  }
  ctx.restore();
}

/* 끝이 가늘어지는 초승달 호 (중심 x,y · 반지름 R · a0→a1 · 가운데 두께 th) */
function bfxArc(x, y, R, a0, a1, th){
  const N = 22, o = [], inn = [];
  for (let i = 0; i <= N; i++) { const u = i / N, a = a0 + (a1 - a0) * u, w = Math.pow(Math.sin(Math.PI * u), .8) * th * .5;
    o.push([x + Math.cos(a) * (R + w), y + Math.sin(a) * (R + w)]); inn.push([x + Math.cos(a) * (R - w), y + Math.sin(a) * (R - w)]); }
  ctx.beginPath(); o.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]));
  for (let i = inn.length - 1; i >= 0; i--) ctx.lineTo(inn[i][0], inn[i][1]);
  ctx.closePath();
}

/* 번개처럼 꺾이는 선 (시작 → 끝, 수직으로 ±amp 흔들림. seed 로 모양 고정) */
function bfxZig(x0, y0, x1, y1, amp, n, seed){
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  ctx.beginPath(); ctx.moveTo(x0, y0);
  for (let i = 1; i < n; i++) { const u = i / n, o = (Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453 % 1) * 2 - 1; ctx.lineTo(x0 + dx * u + nx * o * amp, y0 + dy * u + ny * o * amp); }
  ctx.lineTo(x1, y1);
}

function drawBiyeonFront(cx, cy){
  for (const f of biyeonFx) {
    const p = f.t / f.life, x = f.x - cx, y = f.y - cy, fade = Math.pow(1 - p, .7);
    if (f.k === 'claw') {
      const A0 = f.aim - f.arc / 2, A1 = f.aim + f.arc / 2, s = f.n === 1 ? 1 : -1;       // 1타는 왼→오, 2타는 반대로 되돌려 벰
      const e = 1 - Math.pow(1 - bClamp01(p / .55), 3), te = Math.pow(bClamp01((p - .1) / .9), 1.6);
      const aH = s > 0 ? A0 + (A1 - A0) * e : A1 - (A1 - A0) * e, aT = s > 0 ? A0 + (A1 - A0) * Math.min(e, te) : A1 - (A1 - A0) * Math.min(e, te);
      if (Math.abs(aH - aT) < .03) continue;
      ctx.save();
      for (const [th, col] of [[34 * biyeonScale, 'rgba(70,170,240,' + (.35 * fade) + ')'], [20 * biyeonScale, 'rgba(160,230,255,' + (.8 * fade) + ')'], [8 * biyeonScale, 'rgba(255,255,255,' + fade + ')']]) {
        bfxArc(x, y, f.r * .82, Math.min(aT, aH), Math.max(aT, aH), th); ctx.fillStyle = col; ctx.fill();
      }
      ctx.restore();
    } else if (f.k === 'ring') {   // 칼날을 날릴 때 퍼지는 바람 고리 (바닥에 눌린 타원)
      const e = 1 - Math.pow(1 - p, 2.2), r = f.r * e;
      ctx.save();
      for (const [lw, col] of [[10, 'rgba(110,200,255,' + (.28 * fade) + ')'], [4, 'rgba(200,240,255,' + (.8 * fade) + ')']]) {
        ctx.lineWidth = lw * (1 - p * .6); ctx.strokeStyle = col; ctx.beginPath(); ctx.ellipse(x, y, r, r * .55, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    } else if (f.k === 'streak') {   // 제비 반환: 내리꽂힌 길에 남는 푸른 번개 궤적
      const x0 = f.x0 - cx, y0 = f.y0 - cy, x1 = f.x1 - cx, y1 = f.y1 - cy, k = Math.pow(1 - p, 1.5);
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const [lw, col, amp] of [[f.w * .55 * k, 'rgba(70,170,240,' + (.3 * k) + ')', 0], [14 * k * biyeonScale, 'rgba(160,230,255,' + (.75 * k) + ')', 5 * k * biyeonScale], [5 * k * biyeonScale, 'rgba(255,255,255,' + k + ')', 9 * k * biyeonScale]]) {
        if (lw < .3) continue;
        ctx.lineWidth = lw; ctx.strokeStyle = col; bfxZig(x0, y0, x1, y1, amp, 12, f.seed + Math.floor(f.t * 30)); ctx.stroke();
      }
      ctx.restore();
    }
  }
  drawBiyeonStars(cx, cy);   // 투창 수리검
  drawBiyeonEyeFront(cx, cy);   // 폭풍의 눈 투사체(돌·나무) · 그로기 연출
  /* 진공 칼날: 앞으로 볼록한 거대한 초승달 + 뒤로 길게 끌리는 바람결 */
  const W = BIYEON_AI.wind, half = W.arc * Math.PI / 360;
  for (const s of biyeonShots) {
    const x = s.x - cx, y = s.y - cy, ca = Math.cos(s.ang), sa = Math.sin(s.ang);
    const fin = bClamp01(s.t / .12), fout = bClamp01((W.maxDist - s.dist) / (220 * biyeonScale)), a = Math.min(fin, fout);   // 생길 때 · 사라질 때 부드럽게
    if (a <= 0) continue;
    ctx.save();
    for (let i = 4; i >= 1; i--) {   // 잔상 호 (뒤쪽, 점점 가늘고 옅게)
      const back = i * 46 * biyeonScale, cxr = x - ca * (W.radius + back), cyr = y - sa * (W.radius + back);
      bfxArc(cxr, cyr, W.radius, s.ang - half * (1 - i * .08), s.ang + half * (1 - i * .08), W.thickness * (.5 - i * .08)); ctx.fillStyle = 'rgba(150,220,255,' + (.2 * a * (1 - i / 5)) + ')'; ctx.fill();
    }
    const ccx = x - ca * W.radius, ccy = y - sa * W.radius;
    for (const [th, col] of [[W.thickness * 1.55, 'rgba(70,170,240,' + (.3 * a) + ')'], [W.thickness, 'rgba(160,230,255,' + (.8 * a) + ')'], [W.thickness * .4, 'rgba(255,255,255,' + a + ')']]) {
      bfxArc(ccx, ccy, W.radius, s.ang - half, s.ang + half, th); ctx.fillStyle = col; ctx.fill();
    }
    ctx.strokeStyle = 'rgba(225,248,255,' + (.7 * a) + ')'; ctx.lineWidth = 1.4;   // 바람결 줄무늬
    for (let j = -2; j <= 2; j++) {
      const ra = s.ang + j * half * .32; ctx.beginPath(); ctx.moveTo(ccx + Math.cos(ra) * (W.radius + 2), ccy + Math.sin(ra) * (W.radius + 2));
      ctx.lineTo(ccx + Math.cos(ra) * (W.radius + 2) - ca * (70 - Math.abs(j) * 12) * biyeonScale, ccy + Math.sin(ra) * (W.radius + 2) - sa * (70 - Math.abs(j) * 12) * biyeonScale); ctx.stroke();
    }
    ctx.restore();
  }
}

/* 수리검 한 개 = 비연 발톱에 달린 곡도(render-biyeon.js dagger 와 같은 모양: 휜 은빛 칼날 · 톱니 칼등 · 금빛 날밑 · 청록 보석 · 짧은 손잡이)를
   빙글 돌려 던지는 것. (x,y) = 곡도 한가운데 · L = 칼 길이(px) · rot = 회전. 회전 중심이 곡도 가운데라 판정 원과 모양이 맞음 */
function bfxStar(x, y, L, rot){
  const s = L / 165, bz = (p0, p1, p2, p3, u) => { const v = 1 - u; return [v*v*v*p0[0] + 3*v*v*u*p1[0] + 3*v*u*u*p2[0] + u*u*u*p3[0], v*v*v*p0[1] + 3*v*v*u*p1[1] + 3*v*u*u*p2[1] + u*u*u*p3[1]]; };
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ctx.translate(-82, 0);   // 칼 중간(≈82)을 회전 중심으로
  const lw = w => w / s;   // 줄 굵기는 화면 픽셀 기준
  ctx.fillStyle = '#17131f'; ctx.fillRect(-30, -4.5, 32, 9);   // 손잡이
  ctx.beginPath(); ctx.arc(-33, 0, 6.5, 0, Math.PI * 2); ctx.fillStyle = '#d9b868'; ctx.fill();
  const P = [[165, 4], [165 * .62, 14], [165 * .3, 18], [12, 10]];   // 칼날 (톱니 칼등 포함)
  ctx.beginPath(); ctx.moveTo(10, -8); ctx.bezierCurveTo(165 * .2, -24, 165 * .6, -22, 165, 4);
  for (let i = 1; i <= 16; i++) { const u = i / 16, p = bz(P[0], P[1], P[2], P[3], u); if (i === 5 || i === 8 || i === 11 || i === 14) { ctx.lineTo(p[0] + 6, p[1] + 10); ctx.lineTo(p[0] - 5, p[1] + 1); } else ctx.lineTo(p[0], p[1]); }
  ctx.closePath();
  ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(120,215,255,.4)'; ctx.lineWidth = lw(7); ctx.stroke();   // 푸른 빛무리 (shadowBlur 는 느려서 굵은 반투명 선으로)
  const g = ctx.createLinearGradient(0, -32, 0, 28); g.addColorStop(0, '#7a879c'); g.addColorStop(.3, '#e4ebf5'); g.addColorStop(.55, '#aab6c8'); g.addColorStop(1, '#5a6578');
  ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = lw(1.5); ctx.lineJoin = 'round'; ctx.strokeStyle = '#1c2432'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(14, -10); ctx.bezierCurveTo(165 * .2, -24, 165 * .6, -22, 163, 3); ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = lw(1); ctx.stroke();   // 날 선
  ctx.beginPath(); ctx.moveTo(26, 0); ctx.bezierCurveTo(165 * .35, -12, 165 * .6, -10, 165 * .86, 4); ctx.strokeStyle = 'rgba(24,32,48,.9)'; ctx.lineWidth = lw(1.4); ctx.lineCap = 'round'; ctx.stroke();   // 투각 문양
  ctx.beginPath(); ctx.moveTo(-2, -26); ctx.quadraticCurveTo(16, -16, 20, -2); ctx.quadraticCurveTo(16, 14, -2, 24); ctx.quadraticCurveTo(7, 0, -2, -26); ctx.closePath();   // 날밑
  const gg = ctx.createLinearGradient(0, -26, 0, 24); gg.addColorStop(0, '#f6e2a0'); gg.addColorStop(.5, '#b08a42'); gg.addColorStop(1, '#5a4018');
  ctx.fillStyle = gg; ctx.fill(); ctx.strokeStyle = '#2b1f0c'; ctx.lineWidth = lw(1.2); ctx.stroke();
  ctx.beginPath(); ctx.arc(8, -1, 3.4, 0, Math.PI * 2); ctx.fillStyle = '#7cecff'; ctx.fill();   // 청록 보석
  ctx.restore();
}
function drawBiyeonStars(cx, cy){
  const C = BIYEON_AI.throw;
  for (const s of biyeonStars) {
    const x = s.x - cx, y = s.y - cy, ca = Math.cos(s.ang), sa = Math.sin(s.ang);
    const cull = 60 + C.radius * 2; if (x < -cull || x > vw + cull || y < -cull || y > vh + cull) continue;
    const a = bClamp01(s.t / .08);   // 던져질 때 부드럽게 나타남
    ctx.save(); ctx.globalAlpha = a;
    const tl = 70 * biyeonScale, tg = ctx.createLinearGradient(x, y, x - ca * tl, y - sa * tl); tg.addColorStop(0, 'rgba(160,230,255,.6)'); tg.addColorStop(1, 'rgba(160,230,255,0)');   // 뒤로 끌리는 궤적
    ctx.strokeStyle = tg; ctx.lineWidth = C.radius * .7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - ca * tl, y - sa * tl); ctx.stroke();
    bfxStar(x, y, C.radius * 3, s.ang);   // 곡도 길이 ≈ 판정 지름의 1.7배 (돌면 반지름 ≈ 판정 크기)
    ctx.restore();
  }
}

/* ==============================================================
   폭풍 공통 도구 (상승 기류 · 폭풍의 눈 공용) — 번개 · 안개 덩어리 · 둘레 좌표 · 번쩍임 타이밍
   ============================================================== */
const bfxQ = () => (typeof lowSpec !== 'undefined' && lowSpec) ? .25 : 1;   // 저사양이면 입자·번개 개수를 줄임
function bfxViewBox(){ return { w: vw, h: vh }; }   // 그리기 구간에서는 vw/vh 가 이미 '확대 배율을 반영한 월드 단위 화면 크기'(main.js) — 예전엔 zoom 으로 한 번 더 나눠 확대 시 화면 안 이펙트가 잘려 보였음   // 확대/축소를 반영한 화면 크기(월드 px) — 화면 밖 그리기 생략용
function bfxJag(x0, y0, x1, y1, amp, n, seed){   // 들쭉날쭉한 번개 경로 (bfxNoise 는 아래 눈 구간에 정의 — 실행 때 불러서 문제 없음)
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  ctx.beginPath(); ctx.moveTo(x0, y0);
  for (let i = 1; i < n; i++) { const u = i / n, o = (bfxNoise(seed, i) * 2 - 1) * amp * Math.sin(Math.PI * u) ; ctx.lineTo(x0 + dx * u + nx * o, y0 + dy * u + ny * o); }
  ctx.lineTo(x1, y1);
}
function bfxBolt(x0, y0, x1, y1, seed, a, amp){   // 번개 한 줄기: 넓은 푸른 빛 → 하늘색 → 흰 심 3겹 + 가지 하나 (덧칠 합성)
  if (a <= .01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const mx = x0 + (x1 - x0) * .5, my = y0 + (y1 - y0) * .5, bx = mx + (bfxNoise(seed, 77) - .5) * Math.abs(y1 - y0) * .9, by = my + Math.abs(y1 - y0) * .32;
  for (const [lw, col] of [[10, 'rgba(80,140,255,' + (.22 * a) + ')'], [4.2, 'rgba(170,225,255,' + (.65 * a) + ')'], [1.7, 'rgba(255,255,255,' + a + ')']]) {
    ctx.lineWidth = lw; ctx.strokeStyle = col;
    bfxJag(x0, y0, x1, y1, amp, 11, seed); ctx.stroke();
    bfxJag(mx, my, bx, by, amp * .7, 6, seed + 5); ctx.stroke();
  }
  ctx.restore();
}
function bfxFlash(now, rate, salt){   // 번개 타이밍: 초당 rate 번쯤 후보가 생기고 그중 일부만 번쩍(두 번 깜빡). {k: 밝기 0~1, seed: 이번 번개 모양}
  const t = now * rate + salt * .37, slot = Math.floor(t), ph = t - slot, seed = slot * 7 + salt * 131;
  if (bfxNoise(seed, 1) < .42) return { k: 0, seed };
  return { k: ph < .1 ? 1 - ph / .1 : (ph > .17 && ph < .25 ? .75 * (1 - (ph - .17) / .08) : 0), seed };
}
const bfxSprites = {};
function bfxBlob(kind){   // 부드러운 원형 안개/구름 덩어리 (한 번 만들어 두고 drawImage 로 재사용 — 그라데이션을 매 프레임 만들지 않음)
  if (bfxSprites[kind]) return bfxSprites[kind];
  const S = { mist: ['rgba(220,244,255,.9)', 'rgba(150,205,245,.34)', 'rgba(120,180,235,0)'], dark: ['rgba(26,34,72,.95)', 'rgba(20,28,58,.55)', 'rgba(12,18,42,0)'],
              violet: ['rgba(205,140,255,.85)', 'rgba(140,76,230,.32)', 'rgba(90,40,180,0)'], red: ['rgba(255,150,120,.85)', 'rgba(255,70,60,.32)', 'rgba(200,30,40,0)'] }[kind];
  const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'), rg = g.createRadialGradient(48, 48, 0, 48, 48, 48);
  rg.addColorStop(0, S[0]); rg.addColorStop(.45, S[1]); rg.addColorStop(1, S[2]); g.fillStyle = rg; g.fillRect(0, 0, 96, 96);
  return bfxSprites[kind] = c;
}
function bfxPuff(kind, x, y, r, a){ if (a <= .005) return; ctx.globalAlpha = Math.min(1, a); ctx.drawImage(bfxBlob(kind), x - r, y - r, r * 2, r * 2); ctx.globalAlpha = 1; }
function bfxPerim(u, d, X, Y, W, H, dy = d){   // 방 테두리를 따라 u(px)만큼 간 지점에서 안쪽으로 d(px) 들어간 좌표
  const per = 2 * (W + H); u = ((u % per) + per) % per;
  if (u < W) return [X + u, Y + dy];
  u -= W; if (u < H) return [X + W - d, Y + u];
  u -= H; if (u < W) return [X + W - u, Y + H - dy];
  u -= W; return [X + d, Y + H - u];
}

/* ==============================================================
   상승 기류: 전투 구역 테두리 회오리 구역. 비연의 b.up(phase·inset)을 읽음. 즉사 구역 = 방 테두리에서 inset px 안쪽까지 (biyeon.js inStormZone 과 같은 범위)
   예고(warn) = 붉은 경고 줄무늬 · 솟아오르는 붉은 불씨 / 밀려옴(grow)·유지(on) = 어두운 폭풍 장판 + 흐르는 바람결 + 위로 솟는 상승 기류 입자
   + 번개 내리침 + 회오리 기둥 + 즉사선(안쪽 경계)의 빛의 벽
   ============================================================== */
function tornado(x, y, S, t, ph){   // 회오리 기둥 한 개 (바닥 자리 x,y · 크기 S · 시간 t · 위상 ph) — 어두운 몸통 + 빛나는 나선 고리 + 밝은 심지
  const Hh = 108 * S, N = 5, lav = (Math.floor(ph * 3) % 2) === 1;
  ctx.fillStyle = 'rgba(16,26,64,.52)';   // 몸통 실루엣 (위로 갈수록 넓어짐)
  ctx.beginPath(); ctx.moveTo(x - 11 * S, y);
  for (let i = 1; i <= 6; i++) { const u = i / 6; ctx.lineTo(x - (11 + 38 * Math.pow(u, 1.2)) * S + Math.sin(t * 2 + ph + u * 3) * 4 * S * u, y - u * Hh); }
  for (let i = 6; i >= 0; i--) { const u = i / 6; ctx.lineTo(x + (11 + 38 * Math.pow(u, 1.2)) * S + Math.sin(t * 2 + ph + u * 3) * 4 * S * u, y - u * Hh); }
  ctx.closePath(); ctx.fill();
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  for (let i = 0; i < N; i++) {   // 나선 고리
    const u = i / (N - 1), yy = y - u * Hh, sway = Math.sin(t * 2.4 + ph + u * 2.2) * 7 * S * (.4 + u), rx = (12 + u * 38) * S, a0 = t * (6 - u * 2.4) + ph + i * 1.3;
    ctx.strokeStyle = lav ? 'rgba(205,175,255,' + (.2 + .34 * (1 - u * .5)) + ')' : 'rgba(170,235,255,' + (.2 + .34 * (1 - u * .5)) + ')'; ctx.lineWidth = (4.4 - u * 2.2) * S;
    ctx.beginPath(); ctx.ellipse(x + sway, yy, rx, rx * .3, 0, a0, a0 + 4.4); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.6 * S; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(t * 2.4 + ph) * 3 * S, y - Hh * .92); ctx.stroke();   // 밝은 심지
  ctx.fillStyle = lav ? 'rgba(190,150,255,.4)' : 'rgba(150,225,255,.42)'; ctx.beginPath(); ctx.ellipse(x, y, 22 * S, 7.5 * S, 0, 0, Math.PI * 2); ctx.fill();   // 바닥 먼지 빛
  ctx.restore();
}
function drawBiyeonStorm(cx, cy){
  const b = biyeonCur(); if (!b || !b.up) return;
  if (typeof upEllMode === 'function' && upEllMode()) { drawBiyeonStormEll(b, cx, cy); return; }   // 타원 구역 (render-biyeon-fx-ellipse.js) — config updraft.shape = 'rect' 면 아래 사각 띠 그림
  const U = b.up, C = BIYEON_AI.updraft, R = biyeonRoom(), now = performance.now() / 1000, q = bfxQ(), vb = bfxViewBox();
  const X = R.x - cx, Y = R.y - cy, W = R.w, H = R.h, per = 2 * (W + H), tx = U.phase === 'warn' ? C.insetX : U.ix, ty = U.phase === 'warn' ? C.insetY : U.iy, thick = Math.max(tx, ty);   // 좌우 · 상하 두께
  if (thick < 1) return;
  const band = () => { ctx.beginPath(); ctx.rect(X, Y, W, H); ctx.rect(X + tx, Y + ty, W - tx * 2, H - ty * 2); };
  const ring = (f) => ctx.strokeRect(X + tx * f, Y + ty * f, W - tx * f * 2, H - ty * f * 2);   // 두께의 f 비율만큼 안쪽 사각형   // 테두리 띠 (바깥 사각형 − 안쪽 사각형)
  if (X > vb.w + 40 || Y > vb.h + 40 || X + W < -40 || Y + H < -40) return;   // 방이 화면 밖
  ctx.save();

  /* ── 예고: 앞으로 회오리가 될 자리 = 붉은 경고 줄무늬 (아직 안전). 시간이 갈수록 짙고 빠르게 깜빡이며 불씨가 솟음 ── */
  if (U.phase === 'warn') {
    if (typeof fx3UpPrewarm === 'function') fx3UpPrewarm(4);   // 회오리 기둥 그림을 예고 시간 동안 미리 만들어 둠 (시전 순간 끊김 방지)
    const p = bClamp01(U.t / C.warn), blink = .5 + .5 * Math.sin(now * (6 + 14 * p));
    band(); ctx.fillStyle = 'rgba(64,6,16,' + (.34 + .26 * p) + ')'; ctx.fill('evenodd');
    ctx.save(); band(); ctx.clip('evenodd');
    ctx.strokeStyle = 'rgba(255,84,64,' + (.14 + .22 * p * blink + .06) + ')'; ctx.lineWidth = 13;   // 흘러가는 대각선 경고 줄무늬
    const step = 38, off = (now * 46) % step; ctx.beginPath();
    for (let k = 0; k < W + H; k += step) { ctx.moveTo(X + k + off, Y); ctx.lineTo(X + k + off - H, Y + H); }
    ctx.stroke();
    ctx.globalCompositeOperation = 'lighter';   // 안쪽으로 번져 오는 붉은 빛
    for (let k = 0; k < 5; k++) { ctx.strokeStyle = 'rgba(255,70,50,' + ((.05 + .1 * p) * (1 - k / 6) * (.6 + .4 * blink)) + ')'; ctx.lineWidth = thick / 5 + 1; ring(1 - k / 5 - .1); }
    ctx.restore();
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0, n = Math.round(24 * q); i < n; i++) {   // 아래에서 위로 솟는 붉은 불씨
      const life = (now * (.4 + .5 * bfxNoise(i, 4)) + bfxNoise(i, 5)) % 1, pt = bfxPerim(bfxNoise(i, 2) * per, tx * (.1 + .8 * bfxNoise(i, 3)), X, Y, W, H, ty * (.1 + .8 * bfxNoise(i, 3))), a = Math.sin(Math.PI * life) * (.3 + .6 * p);
      ctx.fillStyle = 'rgba(255,' + (110 + 90 * bfxNoise(i, 6) | 0) + ',70,' + a + ')'; ctx.beginPath(); ctx.arc(pt[0] + Math.sin(now * 3 + i) * 4, pt[1] - life * 80, 1.4 + 1.8 * (1 - life), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,190,160,' + (.55 + .4 * blink) + ')'; ctx.lineWidth = 3; ctx.setLineDash([22, 12]); ctx.lineDashOffset = -now * 60;
    ring(1); ctx.setLineDash([]);
    ctx.restore(); return;
  }

  /* ── 폭풍 장판: 어둡고 푸른 바닥 + 안쪽(즉사선)으로 갈수록 밝아지는 청백색 빛 ── */
  const gr = U.phase === 'grow' ? 1 + 1.3 * (1 - bClamp01(U.t / C.grow)) : 1;   // 밀려오는 동안 빛이 더 강함
  band(); ctx.fillStyle = 'rgba(5,10,32,.88)'; ctx.fill('evenodd');
  ctx.save(); band(); ctx.clip('evenodd'); ctx.globalCompositeOperation = 'lighter';
  const G = 5;
  for (let k = 0; k < G; k++) {   // 깊이별 빛 띠: 바깥(보랏빛) → 안쪽(청백색)
    const f = Math.pow((k + .5) / G, 2), pul = .85 + .15 * Math.sin(now * 3 + k);
    ctx.lineWidth = thick / G + 1; ctx.strokeStyle = k < 2 ? 'rgba(130,90,235,' + (.1 * pul) + ')' : 'rgba(70,170,255,' + ((.05 + .24 * f) * pul * gr) + ')';
    ring((k + .5) / G);
  }
  for (let k = 0; k < 6; k++) {   // 테두리를 따라 도는 바람결 (줄마다 속도·방향·색이 다름)
    const spd = (80 + k * 30) * (k % 2 ? -1 : 1);
    ctx.lineWidth = 1.6 + (k % 3) * 1.1; ctx.strokeStyle = k % 2 ? 'rgba(150,228,255,.3)' : 'rgba(215,190,255,.24)';
    ctx.setLineDash([60 + k * 14, 36 + k * 10]); ctx.lineDashOffset = -now * spd; ring((k + .5) / 6);
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.setLineDash([14, 150 + k * 20]); ctx.lineDashOffset = -now * spd * 1.7; ring((k + .5) / 6);
  }
  ctx.setLineDash([]); ctx.restore();

  /* ── 회오리 기둥: 띠 안에 일정 간격, 깊이마다 한 줄 (둘째 줄부터는 엇갈리게). 화면 밖 기둥은 그리지 않음 ── */
  const SP = typeof fx3UpActive === 'function' && fx3UpActive(), tornado = SP ? fx3UpSpout : bfxTornado, spH = SP ? fx3UpHeight(1) : 0;   // fx3UpSpout: 상승 기류 회오리를 용오름으로 (render-biyeon-fx3.js)
  const gap = (typeof lowSpec !== 'undefined' && lowSpec) ? 140 : 108, vis = (x, y) => x > -70 && x < vb.w + 70 && y > -180 && y < vb.h + 70 + spH;   // 기둥이 높으면 밑동이 화면 아래에 있어도 몸통이 보임
  const rowsOf = (t) => t < 1 ? 0 : Math.max(1, Math.round(t / 84)), sizeOf = (t) => Math.min(1, .55 + t / 200) * (t < 60 ? t / 60 : 1);
  for (let r = 0, n = rowsOf(ty); r < n; r++) {   // 위·아래
    const d = ty * (r + .5) / n; let i = 0;
    for (let x = X + tx * .5 + (r % 2) * gap / 2; x <= X + W - tx * .5; x += gap, i++) { if (vis(x, Y + d)) tornado(x, Y + d, sizeOf(ty), now, i * 1.7 + r); if (vis(x, Y + H - d)) tornado(x, Y + H - d, sizeOf(ty), now, i * 2.3 + r + 1); }
  }
  for (let r = 0, n = rowsOf(tx); r < n; r++) {   // 왼쪽·오른쪽
    const d = tx * (r + .5) / n; let i = 0;
    for (let y = Y + ty + gap / 2 + (r % 2) * gap / 2; y < Y + H - ty; y += gap, i++) { if (vis(X + d, y)) tornado(X + d, y, sizeOf(tx), now, i * 1.9 + r); if (vis(X + W - d, y)) tornado(X + W - d, y, sizeOf(tx), now, i * 1.1 + r + 2); }
  }

  /* ── 상승 기류: 바닥에서 위로 솟구치는 빛줄기 입자 (띠 위로 넘쳐 올라감) ── */
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  for (let i = 0, n = Math.round(55 * q); i < n; i++) {
    const life = (now * (.34 + .5 * bfxNoise(i, 4)) + bfxNoise(i, 5)) % 1, pt = bfxPerim(bfxNoise(i, 2) * per, tx * (.1 + .85 * bfxNoise(i, 3)), X, Y, W, H, ty * (.1 + .85 * bfxNoise(i, 3)));
    const px = pt[0] + Math.sin(now * 2.4 + i) * 5, py = pt[1] - life * (90 + 70 * bfxNoise(i, 7)), len = 9 + 20 * bfxNoise(i, 6), a = Math.sin(Math.PI * life) * .8;
    if (!vis(px, py)) continue;
    ctx.strokeStyle = i % 3 ? 'rgba(200,245,255,' + a + ')' : 'rgba(215,190,255,' + a + ')'; ctx.lineWidth = 1.2 + 1.4 * bfxNoise(i, 8);
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py - len); ctx.stroke();
  }
  ctx.restore();

  /* ── 번개: 띠 위 무작위 지점에 내리침 (번쩍임 슬롯 몇 개) ── */
  for (let s = 0, n = q < 1 ? 1 : 3; s < n; s++) {
    const f = bfxFlash(now, 1.5, s + 20); if (f.k <= 0) continue;
    const pt = bfxPerim(bfxNoise(f.seed, 9) * per, tx * (.2 + .6 * bfxNoise(f.seed, 3)), X, Y, W, H, ty * (.2 + .6 * bfxNoise(f.seed, 3)));
    if (!vis(pt[0], pt[1])) continue;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; bfxPuff('mist', pt[0], pt[1], 70 * (.6 + .4 * f.k), .7 * f.k); ctx.restore();
    bfxBolt(pt[0] + (bfxNoise(f.seed, 5) - .5) * 70, pt[1] - 230, pt[0], pt[1], f.seed, f.k, 22);
  }

  /* ── 즉사선(안쪽 경계) = 빛의 벽: 넓은 푸른 빛 + 하늘색 + 흰 심, 에너지 알갱이가 빠르게 흐름 ── */
  const pulse = .6 + .4 * Math.sin(now * 5), ix = X + tx, iy = Y + ty, iw = W - tx * 2, ih = H - ty * 2;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const [lw, col] of [[46 * gr, 'rgba(70,170,255,.045)'], [22 * gr, 'rgba(60,140,255,.10)'], [10 * gr, 'rgba(120,205,255,.24)'], [3.6, 'rgba(225,250,255,' + (.6 + .35 * pulse) + ')']]) { ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.strokeRect(ix, iy, iw, ih); }
  ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.setLineDash([36, 110]); ctx.lineDashOffset = -now * 280; ctx.strokeRect(ix, iy, iw, ih);   // 흐르는 에너지
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(190,150,255,.8)'; ctx.setLineDash([22, 150]); ctx.lineDashOffset = now * 190 + 60; ctx.strokeRect(ix, iy, iw, ih); ctx.setLineDash([]);
  for (const [px, py] of [[ix, iy], [ix + iw, iy], [ix, iy + ih], [ix + iw, iy + ih]]) bfxPuff('mist', px, py, 34 + 10 * pulse, .55 + .25 * pulse);   // 모서리 섬광
  ctx.restore();
  if (U.phase === 'grow') {   // 밀려오는 동안: 최전선에 하얀 충격파
    const e = bClamp01(U.t / C.grow); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = 6 + 14 * (1 - e); ctx.strokeStyle = 'rgba(235,252,255,' + (.5 * (1 - e)) + ')'; ctx.strokeRect(ix - 8 * (1 - e), iy - 8 * (1 - e), iw + 16 * (1 - e), ih + 16 * (1 - e)); ctx.restore();
  }
  ctx.restore();
}

/* ==============================================================
   폭풍의 눈 (Eye of the Storm) — 비연의 필살기. biyeon.js 의 b.eye {phase, s(회오리 세기), pull} · biyeonDebris 를 읽음
   ============================================================== */
const bfxNoise = (seed, i) => Math.abs((Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453) % 1);

/* 투사체 예고: 테두리의 발사 지점에서 플레이어 쪽으로 뻗는 붉은 길 (바닥) */
function drawEyeDebrisTele(cx, cy, now){
  const C = BIYEON_AI.eye;
  for (const d of biyeonDebris) {
    if (d.state !== 'warn') continue;
    const K = C[d.k], p = bClamp01(d.w / C.warn), locked = d.w >= C.warn * C.lockAt, x = d.sx - cx, y = d.sy - cy, len = 2000;
    ctx.save(); ctx.translate(x, y); ctx.rotate(d.ang);
    ctx.fillStyle = 'rgba(255,70,60,' + (.05 + .10 * p + (locked ? .03 : 0)) + ')'; ctx.fillRect(0, -K.r, len, K.r * 2);
    ctx.strokeStyle = locked ? 'rgba(255,225,205,' + (.65 + .3 * Math.sin(now * 36)) + ')' : 'rgba(255,150,120,' + (.4 + .3 * Math.sin(now * 20)) + ')';
    ctx.lineWidth = locked ? 2.5 : 2; ctx.setLineDash([16, 10]); ctx.lineDashOffset = -now * 140;
    ctx.beginPath(); ctx.moveTo(0, -K.r); ctx.lineTo(len, -K.r); ctx.moveTo(0, K.r); ctx.lineTo(len, K.r); ctx.stroke(); ctx.setLineDash([]);
    const sz = 14 + 8 * Math.sin(now * 16);   // 발사 지점 경고 표식 (삼각형이 깜빡임)
    ctx.fillStyle = 'rgba(255,90,70,' + (.45 + .45 * p) + ')'; ctx.beginPath(); ctx.moveTo(34 + sz, 0); ctx.lineTo(34, -sz * .8); ctx.lineTo(34, sz * .8); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

/* ── 폭풍의 눈 그리기 (바닥 구간 — main.js 가 drawBiyeonStorm 바로 뒤에서 부름). 위에서부터 겹치는 순서:
   ① 폭풍 분위기(방이 어두워지고 가끔 번쩍) ② 바닥 소용돌이(안개·나선 팔·빨려드는 알갱이·오므라드는 충격파·바닥 번개)
   ③ 중앙 '눈' = 즉사 코어(검은 구멍 + 사건의 지평선 고리 + 경고 눈금) ④ 회오리 기둥(나선 띠·번개·떠도는 파편·심지 빛) ⑤ 비연 머리 위 먹구름 ── */
function bfxEyeGround(x, y, s, now, q, ER, maxR, mode){
  ctx.save(); ctx.translate(x, y); ctx.scale(1, .6);
  const rg = ctx.createRadialGradient(0, 0, ER * .7, 0, 0, maxR);   // 바닥 장판: 눈 주변은 보랏빛, 바깥은 남색으로 사라짐
  rg.addColorStop(0, 'rgba(70,24,120,' + (.5 * s) + ')'); rg.addColorStop(.3, 'rgba(22,42,100,' + (.42 * s) + ')'); rg.addColorStop(1, 'rgba(10,22,50,0)');
  ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(0, 0, maxR, 0, Math.PI * 2); ctx.fill();
  for (let i = 0, n = Math.round(9 * q); i < n; i++) {   // 돌며 빨려드는 안개 덩어리
    const u = 1 - ((now * (.05 + .05 * bfxNoise(i, 1)) + bfxNoise(i, 2)) % 1), r = ER * 1.5 + (maxR - ER * 1.5) * u, a = now * (.5 + 1.6 * (1 - u)) + bfxNoise(i, 3) * 6.28;
    bfxPuff(i % 3 ? 'mist' : 'violet', Math.cos(a) * r, Math.sin(a) * r, 54 + 70 * bfxNoise(i, 4), .26 * s * Math.sin(Math.PI * u));
  }
  ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  const arms = 4;
  for (let k = 0; k < arms; k++) {   // 나선 팔 (안쪽일수록 빨리 돎): 넓은 빛 → 중간 → 흰 심
    ctx.beginPath();
    for (let i = 0; i <= 26; i++) { const u = i / 26, r = ER * 1.12 + (maxR - ER * 1.12) * u, a = k * Math.PI * 2 / arms + now * 1.8 - u * 5.8; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    const v = k % 2, cw = v ? '170,130,255' : '120,215,255';
    ctx.strokeStyle = 'rgba(' + cw + ',' + (.08 * s) + ')'; ctx.lineWidth = 18; ctx.stroke();
    ctx.strokeStyle = 'rgba(' + cw + ',' + (.2 * s) + ')'; ctx.lineWidth = 7; ctx.stroke();
    ctx.strokeStyle = 'rgba(245,252,255,' + (.42 * s) + ')'; ctx.lineWidth = 1.8; ctx.stroke();
  }
  for (let i = 0, n = Math.round(40 * q); i < n; i++) {   // 눈으로 빨려드는 알갱이 (가까울수록 빨라지고 밝아짐)
    const u = 1 - ((i / n + now * (.16 + .1 * bfxNoise(i, 1))) % 1), r = ER * 1.1 + (maxR - ER * 1.1) * u, a = (i % arms) * Math.PI * 2 / arms + now * 1.8 - u * 5.8 + (bfxNoise(i, 3) - .5) * .5;
    ctx.fillStyle = 'rgba(' + (i % 4 ? '225,248,255' : '215,185,255') + ',' + (Math.min(1, .35 + .9 * (1 - u)) * s) + ')'; ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 1.2 + 2.4 * (1 - u), 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 3; i++) {   // 바깥에서 눈으로 오므라드는 충격파 고리
    const u = 1 - ((now * .5 + i / 3) % 1), r = ER + (maxR - ER) * u;
    ctx.strokeStyle = 'rgba(' + (mode === 'lethal' ? '255,140,190' : mode === 'warn' ? '255,215,120' : '160,220,255') + ',' + (.32 * s * Math.sin(Math.PI * (1 - u))) + ')'; ctx.lineWidth = 2 + 4 * (1 - u); ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
  }
  for (let j = 0, n = q < 1 ? 1 : 2; j < n; j++) {   // 바닥을 가르는 번개
    const f = bfxFlash(now, 1.3, j + 3); if (f.k <= 0) continue;
    const a = bfxNoise(f.seed, 2) * Math.PI * 2;
    bfxBolt(Math.cos(a) * maxR * .92, Math.sin(a) * maxR * .92, Math.cos(a + .25) * ER * 1.6, Math.sin(a + .25) * ER * 1.6, f.seed, f.k * s, 40);
  }
  ctx.restore();
}
function bfxEyeCore(x, y, s, now, ER, mode){
  const T = (typeof fx3Active === 'function' && fx3Active()) ? .5 : 1;   // 허리케인 모드: 마젠타 후광·불타는 고리·눈금을 순하게 (점선 범위는 그대로)
  const blink = .5 + .5 * Math.sin(now * 14), pulse = .5 + .5 * Math.sin(now * 4.2);
  ctx.save(); ctx.translate(x, y); ctx.scale(1, .6);
  const vg = ctx.createRadialGradient(0, 0, 0, 0, 0, ER * 1.3);   // 검은 구멍
  vg.addColorStop(0, 'rgba(0,0,0,' + (.97 * s) + ')'); vg.addColorStop(.6, 'rgba(6,0,18,' + (.94 * s) + ')'); vg.addColorStop(.84, 'rgba(72,18,122,' + (.65 * s) + ')'); vg.addColorStop(1, 'rgba(130,40,200,0)');
  ctx.fillStyle = vg; ctx.beginPath(); ctx.arc(0, 0, ER * 1.3, 0, Math.PI * 2); ctx.fill();
  ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  for (let k = 0; k < 3; k++) {   // 구멍 안쪽의 반대로 도는 나선
    ctx.beginPath(); for (let i = 0; i <= 24; i++) { const u = i / 24, r = ER * .85 * (1 - u * .92), a = -now * 3.4 + k * 2.094 + u * 6.2; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    ctx.strokeStyle = 'rgba(190,120,255,' + (.5 * s * T) + ')'; ctx.lineWidth = 3; ctx.stroke();
  }
  const lethal = mode === 'lethal', hot = lethal ? ['255,70,130', '255,170,90', '255,255,255'] : mode === 'warn' ? ['255,210,90', '255,240,170', '255,255,255'] : ['120,200,255', '200,230,255', '255,255,255'];   // 즉사 가능: 붉은 마젠타 / 아직 자라는 중: 노란 경고 / 그로기: 차분한 하늘색
  for (let j = 0; j < 6; j++) {   // 사건의 지평선: 회전하는 불타는 고리 조각들
    const a0 = now * (2.4 + j * .55) * (j % 2 ? -1 : 1) + j * 1.1, r = ER * (.92 + .03 * (j % 3));
    ctx.strokeStyle = 'rgba(' + hot[j % 3] + ',' + ((lethal ? .8 : .45 + .4 * blink) * s * T) + ')'; ctx.lineWidth = 3 + (j % 3) * 2.2;
    ctx.beginPath(); ctx.arc(0, 0, r, a0, a0 + 1.5 + .35 * j); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(' + hot[0] + ',' + ((.28 + .3 * pulse) * s * T * T) + ')'; ctx.lineWidth = T < 1 ? 8 : 14; ctx.beginPath(); ctx.arc(0, 0, ER * 1.02, 0, Math.PI * 2); ctx.stroke();   // 넓은 경고 후광
  ctx.setLineDash([9, 7]); ctx.lineDashOffset = now * 34; ctx.strokeStyle = 'rgba(' + hot[2] + ',' + ((.5 + .3 * pulse) * s) + ')'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(0, 0, ER * 1.12, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  for (let i = 0; i < 28; i++) {   // 바깥쪽 경고 눈금 (시계 모양, 천천히 돎)
    const a = now * .7 + i * Math.PI * 2 / 28, r0 = ER * 1.2, r1 = r0 + (i % 4 ? 6 : 13);
    ctx.strokeStyle = 'rgba(' + hot[1] + ',' + ((.4 + .4 * blink * (i % 2)) * s * T) + ')'; ctx.lineWidth = i % 4 ? 2 : 3;
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.stroke();
  }
  ctx.restore();
}
function bfxEyeColumn(x, y, s, now, q, ER, H){
  const rAt = (u) => (ER * .8 + (205 * biyeonScale - ER * .8) * Math.pow(u, 1.3)) * (.35 + .65 * s);   // 높이 u(0~1)에서의 기둥 반지름
  const body = ctx.createLinearGradient(0, y - H, 0, y); body.addColorStop(0, 'rgba(120,170,235,' + (.1 * s) + ')'); body.addColorStop(.6, 'rgba(40,52,128,' + (.3 * s) + ')'); body.addColorStop(1, 'rgba(60,22,110,' + (.5 * s) + ')');
  ctx.fillStyle = body; ctx.beginPath(); ctx.moveTo(x - rAt(0), y);
  for (let i = 1; i <= 12; i++) { const u = i / 12; ctx.lineTo(x - rAt(u) + Math.sin(now * 2.2 + u * 4) * 8 * u, y - u * H); }
  for (let i = 12; i >= 0; i--) { const u = i / 12; ctx.lineTo(x + rAt(u) + Math.sin(now * 2.2 + u * 4) * 8 * u, y - u * H); }
  ctx.closePath(); ctx.fill();
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  const bg = ctx.createLinearGradient(0, y - H, 0, y); bg.addColorStop(0, 'rgba(255,255,255,0)'); bg.addColorStop(.5, 'rgba(190,225,255,' + (.35 * s) + ')'); bg.addColorStop(1, 'rgba(255,120,190,' + (.6 * s) + ')');
  ctx.fillStyle = bg; const bw = (5 + 2.5 * Math.sin(now * 9)) * s; ctx.fillRect(x - bw, y - H, bw * 2, H);   // 한가운데 번쩍이는 심지 빛
  for (let i = 0; i < 6; i++) {   // 부피감을 주는 가로 고리
    const u = i / 5, rx = rAt(u), a0 = now * (6.5 - u * 3) + i * 1.15;
    ctx.strokeStyle = 'rgba(190,230,255,' + ((.1 + .18 * (1 - u * .4)) * s) + ')'; ctx.lineWidth = 5 - u * 2.4; ctx.beginPath(); ctx.ellipse(x + Math.sin(now * 2.2 + u * 3) * 8 * u, y - u * H, rx, rx * .27, 0, a0, a0 + 4.2); ctx.stroke();
  }
  const SN = q < 1 ? 2 : 4, SEG = 22;
  for (let k = 0; k < SN; k++) {   // 나선 띠: 뒤쪽 반(어둡고 가늘게)과 앞쪽 반(밝고 굵게)을 각각 한 번에 그림
    for (const front of [false, true]) {
      ctx.beginPath();
      for (let i = 0; i < SEG; i++) {
        const u0 = i / SEG, u1 = (i + 1) / SEG, a0 = now * (5.4 - u0 * 2.4) + k * Math.PI * 2 / SN + u0 * 6.6, a1 = now * (5.4 - u1 * 2.4) + k * Math.PI * 2 / SN + u1 * 6.6;
        if ((Math.sin(a0) > 0) !== front) continue;
        ctx.moveTo(x + Math.cos(a0) * rAt(u0), y - u0 * H + Math.sin(a0) * rAt(u0) * .27); ctx.lineTo(x + Math.cos(a1) * rAt(u1), y - u1 * H + Math.sin(a1) * rAt(u1) * .27);
      }
      ctx.strokeStyle = (k % 2 ? 'rgba(215,190,255,' : 'rgba(205,244,255,') + ((front ? .6 : .14) * s) + ')'; ctx.lineWidth = front ? 4 : 1.6; ctx.stroke();
    }
  }
  ctx.restore();
  ctx.save();   // 기둥에 휘말려 도는 파편 (돌조각·나뭇조각)
  for (let i = 0, n = Math.round(14 * q); i < n; i++) {
    const u = (now * (.1 + .12 * bfxNoise(i, 1)) + bfxNoise(i, 2)) % 1, a = now * (2.6 + 2.4 * bfxNoise(i, 3)) + bfxNoise(i, 4) * 6.28, r = rAt(u) * (.8 + .3 * bfxNoise(i, 5)), px = x + Math.cos(a) * r, py = y - u * H + Math.sin(a) * r * .27;
    ctx.save(); ctx.translate(px, py); ctx.rotate(now * 5 + i); ctx.globalAlpha = Math.min(1, s * (.55 + .45 * (Math.sin(a) + 1) / 2));
    ctx.fillStyle = i % 3 ? '#4a4238' : '#6b5232'; ctx.fillRect(-4 - 2 * bfxNoise(i, 6), -2, 8 + 4 * bfxNoise(i, 6), 3.5); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-4, -2, 6, 1); ctx.restore();
  }
  ctx.restore();
  for (let j = 0, n = q < 1 ? 1 : 2; j < n; j++) {   // 기둥 속 번개 (꼭대기 구름에서 눈까지)
    const f = bfxFlash(now, 2.1, j + 8); if (f.k <= 0) continue;
    const o = (bfxNoise(f.seed, 3) - .5) * rAt(.6) * 1.2;
    bfxBolt(x + o * .4, y - H, x + o, y, f.seed, f.k * s, 26);
  }
}
function bfxEyeCloud(x, y, s, now, q, H){   // 비연이 떠 있는 높이의 먹구름 고리 + 번쩍일 때 구름 속이 환해짐
  const yt = y - H * .92;
  ctx.save();
  for (let i = 0, n = Math.round(8 * q); i < n; i++) {
    const a = i / 12 * Math.PI * 2 + now * .3 * (i % 2 ? 1 : -1), rr = (70 + 110 * bfxNoise(i, 1)) * biyeonScale;
    bfxPuff('dark', x + Math.cos(a) * rr * 1.2, yt + Math.sin(a) * rr * .32, (78 + 46 * bfxNoise(i, 2)) * biyeonScale, .62 * s);
  }
  bfxPuff('dark', x, yt, 190 * biyeonScale, .7 * s);
  const f = bfxFlash(now, 1.7, 13);
  ctx.globalCompositeOperation = 'lighter';
  if (f.k > 0) { bfxPuff('mist', x + (bfxNoise(f.seed, 2) - .5) * 160 * biyeonScale, yt, 170 * biyeonScale, .6 * f.k * s); bfxPuff('violet', x, yt, 130 * biyeonScale, .4 * f.k * s); }
  bfxPuff('violet', x, yt + 8, 120 * biyeonScale, .16 * s * (.7 + .3 * Math.sin(now * 3)));
  ctx.restore();
}

function drawBiyeonEyeFloor(cx, cy){
  const b = biyeonCur(); if (!b) return;
  const now = performance.now() / 1000, C = BIYEON_AI.eye, E = b.eye;
  drawEyeDebrisTele(cx, cy, now);
  if (!E || E.s <= .01) return;
  const q = bfxQ(), R = biyeonRoom(), c = eyeCenter(), x = c.x - cx, y = c.y - cy, s = E.s, maxR = Math.min(R.w * .5, 560 * biyeonScale), ER = C.eyeRadius, H = C.airZ * s;
  const mode = E.phase === 'stun' ? 'off' : s >= C.killFrom ? 'lethal' : 'warn';   // 즉사 판정과 같은 조건 (biyeon.js updateEye)
  ctx.save();
  // ① 폭풍 분위기: 방이 어두워지고(주변이 어두울수록 빛이 돋보임), 번개가 칠 때 아주 약하게 번쩍
  ctx.fillStyle = 'rgba(5,8,26,' + (.34 * s) + ')'; ctx.fillRect(R.x - cx, R.y - cy, R.w, R.h);
  const fl = bfxFlash(now, .8, 11);
  if (fl.k > 0) { ctx.fillStyle = 'rgba(190,215,255,' + (.09 * fl.k * s) + ')'; ctx.fillRect(R.x - cx, R.y - cy, R.w, R.h); }
  const HC = typeof fx3Active === 'function' && fx3Active();   // render-biyeon-fx3.js: 허리케인 나선 + 용오름 (BIYEON_FX.eye.hurricane.on)
  if (HC) fx3EyeFloor(x, y, s, now, q, ER, maxR, H, mode); else bfxEyeGround(x, y, s, now, q, ER, maxR, mode);   // ② 바닥 소용돌이 (허리케인 나선 / 예전 모양)
  bfxEyeCore(x, y, s, now, ER, mode);              // ③ 즉사 코어
  if (HC) fx3EyeColumn(x, y, s, now, q, ER, H, mode); else bfxEyeColumn(x, y, s, now, q, ER, H);   // ④ 회오리 기둥 (용오름 / 예전 모양)
  bfxEyeCloud(x, y, s, now, q, H);                   // ⑤ 먹구름
  ctx.restore();
}

/* 날아오는 돌: 울퉁불퉁한 회색 바위 (x,y = 중심, r = 판정 반지름) */
function bfxRock(x, y, r, rot, seed){
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  const R = r * 1.15, N = 10; ctx.beginPath();
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, rr = R * (.78 + .3 * bfxNoise(seed, i)); i ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  ctx.closePath();
  const g = ctx.createLinearGradient(-R, -R, R, R); g.addColorStop(0, '#a9a396'); g.addColorStop(.5, '#7b756a'); g.addColorStop(1, '#46413a');
  ctx.fillStyle = g; ctx.fill(); ctx.lineJoin = 'round'; ctx.lineWidth = 2; ctx.strokeStyle = '#26221e'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-R * .45, -R * .1); ctx.lineTo(-R * .1, -R * .5); ctx.lineTo(R * .3, -R * .3); ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 2; ctx.stroke();   // 모서리 하이라이트
  ctx.beginPath(); ctx.moveTo(R * .1, R * .05); ctx.lineTo(R * .35, R * .45); ctx.strokeStyle = 'rgba(20,16,12,.55)'; ctx.lineWidth = 2; ctx.stroke();   // 갈라진 틈
  ctx.restore();
}
/* 날아오는 나무: 뿌리째 뽑힌 통나무 — 한쪽엔 뿌리 덩어리, 반대쪽엔 잎 뭉치, 옆에 부러진 가지 */
function bfxTree(x, y, r, rot, seed){
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  const L = r * 3.3, W = r * .62;
  ctx.fillStyle = '#3a2a1a'; ctx.strokeStyle = '#1e140a'; ctx.lineWidth = 2; ctx.lineJoin = 'round';
  for (const [bx, by, bl] of [[-L * .12, -1, -r * .8], [L * .2, 1, r * .75], [L * .02, 1, r * .6]]) {   // 부러진 가지
    ctx.beginPath(); ctx.moveTo(bx - 4, by * W * .4); ctx.lineTo(bx + 5, by * (W * .4 + Math.abs(bl))); ctx.lineTo(bx + 11, by * W * .4); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  const g = ctx.createLinearGradient(0, -W, 0, W); g.addColorStop(0, '#9a7040'); g.addColorStop(.5, '#6b4a26'); g.addColorStop(1, '#3d2813');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-L / 2, -W * .75); ctx.lineTo(L / 2, -W * .5); ctx.lineTo(L / 2, W * .5); ctx.lineTo(-L / 2, W * .75); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(25,15,6,.6)'; ctx.lineWidth = 1.5;
  for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(-L * .42, i * W * .35); ctx.lineTo(L * .42, i * W * .27); ctx.stroke(); }   // 나무결
  ctx.fillStyle = '#4a3320'; ctx.strokeStyle = '#1e140a'; ctx.lineWidth = 2;   // 뿌리 덩어리 (흙 묻은)
  ctx.beginPath(); ctx.ellipse(-L / 2 - 2, 0, r * .62, W * 1.25, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#2c1d0f'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) { const a = Math.PI * (.62 + i * .19) + Math.PI * .5 - Math.PI * .5; ctx.beginPath(); ctx.moveTo(-L / 2, 0); ctx.lineTo(-L / 2 - Math.cos(a - Math.PI) * r * .9 - r * .3, Math.sin(a) * r * .95); ctx.stroke(); }
  for (const [lx, ly, lr, col] of [[L * .5, -r * .1, r * .62, '#3f8a3a'], [L * .62, r * .25, r * .5, '#2f6f2e'], [L * .42, r * .3, r * .48, '#58a84a'], [L * .68, -r * .28, r * .4, '#4c9a41']]) {   // 잎 뭉치
    ctx.beginPath(); ctx.arc(lx, ly, lr, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = 'rgba(15,40,15,.7)'; ctx.lineWidth = 1.5; ctx.stroke();
  }
  ctx.restore();
}
function bfxStar5(x, y, R, rot){   // 그로기 별
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = rot + i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? R * .45 : R; i ? ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  ctx.closePath();
}

function drawBiyeonEyeFront(cx, cy){
  const b = biyeonCur(); if (!b) return;
  const C = BIYEON_AI.eye, now = performance.now() / 1000;
  for (const d of biyeonDebris) {   // 날아가는 돌·나무 (예고가 끝난 것만)
    if (d.state !== 'fly') continue;
    const K = C[d.k], x = d.x - cx, y = d.y - cy, ca = Math.cos(d.ang), sa = Math.sin(d.ang);
    const cull = 120 + K.r * 3; if (x < -cull || x > vw + cull || y < -cull || y > vh + cull) continue;
    const a = bClamp01(d.t / .08), lift = K.r * .55;   // 살짝 떠서 날아감 (발밑 그림자)
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(x, y + lift * .6, K.r * 1.1, K.r * .42, 0, 0, Math.PI * 2); ctx.fill();
    const tl = 90 * biyeonScale, tg = ctx.createLinearGradient(x, y - lift, x - ca * tl, y - lift - sa * tl); tg.addColorStop(0, 'rgba(205,240,255,.55)'); tg.addColorStop(1, 'rgba(205,240,255,0)');   // 바람에 실려 오는 궤적
    ctx.strokeStyle = tg; ctx.lineWidth = K.r * .9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y - lift); ctx.lineTo(x - ca * tl, y - lift - sa * tl); ctx.stroke();
    if (d.k === 'tree') bfxTree(x, y - lift, K.r, d.rot, d.seed); else bfxRock(x, y - lift, K.r, d.rot, d.seed);
    ctx.restore();
  }
  // 그로기: 머리 위를 도는 별 + 발 밑에 '그로기' 글자와 남은 시간 바 (보스가 작게 그려지므로 크기는 화면 픽셀 기준으로 고정)
  if (b.st === 'eye' && b.eye && b.eye.phase === 'stun' && (b.t - C.rise - C.pullTime) > .4) {
    const S = BIYEON.size, lt = b.t - C.rise - C.pullTime, left = bClamp01(1 - lt / C.stun), sx = b.x - cx, sy = b.y - cy;
    const hx = sx + (b.face > 0 ? 14 : -14), hy = sy - 112 * S + 8;   // 머리 위쪽
    ctx.save();
    const stars = [];
    for (let i = 0; i < 5; i++) { const a = now * 3.4 + i * Math.PI * 2 / 5; stars.push({ a, x: hx + Math.cos(a) * 30, y: hy + Math.sin(a) * 8 }); }
    stars.sort((p, q) => p.y - q.y);   // 뒤쪽(위) 별부터 그려 앞쪽 별이 위에 오게
    for (const st of stars) { bfxStar5(st.x, st.y, 7 + 2.5 * Math.sin(st.a), now * 2 + st.a); ctx.fillStyle = '#ffe27a'; ctx.fill(); ctx.lineWidth = 1.4; ctx.strokeStyle = '#8a5a10'; ctx.stroke(); }
    const ty = sy + 60 + 30;   // 발 밑
    ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.font = '700 17px Hahmlet, serif'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,8,16,.9)';
    ctx.strokeText('그로기', sx, ty); ctx.fillStyle = '#ffd27a'; ctx.fillText('그로기', sx, ty);
    const bw = 76; ctx.fillStyle = 'rgba(10,6,12,.85)'; ctx.fillRect(sx - bw / 2 - 1, ty + 6, bw + 2, 7);
    ctx.fillStyle = '#ffd27a'; ctx.fillRect(sx - bw / 2, ty + 7, bw * left, 5);
    ctx.strokeStyle = 'rgba(222,178,92,.9)'; ctx.lineWidth = 1; ctx.strokeRect(sx - bw / 2 - 1.5, ty + 4.5, bw + 3, 10);
    ctx.restore();
  }
}
