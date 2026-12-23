/* ==============================================================
   world.js — 월드 · 구역 · 몬스터 배치
   맵 크기, 구역 배치, 몬스터 종류(TYPES), 샌드백, 장식물을 만듭니다.
   ============================================================== */
"use strict";

/* ---------- 월드 ---------- */
const PLAYER_R = 13;

const CELL = 90;                 // 스킬 범위의 '한 칸' (몬스터 간격과는 별개 — 간격은 SPACING)
const PER = 11;                   // 구역당 11 x 11
const SPACING = Math.round(CELL * MONSTER_LAYOUT.spacing);   // 몬스터 사이 거리 (config-map.js MONSTER_LAYOUT)
const EDGE_PAD = MONSTER_LAYOUT.edgePad;                     // 구역 테두리 안쪽 여백
const BLOCK = SPACING * PER + EDGE_PAD * 2;                  // 구역 한 변
const GAP = 140;                 // 같은 맵 안 구역 사이 간격
const ZONES = 15;                // 전체 구역 수 (= MAPS.length × MAP_ZONES — config.js. TYPES · ZONE_HP 등 배열 길이와 같아야 함)
const MAP_COUNT = MAPS.length;   // 맵 수 (config.js MAPS)
if (MAP_COUNT * MAP_ZONES !== ZONES) console.warn('MAPS.length × MAP_ZONES 가 ZONES(15)와 다릅니다');
const MARGIN = 170;
const GRID_X = 260;              // 맵 왼쪽 끝 → 첫 구역까지 (맵 안 좌표. 왼쪽 여백에 '이전 맵' 포털 + 도착 자리)
const GRID_Y = 440;              // 구역 위쪽에 상점 자리를 비워 둠
const MAP_PAD_R = 300;           // 마지막 구역 → 맵 오른쪽 끝 (여기에 '다음 맵' 포털)
const MAP_W = GRID_X + MAP_ZONES * BLOCK + (MAP_ZONES - 1) * GAP + MAP_PAD_R;
const MAP_H = GRID_Y + BLOCK + MARGIN;
const MAP_STRIDE = MAP_W + 800;  // 맵 시작 x 간격 — 맵들은 한 좌표계에 멀리 떨어져 놓이고, 화면은 지금 맵만 보여 준다(main.js 가 맵 밖을 가림)
const seaH = (m) => (MAPS[m] && MAPS[m].sea) || 0;   // 해안가 맵의 바다 높이 (맵이 위로 그만큼 늘어남)
const mapRect = (m) => ({ x: m * MAP_STRIDE, y: -seaH(m), w: MAP_W, h: MAP_H + seaH(m) });   // m 번째 맵(0부터)의 영역
const WORLD = { w: (MAP_COUNT - 1) * MAP_STRIDE + MAP_W, h: MAP_H };

/* 지금 어느 맵에 있는지 — x 좌표만으로 정해진다 (0 ~ MAP_COUNT-1 = 일반 맵, MAP_COUNT = 맵 밖) */
const mapAt = (x) => Math.max(0, Math.min(MAP_COUNT, Math.floor(x / MAP_STRIDE)));
const mapNow = () => mapAt(player.x);                                      // player 는 runtime.js (호출 시점에만 읽음)
/* 지상 맵: 일반 맵들 오른쪽 바깥에 따로 놓임 (surface.js) */
const SURFACE_AREA = { x: MAP_COUNT * MAP_STRIDE + 3000, y: 0, w: 5200, h: 2800, baseH: 1500 };   // w·h: 화면배율 50% 에서도 끊기지 않는 크기 · baseH: 캐릭터·포털 세로 배치 기준
const inSurface = () => player.x >= SURFACE_AREA.x;
const playRect = () => inSurface() ? SURFACE_AREA : mapRect(Math.min(mapNow(), MAP_COUNT - 1));   // 플레이어가 움직일 수 있는 영역
const shoreY = (x) => 34 + Math.sin(x / 260) * 18 + Math.sin(x / 97) * 7;   // 해안선(Shoreline) 높이 — 이 위는 바다
const seaSpot = (m) => ({ x: m * MAP_STRIDE + GRID_X + BLOCK * 1.5 + GAP, y: -270 });   // 깊은 바다 중심 (레비아탄 예정 자리)

/* 상점 · 샌드백 — 맵마다 하나씩 (맵 안에서 같은 자리). SHOP · SANDBAG_POS 는 '지금 있는 맵'의 것을 돌려주는 값이라 기존 코드는 그대로 쓴다 */
const shopPos = (m) => ({ x: m * MAP_STRIDE + GRID_X + BLOCK / 2, y: GRID_Y - 170 });
const sandbagPos = (m) => { const s = shopPos(m); return { x: s.x + SANDBAG.offsetX, y: s.y + SANDBAG.offsetY }; };
const curShopMap = () => inSurface() ? 1 : Math.min(mapNow(), MAP_COUNT - 1);   // 지상에서 귀환하면 고블린 동굴 상점   // 맵 밖이면 마지막 맵 상점(어차피 아주 멀어서 닿지 않음)
const SHOP = { get x(){ return shopPos(curShopMap()).x; }, get y(){ return shopPos(curShopMap()).y; } };
const SHOP_NEAR = 110, SHOP_LEAVE = 170;
const SANDBAG_POS = { get x(){ return sandbagPos(curShopMap()).x; }, get y(){ return sandbagPos(curShopMap()).y; } };
const KING_ENABLED = true;      // 구역왕 활성화

const LAYOUT_BASE = 'maps5-v1';   // 맵/구역 구성이 바뀌면 이 값을 바꿔 위치를 시작 지점으로 되돌림
const LAYOUT = LAYOUT_BASE + '|' + SPACING + '|' + EDGE_PAD;   // 간격만 바뀐 경우엔 아래 remapSavedPos 로 저장 위치를 옮김
const mapStart = (m) => ({ x: m * MAP_STRIDE + 190, y: GRID_Y + BLOCK / 2 });   // m 번째 맵의 시작 지점 (왼쪽 끝)

/* 옛 간격(구역 크기 oldB)에서 저장한 좌표 → 지금 좌표. 같은 맵 · 같은 구역 · 구역 안 같은 비율의 자리, 상점·포털 옆은 거리 그대로 */
function remapSavedPos(px, py, oldB){
  const oldW = MAP_W - MAP_ZONES * (BLOCK - oldB), oldStride = oldW + (MAP_STRIDE - MAP_W);
  const oldSurfaceX = SURFACE_AREA.x - MAP_COUNT * (MAP_STRIDE - oldStride);
  if (px >= oldSurfaceX) return { x: px - oldSurfaceX + SURFACE_AREA.x, y: py };   // 지상 맵은 크기가 그대로
  const m = Math.max(0, Math.min(MAP_COUNT - 1, Math.floor(px / oldStride))), lx = px - m * oldStride;
  let x = lx;
  if (lx >= GRID_X) {
    const r = lx - GRID_X, k = Math.floor(r / (oldB + GAP));
    if (k >= MAP_ZONES) x = MAP_W - (oldW - lx);                                  // 마지막 구역 오른쪽(포털 지대)
    else { const q = r - k * (oldB + GAP); x = GRID_X + k * (BLOCK + GAP) + (q <= oldB ? q / oldB * BLOCK : BLOCK + q - oldB); }
  }
  const oldShopX = GRID_X + oldB / 2;
  if (py < GRID_Y && Math.abs(lx - oldShopX) < 300) x = GRID_X + BLOCK / 2 + (lx - oldShopX);   // 상점 앞은 상점 기준
  const y = py <= GRID_Y ? py : py <= GRID_Y + oldB ? GRID_Y + (py - GRID_Y) / oldB * BLOCK : py + BLOCK - oldB;
  return { x: Math.round(m * MAP_STRIDE + x), y: Math.round(y) };
}

{
  const oldLayout = localStorage.getItem(K.layout);
  const [base, sp, pad] = String(oldLayout).split('|');
  if (base === LAYOUT_BASE && oldLayout !== LAYOUT && state.px && state.py) {
    // 'maps5-v1' 만 적힌 옛 저장 = 간격 90, 여백 0
    const p = remapSavedPos(state.px, state.py, (Number(sp) || CELL) * PER + 2 * (Number(pad) || 0));
    state.px = p.x; state.py = p.y;
    put(K.px, p.x); put(K.py, p.y); put(K.layout, LAYOUT);
  } else if (oldLayout !== LAYOUT || !state.px || !state.py) {
    // 옛 한 줄짜리 월드('row15-v3-shop')에서 이어오면, 서 있던 구역이 속한 맵의 시작 지점으로 옮긴다
    let mi = 0;
    if (oldLayout === 'row15-v3-shop' && state.px) mi = Math.max(0, Math.min(MAP_COUNT - 1, Math.floor(Math.floor((state.px - 170) / (BLOCK + GAP)) / MAP_ZONES)));
    const s = mapStart(mi);
    state.px = s.x; state.py = s.y;
    put(K.layout, LAYOUT);
  }
}

/* 몬스터 순서 = 구역 순서 (위에서부터 1구역 ~ 15구역). 순서를 바꾸면 config.js 의 ZONE_HP · ZONE_GOLD · ZONE_EXP · KILL_ATK.cap ·
   KING_RESPAWN · KING_DROP.items 와 render-ground.js 의 THEME 도 같은 순서로 맞출 것 */
const TYPES = [
  {key:'slime',     name:'슬라임',     r:15, body:'#2f5a52', dark:'#14302b', eye:'#9dffd9'},
  {key:'boar',      name:'멧돼지',     r:14, body:'#4a3326', dark:'#241610', eye:'#ff4a2a'},
  {key:'wolf',      name:'늑대',       r:15, body:'#5d6470', dark:'#23272e', eye:'#f0ff7a'},
  {key:'goblin',    name:'고블린',     r:15, body:'#4a5a2a', dark:'#22290f', eye:'#ffd23a'},
  {key:'skeleton',  name:'스켈레톤',   r:16, body:'#b9b4a2', dark:'#5a564a', eye:'#ff3b3b'},
  {key:'zombie',    name:'좀비',       r:17, body:'#5f7a4a', dark:'#232d1a', eye:'#e6f0a0'},
  {key:'turtle',    name:'거북이',     r:18, body:'#4f7d55', dark:'#1e3426', eye:'#ffe27a'},
  {key:'lizardman', name:'리자드맨',   r:19, body:'#2f8f86', dark:'#103a3a', eye:'#ffb02a'},
  {key:'seaserpent',name:'바다뱀',     r:21, body:'#3566a8', dark:'#152a4e', eye:'#ff5a7a'},
  {key:'ogre',      name:'오우거',     r:22, body:'#8c7a4c', dark:'#3a2f18', eye:'#ff5a3a'},
  {key:'golem',     name:'골렘',       r:23, body:'#5b5d58', dark:'#2a2c28', eye:'#ff7a2a'},
  {key:'gargoyle',  name:'가고일',     r:24, body:'#44474f', dark:'#1b1d22', eye:'#ff2a2a'},
  {key:'lich',      name:'리치',       r:24, body:'#3b3a66', dark:'#14132b', eye:'#6effc8'},
  {key:'demon',     name:'데몬',       r:26, body:'#7a1630', dark:'#2a0612', eye:'#ffe14a'},
  {key:'dragon',    name:'드래곤',     r:28, body:'#6a1f18', dark:'#2a0805', eye:'#ffb21a'},
];
// 체력 · 골드 · 경험치는 위쪽 ★ 설정의 ZONE_HP / ZONE_GOLD / ZONE_EXP
TYPES.forEach((t, i) => {
  t.hp = ZONE_HP[i];
  t.gold = ZONE_GOLD[i];
  t.exp = ZONE_EXP[i];
});

/* ---------- 구역 배치 (가로 한 줄, 오른쪽일수록 상위 · 11x11) ---------- */
const monsters = [];
let seed = 20261207;
const rnd = () => { seed = (seed*1664525 + 1013904223) % 4294967296; return seed / 4294967296; };

function blockOrigin(i){   // i = 전체 구역 번호(0~14). 맵 m = floor(i / MAP_ZONES) 안의 (i % MAP_ZONES) 번째 구역
  const m = Math.floor(i / MAP_ZONES), k = i % MAP_ZONES;
  return { x: m * MAP_STRIDE + GRID_X + k * (BLOCK + GAP), y: GRID_Y };
}

TYPES.forEach((t, ti) => {
  const b = blockOrigin(ti);
  for (let gy = 0; gy < PER; gy++) {
    for (let gx = 0; gx < PER; gx++) {
      const king = KING_ENABLED && gx === (PER >> 1) && gy === (PER >> 1);
      const x = b.x + EDGE_PAD + gx * SPACING + SPACING / 2;
      const y = b.y + EDGE_PAD + gy * SPACING + SPACING / 2;
      monsters.push({
        t, zone: ti, map: Math.floor(ti / MAP_ZONES), x, y,
        hp: t.hp * (king ? 10 : 1),
        maxHp: t.hp * (king ? 10 : 1),
        dead:false, respawn:0, wob: rnd()*6.28, king, r: t.r * (king ? 2 : 1)
      });
    }
  }
});

/* 샌드백 (체력 무제한 · 보상 없음) — SANDBAG.enabled 로 켜고 끔. 맵마다 하나씩 */
const dummies = SANDBAG.enabled ? Array.from({ length: MAP_COUNT }, (_, m) => { const p = sandbagPos(m);
  return { sandbag: true, t: null, zone: -1, map: m, x: p.x, y: p.y, r: 20, hp: 1, maxHp: 1, dead: false, king: false, hitAt: -1e9 }; }) : [];
const targets = monsters.concat(dummies);   // 공격 · 스킬이 맞힐 수 있는 모든 대상

/* 맵 포털 자리 — 맵 오른쪽 끝(다음 맵) · 왼쪽 끝(이전 맵). 규칙은 maps.js */
const mapPortalY = GRID_Y + BLOCK / 2;
const mapNextPos = (m) => ({ x: m * MAP_STRIDE + MAP_W - 110, y: mapPortalY });
const mapBackPos = (m) => ({ x: m * MAP_STRIDE + 90, y: mapPortalY });

/* 장식 — 구역 안에는 놓지 않는다 */
function inGrid(m, x, y){
  for (let k = 0; k < MAP_ZONES; k++) {
    const b = blockOrigin(m * MAP_ZONES + k);
    if (x > b.x - 30 && x < b.x + BLOCK + 30 && y > b.y - 30 && y < b.y + BLOCK + 30) return true;
  }
  return false;
}
const props = [];
for (let m = 0; m < MAP_COUNT; m++) {
  const R = mapRect(m), kinds = MAPS[m].props && MAPS[m].props.length ? MAPS[m].props : ['rock'], sp = shopPos(m), sb = sandbagPos(m), np = mapNextPos(m), bp = mapBackPos(m);
  let n = 0, guard = 0;
  while (n < 700 && guard < 8000) {
    guard++;
    const x = R.x + 40 + rnd() * (R.w - 80), y = R.y + 40 + rnd() * (R.h - 80);
    if (inGrid(m, x, y)) continue;
    if (seaH(m) && y < shoreY(x) + 30) continue;   // 바다에는 장식을 두지 않음
    if (Math.abs(x - sp.x) < 150 && y > sp.y - 120 && y < GRID_Y) continue;
    if (SANDBAG.enabled && Math.hypot(x - sb.x, y - sb.y) < 70) continue;
    if (Math.hypot(x - np.x, y - np.y) < 110 || Math.hypot(x - bp.x, y - bp.y) < 110) continue;   // 포털 주변은 비움
    let k = rnd() < .3 ? 'rock' : (rnd() < .55 ? 'bush' : 'tuft');
    if (seaH(m)) k = kinds[Math.floor(rnd() * kinds.length)];
    else if (!kinds.includes(k)) k = kinds[0];
    props.push({ x, y, s: 0.6 + rnd() * 1.5, k });
    n++;
  }
}
