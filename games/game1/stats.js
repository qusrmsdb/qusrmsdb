/* ==============================================================
   stats.js — 스탯 계산
   공격력·공속·이속·강화 비용/확률·숫자 표기(fmt) 같은 계산 함수 모음.
   ============================================================== */
"use strict";

/* ---------- 스탯 ---------- */
const isMax = () => state.lvl >= MAX_LEVEL;
const expNeed = (lvl) => Math.max(1, Math.floor(EXP_NEED.custom ? EXP_NEED.custom(lvl)
  : EXP_NEED.base * Math.pow(lvl, EXP_NEED.power) + EXP_NEED.flat * lvl));
const weaponAtk = (id, plus) => Math.floor(WEAPONS[id].atk * Math.pow(ENHANCE.atkGrowth, plus));
const weaponStat = (key) => equip ? WEAPONS[equip.id][key] : 0;
const byLevel = (base, per) => base + per * (state.lvl - 1);
// 구역 몬스터 처치로 쌓인 공격력 (구역왕은 kingMultiplier 배)
// 한 구역의 보너스: 소프트캡 — 처치 수가 늘수록 cap 에 가까워지지만 넘지 않는다 (config.js KILL_ATK.cap / half)
const zoneKillBonus = (i) => {
  const n = state.kills[i] + state.kingKills[i] * KILL_ATK.kingMultiplier;
  return (KILL_ATK.cap[i] || 0) * (1 - Math.exp(-n / KILL_ATK.half));
};
const killBonus = () => {
  if (!KILL_ATK.enabled) return 0;
  let t = 0;
  for (let i = 0; i < state.kills.length; i++) t += zoneKillBonus(i);
  return KILL_ATK.maxBonus > 0 ? Math.min(t, KILL_ATK.maxBonus) : t;
};
// 직업 배율(config.js CLASSES — 공격력 atk · 공격속도 spd · 이동속도 move)은 최종값에 곱한다
const devOn = () => DEV_MODE.buttonEnabled && devMode;   // 개발자 모드 켜짐 (config.js DEV_MODE 값으로 고정)
const atkPower = () => devOn() ? Math.max(1, Math.floor(DEV_MODE.atk)) : Math.max(1, Math.floor(
  (PLAYER_STATS.atkBase + killBonus() + (equip ? weaponAtk(equip.id, equip.plus) : 0)) * classDef().atk));
const atkSpeed = () => devOn() ? Math.max(0.1, DEV_MODE.atkSpeed) : Math.max(0.1, Math.min(PLAYER_STATS.atkSpeedMax,
  (byLevel(PLAYER_STATS.atkSpeedBase, PLAYER_STATS.atkSpeedPerLevel) + weaponStat('atkSpeed')) * classDef().spd));
const moveSpeed = () => devOn() ? Math.max(0, DEV_MODE.moveSpeed) : Math.max(0, Math.min(PLAYER_STATS.moveSpeedMax,
  (byLevel(PLAYER_STATS.moveSpeedBase, PLAYER_STATS.moveSpeedPerLevel) + weaponStat('moveSpeed')) * classDef().move));
const enhCost = (id, plus) => Math.floor(WEAPONS[id].enhCost * Math.pow(ENHANCE.costGrowth, plus));
const enhChance = (plus) => Math.max(ENHANCE.minChance, ENHANCE.baseChance - ENHANCE.chanceDown * plus);
const fmt = (n) => {
  if (n >= 1e15) return (n/1e15).toFixed(2).replace(/\.?0+$/,'') + 'P';
  if (n >= 1e12) return (n/1e12).toFixed(2).replace(/\.?0+$/,'') + 'T';
  if (n >= 1e8) return (n/1e8).toFixed(2).replace(/\.?0+$/,'') + '억';
  if (n >= 1e4) return (n/1e4).toFixed(2).replace(/\.?0+$/,'') + '만';
  return Math.round(n).toLocaleString();
};
