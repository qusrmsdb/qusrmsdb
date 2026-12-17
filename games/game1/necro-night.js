/* necro-night.js — ① 맵을 떠나면 보스·상호작용 소멸 ② 네크로맨서의 밤 ③ 맵 가장자리 망자들의 손아귀(즉사) */
"use strict";

const NECRO_NIGHT = {
  ground: .55,     // 바닥 어둠 (0~1)
  air: .25,        // 캐릭터·몬스터 위에 덮는 어둠 (화면 전체 동일)
  killDepth: 65,   // 가장자리에서 이 거리 안이면 즉사
  grace: 2.5,      // 등장 후 손이 다 올라오기까지(초) — 그동안은 안전
  portalKill: 68,  // 포털 중심에서 이 거리 안이면 즉사
};
let nightK = 0, nightAge = 0, nightMap = -1;

const nightOn = () => monsters.includes(necromancer) && mapNow() === necromancer.map;
const nightNearPortal = (x, y) => mapPortalsHere().some(p => !p.test && Math.hypot(x - p.x, y - p.y) < NECRO_NIGHT.portalKill);
/* 보스전 중에는 맵 포털 봉인 (비연 · 네크로맨서) */
const portalsLocked = () => fieldBusy() || nightOn();

function updateNecroNight(dt){
  const cm = mapNow();
  if (cm !== nightMap) {   // 맵이 바뀜 → 다른 맵의 보스·드랍 소멸
    if (bell && bell.map !== cm) bell = null;
    if (skull && skull.map !== cm) skull = null;
    if (pearl && pearl.map !== cm) pearl = null;
    if (duel.field && duel.field.map !== cm) fieldAbort('비연이 소멸했어요');
    if (monsters.includes(necromancer) && necromancer.map !== cm) { necroVanish(); necroBlast = null; nightK = 0; }
    nightMap = cm;
  }
  const on = nightOn();
  nightAge = on ? nightAge + dt : 0;
  nightK = Math.max(0, Math.min(1, nightK + (on ? dt / 1.5 : -dt / 1.2)));
  if (!on || nightAge < NECRO_NIGHT.grace || pdeath.on || playerHp.cur <= 0) return;
  const r = playRect();
  const d = Math.min(player.x - r.x, r.x + r.w - player.x, player.y - r.y, r.y + r.h - player.y);
  if (d < NECRO_NIGHT.killDepth || nightNearPortal(player.x, player.y)) {
    floaters.push({ x: player.x, y: player.y - 30, txt: '망자에게 끌려갔다!', life: 1.4, size: 20, col: '#c9a0ff' });
    shake = Math.max(shake, 18); playNecro('night_grab');
    hurtPlayer(playerHp.cur);
  }
}

/* 바닥 어둠 + 가장자리 손 (바닥 그림 뒤, 캐릭터 앞) */
function drawNecroNightGround(cx, cy){
  if (nightK <= 0) return;
  ctx.fillStyle = 'rgba(4,2,20,' + NECRO_NIGHT.ground * nightK + ')'; ctx.fillRect(0, 0, vw, vh);
  if (!nightOn()) return;
  const r = playRect(), T = performance.now() / 1000, rise = Math.min(1, nightAge / NECRO_NIGHT.grace);
  const D = NECRO_NIGHT.killDepth, step = lowSpec ? 90 : 52;
  // [시작x, 시작y, 진행x, 진행y, 길이, 손이 향하는 회전]
  const sides = [[r.x, r.y, 1, 0, r.w, Math.PI], [r.x, r.y + r.h, 1, 0, r.w, 0], [r.x, r.y, 0, 1, r.h, Math.PI / 2], [r.x + r.w, r.y, 0, 1, r.h, -Math.PI / 2]];
  for (const [sx, sy, ux, uy, len, rot] of sides) {
    const nx = Math.sin(rot), ny = -Math.cos(rot);   // 안쪽 방향
    const g = ctx.createLinearGradient(sx - cx, sy - cy, sx - cx + nx * D, sy - cy + ny * D);
    g.addColorStop(0, 'rgba(60,0,100,' + .85 * rise + ')'); g.addColorStop(1, 'rgba(60,0,100,0)');
    ctx.fillStyle = g;
    ctx.fillRect(Math.min(sx, sx + ux * len + nx * D) - cx, Math.min(sy, sy + uy * len + ny * D) - cy, ux ? len : D, uy ? len : D);
    for (let s = step / 2, i = 0; s < len; s += step, i++) {
      const x = sx + ux * s, y = sy + uy * s, px = x - cx, py = y - cy;
      if (px < -100 || px > vw + 100 || py < -100 || py > vh + 100) continue;
      const near = Math.max(0, 1 - Math.hypot(player.x - x, player.y - y) / 170);   // 가까우면 더 뻗고 움켜쥠
      const L = D * rise * (.8 + .2 * Math.sin(T * 2.2 + i * 1.9) + .35 * near);
      ctx.save(); ctx.translate(px, py); ctx.rotate(rot);
      drawNecroHand(0, 0, L, Math.sin(T * 1.6 + i * 2.3) * .3, near * (.5 + .5 * Math.sin(T * 8 + i)), rise, T, i);
      ctx.restore();
    }
  }
  // 포털을 둘러싼 손아귀 (닿으면 즉사)
  const K = NECRO_NIGHT.portalKill;
  for (const p of mapPortalsHere()) {
    if (p.test) continue;
    const x = p.x - cx, y = p.y - cy;
    if (x < -150 || x > vw + 150 || y < -150 || y > vh + 150) continue;
    const gr = ctx.createRadialGradient(x, y, 8, x, y, K);
    gr.addColorStop(0, 'rgba(10,0,20,.9)'); gr.addColorStop(1, 'rgba(90,20,150,' + .55 * rise + ')');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, K, 0, 6.3); ctx.fill();
    ctx.strokeStyle = 'rgba(255,80,200,' + (.5 + .3 * Math.sin(T * 6)) * rise + ')'; ctx.lineWidth = 2.5; ctx.stroke();
    const n = lowSpec ? 7 : 12;
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.2832, hx = x + Math.cos(a) * K, hy = y + Math.sin(a) * K;
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(a - Math.PI / 2);   // 손끝이 포털 중심을 향함
      drawNecroHand(0, 0, rise * (44 + 8 * Math.sin(T * 2.4 + i * 1.7)), Math.sin(T * 1.8 + i * 2) * .3, .25 + .25 * Math.sin(T * 5 + i), rise, T, i);
      ctx.restore();
    }
  }
}

/* 밤공기: 화면 전체를 고르게 어둡게 + 떠다니는 도깨비불 */
function drawNecroNightAir(cx, cy){
  if (nightK <= 0) return;
  ctx.fillStyle = 'rgba(3,0,16,' + NECRO_NIGHT.air * nightK + ')'; ctx.fillRect(0, 0, vw, vh);
  const T = performance.now() / 1000;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0, n = lowSpec ? 8 : 26; i < n; i++) {
    const x = (i * 197.3 + Math.sin(T * .5 + i) * 40) % vw, y = vh - ((i * 131.7 + T * (12 + i % 5 * 5)) % vh);
    ctx.fillStyle = 'rgba(140,110,255,' + nightK * (.25 + .2 * Math.sin(T * 3 + i)) + ')';
    ctx.beginPath(); ctx.arc(x, y, 1.5 + i % 3, 0, 6.3); ctx.fill();
  }
  ctx.restore();
}
