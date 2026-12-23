/* ==============================================================
   deathknight.js — 데스나이트 임시 배치 (스틱스 강)
   설정: config.js DEATH_KNIGHT · 그림: render-DeathKnight.js
   · 4초 반복 대기 모션 · 걷기 모션 · 내리치기 모션을 작은 WebGL 캔버스에 그린 뒤 게임 화면에 옮겨 찍습니다. 화면 밖이면 갱신하지 않습니다.
   · 플레이어가 attack.range 안에 들어오면 내리치기: 붉은 범위가 생기고(고정) → 검이 땅에 닿는 순간 범위 안이면 HP 가 깎임.
   ============================================================== */
"use strict";

let deathKnightArt = null;             // { cv, idle } — idle 이 null 이면 정지 그림
const DK_FOOT = { x: 440, y: 1075 };   // 원본 구도(864×1152)에서 발 사이 지점
const DK_TALL = 1030;                  // 원본 구도에서 왕관 끝 ~ 발끝 높이
const DK_RES  = 2;                     // 확대해도 덜 흐리도록 2배 해상도로 준비

const DKS_FOOT = { x: 428, y: 1075 };  // 이동용 그림(868×1160, 오른쪽을 봄)에서 발 위치 — 대기 그림을 뒤집은 것이라 x 만 868-440

/* 현재 위치(발 기준). 처음에는 config.js 의 자리에서 시작해, 지상 맵에서 플레이어를 천천히 따라온다 */
const dk = { x: null, y: null, face: 1, moving: false, walkT: 0, atk: null, atkCd: 0, flash: 0, zone: null };   // walkT: 걷는 동안만 흐르는 시간(초) — 걷기 모션의 박자   // face: 1 = 오른쪽, -1 = 왼쪽
const deathKnightHome = () => ({ x: SURFACE_AREA.x + SURFACE_AREA.w / 2 + DEATH_KNIGHT.offsetX, y: SURFACE_AREA.baseH / 2 + DEATH_KNIGHT.offsetY });
const deathKnightSpot = () => { if (dk.x === null) Object.assign(dk, deathKnightHome()); return dk; };

/* 플레이어에게 천천히 다가감 — stopDist 거리까지 와서 멈추면 대기 모습(검을 쥔 채 숨 쉬는 모션)으로 돌아간다.
   항상 플레이어 쪽을 바라봄. 이동 중에는 걷기 모션(render-DeathKnight-walk.js)으로 걸어옴 — 못 쓰면 무겁게 흔들리는 옆모습(drawDeathKnight) */
function updateDeathKnight(dt){
  if (!DEATH_KNIGHT.enabled || !inSurface()) { dk.moving = false; dk.atk = null; return; }
  deathKnightSpot();
  const A = DEATH_KNIGHT.attack || {}, dx = player.x - dk.x, dy = player.y - dk.y, d = Math.hypot(dx, dy), stop = DEATH_KNIGHT.stopDist || 0;
  if (dk.flash > 0) dk.flash = Math.max(0, dk.flash - dt);
  if (dk.atkCd > 0) dk.atkCd -= dt;
  if (dk.atk) {                                            // 내리치는 중: 제자리에서 끝까지 (플레이어가 죽거나 다시 살아나면 중단)
    if (pdeath.on || playerHp.cur <= 0) { dk.atk = null; dk.atkCd = A.cooldown || 2; }
    else { deathKnightAttackStep(dt, A); return; }
  }
  if (A.enabled) {
    if (d <= (A.range || 150) * 3 && (deathKnightAtkArt === null || (deathKnightAtkArt && deathKnightAtkArt.atk.lost())))
      deathKnightAtkArt = deathKnightAtkBuild(DEATH_KNIGHT.height / DK_TALL * DK_RES) || false;   // 가까워지면 미리 준비(처음 한 번 잠깐 끊김)
    if (d <= (A.range || 150) && dk.atkCd <= 0 && !pdeath.on && playerHp.cur > 0) {
      if (Math.abs(dx) > 1) dk.face = dx > 0 ? 1 : -1;
      const u = d > 0 ? [dx / d, dy / d] : [dk.face, 0], z = { x: dk.x + u[0] * (A.reach || 110), y: dk.y + u[1] * (A.reach || 110) };
      dk.atk = { t: 0, face: dk.face, swung: false, hit: false, z }; dk.zone = z; dk.moving = false; dk.flash = 0;
      return;
    }
  }
  if (Math.abs(dx) > 1) dk.face = dx > 0 ? 1 : -1;
  if (d <= stop + 0.5) { dk.moving = false; return; }
  const wasT = dk.moving ? dk.walkT : -1;   // -1 = 지금 막 걷기 시작
  dk.moving = true; dk.walkT += dt;
  // 발소리: 걷기 한 주기 = 두 걸음 (걷기 모션을 아직 못 만들었으면 stepHz 기준)
  const half = (deathKnightWalkArt ? deathKnightWalkArt.walk.period : 1 / (DEATH_KNIGHT.stepHz || 1.1)) / 2;
  if (wasT >= 0 && Math.floor(dk.walkT / half) !== Math.floor(wasT / half) && !styxLoad.phase) playDeathKnightStep(d);
  const step = Math.min(d - stop, DEATH_KNIGHT.speed * dt);
  dk.x += dx / d * step; dk.y += dy / d * step;
}

/* ───── 내리치기 (render-DeathKnight-attack.js — 왼쪽을 보며 검을 머리 위로 치켜들었다가 내리침) ─────
   SWING · HIT: 한 주기(0~1) 중 검이 내려오기 시작하는 · 땅에 닿는 위치 — render-DeathKnight-attack.js 와 같은 값 */
const DKA_FOOT = { x: 445, y: 1080 };                       // 내리치기 그림에서 몸 중심 · 발 높이 (걷기 그림과 같은 뼈대)
const DKA_VIEW = [-330, -440, 1260, 1640];                  // 그림이 담는 영역 [x, y, 너비, 높이] — 치켜든 검이 위로 넘어가서 넓음
const DKA_SWING = .42, DKA_HIT = .52;
let deathKnightAtkArt = null;                               // { cv, atk, at } · false = 사용 불가(이때는 대기 그림에 붉은 범위만 나옴)
function deathKnightAtkBuild(s){
  try {
    if (typeof createDeathKnightAttack !== 'function') throw new Error('render-DeathKnight-attack.js 가 불러와지지 않음');
    const cv = document.createElement('canvas');
    cv.width = Math.ceil(DKA_VIEW[2] * s); cv.height = Math.ceil(DKA_VIEW[3] * s);
    const atk = createDeathKnightAttack(cv, { artScale: s, effects: DEATH_KNIGHT.effects, eyes: DEATH_KNIGHT.eyeGlow !== false, bladeFx: DEATH_KNIGHT.bladeGlow !== false, ambient: DEATH_KNIGHT.ambientFx !== false, strength: DEATH_KNIGHT.motion, period: DEATH_KNIGHT.attack.period || 2.2, view: DKA_VIEW });
    return { cv, atk, at: 0 };
  } catch (e) {
    console.warn('데스나이트 내리치기 모션 사용 불가:', e);
    return null;
  }
}
function deathKnightAttackStep(dt, A){
  const a = dk.atk, per = A.period || 2.2;
  a.t += dt; dk.moving = false;
  if (!a.swung && a.t >= DKA_SWING * per) { a.swung = true; play('slash', .7); }
  if (!a.hit && a.t >= DKA_HIT * per) {                     // 검이 땅에 닿음 — 붉은 범위 안에 있으면 피해
    a.hit = true; dk.flash = .35; shake = Math.max(shake, 8); play('hit', .8);
    const rx = (A.radius || 105) + PLAYER_R * .5, ry = (A.radius || 105) * .6 + PLAYER_R * .5, ex = (player.x - a.z.x) / rx, ey = (player.y - a.z.y) / ry;
    if (!pdeath.on && playerHp.cur > 0 && ex * ex + ey * ey < 1) {
      const n = A.damage || 1;
      hurtPlayer(n); shake = Math.max(shake, 14);
      floaters.push({ x: player.x, y: player.y - PLAYER_R - 16, txt: '-' + n, life: .9, size: 22, col: '#ff5a4a' });
    }
  }
  if (a.t >= per) { dk.atk = null; dk.atkCd = A.cooldown || 2; }
}
/* 땅에 그려지는 붉은 범위(내리치기 예고) — 검이 닿는 순간까지 점점 진해지고, 닿은 뒤에는 푸른 섬광이 잠깐 남음 */
function drawDeathKnightWarning(cx, cy){
  const A = DEATH_KNIGHT.attack || {}, a = dk.atk, z = dk.zone;
  if (!z || !(a || dk.flash > 0)) return;
  const x = z.x - cx, y = z.y - cy, rx = A.radius || 105, ry = rx * .6;
  ctx.save();
  if (a && !a.hit) {
    const p = Math.min(1, a.t / (DKA_HIT * (A.period || 2.2)));
    ctx.fillStyle = 'rgba(220,40,50,' + (.08 + .24 * p * p) + ')'; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 6.3); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,90,80,' + (.3 + .5 * p) + ')'; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,150,120,' + (.25 + .4 * p) + ')'; ctx.beginPath(); ctx.ellipse(x, y, rx * p, ry * p, 0, 0, 6.3); ctx.stroke();   // 안쪽 링이 커지며 닿는 순간을 알려줌
  } else {
    ctx.fillStyle = 'rgba(150,225,255,' + (dk.flash / .35 * .35) + ')'; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 6.3); ctx.fill();
  }
  ctx.restore();
}

/* 이동 중에 쓰는 걷기 모션(render-DeathKnight-walk.js, 왼쪽을 보며 걷는 제자리 걸음) — 처음 움직일 때 한 번만 준비.
   발이 땅에서 미끄러지지 않도록 걷기 주기를 config.js DEATH_KNIGHT.speed 에 맞춘다. WebGL 을 못 쓰면 null → 아래 정지 그림으로 대신함 */
const DKW_FOOT = { x: 445, y: 1080 };  // 걷기 그림(868×1160)에서 몸 중심 · 발 높이
let deathKnightWalkArt = null;         // { cv, walk, at } · false = 사용 불가
function deathKnightWalkBuild(s, k){
  try {
    if (typeof createDeathKnightWalk !== 'function') throw new Error('render-DeathKnight-walk.js 가 불러와지지 않음');
    const cv = document.createElement('canvas');
    cv.width = Math.ceil(868 * s); cv.height = Math.ceil(1160 * s);
    const walk = createDeathKnightWalk(cv, { artScale: s, effects: DEATH_KNIGHT.effects, eyes: DEATH_KNIGHT.eyeGlow !== false, bladeFx: DEATH_KNIGHT.bladeGlow !== false, ambient: DEATH_KNIGHT.ambientFx !== false, strength: DEATH_KNIGHT.motion });
    const per = walk.groundPerCycle * k / Math.max(1, DEATH_KNIGHT.speed);   // 한 주기(두 걸음)에 땅이 지나가는 화면 거리 ÷ 속도
    walk.period = Math.max(.8, Math.min(2.6, per));
    return { cv, walk, at: 0 };
  } catch (e) {
    console.warn('데스나이트 걷기 모션 사용 불가:', e);
    return null;
  }
}

/* (걷기 모션을 못 쓸 때) 이동 중에 쓰는 옆모습 정지 그림 — 처음 움직일 때 한 번만 준비 */
let deathKnightSideArt = null;
function deathKnightSideBuild(s){
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(868 * s); cv.height = Math.ceil(1160 * s);
  renderDeathKnightSide(cv.getContext('2d'), 0, 0, s);
  return cv;
}

/* 처음 화면에 보일 때 한 번만 준비. WebGL 을 못 쓰면 정지 그림으로 대신함 */
function deathKnightBuild(s){
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(864 * s); cv.height = Math.ceil(1152 * s);
  try {
    const idle = createDeathKnightIdle(cv, { artScale: s, effects: DEATH_KNIGHT.effects, eyes: DEATH_KNIGHT.eyeGlow !== false, bladeFx: DEATH_KNIGHT.bladeGlow !== false, ambient: DEATH_KNIGHT.ambientFx !== false, strength: DEATH_KNIGHT.motion });
    return { cv, idle, at: 0 };
  } catch (e) {
    console.warn('데스나이트 대기 모션 사용 불가:', e);
    const still = document.createElement('canvas');   // WebGL 을 잡았던 캔버스는 2d 로 다시 쓸 수 없음
    still.width = cv.width; still.height = cv.height;
    renderDeathKnight(still.getContext('2d'), 0, 0, s);
    return { cv: still, idle: null };
  }
}

function drawDeathKnight(cx, cy){
  const p = deathKnightSpot(), k = DEATH_KNIGHT.height / DK_TALL;
  const x = p.x - cx, y = p.y - cy, h = DEATH_KNIGHT.height;
  if (x < -h || x > vw + h || y < -60 || y > vh + h + 60) return;
  if (!deathKnightArt || deathKnightArt.idle?.lost()) deathKnightArt = deathKnightBuild(k * DK_RES);
  const art = deathKnightArt, now = performance.now();
  // 저사양이면 모션을 초당 20번만 갱신
  if (!dk.moving && art.idle && (!lowSpec || now - art.at >= 50)) { art.at = now; art.idle.draw(now / 1000); }
  drawDeathKnightWarning(cx, cy);
  ctx.save();
  // 발밑 그림자 · 어두운 바닥에서 윤곽이 보이도록 붉은 후광
  const glow = ctx.createRadialGradient(x, y - h * .45, 10, x, y - h * .45, h * .65);
  glow.addColorStop(0, 'rgba(200,30,35,.34)'); glow.addColorStop(1, 'rgba(160,0,20,0)');
  ctx.fillStyle = glow; ctx.fillRect(x - h * .65, y - h * 1.1, h * 1.3, h * 1.3);
  ctx.fillStyle = 'rgba(0,0,0,.55)';
  ctx.beginPath(); ctx.ellipse(x, y - 4, h * .27, h * .07, 0, 0, 6.3); ctx.fill();
  if (dk.atk && deathKnightAtkArt) {
    // 내리치기: 그림이 왼쪽을 봄 — 오른쪽을 볼 땐 뒤집기. 저사양이면 초당 30번만 갱신
    const aa = deathKnightAtkArt;
    if (!lowSpec || now - aa.at >= 33) { aa.at = now; aa.atk.draw(dk.atk.t); }
    ctx.translate(x, y); ctx.scale(-dk.atk.face, 1);
    ctx.drawImage(aa.cv, -(DKA_FOOT.x - DKA_VIEW[0]) * k, -(DKA_FOOT.y - DKA_VIEW[1]) * k, DKA_VIEW[2] * k, DKA_VIEW[3] * k);
  } else if (dk.moving) {
    if (deathKnightWalkArt && deathKnightWalkArt.walk.lost()) deathKnightWalkArt = null;
    if (deathKnightWalkArt === null) deathKnightWalkArt = deathKnightWalkBuild(k * DK_RES, k) || false;
    const wa = deathKnightWalkArt;
    if (wa) {
      // 걷기 모션은 왼쪽을 봄 — 오른쪽으로 갈 땐 뒤집기. 저사양이면 초당 30번만 갱신
      if (!lowSpec || now - wa.at >= 33) { wa.at = now; wa.walk.draw(dk.walkT); }
      ctx.translate(x, y); ctx.scale(-dk.face, 1);
      ctx.drawImage(wa.cv, -DKW_FOOT.x * k, -DKW_FOOT.y * k, 868 * k, 1160 * k);
    } else {
      // 걷기 모션을 못 쓰면 예전처럼 옆모습 그림이 쿵쿵 흔들리며 이동
      if (!deathKnightSideArt) deathKnightSideArt = deathKnightSideBuild(k * DK_RES);
      const ph = now / 1000 * (DEATH_KNIGHT.stepHz || 1.1) * 6.283, bob = Math.abs(Math.sin(ph)) * h * .018;
      ctx.translate(x, y - bob); ctx.rotate(Math.sin(ph) * .012 * dk.face); ctx.scale(dk.face, 1);
      ctx.drawImage(deathKnightSideArt, -DKS_FOOT.x * k, -DKS_FOOT.y * k, 868 * k, 1160 * k);
    }
  } else {
    ctx.translate(x, y); ctx.scale(-dk.face, 1);   // 대기 그림은 왼쪽을 봄 — 오른쪽을 볼 땐 뒤집기
    ctx.drawImage(art.cv, -DK_FOOT.x * k, -DK_FOOT.y * k, 864 * k, 1152 * k);
  }
  ctx.restore();
}
