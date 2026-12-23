# 네크로맨서 페이즈 노트 (다음 AI에게)

> 네크로맨서 작업을 이어서 하기 전에 이 문서를 먼저 읽으세요. 코드: `necro.js`(규칙) · `render-necro*.js`(그림) · `config-necro.js`(수치 `NECROMANCER`).

## 전체 흐름

1. **1페이즈 — 고블린 동굴 6구역 (지상 맵)**
   - 네크로맨서가 서 있고 움직이며 싸운다. 쓰는 스킬: **장송의 일격(strike) · 속박(bind) · 쇠약(weak) · 부패(rot)**.
   - 체력이 **90% 미만**이 되면 **헬 게이트**(`hellGate`, `NECROMANCER.hellgate`)를 한 번 시전한다:
     `move`(맵 한가운데로 이동) → `kneel`(무릎 꿇고 떨기) → `cast`(마법진 칸이 시계 방향으로 켜짐) → `open`(문이 열림) → 스틱스 강으로 이동.
2. **2페이즈 — 스틱스 강 (왕좌 단계)**
   - 헬 게이트가 끝나 스틱스 강에 도착하면 네크로맨서도 따라와서(`necroFollowToStyx`) **체력 100% 회복** + **맵 중앙**의 왕좌에 앉아 다시 일어나는 등장 연출(`rise`) 후 2페이즈가 시작된다.
   - 2페이즈 판별은 **`necroPhase2()`** (= `inSurface() && necromancer.map === mapNow()`). 그림 쪽의 `necroStyx()` 와 같은 뜻.
   - **2페이즈 규칙**
     - 왕좌에 앉아 **움직이지 않는다** (`necroMove` 가 바로 return).
     - **무적** (`combat.js damageMonster` 의 `m.nec && necroStyx()` — "무적" 글자만 뜸).
     - **쓰는 스킬은 속박 · 쇠약 · 부패 · 해골검사 4가지뿐.** 장송의 일격은 `updateNecro` 에서 `!necroPhase2()` 로 막았고, 헬 게이트는 `updateHellGate` 맨 위에서 막았다.
     - 스킬 고르기는 `NECROMANCER.pattern.weights`(bind 3 · weak 2 · rot 2 · legion 3) 가중치 추첨, 사거리는 `bind.range` · `weak.range` · `rot.range` · `legion.range`.
     - **해골검사(`legion`, 2페이즈 전용 신규 스킬):** 지팡이를 치켜들고(`phase:'legion'`) 왕좌 앞바닥 3곳에 문양 예고(`necroLegion.spots`, `drawNecroSkillFloor`) → 스켈레톤 검사 3마리 소환(`necroLegionSummon` → `skeletonNew(x, y, true)`) → 땅에서 솟는 2.1초(`rise`) 동안은 못 때리고 공격도 안 함. 솟는 연출(`skeletonwarrior.js` `skeletonRiseBack/Front/Hands/Particles`): ①땅이 갈라지고 빛기둥 → ②스켈레톤의 두 손이 뚫고 나와 땅을 짚음 → ③팔을 펴며 몸을 밀어 올리고 다리를 빼며 일어섬(`skeletonDrawRise`, 팔 조각은 `SkeletonArt` 의 `part` 옵션) → ④충격파.
       **다시 시전해도 기존 스켈레톤 검사는 사라지지 않고 계속 늘어난다**(`legion.max` 로 상한 설정 가능, 0 = 무제한). 소환된 것은 스틱스 강을 떠나면 사라진다. 수치: `NECROMANCER.legion`.
   - 같은 스틱스 강에 **스켈레톤 검사**(`skeletonwarrior.js`) · 데스나이트 · 다크레인저가 같이 있다.
   - 스켈레톤 검사는 **여러 마리 구조**: `skeletons[]` 에 지금 강에 있는 전부가 들어 있다. 0번(`sk`) = 원래 서 있는 한 마리(쓰러져도 강에 다시 들어오면 부활), 나머지 = 해골검사가 소환한 것(쓰러지면 영구히 사라짐).
   - 마리마다 체력 · 위치 · 공격 상태(`s.atk`)가 따로이고, 각자 `s.tg`(플레이어 공격이 맞히는 대상, `targets` 에 들어감)를 가진다. **체력 100은 임시 값**(`config-map.js SKELETON_WARRIOR.hp`, 소환된 것도 같은 값).

- **장송의 일격 그림**: 몸 그림에서는 지팡이 · 손을 빼고(`draw(..., armed=0)`) `render-necro.js drawNecroStaffSwing` 이 같은 그림을 부채꼴 방향으로 휘두른다. 각도 · 배율 · 몸 내딛음은 `necroStrikeInfo()` (시간 = `necroAtk.t`). 바닥 부채꼴이 쓸린 만큼 밝아지는 것도 같은 값을 씀. 판정은 `necro.js updateNecroStrike` (휘두르는 시간의 절반 지점).

## 배경음악 (`necrosound.js` · `config-sound.js NECRO_SOUND`)
- 1페이즈 `bgm.mp3` / 2페이즈 `bgm2.mp3`(임시곡, `tools/make_necro_bgm2.py` 로 생성). 곡 선택은 `necroPhase2()`.
- **헬 게이트 무릎 꿇기(`kneel`) ~ 마법진(`cast`) ~ 문 열림(`open`) 동안 모든 배경음악(네크로맨서 곡 + 맵 기본 곡)을 끈다** (`NECRO_SOUND.bgm.hgMute`). 스틱스 강 도착 후 2페이즈 곡이 서서히 켜진다.

## 다음 작업 후보 (아직 안 됨)
- 2페이즈의 진짜 종료 조건 · 클리어 보상 · 무적을 푸는 조건(스켈레톤 처치 등)은 **아직 정해지지 않음**.
- 스켈레톤 체력 100 은 임시 값, 보상(골드·경험치)은 0.

## 수정 이력 요약
- 헬 게이트에 무릎 꿇는 단계(`kneel`) 추가 — `NECROMANCER.hellgate.kneel`.
- 2페이즈 스킬 제한(속박 · 쇠약 · 부패만), 스켈레톤 검사 체력 100.
- 2페이즈 신규 스킬 해골검사(스켈레톤 검사 3마리 소환, 누적) — 스켈레톤 검사를 여러 마리 구조(`skeletons[]`)로 바꿈.
- 헬 게이트 컷인은 마법진 첫 칸이 켜질 때 시작.
- 스켈레톤 검사는 감지 거리 제한 없이 추격(`chaseRange` 삭제, `prepRange` 는 공격 그림 미리 준비용).
- 2페이즈 체력바 초상화 = `NECROMANCER.portrait2` (`portraits/boss/necromancer-unlock.png`, 임시 그림).

## 2026-12-23 — 2페이즈 무대 개편
- 네크로맨서 자리 = 스틱스 강 맵 전체의 정중앙(`SURFACE_AREA.h / 2`). 플레이어 도착 자리 = 왕좌 앞(`maps.js SURFACE_ARRIVE`).
- 스틱스 강의 포털 삭제 — 귀환(B) 또는 부활로만 나감.
- 왕좌 그림은 `render-necro-throne.js` 로 분리 · 새로 그림(움직이지 않는 부분은 캔버스에 구워 둠).
- 큰 마법진 확대(`THRONE_CIRCLES` rx 900 · ry 560 · small 115).
- 작은 마법진 5개에 스켈레톤 검사 시체가 모두 놓이면 큰 마법진의 선이 금빛으로 빛나고 `circle_light` 효과음(`tools/make_circle_sound.py`). 새 2페이즈가 시작되면 시체를 치움.
