# 파일 지도 (README) — 초원의 사냥

> **AI에게:** 이 문서만 읽어도 "무슨 작업에 어떤 파일이 필요한지" 알 수 있게 쓴 지도입니다.
> 사용자의 요청과 맞는 행을 **「3. 작업별로 필요한 파일」** 에서 찾아, 거기 적힌 파일만 요청/열람하세요.
> 파일을 새로 만들거나 역할이 바뀌면 이 문서도 같이 고쳐주세요.

## 1. 프로젝트 개요

- **무엇:** 브라우저에서 돌아가는 2D 캔버스 사냥 게임. 기사를 움직여 몬스터를 잡고, 골드·경험치로 성장한다.
- **실행:** `index.html` 더블클릭. 서버·빌드 도구 없음. 순수 HTML + JS + CSS.
- **구조:** 모듈(import)이 **아니다.** 모든 `.js`가 `<script>`로 순서대로 로드되며 **전역 변수·함수를 공유**한다.
  → 로드 순서가 중요하고, 이름이 겹치면 오류가 난다.
- **게임 내용:** **맵 5개**(13차) × 맵마다 구역 3개 = 15구역(11×11 몬스터), 구역 중앙에 구역왕, 맵마다 위쪽에 드워프 상점(구매/판매/조합/강화) + 샌드백. 맵: ①초원의 숲(슬라임·멧돼지·늑대) ②고블린 동굴(고블린·스켈레톤·좀비) ③고요한 해안가(거북이·리자드맨·바다뱀, 위쪽은 해안선과 바다) ④유적지(오우거·골렘·가고일) ⑤마왕성 입구(리치·데몬·드래곤). **비연의 수리검(레어장비·보라색)** 은 조합 탭에서 점액·가죽·발톱 각 20 + 부러진 수리검 3 으로 제작(장비 등급: `config.js WEAPON_GRADE`). **각 맵 오른쪽 끝 포털(Z)로 다음 맵**, 2번 맵부터 왼쪽 끝 포털로 이전 맵.
  자동 습득 스킬 2개 — **Rising Slash**(Lv10 습득, **Lv30·60·100에 범위 강화** → Lv.1~Lv.4, 플레이어가 바라보는 방향으로 발동), **Storm Blade**(Lv20 습득, 붉은 검이 사방으로 펼쳐져 빙글빙글 도는 연출, **Lv50·90·140에 범위(반경)·검 수 강화** → Lv.1~Lv.4, 발동한 자리에 고정). 자동 장착 인벤토리(**장비칸 6칸 + 가방 6x3**), 자동사냥, 구역 처치 시 공격력 영구 상승.
- **Auto Attack ON/OFF (4차, 8차에 이름·조작 변경):** HUD `Auto Attack ON/OFF` 버튼(`#atkBtn`) 또는 **Space 키**로 토글. **ON**(기본) = 기존처럼 일반 공격 자동 + 확률로 스킬 자동 발동, 스킬 바는 **안 보임**. **OFF** = 일반 공격·확률 발동이 멈추고 **`Z` 키(누르고 있으면 공격 속도대로 계속)가 기본 공격**이 되며, **스킬 바(Q W E / A S D 6칸)** 가 나타나 `Q`=Rising Slash, `W`=Storm Blade 를 직접 사용(E A S D 는 빈 슬롯). 스킬 바에 **쿨다운 표시**, 슬롯에 **마우스를 올리면 상세 카드**(8차에 `상세` 버튼·전체 창 삭제)(재사용 대기·피해·범위·다음 강화 등). 슬롯 클릭/터치로도 사용. 자세한 규칙은 「7. 주의사항」.
- **스킬 이펙트 ON/OFF:** HUD의 `이펙트 ON/OFF` 버튼. 끄면 Rising Slash·Storm Blade의 **화면 연출만** 생략(피해·소리·쿨타임은 그대로).
- **스킬 타격음:** 두 스킬 모두 `소리1.wav` 로 **고정**(선택 메뉴 삭제). 소리를 바꾸려면 `sounds/rising_slash/소리1.wav`, `sounds/storm_blade/소리1.wav` 파일을 교체.
- **조작:** 귀환 = **B**(2초 시전, 움직이면 취소) · 가방 = **I** · 개발자 모드 = 하단 `개발자` 버튼(config.js `DEV_MODE` 값으로 능력치 고정) · 이동 = **방향키**(또는 조이스틱). 대쉬 = **← 또는 → 두 번 누르고 유지**(`config.js DASH`, 키보드 전용). Auto Attack OFF 일 때 기본 공격 = **Z**, 스킬 = **Q W E / A S D**(한글 입력 상태에서도 같은 자리 키로 동작). **WASD 이동은 삭제됨.** 상호작용(상점 열기/닫기, 바닥 아이템 줍기) = **Z 키 하나뿐**(「7. 주의사항」 참고) — Z 로 할 상호작용이 없을 때만 기본 공격. **인벤토리 칸을 끌어서 게임 화면에 놓으면 그 자리 바닥에 떨어진다**(드래그 앤 드롭, 8차).
- **저장:** `localStorage` (gold, lvl, exp, px, py, layout, inv, kills, kingKills, sfxVol, bgmVol, **skillFx**(스킬 이펙트 ON=1/OFF=0), **autoAtk**(자동공격 ON=1/OFF=0))
- **언어:** 코드 주석·UI 문구 모두 한국어.

## 2. 파일 한눈에 보기

### 2-0. 캐릭터 로비 (9차 신설)
| 파일 | 역할 |
|---|---|
| `lobby.js` | 캐릭터 목록(`chars`)·생성/삭제·**`ACTIVE`(지금 캐릭터)**·`IN_LOBBY`·저장 키 `CK()`·`classDef()`·로비 UI·게임 중 `로비` 버튼(누르면 확인 없이 바로 저장 후 로비로 이동). 로비에서 **캐릭터 초상화 좌클릭 = 바로 게임 시작**. **config.js 바로 다음, save.js 앞에 로드.** 캐릭터별 저장 키는 `<id>:gold` 처럼 id 접두어(설정류 sfxVol/bgmVol/skillFx/autoAtk/zoom 은 공유). 옛 저장은 첫 실행 때 `기사` 캐릭터로 자동 이전. 로비 상태에선 `put()`이 저장 안 하고 `main.js` 가 루프를 시작하지 않음 |
| `config.js` `CLASSES` `CHAR_LIMIT` | 직업(기사/궁수/마법사) 배율·사거리·색, 캐릭터 최대 5개·이름 8자 |
| `portrait.js` | `portraitSVG(직업, id접두어)` — 로비 카드와 하단 초상화 공용 |
| `render-player.js` | 직업별 모양(`drawPlayerArcher` `drawPlayerMage`), `render-fx.js` 에 화살/마력탄(`shots`). **사망/부활 연출**(`drawPlayerDead` `drawDeathOverlay`) 포함 |
| `render-knight.js` | 기사 그림 `KnightArt`: 일러스트 조각에 관절을 붙여 조깅(기본 이동)·낮은 자세 질주(대쉬: 한 손 검을 앞으로, 두 팔 교차 흔들기 `RUN_ARM` · `runArms`, 공격과 `mixArms` 로 섞음)·양손 대각선 베기(키 자세 `KEYS` = 날밑·검 각도·비틀기 tw·검 원근 길이, 몸통 비틀기 `drawTorso`). 딛는 발 길이 = `cycle × duty` 라서 발이 안 미끄러짐. 대쉬 속도선·흙먼지·잔상, 망토·머리 지연(`knightMove.stream`)은 `render-player.js`(저사양이면 생략). 걸음 설정은 `GAIT`, 키는 `render-player.js` `KNIGHT_H`. 뛰기 모션은 대쉬(`player.running`) 때 켜짐 |
| `knight-art-data.js` | 기사 일러스트를 부위별로 자른 그림(자동 생성, 직접 고치지 않음) |
| `playerhp.js` | 플레이어 HP 칸 + **사망/부활 흐름**(`pdeath` `startPlayerDeath` `updatePlayerDeath` `respawnPlayer`, 설정 `config.js PLAYER_DEATH`) — 쓰러지면 1번 맵 드워프 상점 앞에서 부활 |
| `style.css` 「9」 | 로비 디자인 |

### 2-1. 화면/문서
| 파일 | 크기 | 역할 |
|---|---|---|
| `index.html` | 4KB | 화면 뼈대(HUD·상점 창·인벤토리·**스킬 바**·스탯 창·토스트 요소) + `<script>` 로드 목록 |
| `style.css` | 23KB | 모든 HTML UI의 디자인(HUD, 상점, 인벤토리, 아이템 메뉴, 스탯 창, 소리 패널, 강화 성공/실패 플래시, **「8」 Auto Attack 버튼·스킬 바·hover 상세 카드, 「6」 인벤토리 슬롯 드래그 고스트**) |
| `README.md` | | 이 문서 (파일 지도 + 주의사항). 구조가 바뀌면 고칠 것 |
| `CHANGELOG.md` · `BOSS_NOTES.md` | | **작업 기록**(일반 기능 / 비연 보스). 평소엔 안 열어도 됨. 새 작업 기록은 여기에 추가 |
| `sounds/` | 약 0.85MB | **스킬 타격음 wav 20개**: `rising_slash/소리1~10.wav`, `storm_blade/소리1~10.wav` (44.1kHz 16bit mono) + `sound_preview.html`(게임 없이 들어 보는 페이지, 더블클릭) |
| `sounds/biyeon/` | 약 5.5MB | **비연 소리 전부**: 효과음 23개 + `bgm.wav`(보스전 배경음악, 반복). 전부 임시 합성음 — 같은 이름으로 덮어쓰거나 `config.js BIYEON_SOUND` 의 `file` 이름만 바꾸면 교체됨. `preview.html` 로 들어 볼 수 있음 |
| `tools/make_biyeon_sounds.py` | 15KB | 위 임시 소리 합성 스크립트 (`python3 tools/make_biyeon_sounds.py sounds/biyeon`) |
| `tools/exp_table.js` | 2KB | 레벨별 필요 경험치 표 출력 (`node tools/exp_table.js 600 100`) — `EXP_NEED` 조정 후 확인용 |
| `tools/verify/10_biyeon_sound.js` | 8KB | 비연 소리·배경음악·필요 경험치 설정 검증 (Playwright) |
| `tools/make_sounds.py` | 12KB | 위 wav를 합성해 만드는 스크립트(numpy·scipy 필요, 외부 음원 없음). `python3 tools/make_sounds.py sounds` — 게임 실행에는 불필요, 소리를 고치거나 새로 만들 때만 사용 |
| `tools/verify/*.js` | 약 30KB | **브라우저 자동 검증 스크립트 7개**(⑦ `7_eye_of_storm.js` = 비연 필살기 검증)(Playwright+Chromium): ①Storm 단계 경계값·실제 피해 반경·레벨업 알림·스탯 창 ②인벤토리 6칸·옛 7칸 저장 이전 ③단계별 렌더/비용 측정+스크린샷 ④자연 발동·이펙트 OFF·저장 호환 ⑤**Auto Attack ON/OFF·스킬 바·Q/W 사용·쿨다운·hover 카드·Space 토글·Z 기본공격·드래그 앤 드롭·모바일**(⚠ B6·B7·C1 은 옛 수치 기대값이라 원본에서도 실패 — 범위 단계 수치를 고칠 때 같이 정리). 게임 실행에는 불필요. 실행법은 각 파일 맨 위 주석(로컬 서버 `python3 -m http.server 8765` 후 `node tools/verify/1_tiers_damage_stats.js`, 5번은 `node tools/verify/5_autoattack_skillbar.js`). 수치/구조를 바꾼 뒤 회귀 확인용 — **`STORM_BLADE.upgrades`나 `INV_SIZE`를 바꾸면 ①②의 기대값(150/200/260/330, 6칸)도 같이 고칠 것** |

### 2-2. 설정 · 데이터 (맨 앞)
| 파일 | 크기 | 역할 |
|---|---|---|
| `config.js` | 13KB | **게임 수치 전부.** 능력치, 최고레벨/경험치식(`EXP_NEED` + 레벨 구간별 지수 `ranges`(`{ from, power }`)·`smooth`·레벨별 `overrides`), 처치 보너스(KILL_ATK), 귀환(`RETURN_HOME`)·사망/부활(`PLAYER_DEATH`), 스킬(**SKILL**=Rising Slash: 발동확률·계수·`facingSnap`·**`upgrades`(레벨별 범위 단계)** / **STORM_BLADE**: 발동확률·계수·지속·반경·검 수·**회전 속도 `spinSpeed`**·**초당 피해 횟수 `tickRate`**·**`upgrades`(레벨별 반경/검 수/`spinSpeed`/`tickRate` 단계)**), 구역별 체력/골드/경험치, 샌드백, 음량 기본값, **`SKILL_FX`**(스킬 이펙트 기본 ON/OFF, 꺼도 스킬 이름 글자 유지 여부), **`AUTO_ATTACK`**(자동공격 기본 ON/OFF · OFF 에서도 일반 공격 유지 옵션) · **`SKILL_BAR`**(슬롯 키 6개 + 슬롯별 스킬 id), **`STORM_BLADE.cooldown`**(수동 사용 재사용 대기 6초). ※ 아이템 관련(인벤토리 `INV_SIZE`·장비 `WEAPONS`·등급·구역왕 레어 `KING_DROP`·강화 `ENHANCE`·조합 `RECIPES`·`MISC_ITEMS`·재료 드랍)은 전부 `config-items.js` 로 이동 |

### 2-3. 게임 규칙 (로직)
| 파일 | 크기 | 역할 |
|---|---|---|
| `save.js` | 2KB | 저장 키(`K` — `skillFx` `autoAtk` 포함), `state`(gold/lvl/exp/위치/처치수), `saveCore()`, `savePos()`, 헬퍼 `num` `put` |
| `skull.js` · `render-skull.js` | | **고블린 동굴 해골(18차)**: 처치 → 확률로 해골 소환 → Z 로 두들기면 머리 위 글자 + 브라우저 전체화면(`SKULL_REMAINS`). `bell.js` 와 같은 구조 |
| `tools/necro_preview.html` | | 네크로맨서 그림만 크게 확인하는 미리보기(더블클릭). `render-necro.js` 를 고치고 새로고침 |
| `necro.js` · `render-necro.js` | `NECROMANCER_NOTES.md` | **보스 네크로맨서(18차 · ★ 1페이즈 동굴 → 헬 게이트 → 2페이즈 스틱스 강 왕좌, 흐름은 `NECROMANCER_NOTES.md`)**: 고블린 동굴 6구역 위쪽에 서 있는 보스(`NECROMANCER`). 일반 몬스터 목록에 들어 있고 `m.nec` 로 구분 |
| `stats.js` | 2KB | 계산 함수: `atkPower` `atkSpeed` `moveSpeed` `expNeed` `killBonus` `weaponAtk` `enhCost` `enhChance` + 숫자 표기 `fmt` |
| `canvas.js` | 2KB | `cv` `ctx` `vw` `vh`, 화면 크기 맞춤 `resize()`, 잔디 타일 `grassPattern` |
| `runtime.js` | 1KB | 실행 중 값: `player`, 카메라 `camX/camY`, `floaters` `bursts` `sparks`, `auto`(자동사냥), `flag`, `autoTarget`, **`skillFx`**(스킬 이펙트 켜짐 여부), **`autoAtk`**(Auto Attack 켜짐 여부), **`zAtk`**(OFF 일 때 Z 누름 중) |
| `input.js` | 5KB | **방향키**(WASD 없음), 터치·마우스 조이스틱, **Z 상호작용 `interact()`**(상점 열기/닫기 → 바닥 아이템 줍기, 할 게 있었으면 `true`), **Auto Attack OFF 일 때 Z 로 할 게 없으면 `zAtk=true`(누르는 동안 기본 공격, `main.js` 가 읽음)**, **Space = `toggleAutoAtk()`**, **Auto Attack OFF 일 때 Q W E A S D → `useSkillSlot()`**(`SKILL_BAR.keys`, select/input 포커스 땐 무시), ESC(닫기). 마우스 클릭 상호작용 없음, 터치 기기만 탭 보조 |
| `zoom.js` | 3KB | **화면 확대/축소(7차 신설, 50~300%).** 휠 · `+ − 0` 키 · 오른쪽 위 조절 바(`#zoomCtl`) · 터치 핀치. 범위·단계는 `config.js` 의 `ZOOM_VIEW`. 상태 `zoom`/`zoomTarget` 은 runtime.js, 적용은 main.js |
| `hud.js` | 3KB | 레벨/경험치/골드 표시 `hud()`, 자동사냥 버튼(켜면 자동공격도 같이 켬), **Auto Attack 버튼 `#atkBtn`(`paintAtk` `setAutoAtk` `toggleAutoAtk` — 끄면 자동사냥도 같이 꺼짐)**, **스킬 이펙트 버튼 `#fxBtn`(`paintFx` `setSkillFx`)**, 알림 `toast()` |
| `inventory.js` | 11KB | 인벤토리 `inv`(**6칸**, 옛 7칸 저장 이전 처리 `invOverflow`), 아이템 헬퍼(`isWeapon` `itemDef` `itemName` `sellPrice`), 스택 처리 `addTo`/`takeAt`, **자동 장착 `pickEquip`**, 바닥 아이템 `ground`, **Z 줍기 `pickGroundNear`/`PICK_RANGE`**, 터치용 `pickGroundAt`, 아이템 메뉴, 공용 `refresh()`, `say()` |
| `shop.js` | 9KB | 드워프 상점: 탭 화면 `VIEWS`(buy/sell/craft/enhance), 동작 `ACTIONS`, 열기/닫기, 근접 시 버튼 표시, 강화 성공/실패 연출 |
| `combat.js` | 5KB | `damageMonster`(처치 보상·레벨업 + **Rising Slash/Storm Blade 습득·강화 알림**), `attackNearest`(기본 공격), 타격 이펙트 데이터 `addBurst`, 화면 흔들림 `shake`, 샌드백 DPS |
| `skills.js` | 9KB | **Rising Slash**(레벨 단계 `skillTierAt`/`skillTier`, 바라보는 방향 발동 `facingVec`→`castSkill`, 줄 판정 `skillRow`) · **Storm Blade**(단계 `stormTierAt`/`stormTier`/`stormTitle`/`nextStormUpgrade`, 소환 자리 고정, 발동 시점 단계를 `storm.tier`에 스냅샷) 발동/피해/갱신 `tryProcSkills`(**자동공격 ON 일 때만** 확률 발동) `updateSkill` `startStorm` `stormHit`, **수동 사용 `manualCast(id)`(+ Storm 쿨다운 `stormCd`)**. **`skillFx`가 꺼져 있으면** 칼 연출(`swords`)·타격 버스트·화면 흔들림을 만들지 않음(피해는 `pendingRows`/`stormHit`가 그대로 처리). 타격음은 `playSkillHit()` |
| `skillbar.js` | 11KB | **스킬 바 UI(4차 신설).** `SKILL_DEFS`(스킬별 아이콘·설명·상세 행·쿨다운 getter), 6칸 슬롯 생성, `useSkillSlot(i)`(키/클릭/터치 → `manualCast`), `updateSkillBar()`(매 프레임 쿨다운 부채꼴·남은 초 갱신, 값이 바뀐 슬롯만 DOM 수정), `syncSkillBar()`(Auto Attack ON 이면 바·카드 숨김), 슬롯 hover 상세 카드 `skTip`(떠 있는 동안 0.1초마다 갱신). `상세` 버튼·전체 창은 8차에 삭제. 규칙은 `skills.js`, 여기는 표시·입력 연결만 |
| `statpanel.js` | 5KB | "스탯" 버튼 창 `renderStats()` (스킬 행: Rising Slash/Storm Blade 현재 단계·범위·다음 강화 레벨) |
| `main.js` | 5KB | **매 프레임 루프 `frame()`**(이동→자동사냥→공격(**Auto Attack OFF 면 Z 누르는 동안만**)→스킬→스킬 바 갱신→그리기 호출) + 시작 코드. **항상 게임 로직 중 마지막에 로드** |

### 2-4. 소리
| 파일 | 크기 | 역할 |
|---|---|---|
| `audio.js` | 28KB | 효과음 `play(이름, 음량)`, 오디오 잠금 해제 `unlock()`, 코드로 합성한 배경음악 `startBGM`, 소리 패널(음량 슬라이더). ⚠ **9~16행 `SND_DATA`는 base64 덩어리 — 열람/수정 금지**(효과음: `slash` `hit` `kill` `levelup`). 17행 이후만 보면 됨 |
| `biyeonsound.js` | 7KB | **비연 소리.** `playBiyeon(이름, 배율)`(효과음, 파일 없으면 config `old` 로 대체) · `updateBiyeonSound(dt)`(main.js 가 매 프레임 — 보스전 동안 `sounds/biyeon/bgm.wav` 를 서서히 켜고 기본 배경음악은 `audio.js bgmDuck` 으로 줄임). 이름·음량·파일은 `config.js BIYEON_SOUND`. `skillsound.js` 다음에 로드 · **`stopBiyeonSounds()`**(비연전이 끝날 때 `field.js beginFieldOut` 이 부름 — 재생 중이던 비연 효과음·배경음악을 전부 즉시 멈추고, 하늘이 개는 동안 새 소리도 안 냄) · **`bsVol(이름)`**(로비 미리듣기에서 고른 소리별 음량 `localStorage biyeonVol` 이 `config.js` 의 `vol` 보다 우선) |
| `lobby-sound.js` | 5KB | **로비 '비연 소리 미리듣기'.** 재생 크기 = 소리별 음량 × 소리 패널 효과음/배경음 값 → **게임 안과 같은 크기**. 소리마다 음량 슬라이더(저장 → 게임에도 적용) · `효과음/배경음` 마스터(게임 소리 패널과 같은 저장값) · `음량 초기화`. 목록은 `config.js BIYEON_PREVIEW.files` |
| `render-field.js` | | 비연전 어둠·번개 + **비연전 내내 내리는 비**(`drawFieldRain`, 하늘이 어두워지면서 시작·개면서 그침. 설정 `config.js BIYEON_RAIN`) |
| `render-biyeon-fx3.js` | | **폭풍의 눈 허리케인 + 용오름** 이펙트(모양만). 바닥은 나선 비구름 띠가 눈으로 빨려듦, 중앙은 눈에서 하늘로 솟는 밧줄형 기둥. 설정 `config-biyeon.js BIYEON_FX.eye.hurricane` (`on:false` 면 예전 모양) |
| `skillsound.js` | 5KB | **스킬 타격음.** `playSkillHit(종류, 음량)`(종류 = `'risingSlash'` 또는 `'stormBlade'`), 고정 번호 `skillPick`(=소리1), `sounds/…/소리1.wav` 로딩(file://이면 `<audio>` 풀, http(s)이면 WebAudio 디코딩 병행). 파일을 못 읽으면 기존 `hit` 소리로 자동 대체. `audio.js` 다음에 로드 |

### 2-5. 그리기 (`render-*.js`) — 게임 규칙 없이 "모양"만 담당
| 파일 | 크기 | 주요 함수 | 그리는 것 |
|---|---|---|---|
| `render-util.js` | 2KB | `swordPath` `drawCrown` `eyes` | 공용 도형 헬퍼 (다른 render-*가 사용) |
| `render-ground.js` | 7KB | **`THEME`**, `drawGround` `drawTargetMark` `drawFlag` `drawGroundItems` | 구역별 이름·색, 바닥/구역 테두리/라벨, 장식물, 자동사냥 깃발, 바닥 아이템 |
| `render-shop.js` | 5KB | `drawShopFloor` `drawDwarf` `drawShop` | 상점 앞마당, 드워프, 상점 건물 |
| `render-monsters.js` | 30KB | `drawMonster` `drawMonsterBase` `MONSTER_ART`(종류별 그림 함수) `ART_TOP` `ART_SHADOW` | **다크 판타지 몬스터 9종**(7차 리디자인) + 구역왕. 미리보기: `tools/monster_preview.html` |
| `render-DarkRanger.js` | 52KB | `DarkRanger.draw` `DarkRanger.createSprite` | **다크레인저(후드 쓴 여성 궁수, 정지 상태)**. 외부 그림 파일 없이 캔버스 2D 로 그림(녹슨 흑철 판금·사슬·가죽·망토·가시 활). `createSprite(배율)` 로 한 장짜리 캔버스를 구워 씀 — 전체 후처리(입자·얼룩·범프)까지 포함이라 **한 번만 굽고 재사용**할 것 |
| `render-DarkRanger-run.js` | 20KB | `DarkRangerRun.draw` `createSpriteSheet` `getPose` `groundSpeed` | **다크레인저 달리기 사이클**(16프레임, 왼발 접지=0). `render-DarkRanger.js` 의 `_internal` 부품을 재사용 — 그 파일 다음, `darkranger.js` 앞에 로드 |
| `darkranger.js` | 5KB | `updateDarkRanger` `drawDarkRanger` `darkRangerSpot` | **다크레인저**: 스틱스 강에서 데스나이트 옆자리(`sideX` `offsetY`)에서 시작해 **플레이어에게 천천히 달려오는**(`config-map.js DARK_RANGER` 의 `speed` `stopDist`) 장식 캐릭터(공격·피해 없음). 달리기 그림은 프레임을 나눠 구워 끊김을 줄임. `deathknight.js` 다음에 로드, `main.js` 가 갱신·그리기(y 정렬) 호출. 끄려면 `DARK_RANGER.enabled=false` |
| `render-Skeleton.js` | 49KB | `SkeletonArt.render(ctx, opts)` `SkeletonArt.SIZE` | **스켈레톤 검사 그림**(930×1100 설계 영역, 칼 치켜든 돌진 자세). 전역은 `SkeletonArt` 하나만(IIFE). `style:'painted'`(기본, 때 낀 뼈·녹슨 곡도·가죽 끈·너덜한 검은 천·림 라이트) / `'engraving'`(옛 판화풍). 그림은 투명 레이어에 그린 뒤 후처리하므로 **한 번만 굽고 재사용**할 것 |
| `skeletonwarrior.js` | 3KB | `updateSkeletonWarrior` `drawSkeletonWarrior` `skeletonSpot` `skeletonBuild` | **스켈레톤 검사**: 스틱스 강 기슭(데스나이트·다크레인저 왼쪽, `config-map.js SKELETON_WARRIOR` 의 `offsetX/Y`)에 서서 숨 쉬듯 흔들리며 플레이어 쪽을 바라보는 장식 캐릭터(공격·피해 없음). 그림은 한 번 구워 재사용, `styxpreload.js` 가 미리 굽는다. `darkranger.js` 다음에 로드, `main.js` 가 갱신·그리기(y 정렬) 호출. 끄려면 `SKELETON_WARRIOR.enabled=false` |
| `styxpreload.js` | 5KB | `styxPreloadBegin` `updateStyxPreload` `styxReadyToGo` `styxGoWhenReady` | **스틱스 강 미리 준비**: 데스나이트 · 다크레인저 · 강 바닥 그림을 도착하기 전에 조금씩 만들어 둠(도착 렉 방지). 헬 게이트 발동 때 시작하고, 이동 시간이 됐는데 덜 끝났으면 이동을 미룸(최대 `STYX_PRELOAD.maxWait` 초). `config-map.js STYX_PRELOAD` · `surface.js` 다음에 로드 |
| `render-player.js` | 29KB | `drawPlayer` | 직업별 그리기 호출 + 사망·부활 연출. 기사 그림 자체는 `render-knight.js` |
| `render-skills.js` | 5KB | `drawSkillFloor`(방향에 맞게 회전한 범위 예고) `drawSkillSword` `drawSandbag` | Rising Slash, 샌드백 모양 |
| `render-storm.js` | 18KB | `drawStormFloor` `drawStorm` (+ 내부: `sbLayers` `sbOpen` `sbOmega` `sbGeom` `sbBuild` `sbBladeSub` `sbDrawSword` `sbDecor`) | **Storm Blade — 붉은 검이 사방으로 펼쳐지며 빙글빙글 도는 검의 바퀴.** 꽃처럼 펼쳐지지만 꽃은 아니고, Rising Slash 와 같은 붉은 직선 검이다. 외부 라이브러리 없이 캔버스 2D + 3D 투영(아래 「6-1」). 반경·검 수는 **`storm.tier`**(skills.js)에서 읽음 |
| `render-bosshud.js` | 6KB | `drawBossHud` `BOSS_HUD` `bossPortraitCanvas` | **비연전 상단 보스 체력바**: 화면 위 가로로 긴 바 + 비연 얼굴 초상화(biyeonArt 로 한 번만 구움) + 이름·숫자·잔상·상승 기류 체력선. 비연전이 시작되면(현장 보스전은 등장 연출 끝난 뒤) 내려오고 끝나면 사라짐. 크기·위치는 `BOSS_HUD`. main.js 가 호출 |
| `render-fx.js` | 2KB | `drawEffects` `drawFloaters` | 타격 버스트·스파크, 떠오르는 숫자(데미지/골드/알림) |
| `render-recall.js` | 6KB | `drawRecallFloor`(발밑 마법진) `drawRecallFront`(빛기둥·입자·시전 바) `drawRecallFx`(출발/도착 잔광) | 귀환 2초 시전 연출 (14차). `shop.js` 의 `recall`·`recallFx` 를 읽음 |
| `render-ui.js` | 1KB | `drawJoystick` `vignette` | 조이스틱, 화면 가장자리 어둡게 (마지막에 로드) |

## 3. 작업별로 필요한 파일

> "필수"만 열어도 되는 경우가 많습니다. 괄호 안은 해당할 때만.

| 하고 싶은 일 | 필수 파일 | 비고 |
|---|---|---|
| **수치 조정** (공격력, 체력, 골드, 경험치, 강화 확률/비용, 무기 가격, 스킬 계수/확률, 최고 레벨 등) | `config.js` | 이 파일 하나로 끝 |
| **새 무기 추가** | `config-items.js` | `WEAPONS`에 항목 추가(+ 조합법이면 `RECIPES`). 상점·인벤토리·아이콘은 `WEAPONS`를 자동으로 읽어 **다른 파일 수정 불필요** |
| **새 잡템/소모품 추가** | `config-items.js`(`MISC_ITEMS`), `inventory.js`(아이콘 `iconHTML`) | 드롭시키려면 `combat.js`의 `spawnDrop` 호출부 |
| **강화·조합·판매 규칙 변경** | `shop.js`, `stats.js`, `config.js` | 확률/비용 공식은 `stats.js`, 동작은 `shop.js`의 `ACTIONS` |
| **상점 창 구성/탭/문구 변경** | `shop.js`, `index.html`, `style.css` | 탭 버튼은 index.html, 내용은 shop.js `VIEWS` |
| **상점 NPC·샌드백 위치** | `world.js`(`SHOP`), `config.js`(`SANDBAG`) | 모양은 `render-shop.js`, `render-skills.js` |
| **새 구역/몬스터 추가** | `config.js`, `world.js`, `render-ground.js`, `render-monsters.js` | 아래 「3-1」 체크리스트 참고 |
| **몬스터 처치 보상/리스폰 변경** | `combat.js`, `config.js` | `damageMonster()`. 리스폰 시간(일반 2초/왕 10초)이 코드에 직접 박혀 있음 |
| **구역 처치 보너스(공격력 영구 상승)** | `config.js`(`KILL_ATK`), `stats.js`(`killBonus`) | 표시는 `statpanel.js` |
| **레벨업/경험치 공식** | `config.js`(`EXP_NEED`), `stats.js`(`expNeed` `expPower`), `combat.js`(레벨업 루프) | 레벨 구간별 지수 `ranges: [{ from: 1, power: 1 }, …]`(+`smooth`), 특정 레벨만 직접 지정 `overrides`. 표 확인: `node tools/exp_table.js` |
| **새 스킬 추가** | `config.js`, `skills.js`, `render-skills.js`(또는 새 `render-*.js` + `index.html`), `main.js`, `combat.js`, `statpanel.js`, **`skillbar.js`** | 아래 「3-2」 체크리스트 참고 (`audio.js`는 새 효과음이 필요할 때) |
| **Auto Attack ON/OFF 동작·기본값·Z 기본공격·Space 토글 변경** | `config.js`(`AUTO_ATTACK`), `hud.js`(`setAutoAtk` `toggleAutoAtk`), `input.js`(Z `zAtk`·Space), `main.js`(일반 공격 조건 `zNow`), `skills.js`(`tryProcSkills` 첫 줄 `if (!autoAtk) return`) | OFF 에서도 일반 공격을 유지하고 싶으면 `AUTO_ATTACK.offKeepsBasicAttack = true` 한 줄 |
| **스킬 바 키/슬롯 배치·모양·상세 문구 변경** | `config.js`(`SKILL_BAR`), `skillbar.js`(`SKILL_DEFS`), `style.css`(「8」), `index.html`(`#skillBar`) | 키는 `KeyboardEvent.code` 문자열. 슬롯 수를 바꾸면 `keys`·`slots` 길이를 같게 하고 `style.css`의 `--ksz` 폭 계산(`/6`)·`#skSlots` 열 수도 고칠 것 |
| **스킬 수동 사용/쿨다운 규칙** | `skills.js`(`manualCast` `skillCd` `stormCd`), `config.js`(`SKILL.cooldown` / `STORM_BLADE.cooldown`) | Rising Slash · Storm Blade 쿨다운 모두 **수동 사용(자동공격 OFF) 전용** — 자동공격 ON 의 확률 발동에는 쿨타임이 없고 발동 확률(`procChance`)만 적용 |
| **Storm Blade 범위 단계(Lv.1→Lv.2…) 조정** | `config.js`(`STORM_BLADE.upgrades`) | 레벨·반경(px, 한 칸=90px)만 고치면 끝. `blades`(바깥 겹 검 수)·`coefficient`·`duration`은 쓰면 그 단계부터 바뀌고 생략하면 앞 단계 값 유지. ⚠ 검 수가 늘면 그리는 검이 비례해 늘어남(전체 ≈ 바깥 겹의 3.25배, 「8」 참고) |
| **Rising Slash 범위 단계(Lv.1→Lv.2…) 조정** | `config.js`(`SKILL.upgrades`) | 레벨·가로·세로(칸)만 고치면 끝. 계수를 단계별로 바꾸려면 항목에 `coefficient` 추가 |
| **Rising Slash 발동 방향** | `config.js`(`SKILL.facingSnap` 0/4/8), `skills.js`(`facingVec`) | 기준은 `player.dir`(마지막으로 움직인 방향) |
| **기존 스킬 동작/범위 변경** | `skills.js`, `config.js` | 모양은 `render-skills.js`(Rising Slash) / `render-storm.js`(Storm Blade) |
| **Storm Blade 모양/색/검 수/회전** | `render-storm.js`(`sbLayers` 겹 설계, `sbDrawSword` 검 모양, `sbDecor` 잔상·불씨), `config.js`(`STORM_BLADE.blades` = Lv.1 값, 단계별은 `upgrades[].blades`, 회전 속도 `spinSpeed`) | 검 색은 파일 위쪽 `SB_*`(Rising Slash 팔레트), 투영 상수는 `S3_*`. 휘몰아침 강도는 `SB_WHIRL` |
| **기본 공격 방식 변경** | `combat.js`(`attackNearest`), `stats.js` | 공속은 `main.js`의 `atkTimer` 부분과 연결 |
| **자동사냥 동작** | `main.js`(`frame()` 안 자동 이동), `combat.js`(`attackNearest`) | 버튼은 `hud.js`, 상태는 `runtime.js`(`auto` `flag`) |
| **조작/이동 변경** (키, 조이스틱, 터치) | `input.js`, `main.js` | 이동 키는 `input.js`의 `keys`(방향키만) + `main.js`의 `kx/ky`. 속도 값은 `config.js`(`PLAYER_STATS`) |
| **상호작용(Z) 변경/추가** | `input.js`(`interact`, `INTERACT_KEY`) | 줍기 `inventory.js`(`pickGroundNear`), 상점 `shop.js`(`openShop`/`closeShop`), 안내 문구 `index.html`(`#shopOpenBtn`) |
| **인벤토리 드래그 앤 드롭(바닥에 떨어뜨리기) 변경** | `inventory.js`(`dragStart` `dragEnd` `dropItem(i, n, x, y)`), `style.css`(`#dragGhost` `.slot.drag`) | 포인터 이벤트라 마우스·터치 공통. 게임 캔버스(`cv`) 위에서만 드롭 인정, UI 위·ESC 는 취소. 월드 좌표 = 화면/`zoom` + `camX/camY` |
| **인벤토리 변경** (칸 수, 스택, 자동 장착 규칙, 아이템 메뉴) | `inventory.js`, `config-items.js`(`INV_SIZE` `STACK_MAX`), `style.css`(`#inv` `.slot`) | **칸 수를 바꿀 땐 `style.css`의 `.slot` 폭 계산 `calc((100vw - 80px)/6)` 의 6도 같이 고칠 것.** 줄이면 옛 저장의 넘치는 칸은 `inventory.js` 상단의 이전 처리(합치기 → 빈칸 → 바닥)로 보존됨 |
| **스탯 창 항목 추가/수정** | `statpanel.js`, `stats.js` | 디자인은 `style.css`(`.srow` `.zt`) |
| **HUD / 버튼 / 알림 문구** | `index.html`, `hud.js`, `style.css` | 버튼 추가 시 index.html의 `#hud .actions` |
| **UI 색·글꼴·레이아웃** | `style.css` | 색 변수는 파일 맨 위 `:root` |
| **캐릭터 모양** | `render-knight.js`(기사), `render-player.js`, `render-util.js` | |
| **몬스터 모양** | `render-monsters.js`, (`world.js`의 `TYPES` 색/크기) | |
| **맵 색/구역 라벨/장식물** | `render-ground.js`(`THEME`, `drawGround`), `canvas.js`(잔디 타일), `world.js`(`props`) | |
| **타격 이펙트/데미지 숫자/화면 흔들림** | `render-fx.js`, `combat.js`(`addBurst` `shake`) | 흔들림 적용은 `main.js` |
| **스킬 타격음 바꾸기** | `sounds/rising_slash/소리1.wav` · `sounds/storm_blade/소리1.wav` 파일 교체 (번호 자체는 `skillsound.js`의 `SKILL_SOUND_NUM`=1 고정) | 선택 메뉴 없음 |
| **스킬 타격음 새로 추가/교체** | `sounds/<폴더>/소리N.wav`, `skillsound.js`(`SKILL_SOUND`, `SKILL_SOUND_COUNT`), `index.html`(선택 상자) | 같은 이름으로 wav만 바꿔 끼우면 끝. 개수를 늘리면 `SKILL_SOUND_COUNT`만 수정(선택 상자는 자동 생성). 새 스킬 소리는 `SKILL_SOUND`에 항목 추가 + `index.html`에 `<select>`/`▶` 한 줄 + `skillsound.js` 맨 아래 `UI` 배열에 한 줄 |
| **스킬 이펙트 ON/OFF 동작** | `hud.js`(`setSkillFx`), `skills.js`, `main.js`, `config.js`(`SKILL_FX`) | 새 스킬 연출을 추가하면 `main.js` 그리기 목록과 `skills.js` 생성부에 `skillFx` 조건을 꼭 달 것(「7. 주의사항」) |
| **효과음/배경음악/음량** | `audio.js` | 새 효과음은 `SND_DATA`에 base64 추가 + `SOUNDS`/`MIN_GAP` 등록. 재생은 `play('이름', 음량)` |
| **저장 항목 추가** | `save.js`(`K`, `state`, `saveCore`), 그 값을 쓰는 파일 | 기존 저장과 호환되게 기본값 필수 |
| **몬스터 간격 조정** | `config-map.js`(`MONSTER_LAYOUT`) | `spacing`(1 = 90px)·`edgePad`. 구역·맵 크기가 같이 바뀌고 저장 위치는 `world.js remapSavedPos` 가 옮김. 스킬의 한 칸 `CELL`(90)은 별개 |
| **저장 데이터 초기화/맵 구조 변경 시 위치 리셋** | `world.js`(`LAYOUT_BASE` 문자열 변경) | 바꾸면 플레이어 위치가 시작점으로 돌아감 |
| **맵 이름·분위기(바닥 색)·장식물·맵 수 변경** | `config.js`(`MAPS` `MAP_ZONES` `MAP_PORTAL`), `world.js`, `maps.js` | `MAPS.length × MAP_ZONES` 는 `ZONES`(15)와 같아야 함. 이전 맵 포털을 없애려면 `MAP_PORTAL.backPortal=false`. 맵 크기는 `world.js`(`GRID_X` `MAP_PAD_R`) |
| **새 `.js` 파일 추가** | `index.html` | 아래 「4. 로드 순서」에 맞는 자리에 `<script>` 추가 |

### 3-1. 새 구역/몬스터 추가 체크리스트
구역 수는 **여러 파일의 배열 길이가 서로 맞아야** 합니다(현재 9).
1. `config.js` — `ZONE_HP`, `ZONE_GOLD`, `ZONE_EXP`, `KILL_ATK.perKill` 배열 끝에 값 추가
2. `world.js` — `ZONES` 숫자 올리기, `TYPES`에 몬스터 추가. 구역 3개가 한 맵이므로 `config.js` 의 `MAPS` 에 맵을 1개 더 추가해야 함(`MAPS.length × MAP_ZONES = ZONES`). 새 맵은 마지막 맵 오른쪽에 자동 배치(`MAP_STRIDE`)
3. `render-ground.js` — `THEME`에 구역 이름/색 추가 (스탯 창·구역 표시 이름도 여기서 가져옴)
4. `render-monsters.js` — `drawMonsterBase`에 새 몬스터 그림 추가
5. (저장은 `ZONE_HP.length` 기준으로 자동 확장되어 `save.js`는 수정 불필요)

### 3-2. 새 스킬 추가 체크리스트
1. `config.js` — 새 스킬 설정 객체(`SKILL`·`STORM_BLADE`처럼 `name` `learnLevel` `procChance` `coefficient`…)
2. `skills.js` — 발동(`tryProcSkills`에 추가), 피해/상태 갱신(`updateSkill`에 추가)
3. `render-skills.js` — 바닥/본체 그리기 함수
4. `main.js` — `frame()`의 그리기 목록에 위 그리기 함수 호출 추가
5. `combat.js` — 레벨업 시 습득 알림 목록 `[SKILL, STORM_BLADE]`에 추가 (Rising Slash·Storm Blade 강화 알림은 각각 `skillTierAt`·`stormTierAt` 비교로 따로 처리. 새 스킬에 단계가 있으면 같은 방식으로 추가)
6. `statpanel.js` — 스킬 행 추가
7. `skills.js`·`main.js` — 새 스킬의 연출은 **`skillFx` 조건**(생성부·그리기부)을 달 것. 타격음은 `skillsound.js`의 `SKILL_SOUND`·`UI` 배열에 추가해 `playSkillHit`로 재생
8. **스킬 바 연결(4차):** `skills.js`의 `manualCast(id)`에 분기(쿨다운 변수 포함) 추가 → `skillbar.js`의 `SKILL_DEFS`에 같은 id 로 항목(아이콘·설명·`cdLeft`/`cdTotal`/`active`/`rows`) 추가 → `config.js`의 `SKILL_BAR.slots` 빈 칸(`null`)에 id 넣기 → `tryProcSkills`의 확률 발동은 그대로 두면 자동공격 ON 일 때만 동작
9. (`audio.js` — 새 효과음이 필요할 때)

## 4. index.html 스크립트 로드 순서 (순서 중요!)

권장 순서(= 의존성이 맞는 순서):

```html
<!-- 설정 -->
<script src="config.js"></script>
<!-- 게임 규칙 -->
<script src="save.js"></script>
<script src="world.js"></script>
<script src="stats.js"></script>
<script src="canvas.js"></script>
<script src="runtime.js"></script>
<script src="input.js"></script>
<script src="zoom.js"></script>   <!-- runtime.js · input.js 뒤 -->
<script src="hud.js"></script>
<script src="inventory.js"></script>
<script src="shop.js"></script>
<script src="combat.js"></script>
<script src="skills.js"></script>
<script src="statpanel.js"></script>
<script src="skillbar.js"></script>   <!-- skills.js(manualCast) · shop.js(sheet) · statpanel.js(statPanel) 뒤, main.js 앞 -->
<script src="main.js"></script>
<!-- 소리 -->
<script src="audio.js"></script>
<script src="skillsound.js"></script>   <!-- audio.js 의 play/AC/sfxVol 을 쓰므로 반드시 audio.js 다음 -->
<script src="biyeonsound.js"></script>   <!-- 비연 소리 (config.js BIYEON_SOUND) — audio.js 다음 -->
<!-- 그리기 -->
<script src="render-util.js"></script>
<script src="render-ground.js"></script>
<script src="render-shop.js"></script>
<script src="render-monsters.js"></script>
<script src="render-player.js"></script>
<script src="render-skills.js"></script>
<script src="render-storm.js"></script>
<script src="render-fx.js"></script>
<script src="render-recall.js"></script>   <!-- shop.js 의 recall 을 읽음 -->
<script src="render-ui.js"></script>
```

**왜 이 순서인가**
- `config.js` 가 맨 앞: 다른 모든 파일이 설정 상수를 최상위에서 읽음.
- `save.js` → `world.js`: world가 `state`, `K`(저장 키)를 읽음. `canvas.js` → `runtime.js` → `input.js`: input이 `cv`를 씀.
- `main.js` 가 게임 로직 중 마지막: 루프 시작은 `DOMContentLoaded`에서 하므로, **audio·render 파일은 main.js 뒤에 와도 된다**(오히려 그게 현재 구조).
- `render-util.js` 는 render 그룹의 맨 앞(공용 헬퍼), `render-ui.js` 는 맨 뒤.
- 함수끼리 서로 부르는 것은 대부분 "호출 시점"에 일어나므로 괜찮지만, **파일 최상위에서 바로 읽는 값**(예: `world.js`의 `ZONE_HP`, `K`)은 반드시 먼저 로드돼 있어야 한다.

## 5. 파일 간 공유 이름 (어디서 정의 → 누가 쓰나)

| 이름 | 정의 | 주로 쓰는 곳 |
|---|---|---|
| `WEAPONS` `ENHANCE` `RECIPES` `KING_DROP` `MISC_ITEMS` `MATERIAL_DROP` | config-items.js | stats, world, shop, inventory, combat, skills, statpanel |
| `SKILL` `STORM_BLADE` `KILL_ATK` `PLAYER_STATS` `EXP_NEED` `RETURN_HOME` `PLAYER_DEATH` | config.js | stats, shop, playerhp, combat, skills, statpanel |
| `ZONE_*` `KING_RESPAWN` `PLAYER_HP` | config-world.js | world, combat, playerhp |
| `SANDBAG` | config-map.js | world |
| `state` `K` `saveCore` `put` `num` | save.js | 거의 전부 (audio.js도 `num`/`put` 사용) |
| `CELL` `BLOCK` `GAP` `ZONES` `SHOP` `WORLD` `TYPES` `monsters` `targets` `dummies` `blockOrigin` | world.js | main, combat, skills, shop, input, render-* |
| `atkPower` `atkSpeed` `moveSpeed` `expNeed` `fmt` | stats.js | combat, skills, shop, hud, statpanel, inventory |
| `cv` `ctx` `vw` `vh` | canvas.js | input, 모든 render-* |
| `player` `camX/camY` `floaters` `bursts` `sparks` `auto` `flag` | runtime.js | main, input, combat, skills, inventory, render-* |
| `inv` `equip` `pickEquip` `refresh` `say` `ground` | inventory.js | shop, combat, statpanel, stats(`equip`), render-ground |
| `sheet` `openShop` `closeShop` `shopDist` | shop.js | input, main, combat |
| `shake` `addBurst` `damageMonster` `attackNearest` | combat.js | main, shop(강화 성공 시 `shake`), skills |
| `swords` `storm` `tryProcSkills` | skills.js | combat, main, render-skills, render-storm |
| `skillTierAt` `skillTier` `skillTitle` `nextUpgrade` `facingVec` `callout` | skills.js | combat(레벨업 알림), statpanel |
| `stormTierAt` `stormTier` `stormTitle` `nextStormUpgrade` | skills.js | combat(레벨업 알림), statpanel |
| `storm.tier` (`{lv, radius, blades, coefficient, duration}`) | skills.js | skills(`stormHit`), **render-storm.js**(반경·검 수) |
| `invOverflow` `invMigrated` | inventory.js | (내부) 옛 저장의 칸 수 축소 이전 처리 |
| `interact` `INTERACT_KEY` `keys` | input.js | (내부) `keys`는 main.js가 읽음 |
| `pickGroundNear` `PICK_RANGE` `pickGroundAt` | inventory.js | input(Z 줍기 / 터치 탭) |
| `S3_*` `s3x` `s3y` `SB_*` `sb*`(`sbLayers` `sbOpen` `sbGeom` `sbDrawSword` `sbDecor` …) `glowDot` | render-storm.js | (이 파일 안에서만 사용. 전역이라 이름 겹침 주의) |
| **`THEME`** | render-ground.js | render-monsters, **statpanel.js, main.js**(구역 이름 표시) |
| `play` `unlock` `closeSound` | audio.js | 입력/버튼/전투/상점 전반 |
| `SKILL_FX` | config.js | runtime(`skillFx` 기본값), skills(`keepCalloutOnOff`) |
| `skillFx` | runtime.js | hud(`setSkillFx`), skills, main(그리기 생략) |
| `setSkillFx` `paintFx` `fxBtn` | hud.js | (버튼 내부) |
| `playSkillHit` `skillPick` `SKILL_SOUND` `skPool` `skPrime` … | skillsound.js | skills (`playSkillHit`). `audio.js`의 `AC` `audioReady` `sfxVol` `webAudioOK` `play` 를 읽음 |
| `autoAtk` `setAutoAtk` `paintAtk` `atkBtn` | runtime.js(`autoAtk`) / hud.js(나머지) | skills(`tryProcSkills` `manualCast`), main(일반 공격 조건), input(QWEASD 허용), skillbar(`syncSkillBar`) |
| `AUTO_ATTACK` `SKILL_BAR` | config.js | main, input(`SKILL_BAR.keys`), skillbar(`SKILL_BAR.slots`) |
| `manualCast` `stormCd` | skills.js | skillbar(`useSkillSlot` `SKILL_DEFS`) |
| `SKILL_DEFS` `useSkillSlot` `updateSkillBar` `syncSkillBar` `skillCardHTML` `openSkillInfo` `closeSkillInfo` `sk*` `secTxt` `iconSVG` | skillbar.js | input(`useSkillSlot`), main(`updateSkillBar`), hud(`syncSkillBar`, 호출 시점 `typeof` 확인) |
| `closeMenu` | inventory.js | input, shop, statpanel, audio |
| `closeStats` | statpanel.js | audio |

> 규칙(로직) 파일이 `render-ground.js`의 `THEME`를 쓰는 점(statpanel, main)이 유일하게 "그리기 → 로직" 방향의 의존이다. 구역 이름을 바꿀 땐 `THEME`만 고치면 된다.

## 6. 한 프레임의 흐름 (main.js `frame()`)

1. 입력 읽기(**방향키**/조이스틱) → 이동. 수동 조작이 들어오면 자동사냥 자동 해제. (Z 상호작용은 프레임 루프가 아니라 `keydown` 이벤트에서 즉시 처리)
2. 자동사냥이면 깃발 지점에서 가장 가까운 몬스터로 이동
3. **지금 맵 영역(`playRect()`) 안으로 위치 보정**, 현재 맵·구역 이름 갱신, 카메라 추적(카메라도 지금 맵 안에서만)
4. 죽은 몬스터 리스폰 확인
5. 공격 타이머 → (**자동공격 ON 일 때만**, 또는 `AUTO_ATTACK.offKeepsBasicAttack`) `attackNearest()` → `damageMonster()` (골드·경험치·레벨업·처치 보너스) → `tryProcSkills()` (확률로 스킬 발동 — Rising Slash 는 **현재 바라보는 방향 `player.dir`**, 가장 가까운 적과 무관)
6. `updateSkill()`(쿨다운 `skillCd`·`stormCd` 감소) / **`updateSkillBar()`(스킬 바 표시 갱신)** / `updateShopProximity()`. (스킬 수동 사용은 프레임 루프가 아니라 `keydown`/슬롯 `pointerdown` 이벤트에서 즉시 `manualCast`)
7. 그리기: **지금 맵 밖을 어둡게 칠하고 맵 영역으로 `clip`(다른 맵·축소 시에도 안 보임)** → 바닥(맵 색 덧칠 · 제목 포함) → 상점 바닥 → 스킬 바닥(Rising Slash 예고칸 · Storm 장판/그림자 — **`skillFx` OFF면 생략**) → 바닥 아이템 → (y좌표 순으로 몬스터·깃발·플레이어·상점·샌드백·스킬 정렬해서 그림 — 스킬 본체(Storm/칼)는 `skillFx` OFF면 목록에 넣지 않음) → 이펙트 → 떠오르는 숫자 → 조이스틱 → 비네트

### 6-1. Storm Blade 연출 구조 (`render-storm.js`) — 붉은 검이 사방으로 펼쳐지며 도는 검의 바퀴

**"꽃처럼 펼쳐지지만 꽃은 아니다"** 가 요청 사항이다 — 펼쳐지는 모양새는 살리되 **꽃잎 표현(휘어짐·비틀림·분홍/주황/금 그라데이션·금빛 날밑·흩날리는 꽃잎 조각·자이로 고리)은 쓰지 않는다.** 전부 Rising Slash 와 같은 붉은 직선 검이다. 외부 라이브러리 없이 캔버스 2D 위에서 3D 투영만 직접 계산한다(더블클릭 실행 유지). 그리기 전용이라 게임 규칙은 건드리지 않는다.

- **검 모양(`sbDrawSword`):** `render-skills.js` 의 Rising Slash 칼과 같은 팔레트(`#5a0308 → #ff4a32 → #8a070d` 3색 그라데이션, 상수 `SB_EDGE_L/SB_MID/SB_EDGE_R`) · 가운데 밝은 선(`rgba(255,215,190,.85)`) · 직선 날 + 폭의 2.2배 높이의 뾰족한 끝(`swordPath` 와 같은 비율) · 붉은 빛 번짐. 거기에 **짧은 손잡이·날밑·둥근 끝**(어두운 붉은색)만 더해 '뾰족한 꽃잎'이 아니라 '검'으로 읽히게 했다. 날 반폭 `hw` = 검 길이 × 0.075 (4.5~10.5px).
- **단계(Lv.1~4) 반영:** 반경 `R`은 `storm.tier.radius`, 바깥 겹 검 수는 `sbLayers()`가 `storm.tier.blades`에서 읽는다(안쪽 겹은 그 수의 100%/75%/50% → Lv.1 총 26자루 … Lv.4 46자루). 단계가 오르면 불씨(`emberN` = 30 + 8×(Lv-1))도 늘어난다. 높이·빛기둥은 고정이라 반경만 커진다.
- **투영:** 비스듬히 위에서 내려다보는 투영. 땅(z=0)은 게임 좌표와 1:1이라 **피해 범위 원(`STORM_BLADE.radius`)이 그대로 보이고**, 높이(z)만큼 화면 위로 솟는다. `S3_K`(높이→화면 비율), `S3_PERSP`(원근). 검은 3D 로 뿌리(`bx,by,bz`)→끝(`tx,ty,tz`)을 구한 뒤 화면 좌표(`ax,ay`→`ex,ey`)로 옮겨 2D 로 그린다(`sbGeom`).
- **4겹(`sbLayers`):** 바깥 겹(0)은 거의 수평(p0 .10)으로 뻗어 **검 끝이 피해 반경 R 에 닿는다**(`len`을 역산). 안쪽으로 갈수록 짧고(0.74R / 0.54R / 0.36R) 더 위로 솟으며(p0 .24 / .50 / .95) 높이(`z0`)가 올라간다. 겹마다 회전 배속 `rs` 가 다르고 방향이 번갈아 바뀐다(+1 / −1.35 / +1.9 / −2.5), 두 번째 겹은 반 칸 어긋나 있어 별 모양이 된다.
- **펼침(`sbOpen`):** 0 = 솟아오른 검 다발(거의 수직, Rising Slash 처럼 땅에서 솟는 느낌) → 1 = 사방으로 활짝(0.75초, 살짝 넘쳤다 안착) → 끝나기 0.6초 전부터 다시 모이며 페이드.
- **회전:** `yaw = ph + i·2π/n + rs·(storm.spin + 휘몰아침)`. `storm.spin` 은 `STORM_BLADE.spinSpeed`(기본 2.0 rad/s)로 늘고, **휘몰아침** `SB_WHIRL`(2.4 rad)×(1−e^(−2.8·age)) 이 펼쳐지는 순간 빠르게 돌다 잦아들게 한다. 각속도는 `sbOmega(L, age)`.
- **회전 잔상(`sbDecor` pass 0):** 바깥 3겹이 돌아간 반대쪽에 흐린 검을 3장씩(진하기 .30/.18/.09) 겹쳐 남긴다. 각속도에 비례해 길고 진해진다. ⚠ **일반 합성(`source-over`)만 쓴다** — `lighter`(덧셈 합성)로 겹치면 주황/노랑으로 번져 Rising Slash 의 순수한 붉은색과 달라진다(빛 번짐 `stroke`도 같은 이유).
- **깊이 정렬:** 검을 `d = (by+ty)/2·S3_K + (bz+tz)/2`(클수록 카메라 쪽)로 정렬해 먼 것부터 그린다. 밝기 `k` 는 화면 아래(카메라 쪽)를 향한 검이 조금 더 밝아 돌 때 반짝인다. 불씨는 `sbDecor(pass)`가 **검 뒤(pass 0)/앞(pass 1)** 으로 나눠 그린다.
- **바닥(`drawStormFloor`):** 붉은 장판·**검 그림자**(한 번에 채워 겹쳐도 진해지지 않음)·갈라진 땅·마법진·고리·눈금·파동·발동 충격파.
- **성능:** `shadowBlur` 미사용, 프레임당 검 26(Lv.1)~46(Lv.4)자루 + 잔상 약 3배(단순 채우기). 헤드리스 소프트웨어 렌더에서 `drawStorm`+`drawStormFloor` Lv.1 약 2.4ms → Lv.4 약 6.3ms/프레임.
- 새 `S3_*`/`SB_*`/`sb*`/`glowDot` 이름은 전역이다 — 다른 파일에서 같은 이름을 만들지 말 것. 

## 7. 주의사항

- **조작 규칙(사용자 지시):** ① **WASD 이동은 없다**(이동 = 방향키/조이스틱). 다시 넣지 말 것. ② **게임 안 상호작용은 Z 하나로 통일** — 새 상호작용을 만들면 `input.js`의 `interact()`에 이어 붙이고 마우스 클릭/다른 키를 쓰지 말 것. ③ 예외(의도된 것): HUD·상점·인벤토리·스탯 창의 **버튼(자동사냥/스탯/소리/탭/구매 등)은 마우스로 누를 수 있다**(창 안의 UI라서). `ESC`는 창 닫기용으로 남겨 둠. ④ 키보드가 없는 **터치 기기**에서만 탭으로 줍기·상점 열기 보조가 동작하고 `#shopOpenBtn`이 눌린다(`style.css`의 `@media (hover:hover) and (pointer:fine)`에서 마우스 환경은 `pointer-events:none`).
- **자동공격 ON/OFF 규칙(4차):** ① `autoAtk` 가 **ON** 이면 기존과 100% 동일(일반 공격 자동 + `tryProcSkills` 확률 발동) — 스킬 바·상세 카드·QWEASD 모두 비활성/숨김. ② **OFF** 이면 `main.js`가 `attackNearest`를 부르지 않고(`AUTO_ATTACK.offKeepsBasicAttack` 가 true 면 일반 공격만 유지) `tryProcSkills`는 맨 위에서 바로 반환 → **스킬은 `manualCast`로만** 나간다. 8차부터 OFF 에서도 **Z 키를 누르는 동안(`zAtk`) 기본 공격**이 나간다(`main.js` 의 `zNow`; Z 는 줍기·상점이 우선이라 그걸 했으면 공격하지 않고, 상점·스탯 창이 열려 있으면 공격 안 함). **Space** 는 `toggleAutoAtk()` 로 ON/OFF 토글(키 반복·select/input 포커스는 무시). Space·Z 는 '상호작용'이 아니라 전투 키라 「Z 하나로 통일」 규칙과 충돌하지 않는다. ③ `manualCast`는 `'ok'|'cooldown'|'locked'|'auto'`를 돌려주고, 쿨다운 중이거나 미습득이면 아무것도 하지 않는다. 시전 자체는 자동 발동과 같은 `castSkill`/`startStorm` 이라 **피해·소리·이펙트(`skillFx`)·단계(`skillTier`/`storm.tier`) 규칙이 그대로 적용**된다. ④ **Rising Slash 쿨다운(`skillCd`)은 자동·수동 공유**, **Storm Blade 쿨다운(`stormCd`)은 수동 전용**(자동 확률 발동은 쿨다운 없이 `procChance`만 — 기존 동작 유지). ⑤ 자동사냥 연동: 자동사냥을 켜면 자동공격도 같이 켜지고(토스트 안내), 자동공격을 끄면 자동사냥도 같이 꺼진다(`hud.js`). ⑥ 상점 창(`#sheet.open`)·스탯 창이 열려 있으면 키/클릭 사용은 무시되고, 상점이 열리면 스킬 바는 CSS 로 숨긴다. ⑦ 키 입력은 `e.code` 기준(한글 IME 와 무관), `SELECT/INPUT/TEXTAREA` 에 포커스가 있으면 무시(소리 패널 선택 상자 보호). ⑧ **조작 규칙과의 관계:** QWEASD 는 '상호작용'이 아니라 '전투 키'라 「Z 하나로 통일」 규칙과 별개이며, 슬롯 마우스/터치 클릭은 HUD 버튼과 같은 '창 안 UI' 예외에 속한다. WASD 이동 삭제 규칙은 그대로(W 는 이동이 아니라 Storm Blade 키).
- **스킬 바 구현 주의:** 상세 전체 창(`skDetail`)은 8차에 삭제됐고 hover 카드(`skTip`)만 남았다. 슬롯 DOM 은 한 번만 만들고 `skCache`로 값이 바뀔 때만 수정한다(매 프레임 DOM 전체 재작성 금지). 슬롯의 hover 카드는 `pointerType==='mouse'` 일 때만(터치에선 카드 없음). 스킬 바는 인벤토리(`#inv`, bottom 12px) 바로 위(bottom 82px)에 고정이라 상점 열기 버튼(`#shopOpenBtn`)은 `body.sk-on` 일 때 154px 로 올라간다.
- **Rising Slash 방향:** `tryProcSkills()`는 적을 보지 않는다. `player.dir`(마지막 이동 방향 = 캐릭터가 그려지는 방향)을 `facingVec()`로 바꿔 발사한다. 가만히 서 있으면 마지막으로 움직인 방향.
- **Rising Slash 단계:** 단계 정보는 시전 시점에 `pendingRows[].tier`로 복사해 둔다(시전 도중 레벨업해도 그 발동은 영향 없음). 단계 표시 이름은 항상 `skillTitle(lv)` → `Rising Slash Lv.N`.
- **Storm Blade 단계:** 단계 정보(반경·검 수·계수·지속시간)는 **발동 시점에 `storm.tier`로 복사**한다. 이미 켜져 있는 폭풍은 도중에 레벨업해도 그 발동 동안 반경이 그대로이고, 재발동(지속시간 갱신)될 때 더 높은 단계가 있으면 그때 새 단계로 바뀐다(위치·진행 시간은 유지). 피해(`stormHit`)와 그리기(`render-storm.js`)는 **둘 다 `storm.tier`를 읽어야** 피해 범위와 화면이 일치한다 — `STORM_BLADE.radius`를 직접 읽는 코드를 새로 만들지 말 것(Lv.1 값일 뿐이다). 표시 이름은 `stormTitle(lv)` → `Storm Blade Lv.N`.
- **인벤토리 6칸:** `INV_SIZE`=6. 옛 저장(7칸)을 불러올 때 `inventory.js` 상단에서 ① 같은 번호 칸에 그대로 ② 6칸 밖(7번째 이후) 아이템은 같은 아이템 스택에 합침 → 빈칸에 넣음 ③ 그래도 남으면 `invOverflow`로 플레이어 발밑 바닥에 내려놓고 토스트로 알림(Z로 줍기). 바닥 아이템은 저장되지 않으므로 ③의 경우엔 **일부러 로드 시점에 저장하지 않는다**(줍기 전에 새로고침해도 옛 저장에서 다시 나타남). 인벤토리가 처음 바뀌는 순간(`refresh()`) 6칸으로 저장되며, 그때까지 줍지 않은 아이템은 사라진다. ①②만으로 끝나면 즉시 6칸으로 저장한다.
- **스킬 이펙트 OFF 규칙:** `skillFx === false` 일 때 **'그리는 것'만** 끈다 — 피해 계산·쿨타임·Storm 타이머·소리는 건드리지 않는다. 구체적으로 ① `main.js`가 `drawSkillFloor/drawStormFloor/drawStorm/drawSkillSword`를 호출하지 않고 ② `castSkill`이 `swords`(칼 연출)를 만들지 않고 ③ `stormHit`의 타격 버스트와 스킬 화면 흔들림을 생략하고 ④ 스킬 이름 글자(`callout`)는 `SKILL_FX.keepCalloutOnOff`(기본 true)면 유지. 일반 공격·몬스터 처치 이펙트와 데미지 숫자는 스킬 이펙트가 아니므로 계속 나온다. **새 스킬 연출을 만들 때 위 두 곳(생성부·그리기부)에 `skillFx` 조건을 빠뜨리지 말 것.** (수동 시전도 같은 `castSkill`/`startStorm` 을 거치므로 자동으로 따라옴)
- **스킬 타격음:** 스킬 피해가 들어갈 때 `play('hit')` 대신 `playSkillHit(kind, 음량)`을 쓴다(`skills.js`의 `updateSkill`/`stormHit`). Rising Slash 발동 시 `slash` 소리와 Storm Blade 발동 시 `levelup` 소리는 그대로. 번호 0은 기존 `hit`. Storm Blade는 초당 20번 맞으므로 `SKILL_SOUND.stormBlade.gap`(140ms)으로 간격을 제한한다.
- **`sounds/` 경로:** 파일명이 한글(`소리N.wav`)이라 코드에서는 `encodeURIComponent`로 불러온다. 압축·복사 도중 파일명이 깨지면(예: 일부 압축 프로그램) 소리가 `hit`로 대체되어 조용히 실패한다 — 폴더 구조(`sounds/rising_slash/`, `sounds/storm_blade/`)를 유지할 것.
- **전역 공유:** 새 변수/함수 이름을 만들기 전에 다른 파일에 같은 이름이 없는지 검색할 것. (현재 파일 간 중복 이름 없음)
- **`SND_DATA`(audio.js 9~16행)** 는 매우 길고 수정 대상이 아니다. AI에게 audio.js를 보여줄 땐 17행 이후만 보여줘도 충분하다.
- **저장 호환:** 저장 값은 브라우저에 남아 있다. 저장 구조를 바꿀 땐 옛 데이터가 있어도 동작하게 기본값 처리(`save.js`의 `num`, `cntArr` 패턴).
- **★ 업데이트해도 저장값 유지 (사용자 요청):** 개발자 모드에서 설정한 값(`devMode` · `devStats` · 캐릭터의 `lvl` `gold` `exp`)은 게임을 업데이트해도 바뀌면 안 된다. 저장 키 이름을 바꾸거나 지우거나 초기화하지 말 것. `config` 의 `DEV_MODE` 는 입력한 적이 없을 때의 기본값일 뿐이며 저장값을 덮어쓰지 않는다.
- **구역 배열 길이 일치:** `ZONE_HP/GOLD/EXP`, `KILL_ATK.perKill`, `TYPES`, `THEME`는 모두 같은 길이여야 한다.
- 화면 UI(HTML) 요소를 JS가 `getElementById`로 잡으므로, `index.html`의 **id를 바꾸면** 해당 `.js`도 같이 고쳐야 한다. (`hud.js`, `shop.js`, `inventory.js`, `statpanel.js`, `audio.js`)

## 8. 알려진 불일치 · 남은 과제

| 위치 | 내용 | 영향 |
|---|---|---|
| (없음) | 이전에 있던 `index.html` 스크립트 목록 문제(없는 `render.js`, `audio.js` 중복 로드, `game.js` 주석 잔재)는 **해결됨.** 목록은 「4. 로드 순서」와 일치 | — |
| 스킬 | (해결됨) Storm Blade 단계 시스템 추가 — 「CHANGELOG.md 의 작업 기록 3차」 | — |
| 성능 | Storm Blade 단계가 오를수록 그리는 검이 늘어난다(바깥 겹 8→14자루: 전체 26→46자루). 헤드리스 Chromium **소프트웨어 렌더**에서 `drawStorm`+`drawStormFloor` 약 2.4ms(Lv.1) → 6.3ms(Lv.4)/프레임(5차 이전 꽃 연출은 7→15ms). **실기기(특히 저사양 모바일)는 확인하지 못함** | 버벅이면 `STORM_BLADE.upgrades[].blades` 값을 낮추거나 `render-storm.js`의 `emberN` 증가분·`sbDecor` 의 잔상 장수(3)를 줄일 것 |
| 검증 스크립트 | `tools/verify/1`·`4`·`5` 는 **옛 config 수치를 기대**해 원래부터 실패 항목이 있다(5차 때 원본과 비교해 확인: 4개 스크립트 합계 실패 21 / 통과 50, 수정 전후 동일). 기대값은 Storm 단계 Lv50/90/140·반경 150/200/260/330, Rising Slash 30/60/100 인데 현재 `config.js` 는 Storm 50/150/250·반경 130/200/250, Rising Slash 30/100/300. `5` 의 404 는 zip 해제 시 한글 파일명이 깨진 `sounds/` wav 때문 | 현재 config 에 맞춰 스크립트 기대값을 고치거나, 스크립트가 `STORM_BLADE.upgrades`/`SKILL.upgrades`를 읽어 기대값을 만들게 바꿀 것 |
| 인벤토리 | 칸 수 축소로 밀려난 옛 저장 아이템은 바닥(비저장)에 놓이므로, 줍지 않고 인벤토리를 바꾸면 사라진다(「7」 참고). 예전 7칸 저장이 있는 사용자에게만 해당 | 더 안전하게 하려면 바닥 아이템 저장 기능을 따로 만들어야 함 |
| 밸런스(4차) | **수동 모드 수치는 임의값이고 직접 플레이해 보지 못했다.** Storm Blade 재사용 6초(`STORM_BLADE.cooldown`), Rising Slash 재사용 1초는 그대로 사용. 자동 모드는 일반 공격+확률 발동, 수동 모드는 스킬만 쓰므로 단일 대상 DPS 는 수동(Q 연타)이 더 높을 수 있다 | 체감이 이상하면 `STORM_BLADE.cooldown`/`SKILL.cooldown` 조정 또는 `AUTO_ATTACK.offKeepsBasicAttack=true` |
| 수동 모드(4차→8차) | 8차에 Z 기본공격이 생겨 Lv10 미만도 OFF 에서 싸울 수 있음. 슬롯 E A S D 는 빈 슬롯(추후 스킬용). Z 는 줍기·상점이 우선이라 **발밑에 아이템이 있거나 상점 근처(`SHOP_NEAR`)에서는 공격 대신 줍기/상점 열기** | 우선순위를 바꾸려면 `input.js` `interact()` |
| 실기기(4차) | 스킬 바는 헤드리스 Chromium(데스크톱 1000×700, 터치 에뮬레이션 390×780)에서만 확인. 실제 폰/태블릿의 손가락 크기·동시 터치(조이스틱+스킬) 체감은 미확인 | 슬롯이 작으면 `style.css` `.sk` 의 `min(48px, …)` 상한을 키울 것 |
| 효과음 | Storm Blade **발동**음은 기존 `levelup` 재사용(타격음만 `sounds/`로 교체됨) | 필요하면 `skillsound.js` 방식으로 발동음도 wav로 교체 |
| 타격음 | 두 스킬 모두 `소리1.wav` 로 고정 완료(선택 메뉴 삭제) | 소리를 바꾸려면 해당 wav 파일만 교체. 안 쓰는 소리2~10 wav 는 지워도 무방(`sound_preview.html` 만 영향) |
| 소리 검증 | 합성한 소리의 **실제 청감 품질**은 이 환경에서 들어보지 못했다(파형·스펙트럼·클릭 노이즈·음량만 수치로 확인) | 거슬리는 번호는 `tools/make_sounds.py`의 해당 함수(`rs01`…`sb10`)를 고쳐 재생성 |

## 9. 작업 기록 (다음 AI 인수인계)

작업 기록은 용량 때문에 **별도 파일로 분리**했습니다. 평소에는 열 필요 없고, 필요할 때만 여세요.

| 파일 | 내용 | 언제 여나 |
|---|---|---|

> 새 기록 규칙: 일반 기능 → `CHANGELOG.md` 맨 아래에 추가 · 비연 관련 → `BOSS_NOTES.md` 맨 아래에 추가. README 본문(1~8장)은 구조가 바뀔 때만 고칩니다.

## 화면 밖 알림 · 소리 미리듣기 (v8)
- render-offscreen.js: 종(bell)·해골(skull)이 화면 밖이면 방향 화살표+거리, 다른 맵이면 상단 안내. main.js 에서 drawBossHud 뒤에 호출.
- sounds/*/preview.html: 폴더별 미리듣기+볼륨(브라우저에만 저장, 게임 음량은 config.js). 소리 파일을 추가하면 목록은 자동 갱신되지 않음.
- v9: 하단 정보창에 이동속도 추가(index.html, hud.js). Ctrl 단독 입력으로 개발자 모드 토글(hud.js).
- v10: 폭풍의 눈은 돌만 발사(boss.js, treeChance 미사용). 종소리 1회(bell.js). 가죽신발 boots_leather 추가(멧돼지 가죽 10개, 보유 시 이속 +20, stats.js bootsSpeed).

- v11: 비연전은 종(bell.js) → field.js startFieldBoss 로만 시작. 상태 객체는 duel(field.js). 맵 포털 그리기는 render-portal.js. 맵별 BGM 켜기/끄기 SOUND_FILES.bgm.on. 신발은 장비칸에서만 장착.
- v12: 상승 기류 두께를 updraft.insetX/insetY 로 분리. eye.interval → eye.rockInterval.
- v13: 등장 2번째 번개는 thunder_wipe.wav (thunder.wav 를 겹쳐 키운 파일 — thunder.wav 를 바꿔도 자동 반영 안 됨).
- v14: v11에서 사라진 PORTAL_NEAR 를 maps.js 에 복원 (Z 기본공격·맵 포털 오류 수정).

> **config.js 분할(14차):** 88KB 였던 `config.js` 를 `config.js`(능력치·무기·강화·조합·스킬) · `config-world.js`(구역 몬스터·구역왕·플레이어 HP) · `config-boss.js`(비연·해골·진주·네크로맨서) · `config-map.js`(맵·지상·데스나이트·샌드백·소리 기본값·줌) · `config-items.js`(인벤토리·귀환·사망/부활·재료) · `config-sound.js`(네크로맨서 소리) 로 나눴습니다. 내용은 그대로, `index.html` 에서 이 순서대로 로드합니다. 아래 표/주석의 `config.js XXX` 는 해당 `config-*.js` 안에 있습니다.

> **render 파일 분할(14차):** `render-monsters.js`(85KB)는 `render-monsters.js`(그림 도구 `MONSTER_KIT` · `MONSTER_ART` 상자 · `drawMonster`/`drawMonsterBase` · `ART_TOP`/`ART_SHADOW`) + 맵별 그림 5개 `render-monsters-forest/cave/coast/ruins/demon.js` 로, `render-necro.js`(99KB)는 `render-necro-art.js`(본체 그림) · `render-necro.js`(게임에 그리기) · `render-necro-fx.js`(손아귀·영혼 흡수) 로 나눴습니다. (※ `render-necro-ult.js` 는 영혼 대폭발 삭제와 함께 제거됨) 새 몬스터 그림은 해당 맵 파일에 `art.키 = (R, t, now, ph, fine) => {...}` 형태로 추가하고, `index.html` 로드 순서(`render-monsters.js` → `render-monsters-*.js`, `render-necro-art.js` → `render-necro.js` → `-fx`)는 바꾸지 마세요. 또 `index.html` 에서 `render-offscreen.js` 가 3번 중복 로드되던 것을 1번으로 정리했습니다.
> 쓰이지 않던 옛 파일 `render.js`(42KB)는 삭제했습니다. 파일 안의 "render.js에서 분리됨" 주석은 옛 기록일 뿐입니다.
