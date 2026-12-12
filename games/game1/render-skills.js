/* ==============================================================
   render-skills.js — 스킬 연출 — Rising Slash · 샌드백  (Storm Blade 는 render-storm.js)
   (render.js에서 분리됨. 게임 규칙 없이 "모양"만 담당)
   ============================================================== */
"use strict";

/* ---------- 그리기: Rising Slash ---------- */
function drawSkillFloor(cx, cy){
  for (const s of swords) {
    const x = s.x - cx, y = s.y - cy;
    const a = s.t < 0 ? .5 : Math.max(0, 1 - s.t / SWORD_LIFE);   // 솟기 전에는 범위 예고
    ctx.save();
    ctx.translate(x, y); ctx.rotate(s.ang || 0);                   // 바라보는 방향에 맞춰 칸을 회전
    ctx.fillStyle = 'rgba(190,20,20,' + (.28 * a) + ')';
    ctx.fillRect(-CELL/2 + 3, -CELL/2 + 3, CELL - 6, CELL - 6);
    ctx.strokeStyle = 'rgba(255,70,50,' + (.8 * a) + ')'; ctx.lineWidth = 1.5;
    ctx.strokeRect(-CELL/2 + 3, -CELL/2 + 3, CELL - 6, CELL - 6);
    ctx.restore();
    if (s.t >= 0) {       // 갈라진 땅 (회전하지 않고 땅에 그대로)
      ctx.strokeStyle = 'rgba(25,4,4,' + a + ')'; ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(x - 30, y + 3); ctx.lineTo(x - 13, y - 3); ctx.lineTo(x, y + 2); ctx.lineTo(x + 15, y - 4); ctx.lineTo(x + 31, y + 1);
      ctx.moveTo(x - 6, y + 14); ctx.lineTo(x, y + 2); ctx.lineTo(x + 8, y - 13);
      ctx.stroke();
    }
  }
}
function drawSkillSword(s, cx, cy){
  const x = s.x - cx, y = s.y - cy;
  const rise = s.t < .11 ? s.t / .11 : s.t > .5 ? Math.max(0, 1 - (s.t - .5) / (SWORD_LIFE - .5)) : 1;
  const H = 78;
  ctx.save();
  ctx.translate(x, y);
  const gl = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
  gl.addColorStop(0, 'rgba(255,60,30,' + (.75 * rise) + ')'); gl.addColorStop(1, 'rgba(255,20,10,0)');
  ctx.fillStyle = gl; ctx.beginPath(); ctx.ellipse(0, 0, 34, 15, 0, 0, 6.3); ctx.fill();
  ctx.beginPath(); ctx.rect(-40, -H - 30, 80, H + 30); ctx.clip();   // 땅 아래는 안 보이게
  ctx.rotate(s.lean);
  ctx.translate(0, (1 - rise) * H);
  ctx.shadowColor = '#ff1a0a'; ctx.shadowBlur = 16;
  const g = ctx.createLinearGradient(-9, 0, 9, 0);
  g.addColorStop(0, '#5a0308'); g.addColorStop(.5, '#ff4a32'); g.addColorStop(1, '#8a070d');
  ctx.fillStyle = g; swordPath(H, 9); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,215,190,.85)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -H + 14); ctx.stroke();
  ctx.restore();
}

/* Storm Blade(3D 칼날 연꽃)는 render-storm.js 로 옮겨졌습니다. */

/* ---------- 그리기: 샌드백 ---------- */
function drawSandbag(m, cx, cy){
  const sx = m.x - cx, sy = m.y - cy;
  if (sx < -120 || sx > vw + 120 || sy < -160 || sy > vh + 120) return;
  const now = performance.now(), el = now - (m.hitAt || -1e9);
  const kk = Math.max(0, 1 - el / 420), ang = Math.sin(el / 55) * kk * .24;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(2, 24, 30, 8, 0, 0, 6.3); ctx.fill();
  // 받침 · 기둥 · 가로대
  ctx.fillStyle = '#4a3220'; ctx.fillRect(-24, 17, 48, 8);
  ctx.fillStyle = '#5e3e24'; ctx.fillRect(14, -68, 8, 88);
  ctx.fillRect(-8, -70, 30, 6);
  ctx.fillStyle = '#d9b45a'; ctx.fillRect(15, -62, 6, 3); ctx.fillRect(15, 6, 6, 3);
  // 매달린 자루
  ctx.save();
  ctx.translate(0, -64); ctx.rotate(ang);
  ctx.strokeStyle = '#cbb68a'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 34); ctx.stroke();
  const bg = ctx.createLinearGradient(-17, 0, 17, 0);
  bg.addColorStop(0, '#8a6a3c'); bg.addColorStop(.5, '#c9a468'); bg.addColorStop(1, '#7a5a30');
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.ellipse(0, 60, 17, 27, 0, 0, 6.3); ctx.fill();
  ctx.strokeStyle = 'rgba(50,30,12,.75)'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-16, 46); ctx.lineTo(16, 46); ctx.moveTo(-17, 72); ctx.lineTo(17, 72); ctx.stroke();
  ctx.strokeStyle = 'rgba(60,36,14,.55)'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
  ctx.beginPath(); ctx.moveTo(0, 36); ctx.lineTo(0, 86); ctx.stroke();
  ctx.setLineDash([]);
  if (kk > 0) { ctx.fillStyle = 'rgba(255,255,255,' + (kk * .3) + ')'; ctx.beginPath(); ctx.ellipse(0, 60, 17, 27, 0, 0, 6.3); ctx.fill(); }
  ctx.restore();
  // DPS 표지
  const dps = sandbagDps(now), act = now - sb.last < 8000 && sb.total > 0;
  const lines = ['샌드백', act ? 'DPS ' + fmt(dps) : '공격해 보세요'];
  if (act) lines.push('누적 ' + fmt(sb.total));
  const bh = 6 + lines.length * 15;
  ctx.font = '700 12px Hahmlet, Pretendard, sans-serif'; ctx.textAlign = 'center';
  let bw = 0; for (const t of lines) bw = Math.max(bw, ctx.measureText(t).width);
  bw += 16;
  ctx.fillStyle = 'rgba(20,10,12,.78)'; ctx.strokeStyle = 'rgba(217,180,90,.7)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.rect(-bw / 2, -84 - bh, bw, bh); ctx.fill(); ctx.stroke();
  lines.forEach((t, i) => {
    ctx.fillStyle = i === 0 ? '#f6e2a2' : i === 1 ? '#ffb35a' : '#e8ddc4';
    ctx.fillText(t, 0, -84 - bh + 17 + i * 15);
  });
  ctx.restore();
}
