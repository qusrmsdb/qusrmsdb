/* ==============================================================
   biyeon.js — 보스 「비연」 공격 패턴 (규칙/로직)
   · 수치는 config-biyeon.js 의 BIYEON_AI. 예고·이펙트는 render-biyeon-fx.js, 본체 그림은 render-biyeon.js.
   · 지금 있는 패턴: ① 베기 (발톱 수리검으로 전방 부채꼴을 두 번 연속 할퀴기)
                     ② 진공 칼날 (공중에서 날개를 크게 휘둘러 초승달 바람 칼날을 날림 — 칼날은 biyeonShots 에 담겨 따로 날아감)
                     ③ 제비 반환 (공중에서 조준 → 번개처럼 대각선 급강하, 스쳐 지나가며 벰)
                     ④ 투창 (수리검을 부채꼴로 던짐 — 수리검 사이 빈틈으로 피함. waves 가 2 이상이면 다음 번은 반 칸 어긋나게 던져 빈틈을 막음. 수리검은 biyeonStars 에 담겨 따로 날아감)
                     ⑤ 상승 기류 (Updraft) — 체력이 triggerHp(50%) 미만이 되면 딱 한 번, 다른 패턴보다 먼저 발동. 전투 구역 테두리에 닿으면 즉사하는 회오리가 솟아
                        테두리에서 inset px 안쪽까지를 영구히 막음. 회오리 상태는 b.up {phase:'warn'|'grow'|'on', t, inset} (updateBiyeonStorm 이 매 프레임 진행·즉사 판정)
                     ⑥ 폭풍의 눈 (Eye of the Storm) — 비연의 마지막 필살기. 체력과 무관하게 쿨타임(eye.cooldown, 첫 발동은 startCd)마다 발동. 방 한가운데 상공에서 거대한 회오리를 일으켜
                        플레이어를 중앙으로 끌어당기고(★ 중앙 '눈'(eyeRadius)에 닿으면 즉사 — 끌려가 버티지 못하면 죽음), 방 테두리에서 날아오는 돌·나무(biyeonDebris)를 피해야 함. 끝나면 비연이 땅에 떨어져 그로기(탈진) — 이때 받는 피해 증가
                        상태는 b.eye {phase:'rise'|'pull'|'stun', s(회오리 세기 0~1), pull(끌림 세기 0~1)}, 그로기 중 b.tg.vuln(피해 배율)을 켬 (combat.js damageMonster 가 읽음)
     (선회 킥은 나중에 추가 — updateBiyeon 의 idle 에서 패턴을 고르는 pickBiyeonPattern 에 이어 붙이면 됨)
   · 흐름: idle(플레이어를 보며 다가감) → 쿨타임·거리로 패턴 선택 → 예고(windup) → 공격 → 후딜 → idle
     각 패턴은 자기 쿨타임(slashCd · windCd · swoopCd)이 따로 있고, 같은 패턴이 연속으로 나오면 확률이 줄어듦
   · 비연의 '발 밑' = (b.x, b.y + BIYEON_AI.footY). 판정·예고는 이 점 기준.
   · 플레이어 HP 는 playerhp.js hurtPlayer(칸). HP 0 이 돼도 아직 사망 규칙은 없음.
   · 호출: field.js(biyeonInit/biyeonReset) · main.js(updateBiyeon)
   ============================================================== */
"use strict";

const biyeonFx = [];                    // 이펙트 {k:'claw'|'ring'|'streak', ..., t, life} — 할퀴기 궤적·바람 고리·돌진 궤적 (render-biyeon-fx.js 가 그림)
const biyeonShots = [];                 // 날아가는 진공 칼날 {x,y,ang,dist,t,hit} (render-biyeon-fx.js 가 그림, 맞으면 hit=true)
const biyeonStars = [];                 // 날아가는 수리검 {x,y,px,py,ang,dist,t} (투창 — render-biyeon-fx.js 가 그림, 맞으면 사라짐)
const biyeonDebris = [];                // 폭풍의 눈 투사체(돌·나무) {k:'rock'|'tree', state:'warn'|'fly', x,y,px,py,sx,sy,ang,jit,w,dist,t,rot,seed} (render-biyeon-fx.js 가 그림)
const biyeonPl   = { inv: 0, down: 0 };   // 피격 후 무적 시간 · 플레이어가 쓰러져 있던 시간

const bAngDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
const bEase    = u => u * u * (3 - 2 * u);
const bClamp01 = u => Math.max(0, Math.min(1, u));
function bKf(t, pts){   // 키프레임 보간 [[시간, 값], ...]
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { const [t0, v0] = pts[i - 1], [t1, v1] = pts[i]; return v0 + (v1 - v0) * bEase(bClamp01((t - t0) / (t1 - t0 || 1))); }
  return pts[pts.length - 1][1];
}
/* ── 스킬 크기 배율 (현장 보스전 BIYEON_FIELD.skillScale) ──
   biyeonScale = 지금 BIYEON_AI 에 적용돼 있는 배율(1 = 전투 구역 기준 원래 크기). biyeonApplyScale(s) 이 아래 목록의 값들을 '현재 배율 → s' 로 곱해 바꿈.
   곱하는 것 = 길이·반경·폭·사거리 + 그 길이를 같은 시간에 지나가도록 따라가는 속도.  안 곱하는 것 = 시간 · 피해(HP 칸) · 각도 · 폭풍의 눈 끌어당기는 힘(pullSpeed, 플레이어 이동속도와 맞서야 하므로) · 비연 몸 크기(hitRadius·footY)
   (이펙트에 하드코딩된 크기·오프셋은 각자 biyeonScale 을 곱해 쓴다 — 아래 · render-biyeon-fx.js) */
let biyeonScale = 1;
const BIYEON_SCALE_PATHS = [
  'keepAway', 'retreatSpeed', 'approach',
  'slash.range', 'slash.radius', 'slash.lunge',
  'wind.minRange', 'wind.maxRange', 'wind.speed', 'wind.radius', 'wind.thickness', 'wind.maxDist', 'wind.recoil',
  'swoop.startDist', 'swoop.overshoot', 'swoop.width', 'swoop.flySpeed',
  'throw.minRange', 'throw.maxRange', 'throw.speed', 'throw.radius', 'throw.maxDist',
  'updraft.insetX', 'updraft.insetY',
  'eye.flySpeed', 'eye.eyeRadius', 'eye.rock.r', 'eye.rock.speed', 'eye.tree.r', 'eye.tree.speed',
];
function biyeonApplyScale(s){
  s = (typeof s === 'number' && s > 0) ? s : 1;
  if (Math.abs(s - biyeonScale) < 1e-9) return;
  const k = s / biyeonScale;
  for (const path of BIYEON_SCALE_PATHS) {
    const keys = path.split('.'), last = keys.pop(); let o = BIYEON_AI;
    for (const key of keys) o = o[key];
    if (typeof o[last] === 'number') { const v = o[last] * k, r = Math.round(v); o[last] = Math.abs(v - r) < 1e-6 ? r : v; }
  }
  biyeonScale = s;
}
const biyeonGround = b => ({ x: b.x, y: b.y + BIYEON_AI.footY });
const biyeonBounds = () => { const R = biyeonRoom(), k = biyeonScale; return { x0: R.x + 150 * k, x1: R.x + R.w - 150 * k, y0: R.y + 70 * k, y1: R.y + R.h - 70 * k }; };   // 비연 발 밑이 갈 수 있는 범위 (스킬이 커지면 테두리 여유도 같이 커짐)
function biyeonPlace(b, gx, gy){   // 발 밑 좌표 기준, 전투 구역 안으로 제한
  const B = biyeonBounds();
  gx = Math.max(B.x0, Math.min(B.x1, gx)); gy = Math.max(B.y0, Math.min(B.y1, gy));
  b.x = gx; b.y = gy - BIYEON_AI.footY;
}

function biyeonInit(b){
  biyeonApplyScale(duel.field ? BIYEON_FIELD.skillScale : 1);   // 현장 보스전(field.js 가 duel.field 를 먼저 만들어 둠)이면 스킬 확대, 전투 구역이면 원래 크기
  biyeonEyeZoom(false); biyeonUpdraftZoom(false); Object.assign(b, { face: -1, st: 'idle', t: 0, cd: 0.8, slashCd: 0, windCd: 0, swoopCd: 2, throwCd: 0.5, phase2: false, eyeCd: BIYEON_AI.eye.startCd, eye: null, up: null, th: null, last: '', sw: null, aim: 0, z: 0, rot: 0, crouch: 0, pose: {}, tele: null, hit1: false, hit2: false, ox: 0, oy: 0 });
  biyeonPl.inv = 0; biyeonPl.down = 0; biyeonFx.length = 0; biyeonShots.length = 0; biyeonStars.length = 0; biyeonDebris.length = 0;
  // 플레이어 공격·스킬이 맞히는 '대상'. targets 에 들어가므로 기본공격·Rising Slash·Storm Blade·자동사냥이 그대로 통함 (combat.js damageMonster 가 처리, 위치는 매 프레임 발 밑 기준점으로 맞춤)
  const g = biyeonGround(b), H = BIYEON_AI.hp;
  b.tg = { bossId: 'biyeon', temp: true, x: g.x, y: g.y, r: BIYEON_AI.hitRadius, hp: H, maxHp: H, dead: false, respawn: Infinity, king: false, zone: BIYEON_BOSS.zone, rw: 1,
           t: { gold: BIYEON_AI.reward.gold, exp: BIYEON_AI.reward.exp, key: 'biyeon' }, name: b.name };
}
function biyeonReset(){ biyeonEyeZoom(false); biyeonUpdraftZoom(false); biyeonFx.length = 0; biyeonShots.length = 0; biyeonStars.length = 0; biyeonDebris.length = 0; biyeonPl.inv = 0; biyeonPl.down = 0; }

/* 폭풍의 눈 즉사 범위 = 눈 가운데에 보이는 가로로 긴 점선 타원 (render-biyeon-fx.js bfxEyeCore: 반지름 eyeRadius×1.12, 세로 0.6배로 눌림). 플레이어 중심이 타원 안이면 true */
const EYE_KILL_MUL = 1.12, EYE_KILL_SQUASH = .6;
function eyeKillHit(c){
  const a = BIYEON_AI.eye.eyeRadius * EYE_KILL_MUL, b = a * EYE_KILL_SQUASH, dx = (player.x - c.x) / a, dy = (player.y - c.y) / b;
  return dx * dx + dy * dy < 1;
}
function biyeonHurt(n){
  if (n <= 0 || biyeonPl.inv > 0 || playerHp.cur <= 0) return false;
  hurtPlayer(n); biyeonPl.inv = BIYEON_AI.invuln;
  shake = Math.max(shake, 9);
  floaters.push({ x: player.x, y: player.y - PLAYER_R - 16, txt: '-' + n, life: .9, size: 22, col: '#ff5a4a' });
  playBiyeon('hurt');
  return true;
}

/* 폭풍의 눈 시전 중 화면 배율: 시작하면 zoom.during(50%) → 눈이 끝나면(그로기 시작 · 종료 · 비연 사망 · 전투 재시작) zoom.after(100%) 로 복귀 (config-biyeon.js BIYEON_FX.eye.zoom) */
let biyeonEyeZoomed = false, biyeonUpZoomed = false;   // 폭풍의 눈 · 상승 기류가 각각 배율을 줄여 둔 상태인지
function biyeonEyeZoom(on){
  const Z = BIYEON_FX.eye && BIYEON_FX.eye.zoom; if (!Z || !Z.on || typeof setZoom !== 'function') return;
  if (on && !biyeonEyeZoomed) { biyeonEyeZoomed = true; setZoom(Z.during); }
  else if (!on && biyeonEyeZoomed) { biyeonEyeZoomed = false; if (!biyeonUpZoomed) setZoom(Z.after); }   // 상승 기류가 남아 있으면 축소 유지
}
/* 상승 기류 화면 배율: 시전하면 zoom.during(50%) → 붉은 예고가 사라지면 바로(그 전에 비연 처치 · 전투 종료 · 재시작해도) zoom.after(100%) (config-biyeon.js BIYEON_FX.updraft.zoom) */
function biyeonUpdraftZoom(on){
  const Z = BIYEON_FX.updraft && BIYEON_FX.updraft.zoom; if (!Z || !Z.on || typeof setZoom !== 'function') return;
  if (on && !biyeonUpZoomed) { biyeonUpZoomed = true; setZoom(Z.during); }
  else if (!on && biyeonUpZoomed) { biyeonUpZoomed = false; if (!biyeonEyeZoomed) setZoom(Z.after, true); }
}
const BIYEON_SKILL_NAME = { slash: '베기', wind: '진공 칼날', swoop: '제비 반환', throw: '투창', updraft: '상승 기류', eye: '폭풍의 눈' };
function biyeonSay(b, txt){   // 플레이어 스킬명처럼 머리 위에 잠깐 뜨는 파란 글자 (스킬 이펙트 ON/OFF 와 무관하게 항상 표시)
  floaters.push({ x: b.x, y: b.y - 34 - (b.z || 0), txt, life: 1.1, size: 18, col: '#5aa9ff' });
}
function biyeonStart(b, name){
  const g = biyeonGround(b);
  if (BIYEON_SKILL_NAME[name]) biyeonSay(b, BIYEON_SKILL_NAME[name]);
  b.st = name; b.t = 0; b.tele = null; b.hit1 = b.hit2 = false;
  b.last = name;
  if (name === 'slash') b.slashCd = BIYEON_AI.slash.cooldown;   // 패턴별 내부 쿨타임 시작
  if (name === 'wind')  b.windCd  = BIYEON_AI.wind.cooldown;
  if (name === 'swoop') { b.swoopCd = BIYEON_AI.swoop.cooldown; b.sw = null; }
  if (name === 'throw') { b.throwCd = BIYEON_AI.throw.cooldown; b.th = { n: 0 }; }
  if (name === 'updraft') {   // 상승 기류: 회오리 상태를 만들고(예고 단계부터) 비연은 날개를 쳐들어 시전
    b.phase2 = true; b.up = { phase: 'warn', t: 0, ix: 0, iy: 0 }; biyeonUpdraftZoom(true);
    toast('비연이 상승 기류를 일으켜요! 테두리의 회오리에 닿으면 쓰러져요'); playBiyeon('updraft_cast'); shake = Math.max(shake, 6);
  }
  if (name === 'eye') {   // 폭풍의 눈(필살기): 1회 한정. 중앙 상공으로 떠올라 회오리를 일으킴
    b.eyeCd = BIYEON_AI.eye.cooldown; b.eye = { phase: 'rise', s: 0, pull: 0, sp: .5, p1: false, p2: false }; biyeonEyeZoom(true);
    toast('비연의 필살기! 중앙 폭풍의 눈에 닿으면 즉사해요 — 끌려가지 말고, 날아오는 돌을 피하세요'); playBiyeon('eye_cast'); shake = Math.max(shake, 8);
  }
  b.aim = Math.atan2(player.y - g.y, player.x - g.x); b.face = Math.cos(b.aim) >= 0 ? 1 : -1;
  b.ox = g.x; b.oy = g.y;
}
function biyeonEnd(b, rest){ b.st = 'idle'; b.t = 0; b.cd = rest == null ? BIYEON_AI.think : rest; b.tele = null; b.z = 0; b.rot = 0; b.crouch = 0; b.pose = {}; }

/* ① 베기 */
function biyeonSlashHit(b, n){
  const C = BIYEON_AI.slash, g = biyeonGround(b);
  biyeonFx.push({ k: 'claw', x: g.x, y: g.y, aim: b.aim, r: C.radius, arc: C.arc * Math.PI / 180, n, t: 0, life: .26 });
  shake = Math.max(shake, 5); playBiyeon('slash');
  const dx = player.x - g.x, dy = player.y - g.y, d = Math.hypot(dx, dy);
  if (d > C.radius + PLAYER_R * .6) return;
  const margin = d > 1 ? Math.atan(PLAYER_R * .6 / d) : 3;
  if (Math.abs(bAngDiff(Math.atan2(dy, dx), b.aim)) <= C.arc * Math.PI / 360 + margin) biyeonHurt(C.damage);
}
function updateSlash(b){
  const C = BIYEON_AI.slash, T1 = C.windup, T2 = T1 + C.gap, TE = T2 + C.recover, g = biyeonGround(b);
  if (b.t < T1 * .7) { b.aim = Math.atan2(player.y - g.y, player.x - g.x); b.face = Math.cos(b.aim) >= 0 ? 1 : -1; }   // 70% 지점까지만 조준, 이후 고정
  b.tele = b.t < T1 ? { k: 'fan', aim: b.aim, r: C.radius, arc: C.arc * Math.PI / 180, p: b.t / T1 } : null;
  if (!b.hit1 && b.t >= T1) { b.hit1 = true; biyeonSlashHit(b, 1); }
  if (!b.hit2 && b.t >= T2) { b.hit2 = true; biyeonSlashHit(b, 2); }
  const lu = bEase(bClamp01((b.t - (T1 - .08)) / (C.gap + .22)));   // 앞으로 내딛기
  biyeonPlace(b, b.ox + Math.cos(b.aim) * C.lunge * lu, b.oy + Math.sin(b.aim) * C.lunge * lu);
  b.pose = { claw: bKf(b.t, [[0, 0], [T1 - .1, 1.0], [T1 + .05, -.7], [T1 + C.gap * .55, .75], [T2 + .05, -.7], [TE, 0]]) };
  b.crouch = bKf(b.t, [[0, 0], [T1 - .05, .5], [T1 + .1, 0]]);
  if (b.t >= TE) biyeonEnd(b);
}


/* ② 진공 칼날 (윈드 커터): 공중에 떠올라 날개를 쳐들었다가 크게 휘둘러 초승달 모양의 바람 칼날을 날림 */
const windChord = C => 2 * C.radius * Math.sin(C.arc * Math.PI / 360);   // 초승달 양 끝 사이 폭 (= 예고 띠 폭)
function biyeonShoot(b){
  const C = BIYEON_AI.wind, g = biyeonGround(b), ca = Math.cos(b.aim), sa = Math.sin(b.aim);
  biyeonShots.push({ x: g.x + ca * 46 * biyeonScale, y: g.y + sa * 46 * biyeonScale, ang: b.aim, dist: 0, t: 0, hit: false });
  biyeonFx.push({ k: 'ring', x: g.x, y: g.y, r: 190 * biyeonScale, t: 0, life: .5 });
  shake = Math.max(shake, 6); playBiyeon('wind');
}
function updateWind(b){
  const C = BIYEON_AI.wind, T1 = C.windup, TE = T1 + C.recover, g = biyeonGround(b);
  if (b.t < T1 * .7) { b.aim = Math.atan2(player.y - g.y, player.x - g.x); b.face = Math.cos(b.aim) >= 0 ? 1 : -1; }   // 70% 지점까지만 조준, 이후 고정
  b.tele = b.t < T1 ? { k: 'line', aim: b.aim, len: C.maxDist, w: windChord(C), p: b.t / T1 } : null;
  if (!b.hit1 && b.t >= T1) { b.hit1 = true; biyeonShoot(b); }
  const rk = bKf(b.t, [[T1 - .05, 0], [T1 + .1, 1]]);   // 발사 반동 (뒤로 살짝 밀림)
  biyeonPlace(b, b.ox - Math.cos(b.aim) * C.recoil * rk, b.oy - Math.sin(b.aim) * C.recoil * rk);
  b.z = bKf(b.t, [[0, 0], [T1 * .65, C.hoverZ], [TE - .35, C.hoverZ], [TE, 0]]);
  b.pose = {
    wing:  bKf(b.t, [[0, 0], [T1 - .4, 1], [T1 - .1, 1], [T1 + .06, -1], [T1 + .3, -.45], [TE, 0]]),     // 쫙 펴 올렸다가 크게 내리침
    wingH: bKf(b.t, [[0, 0], [T1 - .35, .9], [T1 - .05, 1], [T1 + .12, -1], [T1 + .35, -.4], [TE, 0]]),   // 날개 끝은 조금 늦게 따라옴
    claw:  bKf(b.t, [[0, 0], [T1 - .1, .5], [T1 + .05, -.5], [TE, 0]]),
  };
  b.rot = bKf(b.t, [[0, 0], [T1 - .2, .18], [T1 + .1, -.1], [TE, 0]]);
  if (b.t >= TE) biyeonEnd(b);
}
function biyeonShotHit(s){   // 초승달 호(중심은 칼날 뒤쪽) 와 플레이어 원의 겹침. 끝으로 갈수록 가늘어지는 모양대로 판정
  const C = BIYEON_AI.wind, half = C.arc * Math.PI / 360, R = C.radius;
  const cx = s.x - Math.cos(s.ang) * R, cy = s.y - Math.sin(s.ang) * R, dx = player.x - cx, dy = player.y - cy, d = Math.hypot(dx, dy);
  const rel = bAngDiff(Math.atan2(dy, dx), s.ang), pr = PLAYER_R * .6, margin = d > 1 ? Math.atan(pr / d) : 3;
  if (Math.abs(rel) > half + margin) return false;
  const u = bClamp01((rel + half) / (half * 2)), w = C.thickness * .5 * Math.max(.4, Math.pow(Math.sin(Math.PI * u), .8));
  return Math.abs(d - R) <= w + pr;
}
function updateShots(dt){
  const C = BIYEON_AI.wind, B = biyeonBounds();
  for (let i = biyeonShots.length - 1; i >= 0; i--) {
    const s = biyeonShots[i], step = C.speed * dt;
    s.x += Math.cos(s.ang) * step; s.y += Math.sin(s.ang) * step; s.dist += step; s.t += dt;
    if (!s.hit && playerHp.cur > 0 && biyeonShotHit(s) && biyeonHurt(C.damage)) s.hit = true;   // 칼날 하나는 한 번만 맞힘
    if (s.dist > C.maxDist || s.x < B.x0 - 260 || s.x > B.x1 + 260 || s.y < B.y0 - 260 || s.y > B.y1 + 260) biyeonShots.splice(i, 1);
  }
}

/* ③ 제비 반환 (급강하 돌진): 플레이어 대각선 위 공중으로 날아올라 조준 → (조준 고정) → 번개처럼 대각선으로 내리꽂혀 스쳐 지나가며 벰
   단계 시간: 0~rise 상승·이동 / ~aim 조준(예고 띠) / ~dive 급강하 / ~recover 후딜. b.sw 에 이번 돌진의 값(방향·고정 좌표·경로)을 담음 */
function swoopPath(S, P, over){   // 시작점 S → 플레이어 P → 더 달려 E (방 밖으로 안 나가게 거리를 줄임)
  const B = biyeonBounds(), dx = P.x - S.x, dy = P.y - S.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
  let L = d + over;
  for (let k = 0; k < 40 && L > d; k++) {   // E 가 범위 안에 들어올 때까지 줄임
    const ex = S.x + ux * L, ey = S.y + uy * L;
    if (ex >= B.x0 && ex <= B.x1 && ey >= B.y0 && ey <= B.y1) break;
    L -= 12;
  }
  L = Math.max(L, d + 30);
  return { ux, uy, L, d, E: { x: S.x + ux * L, y: S.y + uy * L } };
}
function swoopOffset(P, C){   // 시작점 방향(좌/우 · 위/아래) 고르기: 위쪽 대각선 우선(위에서 내리꽂는 느낌), 방 밖이면 아래쪽
  const B = biyeonBounds(), a = C.angle * Math.PI / 180, dx = Math.cos(a) * C.startDist, dy = Math.sin(a) * C.startDist;
  const shuf = arr => arr.sort(() => Math.random() - .5);
  const opts = shuf([[-1, -1], [1, -1]]).concat(shuf([[-1, 1], [1, 1]]));
  for (const [sx, sy] of opts) { const x = P.x + sx * dx, y = P.y + sy * dy; if (x >= B.x0 && x <= B.x1 && y >= B.y0 && y <= B.y1) return { x: sx * dx, y: sy * dy }; }
  return { x: opts[0][0] * dx, y: opts[0][1] * dy };   // 전부 벗어나면 첫 후보 (자리는 biyeonPlace 가 방 안으로 제한)
}
function distToSeg(px, py, ax, ay, bx, by){
  const vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy, u = l2 > 0 ? bClamp01(((px - ax) * vx + (py - ay) * vy) / l2) : 0;
  return Math.hypot(px - (ax + vx * u), py - (ay + vy * u));
}
function updateSwoop(b, dt){
  const C = BIYEON_AI.swoop, T0 = C.rise, TA = T0 + C.aim, TD = TA + C.dive, TE = TD + C.recover, LK = T0 + C.aim * C.lockAt, g = biyeonGround(b);
  if (!b.sw) b.sw = { off: swoopOffset(player, C), P: { x: player.x, y: player.y }, ready: false, hit: false, cut: false };
  const W = b.sw;
  if (b.t < LK) {   // 플레이어를 따라가며 '대각선 위' 자리를 잡고 조준
    W.P.x = player.x; W.P.y = player.y;
    const B = biyeonBounds(), tx = Math.max(B.x0, Math.min(B.x1, W.P.x + W.off.x)), ty = Math.max(B.y0, Math.min(B.y1, W.P.y + W.off.y));
    const dx = tx - g.x, dy = ty - g.y, d = Math.hypot(dx, dy), st = Math.min(d, C.flySpeed * dt);
    if (d > 0.5) biyeonPlace(b, g.x + dx / d * st, g.y + dy / d * st);
  }
  const g1 = biyeonGround(b);
  if (b.t < TA) {   // ── 상승·조준: 예고 띠 ──
    b.aim = Math.atan2(W.P.y - g1.y, W.P.x - g1.x); b.face = Math.cos(b.aim) >= 0 ? 1 : -1;
    const path = swoopPath(g1, W.P, C.overshoot), t0 = T0 * .6;
    b.tele = b.t >= t0 ? { k: 'dive', x0: g1.x, y0: g1.y, x1: path.E.x, y1: path.E.y, w: C.width, px: W.P.x, py: W.P.y, locked: b.t >= LK, p: bClamp01((b.t - t0) / (TA - t0)) } : null;
    b.z = bKf(b.t, [[0, 0], [T0, C.airZ]]);
    b.pose = b.t < T0 ? {} : { wing: bKf(b.t, [[T0, 0], [T0 + .25, .85]]), claw: bKf(b.t, [[LK, 0], [TA, .9]]) };   // 날개를 쳐들고 발톱을 뒤로 젖힘
    b.crouch = bKf(b.t, [[TA - .2, 0], [TA - .02, .6]]);
    b.rot = bKf(b.t, [[0, 0], [T0, .15], [TA - .15, .25], [TA, -.1]]);
    return;
  }
  if (b.t < TD) {   // ── 급강하 ──
    b.tele = null;
    if (!W.ready) {   // 돌진 경로 확정 (고정된 조준점 기준)
      W.ready = true; W.S = { x: g1.x, y: g1.y }; W.path = swoopPath(W.S, W.P, C.overshoot); W.sP = W.path.d / W.path.L; W.prev = { x: W.S.x, y: W.S.y };
      b.ox = W.S.x; b.oy = W.S.y; b.aim = Math.atan2(W.path.uy, W.path.ux); b.face = W.path.ux >= 0 ? 1 : -1;
      biyeonFx.push({ k: 'streak', x0: W.S.x, y0: W.S.y, x1: W.path.E.x, y1: W.path.E.y, w: C.width, t: 0, life: .45, seed: Math.random() * 100 });
      shake = Math.max(shake, 5); playBiyeon('swoop');
    }
    const u = bClamp01((b.t - TA) / C.dive), s = 1 - Math.pow(1 - u, 2.4);   // 출발 순간 가장 빠르고 끝에서 급감속 (번개)
    const x = W.S.x + W.path.ux * W.path.L * s, y = W.S.y + W.path.uy * W.path.L * s;
    biyeonPlace(b, x, y);
    b.z = C.airZ * Math.pow(Math.max(0, 1 - s / (W.sP * .8)), 1.2);                // 플레이어에 닿기 직전에 지면까지 내려옴
    b.pose = { wing: -1, wingH: -1, claw: .9 }; b.rot = -.55; b.crouch = 0;
    if (!W.hit && playerHp.cur > 0 && distToSeg(player.x, player.y, W.prev.x, W.prev.y, x, y) <= C.width / 2 + PLAYER_R * .6 && biyeonHurt(C.damage)) W.hit = true;   // 지난 프레임~지금 선분으로 판정 (빨라서 건너뛰지 않게)
    if (!W.cut && s >= W.sP) {   // 플레이어 자리를 스치는 순간 베는 궤적
      W.cut = true;
      biyeonFx.push({ k: 'claw', x: W.P.x - W.path.ux * 130 * biyeonScale * .82, y: W.P.y - W.path.uy * 130 * biyeonScale * .82, aim: b.aim, r: 130 * biyeonScale, arc: 115 * Math.PI / 180, n: 1, t: 0, life: .26 });
    }
    W.prev.x = x; W.prev.y = y;
    return;
  }
  // ── 후딜: 착지해서 자세를 되찾음 ──
  b.tele = null; const lt = b.t - TD;
  if (W.path) biyeonPlace(b, W.path.E.x, W.path.E.y);
  b.z = bKf(lt, [[0, 0]]);
  b.pose = { wing: bKf(lt, [[0, -1], [.25, -.3], [C.recover, 0]]), wingH: bKf(lt, [[0, -1], [.25, -.3], [C.recover, 0]]), claw: bKf(lt, [[0, .9], [.3, 0]]) };
  b.rot = bKf(lt, [[0, -.55], [.35, 0]]); b.crouch = bKf(lt, [[0, .4], [.3, 0]]);
  if (b.t >= TE) { b.sw = null; biyeonEnd(b); }
}

/* ④ 투창: 수리검을 부채꼴로 던짐. 수리검 하나하나의 '길'이 바닥에 붉은 선으로 예고되고, 선과 선 사이 빈틈이 안전 구간.
   waves 번 연속으로 던지는데, 홀수 번째(두 번째…)는 반 칸(step/2) 어긋나게 던져서 직전의 빈틈을 막는다. 조준은 windup 70% 지점에서 고정 */
function throwAngles(C, aim, half){   // half=true 면 반 칸 어긋남
  const out = [], n = Math.max(1, C.count | 0), st = C.step * Math.PI / 180;
  for (let i = 0; i < n; i++) out.push(aim + (i - (n - 1) / 2 + (half ? .5 : 0)) * st);
  return out;
}
function biyeonThrowWave(b, k){
  const C = BIYEON_AI.throw, g = biyeonGround(b);
  for (const a of throwAngles(C, b.aim, k % 2 === 1)) {
    const x = g.x + Math.cos(a) * 40 * biyeonScale, y = g.y + Math.sin(a) * 40 * biyeonScale;
    biyeonStars.push({ x, y, px: x, py: y, ang: a, dist: 0, t: 0 });
  }
  biyeonFx.push({ k: 'ring', x: g.x, y: g.y, r: 120 * biyeonScale, t: 0, life: .35 });
  shake = Math.max(shake, 3); playBiyeon('throw');
}
function updateThrow(b, dt){
  const C = BIYEON_AI.throw, W = Math.max(1, C.waves | 0), wg = Math.max(.2, C.waveGap), T1 = C.windup, TL = T1 + (W - 1) * wg, TE = TL + C.recover, g = biyeonGround(b);
  if (!b.th) b.th = { n: 0 };
  if (b.t < T1 * .7) { b.aim = Math.atan2(player.y - g.y, player.x - g.x); b.face = Math.cos(b.aim) >= 0 ? 1 : -1; }   // 70% 지점까지만 조준, 이후 고정
  while (b.th.n < W && b.t >= T1 + b.th.n * wg) biyeonThrowWave(b, b.th.n++);
  { const d = Math.hypot(player.x - g.x, player.y - g.y), A = BIYEON_AI;   // 던지는 동안에도 붙어 오면 뒤로 물러나며 던짐 (접근 차단)
    if (playerHp.cur > 0 && d < A.keepAway && A.retreatSpeed > 0) { const a = Math.atan2(player.y - g.y, player.x - g.x); biyeonPlace(b, g.x - Math.cos(a) * A.retreatSpeed * .7 * dt, g.y - Math.sin(a) * A.retreatSpeed * .7 * dt); } }
  const nx = b.th.n;   // 다음에 던질 차례 → 그 길을 예고
  if (nx < W) { const t0 = nx === 0 ? 0 : T1 + (nx - 1) * wg, t1 = T1 + nx * wg; b.tele = { k: 'volley', aim: b.aim, angs: throwAngles(C, b.aim, nx % 2 === 1), len: C.maxDist, w: C.radius * 2, p: bClamp01((b.t - t0) / (t1 - t0)) }; }
  else b.tele = null;
  const pts = [[0, 0], [T1 - .1, 1]];   // 던질 때마다 발톱(수리검 든 손)을 휘둘러 내려침
  for (let k = 0; k < W; k++) { const Tk = T1 + k * wg; pts.push([Tk + .06, -.7]); if (k < W - 1) pts.push([Tk + wg - .1, 1]); }
  pts.push([TE, 0]);
  b.pose = { claw: bKf(b.t, pts), wing: bKf(b.t, [[0, 0], [T1 - .2, .5], [TL + .1, -.3], [TE, 0]]) };
  b.crouch = bKf(b.t, [[0, 0], [T1 - .05, .4], [T1 + .1, 0]]);
  b.rot = bKf(b.t, [[0, 0], [T1 - .1, .12], [T1 + .1, -.08], [TE, 0]]);
  if (b.t >= TE) { b.th = null; biyeonEnd(b); }
}
function updateStars(dt){
  const C = BIYEON_AI.throw, R = biyeonRoom(), pr = PLAYER_R * .6;
  for (let i = biyeonStars.length - 1; i >= 0; i--) {
    const s = biyeonStars[i], step = C.speed * dt;
    s.px = s.x; s.py = s.y; s.x += Math.cos(s.ang) * step; s.y += Math.sin(s.ang) * step; s.dist += step; s.t += dt;
    if (playerHp.cur > 0 && distToSeg(player.x, player.y, s.px, s.py, s.x, s.y) <= C.radius + pr && biyeonHurt(C.damage)) { biyeonStars.splice(i, 1); continue; }   // 맞으면 수리검은 사라짐 (피해는 한 번)
    if (s.dist > C.maxDist || s.x < R.x - 40 || s.x > R.x + R.w + 40 || s.y < R.y - 40 || s.y > R.y + R.h + 40) biyeonStars.splice(i, 1);
  }
}

/* ⑤ 상승 기류 (Updraft): 체력이 triggerHp 미만이 되면 1회. 시전 동안 비연은 날개를 쳐들었다가 내려치고, 전투 구역 테두리에 회오리가 솟는다.
   b.up.phase: 'warn'(예고 — 붉은 띠, 안전) → 'grow'(회오리가 테두리에서 inset 까지 안쪽으로 밀려옴, 닿으면 즉사) → 'on'(영구 유지). 회오리 구역 = 방 테두리에서 b.up.inset px 안쪽까지 */
function inStormZone(x, y, ix, iy){   // (사각형 모드) ix = 왼쪽·오른쪽 두께, iy = 위·아래 두께
  const R = biyeonRoom(), pr = PLAYER_R * .5;
  return x - pr < R.x + ix || x + pr > R.x + R.w - ix || y - pr < R.y + iy || y + pr > R.y + R.h - iy;
}
/* ── 타원 모드 (config-biyeon.js updraft.shape = 'ellipse', 기본) ──
   안전지대 = 방 한가운데의 가로로 길쭉한 타원. 타원 밖은 전부 회오리 구역(즉사).
   시전 직후(prog 0)에는 방 전체를 감싸는 큰 타원 → 점점 줄어들어 prog 1 에서 최종 크기 (가로 반지름 = 방 폭/2 − insetX, 세로 반지름 = 방 높이/2 − insetY) */
const upEllMode = () => { const C = BIYEON_AI.updraft; return !C.shape || C.shape === 'ellipse'; };
function stormEll(prog){
  const R = biyeonRoom(), C = BIYEON_AI.updraft, K = 1.4143;
  const bF = Math.max(1, R.h / 2 - C.insetY), aF = Math.min(R.w / 2, Math.max(R.w / 2 - C.insetX, bF * (C.ratio || 1.6)));   // 가로 반지름은 세로의 ratio 배 이상 (가로로 길쭉하게)
  const a0 = R.w / 2 * K, b0 = R.h / 2 * K;
  return { cx: R.x + R.w / 2, cy: R.y + R.h / 2, a: a0 + (aF - a0) * prog, b: b0 + (bF - b0) * prog };
}
function stormOutside(x, y, E, pad){   // 점 (x,y) 가 타원 E 밖인가 (pad = 몸 반지름만큼 타원을 줄여서 판정)
  const a = E.a - pad, b = E.b - pad; if (a <= 1 || b <= 1) return true;
  const nx = (x - E.cx) / a, ny = (y - E.cy) / b; return nx * nx + ny * ny > 1;
}
function updateBiyeonStorm(b, dt){
  const U = b.up, C = BIYEON_AI.updraft; if (!U) return;
  const ell = upEllMode();
  U.t += dt;
  if (U.phase === 'warn') {
    if (ell) U.ell = stormEll(1);   // 예고: 앞으로 위험해질 구역(= 최종 타원 바깥)을 미리 보여 줌
    if (U.t < C.warn) return;
    U.phase = 'grow'; U.t = 0; shake = Math.max(shake, 8); playBiyeon('updraft_grow'); biyeonUpdraftZoom(false);   // 붉은 예고가 사라지는 순간 화면 배율 복귀   // 회오리가 솟아 밀려오기 시작
  }
  let prog = 1;
  if (U.phase === 'grow') { const u = bClamp01(U.t / C.grow); prog = bEase(u); U.ix = C.insetX * prog; U.iy = C.insetY * prog; if (u >= 1) U.phase = 'on'; }
  else { U.ix = C.insetX; U.iy = C.insetY; }
  if (ell) U.ell = stormEll(prog);
  const deadly = ell ? stormOutside(player.x, player.y, U.ell, PLAYER_R * .5) : ((U.ix > 0 || U.iy > 0) && inStormZone(player.x, player.y, U.ix, U.iy));
  if (playerHp.cur > 0 && deadly) {   // 즉사 (피격 후 무적 시간도 무시)
    hurtPlayer(playerHp.max); shake = Math.max(shake, 12);
    floaters.push({ x: player.x, y: player.y - PLAYER_R - 16, txt: '회오리에 휘말렸다!', life: 1.2, size: 22, col: '#9fe3ff' });
    playBiyeon('instakill');
  }
}
function updateUpdraft(b){   // 시전 동작 (회오리 자체는 updateBiyeonStorm 이 따로 진행). 예고(warn) 동안 떠올라 날개를 쳐들고, 끝에 내려침
  const C = BIYEON_AI.updraft, T1 = C.warn, TE = T1 + .8, hz = BIYEON_AI.wind.hoverZ;
  b.tele = null;
  b.z = bKf(b.t, [[0, 0], [.5, hz], [T1 - .1, hz], [TE, 0]]);
  b.pose = { wing: bKf(b.t, [[0, 0], [.5, 1], [T1 - .1, 1], [T1 + .08, -1], [TE, 0]]), wingH: bKf(b.t, [[0, 0], [.55, .9], [T1 - .05, 1], [T1 + .12, -1], [TE, 0]]), claw: bKf(b.t, [[0, 0], [T1 - .2, .6], [T1 + .05, -.6], [TE, 0]]) };
  b.rot = bKf(b.t, [[0, 0], [T1 - .15, .15], [T1 + .1, -.1], [TE, 0]]);
  b.crouch = 0;
  if (!b.hit1 && b.t >= T1) { b.hit1 = true; const g = biyeonGround(b); biyeonFx.push({ k: 'ring', x: g.x, y: g.y, r: 260 * biyeonScale, t: 0, life: .6 }); }
  if (b.t >= TE) biyeonEnd(b);
}

/* ⑥ 폭풍의 눈 (Eye of the Storm) — 필살기. b.t 흐름: 0~rise 상승·회오리 생성(끌림 없음) / ~+pullTime 끌어당김 + 투사체 / ~+stun 그로기(땅에 떨어져 탈진, 받는 피해 증가)
   투사체(biyeonDebris): 방 테두리의 무작위 지점에 생겨 warn 초 동안 플레이어 쪽으로 붉은 길을 예고(lockAt 지점에서 조준 고정) → 날아감. 맞으면 사라지고 피해는 한 번.
   예고 중인 투사체는 그로기가 시작되면 취소됨. 날아가던 것은 비연의 다른 행동과 상관없이 계속 날아감(updateDebris) */
const eyeCenter = () => { const R = biyeonRoom(); return { x: R.x + R.w / 2, y: R.y + R.h / 2 }; };
function biyeonDebrisSpawn(kind){
  const R = biyeonRoom(), C = BIYEON_AI.eye, m = 14, per = 2 * (R.w + R.h), u = Math.random() * per;
  let x, y;
  if (duel.field && BIYEON_FIELD.fullMap) {   // 전투 구역이 맵 전체라 테두리는 너무 멀다 → 플레이어 주위 debrisDist 거리의 무작위 지점에서 날아옴 (구역 밖이면 안쪽으로 당기되, 여러 번 뽑아 가장 먼 곳을 씀)
    const D = BIYEON_FIELD.debrisDist; let bx = player.x, by = player.y, bd = -1;
    for (let k = 0; k < 10; k++) {
      const d = D[0] + Math.random() * (D[1] - D[0]), a = Math.random() * Math.PI * 2;
      const px = Math.max(R.x + m, Math.min(R.x + R.w - m, player.x + Math.cos(a) * d)), py = Math.max(R.y + m, Math.min(R.y + R.h - m, player.y + Math.sin(a) * d)), dd = Math.hypot(px - player.x, py - player.y);
      if (dd > bd) { bd = dd; bx = px; by = py; }
      if (dd >= d - 1) break;   // 잘리지 않았으면 그대로 확정
    }
    x = bx; y = by;
  }
  else if (u < R.w) { x = R.x + u; y = R.y + m; }
  else if (u < R.w + R.h) { x = R.x + R.w - m; y = R.y + (u - R.w); }
  else if (u < 2 * R.w + R.h) { x = R.x + R.w - (u - R.w - R.h); y = R.y + R.h - m; }
  else { x = R.x + m; y = R.y + R.h - (u - 2 * R.w - R.h); }
  const ang = Math.atan2(player.y - y, player.x - x), jit = (Math.random() - .5) * 2 * C.spread * Math.PI / 180;
  biyeonDebris.push({ k: kind, state: 'warn', x, y, px: x, py: y, sx: x, sy: y, ang: ang + jit, jit, w: 0, dist: 0, t: 0, rot: Math.random() * 6.28, seed: Math.random() * 1000 });
}
function updateDebris(dt){
  const C = BIYEON_AI.eye, R = biyeonRoom(), pr = PLAYER_R * .6;
  for (let i = biyeonDebris.length - 1; i >= 0; i--) {
    const d = biyeonDebris[i], K = C[d.k];
    if (d.state === 'warn') {
      d.w += dt;
      if (d.w < C.warn * C.lockAt) d.ang = Math.atan2(player.y - d.sy, player.x - d.sx) + d.jit;   // 예고 초반엔 플레이어를 따라가고, lockAt 지점에서 고정
      if (d.w >= C.warn) { d.state = 'fly'; d.t = 0; playBiyeon('debris'); }
      continue;
    }
    const step = K.speed * dt;
    d.px = d.x; d.py = d.y; d.x += Math.cos(d.ang) * step; d.y += Math.sin(d.ang) * step; d.dist += step; d.t += dt; d.rot += K.spin * dt;
    if (playerHp.cur > 0 && distToSeg(player.x, player.y, d.px, d.py, d.x, d.y) <= K.r + pr && biyeonHurt(K.damage)) { biyeonDebris.splice(i, 1); continue; }   // 맞으면 사라짐
    if (d.dist > 2400 * biyeonScale || (d.t > .4 && (d.x < R.x - 120 || d.x > R.x + R.w + 120 || d.y < R.y - 120 || d.y > R.y + R.h + 120))) biyeonDebris.splice(i, 1);
  }
}
function updateEye(b, dt){
  const C = BIYEON_AI.eye, E = b.eye, c = eyeCenter(), T1 = C.rise, T2 = T1 + C.pullTime, TE = T2 + C.stun, g = biyeonGround(b);
  b.tele = null;
  if (b.t < T2) {   // 상승·끌어당김 동안 방 한가운데 상공에 머무름
    const dx = c.x - g.x, dy = c.y - g.y, d = Math.hypot(dx, dy);
    if (d > 1) { const st = Math.min(d, C.flySpeed * dt); biyeonPlace(b, g.x + dx / d * st, g.y + dy / d * st); }
    b.face = player.x >= c.x ? 1 : -1;
  }
  if (b.t < T1) { E.phase = 'rise'; E.s = bEase(bClamp01(b.t / T1)); E.pull = 0; }
  else if (b.t < T2) {
    E.phase = 'pull'; E.s = 1; E.pull = bClamp01((b.t - T1) / Math.max(.01, C.pullRamp));
    if (!E.p1) {   // 회오리 완성: 끌림 시작
      E.p1 = true; biyeonFx.push({ k: 'ring', x: c.x, y: c.y, r: 560 * biyeonScale, t: 0, life: .9 }, { k: 'ring', x: c.x, y: c.y, r: 340 * biyeonScale, t: 0, life: .7 });
      shake = Math.max(shake, 10); playBiyeon('eye_pull');
    }
    // ① 플레이어를 중앙으로 끌어당김 — ★ 중앙 눈은 즉사 구역이라 예전처럼 눈 가장자리에서 멈춰 주지 않고 끝까지 끌고 감 (이동속도로 맞서 버텨야 함)
    if (playerHp.cur > 0) {
      const dx = c.x - player.x, dy = c.y - player.y, d = Math.hypot(dx, dy);
      if (d > 1) { const st = Math.min(d, C.pullSpeed * E.pull * dt); player.x += dx / d * st; player.y += dy / d * st; }
    }
    // ② 테두리에서 투사체 발사 (시간이 갈수록 간격이 짧아지고, multiAt 이후엔 두 개씩)
    E.sp -= dt;
    if (playerHp.cur > 0 && E.sp <= 0 && b.t < T2 - .3) {
      const u = bClamp01((b.t - T1) / C.pullTime), n = u >= C.multiAt ? 2 : 1;
      for (let i = 0; i < n; i++) biyeonDebrisSpawn('rock');
      E.sp = C.rockInterval[0] + (C.rockInterval[1] - C.rockInterval[0]) * u;
    }
  } else {
    E.phase = 'stun'; E.pull = 0; E.s = Math.max(0, 1 - (b.t - T2) / .6);
    if (!E.p2) {   // 끌어당기기 종료 → 그로기 시작
      E.p2 = true; biyeonEyeZoom(false);   // 눈이 사라지는 순간 화면 배율 복귀
      for (let i = biyeonDebris.length - 1; i >= 0; i--) if (biyeonDebris[i].state === 'warn') biyeonDebris.splice(i, 1);   // 예고 중이던 투사체는 취소
      b.tg.vuln = C.stunDmgMul;
      biyeonFx.push({ k: 'ring', x: c.x, y: c.y, r: 420 * biyeonScale, t: 0, life: .8 });
      callout('비연 그로기!', '#ffd27a'); toast('비연이 탈진했어요! 지금이 공격할 기회예요'); playBiyeon('groggy'); shake = Math.max(shake, 12);
      floaters.push({ x: b.x, y: b.y - 150, txt: 'GROGGY!', life: 1.6, size: 26, col: '#ffd27a' });
    }
  }
  // ★ 중앙 폭풍의 눈의 '가로로 긴 점선 타원'(render-biyeon-fx.js bfxEyeCore 의 점선) 안에 들어가면 즉사 (피격 후 무적 시간도 무시). 회오리가 어느 정도 자란 뒤(E.s ≥ killFrom) ~ 끌어당김이 끝날 때까지. 그로기(stun)에는 눈이 사라져 안전
  if (E.phase !== 'stun' && E.s >= C.killFrom && playerHp.cur > 0 && eyeKillHit(c)) {
    hurtPlayer(playerHp.max); shake = Math.max(shake, 16);
    biyeonFx.push({ k: 'ring', x: player.x, y: player.y, r: 150 * biyeonScale, t: 0, life: .5 });
    floaters.push({ x: player.x, y: player.y - PLAYER_R - 16, txt: '폭풍의 눈에 삼켜졌다!', life: 1.4, size: 22, col: '#ff9ab8' });
    playBiyeon('instakill');
  }
  // 자세 · 높이
  if (b.t < T2) {
    b.z = bKf(b.t, [[0, 0], [T1 * .8, C.airZ], [T2, C.airZ]]);
    const fl = Math.sin(b.t * 9);   // 회오리를 일으키며 날개를 세차게 퍼덕임
    b.pose = { wing: b.t < T1 * .5 ? bKf(b.t, [[0, 0], [T1 * .5, 1]]) : fl * .95, wingH: b.t < T1 * .5 ? bKf(b.t, [[0, 0], [T1 * .5, .9]]) : Math.sin(b.t * 9 - .8) * .95, claw: .45 + Math.sin(b.t * 4.5) * .35 };
    b.rot = Math.sin(b.t * 2.2) * .08; b.crouch = 0;
  } else {
    const lt = b.t - T2;
    b.z = bKf(lt, [[0, C.airZ], [.5, 0]]);   // 땅으로 떨어짐
    biyeonPlace(b, c.x, c.y);
    b.pose = { wing: bKf(lt, [[0, .3], [.5, -1]]), wingH: bKf(lt, [[0, .3], [.55, -1]]), claw: bKf(lt, [[0, 0], [.6, .6]]) };   // 날개·발톱을 축 늘어뜨림
    b.rot = bKf(lt, [[0, 0], [.5, .22]]) + Math.sin(lt * 2.6) * .04 * bClamp01(lt - .5);
    b.crouch = bKf(lt, [[0, 0], [.5, .8]]);
    if (!E.landed && lt >= .5) { E.landed = true; shake = Math.max(shake, 9); playBiyeon('eye_land'); biyeonFx.push({ k: 'ring', x: g.x, y: g.y, r: 180 * biyeonScale, t: 0, life: .5 }); }
  }
  if (b.t >= TE) { b.tg.vuln = 1; b.eye = null; biyeonEyeZoom(false); b.eyeCd = C.cooldown; biyeonEnd(b, C.afterRest); }   // 쿨타임은 끝난 시점부터
}

/* 패턴 고르기: 쿨타임이 끝났고 거리가 맞는 패턴 중에서 가중치 추첨 (직전에 쓴 패턴은 가중치 절반) */
function pickBiyeonPattern(b, dist){
  const A = BIYEON_AI, opts = [];
  if (b.slashCd <= 0 && dist <= A.slash.range) opts.push(['slash', 4]);
  if (b.windCd  <= 0 && dist >= A.wind.minRange && dist <= A.wind.maxRange) opts.push(['wind', dist > A.slash.range ? 4 : 2]);
  if (b.swoopCd <= 0) opts.push(['swoop', 3]);
  if (b.throwCd <= 0 && dist >= A.throw.minRange && dist <= A.throw.maxRange) opts.push(['throw', dist > A.slash.range ? 4 : 3]);
  if (!opts.length) return null;
  for (const o of opts) if (o[0] === b.last) o[1] *= .5;
  let r = Math.random() * opts.reduce((a, o) => a + o[1], 0);
  for (const o of opts) { r -= o[1]; if (r <= 0) return o[0]; }
  return opts[opts.length - 1][0];
}

/* 매 프레임 (main.js 가 이동 직후, 맵 영역 보정 직전에 부름) */
function updateBiyeon(dt){
  const b = biyeonCur();   // 현장 보스전 중일 때의 비연 (field.js)
  if (!b || !b.st) return;
  biyeonPl.inv = Math.max(0, biyeonPl.inv - dt);
  { const g0 = biyeonGround(b); b.tg.x = g0.x; b.tg.y = g0.y; }   // 공격 대상 위치를 비연 발 밑에 맞춤
  if (b.intro) return;   // 현장 보스전 등장 연출 중(어둠·번개) — 아직 공격하지 않음 (field.js)
  // 플레이어가 쓰러지면 잠시 뒤 전투 밖으로 (fieldAbort 이 HP 를 가득 채우고 들어가기 전 자리로 돌려보냄)
  if (playerHp.cur <= 0) {
    biyeonPl.down += dt;
    if (!pdeath.on) startPlayerDeath();   // (보통은 hurtPlayer 가 이미 시작함) 비연전 종료·부활은 사망 연출 끝에 playerhp.js respawnPlayer 가 처리
  }
  // 비연이 쓰러지면 모든 공격을 멈추고 사라짐 (전투 구역 클리어 처리는 combat.js damageMonster → field.js)
  if (b.tg.dead) {
    if (b.st !== 'dead') { b.st = 'dead'; b.t = 0; b.tele = null; b.pose = {}; b.z = 0; b.rot = 0; b.crouch = 0; b.up = null; b.th = null; b.eye = null; biyeonEyeZoom(false); biyeonUpdraftZoom(false); b.tg.vuln = 1; biyeonFx.length = 0; biyeonShots.length = 0; biyeonStars.length = 0; biyeonDebris.length = 0; }   // 회오리·투사체도 함께 사라짐
    b.t += dt; return;
  }
  for (let i = biyeonFx.length - 1; i >= 0; i--) { biyeonFx[i].t += dt; if (biyeonFx[i].t > biyeonFx[i].life) biyeonFx.splice(i, 1); }
  updateShots(dt);   // 날아가는 진공 칼날은 비연이 다른 행동을 하는 중에도 계속 날아감
  updateStars(dt);   // 날아가는 수리검도 마찬가지
  updateDebris(dt);  // 폭풍의 눈 투사체(예고·비행)도 마찬가지
  updateBiyeonStorm(b, dt);   // 상승 기류의 회오리: 비연이 다른 행동을 해도 계속 남아 있음 (영구)
  b.t += dt; b.slashCd = Math.max(0, b.slashCd - dt); b.windCd = Math.max(0, b.windCd - dt); b.swoopCd = Math.max(0, b.swoopCd - dt); b.throwCd = Math.max(0, b.throwCd - dt); b.eyeCd = Math.max(0, b.eyeCd - dt);
  if (b.st === 'slash') { updateSlash(b); return; }
  if (b.st === 'wind')  { updateWind(b); return; }
  if (b.st === 'swoop') { updateSwoop(b, dt); return; }
  if (b.st === 'throw') { updateThrow(b, dt); return; }
  if (b.st === 'updraft') { updateUpdraft(b); return; }
  if (b.st === 'eye') { updateEye(b, dt); return; }
  // idle: 플레이어 쪽을 보며 천천히 다가감 → 쿨다운이 끝나면 패턴 선택
  const g = biyeonGround(b), dist = Math.hypot(player.x - g.x, player.y - g.y);
  b.z = 0; b.pose = {}; b.tele = null;
  if (Math.abs(player.x - g.x) > 8) b.face = player.x >= g.x ? 1 : -1;
  const want = BIYEON_AI.slash.range * .75, A = BIYEON_AI;
  if (playerHp.cur > 0 && dist < A.keepAway && b.slashCd > 0 && A.retreatSpeed > 0) {   // 붙어 오면(베기 쿨타임 중) 물러나 거리를 벌림 — 접근 차단
    const a = Math.atan2(player.y - g.y, player.x - g.x);
    biyeonPlace(b, g.x - Math.cos(a) * A.retreatSpeed * dt, g.y - Math.sin(a) * A.retreatSpeed * dt);
  } else if (playerHp.cur > 0 && dist > want && A.approach > 0) {
    const a = Math.atan2(player.y - g.y, player.x - g.x), st = Math.min(dist - want, A.approach * dt);
    biyeonPlace(b, g.x + Math.cos(a) * st, g.y + Math.sin(a) * st);
  }
  if (playerHp.cur > 0 && !b.phase2 && b.tg.hp < b.tg.maxHp * BIYEON_AI.updraft.triggerHp) { biyeonStart(b, 'updraft'); return; }   // 체력 50% 미만: 상승 기류 (대기 시간 무시, 한 번만)
  if (playerHp.cur > 0 && b.eyeCd <= 0) { biyeonStart(b, 'eye'); return; }   // 폭풍의 눈(필살기): 체력과 무관하게 쿨타임이 차면 다른 패턴보다 먼저
  b.cd -= dt;
  if (playerHp.cur > 0 && b.cd <= 0) { const pick = pickBiyeonPattern(b, dist); if (pick) biyeonStart(b, pick); }
}
