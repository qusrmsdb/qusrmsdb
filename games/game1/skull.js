/* ==============================================================
   skull.js — 고블린 동굴의 해골 (몬스터 처치 → 낮은 확률로 해골 소환 → Z 로 두들기면 머리 위 글자 + 전체화면)
   · 고블린 동굴(config-necro.js SKULL_REMAINS.map)의 일반 몬스터·구역왕을 처치할 때마다 확률로 그 맵 구역 안 무작위 자리에 해골이 나타난다.
     (초원의 숲 '종' bell.js 와 같은 방식. 해골은 한 번에 하나)
   · 해골 가까이에서 Z(터치는 탭) → 해골이 흔들리고 머리 위에 '해골을 두들겨본다...' 글자가 나오며, 브라우저가 전체화면(F11)이 된다
     (비연 보스전과 같은 방식 — field.js fieldFullscreen 과 같은 규칙). ※ 이후 내용은 아직 없음(다음 작업).
   · 상태는 저장하지 않는다(새로고침하면 해골이 사라짐). 그리기는 render-skull.js, 수치·글자는 config-necro.js SKULL_REMAINS.
   · 호출 위치: combat.js(skullKill) · input.js(skullInteract / skullTapAt) · main.js(updateSkull · drawSkull)
   ============================================================== */
"use strict";

let skull = null;   // 지금 떠 있는 해골 {x, y, zone, map, born, knockAt} — 없으면 null (knockAt = 마지막으로 두들긴 시각)

/* 해골 소환: 그 맵 구역 3개 중 하나의 안쪽 무작위 자리 */
function spawnSkull(){
  const C = SKULL_REMAINS, map = C.map;
  const z = map * MAP_ZONES + Math.floor(Math.random() * MAP_ZONES), b = blockOrigin(z), E = C.edge;
  skull = { x: b.x + E + Math.random() * (BLOCK - E * 2), y: b.y + E + Math.random() * (BLOCK - E * 2), zone: z, map, born: performance.now(), knockAt: -1e9 };
  toast((z + 1) + '구역에 해골이 나타났어요!');
  callout('해골이 나타났다!', '#d6ffe0');
  play('levelup', .3);
}

/* 몬스터를 처치할 때마다 combat.js 가 부른다 */
function skullKill(m){
  const C = SKULL_REMAINS;
  if (!C.enabled || m.temp || m.bossId || m.map !== C.map) return;
  if (state.lvl < C.minLevel) return;   // 해금 레벨 전에는 굴리지 않음
  if (skull || duel.field) return;   // 해골이 이미 있거나, 전투 구역·비연 보스전 중이면 굴리지 않음
  if (Math.random() < (devOn() ? 1 : m.king ? C.kingRate : C.dropRate)) spawnSkull();   // 개발자 모드면 100%
}

/* 브라우저 전체화면 (SKULL_REMAINS.fullscreen). 브라우저는 '사용자가 방금 누른 키/클릭' 직후에만 허용하므로 Z 를 누른 그 자리에서 부른다.
   이미 전체화면이거나 지원 안 하는 기기(아이폰 등)·거부되면 조용히 넘어감 */
function skullFullscreen(){
  if (!SKULL_REMAINS.fullscreen) return;
  const de = document.documentElement;
  if (document.fullscreenElement || document.webkitFullscreenElement) return;
  const req = de.requestFullscreen || de.webkitRequestFullscreen;
  if (!req) return;
  try { const p = req.call(de); if (p && p.catch) p.catch(() => {}); } catch (e) {}
}

/* Z: 해골 가까이면 두들김. 두들겼으면 true */
function skullInteract(){
  if (!SKULL_REMAINS.enabled || !skull || fieldBusy() || mapNow() !== skull.map) return false;
  if (Math.hypot(player.x - skull.x, player.y - skull.y) >= SKULL_REMAINS.near) return false;
  if (skull.pending) return true;   // 출현을 기다리는 중에는 다시 두들겨지지 않음
  skull.pending = true;
  skull.knockAt = performance.now();   // render-skull.js 가 흔들림 + 머리 위 글자를 그림
  play('hit', .5);
  return true;
}
/* 터치 기기: 해골을 탭 */
function skullTapAt(wx, wy){
  if (!SKULL_REMAINS.enabled || !skull || fieldBusy() || mapNow() !== skull.map) return false;
  if (Math.hypot(wx - skull.x, wy - (skull.y - 20)) < 60) { if (!skullInteract()) say('해골에 더 가까이 가세요'); return true; }
  return false;
}

/* 매 프레임 (main.js) — 유지시간이 있으면 지나면 사라짐 */
function updateSkull(now){
  if (!skull) return;
  const C = SKULL_REMAINS;
  if (!C.enabled) { skull = null; return; }
  if (skull.pending && now - skull.knockAt >= C.summonSec * 1000) {   // 문구를 보여 준 뒤 출현
    skull.pending = false;
    skullFullscreen();   // 키를 누른 지 몇 초 안이라 대부분의 브라우저에서 허용됨
    if (NECROMANCER.enabled) { necroSummon(skull); skull = null; }   // 몬스터 전부 무덤 + 네크로맨서 등장 (necro.js)
    return;
  }
  if (skull.knockAt > 0 && NECROMANCER.enabled && now - skull.knockAt > C.textSec * 1000) { skull = null; return; }   // 소환을 마친 해골은 글자가 끝나면 사라짐
  if (C.seconds > 0 && now - skull.born > C.seconds * 1000) { skull = null; toast('해골이 사라졌어요'); }
}
