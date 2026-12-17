/* ==============================================================
   config-boss.js — 보스 비연(현장·번개·비·FX·종·소리·공격 패턴) · 해골 · 진주 · 네크로맨서
   (config.js 를 쪼갠 파일 · config-world.js 다음에 로드)
   ============================================================== */
"use strict";

/* ───── ⑧-4c 보스 비연 (zone 2 = 3구역 · timeLimit 0 = 제한 없음) ───── */
const BIYEON_BOSS = { zone: 2, name: '비연', timeLimit: 0 };

/* ───── ⑧-4c2 비연 현장 출현 연출 ─────
   시간은 '포털에서 Z 를 누른 순간'부터 센 초. 흐름: 하늘이 어두워짐(darkIn) → 번개 ① (경고) → 번개 ② 초원의 숲 몬스터 전체 제거(wipeAt) → 번개 ③ 비연 등장(appearAt) → 전투 시작(fightAt)
   dark          : 어둠 농도 (0~1, 클수록 캄캄함. 전투 내내 유지되고 끝나면 lightFade 초에 걸쳐 밝아짐)
   darkIn        : 어두워지는 데 걸리는 시간
   strike1       : 첫 번째(경고) 번개 시각     wipeAt : 몬스터 전체가 사라지는 번개 시각     appearAt : 비연이 나타나는 번개 시각     fightAt : 비연이 공격을 시작하고 때릴 수 있게 되는 시각
   endDelay      : 비연을 쓰러뜨린 뒤 하늘이 개기 시작할 때까지의 여유(초)      lightFade : 밝아지는 데 걸리는 시간
   respawnSpread : 비연전이 끝난 뒤 사라졌던 몬스터가 다시 나타날 때 퍼지는 시간(초, 한꺼번에 튀어나오지 않게)
   ambient       : (→ 아래 ⑧-4c2b BIYEON_THUNDER 로 옮겼습니다. 전투 중 랜덤 번개의 주기·개수·연출은 거기서 고치세요)
   ── 전투 구역 · 스킬 크기 (field.js · boss.js) ──
   fullMap       : ★ true  = 비연 전투 구역이 '초원의 숲 맵 전체'(맵 가장자리에서 mapMargin 안쪽)가 됨 — 대신 비연 스킬이 skillScale 배로 커짐
                   false = 예전처럼 정해진 크기의 작은 사각형을 포털 자리에 놓고 그 안에서만 싸움 (이때는 skillScale 도 1 로 두는 걸 권장)
   mapMargin     : fullMap 일 때 맵 가장자리에서 전투 구역까지의 여백(px)
   skillScale    : ★ 현장 보스전 동안 비연 스킬의 '크기 배율'. 1 = 전투 구역 기준 원래 크기, 2 = 두 배.
                   곱해지는 것 = 길이·반경·폭·사거리(베기 범위/진공 칼날/급강하 폭·거리/투창 크기·사거리/상승 기류 두께/폭풍의 눈 반경·돌·나무 크기)와
                   그것을 따라가는 속도(칼날·수리검·돌·나무·비연 이동속도). 그대로인 것 = 시간(예고·후딜·쿨타임) · 피해(HP 칸) · 폭풍의 눈 끌어당기는 힘(플레이어가 맞서 버틸 수 있게) · 비연 몸 크기·맞는 크기.
                   → 예고 시간은 그대로인데 범위만 커지므로 난이도가 확 오름. 너무 어려우면 1.5 처럼 낮추거나 BIYEON_AI 의 windup/warn 을 늘릴 것
   debrisDist    : fullMap 일 때 폭풍의 눈 투사체(돌·나무)가 '플레이어 주위 이 거리(px) 범위의 무작위 지점'에서 날아옴 [최소, 최대]
                   (맵이 너무 커서 맵 테두리에서 쏘면 닿기 전에 사라지거나 한참 걸리기 때문. 화면 가장자리 바깥쯤에서 날아오게 잡음)
   spawnDist     : fullMap 일 때 비연이 등장하는 자리 = 플레이어에서 맵 가운데 쪽으로 이만큼(px) 떨어진 곳 */
const BIYEON_FIELD = {
  dark: .62, darkIn: 1.4, strike1: 1.0, wipeAt: 2.0, appearAt: 3.0, fightAt: 3.8,
  endDelay: 1.6, lightFade: 2.2, respawnSpread: 3,
  fullMap: true, mapMargin: 40, skillScale: 1.5, debrisDist: [640, 1000], spawnDist: 560,
  fullscreen: true,   // ★ true: 비연 보스전이 시작될 때 브라우저를 전체화면으로 (브라우저 규칙상 Z 를 누른 직후에만 가능 — 안 되면 조용히 넘어감. ESC 로 언제든 해제). 보스전이 끝나도 전체화면은 유지
};

/* ───── ⑧-4c2b 비연전 랜덤 번개 (field.js 가 내리치고, render-field.js 가 그림) ─────
   비연전 '전투 중'에 하늘에서 가끔 내리치는 번개입니다. 피해·판정 없음 (분위기 연출). 등장 연출의 번개(경고·몰살·등장)는 이 설정과 무관하게 정해진 시각에 칩니다.
   ★ 주기(얼마나 자주 치는가)  min / max : 다음 번개까지 걸리는 시간(초)을 min~max 사이에서 무작위로 뽑음. 예) 3, 6 → 3~6초마다.   min 과 max 를 같게 두면 일정한 간격.
   on        : false 면 랜덤 번개를 끔 (등장 연출·상승 기류·폭풍의 눈 안의 번개는 따로)
   firstMin / firstMax : 전투가 시작된 뒤 '첫' 번개까지의 시간(초). 0 / 0 이면 min~max 를 그대로 씀
   burst     : [최소, 최대]  한 번 칠 때 연달아 내리치는 번개 줄기 수 (1, 1 이면 항상 한 줄기). 줄기끼리는 burstGap 초 간격
   burstGap  : 연달아 칠 때 줄기 사이 간격(초)
   nearPlayer: 0~1  번개가 플레이어 가까이(nearMin~nearMax px 떨어진 곳)에 칠 확률 (나머지는 화면 안 무작위 자리). 피해는 없음
   bigChance : 0~1  '큰 번개'(굵고 가지가 많고 화면이 크게 번쩍이며 땅이 흔들림)가 칠 확률
   flash     : 번쩍임 밝기 0~1 (작은 번개)   bigFlash : 큰 번개의 번쩍임 밝기      shake : 화면 흔들림(작은 번개) / bigShake : 큰 번개
   width     : 번개 굵기 배율 (1 = 기본, 2 = 두 배)      branches : 가지 번개 수 배율 (0 = 가지 없음, 2 = 두 배)
   impact    : true 면 땅에 닿는 자리에 충격파·불꽃·흙먼지·그을음 자국      scorch : 그을음 자국이 남는 시간(초, 0 = 안 남김)
   sky       : true 면 번개가 칠 때 화면 위쪽(구름)이 환하게 번쩍
   sound     : 번개 소리 이름 (sounds/biyeon 의 BIYEON_SOUND.sfx 이름: 'thunder_soft' · 'thunder' · 'thunder_wipe'. '' 이면 무음)   bigSound : 큰 번개 소리
   soundVol  : 소리 음량 배율      soundDelay : 번쩍임 뒤 소리가 늦게 나는 시간(초, 천둥이 늦게 들리는 느낌. 0 이면 동시) */
const BIYEON_THUNDER = {
  on: true,
  min: 7, max: 14,
  firstMin: 0, firstMax: 0,
  burst: [1, 2], burstGap: .22,
  nearPlayer: .35, nearMin: 160, nearMax: 420,
  bigChance: .25,
  flash: .22, bigFlash: .55, shake: 3, bigShake: 11,
  width: 1, branches: 1,
  impact: true, scorch: 6, sky: true,
  sound: 'thunder_soft', bigSound: 'thunder_soft', soundVol: 1, soundDelay: .12,   // ★ 랜덤 번개는 작은 번개·큰 번개 모두 thunder_soft.mp3 만 재생
};

/* ───── ⑧-4c2b2 비연전 비 (render-field.js drawFieldRain) ─────
   비연전이 시작되면(하늘이 어두워지는 순간부터) 전투가 끝나 하늘이 갤 때까지 계속 내리는 비입니다. 모양만 — 피해·판정 없음.
   on      : false 면 비를 끔
   density : 빗줄기 수 배율 (1 = 기본, 2 = 두 배, 0 = 없음). 저사양 모드에서는 자동으로 절반
   slant   : 비가 기울어지는 정도 (0 = 수직, .3 = 오른쪽 위에서 왼쪽 아래로 비스듬히)
   speed   : 떨어지는 속도 배율          alpha : 빗줄기 진하기 배율 (1 = 기본)
   splash  : true 면 땅에 튀는 빗방울 자국도 그림 (저사양 모드에서는 생략) */
const BIYEON_RAIN = { on: true, density: 1, slant: .3, speed: 1, alpha: 1, splash: true };

/* ───── ⑧-4c2c 비연 폭풍 이펙트 (render-bossfx2.js — 상승 기류 · 폭풍의 눈을 더 화려하게 덧그림) ─────
   '모양'만 바꿉니다. 판정·피해·속도는 BIYEON_AI 가 따로 정하므로 여기 값을 바꿔도 난이도는 그대로입니다.
   모든 숫자는 '배율' — 1 = 기본, 2 = 두 배 많이/크게, 0 = 그 이펙트만 끔.   on: false 면 그 기술의 추가 이펙트 전체를 끔(원래 이펙트만 남음)
   quality : 전체 개수 배율 (느리면 .5 로). 저사양 모드를 켜면 자동으로 더 줄어듭니다.
   ── updraft (상승 기류: 전투 구역 테두리의 회오리 구역) ──
     beams   : 바닥에서 하늘로 솟는 빛기둥       leaves : 소용돌이치며 올라가는 나뭇잎·깃털·먼지    ribbons : 위로 휘감아 오르는 바람 리본
     comets  : 테두리를 따라 달리는 빛의 혜성 개수(0 = 없음)      arcs : 즉사선(안쪽 벽)을 타고 튀는 전기 아크       clouds : 회오리 위 먹구름 + 번쩍일 때 구름 속이 환해짐
     sparks  : 즉사선에서 튀는 불꽃       lightning : 회오리 안의 번개 빈도 (원래 번개에 더해짐. 1 = 원래의 약 2배 느낌, 0 = 추가 번개 없음)
     warnPulse : 예고 단계의 붉은 경고 파동·불기둥
   ── eye (폭풍의 눈: 필살기) ──
     runes   : 눈 둘레에 회전하는 마법진 고리      cloudRing : 비연 머리 위 벽구름 고리 + 구름 한가운데 뚫린 '하늘의 눈'      skyBeam : 눈에서 하늘로 솟는 빛기둥
     streaks : 눈으로 말려 들어가는 바람 줄기       rain : 화면 전체로 몰아치는 폭풍우 (0 = 비 없음)      debris : 회오리에 휘말려 도는 파편·나뭇잎 수
     lightning : 거대한 번개(구름 → 바닥, 가지·충격파·번쩍임) 빈도 배율       screenFlash : 큰 번개가 칠 때 화면 전체 번쩍임 세기(0 = 없음)
     pulse   : 눈에서 바깥으로 퍼지는 충격파 고리      vignette : 폭풍이 강할수록 화면 가장자리가 보랏빛으로 어두워짐 */
const BIYEON_FX = {
  quality: 1,
  updraft: { on: true, beams: 1, leaves: 1, ribbons: 1, comets: 3, arcs: 1, clouds: 1, sparks: 1, lightning: 1, warnPulse: 1 },
  eye:     { on: true, runes: 1, cloudRing: 1, skyBeam: 1, streaks: 1, rain: 1, debris: 1, lightning: 1, screenFlash: .35, pulse: 1, vignette: 1 },
};

/* ───── ⑧-4c2d 로비 소리 미리듣기 (lobby.js 화면 · lobby-sound.js) ─────
   캐릭터 선택(로비) 화면에서 sounds/biyeon/ 의 소리를 미리 들어 볼 수 있는 '소리 미리듣기' 버튼을 만듭니다.
   ★ enabled : false 로 바꾸면 버튼 자체가 사라집니다 (게임 안의 소리에는 영향 없음)
   dir       : 소리 폴더
   ★ 음량: 미리듣기는 '게임 안과 똑같은 크기'로 재생됩니다 = 그 소리의 음량(BIYEON_SOUND 의 vol) × 소리 패널의 효과음/배경음 슬라이더.
      목록의 소리마다 있는 슬라이더로 그 소리의 음량을 바꾸면 브라우저에 저장되어 게임 안에서도 그대로 적용됩니다 (config 의 vol 보다 우선).
      창 위쪽 '효과음 / 배경음' 슬라이더는 게임 안 소리 패널과 같은 값입니다.
   files     : 목록 [파일 이름(dir 안), 화면에 보일 설명, 분류].  폴더에 소리를 추가했으면 여기에 한 줄 더하세요 (브라우저는 폴더 목록을 읽을 수 없어서 직접 적습니다).
   (폴더 안 파일이 config 의 BIYEON_SOUND 와 달라도 상관없음 — 이 목록은 '들어 보기' 전용) */
const BIYEON_PREVIEW = {
  enabled: true,
  dir: 'sounds/biyeon/',
  files: [
    ['bgm.mp3',            '보스전 배경음악',                  '배경음악'],
    ['bell_appear.mp3',    '낡은 종이 나타남',                  '종 · 등장'],
    ['bell_ring.mp3',      '종을 울림',                         '종 · 등장'],
    ['omen.mp3',           '하늘이 어두워짐 (불길한 기운)',     '종 · 등장'],
    ['thunder.mp3',        '번개 (경고·몰살·등장·퇴장)',        '번개'],
    ['thunder_wipe.mp3',   '번개 여러 줄기 — 몬스터 전멸',      '번개'],
    ['thunder_soft.mp3',   '전투 중 가끔 치는 약한 번개',       '번개'],
    ['새 폴더/thunder.mp3', '번개 (새 폴더 안의 다른 버전)',    '번개'],
    ['appear.mp3',         '비연이 나타남 (울음)',              '종 · 등장'],
    ['slash.mp3',          '베기',                              '공격 패턴'],
    ['wind.mp3',           '진공 칼날',                         '공격 패턴'],
    ['swoop.mp3',          '제비 반환 (급강하)',                '공격 패턴'],
    ['throw.mp3',          '투창 (수리검)',                     '공격 패턴'],
    ['updraft_cast.mp3',   '상승 기류 시전',                    '공격 패턴'],
    ['updraft_grow.mp3',   '상승 기류 — 회오리가 밀려옴',       '공격 패턴'],
    ['eye_cast.mp3',       '폭풍의 눈 시전 (필살기)',           '공격 패턴'],
    ['eye_pull.mp3',       '폭풍의 눈 — 중앙으로 끌어당김',     '공격 패턴'],
    ['debris.mp3',         '돌 · 나무 투사체',                  '공격 패턴'],
    ['1groggy.mp3',        '비연 그로기 (탈진)',                '공격 패턴'],
    ['1eye_land.mp3',      '그로기 — 땅에 떨어짐',              '공격 패턴'],
    ['hurt.mp3',           '비연의 공격에 맞음',                '피격 · 처치'],
    ['instakill.mp3',      '회오리 · 폭풍의 눈에 휘말려 즉사',  '피격 · 처치'],
    ['1death.mp3',         '비연이 쓰러짐',                     '피격 · 처치'],
    ['victory.mp3',        '비연 처치 성공 (승리)',             '피격 · 처치'],
  ],
};

/* ───── ⑧-4c3 비연의 종 (초원의 숲 몬스터 처치 → 낮은 확률로 종 소환 → 종을 울리면 비연 출현) ─────
   종은 3구역 비밀 전투 구역 포털(BIYEON_BOSS.zone)과 같은 역할입니다 — Z 로 울리면 그 포털을 탔을 때와 똑같이 비연이 나타납니다(field.js).
   · 종이 나오는 맵 = 비연이 출현하는 맵(BIYEON_BOSS.zone 이 속한 맵 = 초원의 숲). 그 맵 일반 몬스터·구역왕을 잡을 때마다 굴림.
   · 종은 한 번에 하나만 있고, 울릴 때까지(seconds 가 0 이면) 사라지지 않음. 저장하지 않음(새로고침하면 사라짐).
   · 종이 나올 자리 = 그 맵 구역 3개 중 하나 안 무작위(구역 가장자리 edge px 제외). */
const BIYEON_BELL = {
  enabled:   true,
  dropRate:  .52,    // ★ 일반 몬스터 한 마리를 잡을 때 종이 나올 확률 (0.02 = 2%)
  kingRate:  .10,    // ★ 구역왕을 잡을 때 확률
  seconds:   0,      // 종이 떠 있는 시간(초). 0 = 울릴 때까지 무제한
  edge:      90,     // 구역 가장자리에서 이만큼 안쪽에만 나옴
  ringTime:  1.6,    // Z 로 울린 뒤 비연 출현 연출이 시작되기까지(초) — 종이 흔들리고 종소리가 울리는 시간
  near:      80,     // 이 거리 안에서 Z 를 누르면 울림 (맵 포털과 같은 PORTAL_NEAR 보다 약간 넓게)
  rgba:      'rgba(150,170,255,',   // 종 주변 빛 색 (비연의 푸른 기운)
};

/* ───── ⑧-4c3 고블린 동굴의 해골 ─────
   고블린 동굴(2번 맵) 몬스터를 처치하면 낮은 확률로 그 맵 구역 안 무작위 자리에 '해골'이 나타납니다 (초원의 숲 '종'과 같은 방식).
   해골 가까이에서 Z(터치는 탭) → 해골이 흔들리며 머리 위에 '해골을 두들겨본다...' 글자가 나오고, 브라우저가 전체화면(F11)이 됩니다.
   (지금은 여기까지 — 이후 내용은 나중에 추가)
   enabled   : ★ false 면 해골이 아예 안 나옴
   map       : 해골이 나오는 맵 번호 (0 = 초원의 숲, 1 = 고블린 동굴 …)
   dropRate  : ★ 일반 몬스터 한 마리를 잡을 때 해골이 나올 확률 (0.05 = 5%)     kingRate : ★ 구역왕을 잡을 때 확률
   seconds   : 해골이 떠 있는 시간(초). 0 = 사라지지 않음
   fullscreen: ★ true 면 해골을 두들길 때 브라우저를 전체화면으로 (브라우저 규칙상 Z 를 누른 직후에만 가능, ESC 로 해제. 이미 전체화면이면 그대로)
   edge      : 구역 가장자리에서 이만큼 안쪽에만 나옴        near : 이 거리 안에서 Z 를 누르면 두들김
   text      : 해골 머리 위에 나오는 글자      typeMs : 글자가 한 자씩 나타나는 간격(ms)      textSec : 글자가 떠 있는 시간(초)
   rgba      : 해골 주변 빛 색 */
const SKULL_REMAINS = {
  enabled:    true,
  map:        1,
  dropRate:   .5,
  kingRate:   .20,
  seconds:    0,
  fullscreen: true,
  edge:       90,
  near:       80,
  text:       '해골을 두들겨본다...',
  typeMs:     70,
  textSec:    3,
  summonSec:  2,        // 두들긴 뒤 전체화면 + 네크로맨서 출현까지(초)
  rgba:       'rgba(190,255,210,',
};

/* ───── ⑧-4c3a 고요한 해안가의 진주 (pearl.js) ─────
   해안가 몬스터를 처치하면 확률로 진주가 나타나고, Z(터치는 탭) 로 만지면 진주 위쪽에 리자드맨이 소환되어 천천히 걸어와 진주를 머리 위로 들어 올립니다. */
const SEA_PEARL = {
  enabled:   true,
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

/* ───── ⑧-4c3b 네크로맨서 (고블린 동굴 6구역 위쪽 빈 공간에 서 있는 보스) ─────
   사령술사 보스. 평소엔 없고, 고블린 동굴의 해골을 두들기면 그 맵 몬스터가 전부 무덤으로 바뀌며 나타납니다. 상시 무적이라 처치할 수 없고, 새로고침하면 원래대로 돌아옵니다. (공격 패턴·전용 드랍은 나중에 추가)
   enabled    : ★ false 면 네크로맨서가 아예 안 나옴
   zone       : 어느 구역 위쪽에 서 있을지 (전체 구역 번호 0~14 — 5 = 6구역 · 역병의 마을)   y : 맵 위쪽에서 몇 px 아래에 설 지 (구역 시작선은 440, 상점은 270 부근)
   r          : 몸 크기(공격이 닿는 거리와 그림 크기가 이 값에 비례. 46 = 기본 크기)
   hpMul · goldMul · expMul : 그 구역(zone) 일반 몬스터 1마리 기준 배율 (체력 ZONE_HP · 골드 ZONE_GOLD · 경험치 ZONE_EXP 의 해당 구역 값 × 배율)
   respawn    : 처치 후 다시 나타나기까지(초)
   invincible : ★ true = 상시 무적(기본, 처치 불가) / false = 처치 가능. 영혼 흡수의 '체력 회복'은 false 일 때만 체력바에 눈에 보입니다(무적이면 체력이 항상 가득이라 회복할 게 없음)
   pattern    : 공격 패턴 고르는 규칙 — 수확(reap) · 망령의 손아귀(grip) · 영혼 흡수(soul) 가운데 가중치로 추첨(직전 패턴은 가중치 절반)
   grip       : 망령의 손아귀(속박 장판) 수치 — 아래 항목 주석 참고      soul : 영혼 흡수(두더지 망자) 수치 — 아래 항목 주석 참고
   ※ 처치해도 구역 처치 보너스(공격력)·비밀 전투 구역 처치 수·종/해골 소환에는 세지 않습니다. */
const NECROMANCER = {
  enabled: true,
  invincible: true,   // ★ true = 상시 무적 / false = 처치 가능 (영혼 흡수 회복이 체력바에 보임)
  name:    '네크로맨서',
  zone:    5,
  y:       290,
  footY:   82 / 46,   // 발 밑(타격 지점)까지 거리 = r × 이 값. 그림은 y 자리에 그대로 두고, 공격·사거리·이펙트만 발 밑 기준
  r:       46,
  hpMul:   30,
  goldMul: 40,
  expMul:  40,
  respawn: 120,
  speed:   130,      // ★ 최고 이동 속도(px/초)
  /* ★ 움직임: 플레이어와 near~far 거리를 유지(가까우면 물러나고 멀면 다가옴) + 옆으로 완만하게 곡선을 그리며 돎.
     속도는 서서히 붙고 서서히 줄며(accel), 이동 방향으로 살짝 기울고 잔상이 남음. 가끔 멈춰서 플레이어를 노려봄. 쉬는 시간은 ±restJitter 흔들림 */
  move: {
    near: 250, far: 350,      // 유지할 거리 범위(px)
    accel: 1.8,               // 가·감속 부드러움(클수록 빨리 반응)
    strafe: .6,               // 옆으로 도는 속도(최고 속도 대비 비율)
    flip: [2.5, 5],           // 도는 방향이 바뀌는 간격(초, 최소~최대)
    stareEvery: [3.5, 7],     // 노려보기 간격(초)
    stareTime: [.8, 1.6],     // 노려보는 시간(초)
    tilt: .14,                // 이동 방향으로 기울어지는 최대 각도(rad)
    trail: .32,               // 잔상이 남는 시간(초)
    restJitter: .3,           // 패턴 사이 쉬는 시간 흔들림(±비율)
  },
  /* 수확: 낫이 플레이어 위치에 소환 → 부채꼴 예고 → 베고 사라짐 */
  reap: {
    range: Infinity,      // 거리 제한 없음 (같은 맵이면 시전)
    cooldown: 2.2,   // 다음 수확까지(초)
    windup: 1.0,     // 예고 시간(초)
    sweep: .2,       // 베는 시간(초)
    recover: .45,    // 낫이 사라지는 시간(초)
    radius: 260,     // 부채꼴 반지름
    angle: 160,      // 부채꼴 각도(도)
    damage: 1,
  },
  rise:   { time: 4.3 },               // 등장: 3초 무릎 꿇음 + 1.3초 동안 일어남(초)
  /* 패턴 고르기: 쉬는 시간이 끝나면 아래 가중치로 추첨. 속박 중이거나 속박 면역 중엔 수확·손아귀를 안 씀(피할 수 없는 연속기 방지), 망자가 남아 있으면 영혼 흡수도 안 씀 */
  pattern: { weights: { reap: 4, grip: 3, soul: 2 } },
  /* ★ 영혼 대폭발(전역 필살기): 맵 중앙으로 이동 → 맵의 모든 무덤에서 빨간 영혼줄기가 나선형으로 오른손에 빨려 들어가며 영혼 구체가 커짐 → 대폭발(같은 맵에 있으면 즉사).
     추첨이 아니라 재사용 대기가 끝나면 다른 패턴보다 먼저 씀. 폭발 전에 맵 포털로 다른 맵에 가면 취소됨(귀환은 같은 맵 상점이라 못 피함) */
  ult: {
    enabled:  true,   // ★ false 면 필살기를 안 씀
    firstCd:  10,     // 등장 후 처음 쓰기까지(초)
    cooldown: 60,     // ★ 한 번 끝난 뒤 다시 쓰기까지(초)
    hitCut:   1,      // ★ 무적인 네크로맨서를 한 번 때릴 때마다 줄어드는 재사용 대기(초) — 0 이면 끔
    move:     1.6,    // 맵 중앙으로 이동하는 시간(초)
    charge:   8,      // ★ 영혼을 모으는 시간(초) — 끝나면 대폭발
    blast:    1.8,    // 폭발 연출 시간(초)
    /* ★ 안전구역: 영혼을 모으기 시작하는 순간 '지금 화면 안' 무작위 자리에 생김. 폭발 때 이 원 안에 서 있으면 즉사를 피함 */
    safe: {
      hits:     12,   // ★ 영혼을 모으는 중 이 횟수만큼 때려 게이지를 채워야 안전구역이 나타남 (연타·다단히트도 타격마다 1회)
      r:        120,  // 안전구역 반지름(px)
      minDist:  160,  // 생길 때 플레이어에게서 최소 거리(px) — 그 자리에 서 있어도 되지만 너무 가까우면 의미가 없으니 조금 떨어뜨림
      margin:   40,   // 화면 가장자리에서 떨어질 거리(px)
    },
    /* ★ 그로기: 폭발이 끝나면 네크로맨서가 무릎을 꿇고 탈진. 이때만 무적이 풀려 피해를 줄 수 있음 */
    groggy: {
      time:   6,      // 그로기 지속 시간(초) — 끝나기 1.2초 전부터 일어섬
      dmgMul: 1,      // 그로기 중 받는 피해 배율(1 = 그대로, 1.5 = 1.5배)
    },
    orbMin:   10,     // 영혼 구체 처음 반지름(px)
    orbMax:   90,     // 폭발 직전 반지름(px)
    streams:  70,     // 맵 전체에서 영혼줄기가 뻗는 무덤 수 (무덤의 붉은 빛은 전부에 나옴)
    swirl:    2.2,    // 영혼줄기가 빨려 들며 감기는 정도(rad, 클수록 더 많이 휨)
    hand:     { x: 705, y: 262 },   // 구체가 맺히는 곳 (네크로맨서 그림 설계 좌표 · 오른손 = 심장을 든 손)
  },
  /* 망령의 손아귀: 플레이어 발밑에 어두운 손 장판 → 따라오다가 고정 → 손이 움켜쥠. 그때 장판 안이면 이동 불가(공격·스킬·귀환은 가능). 피해 없음 */
  grip: {
    radius:   120,    // 장판 반지름(px)
    track:    .55,    // 시전 후 이 시간(초) 동안은 장판이 플레이어를 따라다님 → 그 뒤 고정 (이후 벗어나면 피함)
    windup:   1.5,    // 예고 시간(초, track 포함)
    snap:     .3,     // 손이 움켜쥐는 시간(초)
    recover:  .5,     // 시전 후딜(초)
    fade:     .45,    // 손이 가라앉는 시간(초)
    rootTime: 1.7,    // ★ 이동 불가 시간(초)
    immune:   1.6,     // 속박이 풀린 뒤 다시 걸리지 않는 시간(초)
    after:    .8,     // 다음 패턴까지 쉬는 시간(초)
    damage:   0,      // 속박에 걸릴 때 입는 피해(HP 칸, 0 = 없음)
  },
  /* 영혼 흡수: 화면 안 무덤 몇 군데에서 망자가 깨어남(정지) → 제한 시간 안에 처치 못 하면 영혼이 네크로맨서에게 흡수돼 체력 회복 */
  soul: {
    cooldown: 5,      // 한 번 쓰고 다시 쓰기까지(초, 시전 시작 기준)
    firstCd:  2,      // 등장 후 처음 쓰기까지(초)
    cast:     1.2,    // 시전 시간(초) — 이 동안 깨어날 무덤에 초록 예고 표시
    count:    3,      // 한 번에 깨어나는 망자 수
    interval: .55,    // 망자가 차례로 깨어나는 간격(초)
    rise:     .5,     // 땅에서 올라오는 시간(초)
    life:     5,      // ★ 제한 시간(초) — 깨어난 순간부터, 이 안에 처치해야 함
    hits:     2,      // 처치에 필요한 타격 횟수(공격력과 무관 — 기본공격 1번·스킬 1번 맞을 때마다 1)
    r:        20,     // 망자 몸 크기(공격이 닿는 거리)
    after:    .8,     // 시전이 끝난 뒤 다음 패턴까지 쉬는 시간(초)
    drain:    .9,     // 영혼이 네크로맨서에게 날아가는 시간(초)
    healPct:  .05,    // ★ 영혼 하나당 회복량(네크로맨서 최대 체력 대비 비율)
    minDist:  90,     // 플레이어에게서 최소 거리(px) — 깨어나자마자 겹치지 않게
    maxDist:  520,    // 플레이어에게서 최대 거리(px) — 너무 멀어 못 가는 자리 방지
    margin:   70,     // 화면 가장자리에서 떨어질 거리(px)
  },
};

/* ───── ⑧-4c4 비연 소리 (sounds/biyeon/ 폴더) ─────
   비연과 관련된 소리(종 · 등장 연출 · 공격 패턴 · 피격 · 처치 · 배경음악)는 전부 sounds/biyeon/ 의 파일로 재생합니다.
   ★ 소리를 바꾸려면: ① 그 폴더의 mp3 를 같은 이름으로 덮어쓰거나  ② 아래 file 이름을 내 파일 이름으로 바꾸세요 (mp3).
      지금 들어 있는 소리는 전부 '임시 합성음'입니다 (tools/make_biyeon_sounds.py 로 다시 만들 수 있음).
   · file : 파일 이름 (dir 폴더 안).  '' 로 비우거나 파일이 없으면 → 옛 소리(old)로 대신 냄 (old 가 없으면 무음 / 종소리는 코드 합성음)
   · vol  : 이 소리의 기본 음량 0~1 (소리 패널의 '효과음' 슬라이더가 여기에 곱해짐 — 너무 크거나 작으면 이 숫자만 조절)
   · gap  : 같은 소리를 다시 낼 수 있는 최소 간격(ms, 생략하면 제한 없음)      · pool : 겹쳐 울릴 수 있는 수(생략하면 2)
   · old  : 파일을 못 쓸 때 대신 내는 기존 효과음 [['slash'|'hit'|'kill'|'levelup', 음량], …]
   배경음악(bgm): 비연 보스전 동안 기본 배경음악을 서서히 줄이고 이 곡을 반복 재생, 전투가 끝나면 다시 기본 배경음악으로. 음량은 소리 패널의 '배경음' 슬라이더를 따름.
      from : 'fight' = 비연이 등장해 전투가 시작될 때부터 / 'intro' = 하늘이 어두워지는 연출 때부터      fade : 켜지고 꺼질 때 서서히 바뀌는 시간(초) */
const BIYEON_SOUND = {
  enabled: true,                 // ★ false 면 비연 소리 전체를 옛 소리로 되돌림 (배경음악도 안 나옴)
  dir:     'sounds/biyeon/',
  bgm: { enabled: true, file: 'bgm.mp3', vol: .55, fade: 1.6, from: 'fight' },
  sfx: {
    // ── 종 · 포털
    bell_appear:  { file: 'bell_appear.mp3',  vol: .55, old: [['levelup', .4]] },   // 낡은 종이 나타남
    bell_ring:    { file: 'bell_ring.mp3',    vol: .75 },                           // 종을 울림 (3번 — 마지막이 가장 큼) · 파일이 없으면 코드로 합성한 종소리
    // ── 등장 연출 (field.js)
    omen:         { file: 'omen.mp3',         vol: .55, old: [['levelup', .3]] },   // 하늘이 어두워지기 시작
    thunder:      { file: 'thunder.mp3',      vol: .97,  old: [['hit', .7], ['kill', .3]] },   // 번개 (경고 · 몬스터 전멸 · 비연 등장 · 물러날 때)
    thunder_wipe: { file: 'thunder_wipe.mp3', vol: 1.0,  old: [['hit', .7], ['kill', .3]] },   // 등장 때 번개 여러 개가 내리치는 순간 (★ 더 큰 소리)
    thunder_soft: { file: 'thunder_soft.mp3', vol: .95, old: [['hit', .25]] },      // 전투 중 가끔 치는 약한 번개 (분위기)
    appear:       { file: 'appear.mp3',       vol: .8 },                           // 비연이 나타남 (울음)
    // ── 공격 패턴 (boss.js)
    slash:        { file: 'slash.mp3',        vol: .55, old: [['slash', .45]] },    // 베기 (2번)
    wind:         { file: 'wind.mp3',         vol: .46,  old: [['slash', .6]] },     // 진공 칼날
    swoop:        { file: 'swoop.mp3',        vol: .96,  old: [['slash', .5]] },     // 제비 반환 (급강하)
    throw:        { file: 'throw.mp3',        vol: .55, old: [['slash', .5]] },     // 투창 (수리검)
    updraft_cast: { file: 'updraft_cast.mp3', vol: .46,  old: [['levelup', .45]] },  // 상승 기류 시전
    updraft_grow: { file: 'updraft_grow.mp3', vol: .56,  old: [['slash', .6]] },     // 테두리에 회오리가 솟아 밀려옴
    eye_cast:     { file: 'eye_cast.mp3',     vol: .07,  old: [['levelup', .6]] },   // 폭풍의 눈 시전 (필살기)
    eye_pull:     { file: 'eye_pull.mp3',     vol: .65, old: [['slash', .7]] },     // 중앙으로 끌어당기기 시작
    debris:       { file: 'debris.mp3',       vol: .45, gap: 90, old: [['slash', .35]] },   // 돌·나무 투사체가 날아감
    groggy:       { file: '1groggy.mp3',       vol: .65, old: [['kill', .45]] },     // 비연 그로기 (탈진)
    eye_land:     { file: '1eye_land.mp3',     vol: .7,  old: [['hit', .5]] },       // 그로기 때 땅에 떨어짐
    // ── 피격 · 처치
    hurt:         { file: 'hurt.mp3',         vol: .6,  old: [['hit', .55]] },      // 비연의 공격에 맞음
    instakill:    { file: 'instakill.mp3',    vol: .8,  old: [['hit', .7]] },       // 회오리 · 폭풍의 눈에 휘말려 즉사
    death:        { file: '1death.mp3',        vol: .8,  old: [['kill', .26]] },     // 비연이 쓰러짐
    victory:      { file: 'victory.mp3',      vol: .65, old: [['levelup', .5]] },    // 비연 처치 성공 (승리)
  },
};

/* ───── ⑧-4d 비연 공격 패턴 (boss.js 가 실행, render-bossfx.js 가 예고·이펙트를 그림) ─────
   거리·크기는 px (한 칸 = 90px), 시간은 초. 패턴: 베기(근접) · 진공 칼날(원거리) · 제비 반환(급강하) · 투창(부채꼴 수리검) · 상승 기류(체력 50% 미만에서 1회, 회오리 테두리) · 폭풍의 눈(체력과 무관하게 쿨타임마다, 필살기). (선회 킥은 나중에 추가 예정)
   footY   : 베기 부채꼴이 시작되는 기준점이 그림 중심(몸통)보다 몇 px 아래인지 (발톱 높이쯤. 피해 판정·예고 범위의 중심)
   think   : 한 패턴이 끝난 뒤 다음 패턴까지 쉬는 시간(짧을수록 정신없이 공격)      approach : 플레이어 쪽으로 다가가는 속도(px/s, 0 이면 제자리)
   keepAway/retreatSpeed : 플레이어가 keepAway(px) 안으로 붙고 베기 쿨타임 중이면 retreatSpeed(px/s)로 물러나 접근을 막음
   invuln  : 피해를 받은 뒤 잠깐 무적인 시간(연속 피격 방지)
   hp      : ★ 비연 체력 (플레이어 공격·스킬로 깎임. 0 이 되면 쓰러지고 전투 구역 클리어)
   hitRadius : 비연을 때릴 수 있는 몸 크기(px). 클수록 멀리서도 맞고 스킬 범위에도 잘 걸림
   reward  : 처치 보상 {gold, exp}
   deathDelay : 플레이어가 쓰러진 뒤 전투 밖으로 쫓겨나기까지의 시간(초)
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
   updraft 상승 기류 생성 — ★ 비연 체력이 triggerHp(비율) 미만으로 떨어지면 딱 한 번 발동(다른 패턴보다 우선). 맵(전투 구역) 테두리에 회오리바람이 솟아
     테두리에서 inset px 안쪽까지가 '회오리 구역'이 되고, 플레이어가 닿으면 즉사. 한 번 생기면 사라지지 않고 계속 남아 이동 반경이 영구히 좁아짐
     triggerHp : 발동 체력 비율(0.8 = 80% 미만)   warn : 예고 시간(초, 이 동안은 안전 — 붉은 띠로 앞으로 회오리가 될 자리를 보여 줌)
     grow : 회오리가 테두리에서 최종 위치(inset)까지 안쪽으로 밀려오는 시간(초, 밀려오는 중에도 닿으면 즉사)   insetX/insetY : 회오리가 차지하는 좌우/상하 테두리 두께(px, 클수록 좁아짐)
     (비연 날아다니는 범위는 방 테두리에서 150px 안쪽이라 inset 을 150 이하로 두면 비연이 회오리 안으로 들어가지 않음)
   eye 폭풍의 눈(Eye of the Storm) — ★ 비연의 마지막 기술이자 필살기. ★ 체력과 상관없이 쿨타임(cooldown)마다 발동(다른 패턴보다 우선). 전투 시작 후 startCd 초가 지나면 첫 발동, 끝난 뒤 cooldown 초 지나면 다시 발동. 비연 체력바 바로 밑 쿨타임 바가 이 패턴만 표시.
     비연이 전투 구역 한가운데 상공으로 날아올라 거대한 회오리를 일으키고, 플레이어를 중앙으로 끌어당김. ★ 중앙 '눈'(eyeRadius)에 닿으면 즉사(그로기 때는 눈이 사라져 안전) — 끌려가지 않게 이동속도로 맞서 버티며 투사체를 피해야 함.
     플레이어는 방 테두리에서 날아오는 투사체(돌 · 나무)를 피해야 함(바닥에 붉은 길로 warn 초 예고). 끝나면 비연이 땅에 떨어져 stun 초 동안 그로기(탈진) — 이때 받는 피해 stunDmgMul 배.
     cooldown : 재사용 대기(초, 필살기가 끝난 시점부터 셈)   startCd : 전투 시작 후 첫 발동까지(초)   rise : 중앙으로 떠올라 회오리를 일으키는 시간(초, 이 동안은 끌림 없음)   flySpeed : 중앙으로 날아가는 속도(px/s)   airZ : 공중 높이
     pullTime : 끌어당기는 시간(초)   pullSpeed : 끌어당기는 속도(px/s — 플레이어 이동속도(172~300)보다 약하면 버티며 움직일 수 있음)   pullRamp : 끌림이 최대가 되기까지 걸리는 시간(초)   eyeRadius : ★ 즉사 범위 크기 — 눈 가운데의 '가로로 긴 점선 타원'(가로 반지름 = eyeRadius × 1.12, 세로는 그 0.6배)이 즉사 범위. 플레이어가 이 타원 안에 들어오면 사망(px)   killFrom : 회오리 세기(0~1)가 이 값 이상 자란 뒤부터 즉사 판정(상승 중 너무 일찍 죽지 않게)
     rockInterval : [처음, 끝] 돌 발사 간격(초, 시간이 갈수록 빨라짐)   multiAt : 이 진행률(0~1) 이후엔 한 번에 2개씩 발사   warn : 투사체 예고 시간(초)   lockAt : 예고 중 이 비율 지점에서 조준 고정(0~1)   spread : 조준 오차(±도)
     treeChance : 나무가 나올 확률(나머지는 돌)   rock/tree : { r 판정 반지름(px), speed 속도(px/s), damage 맞을 때 깎이는 HP 칸, spin 회전 속도 }
     stun : 그로기 지속 시간(초, 땅에 떨어지는 시간 포함)   stunDmgMul : 그로기 중 비연이 받는 피해 배율   afterRest : 그로기가 끝난 뒤 다음 패턴까지 쉬는 시간(초) */
/* ※ 현장 보스전(BIYEON_FIELD.fullMap)에서는 위 길이·속도 값들이 BIYEON_FIELD.skillScale 배로 커져서 적용됩니다 (boss.js biyeonApplyScale — 곱해지는 항목 목록은 거기). 이 아래 숫자는 '전투 구역 기준 원래 크기'입니다. */
const BIYEON_AI = {
  footY: 60, think: 0.3, approach: 60, invuln: 0.15, keepAway: 320, retreatSpeed: 320,   // ★ 공세: think 를 짧게(패턴 사이 거의 쉬지 않음) · 플레이어가 keepAway 안으로 붙으면(베기 쿨타임 중) retreatSpeed 로 물러나 거리를 벌림
  hp: 50000, hitRadius: 90, reward: { gold: ZONE_GOLD[2] * 60, exp: ZONE_EXP[2] * 60 }, deathDelay: 1.2,
  slash: { range: 300, radius: 200, arc: 120, windup: 0.75, gap: 0.2, recover: 0.3, lunge: 60, damage: 1, cooldown: 2.2 },
  wind:  { minRange: 120, maxRange: 900, windup: 0.85, recover: 0.4, speed: 700, radius: 130, arc: 130, thickness: 60, maxDist: 1100, damage: 3, cooldown: 3.5, hoverZ: 120, recoil: 26 },
  swoop: { startDist: 340, angle: 38, overshoot: 260, rise: 0.5, aim: 0.45, lockAt: 0.7, dive: 0.08, recover: 0.5, width: 10, airZ: 300, flySpeed: 1500, damage: 1, cooldown: 5 },
  throw: { minRange: 110, maxRange: 950, count: 15, step: 10, waves: 1, waveGap: 0.55, windup: 1, recover: 0.35, speed: 1100, radius: 12, maxDist: 1000, damage: 1, cooldown: 3 },
  updraft: { triggerHp: 0.8, warn: 1.8, grow: 10,
    insetX: 150,   // ★ 회오리 두께: 왼쪽·오른쪽(px)
    insetY: 60,    // ★ 회오리 두께: 위·아래(px)
  },
  eye: {
    rockInterval: [1.0, 0.5],   // ★ 돌 투척 주기(초) [처음, 마지막]. 숫자가 작을수록 자주 던짐
    cooldown: 20, startCd: 8, rise: 3, flySpeed: 500, airZ: 900, pullTime: 14, pullSpeed: 50, pullRamp: 1.2, eyeRadius: 200, killFrom: 0.55,
         multiAt: 0.5, warn: 0.85, lockAt: 0.55, spread: 7, treeChance: 0.3,
         rock: { r: 8, speed: 830, damage: 1, spin: 7 }, tree: { r: 1, speed: 340, damage: 1, spin: 3.5 },
         stun: 5, stunDmgMul: 1.5, afterRest: 0.3 },
};

