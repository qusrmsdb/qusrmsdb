/* ==============================================================
   render-monsters.js — 몬스터 9종 + 왕 몬스터 (구역 테마 오라 → 몸체)
   (render.js에서 분리됨. 게임 규칙 없이 "모양"만 담당)
   ============================================================== */
"use strict";

function drawMonster(m, cx, cy){
  const th = THEME[TYPES.indexOf(m.t)], sx = m.x - cx, sy = m.y - cy, R = m.r * (m.king ? 2.6 : 1.9);
  const al = m.king ? .45 + .15 * Math.sin(performance.now()/260) : .24;
  const g = ctx.createRadialGradient(sx, sy + m.r*.5, 2, sx, sy + m.r*.5, R);
  g.addColorStop(0, m.king ? 'rgba(220,30,30,' + al + ')' : th.a + al + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy + m.r*.5, R, 0, 6.3); ctx.fill();
  drawMonsterBase(m, cx, cy);
}

/* ---------- 그리기: 몬스터 ---------- */
function drawMonsterBase(m, cx, cy){
  const sx = m.x - cx, sy = m.y - cy;
  const t = m.t, s = m.king ? 2 : 1, R = m.r;
  const bob = Math.sin(performance.now()/620 + m.wob) * (m.king ? 2.4 : 1.6);
  const k = t.key;

  ctx.save();
  ctx.translate(sx, sy + bob);

  if (m.king) {
    const pulse = .55 + .25*Math.sin(performance.now()/420);
    const g = ctx.createRadialGradient(0, 0, R*0.4, 0, 0, R*2.6);
    g.addColorStop(0, 'rgba(198,40,40,' + (0.34*pulse) + ')');
    g.addColorStop(.55, 'rgba(150,24,24,' + (0.20*pulse) + ')');
    g.addColorStop(1, 'rgba(120,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, R*2.6, 0, 6.3); ctx.fill();
  }

  ctx.fillStyle = 'rgba(0,0,0,.34)';
  ctx.beginPath(); ctx.ellipse(0, R*0.86 - bob, R*0.96, R*0.36, 0, 0, 6.3); ctx.fill();

  const bodyG = ctx.createLinearGradient(0, -R, 0, R);
  bodyG.addColorStop(0, t.body); bodyG.addColorStop(1, t.dark);

  if (k === 'boar') {
    ctx.fillStyle = t.dark;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i*R*0.28, -R*0.55);
      ctx.lineTo(i*R*0.28 + 2, -R*1.12);
      ctx.lineTo(i*R*0.28 + 3.6, -R*0.55);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = bodyG;
    ctx.beginPath(); ctx.ellipse(0, 0, R*1.12, R*0.82, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = t.dark;
    ctx.beginPath(); ctx.ellipse(0, R*0.44, R*0.42, R*0.30, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#3a2a18';
    ctx.beginPath(); ctx.arc(-R*0.16, R*0.44, R*0.07, 0, 6.3); ctx.fill();
    ctx.beginPath(); ctx.arc(R*0.16, R*0.44, R*0.07, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#fff6df';
    ctx.beginPath(); ctx.moveTo(-R*0.34, R*0.5); ctx.lineTo(-R*0.2, R*0.5); ctx.lineTo(-R*0.32, R*0.16); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(R*0.34, R*0.5); ctx.lineTo(R*0.2, R*0.5); ctx.lineTo(R*0.32, R*0.16); ctx.closePath(); ctx.fill();
    eyes(R*0.42, -R*0.20, R, '#ffd76a', 0.10);
  }

  else if (k === 'slime') {
    const g2 = ctx.createRadialGradient(-R*0.3, -R*0.4, R*0.1, 0, 0, R*1.15);
    g2.addColorStop(0, 'rgba(150,235,220,.95)');
    g2.addColorStop(.6, t.body); g2.addColorStop(1, t.dark);
    ctx.fillStyle = g2;
    ctx.beginPath();
    ctx.moveTo(-R, R*0.8);
    ctx.quadraticCurveTo(-R*1.08, -R*0.9, 0, -R*0.98);
    ctx.quadraticCurveTo(R*1.08, -R*0.9, R, R*0.8);
    ctx.quadraticCurveTo(0, R*1.12, -R, R*0.8);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(220,255,248,.55)';
    ctx.beginPath(); ctx.arc(0, R*0.15, R*0.30, 0, 6.3); ctx.fill();
    ctx.fillStyle = 'rgba(230,255,250,.4)';
    ctx.beginPath(); ctx.arc(-R*0.45, R*0.35, R*0.10, 0, 6.3); ctx.fill();
    ctx.beginPath(); ctx.arc(R*0.5, -R*0.05, R*0.08, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#08322c';
    ctx.beginPath(); ctx.ellipse(-R*0.3, -R*0.22, R*0.15, R*0.19, 0, 0, 6.3); ctx.fill();
    ctx.beginPath(); ctx.ellipse(R*0.3, -R*0.22, R*0.15, R*0.19, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-R*0.34, -R*0.30, R*0.05, 0, 6.3); ctx.fill();
    ctx.beginPath(); ctx.arc(R*0.26, -R*0.30, R*0.05, 0, 6.3); ctx.fill();
  }

  else if (k === 'goblin') {
    ctx.fillStyle = t.dark;
    ctx.beginPath(); ctx.moveTo(-R*0.75, -R*0.3); ctx.lineTo(-R*1.95, -R*1.05); ctx.lineTo(-R*0.45, -R*0.95); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(R*0.75, -R*0.3); ctx.lineTo(R*1.95, -R*1.05); ctx.lineTo(R*0.45, -R*0.95); ctx.closePath(); ctx.fill();
    ctx.fillStyle = bodyG;
    ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#6b4a2a';
    ctx.beginPath(); ctx.moveTo(-R*0.75, R*0.35); ctx.lineTo(R*0.75, R*0.35); ctx.lineTo(R*0.55, R*0.95); ctx.lineTo(-R*0.55, R*0.95); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f7f3d8';
    ctx.beginPath(); ctx.ellipse(-R*0.34, -R*0.18, R*0.20, R*0.16, 0, 0, 6.3); ctx.fill();
    ctx.beginPath(); ctx.ellipse(R*0.34, -R*0.18, R*0.20, R*0.16, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#2a1a08';
    ctx.beginPath(); ctx.arc(-R*0.31, -R*0.18, R*0.09, 0, 6.3); ctx.fill();
    ctx.beginPath(); ctx.arc(R*0.37, -R*0.18, R*0.09, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#fff6df';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i*R*0.28 - R*0.08, R*0.18); ctx.lineTo(i*R*0.28 + R*0.08, R*0.18);
      ctx.lineTo(i*R*0.28, R*0.40); ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = '#c9d3da'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(R*0.95, R*0.15); ctx.lineTo(R*1.55, -R*0.5); ctx.stroke();
    ctx.strokeStyle = '#8a6a2a'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(R*0.85, R*0.28); ctx.lineTo(R*1.02, R*0.06); ctx.stroke();
  }

  else if (k === 'skeleton') {
    ctx.strokeStyle = t.body; ctx.lineWidth = R*0.14; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(-R*0.55, R*0.12 + i*R*0.26); ctx.lineTo(R*0.55, R*0.12 + i*R*0.26); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(0, -R*0.2); ctx.lineTo(0, R*0.95); ctx.stroke();
    ctx.fillStyle = t.body;
    ctx.beginPath(); ctx.arc(0, -R*0.42, R*0.56, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#221f18';
    ctx.beginPath(); ctx.ellipse(-R*0.2, -R*0.46, R*0.16, R*0.18, 0, 0, 6.3); ctx.fill();
    ctx.beginPath(); ctx.ellipse(R*0.2, -R*0.46, R*0.16, R*0.18, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = t.eye;
    ctx.beginPath(); ctx.arc(-R*0.2, -R*0.46, R*0.07, 0, 6.3); ctx.fill();
    ctx.beginPath(); ctx.arc(R*0.2, -R*0.46, R*0.07, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#221f18';
    for (let i = -1; i <= 1; i++) ctx.fillRect(i*R*0.14 - R*0.02, R*0.02, R*0.05, R*0.12);
    ctx.strokeStyle = '#b9c6cc'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(R*0.9, R*0.1); ctx.lineTo(R*1.5, -R*0.7); ctx.stroke();
  }

  else if (k === 'orc') {
    ctx.strokeStyle = '#4b3a2a'; ctx.lineWidth = R*0.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(R*1.0, R*0.4); ctx.lineTo(R*1.7, -R*0.8); ctx.stroke();
    ctx.fillStyle = '#9aa8b3';
    ctx.beginPath();
    ctx.moveTo(R*1.55, -R*1.15);
    ctx.quadraticCurveTo(R*2.25, -R*0.95, R*2.05, -R*0.35);
    ctx.lineTo(R*1.45, -R*0.55); ctx.closePath(); ctx.fill();
    ctx.fillStyle = bodyG;
    ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#7c8892';
    ctx.beginPath(); ctx.ellipse(-R*0.72, -R*0.28, R*0.34, R*0.26, -0.5, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#5c6a75';
    ctx.beginPath(); ctx.ellipse(-R*0.72, -R*0.28, R*0.2, R*0.15, -0.5, 0, 6.3); ctx.fill();
    ctx.strokeStyle = 'rgba(160,40,36,.85)'; ctx.lineWidth = R*0.12;
    ctx.beginPath(); ctx.moveTo(-R*0.5, R*0.1); ctx.lineTo(R*0.5, R*0.3); ctx.stroke();
    ctx.fillStyle = '#ffd9a0';
    ctx.beginPath(); ctx.ellipse(-R*0.32, -R*0.18, R*0.17, R*0.13, 0, 0, 6.3); ctx.fill();
    ctx.beginPath(); ctx.ellipse(R*0.32, -R*0.18, R*0.17, R*0.13, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#3a1a08';
    ctx.beginPath(); ctx.arc(-R*0.30, -R*0.18, R*0.07, 0, 6.3); ctx.fill();
    ctx.beginPath(); ctx.arc(R*0.34, -R*0.18, R*0.07, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#fff6df';
    ctx.beginPath(); ctx.moveTo(-R*0.34, R*0.36); ctx.lineTo(-R*0.18, R*0.36); ctx.lineTo(-R*0.26, R*0.74); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(R*0.34, R*0.36); ctx.lineTo(R*0.18, R*0.36); ctx.lineTo(R*0.26, R*0.74); ctx.closePath(); ctx.fill();
  }

  else if (k === 'troll') {
    ctx.strokeStyle = '#4b3a2a'; ctx.lineWidth = R*0.28; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(R*0.9, R*0.3); ctx.lineTo(R*1.8, -R*0.9); ctx.stroke();
    ctx.fillStyle = '#5b4a36';
    ctx.beginPath(); ctx.ellipse(R*1.95, -R*1.1, R*0.42, R*0.55, -0.6, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#8d7a60';
    for (let i = 0; i < 3; i++) {
      const a = -0.6 + i*0.7;
      ctx.beginPath(); ctx.arc(R*1.95 + Math.cos(a)*R*0.42, -R*1.1 + Math.sin(a)*R*0.5, R*0.1, 0, 6.3); ctx.fill();
    }
    ctx.fillStyle = bodyG;
    ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.3); ctx.fill();
    ctx.fillStyle = t.dark;
    ctx.beginPath(); ctx.arc(0, -R*0.55, R*0.42, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#f2e9ff';
    ctx.beginPath(); ctx.arc(-R*0.34, -R*0.14, R*0.16, 0, 6.3); ctx.fill();
    ctx.beginPath(); ctx.arc(R*0.34, -R*0.14, R*0.16, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#3a2140';
    ctx.beginPath(); ctx.arc(-R*0.34, -R*0.14, R*0.07, 0, 6.3); ctx.fill();
    ctx.beginPath(); ctx.arc(R*0.34, -R*0.14, R*0.07, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#fff6df';
    ctx.beginPath(); ctx.moveTo(-R*0.3, R*0.4); ctx.lineTo(-R*0.16, R*0.4); ctx.lineTo(-R*0.22, R*0.72); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(R*0.3, R*0.4); ctx.lineTo(R*0.16, R*0.4); ctx.lineTo(R*0.22, R*0.72); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(180,140,190,.7)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(-R*0.55, -R*0.5); ctx.lineTo(-R*0.15, -R*0.75); ctx.stroke();
  }

  else if (k === 'golem') {
    ctx.fillStyle = t.dark;
    ctx.beginPath(); ctx.rect(-R*0.95, -R*0.15, R*1.9, R*0.9); ctx.fill();
    ctx.fillStyle = bodyG;
    ctx.beginPath(); ctx.rect(-R*0.88, -R*0.25, R*1.76, R*0.86); ctx.fill();
    ctx.strokeStyle = 'rgba(30,34,28,.6)'; ctx.lineWidth = 1.4;
    ctx.strokeRect(-R*0.88, -R*0.25, R*1.76, R*0.86);
    ctx.beginPath(); ctx.moveTo(-R*0.3, -R*0.25); ctx.lineTo(-R*0.3, R*0.6);
    ctx.moveTo(R*0.32, -R*0.25); ctx.lineTo(R*0.32, R*0.6); ctx.stroke();
    ctx.fillStyle = bodyG;
    ctx.beginPath(); ctx.rect(-R*0.62, -R*1.05, R*1.24, R*0.86); ctx.fill();
    ctx.strokeRect(-R*0.62, -R*1.05, R*1.24, R*0.86);
    ctx.fillStyle = t.eye;
    ctx.beginPath(); ctx.arc(-R*0.24, -R*0.72, R*0.11, 0, 6.3); ctx.fill();
    ctx.beginPath(); ctx.arc(R*0.24, -R*0.72, R*0.11, 0, 6.3); ctx.fill();
    ctx.strokeStyle = 'rgba(255,190,90,.8)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-R*0.7, R*0.35); ctx.lineTo(-R*0.2, R*0.12); ctx.lineTo(R*0.25, R*0.5); ctx.stroke();
  }

  else if (k === 'gargoyle') {
    ctx.fillStyle = t.dark;
    ctx.beginPath(); ctx.moveTo(-R*0.5, -R*0.2); ctx.quadraticCurveTo(-R*2.1, -R*1.4, -R*1.75, R*0.25);
    ctx.quadraticCurveTo(-R*1.1, R*0.1, -R*0.5, R*0.35); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(R*0.5, -R*0.2); ctx.quadraticCurveTo(R*2.1, -R*1.4, R*1.75, R*0.25);
    ctx.quadraticCurveTo(R*1.1, R*0.1, R*0.5, R*0.35); ctx.closePath(); ctx.fill();
    ctx.fillStyle = bodyG;
    ctx.beginPath(); ctx.arc(0, 0, R*0.9, 0, 6.3); ctx.fill();
    ctx.fillStyle = t.dark;
    ctx.beginPath(); ctx.moveTo(-R*0.5, -R*0.6); ctx.lineTo(-R*0.75, -R*1.35); ctx.lineTo(-R*0.16, -R*0.78); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(R*0.5, -R*0.6); ctx.lineTo(R*0.75, -R*1.35); ctx.lineTo(R*0.16, -R*0.78); ctx.closePath(); ctx.fill();
    ctx.fillStyle = t.eye;
    ctx.beginPath(); ctx.ellipse(-R*0.28, -R*0.18, R*0.16, R*0.11, 0, 0, 6.3); ctx.fill();
    ctx.beginPath(); ctx.ellipse(R*0.28, -R*0.18, R*0.16, R*0.11, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#fff6df';
    ctx.beginPath(); ctx.moveTo(-R*0.22, R*0.22); ctx.lineTo(-R*0.1, R*0.22); ctx.lineTo(-R*0.16, R*0.5); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(R*0.22, R*0.22); ctx.lineTo(R*0.1, R*0.22); ctx.lineTo(R*0.16, R*0.5); ctx.closePath(); ctx.fill();
  }

  else { // dragon
    ctx.fillStyle = t.dark;
    ctx.beginPath();
    ctx.moveTo(-R*0.4, -R*0.15); ctx.quadraticCurveTo(-R*2.4, -R*1.7, -R*2.0, R*0.5);
    ctx.quadraticCurveTo(-R*1.2, R*0.2, -R*0.4, R*0.45); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(R*0.4, -R*0.15); ctx.quadraticCurveTo(R*2.4, -R*1.7, R*2.0, R*0.5);
    ctx.quadraticCurveTo(R*1.2, R*0.2, R*0.4, R*0.45); ctx.closePath(); ctx.fill();
    ctx.fillStyle = bodyG;
    ctx.beginPath(); ctx.ellipse(0, 0, R*1.02, R*0.92, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = t.dark;
    ctx.beginPath(); ctx.ellipse(0, R*0.42, R*0.5, R*0.4, 0, 0, 6.3); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-R*0.62, -R*0.5); ctx.lineTo(-R*0.86, -R*1.3); ctx.lineTo(-R*0.28, -R*0.66); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(R*0.62, -R*0.5); ctx.lineTo(R*0.86, -R*1.3); ctx.lineTo(R*0.28, -R*0.66); ctx.closePath(); ctx.fill();
    ctx.fillStyle = t.eye;
    ctx.shadowColor = 'rgba(255,210,87,.9)'; ctx.shadowBlur = 8;
    ctx.beginPath(); ctx.ellipse(-R*0.3, -R*0.14, R*0.16, R*0.12, 0, 0, 6.3); ctx.fill();
    ctx.beginPath(); ctx.ellipse(R*0.3, -R*0.14, R*0.16, R*0.12, 0, 0, 6.3); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff6df';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i*R*0.24 - R*0.06, R*0.34); ctx.lineTo(i*R*0.24 + R*0.06, R*0.34);
      ctx.lineTo(i*R*0.24, R*0.58); ctx.closePath(); ctx.fill();
    }
  }

  if (m.king) drawCrown(0, -R - (k === 'dragon' ? 12 : 6), s);

  const near = Math.hypot(m.x - player.x, m.y - player.y) < 360;
  if (m.hp < m.maxHp || (m.king && near)) {
    const w = Math.max(R*2.2, 36), h = m.king ? 5 : 3.4;
    const yy = -R - (m.king ? 20 : 13);
    ctx.fillStyle = 'rgba(0,0,0,.65)';
    ctx.fillRect(-w/2, yy, w, h);
    ctx.fillStyle = m.king ? '#d24b3a' : '#b8503c';
    ctx.fillRect(-w/2, yy, w * Math.max(0, m.hp/m.maxHp), h);
    ctx.strokeStyle = m.king ? 'rgba(255,190,120,.85)' : 'rgba(0,0,0,.5)';
    ctx.lineWidth = m.king ? 1 : .6;
    ctx.strokeRect(-w/2, yy, w, h);
  }
  if (m.king && near) {
    ctx.font = '600 11px Hahmlet, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd9a0';
    ctx.shadowColor = 'rgba(0,0,0,.9)'; ctx.shadowBlur = 5;
    ctx.fillText(t.name + '왕', 0, -R - (m.king ? 24 : 16));
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}
