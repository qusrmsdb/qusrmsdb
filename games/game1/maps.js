/* ==============================================================
   maps.js — 맵 포털 (맵 사이 이동)
   · 각 맵 오른쪽 끝에 '다음 맵' 포털, (MAP_PORTAL.backPortal 이면) 왼쪽 끝에 '이전 맵' 포털이 있다. 마지막 맵은 다음 포털이 없다.
   · 포털 가까이에서 Z → 이동. 도착하면 상대 맵의 포털 바로 옆(포털에서 100px 떨어진 자리)에 선다 — 도착하자마자 다시 타지 않도록.
   · 맵 배치·좌표는 world.js (mapRect · mapStart · mapNextPos · mapBackPos), 설정은 config.js (MAPS · MAP_PORTAL), 그리기는 render-portal.js (drawPortals).
   · 호출 위치: input.js (Z → mapInteract / 터치 탭 → mapTapAt) · render-portal.js (MAP_PORTALS 읽음)
   ============================================================== */
"use strict";

/* 맵별 포털 목록 — MAP_PORTALS[m] = [{kind:'next'|'back', to, x, y, rgba, label}] */
const MAP_PORTALS = MAPS.map((_, m) => {
  const list = [];
  if (m < MAP_COUNT - 1) { const p = mapNextPos(m); list.push({ kind: 'next', to: m + 1, x: p.x, y: p.y, rgba: 'rgba(255,205,90,',  label: '다음 맵 · ' + MAPS[m + 1].name }); }
  if (m > 0 && MAP_PORTAL.backPortal) { const p = mapBackPos(m); list.push({ kind: 'back', to: m - 1, x: p.x, y: p.y, rgba: 'rgba(120,200,255,', label: '이전 맵 · ' + MAPS[m - 1].name }); }
  return list;
});
/* 지상 테스트 포털: 고블린 동굴(2번 맵) 위쪽 ↔ 지상 아래쪽 (config.js SURFACE.testPortal). test = 네크로맨서의 즉사 손아귀를 붙이지 않음 */
const SURFACE_UP   = { kind: 'up',   test: true, x: mapRect(1).x + GRID_X + BLOCK * 1.5 + GAP, y: 230, rgba: 'rgba(90,225,205,', label: '지상 (테스트) · ' + SURFACE.name };
const SURFACE_ARRIVE = { x: SURFACE_AREA.x + SURFACE_AREA.w / 2, y: SURFACE_AREA.h / 2 + 390 };   // 스틱스 강 도착 자리 (왕좌 앞). 강에는 포털이 없음 — 귀환(B)이나 부활로 돌아감
if (SURFACE.testPortal) MAP_PORTALS[1].push(SURFACE_UP);
const mapPortalsHere = () => { if (inSurface()) return []; const m = mapNow(); return m < MAP_COUNT ? MAP_PORTALS[m] : []; };   // 지금 맵의 포털

/* 테스트 포털이 없으면 스틱스 강은 헬 게이트 전용 — 강에서 저장하고 다시 켠 경우엔 고블린 동굴에서 시작 */
if (!SURFACE.testPortal && inSurface()) {
  player.x = SURFACE_UP.x; player.y = SURFACE_UP.y + 110;
  if (auto) flag = { x: player.x, y: player.y };
}

function travelSurface(p){   // 지상 ↔ 고블린 동굴
  const up = p.kind === 'up', dest = up ? SURFACE_ARRIVE : SURFACE_UP;
  closeMenu(); closeShop();
  zAtk = false; input.active = false; input.dx = input.dy = 0;
  player.x = dest.x; player.y = dest.y + (up ? 0 : 110); player.dir = up ? -Math.PI / 2 : Math.PI / 2;
  resetMove(); savePos();
  addBurst(player.x, player.y, 1.6);
  const name = up ? SURFACE.name : MAPS[1].name;
  play('levelup', .4); toast(name + ' 도착'); callout(name, up ? '#7af0d8' : '#ffe9a8');
}

function travelMap(p){
  if (p.kind === 'up' && styxGoWhenReady(() => travelSurface(p))) return;   // 스틱스 강 그림이 덜 준비됐으면 준비가 끝날 때까지 이동을 미룸 (styxpreload.js)
  if (p.kind === 'up' || p.kind === 'down') return travelSurface(p);
  const to = p.to, R = mapRect(to);
  closeMenu(); closeShop();
  addBurst(player.x, player.y, 1.6);
  zAtk = false; input.active = false; input.dx = input.dy = 0;
  // 앞으로 가면 새 맵 왼쪽 끝(포털에서 100px 안쪽), 뒤로 가면 이전 맵 오른쪽 끝에 도착
  player.x = p.kind === 'next' ? R.x + 190 : R.x + MAP_W - 210;
  player.y = mapPortalY;
  player.dir = p.kind === 'next' ? 0 : Math.PI;
  resetMove(); savePos();            // 카메라 즉시 이동 · 고정 대상 해제 · 자동사냥이면 깃발을 새 자리로 (field.js)
  addBurst(player.x, player.y, 1.6);
  play('levelup', .4); toast(MAPS[to].name + ' 도착'); callout(MAPS[to].name, '#ffe9a8');
}

const PORTAL_NEAR = 70;   // 이 거리 안에서 Z 를 누르면 맵 포털 사용

/* Z 키: 포털을 탔으면 true */
function mapInteract(){
  if (portalsLocked()) return false;
  for (const p of mapPortalsHere()) if (Math.hypot(player.x - p.x, player.y - p.y) < PORTAL_NEAR) { travelMap(p); return true; }
  return false;
}
/* 터치 기기: 포털을 탭 */
function mapTapAt(wx, wy){
  if (portalsLocked()) {
    if (mapPortalsHere().some(p => Math.hypot(wx - p.x, wy - p.y) < 60)) { say('보스전 중에는 포털이 봉인돼요'); return true; }
    return false;
  }
  for (const p of mapPortalsHere()) if (Math.hypot(wx - p.x, wy - p.y) < 60) { if (!mapInteract()) say('포털에 더 가까이 가세요'); return true; }
  return false;
}

function resetMove(){   // 자동사냥·고정 대상·카메라 정리 (이동 때 위치가 크게 바뀌므로)
  lockTarget = null; camInit = false;
  if (auto) flag = { x: player.x, y: player.y };   // 자동사냥은 유지하고 깃발만 새 자리로
}
