/* ==============================================================
   render-bell.js — 비연의 종 그리기 (게임 규칙 없이 "모양"만 담당. 규칙은 bell.js, 수치는 config.js BIYEON_BELL)
   · 바닥 푸른 빛무리 + 나무 받침대에 매달린 청동 종. 가만히 있을 땐 살짝 흔들리고, 울리면(bell.ringing) 크게 흔들리며 소리 파동 고리가 퍼짐
   · 가까이 가면 'Z : 종 울리기' 안내 글자 (맵 포털과 같은 방식)
   ============================================================== */
"use strict";

function drawBell(cx, cy){
  if (!bell || dungeon.on || mapNow() !== bell.map) return;
  const x = bell.x - cx, y = bell.y - cy;
  if (x < -140 || x > vw + 140 || y < -220 || y > vh + 120) return;
  const C = BIYEON_BELL, t = performance.now() / 1000;
  const near = !bell.ringing && Math.hypot(player.x - bell.x, player.y - bell.y) < C.near;
  const rt = bell.ringing ? bell.rt : 0;
  // 흔들림: 평소엔 아주 조금, 울리면 크게 (울림이 끝날수록 잦아듦)
  const swing = bell.ringing ? Math.sin(rt * 17) * .5 * Math.max(.25, 1 - rt / (C.ringTime * 1.3)) : Math.sin(t * 1.5) * .035;
  const glow = .7 + .3 * Math.sin(t * 2.2) + (bell.ringing ? .6 : 0);
  ctx.save();
  ctx.translate(x, y);

  // 바닥 그림자 + 푸른 빛무리
  ctx.fillStyle = 'rgba(0,0,0,.32)'; ctx.beginPath(); ctx.ellipse(0, 2, 40, 12, 0, 0, 6.3); ctx.fill();
  const gg = ctx.createRadialGradient(0, 0, 6, 0, 0, 78);
  gg.addColorStop(0, C.rgba + Math.min(.6, .3 * glow) + ')'); gg.addColorStop(1, C.rgba + '0)');
  ctx.fillStyle = gg; ctx.beginPath(); ctx.ellipse(0, 0, 78, 30, 0, 0, 6.3); ctx.fill();

  // 소리 파동 고리 (울릴 때 종 높이에서 퍼져 나감)
  if (bell.ringing && bell.pulses) for (const p0 of bell.pulses) {
    const a = rt - p0; if (a < 0 || a > 1.1) continue;
    ctx.strokeStyle = 'rgba(207,216,255,' + (.7 * (1 - a / 1.1)) + ')'; ctx.lineWidth = 3 * (1 - a / 1.1) + 1;
    ctx.beginPath(); ctx.ellipse(0, -48, 30 + a * 150, 20 + a * 100, 0, 0, 6.3); ctx.stroke();
  }

  // 나무 받침대: 기둥 두 개 + 가로대
  const W1 = '#6b4a2c', W2 = '#3d2815';
  for (const sx of [-30, 30]) {
    ctx.fillStyle = W2; ctx.fillRect(sx - 5, -92, 10, 94);
    ctx.fillStyle = W1; ctx.fillRect(sx - 5, -92, 4, 94);
  }
  ctx.fillStyle = W2; ctx.fillRect(-40, -98, 80, 11);
  ctx.fillStyle = W1; ctx.fillRect(-40, -98, 80, 4);

  // 종 (가로대 가운데에서 매달려 흔들림)
  ctx.save();
  ctx.translate(0, -88); ctx.rotate(swing);
  ctx.strokeStyle = '#2a1a0c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 12); ctx.stroke();   // 고리 끈
  const bg = ctx.createLinearGradient(-24, 0, 24, 0);
  bg.addColorStop(0, '#6e4a1c'); bg.addColorStop(.35, '#e2b25a'); bg.addColorStop(.55, '#f6dc94'); bg.addColorStop(1, '#6a4418');
  ctx.fillStyle = bg; ctx.strokeStyle = '#3a2610'; ctx.lineWidth = 2; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, 10); ctx.quadraticCurveTo(-10, 28, -20, 40); ctx.lineTo(-26, 52);
  ctx.quadraticCurveTo(0, 60, 26, 52); ctx.lineTo(20, 40); ctx.quadraticCurveTo(10, 28, 8, 10);
  ctx.quadraticCurveTo(0, 5, -8, 10); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(58,38,16,.55)'; ctx.lineWidth = 2;                                                           // 종 허리 띠 무늬
  ctx.beginPath(); ctx.moveTo(-17, 38); ctx.quadraticCurveTo(0, 44, 17, 38); ctx.stroke();
  ctx.fillStyle = 'rgba(207,216,255,' + (.35 * glow) + ')';                                                           // 푸른 기운이 감도는 광택
  ctx.beginPath(); ctx.ellipse(-8, 26, 3, 11, .15, 0, 6.3); ctx.fill();
  const cl = -swing * 1.6 + (bell.ringing ? Math.sin(rt * 17 + 2.6) * .35 : 0);                                         // 추(혀): 종과 반대로 더 크게 흔들림
  ctx.fillStyle = '#4a3016'; ctx.beginPath(); ctx.arc(Math.sin(cl) * 12, 55 + Math.cos(cl) * 3, 5, 0, 6.3); ctx.fill();
  ctx.restore();

  // 안내 글자
  ctx.font = '700 13px Hahmlet, serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  const txt = bell.ringing ? '…' : near ? 'Z : 종 울리기' : '낡은 종', ty = -116;
  ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(20,12,16,.8)'; ctx.strokeText(txt, 0, ty);
  ctx.fillStyle = near ? '#ffe9a8' : '#fff'; ctx.fillText(txt, 0, ty);
  ctx.restore();
}
