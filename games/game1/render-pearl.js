/* render-pearl.js — 진주와 불려 온 리자드맨 그리기 (규칙은 pearl.js) */
"use strict";

function drawPearl(cx, cy){
  if (!pearl || mapNow() !== pearl.map) return;
  const x = pearl.x - cx, y = pearl.y - cy;
  if (x < -100 || x > vw + 100 || y < -120 || y > vh + 100) return;
  const C = SEA_PEARL, t = performance.now() / 1000, glow = .75 + .25 * Math.sin(t * 2.4);
  const near = Math.hypot(player.x - pearl.x, player.y - pearl.y) < C.near;
  ctx.save(); ctx.translate(x, y);
  const g = ctx.createRadialGradient(0, -10, 3, 0, -10, 52);
  g.addColorStop(0, C.rgba + (.7 * glow) + ')'); g.addColorStop(1, C.rgba + '0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -10, 52, 0, 6.3); ctx.fill();
  // 벌어진 조개
  ctx.fillStyle = '#d9a48c'; ctx.strokeStyle = '#6a3a2c'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(0, 2, 24, 10, 0, 0, 6.3); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f6ddce'; ctx.beginPath(); ctx.ellipse(0, 0, 19, 7, 0, 0, 6.3); ctx.fill();
  const L = pearl.lizard;
  if (!L || !L.arrived || L.wait < SEA_PEARL.reachSec) drawPearlOrb(0, -10);   // 리자드맨이 집기 전까지만 바닥에
  if (L) {   // 이름표는 몬스터에 가리지 않게 여기(위 레이어)에서
    const ly = L.y - pearl.y + 74;
    ctx.font = '700 13px Hahmlet, serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(20,12,16,.85)'; ctx.strokeText('홀린 리자드맨', L.x - pearl.x, ly);
    ctx.fillStyle = '#9fe8dc'; ctx.fillText('홀린 리자드맨', L.x - pearl.x, ly);
  }
  if (!pearl.lizard) {
    const txt = near ? 'Z : 만져보기' : '진주';
    ctx.font = '700 13px Hahmlet, serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(20,12,16,.85)'; ctx.strokeText(txt, 0, -36);
    ctx.fillStyle = near ? '#e8f6ff' : '#fff'; ctx.fillText(txt, 0, -36);
  }
  ctx.restore();
}

function drawPearlOrb(x, y){
  const p = ctx.createRadialGradient(x - 4, y - 4, 1, x, y, 12);
  p.addColorStop(0, '#ffffff'); p.addColorStop(.6, '#dcecf6'); p.addColorStop(1, '#8fa6c4');
  ctx.fillStyle = p; ctx.beginPath(); ctx.arc(x, y, 11, 0, 6.3); ctx.fill(); ctx.strokeStyle = '#5a708c'; ctx.lineWidth = 1; ctx.stroke();
}

/* 불려 온 리자드맨 (맨손) — 걸어와서 진주를 머리 위로 들어 올리는 의식 */
function drawPearlLizard(cx, cy){
  const L = pearl && pearl.lizard;
  if (!L) return;
  const C = SEA_PEARL, t = TYPES.find(k => k.key === 'lizardman'), R = 32, now = performance.now();
  const ease = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  const mix = (a, b, k) => a + (b - a) * k;
  const reach = L.arrived ? ease(L.wait / C.reachSec) : 0, lift = L.arrived ? ease((L.wait - C.reachSec) / C.liftSec) : 0;
  const hand = { x: mix(mix(.98, .38, reach), .4, lift), y: mix(mix(.5, 1.08, reach), -1.28, lift) };   // 손 위치 (R 배수)
  const rite = lift >= 1, holding = L.arrived && L.wait >= C.reachSec;
  const orbY = mix(C.stopDist - 10, -1.45 * R, lift);
  ctx.save(); ctx.translate(L.x - cx, L.y - cy);
  ctx.globalAlpha = Math.min(1, (now - L.born) / 600);   // 서서히 나타남
  ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(0, R * .9, R * 1.2, R * .36, 0, 0, 6.3); ctx.fill();
  if (rite) {   // 의식 마법진: 번지는 고리 + 도는 점 + 빛기둥
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) {
      const p = (now / 1600 + i / 3) % 1;
      ctx.strokeStyle = C.rgba + ((1 - p) * .9).toFixed(3) + ')';
      ctx.beginPath(); ctx.ellipse(0, R * .9, R * (1.2 + p * 2.6), R * (.4 + p * .9), 0, 0, 6.3); ctx.stroke();
    }
    ctx.fillStyle = C.rgba + '.95)';
    for (let i = 0; i < 8; i++) { const a = now / 900 + i * Math.PI / 4; ctx.beginPath(); ctx.arc(Math.cos(a) * R * 1.9, R * .9 + Math.sin(a) * R * .65, 2.6, 0, 6.3); ctx.fill(); }
    const g = ctx.createLinearGradient(0, orbY - 190, 0, orbY);
    g.addColorStop(0, C.rgba + '0)'); g.addColorStop(1, C.rgba + (.5 + .15 * Math.sin(now / 200)) + ')');
    ctx.fillStyle = g; ctx.fillRect(-14, orbY - 190, 28, 190);
  }
  MONSTER_ART.lizardman(R, t, now, 0, !lowSpec, hand);
  if (holding) {
    const gr = 26 + lift * 22 + (rite ? Math.sin(now / 180) * 6 : 0);
    const g = ctx.createRadialGradient(0, orbY, 4, 0, orbY, gr);
    g.addColorStop(0, C.rgba + '.85)'); g.addColorStop(1, C.rgba + '0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, orbY, gr, 0, 6.3); ctx.fill();
    drawPearlOrb(0, orbY);
  }
  ctx.restore();
}
