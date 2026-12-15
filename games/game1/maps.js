/* ==============================================================
   maps.js — 맵 포털 (맵 사이 이동)
   · 각 맵 오른쪽 끝에 '다음 맵' 포털, (MAP_PORTAL.backPortal 이면) 왼쪽 끝에 '이전 맵' 포털이 있다. 마지막 맵은 다음 포털이 없다.
   · 포털 가까이에서 Z → 이동. 도착하면 상대 맵의 포털 바로 옆(포털에서 100px 떨어진 자리)에 선다 — 도착하자마자 다시 타지 않도록.
   · 맵 배치·좌표는 world.js (mapRect · mapStart · mapNextPos · mapBackPos), 설정은 config.js (MAPS · MAP_PORTAL), 그리기는 render-dungeon.js (drawPortals).
   · 호출 위치: input.js (Z → mapInteract / 터치 탭 → mapTapAt) · render-dungeon.js (MAP_PORTALS 읽음)
   ============================================================== */
"use strict";

/* 맵별 포털 목록 — MAP_PORTALS[m] = [{kind:'next'|'back', to, x, y, rgba, label}] */
const MAP_PORTALS = MAPS.map((_, m) => {
  const list = [];
  if (m < MAP_COUNT - 1) { const p = mapNextPos(m); list.push({ kind: 'next', to: m + 1, x: p.x, y: p.y, rgba: 'rgba(255,205,90,',  label: '다음 맵 · ' + MAPS[m + 1].name }); }
  if (m > 0 && MAP_PORTAL.backPortal) { const p = mapBackPos(m); list.push({ kind: 'back', to: m - 1, x: p.x, y: p.y, rgba: 'rgba(120,200,255,', label: '이전 맵 · ' + MAPS[m - 1].name }); }
  return list;
});
const mapPortalsHere = () => { const m = mapNow(); return m < MAP_COUNT ? MAP_PORTALS[m] : []; };   // 지금 맵의 포털 (던전 안이면 없음)

function travelMap(p){
  const to = p.to, R = mapRect(to);
  closeMenu(); closeShop();
  addBurst(player.x, player.y, 1.6);
  zAtk = false; input.active = false; input.dx = input.dy = 0;
  // 앞으로 가면 새 맵 왼쪽 끝(포털에서 100px 안쪽), 뒤로 가면 이전 맵 오른쪽 끝에 도착
  player.x = p.kind === 'next' ? R.x + 190 : R.x + MAP_W - 210;
  player.y = mapPortalY;
  player.dir = p.kind === 'next' ? 0 : Math.PI;
  resetMove(); savePos();            // 카메라 즉시 이동 · 고정 대상 해제 · 자동사냥이면 깃발을 새 자리로 (dungeon.js)
  addBurst(player.x, player.y, 1.6);
  play('levelup', .4); toast(MAPS[to].name + ' 도착'); callout(MAPS[to].name, '#ffe9a8');
}

/* Z 키: 포털을 탔으면 true */
function mapInteract(){
  if (dungeon.on || fieldBusy()) return false;
  for (const p of mapPortalsHere()) if (Math.hypot(player.x - p.x, player.y - p.y) < PORTAL_NEAR) { travelMap(p); return true; }
  return false;
}
/* 터치 기기: 포털을 탭 */
function mapTapAt(wx, wy){
  if (dungeon.on || fieldBusy()) return false;
  for (const p of mapPortalsHere()) if (Math.hypot(wx - p.x, wy - p.y) < 60) { if (!mapInteract()) say('포털에 더 가까이 가세요'); return true; }
  return false;
}
