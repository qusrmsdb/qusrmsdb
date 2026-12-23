/* ==============================================================
   render-necro-fx.js — 네크로맨서 스킬 그리기(장송의 일격 부채꼴 · 속박 사슬) + 어두운 손(drawNecroHand · necro-night.js 가장자리 손이 씀) · 빛나는 눈
   (render-necro.js 를 쪼갠 파일 · render-necro.js 다음에 로드. 상태는 necro.js — necroAtk · necroBind · player.rootT)
   ============================================================== */
"use strict";

const NECRO_PFOOT = PLAYER_R * .8;   // 플레이어 몸 중심에서 발 밑까지(사슬 문양을 발 밑에 그림 — 판정 중심은 그대로 몸 중심)

/* 어두운 손 하나. (x, y) = 땅에서 솟는 지점, len = 팔+손 전체 길이, lean = 기울기(rad), curl = 0(활짝) ~ 1(움켜쥠) */
function drawNecroHand(x, y, len, lean, curl, alpha, T, ph){
  if (len < 3 || alpha <= 0) return;
  const w = len * .11, armH = len * .56, pr = w * 1.35, fl = len * .42;
  const line = (x0, y0, x1, y1, lw, col) => { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); };
  const dot = (cx, cy, r, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.3); ctx.fill(); };
  const bone = (x0, y0, x1, y1, lw) => {   // 외곽선 → 살/뼈 → 빛 받는 면
    line(x0, y0, x1, y1, lw + 2.2, '#140c1c'); line(x0, y0, x1, y1, lw, '#77806c');
    line(x0 - lw * .18, y0, x1 - lw * .18, y1, lw * .4, '#c3c9ae');
  };
  ctx.save(); ctx.translate(x, y); ctx.globalAlpha = alpha; ctx.lineCap = 'round';
  // 갈라진 땅 · 튀어나온 흙덩이
  ctx.fillStyle = 'rgba(8,2,14,.8)'; ctx.beginPath(); ctx.ellipse(0, 0, w * 2.4, w * .9, 0, 0, 6.3); ctx.fill();
  ctx.rotate(lean);
  // 팔: 두 가닥의 뼈 + 썩은 살점
  bone(-w * .6, 0, -w * .45, -armH, w * .7); bone(w * .6, 0, w * .4, -armH, w * .55);
  ctx.fillStyle = 'rgba(62,54,66,.95)'; ctx.beginPath();
  ctx.moveTo(-w, -armH * .2); ctx.lineTo(-w * .7, -armH * .75); ctx.lineTo(-w * .1, -armH * .55); ctx.lineTo(w * .7, -armH * .7); ctx.lineTo(w * .9, -armH * .15); ctx.lineTo(w * .3, -armH * .35); ctx.lineTo(-w * .2, -armH * .08); ctx.closePath(); ctx.fill();
  for (let i = -1; i <= 1; i += 2) dot(i * w * 1.3, i * 2, w * .45, '#2a1d2e');
  // 손바닥 · 손등 뼈
  ctx.translate(0, -armH);
  dot(0, 0, w * .7, '#8b937d');
  ctx.fillStyle = '#4c4a4c'; ctx.beginPath(); ctx.moveTo(-w * .7, 0); ctx.lineTo(-pr, -pr); ctx.lineTo(pr, -pr * 1.1); ctx.lineTo(w * .7, 0); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 5; i++) {
    const f = i - 2, thumb = i === 0, L = fl * (thumb ? .68 : 1 - Math.abs(f) * .11) * (1 - .3 * curl);
    let x0 = f * pr * .5, y0 = -pr * (thumb ? .5 : 1.15 - Math.abs(f) * .12);
    bone(f * w * .2, 0, x0, y0, w * .42);
    let ang = -Math.PI / 2 + f * (thumb ? .65 : .27) * (1 - curl * .7) + Math.sin(T * 5 + ph + i * 1.3) * .12 * (1 - curl);
    const bend = (f < 0 ? 1 : -1) * curl * .72;
    for (let j = 0; j < 3; j++) {
      const sl = L * [.42, .34, .24][j], x1 = x0 + Math.cos(ang) * sl, y1 = y0 + Math.sin(ang) * sl;
      bone(x0, y0, x1, y1, w * (.58 - j * .12));
      dot(x0, y0, w * (.34 - j * .06), '#a9af94');   // 마디
      x0 = x1; y0 = y1; ang += bend;
    }
    const cl = len * .09;   // 갈고리 손톱
    ctx.fillStyle = '#1c0f16'; ctx.beginPath();
    ctx.moveTo(x0 + Math.cos(ang + 1.57) * w * .2, y0 + Math.sin(ang + 1.57) * w * .2);
    ctx.lineTo(x0 + Math.cos(ang + bend * .5) * cl, y0 + Math.sin(ang + bend * .5) * cl);
    ctx.lineTo(x0 + Math.cos(ang - 1.57) * w * .2, y0 + Math.sin(ang - 1.57) * w * .2); ctx.fill();
  }
  if (curl > .2) { ctx.globalCompositeOperation = 'lighter'; dot(0, -pr * .7, pr * 1.3, 'rgba(150,80,255,' + .25 * curl + ')'); }
  ctx.restore();
}

/* 네크로맨서의 빛나는 눈 — 밤 어둠 위에 그림 (왼눈은 안대로 가려져 있어 오른눈 빨강만) */
function drawNecroEyes(cx, cy){
  const m = necromancer;
  if (!monsters.includes(m) || m.dead || mapNow() !== m.map || !m.eyeW) return;
  const T = performance.now() / 1000, a = necroPose() * (.85 + .15 * Math.sin(T * 7)), k = m.r / 46;
  if (a <= .02) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  m.eyeW.forEach(([wx, wy], i) => {
    if (!i && !necroStyx()) return;   // 왼눈(초록)은 안대 (스틱스 강에서는 벗음)
    const x = wx - cx, y = wy - cy, c = i ? '255,45,45' : '60,255,140';
    const gr = ctx.createRadialGradient(x, y, 0, x, y, 9 * k);   // 눈동자만 은은하게
    gr.addColorStop(0, 'rgba(' + c + ',' + .7 * a + ')'); gr.addColorStop(1, 'rgba(' + c + ',0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, 9 * k, 0, 6.3); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,' + .6 * a + ')'; ctx.beginPath(); ctx.arc(x, y, 1.3 * k, 0, 6.3); ctx.fill();
  });
  ctx.restore();
}

/* ==============================================================
   ① 장송의 일격 — 바닥 부채꼴(예고 → 내려찍는 번쩍임)
   ② 속박 — 바닥 문양(예고) · 사슬(뒤쪽은 바닥 층 · 앞쪽은 플레이어 앞 층) · 연타 안내 바
   ============================================================== */
function drawNecroSkillFloor(cx, cy){
  const m = necromancer; if (mapNow() !== m.map || !monsters.includes(m)) return;
  const T = performance.now() / 1000, A = necroAtk;
  if (A.phase === 'strike') {
    const S = NECROMANCER.strike, sx = m.x - cx, sy = m.y - cy, a0 = A.aim - S.arc / 2, a1 = A.aim + S.arc / 2, R = S.reach, t = A.t;
    ctx.save();
    if (t < S.windup) {
      const k = t / S.windup, locked = t >= S.aimLock, warn = locked ? .65 + .35 * Math.sin(T * 18) : 1;
      ctx.fillStyle = 'rgba(150,50,230,' + (.08 + .14 * k) + ')'; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.arc(sx, sy, R, a0, a1); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(220,90,255,' + (.18 + .22 * k) + ')'; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.arc(sx, sy, R * k, a0, a1); ctx.closePath(); ctx.fill();   // 차오르는 안쪽 부채꼴 = 곧 내려찍음
      ctx.strokeStyle = locked ? 'rgba(255,90,200,' + warn + ')' : 'rgba(190,140,255,.9)'; ctx.lineWidth = locked ? 3.5 : 2.5;
      ctx.setLineDash(locked ? [] : [12, 8]); ctx.lineDashOffset = -T * 50;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.arc(sx, sy, R, a0, a1); ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
    } else {
      // 내려친 힘이 앞으로 퍼지는 참격파 (판정 순간에 끝까지 닿음)
      const u = Math.min(1, (t - S.windup) / (S.swing * .5)), r = R * (.25 + .75 * necroEase(u));
      const q = 1 - Math.max(0, t - S.windup - S.swing * .5) / .5;
      if (q > 0) {
        ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
        ctx.fillStyle = 'rgba(170,90,255,' + .3 * q + ')'; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.arc(sx, sy, r, a0, a1); ctx.closePath(); ctx.fill();
        for (const [m2, col, w] of [[1, 'rgba(245,225,255,', 12], [.86, 'rgba(180,110,255,', 8], [.7, 'rgba(120,255,190,', 4]]) {
          ctx.strokeStyle = col + q + ')'; ctx.lineWidth = w * q + 1; ctx.beginPath(); ctx.arc(sx, sy, r * m2, a0 + .05, a1 - .05); ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(200,150,255,' + .8 * q + ')'; ctx.lineWidth = 2.5;   // 바닥 균열
        for (let i = 0; i < 5; i++) { const a = a0 + (a1 - a0) * (i + .5) / 5; ctx.beginPath(); ctx.moveTo(sx, sy);
          for (let j = 1; j <= 4; j++) { const aa = a + ((i + j) % 2 ? .06 : -.06); ctx.lineTo(sx + Math.cos(aa) * r * j / 4, sy + Math.sin(aa) * r * j / 4); } ctx.stroke(); }
      }
    }
    ctx.restore();
  }
  if (A.phase === 'legion' && necroLegion.spots.length) {   // 해골검사 예고: 소환 자리마다 문양이 커지며 빛남 → 곧 스켈레톤이 솟음
    const L = NECROMANCER.legion, k = Math.min(1, A.t / L.cast), H = SKELETON_WARRIOR.height;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const p of necroLegion.spots) {
      const x = p.x - cx, y = p.y - cy, R = H * .34 * (.35 + .65 * k), pulse = .7 + .3 * Math.sin(T * 14);
      const g = ctx.createRadialGradient(x, y, 2, x, y, R * 1.3); g.addColorStop(0, 'rgba(170,255,205,' + .3 * k + ')'); g.addColorStop(1, 'rgba(170,255,205,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, R * 1.3, R * .34, 0, 0, 6.3); ctx.fill();
      ctx.strokeStyle = 'rgba(190,255,215,' + (.5 + .4 * k) * pulse + ')'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(x, y, R, R * .26, 0, 0, 6.3); ctx.stroke();
      ctx.strokeStyle = 'rgba(190,130,255,' + (.45 + .35 * k) + ')'; ctx.lineWidth = 2; ctx.setLineDash([9, 7]); ctx.lineDashOffset = -T * 45;
      ctx.beginPath(); ctx.ellipse(x, y, R * .66, R * .17, 0, 0, 6.3); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(220,255,235,' + .5 * k + ')'; ctx.lineWidth = 2; ctx.beginPath();   // 십자(뼈) 표시
      ctx.moveTo(x - R * .4, y - R * .1); ctx.lineTo(x + R * .4, y + R * .1); ctx.moveTo(x + R * .4, y - R * .1); ctx.lineTo(x - R * .4, y + R * .1); ctx.stroke();
    }
    ctx.restore();
  }
  if (A.phase === 'hex') {   // 저주 시전: 발 밑 고리(쇠약 = 보라 · 부패 = 연두) + 끝나기 직전 저주 구슬이 플레이어에게 날아감
    const C = NECROMANCER[A.kind], col = A.kind === 'weak' ? '176,100,255' : '150,220,70', k = m.r / 46, sx = m.x - cx, sy = m.y - cy;
    const e = necroEase(A.t / .5), p = 1 + .05 * Math.sin(T * 10);
    ctx.save();
    ctx.fillStyle = 'rgba(' + col + ',' + .2 * e + ')'; ctx.beginPath(); ctx.ellipse(sx, sy, 118 * k * p, 25 * k * p, 0, 0, 6.3); ctx.fill();
    ctx.strokeStyle = 'rgba(' + col + ',' + .95 * e + ')'; ctx.lineWidth = 3; ctx.setLineDash([16, 14]); ctx.lineDashOffset = -T * 80;
    ctx.beginPath(); ctx.ellipse(sx, sy, 118 * k * p, 25 * k * p, 0, 0, 6.3); ctx.stroke(); ctx.setLineDash([]);
    const u = (A.t - (C.cast - .55)) / .55;   // 0 → 1: 구슬이 날아가는 중
    if (u > 0 && u < 1) {
      const x0 = sx, y0 = sy - m.r * NECRO_FOOT, x1 = player.x - cx, y1 = player.y - cy, q = necroEase(u);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i++) {   // 꼬리
        const w = Math.max(0, q - i * .05), x = x0 + (x1 - x0) * w, y = y0 + (y1 - y0) * w - Math.sin(w * Math.PI) * 50;
        ctx.fillStyle = 'rgba(' + col + ',' + (.7 - i * .11) + ')'; ctx.beginPath(); ctx.arc(x, y, 9 - i * 1.2, 0, 6.3); ctx.fill();
      }
    }
    ctx.restore();
  }
  const g = necroBind, B = NECROMANCER.bind;
  if (g.st) {
    const sx = g.x - cx, sy = g.y - cy + NECRO_PFOOT, R = B.radius;
    if (sx > -R - 40 && sx < vw + R + 40 && sy > -R - 40 && sy < vh + R + 40) {
      if (g.st === 'omen') {   // 예고 문양: 처음엔 따라오다(점선) 고정(실선 · 깜빡임) — 차오르는 안쪽 원 = 곧 사슬이 솟음
        const locked = g.t >= B.track, k = Math.min(1, g.t / Math.max(.01, B.omen)), warn = locked ? .65 + .35 * Math.sin(T * 18) : 1;
        ctx.save(); ctx.translate(sx, sy);
        ctx.fillStyle = 'rgba(30,10,56,.55)'; ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.3); ctx.fill();
        ctx.fillStyle = 'rgba(150,60,255,.3)'; ctx.beginPath(); ctx.arc(0, 0, R * k, 0, 6.3); ctx.fill();
        ctx.strokeStyle = locked ? 'rgba(255,90,200,' + warn + ')' : 'rgba(176,130,255,.9)'; ctx.lineWidth = locked ? 4 : 3;
        ctx.setLineDash(locked ? [] : [14, 10]); ctx.lineDashOffset = -T * 60; ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.3); ctx.stroke(); ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(200,160,255,.7)'; ctx.lineWidth = 2;   // 사슬 문양: 회전하는 고리 8개
        for (let i = 0; i < 8; i++) { const a = i * .7854 + T * .8; ctx.beginPath(); ctx.ellipse(Math.cos(a) * R * .62, Math.sin(a) * R * .62, 8, 5, a, 0, 6.3); ctx.stroke(); }
        ctx.restore();
      } else if (g.st === 'hold' || g.st === 'miss' || g.st === 'break') {
        const f = g.st === 'hold' ? 1 : 1 - necroEase(g.t / .45);
        ctx.save(); ctx.translate(sx, sy); ctx.globalAlpha = f;   // 땅에 남은 균열 문양
        ctx.fillStyle = 'rgba(20,6,40,.6)'; ctx.beginPath(); ctx.ellipse(0, 0, R * .8, R * .5, 0, 0, 6.3); ctx.fill();
        ctx.strokeStyle = 'rgba(176,130,255,.8)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(0, 0, R * .8, R * .5, 0, 0, 6.3); ctx.stroke();
        ctx.restore();
      }
      necroBindSigil(sx, sy);
      necroChains(sx, sy, false);   // 먼 쪽 사슬(플레이어 뒤)
    }
  }
}

/* 사슬 8가닥. front=false 면 먼 쪽(위쪽) 가닥, true 면 가까운 쪽(아래쪽) 가닥만 그림. (sx, sy) = 플레이어 발 밑 */
function necroChains(sx, sy, front){
  const g = necroBind; if (!g.st || g.st === 'omen') return;
  const B = NECROMANCER.bind, T = performance.now() / 1000;
  let k = 1, alpha = 1;
  if (g.st === 'hold') k = necroEase(g.t / .22);
  else if (g.st === 'miss') k = g.t < .2 ? necroEase(g.t / .2) : 1 - necroEase((g.t - .2) / .25);
  else if (g.st === 'break') { k = 1 + g.t * 1.6; alpha = 1 - necroEase(g.t / .45); }   // 부서지며 바깥으로 흩어짐
  if (alpha <= .01 || k <= .01) return;
  const crack = g.st === 'hold' ? Math.min(1, g.prog / B.need) : 0, jit = performance.now() - (g.shakeAt || -1e9) < 120 ? 3 : 0;
  const N = 8, hs = [.15, .55, 1.0, 1.45], R0 = PLAYER_R * 2.7 * k;
  ctx.save(); ctx.globalAlpha = alpha; ctx.lineJoin = 'round';
  for (let i = 0; i < N; i++) {
    const a = i * 6.2832 / N + .3, near = Math.sin(a) >= 0;
    if (near !== front) continue;
    const ax = sx + Math.cos(a) * R0, ay = sy + Math.sin(a) * R0 * .5;                                   // 땅에서 솟는 자리
    const wa = a + .9, rr = PLAYER_R * 1.05, bh = PLAYER_R * hs[i % 4];
    const ex = sx + Math.cos(wa) * rr + (jit ? (Math.random() - .5) * jit : 0), ey = sy - bh + Math.sin(wa) * rr * .45;   // 몸을 감싸는 자리
    const qx = (ax + ex) / 2 + Math.cos(a) * 10, qy = Math.min(ay, ey) - 18 * k;                          // 위로 휘는 곡선
    const L = 9;
    for (let j = 0; j <= L; j++) {
      const u = j / L * Math.min(1, k), v = 1 - u;
      const x = v * v * ax + 2 * v * u * qx + u * u * ex, y = v * v * ay + 2 * v * u * qy + u * u * ey;
      const dx = 2 * v * (qx - ax) + 2 * u * (ex - qx), dy = 2 * v * (qy - ay) + 2 * u * (ey - qy), ang = Math.atan2(dy, dx);
      const broken = crack > .5 && (i * 3 + j) % 7 === 0 && Math.sin(T * 14 + i * 2 + j) > 0;            // 연타할수록 고리가 깜빡이며 금이 감
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
      ctx.fillStyle = broken ? '#8a7aa8' : '#2c2438'; ctx.strokeStyle = crack > .66 ? '#ffd0f0' : '#b58cff'; ctx.lineWidth = 2.4; ctx.shadowColor = '#a050ff'; ctx.shadowBlur = lowSpec ? 0 : 9;
      ctx.beginPath(); if (j % 2) ctx.ellipse(0, 0, 6.5, 3.2, 0, 0, 6.3); else ctx.ellipse(0, 0, 3.2, 5.2, 0, 0, 6.3);
      ctx.fill(); ctx.stroke(); ctx.restore();
    }
  }
  ctx.restore();
}

/* 앞 층(플레이어 뒤에 그려서 위에 덮임): 가까운 쪽 사슬 + 풀려나기 진행 바 */
function drawNecroBindFront(cx, cy){
  const g = necroBind, B = NECROMANCER.bind; if (!g.st || g.st === 'omen') return;
  const sx = g.x - cx, sy = g.y - cy + NECRO_PFOOT;
  necroChains(sx, sy, true);
  necroBindFlare(sx, sy);
  if (g.st !== 'hold' || player.rootT <= 0) return;
  const w = 56, x = player.x - cx - w / 2, y = player.y - cy + PLAYER_R * 2.1, k = Math.min(1, g.prog / B.need), tk = player.rootT / B.maxTime, T = performance.now() / 1000;
  const touch = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  ctx.save();
  ctx.fillStyle = 'rgba(10,4,20,.88)'; ctx.fillRect(x - 2, y - 2, w + 4, 11);
  ctx.fillStyle = k > .66 ? '#ffd0f0' : '#b58cff'; ctx.fillRect(x, y, w * k, 7);
  ctx.strokeStyle = 'rgba(214,190,255,.95)'; ctx.lineWidth = 1; ctx.strokeRect(x - 1.5, y - 1.5, w + 3, 10);
  ctx.fillStyle = 'rgba(10,4,20,.88)'; ctx.fillRect(x - 2, y + 11, w + 4, 5);   // 남은 시간(줄어들면 사슬이 조임)
  ctx.fillStyle = tk < .3 ? '#ff6a7a' : '#8a60c8'; ctx.fillRect(x, y + 12, w * tk, 3);
  ctx.font = '700 12px Hahmlet, serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(10,6,16,.9)';
  const txt = (touch ? '조이스틱 흔들기!' : '방향키 연타!') + ' ' + g.prog + '/' + B.need, ty = y - 8 - Math.abs(Math.sin(T * 10)) * 2;
  ctx.strokeText(txt, player.x - cx, ty); ctx.fillStyle = '#f0e4ff'; ctx.fillText(txt, player.x - cx, ty);
  ctx.restore();
}

/* ==============================================================
   쇠약 · 부패 저주 — 플레이어에게 남는 표시(지속 시간이 없으니 걸려 있는 내내 보임)
   · drawNecroCurseAura : 플레이어 몸/발 주변 (월드 · y 정렬 층)   · drawNecroCurseIcons : 하단 UI 바로 위(화면 왼쪽 아래) 상태 아이콘 (화면 좌표)
   ============================================================== */
function drawNecroCurseAura(cx, cy){
  if (!player.curseWeak && !player.curseRot) return;
  const T = performance.now() / 1000, sx = player.x - cx, sy = player.y - cy, fy = sy + NECRO_PFOOT;
  ctx.save();
  if (player.curseWeak) {   // 쇠약: 발 밑 보라 고리 + 머리 위에서 몸으로 빨려 내려오는 어두운 기운
    ctx.strokeStyle = 'rgba(176,110,255,.75)'; ctx.lineWidth = 2; ctx.setLineDash([9, 7]); ctx.lineDashOffset = T * 40;
    ctx.beginPath(); ctx.ellipse(sx, fy, 26, 9, 0, 0, 6.3); ctx.stroke(); ctx.setLineDash([]);
    for (let i = 0; i < 3; i++) {
      const ph = (T * .9 + i / 3) % 1, x = sx + (i - 1) * 9, y = sy - PLAYER_R * 2.3 + ph * PLAYER_R * 2.5, a = Math.sin(ph * Math.PI);
      ctx.strokeStyle = 'rgba(196,150,255,' + .8 * a + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 4, y - 3); ctx.lineTo(x, y + 2); ctx.lineTo(x + 4, y - 3); ctx.stroke();
    }
  }
  if (player.curseRot) {   // 부패: 발 밑 연두 안개 + 몸에서 올라오는 거품 · 피해 순간 번쩍임
    const fl = Math.max(0, 1 - (performance.now() - (player.rotFlash || -1e9)) / 350);
    ctx.fillStyle = 'rgba(120,190,50,' + (.14 + .2 * fl) + ')'; ctx.beginPath(); ctx.ellipse(sx, fy, 24, 8, 0, 0, 6.3); ctx.fill();
    for (let i = 0; i < 4; i++) {
      const ph = (T * .6 + i * .25) % 1, x = sx + Math.sin(T * 2 + i * 3) * 10, y = fy - 2 - ph * PLAYER_R * 2.8;
      ctx.fillStyle = 'rgba(170,235,90,' + .75 * (1 - ph) + ')'; ctx.beginPath(); ctx.arc(x, y, 2.2 + (i % 2), 0, 6.3); ctx.fill();
    }
    if (fl > 0) { ctx.strokeStyle = 'rgba(190,255,110,' + fl + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(sx, fy, 24 + 10 * (1 - fl), 8 + 4 * (1 - fl), 0, 0, 6.3); ctx.stroke(); }
  }
  ctx.restore();
}

function drawNecroCurseIcons(){
  if (!player.curseWeak && !player.curseRot) return;
  const list = [];
  if (player.curseWeak) list.push({ ch: '쇠', col: '176,110,255', name: '쇠약', desc: '공격력 -' + Math.round((1 - NECROMANCER.weak.mul) * 100) + '%' });
  if (player.curseRot) list.push({ ch: '부', col: '150,220,70', name: '부패', desc: '지속 피해' });
  const sx0 = 14, y = vh - (typeof uiH === 'number' ? uiH : 140) - 34 - 12;   // 하단 UI(#bottomUI) 윗선에서 12px 위
  let x = sx0;
  ctx.save(); ctx.textBaseline = 'middle';
  for (const it of list) {
    ctx.fillStyle = 'rgba(12,6,20,.88)'; ctx.fillRect(x, y, 34, 34);
    ctx.strokeStyle = 'rgba(' + it.col + ',.95)'; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, 32, 32);
    ctx.font = '700 20px Hahmlet, serif'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgb(' + it.col + ')'; ctx.fillText(it.ch, x + 17, y + 18);
    ctx.font = '600 12px Hahmlet, serif'; ctx.textAlign = 'left'; ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,6,16,.9)';
    const t = it.name + ' · ' + it.desc; ctx.strokeText(t, x + 40, y + 17); ctx.fillStyle = '#efe6ff'; ctx.fillText(t, x + 40, y + 17);
    x += 40 + ctx.measureText(t).width + 14;
  }
  ctx.restore();
}

/* 속박 연출: 바닥의 겹 마법진(룬 · 육망성) */
function necroBindSigil(sx, sy){
  const g = necroBind, B = NECROMANCER.bind, T = performance.now() / 1000, R = B.radius * 1.25;
  const a = g.st === 'omen' ? Math.min(1, g.t / .3) : g.st === 'hold' ? 1 : 1 - necroEase(g.t / .45);
  if (a <= .01) return;
  ctx.save(); ctx.translate(sx, sy); ctx.scale(1, .6); ctx.globalAlpha = a; ctx.globalCompositeOperation = 'lighter';
  const ring = (r, col, w) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.2832); ctx.stroke(); };
  ring(R, 'rgba(160,80,255,.35)', 12); ring(R, '#c89cff', 2.5); ring(R * .78, 'rgba(255,110,210,.8)', 2);
  ctx.rotate(T * .9); ctx.strokeStyle = 'rgba(220,180,255,.85)'; ctx.lineWidth = 2;
  for (let s = 0; s < 2; s++) { ctx.beginPath(); for (let i = 0; i < 3; i++) { const q = i * 2.0944 + s * 1.0472; ctx.lineTo(Math.cos(q) * R * .78, Math.sin(q) * R * .78); } ctx.closePath(); ctx.stroke(); }
  ctx.rotate(-T * 1.6); ctx.fillStyle = '#f0d8ff'; ctx.font = '700 13px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let i = 0; i < 12; i++) { const q = i * .5236; ctx.fillText('ᚠᚱᛉᛟᛞᚦ'[i % 6], Math.cos(q) * R * .89, Math.sin(q) * R * .89); }
  ctx.restore();
}
/* 속박 연출: 솟는 순간의 섬광 · 빛기둥 · 도는 영혼불 · 풀릴 때 파편 */
function necroBindFlare(sx, sy){
  const g = necroBind, T = performance.now() / 1000, R = NECROMANCER.bind.radius;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  if (g.st === 'hold' || g.st === 'miss') {
    const fade = g.st === 'miss' ? 1 - necroEase(g.t / .45) : 1, burst = Math.max(0, 1 - g.t / .4);
    for (let i = 0; i < 6; i++) {   // 빛기둥
      const q = i * 1.0472 + .5, x = sx + Math.cos(q) * R, y = sy + Math.sin(q) * R * .6, h = (55 + 90 * burst + 10 * Math.sin(T * 8 + i)) * fade;
      const p = ctx.createLinearGradient(0, y, 0, y - h); p.addColorStop(0, 'rgba(180,90,255,.75)'); p.addColorStop(1, 'rgba(180,90,255,0)');
      ctx.fillStyle = p; ctx.fillRect(x - 4 - 6 * burst, y - h, 8 + 12 * burst, h);
    }
    for (let i = 0, n = lowSpec ? 6 : 18; i < n; i++) {   // 나선으로 감아 오르는 영혼불
      const u = (T * .7 + i / n) % 1, q = T * 4 + i * 2.4, r = R * (.85 - .45 * u);
      ctx.globalAlpha = Math.sin(Math.PI * u) * fade; ctx.fillStyle = i % 3 ? '#c8a0ff' : '#ff90e0';
      ctx.beginPath(); ctx.arc(sx + Math.cos(q) * r, sy + Math.sin(q) * r * .5 - u * 90, 2 + (i % 3), 0, 6.2832); ctx.fill();
    }
    if (burst > 0) { ctx.globalAlpha = burst; ctx.strokeStyle = '#f4e0ff'; ctx.lineWidth = 6 * burst + 1; ctx.beginPath(); ctx.ellipse(sx, sy, R * (2.4 - 1.6 * burst), R * (1.4 - .9 * burst), 0, 0, 6.2832); ctx.stroke(); }
  } else if (g.st === 'break') {
    ctx.globalAlpha = 1 - necroEase(g.t / .45); ctx.strokeStyle = '#ffe0ff'; ctx.lineWidth = 4;
    for (let i = 0; i < 16; i++) { const q = i * .3927, r = R * (.6 + g.t * 4); ctx.beginPath(); ctx.moveTo(sx + Math.cos(q) * r, sy - 20 + Math.sin(q) * r * .6); ctx.lineTo(sx + Math.cos(q) * (r + 20), sy - 20 + Math.sin(q) * (r + 20) * .6); ctx.stroke(); }
  }
  ctx.restore();
}
