/* ==============================================================
   stats.js — 스탯 계산
   공격력·공속·이속·강화 비용/확률·숫자 표기(fmt) 같은 계산 함수 모음.
   ============================================================== */
"use strict";

/* ---------- 스탯 ---------- */
const isMax = () => state.lvl >= MAX_LEVEL;
// 레벨 구간 지수 (config.js EXP_NEED.ranges / smooth) — ranges 는 from 이 작은 것부터. 첫 from 보다 낮은 레벨 · ranges 가 비었으면 EXP_NEED.power
function expPower(lvl){
  const R = EXP_NEED.ranges; if (!R || !R.length || lvl < R[0].from) return EXP_NEED.power;
  let i = 0; while (i + 1 < R.length && lvl >= R[i + 1].from) i++;
  const a = R[i], b = R[i + 1];
  if (!EXP_NEED.smooth || !b) return a.power;                                  // 계단식 / 마지막 구간
  return a.power + (b.power - a.power) * (lvl - a.from) / Math.max(1, b.from - a.from);   // 서서히 변화(직선으로 이음)
}
// 레벨업에 필요한 경험치: overrides(레벨별 직접 지정) > custom 또는 base × 레벨^지수(구간별) + flat × 레벨
const expNeed = (lvl) => {
  const o = EXP_NEED.overrides && EXP_NEED.overrides[lvl];
  if (o > 0) return Math.max(1, Math.floor(o));
  const raw = EXP_NEED.custom ? EXP_NEED.custom(lvl) : EXP_NEED.base * Math.pow(lvl, expPower(lvl)) + EXP_NEED.flat * lvl;
  return Math.max(1, Math.floor(raw));
};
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
const devOn = () => DEV_MODE.buttonEnabled && devMode;   // 개발자 모드 켜짐 (devStats 값으로 고정 — 처음 값은 config DEV_MODE, devedit.js 로 수정)
// 레벨당 공격력 배율(곱연산): config.js PLAYER_STATS.atkPerLevelMul ^ (레벨 - 1).  Lv.1 = ×1
const atkLevelMul = (lvl) => Math.pow(PLAYER_STATS.atkPerLevelMul || 1, Math.max(0, (lvl == null ? state.lvl : lvl) - 1));
const curseMul = () => typeof necroWeakMul === 'function' ? necroWeakMul() : 1;   // 네크로맨서 '쇠약' 저주(necro.js): 걸려 있으면 공격력 × 배율
const atkPower = () => devOn() ? Math.max(1, Math.floor(devStats.atk * curseMul())) : Math.max(1, Math.floor(
  (PLAYER_STATS.atkBase + killBonus() + (equip ? weaponAtk(equip.id, equip.plus) : 0)) * classDef().atk * atkLevelMul() * curseMul()));
const atkSpeed = () => devOn() ? Math.max(0.1, devStats.atkSpeed) : Math.max(0.1, Math.min(PLAYER_STATS.atkSpeedMax,
  (byLevel(PLAYER_STATS.atkSpeedBase, PLAYER_STATS.atkSpeedPerLevel) + weaponStat('atkSpeed')) * classDef().spd));
const bootsSpeed = () => bootsIdx() >= 0 ? MISC_ITEMS.boots_leather.moveSpeed : 0;
const moveSpeed = () => devOn() ? Math.max(0, devStats.moveSpeed) : Math.max(0, Math.min(PLAYER_STATS.moveSpeedMax,
  (byLevel(PLAYER_STATS.moveSpeedBase, PLAYER_STATS.moveSpeedPerLevel) + weaponStat('moveSpeed') + bootsSpeed()) * classDef().move));
const enhCost = (id, plus) => Math.floor(WEAPONS[id].enhCost * Math.pow(ENHANCE.costGrowth, plus));
const enhChance = (plus) => Math.max(ENHANCE.minChance, ENHANCE.baseChance - ENHANCE.chanceDown * plus);
const fmt = (n) => {
  if (n >= 1e15) return (n/1e15).toFixed(2).replace(/\.?0+$/,'') + 'P';
  if (n >= 1e12) return (n/1e12).toFixed(2).replace(/\.?0+$/,'') + 'T';
  if (n >= 1e8) return (n/1e8).toFixed(2).replace(/\.?0+$/,'') + '억';
  if (n >= 1e4) return (n/1e4).toFixed(2).replace(/\.?0+$/,'') + '만';
  return Math.round(n).toLocaleString();
};
