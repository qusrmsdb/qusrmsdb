/* ==============================================================
   render-ground.js — 바닥/구역 테마 · 위치사수 표시 · 깃발 · 바닥 아이템
   (render.js에서 분리됨. 게임 규칙 없이 "모양"만 담당)
   ============================================================== */
"use strict";

/* ---------- 그리기: 바탕 ---------- */
/* 구역 테마 — TYPES(world.js)와 같은 순서 (n: 구역 이름 · c: 바닥색 · a: 테두리/오라 색) */
const THEME = [
  {n:'독 늪',c:'rgba(10,38,40,.6)',a:'rgba(60,200,170,'},          // 1  슬라임
  {n:'썩은 숲',c:'rgba(18,34,16,.55)',a:'rgba(120,170,70,'},       // 2  멧돼지
  {n:'달빛 설원',c:'rgba(20,32,48,.6)',a:'rgba(130,200,255,'},     // 3  늑대
  {n:'고블린 소굴',c:'rgba(34,32,12,.58)',a:'rgba(200,190,60,'},   // 4  고블린
  {n:'망자의 묘지',c:'rgba(28,30,40,.62)',a:'rgba(150,170,220,'},  // 5  스켈레톤
  {n:'역병의 마을',c:'rgba(30,38,18,.62)',a:'rgba(150,190,80,'},   // 6  좀비
  {n:'거북 모래톱',c:'rgba(60,80,40,.4)',a:'rgba(80,150,80,'},    // 7  거북이
  {n:'리자드맨 갯바위',c:'rgba(20,70,66,.45)',a:'rgba(30,140,140,'}, // 8  리자드맨
  {n:'바다뱀 여울',c:'rgba(16,44,80,.5)',a:'rgba(40,110,190,'},    // 9  바다뱀
  {n:'식인 고개',c:'rgba(46,34,18,.6)',a:'rgba(200,150,90,'},      // 10 오우거
  {n:'골렘 광산',c:'rgba(36,34,30,.62)',a:'rgba(210,170,100,'},    // 11 골렘
  {n:'저주받은 첨탑',c:'rgba(20,16,30,.68)',a:'rgba(230,60,70,'},  // 12 가고일
  {n:'죽음의 서고',c:'rgba(16,14,40,.68)',a:'rgba(120,120,255,'},  // 13 리치
  {n:'불타는 지옥문',c:'rgba(56,8,24,.68)',a:'rgba(255,50,110,'},  // 14 데몬
  {n:'화산 용둥지',c:'rgba(70,16,6,.66)',a:'rgba(255,130,30,'}];   // 15 드래곤
function drawGround(cx, cy){
  if (inSurface()) { drawSurfaceGround(cx, cy); return; }
  ctx.save();
  ctx.translate(-cx % 180, -cy % 180);
  ctx.fillStyle = grassPattern;
  ctx.fillRect(-180, -180, vw + 360, vh + 360);
  ctx.restore();

  // 맵 바탕 색 덧칠 · 가장자리 · 맵 제목 (맵마다 분위기가 다르게 — config.js MAPS.tint)
  for (let m = 0; m < MAP_COUNT; m++) {
    const R = mapRect(m), x = R.x - cx, y = R.y - cy;
    if (x > vw || x + R.w < 0 || y > vh || y + R.h < 0) continue;
    if (MAPS[m].sea) drawCoast(m, cx, cy);
    if (MAPS[m].tint) { ctx.fillStyle = MAPS[m].tint; ctx.fillRect(x, y, R.w, R.h); }
    ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 10; ctx.strokeRect(x + 5, y + 5, R.w - 10, R.h - 10);
    const title = (m + 1) + '번 맵 · ' + MAPS[m].name;
    ctx.font = '700 30px Hahmlet, serif'; ctx.textAlign = 'left'; ctx.lineJoin = 'round';
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(20,12,16,.75)'; ctx.strokeText(title, x + GRID_X, 90 - cy);
    ctx.fillStyle = '#fff3d0'; ctx.fillText(title, x + GRID_X, 90 - cy);
  }

  for (let i = 0; i < ZONES; i++) {
    const b = blockOrigin(i), th = THEME[i];
    const x = b.x - cx, y = b.y - cy;
    if (x > vw || x + BLOCK < 0 || y > vh || y + BLOCK < 0) continue;
    ctx.fillStyle = th.a + '.26)'; ctx.fillRect(x, y, BLOCK, BLOCK);
    if (!lowSpec) {   // 저사양이면 구역 가운데 빛 번짐 생략
      const zg = ctx.createRadialGradient(x+BLOCK/2, y+BLOCK/2, 40, x+BLOCK/2, y+BLOCK/2, BLOCK*.7);
      zg.addColorStop(0, th.a + '.2)'); zg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = zg; ctx.fillRect(x, y, BLOCK, BLOCK);
    }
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
    if (['pebble','shell','starfish','driftwood','reed'].includes(p.k)) drawCoastProp(p, sx, sy);
    else if (p.k === 'rock') {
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

function matGlow(hex, a){   // '#rrggbb' + 투명도 → rgba 문자열 (재료 아이템 바닥 빛)
  const n = parseInt(hex.slice(1), 16);
  return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + Math.max(0, a) + ')';
}
function drawGroundItems(cx, cy){
  const now = performance.now();
  for (const it of ground) {
    const sx = it.x - cx, sy = it.y - cy;
    if (sx < -30 || sx > vw + 30 || sy < -30 || sy > vh + 30) continue;
    const bob = Math.sin(now / 300 + it.x) * 1.8;
    const wArt = isWeapon(it.id) && WEAPON_ART[WEAPONS[it.id].art] ? WEAPON_ART[WEAPONS[it.id].art] : null;   // 그림이 있는 장비(비연의 수리검)
    const mat = wArt ? { color: WEAPONS[it.id].color, layers: wArt } : !isWeapon(it.id) && MISC_ITEMS[it.id].art && MAT_ART[MISC_ITEMS[it.id].art] ? { color: MISC_ITEMS[it.id].color, layers: MAT_ART[MISC_ITEMS[it.id].art] } : null;   // 재료 아이템·그림 장비: 그림 + 고유 색 빛
    const gl = ctx.createRadialGradient(sx, sy, 1, sx, sy, mat ? 26 : 20);
    if (mat) { gl.addColorStop(0, matGlow(mat.color, .55 + .2 * Math.sin(now / 260 + it.x))); gl.addColorStop(1, matGlow(mat.color, 0)); }
    else { gl.addColorStop(0, 'rgba(255,225,120,.6)'); gl.addColorStop(1, 'rgba(255,225,120,0)'); }
    ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(sx, sy, mat ? 26 : 20, 0, 6.3); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(sx, sy + 8, 7, 2.6, 0, 0, 6.3); ctx.fill();
    if (isWeapon(it.id) && !wArt) {
      ctx.save();
      ctx.translate(sx - 7, sy + 7 + bob); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#6b4a2a'; ctx.fillRect(-1.6, -2, 3.2, 6);
      ctx.fillStyle = '#d9b45a'; ctx.fillRect(-5, -4, 10, 2.6);
      ctx.translate(0, -4);
      ctx.fillStyle = WEAPONS[it.id].color; swordPath(17, 2.6); ctx.fill();
      ctx.strokeStyle = 'rgba(20,10,14,.85)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.restore();
    } else if (mat) {
      ctx.save(); ctx.translate(sx - 11, sy - 12 + bob); ctx.scale(.7, .7);   // 32x32 벡터 그림을 약 22px 로
      for (const l of mat.layers) {
        const P = new Path2D(l.d); ctx.globalAlpha = 1;
        if (l.fill !== 'none') { ctx.globalAlpha = l.fo != null ? l.fo : 1; ctx.fillStyle = l.fill; ctx.fill(P); }
        if (l.stroke) { ctx.globalAlpha = l.so != null ? l.so : 1; ctx.strokeStyle = l.stroke; ctx.lineWidth = l.sw || 1; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.setLineDash(l.dash ? l.dash.split(' ').map(Number) : []); ctx.stroke(P); }
      }
      ctx.setLineDash([]); ctx.globalAlpha = 1; ctx.restore();
      const tw = (now / 520 + it.x * .13) % 1;   // 반짝임: 위로 올라가며 사라지는 작은 빛
      ctx.fillStyle = matGlow('#ffffff', .8 * (1 - tw)); ctx.beginPath(); ctx.arc(sx + 7 * Math.sin(it.x), sy - 6 - tw * 14 + bob, 1.6 * (1 - tw) + .4, 0, 6.3); ctx.fill();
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
