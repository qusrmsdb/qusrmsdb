/* ==============================================================
   config-boss.js — 보스 몬스터 전체 목록 「지역 보스」 (BOSSES)
   (config-biyeon.js · config-necro.js 다음에 로드. 보스 하나하나의 수치는 그 파일들에 있고, 여기는 '목록'만 다룬다)
   ★ 이 파일 이름에 boss 가 들어간 파일은 전부 '보스 전체'를 다룬다 (비연 전용 파일은 biyeon, 네크로맨서 전용은 necro 로 시작):
       config-boss.js · boss.js · bossui.js · render-bosshud.js
   ============================================================== */
"use strict";

/* ───── ⑧-4 지역 보스 목록 ─────
   지역(맵)마다 사냥터를 지키는 보스입니다. 하단 정보창의 「지역 보스」 칸과 그 창, 보스전 상단 체력바가 이 목록을 읽습니다.
   처치 수는 캐릭터별로 저장됩니다 (save.js state.bossKills — 보스를 쓰러뜨릴 때마다 combat.js 가 boss.js bossDefeated 를 부름).
   id       : 보스 id — 보스 몬스터의 m.bossId · 처치 수 저장 키 · 초상화 파일 이름(기본 <id>.png)과 같음. 한번 정하면 바꾸지 말 것(저장이 끊김)
   name     : 화면에 보이는 이름 (각 보스 설정의 name 을 그대로 씀)
   map      : 이 보스가 있는 지역 = 맵 번호 (0 = 초원의 숲, 1 = 고블린 동굴 …)  → 지역 이름은 MAPS[map].name
   portrait : (선택) 초상화 파일 이름 — portraits/boss/ 폴더 안 (기본 '<id>.png')
   ★ 새 보스를 넣는 법: ① 보스 설정(config-<보스>.js) ② 이 목록에 한 줄 ③ portraits/boss/<id>.png ④ 보스 몬스터에 bossId: '<id>' (처치되면 자동으로 세어짐)
                        ⑤ 보스전 체력바에 띄우려면 render-bosshud.js 의 BOSS_LIVE 에 한 줄 */
const BOSSES = [
  { id: 'biyeon',      name: BIYEON_BOSS.name, map: Math.floor(BIYEON_BOSS.zone / MAP_ZONES) },   // 초원의 숲 — 비연의 종 → 현장 보스전 (field.js · biyeon.js)
  { id: 'necromancer', name: NECROMANCER.name, map: Math.floor(NECROMANCER.zone / MAP_ZONES) },   // 고블린 동굴 — 해골 → 네크로맨서 (necro.js)
];
