/* ==============================================================
   render-necro-ult.js — 네크로맨서 필살기 영혼 대폭발 그리기
   (render-necro.js 를 쪼갠 파일 · render-necro-fx.js 다음에 로드)
   ============================================================== */
"use strict";

/* ==============================================================
   필살기 '영혼 대폭발' — 상태는 necro.js (necroAtk.phase 'ult…' · necroBlast)
   ============================================================== */
/* 영혼 구체가 맺히는 곳 (오른손, 월드 좌표). 본체 그림의 떠오름(bob)을 따라감 */
function necroHandPos(){
  const m = necromancer, H = NECROMANCER.ult.hand, s = NECRO_FIT.s, k = m.r / 46;
  const bob = Math.sin(performance.now() / 1000 / 4 * Math.PI * 2) * 9 * s * (lowSpec ? 1 : .6);   // 심장은 몸보다 조금 덜 떠오름
  const u = necroRaise(), ax = H.x + (500 - H.x) * u, ay = H.y + (45 - H.y) * u;
  return { x: m.x + (ax - NECRO_FIT.x) * s * k, y: m.y - m.r * NECRO_FOOT + (NECRO_FIT.floor - (NECRO_FIT.y - ay) * s + bob) * k };
}

/* 무덤 한 곳 → 손: 나선(극좌표로 반지름은 줄고 각도는 감김). u = 0(무덤) ~ 1(손) */
function necroSpiral(a0, r0, hx, hy, u){
  const r = r0 * (1 - u), a = a0 + NECROMANCER.ult.swirl * u * u;
  return [hx + Math.cos(a) * r, hy + Math.sin(a) * r];
}

/* ---- 영혼 대폭발 추가 연출 ---- */
function necroUltSkull(x, y, r, al){
  ctx.save(); ctx.translate(x, y); ctx.globalAlpha = al;
  ctx.fillStyle = '#ffd9cf'; ctx.beginPath(); ctx.arc(0, -r * .15, r, 0, 6.3); ctx.fill(); ctx.fillRect(-r * .55, r * .4, r * 1.1, r * .6);
  ctx.fillStyle = '#2a0006'; ctx.beginPath(); ctx.arc(-r * .4, 0, r * .28, 0, 6.3); ctx.arc(r * .4, 0, r * .28, 0, 6.3); ctx.fill();
  ctx.fillRect(-r * .28, r * .62, r * .1, r * .38); ctx.fillRect(r * .18, r * .62, r * .1, r * .38);
  ctx.restore();
}
function necroUltBolt(x0, y0, x1, y1, seed, w){
  const pts = [[x0, y0]];
  for (let i = 1; i < 9; i++) { const f = i / 9, j = Math.sin(seed * 12.9 + i * 78.2) * 22; pts.push([x0 + (x1 - x0) * f + j, y0 + (y1 - y0) * f - j * .7]); }
  pts.push([x1, y1]);
  for (const [lw, c] of [[w * 3.5, 'rgba(255,20,40,.3)'], [w * 1.4, 'rgba(255,90,80,.85)'], [w * .5, '#fff']]) {
    ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); pts.forEach(p => ctx.lineTo(p[0], p[1])); ctx.stroke();
  }
}
/* 모으기: 핏빛 마법진 · 하늘 기둥 · 빨려드는 불티 · 번개 · 공전하는 해골 */
function necroUltChargeFx(hx, hy, k, T){
  const m = necromancer, fx = m.x - camX, fy = m.y - camY, R = 90 + 170 * necroEase(k);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const pw = 20 + 70 * k, pg = ctx.createLinearGradient(hx - pw, 0, hx + pw, 0);   // 하늘로 솟는 기둥
  pg.addColorStop(0, 'rgba(255,0,30,0)'); pg.addColorStop(.5, 'rgba(255,60,50,' + (.2 + .3 * k) + ')'); pg.addColorStop(1, 'rgba(255,0,30,0)');
  ctx.fillStyle = pg; ctx.fillRect(hx - pw, hy - 700, pw * 2, 700);
  ctx.save(); ctx.translate(fx, fy); ctx.scale(1, .45);   // 바닥 마법진
  ctx.strokeStyle = 'rgba(255,40,50,' + (.45 + .5 * k) + ')'; ctx.lineWidth = 4;
  for (const r of [1, .88, .5]) { ctx.beginPath(); ctx.arc(0, 0, R * r, 0, 6.3); ctx.stroke(); }
  ctx.rotate(T * (.4 + k));
  ctx.beginPath(); for (let i = 0; i <= 7; i++) { const a = i * 3 * 6.2832 / 7; ctx.lineTo(Math.cos(a) * R * .88, Math.sin(a) * R * .88); } ctx.stroke();
  ctx.rotate(-T * 2 * (.4 + k)); ctx.setLineDash([4, 12]); ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(0, 0, R * .94, 0, 6.3); ctx.stroke(); ctx.setLineDash([]);
  ctx.restore();
  for (let i = 0, n = lowSpec ? 20 : 80; i < n; i++) {   // 빨려드는 불티
    const p = (T * (.5 + k) + i * .618) % 1, a = i * 2.39996 + p * 2, r = (1 - p) * (130 + (i % 9) * 30);
    ctx.strokeStyle = 'rgba(255,' + (70 + i % 4 * 45) + ',60,' + p * (.4 + .6 * k) + ')'; ctx.lineWidth = 1 + i % 3;
    ctx.beginPath(); ctx.moveTo(hx + Math.cos(a) * r, hy + Math.sin(a) * r); ctx.lineTo(hx + Math.cos(a - .12) * (r + 16), hy + Math.sin(a - .12) * (r + 16)); ctx.stroke();
  }
  const step = Math.floor(T * 14);
  for (let i = 0, n = lowSpec ? 2 : 3 + Math.floor(4 * k); i < n; i++) {   // 구체에서 튀는 번개
    const a = i * 2.4 + step * 1.7, r = 70 + 150 * k;
    necroUltBolt(hx, hy, hx + Math.cos(a) * r, hy + Math.sin(a) * r * .8, step + i, 1.5 + k);
  }
  ctx.globalCompositeOperation = 'source-over';
  for (let i = 0, n = lowSpec ? 4 : 8; i < n; i++) {   // 공전하는 해골
    const a = T * (1.2 + 2.5 * k) + i / n * 6.2832, r = 75 + 65 * k;
    necroUltSkull(hx + Math.cos(a) * r, hy + Math.sin(a) * r * .45, 8 + 3 * Math.sin(a), .5 + .4 * k);
  }
  ctx.restore();
}
/* 폭발: 방사 광선 · 다중 충격파 · 낙뢰 · 흩날리는 해골 · 거대한 해골 환영 */
function necroUltBlastFx(hx, hy, t, k){
  const fade = Math.max(0, 1 - k), e = 1 - Math.pow(1 - Math.min(1, k), 3);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let i = 0, n = lowSpec ? 10 : 24; i < n; i++) {   // 방사 광선
    const a = i / n * 6.2832 + t * .5, wd = .03 + (i % 3) * .025, r = 1500 * e;
    ctx.fillStyle = 'rgba(255,' + (i % 2 ? 60 : 170) + ',80,' + .35 * fade + ')';
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.arc(hx, hy, r, a - wd, a + wd); ctx.fill();
  }
  for (let i = 0; i < 5; i++) {   // 시차를 둔 충격파 고리
    const q = (t - i * .16) / .9; if (q <= 0 || q >= 1) continue;
    ctx.strokeStyle = 'rgba(' + (i % 2 ? '190,90,255,' : '255,200,160,') + (1 - q) + ')'; ctx.lineWidth = 30 * (1 - q) + 3;
    ctx.beginPath(); ctx.ellipse(hx, hy, 60 + 900 * q, (60 + 900 * q) * .7, 0, 0, 6.3); ctx.stroke();
  }
  const step = Math.floor(t * 16);
  if (t < 1.2) for (let i = 0, n = lowSpec ? 3 : 9; i < n; i++) {   // 낙뢰
    const x = hx + Math.sin(i * 91.7 + step * 5.3) * 560, y = hy + Math.cos(i * 47.3 + step * 3.1) * 330;
    necroUltBolt(x + 60, y - 520, x, y, step + i * 7, 2.5 * fade);
    ctx.fillStyle = 'rgba(255,90,60,' + .5 * fade + ')'; ctx.beginPath(); ctx.ellipse(x, y, 34, 12, 0, 0, 6.3); ctx.fill();
  }
  for (let i = 0, n = lowSpec ? 30 : 130; i < n; i++) {   // 파편
    const a = i * 2.39996, r = e * (150 + (i * 53 % 600)), x = hx + Math.cos(a) * r, y = hy + Math.sin(a) * r * .75 + t * t * 50;
    ctx.fillStyle = i % 4 ? 'rgba(255,' + (80 + i % 5 * 35) + ',50,' + fade + ')' : 'rgba(210,150,255,' + fade + ')';
    ctx.beginPath(); ctx.arc(x, y, 2 + i % 5, 0, 6.3); ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
  for (let i = 0, n = lowSpec ? 6 : 16; i < n; i++) {   // 튕겨 나가는 원혼 해골
    const a = i / n * 6.2832 + .2, r = e * (260 + i % 4 * 90);
    for (let j = 3; j >= 0; j--) necroUltSkull(hx + Math.cos(a) * (r - j * 26), hy + Math.sin(a) * (r - j * 26) * .75, 13 - j * 2, fade * (1 - j * .26));
  }
  if (t < 1.3) necroUltSkull(hx, hy - 90 - 60 * e, 60 + 90 * e, .6 * Math.sin(Math.PI * t / 1.3));   // 거대한 해골 환영
  ctx.restore();
}

/* 영혼줄기 + 커지는 빨간 영혼 + 대폭발 (월드 좌표 · 몬스터 위에 그림) */
function drawNecroUlt(cx, cy){
  const cm = mapNow(); if (cm !== necromancer.map) return;
  const U = NECROMANCER.ult, T = performance.now() / 1000, A = necroState();
  if (A && A.phase === 'ultCharge') {
    const k = Math.min(1, A.t / U.charge), h = necroHandPos(), hx = h.x - cx, hy = h.y - cy;
    const grow = necroEase(A.t / 1.4);   // 줄기가 무덤에서 손까지 뻗어 나가는 정도
    const N = lowSpec ? 8 : 18;
    ctx.save(); ctx.lineCap = 'round';
    // 모든 무덤이 붉게 빛나고, 줄기는 그중 U.streams 개에서 고르게 뻗음 (전부 뻗으면 화면이 하얗게 뭉개짐)
    const mine = graves.filter(g => g.map === cm), every = Math.max(1, Math.round(mine.length / (lowSpec ? U.streams / 2 : U.streams)));
    for (let gi = 0; gi < mine.length; gi++) {
      const g = mine[gi], gx = g.x - cx, gy = g.y - cy;
      if (gx > -30 && gx < vw + 30 && gy > -30 && gy < vh + 30) {   // 무덤에서 새어 나오는 붉은 빛
        ctx.fillStyle = 'rgba(255,30,30,' + (.3 + .14 * Math.sin(T * 8 + g.x)) * grow + ')';
        ctx.beginPath(); ctx.ellipse(gx, gy, g.r * .9, g.r * .4, 0, 0, 6.3); ctx.fill();
      }
      if (gi % every) continue;
      const dx = g.x - h.x, dy = g.y - h.y, r0 = Math.hypot(dx, dy), a0 = Math.atan2(dy, dx);
      // 줄기 전체(옅게) + 손 쪽으로 흘러가는 밝은 마디 두 개
      const pts = [];
      for (let i = 0; i <= N; i++) pts.push(necroSpiral(a0, r0, hx, hy, grow * i / N));
      const seen = (p, q) => Math.max(p[0], q[0]) > -20 && Math.min(p[0], q[0]) < vw + 20 && Math.max(p[1], q[1]) > -20 && Math.min(p[1], q[1]) < vh + 20;
      ctx.strokeStyle = 'rgba(190,0,20,' + (.28 + .27 * k) + ')'; ctx.lineWidth = 3 + 3 * k; ctx.beginPath();
      for (let i = 0; i < N; i++) if (seen(pts[i], pts[i + 1])) { ctx.moveTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[i + 1][0], pts[i + 1][1]); }
      ctx.stroke();
      for (let j = 0; j < 2; j++) {
        const head = (T * (.45 + .5 * k) + j * .5 + (g.x * .0137 + g.y * .0071)) % 1;
        if (head > grow) continue;
        let prev = necroSpiral(a0, r0, hx, hy, head);
        for (let i = 1; i <= 5; i++) {   // 머리 → 꼬리
          const p = necroSpiral(a0, r0, hx, hy, Math.max(0, head - i * .022));
          if (seen(prev, p)) {
            ctx.strokeStyle = 'rgba(255,' + (80 - i * 14) + ',' + (60 - i * 10) + ',' + (.95 - i * .16) + ')'; ctx.lineWidth = 6.5 - i;
            ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(p[0], p[1]); ctx.stroke();
          }
          prev = p;
        }
      }
    }
    necroUltChargeFx(hx, hy, k, T);
    // 영혼 구체: 점점 커지고, 끝으로 갈수록 빠르게 맥동
    const R = (U.orbMin + (U.orbMax - U.orbMin) * Math.pow(k, 1.5)) * (1 + .07 * Math.sin(A.t * (6 + 22 * k)));
    const oy = hy - R * .9;
    ctx.globalAlpha = .85;
    const gr = ctx.createRadialGradient(hx, oy, 0, hx, oy, R * 1.6);
    gr.addColorStop(0, 'rgba(255,225,200,1)'); gr.addColorStop(.16, 'rgba(255,60,40,1)'); gr.addColorStop(.45, 'rgba(190,0,15,.95)');
    gr.addColorStop(.62, 'rgba(60,0,8,.8)'); gr.addColorStop(.68, 'rgba(230,20,30,.55)'); gr.addColorStop(1, 'rgba(160,0,0,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(hx, oy, R * 1.6, 0, 6.3); ctx.fill();
    ctx.strokeStyle = 'rgba(255,90,60,.75)'; ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) {   // 구체를 감고 도는 고리
      ctx.beginPath(); ctx.ellipse(hx, oy, R * 1.15, R * .38, T * (1.6 + i * .5) + i * 2.1, 0, 4.6); ctx.stroke();
    }
    ctx.restore();
  }
  const b = necroBlast;
  if (b && b.map === cm) {   // 대폭발: 섬광 + 맵 전체로 퍼지는 충격파
    const k = b.t / U.blast, e = 1 - Math.pow(1 - Math.min(1, b.t / (U.blast * .75)), 2);
    const h = necroHandPos(), hx = h.x - cx, hy = h.y - cy, far = Math.hypot(MAP_W, MAP_H) * e;
    const R = U.orbMax + far;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const gr = ctx.createRadialGradient(hx, hy, 0, hx, hy, R);
    gr.addColorStop(0, 'rgba(255,230,210,' + (1 - k) + ')'); gr.addColorStop(.6, 'rgba(230,30,20,' + .8 * (1 - k) + ')'); gr.addColorStop(1, 'rgba(120,0,0,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(hx, hy, R, 0, 6.3); ctx.fill();
    ctx.strokeStyle = 'rgba(255,150,110,' + (1 - k) + ')'; ctx.lineWidth = 26 * (1 - k) + 4;
    ctx.beginPath(); ctx.arc(hx, hy, R * .8, 0, 6.3); ctx.stroke();
    ctx.restore();
    necroUltBlastFx(hx, hy, b.t, k);
  }
}

/* 안전구역 (바닥 쪽 · 월드 좌표): 초록 원 — 폭발이 가까워질수록 밝게 깜빡임 */
function drawNecroSafeZone(cx, cy){
  const S = necroSafe; if (!S || S.map !== mapNow()) return;
  const A = necroState(), U = NECROMANCER.ult, T = performance.now() / 1000;
  const k = A && A.phase === 'ultCharge' ? Math.min(1, A.t / U.charge) : 1;
  const inside = Math.hypot(player.x - S.x, player.y - S.y) <= S.r;
  const x = S.x - cx, y = S.y - cy, r = S.r, pulse = .5 + .5 * Math.sin(T * (4 + 8 * k));
  ctx.save();
  const g = ctx.createRadialGradient(x, y, r * .15, x, y, r);
  g.addColorStop(0, 'rgba(120,255,180,' + (.16 + .1 * pulse) + ')'); g.addColorStop(.8, 'rgba(60,230,140,' + (.3 + .12 * pulse) + ')'); g.addColorStop(1, 'rgba(60,230,140,.5)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fill();
  ctx.strokeStyle = inside ? '#eafff2' : 'rgba(150,255,200,.95)'; ctx.lineWidth = 4 + 2 * pulse; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.stroke();
  ctx.setLineDash([16, 14]); ctx.lineDashOffset = -T * 40; ctx.strokeStyle = 'rgba(210,255,230,.8)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(x, y, r * .72, 0, 6.3); ctx.stroke(); ctx.setLineDash([]);
  ctx.font = '800 17px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,30,15,.9)';
  ctx.strokeText('안전구역', x, y + 6); ctx.fillStyle = '#eafff2'; ctx.fillText('안전구역', x, y + 6);
  ctx.restore();
}

/* 화면 좌표: 붉은 경고 테두리 · 남은 시간 바 · 네크로맨서 방향 화살표 · 폭발 섬광 */
function drawNecroUltHud(){
  if (mapNow() !== necromancer.map) return;
  const U = NECROMANCER.ult, A = necroState(), T = performance.now() / 1000;
  if (A && (A.phase === 'ultMove' || A.phase === 'ultCharge')) {
    const k = A.phase === 'ultCharge' ? Math.min(1, A.t / U.charge) : 0, left = U.charge * (1 - k) + (A.phase === 'ultMove' ? U.move - A.t : 0);
    ctx.save();
    const a = (.18 + .3 * k) * (.75 + .25 * Math.sin(T * (5 + 12 * k)));
    const gr = ctx.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * .3, vw / 2, vh / 2, Math.hypot(vw, vh) / 2);
    gr.addColorStop(0, 'rgba(150,0,0,0)'); gr.addColorStop(1, 'rgba(190,0,10,' + a + ')');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, vw, vh);
    // 남은 시간 바 (상단 보스 체력바 아래)
    const w = Math.min(360, vw - 40), x = (vw - w) / 2, y = bossHudLayout().bottom + 30;
    ctx.fillStyle = 'rgba(14,4,6,.85)'; ctx.fillRect(x - 3, y - 3, w + 6, 16);
    ctx.fillStyle = '#e0242c'; ctx.fillRect(x, y, w * k, 10);
    ctx.strokeStyle = 'rgba(255,150,130,.9)'; ctx.lineWidth = 1.2; ctx.strokeRect(x - 2.5, y - 2.5, w + 5, 15);
    ctx.font = '800 15px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(20,0,0,.9)';
    const txt = '☠ 영혼 대폭발  ' + Math.max(0, left).toFixed(1) + '초';
    ctx.strokeText(txt, vw / 2, y - 10); ctx.fillStyle = '#ffd2c8'; ctx.fillText(txt, vw / 2, y - 10);
    if (!necroSafe) {
      const t3 = A.phase === 'ultCharge' ? '⚔ 네크로맨서를 때려 안전구역을 여세요!  ' + (A.hits || 0) + ' / ' + U.safe.hits : '… 영혼을 모으려 합니다 …';
      ctx.font = '800 14px Pretendard, sans-serif'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(30,0,0,.9)';
      ctx.strokeText(t3, vw / 2, y + 32); ctx.fillStyle = '#ffb4a8'; ctx.fillText(t3, vw / 2, y + 32);
    } else {
      const ins = Math.hypot(player.x - necroSafe.x, player.y - necroSafe.y) <= necroSafe.r, t2 = ins ? '✔ 안전구역 안 — 여기서 버티세요!' : '▶ 초록 안전구역 안으로 들어가세요!';
      ctx.font = '800 14px Pretendard, sans-serif'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,25,12,.9)';
      ctx.strokeText(t2, vw / 2, y + 32); ctx.fillStyle = ins ? '#9dffc4' : '#ffe27a'; ctx.fillText(t2, vw / 2, y + 32);
    }
    // 네크로맨서가 화면 밖이면 방향 화살표
    const sx = (necromancer.x - camX) * zoom, sy = (necromancer.y - 80 - camY) * zoom;
    if (sx < 0 || sx > vw || sy < 0 || sy > vh - uiH) {
      const cxs = vw / 2, cys = (vh - uiH) / 2, ang = Math.atan2(sy - cys, sx - cxs);
      const d = Math.min((vw / 2 - 36) / Math.abs(Math.cos(ang) || 1e-6), (cys - 36) / Math.abs(Math.sin(ang) || 1e-6));
      ctx.translate(cxs + Math.cos(ang) * d, cys + Math.sin(ang) * d); ctx.rotate(ang);
      ctx.fillStyle = '#ff3b30'; ctx.strokeStyle = '#2a0004'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(-12, -15); ctx.lineTo(-5, 0); ctx.lineTo(-12, 15); ctx.closePath(); ctx.stroke(); ctx.fill();
    }
    ctx.restore();
  }
  if (A && A.phase === 'groggy') {   // 그로기 남은 시간 바
    const G = U.groggy, k = Math.max(0, 1 - A.t / G.time), w = Math.min(360, vw - 40), x = (vw - w) / 2, y = bossHudLayout().bottom + 30;
    ctx.save();
    ctx.fillStyle = 'rgba(14,10,4,.85)'; ctx.fillRect(x - 3, y - 3, w + 6, 16);
    ctx.fillStyle = '#ffc94a'; ctx.fillRect(x, y, w * k, 10);
    ctx.strokeStyle = 'rgba(255,225,150,.9)'; ctx.lineWidth = 1.2; ctx.strokeRect(x - 2.5, y - 2.5, w + 5, 15);
    ctx.font = '800 15px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(30,18,0,.9)';
    const txt = '★ 그로기 — 지금 공격하세요!  ' + (G.time * k).toFixed(1) + '초';
    ctx.strokeText(txt, vw / 2, y - 10); ctx.fillStyle = '#fff0b8'; ctx.fillText(txt, vw / 2, y - 10);
    ctx.restore();
  }
  const b = necroBlast;
  if (b && b.map === mapNow() && b.t < .5) {
    const red = b.t > .1 && b.t < .18;   // 흰 섬광 사이에 붉은 섬광 한 번
    ctx.save(); ctx.fillStyle = 'rgba(' + (red ? '150,0,20,' : '255,225,215,') + .9 * (1 - b.t / .5) + ')'; ctx.fillRect(0, 0, vw, vh); ctx.restore();
  }
}
