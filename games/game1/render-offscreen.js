/* render-offscreen.js — 종·해골이 화면 밖(또는 다른 맵)에 있으면 위치 알림 UI. main.js 가 drawBossHud 뒤에 호출 */
"use strict";

function drawOffscreenMarks(){
  
  offMark(typeof bell !== 'undefined' && bell, '종', '#cfd8ff', 0);
  offMark(typeof skull !== 'undefined' && skull, '해골', '#d6ffe0', 1);
  offMark(typeof pearl !== 'undefined' && pearl, '진주', '#e8f6ff', 2);
}

function offMark(o, name, color, row){
  if (!o) return;
  const same = mapNow() === o.map;
  const sx = (o.x - camX) * zoom, sy = (o.y - 30 - camY) * zoom;
  if (same && sx >= 0 && sx <= vw && sy >= 0 && sy <= vh - uiH) return;   // 화면에 보이면 숨김
  let x = vw / 2, y = (bossHud.shown ? Math.max(130, bossHudLayout().bottom + 40) : 130) + row * 58, a = null, label = name + ' · ' + (o.zone + 1) + '구역 (다른 맵)';
  if (same) {                                   // 같은 맵: 화면 가장자리에 방향 화살표 + 거리
    const cx = vw / 2, cy = (vh - uiH) / 2, dx = sx - cx, dy = sy - cy;
    const k = Math.min(Math.max(20, cx - 70) / Math.abs(dx || 1e-6), Math.max(20, cy - 70) / Math.abs(dy || 1e-6));
    x = cx + dx * k; y = cy + dy * k; a = Math.atan2(dy, dx);
    label = name + ' ' + Math.round(Math.hypot(o.x - player.x, o.y - player.y) / 10) + 'm';
  }
  ctx.save();
  ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(label).width + 20;
  ctx.fillStyle = 'rgba(10,12,20,.82)'; ctx.strokeStyle = color; ctx.lineWidth = 2;
  ctx.fillRect(x - w / 2, y - 13, w, 26); ctx.strokeRect(x - w / 2, y - 13, w, 26);
  ctx.fillStyle = color; ctx.fillText(label, x, y + 1);
  if (a !== null) {
    ctx.translate(x + Math.cos(a) * 34, y + Math.sin(a) * 34); ctx.rotate(a);
    const p = 1 + .15 * Math.sin(performance.now() / 180); ctx.scale(p, p);
    ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-8, -10); ctx.lineTo(-8, 10); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
