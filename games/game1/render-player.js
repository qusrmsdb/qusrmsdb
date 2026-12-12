/* ==============================================================
   render-player.js — 기사(플레이어) — 망토 · 갑옷 · 투구 · 칼 · 휘두르기
   (render.js에서 분리됨. 게임 규칙 없이 "모양"만 담당)
   ============================================================== */
"use strict";

/* ---------- 그리기: 기사 ---------- */
function drawPlayer(cx, cy){
  const sx = player.x - cx, sy = player.y - cy;
  const now = performance.now();
  ctx.save();
  ctx.translate(sx, sy);

  const g = ctx.createRadialGradient(0, 0, 6, 0, 0, 96);
  g.addColorStop(0, 'rgba(170,30,30,.22)');
  g.addColorStop(1, 'rgba(170,30,30,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, 96, 0, 6.3); ctx.fill();

  ctx.fillStyle = 'rgba(0,0,0,.42)';
  ctx.beginPath(); ctx.ellipse(0, PLAYER_R*0.92, PLAYER_R*0.95, PLAYER_R*0.36, 0, 0, 6.3); ctx.fill();

  ctx.rotate(player.dir + Math.PI/2);

  const flap = Math.sin(now/210) * 2.4;
  const capeG = ctx.createLinearGradient(0, 0, 0, 20);
  capeG.addColorStop(0, '#5a0f14'); capeG.addColorStop(1, '#1c0507');
  ctx.fillStyle = capeG;
  ctx.beginPath();
  ctx.moveTo(-7.5, -3);
  ctx.quadraticCurveTo(-11.5, 12 + flap, 0, 19 + flap);
  ctx.quadraticCurveTo(11.5, 12 - flap, 7.5, -3);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(217,180,90,.35)'; ctx.lineWidth = .8; ctx.stroke();

  const armorG = ctx.createLinearGradient(-8, -8, 8, 10);
  armorG.addColorStop(0, '#4e4e5e'); armorG.addColorStop(.45, '#2c2c38'); armorG.addColorStop(1, '#121218');
  ctx.fillStyle = armorG;
  ctx.beginPath(); ctx.ellipse(0, 1, 8.2, 9.4, 0, 0, 6.3); ctx.fill();
  ctx.strokeStyle = 'rgba(50,62,70,.55)'; ctx.lineWidth = .9; ctx.stroke();

  ctx.strokeStyle = 'rgba(217,180,90,.85)'; ctx.lineWidth = 1.1;
  ctx.beginPath(); ctx.moveTo(0, -3.5); ctx.lineTo(0, 5); ctx.moveTo(-3, 0); ctx.lineTo(3, 0); ctx.stroke();

  [-1, 1].forEach(sgn => {
    const ag = ctx.createRadialGradient(sgn*9-1, -4, 1, sgn*9, -2, 6);
    ag.addColorStop(0, '#5a5a6c'); ag.addColorStop(.6, '#2c2c38'); ag.addColorStop(1, '#14141a');
    ctx.fillStyle = ag;
    ctx.beginPath(); ctx.ellipse(sgn*9, -2, 5.2, 4.4, sgn*0.3, 0, 6.3); ctx.fill();
    ctx.strokeStyle = 'rgba(217,180,90,.5)'; ctx.lineWidth = .8; ctx.stroke();
  });

  const hg = ctx.createLinearGradient(-6, -12, 6, 0);
  hg.addColorStop(0, '#52526a'); hg.addColorStop(.55, '#2a2a36'); hg.addColorStop(1, '#101016');
  ctx.fillStyle = hg;
  ctx.beginPath(); ctx.arc(0, -5.5, 6.6, 0, 6.3); ctx.fill();
  ctx.strokeStyle = 'rgba(50,62,70,.6)'; ctx.lineWidth = .9; ctx.stroke();
  ctx.fillStyle = '#050507';
  ctx.beginPath(); ctx.rect(-4.2, -7.4, 8.4, 3.2); ctx.fill();
  ctx.fillStyle = '#ff3b2a'; ctx.shadowColor = '#ff3b2a'; ctx.shadowBlur = 6; ctx.fillRect(-3, -6.4, 6, 1.1); ctx.shadowBlur = 0;
  ctx.strokeStyle = '#d9b45a'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, -7); ctx.stroke();
  ctx.strokeStyle = '#b83b30'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -11.4);
  ctx.quadraticCurveTo(3 + flap*0.4, -16, 8 + flap*0.5, -13.5);
  ctx.stroke();

  const sw = player.swing > 0 ? (1 - player.swing/.22) : 0;
  const ang = -1.15 + sw * 2.0;
  ctx.save();
  ctx.translate(10.5, -1.5);
  ctx.rotate(ang);
  ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(0, -2.5); ctx.stroke();
  ctx.strokeStyle = '#d9b45a'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(-4, -3); ctx.lineTo(4, -3); ctx.stroke();
  ctx.shadowColor = 'rgba(255,70,50,.95)'; ctx.shadowBlur = 9;
  const bg = ctx.createLinearGradient(0, -4, 0, -22);
  const blade = equip ? WEAPONS[equip.id].color : '#e6e6f0';
  bg.addColorStop(0, '#8f93a6'); bg.addColorStop(.5, blade); bg.addColorStop(1, equip ? blade : '#50546a');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(-1.7, -4); ctx.lineTo(-1.7, -18); ctx.lineTo(0, -22.5); ctx.lineTo(1.7, -18); ctx.lineTo(1.7, -4);
  ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,80,60,.9)'; ctx.lineWidth = .8;
  ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(0, -16); ctx.moveTo(-1, -10); ctx.lineTo(1, -12); ctx.stroke();
  ctx.restore();

  if (player.swing > 0) {
    const a = player.swing/.22;
    ctx.strokeStyle = 'rgba(255,110,90,' + (a*0.75) + ')';
    ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.arc(0, 0, 23, -1.5, 1.1); ctx.stroke();
    ctx.strokeStyle = 'rgba(246,226,162,' + (a*0.5) + ')';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, 0, 27, -1.4, 1.0); ctx.stroke();
  }

  ctx.restore();
}
