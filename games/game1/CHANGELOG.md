# 작업 기록 (CHANGELOG) — 초원의 사냥

> 기록된 순서 그대로 두었습니다(위쪽이 최신인 부분과 아래쪽이 최신인 부분이 섞여 있음). 필요할 때만 여는 문서입니다.
> **비연(비밀 던전 보스) 관련 기록은 `BOSS_NOTES.md`** 에 따로 모았습니다. 새 작업을 하면 일반 기능은 여기 맨 아래에, 비연 관련은 `BOSS_NOTES.md` 맨 아래에 추가하세요.

### 2026-12 (15차) — 저사양 모드 (모바일 렉 완화)
- **설정:** `config.js` `LOW_SPEC = { defaultOn:'auto', pixelRatio:1, fps:30 }`. `'auto'` = 터치 기기면 처음부터 켬, PC 는 꺼짐(저장값이 있으면 그걸 우선). 하단 UI `저사양 ON/OFF`(`#lowBtn`, `hud.js setLowSpec`)로 전환·저장(`K.lowSpec`, 공유 설정). 상태 변수 `lowSpec` 은 `canvas.js` 에 있음(`resize()` 가 쓰므로 가장 먼저).
- **켜면 줄어드는 것:** ①화면 해상도(`resize()` 의 dpr 를 `pixelRatio` 로 — 가장 큰 효과) ②초당 프레임 상한(`main.js frame()` 맨 앞에서 너무 이른 프레임 건너뜀) ③`ctx.shadowBlur` 전부 무시(`applyLowSpecCtx`) ④몬스터 세부 묘사(`fine=false`)·몬스터 후광 그라데이션·왕 후광 ⑤구역 빛 번짐·플레이어 빛 번짐·화면 가장자리 어둡게(vignette) ⑥타격 섬광 그라데이션→단색, 불꽃 14→4개, 데미지 글자 최대 10개 ⑦스킬 이펙트 자동 OFF(버튼으로 다시 켤 수 있음) ⑧귀환 연출 입자 26→8. **게임 규칙(피해·쿨타임·소리)은 그대로.**
- **그래도 느리면:** `pixelRatio` 0.75, `fps` 24, 게임 안 확대 슬라이더를 100% 이상으로(축소할수록 한 화면에 그리는 몬스터가 늘어남).

### 2026-12 (14차) — 샌드백 적 취급 · 귀환 B키 2초 시전 · 포털 화살표 삭제 · 개발자 모드
- **샌드백 = 적:** `config.js` `SANDBAG.asEnemy`(기본 true). 샌드백은 원래 기본공격·스킬엔 맞았지만 **자동사냥이 대상으로 안 삼았음**(`main.js` 가 `monsters` 만 훑고 `lockTarget.sandbag` 이면 매 프레임 풀었음). 이제 `targets`(몬스터+샌드백)에서 깃발 기준 가장 가까운 적을 고르고, 샌드백은 안 죽으므로 한 번 잡으면 계속 때림(DPS 측정용). 고정 대상 표시(`drawTargetMark`)도 샌드백에 나옴. `false` 로 두면 예전처럼 직접 때릴 때만 맞음. ⚠ 상점 근처에 깃발을 세우면 몬스터 대신 샌드백을 때림.
- **귀환 = B 키 + 2초 시전(롤 방식):** `config.js` `RETURN_HOME = { key:'KeyB', castTime:2, cooldown:3, offsetY:64 }`. `shop.js` `returnHome()` 은 이제 시전만 시작(`recall.on`), `updateRecall(dt)`(main.js `frame()` 맨 앞)가 시간을 쌓다가 `castTime` 이 되면 `finishRecall()` 로 순간이동. **취소 조건:** 이동(시작 위치에서 1.5px 초과) · Z 공격(`zAtk`) · 자동사냥 ON · 스킬 바 스킬 사용(`skillbar.js` → `cancelRecall`) · 버튼/B 다시 누르기. 취소는 재사용 대기 없음, **재사용 대기(`cooldown`)는 귀환이 끝난 뒤부터.** 시작할 때 자동사냥은 OFF. 시전 시간은 프레임 `dt` 누적이라 탭이 백그라운드여도 한꺼번에 끝나지 않음. 시전 중 버튼은 `귀환 1.4`(남은 초, 강조색), 끝난 뒤엔 `귀환 3`(대기, 비활성).
- **⚠ 가방 키 변경: `B` → `I`** (귀환이 B 를 가져감). `config.js` `BAG_KEY`('KeyI'), `input.js`, `index.html` 툴팁 수정. 귀환 키를 바꾸려면 `RETURN_HOME.key`.
- **귀환 연출 `render-recall.js`(신설):** 발밑 파란 마법진(반대로 도는 두 고리 + 안쪽으로 모이는 고리) · 점점 굵고 밝아지는 빛기둥 · 소용돌이치며 떠오르는 빛 알갱이 · 끝나기 직전 번쩍 · 발 아래 시전 바(`귀환 1.4s`). 끝나면 출발 자리에 빛이 솟구치고 도착 자리에 내려앉는 잔광 0.8초(`recallFx`). `main.js` 에서 바닥(`drawRecallFloor`)/플레이어 앞(`drawRecallFront`, `vis` 정렬)/잔광(`drawRecallFx`) 세 곳에서 호출.
- **포털 방향 화살표 삭제:** `render-dungeon.js` 의 `drawPortalHud` 함수와 `main.js` 호출 제거(맵 포털·비밀 던전 포털 모두). 포털 자체와 `Z : 이름` 안내 글자는 그대로.
- **개발자 모드:** `config.js` `DEV_MODE = { buttonEnabled, defaultOn, atk, atkSpeed, moveSpeed }`. 하단 UI 버튼 열의 `개발자 ON/OFF`(`#devBtn`, `hud.js` `setDevMode`)를 켜면 `stats.js` 의 `atkPower/atkSpeed/moveSpeed` 가 **직업 배율·최대치 제한 없이 config 값 그대로**를 돌려줌(`devOn()`). 상태는 공유 설정 `K.devMode` 로 저장, 런타임 값은 `runtime.js` `devMode`. `buttonEnabled:false` 면 버튼이 숨겨지고 저장된 ON 도 무시됨. 개발자 모드에서도 레벨·장비는 그대로이고 능력치 숫자만 덮어씀.
- **검증:** Playwright — 샌드백 자동사냥 DPS 측정, 개발자 모드 ON/OFF 값·저장, B 귀환 2초 후 이동, 이동/Z/스킬/재입력 취소, 상점 근처 거부, I 가방, 콘솔 오류 0건.

### 2026-12 (13차) — 맵 5개 분할 · 맵 포털
요청: 몬스터를 3종씩 끊어 맵 5개로 나누기(초원의 숲 / 고블린 동굴 / 거대 나무 숲 / 유적지 / 마왕성 입구), 다음 맵 포털은 맵 우측 끝.
- **구조:** 한 좌표계에 맵 5개 + 던전 맵을 `MAP_STRIDE`(맵 폭+800px) 간격으로 멀리 떨어뜨려 놓음(`world.js`). 맵 번호는 x 좌표만으로 정해짐(`mapAt`/`mapNow`). 구역·몬스터 번호(0~14)와 `config.js` 의 구역별 배열(`ZONE_HP` `KILL_ATK.cap` …)은 **그대로**(구역 i → 맵 `floor(i/3)`), 몬스터에 `map` 속성만 추가. 그래서 저장(처치 수 등)·스탯 창·던전 포털 설정은 모두 호환.
- **한 맵 =** 왼쪽 여백(GRID_X=260, 이전 맵 포털 x=90 / 도착 x=190) + 구역 3개(간격 GAP) + 오른쪽 여백(300, **다음 맵 포털 = 맵 오른쪽 끝에서 110px**). 높이는 기존과 같음. 상점·샌드백은 **맵마다 1개**(`귀환` 은 지금 맵의 상점으로 — 안 그러면 5번 맵에서 1번 맵까지 되돌아와야 해서). `SHOP`/`SANDBAG_POS` 는 getter 라 기존 코드(input/shop/render-shop)는 수정 없이 지금 맵 것을 씀.
- **보이는 범위:** `main.js` 가 지금 맵(던전이면 `DG_MAP`) 밖을 어둡게 칠하고 그 영역으로 `clip` → 최대 축소(50%)에서도 다른 맵이 안 보임. 플레이어·카메라·바닥 아이템 드롭(`inventory.js dropItem`)도 지금 맵 안으로 제한. 자동사냥은 **같은 맵 몬스터만** 대상.
- **포털(`maps.js`):** 오른쪽 끝 `다음 맵`(금색) · 2번 맵부터 왼쪽 끝 `이전 맵`(파랑, `MAP_PORTAL.backPortal=false` 로 끌 수 있음). Z(터치는 탭)로 이동, 도착하면 `resetMove()`(카메라 즉시·자동사냥 깃발 재설정)·저장. **마지막 맵(마왕성 입구)엔 다음 포털 없음.** 모양은 던전 포털 `drawPortal` 재사용, (화면 밖 포털 방향 화살표 UI 는 14차에 삭제됨.)
- **분위기:** `config.js MAPS[].tint`(바닥 덧칠 색) · `props`(바위/덤불/풀 종류). 하단 위치 글자 `맵 이름 · 구역 번호 · 구역 이름`, 스탯 창 처치 보너스 표는 맵별 소제목.
- **저장 호환:** `LAYOUT` → `maps5-v1`. 옛 `row15-v3-shop` 저장은 서 있던 구역이 속한 맵의 시작 지점으로 이전(그 외엔 1번 맵 시작). 위치 좌표 형식(px/py)은 그대로 — 맵은 x 로 판별.
- **검증:** Playwright 로 맵별 몬스터 3종·363마리, 포털 1→5 이동/도착 자리/연타 방지, 마지막 맵 다음 포털 없음, 이전 맵 복귀, 경계 이탈 불가(키 꾹), 귀환→현재 맵 상점, 자동사냥 같은 맵, 던전 입·퇴장·던전 안 귀환, 새로고침 복원, 옛 저장 이전, 페이지 오류 0 확인.
- ※ `tools/verify/*` 는 맵 분할 전 기준이라 일부 기대값(예: 위치·구역 번호)이 어긋날 수 있음. `ZONE_SLOTS` 상수는 삭제됨.

### 2026-12 (12차) — 가방(6x3) · 귀환 버튼 · Storm Blade 재소환 · Rising Slash 소리
- **장비칸 + 가방:** `config.js` 에 `EQUIP_SIZE`(6, 하단 UI 기존 3x2) · `BAG_COLS/BAG_ROWS`(6x3) · `BAG_SIZE`(18) · `INV_SIZE`(=24, 전체). `inv[0~5]` = 장비칸, `inv[6~23]` = 가방. **자동 장착은 장비칸의 무기만** 후보(`pickEquip`). 새 아이템(줍기·구매·조합)은 앞칸부터 채워지므로 장비칸 → 가방 순. 가방은 하단 `가방` 버튼 / **B 키**로 열고 닫음(ESC 로도 닫힘), `index.html` 의 `#bagPanel`, 스타일은 `style.css` 「12」. 칸끼리 **드래그**하면 옮기기·같은 아이템 합치기·다르면 맞바꾸기(`moveSlot`), 게임 화면에 놓으면 바닥에 떨어짐, 아이템 메뉴에 `가방으로/장비칸으로 옮기기`(`sendToGroup`). 옛 6칸·7칸 저장은 그대로 이어짐(저장 키·구조 호환). 상점 판매/강화/조합은 가방까지 포함해서 동작.
- **귀환 버튼:** 하단 `귀환`(`#homeBtn`) → `shop.js returnHome()` 드워프 상점 앞(`RETURN_HOME.offsetY`)으로 순간이동. 재사용 대기 `RETURN_HOME.cooldown`초(버튼에 남은 초 표시), 이미 상점 근처면 안 움직임, 던전 안이면 던전 정리 후 이동, 자동사냥은 OFF, 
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
| 직접 이동 | 방향키/조이스틱으로 움직이면 **자동으로 OFF**(`setAuto(false)` + 토스트 → 스킬 잠금도 해제). 깃발은 따라오지 않음(11차 중 한 번 따라오게 했다가 되돌림). 던전 입장·퇴장 때는 ON 유지(깃발만 새 자리로) | `main.js` `dungeon.js` |
| 저장 | 저장 키를 `autoAtk` → **`autoMode`**(공유 설정)로 교체 — 옛 값(대부분 1)을 이어받으면 시작하자마자 자동사냥이 켜져서. `AUTO_ATTACK.defaultOn` 기본값을 **false** 로 변경(켜진 채 저장했으면 다음 시작도 ON, 그때는 시작 위치가 깃발) | `save.js` `runtime.js` `config.js` |

**주의:** 위 표 이전의 「Auto Attack ON/OFF」·「자동사냥」 설명(2-3, 3, 7, 9차 등)은 통합 전 기준이라 ON/OFF 의 뜻이 다름 — 이제 한 스위치. `tools/verify/5_autoattack_skillbar.js` 는 `#atkBtn`·`toggleAutoAtk` 를 쓰므로 그대로는 실패함(수정 필요).
**검증:** Playwright — 기본 OFF·스킬 바 보임/잠금 없음 · OFF 에서 Z 허공 공격 · OFF 에서 `manualCast` 성공 · 버튼으로 ON(잠금 클래스·깃발 생성) · ON 에서 `manualCast`='auto'(막힘) · ON 에서 Z 허공 공격(대상 없을 때) · 대상 고정 유지(다른 몬스터를 깃발 위로 옮겨도 안 바뀜) · 방향키 이동 시 자동 OFF(잠금 해제) · Space 로 OFF/ON · 새로고침 후 ON 유지 — 콘솔 오류 0건.

### 2026-12 (10차) — 비밀 던전 포털
요청: 각 구역 몬스터를 n번 처치하면 구역 안 랜덤 위치에 포털 생성, Z 로 비밀 던전 입장 (구역별 필요 처치 수는 config.js).

| 항목 | 내용 | 파일 |
|---|---|---|
| 설정 | `SECRET_DUNGEON`: `killsNeeded`(구역별 처치 수 9개) · `countKing` · `portalSeconds`(0=무제한) · `mobCount` · `boss` · `hpMul` · `rewardMul` · `timeLimit`(0=무제한) | `config.js` |
| 포털 생성 | 그 구역 일반 몬스터(구역왕은 `countKing`) 처치 수가 `killsNeeded` 에 닿으면 그 구역 블록 안 랜덤 위치(가장자리 90px 제외)에 포털. 포털이 떠 있는 동안은 처치 수를 세지 않음. 하단 위치 글자에 `포털 12/30` · `포털 열림!` 표시, 화면 밖 포털은 가장자리 화살표+거리 | `dungeon.js` `render-dungeon.js` |
| 입장/퇴장 | 포털 70px 안에서 **Z**(`interact()` 에 이어 붙임 — 줍기 다음, 상점 앞). 터치는 포털 탭. 던전 안 '나가기' 포털에서 Z 로 퇴장 → 들어온 포털 자리로 복귀 | `input.js` |
| 던전 | 월드 오른쪽 `DG_ROOM`(world.js)에 방. 입장 시 그 구역 몬스터 `mobCount` 마리 + 구역왕(`boss`)을 `monsters`/`targets` 에 추가(`m.dg=true`, 부활 없음), 퇴장 시 제거. 체력 `hpMul`, 골드·경험치 `rewardMul`(`m.rw`, combat.js `mul`). 방 안에 가둠, 시간 초과 시 퇴장. 입장·퇴장 때 자동사냥 해제 | `dungeon.js` `world.js` `combat.js` `main.js` |
| 저장 | 포털·처치 수는 저장하지 않음(새로고침하면 처음부터). 던전 안에서 저장되면 위치는 들어온 포털 자리로 저장 | `save.js` |

**주의:** 던전 몬스터도 구역 처치 보너스(`KILL_ATK`)와 구역왕 레어템 드랍은 그대로 적용됨(포털 처치 수에는 안 들어감). 자동사냥 대상 선택은 던전 안/밖을 구분(`!!mo.dg !== dungeon.on`).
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
- **자동사냥 잠금:** 비연방(현장 보스전·던전 보스방) 입장 시 자동사냥 강제 OFF, 보스전 동안 켜기 불가(버튼·Space). 버튼은 `자동사냥 잠금` 표시. `hud.js` `autoLocked()` · `setAuto` · `toggleAuto`, `field.js`/`dungeon.js` 입장부, `style.css` `#autoBtn.locked`
- **사망/부활:** HP 0 → 쓰러지는 모션 → 암전 → 비연전 종료 후 **1번 맵(초원의 숲) 드워프 상점 앞**에서 HP 가득 부활. `playerhp.js`(`pdeath` `startPlayerDeath` `updatePlayerDeath` `respawnPlayer`), `render-player.js`(`drawPlayerDead` `drawDeathOverlay`), 시간·부활 맵은 `config.js` `PLAYER_DEATH`. 사망 중엔 이동·공격·스킬·상호작용·귀환 불가
- **부러진 수리검 그림:** 비연 발톱 곡도 모양으로, 칼날이 부러져 칼끝 조각이 떨어진 모습 (`inventory.js` `MAT_ART.shuriken`, 바닥 아이템도 같은 그림)
- **이름 변경 + 분류 딱지:** `닳은 수리검` → `부러진 수리검`(`config.js` `MISC_ITEMS.mat_shuriken`). 아이템 이름 옆에 `장비`/`재료` 딱지(`inventory.js` `itemCat` `catTag`, `style.css` `.cat`) — 아이템 메뉴 제목 · 칸 툴팁 · 상점 구매/판매/강화 목록

### 2026-12 (16차) — 1~3구역 비밀 던전 비활성화 · 아이템 호버 상세 카드 · 경험치바 노란색 + %
- **1~3구역 비밀 던전 비활성화:** `config.js SECRET_DUNGEON.killsNeeded` 의 1·2·3구역 값을 `0` 으로(예전 값 30·40·5). 0 이면 그 구역은 처치 수를 세지 않고 포털이 안 열리며 위치 글자에도 `포털 n/N` 이 안 나옴. 4구역 이후는 그대로. ⚠ 비연의 종(`BIYEON_BELL`, bell.js)은 이 값과 무관하게 계속 나오고, 울리면 3구역 포털과 같은 비연 현장 보스전이 시작됨(`SECRET_DUNGEON.enabled` 는 켜 둬야 함).
- **아이템 상세 카드(`inventory.js` `itTip`, `style.css` 맨 아래):** 장비칸·가방 칸에 **마우스를 올리면** 스킬 바 카드와 같은 모양의 카드. 장비 = 공격력(강화 반영 + 기본값)·공격/이동 속도·필요 레벨(부족하면 빨강)·강화 단계·다음 강화(공격력·성공률·비용)·장착 상태(자동 장착 중/가방이라 미장착/레벨 부족/더 강한 무기 장착 중)·판매가. 재료·기타 = 설명·보유 수·판매가(개당 + 합계). 칸을 누르거나(메뉴) 드래그하면 카드는 닫힘, 아이템·장착이 바뀌면 떠 있는 카드도 갱신. 마우스 전용(터치는 기존처럼 탭 → 메뉴). 기존 브라우저 기본 말풍선(`title`)은 제거. 상점 목록에는 아직 없음.
- **경험치바:** 빨강 → **노란색**(`style.css .bar`), 글자는 `현재 / 필요 (37.3%)` 형식(`hud.js`, 소수 첫째 자리·내림). 최고 레벨은 `MAX`.
- **검증:** Playwright — 1~3구역 300마리 처치에도 포털 없음 · 4구역 정상 · 장비/재료/가방 카드 내용·위치 · 메뉴 열면 카드 닫힘 · 경험치 글자/색 · 오류 0건. `9_bell.js` 도 그대로 통과.

