/* ==============================================================
   save.js — 저장 · 불러오기 · 기본 상태(state)
   골드·레벨·경험치·위치·처치 수를 브라우저에 저장하고 불러옵니다.
   ============================================================== */
"use strict";

/* ---------- 저장 ----------
   캐릭터별 항목(gold lvl exp px py layout inv equip kills kingKills)은 CK() 로 키 앞에 캐릭터 id 가 붙는다 (lobby.js).
   설정 항목(skillFx autoAtk zoom 과 audio.js 의 sfxVol bgmVol)은 모든 캐릭터가 공유하므로 id 가 안 붙는다. */
const K = {gold:CK('gold'), lvl:CK('lvl'), exp:CK('exp'), px:CK('px'), py:CK('py'), layout:CK('layout'), inv:CK('inv'), equip:CK('equip'),
  kills:CK('kills'), kingKills:CK('kingKills'),
  skillFx:'skillFx',                                 // 스킬 이펙트 ON/OFF (공유 설정)
  autoAtk:'autoAtk',                                // 자동공격 ON(1)/OFF(0) (공유 설정)
  zoom:'zoom'};                                     // 화면 확대/축소 배율 0.5 ~ 3 (공유 설정)
const num = (k, d) => { const v = localStorage.getItem(k); const n = v === null ? NaN : Number(v); return Number.isFinite(n) ? n : d; };
// 로비 상태('__lobby:' 키)에서는 아무것도 저장하지 않는다 (게임 코드가 돌아도 저장이 오염되지 않게)
const put = (k, v) => { if (String(k).indexOf('__lobby:') === 0) return; try { localStorage.setItem(k, String(v)); } catch(e){} };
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
