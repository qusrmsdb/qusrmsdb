/* ==============================================================
   necro.js — 보스 몬스터 '네크로맨서' (고블린 동굴 6구역 위쪽 빈 공간)
   · 일반 몬스터와 같은 목록(monsters · targets)에 들어 있어서 기본 공격·스킬·자동사냥이 그대로 때린다. 구분 표시는 m.nec = true.
   · 상시 무적은 삭제됨 — 체력이 일반 몬스터처럼 줄고, 처치하면 골드·경험치(config-necro.js NECROMANCER 배율) → 안내 글자 → 소멸(necroVanish).
   · 옛 스킬(망령의 손아귀 · 영혼 흡수)은 삭제됨. 새 스킬 2가지 (쉬는 시간이 끝나면 updateNecro 가 고름):
       ① 장송의 일격 (strike): 플레이어가 range 안으로 다가오면 지팡이를 치켜들었다 내려찍는 근접 부채꼴 공격.
       ② 속박 (bind)        : 플레이어 발밑에 사슬 문양 → 사슬이 솟아 즉시 묶음(이동 불가) → 방향키 연타로 풀기 (necroBind · player.rootT).
       ③ 쇠약 (weak)        : 저주 — 플레이어 공격력 50% 감소 (player.curseWeak → stats.js atkPower). 지속 시간 없음.
       ④ 부패 (rot)         : 저주 — 몇 초마다 지속 피해, 체력은 1칸 밑으로 안 내려감 (player.curseRot). 지속 시간 없음.
       ⑤ 헬 게이트 (hellgate): 체력 90% 미만이 되면 거대한 마법진 → 칸이 시계 방향으로 켜짐 → 전부 켜지면 스틱스 강으로 이동 — 네크로맨서도 함께 따라감 (hellGate · updateHellGate · necroFollowToStyx).
       ⑥ 해골검사 (legion)   : [2페이즈 전용] 스켈레톤 검사 3마리를 땅에서 소환 — 다시 써도 기존 스켈레톤은 안 사라짐 (necroStartLegion · necroLegionSummon · skeletonwarrior.js skeletons[]).
       (③④ 는 네크로맨서 처치 · 소멸 · 맵 이탈 · 플레이어 사망 때 necroClear 로 풀림)
   · 구역 처치 보너스 · 종/해골 소환에는 안 센다 (combat.js · field.js · bell.js · skull.js 가 m.nec 를 확인).
   ★ 페이즈: 1페이즈 = 고블린 동굴 6구역(일격 · 속박 · 쇠약 · 부패 + 체력 90% 미만에서 헬 게이트) → 헬 게이트로 스틱스 강 도착 = 2페이즈(왕좌에 앉음 · 무적 ·
     속박 · 쇠약 · 부패만 사용, necroPhase2()). 이어서 작업할 때는 NECROMANCER_NOTES.md 를 먼저 읽을 것.
   · 그림은 render-necro.js, 수치는 config-necro.js NECROMANCER. ※ 전용 드랍은 아직 없음(다음 작업).
   ============================================================== */
"use strict";

const necromancer = (() => {
  const C = NECROMANCER, z = C.zone, b = blockOrigin(z);
  const t = { key: 'necromancer', name: C.name, r: C.r, hp: ZONE_HP[z] * C.hpMul, gold: ZONE_GOLD[z] * C.goldMul, exp: ZONE_EXP[z] * C.expMul };
  const m = { t, zone: z, map: Math.floor(z / MAP_ZONES), x: b.x + BLOCK / 2, y: C.y + C.r * C.footY,   // m.x, m.y = 발 밑 (타격 지점)
              hp: t.hp, maxHp: t.hp,
              vx: 0, vy: 0, tilt: 0, trail: [], strafe: 1, flipT: 2, stareT: 4, stare: 0,   // 움직임 상태 (necroMove)
              dead: false, respawn: 0, wob: 0, king: false, r: C.r, nec: true, bossId: 'necromancer' };
  return m;
})();

const NECRO_HOME_MAP = necromancer.map;   // 원래 있는 맵(고블린 동굴) — 헬 게이트로 스틱스 강에 따라가면 necromancer.map 이 지상으로 바뀌므로, 소멸 · 재소환 때 이 값으로 되돌림

const graves = [];   // 무덤으로 바뀐 몬스터 자리 {x, y, r, king} — 그리기는 render-skull.js drawGrave

/* 해골을 두들기면(skull.js): 그 맵 몬스터 전부 → 무덤, 네크로맨서 등장. 저장하지 않으므로 새로고침하면 원래대로 */
function necroSummon(at){   // at: 두들긴 해골 {x, y, zone} — 그 자리에서 일어남
  if (!NECROMANCER.enabled || monsters.includes(necromancer)) return;
  necromancer.map = NECRO_HOME_MAP;
  for (const m of monsters) {
    if (m.temp || m.map !== necromancer.map) continue;
    m.dead = true; m.respawn = Infinity;   // 다시 살아나지 않음
    graves.push({ x: m.x, y: m.y, r: m.r, king: m.king, map: m.map, t: m.t });   // t: 묻힌 몬스터 종류 — 묻힌 몬스터 종류
    if (!lowSpec && Math.hypot(m.x - player.x, m.y - player.y) < 500) addBurst(m.x, m.y, m.king ? 2 : 1);
  }
  lockTarget = null;
  if (at) Object.assign(necromancer, { x: at.x, y: at.y, zone: at.zone });
  monsters.push(necromancer); targets.push(necromancer);
  necroClear(); hellGate.fired = false;   // 새로 등장하면 헬 게이트를 다시 쓸 수 있음
  if (auto) setAuto(false);   // 비연 보스전과 같이: 자동사냥 강제 OFF — 네크로맨서가 있는 동안은 켤 수 없음 (hud.js autoLocked) · 직접 사냥만
  Object.assign(necroAtk, { phase: 'rise', t: 0, opened: false, cd: 1, strikeCd: 0, bindCd: NECROMANCER.bind.firstCd, weakCd: NECROMANCER.weak.firstCd, rotCd: NECROMANCER.rot.firstCd });
  Object.assign(necromancer, { vx: 0, vy: 0, tilt: 0, stare: 0 }); necromancer.trail.length = 0;
  callout(NECROMANCER.name + ' 등장!', '#ff6a3a');
  toast((necromancer.zone + 1) + '구역에 ' + NECROMANCER.name + '가 나타났어요!');
  playNecro('appear'); shake = Math.max(shake, 20);
}

/* ---------- 상태 ---------- */
// phase: null(평소 · 떠다니기) · 'rise'(등장) · 'strike'(장송의 일격) · 'bind'(속박 시전) · 'hex'(쇠약 · 부패 시전) — 그리기는 render-necro.js
// cd: 다음 스킬까지 쉬는 시간   strikeCd · bindCd: 각 스킬 재사용 대기(초)   aim: 일격의 조준 각도(rad)   hit: 이번 일격에서 판정을 했는지
const necroAtk = { phase: null, t: 0, cd: 2, strikeCd: 0, bindCd: 0, weakCd: 0, rotCd: 0, legionCd: 0, legionDone: false, aim: 0, hit: false, kind: '', hexDone: false };   // kind: 'hex' 시전 중인 저주('weak' · 'rot')

player.rootT = 0;        // 속박 남은 시간(초) — main.js 가 0 보다 크면 이동 입력을 막는다
player.rootImmune = 0;   // 속박이 풀린 뒤 다시 걸리지 않는 남은 시간(초)
player.curseWeak = false;   // 쇠약 저주 걸림 (지속 시간 없음)
player.curseRot = false;    // 부패 저주 걸림 (지속 시간 없음)
player.rotT = 0;            // 부패: 다음 피해까지 남은 시간(초)
const necroWeakMul = () => player.curseWeak ? NECROMANCER.weak.mul : 1;

/* 헬 게이트 (⑤) — st: null · 'cast'(칸이 하나씩 켜짐) · 'open'(전부 켜짐 → 문이 열림)   x, y: 마법진 중심   lit: 켜지기 시작한 칸 수   fired: 이번 등장에서 이미 썼는지 */
/* ★ 2페이즈 = 스틱스 강 왕좌 단계. 1페이즈(고블린 동굴 6구역)에서 헬 게이트를 시전해 스틱스 강에 도착한 뒤부터.
   2페이즈 규칙: 왕좌에 앉아 움직이지 않고 · 무적 · 쓸 수 있는 스킬은 속박 · 쇠약 · 부패 · 해골검사 뿐(장송의 일격 · 헬 게이트 안 씀). 자세한 설명은 NECROMANCER_NOTES.md */
const necroPhase2 = () => inSurface() && necromancer.map === mapNow();
const hellGate = { st: null, t: 0, x: 0, y: 0, lit: 0, fired: false };
let hellGateWhite = -1e9;   // 이동 직후 하얀 번쩍임이 시작된 시각(ms) — render-necro-hellgate.js   // 공격력 배율 (stats.js atkPower 가 곱함)

/* 속박 사슬 (st: null · 'omen' 예고 문양(따라옴→고정) · 'hold' 묶는 중 · 'miss' 빗나가 가라앉음 · 'break' 부서짐)
   prog: 지금까지 누른 횟수   t: 현재 상태가 시작된 뒤 시간 */
const necroLegion = { spots: [] };   // 해골검사 예고 문양 자리 [{x, y}] — render-necro-fx.js drawNecroSkillFloor 가 그림
const necroBind = { st: null, t: 0, x: 0, y: 0, prog: 0, lastSec: 0 };
const necroRand = ([a, b]) => a + Math.random() * (b - a);
const necroRest = v => v * (1 + (Math.random() * 2 - 1) * NECROMANCER.restJitter);   // 쉬는 시간 ±30%

function necroSparks(x, y, n, cols){
  if (lowSpec) n = Math.min(n, 4);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, sp = 40 + Math.random() * 120;
    sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, life: .5, max: .5, len: 3 + Math.random() * 5, c: cols[i % cols.length] });
  }
}

/* 진행 중인 스킬 효과를 전부 치움 (맵을 떠남 · 플레이어 사망 · 네크로맨서 사라짐/처치) */
function necroClear(){
  necroBind.st = null; necroBind.prog = 0;
  player.rootT = 0; player.rootImmune = 0;
  player.curseWeak = false; player.curseRot = false; player.rotT = 0;   // 저주는 지속 시간이 없으므로 여기서만 풀림
  necroAtk.hexDone = false; necroAtk.legionDone = false; necroLegion.spots.length = 0;   // (소환된 스켈레톤 검사는 그대로 — skeletonwarrior.js 가 스틱스 강을 떠날 때 치움)
  hellGateZoom(false);   // 헬 게이트 진행 중이었다면 화면 배율 원래대로
  hellGate.st = null; hellGate.lit = 0;   // 헬 게이트 마법진도 사라짐 (fired 는 그대로 — 한 번 등장에 한 번만)
}

/* ---- ① 장송의 일격 ---- */
function necroStartStrike(){
  const A = necroAtk, S = NECROMANCER.strike, m = necromancer;
  Object.assign(A, { phase: 'strike', t: 0, hit: false, strikeCd: S.cooldown, aim: Math.atan2(player.y - m.y, player.x - m.x) });
  callout('장송의 일격', '#d070ff'); playNecro('strike_wind');
}
function updateNecroStrike(dt){
  const A = necroAtk, S = NECROMANCER.strike, m = necromancer;
  if (A.t < S.aimLock) A.aim = Math.atan2(player.y - m.y, player.x - m.x);   // 처음엔 조준 → 그 뒤 방향 고정
  if (!A.hit && A.t >= S.windup + S.swing * .5) {   // 지팡이가 부채꼴 한가운데를 지나는 순간 판정
    A.hit = true; playNecro('strike_hit'); shake = Math.max(shake, 12);
    const dx = player.x - m.x, dy = player.y - m.y, d = Math.hypot(dx, dy);
    let da = Math.abs(Math.atan2(dy, dx) - A.aim); if (da > Math.PI) da = 6.2832 - da;
    if (playerHp.cur > 0 && !pdeath.on && d <= S.reach + PLAYER_R * .5 && (da <= S.arc / 2 || d < 40)) {
      floaters.push({ x: player.x, y: player.y - PLAYER_R - 16, txt: '장송의 일격!', life: 1.0, size: 20, col: '#e0a0ff' });
      necroSparks(player.x, player.y, 12, ['#f0c8ff', '#b070ff', '#6aff9a']);
      hurtPlayer(S.damage); shake = Math.max(shake, 16);
    }
  }
  if (A.t >= S.windup + S.swing + S.recover) { A.phase = null; A.cd = necroRest(S.after); }
}

/* ---- ③ 쇠약 · ④ 부패 (저주) ---- */
function necroStartHex(kind){
  const A = necroAtk;
  Object.assign(A, { phase: 'hex', t: 0, kind, hexDone: false, weakCd: kind === 'weak' ? 6 : A.weakCd, rotCd: kind === 'rot' ? 6 : A.rotCd });   // 안 걸렸을 때(시전 중 사망 등)를 위한 재시도 대기
  callout(kind === 'weak' ? '쇠약' : '부패', kind === 'weak' ? '#b070ff' : '#9ad84a'); playNecro('hex_cast');
}
function updateNecroHex(dt){
  const A = necroAtk, C = NECROMANCER[A.kind];
  if (!A.hexDone && A.t >= C.cast) {   // 저주가 날아가 걸림
    A.hexDone = true;
    if (playerHp.cur > 0 && !pdeath.on) {
      if (A.kind === 'weak') {
        player.curseWeak = true; A.opened = true;
        floaters.push({ x: player.x, y: player.y - PLAYER_R - 16, txt: '쇠약! 공격력 -' + Math.round((1 - C.mul) * 100) + '%', life: 1.4, size: 19, col: '#c9a0ff' });
        necroSparks(player.x, player.y, 16, ['#d0b0ff', '#8a60c8', '#3a2c5e']); playNecro('hex_weak');
      } else {
        player.curseRot = true; player.rotT = C.interval;
        floaters.push({ x: player.x, y: player.y - PLAYER_R - 16, txt: '부패!', life: 1.2, size: 19, col: '#a8e04c' });
        necroSparks(player.x, player.y, 16, ['#c8ff7a', '#7aa83a', '#3a4a1e']); playNecro('hex_rot');
      }
      shake = Math.max(shake, 8);
    }
  }
  if (A.t >= C.cast + C.recover) { A.phase = null; A.hexDone = false; A.cd = necroRest(C.after); }
}
/* ---- ⑥ 해골검사 (2페이즈 전용) ---- */
function necroStartLegion(){
  const A = necroAtk, L = NECROMANCER.legion;
  Object.assign(A, { phase: 'legion', t: 0, legionCd: L.cooldown, legionDone: false });
  necroLegion.spots = necroLegionSpots(L.count);
  if (typeof skeletonRiseSprites === 'function') skeletonRiseSprites(skeletonK());   // 솟기 그림을 시전 중에 미리 구움
  callout(L.name, '#c9ffd9'); playNecro('hex_cast');
}
function necroLegionSpots(n){   // 왕좌에서 플레이어 쪽 앞바닥에 부채꼴로 n 곳 (스틱스 강 안쪽 · 강물 아래쪽으로 제한)
  const L = NECROMANCER.legion, m = necromancer, A = SURFACE_AREA, mg = 120, base = Math.atan2(player.y - m.y, player.x - m.x), out = [];
  for (let i = 0; i < n; i++) {
    const a = base + (i - (n - 1) / 2) * L.spread;
    let x = m.x + Math.cos(a) * L.dist, y = m.y + Math.sin(a) * L.dist;
    x = Math.max(A.x + mg, Math.min(A.x + A.w - mg, x));
    y = Math.max(styxShoreY(x) + 70, Math.min(A.y + A.h - mg, y));
    out.push({ x, y });
  }
  return out;
}
function necroLegionSummon(){   // 땅에서 솟는 스켈레톤 검사 — 기존 것은 그대로 두고 새로 더함
  for (const p of necroLegion.spots) {
    skeletons.push(skeletonNew(p.x, p.y, true));
    necroSparks(p.x, p.y, 16, ['#c8ffd9', '#8a60c8', '#e8e0ff']); addBurst(p.x, p.y, 1.2);
  }
  playNecro('appear'); shake = Math.max(shake, 10);
  floaters.push({ x: necromancer.x, y: necromancer.y - necromancer.r * 4, txt: NECROMANCER.legion.name + '!', life: 1.4, size: 22, col: '#c9ffd9' });
}
function updateNecroLegion(dt){
  const A = necroAtk, L = NECROMANCER.legion;
  if (!A.legionDone && A.t >= L.cast) {
    A.legionDone = true;
    if (!pdeath.on) necroLegionSummon();
    necroLegion.spots.length = 0;
  }
  if (A.t >= L.cast + L.recover) { A.phase = null; A.legionDone = false; A.cd = necroRest(L.after); }
}
function updateNecroRot(dt){   // 부패: interval 초마다 피해 — 남은 HP 가 1칸이면 더 줄지 않음
  if (!player.curseRot || pdeath.on) return;
  const C = NECROMANCER.rot;
  player.rotT -= dt;
  if (player.rotT > 0) return;
  player.rotT += C.interval; player.rotFlash = performance.now();
  const n = Math.min(C.damage, playerHp.cur - 1);
  if (n <= 0) return;
  hurtPlayer(n);
  floaters.push({ x: player.x + (Math.random() - .5) * 14, y: player.y - PLAYER_R - 8, txt: '부패 -' + n, life: .9, size: 15, col: '#a8e04c' });
  necroSparks(player.x, player.y, 6, ['#c8ff7a', '#7aa83a']); playNecro('rot_tick');
}


/* ---- ⑤ 헬 게이트 ---- */
/* 화면 배율 (비연의 폭풍의 눈과 같은 방식 — biyeon.js biyeonEyeZoom): 헬 게이트가 시작되면 zoom.during(50%) → 끝나면(이동 · 벗어남 · 처치 · 소멸) zoom.after(100%) 로 복귀. config-necro.js NECROMANCER.hellgate.zoom */
let hellGateZoomed = false;
function hellGateZoom(on){
  const Z = NECROMANCER.hellgate.zoom; if (!Z || !Z.on || typeof setZoom !== 'function') return;
  if (on && !hellGateZoomed) { hellGateZoomed = true; setZoom(Z.during); }
  else if (!on && hellGateZoomed) { hellGateZoomed = false; setZoom(Z.after); }
}
/* 1단계 'move': 네크로맨서가 하던 행동을 멈추고 맵 한가운데로 이동 (배율은 여기서부터 줄어듦) → 2단계 hellGateBegin: 그 자리에 마법진 */
function hellGateStart(){
  hellGateZoom(true);
  if (typeof styxPreloadBegin === 'function' && STYX_PRELOAD.duringCast) styxPreloadBegin();   // (기본 꺼짐) 시전 중 미리 준비 — 굽는 순간마다 화면이 끊겨서 기본은 로딩 화면 동안에만 함 (styxpreload.js)
  Object.assign(hellGate, { st: 'move', t: 0, x: necromancer.x, y: necromancer.y, lit: 0, fired: true });
  Object.assign(necroAtk, { phase: 'gate', t: 0 });   // 진행 중이던 일격 · 시전 자세 중단 (사슬 · 저주는 그대로)
  necromancer.stare = 0; necromancer.vx = necromancer.vy = 0;
  callout(NECROMANCER.hellgate.name, '#ff3a3a'); shake = Math.max(shake, (NECROMANCER.hellgate.shake && NECROMANCER.hellgate.shake.on) ? NECROMANCER.hellgate.shake.start : 8);
}
function hellGateMove(dt){   // 네크로맨서를 맵 한가운데로 (도착하거나 moveMax 초가 지나면 시전 시작)
  const G = NECROMANCER.hellgate, g = hellGate, m = necromancer, pr = playRect();
  const tx = pr.x + pr.w / 2, ty = pr.y + pr.h / 2, dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy), step = G.moveSpeed * dt;
  if (d > step && g.t < G.moveMax) {
    m.x += dx / d * step; m.y += dy / d * step;
    if (Math.random() < dt * 20) necroSparks(m.x, m.y, 2, ['#ff7a6a', '#c8a0ff']);
    return;
  }
  m.x = tx; m.y = ty; hellGateKneel();
}
/* 도착하면 바로 시전하지 않고 무릎을 꿇고 몸을 떨며 힘을 모음 (kneel · config-necro.js NECROMANCER.hellgate.kneel) → 끝나면 hellGateBegin 으로 마법진 */
function hellGateKneel(){
  const K = NECROMANCER.hellgate.kneel, m = necromancer;
  if (!K || !K.on) { hellGateBegin(); return; }
  Object.assign(hellGate, { st: 'kneel', t: 0, x: m.x, y: m.y, lit: 0 });
  m.vx = m.vy = 0; m.tilt = 0; m.trail.length = 0;
  shake = Math.max(shake, 8);
  necroSparks(m.x, m.y, 10, ['#ff7a6a', '#c8a0ff']);
}
function hellGateKneelTick(dt){
  const G = NECROMANCER.hellgate, K = G.kneel, g = hellGate, m = necromancer;
  shake = Math.max(shake, 2 + 4 * hgKneelAmt());   // 떨림이 점점 거세짐
  if (Math.random() < dt * (K.sparkHz || 14)) necroSparks(m.x + (Math.random() - .5) * 70, m.y - 10, 2, ['#ff5a5a', '#d0b0ff']);
  if (g.t >= K.sec) hellGateBegin();
}
/* 무릎 꿇기 진행도 0 → 1 (그림 · 떨림이 같이 씀) */
function hgKneelAmt(){
  const K = NECROMANCER.hellgate.kneel; if (!K || !K.on || hellGate.st !== 'kneel') return (K && K.on && K.stay && (hellGate.st === 'cast' || hellGate.st === 'open')) ? 1 : 0;
  return Math.max(0, Math.min(1, hellGate.t / Math.max(.01, Math.min(K.down, K.sec))));
}
function hellGateBegin(){
  const G = NECROMANCER.hellgate, m = necromancer;
  Object.assign(hellGate, { st: 'cast', t: 0, x: m.x, y: m.y, lit: 0 });   // 마법진 중심 = 맵 한가운데(네크로맨서 발 밑)
  playNecro('hg_charge'); shake = Math.max(shake, 14);   // 시전음(8초)은 여기서 한 번만 — 이동 · 무릎 꿇기에서도 틀면 겹쳐 들림
  toast(G.escape ? '거대한 마법진이 나타났어요! 완성되기 전에 밖으로 벗어나세요!' : '거대한 마법진이 나타났어요! 완성되면 스틱스 강으로 끌려가요!');
}
const hellGateInside = () => {   // 플레이어가 마법진(납작한 타원) 안인지
  const G = NECROMANCER.hellgate, dx = (player.x - hellGate.x) / G.radius, dy = (player.y - hellGate.y) / (G.radius * G.tilt);
  return dx * dx + dy * dy <= 1;
};
function hellGateTransport(){   // 문이 열림 → 스틱스 강으로 이동 (maps.js travelSurface). 네크로맨서는 맵을 떠나는 순간 necro-night.js 가 소멸시킴
  const G = NECROMANCER.hellgate;
  if (G.escape && !hellGateInside()) {
    hellGateZoom(false); hellGate.st = null; hellGate.lit = 0;
    floaters.push({ x: player.x, y: player.y - PLAYER_R - 16, txt: '마법진을 벗어났다!', life: 1.4, size: 20, col: '#9dffb6' });
    return false;
  }
  hellGateZoom(false); hellGate.st = null; hellGate.lit = 0;
  necroClear(); necroAtk.phase = null;
  hellGateWhite = performance.now(); playNecro('hg_move'); shake = Math.max(shake, 20);
  travelSurface({ kind: 'up' });
  if (G.follow) necroFollowToStyx();   // 네크로맨서도 함께 이동 (없으면 맵을 떠나는 순간 necro-night.js 가 소멸시킴)
  return true;
}
/* 헬 게이트로 스틱스 강에 도착한 직후(travelSurface 다음): 네크로맨서도 따라와서 맵 중앙에서 다시 일어난다.
   등장 연출(rise)이 끝날 때까지는 공격하지 않으므로 도착 직후 바로 맞지 않는다. 처치 · 플레이어 사망 · 맵 이탈 때의 소멸은 그대로. */
function necroFollowToStyx(){
  const m = necromancer, A = SURFACE_AREA, N = NECROMANCER;
  m.hp = m.maxHp;   // 스틱스 강에 도착하면 HP 를 100% 로 회복
  m.map = mapNow();   // 지상에서는 MAP_COUNT — 이 값이 '지금 맵' 과 같아야 밤 · 스킬 · 그림 · 배경음악이 그대로 동작하고 necro-night.js 가 소멸시키지 않음
  m.x = A.x + A.w / 2;       // 왕좌는 플레이어 위치와 상관없이 스틱스 강 맵 중앙
  m.y = A.y + A.h / 2;       // 스틱스 강 맵 전체의 정중앙 (큰 마법진의 중심도 여기)
  skeletonCorpses.length = 0;   // 새 2페이즈는 빈 마법진에서 시작 (지난번 시체 치움)
  m.vx = m.vy = 0; m.tilt = 0; m.stare = 0; m.trail.length = 0;
  Object.assign(necroAtk, { phase: 'rise', t: 0, opened: false, cd: 1, strikeCd: 0, bindCd: N.bind.firstCd, weakCd: N.weak.firstCd, rotCd: N.rot.firstCd, legionCd: N.legion.firstCd });
  addBurst(m.x, m.y, 2); playNecro('appear');
  toast(N.name + '가 스틱스 강까지 따라왔어요!');
}
function updateHellGate(dt){   // true = 이번 프레임에 이동함
  const G = NECROMANCER.hellgate, g = hellGate, m = necromancer;
  if (!G.enabled || necroPhase2()) return false;   // 2페이즈(왕좌)에서는 헬 게이트를 다시 쓰지 않음
  if (!g.st) {
    if (!g.fired && !m.dead && m.hp < m.maxHp * G.trigger && playerHp.cur > 0 && !pdeath.on) hellGateStart();
    return false;
  }
  g.t += dt;
  if (g.st === 'move') { hellGateMove(dt); return false; }
  if (g.st === 'kneel') { hellGateKneelTick(dt); return false; }
  const total = G.appear + G.segments * G.segSec;
  const n = g.t < G.appear ? 0 : Math.min(G.segments, Math.floor((g.t - G.appear) / G.segSec) + 1);
  if (g.lit === 0 && n > 0 && typeof necroCutinStart === 'function') necroCutinStart();   // 스킬 컷인: 마법진 카운트다운(첫 칸)이 켜지는 순간 (이동 · 무릎 꿇기 중에는 안 뜸)
  while (g.lit < n) { g.lit++; playNecro('hg_seg'); shake = Math.max(shake, 3); }
  const K = G.shake;   // 시전 내내 화면이 흔들리고, 칸이 켜질수록 점점 거세짐
  if (K && K.on && g.st === 'cast') shake = Math.max(shake, K.cast + K.grow * (g.lit / G.segments));
  if (K && K.on && g.st === 'open') shake = Math.max(shake, K.open);
  if (g.st === 'cast' && g.t >= total) { g.st = 'open'; playNecro('hg_boom'); shake = Math.max(shake, (K && K.on) ? K.open : 22); }
  if (g.st === 'open' && g.t >= total + G.hold) {
    if (typeof styxReadyToGo === 'function' && !styxReadyToGo(dt)) return false;   // 스틱스 강 그림을 아직 준비 중이면 문을 연 채로 조금 더 기다림 (styxpreload.js — 최대 STYX_PRELOAD.maxWait 초)
    return hellGateTransport();
  }
  return false;
}

/* ---- ② 속박 ---- */
function necroStartBind(){
  const A = necroAtk, B = NECROMANCER.bind;
  Object.assign(A, { phase: 'bind', t: 0, bindCd: B.cooldown });
  Object.assign(necroBind, { st: 'omen', t: 0, x: player.x, y: player.y, prog: 0 });
  callout('속박', '#b58cff'); playNecro('bind_cast');
}
function necroBindPress(){   // 방향키를 누를 때마다(키 입력 · 조이스틱 방향 전환) 1회
  if (necroBind.st !== 'hold' || player.rootT <= 0) return;
  necroBind.prog++; necroBind.shakeAt = performance.now();
  necroSparks(player.x, player.y + PLAYER_R * .6, 3, ['#d0b0ff', '#8a60c8']);
  if (necroBind.prog >= NECROMANCER.bind.need) necroBindRelease(false);
}
window.addEventListener('keydown', e => { if (!e.repeat && e.code in keys && !e.ctrlKey && !e.metaKey && !e.altKey) necroBindPress(); });
let necroJoySec = 0;
function necroBindJoystick(){   // 터치: 조이스틱을 다른 방향(상하좌우 4갈래)으로 옮길 때마다 1회
  let sec = 0;
  if (input.active && Math.hypot(input.dx, input.dy) > 18) sec = Math.abs(input.dx) > Math.abs(input.dy) ? (input.dx > 0 ? 1 : 2) : (input.dy > 0 ? 3 : 4);
  if (sec && sec !== necroJoySec) necroBindPress();
  necroJoySec = sec;
}
function necroBindRelease(timeout){   // 풀림(연타 성공) 또는 시간 초과(사슬이 조여 피해)
  const B = NECROMANCER.bind;
  player.rootT = 0; player.rootImmune = B.immune;
  Object.assign(necroBind, { st: 'break', t: 0, timeout });
  necroSparks(player.x, player.y, 18, ['#f0e0ff', '#b58cff', '#6a4a9a']);
  playNecro('bind_break');
  if (timeout) {
    floaters.push({ x: player.x, y: player.y - PLAYER_R - 16, txt: '사슬이 조인다!', life: 1.0, size: 18, col: '#ff8aa0' });
    if (B.timeoutDamage > 0 && playerHp.cur > 0 && !pdeath.on) hurtPlayer(B.timeoutDamage);
    shake = Math.max(shake, 12);
  } else floaters.push({ x: player.x, y: player.y - PLAYER_R - 16, txt: '속박 해제!', life: .9, size: 18, col: '#c9a0ff' });
}
function updateNecroBind(dt){
  const g = necroBind, B = NECROMANCER.bind;
  if (player.rootT > 0) {
    player.rootT = Math.max(0, player.rootT - dt);
    if (player.rootT === 0 && g.st === 'hold') necroBindRelease(true);   // 시간 초과
  } else if (player.rootImmune > 0) player.rootImmune = Math.max(0, player.rootImmune - dt);
  if (!g.st) return;
  g.t += dt;
  if (g.st === 'omen') {
    if (g.t < B.track) { g.x = player.x; g.y = player.y; }   // 처음엔 발밑을 따라다님 → 그 뒤 고정
    if (g.t >= B.omen) {   // 사슬이 솟음 — 범위 안이면 즉시 묶임
      const d = Math.hypot(player.x - g.x, player.y - g.y);
      if (d <= B.radius + PLAYER_R * .5 && player.rootT <= 0 && player.rootImmune <= 0 && playerHp.cur > 0 && !pdeath.on) {
        g.st = 'hold'; g.t = 0; g.prog = 0; g.x = player.x; g.y = player.y; necroJoySec = 0;
        player.rootT = B.maxTime;
        floaters.push({ x: player.x, y: player.y - PLAYER_R - 16, txt: '속박!', life: 1.0, size: 20, col: '#c9a0ff' });
        necroSparks(player.x, player.y + PLAYER_R * .6, 14, ['#d0b0ff', '#8a60c8', '#3a2c5e']);
        playNecro('bind_snap'); shake = Math.max(shake, 10);
      } else { g.st = 'miss'; g.t = 0; playNecro('bind_snap'); shake = Math.max(shake, 5); }
    }
  } else if (g.st === 'hold') {
    g.x = player.x; g.y = player.y;   // 사슬이 플레이어를 붙잡고 있음
    necroBindJoystick();
    if (pdeath.on || playerHp.cur <= 0) { g.st = null; player.rootT = 0; }
  } else if (g.st === 'miss' || g.st === 'break') {
    if (g.t >= .45) g.st = null;
  }
}

/* 플레이어가 쓰러지면(playerhp.js startPlayerDeath) 네크로맨서도 소멸: 무덤이던 몬스터가 원래대로 돌아옴 */
function necroVanish(){
  const m = necromancer;
  if (!monsters.includes(m)) return;
  necroClear(); necroAtk.phase = null;
  m.map = NECRO_HOME_MAP;   // 스틱스 강까지 따라갔다면 원래 맵으로 (무덤 복구 · 다음 소환이 고블린 동굴 기준으로 동작)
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

/* 매 프레임 (main.js): 스킬 진행 → 추격(떠다니기) → 다음 스킬 고르기 */
/* 하늘의 빛에 맞음 → 무릎 꿇고 그로기 · 플레이어의 저주(쇠약 · 부패 · 속박) 해제 */
let necroStruckAt = 0;
function necroGroggyStart(){
  Object.assign(necroAtk, { phase: 'groggy', t: 0, opened: true, hexDone: false, legionDone: false });
  necroLegion.spots.length = 0;
  skeletonClearSummoned();
  player.curseWeak = false; player.curseRot = false; player.rotT = 0;
  necroBind.st = null; necroBind.prog = 0; player.rootT = 0;
  callout('그로기!', '#ffe27a');
}
function updateNecro(dt){
  const m = necromancer, A = necroAtk, S = NECROMANCER.strike, B = NECROMANCER.bind;
  if (!monsters.includes(m)) { necroClear(); return; }
  necroBody(dt);
  if (m.dead || pdeath.on || mapNow() !== m.map) { A.phase = null; necroClear(); return; }
  if (typeof necroDoom !== 'undefined' && necroDoom.t >= 0) return;   // 심판의 정적: 스킬 · 저주 피해 멈춤
  A.t += dt;
  A.strikeCd = Math.max(0, A.strikeCd - dt); A.bindCd = Math.max(0, A.bindCd - dt); A.weakCd = Math.max(0, A.weakCd - dt); A.rotCd = Math.max(0, A.rotCd - dt); A.legionCd = Math.max(0, A.legionCd - dt);
  updateNecroBind(dt);   // 사슬은 네크로맨서가 다른 행동을 해도 계속 진행
  updateNecroRot(dt);    // 부패 지속 피해도 마찬가지
  if (A.phase !== 'rise' && updateHellGate(dt)) return;   // 헬 게이트: 체력 90% 미만 → 마법진 → 스틱스 강 (다른 스킬과 동시 진행)
  if (throneAllAt && throneAllAt !== necroStruckAt && performance.now() - throneAllAt >= THRONE_CIRCLES.lineSec * 1000) {
    necroStruckAt = throneAllAt; necroGroggyStart();
  }
  if (A.phase === 'groggy') {
    if (A.t >= NECROMANCER.groggy.time) { A.phase = null; A.cd = necroRest(1); }
    return;
  }
  if (A.phase === 'rise') {
    if (A.t >= NECROMANCER.rise.time) { A.phase = null; A.cd = necroRest(1); }
    return;
  }
  if (A.phase === 'gate') {   // 헬 게이트 시전 중 — 끝나면(마법진을 벗어남 등) 평소로
    if (!hellGate.st) { A.phase = null; A.cd = necroRest(1); }
    return;
  }
  if (A.phase === 'strike') { updateNecroStrike(dt); return; }
  if (A.phase === 'hex') { updateNecroHex(dt); return; }
  if (A.phase === 'legion') { updateNecroLegion(dt); return; }
  if (A.phase === 'bind') {   // 사슬은 updateNecroBind 가 진행 — 여기서는 시전 자세(후딜)만 끝냄
    if (A.t >= B.omen + .25 + B.recover) { A.phase = null; A.cd = necroRest(B.after); }
    return;
  }
  A.cd = Math.max(0, A.cd - dt);
  if (A.cd <= 0) {
    // 페이즈의 첫 스킬은 반드시 쇠약 (거리 · 기존 저주와 상관없이). 걸리기 전까지 네크로맨서는 무적
    if (!A.opened) { necroStartHex('weak'); return; }
    const d = Math.hypot(player.x - m.x, player.y - m.y);
    if (A.strikeCd <= 0 && d <= S.range && !necroPhase2()) { necroStartStrike(); return; }   // 다가오면 일격 (2페이즈 왕좌에서는 안 씀)
    const W = NECROMANCER.pattern.weights, c = {};   // 일격이 아니면 가중치로 추첨 — 쓸 수 없는 스킬은 후보에서 뺌
    if (A.bindCd <= 0 && d <= B.range && necroBind.st === null && player.rootT <= 0 && player.rootImmune <= 0) c.bind = W.bind;
    if (A.weakCd <= 0 && d <= NECROMANCER.weak.range && !player.curseWeak) c.weak = W.weak;
    if (A.rotCd <= 0 && d <= NECROMANCER.rot.range && !player.curseRot) c.rot = W.rot;
    const LG = NECROMANCER.legion;   // 해골검사 — 2페이즈(왕좌)에서만. 이미 살아 있는 소환 스켈레톤이 max 이상이면 안 부름
    if (LG.enabled && necroPhase2() && A.legionCd <= 0 && d <= LG.range && (LG.max <= 0 || skeletonSummonedAlive() < LG.max)) c.legion = W.legion;
    let sum = 0; for (const k in c) sum += c[k];
    if (sum > 0) {
      let r = Math.random() * sum, pick = Object.keys(c)[0];
      for (const k in c) { r -= c[k]; if (r <= 0) { pick = k; break; } }
      if (pick === 'bind') necroStartBind(); else if (pick === 'legion') necroStartLegion(); else necroStartHex(pick);
      return;
    }
  }
  necroMove(dt);
}

/* ---- 움직임: 거리 유지 + 부유(가감속) + 곡선 선회 + 가끔 노려보기 ---- */

function necroMove(dt){
  if (necroStyx()) { const n = necromancer; n.vx = n.vy = n.tilt = 0; n.trail.length = 0; return; }   // 왕좌에 앉아 움직이지 않음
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
  necroClear(); necroAtk.phase = null;   // 속박 등 진행 중인 스킬 전부 해제
  toast(NECROMANCER.name + ' 처치!'); callout(NECROMANCER.name + ' 처치!', '#9dffb6');
  playNecro('death'); shake = Math.max(shake, 16);
  necroVanish();   // 처치되면 소멸 — 고블린 동굴 몬스터도 전부 다시 부활 (해골을 다시 두들기면 또 등장)
}
