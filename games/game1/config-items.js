/* ==============================================================
   config-items.js — 인벤토리 · 귀환 · 사망/부활 · 기타 아이템 · 재료 드랍
   (config.js 를 쪼갠 파일 · config-map.js 다음에 로드)
   ============================================================== */
"use strict";

/* ───── ⑪ 인벤토리 ───── */
const EQUIP_SIZE = 6;    // 장비칸 (하단 UI의 기존 3x2 인벤토리). 여기 있는 무기만 자동 장착 후보가 됨
const BAG_COLS = 6, BAG_ROWS = 3;   // 가방(UI 에서 '가방' 버튼/B 키로 여는 창) 6 x 3
const BAG_SIZE = BAG_COLS * BAG_ROWS;
const INV_SIZE = EQUIP_SIZE + BAG_SIZE;   // 전체 칸 수. inv[0 ~ EQUIP_SIZE-1] = 장비칸, 나머지 = 가방 (옛 6칸/7칸 저장은 앞에서부터 그대로 이어짐)
/* 귀환(드워프 상점으로 순간이동) — 리그 오브 레전드처럼 '귀환 시전' 동안 가만히 서 있어야 합니다.
   key      : 귀환 단축키 (KeyboardEvent.code — 'KeyB' = B. 한글 입력 상태에서도 같은 자리 키로 동작)
   castTime : 귀환 시전 시간(초). 이 시간 동안 이동·공격(Z)·스킬 사용·자동사냥 ON 을 하면 취소됨 (귀환 버튼/B 를 다시 눌러도 취소)
   cooldown : 귀환이 '끝난 뒤' 재사용 대기(초, 0 이면 없음) — 취소했을 땐 대기 없음
   offsetY  : 상점 앞 도착 위치(상점 중심에서 아래로 px) */
const RETURN_HOME = { key: 'KeyB', castTime: 2, cooldown: 3, offsetY: 64 };
/* ───── ⑩-2 플레이어 사망 · 부활 (playerhp.js startPlayerDeath · updatePlayerDeath · respawnPlayer / render-player.js 가 그림) ─────
   HP 가 0 이 되면: 쓰러지는 모션(fall) → 쓰러져 있음(hold) → 화면이 어두워짐(fadeOut, 끝나는 순간 비연전 종료 + 부활 자리로 이동)
                    → 잠깐 암전(black) → 밝아지며 일어나는 부활 연출(revive, 앞 fadeIn 초 동안 화면이 밝아짐).  단위 = 초
   respawnMap : 부활하는 맵(0 = ① 초원의 숲) — 그 맵 드워프 상점 앞(귀환 도착 자리와 같음: RETURN_HOME.offsetY)에서 HP 가득으로 부활 */
const PLAYER_DEATH = { fall: 1.0, hold: .7, fadeOut: .6, black: .35, revive: 1.4, fadeIn: .7, respawnMap: 0 };
const BAG_KEY = 'KeyI';   // 가방 열기/닫기 단축키 (예전 B 는 귀환 단축키가 되어 I 로 옮김)
const STACK_MAX = 100;   // 한 칸에 겹칠 수 있는 최대 개수
/* ───── 기타 아이템 (장비가 아닌 것) ─────
   name  : 아이템 이름   label : 금화 모양 아이콘에 들어갈 짧은 글자(재료 아이템은 art 가 있으면 그림이 우선)   sell : 상점 판매가(1개)
   재료 아이템 전용:  mat:true(재료 표시)   art:'slime'|'hide'|'claw'|'shuriken'(그림 종류 — inventory.js matIconSVG · render-ground.js)
                     color:바닥에서 반짝이는 빛 색   desc:아이템 메뉴에 나오는 설명 */
const MISC_ITEMS = {
  gold1: { name:'+1 골드', label:'+1', sell:1 },   // 1구역 몬스터가 떨어뜨리는 아이템
  mat_slime:    { name:'끈적한 점액',   label:'점액', sell:8,   mat:true, art:'slime',    color:'#5fe0b0', desc:'슬라임에게서 얻는 재료 아이템' },
  boots_leather:{ name:'가죽신발',      label:'신발', sell:200, gear:true, art:'boots', color:'#b07a45', moveSpeed:20, desc:'멧돼지 가죽으로 만든 신발. 장비칸에 두면 장착되어 이동속도 +20 (한 켤레만 적용)' },
  mat_boar:     { name:'멧돼지 가죽',   label:'가죽', sell:30,  mat:true, art:'hide',     color:'#c98f5a', desc:'멧돼지에게서 얻는 재료 아이템' },
  mat_wolf:     { name:'늑대 발톱',     label:'발톱', sell:90,  mat:true, art:'claw',     color:'#cfe6ff', desc:'늑대에게서 얻는 재료 아이템' },
  mat_shuriken: { name:'부러진 수리검', label:'수리',  sell:5000, mat:true, art:'shuriken', color:'#9fb4c8', desc:'비연의 발톱에 달려 있던 수리검이 부러진 것. 재료 아이템 (장비 아님)' },
};

/* ───── 재료 아이템 드랍 ─────
   몬스터를 처치하면 낮은 확률로 재료 아이템이 바닥에 떨어집니다 (Z 로 줍기, 상점에서 판매 가능).
   enabled : false 면 전부 안 떨어짐
   mobs    : 몬스터 종류(world.js TYPES 의 key) → { id: 떨어지는 아이템(MISC_ITEMS), rate: 드랍률(0.05 = 5%) }.  비밀 전투 구역 안 몬스터도 같은 확률
   kingMul : 구역왕은 드랍률이 몇 배인지 (1 = 일반 몬스터와 같음)
   boss    : 보스 비연을 처치했을 때 { id, rate } (0.3 = 30%) */
const MATERIAL_DROP = {
  enabled: true,
  mobs: {
    slime: { id: 'mat_slime', rate: 0.05 },   // 슬라임 → 끈적한 점액
    boar:  { id: 'mat_boar',  rate: 0.05 },   // 멧돼지 → 멧돼지 가죽
    wolf:  { id: 'mat_wolf',  rate: 0.05 },   // 늑대   → 늑대 발톱
  },
  kingMul: 1,
  boss: { id: 'mat_shuriken', rate: 0.30 },   // 비연 → 부러진 수리검 30%
};
/* ═══════════════════ 설정 끝 ═══════════════════ */

