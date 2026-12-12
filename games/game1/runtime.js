/* ==============================================================
   runtime.js — 실행 중 상태
   플레이어, 카메라, 떠오르는 글자, 자동사냥 on/off 같은 "지금 이 순간" 값들.
   ============================================================== */
"use strict";

/* ---------- 상태 ---------- */
const player = { x: state.px, y: state.py, dir: -Math.PI/2, swing: 0 };
let camX = 0, camY = 0, camInit = false;
const floaters = [], bursts = [], sparks = [];
let atkTimer = 0;
let auto = false;
let flag = null;
let autoTarget = null, zoneTxt = '';
// 스킬 이펙트(화면 연출) 켜짐 여부 — 저장값이 없으면 config 의 SKILL_FX.defaultOn
let skillFx = num(K.skillFx, SKILL_FX.defaultOn ? 1 : 0) !== 0;
// 자동공격 켜짐 여부 — ON: 일반 공격 + 확률 스킬 자동 / OFF: 스킬 바(Q W E R T Y)로 직접 사용. 저장값이 없으면 AUTO_ATTACK.defaultOn
let autoAtk = num(K.autoAtk, AUTO_ATTACK.defaultOn ? 1 : 0) !== 0;
let last = performance.now();
