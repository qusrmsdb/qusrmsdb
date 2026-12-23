/* ==============================================================
   config.js — 게임 수치 설정 (가장 먼저 로드) · 능력치 · 경험치 · 처치 보너스 · 자동공격 · 직업 · 귀환/사망 · 스킬
   ※ 설정이 커져서 여러 파일로 나눴습니다 (모두 config 로 시작, 아래 순서로 로드):
     config.js(이 파일: 능력치·경험치·처치 보너스·자동공격·스킬 바·직업·귀환·사망/부활·스킬)
     → config-world.js(구역 몬스터 체력·골드·경험치 · 구역왕 부활 · 플레이어 HP)
     → config-map.js(맵·지상·데스나이트·해안가 진주·샌드백·소리 기본값·줌)
     → config-biyeon.js(보스 비연 전부) → config-necro.js(보스 네크로맨서 + 해골)
     → config-boss.js(★ 보스 전체 목록 BOSSES — 지역·초상화·처치 수. 위 보스 설정 뒤에 로드)
     → config-items.js(★ 아이템 전부: 인벤토리·장비(WEAPONS)·등급·구역왕 레어 무기·강화·조합·기타/재료 아이템·재료 드랍)
     → config-sound.js(네크로맨서 소리)
   밸런스를 바꿀 때는 해당 config-*.js 를 열어서 숫자를 고치고 저장 → 브라우저 새로고침.
   ============================================================== */
"use strict";

/* ╔══════════════════════════════════════════════════════════════════╗
   ║  ★ 설정 — 게임 수치는 여기만 고치면 됩니다                          ║
   ║  숫자를 바꾸고 저장한 뒤, 브라우저를 새로고침하세요.                  ║
   ╚══════════════════════════════════════════════════════════════════╝ */

/* ───── ① 캐릭터 능력치 ─────
   최종값 = 기본값 + (레벨당 상승량 × (현재 레벨 - 1)) + 장착한 무기 수치
   ※ 공격력은 '레벨당 더하기'가 없습니다. 공격력은 기본값 + 무기(config-items.js) + ③ 구역 처치 보너스로 올라가고, 거기에 atkPerLevelMul(레벨당 곱연산 배율)이 곱해집니다. */
const PLAYER_STATS = {
  // [공격력]
  atkBase:     6,      // ★ 1레벨 공격력 (기본값)
  atkPerLevelMul: 1.00, // ★ 레벨당 공격력 배율 (곱연산) — 1.02 = 레벨이 1 오를 때마다 최종 공격력 ×1.02 (+2%). 1 이면 효과 없음
                        //   최종 공격력 = (기본값 + 처치 보너스 + 장착 무기) × 직업 배율 × atkPerLevelMul^(레벨-1)   (Lv.1 은 ×1, Lv.51 은 약 ×2.69, Lv.101 은 약 ×7.2)

  // [공격속도]  단위: 1초에 때리는 횟수
  atkSpeedBase:     1.0,   // 1레벨 공격속도
  atkSpeedPerLevel: 0.002,     // ★ 레벨당 공격속도 증가  (예: 0.02)
  atkSpeedMax:      10.0,   // ★ 초당 공격속도 상한 (무기 보너스를 더해도 이 값을 못 넘음)

  // [이동속도]  단위: 1초에 움직이는 픽셀
  moveSpeedBase:     150,  // 1레벨 이동속도
  moveSpeedPerLevel: 0.1,    // ★ 레벨당 이동속도 증가  (예: 1.5)
  moveSpeedMax:      500,  // ★ 이동속도 상한
};

/* ───── ② 최고 레벨 · 레벨당 필요 경험치 ─────
   필요 경험치 = base × 레벨^지수 + flat × 레벨
   ★ 지수는 레벨 구간마다 ranges 로 바꿀 수 있습니다 (곱하는 배율이 아니라 '지수 자체'가 바뀜).
     ranges    : { from: 시작 레벨, power: 그 레벨부터 쓸 지수 } — from 부터 다음 항목의 from 전까지 그 지수를 씀 (from 이 작은 것부터 순서대로 쓸 것).
                 예) [{from:1, power:0.5}, {from:100, power:1}, {from:500, power:1.5}]  → 1~99 는 지수 0.5, 100~499 는 1, 500~ 는 1.5
                 ※ 지수가 바뀌는 레벨에서는 필요 경험치가 그만큼 한 번에 뛰거나 꺾입니다 (지수 차이가 클수록 큼). 표로 확인하세요: node tools/exp_table.js
                 ※ 첫 항목의 from 보다 낮은 레벨, 또는 ranges 가 비어 있을 때는 아래 power(기본 지수)를 씁니다.
     smooth    : false = 구간 경계에서 지수가 계단처럼 바뀜 / true = 각 from 지점의 지수를 직선으로 이어 서서히 바뀜 (마지막 구간은 그 지수 유지)
     overrides : 특정 레벨만 값을 직접 지정 { 레벨: 필요 경험치 }. 지수도 무시하고 이 값을 그대로 씀.   예) { 10: 5000, 50: 80000 }
     custom    : 함수를 넣으면 위 공식 대신 그 함수를 씁니다 (이때 power · ranges 는 쓰이지 않음).
                 예) custom: (lvl) => 100 * lvl          → 레벨 × 100
                 예) custom: (lvl) => 50 * lvl * lvl     → 레벨² × 50
   ※ 한눈에 보려면: node tools/exp_table.js [최고레벨] [간격]   (config.js 를 읽어 레벨별 필요 경험치 · 적용 지수 표를 출력)        */
const MAX_LEVEL = 5000;       // ★ 최고 레벨
const EXP_NEED = {
  base:   100,       // ★ 기본 계수
  power:  0.9792,     // ★ 기본 지수 (ranges 가 비었거나 첫 from 보다 낮은 레벨에서만 쓰임. 1 = 일직선 증가, 2 = 가파르게 증가)
  flat:   0,         // ★ 레벨당 고정 추가량
  custom: null,      // ★ 직접 계산식 (null 이면 위 공식 사용)

  ranges: [          // ★ 레벨 구간별 지수 { from: 시작 레벨, power: 지수 }
    { from: 100,   power: 1.907 },
    { from: 200, power: 1.907 },   // ← 100레벨부터 지수 0.978  (100레벨의 값은 예전 '×10 배율'과 같고, 그 뒤로는 더 가파르게 증가)
    //{ from: 500, power: 1.2 },   //   500레벨부터 지수 1.2 (줄을 풀고 숫자를 바꾸세요)
  ],
  smooth:    false,  // ★ true: 구간 지수를 계단 대신 직선으로 이어 서서히 변화
  overrides: {},     // ★ 특정 레벨만 직접 지정  예) { 10: 5000, 50: 80000 }
};

/* ───── ③ 구역 몬스터 처치 → 공격력 영구 상승 (최고 레벨 이후 스펙업 수단) ─────
   몬스터를 잡을 때마다 '그 구역의 perKill 값'만큼 공격력이 영구적으로 올라갑니다.
   (구역왕은 kingMultiplier 배) 처치 수를 저장해 두기 때문에, 값을 고치고 새로고침하면
   지금까지 잡은 수에도 바뀐 값이 그대로 적용됩니다. */
const KILL_ATK = {
  enabled:        false,    // ★ false 로 끄면 처치 보너스가 없어집니다
  onlyAtMaxLevel: false,   // ★ true: 최고 레벨(MAX_LEVEL)을 달성한 뒤의 처치만 보너스로 인정
  // ★ [소프트캡 방식] 구역별 보너스는 처치 수가 늘수록 'cap' 에 가까워지되 절대 넘지 않습니다.
  //   구역 보너스 = cap × (1 - e^(-처치수 / half))   (처치수 = 일반 처치 + 구역왕 처치 × kingMultiplier)
  //   cap  : ★ 구역별 최대 보너스 (위에서부터 1구역 ~ 15구역). 약 '그 구역 몬스터 체력 ÷ 10' — 이 구역을 한 번에 정리할 수 있는 정도
  //   half : ★ 포화 속도. 처치 수가 half 일 때 cap 의 63%, 2×half 일 때 86%, 3×half 일 때 95%
  //   ※ 다음 구역으로 넘어가는 힘은 장비(구역왕 레어 무기 · 강화)가 맡도록 설계했습니다.
  cap:  [1, 1, 1, 9, 18, 27, 27, 27, 27, 27, 27, 27, 27, 1, 1],
  half: 2000,
  kingMultiplier: 10,      // ★ 구역왕 처치 시 상승량 배수
  maxBonus:       0,       // ★ 처치 보너스 총합 상한 (0 = 제한 없음. 소프트캡이 있어서 보통 0 으로 둠)
};

/* ───── ④ 자동공격 ON/OFF · 스킬 단축키 바 ─────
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

/* ───── ⑤ 캐릭터 초상화 (하단 UI 왼쪽 상자 · 로비 카드) ─────
   ★ 초상화는 game/portraits/ 폴더로 관리한다 (sounds 폴더와 같은 방식). 플레이어와 보스는 하위 폴더가 따로다:
       portraits/players/knight.png (기사) · archer.png (궁수) · mage.png (마법사)
       portraits/boss/biyeon.png (비연) · necromancer.png (네크로맨서)  ← 보스 목록·파일 이름은 config-boss.js 의 BOSSES
     같은 이름의 PNG 로 덮어쓰기만 하면 로비와 게임 화면 초상화가 바뀐다. 파일이 없으면 임시 그림(플레이어는 portrait.js 의 SVG, 보스는 게임 그림에서 잘라 씀)을 쓴다.
   PORTRAIT.dir     — 플레이어(직업) 초상화 폴더 (기본 'portraits/players')
   PORTRAIT.bossDir — 보스 초상화 폴더 (기본 'portraits/boss') — 보스전 체력바·「지역 보스」 창이 읽음
   PORTRAIT.src  — (선택) 값을 적으면 폴더를 무시하고 모든 직업이 이 파일 한 장을 쓴다 ('portrait.png' 등). 보통은 비워 둔다
   PORTRAIT.name — (예전 값) 옛 저장을 처음 이전할 때 캐릭터 이름으로만 사용 */
const PORTRAIT = { dir: 'portraits/players', bossDir: 'portraits/boss', src: '', name: '기사' };

/* ───── ⑥ 캐릭터(직업) · 로비 ─────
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

/* ───── ⑦ 귀환 · 사망/부활 ─────
   [귀환] 드워프 상점으로 순간이동 — 리그 오브 레전드처럼 '귀환 시전' 동안 가만히 서 있어야 합니다.
   key      : 귀환 단축키 (KeyboardEvent.code — 'KeyB' = B. 한글 입력 상태에서도 같은 자리 키로 동작)
   castTime : 귀환 시전 시간(초). 이 시간 동안 이동·공격(Z)·스킬 사용·자동사냥 ON 을 하면 취소됨 (귀환 버튼/B 를 다시 눌러도 취소)
   cooldown : 귀환이 '끝난 뒤' 재사용 대기(초, 0 이면 없음) — 취소했을 땐 대기 없음
   offsetY  : 상점 앞 도착 위치(상점 중심에서 아래로 px) */
const RETURN_HOME = { key: 'KeyB', castTime: 2, cooldown: 3, offsetY: 64 };
/* [사망/부활] (playerhp.js startPlayerDeath · updatePlayerDeath · respawnPlayer / render-player.js 가 그림)
   HP 가 0 이 되면: 쓰러지는 모션(fall) → 쓰러져 있음(hold) → 화면이 어두워짐(fadeOut, 끝나는 순간 비연전 종료 + 부활 자리로 이동)
                    → 잠깐 암전(black) → 밝아지며 일어나는 부활 연출(revive, 앞 fadeIn 초 동안 화면이 밝아짐).  단위 = 초
   respawnMap : 부활하는 맵(0 = ① 초원의 숲) — 그 맵 드워프 상점 앞(귀환 도착 자리와 같음: RETURN_HOME.offsetY)에서 HP 가득으로 부활 */
const PLAYER_DEATH = { fall: 1.0, hold: .7, fadeOut: .6, black: .35, revive: 1.4, fadeIn: .7, respawnMap: 0 };

/* ───── ⑧ 스킬 (자동공격 ON: 일반 공격이 맞을 때마다 확률로 자동 발동 / OFF: Q W 키로 직접 사용) ─────
   Rising Slash 는 레벨에 따라 범위가 커지는 단계(Lv.1~)가 있고, 플레이어가 바라보는 방향으로 나갑니다.
   procChance : ★ 발동 확률 (0.15 = 15%, 1 = 항상, 0 = 발동 안 함)
   learnLevel : 이 레벨에 도달하면 자동으로 습득
   coefficient: 스킬 계수 (3.0 = 공격력의 300%)                                   */
const SKILL = {
  name:        'Rising Slash',
  learnLevel:  10,     // 자동 습득 레벨 (= Rising Slash Lv.1)
  procChance:  0.08333,   // ★ 발동 확률
  coefficient: 1,    // ★ 스킬 계수 (1회 피해 = 공격력 × 계수, ±10% 오차)
  cooldown:    12,      // 재발동 대기시간(초) — 0 이면 대기시간 없음 (★ 수동(Q) 사용에만 적용. 자동공격 ON 의 확률 발동에는 적용되지 않음)
  width:       1,      // Lv.1 가로 칸 수 (한 칸 = 몬스터 한 마리 자리)
  length:      1,      // Lv.1 전방 길이 칸 수
  // ★ 발동 방향: 0 = 플레이어가 바라보는 방향 그대로(자유 각도), 4 = 상하좌우로 맞춤, 8 = 8방향으로 맞춤
  facingSnap:  0,
  // ★ 범위 업그레이드: 해당 레벨에 도달하면 Rising Slash Lv.2, Lv.3 … 으로 자동 강화됩니다.
  //   level 필수 / width·length 필수 / ★ coefficient(스킬 계수, 3.0 = 공격력의 300%) · ★ cooldown(재발동 대기시간, 초) 은 쓰면 그 단계부터 바뀜 (생략하면 앞 단계 값 유지)
  //   ※ cooldown 은 위의 기본 cooldown(Lv.1) 과 같게 둔 값 — 단계마다 다르게 적으면 레벨이 오를수록 쿨타임이 달라집니다 (예: 1 → 0.8 → 0.6)
  //   아래 값은 모두 기본 계수(3.0)와 같게 둔 것 — 숫자를 바꾸면 그 단계부터 피해가 달라지고, 스킬 바 카드·스탯 창·'다음 강화' 표시에도 반영됩니다
  upgrades: [
    { level: 300,  width: 1, length: 3, coefficient: 3, cooldown: 12 },   // Rising Slash Lv.2
    { level: 1000,  width: 3, length: 5, coefficient: 5, cooldown: 12 },   // Rising Slash Lv.3
    { level: 1500, width: 5, length: 7, coefficient: 7, cooldown: 12 },   // Rising Slash Lv.4
  ],
};

/* Storm Blade: 붉은 검들이 발동된 자리를 중심으로 사방으로 펼쳐져 빙글빙글 회전하며(플레이어를 따라가지 않음),
   지속시간 동안 범위 안의 적에게 '초당 공격력 × coefficient' 만큼 피해를 줍니다.
   Rising Slash 처럼 레벨에 따라 범위가 커지는 단계(Lv.1~)가 있습니다. */
const STORM_BLADE = {
  name:        'Storm Blade',
  learnLevel:  100,     // 자동 습득 레벨 (= Storm Blade Lv.1)
  procChance:  0.06666,   // ★ 발동 확률 (자동공격 ON · Lv.100 이상에서 공격할 때마다 25%. 쿨타임 없음)
  coefficient: 0.3,    // ★ 스킬 계수 — 초당 피해 = 공격력 × 계수 (1.5 = 초당 공격력의 150%)
  duration:    3,      // 지속시간(초)
  respawnDist: 4,      // 켜져 있는 동안 플레이어가 소환 자리에서 이만큼(px) 이상 움직였으면, 다시 발동될 때 옛 자리에 지속시간만 채우지 않고 '지금 위치'에 새로 소환
  cooldown:    15,      // ★ 수동 사용(자동공격 OFF, W 키) 재사용 대기시간(초). 자동공격 ON 의 확률 발동에는 적용되지 않음
  radius:      90,   // Lv.1 피해 범위 반지름(px)  (한 칸 = 90px)
  blades:      8,      // Lv.1 검 개수 — 바깥쪽 한 겹 기준 (안쪽 3겹은 이 수의 100% / 75% / 50% → Lv.1 총 26자루)
  spinSpeed:   2.0,    // Lv.1 회전 속도 (초당 라디안) — 바깥 겹 기준. 안쪽 겹은 1.35~2.5배로 반대 방향/더 빠르게 돎 (render-storm.js 의 `rs`). 업그레이드로 단계별 변경 가능
  tickRate:    2,      // Lv.1 1초에 몇 번 나눠서 피해를 줄지 (피해 총량은 그대로). 업그레이드로 단계별 변경 가능
  // ★ 범위 업그레이드: 해당 레벨에 도달하면 Storm Blade Lv.2, Lv.3 … 으로 자동 강화됩니다.
  //   level, radius 필수 / blades(바깥 겹 검 수)·★coefficient(스킬 계수: 초당 피해 = 공격력 × 계수)·duration(지속시간)·spinSpeed(회전 속도)·tickRate(초당 피해 횟수)·★cooldown(수동 사용 재사용 대기, 초)는
  //   쓰면 그 단계부터 바뀜 (생략하면 앞 단계 값 유지). 아래 coefficient 는 기본 계수(1.5)와 같게 둔 값 — 바꾸면 그 단계부터 피해가 달라짐
  //   ※ radius 는 px 이며 한 칸 = 90px 입니다. (150 ≈ 1.7칸, 270 = 3칸)
  upgrades: [
    { level: 200,  radius: 130, blades: 10, coefficient: 1.0, spinSpeed: 2.0, tickRate: 3, cooldown: 15 },   // Storm Blade Lv.2
    { level: 2000, radius: 200, blades: 12, coefficient: 3.0, spinSpeed: 1.0, tickRate: 6, cooldown: 15 },   // Storm Blade Lv.3
    { level: 2500, radius: 250, blades: 24, coefficient: 9.0, spinSpeed: 0.2, tickRate: 12, cooldown: 15 },   // Storm Blade Lv.4
  ],
};

/* [대쉬] ← 또는 → 를 빠르게 두 번 누르고 계속 누르면 대쉬 (input.js dashTap · main.js)
     tapWindow : 두 번 누른 것으로 인정하는 간격(초)   speedMult : 대쉬 중 이동속도 배율 */
const DASH = { tapWindow: .28, speedMult: 1.8 };
