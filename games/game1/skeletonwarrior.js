/* ==============================================================
   skeletonwarrior.js — 스켈레톤 검사 (스틱스 강)
   설정: config-map.js SKELETON_WARRIOR · 그림: render-Skeleton.js (SkeletonArt.render, painted 스타일)
   · 강가 기슭 자리(데스나이트 · 다크레인저 왼쪽)에 서서 플레이어 쪽을 바라봄. 플레이어에게 천천히 걸어와 칼을 내려쳐 공격 (공격 그림: render-Skeleton-attack.js).
   · 그림은 처음 한 번만 큰 캔버스에 구워 두고 매 프레임 그 한 장만 찍음(렉 방지). 스틱스 강 미리 준비(styxpreload.js)에서도 미리 굽는다.
   · ★ 여러 마리: skeletons[] 에 지금 스틱스 강에 있는 스켈레톤 검사가 전부 들어 있다. 0번 = 원래 서 있는 한 마리(sk), 나머지 = 네크로맨서 2페이즈 스킬 '해골검사'가 소환한 것
     (necro.js necroLegionSummon → skeletonNew(x, y, true)). 마리마다 체력 · 위치 · 공격 상태(s.atk)가 따로이고, 소환된 것은 스틱스 강을 떠나면 사라진다. 새로 소환해도 기존 것은 그대로.
   ============================================================== */
"use strict";

const SK_SIZE = { w: 930, h: 1100 };   // render-Skeleton.js 설계 영역
const SK_FOOT = { x: 520, y: 988 };    // 그림에서 두 발 사이 바닥 지점
const SK_TALL = 960;                   // 그림에서 칼끝(맨 위) ~ 발끝 높이 → SKELETON_WARRIOR.height 와 비교해 배율을 정함
const SK_RES  = 2;                     // 확대해도 덜 흐리도록 2배 해상도로 준비

const SK_FRAMES = 16;                  // 걷기 한 바퀴 장 수
const SK_STRIDE = 59;                  // 높이 180 기준 걷기 한 바퀴에 나아가는 거리(px) — 발이 미끄러지지 않게
const SK_WALK_FOOT = { x: 400, y: 975 };   // 걷기 그림(뒤집기 전, 오른쪽을 봄)의 발밑 지점
/* 스켈레톤 한 마리의 상태. face: 1 = 오른쪽을 봄, -1 = 왼쪽(원본 방향)   summoned: 해골검사가 소환한 것   rise: 땅에서 솟아오르는 남은 시간(초, 0 = 다 솟음 · 솟는 동안은 때릴 수도 없고 공격도 안 함)
   atk: 공격 상태(t < 0 이면 쉬는 중, 0 이상이면 내려치기 진행 시간)   tg: 플레이어 공격이 맞히는 대상(아래 skeletonTarget) */
function skeletonNew(x, y, summoned){
  const rise = summoned ? ((typeof NECROMANCER !== 'undefined' && NECROMANCER.legion && NECROMANCER.legion.rise) || 0) : 0;
  const crack = [];   // 땅이 갈라지는 금 (솟는 동안만 그림): 중심에서 퍼지는 꺾인 선 몇 가닥
  if (summoned) for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + Math.random() * .5, L = .55 + Math.random() * .5; crack.push({ a, L, j: [Math.random() - .5, Math.random() - .5, Math.random() - .5] }); }
  return { x, y, crack, hph: Math.random() * 6, face: -1, t: 0, walking: false, phase: 0, summoned: !!summoned, rise, riseMax: Math.max(.01, rise), gone: false, left: false, tg: null,
           atk: { t: -1, cool: 0, hit: false, near: false } };
}
const sk = skeletonNew(null, null, false);   // 원래 서 있는 한 마리
const skeletons = [sk];                       // 지금 스틱스 강에 있는 스켈레톤 검사 전부
let skeletonArt = null;                // { cv, k } · false = 사용 불가
const skeletonCorpses = [];            // 쓰러진 자리의 시체 {x, y, face, at} — 맵을 나갔다 와도 남음 (새로고침하면 사라짐)
const SK_FALL_MS = 500;                // 쓰러지는 시간
let skeletonCorpseImg = null;          // 어둡게 만든 그림 { src, cv }

const skeletonHome = () => ({ x: SURFACE_AREA.x + SURFACE_AREA.w / 2 + SKELETON_WARRIOR.offsetX, y: SURFACE_AREA.baseH / 2 + SKELETON_WARRIOR.offsetY });
const skeletonSpot = () => { if (sk.x === null) Object.assign(sk, skeletonHome()); return sk; };
const skeletonK = () => SKELETON_WARRIOR.height / SK_TALL;

/* 공격: t < 0 이면 쉬는 중, 0 이상이면 내려치기 진행 시간. 칼이 바닥에 닿는 순간 한 번만 피해 판정 */
const SK_ATK_FRAMES = 24;              // 48장짜리 원본에서 한 장 걸러 사용 (메모리 절약)
const SK_ATK_SEC = 2;                  // 원본 속도(48장 · 24fps)
const SK_ATK_HIT = 25 / 47;            // 원본 25번 장 = 타격
let skeletonAtkFrames = { k: 0, list: [] };

function skeletonAttackFrame(i, k){
  if (typeof SkeletonAttackArt === 'undefined') return null;
  if (skeletonAtkFrames.k !== k) skeletonAtkFrames = { k, list: [] };
  if (skeletonAtkFrames.list[i] === undefined) {
    try {
      const s = k * SK_RES, size = SkeletonAttackArt.SIZE, cv = document.createElement('canvas');
      cv.width = Math.ceil(size.width * s); cv.height = Math.ceil(size.height * s);
      SkeletonAttackArt.render(cv.getContext('2d'), { scale: s, t: i / (SK_ATK_FRAMES - 1), background: false, layerScale: Math.max(.5, Math.min(2, s)) });
      skeletonAtkFrames.list[i] = cv;
    } catch (e) { console.warn('스켈레톤 공격 그림 사용 불가:', e); skeletonAtkFrames.list[i] = null; }
  }
  return skeletonAtkFrames.list[i];
}

/* 플레이어 공격 · 스킬이 맞히는 '대상' (비연의 b.tg 와 같은 방식 — targets 에 들어가므로 기본공격 · Rising Slash · Storm Blade · 자동사냥이 그대로 통함).
   피해 처리는 combat.js damageMonster 가 m.skw 를 보고 skeletonHit 으로 넘김. 원래 한 마리는 스틱스 강을 떠났다가 다시 오면 체력이 회복돼 부활. */
function skeletonTarget(s = sk){
  if (!s.tg) {
    const H = SKELETON_WARRIOR.hp;
    s.tg = { skw: true, owner: s, x: 0, y: 0, r: SKELETON_WARRIOR.hitR, hp: H, maxHp: H, dead: false, respawn: Infinity, king: false, zone: 0, rw: 1,
             t: { gold: 0, exp: 0, key: 'skeletonwarrior', name: '스켈레톤 검사' }, name: '스켈레톤 검사' };
  }
  return s.tg;
}
function skeletonSetTargeted(s, on){   // targets 에 넣고 빼기
  const tg = skeletonTarget(s), i = targets.indexOf(tg);
  if (on && i < 0) targets.push(tg);
  if (!on && i >= 0) { targets.splice(i, 1); if (lockTarget === tg) lockTarget = null; }
}
function skeletonHit(m, dmg){
  m.hp -= dmg;
  floaters.push({ x: m.x + (Math.random() - .5) * 24, y: dmgTextY(m), txt: '-' + fmt(dmg), life: .8, gold: false });
  if (m.hp > 0) return;
  m.dead = true; if (m === lockTarget) lockTarget = null;
  if (m.owner) skeletonCorpses.push({ x: m.owner.x, y: m.owner.y, face: m.owner.face, at: performance.now() });
  if (m.owner) skeletonOrbs.push({ x: m.owner.x, y: m.owner.y });
  addBurst(m.x, m.y, 2); shake = Math.max(shake, 8); play('kill', .26);
  if (!m.owner || !m.owner.summoned) toast('스켈레톤 검사를 쓰러뜨렸어요!');
}
const skeletonAlive = () => skeletons.filter(s => !s.gone && !(s.tg && s.tg.dead));   // 살아 있는 스켈레톤 검사
const skeletonSummonedAlive = () => skeletons.filter(s => s.summoned && !s.gone && !(s.tg && s.tg.dead)).length;   // 해골검사가 소환한 것 중 살아 있는 수

/* 스켈레톤끼리 겹치지 않게 살짝 밀어냄 */
function skeletonSeparate(s){
  for (const o of skeletons) {
    if (o === s || o.gone || o.rise > 0 || (o.tg && o.tg.dead)) continue;
    const dx = s.x - o.x, dy = s.y - o.y, d = Math.hypot(dx, dy) || .01, min = SKELETON_WARRIOR.height * .3;
    if (d < min) { const p = (min - d) / 2 / d; s.x += dx * p; s.y += dy * p; o.x -= dx * p; o.y -= dy * p; }
  }
}

/* 솟는 동안 튀는 흙덩이 · 올라가는 영혼 불꽃 — 진행도 q: 0~.15 금이 감, .15~.85 몸이 올라오며 흙이 튐, .85~1 마지막 충격파 */
function skeletonRiseParticles(s, dt){
  const q = 1 - s.rise / s.riseMax, h = SKELETON_WARRIOR.height, n = lowSpec ? .4 : 1;
  const burst = (cols, vyMin, vyMax, spread, life) => sparks.push({ x: s.x + (Math.random() - .5) * spread, y: s.y - 2, vx: (Math.random() - .5) * 150, vy: -(vyMin + Math.random() * (vyMax - vyMin)), life, max: life, len: 3 + Math.random() * 5, c: cols[(Math.random() * cols.length) | 0] });
  if (q > .12 && q < .88 && Math.random() < dt * 34 * n) burst(['#5a4636', '#7a634c', '#2d2234'], 120, 280, h * .38, .6);                 // 흙덩이
  if (q > .2 && q < .9 && Math.random() < dt * 22 * n) burst(['#c8ffd9', '#8affc0', '#c9a0ff'], 60, 150, h * .3, .9);                     // 영혼 불꽃
  if (!s.burst && q >= .86) { s.burst = true; for (let i = 0; i < (lowSpec ? 6 : 16); i++) burst(['#e8ffe8', '#8affc0', '#c9a0ff'], 140, 320, h * .4, .7); shake = Math.max(shake, 5); }   // 마지막 한 번 폭발
}

function skeletonUpdateOne(s, dt){
  const base = s === sk, tg = skeletonTarget(s), c = SKELETON_WARRIOR, a = s.atk;
  if (base) skeletonSpot();   // 처음엔 원래 자리(home)로
  if (s.left) { s.left = false; Object.assign(s, skeletonHome()); tg.hp = tg.maxHp = c.hp; tg.dead = false; }   // 스틱스 강에 다시 들어옴 → 체력 회복 · 원래 자리에서 부활
  tg.x = s.x; tg.y = s.y - c.height * .4;   // 몸통 가운데
  if (tg.dead) { skeletonSetTargeted(s, false); a.t = -1; a.near = false; s.walking = false; if (s.summoned) s.gone = true; return; }
  const dx = player.x - s.x, dy = player.y - s.y, d = Math.hypot(dx, dy);
  s.t += dt;
  if (s.rise > 0) {   // 땅에서 솟는 중: 맞지도 않고 공격도 안 함 (해골검사)
    s.rise = Math.max(0, s.rise - dt); skeletonSetTargeted(s, false); s.walking = false;
    if (Math.abs(dx) > 8) s.face = dx > 0 ? 1 : -1;
    skeletonRiseParticles(s, dt);
    return;
  }
  skeletonSetTargeted(s, true);
  a.cool = Math.max(0, a.cool - dt);
  if (a.t >= 0) {                                      // 내려치는 중: 제자리 · 방향 고정 (뒤로 빠지면 피할 수 있음)
    s.walking = false;
    a.t += dt * c.attackRate;
    const p = a.t / SK_ATK_SEC;
    if (!a.hit && p >= SK_ATK_HIT) {
      a.hit = true;
      if (!pdeath.on && d <= c.hitRange && dx * s.face >= -20) { hurtPlayer(c.damage); shake = Math.max(shake, 8); play('hit', .7); }
    }
    if (p >= 1) { a.t = -1; a.cool = c.attackCool; }
    return;
  }
  if (Math.abs(dx) > 8) s.face = dx > 0 ? 1 : -1;      // 플레이어 쪽을 바라봄 (바로 아래에 있을 땐 방향 유지)
  a.near = !pdeath.on && d <= c.attackRange;
  if (!pdeath.on && d < c.prepRange) {                 // 가까워지면 공격 그림을 한 장씩 미리 구움
    for (let i = 0; i < SK_ATK_FRAMES; i++)
      if (skeletonAtkFrames.k !== skeletonK() || skeletonAtkFrames.list[i] === undefined) { skeletonAttackFrame(i, skeletonK()); break; }
  }
  if (a.near && a.cool <= 0) { a.t = 0; a.hit = false; s.walking = false; return; }
  s.walking = !!c.walk && !pdeath.on && d > c.stopDist;   // 감지 거리 제한 없음 — 어디에 있든 다가옴
  if (s.walking) {                                     // 천천히 플레이어에게 다가감
    const step = Math.min(c.speed * dt, d - c.stopDist);
    s.x += dx / d * step; s.y += dy / d * step;
    s.phase = (s.phase + step / (SK_STRIDE * c.height / 180)) % 1;
  }
  if (skeletons.length > 1) skeletonSeparate(s);
}

const skeletonOrbs = [];   // 쓰러뜨린 스켈레톤 검사가 남긴 붉은 구슬 (닿으면 HP 1칸 회복)
const SK_ORB_R = 14;
function skeletonClearSummoned(){   // 그로기: 소환된 스켈레톤 검사 + 시체 전부 제거
  for (let i = skeletons.length - 1; i >= 0; i--) {
    const s = skeletons[i]; if (!s.summoned) continue;
    if (s.tg) { skeletonSetTargeted(s, false); s.tg.dead = true; if (s.tg === lockTarget) lockTarget = null; }
    s.gone = true; addBurst(s.x, s.y, 1.2); skeletons.splice(i, 1);
  }
  skeletonCorpses.length = 0;
}
function updateSkeletonOrbs(){
  if (pdeath.on) return;
  for (let i = skeletonOrbs.length - 1; i >= 0; i--) {
    const o = skeletonOrbs[i];
    if (Math.hypot(player.x - o.x, player.y - o.y) > PLAYER_R + SK_ORB_R) continue;
    skeletonOrbs.splice(i, 1); healPlayer(1); playNecro('orb');
    floaters.push({ x: player.x, y: player.y - PLAYER_R - 8, txt: 'HP +1', life: .9, size: 15, col: '#ff6a6a' });
  }
}
function drawSkeletonOrbs(cx, cy){
  const T = performance.now() / 1000;
  for (const o of skeletonOrbs) {
    const x = o.x - cx, y = o.y - cy - 6 + Math.sin(T * 4 + o.x) * 3, R = SK_ORB_R;
    const g = ctx.createRadialGradient(x - R * .3, y - R * .3, 1, x, y, R * 2);
    g.addColorStop(0, '#ffe0e0'); g.addColorStop(.2, '#ff3b3b'); g.addColorStop(.5, '#b80f1f'); g.addColorStop(1, 'rgba(255,30,40,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R * 2, 0, 6.2832); ctx.fill();
  }
}
/* 백골의 심판: 다 솟아난 소환 스켈레톤이 count 이상 → 음악 정지 · 컷인 → 정적 → 즉사 → 웃음 (수치: config-necro.js NECROMANCER.doom) */
const necroDoom = { t: -1 };
function updateNecroDoom(dt){
  const D = NECROMANCER.doom;
  if (pdeath.on) { if (necroDoom.t >= 0) playNecro('laugh'); necroDoom.t = -1; return; }   // 심판 도중 다른 이유로 쓰러져도 웃음
  if (necroDoom.t < 0) {
    if (!inSurface() || !necroPhase2() || skeletonAlive().filter(s => s.summoned && !(s.rise > 0)).length < D.count) return;
    necroDoom.t = 0;
    necroBind.st = null; player.rootT = 0;
    necroCutinStart({ hold: D.cutinHold, title: D.name, sub: D.sub });
  }
  necroDoom.t += dt;
  if (necroDoom.t >= D.deathAt) { necroDoom.t = -1; shake = Math.max(shake, 24); hurtPlayer(playerHp.cur); if (pdeath.on) playNecro('laugh'); }   // 웃음은 플레이어가 쓰러진 뒤에만
}
function updateSkeletonWarrior(dt){
  updateNecroDoom(dt);
  if (necroDoom.t >= 0) return;   // 심판의 정적: 스켈레톤도 멈춤
  if (!inSurface()) {   // 스틱스 강을 떠남: 원래 한 마리는 쉬었다가 다시 오면 부활 · 소환된 것들은 사라짐
    for (const s of skeletons) { s.atk.t = -1; s.atk.near = false; if (s.tg) skeletonSetTargeted(s, false); }
    if (sk.tg) sk.left = true;
    if (skeletons.length > 1) skeletons.length = 1;
    skeletonOrbs.length = 0;
    return;
  }
  for (let i = skeletons.length - 1; i >= 0; i--) {
    const s = skeletons[i];
    if (s === sk && !SKELETON_WARRIOR.enabled) { s.atk.t = -1; s.atk.near = false; if (s.tg) skeletonSetTargeted(s, false); continue; }
    skeletonUpdateOne(s, dt);
    if (s.gone) { skeletonSetTargeted(s, false); skeletons.splice(i, 1); }
  }
  updateSkeletonOrbs();
}

/* 처음 화면에 보일 때 한 번만 준비 — render-Skeleton.js 를 못 쓰면 false(그리지 않음) */
function skeletonBuild(k){
  try {
    if (typeof SkeletonArt === 'undefined') throw new Error('render-Skeleton.js 가 불러와지지 않음');
    const s = k * SK_RES, cv = document.createElement('canvas');
    cv.width = Math.ceil(SK_SIZE.w * s); cv.height = Math.ceil(SK_SIZE.h * s);
    SkeletonArt.render(cv.getContext('2d'), { scale: s, background: false, style: 'painted', layerScale: Math.max(1, Math.min(3, s)) });
    return { cv, k };
  } catch (e) {
    console.warn('스켈레톤 그림 사용 불가:', e);
    return false;
  }
}

/* 걷기 그림: 필요한 장만 처음 한 번 구워 둠 */
let skeletonFrames = { k: 0, list: [] };
function skeletonWalkFrame(i, k){
  if (typeof SkeletonWalkArt === 'undefined') return null;
  if (skeletonFrames.k !== k) skeletonFrames = { k, list: [] };
  if (skeletonFrames.list[i] === undefined) {
    try {
      const s = k * SK_RES, cv = document.createElement('canvas');
      cv.width = Math.ceil(SK_SIZE.w * s); cv.height = Math.ceil(SK_SIZE.h * s);
      SkeletonWalkArt.render(cv.getContext('2d'), { scale: s, phase: i / SK_FRAMES, flip: false, background: false, style: 'painted', layerScale: Math.max(1, Math.min(3, s)) });
      skeletonFrames.list[i] = cv;
    } catch (e) { console.warn('스켈레톤 걷기 그림 사용 불가:', e); skeletonFrames.list[i] = null; }
  }
  return skeletonFrames.list[i];
}

/* 시체: 뒤로 넘어가 바닥에 납작하게 누움. 캐릭터들보다 먼저(바닥에) 그림 (main.js) */
function drawSkeletonCorpses(cx, cy){
  if (!skeletonCorpses.length) return;
  const h = SKELETON_WARRIOR.height, k = skeletonK();
  if (skeletonArt === null || (skeletonArt && skeletonArt.k !== k)) skeletonArt = skeletonBuild(k);
  const art = skeletonArt; if (!art) return;
  if (!skeletonCorpseImg || skeletonCorpseImg.src !== art.cv) {
    const cv = document.createElement('canvas'); cv.width = art.cv.width; cv.height = art.cv.height;
    const g = cv.getContext('2d'); g.drawImage(art.cv, 0, 0);
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(12,10,20,.22)'; g.fillRect(0, 0, cv.width, cv.height);
    const tint = col => { const t = document.createElement('canvas'); t.width = cv.width; t.height = cv.height;
      const q = t.getContext('2d'); q.drawImage(art.cv, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = col; q.fillRect(0, 0, t.width, t.height); return t; };
    skeletonCorpseImg = { src: art.cv, cv: art.cv, side: tint('#3a2a24'), shade: tint('#000') };
  }
  const now = performance.now();
  for (const c of skeletonCorpses) {
    const x = c.x - cx, y = c.y - cy;
    if (x < -h * 1.3 || x > vw + h * 1.3 || y < -h || y > vh + h) continue;
    const q = Math.min(1, (now - c.at) / SK_FALL_MS), e = q * q, dir = -c.face;   // 바라보던 반대쪽으로 넘어짐
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(0,0,0,' + .55 * e + ')'; ctx.beginPath(); ctx.ellipse(dir * h * .45, 0, h * .55, h * .14, 0, 0, 6.3); ctx.fill();
    // 두께감: 아래쪽 그림자 → 옆면을 겹겹이 → 윗면(원래 색 그대로)
    const put = (img, ox, oy, al) => { ctx.save(); ctx.globalAlpha = al; ctx.translate(ox, oy); ctx.scale(1, 1 - .32 * e); ctx.rotate(dir * e * Math.PI / 2);
      ctx.scale(SKELETON_WARRIOR.flip !== false && c.face === 1 ? -1 : 1, 1);
      ctx.drawImage(img, -SK_FOOT.x * k, -SK_FOOT.y * k, SK_SIZE.w * k, SK_SIZE.h * k); ctx.restore(); };
    const d = h * .075 * e;
    put(skeletonCorpseImg.shade, d * .9, d * 1.8, .4 * e);
    for (let n = 5; n >= 1; n--) put(skeletonCorpseImg.side, 0, d * n / 5, 1);
    put(skeletonCorpseImg.cv, 0, 0, 1);
    ctx.restore();
  }
}

function drawSkeletonWarrior(cx, cy, s){
  s = s || sk; if (s === sk) skeletonSpot();
  const h = SKELETON_WARRIOR.height, k = skeletonK();
  const x = s.x - cx, y = s.y - cy;
  if (x < -h || x > vw + h || y < -60 || y > vh + h + 60) return;
  if (s.tg && s.tg.dead) return;   // 쓰러졌으면 안 그림
  if (skeletonArt === null || (skeletonArt && skeletonArt.k !== k)) skeletonArt = skeletonBuild(k);
  const art = skeletonArt; if (!art) return;
  if (s.rise > 0) {   // 땅에서 솟는 중: 두 손으로 땅을 짚고 몸을 밀어 올림
    const q = 1 - s.rise / s.riseMax;
    skeletonRiseBack(s, x, y, h, q);    // ① 갈라진 땅 · 빛기둥
    skeletonDrawRise(s, x, y, h, k, art, q);
    skeletonRiseFront(s, x, y, h, q);   // ④ 충격파
    return;
  }
  if (s.tg) {   // 체력바 (머리 위)
    const tg = s.tg, bw = 90, bh = 7, by = y - h - 16;
    ctx.fillStyle = 'rgba(10,6,12,.85)'; ctx.fillRect(x - bw / 2 - 2, by - 2, bw + 4, bh + 4);
    ctx.fillStyle = '#d8453a'; ctx.fillRect(x - bw / 2, by, bw * Math.max(0, tg.hp / tg.maxHp), bh);
    ctx.strokeStyle = 'rgba(222,178,92,.9)'; ctx.lineWidth = 1.4; ctx.strokeRect(x - bw / 2 - 2, by - 2, bw + 4, bh + 4);
  }
  skeletonDrawBody(s, x, y, h, k, art);
}

const skeletonEase = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };

/* ---------- 땅에서 솟기: 두 손을 땅에 짚고 팔을 펴며 몸을 밀어 올림 ----------
   q: 0~.08 금 · .08~.24 두 손이 뚫고 나와 땅을 짚음 · .24~.40 머리가 올라옴 · .40~.46 버티며 떨림 · .46~.70 팔을 펴며 밀어 올림
      .70~.90 다리를 빼고 일어서며 손을 뗌 · .88~.96 칼을 쥔 대기 자세로 바뀜 */
const SK_PARTS = ['body', 'upperArm', 'foreArm', 'hand'];
let skeletonParts = { k: 0 };
function skeletonRisePart(part, k){   // 조각 한 장 (이미 구웠으면 그대로) — styxpreload.js 가 로딩창에서 한 장씩 미리 구움
  if (skeletonParts.k !== k) skeletonParts = { k };
  if (!skeletonParts[part]) {
    const s = k * SK_RES, cv = document.createElement('canvas');
    cv.width = Math.ceil(SK_SIZE.w * s); cv.height = Math.ceil(SK_SIZE.h * s);
    SkeletonArt.render(cv.getContext('2d'), { scale: s, background: false, style: 'painted', layerScale: Math.max(1, Math.min(3, s)), part });
    skeletonParts[part] = cv;
  }
  return skeletonParts[part];
}
function skeletonRiseSprites(k){
  for (const part of SK_PARTS) skeletonRisePart(part, k);
  return skeletonParts;
}
/* 그림 좌표(좌우 뒤집힌 930x1100). 원본 그림의 상체 기울임(-.09rad)을 반영한 대기 자세의 관절 위치. side: 몸 바깥쪽 방향 */
const SK_ARMS = [
  { side: -1, S: [384, 277], E: [313, 419], W: [175, 312], hand: -2.23 },   // 칼 든 팔
  { side:  1, S: [555, 230], E: [670, 363], W: [755, 236], hand: -1.19 },   // 빈 팔
];
const SK_BONE = { upperArm: { A: [365, 290], B: [308, 438] }, foreArm: { A: [308, 438], B: [178, 342] }, hand: { A: [752, 238] } };

function skeletonBoneDraw(cv, part, k, from, to){   // 뼈 조각을 from → to 로 놓음
  const b = SK_BONE[part], sx = b.B[0] - b.A[0], sy = b.B[1] - b.A[1];
  ctx.save(); ctx.translate(from[0], from[1]);
  ctx.rotate(Math.atan2(to[1] - from[1], to[0] - from[0]) - Math.atan2(sy, sx));
  ctx.scale(k, k); ctx.translate(-b.A[0], -b.A[1]);
  ctx.drawImage(cv, 0, 0, SK_SIZE.w, SK_SIZE.h); ctx.restore();
}
function skeletonDrawRise(s, x, y, h, k, art, q){
  const P = skeletonRiseSprites(k), T = performance.now() / 1000;
  const flip = SKELETON_WARRIOR.flip !== false && s.face === 1;
  const step = (a, b) => skeletonEase((q - a) / (b - a)), mix = (a, b, t) => a + (b - a) * t;
  // sink: 몸이 땅속에 잠긴 깊이(키 비율)
  const sink = h * (1.02 - .24 * step(.24, .40) - .32 * step(.46, .70) - .46 * step(.70, .90));
  const strain = step(.38, .46) * (1 - step(.66, .76));                 // 힘주며 떠는 구간
  const jit = Math.sin(T * 58) * (1.2 + 2 * strain) * (1 - step(.7, .9));
  const release = step(.70, .88), full = step(.88, .96);
  const local = p => [(p[0] - SK_FOOT.x) * k, (p[1] - SK_FOOT.y) * k];   // 그림 좌표 → 발밑 기준 px
  const moved = p => [p[0] + jit, p[1] + sink];                            // 몸과 함께 움직이는 점

  ctx.save();
  ctx.beginPath(); ctx.rect(x - h * 1.3, y - h * 2.2, h * 2.6, h * 2.2 + 2); ctx.clip();   // 바닥선 아래는 잘라냄
  ctx.translate(x, y); ctx.scale(flip ? -1 : 1, 1);

  if (full < 1) {
    ctx.drawImage(P.body, -SK_FOOT.x * k + jit, -SK_FOOT.y * k + sink, SK_SIZE.w * k, SK_SIZE.h * k);
    for (const arm of SK_ARMS) {
      const L1 = Math.hypot(arm.E[0] - arm.S[0], arm.E[1] - arm.S[1]) * k, L2 = Math.hypot(arm.W[0] - arm.E[0], arm.W[1] - arm.E[1]) * k;
      const S = moved(local(arm.S));
      // 손목: 땅속에서 튀어나왔다가(살짝 위로) 땅을 탁 짚음
      const plant = [local(arm.S)[0] + arm.side * h * .13, -h * .03];
      const out = step(.08, .18), slap = step(.18, .24);
      let W = [plant[0], mix(mix(h * .22, -h * .14, out), plant[1], slap)];
      // 두 마디 관절: 팔꿈치는 바깥 · 위로 굽음
      const dx = W[0] - S[0], dy = W[1] - S[1], d = Math.max(1, Math.hypot(dx, dy)), ux = dx / d, uy = dy / d;
      const c = Math.max(Math.abs(L1 - L2) + .5, Math.min(L1 + L2 - .5, d));
      const along = (L1 * L1 - L2 * L2 + c * c) / (2 * c), off = Math.sqrt(Math.max(0, L1 * L1 - along * along));
      let E = [S[0] + ux * along + arm.side * uy * off, S[1] + uy * along - arm.side * ux * off];
      if (d > L1 + L2) W = [S[0] + ux * (L1 + L2), S[1] + uy * (L1 + L2)];
      // 손 방향 · 납작하게 눌림: 땅을 짚으면 손가락이 바깥으로 펼쳐짐
      const flatAng = arm.side > 0 ? -.12 : -Math.PI + .12, upAng = -Math.PI / 2 + arm.side * .25;
      let ang = mix(upAng, flatAng, slap), squash = mix(1, .55, slap);
      if (release > 0) {   // 손을 떼고 대기 자세로
        const E1 = moved(local(arm.E)), W1 = moved(local(arm.W));
        E = [mix(E[0], E1[0], release), mix(E[1], E1[1], release)];
        W = [mix(W[0], W1[0], release), mix(W[1], W1[1], release)];
        ang = mix(ang, arm.hand, release); squash = mix(squash, 1, release);
      }
      skeletonBoneDraw(P.upperArm, 'upperArm', k, S, E);
      skeletonBoneDraw(P.foreArm, 'foreArm', k, E, W);
      const hb = SK_BONE.hand.A;
      ctx.save(); ctx.translate(W[0], W[1]); ctx.scale(1, squash); ctx.rotate(ang - SK_ARMS[1].hand); ctx.scale(k, k); ctx.translate(-hb[0], -hb[1]);
      ctx.drawImage(P.hand, 0, 0, SK_SIZE.w, SK_SIZE.h); ctx.restore();
    }
  }
  if (full > 0) {   // 다 일어서면 칼을 쥔 원래 그림으로
    ctx.globalAlpha = full;
    ctx.drawImage(art.cv, -SK_FOOT.x * k + jit, -SK_FOOT.y * k + sink, SK_SIZE.w * k, SK_SIZE.h * k);
  }
  ctx.restore();
}

function skeletonRiseBack(s, x, y, h, q){
  const T = performance.now() / 1000, g = skeletonEase(q / .18), fade = 1 - skeletonEase((q - .8) / .2);
  ctx.save();
  // 갈라진 땅: 어두운 금 + 안쪽에서 새어 나오는 초록빛
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const pass of [0, 1]) {
    ctx.strokeStyle = pass ? 'rgba(150,255,200,' + .75 * fade + ')' : 'rgba(10,4,16,' + .9 * fade + ')'; ctx.lineWidth = pass ? 1.6 : 4.5;
    ctx.beginPath();
    for (const c of s.crack) {
      const R = h * .46 * c.L * g; let px = x, py = y - 2;
      for (let n = 1; n <= 3; n++) { const f = n / 3, a = c.a + c.j[n - 1] * .7; px = x + Math.cos(a) * R * f; py = y - 2 + Math.sin(a) * R * f * .26; if (n === 1) ctx.moveTo(x, y - 2); ctx.lineTo(px, py); }
    }
    ctx.stroke();
  }
  ctx.globalCompositeOperation = 'lighter';
  // 바닥 문양(고리 두 겹) + 번지는 빛
  const R = h * .34 * (.4 + .6 * g), pulse = .75 + .25 * Math.sin(T * 12);
  ctx.strokeStyle = 'rgba(170,255,205,' + .8 * fade * pulse + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y - 2, R, R * .25, 0, 0, 6.3); ctx.stroke();
  ctx.strokeStyle = 'rgba(190,130,255,' + .65 * fade + ')'; ctx.lineWidth = 2; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -T * 40;
  ctx.beginPath(); ctx.ellipse(x, y - 2, R * .68, R * .17, 0, 0, 6.3); ctx.stroke(); ctx.setLineDash([]);
  // 빛기둥: 땅에서 위로 치솟았다가 몸이 다 올라오면 사라짐
  const beam = skeletonEase(q / .3) * (1 - skeletonEase((q - .62) / .3)), bw = h * .2;
  if (beam > .02) {
    const gr = ctx.createLinearGradient(0, y, 0, y - h * 1.15); gr.addColorStop(0, 'rgba(150,255,200,' + .5 * beam + ')'); gr.addColorStop(.6, 'rgba(160,110,255,' + .2 * beam + ')'); gr.addColorStop(1, 'rgba(160,110,255,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(x - bw, y - 2); ctx.lineTo(x - bw * .55, y - h * 1.15); ctx.lineTo(x + bw * .55, y - h * 1.15); ctx.lineTo(x + bw, y - 2); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function skeletonRiseFront(s, x, y, h, q){
  if (q > .84) {   // ④ 마지막 충격파: 땅을 따라 퍼지는 고리 + 번쩍
    const f = (q - .84) / .16, R = h * (.3 + .7 * f);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(230,255,240,' + .85 * (1 - f) + ')'; ctx.lineWidth = 5 * (1 - f) + 1.5; ctx.beginPath(); ctx.ellipse(x, y - 2, R, R * .24, 0, 0, 6.3); ctx.stroke();
    ctx.fillStyle = 'rgba(190,255,220,' + .28 * (1 - f) + ')'; ctx.beginPath(); ctx.ellipse(x, y - 2, R * .8, R * .2, 0, 0, 6.3); ctx.fill();
    ctx.restore();
  }
}

function skeletonDrawBody(s, x, y, h, k, art){
  const a = s.atk;
  if (a.t >= 0 || a.near) {                            // 공격 중 · 다음 공격 대기(준비 자세 = 0번 장)
    const i = a.t >= 0 ? Math.min(SK_ATK_FRAMES - 1, Math.floor(a.t / SK_ATK_SEC * SK_ATK_FRAMES)) : 0;
    const cv = skeletonAttackFrame(i, k);
    if (cv) {
      const an = SkeletonAttackArt.ANCHOR, size = SkeletonAttackArt.SIZE;
      ctx.save(); ctx.translate(x, y); ctx.scale(s.face, 1);
      ctx.drawImage(cv, -an.x * k, -an.y * k, size.width * k, size.height * k);
      ctx.restore(); return;
    }
  }
  const step = s.walking ? skeletonWalkFrame(Math.floor(s.phase * SK_FRAMES) % SK_FRAMES, k) : null;
  ctx.save();
  if (step) {                                          // 걷는 중 (발 그림자는 그림에 들어 있음)
    ctx.translate(x, y); ctx.scale(s.face, 1);
    ctx.drawImage(step, -SK_WALK_FOOT.x * k, -SK_WALK_FOOT.y * k, SK_SIZE.w * k, SK_SIZE.h * k);
    ctx.restore(); return;
  }
  if (SKELETON_WARRIOR.shadow) {                                                                   // 발밑 그림자
    ctx.fillStyle = 'rgba(0,0,0,.5)';
    ctx.beginPath(); ctx.ellipse(x, y - 3, h * .26, h * .05, 0, 0, 6.3); ctx.fill();
  }
  const bob = Math.sin(s.t * 1.8) * h * (SKELETON_WARRIOR.sway || 0);                              // 서 있을 땐 숨쉬기
  const flip = SKELETON_WARRIOR.flip !== false && s.face === 1;                                     // 원본은 왼쪽을 봄 — 오른쪽을 볼 땐 뒤집기 (다크레인저와 같은 규칙)
  ctx.translate(x, y - bob); ctx.scale(flip ? -1 : 1, 1);
  const w = SK_SIZE.w * k, hh = SK_SIZE.h * k;
  ctx.drawImage(art.cv, -SK_FOOT.x * k, -SK_FOOT.y * k, w, hh);
  ctx.restore();
}
