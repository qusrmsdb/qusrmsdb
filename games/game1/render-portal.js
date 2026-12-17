/* render-portal.js — 맵 이동 포털 그리기 */
"use strict";

/* 포털 한 개: 바닥 소용돌이 + 위로 솟는 빛기둥 */
function drawPortal(p, cx, cy, rgba, label){
  const locked = portalsLocked();
  if (locked) { rgba = 'rgba(120,110,130,'; label = '봉인된 포털'; }
  const x = p.x - cx, y = p.y - cy;
  if (x < -120 || x > vw + 120 || y < -260 || y > vh + 120) return;
  const t = performance.now() / 1000, near = Math.hypot(player.x - p.x, player.y - p.y) < PORTAL_NEAR;
  const pulse = .85 + Math.sin(t * 3) * .15;
  ctx.save();
  ctx.translate(x, y);
  // 빛기둥
  const bg = ctx.createLinearGradient(0, -200, 0, 0);
  bg.addColorStop(0, rgba + '0)'); bg.addColorStop(1, rgba + (.38 * pulse) + ')');
  ctx.fillStyle = bg; ctx.fillRect(-24, -200, 48, 200);
  // 바닥 빛무리
  const gg = ctx.createRadialGradient(0, 0, 4, 0, 0, 58);
  gg.addColorStop(0, rgba + '.75)'); gg.addColorStop(1, rgba + '0)');
  ctx.fillStyle = gg; ctx.beginPath(); ctx.ellipse(0, 0, 58, 26, 0, 0, 6.3); ctx.fill();
  // 소용돌이 고리
  ctx.scale(1, .45);
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = i === 0 ? '#fff' : rgba + '.95)'; ctx.lineWidth = 3 - i * .7;
    const a0 = t * (1.6 + i * .5) + i * 2.1;
    ctx.beginPath(); ctx.arc(0, 0, 30 - i * 7, a0, a0 + 3.4); ctx.stroke();
  }
  ctx.restore();
  if (locked) {   // 봉인 표식 (붉은 X)
    ctx.strokeStyle = 'rgba(255,70,70,.9)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 12, y - 12); ctx.lineTo(x + 12, y + 12); ctx.moveTo(x + 12, y - 12); ctx.lineTo(x - 12, y + 12); ctx.stroke();
  }
  // 안내 글자
  ctx.font = '700 13px Hahmlet, serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  const txt = near && !locked ? 'Z : ' + label : label, ty = y - 44;
  ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(20,12,16,.8)'; ctx.strokeText(txt, x, ty);
  ctx.fillStyle = near ? '#ffe9a8' : '#fff'; ctx.fillText(txt, x, ty);
}
function drawPortals(cx, cy){
  for (const p of mapPortalsHere()) drawPortal(p, cx, cy, p.rgba, p.label);   // 맵 포털 (다음 맵 · 이전 맵 — maps.js)
}
