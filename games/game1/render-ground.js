/* ==============================================================
   render-ground.js — 바닥/구역 테마 · 위치사수 표시 · 깃발 · 바닥 아이템
   (render.js에서 분리됨. 게임 규칙 없이 "모양"만 담당)
   ============================================================== */
"use strict";

/* ---------- 그리기: 바탕 ---------- */
const THEME = [
  {n:'썩은 숲',c:'rgba(18,34,16,.55)',a:'rgba(120,170,70,'},{n:'독 늪',c:'rgba(10,38,40,.6)',a:'rgba(60,200,170,'},
  {n:'고블린 소굴',c:'rgba(34,32,12,.58)',a:'rgba(200,190,60,'},{n:'망자의 묘지',c:'rgba(28,30,40,.62)',a:'rgba(150,170,220,'},
  {n:'핏빛 황무지',c:'rgba(50,16,12,.6)',a:'rgba(220,90,50,'},{n:'무너진 폐허',c:'rgba(34,28,46,.6)',a:'rgba(170,130,230,'},
  {n:'골렘 광산',c:'rgba(36,34,30,.62)',a:'rgba(210,170,100,'},{n:'저주받은 첨탑',c:'rgba(20,16,30,.68)',a:'rgba(230,60,70,'},
  {n:'화산 용둥지',c:'rgba(70,16,6,.66)',a:'rgba(255,130,30,'}];
function drawGround(cx, cy){
  ctx.save();
  ctx.translate(-cx % 180, -cy % 180);
  ctx.fillStyle = grassPattern;
  ctx.fillRect(-180, -180, vw + 360, vh + 360);
  ctx.restore();

  for (let i = 0; i < ZONES; i++) {
    const b = blockOrigin(i), th = THEME[i];
    const x = b.x - cx, y = b.y - cy;
    if (x > vw || x + BLOCK < 0 || y > vh || y + BLOCK < 0) continue;
    ctx.fillStyle = th.a + '.26)'; ctx.fillRect(x, y, BLOCK, BLOCK);
    const zg = ctx.createRadialGradient(x+BLOCK/2, y+BLOCK/2, 40, x+BLOCK/2, y+BLOCK/2, BLOCK*.7);
    zg.addColorStop(0, th.a + '.2)'); zg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = zg; ctx.fillRect(x, y, BLOCK, BLOCK);
    ctx.strokeStyle = 'rgba(30,24,16,.45)'; ctx.lineWidth = 3; ctx.strokeRect(x + 1.5, y + 1.5, BLOCK - 3, BLOCK - 3);
    ctx.strokeStyle = th.a + '.95)'; ctx.lineWidth = 1.4; ctx.strokeRect(x + 3, y + 3, BLOCK - 6, BLOCK - 6);
    const label = (i + 1) + '구역 · ' + th.n;
    ctx.font = '700 14px Hahmlet, serif'; ctx.textAlign = 'left'; ctx.lineJoin = 'round';
    const lx = Math.max(x + 12, Math.min(12, x + BLOCK - 170));
    ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(20,12,16,.7)'; ctx.strokeText(label, lx, y + 24);
    ctx.fillStyle = '#fff'; ctx.fillText(label, lx, y + 24);
  }

  for (const p of props) {
    const sx = p.x - cx, sy = p.y - cy;
    if (sx < -50 || sx > vw + 50 || sy < -50 || sy > vh + 50) continue;
    if (p.k === 'rock') {
      ctx.fillStyle = 'rgba(112,114,106,.95)';
      ctx.beginPath(); ctx.ellipse(sx, sy, 6.4*p.s, 4.6*p.s, 0, 0, 6.3); ctx.fill();
      ctx.fillStyle = 'rgba(190,192,182,.8)';
      ctx.beginPath(); ctx.ellipse(sx - 1.6*p.s, sy - 1.6*p.s, 3.4*p.s, 2.2*p.s, 0, 0, 6.3); ctx.fill();
    } else if (p.k === 'bush') {
      ctx.fillStyle = 'rgba(40,98,36,.95)';
      ctx.beginPath(); ctx.ellipse(sx, sy, 10*p.s, 7*p.s, 0, 0, 6.3); ctx.fill();
      ctx.fillStyle = 'rgba(66,140,54,.9)';
      ctx.beginPath(); ctx.ellipse(sx - 2*p.s, sy - 2.2*p.s, 6*p.s, 4.4*p.s, 0, 0, 6.3); ctx.fill();
      ctx.fillStyle = 'rgba(120,190,92,.75)';
      ctx.beginPath(); ctx.ellipse(sx + 2.2*p.s, sy - 1*p.s, 3.4*p.s, 2.4*p.s, 0, 0, 6.3); ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(40,104,34,.75)'; ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = -1; i <= 1; i++) { ctx.moveTo(sx + i*3, sy); ctx.lineTo(sx + i*4, sy - 7*p.s); }
      ctx.stroke();
    }
  }
}

/* ---------- 그리기: 위치사수 영역 & 깃발 ---------- */
function drawTargetMark(mo, cx, cy){
  const sx = mo.x - cx, sy = mo.y - cy;
  ctx.save();
  ctx.strokeStyle = 'rgba(214,52,42,.9)'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
  ctx.beginPath(); ctx.ellipse(sx, sy + mo.r * .55, mo.r * 1.25, mo.r * .6, 0, 0, 6.3); ctx.stroke();
  ctx.restore();
}

function drawFlag(cx, cy){
  if (!auto || !flag) return;
  const x = flag.x - cx, y = flag.y - cy;
  const wave = Math.sin(performance.now() * 0.006) * 2.2;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,.3)';
  ctx.beginPath(); ctx.ellipse(x, y + 3, 9, 3.6, 0, 0, Math.PI*2); ctx.fill();
  ctx.strokeStyle = '#d8dee8'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y + 2); ctx.lineTo(x, y - 30); ctx.stroke();
  ctx.fillStyle = '#e63946';
  ctx.beginPath();
  ctx.moveTo(x + 1, y - 29);
  ctx.quadraticCurveTo(x + 11, y - 27 + wave, x + 21, y - 23 + wave * 0.6);
  ctx.quadraticCurveTo(x + 11, y - 19 + wave, x + 1, y - 16);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#9b1c26'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = '#f6d167';
  ctx.beginPath(); ctx.arc(x, y - 31, 2.5, 0, Math.PI*2); ctx.fill();
  ctx.restore();
}

function drawGroundItems(cx, cy){
  const now = performance.now();
  for (const it of ground) {
    const sx = it.x - cx, sy = it.y - cy;
    if (sx < -30 || sx > vw + 30 || sy < -30 || sy > vh + 30) continue;
    const bob = Math.sin(now / 300 + it.x) * 1.8;
    const gl = ctx.createRadialGradient(sx, sy, 1, sx, sy, 20);
    gl.addColorStop(0, 'rgba(255,225,120,.6)'); gl.addColorStop(1, 'rgba(255,225,120,0)');
    ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(sx, sy, 20, 0, 6.3); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(sx, sy + 8, 7, 2.6, 0, 0, 6.3); ctx.fill();
    if (isWeapon(it.id)) {
      ctx.save();
      ctx.translate(sx - 7, sy + 7 + bob); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#6b4a2a'; ctx.fillRect(-1.6, -2, 3.2, 6);
      ctx.fillStyle = '#d9b45a'; ctx.fillRect(-5, -4, 10, 2.6);
      ctx.translate(0, -4);
      ctx.fillStyle = WEAPONS[it.id].color; swordPath(17, 2.6); ctx.fill();
      ctx.strokeStyle = 'rgba(20,10,14,.85)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.restore();
    } else {
      const g = ctx.createRadialGradient(sx - 2, sy - 2 + bob, 1, sx, sy + bob, 9);
      g.addColorStop(0, '#fff0b0'); g.addColorStop(.6, '#d9a93a'); g.addColorStop(1, '#8c6a1e');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy + bob, 8, 0, 6.3); ctx.fill();
      ctx.strokeStyle = 'rgba(110,76,12,.9)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#6b4a0a'; ctx.font = '700 9px Pretendard, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(MISC_ITEMS[it.id].label, sx, sy + bob + .5);
      ctx.textBaseline = 'alphabetic';
    }
    if (it.n > 1) {
      ctx.font = '700 10px Pretendard, sans-serif'; ctx.textAlign = 'left';
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.8)'; ctx.strokeText('×' + it.n, sx + 6, sy + 12);
      ctx.fillStyle = '#fff'; ctx.fillText('×' + it.n, sx + 6, sy + 12);
    }
  }
}
