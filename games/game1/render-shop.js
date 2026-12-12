/* ==============================================================
   render-shop.js — 드워프 상점 — 앞마당 바닥 · 드워프 · 상점 건물
   (render.js에서 분리됨. 게임 규칙 없이 "모양"만 담당)
   ============================================================== */
"use strict";

/* ---------- 그리기: 드워프 상점 ---------- */
function drawShopFloor(cx, cy){
  const x = SHOP.x - cx, y = SHOP.y - cy;
  if (x < -220 || x > vw + 220 || y < -260 || y > vh + 160) return;
  // 상점 앞마당과 1구역으로 이어지는 길
  ctx.fillStyle = 'rgba(132,104,70,.85)';
  ctx.fillRect(x - 20, y + 30, 40, GRID_Y - SHOP.y - 30);
  ctx.beginPath(); ctx.ellipse(x, y + 22, 112, 46, 0, 0, 6.3); ctx.fill();
  if (SANDBAG.enabled) { ctx.beginPath(); ctx.ellipse(SANDBAG_POS.x - cx, SANDBAG_POS.y - cy + 22, 46, 18, 0, 0, 6.3); ctx.fill(); }
  ctx.fillStyle = 'rgba(170,142,100,.55)';
  for (let i = 0; i < 16; i++) {
    ctx.beginPath(); ctx.ellipse(x + ((i * 47) % 170) - 85, y + ((i * 29) % 52), 7, 4, 0, 0, 6.3); ctx.fill();
  }
}

function drawDwarf(x, y){
  const bob = Math.sin(performance.now() / 520) * 1.2;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(0, 1, 18, 5.5, 0, 0, 6.3); ctx.fill();
  // 부츠 · 다리
  ctx.fillStyle = '#3a2616'; ctx.fillRect(-12, -7, 10, 8); ctx.fillRect(2, -7, 10, 8);
  ctx.translate(0, bob);
  // 몸통 · 앞치마 · 허리띠
  ctx.fillStyle = '#3f6a4a'; ctx.beginPath(); ctx.ellipse(0, -17, 16, 13, 0, 0, 6.3); ctx.fill();
  ctx.fillStyle = '#8a5a32'; ctx.fillRect(-9, -18, 18, 12);
  ctx.fillStyle = '#2a1a10'; ctx.fillRect(-13, -12, 26, 4);
  ctx.fillStyle = '#e2b94e'; ctx.fillRect(-3.5, -13, 7, 6);
  // 팔과 망치
  ctx.strokeStyle = '#3f6a4a'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-13, -22); ctx.lineTo(-19, -13); ctx.moveTo(13, -22); ctx.lineTo(20, -15); ctx.stroke();
  ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(21, -8); ctx.lineTo(21, -31); ctx.stroke();
  ctx.fillStyle = '#9aa3ad'; ctx.fillRect(14, -37, 15, 9);
  ctx.fillStyle = '#e0a57e';
  ctx.beginPath(); ctx.arc(-19, -12, 4, 0, 6.3); ctx.arc(21, -14, 4, 0, 6.3); ctx.fill();
  // 얼굴
  ctx.fillStyle = '#e8b08a'; ctx.beginPath(); ctx.arc(0, -32, 10.5, 0, 6.3); ctx.fill();
  ctx.fillStyle = '#20140c';
  ctx.beginPath(); ctx.arc(-4, -33, 1.6, 0, 6.3); ctx.arc(4, -33, 1.6, 0, 6.3); ctx.fill();
  // 수염
  ctx.fillStyle = '#c4551f';
  ctx.beginPath();
  ctx.moveTo(-11, -30);
  ctx.quadraticCurveTo(-15, -14, -5, -14); ctx.lineTo(0, -7); ctx.lineTo(5, -14);
  ctx.quadraticCurveTo(15, -14, 11, -30);
  ctx.quadraticCurveTo(0, -23, -11, -30);
  ctx.fill();
  ctx.strokeStyle = '#e8813a'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(-8, -26); ctx.quadraticCurveTo(-3, -30, 0, -27); ctx.quadraticCurveTo(3, -30, 8, -26); ctx.stroke();
  ctx.fillStyle = '#d98a68'; ctx.beginPath(); ctx.arc(0, -29.5, 2.8, 0, 6.3); ctx.fill();
  // 뿔 투구
  ctx.fillStyle = '#efe4c8';
  ctx.beginPath(); ctx.moveTo(-10, -40); ctx.quadraticCurveTo(-22, -41, -20, -52); ctx.quadraticCurveTo(-15, -45, -8, -45); ctx.fill();
  ctx.beginPath(); ctx.moveTo(10, -40); ctx.quadraticCurveTo(22, -41, 20, -52); ctx.quadraticCurveTo(15, -45, 8, -45); ctx.fill();
  ctx.fillStyle = '#7d8791'; ctx.beginPath(); ctx.arc(0, -37, 11, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#d9b45a'; ctx.fillRect(-11.5, -39, 23, 3.4); ctx.fillRect(-1.5, -48, 3, 10);
  ctx.restore();
}

function drawShop(cx, cy){
  const x = SHOP.x - cx, y = SHOP.y - cy;
  if (x < -160 || x > vw + 160 || y < -140 || y > vh + 160) return;
  ctx.save();
  ctx.translate(x, y);
  // 뒷벽과 기둥
  ctx.fillStyle = '#4a3220'; ctx.fillRect(-64, -52, 128, 60);
  ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = 1;
  for (let i = -48; i <= 48; i += 16) { ctx.beginPath(); ctx.moveTo(i, -52); ctx.lineTo(i, 8); ctx.stroke(); }
  ctx.fillStyle = '#2e1e12'; ctx.fillRect(-70, -60, 8, 76); ctx.fillRect(62, -60, 8, 76);
  // 벽에 걸린 검 4자루
  Object.keys(WEAPONS).slice(0, 4).forEach((id, i) => {
    ctx.save();
    ctx.translate(-4 + i * 17, -12);
    ctx.fillStyle = '#6b4a2a'; ctx.fillRect(-1.5, -1, 3, 7);
    ctx.fillStyle = '#d9b45a'; ctx.fillRect(-4.5, -3, 9, 2.4);
    ctx.translate(0, -3); ctx.fillStyle = WEAPONS[id].color; swordPath(26, 2.6); ctx.fill();
    ctx.restore();
  });
  // 판매대
  ctx.fillStyle = '#7a5230'; ctx.fillRect(-20, 4, 90, 8);
  ctx.fillStyle = '#5a3a22'; ctx.fillRect(-16, 12, 82, 18);
  ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.strokeRect(-16, 12, 82, 18);
  // 천막 지붕
  for (let i = 0; i < 8; i++) {
    const lx = -80 + i * 20;
    ctx.fillStyle = i % 2 ? '#e3d3b0' : '#9c2a20';
    ctx.beginPath(); ctx.moveTo(-56 + i * 14, -76); ctx.lineTo(-56 + (i + 1) * 14, -76);
    ctx.lineTo(lx + 20, -52); ctx.lineTo(lx, -52); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(lx + 10, -52, 10, 0, Math.PI); ctx.fill();
  }
  // 간판
  ctx.fillStyle = '#2a1a0e'; ctx.fillRect(-46, -98, 92, 21);
  ctx.strokeStyle = '#d9b45a'; ctx.lineWidth = 1.4; ctx.strokeRect(-46, -98, 92, 21);
  ctx.font = '700 12px Hahmlet, serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#f6e2a2';
  ctx.fillText('드워프 상점', 0, -83);
  ctx.restore();
  drawDwarf(x - 42, y + 28);
}
