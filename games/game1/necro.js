/* ==============================================================
   necro.js — 보스 몬스터 '네크로맨서' (고블린 동굴 6구역 위쪽 빈 공간)
   · 일반 몬스터와 같은 목록(monsters · targets)에 들어 있어서 기본 공격·스킬·자동사냥이 그대로 때린다. 구분 표시는 m.nec = true.
   · 처치하면 골드·경험치(config.js NECROMANCER 배율) → 안내 글자 → respawn 초 뒤 main.js 의 리젠 코드가 다시 살린다.
   · 구역 처치 보너스 · 종/해골 소환에는 안 센다 (combat.js · field.js · bell.js · skull.js 가 m.nec 를 확인).
   · 그림은 render-necro.js, 수치는 config.js NECROMANCER. ※ 전용 드랍은 아직 없음(다음 작업).
   · 공격 패턴 3가지 (쉬는 시간이 끝나면 가중치로 추첨 — necroPick):
       ① 수확 (reap)        : 플레이어 위치에 낫 소환 → 부채꼴 예고 → 베기.                       HP 1칸
       ② 망령의 손아귀 (grip): 플레이어 발밑에 어두운 손 장판(처음엔 따라오다 고정) → 움켜쥠 → 장판 안이면 이동 불가.  피해 없음
       ③ 영혼 흡수 (soul)   : 화면 안 무덤에서 망자가 깨어남(정지 · 두더지 잡기) → 제한 시간 안에 못 잡으면 영혼이 흡수돼 네크로맨서 체력 회복.
   · 필살기 — 영혼 대폭발 (ult): 추첨이 아니라 재사용 대기가 끝나면 우선 시전. 맵 중앙으로 이동 → 모든 무덤의 영혼을 오른손에 모음 → 대폭발(같은 맵이면 즉사).
   · 망자는 monsters 가 아니라 targets 에만 들어간다 → 기본공격·스킬·자동사냥은 그대로 때리지만 구역 처치·리젠·보상 코드엔 안 걸림 (combat.js damageMonster 가 m.soul 이면 necroSoulHit 으로 넘김).
   ============================================================== */
"use strict";

const necromancer = (() => {
  const C = NECROMANCER, z = C.zone, b = blockOrigin(z);
  const t = { key: 'necromancer', name: C.name, r: C.r, hp: ZONE_HP[z] * C.hpMul, gold: ZONE_GOLD[z] * C.goldMul, exp: ZONE_EXP[z] * C.expMul };
  const m = { t, zone: z, map: Math.floor(z / MAP_ZONES), x: b.x + BLOCK / 2, y: C.y + C.r * C.footY,   // m.x, m.y = 발 밑 (타격 지점)
              hp: t.hp, maxHp: t.hp,
              vx: 0, vy: 0, tilt: 0, trail: [], strafe: 1, flipT: 2, stareT: 4, stare: 0,   // 움직임 상태 (necroMove)
              dead: false, respawn: 0, wob: 0, king: false, r: C.r, nec: true, invincible: C.invincible !== false };   // 상시 무적(config.js NECROMANCER.invincible 로 끌 수 있음)
  return m;
})();

const graves = [];   // 무덤으로 바뀐 몬스터 자리 {x, y, r, king} — 그리기는 render-skull.js drawGrave

/* 해골을 두들기면(skull.js): 그 맵 몬스터 전부 → 무덤, 네크로맨서 등장. 저장하지 않으므로 새로고침하면 원래대로 */
function necroSummon(at){   // at: 두들긴 해골 {x, y, zone} — 그 자리에서 일어남
  if (!NECROMANCER.enabled || monsters.includes(necromancer)) return;
  for (const m of monsters) {
    if (m.temp || m.map !== necromancer.map) continue;
    m.dead = true; m.respawn = Infinity;   // 다시 살아나지 않음
    graves.push({ x: m.x, y: m.y, r: m.r, king: m.king, map: m.map, t: m.t });   // t: 묻힌 몬스터 종류 — 영혼 흡수 때 그 모습으로 깨어남
    if (!lowSpec && Math.hypot(m.x - player.x, m.y - player.y) < 500) addBurst(m.x, m.y, m.king ? 2 : 1);
  }
  lockTarget = null;
  if (at) Object.assign(necromancer, { x: at.x, y: at.y, zone: at.zone });
  monsters.push(necromancer); targets.push(necromancer);
  necroClear();
  Object.assign(necroAtk, { phase: 'rise', t: 0, cd: 1, last: '', soulCd: NECROMANCER.soul.firstCd, ultCd: NECROMANCER.ult.firstCd });
  necroBlast = null; necroSafe = null;
  Object.assign(necromancer, { vx: 0, vy: 0, tilt: 0, stare: 0 }); necromancer.trail.length = 0;
  necromancer.invincible = necroInvDefault(); necromancer.vuln = 1;
  callout(NECROMANCER.name + ' 등장!', '#ff6a3a');
  toast((necromancer.zone + 1) + '구역에 ' + NECROMANCER.name + '가 나타났어요!');
  playNecro('appear'); shake = Math.max(shake, 20);
}

/* ---------- 공격 패턴 ---------- */
// phase: null(추격) · 'ultMove'(필살기: 중앙 이동) · 'ultCharge'(영혼 모으기) · 'ultBoom'(대폭발) · 'rise'(등장) · 'wind'(수확 예고) · 'strike'(수확 베기) · 'grip'(손아귀 시전) · 'cast'(영혼 흡수 시전) — 그리기는 render-necro.js
// x, y: 수확 부채꼴 꼭짓점, dir: 부채꼴 가운데 방향(rad)   last: 직전 패턴(연속으로 잘 안 나오게)   soulCd: 영혼 흡수 재사용 대기(초)
const necroAtk = { phase: null, t: 0, x: 0, y: 0, dir: 0, cd: 2, hit: false, last: '', soulCd: 0, ultCd: 0 };
/* 대폭발의 잔상 — 폭발로 쓰러지면 necroClear 가 패턴을 지우므로 따로 둠 (없으면 null) */
let necroBlast = null;
/* 영혼 대폭발 안전구역 {x, y, r, map} (없으면 null) — 영혼 모으기가 시작될 때 생기고, 폭발 연출이 끝나면 사라짐 */
let necroSafe = null;
const necroInvDefault = () => NECROMANCER.invincible !== false;   // 평소 무적 여부 (그로기 중에만 해제)

player.rootT = 0;        // 속박(이동 불가) 남은 시간(초) — main.js 가 0 보다 크면 이동 입력을 막는다
player.rootImmune = 0;   // 속박이 풀린 뒤 다시 걸리지 않는 남은 시간(초)

/* 망령의 손아귀 장판 — 네크로맨서가 다른 행동을 해도 계속 진행됨 (st: null · 'wind' 따라옴→고정 · 'snap' 움켜쥠 · 'hold' 속박 중 · 'fade' 가라앉음) */
const necroGrip = { st: null, t: 0, x: 0, y: 0, hit: false };
/* 깨어난 망자들 (st: 'omen' 예고 · 'rise' 올라옴 · 'idle' 정지 · 'drain' 영혼 흡수 중 · 'dying' 처치됨). rise·idle 인 동안만 targets 에 들어 있음 */
const necroSouls = [];

const necroHasSouls = () => necroSouls.some(s => !s.dead);   // main.js 자동사냥이 망자를 먼저 잡게 할 때 확인
function necroSparks(x, y, n, cols){
  if (lowSpec) n = Math.min(n, 4);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, sp = 40 + Math.random() * 120;
    sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, life: .5, max: .5, len: 3 + Math.random() * 5, c: cols[i % cols.length] });
  }
}

/* 진행 중인 패턴 효과를 전부 치움 (맵을 떠남 · 플레이어 사망 · 네크로맨서 사라짐/처치) */
function necroClear(){
  necroGrip.st = null; necroSafe = null;
  player.rootT = 0; player.rootImmune = 0;
  for (const s of necroSouls) { s.dead = true; const i = targets.indexOf(s); if (i >= 0) targets.splice(i, 1); }
  necroSouls.length = 0;
}

/* 이번에 쓸 패턴 고르기 — 가중치 추첨 (직전 패턴은 절반), 쓸 수 없는 패턴은 후보에서 뺌 */
function necroPick(){
  const A = necroAtk, W = NECROMANCER.pattern.weights, m = necromancer;
  const rooted = player.rootT > 0, w = {};
  if (!rooted && Math.hypot(player.x - m.x, player.y - m.y) <= NECROMANCER.reap.range) w.reap = W.reap;   // 속박 중엔 수확 금지 (못 피하는 연속기)
  if (!rooted && player.rootImmune <= 0) w.grip = W.grip;
  if (A.soulCd <= 0 && !necroSouls.length) w.soul = W.soul;
  let sum = 0; for (const k in w) { w[k] *= (k === A.last ? .5 : 1); sum += w[k]; }
  if (sum <= 0) return null;
  let r = Math.random() * sum;
  for (const k in w) { r -= w[k]; if (r <= 0) return k; }
  return Object.keys(w)[0];
}

function necroStart(kind){
  const m = necromancer, A = necroAtk;
  if (kind === 'reap') {
    const dx = player.x - m.x, dy = player.y - m.y, R = NECROMANCER.reap;
    const dir = Math.atan2(dy, dx), back = R.radius * .6;   // 시전 순간의 플레이어 위치가 부채꼴 안쪽 한가운데
    Object.assign(A, { phase: 'wind', t: 0, dir, x: player.x - Math.cos(dir) * back, y: player.y - Math.sin(dir) * back, last: 'reap' });
    callout('수확', '#ff6a3a'); playNecro('reap_wind');
  } else if (kind === 'grip') {
    Object.assign(A, { phase: 'grip', t: 0, last: 'grip' });
    Object.assign(necroGrip, { st: 'wind', t: 0, x: player.x, y: player.y, hit: false });
    callout('망령의 손아귀', '#b58cff'); playNecro('grip_wind');
  } else if (kind === 'soul') {
    return startSoul();
  } else if (kind === 'ult') {
    necroClear(); necromancer.vx = necromancer.vy = 0;   // 손아귀 · 망자를 치움 (속박된 채로 필살기를 맞지 않게)
    const pr = playRect();   // 시전은 플레이어와 같은 맵에서만 하므로 = 네크로맨서가 있는 맵
    Object.assign(A, { phase: 'ultMove', t: 0, x: m.x, y: m.y, tx: pr.x + pr.w / 2, ty: pr.y + pr.h / 2, ultCd: NECROMANCER.ult.cooldown, beat: 0 });
    callout('영혼 대폭발', '#ff3b30');
    toast(NECROMANCER.name + '가 영혼 대폭발을 준비합니다!');
    playNecro('ult_move'); shake = Math.max(shake, 12);
  }
  return true;
}

/* ---- 망령의 손아귀 ---- */
function updateNecroGrip(dt){
  const g = necroGrip, G = NECROMANCER.grip;
  if (!g.st) return;
  g.t += dt;
  if (g.st === 'wind') {
    if (g.t < G.track) { g.x = player.x; g.y = player.y; }   // 처음엔 발밑을 따라다님 → 그 뒤 고정
    if (g.t >= G.windup) {
      g.st = 'snap'; g.t = 0;
      const d = Math.hypot(player.x - g.x, player.y - g.y);
      if (d <= G.radius + PLAYER_R * .5 && player.rootT <= 0 && player.rootImmune <= 0 && playerHp.cur > 0) {
        g.hit = true; player.rootT = G.rootTime;
        floaters.push({ x: player.x, y: player.y - PLAYER_R - 16, txt: '속박!', life: 1.0, size: 20, col: '#c9a0ff' });
        if (G.damage > 0) hurtPlayer(G.damage);
        shake = Math.max(shake, 10);
      } else shake = Math.max(shake, 5);
      playNecro('grip_snap');
    }
  } else if (g.st === 'snap') {
    if (g.hit) { g.x = player.x; g.y = player.y; }
    if (g.t >= G.snap) { g.st = g.hit ? 'hold' : 'fade'; g.t = 0; if (g.hit) playNecro('grip_hold'); }
  } else if (g.st === 'hold') {
    g.x = player.x; g.y = player.y;                          // 손이 플레이어를 붙잡고 있음
    if (player.rootT <= 0) { g.st = 'fade'; g.t = 0; }
  } else if (g.st === 'fade') {
    if (g.t >= G.fade) g.st = null;
  }
}

/* ---- 영혼 흡수 ---- */
/* 화면 안(카메라가 보는 범위 · 하단 UI 제외 · 맵 안)에서 망자가 깨어날 자리 n곳. 기존 무덤을 우선 쓰고, 모자라면 아무 데나(임시 무덤) */
function necroSoulSpots(n){
  const S = NECROMANCER.soul, m = necromancer, pr = playRect(), mg = S.margin;
  const zw = vw / zoom, zh = Math.max(120, vh - uiH) / zoom;   // 월드 단위로 본 화면 크기
  let x0 = Math.max(camX + mg, pr.x + 40), x1 = Math.min(camX + zw - mg, pr.x + pr.w - 40);
  let y0 = Math.max(camY + mg, pr.y + 40), y1 = Math.min(camY + zh - mg, pr.y + pr.h - 40);
  if (x1 < x0) x0 = x1 = (x0 + x1) / 2;
  if (y1 < y0) y0 = y1 = (y0 + y1) / 2;
  const spots = [];
  const ok = (x, y) => {
    if (x < x0 || x > x1 || y < y0 || y > y1) return false;
    const dp = Math.hypot(x - player.x, y - player.y);
    if (dp < S.minDist || dp > S.maxDist) return false;
    if (Math.hypot(x - m.x, y - m.y) < 110) return false;
    for (const q of spots) if (Math.hypot(x - q.x, y - q.y) < 90) return false;
    return true;
  };
  const cand = graves.filter(g => g.map === m.map && !g.king && g.x >= x0 && g.x <= x1 && g.y >= y0 && g.y <= y1);
  for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [cand[i], cand[j]] = [cand[j], cand[i]]; }
  for (const g of cand) { if (spots.length >= n) break; if (ok(g.x, g.y)) spots.push({ x: g.x, y: g.y, t: g.t, own: false }); }
  const zt = TYPES.find(t => t.key === 'zombie') || TYPES[0];
  for (let tries = 0; spots.length < n && tries < 80; tries++) {
    const x = x0 + Math.random() * (x1 - x0), y = y0 + Math.random() * (y1 - y0);
    if (ok(x, y)) spots.push({ x, y, t: zt, own: true });
  }
  return spots;
}

function startSoul(){
  const A = necroAtk, S = NECROMANCER.soul, m = necromancer;
  const spots = necroSoulSpots(S.count);
  if (!spots.length) { A.soulCd = 3; return false; }   // 알맞은 자리가 없으면 잠시 뒤 다시
  Object.assign(A, { phase: 'cast', t: 0, last: 'soul', soulCd: S.cooldown });
  spots.forEach((p, i) => necroSouls.push({
    soul: true, st: 'omen', age: 0, delay: S.cast + i * S.interval,
    x: p.x, y: p.y, r: S.r, t: p.t, own: p.own, wob: Math.random() * 6.28,
    hp: S.hits, maxHp: S.hits, dead: false, map: m.map, zone: m.zone, king: false, respawn: Infinity, hitAt: 0,
  }));
  callout('영혼 흡수', '#6aff9a'); playNecro('soul_cast');
  return true;
}

function updateNecroSouls(dt){
  const S = NECROMANCER.soul;
  for (let i = necroSouls.length - 1; i >= 0; i--) {
    const s = necroSouls[i]; s.age += dt;
    if (s.st === 'omen') {
      if (s.age >= s.delay) {   // 깨어남: 이제부터 때릴 수 있음, 제한 시간 시작
        s.st = 'rise'; s.age = 0; targets.push(s);
        necroSparks(s.x, s.y + s.r * .8, 10, ['#6b4a2b', '#3a2c1e', '#8dff9e']);
        playNecro('soul_rise');
      }
    } else if (s.st === 'rise' || s.st === 'idle') {
      if (s.st === 'rise' && s.age >= S.rise) s.st = 'idle';
      if (s.age >= S.life) {   // 제한 시간 초과 → 영혼이 빠져나가 네크로맨서에게 흡수됨 (더는 때릴 수 없음)
        s.st = 'drain'; s.age = 0; s.dead = true; playNecro('soul_drain');
        const k = targets.indexOf(s); if (k >= 0) targets.splice(k, 1);
        if (s === lockTarget) lockTarget = null;
        floaters.push({ x: s.x, y: s.y - s.r * 1.8, txt: '영혼이 빠져나간다…', life: 1.0, size: 14, col: '#ff8a7a' });
      }
    } else if (s.st === 'drain') {
      if (s.age >= S.drain) { necroAbsorb(s); necroSouls.splice(i, 1); }
    } else if (s.st === 'dying') {
      if (s.age >= .45) necroSouls.splice(i, 1);
    }
  }
}

/* 플레이어가 망자를 때릴 때마다 combat.js damageMonster 가 부름 — 공격력과 무관하게 '한 번 맞음' = 1 */
function necroSoulHit(s){
  if (s.dead) return;
  s.hp -= 1; s.hitAt = performance.now();
  necroSparks(s.x, s.y, 6, ['#bfffd0', '#6aff9a']);
  playNecro('soul_hit');
  if (s.hp > 0) return;
  s.st = 'dying'; s.age = 0; s.dead = true;   // 영혼 정화: 흡수 못 함
  const k = targets.indexOf(s); if (k >= 0) targets.splice(k, 1);
  if (s === lockTarget) lockTarget = null;
  floaters.push({ x: s.x, y: s.y - s.r * 1.8, txt: '영혼 정화', life: .9, size: 15, col: '#9dffb6' });
  necroSparks(s.x, s.y, 14, ['#eafff2', '#8dff9e', '#6aff9a']);
  playNecro('soul_kill');
}

/* 영혼이 네크로맨서에게 도착 — 체력 회복 (무적이면 체력이 이미 가득이라 글자와 빛만) */
function necroAbsorb(s){
  const m = necromancer, S = NECROMANCER.soul;
  if (m.dead || !monsters.includes(m)) return;
  const before = m.hp;
  m.hp = Math.min(m.maxHp, m.hp + Math.round(m.maxHp * S.healPct));
  const got = m.hp - before;
  m.absorbAt = performance.now();
  floaters.push({ x: m.x, y: m.y - m.r * ART_TOP.necromancer - 8, txt: got > 0 ? '영혼 흡수 +' + fmt(got) : '영혼 흡수', life: 1.1, size: 17, col: '#7dffa8' });
  necroSparks(m.x, m.y - m.r * 1.8, 12, ['#eafff2', '#8dff9e', '#6aff9a']);
}

/* ---- 필살기: 영혼 대폭발 ---- */
/* 안전구역 자리: 지금 화면 안(하단 UI 제외 · 맵 안)에서 무작위. 플레이어와 너무 가깝거나 네크로맨서 바로 밑이면 다시 뽑음 */
function necroSafeSpot(){
  const S = NECROMANCER.ult.safe, m = necromancer, pr = playRect(), pad = S.r + S.margin;
  const zw = vw / zoom, zh = Math.max(120, vh - uiH) / zoom;
  let x0 = Math.max(camX + pad, pr.x + S.r), x1 = Math.min(camX + zw - pad, pr.x + pr.w - S.r);
  let y0 = Math.max(camY + pad, pr.y + S.r), y1 = Math.min(camY + zh - pad, pr.y + pr.h - S.r);
  if (x1 < x0) x0 = x1 = (x0 + x1) / 2;
  if (y1 < y0) y0 = y1 = (y0 + y1) / 2;
  let best = null, bestD = -1;
  for (let i = 0; i < 60; i++) {
    const x = x0 + Math.random() * (x1 - x0), y = y0 + Math.random() * (y1 - y0);
    const dp = Math.hypot(x - player.x, y - player.y), dm = Math.hypot(x - m.x, y - m.y);
    if (dp >= S.minDist && dm >= S.r + 70) return { x, y };
    if (dp > bestD) { bestD = dp; best = { x, y }; }   // 조건을 못 맞추면 플레이어에서 가장 먼 후보
  }
  return best;
}

function updateNecroUlt(dt){
  const m = necromancer, A = necroAtk, U = NECROMANCER.ult;
  if (A.phase === 'ultMove') {
    const k = Math.min(1, A.t / U.move), e = k * k * (3 - 2 * k);
    m.x = A.x + (A.tx - A.x) * e; m.y = A.y + (A.ty - A.y) * e;
    if (k >= 1) {
      A.phase = 'ultCharge'; A.t = 0; A.beat = 0; A.hits = 0; necroSafe = null; playNecro('ult_charge');   // 안전구역은 때려서 게이지를 채워야 생김 (necroChargeHit)
      toast('영혼을 모으는 네크로맨서를 때려 게이지를 채우면 안전구역이 나타나요!');
    }
  } else if (A.phase === 'ultCharge') {
    const k = Math.min(1, A.t / U.charge);
    shake = Math.max(shake, 1 + 6 * k * k);
    A.beat -= dt;
    if (A.beat <= 0) { A.beat = 1 - .75 * k; playNecro('ult_beat', .4 + .8 * k); }   // 점점 빨라지는 박동
    if (k >= 1) {
      A.phase = 'ultBoom'; A.t = 0;
      necroBlast = { t: 0, x: m.x, y: m.y, map: m.map };
      shake = Math.max(shake, 40); playNecro('ult_boom');
      const S = necroSafe;
      if (S && playerHp.cur > 0 && Math.hypot(player.x - S.x, player.y - S.y) <= S.r) {   // 안전구역 안 → 즉사 면함
        floaters.push({ x: player.x, y: player.y - PLAYER_R - 16, txt: '안전!', life: 1.2, size: 22, col: '#9dffc4' });
        callout('안전구역 생존!', '#7dffb0'); playNecro('ult_survive');
      } else hurtPlayer(playerHp.max);   // 즉사
    }
  } else if (A.phase === 'ultBoom') {
    if (A.t >= U.blast) necroGroggyStart();
  }
}

/* 무적인 네크로맨서를 때릴 때마다 combat.js damageMonster 가 부름 — 영혼 대폭발 재사용 대기를 깎음. 줄어든 초를 돌려줌(0 이면 안 깎임) */
/* 영혼을 모으는 중 타격 → 게이지(체력바 밑 바)가 차고, 가득 차면 안전구역 생성 */
function necroChargeHit(){
  const A = necroAtk, U = NECROMANCER.ult, need = U.safe.hits;
  if (necroSafe) return;
  A.hits = Math.min(need, (A.hits || 0) + 1);
  necroSparks(necromancer.x, necromancer.y - 70, 8, ['#ffd27a', '#fff']);
  if (A.hits < need) return;
  const p = necroSafeSpot(); necroSafe = { x: p.x, y: p.y, r: U.safe.r, map: necromancer.map };
  callout('안전구역 출현!', '#7dffb0'); toast('초록 안전구역 안으로 들어가야 영혼 대폭발을 피할 수 있어요!'); playNecro('ult_safe');
}
function necroHitCut(){
  const A = necroAtk, U = NECROMANCER.ult;
  if (A.phase === 'ultCharge') { necroChargeHit(); return 0; }
  if (!U.enabled || !(U.hitCut > 0)) return 0;
  if (A.phase === 'rise' || A.phase === 'groggy' || (A.phase && A.phase.startsWith('ult'))) return 0;   // 시전 · 등장 · 그로기 중엔 대기시간이 흐르지 않음
  if (A.ultCd <= 0) return 0;
  const cut = Math.min(U.hitCut, A.ultCd); A.ultCd -= cut;
  return cut;
}

/* ---- 그로기: 폭발 뒤 무릎 꿇고 탈진 — 무적이 풀려 이때만 피해를 줄 수 있음 ---- */
function necroGroggyStart(){
  const m = necromancer, A = necroAtk, G = NECROMANCER.ult.groggy;
  A.phase = 'groggy'; A.t = 0;
  m.invincible = false; m.vuln = G.dmgMul;
  callout('네크로맨서 그로기!', '#ffd27a'); toast(NECROMANCER.name + '가 탈진했어요! 지금이 공격할 기회예요');
  playNecro('groggy'); shake = Math.max(shake, 14);
}
function necroGroggyEnd(){   // 그로기 끝 · 중단: 다시 무적
  necromancer.invincible = necroInvDefault(); necromancer.vuln = 1;
}

/* 플레이어가 쓰러지면(playerhp.js startPlayerDeath) 네크로맨서도 소멸: 무덤이던 몬스터가 원래대로 돌아오고 패턴은 전부 사라짐 */
function necroVanish(){
  const m = necromancer;
  if (!monsters.includes(m)) return;
  necroClear(); necroAtk.phase = null; necroGroggyEnd();
  for (const arr of [monsters, targets]) { const i = arr.indexOf(m); if (i >= 0) arr.splice(i, 1); }
  if (lockTarget === m) lockTarget = null;
  m.dead = false; m.hp = m.maxHp; m.respawn = 0;
  for (const q of monsters) {   // 무덤이 된 몬스터(다시 살아나지 않게 묶인 것) → 전부 원래대로 부활 (가득 찬 체력)
    if (q === m || q.temp || !q.dead || q.respawn !== Infinity) continue;
    q.dead = false; q.hp = q.maxHp; q.respawn = 0; q.wob = Math.random() * 6.28;
  }
  graves.length = 0;
  addBurst(m.x, m.y, 2.5);
  toast(NECROMANCER.name + '가 소멸했어요'); callout(NECROMANCER.name + ' 소멸', '#9aa0b8');
}

/* 매 프레임 (main.js): 패턴 진행 → 추격 → 다음 패턴 */
function updateNecro(dt){
  const m = necromancer, A = necroAtk, R = NECROMANCER.reap, G = NECROMANCER.grip, S = NECROMANCER.soul;
  if (necroBlast && (necroBlast.t += dt) >= NECROMANCER.ult.blast) { necroBlast = null; necroSafe = null; }   // 플레이어가 쓰러진 뒤에도 폭발은 끝까지 보임
  if (!monsters.includes(m)) { necroClear(); return; }
  necroBody(dt);
  if (m.dead || pdeath.on || mapNow() !== m.map) { A.phase = null; necroClear(); necroGroggyEnd(); return; }
  A.t += dt;
  A.soulCd = Math.max(0, A.soulCd - dt);
  if (A.phase !== 'rise' && A.phase !== 'groggy' && !(A.phase && A.phase.startsWith('ult'))) A.ultCd = Math.max(0, A.ultCd - dt);   // 다른 패턴 중에도 흐름 (등장 · 필살기 중엔 멈춤)
  if (player.rootT > 0) { player.rootT = Math.max(0, player.rootT - dt); if (player.rootT === 0) player.rootImmune = G.immune; }
  else if (player.rootImmune > 0) player.rootImmune = Math.max(0, player.rootImmune - dt);
  updateNecroGrip(dt);     // 손아귀 장판 · 망자는 네크로맨서가 다른 행동 중이어도 계속 진행
  updateNecroSouls(dt);
  if (A.phase === 'rise') {
    if (A.t >= NECROMANCER.rise.time) { A.phase = null; A.cd = necroRest(1); }
    return;
  }
  if (A.phase && A.phase.startsWith('ult')) { updateNecroUlt(dt); return; }
  if (A.phase === 'groggy') {   // 제자리에서 무릎 꿇음 (이동·공격 없음)
    if (A.t >= NECROMANCER.ult.groggy.time) { A.phase = null; A.cd = necroRest(1); A.ultCd = NECROMANCER.ult.cooldown; necroGroggyEnd(); }
    return;
  }
  if (A.phase === 'wind') {
    if (A.t >= R.windup) { A.phase = 'strike'; A.t = 0; A.hit = false; playNecro('reap_slash'); shake = Math.max(shake, 14); }
    return;
  }
  if (A.phase === 'strike') {
    const half = R.angle * Math.PI / 360;
    if (!A.hit && A.t <= R.sweep + dt) {   // 낫날이 지나간 곳만 맞음
      const px = player.x - A.x, py = player.y - A.y, d = Math.hypot(px, py);
      const off = Math.atan2(Math.sin(Math.atan2(py, px) - A.dir), Math.cos(Math.atan2(py, px) - A.dir));
      const swept = -half + 2 * half * Math.min(1, A.t / R.sweep);
      if (d <= R.radius + PLAYER_R * .5 && off >= -half - .08 && off <= swept + .08) { A.hit = true; hurtPlayer(R.damage); playNecro('hurt'); shake = Math.max(shake, 18); }
    }
    if (A.t >= R.sweep + R.recover) {
      A.phase = null; A.cd = necroRest(R.cooldown);
    }
    return;
  }
  if (A.phase === 'grip') {   // 장판은 updateNecroGrip 이 진행 — 여기서는 시전 자세(후딜)만 끝냄
    if (A.t >= G.windup + G.snap + G.recover) { A.phase = null; A.cd = necroRest(G.after); }
    return;
  }
  if (A.phase === 'cast') {
    if (A.t >= S.cast + .3) { A.phase = null; A.cd = necroRest(S.after); }
    return;
  }
  A.cd = Math.max(0, A.cd - dt);
  if (A.cd <= 0 && A.ultCd <= 0 && NECROMANCER.ult.enabled) { necroStart('ult'); return; }
  if (A.cd <= 0) { const k = necroPick(); if (k && necroStart(k)) return; }
  necroMove(dt);
}

/* ---- 움직임: 거리 유지 + 부유(가감속) + 곡선 선회 + 가끔 노려보기 ---- */
const necroRand = ([a, b]) => a + Math.random() * (b - a);
const necroRest = v => v * (1 + (Math.random() * 2 - 1) * NECROMANCER.move.restJitter);   // 쉬는 시간 ±30%

function necroMove(dt){
  const m = necromancer, M = NECROMANCER.move, sp = NECROMANCER.speed;
  const dx = player.x - m.x, dy = player.y - m.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;   // u: 플레이어 쪽 단위벡터
  m.flipT -= dt; m.stareT -= dt;
  if (m.stare > 0) m.stare -= dt;
  else if (m.stareT <= 0) { m.stare = necroRand(M.stareTime); m.stareT = necroRand(M.stareEvery) + m.stare; }   // 잠시 멈춰 노려봄
  if (m.flipT <= 0) { m.strafe = -m.strafe; m.flipT = necroRand(M.flip); }
  let tx = 0, ty = 0;
  if (m.stare <= 0) {
    // 거리: 범위 안이면 0, 벗어난 만큼 부드럽게 (가장자리에서 0 → 한 폭 벗어나면 최대)
    const band = M.far - M.near;
    const rad = d > M.far ? Math.min(1, (d - M.far) / band) : d < M.near ? -Math.min(1, (M.near - d) / band) : 0;
    // 옆으로 선회: 속도가 사인파로 출렁여서 곡선이 완만하게 휘고 일정하지 않음
    const T = performance.now() / 1000, side = m.strafe * M.strafe * (.65 + .35 * Math.sin(T * .9 + m.x * .004));
    tx = (ux * rad - uy * side) * sp; ty = (uy * rad + ux * side) * sp;
    const l = Math.hypot(tx, ty); if (l > sp) { tx *= sp / l; ty *= sp / l; }
  }
  const k = Math.min(1, M.accel * dt);   // 목표 속도로 서서히 가속·감속
  m.vx += (tx - m.vx) * k; m.vy += (ty - m.vy) * k;
  const pr = playRect(), mg = 150;   // 맵 가장자리에선 반대로 돌기
  let nx = m.x + m.vx * dt, ny = m.y + m.vy * dt;
  if (nx < pr.x + mg || nx > pr.x + pr.w - mg) { nx = m.x; m.vx *= -.3; m.strafe = -m.strafe; }
  if (ny < pr.y + mg || ny > pr.y + pr.h - mg) { ny = m.y; m.vy *= -.3; m.strafe = -m.strafe; }
  m.x = nx; m.y = ny;
}

/* 몸 반응(매 프레임): 이동 방향으로 기울기 + 잔상 기록 */
function necroBody(dt){
  const m = necromancer, M = NECROMANCER.move, sp = Math.max(1, NECROMANCER.speed);
  const moving = !necroAtk.phase && !m.dead;
  if (!moving) { const f = Math.max(0, 1 - dt * 5); m.vx *= f; m.vy *= f; }   // 패턴 중엔 멈춤
  m.tilt += (Math.max(-1, Math.min(1, m.vx / sp)) * M.tilt - m.tilt) * Math.min(1, dt * 6);
  for (const e of m.trail) e.age += dt;
  while (m.trail.length && m.trail[0].age > M.trail) m.trail.shift();
  if (Math.hypot(m.vx, m.vy) > sp * .22 && (!m.trail.length || Math.hypot(m.x - m.trail[m.trail.length - 1].x, m.y - m.trail[m.trail.length - 1].y) > (lowSpec ? 26 : 12)))
    m.trail.push({ x: m.x, y: m.y, tilt: m.tilt, age: 0 });
}

/* 처치될 때마다 combat.js 가 부른다 (일반 보상은 damageMonster 가 이미 줌) */
function necroKilled(m){
  if (!m.nec) return;
  necroClear(); necroAtk.phase = null; necroGroggyEnd();   // 속박 · 망자 등 진행 중인 패턴 전부 해제
  toast(NECROMANCER.name + ' 처치!'); callout(NECROMANCER.name + ' 처치!', '#9dffb6');
  playNecro('death'); shake = Math.max(shake, 16);
  necroVanish();   // 처치되면 소멸 — 고블린 동굴 몬스터도 전부 다시 부활 (해골을 다시 두들기면 또 등장)
}
