/* ==============================================================
   save.js — 저장 · 불러오기 · 기본 상태(state)
   골드·레벨·경험치·위치·처치 수를 브라우저에 저장하고 불러옵니다.
   ============================================================== */
"use strict";

/* ---------- 저장 ---------- */
const K = {gold:'gold', lvl:'lvl', exp:'exp', px:'px', py:'py', layout:'layout', inv:'inv', equip:'equip', kills:'kills', kingKills:'kingKills',
  skillFx:'skillFx', rsSnd:'rsSnd', sbSnd:'sbSnd',   // 스킬 이펙트 ON/OFF · Rising Slash/Storm Blade 타격음 번호
  autoAtk:'autoAtk'};                                // 자동공격 ON(1)/OFF(0)
const num = (k, d) => { const v = localStorage.getItem(k); const n = v === null ? NaN : Number(v); return Number.isFinite(n) ? n : d; };
const put = (k, v) => { try { localStorage.setItem(k, String(v)); } catch(e){} };
const loadJSON = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch(e){ return null; } };
const cntArr = (a) => ZONE_HP.map((_, i) => Math.max(0, Math.floor(Number(a && a[i]) || 0)));

const state = {
  gold: num(K.gold, 0),
  lvl: Math.min(MAX_LEVEL, Math.max(1, Math.floor(num(K.lvl, 1)))),
  exp: Math.max(0, num(K.exp, 0)),
  px: num(K.px, 0),
  py: num(K.py, 0),
  kills: cntArr(loadJSON(K.kills)),          // 구역별 일반 몬스터 처치 수
  kingKills: cntArr(loadJSON(K.kingKills)),  // 구역별 구역왕 처치 수
};

function saveCore(){
  put(K.gold, state.gold); put(K.lvl, state.lvl); put(K.exp, state.exp);
  put(K.kills, JSON.stringify(state.kills)); put(K.kingKills, JSON.stringify(state.kingKills));
}
function savePos(){ put(K.px, Math.round(player.x)); put(K.py, Math.round(player.y)); }
window.addEventListener('pagehide', savePos);
document.addEventListener('visibilitychange', () => { if (document.hidden) savePos(); });
