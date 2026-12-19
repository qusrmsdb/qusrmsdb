/* ==============================================================
   skills.js — 스킬
   Rising Slash(SKILL · 레벨별 범위 단계 · 바라보는 방향 발동)와 Storm Blade(STORM_BLADE · 레벨별 범위 단계 · 소환 자리 고정, 플레이어가 움직이면 새 위치에 추가 소환, 기존 것은 지속시간까지 유지) 스킬의 발동 · 피해 · 갱신.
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
// 주어진 플레이어 레벨에서의 단계 {lv, width, length, coefficient, cooldown}
function skillTierAt(plv){
  let t = { lv: 1, width: SKILL.width, length: SKILL.length, coefficient: SKILL.coefficient, cooldown: SKILL.cooldown };
  for (const u of SKILL.upgrades || []) {
    if (plv >= u.level) t = { lv: t.lv + 1, width: u.width, length: u.length, coefficient: u.coefficient != null ? u.coefficient : t.coefficient,
      cooldown: u.cooldown != null ? Math.max(0, u.cooldown) : t.cooldown };
  }
  return t;
}
const skillTier = () => skillTierAt(state.lvl);
const skillTitle = (lv) => SKILL.name + ' Lv.' + lv;                 // 예) Rising Slash Lv.2
const nextUpgrade = () => (SKILL.upgrades || []).find(u => state.lvl < u.level) || null;

/* ---- Storm Blade 단계(Lv.1 → Lv.2 …): 레벨에 따라 범위(반경)·검 수가 커짐 ---- */
// 주어진 플레이어 레벨에서의 단계 {lv, radius, blades, coefficient, duration, spinSpeed, tickRate, cooldown}. upgrades 에서 생략한 값은 앞 단계 값을 이어받음
function stormTierAt(plv){
  let t = { lv: 1, radius: STORM_BLADE.radius, blades: STORM_BLADE.blades, coefficient: STORM_BLADE.coefficient, duration: STORM_BLADE.duration,
    spinSpeed: STORM_BLADE.spinSpeed, tickRate: STORM_BLADE.tickRate, cooldown: STORM_BLADE.cooldown };
  for (const u of STORM_BLADE.upgrades || []) {
    if (plv >= u.level) t = { lv: t.lv + 1, radius: u.radius != null ? u.radius : t.radius, blades: u.blades != null ? u.blades : t.blades,
      coefficient: u.coefficient != null ? u.coefficient : t.coefficient, duration: u.duration != null ? u.duration : t.duration,
      spinSpeed: u.spinSpeed != null ? u.spinSpeed : t.spinSpeed, tickRate: u.tickRate != null ? Math.max(1, u.tickRate) : t.tickRate,
      cooldown: u.cooldown != null ? Math.max(0, u.cooldown) : t.cooldown };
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
function castSkill(f, manual){   // manual: 수동 사용(스킬 바 Q)일 때만 재사용 대기 시작 — 자동공격 ON 의 확률 발동은 쿨타임 없음
  const ox = player.x, oy = player.y, tier = skillTier(), ang = Math.atan2(f.y, f.x);
  if (manual) skillCd = tier.cooldown;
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
// 확률 자동 발동은 자동공격 ON 일 때만(쿨타임 없이 확률만 적용 — 두 스킬 모두). OFF 면 manualCast(Q W 키)로만 나가고 그때만 쿨타임이 걸림
function tryProcSkills(){
  if (!autoAtk) return;
  if (hasSkill(SKILL) && Math.random() < SKILL.procChance) {
    castSkill(facingVec(player.dir)); callout(skillTitle(skillTier().lv), '#ff8a6a');
  }
  if (hasSkill(STORM_BLADE) && Math.random() < STORM_BLADE.procChance) startStorm();
}

/* ---- 수동 사용 (자동공격 OFF · 스킬 바 Q W E A S D) ----
   반환: 'ok' 시전됨 / 'cooldown' 재사용 대기 중 / 'locked' 아직 미습득 / 'auto' 자동공격 ON 이라 수동 사용 불가
   Rising Slash 쿨다운 = skillCd(단계별 cooldown, 수동 전용 — 자동 발동은 쿨타임 없음), Storm Blade 쿨다운 = stormCd(단계별 cooldown, 수동 전용) */
let stormCd = 0;
function manualCast(id){
  if (pdeath.on) return 'dead';       // 쓰러져 있는 동안은 스킬 사용 불가 (playerhp.js)
  if (autoAtk) return 'auto';
  if (id === 'risingSlash') {
    if (!hasSkill(SKILL)) return 'locked';
    if (skillCd > 0) return 'cooldown';
    castSkill(facingVec(player.dir), true); callout(skillTitle(skillTier().lv), '#ff8a6a');
    return 'ok';
  }
  if (id === 'stormBlade') {
    if (!hasSkill(STORM_BLADE)) return 'locked';
    if (stormCd > 0) return 'cooldown';
    startStorm(); stormCd = stormTier().cooldown;
    return 'ok';
  }
  return 'locked';
}

/* Storm Blade — 발동된 자리에 고정되어 사방으로 펼쳐져 회전하는 붉은 검들 (플레이어를 따라다니지 않음)
   여러 개가 동시에 존재할 수 있다(storms): 플레이어가 STORM_BLADE.respawnDist 이상 움직인 뒤 다시 발동되면 지금 위치에 새로 소환되고,
   먼저 만든 것은 자기 지속시간이 다할 때까지 그 자리에 그대로 남아 계속 피해를 준다.
   각 항목의 tier = 발동 시점의 단계 스냅샷 (반경·검 수·계수·지속시간).
   `storm` 은 그리기 전용 '현재 그리는 하나' 자리표시자 — render-storm.js 는 이 값을 읽고, main.js 가 그리기 직전에 storms[i] 를 복사해 넣는다. */
const storms = [];
const STORM_MAX = 8;                       // 동시에 떠 있을 수 있는 최대 개수(넘으면 가장 오래된 것부터 제거)
const storm = { left: 0, age: 0, spin: 0, tick: 0, x: 0, y: 0, tier: stormTierAt(1) };
const stormLeft = () => storms.reduce((m, s) => Math.max(m, s.left), 0);   // 스킬 바 '지속 중' 표시용
function startStorm(){
  const tier = stormTier();
  // 지금 위치(respawnDist 이내)에 이미 떠 있는 것이 있으면 그것의 지속시간만 새로 채움 (재발동은 소리 없음)
  const same = storms.find(s => s.left > 0 && Math.hypot(player.x - s.x, player.y - s.y) <= STORM_BLADE.respawnDist);
  if (same) {
    if (tier.lv > same.tier.lv) same.tier = tier;   // 켜져 있는 동안 강화 레벨에 도달했다면 다음 갱신부터 새 단계 적용
    same.left = same.tier.duration;
    return;
  }
  storms.push({ left: tier.duration, age: 0, spin: Math.random() * 6.28, tick: 1 / tier.tickRate, x: player.x, y: player.y, tier });
  if (storms.length > STORM_MAX) storms.shift();
  callout(stormTitle(tier.lv), '#7fe9ff');
  // 발동음: 새로 소환될 때만, Storm Blade 전용 소리로. (예전엔 레벨업 효과음 'levelup' 을 재사용해서 "레벨업 소리"가 나던 버그가 있었음)
  playSkillHit('stormBlade', .4);
}
function stormHit(S){
  const T = S.tier;
  const R = T.radius * Math.min(1, S.age / .35);   // 펼쳐지는 동안은 범위도 함께 커짐
  const per = atkPower() * T.coefficient / T.tickRate;
  let hit = false;
  for (const m of targets) {
    if (m.dead) continue;
    const lim = R + m.r;
    if (Math.abs(m.x - S.x) > lim || Math.abs(m.y - S.y) > lim) continue;
    if (Math.hypot(m.x - S.x, m.y - S.y) > lim) continue;
    hit = true;
    if (skillFx) bursts.push({ x: m.x, y: m.y, life: .24, max: .24, size: .7 });
    damageMonster(m, Math.max(1, Math.round(per * (0.9 + Math.random() * 0.2))));
  }
  if (hit) { playSkillHit('stormBlade', .5); if (skillFx) shake = Math.max(shake, 3); }
}
function updateStorm(dt){
  for (let i = storms.length - 1; i >= 0; i--) {
    const S = storms[i];
    S.left -= dt; S.age += dt; S.spin += dt * S.tier.spinSpeed;
    S.tick -= dt;
    const step = 1 / S.tier.tickRate;
    while (S.tick <= 1e-6) { S.tick += step; stormHit(S); }
    if (S.left <= 0) storms.splice(i, 1);
  }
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
    playSkillHit('risingSlash', .6);   // 기본 타격음('slash') 대신 스킬 타격음(sounds/skills/rising_slash.mp3) — 맞히든 못 맞히든 줄마다 재생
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
