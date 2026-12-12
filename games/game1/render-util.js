/* ==============================================================
   render-util.js — 공용 그리기 헬퍼 — 칼 모양 · 왕관 · 눈 (다른 render-*.js가 가져다 씀. 가장 먼저 로드)
   (render.js에서 분리됨. 게임 규칙 없이 "모양"만 담당)
   ============================================================== */
"use strict";

// 칼 모양 (원점 = 손잡이 끝, 위쪽이 칼끝)
function swordPath(len, half){
  ctx.beginPath();
  ctx.moveTo(-half, 0); ctx.lineTo(-half, -len + half * 2.2); ctx.lineTo(0, -len);
  ctx.lineTo(half, -len + half * 2.2); ctx.lineTo(half, 0); ctx.closePath();
}

function drawCrown(x, y, s){
  ctx.save();
  ctx.translate(x, y);
  const g = ctx.createLinearGradient(0, -6*s, 0, 3*s);
  g.addColorStop(0, '#ffe9a8'); g.addColorStop(.55, '#d9b45a'); g.addColorStop(1, '#8c6a1e');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-6*s, 3*s); ctx.lineTo(-6*s, -3*s); ctx.lineTo(-3*s, -1*s);
  ctx.lineTo(0, -6*s); ctx.lineTo(3*s, -1*s); ctx.lineTo(6*s, -3*s); ctx.lineTo(6*s, 3*s);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(120,88,20,.75)'; ctx.lineWidth = .8; ctx.stroke();
  ctx.fillStyle = '#c0392b';
  ctx.beginPath(); ctx.arc(0, 0, 1.5*s, 0, 6.3); ctx.fill();
  ctx.restore();
}

function eyes(rx, ry, R, color, pr = 0.09){
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(-rx, ry, R*0.17, R*0.15, 0, 0, 6.3); ctx.fill();
  ctx.beginPath(); ctx.ellipse(rx, ry, R*0.17, R*0.15, 0, 0, 6.3); ctx.fill();
  ctx.fillStyle = '#1a1206';
  ctx.beginPath(); ctx.arc(-rx, ry, R*pr, 0, 6.3); ctx.fill();
  ctx.beginPath(); ctx.arc(rx, ry, R*pr, 0, 6.3); ctx.fill();
}
