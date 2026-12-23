### 2026-12-23 — 네크로맨서 웃음소리 변경
- 더 낮고 기괴하게 (tools/make_necro_laugh.py). 원본은 sounds/necromancer/laugh_original.mp3

### 2026-12-23 — 해골검사 첫 소환 렉 수정
- 땅에서 솟는 그림 조각을 스틱스 강 로딩창에서 미리 렌더링 (styxpreload.js)

### 2026-12-23 — 해골검사 이름 변경 · 왕좌/소리 수정
- 스킬명 백골부대 → 해골검사, 재사용 대기 14초 → 9초
- 2페이즈 빨간 테두리 삭제, 왕좌에 플레이어가 가려지지 않게 그리기 순서 변경
- 붉은 구슬 획득 효과음 추가(orb.mp3), 백골의 심판 웃음은 플레이어가 쓰러진 뒤 재생

### 2026-12-23 — 시체 마법진 빛 · 헬 게이트 붉은 눈빛
- **2페이즈**: 스켈레톤 검사 시체가 작은 마법진에 걸치면 그 마법진에서 노란 빛기둥(`render-necro.js drawThroneCircleLights`).
- **헬 게이트 컷인**: 그림의 붉은 눈에서 화면 전체로 붉은 빛이 번짐(`render-necro-cutin.js NECRO_EYE_GLOW`).

### 2026-12-23 — 다크레인저 보폭 · 스틱스 강 부활 · 상승 기류 배율
- **다크레인저**: 보폭 620 → 900, 접지 비율 .24 → .34, 속도 175 → 240.
- **부활**: 스틱스 강에서 쓰러지면 고블린 동굴 드워프 상점 앞에서 부활(`playerhp.js respawnPlayer`).
- **상승 기류**: 붉은 예고가 사라지는 순간 화면 배율을 바로 100% 로(`biyeon.js updateBiyeonStorm`).

### 2026-12-23 — 옆에서 평타 · 왕좌 마법진 · 테스트 포털 삭제 · 데스나이트 발소리
- **자동사냥(근접)**: 대상의 왼쪽/오른쪽 옆자리까지 걸어간 뒤에 평타(`combat.js SIDE_ATTACK`). Z 직접 공격 · 원거리 직업은 그대로.
- **왕좌 마법진**: 작은 마법진 5개 + 그것들을 꼭짓점으로 하는 큰 마법진(`render-necro.js THRONE_CIRCLES`).
- **스틱스 강**: 고블린 동굴의 테스트 포털 삭제(`SURFACE.testPortal: false`) → 헬 게이트로만 입장. 강에서 저장한 캐릭터는 고블린 동굴에서 시작. 내려가는 포털은 유지.
- **데스나이트 발소리**: `dksound.js` · `sounds/deathknight/` (설정 `config-sound.js DEATH_KNIGHT_SOUND`, 생성 `tools/make_dk_steps.py`).

### 2026-12-23 — 기사 평타 · 보스 드랍 레벨 제한 · 해골 · 왕좌 위치 · 스켈레톤 시체
- **기사**: `KNIGHT_H` 118 → 100. 검 판정에 빠져 있던 `PLAYER_DRAW_SIZE` 를 반영. 평타는 고정 대상 1마리만 맞힘(`combat.js attackNearest`).
- **보스 드랍 레벨 제한**: `minLevel` — 비연의 종 30 · 해골 100 · 진주 200 (`config-biyeon.js` · `config-necro.js` · `config-map.js`).
- **해골**: 네크로맨서 얼굴 그림을 사용(`necroArt.head` · `render-skull.js`).
- **2페이즈**: 왕좌를 스틱스 강 맵 중앙(가로 w/2 · 세로 baseH/2)에 고정. `followDist` 삭제.
- **스켈레톤 시체**: 쓰러진 자리에 계속 남음(`skeletonCorpses`, 새로고침하면 사라짐).

### 2026-12-22 — 장송의 일격: 네크로맨서가 지팡이를 직접 휘두름
- **연출**(`render-necro.js necroStrikeInfo · drawNecroStaffSwing`): 예고(windup) 동안 지팡이를 들어 올려 부채꼴 시작 쪽으로 젖히고(지팡이가 1.45배로 커지며 영혼 구슬이 밝아짐 · 몸은 살짝 뒤로) → 휘두르는 동안 부채꼴을 가로질러 쓸어 넘김(몸이 휘두르는 쪽으로 내딛음 · 보랏빛 궤적) → 후딜에 천천히 원래 자세로 돌아옴. 지팡이 · 손은 몸 그림과 같은 그림을 게임 화면에서 돌려 그리므로 서 있을 때와 모양이 같다(`render-necro-art.js` 가 `hand` 를 내보내고, `draw` 의 `armed === 0` 이면 지팡이 · 손을 몸에서 뺌).
- **바닥 부채꼴**(`render-necro-fx.js`): 지팡이가 쓸고 지나간 자리만 차례로 밝아지고 날 끝선이 따라감(예전엔 한꺼번에 번쩍).
- **판정 시점**: 휘두르는 시간의 절반 지점(지팡이가 부채꼴 한가운데를 지날 때)으로 변경. `NECROMANCER.strike.swing` .22 → .3초.
- 저사양(`lowSpec`)에서는 궤적 · 구슬 빛을 생략하고 지팡이만 휘두름.

### 2026-12-22 — 백골부대 솟기 느리게 + 2페이즈 왕좌 확대
- **스켈레톤 솟는 모션 2배 느리게**: `NECROMANCER.legion.rise` 2.1 → 4.2초 (연출 4단계의 비율은 그대로 늘어남).
- **왕좌를 크고 화려하게**(`render-necro.js necroThrone`): 등받이가 첨탑형(꼭대기 왕관 해골 · 금 테두리 · 붉은 보석 · 갈비뼈 아치)으로 커지고, 양옆에 뼈 날개 · 후광 고리, 3단 제단 + 해골, 영혼 불꽃 화로 2개, 눈이 붉게 빛나는 해골 팔걸이, 바닥의 돌아가는 마법진, 떠도는 영혼이 추가됨. 좌석 위치(네크로맨서 몸)는 그대로. 저사양(`lowSpec`)에서는 빛 번짐 · 영혼을 생략.
- 왕좌가 커진 만큼 스틱스 강 기슭에서 떨어지는 거리를 130 → 230px 로 늘림(`necro.js necroFollowToStyx`).

### 2026-12-22 — 헬 게이트 침묵 + 네크로맨서 2페이즈 배경음악
- **헬 게이트 침묵**: 네크로맨서가 무릎 꿇고 떠는 순간(`kneel`)부터 마법진(`cast`) · 문 열림(`open`)이 끝날 때까지 **배경음악이 전부 꺼진다**(네크로맨서 곡 + 그 맵의 기본 곡). 효과음(`hg_*`)은 그대로 나온다. 스틱스 강에 도착하면 다시 켜진다. 설정: `config-sound.js NECRO_SOUND.bgm.hgMute` (`on` 끄고 켜기 · `fade` 꺼지는 시간 초, 기본 .35).
- **2페이즈 배경음악(임시곡)**: 스틱스 강(왕좌)에서는 새 곡 `sounds/necromancer/bgm2.mp3`(104bpm · D단조 · 약 37초 루프 — 달리는 저음 · 팀파니 · 성가대 패드 · 종 · 후반 유령 리드)이 나온다. 1페이즈 곡(`bgm.mp3`)은 헬 게이트에서 꺼진 뒤 2페이즈에서 돌아오지 않는다. 설정: `NECRO_SOUND.bgm2` (`file` `vol` `fade`). 곡 생성기: `tools/make_necro_bgm2.py`.
- **코드**: `necrosound.js` 의 배경음악을 곡 2개(`nsTracks` p1 · p2) 구조로 바꿈 — 외부에서는 `nsBgmRunning()` · `nsBgmDuck()` 사용(`biyeonsound.js` 가 기본 곡 음량 계산에 씀). 곡 선택은 `necroPhase2()` 기준.

### 2026-12-22 — 스틱스 강에 스켈레톤 검사 배치
- **새 파일**: `render-Skeleton.js`(그림 — 전역은 `SkeletonArt` 하나) · `skeletonwarrior.js`(배치·그리기). 설정은 `config-map.js SKELETON_WARRIOR`(`enabled` `height` `offsetX/Y` `sway` `shadow` `flip`).
- **배치**: 지상 맵 가로 중앙에서 왼쪽 150px · 세로 중앙에서 아래 470px(데스나이트 · 다크레인저 왼쪽 기슭). 플레이어 쪽을 바라보며(원본은 왼쪽을 봄 → 오른쪽일 땐 뒤집음) 숨 쉬듯 흔들린다. 지금은 장식용(공격 · 피해 없음).
- **그림**: 때 낀 상아색 뼈 · 갈라진 두개골(뿔 모양 돌기 · 눈구멍의 차가운 빛) · 녹슨 곡도(고리 날밑) · 가죽 끈과 리벳 · 엉덩이의 너덜한 검은 천 · 위쪽 조명 + 차가운 림 라이트. 처음 한 번만 큰 캔버스에 구워 매 프레임 한 장만 찍는다.
- **미리 준비**: `styxpreload.js` 작업 목록에 스켈레톤 그림 굽기를 추가 — 도착할 때 끊기지 않음.
- **연결**: `index.html`(`surface.js` 앞에 로드) · `main.js`(`updateSkeletonWarrior` 호출 + y 정렬 그리기 목록에 추가).

### 2026-12-21 — 백골부대 스켈레톤이 땅에서 올라오는 모션
- 소환된 스켈레톤이 단순히 떠오르던 것을 4단계 연출로 교체(총 2.1초, `NECROMANCER.legion.rise`): ①땅에 금이 가며 빛기둥 · 문양 ②뼈 손 3개가 땅을 뚫고 나와 움켜쥠 ③몸이 덜덜 떨며 앞으로 숙인 채 올라와 흙덩이 · 영혼 불꽃이 튀고 몸이 펴짐 ④마지막 충격파 · 번쩍. `skeletonwarrior.js`(그리기 · 파티클) · 뼈 손은 `render-necro-fx.js drawNecroHand` 재사용.

### 2026-12-21 — 네크로맨서 2페이즈 신규 스킬 '백골부대'
- 2페이즈(스틱스 강 왕좌)에서만 쓰는 스킬. 지팡이를 치켜들면 왕좌 앞바닥 3곳에 문양이 나타나고(예고 1.3초), 스켈레톤 검사 **3마리**가 땅에서 솟아 플레이어에게 다가간다. **다시 시전해도 기존 스켈레톤 검사는 사라지지 않고 계속 늘어난다.**
- 수치: `config-necro.js NECROMANCER.legion` (count · cast · rise · dist · spread · max(상한, 0=무제한) · firstCd · cooldown), 가중치 `pattern.weights.legion`.
- 스켈레톤 검사를 여러 마리 구조로 변경(`skeletonwarrior.js skeletons[]`, `skeletonNew`): 마리마다 체력 100(임시) · 위치 · 공격이 따로. 소환된 것은 스틱스 강을 떠나면 사라지고 서로 겹치지 않게 밀려남. `main.js` 는 마리마다 그림, `render-necro-fx.js` 에 바닥 예고, `render-necro.js` 에 지팡이 자세.

### 2026-12-21 — 네크로맨서 2페이즈(왕좌) 스킬 제한 · 스켈레톤 검사 체력 100
- **2페이즈 = 헬 게이트로 스틱스 강에 도착한 뒤.** 왕좌의 네크로맨서는 **속박 · 쇠약 · 부패만** 쓴다(장송의 일격 · 헬 게이트 제외). `necro.js necroPhase2()`. 다음 AI용 설명: `NECROMANCER_NOTES.md`(새 파일).
- 스켈레톤 검사: 체력 **100(임시)** — 플레이어 공격 · 스킬 · 자동사냥으로 깎이는 대상이 됨(머리 위 체력바). 쓰러지면 사라지고 스틱스 강에 다시 들어오면 부활. `config-map.js SKELETON_WARRIOR.hp` · `skeletonwarrior.js skeletonTarget/skeletonHit` · `combat.js damageMonster` 의 `m.skw` 분기.

### 2026-12-21 — 헬 게이트: 시전 전 무릎 꿇고 떠는 연출
- 네크로맨서가 맵 한가운데에 도착하면 바로 마법진을 펼치지 않고, **무릎을 꿇고 몸을 덜덜 떨며** 힘을 모은 뒤(기본 1.7초) 마법진이 나타난다. 떨림 · 화면 흔들림 · 불꽃이 점점 거세진다. 마법진이 켜지는 동안에도 꿇은 자세 유지(`stay`).
- 수정 파일: `necro.js`(kneel 단계 — hellGateKneel · hellGateKneelTick · hgKneelAmt), `render-necro.js`(자세 · 떨림), `render-necro-hellgate.js`(kneel 중 마법진 숨김), `config-necro.js`(`NECROMANCER.hellgate.kneel`: on · sec · down · pose · tremble · stay · sparkHz). `kneel.on:false` 면 예전처럼 바로 시전.

### 2026-12-21 — 버그 수정: 헬 게이트 마법진을 시전하는 동안의 심한 렉
- **원인 ①** (`render-necro-hellgate.js`): 바닥 마법진(고리 · 룬 글자 수백 개 · 별 · 반지름 수천 px 의 그라데이션)과 전체 화면 붉은 테두리를 매 프레임 처음부터 다시 그렸다. 시전 중에는 화면이 50%로 축소돼 칠할 면적이 4배라 특히 심했다.
- **수정 ①**: 바닥 마법진을 보이는 크기(최대 2048px)에 맞춘 캐시 캔버스에 초당 20번(저사양 12번)만 그려 두고, 매 프레임은 그 그림 한 장만 찍는다(켜지는 변 · 숨 쉬는 밝기는 그 빈도로 갱신). 큰 그을음 그라데이션은 작은 그림 한 장을 늘려 쓰고, 문의 빛무리는 작은 캔버스에 그려 늘리며, 붉은 테두리는 화면 해상도로 한 번만 만들어 1:1 로 찍는다. 헤드리스 캔버스 측정으로 프레임당 그리기 시간이 약 절반(≈ 35~45ms → ≈ 17~24ms)으로 줄었다. 설정 `NECROMANCER.hellgate.floorCache` (`on:false` 면 예전 방식).
- **원인 ②** (`necro.js hellGateStart`): 직전 작업에서 시전 시작과 함께 시작한 스틱스 강 미리 준비(WebGL 그림 · 달리기 16장 굽기 · 강 바닥)가 시전 중 0.3초마다 수백 ms 씩 화면을 멈추게 했다.
- **수정 ②**: 기본값을 바꿔 시전 중에는 준비하지 않고, 로딩 화면이 뜬 뒤에만 준비한다(`STYX_PRELOAD.duringCast: false` — 로딩 화면이 그 시간을 가려 줌, 최대 대기 `maxWait` 15초).

### 2026-12-21 — 헬 게이트 끝: 전용 로딩 화면 추가
- 문이 열려 이동할 시간이 되면 화면 전체를 덮는 로딩 화면(`styxpreload.js styxLoad` · 진행 막대 · '스틱스 강으로 이동 중…')이 뜬다. 준비(데스나이트 · 다크레인저 · 강 바닥)가 끝나고 최소 `loadMin`(1.6초)이 지나야 이동하며, 도착한 뒤에도 `settle`(0.8초) 이상 — 다크레인저 달리기 그림이 다 구워지고 화면 배율이 안정될 때까지(최대 `settleMax` 3초) — 머물다가 걷힌다. 첫 그림이 그려지는 동안 끊김이 보이지 않는다.
- 지상 테스트 포털로 갈 때도 같은 화면. 기다리는 도중 플레이어가 쓰러지면 화면은 바로 걷힌다. 설정: `config-map.js STYX_PRELOAD` 의 `screen`(false 면 화면 없이 기다리기만) · `loadMin` · `settle` · `settleMax`.

### 2026-12-21 — 네크로맨서전 자동사냥 잠금 (비연 보스전과 같은 규칙)
- 네크로맨서가 소환되면 자동사냥이 강제로 꺼지고(`necro.js necroSummon`), 네크로맨서가 나와 있는 동안은 켤 수 없다(`hud.js autoLocked` 가 `nightOn()` 도 확인 · 버튼은 '자동사냥 잠금'). 스틱스 강까지 따라가도 유지되고, 처치 · 사망 · 소멸하면 풀린다. Z 기본공격과 직접 스킬 사용은 그대로.

### 2026-12-21 — 스틱스 강 도착 렉 방지(미리 준비) + 네크로맨서가 헬 게이트를 따라 스틱스 강으로 이동
- **원인**: 데스나이트(대기 · 걷기 · 내리치기 WebGL 그림) · 다크레인저(서 있는 그림 · 달리기 16장) · 스틱스 강 바닥(큰 캔버스)이 전부 '처음 화면에 보일 때' 만들어져서, 도착하는 순간 한꺼번에 만들다 화면이 멈칫했다. 다크레인저 달리기 그림은 도착한 뒤에도 한 장씩 굽느라 한동안 서 있었다.
- **미리 준비**(`styxpreload.js` 새 파일 · 설정 `config-map.js STYX_PRELOAD`): 헬 게이트가 발동하는 순간(`necro.js hellGateStart`) 시전 시간(약 14초) 동안 `gap`(0.3초)마다 한 가지씩 — 강 바닥 → 데스나이트 대기 · 걷기 · 내리치기 → 다크레인저 서 있기 → 달리기 16장 — 만들어 둔다(총 21가지). 만든 그림은 `deathknight.js` · `darkranger.js` · `surface.js` 의 변수에 그대로 들어가므로 도착 후에는 새로 만들지 않는다.
- **이동 미루기**: 문이 열려 이동할 시간(`hold` 이후)이 됐는데 준비가 안 끝났으면 `updateHellGate` 가 이동을 미루고(`styxReadyToGo`) 서두르기 모드(`rushGap` 0.03초)로 마저 준비한 뒤 이동한다. 느린 기기에서 멈추지 않도록 `maxWait`(10초)까지만 기다린다. 지상 테스트 포털(`maps.js travelMap`)도 같은 규칙(`styxGoWhenReady`).
- **다크레인저 달리기 그림**(`darkranger.js`): 굽는 해상도를 '지금 부드럽게 변하는 zoom' 이 아니라 목표 배율(`zoomTarget`)로 계산(`darkRangerBakeQ`) — 헬 게이트 뒤 배율이 50% → 100% 로 돌아오는 동안 다시 굽지 않는다. 배율이 바뀌는 중이거나 해당 배율의 프레임이 모자라면 달리지 않고 서 있는다.
- **네크로맨서 동행**(`necro.js necroFollowToStyx` · 설정 `NECROMANCER.hellgate.follow` · `followDist`): 이동하면 `necromancer.map` 을 지상 맵(`mapNow()`)으로 바꿔서 `necro-night.js` 가 소멸시키지 않는다. 플레이어 앞쪽 `followDist`(380px)에 다시 등장 연출(`rise`)로 일어나며, 그동안은 공격하지 않는다. 스킬 · 밤 · 배경음악 · 자동 조준이 스틱스 강에서도 그대로 동작한다. `follow: false` 면 예전처럼 소멸.
- **소멸 · 재소환**: 처치 · 플레이어 사망 · 귀환 등으로 사라질 때 `necromancer.map` 을 원래 맵(`NECRO_HOME_MAP`)으로 되돌려, 고블린 동굴 몬스터 복구와 다음 소환이 정상 동작한다.
- **주의**: 네크로맨서가 스틱스 강에 살아 있는 동안은 보스전 규칙대로 '고블린 동굴로 내려가기' 포털이 봉인된다(처치하면 풀림).

### 2026-12-19 — 헬 게이트 마법진 장식 대폭 추가 (비주얼만, 수치 · 판정 · 타이밍은 그대로)
- `render-necro-hellgate.js drawHellGateFloor` 에 층을 더함. 별(오망성)의 모양 · 10개 변이 시계 방향으로 켜지는 방식 · 고정(돌지 않음)은 그대로이고, 모든 장식은 같은 방향(12시부터 시계 방향)으로 켜진다.
- **바깥**: 끊어진 큰 고리(10토막, 꼭짓점 방향에서 끊김) · 가는 고리 4겹 · 눈금 고리(180개, 10번째마다 길게) · 룬 고리 2겹(바깥 80개 작은 글자 / 안쪽 60개 큰 글자) — 룬 글자는 10종(십자 · 삼각 · X · 사다리 · 화살 · 번개 · 마름모 · 뿔 · 삼지창 · 갈고리).
- **가시(스포크)**: 안쪽 꼭짓점 5곳에서 바깥 고리까지 뻗는 선 + 마름모 구슬 2개. 그 꼭짓점의 변이 켜지기 시작하면 밝아진다.
- **꼭짓점 보석**: 바깥 꼭짓점 5곳에 이중 원 + 룬 + 붉은 빛무리, 안쪽 꼭짓점 5곳에 작은 마디(켜지면 하얀 점).
- **안쪽**: 안쪽 오각형에 접한 고리 · 작은 룬 고리(30개) · 점 고리(60개) · 아래를 향한 작은 별.
- **차오름 표시**: 굵은 고리와 안쪽 고리가 12시부터 시계 방향으로 밝게 차오르고, 시전 중에는 선두에 불빛이 돈다. 문이 열리면(`open`) 글자 · 고리 색이 뜨거운 흰금색으로 변한다. 밝기는 숨 쉬듯 일렁이지만 회전은 없다.
- 저사양(`lowSpec`): 룬 번짐 층 생략 · 바깥 룬/눈금 개수 절반. 마법진 전체가 더 커져(바깥 고리 반지름 R×1.35) 화면 밖 판정(culling)과 아래 글자 위치도 함께 조정.

### 2026-12-19 — 네크로맨서: 새 스킬 「헬 게이트」 추가 (체력 90% 미만 → 스틱스 강으로 이동)
- **발동**(`necro.js hellGateStart · updateHellGate`): 네크로맨서 체력이 `NECROMANCER.hellgate.trigger`(90%) **미만**이 되면 등장 한 번에 한 번 발동. 다른 스킬(일격 · 속박 · 저주)과 동시에 진행되고, 네크로맨서를 처치하거나 소멸시키면 마법진도 사라진다. 다시 소환하면 또 쓸 수 있다.
- **마법진**(`render-necro-hellgate.js` 새 파일): 발동한 순간 플레이어 자리에 거대한 마법진(반지름 380px)이 나타난다. 12시 방향부터 **시계 방향으로 칸(12개)이 하나씩 켜지고**(0.75초 간격 · 룬 고리도 같은 방향으로 함께 켜짐), 켜진 칸에서 빛줄기가 솟고 중앙의 문이 커진다. 전부 켜지면 중앙 빛기둥 → 하얀 번쩍임.
- **이동**(`necro.js hellGateTransport`): 전부 켜진 뒤 `hold`(1.1초) 뒤 `maps.js travelSurface` 로 **지상 맵 「스틱스 강」** 으로 이동. 맵을 떠나면 `necro-night.js` 가 네크로맨서를 소멸시켜 고블린 동굴 몬스터가 원래대로 돌아온다. 스틱스 강의 '고블린 동굴로 내려가기' 포털로 돌아올 수 있다.
- **설정**(`config-necro.js NECROMANCER.hellgate`): `enabled` · `trigger` · `radius` · `tilt` · `segments` · `appear` · `segSec` · `hold` · `escape`(false = 어디 있든 끌려감 / true = 이동 순간 마법진 밖이면 피함).
- **시전 전 이동 · 크기 2배**: 체력 90% 미만이 되면 네크로맨서가 하던 행동을 멈추고 먼저 **맵 한가운데로 이동**(`hellGateMove` · `moveSpeed` 900px/초, 최대 `moveMax` 3.5초)한 뒤, 그 자리(네크로맨서 발 밑)에 마법진이 생긴다. 마법진 반지름은 380 → **760px**(약 2배). 화면 배율은 이동을 시작하는 순간부터 50%.
- **마법진 모양 변경 — 고정된 별(오망성)**: 원형 칸 12개 → **5각 별**로 바꿈(`render-necro-hellgate.js drawHellGateFloor`). 별과 룬 고리는 **돌지 않고 고정**, 중앙 문만 숨 쉬듯 커졌다 작아진다. 별 테두리 **10개 변**이 12시 방향 꼭짓점부터 시계 방향으로 하나씩 차오르며(변마다 `segSec` .85초, 선두에 빛), 꼭짓점 삼각형이 채워지고 꼭짓점마다 빛줄기가 솟는다. `hellgate.segments` 는 10(변 수)으로 고정. 반지름(별 꼭짓점까지) 760px.
- **화면 배율**(`necro.js hellGateZoom`): 비연의 폭풍의 눈과 같은 방식 — 발동하면 화면 배율 **50%** → 끝나면(이동 · 벗어남 · 처치 · 소멸) **100%** 로 복귀. `config-necro.js NECROMANCER.hellgate.zoom = { on, during, after }` (`on:false` 면 배율을 건드리지 않음).
- **소리**: 쓰지 않던 `ult_charge · ult_beat · ult_boom · ult_move` mp3 를 재사용 (`config-sound.js hg_charge · hg_seg · hg_boom · hg_move`).
- 연결: `main.js`(drawHellGateFloor · drawHellGateScreen) · `index.html` 스크립트 1줄. 검증: `tools/verify/12_necro_hellgate.js`.

### 2026-12-19 — Storm Blade 자동 발동이 실제로 나오도록 확률 상향
- 자동 발동 코드(`skills.js tryProcSkills`)는 이미 있었지만 `STORM_BLADE.procChance` 가 0.0066(0.66%)이라 사실상 안 나왔음 → **0.25(25%)** 로. 자동공격 ON · Lv.100(습득) 이상에서 공격할 때마다 쿨타임 없이 확률만 적용. 수치는 `config.js STORM_BLADE.procChance` 에서 조절.

### 2026-12-19 — 자동공격 ON: 스킬 쿨타임 없이 발동 확률만 적용
- `skills.js tryProcSkills`: Rising Slash 자동 발동에서 `skillCd <= 0` 조건 삭제 → 공격할 때마다 `SKILL.procChance` 확률만으로 발동(Storm Blade 는 원래 쿨타임 없음). `castSkill(f, manual)` 은 수동 사용(Q)일 때만 쿨다운을 시작하므로, 자동 발동이 수동 쿨타임을 건드리지 않음.
- 쿨타임은 이제 두 스킬 모두 자동공격 OFF 의 수동 사용(Q · W)에만 적용. 스킬 바 상세 카드에 '(수동 사용)' 표시, `config.js` · README 설명 수정.

### 2026-12-19 — 지상 맵 「붉은 달의 폐허」 → 「스틱스 강」 (이름 변경 + 맵 다시 그림)
- 이름: `config-map.js SURFACE.name` 을 '스틱스 강' 으로. 포털 안내 · 하단 위치 글자 · 도착 알림이 모두 새 이름을 씀. 파일 머리 주석 · README · index.html 설명도 같이 바꿈.
- 그림(`surface.js` 다시 작성): 위쪽에 안개 낀 검은 강(흐름 결 · 영혼 빛 · 건너편 절벽과 죽은 나무), 굽이치는 기슭(물거품 · 자갈 · 갈대), 나루터 부두 + 나룻배(깜빡이는 뱃등불), 청록빛 묘비 · 부서진 기둥 · 죽은 나무 · 뼈. 붉은 구덩이/균열 · 붉은 달빛은 삭제.
- 분위기: 붉은 톤 → 차가운 청록. 매 프레임 물결 · 강 안개 · 떠오르는 영혼 불빛. 지상 포털 색 · 도착 글자 색도 청록으로.
- 이동: 강 안으로는 못 들어감(`surface.js styxShoreY` · `main.js` 영역 보정). 나루터 부두 위로는 걸어갈 수 있음. 데스나이트 · 다크레인저 · 도착 포털 위치는 그대로.

### 2026-12-19 — 네크로맨서: 새 스킬 「쇠약」 · 「부패」 추가 (저주 · 지속 시간 없음)
- **쇠약**(`necro.js necroStartHex · updateNecroHex`): 저주를 걸어 플레이어 **공격력을 50% 감소**(`NECROMANCER.weak.mul` = .5). `stats.js` 의 `atkPower()` 가 `curseMul()`(= `necroWeakMul()`)을 곱해서 기본공격 · 스킬 · 스탯 창 · 하단 정보창 공격력이 모두 줄어든다(스탯 창에 '× 쇠약 저주 0.5' 표시). 지속 시간 없음.
- **부패**(`necro.js updateNecroRot`): 걸리면 `rot.interval`(3초)마다 HP `rot.damage`(1칸) 지속 피해. 남은 HP 가 1칸이면 더 이상 줄지 않아 죽지는 않는다. 지속 시간 없음.
- **풀리는 때**: 두 저주 모두 지속 시간이 없어서 시간으로는 안 풀린다 — 네크로맨서 처치 · 소멸 · 맵 이탈 · 플레이어 사망 때 `necroClear()` 로만 해제(새로고침도 마찬가지). 이미 걸려 있는 저주는 다시 안 쓴다.
- **쓰는 규칙**: 일격이 닿는 거리가 아니면 속박 · 쇠약 · 부패 중 쓸 수 있는 것을 `NECROMANCER.pattern.weights`(속박 3 · 쇠약 2 · 부패 2)로 추첨. 시전 1.1초(지팡이를 치켜들고 발 밑 고리 → 끝나기 직전 저주 구슬이 날아가 걸림). 처음 쓰기까지 쇠약 7초 · 부패 12초(`firstCd`).
- **표시**: 걸린 동안 플레이어 몸에 보라 고리·내려오는 기운(쇠약) / 연두 안개·거품(부패, 피해 순간 번쩍임), 상단 보스 체력바 아래에 상태 아이콘(쇠 · 부) — `render-necro-fx.js drawNecroCurseAura · drawNecroCurseIcons`.
- **소리**: 새 mp3 없이 기존 파일 재사용 — `config-sound.js` 의 `hex_cast` · `hex_weak` · `hex_rot` · `rot_tick`.
- 검증: `tools/verify/11_necro_patterns.js` 에 쇠약(공격력 절반 · 안 풀림) · 부패(HP 1칸에서 멈춤) · 처치 시 해제 항목 추가.

### 2026-12-19 — 네크로맨서: 새 스킬 「장송의 일격」 · 「속박」 추가
- **장송의 일격**(`necro.js necroStartStrike · updateNecroStrike`): 플레이어가 `NECROMANCER.strike.range`(200px) 안으로 다가오면 지팡이를 치켜들었다가(0.8초, 바닥 보라색 부채꼴 예고 — 0.55초까지 조준 → 방향 고정) 내려찍는 근접 공격. 부채꼴(`reach` 250px · `arc` 약 97°) 안이면 HP 1칸 피해, 고정 뒤 옆으로 빠지면 피함. 지팡이 휘두르는 자세는 `render-necro.js necroSwing`, 바닥 예고·번쩍임은 `render-necro-fx.js drawNecroSkillFloor`.
- **속박**(`necro.js necroStartBind · updateNecroBind`): 플레이어 발밑에 사슬 문양(`bind.omen` 0.6초 예고, 0.3초까지 따라오다 고정) → 사슬이 솟아 범위 안이면 **즉시 묶음**(이동 불가 · 공격/스킬/귀환 가능 · `main.js rooted`). **방향키를 12번 연타**(터치는 조이스틱을 다른 방향으로 12번 옮김)하면 풀리고, 5초 안에 못 풀면 사슬이 조여 HP 1칸 피해 후 풀림. 풀린 뒤 1.6초는 면역. 사슬 · 연타 진행 바 그리기는 `render-necro-fx.js necroChains · drawNecroBindFront`.
- **쓰는 규칙**: 쉬는 시간이 끝나면 range 안이면 일격 → 아니면 속박(520px 안, 재사용 9초 · 처음 3.5초 뒤). 수치는 전부 `config-necro.js NECROMANCER.strike · bind`.
- **소리**: 새 mp3 없이 기존 파일 재사용 — `config-sound.js` 에 `strike_wind/hit` (reap_*) · `bind_cast/snap/hold/break` (grip_* · soul_kill).
- 검증: `tools/verify/11_necro_patterns.js` 를 새 스킬 기준으로 다시 작성(발동 범위 · 회피 · 피해 · 즉시 속박 · 이동 불가 · 연타 해제 · 시간 초과 · 처치 시 해제).

### 2026-12-19 — 네크로맨서: 상시 무적 · 모든 스킬(손아귀 · 영혼 흡수) 삭제
- **상시 무적 삭제**: `config-necro.js NECROMANCER.invincible` · `necro.js`(`m.invincible` · `necroInvDefault`) · `combat.js`('무적' 글자 분기) · `render-necro.js`(발 밑 무적 고리 `necroInvFx` · 이름표 '무적' 글자) · `render-bosshud.js`(상단 체력바 '무적' 글자 · `inv`)를 제거. 이제 네크로맨서는 일반 몬스터처럼 체력이 줄고 처치할 수 있다(처치하면 골드·경험치 → 소멸 → 고블린 동굴 몬스터 부활, 기존 `necroKilled` · `necroVanish` 그대로).
- **스킬 전부 삭제**: 망령의 손아귀(속박 장판)와 영혼 흡수(망자 · 체력 회복) — `necro.js`(`necroPick` · `necroStart` · `necroGrip` · `necroSouls` · `necroSoulHit` · `necroAbsorb` · `player.rootT` · `rootImmune`), `config-necro.js`(`pattern` · `grip` · `soul`), `combat.js`(망자 피격 분기), `main.js`(이동 차단 · 망자 우선 자동사냥 · 장판/망자/영혼 그리기), `render-necro.js`(시전 자세 · 시전 고리 · 흡수 빛), `render-necro-fx.js`(장판 · 손 · 망자 · 영혼 그리기), `config-sound.js`(`grip_*` · `soul_*` 효과음 항목). 남은 동작은 등장(rise) → 플레이어와 거리를 유지하며 떠다니기뿐.
- **그대로 둔 것**: 해골 → 소환(몬스터 전부 무덤) · 밤 분위기 · 맵 가장자리/포털 손의 즉사(`necro-night.js` — 스킬이 아니라 맵 규칙) · 빛나는 눈 · 배경음악 · `drawNecroHand`(밤 손이 씀). `sounds/necromancer/` 의 안 쓰는 mp3(grip_* · soul_* 등)는 파일만 남겨 둠.
- 검증: `tools/verify/11_necro_patterns.js` 를 새로 작성(무적 · 스킬 삭제 확인 · 피해/처치 · 오류 없음).

### 2026-12-19 — 네크로맨서: 수확 · 영혼 대폭발 삭제, 왼눈(초록)에 안대
- **수확(reap) 삭제**: `necro.js`(패턴 · 판정 · `phase 'wind'/'strike'`), `config-necro.js NECROMANCER.reap`, `render-necro.js`(`drawNecroReapFloor` 부채꼴 예고 · `drawNecroReapSlash` 지팡이 궤적), `main.js` 호출, 효과음 `reap_wind` · `reap_slash` · `hurt`(수확에 맞음) 항목 제거. `pattern.weights` 는 `{ grip: 3, soul: 2 }` 만 남음 — 이제 패턴은 망령의 손아귀 · 영혼 흡수 두 가지.
- **영혼 대폭발(ult) 삭제**: 맵 중앙 이동 · 영혼 모으기 · 안전구역 · 대폭발(즉사) · 재사용 대기/쿨타임 바 · 타격으로 대기시간 깎기(`necroHitCut`; `combat.js` 의 '무적  ⚡대폭발 -N초' 글자는 '무적'만 나옴)를 모두 제거. `render-necro-ult.js` 파일 삭제(`index.html` 의 `<script>` 도 삭제), `config-necro.js NECROMANCER.ult`, 효과음 `ult_*`, `necro-night.js` 의 `necroBlast` 정리.
- **그로기도 함께 삭제**: 그로기(무릎 꿇고 탈진 → 무적 해제)는 영혼 대폭발 뒤에만 생기던 상태라 같이 지웠고, `necromancer.vuln` 설정 · 그로기 별 이펙트도 제거. ⚠ 그래서 `NECROMANCER.invincible: true`(기본) 인 동안은 네크로맨서에게 피해를 줄 방법이 없음 — 처치 가능하게 하려면 `invincible: false`.
- 지팡이를 들어 올려 영혼 구체를 받치던 '팔 들기'(`raise`) 그림 코드 삭제 (`render-necro-art.js draw()` 의 `raise` 인자 · `necroRaise`).
- **안대**: `render-necro-art.js eyePatch()` — 왼쪽(초록) 눈 위에 가죽 안대(꿰맨 자국 · 고정 징) + 이마를 가로질러 두건으로 이어지는 끈. 초록 눈 불꽃(`draw()` 의 눈 불꽃 · `eyes()`)과 밤 어둠 위 초록 눈빛(`render-necro-fx.js drawNecroEyes`)은 지움. 오른쪽 빨간 눈은 그대로.
- 남은 패턴(손아귀 · 영혼 흡수)의 판정·수치·타이밍은 그대로.

### 2026-12-19 — 네크로맨서: 낫 → 지팡이, 심장(붉은 소용돌이) 제거 (모양만)
- `render-necro-art.js`: 낫(`scythe`)을 지팡이(`staff`)로 교체. 자루 선(윗끝 (137,209) → 아랫끝 (360,935))은 그대로라 쥔 손 · 사슬 · 휘두르기 기준점이 그대로 맞고, 머리 부분만 새로 그림(영혼 구슬을 뼈 발톱이 감싼 모양 + 해골 + 윗가시, 자루 윗부분 뼈 마디). 구슬에서 튀는 번개(초당 12번 모양 변화)도 낫 날 대신 구슬 주위로 옮김. 레이어 이름 `scythe` → `staff`, 팔 `armScythe` → `armStaff`.
- 같은 파일: 심장(`heart`) · 심장 뒤의 붉은 소용돌이(`vortex`) · 심장 박동 연출 · 심장 쪽 붉은 주변광(`lighting`)을 모두 삭제. 마법 손(`armCast`)은 그대로 남아 빈 손으로 보임.  (붉은 오른쪽 눈 불꽃은 얼굴이라 그대로)
- `render-necro.js`: 수확 때 소환되는 무기 그림이 `art.scythe` → `art.staff`. 설명 주석 정리. `config-necro.js`: 구체 위치 주석에서 '심장을 든 손' 표현 삭제.
- 판정 · 피해 · 타이밍 · 필살기 연출(`render-necro-ult.js` 의 붉은 구체·마법진)은 그대로(그리기만).

### 2026-12-19 — 비연 상승 기류: 테두리 회오리를 용오름으로 (화려하게)
- `render-biyeon-fx3.js` 에 `fx3UpSpout`(+ `fx3UpActive` · `fx3UpCfg` · `fx3UpHeight`) 추가. 상승 기류 테두리의 회오리 기둥(예전 `bfxTornado`: 어두운 원뿔 + 나선 고리)을 폭풍의 눈 기둥과 같은 방식의 **빛나는 용오름**으로 교체: 밑동이 퍼진 가는 밧줄형 몸통(원통 음영 · 바람결 텍스처, 보라/파랑 기둥이 번갈아) · 밑동 빛 웅덩이 + 물결 고리 · 환한 물보라 · 위로 흐르는 줄무늬 고리 · 휘감는 리본 · 흰 심지 · 솟구치는 기류 입자 · 꼭대기 구름. 높이는 예전의 3배.
- `render-biyeon-fx.js drawBiyeonStorm`: `fx3UpActive()` 일 때 기둥 그리기를 `fx3UpSpout` 로 바꾸고, 기둥이 높아진 만큼 화면 밖 판단(`vis`)도 넉넉하게 함. 예고(붉은 경고)·장판·빛의 벽·번개·fx2 덧그림은 그대로.
- `config-biyeon.js BIYEON_FX.updraft.spout = { on, height: 3, rise: 1, glow: 1 }`(머리말에 설명): `on:false` 면 예전 회오리 모양. `height` 기둥 높이 배율(1 = 예전 높이) · `rise` 올라가는 속도 · `glow` 밑동 빛·빛무리 세기.
- 판정(즉사선·회오리 구역) · 타이밍은 그대로(그리기만). 개수는 저사양/`quality` 배율을 따름.

### 2026-12-19 — 비연 폭풍의 눈: 바닥 나선 이펙트 2배 확대
- `config-biyeon.js BIYEON_FX.eye.hurricane.size`(기본 2) 추가: 바닥 나선(비구름 띠 · 빨려드는 바람 줄기 · 먼지 · 충격파 · 번개)의 크기 배율. 1 = 이전 크기, 2 = 두 배. 방 크기 제한 없이 바깥으로 넓어짐.
- `render-biyeon-fx3.js fx3EyeFloor` 가 바닥 반지름에 `size` 를 곱함. 눈 가운데 기둥 · 즉사 범위 · 판정은 그대로(그리기만).

### 2026-12-19 — 비연 폭풍의 눈: 시전 중 화면 배율 50%
- 폭풍의 눈이 시작되면(`biyeon.js` `biyeonStart('eye')`) 화면 배율이 50% 로 바뀌고, 눈이 사라지는 순간(그로기 시작) 100% 로 돌아옴. 도중에 전투가 끝나거나(비연 사망·플레이어 사망·재시작) 눈이 끝나도 100% 로 복구됨. 배율 변화는 기존 확대/축소의 부드러운 전환(`ZOOM_VIEW.smooth`)을 그대로 따름.
- `config-biyeon.js BIYEON_FX.eye.zoom = { on, during: .5, after: 1 }`: 시전 중 배율 / 끝난 뒤 배율. `on:false` 면 배율을 건드리지 않음.
- 시전 중에도 +/− · 휠로 직접 바꿀 수 있고, 눈이 끝나면 다시 `after` 값으로 맞춰짐. 판정·피해·타이밍은 그대로.

### 2026-12-19 — 비연 폭풍의 눈: 허리케인 바닥 + 용오름 기둥 (모양만)
- 새 파일 `render-biyeon-fx3.js`(`index.html` 에서 `render-biyeon-fx2.js` 바로 다음에 불러옴). `fx3Active()` · `fx3EyeFloor()` · `fx3EyeColumn()` 을 내보냄.
  - **바닥(허리케인)**: 눈으로 감겨 들어가는 나선 비구름 띠 5가닥(로그 나선, 시계 반대 방향) · 나선을 따라 빨려 들어가며 빨라지고 밝아지는 바람 줄기 · 먼지 · 눈벽 고리 · 오므라드는 충격파 · 바닥 번개. 나선 감김을 더 촘촘하게(`SW` 8.2) 해서 동심원처럼 보이지 않게 함.
  - **중앙(용오름)**: 바닥은 나팔처럼 퍼져 눈 구멍과 맞닿고 → 아주 가는 목 → 높은 곳에서만 퍼지는 밧줄형 기둥. 원통 음영 + 위로 흐르는 바람결 텍스처(보라 → 파랑 → 연한 하늘색)를 가산 합성으로 입혀 어두운 바닥에서도 환하게 보임. 림 라이트 · 빛무리 · 꼬이며 올라가는 흰 심지 · 위로 흐르는 줄무늬 고리 · 나선 리본 · 기류 입자 · 휘말려 올라가는 파편 · 기둥 속 번개 · 밑동의 빛 웅덩이와 퍼지는 충격 고리 · 눈벽 구름 · 물보라 · 꼭대기 유출 구름.
- `render-biyeon-fx.js`: `drawBiyeonEyeFloor` 가 `fx3Active()` 일 때 예전 바닥 소용돌이(`bfxEyeGround`)·기둥(`bfxEyeColumn`) 대신 fx3 를 부름. 즉사 코어(`bfxEyeCore`)는 허리케인 모드에서 마젠타 후광 · 불타는 고리 · 눈금을 절반 세기로 줄임(즉사 범위 점선 타원은 그대로, 기둥 위에 `fx3CoreRing` 으로 한 번 더 또렷하게 그림).
- `render-biyeon-fx2.js`: 허리케인 모드에서 룬은 0.28배, 바람 줄기는 0.35배로 줄이고 하늘 빛기둥은 생략(fx3 와 겹침 방지).
- `config-biyeon.js`: `BIYEON_FX.eye.hurricane = { on, speed, bands, inflow, dust, spout, rise, updraft, spray, debris, eyewall }` 추가(머리말에 설명). **`on:false` 면 예전 모양으로 되돌아감.**
- 판정 · 피해 · 끌어당기는 속도 · 즉사 반경 · 타이밍 등 게임 값은 전혀 바뀌지 않음(그리기만). 입자 수는 `fx2Q()`(저사양) 배율을 따름.

### 2026-12-19 — 경험치: 구간 배율 → 구간 지수 / 아이템 설정을 config-items.js 로 통합
- `config.js EXP_NEED.ranges` 를 `{ from, mult }`(곱하는 배율) 에서 `{ from, power }` 로 변경: 그 레벨부터 `base × 레벨^지수` 의 **지수 자체**가 바뀜. `smooth: true` 면 구간 지수를 직선으로 이음. 첫 `from` 보다 낮은 레벨 · `ranges` 가 빈 경우는 `EXP_NEED.power`(기본 지수) 사용. `custom` 을 쓰면 `ranges` 는 무시됨.
- 기본값: `{from:1, power:0.478}`, `{from:100, power:0.978}` — Lv.1~100 필요 경험치는 예전(×10 배율)과 같고, 100 이후는 더 가파르게 증가(Lv.500: 19,503 → 43,610 · Lv.5000: 58,628 → 414,565).
- `stats.js`: `expMult(lvl)` → `expPower(lvl)`. `tools/exp_table.js` 표의 '구간 배율' 열이 '적용 지수' 열로 바뀜.
- 아이템 관련 설정을 전부 `config-items.js` 로 이동: 장비 `WEAPONS`·`LEVEL_LIMIT_ON_EQUIP`·`WEAPON_GRADE`·비연의 수리검, 강화 `ENHANCE`, 조합 `RECIPES`(← config.js), 구역왕 레어 무기 `KING_DROP`(← config-world.js). 값은 그대로(원본과 비교 검증).
- 반대로 아이템이 아닌 `RETURN_HOME`(귀환) · `PLAYER_DEATH`(사망/부활) 은 `config-items.js` 에서 `config.js ⑦` 로 이동. 각 config 파일의 머리말 · 섹션 번호 · 다른 파일 주석의 위치 표기를 정리.

### 2026-12-19 — 다크레인저: 플레이어에게 천천히 달려오기
- 새 파일 `render-DarkRanger-run.js`(달리기 사이클) 추가, `render-DarkRanger.js` 끝에 `_internal` 내보내기(동작 변화 없음), `index.html` 에 연결(`render-DarkRanger.js` 다음).
- `darkranger.js`: 데스나이트 옆자리에서 시작해 플레이어 쪽으로 `speed`(75px/초)로 달려오고 `stopDist`(130px)에서 멈춰 서 있는 모습으로 돌아감. 플레이어가 `restartGap`(25px) 넘게 멀어지면 다시 달림. 사이클은 이동 거리에 맞춰 진행 → 발이 미끄러지지 않음.
- 달리기 그림 16장은 0.08초 간격으로 한 장씩 구워 둠(끊김 방지) — 다 구워지기 전에는 서 있음. 굽다가 오류가 나면 서 있기만 함.
- `config-map.js DARK_RANGER`: `follow` `stepHz` 제거, `speed` `stopDist` `restartGap` `run` 추가. `run: false` 면 달리지 않음.

### 2026-12-18 — 다크레인저: 데스나이트 옆에 배치
- 새 파일 `render-DarkRanger.js`(다크레인저 그림 — 무광 녹슨 흑철 · 균열 · 부드러운 그림자/접촉 음영 · 범프 질감), `darkranger.js`(배치·따라다니기·그리기), `index.html` 에 연결(`deathknight.js` 다음).
- `config-map.js DARK_RANGER`: `enabled` · `height`(215, 데스나이트 260 보다 작게) · `sideX`(-165 = 데스나이트 왼쪽) · `offsetY` · `follow`(따라가는 빠르기) · `stepHz`.
- `main.js`: 매 프레임 `updateDarkRanger(dt)` 호출, 그리기 목록(y 정렬)에 다크레인저 추가. 데스나이트가 걸으면 조금 늦게 따라 걷고, 멈추면 숨 쉬듯 서 있으며, 데스나이트와 같은 쪽을 바라봄. 지금은 장식(공격·피해 없음).
- 그림은 처음 화면에 보일 때 한 번만 구워(약 0.1~0.3초) 계속 재사용.

### 2026-12-17 — 데스나이트: 안개 · 영혼 입자 끔
- 대기 · 걷기 모션 셰이더에 `ambient` 옵션 추가(기본은 켜짐): 바닥 안개 · 떠오르는 영혼 입자 · 입김. 게임에서는 `config.js DEATH_KNIGHT.ambientFx` 를 `false` 로 해 둠 — `true` 로 바꾸면 다시 켜짐.
- 내리칠 때의 검 궤적 잔상 · 충격파는 그대로(`effects`).

### 2026-12-17 — 데스나이트: 눈빛 · 검날 파란 빛 끔
- 대기 · 걷기 · 내리치기 모션 셰이더에 눈빛(`eyes`) · 검날 냉기(`bladeFx`) 옵션 추가(기본은 켜짐). 게임에서는 `config.js DEATH_KNIGHT` 의 `eyeGlow` · `bladeGlow` 를 `false` 로 해 둠 — `true` 로 바꾸면 다시 켜짐.
- 안개 · 영혼 입자 · 내리칠 때의 검 궤적 잔상 · 충격파는 그대로(`effects` 로 따로 켜고 끔).

### 2026-12-17 — 데스나이트: 범위 안에 들어오면 검을 내리침
- 새 파일 `render-DeathKnight-attack.js`(내리치기 모션: 웅크림 → 검을 머리 뒤로 치켜듦 → 내리침 → 냉기 충격파 → 복귀), `index.html` 에 연결.
- `deathknight.js`: 플레이어가 `attack.range` 안에 들어오면 멈춰서 내리침. 시작 순간 플레이어 쪽에 붉은 범위가 생겨 고정되고(움직여서 피할 수 있음), 검이 땅에 닿는 순간 범위 안이면 HP `attack.damage` 칸이 깎임(내리치는 중 한 번만). 끝나면 `attack.cooldown` 초 쉬고 다시 다가오거나 내리침. 플레이어가 죽으면 중단.
- `config.js DEATH_KNIGHT.attack`: `enabled`(false 면 내리치지 않음) · `range` · `period` · `reach` · `radius` · `damage` · `cooldown`. 모션 세부(각도·타이밍)는 `render-DeathKnight-attack.js` 위쪽 `T` 표.
- 소리는 기존 `slash`(검이 내려오기 시작) · `hit`(땅에 닿음)를 사용. 내리치기 모션(WebGL)을 못 쓰면 대기 그림에 붉은 범위만 나오고 피해는 그대로 들어감. 처음 가까워질 때 모션 준비로 한 번 잠깐 끊길 수 있음.

### 2026-12-17 — 데스나이트: 걷기 모션으로 천천히 걸어옴
- `index.html`: `render-DeathKnight-walk.js` 를 불러오도록 추가(전에는 파일만 있고 연결 안 됨).
- `deathknight.js`: 이동 중에 정지 그림 흔들기 대신 걷기 모션(다리·팔·망토가 움직임)을 사용. 걷기 주기를 `DEATH_KNIGHT.speed` 에 맞춰 발이 미끄러지지 않음. 걷기 모션을 못 쓰면 예전 방식으로 대신함. 멈추면 대기 모션.

### 2026-12-17 — 데스나이트: 검 쥔 자세 · 천천히 다가옴
- `render-DeathKnight.js`: 투구를 왼쪽으로 돌린 3/4 모습, 왼팔을 아래로 늘어뜨려 검을 쥠(검 끝이 화면 왼쪽 아래). 대기 모션의 냉기가 기울어진 날을 따라 흐르고, 검은 몸과 함께 움직임.
- `render-DeathKnight-side.js`(새 파일, index.html 이 이미 불러오던 이름): 이동용 그림 = 대기 그림을 뒤집은 것.
- `deathknight.js`: 항상 플레이어를 바라보며 `stopDist` 거리까지만 다가와 멈춤(전에는 플레이어와 겹침). 이동 중엔 쿵쿵 흔들림. 설정 `config.js DEATH_KNIGHT` 의 `stopDist` · `stepHz`.

### 2026-12-17 — 보스전 초상화 가로 확장
- 초상화를 1.6:1 로 (config: `render-bosshud.js BOSS_HUD.wide`). 임시 그림 800x500 으로 다시 만듦.

### 2026-12-17 — 보스전 초상화 · 체력바 확대
- `render-bosshud.js`: 초상화 72→128px, 체력바 16→28px (작은 화면은 자동 축소). 초상화는 `portraits/biyeon.png` · `portraits/necromancer.png` 를 읽음.
- `render-necro.js`: 남은 시간 바 · 머리 위 체력바가 커진 상단 바와 겹치지 않게 조정.

### 2026-12-17 — 네크로맨서 눈 색 · 붉은 달 삭제
- `render-necro.js`: 보라색 눈(불꽃·빛 번짐 포함)을 빨간색으로. 초록 눈은 그대로.
- `surface.js`: 붉은 달 · 달무리 · 구름 · 빛줄기 삭제.

### 2026-12-17 — 데스나이트 대기 모션 (붉은 달의 폐허)
- `render-DeathKnight.js` 에 4초 반복 대기 모션 추가, `deathknight.js` 가 이를 사용. 설정 `config.js DEATH_KNIGHT` 의 `motion` · `effects`. 전투·충돌은 아직 없음.

### 2026-12-17 — 데스나이트 임시 배치 (붉은 달의 폐허)
- 새 파일 `render-DeathKnight.js`(벡터 그림) · `deathknight.js`(배치), 설정 `config.js DEATH_KNIGHT`. `main.js`·`index.html` 에 연결. 전투·충돌은 아직 없음.

### 2026-12-17 — 지상 맵 「붉은 달의 폐허」(테스트)
- 새 파일 `surface.js`, 설정 `config.js SURFACE`, 영역 `world.js SURFACE_AREA`, 고블린 동굴 위쪽 테스트 포털(`maps.js`). 몬스터·네크로맨서 전투 연결은 아직 없음.

### 2026-12-17 — 영혼 대폭발 중 화면 멈춤 수정 · 네크로맨서 소리 분리
- `render-necro.js`: 팔 좌표 `ax`/`ay` 를 선언 전에 써서 영혼 대폭발 때 게임 루프가 멈추던 오류 수정.
- `sounds/necromancer/`: `soul_hit.mp3`(망자 타격) · `night_grab.wav`(가장자리 손) 추가 — 다른 소리와 따로 교체 가능.

## 헬 게이트 시전음 중복 수정 · 개발자 모드 값 직접 수정
- 8초짜리 시전음(hg_charge)이 발동 · 무릎 꿇기 · 마법진 등장 때 3번 겹쳐 재생되던 것을 마법진 등장 때 1번만 재생 (necro.js)
- 개발자 ON: 최대 체력칸(체력바 누르기, 1~9999)도 수정. 개발자 모드를 켜는 순간에만 체력이 가득 참(무적 아님)
- 개발자 ON: 비연의 종 · 해골 · 진주 등장 확률 100% (bell.js · skull.js · pearl.js)
- 개발자 ON: 하단의 레벨 · 골드 · 경험치 · 공격력 · 공속 · 이속을 눌러 직접 수정 (새 파일 devedit.js). 레벨 · 골드 · 경험치는 캐릭터에 저장, 나머지는 개발자 모드에서만 적용

## v24
- 진주 의식: 리자드맨 팔 길이 줄임, 더 빨리 들어 올림, 진주를 든 채 사라지지 않음 (staySec 0)

## v23
- 진주: 불려 온 리자드맨은 맨손, 도착하면 진주를 머리 위로 들어 올리는 의식 (config.js SEA_PEARL reachSec · liftSec · staySec)

## v22
- 진주: 리자드맨이 해안선이 아니라 진주 위쪽(spawnDist)에 소환되고, 흔들림 없이 천천히 걸어옴

## v21 — 진주
- 고요한 해안가 몬스터 처치 시 진주(테스트 50%) → Z 로 만지면 리자드맨이 걸어옴 (pearl.js · render-pearl.js · config.js SEA_PEARL)

## v20 — 고요한 해안가
- 3번 맵: 거대 나무 숲 → 고요한 해안가 (모래사장 · 해안선 · 바다, 새 파일 render-coast.js)
- 일반 몬스터: 거북이 → 리자드맨 → 바다뱀 (새 그림), 구역 이름 · 구역왕 무기 이름 변경 (아이템 id·능력치는 그대로)
- 레비아탄 예정 자리: world.js seaSpot(2), 크기 render-coast.js SEA_LAIR

# 작업 기록 (CHANGELOG) — 초원의 사냥

> 기록된 순서 그대로 두었습니다(위쪽이 최신인 부분과 아래쪽이 최신인 부분이 섞여 있음). 필요할 때만 여는 문서입니다.

### 2026-12 (18차) — 네크로맨서 사운드 (sounds/necromancer) + 게임 연결
- **파일:** `sounds/necromancer/` 에 효과음 19개 + `bgm.wav`(45.7초 반복) + `preview.html` — `appear` · `reap_wind`/`reap_slash` · `grip_wind`/`grip_snap`/`grip_hold` · `soul_cast`/`soul_rise`/`soul_kill`/`soul_drain` · `ult_move`/`ult_charge`/`ult_beat`/`ult_safe`/`ult_boom`/`ult_survive` · `groggy` · `hurt` · `death`.
- **생성:** `tools/make_necro_sounds.py` (numpy/scipy 합성, seed 고정. `make_biyeon_sounds.py` 의 도구 함수를 가져다 씀).
- **연결:** `config.js NECRO_SOUND`(파일·음량·`old` 대체음) · 새 파일 `necrosound.js`(`playNecro(이름, 배율)` · `updateNecroSound(dt)` — biyeonsound.js 와 같은 방식, `index.html` 에서 biyeonsound.js 다음에 로드, `main.js` 에서 매 프레임 호출). `necro.js` 의 기존 `play('hit'|'kill'|'levelup'|'slash')` 를 패턴 이벤트별 `playNecro(...)` 로 교체(등장 · 수확 예고/베기/피격 · 손아귀 시전/움켜쥠/속박 · 영혼 흡수 시전/망자 등장/처치/흡수 · 대폭발 이동/모으기/박동/안전구역/폭발/생존 · 그로기 · 소멸).
- **`ult_charge`:** 영혼 모으기 시간(`NECROMANCER.ult.charge` = 8초)에 맞춰 8초로 합성. 모으는 시간을 바꾸면 `tools/make_necro_sounds.py` 의 `d` 도 맞추세요.
- **검증:** Playwright — 파일 20개 존재 · 코드가 부르는 이름이 전부 config 에 있음 · 등장→수확→손아귀→대폭발 순서대로 소리 재생 · 배경음악 켜짐/처치 후 꺼짐 · 기본 배경음악 줄었다 복구 · 콘솔 오류 0건.

### 2026-12 (17차) — 맵별 배경음악
- **곡:** 1번 맵(초원의 숲)은 기존 곡(`sounds/bgm/field.wav`) 그대로, 2~5번 맵에 새 곡 추가 — `map2_goblin_cave` · `map3_giant_tree` · `map4_ruins` · `map5_demon_gate` (각 32초 반복, 임시 합성곡). `tools/make_map_bgm.py` 로 다시 만들 수 있음(seed 고정).
- **검증:** Playwright — 서버 주소·file:// 모두 맵 1→5→1 이동 시 곡 전환·콘솔 오류 0건.

### 2026-12 (16차) — 소리 카테고리 정리 (sounds/ 폴더)
- **정리:** 게임의 모든 소리를 `sounds/` 아래 카테고리 폴더로 분류 — `combat/`(slash·hit·kill) · `system/`(levelup) · `bgm/`(field) · `skills/` · `biyeon/`. 안내는 `sounds/README.md`.
- **코드:** 기본 효과음 4개는 `audio.js` 안의 base64 데이터(SND_DATA)를 mp3 로 꺼내 `config.js SOUND_FILES` 의 경로로 재생. 파일이 없으면 내장 데이터로 대체(SND_DATA 는 대체용으로 남김). 기본 배경음악은 `sounds/bgm/field.wav`(서버 주소: WebAudio 반복 / file:// : `<audio loop>`)를 재생하고, 못 불러오면 기존 코드 합성곡(`startBGMSynth`)으로 대체. `tools/make_bgm.py` 로 field.wav 를 다시 만들 수 있음.
- **검증:** Playwright — 서버 주소·file:// 모두 로드/재생 확인, 콘솔 오류 0건.

### 2026-12 (15차) — 저사양 모드 (모바일 렉 완화)
- **설정:** `config.js` `LOW_SPEC = { defaultOn:'auto', pixelRatio:1, fps:30 }`. `'auto'` = 터치 기기면 처음부터 켬, PC 는 꺼짐(저장값이 있으면 그걸 우선). 하단 UI `저사양 ON/OFF`(`#lowBtn`, `hud.js setLowSpec`)로 전환·저장(`K.lowSpec`, 공유 설정). 상태 변수 `lowSpec` 은 `canvas.js` 에 있음(`resize()` 가 쓰므로 가장 먼저).
- **켜면 줄어드는 것:** ①화면 해상도(`resize()` 의 dpr 를 `pixelRatio` 로 — 가장 큰 효과) ②초당 프레임 상한(`main.js frame()` 맨 앞에서 너무 이른 프레임 건너뜀) ③`ctx.shadowBlur` 전부 무시(`applyLowSpecCtx`) ④몬스터 세부 묘사(`fine=false`)·몬스터 후광 그라데이션·왕 후광 ⑤구역 빛 번짐·플레이어 빛 번짐·화면 가장자리 어둡게(vignette) ⑥타격 섬광 그라데이션→단색, 불꽃 14→4개, 데미지 글자 최대 10개 ⑦스킬 이펙트 자동 OFF(버튼으로 다시 켤 수 있음) ⑧귀환 연출 입자 26→8. **게임 규칙(피해·쿨타임·소리)은 그대로.**
- **그래도 느리면:** `pixelRatio` 0.75, `fps` 24, 게임 안 확대 슬라이더를 100% 이상으로(축소할수록 한 화면에 그리는 몬스터가 늘어남).

### 2026-12 (14차) — 샌드백 적 취급 · 귀환 B키 2초 시전 · 포털 화살표 삭제 · 개발자 모드
- **샌드백 = 적:** `config.js` `SANDBAG.asEnemy`(기본 true). 샌드백은 원래 기본공격·스킬엔 맞았지만 **자동사냥이 대상으로 안 삼았음**(`main.js` 가 `monsters` 만 훑고 `lockTarget.sandbag` 이면 매 프레임 풀었음). 이제 `targets`(몬스터+샌드백)에서 깃발 기준 가장 가까운 적을 고르고, 샌드백은 안 죽으므로 한 번 잡으면 계속 때림(DPS 측정용). 고정 대상 표시(`drawTargetMark`)도 샌드백에 나옴. `false` 로 두면 예전처럼 직접 때릴 때만 맞음. ⚠ 상점 근처에 깃발을 세우면 몬스터 대신 샌드백을 때림.
- **귀환 = B 키 + 2초 시전(롤 방식):** `config.js` `RETURN_HOME = { key:'KeyB', castTime:2, cooldown:3, offsetY:64 }`. `shop.js` `returnHome()` 은 이제 시전만 시작(`recall.on`), `updateRecall(dt)`(main.js `frame()` 맨 앞)가 시간을 쌓다가 `castTime` 이 되면 `finishRecall()` 로 순간이동. **취소 조건:** 이동(시작 위치에서 1.5px 초과) · Z 공격(`zAtk`) · 자동사냥 ON · 스킬 바 스킬 사용(`skillbar.js` → `cancelRecall`) · 버튼/B 다시 누르기. 취소는 재사용 대기 없음, **재사용 대기(`cooldown`)는 귀환이 끝난 뒤부터.** 시작할 때 자동사냥은 OFF. 시전 시간은 프레임 `dt` 누적이라 탭이 백그라운드여도 한꺼번에 끝나지 않음. 시전 중 버튼은 `귀환 1.4`(남은 초, 강조색), 끝난 뒤엔 `귀환 3`(대기, 비활성).
- **⚠ 가방 키 변경: `B` → `I`** (귀환이 B 를 가져감). `config.js` `BAG_KEY`('KeyI'), `input.js`, `index.html` 툴팁 수정. 귀환 키를 바꾸려면 `RETURN_HOME.key`.
- **귀환 연출 `render-recall.js`(신설):** 발밑 파란 마법진(반대로 도는 두 고리 + 안쪽으로 모이는 고리) · 점점 굵고 밝아지는 빛기둥 · 소용돌이치며 떠오르는 빛 알갱이 · 끝나기 직전 번쩍 · 발 아래 시전 바(`귀환 1.4s`). 끝나면 출발 자리에 빛이 솟구치고 도착 자리에 내려앉는 잔광 0.8초(`recallFx`). `main.js` 에서 바닥(`drawRecallFloor`)/플레이어 앞(`drawRecallFront`, `vis` 정렬)/잔광(`drawRecallFx`) 세 곳에서 호출.
- **개발자 모드:** `config.js` `DEV_MODE = { buttonEnabled, defaultOn, atk, atkSpeed, moveSpeed }`. 하단 UI 버튼 열의 `개발자 ON/OFF`(`#devBtn`, `hud.js` `setDevMode`)를 켜면 `stats.js` 의 `atkPower/atkSpeed/moveSpeed` 가 **직업 배율·최대치 제한 없이 config 값 그대로**를 돌려줌(`devOn()`). 상태는 공유 설정 `K.devMode` 로 저장, 런타임 값은 `runtime.js` `devMode`. `buttonEnabled:false` 면 버튼이 숨겨지고 저장된 ON 도 무시됨. 개발자 모드에서도 레벨·장비는 그대로이고 능력치 숫자만 덮어씀.
- **검증:** Playwright — 샌드백 자동사냥 DPS 측정, 개발자 모드 ON/OFF 값·저장, B 귀환 2초 후 이동, 이동/Z/스킬/재입력 취소, 상점 근처 거부, I 가방, 콘솔 오류 0건.

### 2026-12 (13차) — 맵 5개 분할 · 맵 포털
요청: 몬스터를 3종씩 끊어 맵 5개로 나누기(초원의 숲 / 고블린 동굴 / 거대 나무 숲 / 유적지 / 마왕성 입구), 다음 맵 포털은 맵 우측 끝.
- **한 맵 =** 왼쪽 여백(GRID_X=260, 이전 맵 포털 x=90 / 도착 x=190) + 구역 3개(간격 GAP) + 오른쪽 여백(300, **다음 맵 포털 = 맵 오른쪽 끝에서 110px**). 높이는 기존과 같음. 상점·샌드백은 **맵마다 1개**(`귀환` 은 지금 맵의 상점으로 — 안 그러면 5번 맵에서 1번 맵까지 되돌아와야 해서). `SHOP`/`SANDBAG_POS` 는 getter 라 기존 코드(input/shop/render-shop)는 수정 없이 지금 맵 것을 씀.
- **분위기:** `config.js MAPS[].tint`(바닥 덧칠 색) · `props`(바위/덤불/풀 종류). 하단 위치 글자 `맵 이름 · 구역 번호 · 구역 이름`, 스탯 창 처치 보너스 표는 맵별 소제목.
- **저장 호환:** `LAYOUT` → `maps5-v1`. 옛 `row15-v3-shop` 저장은 서 있던 구역이 속한 맵의 시작 지점으로 이전(그 외엔 1번 맵 시작). 위치 좌표 형식(px/py)은 그대로 — 맵은 x 로 판별.
- ※ `tools/verify/*` 는 맵 분할 전 기준이라 일부 기대값(예: 위치·구역 번호)이 어긋날 수 있음. `ZONE_SLOTS` 상수는 삭제됨.

### 2026-12 (12차) — 가방(6x3) · 귀환 버튼 · Storm Blade 재소환 · Rising Slash 소리
- **장비칸 + 가방:** `config.js` 에 `EQUIP_SIZE`(6, 하단 UI 기존 3x2) · `BAG_COLS/BAG_ROWS`(6x3) · `BAG_SIZE`(18) · `INV_SIZE`(=24, 전체). `inv[0~5]` = 장비칸, `inv[6~23]` = 가방. **자동 장착은 장비칸의 무기만** 후보(`pickEquip`). 새 아이템(줍기·구매·조합)은 앞칸부터 채워지므로 장비칸 → 가방 순. 가방은 하단 `가방` 버튼 / **B 키**로 열고 닫음(ESC 로도 닫힘), `index.html` 의 `#bagPanel`, 스타일은 `style.css` 「12」. 칸끼리 **드래그**하면 옮기기·같은 아이템 합치기·다르면 맞바꾸기(`moveSlot`), 게임 화면에 놓으면 바닥에 떨어짐, 아이템 메뉴에 `가방으로/장비칸으로 옮기기`(`sendToGroup`). 옛 6칸·7칸 저장은 그대로 이어짐(저장 키·구조 호환). 상점 판매/강화/조합은 가방까지 포함해서 동작.
- **Storm Blade 버그:** 켜져 있는 동안 다시 발동되면 옛 소환 자리에 지속시간만 채우던 문제 → 플레이어가 소환 자리에서 `STORM_BLADE.respawnDist`(4px) 이상 움직였으면 **지금 위치에 새로 소환**(펼쳐지는 연출·소리 포함)하고, **먼저 만든 것은 지속시간이 끝날 때까지 그 자리에 유지**(`skills.js` `storms[]`, 최대 `STORM_MAX`=8개, 그리기는 `storm` 자리표시자에 복사해서 `render-storm.js` 재사용). 같은 자리면 예전처럼 지속시간만 갱신.
- **Rising Slash 소리:** 기본 타격음(`play('slash')`) 제거 → 스킬 타격음 `sounds/rising_slash/소리1.wav`(`playSkillHit('risingSlash')`)만, 줄마다 재생(헛쳐도 남).
- ※ `tools/verify/2_inventory.js` 는 옛 "6칸 가득 + 바닥" 기대값이라 이제 실패함(칸이 24개) — 필요하면 기대값을 고칠 것.

### 2026-12 (11차) — 자동사냥 + Auto Attack 통합
요청: 자동사냥과 Auto Attack 을 하나로. ON = 스킬 UI 잠김 + 깃발 근처 적 우선 처치(한번 정해진 적은 처치할 때까지 안 바뀜) / OFF = 스킬 UI 잠금 해제 + 스킬 수동 사용 / ON·OFF 모두 허공 기본공격(Z) 가능.

| 항목 | 내용 | 파일 |
|---|---|---|
| 통합 | `auto`(자동사냥)와 `autoAtk`(Auto Attack)는 **항상 같은 값**. 바꾸는 곳은 `hud.js` 의 `setAuto(on)`/`toggleAuto()` 하나뿐(Space·버튼 공통). 예전 `setAutoAtk`/`toggleAutoAtk`/`paintAtk`/`#atkBtn` 삭제. 버튼은 `#autoBtn`('자동사냥 ON/OFF') 하나 | `hud.js` `input.js` `index.html` `runtime.js` |
| ON | 켠 자리에 깃발 → 깃발에서 가장 가까운 적을 `lockTarget` 으로 고정하고 처치할 때까지 유지(기존 main.js 로직 그대로). 일반 공격 + 확률 스킬 자동. **스킬 바 잠김**(`body.sk-lock`: 흐리게·클릭 불가·🔒 표시·슬롯 키는 '거부' 흔들림만) | `main.js` `skillbar.js` `style.css` |
| OFF | 스킬 바 잠금 해제, Q W E A S D·슬롯 클릭으로 `manualCast`. 일반 공격은 Z 로만 | `skillbar.js` |
| 허공 공격 | Z(누르는 동안 공속대로)는 ON/OFF 모두 기본 공격. 사거리 안에 적이 없으면 `attackAir()`. (예전엔 OFF 에서만) | `input.js`(`zAtk`) `main.js`(`zNow`) |
| 저장 | 저장 키를 `autoAtk` → **`autoMode`**(공유 설정)로 교체 — 옛 값(대부분 1)을 이어받으면 시작하자마자 자동사냥이 켜져서. `AUTO_ATTACK.defaultOn` 기본값을 **false** 로 변경(켜진 채 저장했으면 다음 시작도 ON, 그때는 시작 위치가 깃발) | `save.js` `runtime.js` `config.js` |

**주의:** 위 표 이전의 「Auto Attack ON/OFF」·「자동사냥」 설명(2-3, 3, 7, 9차 등)은 통합 전 기준이라 ON/OFF 의 뜻이 다름 — 이제 한 스위치. `tools/verify/5_autoattack_skillbar.js` 는 `#atkBtn`·`toggleAutoAtk` 를 쓰므로 그대로는 실패함(수정 필요).
**검증:** Playwright — 기본 OFF·스킬 바 보임/잠금 없음 · OFF 에서 Z 허공 공격 · OFF 에서 `manualCast` 성공 · 버튼으로 ON(잠금 클래스·깃발 생성) · ON 에서 `manualCast`='auto'(막힘) · ON 에서 Z 허공 공격(대상 없을 때) · 대상 고정 유지(다른 몬스터를 깃발 위로 옮겨도 안 바뀜) · 방향키 이동 시 자동 OFF(잠금 해제) · Space 로 OFF/ON · 새로고침 후 ON 유지 — 콘솔 오류 0건.


| 항목 | 내용 | 파일 |
|---|---|---|

**검증:** Playwright 로 처치 수 29→포털 없음 / 30→포털 생성(구역 안) · 포털 중 처치 수 안 셈 · Z 입장(11마리) · 방 가두기 · 전부 처치 시 클리어+보상 3배 · Z 퇴장(몬스터 제거) · 자동사냥 해제 · 시간 초과 퇴장 — 전부 통과, 콘솔 오류 0건.

### 2026-12 (9차) — 캐릭터 로비 · Storm Blade 소리 버그 · 타겟 고정
- **로비:** 캐릭터 선택/생성/삭제(확인창), 최대 5개, 직업 기사·궁수·마법사. 직업은 능력치 배율(`stats.js`)·사거리(`reachOf`)·모양·초상화만 다르고 **스킬은 모두 동일**(궁수/마법사는 '대충' 만든 임시). 플레이 중 캐릭터는 sessionStorage(`activeChar`), 탭을 닫으면 로비부터 / F5 는 게임 유지.
- **버그 1 (levelup 소리):** `skills.js startStorm()` 이 `play('levelup')` 을 매 발동·재발동마다 재생 → 새로 소환될 때만 `playSkillHit('stormBlade')`, 재발동은 무음.
- **버그 2 (한 대 치고 갈아탐):** 자동사냥이 매 프레임 "깃발에서 가장 가까운 적"을 새로 골라, 가까운 몹이 리스폰하면 갈아탐. → `runtime.js lockTarget`: 처치될 때까지 고정(자동사냥은 끝까지 추격, 직접 이동 시엔 사거리 밖으로 벗어나면 해제). 고정 대상은 붉은 점선 표시.
- **검증(Playwright):** 로비 흐름 27/28(1건은 테스트 선택자 오탐), 원본 대비 levelup 3회→0회, 리스폰 시 갈아탄 몬스터 2마리→1마리. 실제 손으로 해본 플레이 체감·밸런스(직업 배율)는 미확인. `tools/verify/*` 는 로비를 모르므로 새 저장소가 비어 있으면 동작하지 않음.

### 2026-12 (8차) — 드래그 앤 드롭 버리기 · 스킬 상세 창 삭제 · Auto Attack(Space/Z)
요청: ① 드래그 앤 드롭으로 장비를 바닥에 떨어뜨리기 ② 스킬 `상세` 보기 삭제(hover 확인만 유지) ③ 자동공격을 `Auto Attack` 으로 개명, OFF 에서 Z 기본공격, Space 로 ON/OFF.

| 요청 | 한 일 | 주요 파일 |
|---|---|---|
| 드래그 앤 드롭 | 인벤토리 칸을 6px 이상 끌면 고스트(`#dragGhost`)가 따라다니고, 게임 화면(캔버스) 위에서 놓으면 **놓은 위치(월드 좌표, 확대 배율 반영·월드 안으로 보정)** 에 칸 전체를 떨어뜨림(`dropItem(i, n, x, y)`). 화면 위에선 고스트 테두리가 초록. UI 위에서 놓기·ESC 는 취소, 그냥 클릭은 예전처럼 아이템 메뉴. 마우스·터치 공통(포인터 이벤트) | `inventory.js` `style.css` |
| 상세 삭제 | `상세` 버튼(`#skInfoBtn`)·전체 창(`#skDetail`)과 관련 JS/CSS 삭제. 슬롯 hover 카드(`skTip`)만 유지 | `skillbar.js` `index.html` `style.css` |
| Auto Attack | 버튼·토스트·안내 문구를 `Auto Attack ON/OFF` 로. **Space** = 토글(`toggleAutoAtk`, 키 반복·select/input 포커스 무시). OFF 에서 **Z** = 기본 공격(누르는 동안 공속대로 계속). 단 Z 는 상호작용이 먼저라, 상점 열림/닫기·줍기·상점 근처 열기를 했으면 공격하지 않음 | `hud.js` `input.js` `main.js` `runtime.js` `index.html` `config.js` `statpanel.js` |

**설계 결정(바꾸려면 여기부터):** ① 드롭 위치는 플레이어 발밑이 아니라 **마우스를 놓은 자리**(줍기 반경 `PICK_RANGE`=70px 밖이면 걸어가서 주워야 함). 발밑에 두고 싶으면 `dragEnd` 의 `dropItem` 호출에서 좌표 두 개를 빼면 됨(메뉴의 '바닥에 떨어뜨리기'는 원래 발밑). ② 드래그는 칸 전체(스택 전부)를 떨어뜨림. ③ 저장된 `autoAtk` 키·`AUTO_ATTACK` 설정 이름은 호환을 위해 그대로.

**검증:** Playwright `tools/verify/5_autoattack_skillbar.js` 에 F 구간(Space·Z·드래그) 추가 — F1~F13 전부 통과, 콘솔 오류 0건. 기존 B6·B7·C1 은 옛 수치 기대값이라 원본 zip 에서도 실패(이번 변경과 무관).

### 2026-12 (7차) — 화면 확대/축소 · 몬스터 다크 판타지 리디자인
- **확대/축소**: `config.js` `ZOOM_VIEW`(min .5 · max 3 · step .25), `save.js` 키 `K.zoom`, `runtime.js` `zoom`/`zoomTarget`, 새 `zoom.js`(조작), `index.html` `#zoomCtl`, `style.css` 맨 아래. `main.js` `frame()`: 카메라를 월드 단위(`vw/zoom`)로 계산하고, 월드 그리기 구간에서만 `ctx.scale(zoom)` + `vw/vh` 를 월드 단위로 잠깐 바꿈(render-*.js 의 화면 밖 판정을 고치지 않기 위함, `finally` 로 복원). 터치 탭 좌표는 `input.js` 에서 `/zoom` 반영.
- **몬스터**: `render-monsters.js` 전면 교체 — 멧돼지(곰팡이·엄니)·독 슬라임(녹는 해골)·고블린(두건·뼈목걸이)·스켈레톤(영혼불·부러진 검)·오크(철가시 어깨)·트롤(이끼·재생 균열·기둥 몽둥이)·골렘(용암 균열·광석 결정)·가고일(날개·저주 문양)·드래곤(용암 비늘·뿔·날개). 배율 70% 미만이면 `fine=false` 로 세부 생략. 크기·체력 등 수치는 그대로.
- **검증**: Playwright(파이썬)로 휠/키/슬라이더/저장/핀치/50·100·300% 중앙 정렬/오류 0건 확인. 기존 `tools/verify/*.js` 는 이번에 다시 돌리지 않음. 실기기 성능 미확인.

### 2026-12 (6차) — 하단 UI (Warcraft 3 스타일) · 캐릭터 초상화
- **구조**: 상단 HUD(`#hud`)를 없애고 화면 아래 `#bottomUI` 패널 하나로 통합. 왼쪽부터 초상화 · 정보(이름/위치/경험치/골드/공격력/공속) · 인벤토리(`#inv`, 3×2) · 명령 카드(`#skillBar` + 버튼 5개). 요소 id 는 그대로라 기존 JS 는 거의 안 바뀜.
- **반응형**: 760px 이상은 한 줄, 미만(모바일)은 윗줄 [초상화·정보·인벤토리] + 아랫줄 [스킬·버튼]. 스타일은 `style.css` 섹션 2.
- **패널 높이**: `canvas.js` 의 `uiH`(JS)와 CSS 변수 `--ui-h` 가 ResizeObserver 로 자동 갱신. 카메라 중심(`main.js`), 조이스틱 안내(`render-ui.js`), 상점 창·상점 버튼 위치, 소리 패널(`audio.js`)이 이 값을 사용.
- **초상화**: 새 파일 `portrait.js`(임시 기사 SVG). 교체는 `config.js` 의 `PORTRAIT.src` 에 이미지 경로를 적으면 끝 (없으면 SVG 로 복귀). 이름은 `PORTRAIT.name`.
- **hud.js**: `hudStats()` 추가 (공격력·공속·현재 위치, `main.js` 루프에서 0.25초마다 갱신). `shop.js` 의 인벤토리 위치 이동 코드는 삭제(인벤토리가 패널 안에 있음).
- **버그 수정**: 상점의 `.empty`(padding 26px)가 빈 스킬 슬롯 `.sk.empty` 에도 적용되던 이름 충돌 → `.sk.empty{padding:0}` 로 해결. 알림(toast) 문구가 모바일에서 잘리던 것도 줄바꿈 허용으로 수정.
- **검증**: `tools/verify/6_bottom_ui.js` 추가 (데스크톱·모바일). `5_autoattack_skillbar.js` E1 은 새 배치에 맞게 "겹치지 않음"으로 변경. 1·4·5번 스크립트의 일부 FAIL(Storm 수치, B6/B7/C1)은 이번 작업 이전부터 있던 것(원본에서도 동일).
- **스크립트 로드 순서**: `portrait.js` 는 `hud.js` 바로 앞.

### 2026-12 (5차) — Storm Blade 연출 교체: 꽃 → 사방으로 펼쳐져 도는 붉은 검
요청: "Storm Blade 칼날이 꽃처럼 보이지만 꽃은 아니야. Rising Slash 와 같은 붉은 검이 사방으로 펼쳐지면서 빙글빙글 돌아가는 이펙트로."

| 요청 | 한 일 | 주요 파일 |
|---|---|---|
| 검 모양 | 휘어진 3D 꽃잎 메시(면 약 200~320장·분홍/주황/금 그라데이션·금빛 날밑)를 버리고, **Rising Slash 칼과 같은 팔레트·모양의 직선 검**(붉은 3색 그라데이션·가운데 밝은 선·뾰족한 끝)에 짧은 손잡이/날밑만 더한 검으로 교체. `render-storm.js` 전체를 다시 씀(공개 함수 `drawStormFloor`/`drawStorm`과 `storm.tier` 규약은 그대로) | `render-storm.js` |
| 사방으로 펼쳐짐 | 4겹(바깥 겹은 수평에 가깝게 반경 끝까지, 안쪽은 짧고 위로 솟음). 시작은 땅에서 솟은 검 다발 → 0.75초에 걸쳐 활짝 → 끝나기 전 다시 모임 | `render-storm.js` |
| 빙글빙글 | 겹마다 속도·방향이 다른 회전 + 펼칠 때 휘몰아치는 가속 + 회전 잔상(흐린 검 3장). `STORM_BLADE.spinSpeed` **1.0 → 2.0** 으로 올림(1.0 이면 한 바퀴에 6초라 느림) | `render-storm.js` `config.js` |
| 꽃 표현 제거 | 흩날리는 꽃잎 조각·자이로 고리·금빛 가드·분홍/주황/금 색조 삭제. 불씨·바닥(장판/마법진)은 유지하되 붉은 계열로 통일. 바닥의 '꽃잎 그림자'는 '검 그림자'로 | `render-storm.js` |
| 문구 | 사용자에게 보이던 '칼날 꽃이 피어'·'꽃잎 N장' → '붉은 검들이 사방으로 펼쳐져'·'바깥 겹 검 N자루'. 주석도 정리 | `skillbar.js` `statpanel.js` `config.js` `skills.js` |
| 문서/검증 | README(「6-1」 전면 교체 외 관련 행) 갱신. `tools/verify/3_render_tiers.js` 가 옛 변수(`S3_N`)와 옛 단계 레벨(90/140)을 읽던 것을 `SB_N`·현재 단계(150/250)로 수정, `1` 의 '꽃잎' 문구 기대값 수정 | `README.md` `tools/verify/` |

**설계 결정(바꾸려면 여기부터):** ① '꽃처럼 보이지만 꽃은 아니다'를 **펼쳐지는 구도(겹겹이 활짝)는 유지하되 요소는 전부 Rising Slash 검**으로 해석했다. 더 '꽃'에서 멀어지길 원하면 `sbLayers`의 안쪽 겹(p0 .50/.95)을 낮춰 평평하게 하거나 안쪽 겹을 줄이면 된다. ② 피해 범위·타이밍·소리는 건드리지 않았다(`skills.js` 무변경) — 바깥 겹 검 끝이 `storm.tier.radius`에 닿는다. ③ 검 색은 새로 정한 것이 아니라 `render-skills.js` 의 Rising Slash 값을 복사했다(`SB_*`). Rising Slash 색을 바꾸면 `SB_*` 도 같이 바꿀 것. ④ 시전 말풍선(`callout`)·스킬 바 아이콘/색(`#7fe9ff` 하늘색)은 그대로 둠 — 붉은 계열로 맞추고 싶으면 `skills.js`(`startStorm`)와 `skillbar.js`(`SKILL_DEFS.stormBlade`).

**검증 방법(재현 가능):** 실제 Chromium(Playwright)으로 Lv.1·2·3·4 를 렌더해 스크린샷을 눈으로 확인(솟은 검 다발 → 펼쳐짐 → 활짝 → 모임. Lv.3 은 시간 고정 없이 실제 실행으로 발동 0.15/0.5/1.2/2.75초 시점 캡처, 덧셈 합성으로 주황색이 번지던 것을 일반 합성으로 수정, Rising Slash 칼과 나란히 비교해 팔레트 일치 확인). 수치 확인: 겹별 회전 방향 +/−/+/−, 바깥 겹 검 끝 도달 거리 200.2px ≈ Lv.3 반경 200px. 콘솔/페이지 오류 0건. 렌더 비용은 `tools/verify/3_render_tiers.js`(Lv.1 2.4ms → Lv.4 6.3ms). `tools/verify/1·2·4·5` 는 **원본과 수정본에서 결과가 동일**(실패 21 / 통과 50, 실패는 모두 이번 작업 이전부터 — 「8」 '검증 스크립트' 행).
⚠ 알려진 한계: ① **움직이는 모습을 영상으로 본 것이 아니라 정지 프레임·연속 프레임(40~50ms 간격)으로 확인**했다. 실제 60fps 체감(회전 속도·잔상의 길이)은 직접 플레이해서 `spinSpeed`·`SB_WHIRL`·잔상 장수로 조정할 것. ② 실기기 성능 미확인(「8」).

### 2026-12 (4차) — 자동공격 ON/OFF · 스킬 바(Q W E A S D) · 쿨다운/상세 UI
요청: ① 자동공격 on/off 탭 ② off 하면 QWEASD 로 스킬 사용 ③ 스킬 쿨다운과 상세 기능을 볼 수 있는 UI(자동공격 ON 일 땐 안 보임) ④ README 먼저 읽고, 끝나면 다음 AI용으로 갱신. (완성도 우선)

| 요청 | 한 일 | 주요 파일 |
|---|---|---|
| 자동공격 탭 | HUD `자동공격 ON/OFF` 버튼(`#atkBtn`), 저장 `autoAtk`(기본 ON). OFF 면 일반 공격과 확률 발동이 멈춤. 자동사냥과 연동(자동사냥 ON→자동공격 ON, 자동공격 OFF→자동사냥 OFF) | `hud.js` `runtime.js` `save.js` `main.js` `index.html` `config.js` |
| QWEASD 스킬 | `SKILL_BAR`(키 6개·슬롯 id)로 `Q`=Rising Slash, `W`=Storm Blade, E A S D 는 빈 슬롯. `manualCast(id)`가 습득/쿨다운 확인 후 기존 `castSkill`/`startStorm` 호출. `Storm Blade` 에 **수동 전용 쿨다운** `STORM_BLADE.cooldown`=6초 신설(`stormCd`). 키는 `e.code` 기준(한글 입력 OK) | `skills.js` `input.js` `config.js` |
| 스킬 UI | **`skillbar.js` 신설.** 하단 6칸 스킬 바(자동공격 OFF 일 때만 표시): 슬롯별 아이콘(SVG)·키 라벨·**쿨다운 부채꼴+남은 초**·잠김(Lv 표시)·지속 중 강조·시전/거부/쿨다운 종료 애니메이션. **상세**: 슬롯 hover 카드 + `상세` 버튼 전체 창(이름·단계·상태·설명·재사용 대기·피해(예상 수치)·범위·지속·다음 강화), 열려 있는 동안 실시간 갱신. 슬롯 클릭/터치로도 사용. 스탯 창 스킬 항목에도 수동 키·쿨다운 문구 추가 | `skillbar.js` `style.css` `index.html` `statpanel.js` |
| 문서/검증 | README 전반 갱신, `tools/verify/5_autoattack_skillbar.js` 추가 | `README.md` `tools/verify/` |

**설계 결정(바꾸려면 여기부터):** ① 요청의 '자동공격'은 **일반 공격 자동 + 확률 스킬 자동 발동 전체**로 해석했다(기존 `자동사냥`=자동 이동·추적과는 별개 버튼). OFF 에선 둘 다 멈춘다 → 일반 공격을 남기고 싶으면 `AUTO_ATTACK.offKeepsBasicAttack=true`. ② 자동사냥은 공격이 자동일 때만 의미가 있어 서로 연동시켰다. ③ Storm Blade 는 원래 쿨다운이 없었으므로 수동 사용용으로 6초를 **임의로** 정했다(자동 발동은 그대로 쿨다운 없음). ④ 스킬 바는 인벤토리 바로 위 고정(상점이 열리면 숨김). ⑤ 스킬 슬롯 6개 중 4개가 비어 있는 것은 이후 스킬 추가를 염두에 둔 것(「3-2」 8번).

**검증 방법(재현 가능):** 실제 Chromium(Playwright)으로 `tools/verify/5_autoattack_skillbar.js` — **38개 항목 전부 통과, 콘솔/페이지 오류 0건.** 기본 ON 에서 스킬 바 숨김·QWEASD 무반응·일반 공격/확률 발동 동작 · OFF 에서 스킬 바 표시·슬롯 6개·잠김/빈 슬롯 상태·일반 공격 0·확률 100% 여도 자동 시전 0회(`castSkill` 래핑으로 횟수 측정) · Q 시전(Lv.2 칼 9개·쿨다운 ≈1초·슬롯 cd 표시)·쿨다운 중 재입력 무시·쿨다운 후 재시전 · W 시전(쿨다운 ≈6초·지속 중 표시·위치 고정)·한글 입력 상태 W · E A S D 무반응 · 슬롯 클릭 · 상점 열림 중 무시 · 새로고침 후 OFF 유지 · hover 카드/상세 창 내용·실시간 갱신·닫기/ESC · 상세 창 열린 채 ON 으로 전환 시 숨김 · 자동사냥 연동 · `offKeepsBasicAttack` · 390px 터치(레이아웃·탭 시전). 기존 검증 ①②④도 재실행해 회귀 없음(③은 측정용). 스크린샷(쿨다운 중 바·hover 카드·상세 창·모바일)을 눈으로 확인하고 상점이 열릴 때 스킬 바가 비쳐 보이던 것을 숨김 처리로 고침.
⚠ 알려진 한계: 「8」의 4차 항목(수동 모드 밸런스 미확인 · Lv10 미만 OFF 시 공격 불가 · 실기기 터치/동시 입력 미확인) 참고. 소리는 이번 작업에서 새로 추가한 것이 없다(기존 `slash`/`levelup`/스킬 타격음 재사용).

### 2026-12 (3차) — Storm Blade 범위 단계 시스템 · 인벤토리 6칸
요청: ① Storm Blade도 Rising Slash처럼 일정 구간마다 스킬 범위가 확장되는 업그레이드 시스템 ② 인벤토리를 6칸으로 ③ README 먼저 읽고, 끝나면 다음 AI용으로 갱신.

| 요청 | 한 일 | 주요 파일 |
|---|---|---|
| Storm Blade 단계 | `STORM_BLADE.upgrades`(Lv50/90/140 → Lv.2/3/4: **반경 150→200→260→330px**, 꽃잎 8→10→12→14장). 항목에 `blades`·`coefficient`·`duration`을 쓰면 그 단계부터 바뀌고 생략하면 앞 단계 값 유지. `stormTierAt/stormTier/stormTitle/nextStormUpgrade` 신설(Rising Slash의 `skillTierAt` 방식). 발동 시 단계를 `storm.tier`에 스냅샷 → **피해 범위(`stormHit`)와 그리기가 같은 값**을 읽음. 이미 켜진 폭풍은 도중 레벨업해도 그 발동은 유지, 재발동 때 새 단계 적용 | `config.js` `skills.js` |
| 단계 연출 | 반경·꽃잎 수를 `storm.tier`에서 읽도록 변경. 단계가 오르면 불씨/꽃잎 조각도 늘어남. 발동 말풍선이 `Storm Blade Lv.N`으로 표시 | `render-storm.js` `skills.js` |
| 알림·표시 | 레벨업 시 `Storm Blade Lv.N 강화!` 토스트·말풍선(Rising Slash 강화와 같은 레벨에 겹치면 말풍선을 위로 띄움 — `callout(txt, col, dy)`). 스탯 창에 현재 단계·반경(px·칸)·꽃잎 수·다음 강화 레벨/최대 단계 표시 | `combat.js` `statpanel.js` |
| 인벤토리 6칸 | `INV_SIZE` 7→6, 슬롯 폭 계산 `/7`→`/6`(+주석). **옛 7칸 저장 보존:** 불러올 때 같은 칸 유지 → 6번 칸 밖은 같은 아이템 스택에 합침 → 빈칸 → 그래도 남으면 발밑 바닥에 내려놓고 토스트 안내(이전엔 `slice(0, INV_SIZE)`로 7번째 칸이 조용히 사라질 뻔함) | `config.js` `inventory.js` `style.css` |
| 문서/검증 | README 전반 갱신, `tools/verify/` 검증 스크립트 4개 추가 | `README.md` `tools/verify/` |

**설계 결정(바꾸려면 여기부터):** ① 단계 레벨(50/90/140)과 반경(150/200/260/330)·꽃잎 수는 **임의로 정했다**(Rising Slash가 30/60/100이고 Storm Blade 습득이 Lv20이라 그보다 뒤로 간격을 벌림) → `STORM_BLADE.upgrades`만 고치면 된다. ② 범위가 커지는 만큼 피해 총량은 그대로(계수 불변) — 맞는 적이 늘어날 뿐이다. 단계별로 계수를 올리려면 항목에 `coefficient` 추가. ③ 발동 시점 단계 스냅샷(`storm.tier`)을 쓰는 이유: 도중에 피해 범위와 그림이 서로 달라지는 것을 막기 위해. ④ 옛 7칸 저장의 넘치는 아이템은 로드 시점에 저장하지 않는다(「7. 주의사항」 인벤토리 항목).

**검증 방법(재현 가능):** 실제 Chromium(Playwright)으로 로컬 http 서버의 `index.html`을 열어 `tools/verify/`의 4개 스크립트(**33개 항목 전부 통과, 페이지/콘솔 오류 0건**) — `stormTierAt` 경계값(19/20/49/50/89/90/139/140) · 단계별 실제 피해 반경(가짜 몬스터를 반경 안/경계/밖에 두고 `stormHit` → 안·경계 O, 밖 X, Lv.1~4 모두) · Lv49→50 레벨업 토스트 `Storm Blade Lv.2 강화!` · 발동 중 레벨업 스냅샷(150→150→200) · 스탯 창 문구 · Rising Slash 단계 회귀 없음 · 이펙트 ON일 때 Lv.4 시전 직후 칼 25개 / OFF일 때 0개 · 자연 발동(확률 100%로 올려 몬스터 93마리 처치) · 옛 7칸 저장 시나리오 5종(7스택→바닥 보존 / 같은 아이템 합치기 / 빈칸으로 이동 / 문자열 옛 방식 / 6칸 이하 정상) · 가득 찬 상태에서 Z 줍기 거부→한 칸 비우면 성공 · 390px 폭 레이아웃 · 새로고침 후 6칸 저장. Lv.1·Lv.4 화면은 스크린샷을 눈으로 확인(발동 말풍선 `Storm Blade Lv.N`, 반경에 맞는 꽃 크기, 범위 안 몬스터 피격 표시).
⚠ 알려진 한계: ① **Lv.2·Lv.3 화면은 스크린샷을 직접 눈으로 보지는 않았다**(렌더 오류 없음·면 개수·비용만 확인). ② 실기기(특히 저사양 모바일) 체감 성능은 확인하지 못했다 — 소프트웨어 렌더 기준 Lv.4가 Lv.1의 약 2배 비용(「8」 참고). ③ 저장 호환 테스트는 `addInitScript`로 옛 저장값을 주입해 확인했다(실제 사용자 브라우저에 남아 있던 데이터로 해본 것은 아님). ④ Storm Blade Lv.2·3·4의 전투 밸런스(범위 확대 체감)는 수치만 정했을 뿐 직접 플레이해 보지 못했다.

### 2026-12 (2차) — Rising Slash 이름 정리 · 스킬 타격음 10종 · 스킬 이펙트 ON/OFF
요청: ① 스킬명을 `Rising Slash`로 ② 스킬마다 어울리는 타격 효과음을 소리1~소리10까지 만들어 압축파일에 첨부(사용자가 고를 예정) ③ 스킬 이펙트를 끌 수 있는 기능 ④ README 먼저 읽고, 끝나면 갱신.

| 요청 | 한 일 | 주요 파일 |
|---|---|---|
| 이름 | UI·코드의 스킬명(`SKILL.name`)은 **이미 `Rising Slash`** 였고, 남아 있던 한글 주석 `라이징슬래시` 2곳만 `Rising Slash`로 바꿈. 이제 프로젝트 전체에 한글 표기 없음 | `render-skills.js` |
| 타격음 10종 ×2 | 스킬마다 10개씩 합성(Rising Slash=묵직/날카로움/균열/살/불꽃/수정/일본도/아케이드/2연타/어둠, Storm Blade=쇳소리/회전윙/3연타/차임/바람/스크레이프/소프트쿵/전기/꽃잎/징). Storm Blade는 초당 여러 번 반복되므로 0.2~0.5초로 짧고 가볍게. 음량(RMS)을 스킬 안에서 맞춤. `sounds/sound_preview.html`로 게임 없이 들어볼 수 있음 | `sounds/` `tools/make_sounds.py` |
| 소리 연결·선택 | `skillsound.js` 신설: `playSkillHit()`. `소리` 패널에 스킬별 선택 상자 + ▶ 미리듣기(저장 `rsSnd`/`sbSnd`). 0=기존 hit, 파일 실패 시 hit로 폴백. `skills.js`의 스킬 피해 `play('hit')` 2곳을 교체 | `skillsound.js` `skills.js` `index.html` `style.css` `config.js` `save.js` |
| 이펙트 ON/OFF | HUD `이펙트 ON/OFF` 버튼(`#fxBtn`), 저장 `skillFx`. 끄면 스킬 연출·스킬 흔들림·스킬 버스트만 생략(규칙은 「7. 주의사항」). HUD 버튼이 많아져 `.actions`에 `flex-wrap` 추가 | `hud.js` `runtime.js` `skills.js` `main.js` `style.css` `index.html` |

**설계 결정(바꾸려면 여기부터):** ① 이펙트를 꺼도 스킬 이름 글자는 남긴다(`SKILL_FX.keepCalloutOnOff`) — 스킬이 발동했는지 알 수 있게. 싫으면 false. ② 타격음 기본 번호는 1로 두었다(고르기 전에도 새 소리가 나게). ③ 스킬 타격음이 '기존 hit를 대체'하며, 발동음(`slash`/`levelup`)은 유지.

**검증 방법(재현 가능):** 이번엔 jsdom 대신 **실제 Chromium(Playwright)** 으로 `index.html`을 file://과 로컬 http 서버 양쪽에서 열어 확인했다 — 이펙트 ON일 때 칼 25개·Storm 생성 / OFF일 때 칼 0개인데도 몬스터 체력은 줄어듦(피해 유지) / 저장·새로고침 유지 / 선택 상자 11개 옵션·저장 / wav 로딩 실패 0 / 스킬 피해 시 선택한 파일의 `playing` 이벤트 발생 / 파일 실패 시 예외 없이 폴백 / 콘솔 오류 0건 / http에서 WebAudio 디코딩 성공 / 모바일 폭(390px)에서 HUD·패널 배치. 스크린샷으로 ON/OFF 화면 비교.
⚠ 알려진 한계: ① **소리를 귀로 들어보지는 못했다**(수치·스펙트럼만). ② 헤드리스 Chromium의 file:// 환경에서 새로고침 뒤 localStorage가 간헐적으로 비는 현상이 있었으나(로컬 http에서는 12/12 정상), 게임 코드에는 저장을 지우는 곳이 없어 테스트 환경 문제로 판단. 실제 브라우저에서는 정상일 것으로 보이나 확인하지 못함. ③ 실제 기기의 체감 성능·iOS 재생은 확인하지 못했다.

### 2026-12 (1차) — 조작 정리 · Rising Slash 단계/방향 · Storm Blade 3D
요청: ① WASD 이동 삭제 ② Storm Blade를 꽃처럼 회전하는 3D로 화려하게 ③ 일정 레벨에 스킬 범위 업그레이드(Rising Slash Lv.1→Lv.2) ④ 모든 상호작용을 Z로 ⑤ Rising Slash를 바라보는 방향으로.

| 요청 | 한 일 | 주요 파일 |
|---|---|---|
| WASD 삭제 | `keys`에서 WASD 제거, 이동 계산은 방향키만. (E/F 상점 키도 같이 제거) | `input.js` `main.js` |
| Z 상호작용 | `interact()`: 상점 열림→닫기 / 바닥 아이템 줍기(`PICK_RANGE` 70px, 꾹 누르면 연속) / 상점 근처→열기. 줍기가 인벤토리 가득이면 상점 열기로 넘어가 정리 가능. 마우스 클릭 줍기·상점 열기 제거(터치만 보조). 버튼 문구 `상점 열기 (Z)` | `input.js` `inventory.js` `index.html` `style.css` |
| 스킬 단계 | `SKILL.upgrades`(Lv30/60/100 → Lv.2/3/4: 3×3, 3×5, 5×5). 레벨업 시 `Rising Slash Lv.N 강화!` 토스트·말풍선. 스탯 창에 현재 범위/다음 강화 표시. 스킬 이름을 `Rising Slash`로 통일 | `config.js` `skills.js` `combat.js` `statpanel.js` |
| 바라보는 방향 | 가장 가까운 적/가장 많이 맞는 방향 로직(`bestDir`, `snapDir`) 삭제 → `facingVec(player.dir)`. 자유 각도로 발사하고 예고칸도 그 각도로 회전. `facingSnap`으로 4/8방향 고정 가능 | `skills.js` `render-skills.js` `config.js` |
| Storm Blade 3D | 평면 2D 칼날 → 3D 칼날 연꽃으로 교체(`render-storm.js` 신설, 「6-1」). 옛 `drawStormFloor/drawStorm`은 `render-skills.js`에서 제거(이름·호출부 `main.js`는 그대로) | `render-storm.js` `render-skills.js` `index.html` |
| 문서 | README 정정(MAP.md→README.md, 없는 README.txt 행 삭제, 낡은 「알려진 불일치」 정리), `audio.js` 머리 주석 수정, `index.html` 주석 잔재 제거 | `README.md` `audio.js` `index.html` |

**설계 결정(바꾸려면 여기부터):** 범위 단계 수치(Lv30/60/100, 3×3 → 3×5 → 5×5)는 임의로 정했다 → `SKILL.upgrades`만 고치면 됨. 방향은 자유 각도가 기본이라 대각선 발사 시 몬스터 격자와 어긋날 수 있다 → 싫으면 `facingSnap: 4`.

**검증 방법(재현 가능):** 브라우저 없이 `jsdom` + `canvas`(node-canvas)로 `index.html`의 스크립트를 순서대로 실행해 확인했다 — WASD 무반응/방향키 이동, 단계별 칼 개수(1×3=3, 5×5=25), 시전 각도(`swords[0].ang`), Z 줍기·상점 열기/닫기·멀면 무반응·E/F 무반응, 통합 프레임 실행 중 오류 0건. Storm Blade 는 `render-storm.js`를 node-canvas에 따로 그려 PNG로 개화/회전/오므림 단계를 눈으로 확인했다.
⚠ 실제 브라우저에서의 체감(성능)과 소리는 이 환경에서 확인하지 못했다.

- **Storm Blade 업그레이드 옵션 확장 + 스킬 타격음 고정:** `STORM_BLADE.upgrades` 각 단계에 `spinSpeed`(회전 속도)·`tickRate`(초당 피해 횟수) 추가(생략하면 앞 단계 값 유지; `stormTierAt`이 tier 에 담음, 발동 시점 스냅샷). `skills.js`(startStorm/stormHit/updateStorm)·`render-storm.js`(sbOmega)가 `storm.tier` 값을 사용, 스킬 바 상세·스탯 창에 표시. 스킬 타격음은 두 스킬 모두 소리1로 고정하고 소리 패널의 선택 상자·`SKILL_SFX`·저장키(`rsSnd`/`sbSnd`) 제거.


### 2026-12 (9차) — 스킬 키 QWE/ASD · 구역왕 부활시간 · 구역왕 레어템 드랍
요청: ① 스킬 키를 UI(3×2 슬롯)와 맞게 Q W E / A S D 로 ② 구역왕 부활시간을 config.js 에서 조정 ③ 구역왕마다 레어템 드랍(드랍률·수치는 config.js).

| 변경 | 내용 | 파일 |
|---|---|---|
| 스킬 키 | `SKILL_BAR.keys` = `KeyQ KeyW KeyE KeyA KeyS KeyD` (윗줄 QWE · 아랫줄 ASD). 슬롯 라벨은 키 이름에서 자동 생성. 이동은 방향키뿐이라 A S D 와 충돌 없음 | `config.js` `input.js` |
| 부활시간 | `KING_RESPAWN`(구역 1~9, 초) · `NORMAL_RESPAWN`(일반 몬스터, 초). `damageMonster` 가 읽음 | `config.js` `combat.js` |
| 레어 드랍 | `KING_DROP.items[구역]` = `{name, dropRate, reqLevel, atk, atkSpeed, moveSpeed, sell, enhCost, color}`. `config.js` 끝에서 `WEAPONS['kingdrop1'~'kingdrop9']`(`rare:true`)로 등록 → 자동 장착·강화·판매·바닥 줍기가 일반 검과 동일. 구역왕 처치 시 `dropRate` 확률로 `spawnDrop` + 토스트. 상점 구매 목록(`shop.js`)에서는 `rare` 제외 | `config.js` `combat.js` `shop.js` |

※ 레어템 id(`kingdrop1`~)를 바꾸면 이미 저장된 인벤토리의 아이템이 사라지니 이름·수치만 고치세요. `game.js` · `render.js` 는 index.html 에서 로드하지 않는 옛 파일이라 수정하지 않았습니다.


- **(수정) 로비/드랍 변경:** 로비 카드 좌클릭 즉시 시작 · 게임 중 `로비` 버튼 "정말?" 확인 삭제 · 썩은 숲 몬스터의 `+1 골드` 드랍 삭제(`combat.js`). `config.js` 의 `gold1` 아이템 정의는 기존 저장 호환을 위해 남겨 둠.

### 2026-12 (7차) — 플레이어 리디자인 · 초상화 폴더 · 기사 기본공격 이펙트
- **플레이어 리디자인** (`render-player.js` 전면 교체): 기사·궁수·마법사 모두 더 크고 디테일하게. 크기는 파일 맨 위 `PLAYER_SCALE`(기본 1.4, 바꾸면 `combat.js` 의 `SLASH_FX.radius` 도 비슷한 비율로) 한 줄로 조절. 충돌·사거리(`PLAYER_R`)는 그대로라 게임 규칙은 안 바뀜. 기사는 방패 · 3겹 어깨갑옷 · 깃털 투구 · 룬 검, 궁수는 활/화살통/두건, 마법사는 마법진 · 마법책 · 떠다니는 구슬 지팡이.
- **초상화 폴더**: `portraits/knight.png · archer.png · mage.png` 를 같은 이름으로 덮어쓰면 로비 카드와 하단 UI 초상화가 바뀜 (`portraits/README.txt` 참고). 파일이 없으면 임시 SVG 로 자동 대체. 폴더 이름은 `config.js` 의 `PORTRAIT.dir`, 모두 한 장 공용은 `PORTRAIT.src`. 들어 있는 3장은 임시 그림.
- **버그 수정**: 기존 기사 초상화 SVG 의 gradient id 접두어 누락으로 배경·갑옷 색이 안 칠해지던 문제.
- **기사 기본공격 이펙트** (`combat.js` `SLASH_FX` · `render-fx.js` `drawSlashArc/drawSlashHit`): 좌↔우 번갈아 베는 초승달 궤적 + 타격 섬광/충격 고리/불꽃, 3타째는 두 번 베는 마무리 일격(더 큼 + 화면 흔들림). 무기 색이 반영됨. 이펙트 OFF 버튼으로 끄면 예전 효과만 나옴. 허공 공격(Z)에도 궤적이 나옴. 공격할 때 적 쪽으로 몸을 돌리지는 않음(바라보는 방향 그대로 벰). 미리보기: `tools/slash_preview.html`.

### 2026-12 (스킬 소리 폴더 변경)
- 스킬 타격음을 **`sounds/skills/rising_slash.wav` · `sounds/skills/storm_blade.wav`** 에서 재생하도록 변경(`skillsound.js` `SKILL_SOUND[kind].file`). 옛 `소리1~10.wav` 폴더 방식은 삭제됐고, 위쪽 옛 기록의 `sounds/<폴더>/소리N.wav` 설명은 더 이상 해당 없음. 소리를 바꾸려면 두 wav 를 같은 이름으로 교체. 파일을 못 읽으면 기존처럼 `hit` 소리로 대체. `sounds/sound_preview.html` 은 두 파일만 듣는 간단한 페이지로 교체, `tools/make_sounds.py` 는 옛 방식용이라 쓰지 않음.

### 2026-12 (16차) — 폭풍의 눈 즉사 · 폭풍 비주얼 리디자인 · 재료 드랍
- **폭풍의 눈:** 중앙 눈(`BIYEON_AI.eye.eyeRadius`)에 닿으면 즉사(`killFrom` 이후, 그로기 중엔 안전). 끌림이 눈 가장자리에서 멈추지 않고 중앙까지 끌고 감(`boss.js updateEye`). 
- **비주얼:** `render-bossfx.js` 상승 기류(경고 줄무늬·폭풍 장판·솟는 입자·번개·빛의 벽)와 폭풍의 눈(바닥 소용돌이·즉사 코어·회오리 기둥·먹구름) 새로 그림. 저사양 모드에서 입자 감소.
- **재료 드랍:** `config.js MATERIAL_DROP` — 슬라임/멧돼지/늑대 5%(점액·가죽·발톱), 비연 처치 30% 부러진 수리검(재료, 장비 아님). 아이콘은 `inventory.js MAT_ART`.

### 2026-12 (16차) — 비연방 자동사냥 잠금 · 플레이어 사망/부활 · 부러진 수리검 새 그림
- **사망/부활:** HP 0 → 쓰러지는 모션 → 암전 → 비연전 종료 후 **1번 맵(초원의 숲) 드워프 상점 앞**에서 HP 가득 부활. `playerhp.js`(`pdeath` `startPlayerDeath` `updatePlayerDeath` `respawnPlayer`), `render-player.js`(`drawPlayerDead` `drawDeathOverlay`), 시간·부활 맵은 `config.js` `PLAYER_DEATH`. 사망 중엔 이동·공격·스킬·상호작용·귀환 불가
- **부러진 수리검 그림:** 비연 발톱 곡도 모양으로, 칼날이 부러져 칼끝 조각이 떨어진 모습 (`inventory.js` `MAT_ART.shuriken`, 바닥 아이템도 같은 그림)
- **이름 변경 + 분류 딱지:** `닳은 수리검` → `부러진 수리검`(`config.js` `MISC_ITEMS.mat_shuriken`). 아이템 이름 옆에 `장비`/`재료` 딱지(`inventory.js` `itemCat` `catTag`, `style.css` `.cat`) — 아이템 메뉴 제목 · 칸 툴팁 · 상점 구매/판매/강화 목록

- **아이템 상세 카드(`inventory.js` `itTip`, `style.css` 맨 아래):** 장비칸·가방 칸에 **마우스를 올리면** 스킬 바 카드와 같은 모양의 카드. 장비 = 공격력(강화 반영 + 기본값)·공격/이동 속도·필요 레벨(부족하면 빨강)·강화 단계·다음 강화(공격력·성공률·비용)·장착 상태(자동 장착 중/가방이라 미장착/레벨 부족/더 강한 무기 장착 중)·판매가. 재료·기타 = 설명·보유 수·판매가(개당 + 합계). 칸을 누르거나(메뉴) 드래그하면 카드는 닫힘, 아이템·장착이 바뀌면 떠 있는 카드도 갱신. 마우스 전용(터치는 기존처럼 탭 → 메뉴). 기존 브라우저 기본 말풍선(`title`)은 제거. 상점 목록에는 아직 없음.
- **경험치바:** 빨강 → **노란색**(`style.css .bar`), 글자는 `현재 / 필요 (37.3%)` 형식(`hud.js`, 소수 첫째 자리·내림). 최고 레벨은 `MAX`.
- **검증:** Playwright — 1~3구역 300마리 처치에도 포털 없음 · 4구역 정상 · 장비/재료/가방 카드 내용·위치 · 메뉴 열면 카드 닫힘 · 경험치 글자/색 · 오류 0건. `9_bell.js` 도 그대로 통과.

### 2026-12 (17차) — 필요 경험치 변화 설정
- **`config.js EXP_NEED`** 에 `ranges`(레벨 구간별 배율 `{from, mult}`) · `smooth`(true 면 구간 배율을 직선으로 이음) · `overrides`(특정 레벨만 직접 지정) 추가. 기본값은 전 구간 ×1 이라 예전 공식(30×레벨^1.5)과 똑같음.
- `stats.js` 에 `expMult(lvl)` 신설, `expNeed(lvl)` = overrides > 공식 × 구간 배율. `tools/exp_table.js` 로 표 확인.
- 검증: `tools/verify/10_biyeon_sound.js` (기본값 동일 · 계단 · smooth · overrides).

### 2026-12 (17차) — 비연의 수리검(레어장비) 조합 · 장비 등급(일반/레어)
- **비연의 수리검:** 상점 `조합` 탭에서 **끈적한 점액 20 + 멧돼지 가죽 20 + 늑대 발톱 20 + 부러진 수리검 3** 으로 조합(수수료 0 G). `config.js WEAPONS.sword_biyeon`(Lv20 · 공격력 2500 · 공속 +0.18 · 이속 +8 · 판매 60000 · 강화 50000, 모두 config 에서 조절). 상점 구매 목록에는 없음(`noShop`). 아이콘은 칼 대신 보라색 수리검(`inventory.js shurikenSVG`, `WEAPONS[].art`).
- **장비 등급:** `config.js WEAPON_GRADE` — `grade` 가 없는 모든 장비(상점 검·구역왕 레어검 포함) = **일반장비**, `grade:'rare'` = **레어장비(보라색)**. 딱지/이름/칸 테두리가 보라색(`inventory.js weaponGrade isRare itemCat catTag itemNameHTML`, `style.css .cat.eq.rare .rarename .slot.rare`).
- **조합 다재료 지원:** `RECIPES` 에 `needs:[{id,count},…]` 형식 추가(옛 `need/count` 도 그대로 동작). `shop.js recipeNeeds` · 조합 화면에 재료별 보유/필요 개수 표시(부족하면 붉은색).
- **이름 정리:** 구역왕 무기의 `rare:true`(=상점 미판매 의미) → `noShop:true` 로 변경 (등급 `grade` 와 혼동 방지).

### 2026-12 (17차 추가) — 비연의 수리검 아이콘 · 재료 드랍 알림 삭제 · 스킬 단계별 쿨타임
- **비연의 수리검 그림:** 별 모양 임시 아이콘 → **부러진 수리검과 같은 곡도 모양이 부러지지 않은 온전한 모습**(`inventory.js WEAPON_ART.shuriken`, 금·이 빠진 자국·녹 없음, 날 아랫면에만 보라 빛). 인벤토리·상점·툴팁·바닥 아이템 모두 같은 그림(`layersSVG`, `render-ground.js` 가 `WEAPON_ART` 도 그림). `WEAPONS[].art` 로 지정.
- **재료 드랍 알림 삭제:** `rollMaterialDrop` 에서 화면 글자(토스트·머리 위 `✦ 이름`)와 `levelup` 소리 제거. 이제 바닥에 떨어진 아이템만 보임. (구역왕 레어검 드랍 알림은 그대로)
- **스킬 단계별 쿨타임:** Rising Slash `SKILL.upgrades[]` · Storm Blade `STORM_BLADE.upgrades[]` 항목에 `cooldown`(초) 추가(생략하면 앞 단계 값 유지). 지금 값은 모두 1 로 기존과 동일. 스킬 바 카드(재사용 대기·다음 강화에 쿨타임 변화 표시)·스탯 창·실제 쿨타임(`skills.js tierAt`)에 반영.

### 2026-12 (17차 추가) — 비연전 상단 보스 체력바 + 초상화
- 초상화는 `biyeonArt`(render-boss.js)로 비연의 머리 부분을 한 번만 오프스크린에 구워 재사용(매 프레임 다시 그리지 않음). 크기·위치·초상화 자르는 범위는 `BOSS_HUD`.
- 오른쪽 위 확대 슬라이더와 겹치는 좁은 화면에서는 슬라이더 아래로 자동으로 내려감. `index.html` 에 스크립트 추가, `main.js frame()` 끝에서 `drawBossHud()` 호출.
- 비연 머리 위의 기존 이름표·체력바는 그대로 둠.

### 2026-12 (17차 추가) — 레벨당 공격력 +2% (곱연산)
- `config.js PLAYER_STATS.atkPerLevelMul`(기본 **1.02**) 추가. 최종 공격력 = (기본 + 처치 보너스 + 장착 무기) × 직업 배율 × **atkPerLevelMul^(레벨−1)** (`stats.js atkLevelMul` · `atkPower`). Lv.1 은 ×1, 1 로 두면 효과 없음. 기본 공격·스킬 피해·HUD·스탯 창(`× 레벨 보너스` 표시) 모두 `atkPower()` 를 쓰므로 한꺼번에 반영. 개발자 모드(DEV_MODE.atk)는 영향 없음.

### 2026-12 (18차) — 고블린 동굴 해골 (1단계: 소환 + 전체화면 장면)
- 고블린 동굴(2번 맵) 몬스터 처치 시 낮은 확률로 해골 소환(`config.js SKULL_REMAINS` — 확률·구역왕 확률·유지시간·글자 등), 해골 가까이서 **Z**(터치는 탭) → 해골이 흔들리며 **머리 위에 `해골을 두들겨본다...` 글자** + **브라우저 전체화면(F11)**(`skullFullscreen`, 비연 보스전과 같은 방식). 검은 화면 장면은 없음. 이후 내용은 아직 없음.
- 새 파일: `skull.js`(규칙·장면) · `render-skull.js`(맵 위 그림). 연결: `combat.js skullKill` · `input.js`(Z·탭) · `main.js`(updateSkull·drawSkull) · `style.css` 맨 아래 · `index.html` 스크립트 2줄.

### 2026-12 (18차) — 보스 네크로맨서 (고블린 동굴 6구역 위쪽)
- 6구역 위쪽 빈 공간에 서 있는 보스. 때려서 처치 가능(체력·골드·경험치는 6구역 몬스터 기준 배율, `config.js NECROMANCER`), 처치 후 120초 뒤 재등장. 구역 처치 보너스·포털 처치 수·종/해골 소환엔 안 셈. 공격 패턴·전용 드랍은 아직 없음.

### 네크로맨서 소환
- 고블린 동굴의 해골을 두들기면 그 맵 몬스터 전부가 무덤으로 바뀌고 네크로맨서가 등장(평소엔 없음). 네크로맨서는 상시 무적(노랑·빨강 교차 이펙트). 저장하지 않아 새로고침하면 원래대로.
- 네크로맨서 공격 패턴: 플레이어를 항상 추격, X 또는 Y 좌표가 맞으면 '수확'(플레이어 쪽 세로·가로 장판 예고 → 낫 내리치기, HP 4칸). 수치는 `config.js NECROMANCER.reap`.

### 2026-12 (19차) — 네크로맨서 공격 패턴 추가 (망령의 손아귀 · 영혼 흡수)
- **패턴 선택:** 쉬는 시간이 끝나면 수확(4) · 망령의 손아귀(3) · 영혼 흡수(2) 가중치 추첨(`necro.js necroPick`, `config.js NECROMANCER.pattern`). 직전 패턴은 가중치 절반, 속박 중엔 수확·손아귀 제외(피할 수 없는 연속기 방지).
- **망령의 손아귀(속박 장판):** 플레이어 발밑에 어두운 손 장판 → 0.55초 따라오다 고정 → 1.35초에 손이 움켜쥠 → 장판 안이면 1.7초 이동 불가(공격·스킬·귀환은 가능, 피해 없음). 풀린 뒤 1.6초 면역. 이동 차단은 `main.js`의 `rooted`. 수치 `NECROMANCER.grip`.
- **영혼 흡수(두더지):** 화면 안 기존 무덤 3곳에 초록 예고 → 묻혀 있던 몬스터 모습의 망자가 깨어남(정지) → 5초 안에 2번 때려 처치하지 못하면 영혼이 날아가 네크로맨서 체력 +5%/마리. 망자는 `targets`에만 들어가 기본공격·스킬·자동사냥이 통함(자동사냥은 망자 우선). 수치 `NECROMANCER.soul`.
- **`NECROMANCER.invincible`(기본 true = 기존과 동일):** 무적이면 체력이 항상 가득이라 회복이 체력바에 안 보임. false 로 하면 처치 가능 + 회복이 보임.
- 파일: `necro.js` · `render-necro.js` · `combat.js`(망자 피격 분기) · `main.js`(이동 차단·그리기 호출) · `config.js`. 검증 `tools/verify/11_necro_patterns.js`(전부 통과, 콘솔 오류 0).

### 2026-12-16 — 네크로맨서 필살기 '영혼 대폭발'
- **흐름:** 맵 중앙으로 이동(1.6초) → 모든 무덤이 붉게 빛나고 영혼줄기가 나선형으로 오른손(심장을 든 손)에 빨려 들며 구체가 커짐(8초) → 대폭발(같은 맵이면 즉사). 화면 붉은 테두리 · 남은 시간 바 · 화면 밖이면 방향 화살표.
- **발동:** 등장 30초 뒤 처음, 이후 끝난 뒤 60초. 추첨(necroPick)과 별개로 우선. 시작할 때 손아귀·망자는 치움.
- **피하기:** 폭발 전에 맵 포털로 다른 맵에 가면 취소. 귀환은 같은 맵 상점이라 못 피함.
- **수치:** `config.js NECROMANCER.ult` · 규칙 `necro.js updateNecroUlt` · 그림 `render-necro.js drawNecroUlt/drawNecroUltHud`.
- **수정:** 머리 위 체력바를 빨강(비연과 같음)으로 · 그 밑에 필살기 쿨타임 바 · 쿨타임이 다른 패턴 중에도 흐르게 고침.

### 2026-12 — 네크로맨서 영혼 대폭발 개편 (안전구역 · 그로기 · 플레이어 사망 시 소멸)
- **안전구역:** 영혼 모으기(ultCharge)가 시작되는 순간 '지금 화면 안' 무작위 자리에 초록 원이 생김(`necroSafeSpot`). 폭발 때 그 안에 서 있으면 생존, 밖이면 즉사. 수치 `config.js NECROMANCER.ult.safe`(r · minDist · margin). 그리기 `drawNecroSafeZone`(render-necro.js) + 상단 안내 문구.
- **그로기:** 폭발 연출이 끝나면 `groggy` 단계(`ult.groggy.time` 초) — 제자리에서 무릎 꿇음(등장 때와 같은 자세, 끝나기 1.2초 전부터 일어섬), **무적 해제**(이때만 피해 가능, `dmgMul` 로 피해 배율). 끝나면 다시 무적 + 필살기 재사용 대기 시작. 기존 `ult.recover` 는 삭제.
- **사망 연동:** 플레이어가 쓰러지면(`startPlayerDeath`) `necroVanish()` — 네크로맨서가 `monsters`·`targets` 에서 빠지고 무덤이 된 몬스터가 원래대로 복구.
- **검증:** Playwright — 안전구역 밖 사망·소멸 / 안 생존·그로기·무적 해제·복귀, 콘솔 오류 0건.

### 2026-12 — 네크로맨서 움직임 개편
- 기존 직선 추격 삭제 → `necro.js necroMove` : 플레이어와 250~350px 유지(가까우면 물러나고 멀면 다가옴) + 옆으로 곡선 선회(방향·속도가 출렁이며 가끔 바뀜) + 가·감속. 맵 가장자리에선 반대로 돎.
- 몸 반응(`necroBody` · render-necro.js): 이동 방향으로 기울고(`move.tilt`) 잔상(`move.trail`).
- 쉬는 시간 ±30%(`necroRest`, `move.restJitter`), 가끔 멈춰서 노려봄(`stareEvery` · `stareTime`). 수치는 `config.js NECROMANCER.move` · `speed`(옛 `stopDist` 삭제).

### 2026-12 — 안전구역 지연 등장 · 소멸 시 몬스터 부활
- 안전구역이 영혼 모으기 시작 `ult.safe.delay`(기본 4.5초) 뒤에 생김(그 전엔 "안전구역이 곧 나타납니다" 표시). 자리는 그 시점의 화면 안 무작위.
- 네크로맨서가 소멸(플레이어 사망) **또는 처치**되면 `necroVanish()` — 무덤이 된 몬스터 전부 부활(위치 비교 대신 '다시 안 살아나게 묶인 몬스터' 전체 복구).

### 2026-12 — 무적 네크로맨서 타격 → 영혼 대폭발 대기 단축
- 무적 상태에서 때릴 때마다 `necroHitCut()`(necro.js)이 영혼 대폭발 재사용 대기를 `ult.hitCut`(기본 1초)만큼 줄임. `ult.hitGap`(.25초) 안의 연타·다단히트는 한 번으로 침. 등장·필살기·그로기 중엔 적용 안 됨. 피해 글자에 `⚡대폭발 -N초` 표시. 0 이면 끔.

### 2026-12-19 — 헬 게이트 시전 스킬 컷인 (네크로맨서 체력바 아래)
- 헬 게이트가 시작되는 순간(`necro.js hellGateStart`) 보스 체력바 바로 밑으로 `portraits/boss/necromancer-redeye.png` 일러스트 띠가 사선으로 펼쳐졌다가(0.38초) 유지(1.7초) → 접힘(0.4초). 붉은 눈 쪽으로 서서히 줌 · 시작 번쩍임 · 붉은 후광 · 오른쪽에 「헬 게이트 / HELL GATE」 글자.
- 새 파일 `render-necro-cutin.js`(그리기만), `main.js` 가 `drawBossHud` 다음에 `drawNecroCutin()` 호출, `index.html` 스크립트 1줄. 설정은 `config-necro.js NECROMANCER.hellgate.cutin` (`on · src · eye · h · gap · inSec · hold · outSec · sub`).

### 2026-12-19 — 헬 게이트 화면 흔들림 + 상태이상 아이콘 위치 이동
- **화면 흔들림**(`necro.js updateHellGate`): 시전 내내(`cast`) 화면이 계속 흔들리고 칸이 켜질수록 거세지며(기본 6 → 22px), 문이 열리는 순간(`open`) 30px 로 가장 크게 흔들린다. 발동 순간은 10px. 설정 `config-necro.js NECROMANCER.hellgate.shake = { on, start, cast, grow, open }` (`on:false` 면 예전의 짧은 흔들림만).
- **쇠약 · 부패 아이콘**(`render-necro-fx.js drawNecroCurseIcons`): 보스 체력바 아래 → **화면 왼쪽 아래, 하단 UI 바로 위**로 이동 (`canvas.js uiH` 기준이라 하단 UI 높이가 바뀌어도 따라감).

## 기사 양손 베기 (2026-12-23) — 그림만 변경
- render-knight.js: 공격 때 윗팔·아래팔·주먹·검 조각을 따로 만들어 양손으로 쥐고 대각선 베기 (자루는 두 손이 들어가게 늘림). 키 자세 `KEYS`(1 내려베기 / -1 올려베기), 팔꿈치는 IK. 칼끝 궤적 `drawTrail`, 타격 섬광 `drawImpact`.
- render-player.js: 베기 뒤 0.16초 복귀 자세(`knightSwingState`), 공격 중 대상 쪽 보기(그림만), 이펙트 OFF 에서도 좌우 번갈아 베기.
- 이펙트 OFF: 궤적·섬광 없음. 저사양: 궤적을 성기게, 불꽃 생략. 피해·사거리·시간·쿨타임·입력은 변경 없음.

## 기사 공격 모션 개선
- render-knight.js: 골반→가슴→머리→망토 시차 비틀기(띠 변형), 검 원근 길이, 기울어진 타원 궤적, 뒤 윗팔 앞뒤 순서. 시각만 변경.

## 기사 기본공격 범위 = 검 궤적
- combat.js `swordHits`: render-knight.js `KnightArt.sweep()`(27~65% 구간의 팔·검이 지나간 면)에 몬스터 몸이 닿으면 명중, 닿은 적 모두 피해. 원거리 직업·스킬은 그대로.
- 옛 원형 베기 궤적 연출 삭제.


## v11 — 기사 대쉬 모션 · 몬스터 간격
- 대쉬: 검을 한 손으로 앞을 향해 들고 두 팔을 교차로 크게 흔듦(render-knight.js `RUN_ARM`). 상체 숙임·보폭 증가, 망토·머리 지연, 속도선·흙먼지·잔상 강화(저사양 생략). 걷기·대기·공격 판정은 그대로.
- 검 조각 날밑 옆의 원본 손 부스러기 제거.
- 몬스터 간격 90 → 126px(config-map.js `MONSTER_LAYOUT`), 구역·맵 확대. 옛 저장 위치는 새 좌표로 환산.

## v12 — 맵 크기 원복 · 캐릭터 축소
- 몬스터 간격·맵 크기를 원래대로(MONSTER_LAYOUT spacing 1, edgePad 0). v11 에서 옮겨진 저장 위치도 자동으로 되돌림.
- 플레이어 그림 80%(config-map.js PLAYER_DRAW_SIZE). 사거리·공격 판정은 그대로.
