/* ==============================================================
   runtime.js — 실행 중 상태
   플레이어, 카메라, 떠오르는 글자, 자동사냥 on/off 같은 "지금 이 순간" 값들.
   ============================================================== */
"use strict";

/* ---------- 상태 ---------- */
const player = { x: state.px, y: state.py, dir: -Math.PI/2, swing: 0, side: 1 };   // side: 기사가 이번에 휘두르는 방향(1 | -1, 공격할 때마다 번갈아)
let camX = 0, camY = 0, camInit = false;
const floaters = [], bursts = [], sparks = [];
let atkTimer = 0;
let auto = false;
let flag = null;
let autoTarget = null, zoneTxt = '';
// 공격 대상 고정(타겟 락): 한 번 정해진 대상은 처치될 때까지 바뀌지 않는다 (combat.js attackNearest · main.js 자동사냥이 같이 사용)
let lockTarget = null;
// 원거리 직업(궁수·마법사)의 날아가는 화살/마력탄 연출 (render-fx.js 가 그림, 피해는 발사 즉시 들어감)
const shots = [];
// 기사 기본공격의 베기 궤적 · 타격 섬광 (combat.js 가 만들고 render-fx.js 가 그림)
const slashFx = [];
// 스킬 이펙트(화면 연출) 켜짐 여부 — 저장값이 없으면 config 의 SKILL_FX.defaultOn
let skillFx = num(K.skillFx, SKILL_FX.defaultOn && !lowSpec ? 1 : 0) !== 0;   // 저사양이면 처음엔 꺼 둠
// 자동사냥 켜짐 여부 — ON: 깃발 근처 적을 쫓아가 일반 공격 + 확률 스킬 자동(스킬 바 잠김) / OFF: 스킬 바(Q W E A S D)로 직접 사용. 저장값이 없으면 AUTO_ATTACK.defaultOn
let autoAtk = num(K.autoMode, AUTO_ATTACK.defaultOn ? 1 : 0) !== 0;
// 11차: 자동사냥(auto)과 Auto Attack(autoAtk)은 하나로 합쳐져 항상 같은 값이다 (hud.js setAuto 만 바꿈). 켜진 채 시작하면 지금 자리가 깃발
auto = autoAtk; if (auto) flag = { x: player.x, y: player.y };
// 개발자 모드 — 켜면 공격력·공속·이속이 config.js DEV_MODE 값으로 고정 (stats.js 가 읽음, 버튼은 hud.js). DEV_MODE.buttonEnabled=false 면 항상 꺼짐
let devMode = DEV_MODE.buttonEnabled && num(K.devMode, DEV_MODE.defaultOn ? 1 : 0) !== 0;
// 개발자 모드의 공격력·공속·이속 — 하단 정보창에서 직접 바꿀 수 있음(devedit.js). 입력한 적이 없는 항목은 config DEV_MODE 값
const devStats = { atk: DEV_MODE.atk, atkSpeed: DEV_MODE.atkSpeed, moveSpeed: DEV_MODE.moveSpeed, hp: PLAYER_HP.cells };   // hp = 최대 체력칸
const devSaved = loadJSON(K.devStats) || {};
for (const k in devStats) if (Number.isFinite(devSaved[k])) devStats[k] = devSaved[k];
// Z 키를 누르고 있는 동안 true (ON/OFF 모두) → main.js 가 공격 속도에 맞춰 기본 공격을 내보냄 (input.js 가 켜고 끔)
let zAtk = false;
// 화면 배율 — zoomTarget: 목표값(저장 안 함 — 새로고침 · 재시작하면 항상 ZOOM_VIEW.def = 100%) / zoom: 지금 화면에 적용 중인 값 (main.js 가 목표를 부드럽게 따라감). 조작은 zoom.js
let zoomTarget = ZOOM_VIEW.def;
let zoom = zoomTarget;
let last = performance.now();
