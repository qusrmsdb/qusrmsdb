/* ==============================================================
   config-items.js — 아이템 관련 설정 전부 (config-map.js 다음, config-sound.js 앞에 로드)
     ① 인벤토리 · ② 장비(WEAPONS) · ②-2 등급 · ③ 구역왕 레어 무기(KING_DROP) · ④ 강화 · ⑤ 조합 · ⑥ 기타/재료 아이템 · ⑦ 재료 드랍
   ※ 위에서 아래 순서로 읽힙니다 — ③ 은 ② 의 WEAPONS 에 레어 무기를 등록하므로 WEAPONS 보다 아래에 있어야 합니다.
   ※ 레벨/경험치/능력치/스킬/귀환/사망은 config.js, 구역 몬스터 체력·골드·경험치는 config-world.js 에 있습니다.
   ============================================================== */
"use strict";

/* ───── ① 인벤토리 ─────
   (귀환 · 사망/부활 설정은 아이템이 아니라서 config.js ⑦ 로 옮겼습니다) */
const EQUIP_SIZE = 6;    // 장비칸 (하단 UI의 기존 3x2 인벤토리). 여기 있는 무기만 자동 장착 후보가 됨
const BAG_COLS = 6, BAG_ROWS = 3;   // 가방(UI 에서 '가방' 버튼/I 키(BAG_KEY)로 여는 창) 6 x 3
const BAG_SIZE = BAG_COLS * BAG_ROWS;
const INV_SIZE = EQUIP_SIZE + BAG_SIZE;   // 전체 칸 수. inv[0 ~ EQUIP_SIZE-1] = 장비칸, 나머지 = 가방 (옛 6칸/7칸 저장은 앞에서부터 그대로 이어짐)
const BAG_KEY = 'KeyI';   // 가방 열기/닫기 단축키 (예전 B 는 귀환 단축키가 되어 I 로 옮김)
const STACK_MAX = 100;   // 한 칸에 겹칠 수 있는 최대 개수

/* ───── ② 장비(검) 능력치 ─────
   reqLevel  : ★ 필요 레벨 (이 레벨 미만이면 상점에서 못 사고, 인벤토리에 있어도 자동 장착되지 않음)
   atk       : 공격력 추가
   atkSpeed  : 공격속도 추가 (초당 횟수)
   moveSpeed : 이동속도 추가
   price     : 상점 구매가
   sell      : 상점 판매가
   enhCost   : +0 → +1 강화 비용 (강화할수록 ENHANCE.costGrowth 배씩 증가)
   color     : 칼날 색
   ※ 장비는 인벤토리에 넣기만 하면 '가장 공격력이 높은 무기 1개'가 자동 장착됩니다. */
const LEVEL_LIMIT_ON_EQUIP = true;   // ★ true: 필요 레벨 미만이면 자동 장착도 안 됨 / false: 구매만 제한
const WEAPONS = {
  sword_old:     { name:'낡은검',   reqLevel:0,  atk:10,    atkSpeed:0,    moveSpeed:0,  price:50,    sell:25,    enhCost:100,    color:'#9a8a72' },
  sword_copper:  { name:'구리검',   reqLevel:0,  atk:100,   atkSpeed:0, moveSpeed:0,  price:500,   sell:250,   enhCost:200,   color:'#d9824a' },
  //sword_iron:    { name:'철검',     reqLevel:0, atk:200,  atkSpeed:0.10, moveSpeed:5,  price:5000,  sell:2500,  enhCost:2000,  color:'#cfd6e4' },
  //sword_diamond: { name:'다이아검', reqLevel:0, atk:1500, atkSpeed:0.20, moveSpeed:10, price:50000, sell:25000, enhCost:20000, color:'#6fe6f2' },
};

/* ───── ②-2 장비 등급 ─────
   WEAPONS 의 grade 값으로 장비 등급을 나눕니다. grade 를 안 적은 장비(상점 검 · 구역왕 레어검 포함)는 전부 'normal' = 일반장비.
   label : 아이템 이름 옆 딱지 글자     color : 딱지 · 이름 · 칸 테두리 색 (보라색 = 레어장비)
   noShop:true 인 장비는 상점 '구매' 탭에 나오지 않습니다 (구역왕 드랍 · 조합으로만 얻음). */
const WEAPON_GRADE = {
  normal: { label: '일반장비', color: '#e8c27a' },
  rare:   { label: '레어장비', color: '#b678ff' },
};
/* 조합으로만 얻는 레어장비 — 재료는 아래 ⑤ 조합법(RECIPES) 참고. art:'shuriken' 이면 칼 대신 수리검 아이콘 */
WEAPONS.sword_biyeon = { name:'비연의 수리검', grade:'rare', art:'shuriken', reqLevel:0, atk:2500, atkSpeed:1, moveSpeed:100,
                         price:0, sell:60000, enhCost:50000, color:'#b678ff', noShop:true };

/* ───── ③ 구역왕 레어 무기 드랍 ─────
   구역왕을 처치하면 dropRate 확률로 그 구역의 레어 무기가 바닥에 떨어집니다 (Z 로 줍기).
   레어 무기는 일반 검처럼 인벤토리에 있으면 '가장 공격력이 높은 무기'가 자동 장착되고, 강화 · 판매도 됩니다. (상점 구매 목록에는 없음)
   enabled   : false 로 끄면 레어템이 떨어지지 않습니다 (이미 가진 레어템은 그대로 유지)
   위에서부터 1구역 ~ 15구역 (구역 순서 = 몬스터 순서):
   id        : 아이템 id — 저장된 인벤토리와 이어지도록 몬스터마다 고정 (몬스터 순서를 바꿔도 아이템은 그대로)
   name      : 아이템 이름                 dropRate : ★ 드랍률 (0.05 = 5%, 1 = 항상, 0 = 안 떨어짐)
   reqLevel  : 필요 레벨                   atk      : ★ 공격력 추가
   atkSpeed  : ★ 공격속도 추가(초당 횟수)   moveSpeed : ★ 이동속도 추가
   sell      : 상점 판매가                 enhCost  : +0 → +1 강화 비용
   color     : 칼날 색 */
const KING_DROP = {
  enabled: false,
  items: [
    { id:'kingdrop2', name:'슬라임왕의 점액검', dropRate:0, reqLevel:1, atk:40, atkSpeed:0.05, moveSpeed:2, sell:300, enhCost:250, color:'#5fe0b0' },
    { id:'kingdrop1', name:'멧돼지왕의 엄니검', dropRate:0, reqLevel:5, atk:200, atkSpeed:0.10, moveSpeed:4, sell:3000, enhCost:2500, color:'#c98f5a' },
    { id:'kingdrop10', name:'서리늑대왕의 송곳니검', dropRate:0, reqLevel:15, atk:1000, atkSpeed:0.15, moveSpeed:6, sell:30000, enhCost:25000, color:'#9fd8ff' },
    { id:'kingdrop3', name:'고블린왕의 녹슨검', dropRate:0, reqLevel:30, atk:5000, atkSpeed:0.20, moveSpeed:8, sell:300000, enhCost:250000, color:'#b4cf4a' },
    { id:'kingdrop4', name:'스켈레톤왕의 뼈검', dropRate:0, reqLevel:60, atk:25000, atkSpeed:0.25, moveSpeed:10, sell:3000000, enhCost:2500000, color:'#e8e2cc' },
    { id:'kingdrop11', name:'좀비왕의 부패검', dropRate:0, reqLevel:100, atk:125000, atkSpeed:0.30, moveSpeed:12, sell:30000000, enhCost:25000000, color:'#8fbf5a' },
    { id:'kingdrop12', name:'거북왕의 등껍질검', dropRate:0, reqLevel:150, atk:625000, atkSpeed:0.35, moveSpeed:14, sell:300000000, enhCost:250000000, color:'#3fd08a' },
    { id:'kingdrop5', name:'리자드맨왕의 비늘검', dropRate:0, reqLevel:200, atk:3125000, atkSpeed:0.40, moveSpeed:16, sell:3e9, enhCost:2.5e9, color:'#e0823a' },
    { id:'kingdrop6', name:'바다뱀왕의 독니검', dropRate:0, reqLevel:300, atk:15625000, atkSpeed:0.50, moveSpeed:20, sell:3e10, enhCost:2.5e10, color:'#b890ff' },
    { id:'kingdrop13', name:'오우거왕의 대도', dropRate:0, reqLevel:400, atk:78125000, atkSpeed:0.55, moveSpeed:22, sell:3e11, enhCost:2.5e11, color:'#c9a05a' },
    { id:'kingdrop7', name:'골렘왕의 암석검', dropRate:0, reqLevel:550, atk:390625000, atkSpeed:0.60, moveSpeed:24, sell:3e12, enhCost:2.5e12, color:'#9ea39a' },
    { id:'kingdrop8', name:'가고일왕의 흑석검', dropRate:0, reqLevel:750, atk:1953125000, atkSpeed:0.65, moveSpeed:26, sell:3e13, enhCost:2.5e13, color:'#7d86a0' },
    { id:'kingdrop14', name:'리치왕의 영혼검', dropRate:0, reqLevel:1000, atk:9765625000, atkSpeed:0.70, moveSpeed:28, sell:3e14, enhCost:2.5e14, color:'#7affd9' },
    { id:'kingdrop15', name:'데몬왕의 지옥검', dropRate:0, reqLevel:1400, atk:48828125000, atkSpeed:0.75, moveSpeed:30, sell:3e15, enhCost:2.5e15, color:'#ff3a6a' },
    { id:'kingdrop9', name:'드래곤왕의 용염검', dropRate:0, reqLevel:2000, atk:244140625000, atkSpeed:0.80, moveSpeed:32, sell:3e16, enhCost:2.5e16, color:'#ff5a2a' },
  ],
};
// 레어 무기를 무기 목록(WEAPONS)에 등록 — 아이템 id 는 items[].id (kingdrop1 ~ kingdrop15, 몬스터마다 고정)
const KING_DROP_ID = (zone) => KING_DROP.items[zone].id;
KING_DROP.items.forEach((d, i) => {
  WEAPONS[KING_DROP_ID(i)] = { name:d.name, reqLevel:d.reqLevel, atk:d.atk, atkSpeed:d.atkSpeed, moveSpeed:d.moveSpeed,
    price:0, sell:d.sell, enhCost:d.enhCost, color:d.color, noShop:true };   // 등급(grade) 생략 = 일반장비
});

/* ───── ④ 강화 ───── (실패해도 장비는 그대로이고 골드만 사라집니다) */
const ENHANCE = {
  atkGrowth:    1.2589,   // 강화 1단계마다 무기 공격력 × 1.25
  costGrowth:   1.395,  // 강화 1단계마다 비용 × 1.45 (골드 소모처 역할)
  baseChance:   1.00,   // +0 → +1 성공 확률 (0.90 = 90%)
  chanceDown:   0.00,   // 1단계마다 확률 감소량
  minChance:    0.00,   // 최저 성공 확률
  maxLevel:     10,     // 최대 강화 단계
  sellBonus:    0.1,    // 판매가에 강화 1단계마다 +10%
};

/* ───── ⑤ 조합법 ─────
   재료 1종:  need(재료 아이템) × count(개수)
   재료 여러 종: needs:[{ id, count }, ...]   (모두 갖춰야 조합됨)
   + gold(수수료) → result(결과물 1개).  강화 수치가 낮은 재료부터 사용합니다. */
const RECIPES = [
  { need:'mat_boar',     count:10, gold:0,     result:'boots_leather' },   // 가죽신발
  //{ need:'sword_old',    count:3, gold:200,   result:'sword_copper'  },
  //{ need:'sword_copper', count:3, gold:2000,  result:'sword_iron'    },
  //{ need:'sword_iron',   count:3, gold:20000, result:'sword_diamond' },
  { needs:[ { id:'mat_wolf', count:30 }, { id:'mat_shuriken', count:2 } ],
    gold:0, result:'sword_biyeon' },   // 비연의 수리검 (레어장비)
];

/* ───── ⑥ 기타 아이템 (장비가 아닌 것) ─────
   name  : 아이템 이름   label : 금화 모양 아이콘에 들어갈 짧은 글자(재료 아이템은 art 가 있으면 그림이 우선)   sell : 상점 판매가(1개)
   재료 아이템 전용:  mat:true(재료 표시)   art:'slime'|'hide'|'claw'|'shuriken'(그림 종류 — inventory.js matIconSVG · render-ground.js)
                     color:바닥에서 반짝이는 빛 색   desc:아이템 메뉴에 나오는 설명 */
const MISC_ITEMS = {
  gold1: { name:'+1 골드', label:'+1', sell:1 },   // 1구역 몬스터가 떨어뜨리는 아이템
  mat_slime:    { name:'끈적한 점액',   label:'점액', sell:8,   mat:true, art:'slime',    color:'#5fe0b0', desc:'슬라임에게서 얻는 재료 아이템' },
  boots_leather:{ name:'가죽신발',      label:'신발', sell:200, gear:true, art:'boots', color:'#b07a45', moveSpeed:100, desc:'분명히 쓸곳이 있을 것이다.' },
  mat_boar:     { name:'멧돼지 가죽',   label:'가죽', sell:30,  mat:true, art:'hide',     color:'#c98f5a', desc:'멧돼지에게서 얻는 재료 아이템' },
  mat_wolf:     { name:'늑대 발톱',     label:'발톱', sell:90,  mat:true, art:'claw',     color:'#cfe6ff', desc:'늑대에게서 얻는 재료 아이템' },
  mat_shuriken: { name:'부러진 수리검', label:'수리',  sell:5000, mat:true, art:'shuriken', color:'#9fb4c8', desc:'비연의 발톱에 달려 있던 수리검이 부러진 것. 재료 아이템 (장비 아님)' },
};

/* ───── ⑦ 재료 아이템 드랍 ─────
   몬스터를 처치하면 낮은 확률로 재료 아이템이 바닥에 떨어집니다 (Z 로 줍기, 상점에서 판매 가능).
   enabled : false 면 전부 안 떨어짐
   mobs    : 몬스터 종류(world.js TYPES 의 key) → { id: 떨어지는 아이템(MISC_ITEMS), rate: 드랍률(0.05 = 5%) }.  비밀 전투 구역 안 몬스터도 같은 확률
   kingMul : 구역왕은 드랍률이 몇 배인지 (1 = 일반 몬스터와 같음)
   bosses  : 보스 id(config-boss.js BOSSES[].id) → 그 보스를 처치했을 때 { id, rate } (0.3 = 30%). 여기 없는 보스는 재료를 안 떨어뜨림 */
const MATERIAL_DROP = {
  enabled: true,
  mobs: {
    slime: { id: 'mat_slime', rate: 0.05 },   // 슬라임 → 끈적한 점액
    boar:  { id: 'mat_boar',  rate: 0.05 },   // 멧돼지 → 멧돼지 가죽
    wolf:  { id: 'mat_wolf',  rate: 0.05 },   // 늑대   → 늑대 발톱
  },
  kingMul: 1,
  bosses: {
    biyeon: { id: 'mat_shuriken', rate: 1.0 },   // 비연 → 부러진 수리검 100%
  },
};
/* ═══════════════════ 설정 끝 ═══════════════════ */
