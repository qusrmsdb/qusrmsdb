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
  sword_copper:  { name:'구리검',   reqLevel:5,  atk:30,   atkSpeed:0.08, moveSpeed:0,  price:500,   sell:250,   enhCost:200,   color:'#d9824a' },
  sword_iron:    { name:'철검',     reqLevel:15, atk:200,  atkSpeed:0.10, moveSpeed:5,  price:5000,  sell:2500,  enhCost:2000,  color:'#cfd6e4' },
  sword_diamond: { name:'다이아검', reqLevel:30, atk:1500, atkSpeed:0.20, moveSpeed:10, price:50000, sell:25000, enhCost:20000, color:'#6fe6f2' },
};

/* ───── ④ 강화 ───── (실패해도 장비는 그대로이고 골드만 사라집니다) */
const ENHANCE = {
  atkGrowth:    1.25,   // 강화 1단계마다 무기 공격력 × 1.25
  costGrowth:   1.45,  // 강화 1단계마다 비용 × 1.45 (골드 소모처 역할)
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
  // ★ [소프트캡 방식] 구역별 보너스는 처치 수가 늘수록 'cap' 에 가까워지되 절대 넘지 않습니다.
  //   구역 보너스 = cap × (1 - e^(-처치수 / half))   (처치수 = 일반 처치 + 구역왕 처치 × kingMultiplier)
  //   cap  : ★ 구역별 최대 보너스 (위에서부터 1구역 ~ 15구역). 약 '그 구역 몬스터 체력 ÷ 10' — 이 구역을 한 번에 정리할 수 있는 정도
  //   half : ★ 포화 속도. 처치 수가 half 일 때 cap 의 63%, 2×half 일 때 86%, 3×half 일 때 95%
  //   ※ 다음 구역으로 넘어가는 힘은 장비(구역왕 레어 무기 · 강화)가 맡도록 설계했습니다.
  cap:  [1, 10, 100, 1000, 1e4, 1e5, 1e6, 1e7, 1e8, 1e9, 1e10, 1e11, 1e12, 1e13, 1e14],
  half: 2000,
  kingMultiplier: 10,      // ★ 구역왕 처치 시 상승량 배수
  maxBonus:       0,       // ★ 처치 보너스 총합 상한 (0 = 제한 없음. 소프트캡이 있어서 보통 0 으로 둠)
};

/* ───── ⑥-2 자동공격 ON/OFF · 스킬 단축키 바 ─────
   자동사냥 ON  : 지금 자리에 깃발을 세우고 깃발 근처 적부터 쫓아가 처치 (한번 정해진 적은 처치할 때까지 안 바뀜). 일반 공격이 자동으로 나가고, 맞을 때마다 확률로 스킬이 자동 발동. 스킬 바는 잠김
   자동사냥 OFF : 일반 공격·확률 발동이 멈추고, 스킬 바 잠금이 풀려 Q W E / A S D 키(또는 슬롯 클릭/터치)로 스킬을 직접 사용
   ON/OFF 와 상관없이 Z 키(누르고 있으면 계속)는 기본 공격 — 사거리 안에 적이 없으면 허공 공격
   Space 키 또는 HUD 의 '자동사냥' 버튼으로 ON/OFF (11차에 예전 '자동사냥' 과 'Auto Attack' 을 하나로 합침)
   AUTO_ATTACK.defaultOn            — 처음 시작할 때 자동사냥(=Auto Attack)이 켜져 있을지 (게임 안 '자동사냥' 버튼/Space 로 바꾸면 저장됨)
   AUTO_ATTACK.offKeepsBasicAttack  — true 면 자동사냥 OFF 여도 일반 공격은 계속 자동으로 나감 (확률 발동만 멈춤)
   SKILL_BAR.keys   — 슬롯 6개의 키 (KeyboardEvent.code. 한글 입력 상태에서도 같은 자리 키로 동작). 화면 슬롯 배치(3×2)와 같이 윗줄 Q W E / 아랫줄 A S D
   SKILL_BAR.slots  — 슬롯별 스킬 id ('risingSlash' | 'stormBlade' | null = 빈 슬롯). 새 스킬은 skillbar.js 의 SKILL_DEFS 에 등록 후 여기에 넣기 */
const AUTO_ATTACK = { defaultOn: false, offKeepsBasicAttack: false };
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
  //   level 필수 / width·length 필수 / ★ coefficient(스킬 계수, 3.0 = 공격력의 300%) 는 쓰면 그 단계부터 계수가 바뀜 (생략하면 앞 단계 값 유지)
  //   아래 값은 모두 기본 계수(3.0)와 같게 둔 것 — 숫자를 바꾸면 그 단계부터 피해가 달라지고, 스킬 바 카드·스탯 창·'다음 강화' 표시에도 반영됩니다
  upgrades: [
    { level: 100,  width: 1, length: 3, coefficient: 3.0 },   // Rising Slash Lv.2
    { level: 1000,  width: 3, length: 5, coefficient: 3.0 },   // Rising Slash Lv.3
    { level: 1500, width: 5, length: 7, coefficient: 3.0 },   // Rising Slash Lv.4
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
  respawnDist: 4,      // 켜져 있는 동안 플레이어가 소환 자리에서 이만큼(px) 이상 움직였으면, 다시 발동될 때 옛 자리에 지속시간만 채우지 않고 '지금 위치'에 새로 소환
  cooldown:    1,      // ★ 수동 사용(자동공격 OFF, W 키) 재사용 대기시간(초). 자동공격 ON 의 확률 발동에는 적용되지 않음
  radius:      90,   // Lv.1 피해 범위 반지름(px)  (한 칸 = 90px)
  blades:      8,      // Lv.1 검 개수 — 바깥쪽 한 겹 기준 (안쪽 3겹은 이 수의 100% / 75% / 50% → Lv.1 총 26자루)
  spinSpeed:   2.0,    // Lv.1 회전 속도 (초당 라디안) — 바깥 겹 기준. 안쪽 겹은 1.35~2.5배로 반대 방향/더 빠르게 돎 (render-storm.js 의 `rs`). 업그레이드로 단계별 변경 가능
  tickRate:    2,      // Lv.1 1초에 몇 번 나눠서 피해를 줄지 (피해 총량은 그대로). 업그레이드로 단계별 변경 가능
  // ★ 범위 업그레이드: 해당 레벨에 도달하면 Storm Blade Lv.2, Lv.3 … 으로 자동 강화됩니다.
  //   level, radius 필수 / blades(바깥 겹 검 수)·★coefficient(스킬 계수: 초당 피해 = 공격력 × 계수)·duration(지속시간)·spinSpeed(회전 속도)·tickRate(초당 피해 횟수)는
  //   쓰면 그 단계부터 바뀜 (생략하면 앞 단계 값 유지). 아래 coefficient 는 기본 계수(1.5)와 같게 둔 값 — 바꾸면 그 단계부터 피해가 달라짐
  //   ※ radius 는 px 이며 한 칸 = 90px 입니다. (150 ≈ 1.7칸, 270 = 3칸)
  upgrades: [
    { level: 200,  radius: 130, blades: 10, coefficient: 1.5, spinSpeed: 4.0, tickRate: 4 },   // Storm Blade Lv.2
    { level: 2000, radius: 200, blades: 12, coefficient: 1.5, spinSpeed: 2.0, tickRate: 8 },   // Storm Blade Lv.3
    { level: 2500, radius: 250, blades: 14, coefficient: 1.5, spinSpeed: 0.2, tickRate: 20 },   // Storm Blade Lv.4
  ],
};

/* ───── ⑧ 구역별 몬스터 체력 · 골드 · 경험치 ───── (위에서부터 1구역 ~ 15구역)
   ★ ZONE_GOLD / ZONE_EXP 는 몬스터 1마리를 잡을 때 얻는 양입니다. (구역왕은 10배) */
const ZONE_HP = [
  10,              // 1구역 독 늪 · 슬라임
  100,             // 2구역 썩은 숲 · 멧돼지
  1000,            // 3구역 달빛 설원 · 늑대
  10000,           // 4구역 고블린 소굴 · 고블린
  100000,          // 5구역 망자의 묘지 · 스켈레톤
  1000000,         // 6구역 역병의 마을 · 좀비
  10000000,        // 7구역 비늘 사원 · 리자드맨
  100000000,       // 8구역 핏빛 황무지 · 오크
  1000000000,      // 9구역 무너진 폐허 · 트롤
  10000000000,     // 10구역 식인 고개 · 오우거
  100000000000,    // 11구역 골렘 광산 · 골렘
  1000000000000,   // 12구역 저주받은 첨탑 · 가고일
  10000000000000,  // 13구역 죽음의 서고 · 리치
  100000000000000, // 14구역 불타는 지옥문 · 데몬
  1000000000000000, // 15구역 화산 용둥지 · 드래곤
];
const ZONE_GOLD = [5, 15, 45, 135, 405, 1215, 3645, 10935, 32805, 98415, 295245, 885735, 2657205, 7971615, 23914845];        // ★ 구역별 골드 획득량
const ZONE_EXP  = [30, 90, 270, 810, 2430, 7290, 21870, 65610, 196830, 590490, 1771470, 5314410, 15943230, 47829690, 1];       // ★ 구역별 경험치 획득량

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
  180,   // 7구역 비늘 사원 · 리자드맨 왕
  180,   // 8구역 핏빛 황무지 · 오크 왕
  180,   // 9구역 무너진 폐허 · 트롤 왕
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
    { id:'kingdrop12', name:'리자드맨왕의 비늘검', dropRate:0.05, reqLevel:150, atk:625000, atkSpeed:0.35, moveSpeed:14, sell:300000000, enhCost:250000000, color:'#3fd08a' },
    { id:'kingdrop5', name:'오크왕의 대검', dropRate:0.05, reqLevel:200, atk:3125000, atkSpeed:0.40, moveSpeed:16, sell:3e9, enhCost:2.5e9, color:'#e0823a' },
    { id:'kingdrop6', name:'트롤왕의 마석검', dropRate:0.04, reqLevel:300, atk:15625000, atkSpeed:0.50, moveSpeed:20, sell:3e10, enhCost:2.5e10, color:'#b890ff' },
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
    price:0, sell:d.sell, enhCost:d.enhCost, color:d.color, rare:true };
});

/* ───── ⑧-4 비밀 던전 포털 ─────
   각 구역에서 몬스터를 killsNeeded 마리 처치하면, 그 구역 안 '랜덤한 위치'에 포털이 생깁니다.
   포털 가까이 가서 Z 를 누르면 비밀 던전으로 들어가고, 던전 안 '돌아가는 포털'에서 Z 를 누르면 나옵니다.
   위에서부터 1구역 ~ 15구역:
   killsNeeded   : ★ 구역별 포털이 생기는 데 필요한 처치 수 (그 구역 몬스터만 셈. 포털이 떠 있는 동안은 세지 않음)
   countKing     : 구역왕 처치도 처치 수에 넣을지
   portalSeconds : 포털이 유지되는 시간(초). 0 이면 들어갈 때까지 계속 유지
   mobCount      : 던전 안 몬스터 수 (그 구역 몬스터와 같은 종류)
   boss          : true 면 던전 가운데에 구역왕이 나옴 (구역왕 레어템 드랍 확률도 그대로 적용)
   hpMul         : 던전 몬스터 체력 배율        rewardMul : 던전 몬스터 골드·경험치 배율
   timeLimit     : 던전 제한 시간(초). 시간이 다 되면 밖으로 쫓겨남. 0 이면 제한 없음 */
const SECRET_DUNGEON = {
  enabled:       true,
  killsNeeded:   [0, 0, 0, 60, 70, 80, 90, 100, 120, 140, 160, 180, 200, 220, 240],   // ★ 1구역 ~ 15구역 (0 = 그 구역은 비밀 던전 포털이 안 열림 — 지금 1~3구역은 비활성화. 되살리려면 예전 값: 30, 40, 5)
  countKing:     true,
  portalSeconds: 0,
  mobCount:      10,
  boss:          true,
  hpMul:         3,
  rewardMul:     6,
  timeLimit:     120,
};

/* ───── ⑧-4b 플레이어 HP ─────
   cells : ★ HP 칸 수 (기본 4칸). 하단 정보창 + 캐릭터 머리 위에 칸으로 나뉜 바로 표시됩니다.
   (지금은 '그리기'만 있고, 피해를 받는 규칙은 아직 없음 — playerhp.js 의 hurtPlayer(칸수) / healPlayer(칸수) 로 바꿀 수 있음) */
const PLAYER_HP = { cells: 8 };

/* ───── ⑧-4c 비밀 던전 보스 (특수 던전) ─────
   zone : 이 구역(0부터. 2 = 3구역 달빛 설원)의 비밀 던전은 일반 몬스터·구역왕 없이 보스 1마리만 나옵니다.
   name : 보스 이름       timeLimit : 던전 제한 시간(초, 0 = 없음)
   (지금은 모습만 그려져 있고 공격·피격 규칙은 아직 없음 — render-boss.js 가 그림) */
const SECRET_BOSS = { zone: 2, name: '비연', timeLimit: 0,
  inField: true,   // ★ true: 3구역 비밀 던전 포털에서 Z 를 누르면 던전 방으로 가지 않고, 지금 있는 맵(초원의 숲)에서 비연이 출현 (연출·규칙은 BIYEON_FIELD · field.js). false: 예전처럼 던전 방으로 이동
};

/* ───── ⑧-4c2 비연 현장 출현 연출 (SECRET_BOSS.inField = true 일 때) ─────
   시간은 '포털에서 Z 를 누른 순간'부터 센 초. 흐름: 하늘이 어두워짐(darkIn) → 번개 ① (경고) → 번개 ② 초원의 숲 몬스터 전체 제거(wipeAt) → 번개 ③ 비연 등장(appearAt) → 전투 시작(fightAt)
   dark          : 어둠 농도 (0~1, 클수록 캄캄함. 전투 내내 유지되고 끝나면 lightFade 초에 걸쳐 밝아짐)
   darkIn        : 어두워지는 데 걸리는 시간
   strike1       : 첫 번째(경고) 번개 시각     wipeAt : 몬스터 전체가 사라지는 번개 시각     appearAt : 비연이 나타나는 번개 시각     fightAt : 비연이 공격을 시작하고 때릴 수 있게 되는 시각
   endDelay      : 비연을 쓰러뜨린 뒤 하늘이 개기 시작할 때까지의 여유(초)      lightFade : 밝아지는 데 걸리는 시간
   respawnSpread : 비연전이 끝난 뒤 사라졌던 몬스터가 다시 나타날 때 퍼지는 시간(초, 한꺼번에 튀어나오지 않게)
   ambient       : 전투 중 가끔 치는 약한 번개 {on, min, max(간격 초), flash(밝기 0~1)} — 켜 두면 분위기용, 피해·판정 없음
   ── 전투 구역 · 스킬 크기 (field.js · boss.js) ──
   fullMap       : ★ true  = 비연 전투 구역이 '초원의 숲 맵 전체'(맵 가장자리에서 mapMargin 안쪽)가 됨 — 대신 비연 스킬이 skillScale 배로 커짐
                   false = 예전처럼 던전 방(DG_ROOM)과 같은 크기의 작은 사각형을 포털 자리에 놓고 그 안에서만 싸움 (이때는 skillScale 도 1 로 두는 걸 권장)
   mapMargin     : fullMap 일 때 맵 가장자리에서 전투 구역까지의 여백(px)
   skillScale    : ★ 현장 보스전 동안 비연 스킬의 '크기 배율'. 1 = 던전 방 기준 원래 크기, 2 = 두 배.
                   곱해지는 것 = 길이·반경·폭·사거리(베기 범위/진공 칼날/급강하 폭·거리/투창 크기·사거리/상승 기류 두께/폭풍의 눈 반경·돌·나무 크기)와
                   그것을 따라가는 속도(칼날·수리검·돌·나무·비연 이동속도). 그대로인 것 = 시간(예고·후딜·쿨타임) · 피해(HP 칸) · 폭풍의 눈 끌어당기는 힘(플레이어가 맞서 버틸 수 있게) · 비연 몸 크기·맞는 크기.
                   → 예고 시간은 그대로인데 범위만 커지므로 난이도가 확 오름. 너무 어려우면 1.5 처럼 낮추거나 BIYEON_AI 의 windup/warn 을 늘릴 것
   debrisDist    : fullMap 일 때 폭풍의 눈 투사체(돌·나무)가 '플레이어 주위 이 거리(px) 범위의 무작위 지점'에서 날아옴 [최소, 최대]
                   (맵이 너무 커서 맵 테두리에서 쏘면 닿기 전에 사라지거나 한참 걸리기 때문. 화면 가장자리 바깥쯤에서 날아오게 잡음)
   spawnDist     : fullMap 일 때 비연이 등장하는 자리 = 플레이어에서 맵 가운데 쪽으로 이만큼(px) 떨어진 곳 */
const BIYEON_FIELD = {
  dark: .62, darkIn: 1.4, strike1: 1.0, wipeAt: 2.0, appearAt: 3.0, fightAt: 3.8,
  endDelay: 1.6, lightFade: 2.2, respawnSpread: 3,
  ambient: { on: true, min: 7, max: 14, flash: .22 },
  fullMap: true, mapMargin: 40, skillScale: 1.5, debrisDist: [640, 1000], spawnDist: 560,
  fullscreen: true,   // ★ true: 비연 보스전이 시작될 때 브라우저를 전체화면으로 (브라우저 규칙상 Z 를 누른 직후에만 가능 — 안 되면 조용히 넘어감. ESC 로 언제든 해제). 보스전이 끝나도 전체화면은 유지
};

/* ───── ⑧-4c3 비연의 종 (초원의 숲 몬스터 처치 → 낮은 확률로 종 소환 → 종을 울리면 비연 출현) ─────
   종은 3구역 비밀 던전 포털(SECRET_BOSS.zone)과 같은 역할입니다 — Z 로 울리면 그 포털을 탔을 때와 똑같이 비연이 나타납니다(field.js).
   · 종이 나오는 맵 = 비연이 출현하는 맵(SECRET_BOSS.zone 이 속한 맵 = 초원의 숲). 그 맵 일반 몬스터·구역왕을 잡을 때마다 굴림.
   · 종은 한 번에 하나만 있고, 울릴 때까지(seconds 가 0 이면) 사라지지 않음. 저장하지 않음(새로고침하면 사라짐).
   · 종이 나올 자리 = 그 맵 구역 3개 중 하나 안 무작위(구역 가장자리 edge px 제외). */
const BIYEON_BELL = {
  enabled:   true,
  dropRate:  .22,    // ★ 일반 몬스터 한 마리를 잡을 때 종이 나올 확률 (0.02 = 2%)
  kingRate:  .10,    // ★ 구역왕을 잡을 때 확률
  seconds:   0,      // 종이 떠 있는 시간(초). 0 = 울릴 때까지 무제한
  edge:      90,     // 구역 가장자리에서 이만큼 안쪽에만 나옴
  ringTime:  1.6,    // Z 로 울린 뒤 비연 출현 연출이 시작되기까지(초) — 종이 흔들리고 종소리가 울리는 시간
  near:      80,     // 이 거리 안에서 Z 를 누르면 울림 (맵 포털과 같은 PORTAL_NEAR 보다 약간 넓게)
  rgba:      'rgba(150,170,255,',   // 종 주변 빛 색 (비연의 푸른 기운)
};

/* ───── ⑧-4d 비연 공격 패턴 (boss.js 가 실행, render-bossfx.js 가 예고·이펙트를 그림) ─────
   거리·크기는 px (한 칸 = 90px), 시간은 초. 패턴: 베기(근접) · 진공 칼날(원거리) · 제비 반환(급강하) · 투창(부채꼴 수리검) · 상승 기류(체력 50% 미만에서 1회, 회오리 테두리) · 폭풍의 눈(체력과 무관하게 쿨타임마다, 필살기). (선회 킥은 나중에 추가 예정)
   footY   : 베기 부채꼴이 시작되는 기준점이 그림 중심(몸통)보다 몇 px 아래인지 (발톱 높이쯤. 피해 판정·예고 범위의 중심)
   think   : 한 패턴이 끝난 뒤 다음 패턴까지 쉬는 시간(짧을수록 정신없이 공격)      approach : 플레이어 쪽으로 다가가는 속도(px/s, 0 이면 제자리)
   keepAway/retreatSpeed : 플레이어가 keepAway(px) 안으로 붙고 베기 쿨타임 중이면 retreatSpeed(px/s)로 물러나 접근을 막음
   invuln  : 피해를 받은 뒤 잠깐 무적인 시간(연속 피격 방지)
   hp      : ★ 비연 체력 (플레이어 공격·스킬로 깎임. 0 이 되면 쓰러지고 던전 클리어)
   hitRadius : 비연을 때릴 수 있는 몸 크기(px). 클수록 멀리서도 맞고 스킬 범위에도 잘 걸림
   reward  : 처치 보상 {gold, exp}
   deathDelay : 플레이어가 쓰러진 뒤 던전 밖으로 쫓겨나기까지의 시간(초)
   slash 베기 — 비연의 발톱 수리검으로 전방 부채꼴을 두 번 연속 빠르게 할퀴는 근접 패턴
     range  : 이 거리 안에 플레이어가 있으면 사용   radius : 부채꼴 반경   arc : 부채꼴 전체 각도(도)
     windup : 예고(붉은 부채꼴) 시간   gap : 첫 번째와 두 번째 할퀴기 사이   recover : 후딜   lunge : 앞으로 내딛는 거리
     damage : 한 번 맞을 때 깎이는 HP 칸 (두 번 다 맞으면 2배)   cooldown : 베기를 쓴 뒤 다시 쓸 수 있을 때까지(초, 비연 머리 위 쿨타임 바)
   wind 진공 칼날(윈드 커터) — 공중에 떠올라 날개를 크게 휘둘러 초승달 모양의 거대한 바람 칼날을 플레이어 쪽으로 날림 (바닥에 붉은 직선 띠로 예고)
     minRange/maxRange : 플레이어가 이 거리 안일 때만 사용(너무 붙으면 베기가 우선)   windup : 예고(날개를 들어올리는) 시간   recover : 후딜
     speed : 칼날 날아가는 속도(px/s)   radius : 초승달 호의 반지름(클수록 거대·완만)   arc : 호의 각도(도)   thickness : 가운데 두께(판정 두께)
     maxDist : 최대 비행 거리   damage : 맞을 때 깎이는 HP 칸(한 칼날에 한 번만)   cooldown : 재사용 대기(초)   hoverZ : 시전 중 떠오르는 높이   recoil : 발사 순간 뒤로 밀리는 거리
   swoop 제비 반환(급강하 돌진) — 공중으로 올라 플레이어를 조준한 뒤, 번개처럼 대각선으로 급강하해 스쳐 지나가며 벰 (바닥에 붉은 대각선 띠로 예고. 조준은 lockAt 지점에서 고정)
     startDist : 플레이어에서 이만큼 떨어진 대각선 위(공중)에서 시작   angle : 대각선 기울기(도, 수평 기준)   overshoot : 플레이어를 지나 더 달리는 거리
     rise : 떠오르며 자리 잡는 시간   aim : 공중에서 조준하는 시간(예고 띠 표시)   lockAt : aim 중 이 비율 지점에서 조준 고정(0~1)   dive : 급강하 시간(짧을수록 빠름)   recover : 후딜
     width : 돌진 판정 폭(px)   airZ : 공중 높이   flySpeed : 시작 자리로 날아가는 속도(px/s)   damage : 맞을 때 깎이는 HP 칸   cooldown : 재사용 대기(초)
   throw 투창(수리검 부채꼴) — 비연이 수리검을 부채꼴로 흩뿌려 던짐. 수리검 사이 '빈틈'으로 비켜 가면 피함 (바닥에 수리검 길마다 붉은 선으로 예고, 선과 선 사이가 안전 구간)
     minRange/maxRange : 플레이어가 이 거리 안일 때만 사용   count : 한 번에 던지는 수리검 수(홀수 권장 — 가운데 수리검이 플레이어를 향함)
     step : 수리검 사이 각도(도). 클수록 빈틈이 넓음 (빈틈 폭 ≈ 거리 × step(라디안) − 수리검 크기)   waves : 연속으로 던지는 횟수(2 이상이면 다음 번은 반 칸 어긋나게 던져 방금의 빈틈을 막음)
     waveGap : 연속 던지기 사이 간격(초)   windup : 예고 시간   recover : 후딜   speed : 수리검 속도(px/s)   radius : 수리검 판정 반지름(px)   maxDist : 최대 비행 거리
     damage : 맞을 때 깎이는 HP 칸(수리검 하나에 한 번). 날아가는 것은 비연의 발톱에 달린 곡도(곡도 수리검) — 빙글 돌며 날아감   cooldown : 재사용 대기(초)
   updraft 상승 기류 생성 — ★ 비연 체력이 triggerHp(비율) 미만으로 떨어지면 딱 한 번 발동(다른 패턴보다 우선). 맵(던전 방) 테두리에 회오리바람이 솟아
     테두리에서 inset px 안쪽까지가 '회오리 구역'이 되고, 플레이어가 닿으면 즉사. 한 번 생기면 사라지지 않고 계속 남아 이동 반경이 영구히 좁아짐
     triggerHp : 발동 체력 비율(0.5 = 50% 미만)   warn : 예고 시간(초, 이 동안은 안전 — 붉은 띠로 앞으로 회오리가 될 자리를 보여 줌)
     grow : 회오리가 테두리에서 최종 위치(inset)까지 안쪽으로 밀려오는 시간(초, 밀려오는 중에도 닿으면 즉사)   inset : 최종적으로 회오리가 차지하는 테두리 두께(px, 클수록 안전 구역이 좁아짐)
     (비연 날아다니는 범위는 방 테두리에서 150px 안쪽이라 inset 을 150 이하로 두면 비연이 회오리 안으로 들어가지 않음)
   eye 폭풍의 눈(Eye of the Storm) — ★ 비연의 마지막 기술이자 필살기. ★ 체력과 상관없이 쿨타임(cooldown)마다 발동(다른 패턴보다 우선). 전투 시작 후 startCd 초가 지나면 첫 발동, 끝난 뒤 cooldown 초 지나면 다시 발동. 비연 체력바 바로 밑 쿨타임 바가 이 패턴만 표시.
     비연이 던전 방 한가운데 상공으로 날아올라 거대한 회오리를 일으키고, 플레이어를 중앙으로 끌어당김. ★ 중앙 '눈'(eyeRadius)에 닿으면 즉사(그로기 때는 눈이 사라져 안전) — 끌려가지 않게 이동속도로 맞서 버티며 투사체를 피해야 함.
     플레이어는 방 테두리에서 날아오는 투사체(돌 · 나무)를 피해야 함(바닥에 붉은 길로 warn 초 예고). 끝나면 비연이 땅에 떨어져 stun 초 동안 그로기(탈진) — 이때 받는 피해 stunDmgMul 배.
     cooldown : 재사용 대기(초, 필살기가 끝난 시점부터 셈)   startCd : 전투 시작 후 첫 발동까지(초)   rise : 중앙으로 떠올라 회오리를 일으키는 시간(초, 이 동안은 끌림 없음)   flySpeed : 중앙으로 날아가는 속도(px/s)   airZ : 공중 높이
     pullTime : 끌어당기는 시간(초)   pullSpeed : 끌어당기는 속도(px/s — 플레이어 이동속도(172~300)보다 약하면 버티며 움직일 수 있음)   pullRamp : 끌림이 최대가 되기까지 걸리는 시간(초)   eyeRadius : ★ 즉사하는 중앙 눈 반지름(px, 플레이어 몸이 이 원에 닿으면 사망)   killFrom : 회오리 세기(0~1)가 이 값 이상 자란 뒤부터 즉사 판정(상승 중 너무 일찍 죽지 않게)
     interval : [처음, 끝] 투사체 발사 간격(초, 시간이 갈수록 빨라짐)   multiAt : 이 진행률(0~1) 이후엔 한 번에 2개씩 발사   warn : 투사체 예고 시간(초)   lockAt : 예고 중 이 비율 지점에서 조준 고정(0~1)   spread : 조준 오차(±도)
     treeChance : 나무가 나올 확률(나머지는 돌)   rock/tree : { r 판정 반지름(px), speed 속도(px/s), damage 맞을 때 깎이는 HP 칸, spin 회전 속도 }
     stun : 그로기 지속 시간(초, 땅에 떨어지는 시간 포함)   stunDmgMul : 그로기 중 비연이 받는 피해 배율   afterRest : 그로기가 끝난 뒤 다음 패턴까지 쉬는 시간(초) */
/* ※ 현장 보스전(BIYEON_FIELD.fullMap)에서는 위 길이·속도 값들이 BIYEON_FIELD.skillScale 배로 커져서 적용됩니다 (boss.js biyeonApplyScale — 곱해지는 항목 목록은 거기). 이 아래 숫자는 '던전 방 기준 원래 크기'입니다. */
const BIYEON_AI = {
  footY: 60, think: 0.3, approach: 60, invuln: 0.15, keepAway: 320, retreatSpeed: 320,   // ★ 공세: think 를 짧게(패턴 사이 거의 쉬지 않음) · 플레이어가 keepAway 안으로 붙으면(베기 쿨타임 중) retreatSpeed 로 물러나 거리를 벌림
  hp: 30000, hitRadius: 90, reward: { gold: ZONE_GOLD[2] * 60, exp: ZONE_EXP[2] * 60 }, deathDelay: 1.2,
  slash: { range: 250, radius: 250, arc: 120, windup: 0.55, gap: 0.2, recover: 0.3, lunge: 60, damage: 1, cooldown: 2.2 },
  wind:  { minRange: 120, maxRange: 900, windup: 0.85, recover: 0.4, speed: 520, radius: 130, arc: 130, thickness: 60, maxDist: 1100, damage: 3, cooldown: 3.5, hoverZ: 120, recoil: 26 },
  swoop: { startDist: 340, angle: 38, overshoot: 260, rise: 0.5, aim: 0.85, lockAt: 0.7, dive: 0.28, recover: 0.5, width: 90, airZ: 300, flySpeed: 900, damage: 4, cooldown: 5 },
  throw: { minRange: 110, maxRange: 950, count: 7, step: 15, waves: 2, waveGap: 0.55, windup: 0.75, recover: 0.35, speed: 460, radius: 22, maxDist: 1000, damage: 2, cooldown: 3 },
  updraft: { triggerHp: 0.5, warn: 1.8, grow: 2.6, inset: 130 },
  eye: { cooldown: 45, startCd: 15, rise: 1.6, flySpeed: 700, airZ: 300, pullTime: 14, pullSpeed: 150, pullRamp: 1.2, eyeRadius: 70, killFrom: 0.55,
         interval: [1.0, 0.5], multiAt: 0.5, warn: 0.85, lockAt: 0.55, spread: 7, treeChance: 0.3,
         rock: { r: 24, speed: 430, damage: 1, spin: 7 }, tree: { r: 34, speed: 340, damage: 2, spin: 3.5 },
         stun: 5.5, stunDmgMul: 1.5, afterRest: 0.8 },
};

/* ───── ⑧-5 맵 (월드 지도) ─────
   15개 구역을 맵 5개로 나눕니다. 한 맵 = 연속된 구역 MAP_ZONES(3)개 — 1번 맵 = 1~3구역, 2번 맵 = 4~6구역 …
   (구역 순서 = 몬스터 순서이므로 world.js 의 TYPES 순서와 아래 몬스터 설명이 맞아야 합니다. MAPS.length × MAP_ZONES = 15)
   각 맵은 서로 떨어진 별도 공간이라 다른 맵은 화면에 보이지 않습니다. 맵 오른쪽 끝의 포털에서 Z 를 누르면 다음 맵으로 넘어갑니다.
   맵마다 드워프 상점 · 샌드백이 하나씩 있어서 '귀환' 버튼은 지금 있는 맵의 상점으로 이동합니다.
   name  : 맵 이름 (하단 정보창 · 포털 글자 · 맵 제목)
   tint  : 바닥(잔디) 위에 덧칠하는 색 — 맵마다 분위기를 다르게 (빈 문자열이면 덧칠 없음)
   props : 맵에 흩뿌리는 장식물 종류 ('rock' 바위 · 'bush' 덤불 · 'tuft' 풀) — 첫 번째 종류가 기본값
   MAP_PORTAL.backPortal : true 면 2번 맵부터 왼쪽 끝에 '이전 맵으로' 돌아가는 포털도 만듭니다 (false 면 다음 맵으로만 갈 수 있음) */
const MAP_ZONES = 3;
const MAPS = [
  { name:'초원의 숲',   tint:'',                       props:['rock','bush','tuft'] },   // 1~3구역  슬라임 · 멧돼지 · 늑대
  { name:'고블린 동굴', tint:'rgba(28,22,18,.66)',      props:['rock'] },                  // 4~6구역  고블린 · 스켈레톤 · 좀비
  { name:'거대 나무 숲', tint:'rgba(6,46,20,.42)',       props:['bush','tuft','rock'] },    // 7~9구역  리자드맨 · 오크 · 트롤
  { name:'유적지',      tint:'rgba(110,92,62,.34)',     props:['rock','tuft'] },           // 10~12구역 오우거 · 골렘 · 가고일
  { name:'마왕성 입구', tint:'rgba(44,6,22,.62)',       props:['rock'] },                  // 13~15구역 리치 · 데몬 · 드래곤
];
const MAP_PORTAL = { backPortal: true };

/* ───── ⑨ 샌드백 (상점 옆, 체력 무제한) ─────
   enabled 를 false 로 바꾸면 샌드백이 사라집니다. 피해량·DPS 를 확인하는 용도이며 보상은 없습니다. */
const SANDBAG = {
  enabled:   true,     // ★ 샌드백 켜기 / 끄기
  asEnemy:   true,     // ★ true: 샌드백도 일반 몬스터처럼 '적'으로 취급 (자동사냥이 쫓아가서 때리고, 고정 대상 표시도 나옴) / false: 직접 때릴 때만 맞음
  offsetX:   210,      // 상점에서 오른쪽으로 떨어진 거리 (음수면 왼쪽)
  offsetY:   28,       // 상점에서 아래로 떨어진 거리
  dpsWindow: 5,        // DPS 를 계산하는 시간(초)
};

/* ───── ⑨-2 개발자 모드 (테스트용 고정 능력치) ─────
   하단 UI 의 '개발자' 버튼을 켜면, 레벨·장비·처치 보너스와 상관없이 아래 값이 그대로 공격력·공격속도·이동속도가 됩니다.
   (직업 배율·최대치 제한도 무시하고 아래 숫자 그대로 적용 — 샌드백 DPS 측정 등에 사용)
   buttonEnabled : ★ 개발자 버튼을 쓸지 (false 면 버튼이 화면에서 사라지고, 저장돼 있던 ON 상태도 무시되어 일반 능력치로 돌아감)
   defaultOn     : 처음 시작할 때 개발자 모드가 켜져 있을지 (게임 안 버튼으로 바꾸면 그 상태가 저장됨)
   atk           : ★ 공격력
   atkSpeed      : ★ 공격속도 (초당 공격 횟수. 화면 프레임당 한 번이 한계라 60 이상은 의미 없음)
   moveSpeed     : ★ 이동속도 (초당 픽셀) */
const DEV_MODE = { buttonEnabled: true, defaultOn: false, atk: 999999999999, atkSpeed: 10, moveSpeed: 400 };

/* ───── ⑨-3 저사양 모드 (모바일 렉 줄이기) ─────
   하단 UI '저사양' 버튼으로 켜고 끕니다 (상태는 저장됨). 켜면: 화면 해상도를 낮추고(pixelRatio), 초당 프레임을 제한하고(fps),
   몬스터 세부 묘사·빛 번짐(그라데이션)·그림자 번짐·화면 가장자리 어둡게·스킬 이펙트·타격 불꽃을 줄이거나 끕니다. (피해·소리·쿨타임 등 게임 규칙은 그대로)
   defaultOn  : 처음 시작할 때(저장값이 없을 때) 켤지 — 'auto' = 모바일(터치 기기)이면 켜고 PC 면 끔 / true / false
   pixelRatio : 켰을 때 화면 해상도 배율 (1 = CSS 픽셀 그대로. 낮출수록 빠르지만 흐려짐. 0.75 정도까지 가능)
   fps        : 켰을 때 초당 프레임 상한 (0 이면 제한 없음. 30 권장, 그래도 느리면 24)
   (끄면 PC 는 예전과 완전히 같음) */
const LOW_SPEC = { defaultOn: 'auto', pixelRatio: 1, fps: 60 };

/* ───── ⑩ 소리 기본 음량 ───── (0 ~ 1 / 게임 안 '소리' 버튼에서 바꾸면 그 값이 저장됩니다) */
const SOUND = { sfxDefault: 1, bgmDefault: 1 };

/* ───── ⑩-2 스킬 이펙트 ─────
   스킬 타격음은 고정입니다: Rising Slash = sounds/skills/rising_slash.wav, Storm Blade = sounds/skills/storm_blade.wav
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
const EQUIP_SIZE = 6;    // 장비칸 (하단 UI의 기존 3x2 인벤토리). 여기 있는 무기만 자동 장착 후보가 됨
const BAG_COLS = 6, BAG_ROWS = 3;   // 가방(UI 에서 '가방' 버튼/B 키로 여는 창) 6 x 3
const BAG_SIZE = BAG_COLS * BAG_ROWS;
const INV_SIZE = EQUIP_SIZE + BAG_SIZE;   // 전체 칸 수. inv[0 ~ EQUIP_SIZE-1] = 장비칸, 나머지 = 가방 (옛 6칸/7칸 저장은 앞에서부터 그대로 이어짐)
/* 귀환(드워프 상점으로 순간이동) — 리그 오브 레전드처럼 '귀환 시전' 동안 가만히 서 있어야 합니다.
   key      : 귀환 단축키 (KeyboardEvent.code — 'KeyB' = B. 한글 입력 상태에서도 같은 자리 키로 동작)
   castTime : 귀환 시전 시간(초). 이 시간 동안 이동·공격(Z)·스킬 사용·자동사냥 ON 을 하면 취소됨 (귀환 버튼/B 를 다시 눌러도 취소)
   cooldown : 귀환이 '끝난 뒤' 재사용 대기(초, 0 이면 없음) — 취소했을 땐 대기 없음
   offsetY  : 상점 앞 도착 위치(상점 중심에서 아래로 px) */
const RETURN_HOME = { key: 'KeyB', castTime: 2, cooldown: 3, offsetY: 64 };
/* ───── ⑩-2 플레이어 사망 · 부활 (playerhp.js startPlayerDeath · updatePlayerDeath · respawnPlayer / render-player.js 가 그림) ─────
   HP 가 0 이 되면: 쓰러지는 모션(fall) → 쓰러져 있음(hold) → 화면이 어두워짐(fadeOut, 끝나는 순간 비연전 종료 + 부활 자리로 이동)
                    → 잠깐 암전(black) → 밝아지며 일어나는 부활 연출(revive, 앞 fadeIn 초 동안 화면이 밝아짐).  단위 = 초
   respawnMap : 부활하는 맵(0 = ① 초원의 숲) — 그 맵 드워프 상점 앞(귀환 도착 자리와 같음: RETURN_HOME.offsetY)에서 HP 가득으로 부활 */
const PLAYER_DEATH = { fall: 1.0, hold: .7, fadeOut: .6, black: .35, revive: 1.4, fadeIn: .7, respawnMap: 0 };
const BAG_KEY = 'KeyI';   // 가방 열기/닫기 단축키 (예전 B 는 귀환 단축키가 되어 I 로 옮김)
const STACK_MAX = 100;   // 한 칸에 겹칠 수 있는 최대 개수
/* ───── 기타 아이템 (장비가 아닌 것) ─────
   name  : 아이템 이름   label : 금화 모양 아이콘에 들어갈 짧은 글자(재료 아이템은 art 가 있으면 그림이 우선)   sell : 상점 판매가(1개)
   재료 아이템 전용:  mat:true(재료 표시)   art:'slime'|'hide'|'claw'|'shuriken'(그림 종류 — inventory.js matIconSVG · render-ground.js)
                     color:바닥에서 반짝이는 빛 색   desc:아이템 메뉴에 나오는 설명 */
const MISC_ITEMS = {
  gold1: { name:'+1 골드', label:'+1', sell:1 },   // 1구역 몬스터가 떨어뜨리는 아이템
  mat_slime:    { name:'끈적한 점액',   label:'점액', sell:8,   mat:true, art:'slime',    color:'#5fe0b0', desc:'슬라임에게서 얻는 재료 아이템' },
  mat_boar:     { name:'멧돼지 가죽',   label:'가죽', sell:30,  mat:true, art:'hide',     color:'#c98f5a', desc:'멧돼지에게서 얻는 재료 아이템' },
  mat_wolf:     { name:'늑대 발톱',     label:'발톱', sell:90,  mat:true, art:'claw',     color:'#cfe6ff', desc:'늑대에게서 얻는 재료 아이템' },
  mat_shuriken: { name:'부러진 수리검', label:'수리',  sell:5000, mat:true, art:'shuriken', color:'#9fb4c8', desc:'비연의 발톱에 달려 있던 수리검이 부러진 것. 재료 아이템 (장비 아님)' },
};

/* ───── 재료 아이템 드랍 ─────
   몬스터를 처치하면 낮은 확률로 재료 아이템이 바닥에 떨어집니다 (Z 로 줍기, 상점에서 판매 가능).
   enabled : false 면 전부 안 떨어짐
   mobs    : 몬스터 종류(world.js TYPES 의 key) → { id: 떨어지는 아이템(MISC_ITEMS), rate: 드랍률(0.05 = 5%) }.  비밀 던전 안 몬스터도 같은 확률
   kingMul : 구역왕은 드랍률이 몇 배인지 (1 = 일반 몬스터와 같음)
   boss    : 보스 비연을 처치했을 때 { id, rate } (0.3 = 30%) */
const MATERIAL_DROP = {
  enabled: true,
  mobs: {
    slime: { id: 'mat_slime', rate: 0.05 },   // 슬라임 → 끈적한 점액
    boar:  { id: 'mat_boar',  rate: 0.05 },   // 멧돼지 → 멧돼지 가죽
    wolf:  { id: 'mat_wolf',  rate: 0.05 },   // 늑대   → 늑대 발톱
  },
  kingMul: 1,
  boss: { id: 'mat_shuriken', rate: 0.30 },   // 비연 → 부러진 수리검 30%
};
/* ═══════════════════ 설정 끝 ═══════════════════ */
