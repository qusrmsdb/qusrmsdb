/* ==============================================================
   render-skull.js — 고블린 동굴의 해골 그리기 (게임 규칙 없이 "모양"만 담당. 규칙은 skull.js, 수치는 config-necro.js SKULL_REMAINS)
   · 바닥 연둣빛 기운 + 뼈 몇 조각 위에 놓인 해골. 가까이 가면 'Z : 두들겨보기' 안내 글자 (종과 같은 방식)
   · 두들기면(skull.knockAt) 해골이 잠깐 흔들리고, 머리 위에 '해골을 두들겨본다...' 글자가 한 자씩 나타났다가 사라짐
   ============================================================== */
"use strict";

/* 무덤: 몬스터가 있던 자리의 비석 (구역왕은 2배 크기). sx, sy 는 화면 좌표 */
function drawGrave(v, sx, sy){
  const s = v.r / 15;
  ctx.save(); ctx.translate(sx, sy); ctx.scale(s, s);
  ctx.fillStyle = '#3a2c1e'; ctx.beginPath(); ctx.ellipse(0, 13, 19, 7, 0, 0, 6.3); ctx.fill();   // 흙더미
  ctx.fillStyle = '#8b8e93'; ctx.strokeStyle = '#2b2d31'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-11, 12); ctx.lineTo(-11, -8); ctx.arc(0, -8, 11, Math.PI, 0); ctx.lineTo(11, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#3f4247'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(0, 3); ctx.moveTo(-6, -7); ctx.lineTo(6, -7); ctx.stroke();   // 십자가
  ctx.restore();
}

function drawSkull(cx, cy){
  if (!skull || mapNow() !== skull.map) return;
  const x = skull.x - cx, y = skull.y - cy;
  if (x < -120 || x > vw + 120 || y < -160 || y > vh + 100) return;
  const C = SKULL_REMAINS, t = performance.now() / 1000;
  const near = Math.hypot(player.x - skull.x, player.y - skull.y) < C.near;
  const glow = .7 + .3 * Math.sin(t * 2.0);
  const bob = Math.sin(t * 1.6) * 1.5;
  const ka = (performance.now() - skull.knockAt) / 1000;            // 두들긴 뒤 지난 시간(초)
  const shk = ka >= 0 && ka < .4 ? Math.sin(ka * 50) * 4 * (1 - ka / .4) : 0;   // 두들길 때 좌우 흔들림
  const showText = ka >= 0 && ka < C.textSec;
  ctx.save();
  ctx.translate(x, y);

  // 바닥 그림자 + 연둣빛 기운
  ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(0, 2, 30, 9, 0, 0, 6.3); ctx.fill();
  const gg = ctx.createRadialGradient(0, 0, 4, 0, 0, 62);
  gg.addColorStop(0, C.rgba + Math.min(.55, .3 * glow) + ')'); gg.addColorStop(1, C.rgba + '0)');
  ctx.fillStyle = gg; ctx.beginPath(); ctx.ellipse(0, 0, 62, 24, 0, 0, 6.3); ctx.fill();

  // 흩어진 뼈 조각
  ctx.strokeStyle = '#cfc8ac'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-30, -2); ctx.lineTo(-10, 4); ctx.moveTo(14, 5); ctx.lineTo(34, -1); ctx.moveTo(-18, 8); ctx.lineTo(8, 10); ctx.stroke();
  ctx.strokeStyle = 'rgba(60,54,36,.55)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-30, -2); ctx.lineTo(-10, 4); ctx.moveTo(14, 5); ctx.lineTo(34, -1); ctx.stroke();

  // 해골 (머리뼈 + 눈구멍 + 코 + 이빨)
  ctx.translate(shk, -16 + bob);
  const g = ctx.createRadialGradient(-5, -12, 3, 0, -4, 28);
  g.addColorStop(0, '#fbf8ec'); g.addColorStop(.65, '#d9d2b8'); g.addColorStop(1, '#8d866c');
  ctx.fillStyle = g; ctx.strokeStyle = '#4d4836'; ctx.lineWidth = 2; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -26); ctx.bezierCurveTo(-26, -26, -34, -4, -26, 8); ctx.lineTo(-18, 14); ctx.lineTo(-18, 20);
  ctx.quadraticCurveTo(-18, 24, -13, 24); ctx.lineTo(13, 24); ctx.quadraticCurveTo(18, 24, 18, 20); ctx.lineTo(18, 14); ctx.lineTo(26, 8);
  ctx.bezierCurveTo(34, -4, 26, -26, 0, -26); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#120f0a';
  ctx.beginPath(); ctx.ellipse(-10, -4, 7.5, 8.5, 0, 0, 6.3); ctx.ellipse(10, -4, 7.5, 8.5, 0, 0, 6.3); ctx.fill();
  ctx.fillStyle = 'rgba(157,255,182,' + (.55 + .35 * glow) + ')';
  ctx.beginPath(); ctx.arc(-10, -2, 2.4, 0, 6.3); ctx.arc(10, -2, 2.4, 0, 6.3); ctx.fill();
  ctx.fillStyle = '#120f0a'; ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(-4, 13); ctx.lineTo(4, 13); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#4d4836'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-12, 19); ctx.lineTo(12, 19); ctx.moveTo(-6, 15); ctx.lineTo(-6, 24); ctx.moveTo(0, 15); ctx.lineTo(0, 24); ctx.moveTo(6, 15); ctx.lineTo(6, 24); ctx.stroke();
  ctx.translate(-shk, 16 - bob);

  // 글자: 두들긴 직후엔 머리 위에 문구(한 자씩 나타났다가 끝에서 서서히 사라짐), 아니면 안내 글자
  ctx.font = '700 13px Hahmlet, serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  if (showText) {
    const chars = Array.from(C.text), n = Math.min(chars.length, Math.floor(ka * 1000 / C.typeMs) + 1);
    const fade = Math.min(1, (C.textSec - ka) / .5);
    ctx.font = '700 16px Hahmlet, serif'; ctx.globalAlpha = Math.max(0, fade);
    const txt = chars.slice(0, n).join('');
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(20,12,16,.85)'; ctx.strokeText(txt, 0, -66);
    ctx.fillStyle = '#d6ffe0'; ctx.fillText(txt, 0, -66);
    ctx.globalAlpha = 1;
  } else {
    const txt = near ? 'Z : 두들겨보기' : '해골', ty = -62;
    ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(20,12,16,.8)'; ctx.strokeText(txt, 0, ty);
    ctx.fillStyle = near ? '#d6ffe0' : '#fff'; ctx.fillText(txt, 0, ty);
  }
  ctx.restore();
}
