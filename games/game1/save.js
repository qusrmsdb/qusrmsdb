/* ==============================================================
   save.js — 저장 · 불러오기 · 기본 상태(state)
   골드·레벨·경험치·위치·처치 수를 브라우저에 저장하고 불러옵니다.
   ============================================================== */
"use strict";

/* ---------- 저장 ----------
   캐릭터별 항목(gold lvl exp px py layout inv equip kills kingKills bossKills)은 CK() 로 키 앞에 캐릭터 id 가 붙는다 (lobby.js).
   설정 항목(skillFx autoMode zoom 과 audio.js 의 sfxVol bgmVol)은 모든 캐릭터가 공유하므로 id 가 안 붙는다. */
const K = {gold:CK('gold'), lvl:CK('lvl'), exp:CK('exp'), px:CK('px'), py:CK('py'), layout:CK('layout'), inv:CK('inv'), equip:CK('equip'),
  kills:CK('kills'), kingKills:CK('kingKills'), bossKills:CK('bossKills'),
  skillFx:'skillFx',                                 // 스킬 이펙트 ON/OFF (공유 설정)
  autoMode:'autoMode',                              // 자동사냥(=Auto Attack) ON(1)/OFF(0) (공유 설정, 11차에 둘을 하나로 합침)
  lowSpec:'lowSpec',                                // 저사양 모드 ON(1)/OFF(0) (공유 설정, config.js LOW_SPEC)
  devMode:'devMode',                                // 개발자 모드 ON(1)/OFF(0) (공유 설정, config.js DEV_MODE)
  devStats:'devStats',                              // 개발자 모드에서 직접 입력한 공격력·공속·이속 (공유 설정, devedit.js)
  zoom:'zoom'};                                     // 화면 확대/축소 배율 0.5 ~ 3 (공유 설정)
const num = (k, d) => { const v = localStorage.getItem(k); const n = v === null ? NaN : Number(v); return Number.isFinite(n) ? n : d; };
// 로비 상태('__lobby:' 키)에서는 아무것도 저장하지 않는다 (게임 코드가 돌아도 저장이 오염되지 않게)
const put = (k, v) => { if (String(k).indexOf('__lobby:') === 0) return; try { localStorage.setItem(k, String(v)); } catch(e){} };
const loadJSON = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch(e){ return null; } };
const cntArr = (a) => ZONE_HP.map((_, i) => Math.max(0, Math.floor(Number(a && a[i]) || 0)));
/* 처치 수 불러오기 — 몬스터 순서를 바꾸기 전(9구역: 멧돼지·슬라임·고블린·스켈레톤·오크·트롤·골렘·가고일·드래곤)에 저장된 배열은
   길이가 9 이므로, 몬스터별로 새 구역 자리에 옮겨 담는다. 새 저장(길이 15 = ZONE_HP.length)은 그대로 읽는다.
   (world.js 보다 먼저 로드되므로 TYPES 를 못 쓰고, 옛 구역 번호 → 새 구역 번호를 직접 적어 둠) */
const OLD_ZONE_TO_NEW = [1, 0, 3, 4, 7, 8, 10, 11, 14];   // 멧돼지→2구역 · 슬라임→1구역 · 고블린→4구역 · 스켈레톤→5구역 · 오크→8구역 · 트롤→9구역 · 골렘→11구역 · 가고일→12구역 · 드래곤→15구역
function loadKills(key){
  const a = loadJSON(key);
  if (Array.isArray(a) && a.length === OLD_ZONE_TO_NEW.length) {
    const out = ZONE_HP.map(() => 0);
    OLD_ZONE_TO_NEW.forEach((ni, oi) => { out[ni] = Math.max(0, Math.floor(Number(a[oi]) || 0)); });
    return out;
  }
  return cntArr(a);
}

/* 지역 보스 처치 수 불러오기 — { 보스id: 횟수 }. 목록(config-boss.js BOSSES)에 없는 id 는 버리고, 새 보스는 0 으로 채운다 */
function loadBossKills(key){
  const o = loadJSON(key) || {}, out = {};
  for (const b of BOSSES) out[b.id] = Math.max(0, Math.floor(Number(o[b.id]) || 0));
  return out;
}

const state = {
  gold: num(K.gold, 0),
  lvl: Math.min(MAX_LEVEL, Math.max(1, Math.floor(num(K.lvl, 1)))),
  exp: Math.max(0, num(K.exp, 0)),
  px: num(K.px, 0),
  py: num(K.py, 0),
  kills: loadKills(K.kills),          // 구역별 일반 몬스터 처치 수
  kingKills: loadKills(K.kingKills),  // 구역별 구역왕 처치 수
  bossKills: loadBossKills(K.bossKills),  // 지역 보스별 처치 수 { biyeon: 0, necromancer: 0 } (boss.js)
};

function saveCore(){
  put(K.gold, state.gold); put(K.lvl, state.lvl); put(K.exp, state.exp);
  put(K.kills, JSON.stringify(state.kills)); put(K.kingKills, JSON.stringify(state.kingKills));
  put(K.bossKills, JSON.stringify(state.bossKills));
}
function savePos(){
  const p = player;
  put(K.px, Math.round(p.x)); put(K.py, Math.round(p.y));
}
window.addEventListener('pagehide', savePos);
document.addEventListener('visibilitychange', () => { if (document.hidden) savePos(); });
