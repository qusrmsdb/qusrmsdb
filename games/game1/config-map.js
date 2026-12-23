/* ==============================================================
   config-map.js — 맵(월드 지도) · 지상 맵 · 데스나이트 · 해안가 진주 · 샌드백 · 개발자/저사양 모드 · 소리 기본값 · 줌
   (config.js 를 쪼갠 파일 · config-world.js 다음에 로드. 보스 설정은 config-biyeon.js · config-necro.js · config-boss.js)
   ============================================================== */
"use strict";

/* ───── ⑧-5 맵 (월드 지도) ─────
   15개 구역을 맵 5개로 나눕니다. 한 맵 = 연속된 구역 MAP_ZONES(3)개 — 1번 맵 = 1~3구역, 2번 맵 = 4~6구역 …
   (구역 순서 = 몬스터 순서이므로 world.js 의 TYPES 순서와 아래 몬스터 설명이 맞아야 합니다. MAPS.length × MAP_ZONES = 15)
   각 맵은 서로 떨어진 별도 공간이라 다른 맵은 화면에 보이지 않습니다. 맵 오른쪽 끝의 포털에서 Z 를 누르면 다음 맵으로 넘어갑니다.
   맵마다 드워프 상점 · 샌드백이 하나씩 있어서 '귀환' 버튼은 지금 있는 맵의 상점으로 이동합니다.
   name  : 맵 이름 (하단 정보창 · 포털 글자 · 맵 제목)
   tint  : 바닥(잔디) 위에 덧칠하는 색 — 맵마다 분위기를 다르게 (빈 문자열이면 덧칠 없음)
   props : 맵에 흩뿌리는 장식물 종류 ('rock' 바위 · 'bush' 덤불 · 'tuft' 풀) — 첫 번째 종류가 기본값
   sea   : 이 값이 있으면 해안가 맵 — 위쪽으로 그만큼 바다가 생기고 바닥은 모래사장 (render-coast.js)
   MAP_PORTAL.backPortal : true 면 2번 맵부터 왼쪽 끝에 '이전 맵으로' 돌아가는 포털도 만듭니다 (false 면 다음 맵으로만 갈 수 있음) */
const MAP_ZONES = 3;
const MAPS = [
  { name:'초원의 숲',   tint:'',                       props:['rock','bush','tuft'] },   // 1~3구역  슬라임 · 멧돼지 · 늑대
  { name:'고블린 동굴', tint:'rgba(28,22,18,.66)',      props:['rock'] },                  // 4~6구역  고블린 · 스켈레톤 · 좀비
  { name:'고요한 해안가', tint:'', sea:560,
    props:['pebble','pebble','pebble','shell','shell','starfish','reed','reed','rock','driftwood'] },   // 7~9구역  거북이 · 리자드맨 · 바다뱀 (sea = 맵 위쪽 바다 높이 px)
  { name:'유적지',      tint:'rgba(110,92,62,.34)',     props:['rock','tuft'] },           // 10~12구역 오우거 · 골렘 · 가고일
  { name:'마왕성 입구', tint:'rgba(44,6,22,.62)',       props:['rock'] },                  // 13~15구역 리치 · 데몬 · 드래곤
];
const MAP_PORTAL = { backPortal: true };

/* ───── 지상 맵 「스틱스 강」 (surface.js) ─────
   testPortal : true 면 고블린 동굴 위쪽에 지상으로 가는 테스트 포털을 만듦. false = 스틱스 강은 네크로맨서의 헬 게이트로만 갈 수 있음
   dark       : 어둠 (0~1, 클수록 어두움)      moonlight : 바닥의 창백한 청록 빛 세기 (0 = 없음, 1 = 기본)
   bgm        : 지상 배경음악 (sounds/ 안의 경로) */
const SURFACE = { testPortal: false, name: '스틱스 강', dark: .66, moonlight: 1, bgm: 'bgm/map5_demon_gate.mp3' };

/* 데스나이트 (deathknight.js) — 지상 맵에서 플레이어에게 다가와, 범위 안에 들어오면 대검을 위에서 아래로 내리침
   enabled: false 면 사라짐 · offsetX/Y: 지상 맵 가로 중앙 / 세로 중앙에서의 거리 · height: 키(px)
   speed: 플레이어에게 다가오는 속도(px/초) · stopDist: 이만큼 가까워지면 멈춤(px) · stepHz: (걷기 모션을 못 쓸 때만) 이동 중 흔들림 속도 · 이동 중엔 걷기 모션, 멈추면 검을 쥔 대기 모션
   motion: 움직임 세기 (0 = 정지, 1 = 기본) · effects: 눈빛·냉기·안개·영혼 입자
   eyeGlow : 눈의 파란 빛 (false = 끔)   bladeGlow : 검날을 타고 흐르는 파란 냉기 (false = 끔) 
   ambientFx : 바닥 안개 · 떠오르는 영혼 입자 · 숨 쉴 때 나오는 입김 (false = 끔) — 내리칠 때의 검 궤적·충격파는 effects 로 따로 켜고 끔
   attack — 내리치기 (render-DeathKnight-attack.js)
     enabled : false 면 내리치지 않음(전처럼 다가오기만 함)   range : 플레이어가 이 거리(px) 안에 들어오면 내리침
     period  : 내리치기 한 번에 걸리는 시간(초) — 검이 땅에 닿는 시점은 그중 52% (1번 맵 기준 약 1.1초 뒤)
     reach   : 내리치기 시작 순간 플레이어 쪽으로 이만큼(px) 떨어진 곳에 붉은 범위가 생기고, 그 자리는 고정됨(움직여서 피할 수 있음)
     radius  : 붉은 범위의 반지름(px, 세로는 0.6배로 눌림)   damage : 맞을 때 깎이는 HP 칸(4칸 중)   cooldown : 다음 내리치기까지 쉬는 시간(초) */
const DEATH_KNIGHT = { enabled: false, offsetX: 230, offsetY: 460, height: 400, motion: 1, effects: true, speed: 45, stopDist: 90, stepHz: 1.1, eyeGlow: false, bladeGlow: false, ambientFx: false,
  attack: { enabled: false, range: 150, period: 2.2, reach: 110, radius: 105, damage: 2, cooldown: 2 } };

/* ───── ⑧-2 다크레인저 임시 배치 (스틱스 강 · 데스나이트 바로 옆) ─────
   darkranger.js · 그림: render-DarkRanger.js. 장식용(공격·피해 없음). 데스나이트 옆자리에서 시작해, 플레이어를 향해 천천히 달려오고(render-DarkRanger-run.js), 가까워지면 숨 쉬듯 서 있음.
     enabled : false 면 사라짐        height : 키(px, 후드 끝~발끝) — 데스나이트(height 260)보다 작게
     sideX   : 데스나이트 발 기준 가로 간격(px, 음수 = 왼쪽, 양수 = 오른쪽)   offsetY : 세로 간격(px, 양수 = 살짝 앞쪽)
     speed   : 달려오는 빠르기(px/초, 데스나이트는 45) — 클수록 빨리 달림. 발은 이 속도에 맞춰 땅에 붙어서 움직임
     stopDist: 플레이어와 이 거리(px)까지 오면 멈춤   restartGap: 멈춘 뒤 이만큼(px) 더 멀어지면 다시 달림   run: false 면 달리기 모션 없이 서 있기만 함 */
const DARK_RANGER = { enabled: false, height: 165, sideX: -165, offsetY: 16, speed: 240, stopDist: 130, restartGap: 25, run: true };

/* ───── ⑧-2c 스켈레톤 검사(骸骨) 배치 (스틱스 강) ─────
   skeletonwarrior.js · 그림: render-Skeleton.js (SkeletonArt.render, 'painted' 스타일). 플레이어에게 다가와 공격 — 강가 기슭에 서서 숨 쉬듯 흔들리며 플레이어 쪽을 바라봄.
     enabled : false 면 사라짐        height : 키(px, 칼끝~발끝)   offsetX/Y : 지상 맵 가로 중앙 / 세로 중앙에서의 거리(발 기준)
     sway    : 숨 쉬는 위아래 흔들림 세기(키 대비 비율, 0 = 정지)   shadow : 발밑 그림자
     hp      : (임시) 체력 — 플레이어 공격 · 스킬로 깎임, 0 이 되면 사라짐(스틱스 강에 다시 들어오면 부활)   hitR : 맞는 반지름(px, 몸통 가운데 기준)
     flip    : true 면 플레이어가 오른쪽에 있을 때 그림을 뒤집음(원본은 왼쪽을 보고 칼을 치켜듦) */
const SKELETON_WARRIOR = { enabled: false, hp: 10, hitR: 55, height: 120, offsetX: -150, offsetY: 470, sway: .004, shadow: true, flip: true,
  walk: true, speed: 131, prepRange: 450, stopDist: 70,
  attackRange: 85, hitRange: 105, damage: 1, attackRate: 1.25, attackCool: 1.2 };   // attackRange: 공격 시작 거리 · hitRange: 맞는 거리 · damage: 깎는 HP 칸 · attackRate: 공격 속도 배율 · attackCool: 공격 뒤 쉬는 시간(초)   // walk: 걷기 켜기 · speed: 초당 이동(px) · prepRange: 이 거리 안이면 공격 그림을 미리 준비 (추격은 거리 제한 없음) · stopDist: 멈추는 거리

/* ───── ⑧-2b 스틱스 강 미리 준비 (styxpreload.js) ─────
   데스나이트 · 다크레인저 · 강 바닥 그림을 도착하기 '전에' 만들어 둠 — 도착하는 순간 한꺼번에 만들다 끊기는 것을 막는다.
   헬 게이트가 발동하면 시전 시간 동안 조금씩 준비하고, 문이 열렸는데도 덜 끝났으면 이동을 미룬다. 지상 테스트 포털도 같은 규칙.
     enabled : false 면 예전처럼 도착한 뒤에 만듦      gap : 평소에 한 가지씩 준비하는 간격(초) — 클수록 시전 중 끊김이 덜하지만 오래 걸림
     rushGap : 이동을 기다리는 중(서두르기)의 간격(초)   maxWait : 이동을 미루고 기다리는 최대 시간(초) — 느린 기기에서 영원히 멈추지 않게
     duringCast : true 면 헬 게이트 시전 중에도 조금씩 미리 준비(시전 화면이 끊길 수 있음) · false(기본) 면 로딩 화면이 뜬 뒤에만 준비
     screen  : ★ true 면 이동 직전부터 도착 직후까지 전용 로딩 화면(진행 막대)을 덮음 · false 면 화면 없이 기다리기만 함
     loadMin : 로딩 화면이 이동 전에 최소한 떠 있는 시간(초)   settle : 도착한 뒤 로딩 화면이 더 머무는 최소 시간(초) — 첫 그림이 그려지는 동안 가려 줌
     settleMax : 도착 후 다크레인저 달리기 그림 · 화면 배율이 안정되길 기다리는 최대 시간(초) */
const STYX_PRELOAD = { enabled: true, gap: .3, rushGap: .03, maxWait: 15, screen: true, duringCast: false, loadMin: 1.6, settle: .8, settleMax: 3 };

/* ───── ⑧-3 고요한 해안가의 진주 (pearl.js) ─────
   해안가 몬스터를 처치하면 확률로 진주가 나타나고, Z(터치는 탭) 로 만지면 진주 위쪽에 리자드맨이 소환되어 천천히 걸어와 진주를 머리 위로 들어 올립니다. */
const SEA_PEARL = {
  enabled:   true,
  minLevel:  200,     // ★ 이 레벨 미만이면 아무리 잡아도 안 나옴 (개발자 모드 포함)
  map:       2,      // 진주가 나오는 맵 (2 = 3번 맵 고요한 해안가)
  dropRate:  .5,     // ★ 일반 몬스터 처치 시 확률 (테스트용 50%)
  kingRate:  .5,     // ★ 구역왕 처치 시 확률
  seconds:   0,      // 진주가 남아 있는 시간(초). 0 = 만질 때까지
  edge:      90,     // 구역 가장자리에서 이만큼 안쪽에만 나옴
  near:      80,     // 이 거리 안에서 Z
  spawnDist: 260,    // ★ 리자드맨이 진주 위쪽 이 거리에서 소환됨
  walkSpeed: 55,     // ★ 리자드맨 걷는 속도(초당 px)
  stopDist:  46,     // 진주 앞 이 거리에서 멈춤
  reachSec:  .35,     // 도착 후 진주에 손을 뻗는 시간(초)
  liftSec:   .5,    // ★ 진주를 머리 위로 들어 올리는 시간(초)
  staySec:   0,      // ★ 다 들어 올린 뒤 의식을 이어가다 진주와 함께 사라지기까지(초). 0 = 계속 남음
  rgba:      'rgba(210,240,255,',
};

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
const DEV_MODE = { buttonEnabled: true, defaultOn: false, atk: 4000, atkSpeed: 3, moveSpeed: 600 };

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

/* ───── ⑩-1 소리 파일 (sounds/ 폴더) ─────
   게임에 나오는 모든 소리는 sounds/ 아래 카테고리 폴더의 파일입니다. 소리를 바꾸려면 ① 같은 이름의 파일로 덮어쓰거나 ② 아래 파일 이름을 내 파일로 바꾸세요 (mp3).
     sounds/
       combat/   기본 전투음   slash(기본공격 휘두르기) · hit(타격) · kill(몬스터 처치)
       system/   시스템 알림음 levelup(레벨업 · 강화/조합 성공 · 맵 이동 · 귀환 · 부활 · 종소리 대체)
       bgm/      배경음악       field(1번 맵 · 기본) · map2~map5(맵별 반복곡, 맵을 옮기면 서서히 바뀜)
       skills/   스킬 타격음   rising_slash · storm_blade   (skillsound.js 의 SKILL_SOUND)
       biyeon/   비연(보스) 효과음·배경음악  (아래 BIYEON_SOUND)
   파일이 없거나 못 불러오면 게임에 넣어 둔 원래 소리(효과음)·코드 합성곡(배경음악)으로 자동 대체되어 항상 소리가 납니다.
   · sfx.<이름>.file : sounds/ 안의 경로      · bgm.enabled=false 또는 file='' 이면 코드 합성곡을 씀 */
const SOUND_FILES = {
  dir: 'sounds/',
  sfx: {
    slash:   'combat/slash.mp3',
    hit:     'combat/hit.mp3',
    kill:    'combat/kill.mp3',
    levelup: 'system/levelup.mp3',
  },
  bgm: {
    enabled: true,
    file: 'bgm/field.mp3',          // 기본 곡 = 1번 맵(초원의 숲) · 아래 maps 에서 비워 둔 맵 · 곡 파일을 못 불러온 맵
    fade: 2.5,                       // 맵을 옮길 때 곡이 바뀌는 시간(초)
    // 맵별 배경음악 — 순서는 MAPS 와 같음 (1 초원의 숲 · 2 고블린 동굴 · 3 고요한 해안가 · 4 유적지 · 5 마왕성 입구). '' 이면 기본 곡
    maps: ['', 'bgm/map2_goblin_cave.mp3', 'bgm/map3_giant_tree.mp3', 'bgm/map4_ruins.mp3', 'bgm/map5_demon_gate.mp3'],
    // ★ 맵별 배경음악 켜기/끄기 — 순서대로 1·2·3·4·5번 맵. false 로 바꾸면 그 맵에서는 배경음악이 안 나옵니다 (비연·네크로맨서 전투곡은 별개)
    on:   [false, false, true, true, true],
  },
};

/* ───── ⑩-2 스킬 이펙트 ─────
   스킬 타격음은 고정입니다: Rising Slash = sounds/skills/rising_slash.mp3, Storm Blade = sounds/skills/storm_blade.mp3
   (소리를 바꾸고 싶으면 그 mp3 파일을 같은 이름으로 교체하세요 — 선택 메뉴는 없습니다)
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


/* ───── 몬스터 간격 (world.js) ─────
   ★ spacing : 이웃한 몬스터 사이 거리 배율. 1 = 옛 간격(90px), 1.4 = 126px. 구역·맵 크기가 같이 커지고 몬스터 수는 그대로.
     edgePad : 구역 테두리 안쪽에 더 두는 여백(px). 큰 몬스터의 날개·뿔이 테두리를 넘지 않게 함.
   값을 바꿔도 저장된 캐릭터 위치는 새 구역 크기에 맞춰 자동으로 옮겨집니다.
   ※ 스킬 범위의 '한 칸'(90px)과 사거리는 이 값과 상관없이 그대로입니다. */
const MONSTER_LAYOUT = { spacing: 1, edgePad: 0 };

/* ───── 플레이어 그림 크기 (render-player.js) ─────
   ★ 1 = 원래 크기, 0.8 = 80%. 세 직업 모두에 적용. 그림만 바뀌고 사거리·공격 판정·이동속도는 그대로입니다. */
const PLAYER_DRAW_SIZE = 0.8;
