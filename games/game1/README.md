# 파일 지도 (README) — 초원의 사냥

> **AI에게:** 이 문서만 읽어도 "무슨 작업에 어떤 파일이 필요한지" 알 수 있게 쓴 지도입니다.
> 사용자의 요청과 맞는 행을 **「3. 작업별로 필요한 파일」** 에서 찾아, 거기 적힌 파일만 요청/열람하세요.
> 파일을 새로 만들거나 역할이 바뀌면 이 문서도 같이 고쳐주세요.

## 1. 프로젝트 개요

- **무엇:** 브라우저에서 돌아가는 2D 캔버스 사냥 게임. 기사를 움직여 몬스터를 잡고, 골드·경험치로 성장한다.
- **실행:** `index.html` 더블클릭. 서버·빌드 도구 없음. 순수 HTML + JS + CSS.
- **구조:** 모듈(import)이 **아니다.** 모든 `.js`가 `<script>`로 순서대로 로드되며 **전역 변수·함수를 공유**한다.
  → 로드 순서가 중요하고, 이름이 겹치면 오류가 난다.
- **게임 내용:** **맵 5개**(13차) × 맵마다 구역 3개 = 15구역(11×11 몬스터), 구역 중앙에 구역왕, 맵마다 위쪽에 드워프 상점(구매/판매/조합/강화) + 샌드백. 맵: ①초원의 숲(슬라임·멧돼지·늑대) ②고블린 동굴(고블린·스켈레톤·좀비) ③거대 나무 숲(리자드맨·오크·트롤) ④유적지(오우거·골렘·가고일) ⑤마왕성 입구(리치·데몬·드래곤). **각 맵 오른쪽 끝 포털(Z)로 다음 맵**, 2번 맵부터 왼쪽 끝 포털로 이전 맵.
  자동 습득 스킬 2개 — **Rising Slash**(Lv10 습득, **Lv30·60·100에 범위 강화** → Lv.1~Lv.4, 플레이어가 바라보는 방향으로 발동), **Storm Blade**(Lv20 습득, 붉은 검이 사방으로 펼쳐져 빙글빙글 도는 연출, **Lv50·90·140에 범위(반경)·검 수 강화** → Lv.1~Lv.4, 발동한 자리에 고정). 자동 장착 인벤토리(**장비칸 6칸 + 가방 6x3**), 자동사냥, 구역 처치 시 공격력 영구 상승.
- **Auto Attack ON/OFF (4차, 8차에 이름·조작 변경):** HUD `Auto Attack ON/OFF` 버튼(`#atkBtn`) 또는 **Space 키**로 토글. **ON**(기본) = 기존처럼 일반 공격 자동 + 확률로 스킬 자동 발동, 스킬 바는 **안 보임**. **OFF** = 일반 공격·확률 발동이 멈추고 **`Z` 키(누르고 있으면 공격 속도대로 계속)가 기본 공격**이 되며, **스킬 바(Q W E / A S D 6칸)** 가 나타나 `Q`=Rising Slash, `W`=Storm Blade 를 직접 사용(E A S D 는 빈 슬롯). 스킬 바에 **쿨다운 표시**, 슬롯에 **마우스를 올리면 상세 카드**(8차에 `상세` 버튼·전체 창 삭제)(재사용 대기·피해·범위·다음 강화 등). 슬롯 클릭/터치로도 사용. 자세한 규칙은 「7. 주의사항」.
- **스킬 이펙트 ON/OFF:** HUD의 `이펙트 ON/OFF` 버튼. 끄면 Rising Slash·Storm Blade의 **화면 연출만** 생략(피해·소리·쿨타임은 그대로).
- **스킬 타격음:** 두 스킬 모두 `소리1.wav` 로 **고정**(선택 메뉴 삭제). 소리를 바꾸려면 `sounds/rising_slash/소리1.wav`, `sounds/storm_blade/소리1.wav` 파일을 교체.
- **조작:** 귀환 = **B**(2초 시전, 움직이면 취소) · 가방 = **I** · 개발자 모드 = 하단 `개발자` 버튼(config.js `DEV_MODE` 값으로 능력치 고정) · 이동 = **방향키**(또는 조이스틱). Auto Attack OFF 일 때 기본 공격 = **Z**, 스킬 = **Q W E / A S D**(한글 입력 상태에서도 같은 자리 키로 동작). **WASD 이동은 삭제됨.** 상호작용(상점 열기/닫기, 바닥 아이템 줍기) = **Z 키 하나뿐**(「7. 주의사항」 참고) — Z 로 할 상호작용이 없을 때만 기본 공격. **인벤토리 칸을 끌어서 게임 화면에 놓으면 그 자리 바닥에 떨어진다**(드래그 앤 드롭, 8차).
- **저장:** `localStorage` (gold, lvl, exp, px, py, layout, inv, kills, kingKills, sfxVol, bgmVol, **skillFx**(스킬 이펙트 ON=1/OFF=0), **autoAtk**(자동공격 ON=1/OFF=0))
- **언어:** 코드 주석·UI 문구 모두 한국어.

## 2. 파일 한눈에 보기

### 2-0. 캐릭터 로비 (9차 신설)
| 파일 | 역할 |
|---|---|
| `lobby.js` | 캐릭터 목록(`chars`)·생성/삭제·**`ACTIVE`(지금 캐릭터)**·`IN_LOBBY`·저장 키 `CK()`·`classDef()`·로비 UI·게임 중 `로비` 버튼(누르면 확인 없이 바로 저장 후 로비로 이동). 로비에서 **캐릭터 초상화 좌클릭 = 바로 게임 시작**. **config.js 바로 다음, save.js 앞에 로드.** 캐릭터별 저장 키는 `<id>:gold` 처럼 id 접두어(설정류 sfxVol/bgmVol/skillFx/autoAtk/zoom 은 공유). 옛 저장은 첫 실행 때 `기사` 캐릭터로 자동 이전. 로비 상태에선 `put()`이 저장 안 하고 `main.js` 가 루프를 시작하지 않음 |
| `config.js` `CLASSES` `CHAR_LIMIT` | 직업(기사/궁수/마법사) 배율·사거리·색, 캐릭터 최대 5개·이름 8자 |
| `portrait.js` | `portraitSVG(직업, id접두어)` — 로비 카드와 하단 초상화 공용 |
| `render-player.js` | 직업별 모양(`drawPlayerArcher` `drawPlayerMage`), `render-fx.js` 에 화살/마력탄(`shots`) |
| `style.css` 「9」 | 로비 디자인 |

### 2-1. 화면/문서
| 파일 | 크기 | 역할 |
|---|---|---|
| `index.html` | 4KB | 화면 뼈대(HUD·상점 창·인벤토리·**스킬 바**·스탯 창·토스트 요소) + `<script>` 로드 목록 |
| `style.css` | 23KB | 모든 HTML UI의 디자인(HUD, 상점, 인벤토리, 아이템 메뉴, 스탯 창, 소리 패널, 강화 성공/실패 플래시, **「8」 Auto Attack 버튼·스킬 바·hover 상세 카드, 「6」 인벤토리 슬롯 드래그 고스트**) |
| `README.md` | | 이 문서 (파일 지도 + 인수인계 메모). 작업이 끝나면 「9. 작업 기록」을 갱신할 것 |
| `sounds/` | 약 0.85MB | **스킬 타격음 wav 20개**: `rising_slash/소리1~10.wav`, `storm_blade/소리1~10.wav` (44.1kHz 16bit mono) + `sound_preview.html`(게임 없이 들어 보는 페이지, 더블클릭) |
| `tools/make_sounds.py` | 12KB | 위 wav를 합성해 만드는 스크립트(numpy·scipy 필요, 외부 음원 없음). `python3 tools/make_sounds.py sounds` — 게임 실행에는 불필요, 소리를 고치거나 새로 만들 때만 사용 |
| `tools/verify/*.js` | 약 30KB | **브라우저 자동 검증 스크립트 5개**(Playwright+Chromium): ①Storm 단계 경계값·실제 피해 반경·레벨업 알림·스탯 창 ②인벤토리 6칸·옛 7칸 저장 이전 ③단계별 렌더/비용 측정+스크린샷 ④자연 발동·이펙트 OFF·저장 호환 ⑤**Auto Attack ON/OFF·스킬 바·Q/W 사용·쿨다운·hover 카드·Space 토글·Z 기본공격·드래그 앤 드롭·모바일**(⚠ B6·B7·C1 은 옛 수치 기대값이라 원본에서도 실패 — 범위 단계 수치를 고칠 때 같이 정리). 게임 실행에는 불필요. 실행법은 각 파일 맨 위 주석(로컬 서버 `python3 -m http.server 8765` 후 `node tools/verify/1_tiers_damage_stats.js`, 5번은 `node tools/verify/5_autoattack_skillbar.js`). 수치/구조를 바꾼 뒤 회귀 확인용 — **`STORM_BLADE.upgrades`나 `INV_SIZE`를 바꾸면 ①②의 기대값(150/200/260/330, 6칸)도 같이 고칠 것** |

### 2-2. 설정 · 데이터 (맨 앞)
| 파일 | 크기 | 역할 |
|---|---|---|
| `config.js` | 13KB | **게임 수치 전부.** 능력치, 최고레벨/경험치식, 무기(WEAPONS), 강화(ENHANCE), 조합(RECIPES), 처치 보너스(KILL_ATK), 스킬(**SKILL**=Rising Slash: 발동확률·계수·`facingSnap`·**`upgrades`(레벨별 범위 단계)** / **STORM_BLADE**: 발동확률·계수·지속·반경·검 수·**회전 속도 `spinSpeed`**·**초당 피해 횟수 `tickRate`**·**`upgrades`(레벨별 반경/검 수/`spinSpeed`/`tickRate` 단계)**), 구역별 체력/골드/경험치, 샌드백, 음량 기본값, **`SKILL_FX`**(스킬 이펙트 기본 ON/OFF, 꺼도 스킬 이름 글자 유지 여부), 인벤토리 칸 수(`INV_SIZE`=6), **`AUTO_ATTACK`**(자동공격 기본 ON/OFF · OFF 에서도 일반 공격 유지 옵션) · **`SKILL_BAR`**(슬롯 키 6개 + 슬롯별 스킬 id), **`STORM_BLADE.cooldown`**(수동 사용 재사용 대기 6초) |

### 2-3. 게임 규칙 (로직)
| 파일 | 크기 | 역할 |
|---|---|---|
| `save.js` | 2KB | 저장 키(`K` — `skillFx` `autoAtk` 포함), `state`(gold/lvl/exp/위치/처치수), `saveCore()`, `savePos()`, 헬퍼 `num` `put` |
| `world.js` | 7KB | 구역 치수(CELL/BLOCK/GAP/ZONES), **맵 배치(13차): `MAP_COUNT` `MAP_W/H` `MAP_STRIDE` `mapRect(m)` `mapAt(x)` `mapNow()` `playRect()` `mapStart(m)` `mapNextPos/mapBackPos(m)` `shopPos/sandbagPos(m)`**, `SHOP`·`SANDBAG_POS`(지금 있는 맵의 것을 돌려주는 getter), `DG_MAP`·`DG_ROOM`(던전 맵), **`TYPES`(몬스터 15종)**, `monsters`(각각 `map` 번호 보유) 배치, `dummies`(맵마다 샌드백 1개), `targets`, 장식물 `props`, 저장 레이아웃 버전 `LAYOUT`(옛 `row15-v3-shop` 저장은 서 있던 구역의 맵 시작 지점으로 이전) |
| `maps.js` | 2KB | **맵 포털(13차 신설)**: `MAP_PORTALS[m]`(다음/이전 포털 목록) `mapPortalsHere()` `travelMap(p)` `mapInteract()`(Z) `mapTapAt()`(터치). 설정은 `config.js` 의 `MAPS` `MAP_ZONES` `MAP_PORTAL`. `dungeon.js` 다음, `main.js` 앞에 로드 |
| `stats.js` | 2KB | 계산 함수: `atkPower` `atkSpeed` `moveSpeed` `expNeed` `killBonus` `weaponAtk` `enhCost` `enhChance` + 숫자 표기 `fmt` |
| `canvas.js` | 2KB | `cv` `ctx` `vw` `vh`, 화면 크기 맞춤 `resize()`, 잔디 타일 `grassPattern` |
| `runtime.js` | 1KB | 실행 중 값: `player`, 카메라 `camX/camY`, `floaters` `bursts` `sparks`, `auto`(자동사냥), `flag`, `autoTarget`, **`skillFx`**(스킬 이펙트 켜짐 여부), **`autoAtk`**(Auto Attack 켜짐 여부), **`zAtk`**(OFF 일 때 Z 누름 중) |
| `dungeon.js` | 6KB | **비밀 던전 포털(10차)**: `dungeon` 상태, `dungeonKill`(처치 수 → 포털 생성), `spawnPortal`, `enterDungeon`/`leaveDungeon`, `dungeonInteract`(Z)/`dungeonTapAt`(터치), `updateDungeon`(포털 유지시간·제한시간·방 가두기), `dungeonZoneText`. 설정은 `config.js` 의 `SECRET_DUNGEON` |
| `input.js` | 5KB | **방향키**(WASD 없음), 터치·마우스 조이스틱, **Z 상호작용 `interact()`**(상점 열기/닫기 → 바닥 아이템 줍기, 할 게 있었으면 `true`), **Auto Attack OFF 일 때 Z 로 할 게 없으면 `zAtk=true`(누르는 동안 기본 공격, `main.js` 가 읽음)**, **Space = `toggleAutoAtk()`**, **Auto Attack OFF 일 때 Q W E A S D → `useSkillSlot()`**(`SKILL_BAR.keys`, select/input 포커스 땐 무시), ESC(닫기). 마우스 클릭 상호작용 없음, 터치 기기만 탭 보조 |
| `zoom.js` | 3KB | **화면 확대/축소(7차 신설, 50~300%).** 휠 · `+ − 0` 키 · 오른쪽 위 조절 바(`#zoomCtl`) · 터치 핀치. 범위·단계는 `config.js` 의 `ZOOM_VIEW`. 상태 `zoom`/`zoomTarget` 은 runtime.js, 적용은 main.js |
| `hud.js` | 3KB | 레벨/경험치/골드 표시 `hud()`, 자동사냥 버튼(켜면 자동공격도 같이 켬), **Auto Attack 버튼 `#atkBtn`(`paintAtk` `setAutoAtk` `toggleAutoAtk` — 끄면 자동사냥도 같이 꺼짐)**, **스킬 이펙트 버튼 `#fxBtn`(`paintFx` `setSkillFx`)**, 알림 `toast()` |
| `inventory.js` | 11KB | 인벤토리 `inv`(**6칸**, 옛 7칸 저장 이전 처리 `invOverflow`), 아이템 헬퍼(`isWeapon` `itemDef` `itemName` `sellPrice`), 스택 처리 `addTo`/`takeAt`, **자동 장착 `pickEquip`**, 바닥 아이템 `ground`, **Z 줍기 `pickGroundNear`/`PICK_RANGE`**, 터치용 `pickGroundAt`, 아이템 메뉴, 공용 `refresh()`, `say()` |
| `shop.js` | 9KB | 드워프 상점: 탭 화면 `VIEWS`(buy/sell/craft/enhance), 동작 `ACTIONS`, 열기/닫기, 근접 시 버튼 표시, 강화 성공/실패 연출 |
| `combat.js` | 5KB | `damageMonster`(처치 보상·레벨업 + **Rising Slash/Storm Blade 습득·강화 알림**), `attackNearest`(기본 공격), 타격 이펙트 데이터 `addBurst`, 화면 흔들림 `shake`, 샌드백 DPS |
| `skills.js` | 9KB | **Rising Slash**(레벨 단계 `skillTierAt`/`skillTier`, 바라보는 방향 발동 `facingVec`→`castSkill`, 줄 판정 `skillRow`) · **Storm Blade**(단계 `stormTierAt`/`stormTier`/`stormTitle`/`nextStormUpgrade`, 소환 자리 고정, 발동 시점 단계를 `storm.tier`에 스냅샷) 발동/피해/갱신 `tryProcSkills`(**자동공격 ON 일 때만** 확률 발동) `updateSkill` `startStorm` `stormHit`, **수동 사용 `manualCast(id)`(+ Storm 쿨다운 `stormCd`)**. **`skillFx`가 꺼져 있으면** 칼 연출(`swords`)·타격 버스트·화면 흔들림을 만들지 않음(피해는 `pendingRows`/`stormHit`가 그대로 처리). 타격음은 `playSkillHit()` |
| `skillbar.js` | 11KB | **스킬 바 UI(4차 신설).** `SKILL_DEFS`(스킬별 아이콘·설명·상세 행·쿨다운 getter), 6칸 슬롯 생성, `useSkillSlot(i)`(키/클릭/터치 → `manualCast`), `updateSkillBar()`(매 프레임 쿨다운 부채꼴·남은 초 갱신, 값이 바뀐 슬롯만 DOM 수정), `syncSkillBar()`(Auto Attack ON 이면 바·카드 숨김), 슬롯 hover 상세 카드 `skTip`(떠 있는 동안 0.1초마다 갱신). `상세` 버튼·전체 창은 8차에 삭제. 규칙은 `skills.js`, 여기는 표시·입력 연결만 |
| `statpanel.js` | 5KB | "스탯" 버튼 창 `renderStats()` (스킬 행: Rising Slash/Storm Blade 현재 단계·범위·다음 강화 레벨) |
| `render-dungeon.js` | 5KB | 던전 방 바닥 `drawDungeonRoom`, 포털(소용돌이+빛기둥) `drawPortals`, (화면 밖 포털 방향 화살표 `drawPortalHud` 는 14차에 삭제) |
| `main.js` | 5KB | **매 프레임 루프 `frame()`**(이동→자동사냥→공격(**Auto Attack OFF 면 Z 누르는 동안만**)→스킬→스킬 바 갱신→그리기 호출) + 시작 코드. **항상 게임 로직 중 마지막에 로드** |

### 2-4. 소리
| 파일 | 크기 | 역할 |
|---|---|---|
| `audio.js` | 28KB | 효과음 `play(이름, 음량)`, 오디오 잠금 해제 `unlock()`, 코드로 합성한 배경음악 `startBGM`, 소리 패널(음량 슬라이더). ⚠ **9~16행 `SND_DATA`는 base64 덩어리 — 열람/수정 금지**(효과음: `slash` `hit` `kill` `levelup`). 17행 이후만 보면 됨 |
| `skillsound.js` | 5KB | **스킬 타격음.** `playSkillHit(종류, 음량)`(종류 = `'risingSlash'` 또는 `'stormBlade'`), 고정 번호 `skillPick`(=소리1), `sounds/…/소리1.wav` 로딩(file://이면 `<audio>` 풀, http(s)이면 WebAudio 디코딩 병행). 파일을 못 읽으면 기존 `hit` 소리로 자동 대체. `audio.js` 다음에 로드 |

### 2-5. 그리기 (`render-*.js`) — 게임 규칙 없이 "모양"만 담당
| 파일 | 크기 | 주요 함수 | 그리는 것 |
|---|---|---|---|
| `render-util.js` | 2KB | `swordPath` `drawCrown` `eyes` | 공용 도형 헬퍼 (다른 render-*가 사용) |
| `render-ground.js` | 7KB | **`THEME`**, `drawGround` `drawTargetMark` `drawFlag` `drawGroundItems` | 구역별 이름·색, 바닥/구역 테두리/라벨, 장식물, 자동사냥 깃발, 바닥 아이템 |
| `render-shop.js` | 5KB | `drawShopFloor` `drawDwarf` `drawShop` | 상점 앞마당, 드워프, 상점 건물 |
| `render-monsters.js` | 30KB | `drawMonster` `drawMonsterBase` `MONSTER_ART`(종류별 그림 함수) `ART_TOP` `ART_SHADOW` | **다크 판타지 몬스터 9종**(7차 리디자인) + 구역왕. 미리보기: `tools/monster_preview.html` |
| `render-player.js` | 5KB | `drawPlayer` | 기사(망토·갑옷·투구·칼·휘두르기) |
| `render-skills.js` | 5KB | `drawSkillFloor`(방향에 맞게 회전한 범위 예고) `drawSkillSword` `drawSandbag` | Rising Slash, 샌드백 모양 |
| `render-storm.js` | 18KB | `drawStormFloor` `drawStorm` (+ 내부: `sbLayers` `sbOpen` `sbOmega` `sbGeom` `sbBuild` `sbBladeSub` `sbDrawSword` `sbDecor`) | **Storm Blade — 붉은 검이 사방으로 펼쳐지며 빙글빙글 도는 검의 바퀴.** 꽃처럼 펼쳐지지만 꽃은 아니고, Rising Slash 와 같은 붉은 직선 검이다. 외부 라이브러리 없이 캔버스 2D + 3D 투영(아래 「6-1」). 반경·검 수는 **`storm.tier`**(skills.js)에서 읽음 |
| `render-fx.js` | 2KB | `drawEffects` `drawFloaters` | 타격 버스트·스파크, 떠오르는 숫자(데미지/골드/알림) |
| `render-recall.js` | 6KB | `drawRecallFloor`(발밑 마법진) `drawRecallFront`(빛기둥·입자·시전 바) `drawRecallFx`(출발/도착 잔광) | 귀환 2초 시전 연출 (14차). `shop.js` 의 `recall`·`recallFx` 를 읽음 |
| `render-ui.js` | 1KB | `drawJoystick` `vignette` | 조이스틱, 화면 가장자리 어둡게 (마지막에 로드) |

## 3. 작업별로 필요한 파일

> "필수"만 열어도 되는 경우가 많습니다. 괄호 안은 해당할 때만.

| 하고 싶은 일 | 필수 파일 | 비고 |
|---|---|---|
| **수치 조정** (공격력, 체력, 골드, 경험치, 강화 확률/비용, 무기 가격, 스킬 계수/확률, 최고 레벨 등) | `config.js` | 이 파일 하나로 끝 |
| **새 무기 추가** | `config.js` | `WEAPONS`에 항목 추가(+ 조합법이면 `RECIPES`). 상점·인벤토리·아이콘은 `WEAPONS`를 자동으로 읽어 **다른 파일 수정 불필요** |
| **새 잡템/소모품 추가** | `config.js`(`MISC_ITEMS`), `inventory.js`(아이콘 `iconHTML`) | 드롭시키려면 `combat.js`의 `spawnDrop` 호출부 |
| **강화·조합·판매 규칙 변경** | `shop.js`, `stats.js`, `config.js` | 확률/비용 공식은 `stats.js`, 동작은 `shop.js`의 `ACTIONS` |
| **상점 창 구성/탭/문구 변경** | `shop.js`, `index.html`, `style.css` | 탭 버튼은 index.html, 내용은 shop.js `VIEWS` |
| **상점 NPC·샌드백 위치** | `world.js`(`SHOP`), `config.js`(`SANDBAG`) | 모양은 `render-shop.js`, `render-skills.js` |
| **새 구역/몬스터 추가** | `config.js`, `world.js`, `render-ground.js`, `render-monsters.js` | 아래 「3-1」 체크리스트 참고 |
| **몬스터 처치 보상/리스폰 변경** | `combat.js`, `config.js` | `damageMonster()`. 리스폰 시간(일반 2초/왕 10초)이 코드에 직접 박혀 있음 |
| **구역 처치 보너스(공격력 영구 상승)** | `config.js`(`KILL_ATK`), `stats.js`(`killBonus`) | 표시는 `statpanel.js` |
| **레벨업/경험치 공식** | `config.js`(`EXP_NEED`), `stats.js`(`expNeed`), `combat.js`(레벨업 루프) | |
| **새 스킬 추가** | `config.js`, `skills.js`, `render-skills.js`(또는 새 `render-*.js` + `index.html`), `main.js`, `combat.js`, `statpanel.js`, **`skillbar.js`** | 아래 「3-2」 체크리스트 참고 (`audio.js`는 새 효과음이 필요할 때) |
| **Auto Attack ON/OFF 동작·기본값·Z 기본공격·Space 토글 변경** | `config.js`(`AUTO_ATTACK`), `hud.js`(`setAutoAtk` `toggleAutoAtk`), `input.js`(Z `zAtk`·Space), `main.js`(일반 공격 조건 `zNow`), `skills.js`(`tryProcSkills` 첫 줄 `if (!autoAtk) return`) | OFF 에서도 일반 공격을 유지하고 싶으면 `AUTO_ATTACK.offKeepsBasicAttack = true` 한 줄 |
| **스킬 바 키/슬롯 배치·모양·상세 문구 변경** | `config.js`(`SKILL_BAR`), `skillbar.js`(`SKILL_DEFS`), `style.css`(「8」), `index.html`(`#skillBar`) | 키는 `KeyboardEvent.code` 문자열. 슬롯 수를 바꾸면 `keys`·`slots` 길이를 같게 하고 `style.css`의 `--ksz` 폭 계산(`/6`)·`#skSlots` 열 수도 고칠 것 |
| **스킬 수동 사용/쿨다운 규칙** | `skills.js`(`manualCast` `skillCd` `stormCd`), `config.js`(`SKILL.cooldown` / `STORM_BLADE.cooldown`) | Rising Slash 쿨다운은 자동 발동과 **공유**, Storm Blade 쿨다운은 **수동 전용**(자동 확률 발동엔 없음) |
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
| **인벤토리 변경** (칸 수, 스택, 자동 장착 규칙, 아이템 메뉴) | `inventory.js`, `config.js`(`INV_SIZE` `STACK_MAX`), `style.css`(`#inv` `.slot`) | **칸 수를 바꿀 땐 `style.css`의 `.slot` 폭 계산 `calc((100vw - 80px)/6)` 의 6도 같이 고칠 것.** 줄이면 옛 저장의 넘치는 칸은 `inventory.js` 상단의 이전 처리(합치기 → 빈칸 → 바닥)로 보존됨 |
| **스탯 창 항목 추가/수정** | `statpanel.js`, `stats.js` | 디자인은 `style.css`(`.srow` `.zt`) |
| **HUD / 버튼 / 알림 문구** | `index.html`, `hud.js`, `style.css` | 버튼 추가 시 index.html의 `#hud .actions` |
| **UI 색·글꼴·레이아웃** | `style.css` | 색 변수는 파일 맨 위 `:root` |
| **캐릭터 모양** | `render-player.js`, `render-util.js` | |
| **몬스터 모양** | `render-monsters.js`, (`world.js`의 `TYPES` 색/크기) | |
| **맵 색/구역 라벨/장식물** | `render-ground.js`(`THEME`, `drawGround`), `canvas.js`(잔디 타일), `world.js`(`props`) | |
| **타격 이펙트/데미지 숫자/화면 흔들림** | `render-fx.js`, `combat.js`(`addBurst` `shake`) | 흔들림 적용은 `main.js` |
| **스킬 타격음 바꾸기** | `sounds/rising_slash/소리1.wav` · `sounds/storm_blade/소리1.wav` 파일 교체 (번호 자체는 `skillsound.js`의 `SKILL_SOUND_NUM`=1 고정) | 선택 메뉴 없음 |
| **스킬 타격음 새로 추가/교체** | `sounds/<폴더>/소리N.wav`, `skillsound.js`(`SKILL_SOUND`, `SKILL_SOUND_COUNT`), `index.html`(선택 상자) | 같은 이름으로 wav만 바꿔 끼우면 끝. 개수를 늘리면 `SKILL_SOUND_COUNT`만 수정(선택 상자는 자동 생성). 새 스킬 소리는 `SKILL_SOUND`에 항목 추가 + `index.html`에 `<select>`/`▶` 한 줄 + `skillsound.js` 맨 아래 `UI` 배열에 한 줄 |
| **스킬 이펙트 ON/OFF 동작** | `hud.js`(`setSkillFx`), `skills.js`, `main.js`, `config.js`(`SKILL_FX`) | 새 스킬 연출을 추가하면 `main.js` 그리기 목록과 `skills.js` 생성부에 `skillFx` 조건을 꼭 달 것(「7. 주의사항」) |
| **효과음/배경음악/음량** | `audio.js` | 새 효과음은 `SND_DATA`에 base64 추가 + `SOUNDS`/`MIN_GAP` 등록. 재생은 `play('이름', 음량)` |
| **저장 항목 추가** | `save.js`(`K`, `state`, `saveCore`), 그 값을 쓰는 파일 | 기존 저장과 호환되게 기본값 필수 |
| **저장 데이터 초기화/맵 구조 변경 시 위치 리셋** | `world.js`(`LAYOUT` 문자열 변경) | 바꾸면 플레이어 위치가 시작점으로 돌아감 |
| **맵 이름·분위기(바닥 색)·장식물·맵 수 변경** | `config.js`(`MAPS` `MAP_ZONES` `MAP_PORTAL`), `world.js`, `maps.js` | `MAPS.length × MAP_ZONES` 는 `ZONES`(15)와 같아야 함. 이전 맵 포털을 없애려면 `MAP_PORTAL.backPortal=false`. 맵 크기는 `world.js`(`GRID_X` `MAP_PAD_R`) |
| **맵 포털 모양/위치/이동 규칙** | `maps.js`(`MAP_PORTALS` `travelMap`), `world.js`(`mapNextPos` `mapBackPos`), `render-dungeon.js`(`drawPortals`) | 도착 자리는 포털에서 100px 떨어짐(도착하자마자 다시 타지 않게) |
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
<script src="dungeon.js"></script>   <!-- 비밀 던전 포털 -->
<script src="maps.js"></script>   <!-- 맵 포털 (world.js · dungeon.js 뒤, main.js 앞) -->
<script src="skillbar.js"></script>   <!-- skills.js(manualCast) · shop.js(sheet) · statpanel.js(statPanel) 뒤, main.js 앞 -->
<script src="main.js"></script>
<!-- 소리 -->
<script src="audio.js"></script>
<script src="skillsound.js"></script>   <!-- audio.js 의 play/AC/sfxVol 을 쓰므로 반드시 audio.js 다음 -->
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
| `WEAPONS` `ENHANCE` `RECIPES` `SKILL` `STORM_BLADE` `ZONE_*` `KILL_ATK` `SANDBAG` `PLAYER_STATS` | config.js | stats, world, shop, inventory, combat, skills, statpanel |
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
- **구역 배열 길이 일치:** `ZONE_HP/GOLD/EXP`, `KILL_ATK.perKill`, `TYPES`, `THEME`는 모두 같은 길이여야 한다.
- 화면 UI(HTML) 요소를 JS가 `getElementById`로 잡으므로, `index.html`의 **id를 바꾸면** 해당 `.js`도 같이 고쳐야 한다. (`hud.js`, `shop.js`, `inventory.js`, `statpanel.js`, `audio.js`)

## 8. 알려진 불일치 · 남은 과제

| 위치 | 내용 | 영향 |
|---|---|---|
| (없음) | 이전에 있던 `index.html` 스크립트 목록 문제(없는 `render.js`, `audio.js` 중복 로드, `game.js` 주석 잔재)는 **해결됨.** 목록은 「4. 로드 순서」와 일치 | — |
| 스킬 | (해결됨) Storm Blade 단계 시스템 추가 — 「9. 작업 기록 3차」 | — |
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

### 2026-12 (플레이어 HP 바 · 보스 비연) — 그리기 전용
- **플레이어 HP 바** (`playerhp.js` 신설, `config.js` `PLAYER_HP.cells` = **기본 4칸**): 하단 정보창(이름 아래 `#hpBar`) + 캐릭터 머리 위(`drawPlayerHp`, `main.js` 가 `drawPlayer` 직후 호출)에 칸 단위 바. **지금은 표시만** 있고 피해 규칙은 없음 — 나중에 `hurtPlayer(칸)` / `healPlayer(칸)` 만 부르면 화면이 갱신됨. HP 는 저장 안 함. 스타일은 `style.css` `.hpbar`.
- **달빛 설원(3구역) 비밀 던전 개편** (`config.js` `SECRET_BOSS`, `dungeon.js` `enterDungeon`): 이 구역 던전은 일반 몬스터·구역왕이 **전부 없고**, 보스 **비연** 한 마리만 그려짐(`dungeon.boss`). 제한 시간 없음(`timeLimit:0`). 다른 구역 던전은 그대로. 하단 위치 글자는 `비밀 던전 · 3구역 · 보스 비연`.
- **비연 그리기** (`render-boss.js` 신설 `drawBiyeon`, 크기 `BIYEON.size`=1.0 · 바닥 룬 마법진 · 깃털 5겹 날개 · 보스 이름표/장식 체력바 포함): 참고 그림(검푸른 제비 · 붉은 얼굴/두건 · 청록 눈 · 청동 어깨갑옷 · 단검 두 자루 · 푸른 바람)을 캔버스로 재현, 날갯짓·두건 펄럭임·바람 회전·떠다니는 깃털 애니메이션. **공격·피격·체력 규칙은 아직 없음**(`monsters/targets` 에 넣지 않아 맞힐 수 없음 → 나중에 전투를 붙일 때 추가).
- 로드 순서: `playerhp.js` 는 `hud.js` 다음, `render-boss.js` 는 `render-dungeon.js` 다음.
