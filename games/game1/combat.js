/* ==============================================================
   combat.js — 전투 · 이펙트
   타격 이펙트, 샌드백 DPS, 몬스터 처치 보상/레벨업, 가까운 적 공격.
   ============================================================== */
"use strict";

/* ---------- 이펙트 ---------- */
let shake = 0;
function addBurst(x, y, size){
  bursts.push({ x, y, life:.38, max:.38, size });
  for (let i = 0; i < 14; i++) {
    const a = Math.random()*6.283, sp = 60 + Math.random()*150;
    sparks.push({ x, y, vx: Math.cos(a)*sp, vy: Math.sin(a)*sp, life:.42, max:.42,
      len: 4 + Math.random()*7, c: Math.random() < .5 ? '#ff5a3a' : (Math.random() < .5 ? '#ffb347' : '#ffe9d0') });
  }
}

/* ---------- 전투 ---------- */
// 샌드백 DPS 기록
const sb = { log: [], total: 0, last: 0 };
function sandbagHit(m, dmg){
  const now = performance.now();
  if (now - sb.last > 8000) { sb.total = 0; sb.log.length = 0; }   // 한동안 안 때렸으면 새로 시작
  sb.last = now; sb.total += dmg; sb.log.push({ t: now, d: dmg });
  m.hitAt = now;
  floaters.push({ x: m.x + (Math.random() - .5) * 18, y: m.y - m.r - 24, txt: '-' + fmt(dmg), life: .8, gold: false });
}
function sandbagDps(now){
  const w = SANDBAG.dpsWindow * 1000;
  while (sb.log.length && now - sb.log[0].t > w) sb.log.shift();
  if (!sb.log.length) return 0;
  let sum = 0; for (const e of sb.log) sum += e.d;
  return sum / Math.max(1, Math.min(SANDBAG.dpsWindow, (now - sb.log[0].t) / 1000));
}

function damageMonster(m, dmg){
  if (m.sandbag) { sandbagHit(m, dmg); return; }
  m.hp -= dmg;
  floaters.push({ x: m.x, y: m.y - m.r - 6, txt: '-' + fmt(dmg), life: .8, gold:false });
  if (m.hp > 0) return;
  m.dead = true; m.respawn = performance.now() + (m.king ? 10000 : 2000);
  const mul = m.king ? 10 : 1;
  state.gold += m.t.gold * mul;
  if (!isMax()) state.exp += m.t.exp * mul;
  addBurst(m.x, m.y, m.king ? 3 : 2); shake = Math.max(shake, m.king ? 14 : 8);
  floaters.push({ x: m.x, y: m.y - m.r - 22, txt: '+' + fmt(m.t.gold*mul) + ' G', life: 1.0, gold:true });
  play('kill', m.king ? .42 : .26);
  if (m.zone === 0) spawnDrop('gold1', m.x, m.y);   // 썩은 숲 몬스터: +1 골드 아이템

  // 구역 처치 보너스 (공격력 영구 상승)
  if (KILL_ATK.enabled && (!KILL_ATK.onlyAtMaxLevel || isMax())) {
    (m.king ? state.kingKills : state.kills)[m.zone]++;
  }

  let up = false;
  const before = state.lvl;
  while (!isMax() && state.exp >= expNeed(state.lvl)) { state.exp -= expNeed(state.lvl); state.lvl++; up = true; }
  if (isMax()) state.exp = 0;
  if (up) {
    pickEquip(true);   // 레벨이 올라 새로 장착 가능한 무기가 있으면 바로 장착
    const learnedNow = [SKILL, STORM_BLADE].filter(sk => before < sk.learnLevel && state.lvl >= sk.learnLevel);
    const tierUp = before >= SKILL.learnLevel && skillTierAt(state.lvl).lv > skillTierAt(before).lv;                    // Rising Slash 범위 강화
    const stormUp = before >= STORM_BLADE.learnLevel && stormTierAt(state.lvl).lv > stormTierAt(before).lv;            // Storm Blade 범위 강화
    const msgs = learnedNow.map(sk => (sk === SKILL ? skillTitle(skillTier().lv) : sk === STORM_BLADE ? stormTitle(stormTier().lv) : sk.name) + ' 습득!');
    if (tierUp) { msgs.push(skillTitle(skillTier().lv) + ' 강화!'); callout(skillTitle(skillTier().lv) + ' 강화!', '#ffd27a'); }
    if (stormUp) { msgs.push(stormTitle(stormTier().lv) + ' 강화!'); callout(stormTitle(stormTier().lv) + ' 강화!', '#7fe9ff', tierUp ? 22 : 0); }
    toast(before < MAX_LEVEL && isMax() ? 'MAX LEVEL 달성!' : msgs.length ? msgs.join('  ') : 'LEVEL UP  Lv ' + state.lvl);
    play('levelup', .5); shake = 12;
  }
  saveCore(); hud(); if (sheet.classList.contains('open')) renderShop();
}

function attackNearest(pref){
  let best = null, bd = 1e9;
  // 자동사냥: 깃발 지점에서 가장 가까운 적(pref)이 닿으면 우선 공격
  if (pref && !pref.dead && Math.hypot(pref.x - player.x, pref.y - player.y) < PLAYER_R + pref.r + 6) best = pref;
  else for (const m of targets) {
    if (m.dead) continue;
    const d = Math.hypot(m.x - player.x, m.y - player.y);
    if (d < PLAYER_R + m.r + 6 && d < bd) { bd = d; best = m; }
  }
  if (!best) return false;
  player.swing = .22;
  const dmg = Math.max(1, Math.round(atkPower() * (0.9 + Math.random()*0.2)));
  const hx = (player.x + best.x*1.6) / 2.6, hy = (player.y + best.y*1.6) / 2.6;
  addBurst(hx, hy, best.king ? 1.5 : 1.15); shake = Math.max(shake, best.king ? 5 : 3);
  play('slash', .16);
  play('hit', .55);
  damageMonster(best, dmg);
  tryProcSkills();          // 공격할 때마다 확률로 스킬 발동 (Rising Slash 는 바라보는 방향)
  return true;
}
