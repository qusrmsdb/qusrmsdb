/* ==============================================================
   config-world.js — 구역별 몬스터 체력·골드·경험치 · 구역왕 부활/드랍 · 플레이어 HP
   (config.js 를 쪼갠 파일 · config.js 바로 다음에 로드)
   ============================================================== */
"use strict";

/* ───── ⑧ 구역별 몬스터 체력 · 골드 · 경험치 ───── (위에서부터 1구역 ~ 15구역)
   ★ ZONE_GOLD / ZONE_EXP 는 몬스터 1마리를 잡을 때 얻는 양입니다. (구역왕은 10배) */
const ZONE_HP = [
  10,              // 1구역 독 늪 · 슬라임
  100,             // 2구역 썩은 숲 · 멧돼지
  1000,            // 3구역 달빛 설원 · 늑대
  10000,           // 4구역 고블린 소굴 · 고블린
  100000,          // 5구역 망자의 묘지 · 스켈레톤
  1000000,         // 6구역 역병의 마을 · 좀비
  10000000,        // 7구역 거북 모래톱 · 거북이
  100000000,       // 8구역 리자드맨 갯바위 · 리자드맨
  1000000000,      // 9구역 바다뱀 여울 · 바다뱀
  10000000000,     // 10구역 식인 고개 · 오우거
  100000000000,    // 11구역 골렘 광산 · 골렘
  1000000000000,   // 12구역 저주받은 첨탑 · 가고일
  10000000000000,  // 13구역 죽음의 서고 · 리치
  100000000000000, // 14구역 불타는 지옥문 · 데몬
  1000000000000000, // 15구역 화산 용둥지 · 드래곤
];
const ZONE_GOLD = [5, 15, 45, 135, 405, 1215, 3645, 10935, 32805, 98415, 295245, 885735, 2657205, 7971615, 23914845];        // ★ 구역별 골드 획득량
const ZONE_EXP  = [100, 150, 225, 338, 506, 759, 1139, 1709, 2563, 3844, 5767, 8650, 12975, 19462, 29193
];       // ★ 구역별 경험치 획득량

/* ───── ⑧-2 구역왕 부활시간 ─────
   구역왕을 잡은 뒤 다시 나타날 때까지의 시간(초). 위에서부터 1구역 ~ 15구역.
   (일반 몬스터 부활시간은 NORMAL_RESPAWN) */
const KING_RESPAWN = [
  180,   // 1구역 독 늪 · 슬라임 왕
  180,   // 2구역 썩은 숲 · 멧돼지 왕
  180,   // 3구역 달빛 설원 · 늑대 왕
  180,   // 4구역 고블린 소굴 · 고블린 왕
  180,   // 5구역 망자의 묘지 · 스켈레톤 왕
  180,   // 6구역 역병의 마을 · 좀비 왕
  180,   // 7구역 거북 모래톱 · 거북이 왕
  180,   // 8구역 리자드맨 갯바위 · 리자드맨 왕
  180,   // 9구역 바다뱀 여울 · 바다뱀 왕
  180,   // 10구역 식인 고개 · 오우거 왕
  180,   // 11구역 골렘 광산 · 골렘 왕
  180,   // 12구역 저주받은 첨탑 · 가고일 왕
  180,   // 13구역 죽음의 서고 · 리치 왕
  180,   // 14구역 불타는 지옥문 · 데몬 왕
  180,   // 15구역 화산 용둥지 · 드래곤 왕
];
const NORMAL_RESPAWN = 2;   // ★ 일반 몬스터 부활시간(초)

/* ───── ⑧-3 구역왕 레어템 드랍 ─────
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
  enabled: true,
  items: [
    { id:'kingdrop2', name:'슬라임왕의 점액검', dropRate:0.1, reqLevel:1, atk:40, atkSpeed:0.05, moveSpeed:2, sell:300, enhCost:250, color:'#5fe0b0' },
    { id:'kingdrop1', name:'멧돼지왕의 엄니검', dropRate:0.1, reqLevel:5, atk:200, atkSpeed:0.10, moveSpeed:4, sell:3000, enhCost:2500, color:'#c98f5a' },
    { id:'kingdrop10', name:'서리늑대왕의 송곳니검', dropRate:0.08, reqLevel:15, atk:1000, atkSpeed:0.15, moveSpeed:6, sell:30000, enhCost:25000, color:'#9fd8ff' },
    { id:'kingdrop3', name:'고블린왕의 녹슨검', dropRate:0.08, reqLevel:30, atk:5000, atkSpeed:0.20, moveSpeed:8, sell:300000, enhCost:250000, color:'#b4cf4a' },
    { id:'kingdrop4', name:'스켈레톤왕의 뼈검', dropRate:0.06, reqLevel:60, atk:25000, atkSpeed:0.25, moveSpeed:10, sell:3000000, enhCost:2500000, color:'#e8e2cc' },
    { id:'kingdrop11', name:'좀비왕의 부패검', dropRate:0.06, reqLevel:100, atk:125000, atkSpeed:0.30, moveSpeed:12, sell:30000000, enhCost:25000000, color:'#8fbf5a' },
    { id:'kingdrop12', name:'거북왕의 등껍질검', dropRate:0.05, reqLevel:150, atk:625000, atkSpeed:0.35, moveSpeed:14, sell:300000000, enhCost:250000000, color:'#3fd08a' },
    { id:'kingdrop5', name:'리자드맨왕의 비늘검', dropRate:0.05, reqLevel:200, atk:3125000, atkSpeed:0.40, moveSpeed:16, sell:3e9, enhCost:2.5e9, color:'#e0823a' },
    { id:'kingdrop6', name:'바다뱀왕의 독니검', dropRate:0.04, reqLevel:300, atk:15625000, atkSpeed:0.50, moveSpeed:20, sell:3e10, enhCost:2.5e10, color:'#b890ff' },
    { id:'kingdrop13', name:'오우거왕의 대도', dropRate:0.04, reqLevel:400, atk:78125000, atkSpeed:0.55, moveSpeed:22, sell:3e11, enhCost:2.5e11, color:'#c9a05a' },
    { id:'kingdrop7', name:'골렘왕의 암석검', dropRate:0.035, reqLevel:550, atk:390625000, atkSpeed:0.60, moveSpeed:24, sell:3e12, enhCost:2.5e12, color:'#9ea39a' },
    { id:'kingdrop8', name:'가고일왕의 흑석검', dropRate:0.03, reqLevel:750, atk:1953125000, atkSpeed:0.65, moveSpeed:26, sell:3e13, enhCost:2.5e13, color:'#7d86a0' },
    { id:'kingdrop14', name:'리치왕의 영혼검', dropRate:0.025, reqLevel:1000, atk:9765625000, atkSpeed:0.70, moveSpeed:28, sell:3e14, enhCost:2.5e14, color:'#7affd9' },
    { id:'kingdrop15', name:'데몬왕의 지옥검', dropRate:0.02, reqLevel:1400, atk:48828125000, atkSpeed:0.75, moveSpeed:30, sell:3e15, enhCost:2.5e15, color:'#ff3a6a' },
    { id:'kingdrop9', name:'드래곤왕의 용염검', dropRate:0.02, reqLevel:2000, atk:244140625000, atkSpeed:0.80, moveSpeed:32, sell:3e16, enhCost:2.5e16, color:'#ff5a2a' },
  ],
};
// 레어 무기를 무기 목록(WEAPONS)에 등록 — 아이템 id 는 items[].id (kingdrop1 ~ kingdrop15, 몬스터마다 고정)
const KING_DROP_ID = (zone) => KING_DROP.items[zone].id;
KING_DROP.items.forEach((d, i) => {
  WEAPONS[KING_DROP_ID(i)] = { name:d.name, reqLevel:d.reqLevel, atk:d.atk, atkSpeed:d.atkSpeed, moveSpeed:d.moveSpeed,
    price:0, sell:d.sell, enhCost:d.enhCost, color:d.color, noShop:true };   // 등급(grade) 생략 = 일반장비
});

/* ───── ⑧-4b 플레이어 HP ─────
   cells : ★ HP 칸 수. 하단 정보창 + 캐릭터 머리 위에 칸으로 나뉜 바로 표시됩니다. */
const PLAYER_HP = { cells: 20 };

