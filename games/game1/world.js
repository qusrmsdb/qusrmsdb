/* ==============================================================
   world.js — 월드 · 구역 · 몬스터 배치
   맵 크기, 구역 배치, 몬스터 종류(TYPES), 샌드백, 장식물을 만듭니다.
   ============================================================== */
"use strict";

/* ---------- 월드 ---------- */
const PLAYER_R = 13;

const CELL = 90;                 // 몬스터 한 칸
const PER = 11;                   // 구역당 11 x 11
const BLOCK = CELL * PER;        // 구역 한 변
const GAP = 140;                 // 구역 사이 간격
const ZONES = 9;                 // 현재 구역 수 — 새 구역은 오른쪽으로만 추가
const ZONE_SLOTS = 30;           // 맵이 수용하는 구역 칸 수(오른쪽으로 아주 길게)
const MARGIN = 170;
const GRID_X = MARGIN;
const GRID_Y = 440;              // 1구역 위쪽에 상점 자리를 비워 둠
const WORLD = { w: MARGIN * 2 + ZONE_SLOTS * BLOCK + (ZONE_SLOTS - 1) * GAP, h: GRID_Y + BLOCK + MARGIN };
const SHOP = { x: GRID_X + BLOCK / 2, y: GRID_Y - 170 };   // 썩은 숲 위쪽 드워프 상점
const SHOP_NEAR = 110, SHOP_LEAVE = 170;
const SANDBAG_POS = { x: SHOP.x + SANDBAG.offsetX, y: SHOP.y + SANDBAG.offsetY };   // 샌드백 위치
const KING_ENABLED = true;      // 구역왕 활성화

const LAYOUT = 'row9x9-v2-shop';
const START = { x: GRID_X - 62, y: GRID_Y + BLOCK / 2 };

if (localStorage.getItem(K.layout) !== LAYOUT || !state.px || !state.py) {
  state.px = START.x; state.py = START.y;
  put(K.layout, LAYOUT);
}

const TYPES = [
  {key:'boar',     name:'멧돼지',   r:14, body:'#4a3326', dark:'#241610', eye:'#ff4a2a'},
  {key:'slime',    name:'슬라임',   r:15, body:'#2f5a52', dark:'#14302b', eye:'#9dffd9'},
  {key:'goblin',   name:'고블린',   r:15, body:'#4a5a2a', dark:'#22290f', eye:'#ffd23a'},
  {key:'skeleton', name:'스켈레톤', r:16, body:'#b9b4a2', dark:'#5a564a', eye:'#ff3b3b'},
  {key:'orc',      name:'오크',     r:19, body:'#5a3a2a', dark:'#2a160c', eye:'#ff9a2a'},
  {key:'troll',    name:'트롤',     r:21, body:'#54496a', dark:'#251f35', eye:'#c9a0ff'},
  {key:'golem',    name:'골렘',     r:23, body:'#5b5d58', dark:'#2a2c28', eye:'#ff7a2a'},
  {key:'gargoyle', name:'가고일',   r:24, body:'#44474f', dark:'#1b1d22', eye:'#ff2a2a'},
  {key:'dragon',   name:'드래곤',   r:28, body:'#6a1f18', dark:'#2a0805', eye:'#ffb21a'},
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

function blockOrigin(i){
  return { x: GRID_X + i * (BLOCK + GAP), y: GRID_Y };
}

TYPES.forEach((t, ti) => {
  const b = blockOrigin(ti);
  for (let gy = 0; gy < PER; gy++) {
    for (let gx = 0; gx < PER; gx++) {
      const king = KING_ENABLED && gx === (PER >> 1) && gy === (PER >> 1);
      const x = b.x + gx * CELL + CELL / 2;
      const y = b.y + gy * CELL + CELL / 2;
      monsters.push({
        t, zone: ti, x, y,
        hp: t.hp * (king ? 10 : 1),
        maxHp: t.hp * (king ? 10 : 1),
        dead:false, respawn:0, wob: rnd()*6.28, king, r: t.r * (king ? 2 : 1)
      });
    }
  }
});

/* 샌드백 (체력 무제한 · 보상 없음) — SANDBAG.enabled 로 켜고 끔 */
const dummies = SANDBAG.enabled ? [{ sandbag: true, t: null, zone: -1, x: SANDBAG_POS.x, y: SANDBAG_POS.y,
  r: 20, hp: 1, maxHp: 1, dead: false, king: false, hitAt: -1e9 }] : [];
const targets = monsters.concat(dummies);   // 공격 · 스킬이 맞힐 수 있는 모든 대상

/* 장식 — 구역 안에는 놓지 않는다 */
function inGrid(x, y){
  for (let i = 0; i < ZONES; i++) {
    const b = blockOrigin(i);
    if (x > b.x - 30 && x < b.x + BLOCK + 30 && y > b.y - 30 && y < b.y + BLOCK + 30) return true;
  }
  return false;
}
const props = [];
let guard = 0;
while (props.length < 3500 && guard < 30000) {
  guard++;
  const x = 60 + rnd()*(WORLD.w-120), y = 60 + rnd()*(WORLD.h-120);
  if (inGrid(x, y)) continue;
  if (Math.abs(x - SHOP.x) < 150 && y > SHOP.y - 120 && y < GRID_Y) continue;
  if (SANDBAG.enabled && Math.hypot(x - SANDBAG_POS.x, y - SANDBAG_POS.y) < 70) continue;
  props.push({ x, y, s: 0.6 + rnd()*1.5, k: rnd() < .3 ? 'rock' : (rnd() < .55 ? 'bush' : 'tuft') });
}
