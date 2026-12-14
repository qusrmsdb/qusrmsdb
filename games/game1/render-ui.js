/* ==============================================================
   render-ui.js — 화면 위 UI — 조이스틱 · 비네트 (마지막에 로드)
   (render.js에서 분리됨. 게임 규칙 없이 "모양"만 담당)
   ============================================================== */
"use strict";

function drawJoystick(){
  if (!input.active) {
    const hx = 96, hy = vh - uiH - 84;      // 하단 UI 바로 위
    ctx.save();
    ctx.globalAlpha = .32;
    ctx.strokeStyle = '#1b2a14'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(hx, hy, MAXPULL, 0, 6.3); ctx.stroke();
    ctx.globalAlpha = .2;
    ctx.fillStyle = '#d9b45a';
    ctx.beginPath(); ctx.arc(hx, hy, 19, 0, 6.3); ctx.fill();
    ctx.restore();
    return;
  }
  const bx = input.sx, by = input.sy;
  ctx.save();
  ctx.globalAlpha = .5;
  ctx.strokeStyle = '#1b2a14'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(bx, by, MAXPULL, 0, 6.3); ctx.stroke();
  ctx.globalAlpha = .55;
  ctx.fillStyle = '#d9b45a';
  ctx.beginPath(); ctx.arc(bx + input.dx, by + input.dy, 19, 0, 6.3); ctx.fill();
  ctx.restore();
}

function vignette(){
  const g = ctx.createRadialGradient(vw/2, vh/2, Math.min(vw,vh)*0.32, vw/2, vh/2, Math.max(vw,vh)*0.78);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(10,22,6,.28)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, vw, vh);
}
