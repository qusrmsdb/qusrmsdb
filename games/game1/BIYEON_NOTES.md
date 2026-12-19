
> 보스 **비연** 관련 작업(체력 · 공격 패턴 ①~⑥ · 폭풍의 눈 · 쿨타임 바 · 스킬명 · 그리기)을 할 때만 읽는 문서입니다.
> 검증: `tools/verify/7_eye_of_storm.js`. 기록은 작업 순서대로이며, **뒤쪽 기록이 앞쪽 기록의 설명을 바꾼 곳이 있음**(예: 폭풍의 눈 발동 방식은 맨 아래 항목이 최신).

### 2026-12 (비연 체력 · 플레이어 공격 · 사망 시 퇴장)
- **비연 체력:** `config.js` `BIYEON_AI.hp`(기본 30000) · `hitRadius`(맞는 몸 크기 90px) · `reward`(처치 골드/경험치) · `deathDelay`(쓰러진 뒤 퇴장까지 1.2초).

### 2026-12 (비연 공격 패턴 ① 베기)
- **베기:** 플레이어가 `slash.range`(250px) 안이면 발동 → 0.6초 붉은 부채꼴 예고(70% 지점에서 조준 고정) → 1타 → 0.2초 뒤 2타(각각 HP 1칸, 피격 후 0.15초 무적) → 후딜. 멀면 천천히 다가감. 판정 중심은 비연 '발 밑'(`b.y + footY`).
- `render-boss.js` 에 공격 자세 추가: `b.face`(좌우 반전) `b.z`(공중 높이) `b.rot` `b.crouch` `b.pose.{wing,wingH,claw}`.
- **미구현(추후):** 선회 킥(회피 반격). (진공 칼날·제비 반환은 바로 아래 「비연 공격 패턴 ②③」에서 추가됨. 비연 피격·플레이어 사망 규칙도 위 기록에서 추가됨)

### 2026-12 (비연 공격 패턴 ② 진공 칼날 · ③ 제비 반환)
- **② 진공 칼날(윈드 커터)** — `boss.js` `updateWind` · `biyeonShoot` · `updateShots`. 비연이 공중으로 떠올라(`hoverZ`) 날개를 쫙 펴 올렸다가 크게 내리치며 **초승달 모양의 거대한 바람 칼날**을 조준 방향으로 발사(반동으로 살짝 밀림). 바닥에 **붉은 직선 띠**(칼날 폭)로 0.95초 예고, 70% 지점에서 조준 고정. 칼날은 `biyeonShots` 에 담겨 비연이 다른 행동을 해도 계속 날아가며(`speed` 520px/s, `maxDist` 1100px) 끝이 가늘어지는 초승달 모양 그대로 판정(`biyeonShotHit`), **칼날 하나당 한 번만** 맞음(3칸). 플레이어가 `minRange`(120px)~`maxRange`(900px) 안일 때만 사용 → 너무 붙으면 베기가 우선.
- **③ 제비 반환(급강하 돌진)** — `boss.js` `updateSwoop` · `swoopPath` · `swoopOffset`. 플레이어 **대각선 위 공중**(`startDist`·`angle`, 위쪽 대각선 우선·방 밖이면 아래쪽)으로 날아올라 조준(예고: **붉은 대각선 띠 + 조준점 과녁**, `lockAt` 지점에서 고정되면 선이 굵고 밝아지고 과녁이 또렷해짐) → `dive`(0.28초) 동안 **번개처럼 대각선으로 내리꽂혀** 고정된 조준점을 지나 `overshoot` 만큼 더 달림. 이동이 매우 빨라서 **지난 프레임~지금 선분**으로 판정(`distToSeg`, 폭 `width`) — 한 번에 4칸. 조준이 고정된 뒤 옆으로 비키면 피할 수 있음. 지나간 길에 푸른 번개 궤적, 플레이어 자리를 스칠 때 베는 궤적이 남음. 쿨타임 9초.
- **패턴 선택** — `boss.js` `pickBiyeonPattern`: 대기 시간(`think`)이 끝나면 쿨타임이 찬 패턴 중 거리 조건에 맞는 것을 **가중치 추첨**(가까우면 베기 우선, 직전 패턴은 가중치 절반). 패턴마다 쿨타임이 따로(`slashCd` `windCd` `swoopCd`). 비연 머리 위 **쿨타임 바가 3줄**(베기 · 진공 칼날 · 제비 반환, `render-boss.js`)이며 차오르면 금색.
- **수치** — `config.js` `BIYEON_AI.wind` / `BIYEON_AI.swoop` (항목 설명은 그 위 주석). 플레이어 HP 가 40칸이라 피해는 칸 단위로 베기 1×2 · 칼날 3 · 급강하 4 로 잡음 — 난이도는 `damage` / `cooldown` 으로 조절.
- **그리기** — `render-bossfx.js`: 예고 `line`(직선 띠)·`dive`(대각선 띠+조준점) 추가, 이펙트 `ring`(바람 고리)·`streak`(돌진 번개 궤적)·날아가는 칼날(앞으로 볼록한 초승달 3겹 + 뒤로 끌리는 잔상·바람결). 예고는 스킬 이펙트 ON/OFF 와 무관하게 항상 표시. `render-boss.js` 는 쿨타임 바만 3줄로 변경(비연 본체 그림은 그대로 — 기존 `b.z` `b.rot` `b.pose.wing` 등 공격 자세 값 사용).
- **확인** — Playwright 로 두 패턴을 강제 실행: 가만히 서 있으면 피해(3칸·4칸), 칼날 폭 밖/조준 고정 뒤 옆으로 비키면 무피해, 40초 자동 진행에서 세 패턴이 모두 나옴, 콘솔 오류 0건.
- **알려진 점** — 제비 반환은 비연이 화면 위쪽 공중으로 올라가 방 맨 위쪽에서는 화면 밖에서 시작할 수 있음(예고 띠는 보임). 비연이 공중에 있어도 플레이어 공격 대상 위치는 땅(발 밑) 기준 그대로.

### 2026-12 (비연 다듬기 · 스킬 계수 업그레이드)
- **파란 이펙트 제거** — `render-boss.js` `BIYEON.aura`(몸 주변 파란 광채) · `BIYEON.wind`(몸을 감싸는 파란 바람 고리)를 `false` 로 꺼 둠. 되살리려면 `true`.
- **날갯짓 강화** — `render-boss.js` `FLAP_SPEED` 5→11(속도) · 새 `FLAP_POWER`=1.7(세기: 날개 회전 폭·펼침·몸 들썩임). 1.0 으로 두면 예전 세기.
- **스킬 계수 업그레이드** — `config.js` `SKILL.upgrades` · `STORM_BLADE.upgrades` 의 각 단계에 `coefficient` 를 쓰면 그 단계부터 계수가 바뀜(엔진은 원래 지원, 이번에 설정 줄에 명시하고 기본값과 같게 채움 → 밸런스는 그대로). 스킬 바 카드·스탯 창의 '다음 강화'에 계수가 달라지면 `계수 ×N` 이 같이 표시됨.
- **쿨타임 바** — 스킬명 글자 삭제, 비연 머리 바로 위에 바 3줄(위에서부터 베기·진공 칼날·제비 반환)만 표시.

### 2026-12 (플레이어 HP 바 · 보스 비연) — 그리기 전용
- **플레이어 HP 바** (`playerhp.js` 신설, `config.js` `PLAYER_HP.cells` = **기본 4칸**): 하단 정보창(이름 아래 `#hpBar`) + 캐릭터 머리 위(`drawPlayerHp`, `main.js` 가 `drawPlayer` 직후 호출)에 칸 단위 바. **지금은 표시만** 있고 피해 규칙은 없음 — 나중에 `hurtPlayer(칸)` / `healPlayer(칸)` 만 부르면 화면이 갱신됨. HP 는 저장 안 함. 스타일은 `style.css` `.hpbar`.
- **비연 그리기** (`render-boss.js` 신설 `drawBiyeon`, 크기 `BIYEON.size`=1.0 · 바닥 룬 마법진 · 깃털 5겹 날개 · 보스 이름표/장식 체력바 포함): 참고 그림(검푸른 제비 · 붉은 얼굴/두건 · 청록 눈 · 청동 어깨갑옷 · 단검 두 자루 · 푸른 바람)을 캔버스로 재현, 날갯짓·두건 펄럭임·바람 회전·떠다니는 깃털 애니메이션. **공격·피격·체력 규칙은 아직 없음**(`monsters/targets` 에 넣지 않아 맞힐 수 없음 → 나중에 전투를 붙일 때 추가).

### 2026-12 (비연 공격 패턴 ④ 투창 · ⑤ 상승 기류)
- **④ 투창(수리검 부채꼴)** — `boss.js` `updateThrow` · `throwAngles` · `biyeonThrowWave` · `updateStars`. 수리검 `count`(7)개를 `step`(15°) 간격 부채꼴로 던짐(가운데 수리검이 플레이어를 향함). 바닥에 **수리검 길마다 붉은 선**(`b.tele.k='volley'`)으로 0.85초 예고하고 그 **선 사이가 안전한 빈틈**. `waves`(2)번 연속으로 던지는데 두 번째는 **반 칸 어긋나게** 던져 첫 번째의 빈틈을 막음 → 1파 빈틈으로 피한 뒤 2파 전에 원래 길로 옮겨야 함. 조준은 예고 70% 지점에서 고정. 수리검은 `biyeonStars` 에 담겨 비연이 다른 행동을 해도 계속 날아가고, 맞으면(2칸) 사라짐. 발동 조건 `minRange`~`maxRange`, 재사용 `cooldown` 6초(머리 위 쿨타임 바 **4줄째**). 수치는 `config.js` `BIYEON_AI.throw`.
- **그리기** — `render-bossfx.js`: `drawBiyeonStorm`(회오리 구역 바닥 장판 + 깊이별 회오리 기둥 `bfxFunnel`, **바닥 그리기 구간**이라 플레이어·비연이 위에 그려짐 — `main.js` 가 `drawBiyeonTele` 바로 뒤에 호출) · 예고 `volley` · 수리검 `bfxStar`/`drawBiyeonStars`(`drawBiyeonFront` 안에서 호출). `render-boss.js` 쿨타임 바 3줄 → 4줄(투창 추가).

### 2026-12 (비연 공세 강화 · 투창 모양 변경)
- **공세 강화** — `config.js` `BIYEON_AI`: `think` 1.1→0.3, 쿨타임(베기 2.2 · 진공 칼날 3.5 · 제비 반환 5 · 투창 3)·후딜 단축, 시작 대기 단축. 새 `keepAway`(320)/`retreatSpeed`(320): 플레이어가 keepAway 안으로 붙으면 베기 쿨타임 중 뒤로 물러나고, 투창 중에도 물러나며 던짐(`boss.js` idle · `updateThrow`). 투창 `minRange` 160→110. (그로기 패턴을 넣을 땐 이 후퇴/공세를 그로기 상태에서 멈추게 하면 됨)
- **투창 모양** — 십자 표창 → 비연 발톱에 달린 **곡도**(휜 은빛 칼날·톱니 칼등·금빛 날밑·청록 보석)가 회전 없이 칼끝이 날아가는 방향을 향한 채 일직선으로 날아감(`render-bossfx.js` `bfxStar`, `render-boss.js` `dagger` 와 같은 모양). 판정 `throw.radius` 19→22.

### 2026-12 (비연 필살기 ⑥ 폭풍의 눈 · Eye of the Storm)
- **발동** — 비연 체력이 `BIYEON_AI.eye.triggerHp`(0.25) 미만이 되면 **딱 한 번**(`b.ultDone`) 발동. **상승 기류(50%)가 먼저 나온 뒤**에만 나옴(`b.phase2` 필요) → 한 번에 크게 깎아도 순서는 상승 기류 → 폭풍의 눈. 대기(idle) 중에 걸리므로 하던 패턴이 끝난 뒤 시작. (`boss.js` `updateBiyeon` idle · `biyeonStart('eye')`)
- **흐름** (`boss.js` `updateEye`, `b.st='eye'`, 상태 `b.eye {phase:'rise'|'pull'|'stun', s, pull}`):
  ① **rise**(1.6초): 비연이 방 한가운데 상공(`airZ` 300)으로 날아올라 날개를 퍼덕이며 회오리를 키움. 아직 끌림 없음.
  ② **pull**(14초): 플레이어를 중앙으로 끌어당김(`pullSpeed` 150px/s — 플레이어 이동속도 172~300 보다 약해서 버티며 움직일 수 있음, `pullRamp` 1.2초 동안 서서히 강해짐). **중앙 '눈'(`eyeRadius` 70px) 안은 끌림 없음**. 동시에 **방 테두리 무작위 지점에서 돌(1칸)·나무(2칸, 확률 `treeChance` 30%)가 플레이어 쪽으로 날아옴** — 바닥에 붉은 길로 `warn`(0.85초) 예고, `lockAt`(55%) 지점에서 조준 고정이라 고정된 뒤엔 비켜 서면 피함. 발사 간격은 1.0→0.5초로 빨라지고 진행률 `multiAt`(50%) 이후엔 2개씩.
  ③ **stun**(5.5초): 회오리가 사라지고 비연이 땅으로 떨어져 **그로기(탈진)** — 날개·고개를 늘어뜨리고 머리 위에 별, 발 밑에 남은 시간 바. 이때 **받는 피해 ×1.5**(`stunDmgMul`, `b.tg.vuln` → `combat.js damageMonster` 가 읽음). 예고 중이던 투사체는 취소, 이미 날던 것은 계속 날아감. 끝나면 `afterRest`(0.8초) 뒤 평소 패턴으로 복귀(체력이 더 낮아져도 필살기는 다시 안 나옴).
- **상승 기류와 함께** — 상승 기류(테두리 즉사 구역)가 이미 있으면 그 구역 안쪽 가장자리에서도 투사체가 시작하지만 즉사 구역 판정과는 별개(투사체는 맞으면 HP 칸만 깎임). 끌림이 플레이어를 중앙(안전 지대)으로 모으는 구조.
- **그리기** (`render-bossfx.js`): `drawBiyeonEyeFloor`(바닥 소용돌이 나선·빨려드는 먼지·중앙 눈 점선 원·비연 아래로 뻗는 거대한 회오리 기둥·투사체 예고 길+발사 지점 삼각 표식 — `main.js` 가 `drawBiyeonStorm` 바로 뒤에서 호출) · `drawBiyeonEyeFront`(날아가는 돌 `bfxRock`·뿌리째 뽑힌 나무 `bfxTree`, 그로기 별·'그로기' 글자·남은 시간 바 — `drawBiyeonFront` 끝에서 호출). 예고는 스킬 이펙트 ON/OFF 와 무관하게 항상 표시.
- **수치** — 전부 `config.js` `BIYEON_AI.eye`(주석에 항목별 설명). 난이도는 `pullSpeed`·`interval`·`warn`·`rock/tree.speed`·`damage`·`stunDmgMul`·`stun` 으로 조절.
- **검증** — `tools/verify/7_eye_of_storm.js`(Playwright, 18항목): 발동 순서 · 상승/끌림/중앙 눈 · 투사체 피해(돌1·나무2)·회피 · 그로기(피해 150%·착지·예고 취소) · 복귀 · 1회 한정 · 처치 시 정리 · 오류 0건. 실행법은 파일 맨 위 주석. 쿨타임 바(머리 위 4줄)에는 필살기를 넣지 않음(1회성).
- **참고/미구현** — 필살기 중에도 플레이어는 비연을 공격할 수 있음(끌려가면 비연 발 밑 가까이에 모임). 투사체 개수·속도는 한 화면 기준 설계(확대/축소 배율과 무관하게 월드 좌표 기준).

### 2026-12 (폭풍의 눈 발동 방식 변경 · 쿨타임 바 이동 · 비연 스킬명 표시)
- **발동 방식** — 체력 조건 삭제(`triggerHp`·`ultDone` 제거). `BIYEON_AI.eye.cooldown`(45초, **필살기가 끝난 시점부터** 셈)·`startCd`(15초, 전투 시작 후 첫 발동)로 **쿨타임마다** 발동하며 idle 에서 상승 기류 다음·다른 패턴보다 먼저 선택됨(`b.eyeCd`). 상승 기류(체력 50%)와는 무관. 위 「폭풍의 눈」 기록의 '체력 25% 미만 1회' 설명은 이 항목으로 대체됨.
- **쿨타임 바** — 머리 위 4줄 바 삭제. 이제 **비연 체력바 바로 밑에 체력바와 같은 가로 길이로 1줄**, 폭풍의 눈만 표시(파랑으로 차오르다 다 차면 금색). `render-boss.js` 이름표 블록 안. 다른 패턴의 내부 쿨타임(`slashCd` 등)은 로직 그대로, 화면에만 안 나옴.
- **스킬명 말풍선** — 비연이 패턴을 시작할 때 머리 위에 **파란 글자**(`#5aa9ff`)로 스킬명이 떠올랐다 사라짐(`boss.js` `biyeonSay` · `BIYEON_SKILL_NAME`: 베기 · 진공 칼날 · 제비 반환 · 투창 · 상승 기류 · 폭풍의 눈). 플레이어 스킬명(`callout`)과 같은 `floaters` 방식이며 스킬 이펙트 ON/OFF 와 무관하게 항상 표시. 기존에 플레이어 머리 위에 뜨던 비연 알림 글자('상승 기류 생성!' · '폭풍의 눈!')는 삭제(토스트는 유지).
- 검증 스크립트 `tools/verify/7_eye_of_storm.js` 를 이 방식에 맞게 수정(쿨타임이 남으면 미발동 · 체력 100%에서도 발동 · 파란 스킬명 확인 등 18항목 통과).

- **리젠** — 현장 보스전 동안 그 맵(`F.map`) 일반 몬스터는 리젠하지 않음(`respawnBlocked`, main.js 리젠 루프). 비연을 쓰러뜨리고 `endDelay`(1.6초) 뒤 하늘이 개면서 사라졌던 몬스터가 `NORMAL_RESPAWN + 0~respawnSpread` 초 시간차로 돌아옴.
- **종료** — 비연 처치(win) / 플레이어 쓰러짐(`deathDelay` 후, boss.js) / 보스전 중 귀환(shop.js `finishRecall`) → `beginFieldOut`: 보스 정리 · HP 가득 · 하늘 갬 · 몬스터 복귀. 쓰러지거나 귀환한 경우 포털은 이미 소모됐으므로 3구역 몬스터를 다시 `killsNeeded[2]`마리 잡아야 포털이 열림.
- **파일** — 신설 `field.js`(로직) · `render-field.js`(어둠·경계·번개·번쩍임), `index.html` 에 스크립트 2줄 추가. 상태는 저장하지 않음(새로고침하면 몬스터 원상복구).

### 2026-12 (현장 보스전: 전투 구역 = 초원의 숲 전체 · 비연 스킬 스케일 ×2)
요청: 비연이 출현할 때 전투 영역을 1번 맵(초원의 숲) 전역으로 넓히는 대신, 비연 스킬들의 스케일을 키워 달라.
  - **곱하는 것**: 길이·반경·폭·사거리 — 베기 `range/radius/lunge` · 진공 칼날 `minRange/maxRange/radius/thickness/maxDist/recoil` · 제비 반환 `startDist/overshoot/width` · 투창 `minRange/maxRange/radius/maxDist` · 상승 기류 `inset` · 폭풍의 눈 `eyeRadius`, 돌/나무 `r` — 그리고 그 길이를 같은 시간에 지나가게 하는 속도(칼날·수리검·돌·나무 `speed`, 비연 `approach/retreatSpeed/keepAway/flySpeed`). 비연 활동 범위 여유(`biyeonBounds` 150/70px)도 같이 커짐.
  - **안 곱하는 것**: 시간(예고·후딜·쿨타임) · 피해(HP 칸) · 각도 · 폭풍의 눈 `pullSpeed`(플레이어 이동속도와 맞서야 해서) · 비연 몸 크기/`hitRadius`/`footY`.
  - 이펙트에 하드코딩돼 있던 크기(바람 고리 반경, 칼날 잔상, 수리검 궤적, 조준 과녁, 할퀴기·돌진 궤적 굵기, 폭풍의 눈 기둥·바닥·구름 등)는 `biyeonScale` 을 곱해 따라가게 함(`boss.js` / `render-bossfx.js`).
- **맵이 넓어서 필요했던 보정**
  - 비연 등장 자리: 구역 62% 지점 고정 대신 **플레이어에서 맵 가운데 쪽으로 `spawnDist`(560px)** 떨어진 곳(`field.js startFieldBoss`).
  - 분위기용 약한 번개: 구역 바깥(맵 밖이라 안 보임) 대신 **지금 화면 안쪽**에 침(`field.js updateField`).

### 2026-12 — 비연방 자동사냥 잠금 · 플레이어 사망/부활 · 부러진 수리검 새 그림
- **사망/부활:** HP 가 0 이 되면(`playerhp.js hurtPlayer` → `startPlayerDeath`) 입력 차단(이동·기본공격·스킬·Z·귀환·상점) → 쓰러지는 모션(`render-player.js drawPlayerDead` — 직업 공통, 옆으로 눕고 흑백으로 바램 + 핏빛 파문 + 혼불) → 암전 → 암전이 가장 어두울 때 `respawnPlayer()`: 비연전 종료(`fieldAbort`) · **1번 맵(초원의 숲) 드워프 상점 앞**(귀환 도착 자리, `RETURN_HOME.offsetY`)으로 이동 · HP 가득 → 밝아지며 금빛 빛기둥으로 일어남. 시간·부활 맵은 `config.js` `PLAYER_DEATH`. 예전의 '쓰러지면 deathDelay 초 뒤 그 자리에서 보스전만 종료'(`boss.js`)는 이 연출로 대체(`BIYEON_AI.deathDelay` 는 더 이상 쓰이지 않음).
- **부러진 수리검 그림(`inventory.js` `MAT_ART.shuriken`):** 4갈래 표창 → 비연 발톱에 달린 곡도(`render-bossfx.js bfxStar` 와 같은 모양: 휜 칼날·톱니·금빛 날밑·청록 보석)가 **칼날 중간에서 부러져 칼끝 조각이 떨어져 있는** 모습. 인벤토리 SVG 와 바닥 아이템(`render-ground.js`)이 같은 경로를 쓴다. `matIconSVG` 에 `stroke-opacity`(`so`) 지원 추가.

### 2026-12 (비연의 종 — 초원의 숲 몬스터 처치 → 종 소환 → 울리면 비연 출현)
- **신설 `bell.js`**(로직) · **`render-bell.js`**(그리기) · `config.js` **`BIYEON_BELL`**(수치: `dropRate` 0.02 · `kingRate` 0.10 · `seconds`(0=무제한) · `edge` · `ringTime` 1.6 · `near` 80 · `rgba`). `index.html` 에 `bell.js`(field.js 뒤) · `render-bell.js`(render-field.js 뒤) 추가.
- **저장 안 함**(새로고침하면 종 사라짐). 보스전 중 귀환·사망 처리는 기존 `field.js` 규칙 그대로.
- **미확인:** 종소리의 실제 청감(이 환경에선 들어보지 못함 — 음높이·길이는 `bellStrike` 의 `base`·`parts` 로 조절).

### 2026-12 (비연 출현 시 브라우저 전체화면)
- `config.js BIYEON_FIELD.fullscreen`(기본 true) · `field.js fieldFullscreen()` — 현장 보스전이 시작되는 순간(`startFieldBoss` 끝, 종이든 3구역 포털이든 같음) 브라우저를 전체화면으로. 브라우저 규칙상 전체화면은 사용자가 방금 누른 키/클릭 직후(약 5초 안)에만 허용되는데, 종·포털은 Z 로 쓰고 종은 울림 1.6초 뒤라 이 안에 들어옴. 이미 전체화면이거나 미지원(아이폰 등)·거부되면 조용히 넘어감. ESC 로 해제 가능, 보스전이 끝나도 전체화면은 그대로 둠. 화면 크기는 기존 `resize` 이벤트가 맞춤.
- 검증: Playwright — 종 Z → 전체화면 · 포털 Z → 전체화면 · `fullscreen:false` 면 안 됨 · 오류 0건.

### 2026-12 (비연 소리 → sounds/biyeon/ · 보스전 배경음악)
- **신설 `biyeonsound.js`** + `config.js BIYEON_SOUND`(소리 이름 → 파일·음량·gap·pool·옛 소리 old). 종 출현/울림 · 포털 · 번개/등장 연출 · 공격 패턴 · 피격/즉사 · 처치(death/victory) 전부 `playBiyeon('이름')` 으로 교체. 파일이 없으면 `old`(기존 효과음)로 대체, 종소리는 코드 합성음.
- **배경음악:** `sounds/biyeon/bgm.wav`(임시 25.6초 루프). 현장 보스전 `fight`(또는 `bgm.from:'intro'`) 동안 서서히 켜지고, 비연 처치·종료 시 꺼짐. 그동안 기본 배경음악은 `bgmDuck` 으로 줄었다가 복구.
- 임시 소리 생성: `tools/make_biyeon_sounds.py`. 검증: `tools/verify/10_biyeon_sound.js`.

### 2026-12 (폭풍의 눈 허리케인 + 용오름 — render-biyeon-fx3.js)
- **그리기만 바뀜** — 판정 · 피해 · 끌어당김 · 즉사 반경 · 타이밍은 그대로. `BIYEON_FX.eye.hurricane.on:false` 면 예전 소용돌이/기둥(`bfxEyeGround` · `bfxEyeColumn`)으로 복귀.
- **구성** — `drawBiyeonEyeFloor`(render-biyeon-fx.js) 가 `fx3Active()` 면 ② 바닥 = `fx3EyeFloor`(나선 비구름 띠 · 빨려드는 바람 줄기 · 눈벽 고리 · 충격파 · 번개), ④ 기둥 = `fx3EyeColumn`(`fx3EyeSpout` + 즉사 점선 타원 `fx3CoreRing`). ③ 즉사 코어(`bfxEyeCore`)는 그대로 그리되 허리케인 모드에서 후광을 절반으로 줄임. fx2(룬 0.28배 · 줄기 0.35배 · 하늘 빛기둥 생략)는 겹침 방지.
- **기둥 만드는 법** — 반지름 `rAt(u)`(바닥 나팔 → 가는 목 → 꼭대기 퍼짐)을 따라 높이 조각(약 11px)을 쌓고, 조각마다 `fx3SpoutTex` 텍스처(원통 음영 + 비스듬한 바람결, 세로로 이어 붙는 256줄)를 `lighter` 로 그림. 샘플 위치를 높이에 비례해 잡아 조각 사이 이음매가 없고, 시간에 따라 위로 흘러 올라감. 화면 위로 벗어난 높이는 그리지 않음(`Hs`).
- **조절** — `speed`(전체 회전·흐름) · `bands`(비구름 띠) · `inflow`(바람 줄기) · `dust` · `spout`(기둥 굵기·밝기) · `rise`(상승 속도) · `updraft`(기류 입자) · `spray`(밑동 물보라) · `debris`(파편) · `eyewall`(눈벽 구름). 값 0 이면 해당 요소 생략.
- **시전 중 화면 배율** — `biyeonEyeZoom(on)`(biyeon.js): 눈 시작 → `BIYEON_FX.eye.zoom.during`(50%), 그로기 시작·눈 종료·비연/플레이어 사망·`biyeonReset` → `after`(100%). `zoom.on:false` 면 사용 안 함.
- **바닥 나선 크기** — `BIYEON_FX.eye.hurricane.size`(기본 2): 나선 비구름 띠·바람 줄기·충격파 반지름 배율(1 = 원래). 기둥·판정과 무관.
- **상승 기류 용오름** — `BIYEON_FX.updraft.spout`(on/height/rise/glow): 테두리 회오리 기둥을 `fx3UpSpout`(render-biyeon-fx3.js, `fx3SpoutTex` 텍스처 재사용)으로 그림. `on:false` 면 `bfxTornado`(예전 모양). 기둥 높이가 커서 `drawBiyeonStorm` 의 `vis` 에 `fx3UpHeight(1)` 만큼 여유를 줌. 판정과 무관.
