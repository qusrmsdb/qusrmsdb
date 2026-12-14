/* ==============================================================
   config.js — 게임 수치 설정 (가장 먼저 로드)
   능력치 · 무기 · 강화 · 조합 · 스킬 · 구역별 체력/골드/경험치 · 소리 기본값 · 인벤토리 칸 수.
   밸런스를 바꿀 때는 이 파일만 열어서 숫자를 고치고 저장 → 브라우저 새로고침.
   ============================================================== */
"use strict";

/* ╔══════════════════════════════════════════════════════════════════╗
   ║  ★ 설정 — 게임 수치는 여기만 고치면 됩니다                          ║
   ║  숫자를 바꾸고 저장한 뒤, 브라우저를 새로고침하세요.                  ║
   ╚══════════════════════════════════════════════════════════════════╝ */

/* ───── ① 캐릭터 능력치 ─────
   최종값 = 기본값 + (레벨당 상승량 × (현재 레벨 - 1)) + 장착한 무기 수치
   ※ 공격력은 '레벨당 상승'이 없습니다. 공격력은 기본값 + 무기 + ⑥ 구역 처치 보너스로 올라갑니다. */
const PLAYER_STATS = {
  // [공격력]
  atkBase:     9,      // ★ 1레벨 공격력 (기본값)

  // [공격속도]  단위: 1초에 때리는 횟수
  atkSpeedBase:     1.0,   // 1레벨 공격속도
  atkSpeedPerLevel: 0.002,     // ★ 레벨당 공격속도 증가  (예: 0.02)
  atkSpeedMax:      10.0,   // ★ 초당 공격속도 상한 (무기 보너스를 더해도 이 값을 못 넘음)

  // [이동속도]  단위: 1초에 움직이는 픽셀
  moveSpeedBase:     172,  // 1레벨 이동속도
  moveSpeedPerLevel: 0.2,    // ★ 레벨당 이동속도 증가  (예: 1.5)
  moveSpeedMax:      300,  // ★ 이동속도 상한
};

/* ───── ② 최고 레벨 · 레벨당 필요 경험치 ─────
   필요 경험치 = base × 레벨^power + flat × 레벨
   기본값(30 × 레벨^1.5)은 레벨이 오를수록 완만하게 늘어납니다.
   custom 에 함수를 넣으면 위 공식 대신 그 함수를 씁니다.
     예) custom: (lvl) => 100 * lvl          → 레벨 × 100
     예) custom: (lvl) => 50 * lvl * lvl     → 레벨² × 50                */
const MAX_LEVEL = 5000;       // ★ 최고 레벨
const EXP_NEED = {
  base:   30,       // ★ 기본 계수
  power:  1.5,      // ★ 레벨 지수 (1 = 일직선 증가, 2 = 가파르게 증가)
  flat:   0,        // ★ 레벨당 고정 추가량
  custom: null,     // ★ 직접 계산식 (null 이면 위 공식 사용)
};

/* ───── ③ 장비(검) 능력치 ─────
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
  sword_old:     { name:'낡은검',   reqLevel:1,  atk:5,    atkSpeed:0,    moveSpeed:0,  price:50,    sell:25,    enhCost:20,    color:'#9a8a72' },
  sword_copper:  { name:'구리검',   reqLevel:5,  atk:10,   atkSpeed:0, moveSpeed:0,  price:500,   sell:250,   enhCost:200,   color:'#d9824a' },
  sword_iron:    { name:'철검',     reqLevel:15, atk:20,  atkSpeed:0.10, moveSpeed:5,  price:5000,  sell:2500,  enhCost:2000,  color:'#cfd6e4' },
  sword_diamond: { name:'다이아검', reqLevel:30, atk:1500, atkSpeed:0.20, moveSpeed:10, price:50000, sell:25000, enhCost:20000, color:'#6fe6f2' },
};

/* ───── ④ 강화 ───── (실패해도 장비는 그대로이고 골드만 사라집니다) */
const ENHANCE = {
  atkGrowth:    1.25,   // 강화 1단계마다 무기 공격력 × 1.25
  costGrowth:   1.1,   // 강화 1단계마다 비용 × 1.45
  baseChance:   0.90,   // +0 → +1 성공 확률 (0.90 = 90%)
  chanceDown:   0.05,   // 1단계마다 확률 감소량
  minChance:    0.60,   // 최저 성공 확률
  maxLevel:     10,     // 최대 강화 단계
  sellBonus:    0.2,    // 판매가에 강화 1단계마다 +20%
};

/* ───── ⑤ 조합법 ─────
   need(재료 아이템) × count(개수) + gold(수수료) → result(결과물 1개)
   강화 수치가 낮은 재료부터 사용합니다. */
const RECIPES = [
  { need:'sword_old',    count:3, gold:200,   result:'sword_copper'  },
  { need:'sword_copper', count:3, gold:2000,  result:'sword_iron'    },
  { need:'sword_iron',   count:3, gold:20000, result:'sword_diamond' },
];

/* ───── ⑥ 구역 몬스터 처치 → 공격력 영구 상승 (최고 레벨 이후 스펙업 수단) ─────
   몬스터를 잡을 때마다 '그 구역의 perKill 값'만큼 공격력이 영구적으로 올라갑니다.
   (구역왕은 kingMultiplier 배) 처치 수를 저장해 두기 때문에, 값을 고치고 새로고침하면
   지금까지 잡은 수에도 바뀐 값이 그대로 적용됩니다. */
const KILL_ATK = {
  enabled:        true,    // ★ false 로 끄면 처치 보너스가 없어집니다
  onlyAtMaxLevel: false,   // ★ true: 최고 레벨(MAX_LEVEL)을 달성한 뒤의 처치만 보너스로 인정
  // ★ 구역별 몬스터 1마리당 공격력 상승량 (위에서부터 1구역 ~ 9구역, 소수 가능)
  perKill: [0.01, 0.05, 0.25, 1.25, 6, 30, 150, 750, 3750],
  kingMultiplier: 10,      // ★ 구역왕 처치 시 상승량 배수
  maxBonus:       0,       // ★ 처치 보너스 총합 상한 (0 = 제한 없음)
};

/* ───── ⑥-2 자동공격 ON/OFF · 스킬 단축키 바 ─────
   Auto Attack ON  : 일반 공격이 자동으로 나가고, 맞을 때마다 확률로 스킬이 자동 발동 (스킬 바는 화면에 안 보임)
   Auto Attack OFF : 일반 공격·확률 발동이 멈추고, Z 키(누르고 있으면 계속)로 기본 공격 + 스킬 바가 나타나 Q W E / A S D 키(또는 슬롯 클릭/터치)로 스킬을 직접 사용
   Space 키 또는 HUD 의 'Auto Attack' 버튼으로 ON/OFF
   AUTO_ATTACK.defaultOn            — 처음 시작할 때 자동공격이 켜져 있을지 (게임 안 'Auto Attack' 버튼/Space 로 바꾸면 저장됨)
   AUTO_ATTACK.offKeepsBasicAttack  — true 면 자동공격 OFF 여도 일반 공격은 계속 자동으로 나감 (확률 발동만 멈춤)
   SKILL_BAR.keys   — 슬롯 6개의 키 (KeyboardEvent.code. 한글 입력 상태에서도 같은 자리 키로 동작). 화면 슬롯 배치(3×2)와 같이 윗줄 Q W E / 아랫줄 A S D
   SKILL_BAR.slots  — 슬롯별 스킬 id ('risingSlash' | 'stormBlade' | null = 빈 슬롯). 새 스킬은 skillbar.js 의 SKILL_DEFS 에 등록 후 여기에 넣기 */
const AUTO_ATTACK = { defaultOn: true, offKeepsBasicAttack: false };
const SKILL_BAR = {
  keys:  ['KeyQ', 'KeyW', 'KeyE', 'KeyA', 'KeyS', 'KeyD'],   // 윗줄 Q W E · 아랫줄 A S D
  slots: ['risingSlash', 'stormBlade', null, null, null, null],
};

/* ───── ⑥-3 캐릭터 초상화 (하단 UI 왼쪽 상자 · 로비 카드) ─────
   ★ 초상화는 game/portraits/ 폴더로 관리한다 (sounds 폴더와 같은 방식):
       portraits/knight.png (기사) · portraits/archer.png (궁수) · portraits/mage.png (마법사)
     같은 이름의 PNG 로 덮어쓰기만 하면 로비와 게임 화면 초상화가 바뀐다. 파일이 없으면 portrait.js 의 임시 SVG 그림을 쓴다.
   PORTRAIT.dir  — 초상화 폴더 이름 (기본 'portraits')
   PORTRAIT.src  — (선택) 값을 적으면 폴더를 무시하고 모든 직업이 이 파일 한 장을 쓴다 ('portrait.png' 등). 보통은 비워 둔다
   PORTRAIT.name — (예전 값) 옛 저장을 처음 이전할 때 캐릭터 이름으로만 사용 */
const PORTRAIT = { dir: 'portraits', src: '', name: '기사' };

/* ───── ⑥-4 캐릭터(직업) · 로비 ─────
   로비(lobby.js)에서 캐릭터를 만들 때 고르는 직업. 직업마다 아래 배율이 능력치 계산(stats.js)에 곱해진다.
   name  : 화면에 보이는 직업 이름        tag/desc : 로비 설명 문구
   atk   : 공격력 배율 (1 = 그대로)       spd : 공격속도 배율         move : 이동속도 배율
   reach : 기본 공격 사거리 추가분(px, 0 = 근접). 한 칸 = 90px. 사거리가 있는 직업은 화살/마력탄을 쏜다.
   color : 로비 카드·화살/마력탄 색
   ※ 스킬(Rising Slash · Storm Blade)은 아직 모든 직업이 똑같이 씀 — 직업 전용 스킬은 skills.js · skillbar.js 에 추가할 것
   CHAR_LIMIT.max : 만들 수 있는 캐릭터 수 / nameMax : 이름 최대 글자 수 */
const CLASSES = {
  knight: { name: '기사',   tag: '근접 · 균형형',      desc: '두꺼운 갑옷으로 몬스터 사이를 파고드는 근접 전사.',   atk: 1.00, spd: 1.00, move: 1.00, reach: 0,   color: '#c0463c' },
  archer: { name: '궁수',   tag: '원거리 · 빠른 공격', desc: '멀리서 화살을 쏘는 날랜 사수. 한 방은 약하지만 빠르다.', atk: 0.85, spd: 1.25, move: 1.08, reach: 140, color: '#6fae52' },
  mage:   { name: '마법사', tag: '원거리 · 강한 한 방', desc: '마력탄을 날리는 마법사. 느리지만 한 방이 묵직하다.',   atk: 1.30, spd: 0.80, move: 0.95, reach: 100, color: '#8a6cf0' },
};
const CHAR_LIMIT = { max: 5, nameMax: 8 };

/* ───── ⑦ 스킬 (자동공격 ON: 일반 공격이 맞을 때마다 확률로 자동 발동 / OFF: Q W 키로 직접 사용) ─────
   Rising Slash 는 레벨에 따라 범위가 커지는 단계(Lv.1~)가 있고, 플레이어가 바라보는 방향으로 나갑니다.
   procChance : ★ 발동 확률 (0.15 = 15%, 1 = 항상, 0 = 발동 안 함)
   learnLevel : 이 레벨에 도달하면 자동으로 습득
   coefficient: 스킬 계수 (3.0 = 공격력의 300%)                                   */
const SKILL = {
  name:        'Rising Slash',
  learnLevel:  10,     // 자동 습득 레벨 (= Rising Slash Lv.1)
  procChance:  0.15,   // ★ 발동 확률
  coefficient: 3.0,    // ★ 스킬 계수 (1회 피해 = 공격력 × 계수, ±10% 오차)
  cooldown:    1,      // 재발동 대기시간(초) — 0 이면 대기시간 없음 (자동 발동·수동(Q) 사용 모두 적용)
  width:       1,      // Lv.1 가로 칸 수 (한 칸 = 몬스터 한 마리 자리)
  length:      1,      // Lv.1 전방 길이 칸 수
  // ★ 발동 방향: 0 = 플레이어가 바라보는 방향 그대로(자유 각도), 4 = 상하좌우로 맞춤, 8 = 8방향으로 맞춤
  facingSnap:  0,
  // ★ 범위 업그레이드: 해당 레벨에 도달하면 Rising Slash Lv.2, Lv.3 … 으로 자동 강화됩니다.
  //   level 필수 / width·length 필수 / coefficient 는 쓰면 그 단계부터 스킬 계수를 바꿈 (생략하면 위 값 유지)
  upgrades: [
    { level: 100,  width: 1, length: 3 },   // Rising Slash Lv.2
    { level: 1000,  width: 3, length: 5 },   // Rising Slash Lv.3
    { level: 1500, width: 5, length: 7 },   // Rising Slash Lv.4
  ],
};

/* Storm Blade: 붉은 검들이 발동된 자리를 중심으로 사방으로 펼쳐져 빙글빙글 회전하며(플레이어를 따라가지 않음),
   지속시간 동안 범위 안의 적에게 '초당 공격력 × coefficient' 만큼 피해를 줍니다.
   Rising Slash 처럼 레벨에 따라 범위가 커지는 단계(Lv.1~)가 있습니다. */
const STORM_BLADE = {
  name:        'Storm Blade',
  learnLevel:  20,     // 자동 습득 레벨 (= Storm Blade Lv.1)
  procChance:  0.08,   // ★ 발동 확률
  coefficient: 1.5,    // ★ 스킬 계수 — 초당 피해 = 공격력 × 계수 (1.5 = 초당 공격력의 150%)
  duration:    3,      // 지속시간(초)
  cooldown:    1,      // ★ 수동 사용(자동공격 OFF, W 키) 재사용 대기시간(초). 자동공격 ON 의 확률 발동에는 적용되지 않음
  radius:      90,   // Lv.1 피해 범위 반지름(px)  (한 칸 = 90px)
  blades:      8,      // Lv.1 검 개수 — 바깥쪽 한 겹 기준 (안쪽 3겹은 이 수의 100% / 75% / 50% → Lv.1 총 26자루)
  spinSpeed:   2.0,    // Lv.1 회전 속도 (초당 라디안) — 바깥 겹 기준. 안쪽 겹은 1.35~2.5배로 반대 방향/더 빠르게 돎 (render-storm.js 의 `rs`). 업그레이드로 단계별 변경 가능
  tickRate:    2,      // Lv.1 1초에 몇 번 나눠서 피해를 줄지 (피해 총량은 그대로). 업그레이드로 단계별 변경 가능
  // ★ 범위 업그레이드: 해당 레벨에 도달하면 Storm Blade Lv.2, Lv.3 … 으로 자동 강화됩니다.
  //   level, radius 필수 / blades(바깥 겹 검 수)·coefficient(계수)·duration(지속시간)·spinSpeed(회전 속도)·tickRate(초당 피해 횟수)는
  //   쓰면 그 단계부터 바뀜 (생략하면 앞 단계 값 유지)
  //   ※ radius 는 px 이며 한 칸 = 90px 입니다. (150 ≈ 1.7칸, 270 = 3칸)
  upgrades: [
    { level: 200,  radius: 130, blades: 10, spinSpeed: 4.0, tickRate: 4 },   // Storm Blade Lv.2
    { level: 2000, radius: 200, blades: 12, spinSpeed: 2.0, tickRate: 8 },   // Storm Blade Lv.3
    { level: 2500, radius: 250, blades: 14, spinSpeed: 0.2, tickRate: 20 },   // Storm Blade Lv.4
  ],
};

/* ───── ⑧ 구역별 몬스터 체력 · 골드 · 경험치 ───── (위에서부터 1구역 ~ 9구역)
   ★ ZONE_GOLD / ZONE_EXP 는 몬스터 1마리를 잡을 때 얻는 양입니다. (구역왕은 10배) */
const ZONE_HP = [
  10,            // 1구역 썩은 숲        · 멧돼지
  100,           // 2구역 독 늪          · 슬라임
  1000,          // 3구역 고블린 소굴    · 고블린
  10000,         // 4구역 망자의 묘지    · 스켈레톤
  100000,        // 5구역 핏빛 황무지    · 오크
  1000000,       // 6구역 무너진 폐허    · 트롤
  10000000,      // 7구역 골렘 광산      · 골렘
  100000000,     // 8구역 저주받은 첨탑  · 가고일
  1000000000,    // 9구역 화산 용둥지    · 드래곤
];
const ZONE_GOLD = [5, 15, 45, 135, 405, 1215, 3645, 10935, 32805];        // ★ 구역별 골드 획득량
const ZONE_EXP  = [10, 30, 90, 270, 810, 2430, 7290, 21870, 65610];       // ★ 구역별 경험치 획득량

/* ───── ⑧-2 구역왕 부활시간 ─────
   구역왕을 잡은 뒤 다시 나타날 때까지의 시간(초). 위에서부터 1구역 ~ 9구역.
   (일반 몬스터 부활시간은 NORMAL_RESPAWN) */
const KING_RESPAWN = [
  180,   // 1구역 썩은 숲        · 멧돼지 왕
  180,   // 2구역 독 늪          · 슬라임 왕
  180,   // 3구역 고블린 소굴    · 고블린 왕
  180,   // 4구역 망자의 묘지    · 스켈레톤 왕
  180,   // 5구역 핏빛 황무지    · 오크 왕
  180,   // 6구역 무너진 폐허    · 트롤 왕
  180,   // 7구역 골렘 광산      · 골렘 왕
  180,   // 8구역 저주받은 첨탑  · 가고일 왕
  180,   // 9구역 화산 용둥지    · 드래곤 왕
];
const NORMAL_RESPAWN = 2;   // ★ 일반 몬스터 부활시간(초)

/* ───── ⑧-3 구역왕 레어템 드랍 ─────
   구역왕을 처치하면 dropRate 확률로 그 구역의 레어 무기가 바닥에 떨어집니다 (Z 로 줍기).
   레어 무기는 일반 검처럼 인벤토리에 있으면 '가장 공격력이 높은 무기'가 자동 장착되고, 강화 · 판매도 됩니다. (상점 구매 목록에는 없음)
   enabled   : false 로 끄면 레어템이 떨어지지 않습니다 (이미 가진 레어템은 그대로 유지)
   위에서부터 1구역 ~ 9구역:
   name      : 아이템 이름                 dropRate : ★ 드랍률 (0.05 = 5%, 1 = 항상, 0 = 안 떨어짐)
   reqLevel  : 필요 레벨                   atk      : ★ 공격력 추가
   atkSpeed  : ★ 공격속도 추가(초당 횟수)   moveSpeed : ★ 이동속도 추가
   sell      : 상점 판매가                 enhCost  : +0 → +1 강화 비용
   color     : 칼날 색 */
const KING_DROP = {
  enabled: true,
  items: [
    { name:'멧돼지왕의 엄니검',   dropRate:0,  reqLevel:1,   atk:40,       atkSpeed:0.05, moveSpeed:2,  sell:300,       enhCost:250,       color:'#c98f5a' },
    { name:'슬라임왕의 점액검',   dropRate:0,  reqLevel:5,   atk:200,      atkSpeed:0.10, moveSpeed:4,  sell:3000,      enhCost:2500,      color:'#5fe0b0' },
    { name:'고블린왕의 녹슨검',   dropRate:0,  reqLevel:15,  atk:1000,     atkSpeed:0.15, moveSpeed:6,  sell:30000,     enhCost:25000,     color:'#b4cf4a' },
    { name:'스켈레톤왕의 뼈검',   dropRate:0,  reqLevel:30,  atk:5000,     atkSpeed:0.20, moveSpeed:8,  sell:300000,    enhCost:250000,    color:'#e8e2cc' },
    { name:'오크왕의 대검',       dropRate:0,  reqLevel:60,  atk:25000,    atkSpeed:0.25, moveSpeed:10, sell:3000000,   enhCost:2500000,   color:'#e0823a' },
    { name:'트롤왕의 마석검',     dropRate:0,  reqLevel:100, atk:125000,   atkSpeed:0.30, moveSpeed:12, sell:30000000,  enhCost:25000000,  color:'#b890ff' },
    { name:'골렘왕의 암석검',     dropRate:0,  reqLevel:150, atk:625000,   atkSpeed:0.35, moveSpeed:14, sell:300000000, enhCost:250000000, color:'#9ea39a' },
    { name:'가고일왕의 흑석검',   dropRate:0, reqLevel:200, atk:3125000,  atkSpeed:0.40, moveSpeed:16, sell:3e9,       enhCost:2.5e9,     color:'#7d86a0' },
    { name:'드래곤왕의 용염검',   dropRate:0,  reqLevel:300, atk:15625000, atkSpeed:0.50, moveSpeed:20, sell:3e10,      enhCost:2.5e10,    color:'#ff5a2a' },
  ],
};
// 레어 무기를 무기 목록(WEAPONS)에 등록 — 아이템 id 는 kingdrop1 ~ kingdrop9 (구역 번호)
const KING_DROP_ID = (zone) => 'kingdrop' + (zone + 1);
KING_DROP.items.forEach((d, i) => {
  WEAPONS[KING_DROP_ID(i)] = { name:d.name, reqLevel:d.reqLevel, atk:d.atk, atkSpeed:d.atkSpeed, moveSpeed:d.moveSpeed,
    price:0, sell:d.sell, enhCost:d.enhCost, color:d.color, rare:true };
});

/* ───── ⑨ 샌드백 (상점 옆, 체력 무제한) ─────
   enabled 를 false 로 바꾸면 샌드백이 사라집니다. 피해량·DPS 를 확인하는 용도이며 보상은 없습니다. */
const SANDBAG = {
  enabled:   true,     // ★ 샌드백 켜기 / 끄기
  offsetX:   210,      // 상점에서 오른쪽으로 떨어진 거리 (음수면 왼쪽)
  offsetY:   28,       // 상점에서 아래로 떨어진 거리
  dpsWindow: 5,        // DPS 를 계산하는 시간(초)
};

/* ───── ⑩ 소리 기본 음량 ───── (0 ~ 1 / 게임 안 '소리' 버튼에서 바꾸면 그 값이 저장됩니다) */
const SOUND = { sfxDefault: 1, bgmDefault: 1 };

/* ───── ⑩-2 스킬 이펙트 ─────
   스킬 타격음은 고정입니다: Rising Slash = sounds/rising_slash/소리1.wav, Storm Blade = sounds/storm_blade/소리1.wav
   (소리를 바꾸고 싶으면 그 wav 파일을 같은 이름으로 교체하세요 — 선택 메뉴는 없습니다)
   SKILL_FX  : 스킬 이펙트(화면 연출) 켜기/끄기. 게임 안 '이펙트' 버튼으로 바꾸면 그 값이 저장됩니다.
               defaultOn         — 처음 시작할 때 켜져 있을지
               keepCalloutOnOff  — 이펙트를 꺼도 스킬 이름 글자(예: Rising Slash Lv.1)는 띄울지
               ※ 이펙트를 꺼도 피해·소리·쿨타임은 그대로입니다. 그리는 것만 생략됩니다. */
const SKILL_FX  = { defaultOn: true, keepCalloutOnOff: true };

/* ───── ⑩-3 화면 확대 / 축소 ─────
   조작: 마우스 휠 · 키보드 + / − (0 = 100%) · 화면 오른쪽 위 슬라이더와 버튼 · 터치 두 손가락 벌리기/모으기
   min / max  — 배율 한계 (0.5 = 50%, 3 = 300%)
   def        — 처음 시작할 때 배율 (이후에는 마지막에 쓴 배율이 저장됨)
   step       — +/− 버튼·키를 한 번 누를 때 변하는 양 (0.25 = 25%p)
   wheel      — 휠 민감도 (클수록 한 번 굴릴 때 많이 변함)
   smooth     — 배율이 목표값을 따라가는 속도 (클수록 빠름, 0 이면 즉시 변경) */
const ZOOM_VIEW = { min: 0.5, max: 3, def: 1, step: 0.25, wheel: 0.0015, smooth: 14 };

/* ───── ⑪ 인벤토리 ───── */
const INV_SIZE = 6;      // 칸 수 (7 → 6 으로 줄임. 옛 저장의 7번째 칸 아이템은 inventory.js 가 빈칸/바닥으로 옮겨 줌)
const STACK_MAX = 100;   // 한 칸에 겹칠 수 있는 최대 개수
const MISC_ITEMS = {
  gold1: { name:'+1 골드', label:'+1', sell:1 },   // 썩은 숲 몬스터가 떨어뜨리는 아이템
};
/* ═══════════════════ 설정 끝 ═══════════════════ */
