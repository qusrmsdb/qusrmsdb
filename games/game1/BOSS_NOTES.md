# 비연(비밀 던전 보스) 작업 노트 — 초원의 사냥

> 보스 **비연** 관련 작업(체력 · 공격 패턴 ①~⑥ · 폭풍의 눈 · 쿨타임 바 · 스킬명 · 그리기)을 할 때만 읽는 문서입니다.
> 핵심 파일: `boss.js`(규칙) · `render-bossfx.js`(예고·이펙트) · `render-boss.js`(본체·이름표·쿨타임 바) · `config.js` `BIYEON_AI`(수치, 주석에 항목별 설명) · `dungeon.js`(입장·퇴장) · `playerhp.js`(플레이어 HP).
> 검증: `tools/verify/7_eye_of_storm.js`. 기록은 작업 순서대로이며, **뒤쪽 기록이 앞쪽 기록의 설명을 바꾼 곳이 있음**(예: 폭풍의 눈 발동 방식은 맨 아래 항목이 최신).

### 2026-12 (비연 체력 · 플레이어 공격 · 사망 시 퇴장)
- **비연 체력:** `config.js` `BIYEON_AI.hp`(기본 30000) · `hitRadius`(맞는 몸 크기 90px) · `reward`(처치 골드/경험치) · `deathDelay`(쓰러진 뒤 퇴장까지 1.2초).
- **공격 대상화:** `boss.js` `biyeonInit` 이 `b.tg`(대상 객체: `boss:true, dg:true, hp, r, t`)를 만들고 `dungeon.js` 가 `targets` 에 넣음 → 기본공격·Rising Slash·Storm Blade·자동사냥이 그대로 통함(`combat.js damageMonster` 공통 처리). 위치는 매 프레임 비연 발 밑(`b.y + footY`)에 맞춤. 보스는 구역 처치 보너스(`KILL_ATK`)에 세지 않음. 퇴장 때 `m.dg` 라서 자동 제거.
- **비연 사망:** `b.tg.dead` → 모든 공격 중지, 1.2초 페이드아웃, 던전 클리어 처리(`dungeonKill`). 머리 위 장식 바가 남은 체력을 표시.
- **플레이어 사망:** `playerHp.cur<=0` 이 `deathDelay` 초 이어지면 `leaveDungeon('쓰러졌어요…')` → 들어오기 전 자리로 돌아가고 HP 가득. 비밀 던전 포털은 입장 때 소모되므로 다시 들어가려면 처치 수를 다시 채워야 함.

### 2026-12 (비연 공격 패턴 ① 베기)
- **신설 `boss.js`**(로직) · **`render-bossfx.js`**(예고·궤적) · `config.js` **`BIYEON_AI`**(수치). `index.html` 에 `boss.js`(maps.js 뒤)·`render-bossfx.js`(render-boss.js 뒤) 추가. `dungeon.js` 가 입장 때 `biyeonInit`, 입·퇴장 때 HP 가득 회복(HP 회복 규칙이 아직 없어서), `main.js` 가 `updateBiyeon(dt)`(이동 직후·영역 보정 전)·`drawBiyeonTele`·`drawBiyeonFront` 호출.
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
- **달빛 설원(3구역) 비밀 던전 개편** (`config.js` `SECRET_BOSS`, `dungeon.js` `enterDungeon`): 이 구역 던전은 일반 몬스터·구역왕이 **전부 없고**, 보스 **비연** 한 마리만 그려짐(`dungeon.boss`). 제한 시간 없음(`timeLimit:0`). 다른 구역 던전은 그대로. 하단 위치 글자는 `비밀 던전 · 3구역 · 보스 비연`.
- **비연 그리기** (`render-boss.js` 신설 `drawBiyeon`, 크기 `BIYEON.size`=1.0 · 바닥 룬 마법진 · 깃털 5겹 날개 · 보스 이름표/장식 체력바 포함): 참고 그림(검푸른 제비 · 붉은 얼굴/두건 · 청록 눈 · 청동 어깨갑옷 · 단검 두 자루 · 푸른 바람)을 캔버스로 재현, 날갯짓·두건 펄럭임·바람 회전·떠다니는 깃털 애니메이션. **공격·피격·체력 규칙은 아직 없음**(`monsters/targets` 에 넣지 않아 맞힐 수 없음 → 나중에 전투를 붙일 때 추가).
- 로드 순서: `playerhp.js` 는 `hud.js` 다음, `render-boss.js` 는 `render-dungeon.js` 다음.

### 2026-12 (비연 공격 패턴 ④ 투창 · ⑤ 상승 기류)
- **④ 투창(수리검 부채꼴)** — `boss.js` `updateThrow` · `throwAngles` · `biyeonThrowWave` · `updateStars`. 수리검 `count`(7)개를 `step`(15°) 간격 부채꼴로 던짐(가운데 수리검이 플레이어를 향함). 바닥에 **수리검 길마다 붉은 선**(`b.tele.k='volley'`)으로 0.85초 예고하고 그 **선 사이가 안전한 빈틈**. `waves`(2)번 연속으로 던지는데 두 번째는 **반 칸 어긋나게** 던져 첫 번째의 빈틈을 막음 → 1파 빈틈으로 피한 뒤 2파 전에 원래 길로 옮겨야 함. 조준은 예고 70% 지점에서 고정. 수리검은 `biyeonStars` 에 담겨 비연이 다른 행동을 해도 계속 날아가고, 맞으면(2칸) 사라짐. 발동 조건 `minRange`~`maxRange`, 재사용 `cooldown` 6초(머리 위 쿨타임 바 **4줄째**). 수치는 `config.js` `BIYEON_AI.throw`.
- **⑤ 상승 기류(Updraft)** — `boss.js` `updateUpdraft`(시전 동작) · `updateBiyeonStorm`(회오리 진행·즉사 판정) · `inStormZone`. 비연 체력이 `BIYEON_AI.updraft.triggerHp`(0.5) **미만이 되면 딱 한 번**(`b.phase2`), 다른 패턴·대기 시간보다 먼저 발동. 회오리 상태 `b.up = {phase, t, inset}`: `warn`(1.8초, 방 테두리 `inset`(130px) 띠를 붉게 예고 — 아직 안전) → `grow`(2.6초, 회오리가 테두리에서 안쪽으로 밀려옴) → `on`(영구 유지). **회오리 구역(테두리에서 `inset` px 안쪽까지)에 닿으면 즉사**(`hurtPlayer(max)`, 피격 무적 무시) → 기존 사망 처리(1.2초 뒤 던전 밖). 한 번 생기면 비연이 쓰러질 때까지 사라지지 않아 이동 반경이 영구히 좁아짐(던전 방 안 안전 구역 = 방 − 양쪽 130px). 비연이 쓰러지면 회오리·수리검도 함께 제거. 수치는 `config.js` `BIYEON_AI.updraft`(`inset` 을 키우면 더 좁아짐. 비연 활동 범위가 테두리에서 150px 안쪽이라 150 이하 권장).
- **그리기** — `render-bossfx.js`: `drawBiyeonStorm`(회오리 구역 바닥 장판 + 깊이별 회오리 기둥 `bfxFunnel`, **바닥 그리기 구간**이라 플레이어·비연이 위에 그려짐 — `main.js` 가 `drawBiyeonTele` 바로 뒤에 호출) · 예고 `volley` · 수리검 `bfxStar`/`drawBiyeonStars`(`drawBiyeonFront` 안에서 호출). `render-boss.js` 쿨타임 바 3줄 → 4줄(투창 추가).
- **미구현/참고** — 회오리 구역은 플레이어 이동 반경만 제한(비연·수리검·칼날은 영향 없음). `tools/verify/*.js` 는 이 패턴을 다루지 않음(이번 확인은 Playwright 로 던전에 들어가 투창·상승 기류를 강제 실행: 가만히 서면 피해 · 빈틈/원래 길 이동 시 무피해 · 60%에선 미발동 · 49%에서 발동 · 예고 중 안전 · 밀려올 때·완성 후 접촉 즉사 · 다른 패턴 중에도 유지 · 비연 처치 시 제거).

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
- **정리** — 비연이 쓰러지면(`b.tg.dead`)·던전을 나가면(`biyeonReset`) 회오리·투사체(`biyeonDebris`)·피해 배율이 같이 사라짐.
- **검증** — `tools/verify/7_eye_of_storm.js`(Playwright, 18항목): 발동 순서 · 상승/끌림/중앙 눈 · 투사체 피해(돌1·나무2)·회피 · 그로기(피해 150%·착지·예고 취소) · 복귀 · 1회 한정 · 처치 시 정리 · 오류 0건. 실행법은 파일 맨 위 주석. 쿨타임 바(머리 위 4줄)에는 필살기를 넣지 않음(1회성).
- **참고/미구현** — 필살기 중에도 플레이어는 비연을 공격할 수 있음(끌려가면 비연 발 밑 가까이에 모임). 투사체 개수·속도는 한 화면 기준 설계(확대/축소 배율과 무관하게 월드 좌표 기준).

### 2026-12 (폭풍의 눈 발동 방식 변경 · 쿨타임 바 이동 · 비연 스킬명 표시)
- **발동 방식** — 체력 조건 삭제(`triggerHp`·`ultDone` 제거). `BIYEON_AI.eye.cooldown`(45초, **필살기가 끝난 시점부터** 셈)·`startCd`(15초, 전투 시작 후 첫 발동)로 **쿨타임마다** 발동하며 idle 에서 상승 기류 다음·다른 패턴보다 먼저 선택됨(`b.eyeCd`). 상승 기류(체력 50%)와는 무관. 위 「폭풍의 눈」 기록의 '체력 25% 미만 1회' 설명은 이 항목으로 대체됨.
- **쿨타임 바** — 머리 위 4줄 바 삭제. 이제 **비연 체력바 바로 밑에 체력바와 같은 가로 길이로 1줄**, 폭풍의 눈만 표시(파랑으로 차오르다 다 차면 금색). `render-boss.js` 이름표 블록 안. 다른 패턴의 내부 쿨타임(`slashCd` 등)은 로직 그대로, 화면에만 안 나옴.
- **스킬명 말풍선** — 비연이 패턴을 시작할 때 머리 위에 **파란 글자**(`#5aa9ff`)로 스킬명이 떠올랐다 사라짐(`boss.js` `biyeonSay` · `BIYEON_SKILL_NAME`: 베기 · 진공 칼날 · 제비 반환 · 투창 · 상승 기류 · 폭풍의 눈). 플레이어 스킬명(`callout`)과 같은 `floaters` 방식이며 스킬 이펙트 ON/OFF 와 무관하게 항상 표시. 기존에 플레이어 머리 위에 뜨던 비연 알림 글자('상승 기류 생성!' · '폭풍의 눈!')는 삭제(토스트는 유지).
- 검증 스크립트 `tools/verify/7_eye_of_storm.js` 를 이 방식에 맞게 수정(쿨타임이 남으면 미발동 · 체력 100%에서도 발동 · 파란 스킬명 확인 등 18항목 통과).

### 2026-12 (비연 현장 출현 — 3구역 비밀 던전 포털 → 초원의 숲)
요청: 3구역 비밀 던전 '입장하기'에 상호작용하면 1번 맵(초원의 숲)에서 비연이 출현. 등장할 때 맵이 어두워지고 번개가 치며 초원의 숲 몬스터 전체 제거, 비연 처치가 끝날 때까지 리젠 없음.
- **스위치** — `config.js` `SECRET_BOSS.inField`(기본 true). false 면 예전처럼 던전 방으로 이동. 연출 수치는 `BIYEON_FIELD`(어둠 농도·번개 시각·종료 여유·리젠 퍼짐·약한 번개 on/off).
- **흐름** — `dungeon.js enterDungeon` 이 3구역(`SECRET_BOSS.zone`)이면 `startFieldBoss`(field.js) 로 분기 → 하늘이 어두워짐(1.4초) → 번개 ①(1.0초, 경고) → 번개 ②(2.0초, **초원의 숲 몬스터 전체 제거** — 구역왕·이미 죽어 있던 몬스터 포함, 보상·처치 수 없음) → 번개 ③(3.0초, 비연 등장) → 3.8초에 전투 시작(그 전엔 공격 안 하고 때릴 수도 없음). 어둠은 전투 내내 유지.
- **리젠** — 현장 보스전 동안 그 맵(`F.map`) 일반 몬스터는 리젠하지 않음(`respawnBlocked`, main.js 리젠 루프). 비연을 쓰러뜨리고 `endDelay`(1.6초) 뒤 하늘이 개면서 사라졌던 몬스터가 `NORMAL_RESPAWN + 0~respawnSpread` 초 시간차로 돌아옴.
- **전투 구역** — 비연 패턴(폭풍의 눈·상승 기류·수리검·돌/나무)은 던전 방 크기에 맞춰져 있어서, `DG_ROOM` 과 같은 크기의 사각형(`dungeon.field.rect`)을 **포털 자리 중심으로 맵 안에 놓고** 그 안에 가둠. `boss.js`/`render-bossfx.js` 는 `DG_ROOM` 대신 `bossRoom()` 을, `dungeon.on && dungeon.boss` 대신 `biyeonCur()` 를 읽음(던전 안이면 예전과 동일). 구역 테두리는 점선으로 표시.
- **종료** — 비연 처치(win) / 플레이어 쓰러짐(`deathDelay` 후, boss.js) / 보스전 중 귀환(shop.js `finishRecall`) → `beginFieldOut`: 보스 정리 · HP 가득 · 하늘 갬 · 몬스터 복귀. 쓰러지거나 귀환한 경우 포털은 이미 소모됐으므로 3구역 몬스터를 다시 `killsNeeded[2]`마리 잡아야 포털이 열림.
- **진행 중 제한** — 다른 포털(비밀 던전·맵 이동)은 못 탐(`fieldBusy`). 자동사냥 대상 선택은 현장 보스전의 비연도 포함(`main.js`).
- **파일** — 신설 `field.js`(로직) · `render-field.js`(어둠·경계·번개·번쩍임), `index.html` 에 스크립트 2줄 추가. 상태는 저장하지 않음(새로고침하면 몬스터 원상복구).

### 2026-12 (현장 보스전: 전투 구역 = 초원의 숲 전체 · 비연 스킬 스케일 ×2)
요청: 비연이 출현할 때 전투 영역을 1번 맵(초원의 숲) 전역으로 넓히는 대신, 비연 스킬들의 스케일을 키워 달라.
- **전투 구역** — `config.js` `BIYEON_FIELD.fullMap`(기본 true): `F.rect` 가 던전 방 크기(990×750) 사각형 대신 **맵 전체**(가장자리 `mapMargin` 40px 안쪽, 3730×1520)가 됨. 몬스터 전체 제거·리젠 차단은 원래 맵 단위라 그대로 맞물림. `false` 면 예전 동작(`skillScale` 도 1 로 둘 것).
- **스킬 크기 배율** — `BIYEON_FIELD.skillScale`(기본 **2**). `boss.js` `biyeonApplyScale(s)` 가 `BIYEON_SCALE_PATHS` 목록의 `BIYEON_AI` 값을 '지금 배율 → s' 로 곱해 바꿈(`biyeonScale` 이 지금 배율). `biyeonInit` 이 현장 보스전이면 `skillScale`, 던전 방이면 1 을 적용하고, `field.js beginFieldOut` 이 끝날 때 1 로 되돌림(config 숫자를 직접 고친 값은 그대로 보존 — 상대 배율 방식).
  - **곱하는 것**: 길이·반경·폭·사거리 — 베기 `range/radius/lunge` · 진공 칼날 `minRange/maxRange/radius/thickness/maxDist/recoil` · 제비 반환 `startDist/overshoot/width` · 투창 `minRange/maxRange/radius/maxDist` · 상승 기류 `inset` · 폭풍의 눈 `eyeRadius`, 돌/나무 `r` — 그리고 그 길이를 같은 시간에 지나가게 하는 속도(칼날·수리검·돌·나무 `speed`, 비연 `approach/retreatSpeed/keepAway/flySpeed`). 비연 활동 범위 여유(`biyeonBounds` 150/70px)도 같이 커짐.
  - **안 곱하는 것**: 시간(예고·후딜·쿨타임) · 피해(HP 칸) · 각도 · 폭풍의 눈 `pullSpeed`(플레이어 이동속도와 맞서야 해서) · 비연 몸 크기/`hitRadius`/`footY`.
  - 이펙트에 하드코딩돼 있던 크기(바람 고리 반경, 칼날 잔상, 수리검 궤적, 조준 과녁, 할퀴기·돌진 궤적 굵기, 폭풍의 눈 기둥·바닥·구름 등)는 `biyeonScale` 을 곱해 따라가게 함(`boss.js` / `render-bossfx.js`).
- **맵이 넓어서 필요했던 보정**
  - 폭풍의 눈 돌·나무: 맵 테두리에서 쏘면 너무 멀어 닿기 전에 사라지므로(`dist > 2400`), 현장 보스전(`fullMap`)에서는 **플레이어 주위 `BIYEON_FIELD.debrisDist`(640~1000px) 거리의 무작위 지점**에서 날아옴(`boss.js biyeonDebrisSpawn`). 던전 방/`fullMap:false` 는 예전처럼 테두리.
  - 비연 등장 자리: 구역 62% 지점 고정 대신 **플레이어에서 맵 가운데 쪽으로 `spawnDist`(560px)** 떨어진 곳(`field.js startFieldBoss`).
  - 분위기용 약한 번개: 구역 바깥(맵 밖이라 안 보임) 대신 **지금 화면 안쪽**에 침(`field.js updateField`).
- **밸런스 메모** — 예고 시간은 그대로인데 범위만 커지므로 근거리 패턴은 피하기 어려워짐(특히 진공 칼날 가까이서: 띠 폭 ≈470px). 너무 어려우면 `skillScale` 을 1.5 정도로 낮추거나 `BIYEON_AI` 의 `windup`/`warn` 을 조금 늘릴 것. 상승 기류 띠(260px)는 맵 전체에 비해 얇아서 '이동 반경을 좁히는' 효과는 던전 방일 때보다 약함(상점이 있는 맵 윗부분은 띠에 걸림).
- **확인** — Playwright: 구역 = 맵 전체 · 배율 적용값(베기 500/칼날 260/눈 140/돌 48/기류 260) · 시간·피해·끌림 불변 · 베기 400px·진공 칼날 1500px·투창 800px 거리에서 실제 피격 · 제비 반환 폭 180 · 상승 기류 띠 판정 · 폭풍의 눈 중심=맵 가운데, 투사체가 플레이어 주위에서 발사 · 처치/중단 후 배율 1 로 원복 · 보스전 2연속에서 배율 중복 곱 없음 · `fullMap:false, skillScale:1` 이면 예전 동작(990×750, 62% 등장, 테두리 발사) · `SECRET_BOSS.inField:false`(던전 방) 배율 1 · 50% 축소 화면 · 콘솔 오류 0건.
- ⚠ `tools/verify/7_eye_of_storm.js` 는 던전 방 기준 좌표(`DG_ROOM`)를 쓰므로, 지금 기본 설정(`SECRET_BOSS.inField=true`)에서는 그대로는 맞지 않음(이번 작업 전에도 그랬음).

### 2026-12 — 비연방 자동사냥 잠금 · 플레이어 사망/부활 · 부러진 수리검 새 그림
- **자동사냥 잠금:** `hud.js` `autoLocked()` = 비연 현장 보스전(`fieldBusy()`, 등장 연출 포함) 또는 비밀 던전 비연방(`dungeon.on && dungeon.boss`). 방에 들어가는 순간(`field.js startFieldBoss` · `dungeon.js enterDungeon`) 자동사냥을 강제로 끄고, 방 안에서는 `setAuto(true)`/`toggleAuto()`(버튼·Space)가 막힌다(끄기·수동 조작은 그대로). 버튼 글자는 `자동사냥 잠금`(`#autoBtn.locked`). 보스전이 끝나거나 사망·귀환으로 나오면 자동 해제(자동사냥은 꺼진 채로 남음).
- **사망/부활:** HP 가 0 이 되면(`playerhp.js hurtPlayer` → `startPlayerDeath`) 입력 차단(이동·기본공격·스킬·Z·귀환·상점) → 쓰러지는 모션(`render-player.js drawPlayerDead` — 직업 공통, 옆으로 눕고 흑백으로 바램 + 핏빛 파문 + 혼불) → 암전 → 암전이 가장 어두울 때 `respawnPlayer()`: 비연전 종료(`fieldAbort`) · **1번 맵(초원의 숲) 드워프 상점 앞**(귀환 도착 자리, `RETURN_HOME.offsetY`)으로 이동 · HP 가득 → 밝아지며 금빛 빛기둥으로 일어남. 시간·부활 맵은 `config.js` `PLAYER_DEATH`. 예전의 '쓰러지면 deathDelay 초 뒤 그 자리에서 보스전만 종료'(`boss.js`)는 이 연출로 대체(`BIYEON_AI.deathDelay` 는 더 이상 쓰이지 않음).
- **부러진 수리검 그림(`inventory.js` `MAT_ART.shuriken`):** 4갈래 표창 → 비연 발톱에 달린 곡도(`render-bossfx.js bfxStar` 와 같은 모양: 휜 칼날·톱니·금빛 날밑·청록 보석)가 **칼날 중간에서 부러져 칼끝 조각이 떨어져 있는** 모습. 인벤토리 SVG 와 바닥 아이템(`render-ground.js`)이 같은 경로를 쓴다. `matIconSVG` 에 `stroke-opacity`(`so`) 지원 추가.

### 2026-12 (비연의 종 — 초원의 숲 몬스터 처치 → 종 소환 → 울리면 비연 출현)
요청: 초원의 숲 몬스터를 처치하면 숲의 랜덤한 위치에 낮은 확률로 상호작용 가능한 종이 소환되고, 종소리(상호작용)를 울리면 비연이 출현. 종은 3구역 비밀 던전 포털과 같은 역할.
- **신설 `bell.js`**(로직) · **`render-bell.js`**(그리기) · `config.js` **`BIYEON_BELL`**(수치: `dropRate` 0.02 · `kingRate` 0.10 · `seconds`(0=무제한) · `edge` · `ringTime` 1.6 · `near` 80 · `rgba`). `index.html` 에 `bell.js`(field.js 뒤) · `render-bell.js`(render-field.js 뒤) 추가.
- **소환:** `combat.js` 처치 때 `bellKill(m)` 호출 → 비연이 출현하는 맵(`SECRET_BOSS.zone` 이 속한 맵 = 초원의 숲)의 일반 몬스터·구역왕이 대상(던전 몬스터·비연은 제외, 다른 맵 몬스터도 제외). 던전 안·비연 보스전 중·이미 종이 있을 땐 굴리지 않음. 종 자리는 그 맵 1~3구역 중 하나 안쪽 무작위(가장자리 `edge`px 제외, 3구역 포털과 같은 방식). 나타날 때 토스트 `N구역에 낡은 종이 나타났어요!`.
- **울리기:** `input.js interact()` 에서 `dungeonInteract` 보다 먼저 `bellInteract()`(Z, 터치는 `bellTapAt`). 종이 크게 흔들리고 파동 고리가 퍼지며 종소리 3번(`bellStrike` — 배음 7개를 겹친 WebAudio 합성, 합성이 안 되는 기기는 `levelup` 효과음) → `ringTime` 뒤 `bellSummon()`: 종 자리를 `dungeon.portals[SECRET_BOSS.zone]` 에 포털처럼 넘기고 `enterDungeon()` 호출 → 3구역 포털을 탔을 때와 **완전히 같은 흐름**(`SECRET_BOSS.inField` 면 `field.js startFieldBoss`, 아니면 던전 방). 원래 열려 있던 3구역 포털이 있었다면 그대로 되돌려 둠. 울린 종은 사라짐. 울리는 도중 쓰러지면 중단(종 유지).
- **기존 3구역 포털은 그대로**(처치 수 `killsNeeded[2]` 로 여는 것) — 종은 그것과 별개로 나오는 또 하나의 입구. 종만 쓰고 싶으면 `SECRET_DUNGEON.killsNeeded[2]` 를 아주 크게. 종을 끄려면 `BIYEON_BELL.enabled:false`.
- **저장 안 함**(새로고침하면 종 사라짐). 보스전 중 귀환·사망 처리는 기존 `field.js` 규칙 그대로.
- **검증:** `tools/verify/9_bell.js`(Playwright, 19항목): 확률(0·1·2%) · 구역왕 · 다른 맵/던전 몬스터/보스 제외 · 자리 범위(300회) · 하나만 · 실제 처치 연결 · 먼 곳 Z 무반응 · 울림 → 비연 현장 보스전 시작 · 종 소멸 · 기존 포털 보존 · 보스전 중 미소환 · 스위치 · 터치 · 오류 0건. 실행법은 파일 맨 위 주석.
- **미확인:** 종소리의 실제 청감(이 환경에선 들어보지 못함 — 음높이·길이는 `bellStrike` 의 `base`·`parts` 로 조절).

### 2026-12 (비연 출현 시 브라우저 전체화면)
- `config.js BIYEON_FIELD.fullscreen`(기본 true) · `field.js fieldFullscreen()` — 현장 보스전이 시작되는 순간(`startFieldBoss` 끝, 종이든 3구역 포털이든 같음) 브라우저를 전체화면으로. 브라우저 규칙상 전체화면은 사용자가 방금 누른 키/클릭 직후(약 5초 안)에만 허용되는데, 종·포털은 Z 로 쓰고 종은 울림 1.6초 뒤라 이 안에 들어옴. 이미 전체화면이거나 미지원(아이폰 등)·거부되면 조용히 넘어감. ESC 로 해제 가능, 보스전이 끝나도 전체화면은 그대로 둠. 화면 크기는 기존 `resize` 이벤트가 맞춤.
- 검증: Playwright — 종 Z → 전체화면 · 포털 Z → 전체화면 · `fullscreen:false` 면 안 됨 · 오류 0건.

