/* ==============================================================
   combat.js — 전투 · 이펙트
   타격 이펙트, 샌드백 DPS, 몬스터 처치 보상/레벨업, 가까운 적 공격.
   ============================================================== */
"use strict";

/* ---------- 이펙트 ---------- */
let shake = 0;
function addBurst(x, y, size){
  bursts.push({ x, y, life:.38, max:.38, size });
  for (let i = 0, n = lowSpec ? 4 : 14; i < n; i++) {   // 저사양이면 불꽃 4개만
    const a = Math.random()*6.283, sp = 60 + Math.random()*150;
    sparks.push({ x, y, vx: Math.cos(a)*sp, vy: Math.sin(a)*sp, life:.42, max:.42,
      len: 4 + Math.random()*7, c: Math.random() < .5 ? '#ff5a3a' : (Math.random() < .5 ? '#ffb347' : '#ffe9d0') });
  }
}

/* ---------- 기사 기본공격 이펙트 ----------
   공격할 때마다 베는 방향이 좌↔우로 번갈아 바뀌고(player.side), 3번째 공격은 "마무리 일격"으로 더 크고 화려하다.
   바꾸고 싶으면 아래 SLASH_FX 값만 고치면 된다. (이펙트 ON/OFF 버튼으로 끄면 예전의 간단한 타격 효과만 나온다)
   comboReset  : 이 시간(초) 동안 공격이 없으면 콤보가 1타부터 다시 시작
   comboLen    : 몇 타째가 마무리 일격인지
   radius      : 베기 궤적의 반지름(px)   finisherScale : 마무리 일격의 크기 배율 */
const SLASH_FX = { comboReset: 1.1, comboLen: 3, radius: 40, finisherScale: 1.3 };   // radius 는 플레이어 크기(PLAYER_SCALE)에 맞춰 둔 값
let comboN = 0, comboAt = 0;
function slashEffect(best, hx, hy){
  const now = performance.now();
  if (now - comboAt > SLASH_FX.comboReset * 1000) comboN = 0;
  comboAt = now; comboN++;
  const fin = comboN >= SLASH_FX.comboLen; if (fin) comboN = 0;
  player.side = -(player.side || 1);
  const col = (typeof equip !== 'undefined' && equip && WEAPONS[equip.id]) ? WEAPONS[equip.id].color : '#ff7a5a';
  const sc = fin ? SLASH_FX.finisherScale : 1;
  if (slashFx.length > 60) slashFx.splice(0, slashFx.length - 60);
  // 2) 타격 지점 섬광 (대각선 베인 자국 + 십자 번쩍 + 충격 고리)
  slashFx.push({ k: 'hit', t: 0, life: fin ? .42 : .3, x: best.x, y: best.y, dir: player.dir, side: player.side, size: (best.king ? 1.4 : 1) * sc, fin, col });
  // 3) 불꽃: 칼날이 지나간 방향으로 튀는 불똥 + 금빛 파편
  const n = fin ? 26 : 14;
  for (let i = 0; i < n; i++) {
    const a = player.dir + (Math.random() - .5) * 1.9, sp = 110 + Math.random() * (fin ? 300 : 210);
    sparks.push({ x: best.x, y: best.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: .5, max: .5, len: 2.4 + Math.random() * 3.2,
      c: Math.random() < .45 ? '#fff4d8' : Math.random() < .5 ? col : '#ffb347' });
  }
}

/* ---------- 데미지 텍스트 위치 ----------
   체력바는 머리 꼭대기(ART_TOP) 위 9px(왕은 24px + 이름표 28px)에 그려지므로, 데미지 숫자는 그 위에서 시작해 체력바·이름표를 가리지 않게 한다. */
function dmgTextY(m){
  const top = m.r * ((typeof ART_TOP !== 'undefined' && ART_TOP[m.t && m.t.key]) || 1.2);
  return m.y - top - (m.king ? 44 : 24);
}

/* ---------- 전투 ---------- */
// 샌드백 DPS 기록
const sb = { log: [], total: 0, last: 0 };
function sandbagHit(m, dmg){
  const now = performance.now();
  if (now - sb.last > 8000) { sb.total = 0; sb.log.length = 0; }   // 한동안 안 때렸으면 새로 시작
  sb.last = now; sb.total += dmg; sb.log.push({ t: now, d: dmg });
  m.hitAt = now;
  floaters.push({ x: m.x + (Math.random() - .5) * 24, y: dmgTextY(m), txt: '-' + fmt(dmg), life: .8, gold: false });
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
  if (m.skw) { skeletonHit(m, dmg); return; }   // 스틱스 강 스켈레톤 검사 (skeletonwarrior.js)
  if (m.nec && !necroAtk.opened) {   // 쇠약을 걸기 전까지 무적 (1 · 2페이즈 공통)
    if (!(performance.now() < m.immuneAt)) { m.immuneAt = performance.now() + 600; floaters.push({ x: m.x, y: dmgTextY(m), txt: '무적', life: .8, gold: false }); }
    return;
  }
  if (m.vuln > 1) dmg = Math.round(dmg * m.vuln);   // 비연 그로기(폭풍의 눈 직후) 동안 받는 피해 증가 (biyeon.js updateEye 가 m.vuln 을 켜고 끔)
  m.hp -= dmg;
  floaters.push({ x: m.x + (Math.random() - .5) * 24, y: dmgTextY(m), txt: '-' + fmt(dmg), life: .8, gold:false });
  if (m.hp > 0) return;
  m.dead = true; m.respawn = performance.now() + 1000 * (m.king ? (KING_RESPAWN[m.zone] ?? 10) : NORMAL_RESPAWN);   // 부활시간: config.js KING_RESPAWN / NORMAL_RESPAWN
  if (m === lockTarget) lockTarget = null;          // 고정 대상을 처치했으니 다음 대상을 새로 고른다
  const mul = (m.king ? 10 : 1);
  state.gold += m.t.gold * mul;
  if (!isMax()) state.exp += m.t.exp * mul;
  addBurst(m.x, m.y, m.king ? 3 : 2); shake = Math.max(shake, m.king ? 14 : 8);
  floaters.push({ x: m.x, y: dmgTextY(m) - 14, txt: '+' + fmt(m.t.gold*mul) + ' G', life: 1.0, gold:true });
  if (m.t && m.t.key === 'biyeon') playBiyeon('death'); else play('kill', m.king ? .42 : .26);   // 비연 처치 소리는 sounds/biyeon/death.mp3
  // 구역왕 레어템 드랍 (config-items.js KING_DROP — 드랍률 dropRate)
  if (m.king && KING_DROP.enabled) {
    const d = KING_DROP.items[m.zone];
    if (d && Math.random() < d.dropRate) {
      spawnDrop(KING_DROP_ID(m.zone), m.x, m.y);
      toast('★ ' + d.name + ' 드랍!'); callout('★ ' + d.name, d.color);
      play('levelup', .35);
    }
  }

  rollMaterialDrop(m);   // 재료 아이템 낮은 확률 드랍: 슬라임·멧돼지·늑대 재료 / 비연 부러진 수리검 (config-items.js MATERIAL_DROP · inventory.js)

  bellKill(m);      // 초원의 숲 몬스터 처치 → 낮은 확률로 비연의 종 소환 (bell.js)
  pearlKill(m);     // 고요한 해안가 몬스터 처치 → 진주 (pearl.js)
  skullKill(m);     // 고블린 동굴 몬스터 처치 → 낮은 확률로 해골 소환 (skull.js)
  necroKilled(m);   // 네크로맨서 처치: 안내 · 다시 나타날 때까지 시간 (necro.js)
  if (m.bossId) bossDefeated(m.bossId);   // 지역 보스(비연 · 네크로맨서 …) 처치 수 +1 → 하단 「지역 보스」 칸 (biyeon.js)

  // 구역 처치 보너스 (공격력 영구 상승)
  if (!m.bossId && KILL_ATK.enabled && (!KILL_ATK.onlyAtMaxLevel || isMax())) {   // 보스(비연·네크로맨서 — m.bossId)는 구역 처치 보너스에 안 셈
    (m.king ? state.kingKills : state.kills)[m.zone]++;
  }

  applyLevelUp();
  saveCore(); hud(); if (sheet.classList.contains('open')) renderShop();
}

/* 쌓인 경험치만큼 레벨업 (처치 · 개발자 모드의 경험치 직접 입력에서 호출) */
function applyLevelUp(){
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
}

/* ---------- 공격 대상 고정 (타겟 락) ----------
   예전에는 때릴 때마다(자동사냥은 매 프레임) "가장 가까운 적"을 새로 골라서, 가까운 몬스터가 리스폰되거나
   내 위치가 조금 바뀌면 한 대 치고 다른 적에게 갈아타는 일이 있었다.
   지금은 한 번 정해진 대상(lockTarget)을 처치할 때까지 그대로 쓴다.
   · 자동사냥 중: 대상이 죽을 때까지 끝까지 쫓아가서 공격 (main.js 가 lockTarget 을 정하고 쫓아감)
   · 직접 움직일 때: 대상이 사거리 밖으로 벗어나면 풀리고, 사거리 안 가장 가까운 적을 새로 고정 (main.js 가 매 프레임 검사)
   · 대상이 사거리 밖이면 다른 적을 대신 때리지 않는다 (샌드백은 죽지 않으므로 사거리를 벗어나면 풀림) */
// 이 대상을 때릴 수 있는 거리: 몸 크기 + 여유 6px + 직업 사거리(원거리 직업은 config.js CLASSES.reach)
const reachOf = (m) => PLAYER_R + m.r + 6 + classDef().reach;
// 근접(기사): 원형 거리 대신 화면의 검이 실제로 지나가는 면에 몬스터 몸(반지름 m.r)이 닿으면 명중. 원거리 직업은 기존 거리 방식
const faceOf = (m) => m.x - player.x > 8 ? 1 : m.x - player.x < -8 ? -1 : (knightMove.flip ? -1 : 1);
function swordHits(m, face){
  const s = KNIGHT_H * (PLAYER_SCALE / 1.4) * PLAYER_DRAW_SIZE / 1050;                       // 그림 크기 (render-player.js 와 같은 값)
  const x = (m.x - player.x) * face / s, y = (m.y - player.y - PLAYER_R * 1.05) / s, r2 = (m.r / s) ** 2;
  return KnightArt.sweep().some(q => {
    let inside = false;
    for (let i = 0, j = q.length - 1; i < q.length; j = i++) {
      const [ax, ay] = q[j], [bx, by] = q[i], dx = bx - ax, dy = by - ay;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      if ((x - ax - dx * t) ** 2 + (y - ay - dy * t) ** 2 <= r2) return true;
      if ((ay > y) !== (by > y) && x < ax + dx * (y - ay) / dy) inside = !inside;
    }
    return inside;
  });
}
const inReach = (m) => classDef().reach > 0 ? Math.hypot(m.x - player.x, m.y - player.y) < reachOf(m) : swordHits(m, faceOf(m));

/* ---------- 자동사냥(근접): 몬스터 '옆'에 선 뒤에 공격 ----------
   검 판정이 대각선으로 넓어서, 닿기만 하면 때리면 이동할 일이 거의 없었다. 자동사냥 중인 기사는 대상의 왼쪽/오른쪽
   (가까운 쪽, 같은 높이)까지 걸어간 다음에 휘두른다. 직접 조작(Z)과 원거리 직업은 예전 그대로.
   gap : 몸과 몸 사이 간격(px)   tol : 이 오차 안이면 도착으로 봄(px)   enabled : false 면 예전 방식 */
const SIDE_ATTACK = { enabled: true, gap: 8, tol: 6 };
let sidePick = { m: null, side: 1 };   // side: 대상 기준 -1 = 왼쪽, 1 = 오른쪽 (대상이 바뀔 때만 다시 고름)
const sideAttackOn = () => SIDE_ATTACK.enabled && auto && classDef().reach === 0;
function sideSpot(m){
  if (sidePick.m !== m) sidePick = { m, side: player.x < m.x ? -1 : 1 };
  const d = PLAYER_R + m.r + SIDE_ATTACK.gap;
  const at = (s) => clampToMap(m.x + s * d, m.y);
  let p = at(sidePick.side);
  if (Math.abs(p.x - (m.x + sidePick.side * d)) > 1) { sidePick.side *= -1; p = at(sidePick.side); }   // 그쪽이 맵 밖이면 반대쪽
  return p;
}
function atSide(m){
  const p = sideSpot(m);
  return Math.abs(player.x - p.x) <= SIDE_ATTACK.tol && Math.abs(player.y - p.y) <= SIDE_ATTACK.tol && inReach(m);
}

function attackNearest(){
  if (lockTarget && lockTarget.dead) lockTarget = null;
  if (!lockTarget) {                       // 고정된 대상이 없을 때만 새로 고른다: 사거리 안 가장 가까운 적
    let bd = 1e9;
    for (const m of targets) {
      if (m.dead) continue;
      const d = Math.hypot(m.x - player.x, m.y - player.y);
      if (d < bd && inReach(m)) { bd = d; lockTarget = m; }
    }
  }
  const best = lockTarget;
  if (!best || !inReach(best)) return false;       // 아직 닿지 않음(쫓아가는 중) → 이번엔 공격 없음, 대상은 그대로 유지
  if (sideAttackOn() && !zAtk) {                   // 자동사냥: 옆자리에 도착하기 전에는 휘두르지 않음
    if (!atSide(best)) return false;
    player.dir = best.x > player.x ? 0 : Math.PI;
  }
  const cd = classDef();
  player.swing = .22;
  if (cd.reach > 0) {                              // 원거리 직업: 대상 쪽을 보고 화살/마력탄 발사 (피해는 즉시)
    player.dir = Math.atan2(best.y - player.y, best.x - player.x);
    shots.push({ x0: player.x, y0: player.y, x1: best.x, y1: best.y, t: 0, life: .14, col: cd.color, cls: ACTIVE ? ACTIVE.cls : 'knight' });
  }
  const dmg = Math.max(1, Math.round(atkPower() * (0.9 + Math.random()*0.2)));
  const hx = (player.x + best.x*1.6) / 2.6, hy = (player.y + best.y*1.6) / 2.6;
  addBurst(cd.reach > 0 ? best.x : hx, cd.reach > 0 ? best.y : hy, best.king ? 1.5 : 1.15); shake = Math.max(shake, best.king ? 5 : 3);
  if (cd.reach === 0 && skillFx) { slashEffect(best, hx, hy); if (comboN === 0) shake = Math.max(shake, 7); }   // 기사: 화려한 베기 이펙트 (마무리 일격이면 화면도 더 흔들림)
  play('slash', .16);
  play('hit', .55);
  damageMonster(best, dmg);   // 평타는 고정 대상 1마리만 맞힘 (여러 마리 타격은 스킬만)
  tryProcSkills();          // 공격할 때마다 확률로 스킬 발동 (Rising Slash 는 바라보는 방향)
  return true;
}

/* ---------- 허공 공격 ----------
   Z 를 누르면(자동사냥 ON/OFF 모두), 사거리 안에 적이 없어도 바라보는 방향으로 기본공격 모션을 낸다 (피해 없음).
   원거리 직업은 바라보는 방향으로 화살/마력탄도 날아간다. */
function attackAir(){
  const cd = classDef();
  player.swing = .22;
  if (cd.reach > 0) {
    const L = PLAYER_R + cd.reach + 40;
    shots.push({ x0: player.x, y0: player.y, x1: player.x + Math.cos(player.dir) * L, y1: player.y + Math.sin(player.dir) * L, t: 0, life: .14, col: cd.color, cls: ACTIVE ? ACTIVE.cls : 'knight' });
  }
  if (cd.reach === 0) {                            // 기사: 허공에 휘둘러도 베기 궤적은 나온다 (타격 섬광·피해 없음)
    player.side = -(player.side || 1);
  }
  play('slash', .16);
}
