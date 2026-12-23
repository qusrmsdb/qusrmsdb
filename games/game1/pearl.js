/* ==============================================================
   pearl.js — 고요한 해안가의 진주 (몬스터 처치 → 확률로 진주 → Z 로 만지면 진주 위쪽에 리자드맨이 소환되어 걸어옴)
   · 종(bell.js)·해골(skull.js)과 같은 방식: 진주는 한 번에 하나, 상태는 저장하지 않음. 그리기는 render-pearl.js, 수치는 config-map.js SEA_PEARL
   · 불려 온 리자드맨(pearl.lizard)은 monsters/targets 에 넣지 않으므로 공격·자동사냥 대상이 아님
   · 호출 위치: combat.js(pearlKill) · input.js(pearlInteract / pearlTapAt) · main.js(updatePearl · drawPearl · drawPearlLizard)
   ============================================================== */
"use strict";

let pearl = null;   // {x, y, zone, map, born, lizard:null | {x, y, arrived, wait}}

function spawnPearl(){
  const C = SEA_PEARL, map = C.map;
  const z = map * MAP_ZONES + Math.floor(Math.random() * MAP_ZONES), b = blockOrigin(z), E = C.edge;
  pearl = { x: b.x + E + Math.random() * (BLOCK - E * 2), y: b.y + E + Math.random() * (BLOCK - E * 2), zone: z, map, born: performance.now(), lizard: null };
  toast((z + 1) + '구역에 진주가 나타났어요!');
  callout('진주가 나타났다!', '#e8f6ff');
  play('levelup', .3);
}

function pearlKill(m){
  const C = SEA_PEARL;
  if (!C.enabled || m.temp || m.bossId || m.map !== C.map) return;
  if (state.lvl < C.minLevel) return;   // 해금 레벨 전에는 굴리지 않음
  if (pearl || duel.field) return;
  if (Math.random() < (devOn() ? 1 : m.king ? C.kingRate : C.dropRate)) spawnPearl();   // 개발자 모드면 100%
}

/* Z: 진주 가까이면 리자드맨 소환. 만졌으면 true */
function pearlInteract(){
  if (!SEA_PEARL.enabled || !pearl || pearl.lizard || fieldBusy() || mapNow() !== pearl.map) return false;
  if (Math.hypot(player.x - pearl.x, player.y - pearl.y) >= SEA_PEARL.near) return false;
  pearl.lizard = { x: pearl.x, y: pearl.y - SEA_PEARL.spawnDist, born: performance.now(), arrived: false, wait: 0 };   // 진주 바로 위쪽에 소환
  addBurst(pearl.lizard.x, pearl.lizard.y, 1.6);
  callout('무언가 진주에 이끌려 온다…', '#9fe8dc');
  toast('진주 위쪽에 리자드맨이 나타났어요');
  play('levelup', .5);
  return true;
}
function pearlTapAt(wx, wy){
  if (!SEA_PEARL.enabled || !pearl || pearl.lizard || fieldBusy() || mapNow() !== pearl.map) return false;
  if (Math.hypot(wx - pearl.x, wy - (pearl.y - 12)) < 60) { if (!pearlInteract()) say('진주에 더 가까이 가세요'); return true; }
  return false;
}

/* 매 프레임 (main.js) */
function updatePearl(dt, now){
  if (!pearl) return;
  const C = SEA_PEARL, L = pearl.lizard;
  if (!C.enabled) { pearl = null; return; }
  if (!L) {
    if (C.seconds > 0 && now - pearl.born > C.seconds * 1000) { pearl = null; toast('진주가 사라졌어요'); }
    return;
  }
  if (!L.arrived) {
    const tx = pearl.x, ty = pearl.y - C.stopDist, d = Math.hypot(tx - L.x, ty - L.y), step = C.walkSpeed * dt;
    if (d <= step) { L.x = tx; L.y = ty; L.arrived = true; }
    else { L.x += (tx - L.x) / d * step; L.y += (ty - L.y) / d * step; }
  } else {   // 의식: 손 뻗기 → 들어 올리기 → 받들고 있기 (L.wait = 도착 후 시간)
    const up = C.reachSec + C.liftSec, before = L.wait;
    L.wait += dt;
    if (before < up && L.wait >= up) { callout('의식이 시작됐다…', '#9fe8dc'); play('levelup', .5); shake = Math.max(shake, 6); }
    if (C.staySec > 0 && L.wait >= up + C.staySec) pearl = null;   // 진주와 함께 사라짐 → 다시 드랍 가능
  }
}
