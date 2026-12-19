/* ==============================================================
   boss.js — 지역 보스 공통 규칙 (보스 목록 · 처치 수 기록 · 초상화 경로)   ※ 보스 전체를 다루는 파일
   · 목록은 config-boss.js 의 BOSSES. 처치 수는 state.bossKills (save.js — 캐릭터별 저장).
   · 보스 하나하나의 공격 패턴은 각자 파일: 비연 = biyeon.js · field.js, 네크로맨서 = necro.js
   · 처치 기록: combat.js damageMonster 가 보스(m.bossId)를 쓰러뜨릴 때 bossDefeated(id) 를 부른다.
   · 화면: 「지역 보스」 칸·창 = bossui.js, 보스전 상단 체력바 = render-bosshud.js
   ============================================================== */
"use strict";

const bossById = (id) => BOSSES.find(b => b.id === id) || null;
const bossKillsOf = (id) => (state.bossKills && state.bossKills[id]) || 0;                 // 그 보스를 쓰러뜨린 횟수
const bossKillTotal = () => BOSSES.reduce((n, b) => n + bossKillsOf(b.id), 0);               // 지역 보스 처치 합계 (하단 「지역 보스」 칸의 숫자)
const bossKindsDefeated = () => BOSSES.filter(b => bossKillsOf(b.id) > 0).length;           // 한 번이라도 쓰러뜨린 보스 종류 수
const bossRegionName = (b) => (MAPS[b.map] ? MAPS[b.map].name : '');                        // 보스가 있는 지역(맵) 이름
// 초상화 파일 경로: portraits/boss/<파일>  (폴더는 config.js PORTRAIT.bossDir, 파일 이름은 BOSSES[].portrait — 없으면 <id>.png)
const bossPortraitSrc = (b) => ((typeof PORTRAIT !== 'undefined' && PORTRAIT.bossDir) || 'portraits/boss').replace(/\/+$/, '') + '/' + (b.portrait || b.id + '.png');

/* 보스를 쓰러뜨렸을 때 (combat.js). 저장은 damageMonster 끝의 saveCore() 가 함 */
function bossDefeated(id){
  if (!bossById(id)) return;
  state.bossKills[id] = bossKillsOf(id) + 1;
  if (typeof renderBossUI === 'function') renderBossUI(true);   // 하단 칸 숫자 갱신 + 반짝임 (bossui.js)
}
