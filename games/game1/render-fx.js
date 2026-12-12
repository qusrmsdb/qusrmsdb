/* ==============================================================
   render-fx.js — 이펙트 — 타격 버스트 · 스파크 · 떠오르는 숫자(데미지 등)
   (render.js에서 분리됨. 게임 규칙 없이 "모양"만 담당)
   ============================================================== */
"use strict";

/* ---------- 그리기: 이펙트 ---------- */
function drawEffects(cx, cy, dt){
  for (let i = bursts.length - 1; i >= 0; i--) {
    const b = bursts[i];
    b.life -= dt;
    if (b.life <= 0) { bursts.splice(i, 1); continue; }
    const kk = 1 - b.life / b.max;
    const sx = b.x - cx, sy = b.y - cy;
    const rad = (10 + 34*kk) * b.size;
    ctx.globalAlpha = (1 - kk) * .95;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, rad);
    g.addColorStop(0, 'rgba(255,255,245,.95)');
    g.addColorStop(.35, 'rgba(190,230,255,.6)');
    g.addColorStop(1, 'rgba(150,210,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(sx, sy, rad, 0, 6.3); ctx.fill();
    ctx.strokeStyle = 'rgba(235,250,255,' + ((1-kk)*.8) + ')';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(sx, sy, rad*0.82, 0, 6.3); ctx.stroke();
    ctx.globalAlpha = 1;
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
