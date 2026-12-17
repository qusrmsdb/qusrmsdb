/* ==============================================================
   render-necro-fx.js — 네크로맨서 새 공격 패턴 그리기 (손아귀 · 영혼 흡수)
   (render-necro.js 를 쪼갠 파일 · render-necro.js 다음에 로드)
   ============================================================== */
"use strict";

/* ==============================================================
   새 공격 패턴 그리기 — 상태는 necro.js (necroGrip · necroSouls · player.rootT)
   ============================================================== */
const NECRO_PFOOT = PLAYER_R * .8;   // 플레이어 몸 중심에서 발 밑까지(장판을 발 밑에 그림 — 판정 중심은 그대로 몸 중심)

/* 시전 고리 (본체 그림 안 · 그림 중심 좌표계, 발 밑 y = 82) */
function necroCastFx(A, T){
  const grip = A.phase === 'grip', col = grip ? '176,120,255' : '106,255,154';
  const p = 1 + .05 * Math.sin(T * 10), k = necroEase(A.t / .5);
  ctx.save();
  ctx.fillStyle = 'rgba(' + col + ',' + .22 * k + ')'; ctx.beginPath(); ctx.ellipse(0, 82, 118 * p, 25 * p, 0, 0, 6.3); ctx.fill();
  ctx.strokeStyle = 'rgba(' + col + ',' + .95 * k + ')'; ctx.lineWidth = 3; ctx.setLineDash([16, 14]); ctx.lineDashOffset = -T * 80;
  ctx.beginPath(); ctx.ellipse(0, 82, 118 * p, 25 * p, 0, 0, 6.3); ctx.stroke();
  ctx.restore();
}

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

/* 손아귀 장판의 손들 (한 번에 11개). front=false 면 안쪽 중심보다 위(먼 쪽), true 면 아래(가까운 쪽)만 그림 */
const NECRO_HANDS = Array.from({ length: 20 }, (_, i) => ({ a: i * 2.39996 + .3, rr: .2 + .76 * Math.sqrt((i + .5) / 20), sz: .7 + (i * 37 % 11) / 18, ph: i * 1.7, dl: (i % 5) * .07 }));
function necroGripHands(ox, oy, front){
  const g = necroGrip, G = NECROMANCER.grip, R = G.radius, T = performance.now() / 1000;
  let curl = 0, alpha = 1, clamp = 0;
  if (g.st === 'wind') { alpha = .9; curl = Math.max(0, (g.t - (G.windup - .3)) / .3) * .3; }
  else if (g.st === 'snap') { curl = necroEase(g.t / G.snap); clamp = curl; }
  else { curl = 1; clamp = 1; }
  const sink = g.st === 'fade' ? 1 - necroEase(g.t / G.fade) : 1;
  for (const h of NECRO_HANDS) {
    if ((Math.sin(h.a) >= 0) !== front) continue;
    const grow = g.st === 'wind' ? necroEase((g.t - h.dl) / (G.windup * .7)) : 1;
    const rr = R * h.rr * (1 - .4 * clamp);   // 움켜쥘 때 가운데로 모임
    const shake = g.st === 'hold' ? Math.sin(T * 45 + h.ph) * 1.3 : 0;
    const x = ox + Math.cos(h.a) * rr + shake, y = oy + Math.sin(h.a) * rr;
    const lean = -Math.cos(h.a) * .3 * (h.rr > .5 ? 1 : .35) * (1 - .5 * clamp) + Math.sin(T * 2.2 + h.ph) * .05;
    drawNecroHand(x, y, R * .6 * h.sz * grow * sink * (lowSpec && h.ph % 3.4 > 2 ? 0 : 1), lean, curl, alpha, T, h.ph);
  }
}

/* 바닥 층: 손아귀 장판(원 · 어둠 · 먼 쪽 손) · 영혼 흡수의 깨어날 무덤 예고 · 망자 제한 시간 고리 */
function drawNecroPatternFloor(cx, cy){
  const cm = mapNow(); if (cm !== necromancer.map) return;
  const T = performance.now() / 1000;
  const g = necroGrip;
  if (g.st) {
    const G = NECROMANCER.grip, R = G.radius, sx = g.x - cx, sy = g.y - cy + NECRO_PFOOT;
    if (sx > -R - 40 && sx < vw + R + 40 && sy > -R - 40 && sy < vh + R + 40) {
      const wind = g.st === 'wind', locked = !(wind && g.t < G.track), fade = g.st === 'fade' ? 1 - necroEase(g.t / G.fade) : 1;
      ctx.save(); ctx.globalAlpha = fade; ctx.translate(sx, sy);
      if (lowSpec) ctx.fillStyle = 'rgba(24,6,44,.7)';
      else { const gr = ctx.createRadialGradient(0, 0, R * .1, 0, 0, R); gr.addColorStop(0, 'rgba(4,0,10,.92)'); gr.addColorStop(.7, 'rgba(30,8,56,.7)'); gr.addColorStop(1, 'rgba(60,20,110,.35)'); ctx.fillStyle = gr; }
      ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.3); ctx.fill();
      if (wind) { ctx.fillStyle = 'rgba(150,60,255,.3)'; ctx.beginPath(); ctx.arc(0, 0, R * Math.min(1, g.t / G.windup), 0, 6.3); ctx.fill(); }   // 차오르는 안쪽 원 = 곧 움켜쥠
      const warn = locked && wind ? .65 + .35 * Math.sin(T * 16) : 1;
      ctx.strokeStyle = wind ? (locked ? 'rgba(255,90,200,' + warn + ')' : 'rgba(176,130,255,.9)') : 'rgba(140,80,230,.9)';
      ctx.lineWidth = locked ? 4 : 3; ctx.setLineDash(locked ? [] : [14, 10]); ctx.lineDashOffset = -T * 60;
      ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.3); ctx.stroke(); ctx.setLineDash([]);
      ctx.restore();
      necroGripDeco(sx, sy, R, fade, T);
      necroGripHands(sx, sy, false);   // 먼 쪽 손 (플레이어 뒤)
    }
  }
  const S = NECROMANCER.soul;
  for (const o of necroSouls) {
    const sx = o.x - cx, sy = o.y - cy;
    if (sx < -120 || sx > vw + 120 || sy < -120 || sy > vh + 120) continue;
    const gx = sx, gy = sy + o.r * .75, rx = o.r * 1.7, ry = o.r * .95;
    if (o.st === 'omen') {   // 곧 깨어날 무덤: 초록 고리가 차오름
      const k = Math.min(1, o.age / o.delay), pul = .6 + .4 * Math.sin(T * 11);
      ctx.save();
      ctx.fillStyle = 'rgba(106,255,154,' + .26 * k + ')'; ctx.beginPath(); ctx.ellipse(gx, gy, rx * k, ry * k, 0, 0, 6.3); ctx.fill();
      ctx.strokeStyle = 'rgba(106,255,154,' + (.45 + .45 * pul) + ')'; ctx.lineWidth = 2.5; ctx.setLineDash([7, 6]); ctx.lineDashOffset = -T * 40;
      ctx.beginPath(); ctx.ellipse(gx, gy, rx, ry, 0, 0, 6.3); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(190,255,215,' + .5 * pul + ')'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(gx - rx * .6, gy); ctx.lineTo(gx + rx * .6, gy); ctx.moveTo(gx, gy - ry * .6); ctx.lineTo(gx, gy + ry * .6); ctx.stroke();
      ctx.restore();
    } else if (o.st === 'rise' || o.st === 'idle') {   // 제한 시간 고리: 줄어들며 초록 → 노랑 → 빨강
      const left = Math.max(0, 1 - o.age / S.life), warn = left < .3;
      const col = left > .55 ? '106,255,154' : left > .3 ? '255,215,90' : '255,70,60';
      const pulse = warn ? .55 + .45 * Math.sin(T * 18) : 1;
      ctx.save();
      if (!lowSpec) { const gr = ctx.createRadialGradient(gx, gy, 2, gx, gy, rx * 1.2); gr.addColorStop(0, 'rgba(' + col + ',.28)'); gr.addColorStop(1, 'rgba(' + col + ',0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(gx, gy, rx * 1.3, ry * 1.3, 0, 0, 6.3); ctx.fill(); }
      ctx.strokeStyle = 'rgba(' + col + ',.25)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(gx, gy, rx, ry, 0, 0, 6.3); ctx.stroke();
      ctx.strokeStyle = 'rgba(' + col + ',' + pulse + ')'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.ellipse(gx, gy, rx, ry, 0, -Math.PI / 2, -Math.PI / 2 + 6.2832 * left); ctx.stroke();
      ctx.restore();
    }
  }
}

/* 손아귀 바닥 장식: 균열 · 회전 문양 · 보라 불길 · 떠오르는 원혼 */
function necroGripDeco(x, y, R, fade, T){
  const g = necroGrip;
  ctx.save(); ctx.translate(x, y); ctx.globalAlpha = fade; ctx.lineJoin = 'round';
  for (let i = 0; i < 11; i++) {   // 갈라진 땅 (틈에서 보라빛)
    const a = i * .5712 + .2;
    ctx.beginPath(); ctx.moveTo(0, 0);
    for (let j = 1; j <= 5; j++) { const r = R * j / 5 * (1 + (i % 3) * .07), q = a + Math.sin(i * 7 + j * 4) * .16; ctx.lineTo(Math.cos(q) * r, Math.sin(q) * r); }
    ctx.strokeStyle = '#050008'; ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = 'rgba(190,100,255,' + (.45 + .35 * Math.sin(T * 6 + i)) + ')'; ctx.lineWidth = 1.3; ctx.stroke();
  }
  ctx.globalCompositeOperation = 'lighter';
  for (const [r, dash, sp, col] of [[1.08, [5, 13], 50, '190,110,255'], [.8, [28, 10], -80, '255,80,200'], [.45, [9, 7], 100, '120,255,170']]) {
    ctx.setLineDash(dash); ctx.lineDashOffset = T * sp; ctx.strokeStyle = 'rgba(' + col + ',.75)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, R * r, 0, 6.3); ctx.stroke();
  }
  ctx.setLineDash([]);
  for (let i = 0, n = lowSpec ? 8 : 28; i < n; i++) {   // 테두리 불길
    const a = i / n * 6.2832, fx = Math.cos(a) * R, fy = Math.sin(a) * R, h = 14 + 16 * Math.abs(Math.sin(T * 7 + i * 2.1));
    ctx.fillStyle = 'rgba(140,60,255,.45)'; ctx.beginPath(); ctx.moveTo(fx - 6, fy); ctx.quadraticCurveTo(fx - 4, fy - h * .6, fx + Math.sin(T * 9 + i) * 5, fy - h); ctx.quadraticCurveTo(fx + 6, fy - h * .5, fx + 6, fy); ctx.fill();
  }
  for (let i = 0, n = lowSpec ? 3 : 9; i < n; i++) {   // 원혼
    const p = (T * .7 + i * .31) % 1, a = i * 2.4, wx = Math.cos(a) * R * .7 + Math.sin(T * 3 + i) * 9, wy = Math.sin(a) * R * .7 - p * 80, al = Math.sin(p * Math.PI);
    ctx.fillStyle = 'rgba(160,255,200,' + .55 * al + ')'; ctx.beginPath(); ctx.arc(wx, wy, 6, 0, 6.3); ctx.fill();
    ctx.beginPath(); ctx.moveTo(wx - 5, wy + 2); ctx.lineTo(wx + Math.sin(T * 8 + i) * 4, wy + 22); ctx.lineTo(wx + 5, wy + 2); ctx.fill();
    ctx.fillStyle = 'rgba(10,0,20,' + al + ')'; ctx.fillRect(wx - 3.5, wy - 2, 2.5, 3); ctx.fillRect(wx + 1, wy - 2, 2.5, 3);
  }
  if (g.st === 'snap') {   // 움켜쥐는 순간의 충격파
    const q = Math.min(1, g.t / NECROMANCER.grip.snap);
    ctx.strokeStyle = 'rgba(235,210,255,' + (1 - q) + ')'; ctx.lineWidth = 9 * (1 - q) + 1; ctx.beginPath(); ctx.arc(0, 0, R * (.3 + q), 0, 6.3); ctx.stroke();
  }
  ctx.restore();
}

/* 속박 중: 플레이어를 휘감는 원혼의 사슬 */
function necroGripBind(x, y){
  if (player.rootT <= 0 || !necroGrip.hit) return;
  const T = performance.now() / 1000;
  ctx.save(); ctx.translate(x, y); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) {
    ctx.setLineDash([10, 4]); ctx.lineDashOffset = -T * 70 * (i % 2 ? -1 : 1);
    ctx.strokeStyle = i === 1 ? 'rgba(130,255,180,.8)' : 'rgba(190,120,255,.9)'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.ellipse(0, -8 - i * 11, 22 - i * 2, 7, Math.sin(T * 3 + i) * .3, 0, 6.3); ctx.stroke();
  }
  ctx.restore();
}

/* 네크로맨서의 빛나는 눈 — 밤 어둠 위에 그림 (왼눈 초록 · 오른눈 빨강) */
function drawNecroEyes(cx, cy){
  const m = necromancer;
  if (!monsters.includes(m) || m.dead || mapNow() !== m.map || !m.eyeW) return;
  const T = performance.now() / 1000, a = necroPose() * (.85 + .15 * Math.sin(T * 7)), k = m.r / 46;
  if (a <= .02) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  m.eyeW.forEach(([wx, wy], i) => {
    const x = wx - cx, y = wy - cy, c = i ? '255,45,45' : '60,255,140';
    const gr = ctx.createRadialGradient(x, y, 0, x, y, 9 * k);   // 눈동자만 은은하게
    gr.addColorStop(0, 'rgba(' + c + ',' + .7 * a + ')'); gr.addColorStop(1, 'rgba(' + c + ',0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, 9 * k, 0, 6.3); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,' + .6 * a + ')'; ctx.beginPath(); ctx.arc(x, y, 1.3 * k, 0, 6.3); ctx.fill();
  });
  ctx.restore();
}

/* 앞 층(플레이어 뒤에 그려서 위에 덮임): 가까운 쪽 손 + 속박 남은 시간 바 */
function drawNecroGripFront(cx, cy){
  const g = necroGrip, G = NECROMANCER.grip; if (!g.st) return;
  const sx = g.x - cx, sy = g.y - cy + NECRO_PFOOT;
  necroGripHands(sx, sy, true);
  necroGripBind(sx, sy);
  if (player.rootT > 0) {   // 플레이어 발 아래: 속박이 풀리기까지 남은 시간
    const w = 44, x = player.x - cx - w / 2, y = player.y - cy + PLAYER_R * 2.1, k = player.rootT / G.rootTime;
    ctx.save();
    ctx.fillStyle = 'rgba(10,4,20,.85)'; ctx.fillRect(x - 2, y - 2, w + 4, 9);
    ctx.fillStyle = '#b58cff'; ctx.fillRect(x, y, w * k, 5);
    ctx.strokeStyle = 'rgba(214,190,255,.9)'; ctx.lineWidth = 1; ctx.strokeRect(x - 1.5, y - 1.5, w + 3, 8);
    ctx.restore();
  }
}

/* 깨어난 망자 한 마리 (정지) — 묻혀 있던 몬스터의 모습 그대로, 땅에서 올라옴 · 초록 기운 · 흡수될 때는 위로 흩어짐 */
function drawNecroSoul(o, cx, cy){
  const S = NECROMANCER.soul, R = o.r, sx = o.x - cx, sy = o.y - cy, now = performance.now(), T = now / 1000;
  const rise = o.st === 'rise' ? necroEase(o.age / S.rise) : 1;
  // 흡수당하거나 처치되면 몸이 땅속으로 가라앉음 (몸 그림이 투명도를 자주 되돌려서 페이드 대신 가라앉힘)
  const sink = o.st === 'drain' ? necroEase(o.age / (S.drain * .7)) : o.st === 'dying' ? necroEase(o.age / .45) : 0;
  const hit = now - o.hitAt < 140 ? (Math.random() - .5) * 4 : 0;   // 맞은 순간 부들부들
  ctx.save();
  ctx.beginPath(); ctx.rect(sx - R * 4, sy - R * 8, R * 8, R * 8 + R * .95); ctx.clip();   // 발 밑 선 아래는 땅 속
  if (!lowSpec && o.st !== 'dying') {
    const gr = ctx.createRadialGradient(sx, sy, 2, sx, sy, R * 2.4); gr.addColorStop(0, 'rgba(120,255,170,' + .3 * (1 - sink) + ')'); gr.addColorStop(1, 'rgba(120,255,170,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(sx, sy, R * 2.4, 0, 6.3); ctx.fill();
  }
  drawMonsterBase({ x: o.x + hit, y: o.y + (1 - rise + sink) * R * 2.6, r: R, t: o.t, wob: o.wob, hp: o.hp, maxHp: o.maxHp, king: false }, cx, cy);
  ctx.restore();
  if (o.st === 'idle' && o.age > S.life - 1.2) {   // 마지막 1.2초: 머리 위 경고
    ctx.save(); ctx.font = '800 16px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(20,0,0,.85)';
    const wy = sy - R * 2.6 - 6 + Math.sin(T * 14) * 2; ctx.strokeText('!', sx, wy); ctx.fillStyle = '#ff5a4a'; ctx.fillText('!', sx, wy);
    ctx.restore();
  }
}

/* 영혼 흡수: 망자에게서 빠져나온 초록 영혼이 곡선을 그리며 네크로맨서에게 날아감 (몬스터 위에 그림) */
function drawNecroSoulWisps(cx, cy){
  if (mapNow() !== necromancer.map) return;
  const S = NECROMANCER.soul, m = necromancer, ex = m.x, ey = m.y - m.r * NECRO_FOOT;
  for (const o of necroSouls) {
    if (o.st !== 'drain') continue;
    const pos = k => {   // 시작 → 끝 곡선 (가운데가 위로 휨)
      const e = necroEase(k), x0 = o.x, y0 = o.y - o.r * .5, mx = (x0 + ex) / 2, my = Math.min(y0, ey) - 90;
      return [(1 - e) * (1 - e) * x0 + 2 * (1 - e) * e * mx + e * e * ex, (1 - e) * (1 - e) * y0 + 2 * (1 - e) * e * my + e * e * ey];
    };
    const k = Math.min(1, o.age / S.drain);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = lowSpec ? 3 : 9; i >= 0; i--) {   // 꼬리
      const kk = Math.max(0, k - i * .028), [wx, wy] = pos(kk), f = 1 - i / (lowSpec ? 3 : 9);
      ctx.fillStyle = 'rgba(110,255,160,' + .45 * f + ')'; ctx.beginPath(); ctx.arc(wx - cx, wy - cy, 3 + 7 * f, 0, 6.3); ctx.fill();
    }
    const [hx, hy] = pos(k);
    ctx.fillStyle = 'rgba(230,255,240,.95)'; ctx.beginPath(); ctx.arc(hx - cx, hy - cy, 5, 0, 6.3); ctx.fill();
    ctx.restore();
  }
}


