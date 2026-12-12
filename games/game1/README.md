# 파일 지도 (README) — 초원의 사냥

> **AI에게:** 이 문서만 읽어도 "무슨 작업에 어떤 파일이 필요한지" 알 수 있게 쓴 지도입니다.
> 사용자의 요청과 맞는 행을 **「3. 작업별로 필요한 파일」** 에서 찾아, 거기 적힌 파일만 요청/열람하세요.
> 파일을 새로 만들거나 역할이 바뀌면 이 문서도 같이 고쳐주세요.

## 1. 프로젝트 개요

- **무엇:** 브라우저에서 돌아가는 2D 캔버스 사냥 게임. 기사를 움직여 몬스터를 잡고, 골드·경험치로 성장한다.
- **실행:** `index.html` 더블클릭. 서버·빌드 도구 없음. 순수 HTML + JS + CSS.
- **구조:** 모듈(import)이 **아니다.** 모든 `.js`가 `<script>`로 순서대로 로드되며 **전역 변수·함수를 공유**한다.
  → 로드 순서가 중요하고, 이름이 겹치면 오류가 난다.
- **게임 내용:** 가로로 이어진 9개 구역(11×11 몬스터), 구역 중앙에 구역왕, 맵 위쪽에 드워프 상점(구매/판매/조합/강화) + 샌드백.
  자동 습득 스킬 2개 — **Rising Slash**(Lv10 습득, **Lv30·60·100에 범위 강화** → Lv.1~Lv.4, 플레이어가 바라보는 방향으로 발동), **Storm Blade**(Lv20 습득, 3D 칼날 연꽃 연출). 자동 장착 인벤토리(7칸), 자동사냥, 구역 처치 시 공격력 영구 상승.
- **스킬 이펙트 ON/OFF:** HUD의 `이펙트 ON/OFF` 버튼. 끄면 Rising Slash·Storm Blade의 **화면 연출만** 생략(피해·소리·쿨타임은 그대로).
- **스킬 타격음 선택:** `소리` 패널 아래쪽에서 스킬마다 `소리1~10`(또는 `기본`=기존 hit 소리)을 고르면 바로 들려주고 저장. 음원은 `sounds/` 폴더의 wav.
- **조작:** 이동 = **방향키**(또는 조이스틱). **WASD 이동은 삭제됨.** 상호작용(상점 열기/닫기, 바닥 아이템 줍기) = **Z 키 하나뿐**(「7. 주의사항」 참고).
- **저장:** `localStorage` (gold, lvl, exp, px, py, layout, inv, kills, kingKills, sfxVol, bgmVol, **skillFx**(스킬 이펙트 ON=1/OFF=0), **rsSnd**·**sbSnd**(Rising Slash·Storm Blade 타격음 번호 0~10))
- **언어:** 코드 주석·UI 문구 모두 한국어.

## 2. 파일 한눈에 보기

### 2-1. 화면/문서
| 파일 | 크기 | 역할 |
|---|---|---|
| `index.html` | 3KB | 화면 뼈대(HUD·상점 창·인벤토리·스탯 창·토스트 요소) + `<script>` 로드 목록 |
| `style.css` | 15KB | 모든 HTML UI의 디자인(HUD, 상점, 인벤토리, 아이템 메뉴, 스탯 창, 소리 패널, 강화 성공/실패 플래시) |
| `README.md` | | 이 문서 (파일 지도 + 인수인계 메모). 작업이 끝나면 「9. 작업 기록」을 갱신할 것 |
| `sounds/` | 약 0.85MB | **스킬 타격음 wav 20개**: `rising_slash/소리1~10.wav`, `storm_blade/소리1~10.wav` (44.1kHz 16bit mono) + `sound_preview.html`(게임 없이 들어 보는 페이지, 더블클릭) |
| `tools/make_sounds.py` | 12KB | 위 wav를 합성해 만드는 스크립트(numpy·scipy 필요, 외부 음원 없음). `python3 tools/make_sounds.py sounds` — 게임 실행에는 불필요, 소리를 고치거나 새로 만들 때만 사용 |

### 2-2. 설정 · 데이터 (맨 앞)
| 파일 | 크기 | 역할 |
|---|---|---|
| `config.js` | 11KB | **게임 수치 전부.** 능력치, 최고레벨/경험치식, 무기(WEAPONS), 강화(ENHANCE), 조합(RECIPES), 처치 보너스(KILL_ATK), 스킬(**SKILL**=Rising Slash: 발동확률·계수·`facingSnap`·**`upgrades`(레벨별 범위 단계)** / **STORM_BLADE**), 구역별 체력/골드/경험치, 샌드백, 음량 기본값, **`SKILL_SFX`**(스킬 타격음 기본 번호) · **`SKILL_FX`**(스킬 이펙트 기본 ON/OFF, 꺼도 스킬 이름 글자 유지 여부), 인벤토리 칸 수 |

### 2-3. 게임 규칙 (로직)
| 파일 | 크기 | 역할 |
|---|---|---|
| `save.js` | 2KB | 저장 키(`K` — `skillFx` `rsSnd` `sbSnd` 포함), `state`(gold/lvl/exp/위치/처치수), `saveCore()`, `savePos()`, 헬퍼 `num` `put` |
| `world.js` | 5KB | 맵 치수 상수(CELL/BLOCK/GAP/ZONES), 상점·샌드백 좌표, **`TYPES`(몬스터 9종)**, `monsters` 배치, `dummies`, `targets`, 장식물 `props`, 저장 레이아웃 버전 `LAYOUT` |
| `stats.js` | 2KB | 계산 함수: `atkPower` `atkSpeed` `moveSpeed` `expNeed` `killBonus` `weaponAtk` `enhCost` `enhChance` + 숫자 표기 `fmt` |
| `canvas.js` | 2KB | `cv` `ctx` `vw` `vh`, 화면 크기 맞춤 `resize()`, 잔디 타일 `grassPattern` |
| `runtime.js` | 1KB | 실행 중 값: `player`, 카메라 `camX/camY`, `floaters` `bursts` `sparks`, `auto`(자동사냥), `flag`, `autoTarget`, **`skillFx`**(스킬 이펙트 켜짐 여부) |
| `input.js` | 4KB | **방향키**(WASD 없음), 터치·마우스 조이스틱, **Z 상호작용 `interact()`**(상점 열기/닫기 → 바닥 아이템 줍기), ESC(닫기). 마우스 클릭 상호작용 없음, 터치 기기만 탭 보조 |
| `hud.js` | 2KB | 레벨/경험치/골드 표시 `hud()`, 자동사냥 버튼, **스킬 이펙트 버튼 `#fxBtn`(`paintFx` `setSkillFx`)**, 알림 `toast()` |
| `inventory.js` | 9KB | 인벤토리 `inv`, 아이템 헬퍼(`isWeapon` `itemDef` `itemName` `sellPrice`), 스택 처리 `addTo`/`takeAt`, **자동 장착 `pickEquip`**, 바닥 아이템 `ground`, **Z 줍기 `pickGroundNear`/`PICK_RANGE`**, 터치용 `pickGroundAt`, 아이템 메뉴, 공용 `refresh()`, `say()` |
| `shop.js` | 9KB | 드워프 상점: 탭 화면 `VIEWS`(buy/sell/craft/enhance), 동작 `ACTIONS`, 열기/닫기, 근접 시 버튼 표시, 강화 성공/실패 연출 |
| `combat.js` | 4KB | `damageMonster`(처치 보상·레벨업), `attackNearest`(기본 공격), 타격 이펙트 데이터 `addBurst`, 화면 흔들림 `shake`, 샌드백 DPS |
| `skills.js` | 6KB | **Rising Slash**(레벨 단계 `skillTierAt`/`skillTier`, 바라보는 방향 발동 `facingVec`→`castSkill`, 줄 판정 `skillRow`) · **Storm Blade**(소환 자리 고정) 발동/피해/갱신 `tryProcSkills` `updateSkill`. **`skillFx`가 꺼져 있으면** 칼 연출(`swords`)·타격 버스트·화면 흔들림을 만들지 않음(피해는 `pendingRows`/`stormHit`가 그대로 처리). 타격음은 `playSkillHit()` |
| `statpanel.js` | 5KB | "스탯" 버튼 창 `renderStats()` |
| `main.js` | 5KB | **매 프레임 루프 `frame()`**(이동→자동사냥→공격→스킬→그리기 호출) + 시작 코드. **항상 게임 로직 중 마지막에 로드** |

### 2-4. 소리
| 파일 | 크기 | 역할 |
|---|---|---|
| `audio.js` | 28KB | 효과음 `play(이름, 음량)`, 오디오 잠금 해제 `unlock()`, 코드로 합성한 배경음악 `startBGM`, 소리 패널(음량 슬라이더). ⚠ **9~16행 `SND_DATA`는 base64 덩어리 — 열람/수정 금지**(효과음: `slash` `hit` `kill` `levelup`). 17행 이후만 보면 됨 |
| `skillsound.js` | 5KB | **스킬 타격음.** `playSkillHit(종류, 음량)`(종류 = `'risingSlash'` 또는 `'stormBlade'`), 선택 번호 `skillPick`, `sounds/…/소리N.wav` 로딩(file://이면 `<audio>` 풀, http(s)이면 WebAudio 디코딩 병행), 소리 패널의 선택 상자·▶ 미리듣기. 파일을 못 읽으면 기존 `hit` 소리로 자동 대체. `audio.js` 다음에 로드 |

### 2-5. 그리기 (`render-*.js`) — 게임 규칙 없이 "모양"만 담당
| 파일 | 크기 | 주요 함수 | 그리는 것 |
|---|---|---|---|
| `render-util.js` | 2KB | `swordPath` `drawCrown` `eyes` | 공용 도형 헬퍼 (다른 render-*가 사용) |
| `render-ground.js` | 7KB | **`THEME`**, `drawGround` `drawTargetMark` `drawFlag` `drawGroundItems` | 구역별 이름·색, 바닥/구역 테두리/라벨, 장식물, 자동사냥 깃발, 바닥 아이템 |
| `render-shop.js` | 5KB | `drawShopFloor` `drawDwarf` `drawShop` | 상점 앞마당, 드워프, 상점 건물 |
| `render-monsters.js` | 15KB | `drawMonster` `drawMonsterBase` | 몬스터 9종 + 구역왕(왕관/붉은 오라) |
| `render-player.js` | 5KB | `drawPlayer` | 기사(망토·갑옷·투구·칼·휘두르기) |
| `render-skills.js` | 5KB | `drawSkillFloor`(방향에 맞게 회전한 범위 예고) `drawSkillSword` `drawSandbag` | Rising Slash, 샌드백 모양 |
| `render-storm.js` | 22KB | `drawStormFloor` `drawStorm` (+ 내부 미니 3D: `stormLayers` `stormPetal` `buildFacets` `addFacet` `stormDecor`) | **Storm Blade 3D 칼날 연꽃.** 외부 라이브러리 없이 캔버스 2D로 3D를 직접 계산(아래 「6-1」) |
| `render-fx.js` | 2KB | `drawEffects` `drawFloaters` | 타격 버스트·스파크, 떠오르는 숫자(데미지/골드/알림) |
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
| **새 스킬 추가** | `config.js`, `skills.js`, `render-skills.js`(또는 새 `render-*.js` + `index.html`), `main.js`, `combat.js`, `statpanel.js` | 아래 「3-2」 체크리스트 참고 (`audio.js`는 새 효과음이 필요할 때) |
| **Rising Slash 범위 단계(Lv.1→Lv.2…) 조정** | `config.js`(`SKILL.upgrades`) | 레벨·가로·세로(칸)만 고치면 끝. 계수를 단계별로 바꾸려면 항목에 `coefficient` 추가 |
| **Rising Slash 발동 방향** | `config.js`(`SKILL.facingSnap` 0/4/8), `skills.js`(`facingVec`) | 기준은 `player.dir`(마지막으로 움직인 방향) |
| **기존 스킬 동작/범위 변경** | `skills.js`, `config.js` | 모양은 `render-skills.js`(Rising Slash) / `render-storm.js`(Storm Blade) |
| **Storm Blade 모양/색/꽃잎 수** | `render-storm.js`(`stormLayers`, `stormDecor`), `config.js`(`STORM_BLADE.blades`) | 투영·조명 상수는 파일 맨 위 `S3_*` |
| **기본 공격 방식 변경** | `combat.js`(`attackNearest`), `stats.js` | 공속은 `main.js`의 `atkTimer` 부분과 연결 |
| **자동사냥 동작** | `main.js`(`frame()` 안 자동 이동), `combat.js`(`attackNearest`) | 버튼은 `hud.js`, 상태는 `runtime.js`(`auto` `flag`) |
| **조작/이동 변경** (키, 조이스틱, 터치) | `input.js`, `main.js` | 이동 키는 `input.js`의 `keys`(방향키만) + `main.js`의 `kx/ky`. 속도 값은 `config.js`(`PLAYER_STATS`) |
| **상호작용(Z) 변경/추가** | `input.js`(`interact`, `INTERACT_KEY`) | 줍기 `inventory.js`(`pickGroundNear`), 상점 `shop.js`(`openShop`/`closeShop`), 안내 문구 `index.html`(`#shopOpenBtn`) |
| **인벤토리 변경** (칸 수, 스택, 자동 장착 규칙, 아이템 메뉴) | `inventory.js`, `config.js`(`INV_SIZE` `STACK_MAX`), `style.css`(`#inv` `.slot`) | |
| **스탯 창 항목 추가/수정** | `statpanel.js`, `stats.js` | 디자인은 `style.css`(`.srow` `.zt`) |
| **HUD / 버튼 / 알림 문구** | `index.html`, `hud.js`, `style.css` | 버튼 추가 시 index.html의 `#hud .actions` |
| **UI 색·글꼴·레이아웃** | `style.css` | 색 변수는 파일 맨 위 `:root` |
| **캐릭터 모양** | `render-player.js`, `render-util.js` | |
| **몬스터 모양** | `render-monsters.js`, (`world.js`의 `TYPES` 색/크기) | |
| **맵 색/구역 라벨/장식물** | `render-ground.js`(`THEME`, `drawGround`), `canvas.js`(잔디 타일), `world.js`(`props`) | |
| **타격 이펙트/데미지 숫자/화면 흔들림** | `render-fx.js`, `combat.js`(`addBurst` `shake`) | 흔들림 적용은 `main.js` |
| **스킬 타격음 바꾸기(어떤 번호를 쓸지)** | `config.js`(`SKILL_SFX` 기본 번호) | 게임 안 `소리` 패널에서 고르면 브라우저에 저장되어 config 값보다 우선. 기본값을 바꿔도 이미 고른 사람은 저장값 유지 |
| **스킬 타격음 새로 추가/교체** | `sounds/<폴더>/소리N.wav`, `skillsound.js`(`SKILL_SOUND`, `SKILL_SOUND_COUNT`), `index.html`(선택 상자) | 같은 이름으로 wav만 바꿔 끼우면 끝. 개수를 늘리면 `SKILL_SOUND_COUNT`만 수정(선택 상자는 자동 생성). 새 스킬 소리는 `SKILL_SOUND`에 항목 추가 + `index.html`에 `<select>`/`▶` 한 줄 + `skillsound.js` 맨 아래 `UI` 배열에 한 줄 |
| **스킬 이펙트 ON/OFF 동작** | `hud.js`(`setSkillFx`), `skills.js`, `main.js`, `config.js`(`SKILL_FX`) | 새 스킬 연출을 추가하면 `main.js` 그리기 목록과 `skills.js` 생성부에 `skillFx` 조건을 꼭 달 것(「7. 주의사항」) |
| **효과음/배경음악/음량** | `audio.js` | 새 효과음은 `SND_DATA`에 base64 추가 + `SOUNDS`/`MIN_GAP` 등록. 재생은 `play('이름', 음량)` |
| **저장 항목 추가** | `save.js`(`K`, `state`, `saveCore`), 그 값을 쓰는 파일 | 기존 저장과 호환되게 기본값 필수 |
| **저장 데이터 초기화/맵 구조 변경 시 위치 리셋** | `world.js`(`LAYOUT` 문자열 변경) | 바꾸면 플레이어 위치가 시작점으로 돌아감 |
| **새 `.js` 파일 추가** | `index.html` | 아래 「4. 로드 순서」에 맞는 자리에 `<script>` 추가 |

### 3-1. 새 구역/몬스터 추가 체크리스트
구역 수는 **여러 파일의 배열 길이가 서로 맞아야** 합니다(현재 9).
1. `config.js` — `ZONE_HP`, `ZONE_GOLD`, `ZONE_EXP`, `KILL_ATK.perKill` 배열 끝에 값 추가
2. `world.js` — `ZONES` 숫자 올리기, `TYPES`에 몬스터 추가 (구역은 **오른쪽으로만** 추가, 최대 `ZONE_SLOTS`=30)
3. `render-ground.js` — `THEME`에 구역 이름/색 추가 (스탯 창·구역 표시 이름도 여기서 가져옴)
4. `render-monsters.js` — `drawMonsterBase`에 새 몬스터 그림 추가
5. (저장은 `ZONE_HP.length` 기준으로 자동 확장되어 `save.js`는 수정 불필요)

### 3-2. 새 스킬 추가 체크리스트
1. `config.js` — 새 스킬 설정 객체(`SKILL`·`STORM_BLADE`처럼 `name` `learnLevel` `procChance` `coefficient`…)
2. `skills.js` — 발동(`tryProcSkills`에 추가), 피해/상태 갱신(`updateSkill`에 추가)
3. `render-skills.js` — 바닥/본체 그리기 함수
4. `main.js` — `frame()`의 그리기 목록에 위 그리기 함수 호출 추가
5. `combat.js` — 레벨업 시 습득 알림 목록 `[SKILL, STORM_BLADE]`에 추가 (Rising Slash 강화 알림은 `skillTierAt` 비교로 따로 처리)
6. `statpanel.js` — 스킬 행 추가
7. `skills.js`·`main.js` — 새 스킬의 연출은 **`skillFx` 조건**(생성부·그리기부)을 달 것. 타격음은 `skillsound.js`의 `SKILL_SOUND`·`UI` 배열에 추가해 `playSkillHit`로 재생
8. (`audio.js` — 새 효과음이 필요할 때)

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
<script src="hud.js"></script>
<script src="inventory.js"></script>
<script src="shop.js"></script>
<script src="combat.js"></script>
<script src="skills.js"></script>
<script src="statpanel.js"></script>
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
| `interact` `INTERACT_KEY` `keys` | input.js | (내부) `keys`는 main.js가 읽음 |
| `pickGroundNear` `PICK_RANGE` `pickGroundAt` | inventory.js | input(Z 줍기 / 터치 탭) |
| `S3_*` `G` `Q` `stormLayers` `stormPetal` … | render-storm.js | (이 파일 안에서만 사용. 전역이라 이름 겹침 주의) |
| **`THEME`** | render-ground.js | render-monsters, **statpanel.js, main.js**(구역 이름 표시) |
| `play` `unlock` `closeSound` | audio.js | 입력/버튼/전투/상점 전반 |
| `SKILL_SFX` `SKILL_FX` | config.js | skillsound(기본 번호), runtime(`skillFx` 기본값), skills(`keepCalloutOnOff`) |
| `skillFx` | runtime.js | hud(`setSkillFx`), skills, main(그리기 생략) |
| `setSkillFx` `paintFx` `fxBtn` | hud.js | (버튼 내부) |
| `playSkillHit` `skillPick` `SKILL_SOUND` `skPool` `skPrime` … | skillsound.js | skills (`playSkillHit`). `audio.js`의 `AC` `audioReady` `sfxVol` `webAudioOK` `play` 를 읽음 |
| `closeMenu` | inventory.js | input, shop, statpanel, audio |
| `closeStats` | statpanel.js | audio |

> 규칙(로직) 파일이 `render-ground.js`의 `THEME`를 쓰는 점(statpanel, main)이 유일하게 "그리기 → 로직" 방향의 의존이다. 구역 이름을 바꿀 땐 `THEME`만 고치면 된다.

## 6. 한 프레임의 흐름 (main.js `frame()`)

1. 입력 읽기(**방향키**/조이스틱) → 이동. 수동 조작이 들어오면 자동사냥 자동 해제. (Z 상호작용은 프레임 루프가 아니라 `keydown` 이벤트에서 즉시 처리)
2. 자동사냥이면 깃발 지점에서 가장 가까운 몬스터로 이동
3. 월드 경계 보정, 현재 구역 이름 갱신, 카메라 추적
4. 죽은 몬스터 리스폰 확인
5. 공격 타이머 → `attackNearest()` → `damageMonster()` (골드·경험치·레벨업·처치 보너스) → `tryProcSkills()` (확률로 스킬 발동 — Rising Slash 는 **현재 바라보는 방향 `player.dir`**, 가장 가까운 적과 무관)
6. `updateSkill()` / `updateShopProximity()`
7. 그리기: 바닥 → 상점 바닥 → 스킬 바닥(Rising Slash 예고칸 · Storm 장판/그림자 — **`skillFx` OFF면 생략**) → 바닥 아이템 → (y좌표 순으로 몬스터·깃발·플레이어·상점·샌드백·스킬 정렬해서 그림 — 스킬 본체(Storm/칼)는 `skillFx` OFF면 목록에 넣지 않음) → 이펙트 → 떠오르는 숫자 → 조이스틱 → 비네트

### 6-1. Storm Blade 3D 연출 구조 (`render-storm.js`)

외부 라이브러리 없이 캔버스 2D 위에서 3D를 직접 계산한다(더블클릭 실행 유지). 그리기 전용이라 게임 규칙은 건드리지 않는다.

- **투영:** 비스듬히 위에서 내려다보는 투영. 땅(z=0)은 게임 좌표와 1:1이라 **피해 범위 원(`STORM_BLADE.radius`)이 그대로 보이고**, 높이(z)만큼 화면 위로 솟는다. `S3_K`(높이→화면 비율), `S3_PERSP`(원근).
- **꽃잎 = 칼날 메시:** 단면 4구간(`S3_U/S3_W/S3_T`) × 마름모 단면 → 면(facet) 12장 + 금빛 가드 2장. 위로 말리고(`bend`) 비틀린다(`tw`). 면마다 법선 → 뒷면 제거 → 조명(`S3_L1` 주광, `S3_L2` 보조광, 반사, 림라이트) → 칼날 방향 그라디언트.
- **4겹(`stormLayers`):** 바깥 겹 끝이 피해 반경과 일치(`len`을 역산). 겹마다 회전 속도·방향(`rs`)이 다르고 색이 장미빛→주황→금→백금으로 바뀐다.
- **개화(`stormOpen`):** 봉오리(거의 수직) → 활짝 → 살짝 넘쳤다 안착, 끝나기 0.6초 전부터 다시 오므라들며 페이드.
- **깊이 정렬:** 면을 `d = y*S3_K + z`(클수록 카메라 쪽) 로 정렬해 먼 것부터 그림. 장식(궤적·고리·불씨·꽃잎 조각)은 `stormDecor(pass)`가 **꽃 뒤(pass 0)/앞(pass 1)** 으로 나눠 그려서 앞뒤가 맞는다.
- **바닥(`drawStormFloor`):** 붉은 장판·갈라진 땅·마법진·충격파 + **꽃잎 그림자**(한 번에 채워 겹쳐도 진해지지 않음).
- **성능:** `shadowBlur` 미사용, 면 객체 풀(`S3_LIST`) 재사용, 프레임당 면 약 200장.
- 새 `S3_*`/`G`/`Q` 이름은 전역이다 — 다른 파일에서 같은 이름을 만들지 말 것.

## 7. 주의사항

- **조작 규칙(사용자 지시):** ① **WASD 이동은 없다**(이동 = 방향키/조이스틱). 다시 넣지 말 것. ② **게임 안 상호작용은 Z 하나로 통일** — 새 상호작용을 만들면 `input.js`의 `interact()`에 이어 붙이고 마우스 클릭/다른 키를 쓰지 말 것. ③ 예외(의도된 것): HUD·상점·인벤토리·스탯 창의 **버튼(자동사냥/스탯/소리/탭/구매 등)은 마우스로 누를 수 있다**(창 안의 UI라서). `ESC`는 창 닫기용으로 남겨 둠. ④ 키보드가 없는 **터치 기기**에서만 탭으로 줍기·상점 열기 보조가 동작하고 `#shopOpenBtn`이 눌린다(`style.css`의 `@media (hover:hover) and (pointer:fine)`에서 마우스 환경은 `pointer-events:none`).
- **Rising Slash 방향:** `tryProcSkills()`는 적을 보지 않는다. `player.dir`(마지막 이동 방향 = 캐릭터가 그려지는 방향)을 `facingVec()`로 바꿔 발사한다. 가만히 서 있으면 마지막으로 움직인 방향.
- **Rising Slash 단계:** 단계 정보는 시전 시점에 `pendingRows[].tier`로 복사해 둔다(시전 도중 레벨업해도 그 발동은 영향 없음). 단계 표시 이름은 항상 `skillTitle(lv)` → `Rising Slash Lv.N`.
- **스킬 이펙트 OFF 규칙:** `skillFx === false` 일 때 **'그리는 것'만** 끈다 — 피해 계산·쿨타임·Storm 타이머·소리는 건드리지 않는다. 구체적으로 ① `main.js`가 `drawSkillFloor/drawStormFloor/drawStorm/drawSkillSword`를 호출하지 않고 ② `castSkill`이 `swords`(칼 연출)를 만들지 않고 ③ `stormHit`의 타격 버스트와 스킬 화면 흔들림을 생략하고 ④ 스킬 이름 글자(`callout`)는 `SKILL_FX.keepCalloutOnOff`(기본 true)면 유지. 일반 공격·몬스터 처치 이펙트와 데미지 숫자는 스킬 이펙트가 아니므로 계속 나온다. **새 스킬 연출을 만들 때 위 두 곳(생성부·그리기부)에 `skillFx` 조건을 빠뜨리지 말 것.**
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
| 스킬 | Storm Blade 에는 Rising Slash 같은 단계(업그레이드) 시스템이 없다 (요청 범위 밖) | 필요하면 `SKILL.upgrades` 방식(`skillTierAt`)을 본떠 확장 |
| 효과음 | Storm Blade **발동**음은 기존 `levelup` 재사용(타격음만 `sounds/`로 교체됨) | 필요하면 `skillsound.js` 방식으로 발동음도 wav로 교체 |
| 타격음 | 사용자가 `소리1~10` 중 마음에 드는 번호를 아직 고르지 않았다(기본값 `SKILL_SFX`=1) | 번호를 받으면 `config.js` `SKILL_SFX`만 수정. 안 쓰는 wav를 지우고 싶으면 `SKILL_SOUND_COUNT`·선택 상자도 정리 |
| 소리 검증 | 합성한 소리의 **실제 청감 품질**은 이 환경에서 들어보지 못했다(파형·스펙트럼·클릭 노이즈·음량만 수치로 확인) | 거슬리는 번호는 `tools/make_sounds.py`의 해당 함수(`rs01`…`sb10`)를 고쳐 재생성 |

## 9. 작업 기록 (다음 AI 인수인계)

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
