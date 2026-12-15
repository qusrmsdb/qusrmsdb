/* ==============================================================
   render-fx.js — 이펙트 — 타격 버스트 · 스파크 · 떠오르는 숫자(데미지 등)
   (render.js에서 분리됨. 게임 규칙 없이 "모양"만 담당)
   ============================================================== */
"use strict";

/* ---------- 기사 기본공격 이펙트 (combat.js slashEffect 가 slashFx 에 넣음) ----------
   'arc'  : 플레이어 주변을 훑는 초승달 모양 베기 궤적 (겹겹의 빛 + 머리 끝 섬광, 마무리 일격은 충격 고리 추가)
   'hit'  : 맞은 자리의 대각선 베인 자국 + 십자 번쩍임 + 충격 고리 (마무리 일격은 방사형 빛줄기 추가)
   밝은 빛이 겹치도록 'lighter' 합성으로 그린다. 모양을 바꾸려면 이 아래 두 함수만 보면 된다. */
const fxMix = (hex, hot) => {                                   // 무기 색을 따뜻한 주황과 섞어 항상 '불꽃 같은 베기'로 보이게 함
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''), n = m ? parseInt(m[1], 16) : 0xff7a5a, w = .6;
  const r = Math.round((n >> 16 & 255) * w + 255 * (1 - w)), g = Math.round((n >> 8 & 255) * w + 122 * (1 - w)), b = Math.round((n & 255) * w + 74 * (1 - w));
  return r + ',' + g + ',' + b;
};
const fxOut = (x) => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);

function drawSlashArc(f, p, cx, cy){
  const rgb = fxMix(f.col), x0 = player.x - cx, y0 = player.y - cy;
  const e = fxOut(p / .5), te = Math.pow(Math.max(0, (p - .1) / .9), 1.7);                       // 머리(e)가 먼저 훑고 꼬리(te)가 뒤따른다
  const SW = 1.35, aH = f.dir + f.side * (-SW + 2 * SW * e), aT = f.dir + f.side * (-SW + 2 * SW * Math.min(e, te));
  if (Math.abs(aH - aT) < .02) return;
  const fade = Math.pow(1 - p, .6), N = 28, th = f.fin ? 24 : 17;
  ctx.save(); ctx.translate(x0, y0);
  for (const [k, al, R] of [[1.9, .22, f.R], [1, 1, f.R], [.5, .55, f.R * .88]]) {                   // 바깥 번짐 · 본 궤적 · 안쪽 얇은 잔상
    const T = th * k, o = [], inn = [];
    for (let i = 0; i <= N; i++) {
      const s = i / N, a = aT + (aH - aT) * s, w = T * Math.pow(s, .7) * (1 - Math.pow(s, 8));
      o.push([Math.cos(a) * (R + w * .45), Math.sin(a) * (R + w * .45)]); inn.push([Math.cos(a) * (R - w * .55), Math.sin(a) * (R - w * .55)]);
    }
    ctx.beginPath(); ctx.moveTo(o[0][0], o[0][1]); for (const q of o) ctx.lineTo(q[0], q[1]); for (let i = inn.length - 1; i >= 0; i--) ctx.lineTo(inn[i][0], inn[i][1]); ctx.closePath();
    const g = ctx.createRadialGradient(0, 0, R - T, 0, 0, R + T * .5);
    g.addColorStop(0, 'rgba(' + rgb + ',0)'); g.addColorStop(.3, 'rgba(' + rgb + ',' + (.75 * al * fade) + ')');
    g.addColorStop(.7, 'rgba(255,238,205,' + (.95 * al * fade) + ')'); g.addColorStop(1, 'rgba(255,255,255,' + (.2 * al * fade) + ')');
    ctx.fillStyle = g; ctx.fill();
  }
  // 바깥 모서리의 흰 칼날빛
  ctx.beginPath(); ctx.arc(0, 0, f.R + th * .42, Math.min(aT, aH), Math.max(aT, aH));
  ctx.strokeStyle = 'rgba(255,255,255,' + (.7 * fade) + ')'; ctx.lineWidth = 1.5; ctx.stroke();
  // 머리 끝 섬광 + 꼬리 쪽으로 흩날리는 빛 알갱이
  const hx = Math.cos(aH) * f.R, hy = Math.sin(aH) * f.R, hr = (f.fin ? 20 : 14) * (1 - p * .5);
  const hg = ctx.createRadialGradient(hx, hy, 0, hx, hy, hr);
  hg.addColorStop(0, 'rgba(255,255,255,' + fade + ')'); hg.addColorStop(.4, 'rgba(255,215,160,' + (.6 * fade) + ')'); hg.addColorStop(1, 'rgba(' + rgb + ',0)');
  ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(hx, hy, hr, 0, 6.3); ctx.fill();
  for (let i = 1; i <= 5; i++) {
    const a = aH - (aH - aT) * (i / 6) * (.85 + .15 * Math.sin(i * 7.3)), rr = f.R + Math.sin(i * 5.1) * th * .5;
    ctx.fillStyle = 'rgba(255,230,190,' + (.7 * fade * (1 - i / 6)) + ')'; ctx.beginPath(); ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr, 1.5 + (6 - i) * .22, 0, 6.3); ctx.fill();
  }
  if (f.fin) {                                                                                   // 마무리 일격: 퍼져 나가는 충격 고리 + 바닥 번쩍
    const q = fxOut(p * 1.2);
    ctx.strokeStyle = 'rgba(255,220,170,' + (.8 * (1 - p)) + ')'; ctx.lineWidth = 3 * (1 - p) + .8;
    ctx.beginPath(); ctx.ellipse(0, 4, 24 + q * 62, 10 + q * 26, 0, 0, 6.3); ctx.stroke();
    ctx.strokeStyle = 'rgba(' + rgb + ',' + (.55 * (1 - p)) + ')'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(0, 4, 16 + q * 44, 7 + q * 18, 0, 0, 6.3); ctx.stroke();
  }
  ctx.restore();
}

function drawSlashHit(f, p, cx, cy){
  const rgb = fxMix(f.col), x = f.x - cx, y = f.y - cy, S = f.size, fade = Math.pow(1 - p, 1.15);
  ctx.save(); ctx.translate(x, y);
  // 뾰족한 방추형 빛줄기 한 가닥 (가운데가 두껍고 양끝이 뾰족)
  const streak = (ang, L, W, a) => {
    const ca = Math.cos(ang), sa = Math.sin(ang);
    ctx.beginPath(); ctx.moveTo(-ca * L, -sa * L); ctx.quadraticCurveTo(-sa * W, ca * W, ca * L, sa * L); ctx.quadraticCurveTo(sa * W, -ca * W, -ca * L, -sa * L); ctx.closePath();
    ctx.fillStyle = 'rgba(' + rgb + ',' + (.5 * a) + ')'; ctx.fill();
    const L2 = L * .86, W2 = W * .45;
    ctx.beginPath(); ctx.moveTo(-ca * L2, -sa * L2); ctx.quadraticCurveTo(-sa * W2, ca * W2, ca * L2, sa * L2); ctx.quadraticCurveTo(sa * W2, -ca * W2, -ca * L2, -sa * L2); ctx.closePath();
    ctx.fillStyle = 'rgba(255,250,235,' + (.95 * a) + ')'; ctx.fill();
  };
  const grow = fxOut(p * 3.2), sd = f.dir + f.side * 1.0;
  streak(sd, 50 * S * (.35 + .65 * grow), 6.5 * S * (1 - p * .7), fade);                    // 대각선 베인 자국
  streak(sd + Math.PI / 2, 26 * S * (.35 + .65 * grow), 3.2 * S * (1 - p * .7), fade * .8);   // 가로지르는 짧은 빛 (십자)
  streak(f.dir, 34 * S * (.3 + .7 * grow), 2.4 * S * (1 - p), fade * .55);                     // 진행 방향으로 뻗는 빛
  // 중심 섬광 (맞은 순간만 확 밝게)
  if (p < .4) {
    const r = (16 + 14 * p / .4) * S, g = ctx.createRadialGradient(0, 0, 0, 0, 0, r), a = 1 - p / .4;
    g.addColorStop(0, 'rgba(255,255,255,' + a + ')'); g.addColorStop(.45, 'rgba(255,225,170,' + (.65 * a) + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.3); ctx.fill();
  }
  // 충격 고리
  const q = fxOut(p * 1.3);
  ctx.strokeStyle = 'rgba(255,235,205,' + (.85 * (1 - p)) + ')'; ctx.lineWidth = 3 * (1 - p) + .8;
  ctx.beginPath(); ctx.arc(0, 0, (8 + 36 * q) * S, 0, 6.3); ctx.stroke();
  if (f.fin) {                                                                                 // 마무리 일격: 사방으로 뻗는 빛줄기 + 둘째 고리
    ctx.lineCap = 'round';
    for (let i = 0; i < 10; i++) {
      const a = i * 0.6283 + f.dir, l0 = (10 + 22 * q) * S, l1 = l0 + (14 + 30 * (1 - p)) * S * (i % 2 ? .6 : 1);
      ctx.strokeStyle = 'rgba(' + (i % 2 ? rgb : '255,240,210') + ',' + (.8 * (1 - p)) + ')'; ctx.lineWidth = i % 2 ? 1.2 : 2;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * l0, Math.sin(a) * l0); ctx.lineTo(Math.cos(a) * l1, Math.sin(a) * l1); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(' + rgb + ',' + (.6 * (1 - p)) + ')'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, (4 + 54 * q) * S, 0, 6.3); ctx.stroke();
  }
  ctx.restore();
}

function drawSlashFx(cx, cy, dt){
  if (!slashFx.length) return;
  ctx.save(); ctx.globalAlpha = 1; ctx.shadowBlur = 0; ctx.setLineDash([]); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';   // 앞에 그린 것의 투명도·그림자가 남아 있어도 영향 없게 초기화
  for (let i = slashFx.length - 1; i >= 0; i--) {
    const f = slashFx[i]; f.t += dt;
    if (f.t >= f.life) { slashFx.splice(i, 1); continue; }
    if (f.t < 0) continue;                                       // 지연 시작(마무리 일격의 두 번째 베기)
    if (f.k === 'arc') drawSlashArc(f, f.t / f.life, cx, cy); else drawSlashHit(f, f.t / f.life, cx, cy);
  }
  ctx.restore();
}

/* ---------- 그리기: 이펙트 ---------- */
function drawEffects(cx, cy, dt){
  drawSlashFx(cx, cy, dt);
  for (let i = bursts.length - 1; i >= 0; i--) {
    const b = bursts[i];
    b.life -= dt;
    if (b.life <= 0) { bursts.splice(i, 1); continue; }
    const kk = 1 - b.life / b.max;
    const sx = b.x - cx, sy = b.y - cy;
    const rad = (10 + 34*kk) * b.size;
    ctx.globalAlpha = (1 - kk) * .95;
    if (lowSpec) ctx.fillStyle = 'rgba(225,242,255,.6)';   // 저사양: 그라데이션 대신 단색
    else {
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, rad);
      g.addColorStop(0, 'rgba(255,255,245,.95)');
      g.addColorStop(.35, 'rgba(190,230,255,.6)');
      g.addColorStop(1, 'rgba(150,210,255,0)');
      ctx.fillStyle = g;
    }
    ctx.beginPath(); ctx.arc(sx, sy, rad, 0, 6.3); ctx.fill();
    ctx.strokeStyle = 'rgba(235,250,255,' + ((1-kk)*.8) + ')';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(sx, sy, rad*0.82, 0, 6.3); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // 원거리 직업의 화살 / 마력탄 (발사 즉시 피해는 들어가 있고, 여기서는 날아가는 모습만 그림)
  for (let i = shots.length - 1; i >= 0; i--) {
    const sh = shots[i];
    sh.t += dt;
    if (sh.t >= sh.life) { shots.splice(i, 1); continue; }
    const p = sh.t / sh.life, ang = Math.atan2(sh.y1 - sh.y0, sh.x1 - sh.x0);
    const x = sh.x0 + (sh.x1 - sh.x0) * p - cx, y = sh.y0 + (sh.y1 - sh.y0) * p - cy;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    ctx.save(); ctx.lineCap = 'round';
    if (sh.cls === 'mage') {
      ctx.strokeStyle = 'rgba(170,140,255,.55)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(x - ca * 22, y - sa * 22); ctx.lineTo(x, y); ctx.stroke();
      const g = ctx.createRadialGradient(x, y, 0, x, y, 11);
      g.addColorStop(0, '#ffffff'); g.addColorStop(.4, '#c9b4ff'); g.addColorStop(1, 'rgba(122,86,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 11, 0, 6.3); ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(190,240,150,.4)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x - ca * 30, y - sa * 30); ctx.lineTo(x, y); ctx.stroke();
      ctx.strokeStyle = '#c9a66a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x - ca * 16, y - sa * 16); ctx.lineTo(x, y); ctx.stroke();
      ctx.fillStyle = '#e8ece0';
      ctx.beginPath(); ctx.moveTo(x + ca * 5, y + sa * 5); ctx.lineTo(x - sa * 2.6, y + ca * 2.6); ctx.lineTo(x + sa * 2.6, y - ca * 2.6); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#e8ddc4'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(x - ca * 16, y - sa * 16); ctx.lineTo(x - ca * 19 - sa * 2.5, y - sa * 19 + ca * 2.5);
      ctx.moveTo(x - ca * 16, y - sa * 16); ctx.lineTo(x - ca * 19 + sa * 2.5, y - sa * 19 - ca * 2.5); ctx.stroke();
    }
    ctx.restore();
  }
  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i];
    s.life -= dt;
    if (s.life <= 0) { sparks.splice(i, 1); continue; }
    s.x += s.vx * dt; s.y += s.vy * dt;
    s.vx *= 0.92; s.vy *= 0.92;
    const sx = s.x - cx, sy = s.y - cy;
    ctx.globalAlpha = Math.max(0, s.life / s.max);
    ctx.strokeStyle = s.c; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx - s.vx*0.03*s.len, sy - s.vy*0.03*s.len);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function drawFloaters(cx, cy, dt){
  if (lowSpec && floaters.length > 10) floaters.splice(0, floaters.length - 10);   // 저사양: 화면에 떠 있는 글자 수 제한
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i];
    f.life -= dt; f.y -= 34 * dt;
    if (f.life <= 0) { floaters.splice(i, 1); continue; }
    const sx = f.x - cx, sy = f.y - cy;
    ctx.globalAlpha = Math.min(1, f.life * 1.8);
    ctx.font = (f.size ? '800 ' + f.size : '600 13') + 'px Pretendard, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = f.col || (f.gold ? '#d9b45a' : '#e8ddc4');
    ctx.shadowColor = 'rgba(0,0,0,.9)'; ctx.shadowBlur = 4;
    ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(20,12,16,.75)'; ctx.strokeText(f.txt, sx, sy);
    ctx.fillText(f.txt, sx, sy);
    ctx.shadowBlur = 0; ctx.globalAlpha = 1;
  }
}
