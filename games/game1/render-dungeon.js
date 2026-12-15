/* ==============================================================
   render-dungeon.js — 비밀 던전 방 · 포털 (화면 밖 포털 방향 화살표 UI 는 삭제됨)
   (게임 규칙 없이 "모양"만 담당. 규칙은 dungeon.js)
   ============================================================== */
"use strict";

/* 던전 방 바닥 — 던전 안에 있을 때만 그린다 */
function drawDungeonRoom(cx, cy){
  if (!dungeon.on) return;
  const R = DG_ROOM, x = R.x - cx, y = R.y - cy, th = THEME[dungeon.zone];
  ctx.fillStyle = '#0d0b12'; ctx.fillRect(0, 0, vw, vh);                              // 방 밖은 온통 어둠 (잔디가 안 보이게)
  ctx.fillStyle = '#1a1722'; ctx.fillRect(x, y, R.w, R.h);                             // 돌바닥
  ctx.strokeStyle = 'rgba(255,255,255,.05)'; ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i <= R.w; i += 90) { ctx.moveTo(x + i, y); ctx.lineTo(x + i, y + R.h); }
  for (let j = 0; j <= R.h; j += 90) { ctx.moveTo(x, y + j); ctx.lineTo(x + R.w, y + j); }
  ctx.stroke();
  const g = ctx.createRadialGradient(x + R.w * .6, y + R.h / 2, 40, x + R.w * .6, y + R.h / 2, R.w * .6);
  g.addColorStop(0, th.a + '.22)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(x, y, R.w, R.h);
  ctx.strokeStyle = th.a + '.9)'; ctx.lineWidth = 4; ctx.strokeRect(x, y, R.w, R.h);   // 벽
  ctx.font = '700 14px Hahmlet, serif'; ctx.textAlign = 'left'; ctx.lineJoin = 'round';
  const label = '비밀 던전 · ' + (dungeon.zone + 1) + '구역 ' + th.n;
  ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(20,12,16,.7)'; ctx.strokeText(label, x + 14, y + 26);
  ctx.fillStyle = '#fff'; ctx.fillText(label, x + 14, y + 26);
}

/* 포털 한 개: 바닥 소용돌이 + 위로 솟는 빛기둥 */
function drawPortal(p, cx, cy, rgba, label){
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
  // 안내 글자
  ctx.font = '700 13px Hahmlet, serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  const txt = near ? 'Z : ' + label : label, ty = y - 44;
  ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(20,12,16,.8)'; ctx.strokeText(txt, x, ty);
  ctx.fillStyle = near ? '#ffe9a8' : '#fff'; ctx.fillText(txt, x, ty);
}
function drawPortals(cx, cy){
  if (!dungeon.on) for (const p of mapPortalsHere()) drawPortal(p, cx, cy, p.rgba, p.label);   // 맵 포털 (다음 맵 · 이전 맵 — maps.js)
  if (!SECRET_DUNGEON.enabled) return;
  if (dungeon.on) { drawPortal(dungeon.exit, cx, cy, 'rgba(120,200,255,', '나가기'); return; }
  for (const p of dungeon.portals) if (p && Math.floor(p.zone / MAP_ZONES) === mapNow()) drawPortal(p, cx, cy, THEME[p.zone].a, '비밀 던전 입장');
}
