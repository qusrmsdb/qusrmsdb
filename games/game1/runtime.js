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
let skillFx = num(K.skillFx, SKILL_FX.defaultOn ? 1 : 0) !== 0;
// 자동공격 켜짐 여부 — ON: 일반 공격 + 확률 스킬 자동 / OFF: 스킬 바(Q W E A S D)로 직접 사용. 저장값이 없으면 AUTO_ATTACK.defaultOn
let autoAtk = num(K.autoAtk, AUTO_ATTACK.defaultOn ? 1 : 0) !== 0;
// Auto Attack OFF 일 때 Z 키를 누르고 있는 동안 true → main.js 가 공격 속도에 맞춰 기본 공격을 내보냄 (input.js 가 켜고 끔)
let zAtk = false;
// 화면 배율 — zoomTarget: 목표값(저장됨) / zoom: 지금 화면에 적용 중인 값 (main.js 가 목표를 부드럽게 따라감). 조작은 zoom.js
let zoomTarget = Math.max(ZOOM_VIEW.min, Math.min(ZOOM_VIEW.max, num(K.zoom, ZOOM_VIEW.def)));
let zoom = zoomTarget;
let last = performance.now();
