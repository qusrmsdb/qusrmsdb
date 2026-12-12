/* ==============================================================
   render.js — 화면 그리기 (마지막에 로드)
   캔버스에 그리는 모든 코드: 바닥/구역 테마 · 몬스터 9종 · 기사 · 상점/드워프 · 샌드백 ·
   스킬 연출 · 이펙트 · 조이스틱 · 비네트. 게임 규칙은 없고 "모양"만 담당.
   디자인(색·모양·연출)을 바꿀 때 여는 파일.
   ============================================================== */
"use strict";

/* ---------- 그리기: 위치사수 영역 & 깃발 ---------- */
function drawTargetMark(mo, cx, cy){
  const sx = mo.x - cx, sy = mo.y - cy;
  ctx.save();
  ctx.strokeStyle = 'rgba(214,52,42,.9)'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
  ctx.beginPath(); ctx.ellipse(sx, sy + mo.r * .55, mo.r * 1.25, mo.r * .6, 0, 0, 6.3); ctx.stroke();
  ctx.restore();
}

// 칼 모양 (원점 = 손잡이 끝, 위쪽이 칼끝)
function swordPath(len, half){
  ctx.beginPath();
  ctx.moveTo(-half, 0); ctx.lineTo(-half, -len + half * 2.2); ctx.lineTo(0, -len);
  ctx.lineTo(half, -len + half * 2.2); ctx.lineTo(half, 0); ctx.closePath();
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

/* ---------- 그리기: 라이징슬래시 ---------- */
function drawSkillFloor(cx, cy){
  for (const s of swords) {
    const x = s.x - cx, y = s.y - cy;
    const a = s.t < 0 ? .5 : Math.max(0, 1 - s.t / SWORD_LIFE);   // 솟기 전에는 범위 예고
    ctx.fillStyle = 'rgba(190,20,20,' + (.28 * a) + ')';
    ctx.fillRect(x - CELL/2 + 3, y - CELL/2 + 3, CELL - 6, CELL - 6);
    ctx.strokeStyle = 'rgba(255,70,50,' + (.8 * a) + ')'; ctx.lineWidth = 1.5;
    ctx.strokeRect(x - CELL/2 + 3, y - CELL/2 + 3, CELL - 6, CELL - 6);
    if (s.t >= 0) {       // 갈라진 땅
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

/* ---------- 그리기: Storm Blade (칼날 꽃) ---------- */
function drawStormFloor(cx, cy){
  if (storm.left <= 0) return;
  const k = Math.min(1, storm.age / .45), ease = 1 - Math.pow(1 - k, 3), fade = Math.min(1, storm.left / .5);
  const R = STORM_BLADE.radius * ease;
  if (R < 4) return;
  const x = player.x - cx, y = player.y - cy;
  ctx.save();
  ctx.globalAlpha = fade;
  const gl = ctx.createRadialGradient(x, y, 4, x, y, R);
  gl.addColorStop(0, 'rgba(160,240,255,.34)'); gl.addColorStop(.7, 'rgba(60,170,255,.12)'); gl.addColorStop(1, 'rgba(40,120,255,0)');
  ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(x, y, R, 0, 6.3); ctx.fill();
  ctx.strokeStyle = 'rgba(140,225,255,.55)'; ctx.lineWidth = 1.4; ctx.setLineDash([8, 6]);
  ctx.lineDashOffset = -storm.spin * 30;
  ctx.beginPath(); ctx.arc(x, y, R, 0, 6.3); ctx.stroke();
  ctx.restore();
}
function drawStorm(cx, cy){
  if (storm.left <= 0) return;
  const k = Math.min(1, storm.age / .45), ease = 1 - Math.pow(1 - k, 3), fade = Math.min(1, storm.left / .5);
  const R = STORM_BLADE.radius * ease;
  if (R < 12) return;
  const nb = STORM_BLADE.blades;
  const layers = [
    { n: nb,                    len: R,       half: 8,   rot:  storm.spin,                           a: 1   },
    { n: nb,                    len: R * .64, half: 6,   rot: -storm.spin * 1.3 + Math.PI / nb,      a: .95 },
    { n: Math.max(3, nb >> 1),  len: R * .34, half: 4.5, rot:  storm.spin * 1.8,                     a: .9  },
  ];
  ctx.save();
  ctx.translate(player.x - cx, player.y - cy);
  for (const L of layers) {
    const bl = Math.max(L.half * 3, L.len - 12);
    for (let i = 0; i < L.n; i++) {
      const a = L.rot + i * Math.PI * 2 / L.n;
      ctx.save();
      ctx.rotate(a + Math.PI / 2); ctx.translate(0, -12);     // 중심에서 바깥쪽을 향해 뻗음
      ctx.globalAlpha = fade * L.a;
      ctx.shadowColor = '#4fd2ff'; ctx.shadowBlur = 12;
      const g = ctx.createLinearGradient(-L.half, 0, L.half, 0);
      g.addColorStop(0, '#0d4a78'); g.addColorStop(.5, '#b4f3ff'); g.addColorStop(1, '#2276b8');
      ctx.fillStyle = g; swordPath(bl, L.half); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(240,253,255,.85)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(0, -bl + 10); ctx.stroke();
      ctx.restore();
    }
  }
  // 꽃 중심의 빛
  ctx.globalAlpha = fade;
  const cg = ctx.createRadialGradient(0, 0, 1, 0, 0, 22);
  cg.addColorStop(0, 'rgba(255,255,255,.9)'); cg.addColorStop(.4, 'rgba(130,225,255,.55)'); cg.addColorStop(1, 'rgba(80,190,255,0)');
  ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(0, 0, 22, 0, 6.3); ctx.fill();
  ctx.restore();
}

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

function drawMonster(m, cx, cy){
  const th = THEME[TYPES.indexOf(m.t)], sx = m.x - cx, sy = m.y - cy, R = m.r * (m.king ? 2.6 : 1.9);
  const al = m.king ? .45 + .15 * Math.sin(performance.now()/260) : .24;
  const g = ctx.createRadialGradient(sx, sy + m.r*.5, 2, sx, sy + m.r*.5, R);
  g.addColorStop(0, m.king ? 'rgba(220,30,30,' + al + ')' : th.a + al + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy + m.r*.5, R, 0, 6.3); ctx.fill();
  drawMonsterBase(m, cx, cy);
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

function drawJoystick(){
  if (!input.active) {
    const hx = 96, hy = vh - 156;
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
