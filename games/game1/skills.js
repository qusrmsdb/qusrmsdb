/* ==============================================================
   skills.js — 스킬
   Rising Slash(SKILL · 레벨별 범위 단계 · 바라보는 방향 발동)와 Storm Blade(STORM_BLADE · 레벨별 범위 단계 · 소환 자리 고정) 스킬의 발동 · 피해 · 갱신.
   ============================================================== */
"use strict";

/* ---------- 스킬 (자동 습득 · 공격 중 확률 발동) ---------- */
const ROW_DELAY = 0.08;               // 검이 앞줄부터 차례로 솟는 간격(초)
const swords = [], pendingRows = [];
let skillCd = 0;
const hasSkill = (sk) => state.lvl >= sk.learnLevel;
const DIRS = [{x:1,y:0},{x:-1,y:0},{x:0,y:1},{x:0,y:-1}];
const callout = (txt, col, dy) => (skillFx || SKILL_FX.keepCalloutOnOff) && floaters.push({ x: player.x, y: player.y - PLAYER_R - 28 - (dy || 0), txt, life: 1.1, size: 16, col });   // dy: 말풍선끼리 안 겹치게 위로 띄울 px

/* ---- Rising Slash 단계(Lv.1 → Lv.2 …): 레벨에 따라 범위가 커짐 ---- */
// 주어진 플레이어 레벨에서의 단계 {lv, width, length, coefficient}
function skillTierAt(plv){
  let t = { lv: 1, width: SKILL.width, length: SKILL.length, coefficient: SKILL.coefficient };
  for (const u of SKILL.upgrades || []) {
    if (plv >= u.level) t = { lv: t.lv + 1, width: u.width, length: u.length, coefficient: u.coefficient != null ? u.coefficient : t.coefficient };
  }
  return t;
}
const skillTier = () => skillTierAt(state.lvl);
const skillTitle = (lv) => SKILL.name + ' Lv.' + lv;                 // 예) Rising Slash Lv.2
const nextUpgrade = () => (SKILL.upgrades || []).find(u => state.lvl < u.level) || null;

/* ---- Storm Blade 단계(Lv.1 → Lv.2 …): 레벨에 따라 범위(반경)·검 수가 커짐 ---- */
// 주어진 플레이어 레벨에서의 단계 {lv, radius, blades, coefficient, duration, spinSpeed, tickRate}. upgrades 에서 생략한 값은 앞 단계 값을 이어받음
function stormTierAt(plv){
  let t = { lv: 1, radius: STORM_BLADE.radius, blades: STORM_BLADE.blades, coefficient: STORM_BLADE.coefficient, duration: STORM_BLADE.duration,
    spinSpeed: STORM_BLADE.spinSpeed, tickRate: STORM_BLADE.tickRate };
  for (const u of STORM_BLADE.upgrades || []) {
    if (plv >= u.level) t = { lv: t.lv + 1, radius: u.radius != null ? u.radius : t.radius, blades: u.blades != null ? u.blades : t.blades,
      coefficient: u.coefficient != null ? u.coefficient : t.coefficient, duration: u.duration != null ? u.duration : t.duration,
      spinSpeed: u.spinSpeed != null ? u.spinSpeed : t.spinSpeed, tickRate: u.tickRate != null ? Math.max(1, u.tickRate) : t.tickRate };
  }
  return t;
}
const stormTier = () => stormTierAt(state.lvl);
const stormTitle = (lv) => STORM_BLADE.name + ' Lv.' + lv;           // 예) Storm Blade Lv.2
const nextStormUpgrade = () => (STORM_BLADE.upgrades || []).find(u => state.lvl < u.level) || null;

// 바라보는 방향(라디안) → 발동 방향 벡터. facingSnap 이 4/8 이면 그 방향 수로 맞춤
function facingVec(a){
  const n = SKILL.facingSnap;
  if (n === 4 || n === 8) { const st = Math.PI * 2 / n; a = Math.round(a / st) * st; }
  return { x: Math.cos(a), y: Math.sin(a) };
}
// 스킬 범위 안에서 몇 번째 줄인지 (범위 밖이면 -1)
function skillRow(m, ox, oy, f, tier){
  const dx = m.x - ox, dy = m.y - oy;
  const fwd = dx * f.x + dy * f.y, lat = dx * -f.y + dy * f.x, half = tier.width * CELL / 2;
  if (lat < -half || lat >= half) return -1;
  const r = Math.floor((fwd + 20) / CELL);
  return r >= 0 && r < tier.length ? r : -1;
}
function castSkill(f){
  const ox = player.x, oy = player.y, tier = skillTier(), ang = Math.atan2(f.y, f.x);
  skillCd = SKILL.cooldown;
  player.swing = .22;
  for (let r = 0; r < tier.length; r++) {
    pendingRows.push({ row: r, ox, oy, f, tier, t: -r * ROW_DELAY, power: atkPower() });
    if (!skillFx) continue;        // 이펙트 OFF: 칼 연출(swords)은 만들지 않음 — 피해는 위 pendingRows 로 그대로 들어감
    for (let c = 0; c < tier.width; c++) {
      const fwd = r * CELL - 20 + CELL / 2, lat = (c - (tier.width - 1) / 2) * CELL;
      swords.push({ x: ox + f.x * fwd - f.y * lat, y: oy + f.y * fwd + f.x * lat, ang,
        t: -r * ROW_DELAY, lean: (Math.random() - .5) * .22, burst: false });
    }
  }
}
// 가까운 적이 아니라 '플레이어가 바라보는 방향(player.dir)'으로 발동
// 확률 자동 발동은 자동공격 ON 일 때만. OFF 면 manualCast(Q W 키)로만 나감
function tryProcSkills(){
  if (!autoAtk) return;
  if (hasSkill(SKILL) && skillCd <= 0 && Math.random() < SKILL.procChance) {
    castSkill(facingVec(player.dir)); callout(skillTitle(skillTier().lv), '#ff8a6a');
  }
  if (hasSkill(STORM_BLADE) && Math.random() < STORM_BLADE.procChance) startStorm();
}

/* ---- 수동 사용 (자동공격 OFF · 스킬 바 Q W E A S D) ----
   반환: 'ok' 시전됨 / 'cooldown' 재사용 대기 중 / 'locked' 아직 미습득 / 'auto' 자동공격 ON 이라 수동 사용 불가
   Rising Slash 쿨다운 = skillCd(SKILL.cooldown, 자동 발동과 공유), Storm Blade 쿨다운 = stormCd(STORM_BLADE.cooldown, 수동 전용) */
let stormCd = 0;
function manualCast(id){
  if (autoAtk) return 'auto';
  if (id === 'risingSlash') {
    if (!hasSkill(SKILL)) return 'locked';
    if (skillCd > 0) return 'cooldown';
    castSkill(facingVec(player.dir)); callout(skillTitle(skillTier().lv), '#ff8a6a');
    return 'ok';
  }
  if (id === 'stormBlade') {
    if (!hasSkill(STORM_BLADE)) return 'locked';
    if (stormCd > 0) return 'cooldown';
    startStorm(); stormCd = STORM_BLADE.cooldown;
    return 'ok';
  }
  return 'locked';
}

/* Storm Blade — 발동된 자리에 고정되어 사방으로 펼쳐져 회전하는 붉은 검들 (플레이어를 따라다니지 않음)
   storm.tier = 발동 시점의 단계 스냅샷 (반경·검 수·계수·지속시간). 그리기(render-storm.js)도 이 값을 읽음 */
const storm = { left: 0, age: 0, spin: 0, tick: 0, x: 0, y: 0, tier: stormTierAt(1) };
function startStorm(){
  const tier = stormTier();
  if (storm.left <= 0) {
    storm.tier = tier;
    storm.x = player.x; storm.y = player.y; storm.age = 0; storm.spin = Math.random() * 6.28; storm.tick = 1 / tier.tickRate;
    callout(stormTitle(tier.lv), '#7fe9ff');
    // 발동음: 새로 소환될 때만, Storm Blade 전용 소리로. (예전엔 레벨업 효과음 'levelup' 을 재사용해서
    // 타격 중 확률 발동 · 재발동 때마다 "레벨업 소리"가 났던 버그가 있었음)
    playSkillHit('stormBlade', .4);
  } else if (tier.lv > storm.tier.lv) {
    storm.tier = tier;      // 켜져 있는 동안 강화 레벨에 도달했다면 다음 갱신부터 새 단계 적용 (위치·나이는 그대로)
  }
  storm.left = storm.tier.duration;      // 이미 켜져 있으면 지속시간만 새로 채움 (위치는 처음 소환된 자리 유지, 재발동은 소리 없음)
}
function stormHit(){
  const T = storm.tier;
  const R = T.radius * Math.min(1, storm.age / .35);   // 펼쳐지는 동안은 범위도 함께 커짐
  const per = atkPower() * T.coefficient / T.tickRate;
  let hit = false;
  for (const m of targets) {
    if (m.dead) continue;
    const lim = R + m.r;
    if (Math.abs(m.x - storm.x) > lim || Math.abs(m.y - storm.y) > lim) continue;
    if (Math.hypot(m.x - storm.x, m.y - storm.y) > lim) continue;
    hit = true;
    if (skillFx) bursts.push({ x: m.x, y: m.y, life: .24, max: .24, size: .7 });
    damageMonster(m, Math.max(1, Math.round(per * (0.9 + Math.random() * 0.2))));
  }
  if (hit) { playSkillHit('stormBlade', .5); if (skillFx) shake = Math.max(shake, 3); }
}
function updateStorm(dt){
  if (storm.left <= 0) return;
  storm.left -= dt; storm.age += dt; storm.spin += dt * storm.tier.spinSpeed;
  storm.tick -= dt;
  const step = 1 / storm.tier.tickRate;
  while (storm.tick <= 1e-6) { storm.tick += step; stormHit(); }
  if (storm.left < 0) storm.left = 0;
}

function updateSkill(dt){
  if (skillCd > 0) skillCd = Math.max(0, skillCd - dt);
  if (stormCd > 0) stormCd = Math.max(0, stormCd - dt);
  for (let i = 0; i < pendingRows.length; i++) {
    const p = pendingRows[i];
    p.t += dt;
    if (p.t < 0.05) continue;       // 검이 올라오는 순간에 데미지
    pendingRows.splice(i--, 1);
    let hit = false;
    for (const m of targets) {
      if (m.dead || skillRow(m, p.ox, p.oy, p.f, p.tier) !== p.row) continue;
      hit = true;
      damageMonster(m, Math.max(1, Math.round(p.power * p.tier.coefficient * (0.9 + Math.random()*0.2))));
    }
    if (skillFx) shake = Math.max(shake, hit ? 9 : 5);
    play('slash', .5); if (hit) playSkillHit('risingSlash', .6);
  }
  for (let i = swords.length - 1; i >= 0; i--) {
    const s = swords[i];
    s.t += dt;
    if (s.t >= 0 && !s.burst) {
      s.burst = true;
      for (let k = 0; k < 9; k++) {
        const a = -Math.PI/2 + (Math.random() - .5) * 2.2, sp = 90 + Math.random()*170;
        sparks.push({ x: s.x + (Math.random()-.5)*24, y: s.y, vx: Math.cos(a)*sp, vy: Math.sin(a)*sp,
          life:.45, max:.45, len: 3 + Math.random()*5, c: Math.random() < .6 ? '#ff2a1a' : '#ff8a5a' });
      }
    }
    if (s.t > SWORD_LIFE) swords.splice(i, 1);
  }
  updateStorm(dt);
}
const SWORD_LIFE = 0.75;
