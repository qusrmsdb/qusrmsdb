/* ==============================================================
   render-necro.js — 보스 '네크로맨서' 그리기 (게임 규칙 없이 "모양"만. 규칙은 necro.js, 수치는 config-necro.js NECROMANCER)
   · 참고 그림을 캔버스 코드로 재현한 대기 동작(4초 반복): 떠오름·숨쉬기 · 지팡이/마법 팔 · 옷자락·사슬 · 눈 불꽃 · 번개 · 연기.
   · 그림은 몸 크기(m.r = 46 이 기본)에 비례해 커지고, (m.x, m.y)는 발 밑(타격 지점).
   · 부위 그림은 처음 보일 때 한 번만 만들어 두고, 매 프레임은 작은 화면(버퍼)에 합성해 게임 화면에 붙임.
     저사양 모드 = 정지 그림 1장 + 위아래 흔들림 / 많이 축소 = 초당 15번만 갱신 (평소 30번).
   ※ 쪼갠 파일(이 순서로 로드): render-necro-art.js(본체 그림) → render-necro.js(이 파일: 게임에 그리기) → render-necro-fx.js(손아귀·영혼 흡수)
   ============================================================== */
"use strict";

/* ---------- 게임에 그리기 ---------- */
const NECRO_FIT = { s: 267 / 966, x: 430, y: 1040, floor: 88 };   // 그림 → 게임 좌표: 배율, 그림의 가운데 x·바닥 y, 게임의 바닥 y
let necroView = null;

function necroBuild(){
  // 선명도: 화면 배율(dpr)에 맞춰 한 번 정함 (너무 크면 만드는 시간과 메모리가 늘어남)
  const Q = lowSpec ? .4 : Math.min(.8, Math.max(.45, NECRO_FIT.s * (window.devicePixelRatio || 1) * 1.5));
  const c = document.createElement('canvas'); c.width = Math.ceil(necroArt.W * Q); c.height = Math.ceil(necroArt.H * Q);
  return { Q, c, x: c.getContext('2d'), art: necroArt.create(Q), at: -1, low: lowSpec };
}

/* ---------- 일어서기(등장) 연출 — 상태는 necro.js necroAtk ---------- */
const necroState = () => (typeof necroAtk !== 'undefined' && necroAtk.phase && mapNow() === necromancer.map) ? necroAtk : null;
const necroStyx = () => inSurface() && necromancer.map === mapNow();   // 스틱스 강: 왕좌 · 두 눈 · 무적
const necroEase = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };

/* 자세: 1 = 서 있음, 0 = 지팡이를 땅에 짚고 주저앉음 */
const necroGroggy = () => typeof necroAtk !== 'undefined' && necroAtk.phase === 'groggy' && mapNow() === necromancer.map;
function necroPose(){
  if (necroGroggy()) {
    const k = necroEase(necroAtk.t / .35) * necroEase((NECROMANCER.groggy.time - necroAtk.t) / .6);
    return 1 - (1 - NECROMANCER.hellgate.kneel.pose) * k;
  }
  if (typeof hgKneelAmt === 'function' && necroState() && necroState().phase === 'gate' && !necroStyx()) {   // 헬 게이트: 한가운데에서 무릎 꿇음
    const a = hgKneelAmt(); if (a > 0) return 1 - (1 - NECROMANCER.hellgate.kneel.pose) * necroEase(a);
  }
  const A = necroState();
  if (!A || A.phase !== 'rise' || necroStyx()) return 1;
  return necroEase((A.t - (NECROMANCER.rise.time - 1.3)) / 1.2);
}

/* 지팡이 휘두르기 각도(rad, 양수 = 치켜듦 · 음수 = 내리침) — 장송의 일격 · 속박 시전 자세 */
function necroSwing(){
  const A = necroState(); if (!A || A.phase === 'groggy') return 0;
  if (A.phase === 'strike') return 0;   // 장송의 일격: 지팡이는 몸 그림에서 빼고 necroStrikeInfo / drawNecroStaffSwing 이 크게 휘두름
  if (A.phase === 'hex') {   // 저주: 지팡이를 높이 치켜들고 떨며 시전 → 끝나면 천천히 내림
    const c = NECROMANCER[A.kind].cast;
    return A.t < c ? .6 * necroEase(A.t / .45) + Math.sin(A.t * 30) * .02 : .6 * (1 - necroEase((A.t - c) / .35));
  }
  if (A.phase === 'legion') {   // 해골검사: 지팡이를 높이 치켜들고 떨다가 소환하면 천천히 내림
    const c = NECROMANCER.legion.cast;
    return A.t < c ? .7 * necroEase(A.t / .6) + Math.sin(A.t * 34) * .025 : .7 * (1 - necroEase((A.t - c) / .5));
  }
  if (A.phase === 'bind') {   // 치켜들었다가 사슬이 솟는 순간 땅을 찍음
    const w = NECROMANCER.bind.omen;
    return A.t < w ? .5 * necroEase(A.t / Math.max(.2, w * .6)) : -.7 * (1 - necroEase((A.t - w) / .4));
  }
  return 0;
}

/* ---------- 장송의 일격: 네크로맨서가 지팡이를 직접 휘두름 ----------
   예고(windup) 동안 지팡이를 들어 올려 부채꼴 시작 쪽으로 젖히고(커지며 빛남) → 휘두르는 동안(swing) 부채꼴을 가로질러 쓸어 넘김(궤적 · 쓸린 자리가 바닥에서 밝아짐)
   → 후딜(recover)에 천천히 원래 자세로 돌아옴. 몸도 휘두르는 쪽으로 살짝 내딛음(lunge). 지팡이 · 손 그림은 몸 그림과 같은 것을 게임 화면에서 돌려서 그림. */
const NECRO_STAFF = { grip: [215, 470], tip: [81, 38], orb: [108.5, 121.5], f: 1.45 };   // 그림 좌표: 쥔 곳 · 윗가시 끝 · 영혼 구슬 / f: 휘두를 때 지팡이 배율
const necroAng = (a, b) => { let d = (a - b) % 6.2832; if (d > 3.1416) d -= 6.2832; if (d < -3.1416) d += 6.2832; return d; };   // a − b 를 −π ~ π 로
function necroStrikeInfo(){
  const A = necroState(); if (!A || A.phase !== 'strike') return null;
  const S = NECROMANCER.strike, t = A.t, a0 = A.aim - S.arc / 2, a1 = A.aim + S.arc / 2, G = NECRO_STAFF;
  const rest = Math.atan2(G.tip[1] - G.grip[1], G.tip[0] - G.grip[0]);            // 서 있을 때 지팡이 윗쪽 방향
  // 손은 제자리 근처에 두고 지팡이만 손목을 축으로: 조준 반대쪽으로 치켜들기 → 머리 위를 지나 조준 방향으로 내려치기 → 거두기
  const side = Math.cos(A.aim) >= 0 ? 1 : -1;
  const cock = rest + necroAng(-1.5708 - side * .9, rest);
  let d = necroAng(A.aim, cock); if (d * side < 0) d += side * 6.2832;
  const over = cock + d;
  let th, f, lunge, lift, trail = 0;
  if (t < S.windup) {
    const e = necroEase(t / (S.windup * .8));
    th = rest + (cock - rest) * e - side * .12 * necroEase((t / S.windup - .7) / .3);   // 치기 직전 살짝 더 젖힘
    f = 1 + .2 * e; lunge = -.5 * e; lift = e;
  } else if (t < S.windup + S.swing) {
    const u = Math.min(1, (t - S.windup) / (S.swing * .6)), e = u * u * (3 - 2 * u), c0 = cock - side * .12;
    th = c0 + (over - c0) * e; f = 1.2; lunge = -.5 + 1.8 * e; lift = 1 - 1.6 * e; trail = 1;
  } else {
    const r = Math.min(1, (t - S.windup - S.swing) / S.recover), e = necroEase((r - .25) / .75);   // 잠깐 멈췄다가 거둠
    th = over + necroAng(rest, over) * e; f = 1.2 - .2 * e; lunge = 1.3 * (1 - e); lift = -.6 * (1 - e); trail = Math.max(0, 1 - r * 4);
  }
  return { th, f, lunge, lift, trail, side, cock, t, aim: A.aim };
}
/* 지팡이 + 손 + 궤적 (본체 다음에 그림). 좌표계는 몸 그림 좌표(몸 한가운데 원점 · 발 y = 82) — 호출하는 쪽에서 translate · scale 해 둠 */
function drawNecroStaffSwing(v, I, k){
  const s = NECRO_FIT.s, P = necroArt.PAD, Q = v.art.scale, G = NECRO_STAFF, S = NECROMANCER.strike;
  const T = performance.now() / 1000, per = v.art.period, p = (((T % per) + per) % per) / per * 6.2832;
  const rest = Math.atan2(G.tip[1] - G.grip[1], G.tip[0] - G.grip[0]);
  const gx = (G.grip[0] - NECRO_FIT.x) * s, gy = NECRO_FIT.floor + (G.grip[1] - NECRO_FIT.y) * s + (Math.sin(p) * 9 + Math.sin(p - .5) * 3) * s;   // 서 있을 때 쥔 곳(위아래 둥둥 포함)
  const tipLen = Math.hypot(G.tip[0] - G.grip[0], G.tip[1] - G.grip[1]) * s * I.f;
  const push = Math.max(0, I.lunge);
  const px = gx + Math.cos(I.aim) * 14 * push, py = gy + Math.sin(I.aim) * 9 * push - 16 * I.lift;
  const rot = I.th - rest;
  // 궤적: 지팡이 끝이 지나간 자리에만 (손 중심)
  if (I.trail > 0 && !lowSpec) {
    const len = Math.min(1.7, Math.abs(I.th - I.cock));
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (let i = 0; i < 12; i++) {
      const b0 = I.th - I.side * len * i / 12, b1 = I.th - I.side * len * (i + 1) / 12;
      ctx.strokeStyle = 'rgba(200,140,255,' + .6 * (1 - i / 12) * I.trail + ')'; ctx.lineWidth = 24 - i * 1.7;
      ctx.beginPath(); ctx.arc(px, py, tipLen * .85, b0, b1, I.side > 0); ctx.stroke();
    }
    ctx.restore();
  }
  // 지팡이 + 손 (같은 그림을 돌려서)
  ctx.save(); ctx.translate(px, py); ctx.rotate(rot); ctx.scale(s * I.f, s * I.f); ctx.translate(-G.grip[0], -G.grip[1]);
  for (const c of [v.art.staff, v.art.hand]) if (c) ctx.drawImage(c, c.ox / Q - P, c.oy / Q - P, c.width / Q, c.height / Q);
  ctx.restore();
  // 영혼 구슬이 점점 밝아짐 (예고 → 휘두름)
  if (!lowSpec) {
    const ox = (G.orb[0] - G.grip[0]) * s * I.f, oy = (G.orb[1] - G.grip[1]) * s * I.f, cs = Math.cos(rot), sn = Math.sin(rot);
    const x = px + ox * cs - oy * sn, y = py + ox * sn + oy * cs, a = Math.min(1, I.t / S.windup) * (I.t < S.windup + S.swing ? 1 : Math.max(0, 1 - (I.t - S.windup - S.swing) / S.recover)), R = 44 * I.f * (.8 + .2 * Math.sin(T * 30));
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const gr = ctx.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, 'rgba(235,255,245,' + .9 * a + ')'); gr.addColorStop(.35, 'rgba(110,255,170,' + .5 * a + ')'); gr.addColorStop(1, 'rgba(110,255,170,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, R, 0, 6.3); ctx.fill(); ctx.restore();
  }
}

/* 지팡이를 땅에 짚은 자리의 균열·먼지 (그림 중심 좌표계) */
function necroPlantFx(A){
  const s = NECRO_FIT.s, x = (209 - NECRO_FIT.x) * s, y = NECRO_FIT.floor - 5 * s, t = A.t;
  if (t < 0) return;
  const g = Math.min(1, t / .5);
  ctx.save(); ctx.translate(x, y);
  ctx.strokeStyle = 'rgba(110,255,170,' + .9 * necroPose.fade + ')'; ctx.lineWidth = 2; ctx.beginPath();
  for (let i = 0; i < 7; i++) { const a = i * .9, L = (22 + i % 3 * 10) * g; ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * L * .6, Math.sin(a) * L * .2 + 3); ctx.lineTo(Math.cos(a + .2) * L, Math.sin(a + .2) * L * .32); }
  ctx.stroke();
  if (t < .7) { ctx.strokeStyle = 'rgba(200,210,190,' + (1 - t / .7) + ')'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(0, 0, 20 + t * 90, 5 + t * 20, 0, 0, 6.3); ctx.stroke(); }
  ctx.restore();
}

/* ---------- 왕좌의 마법진 (바닥) ----------
   작은 마법진 5개를 왕좌 둘레에 두고, 그 중심을 꼭짓점으로 하는 큰 마법진(원 + 오각형 + 별)을 그린다.
   좌표는 왕좌와 같은 단위. 꼭짓점 하나는 앞(아래)을 향하게 해서 높은 등받이에 가려지지 않게 함.
   rx · ry : 큰 마법진의 가로 · 세로 반지름 (세로를 눌러 바닥처럼 보임)   cy : 중심 높이   small : 작은 마법진 반지름 */
const THRONE_CIRCLES = { rx: 900, ry: 560, cy: 82, small: 115, lineSec: 1.2 };   // cy 82 = 네크로맨서 발 밑(= 맵 중앙)이 큰 마법진의 중심 · lineSec: 선에 빛이 차오르는 시간(초)
let throneAllAt = 0;   // 작은 마법진 5개가 전부 채워진 시각(0 = 아직) — 큰 마법진의 선이 빛남
function updateThroneCircles(){
  const now = performance.now();
  throneCircleSpots().forEach((s, i) => {
    if (!skeletonCorpses.some(c => now - c.at >= SK_FALL_MS && corpseOnCircle(c, s))) { throneLitAt[i] = 0; return; }   // 다 넘어간 뒤에 켜짐
    if (!throneLitAt[i]) throneLitAt[i] = now;
  });
  if (!throneLitAt.every(Boolean)) throneAllAt = 0;
  else if (!throneAllAt) { throneAllAt = now; playNecro('circle_light'); shake = Math.max(shake, 14); }
}
function drawThroneCircles(cx, cy){
  const m = necromancer;
  if (!necroStyx() || m.dead || !monsters.includes(m)) { throneLitAt.fill(0); throneAllAt = 0; return; }
  updateThroneCircles();
  const C = THRONE_CIRCLES, k = m.r / 46, T = performance.now() / 1000, pulse = .6 + .4 * Math.sin(T * 2.4);
  const squash = C.ry / C.rx, R = C.rx;
  const pts = [0, 1, 2, 3, 4].map(i => { const a = Math.PI / 2 + i * Math.PI * 2 / 5; return [Math.cos(a) * R, Math.sin(a) * R]; });
  const ring = (x, y, r, col, w, dash, off) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.setLineDash(dash || []); ctx.lineDashOffset = off || 0; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.stroke(); };
  const path = (order) => { ctx.beginPath(); order.forEach(i => ctx.lineTo(pts[i][0], pts[i][1])); ctx.closePath(); ctx.stroke(); };
  const star = (x, y, r, rot) => { ctx.beginPath(); for (let i = 0; i < 5; i++) { const a = rot + i * Math.PI * 4 / 5; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.closePath(); ctx.stroke(); };
  ctx.save();
  ctx.translate(m.x - cx, m.y - cy - m.r * NECRO_FOOT); ctx.scale(k, k);
  ctx.translate(0, C.cy); ctx.scale(1, squash);   // 이 안에서는 원으로 그리면 바닥에 누운 타원이 됨
  // 큰 마법진
  ring(0, 0, R, 'rgba(180,120,255,' + (.55 + .3 * pulse) + ')', 6);
  ring(0, 0, R - 16, 'rgba(120,255,190,.55)', 3, [18, 12], -T * 30);
  ctx.setLineDash([]); ctx.strokeStyle = 'rgba(190,140,255,' + (.6 + .3 * pulse) + ')'; ctx.lineWidth = 4; path([0, 1, 2, 3, 4]);
  ctx.strokeStyle = 'rgba(255,90,120,' + (.35 + .25 * pulse) + ')'; ctx.lineWidth = 3; path([0, 2, 4, 1, 3]);
  if (throneAllAt) drawThroneLines(pts, R, (performance.now() - throneAllAt) / 1000);
  // 작은 마법진 5개
  pts.forEach(([x, y], i) => {
    const r = C.small;
    ctx.setLineDash([]); ctx.fillStyle = 'rgba(20,6,34,.8)'; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();   // 안쪽을 덮어 큰 선과 구분
    ring(x, y, r, 'rgba(200,160,255,' + (.7 + .3 * pulse) + ')', 5);
    ring(x, y, r * .76, 'rgba(120,255,190,.8)', 3, [8, 9], (i % 2 ? 1 : -1) * T * 22);
    ctx.setLineDash([]); ctx.strokeStyle = 'rgba(255,110,130,' + (.6 + .35 * pulse) + ')'; ctx.lineWidth = 2.5;
    star(x, y, r * .6, T * (i % 2 ? .5 : -.5) + i);
    ctx.fillStyle = 'rgba(180,255,220,' + pulse + ')'; ctx.beginPath(); ctx.arc(x, y, r * .11, 0, 6.2832); ctx.fill();
  });
  ctx.restore();
}

/* 큰 마법진의 모든 선(원 · 오각형 · 별)에 금빛이 차오른 뒤 계속 빛남. 납작하게 눕힌 좌표계 안에서 부름 */
function drawThroneLines(pts, R, age){
  const C = THRONE_CIRCLES, q = Math.min(1, age / C.lineSec), flash = Math.max(0, 1 - Math.abs(age - C.lineSec) / .45), breathe = .85 + .15 * Math.sin(age * 4);
  const lines = () => {
    ctx.beginPath(); ctx.arc(0, 0, R, Math.PI / 2, Math.PI / 2 + q * 6.2832);
    ctx.moveTo(R - 16, 0); ctx.arc(0, 0, R - 16, 0, q * 6.2832);
    for (const order of [[0, 1, 2, 3, 4, 0], [0, 2, 4, 1, 3, 0]]) for (let i = 0; i < 5; i++) {
      const a = pts[order[i]], b = pts[order[i + 1]];
      ctx.moveTo(a[0], a[1]); ctx.lineTo(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q);
    }
  };
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.setLineDash([]); ctx.lineCap = 'round';
  lines();
  for (const [w, col] of [[44, 'rgba(255,170,30,' + (.12 + .12 * flash) * breathe + ')'], [22, 'rgba(255,200,60,' + (.25 + .2 * flash) * breathe + ')'], [9, 'rgba(255,230,120,' + .85 * breathe + ')'], [3, 'rgba(255,255,235,.95)']]) {
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke();
  }
  if (age > C.lineSec && !(typeof lowSpec !== 'undefined' && lowSpec)) {   // 선을 따라 흐르는 빛 알갱이
    ctx.setLineDash([4, 90]); ctx.lineDashOffset = -age * 260; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 12; ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.restore();
}

/* ---------- 시체가 놓인 작은 마법진: 노란 빛 ----------
   2페이즈에서 스켈레톤 검사 시체(skeletonwarrior.js skeletonCorpses)가 작은 마법진에 걸치면 그 마법진에서 노란 빛이 솟는다.
   시체는 발 자리에서 뒤로 넘어가 누우므로 발 · 허리 · 머리 중 하나라도 원 안이면 '놓였다'고 본다. */
const throneLitAt = [0, 0, 0, 0, 0];   // 마법진마다 켜진 시각(0 = 꺼짐) — 켜지는 순간 연출용
function throneCircleSpots(){          // 작은 마법진 5개의 월드 좌표 · 반지름
  const m = necromancer, C = THRONE_CIRCLES, k = m.r / 46, squash = C.ry / C.rx;
  return [0, 1, 2, 3, 4].map(i => {
    const a = Math.PI / 2 + i * Math.PI * 2 / 5;
    return { x: m.x + Math.cos(a) * C.rx * k, y: m.y - m.r * NECRO_FOOT + (C.cy + Math.sin(a) * C.ry) * k, rx: C.small * k, ry: C.small * squash * k };
  });
}
function corpseOnCircle(c, s){
  const len = SKELETON_WARRIOR.height;
  return [0, .45, .8].some(u => Math.hypot((c.x - c.face * len * u - s.x) / s.rx, (c.y - s.y) / s.ry) <= 1);
}
function drawThroneCircleLights(cx, cy){
  const m = necromancer;
  if (!necroStyx() || m.dead || !monsters.includes(m)) { throneLitAt.fill(0); return; }
  const now = performance.now(), T = now / 1000, low = typeof lowSpec !== 'undefined' && lowSpec;
  throneCircleSpots().forEach((s, i) => {
    if (!throneLitAt[i]) return;   // 켜짐 판정은 updateThroneCircles
    const age = (now - throneLitAt[i]) / 1000, on = Math.min(1, age / .5), pulse = .8 + .2 * Math.sin(T * 4 + i);
    const x = s.x - cx, y = s.y - cy, h = 210 * on, squash = s.ry / s.rx;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    // 바닥: 노란 원광 + 테두리
    ctx.save(); ctx.translate(x, y); ctx.scale(1, squash);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, s.rx * 1.35);
    g.addColorStop(0, 'rgba(255,230,90,' + .16 * on * pulse + ')'); g.addColorStop(.7, 'rgba(255,190,30,' + .12 * on * pulse + ')'); g.addColorStop(1, 'rgba(255,170,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, s.rx * 1.35, 0, 6.2832); ctx.fill();
    ctx.strokeStyle = 'rgba(255,225,80,' + .95 * on + ')'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, s.rx, 0, 6.2832); ctx.stroke();
    if (age < .8) { ctx.strokeStyle = 'rgba(255,245,170,' + (1 - age / .8) + ')'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(0, 0, s.rx * (1 + age * 2), 0, 6.2832); ctx.stroke(); }   // 켜지는 순간의 충격파
    ctx.restore();
    // 솟는 빛기둥
    const p = ctx.createLinearGradient(0, y, 0, y - h);
    p.addColorStop(0, 'rgba(255,220,70,' + .18 * pulse + ')'); p.addColorStop(1, 'rgba(255,200,40,0)');
    ctx.fillStyle = p; ctx.beginPath(); ctx.moveTo(x - s.rx * .85, y); ctx.lineTo(x - s.rx * .55, y - h); ctx.lineTo(x + s.rx * .55, y - h); ctx.lineTo(x + s.rx * .85, y); ctx.ellipse(x, y, s.rx * .85, s.ry * .85, 0, 0, Math.PI); ctx.fill();
    // 떠오르는 금빛 알갱이
    ctx.fillStyle = '#ffe680';
    for (let j = 0, n = low ? 5 : 16; j < n; j++) {
      const q = (T * (.45 + (j % 4) * .12) + j * .618) % 1, a = j * 2.4;
      ctx.globalAlpha = on * Math.sin(Math.PI * q);
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * s.rx * .75, y + Math.sin(a) * s.ry * .75 - q * h, 2 + (j % 3), 0, 6.2832); ctx.fill();
    }
    ctx.restore();
  });
}

function drawNecromancer(m, cx, cy){
  const sx = m.x - cx, sy = m.y - cy, T = performance.now() / 1000, k = m.r / 46;
  let trem = 0;   // 헬 게이트 무릎 꿇는 동안 몸이 덜덜 떨림 (이름표 · 체력바는 그대로)
  if (typeof hellGate !== 'undefined' && hellGate.st === 'kneel' && mapNow() === m.map) { const K = NECROMANCER.hellgate.kneel, a = hgKneelAmt(); trem = Math.sin(T * 95) * K.tremble * (.35 + .65 * a) * k + Math.sin(T * 61) * K.tremble * .4 * k; }
  const pulse = .6 + .4 * Math.sin(T * 2.4);
  const bob = Math.sin(T / 4 * Math.PI * 2) * 9 * NECRO_FIT.s;   // 그림 속 떠오름과 같은 박자 (이름표용)

  if (!necroView || necroView.low !== lowSpec) necroView = necroBuild();
  const v = necroView;
  // 버퍼 갱신
  const step = lowSpec ? 0 : Math.floor(T * (zoom >= .7 ? 30 : 15));
  const swing = necroSwing(), A = necroState(), pose = necroPose(), styx = necroStyx() && !necroGroggy(), SI = styx ? null : necroStrikeInfo();   // SI: 장송의 일격 중이면 지팡이를 따로 휘두름
  const key = step + ':' + swing.toFixed(3) + ':' + pose.toFixed(3) + ':' + styx + ':' + (SI ? 1 : 0) + ':' + necroAtk.opened;
  if (key !== v.at) {
    v.at = key;
    v.x.clearRect(0, 0, v.c.width, v.c.height);
    v.art.draw(v.x, necroArt.PAD * v.Q, necroArt.PAD * v.Q, lowSpec ? 0 : T, swing, pose, SI ? 0 : true, styx);
  }

  ctx.save();
  let lx = 0, ly = 0;   // 장송의 일격: 휘두르는 쪽으로 내딛음(젖힐 땐 살짝 뒤로)
  if (SI) { const L = SI.lunge * 24 * k; lx = Math.cos(SI.aim) * L; ly = Math.sin(SI.aim) * L * .6 - SI.lift * 10 * k; }
  ctx.translate(sx + trem, sy - m.r * NECRO_FOOT); ctx.scale(k, k);   // 몸통 한가운데로 올려 그림
  // ── 바닥 그림자 + 큰 오라 ──
  ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.ellipse(0, 82, 96, 15, 0, 0, 6.3); ctx.fill();
  if (!lowSpec) {
    const ag = ctx.createRadialGradient(0, -40 + bob, 20, 0, -40 + bob, 190);
    ag.addColorStop(0, 'rgba(170,255,205,' + (.3 * pulse) + ')'); ag.addColorStop(.5, 'rgba(160,100,235,' + (.16 * pulse) + ')'); ag.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = ag; ctx.beginPath(); ctx.arc(0, -40 + bob, 190, 0, 6.3); ctx.fill();
  }
  if (necroStyx()) necroThrone();
  if (A && A.phase === 'rise' && !styx) { necroPose.fade = 1 - pose; necroPlantFx(A); }
  // ── 본체 ──
  if (A && A.phase === 'rise') ctx.globalAlpha = necroEase(A.t / .5);
  const s = NECRO_FIT.s, P = necroArt.PAD;
  const bx = -(NECRO_FIT.x + P) * s, by = NECRO_FIT.floor - (NECRO_FIT.y + P) * s + (lowSpec && !styx ? bob : 0), bw = necroArt.W * s, bh = necroArt.H * s;
  const baseA = ctx.globalAlpha;
  ctx.restore(); ctx.save();   // 잔상: 지나온 자리에 옅은 보라빛 분신 (몸 뒤에 그림)
  for (const e of m.trail) {
    const f = 1 - e.age / NECROMANCER.move.trail;
    ctx.save(); ctx.translate(e.x - cx, e.y - cy - m.r * NECRO_FOOT); ctx.scale(k, k);
    ctx.globalAlpha = .38 * f * f * baseA; ctx.translate(0, 82); ctx.rotate(e.tilt); ctx.translate(0, -82);
    ctx.drawImage(v.c, bx, by, bw, bh);
    ctx.restore();
  }
  ctx.restore(); ctx.save(); ctx.translate(sx + trem + lx, sy - m.r * NECRO_FOOT + ly); ctx.scale(k, k); ctx.globalAlpha = baseA;
  ctx.translate(0, 82); ctx.rotate(m.tilt); ctx.translate(0, -82);   // 몸: 발 밑을 축으로 이동 방향으로 기욺
  ctx.drawImage(v.c, bx, by, bw, bh);
  if (necroEyePx) m.eyeW = necroEyePx.map(p => {   // 눈의 월드 좌표 (기울기 반영)
    const lx = bx + p.x * bw / v.c.width, ly = by + p.y * bh / v.c.height - 82, cs = Math.cos(m.tilt), sn = Math.sin(m.tilt);
    return [m.x + (lx * cs - ly * sn) * k, m.y - m.r * NECRO_FOOT + (lx * sn + ly * cs + 82) * k];
  });
  ctx.translate(0, 82); ctx.rotate(-m.tilt); ctx.translate(0, -82);   // 기울기 되돌림 (뒤의 빛 연출은 똑바로)
  ctx.restore();
  if (SI) { ctx.save(); ctx.translate(sx + trem + lx, sy - m.r * NECRO_FOOT + ly); ctx.scale(k, k); drawNecroStaffSwing(v, SI, k); ctx.restore(); }   // 지팡이 휘두르기 (본체 위)

  // ── 이름표 + 체력바 (항상 표시, 월드 단위가 아니라 화면 크기 그대로) ──
  const top = m.r * ART_TOP.necromancer + 6;
  ctx.save(); ctx.translate(sx, sy + bob * k);
  // 보스가 화면 위쪽에 있어도 이름표가 상단 보스 체력바(render-bosshud.js)에 가려지지 않게 그 아래에 고정
  const minName = (bossHudLayout().bottom + 22) / zoom;
  const w = Math.max(150, m.r * 3.2), h = 8, yy = Math.max(-top - 24, minName + 7 - (sy + bob * k));
  ctx.fillStyle = 'rgba(10,6,12,.85)'; ctx.fillRect(-w / 2 - 2, yy - 2, w + 4, h + 4);
  const gr = ctx.createLinearGradient(0, yy, 0, yy + h); gr.addColorStop(0, '#ff6a58'); gr.addColorStop(1, '#a01a24');   // 비연 체력바와 같은 빨강
  ctx.fillStyle = gr; ctx.fillRect(-w / 2, yy, w * Math.max(0, m.hp / m.maxHp), h);
  ctx.strokeStyle = 'rgba(222,178,92,.9)'; ctx.lineWidth = 1.6; ctx.strokeRect(-w / 2 - 2, yy - 2, w + 4, h + 4);
  ctx.font = '700 13px Hahmlet, serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(10,6,16,.9)'; ctx.strokeText(m.t.name, 0, yy - 7);
  ctx.fillStyle = '#c9ffd9'; ctx.fillText(m.t.name, 0, yy - 7);
  ctx.font = '600 10px Hahmlet, serif'; ctx.lineWidth = 3; ctx.strokeText(fmt(Math.max(0, m.hp)) + ' / ' + fmt(m.maxHp), 0, yy + h + 23); ctx.fillStyle = '#e8e0ff'; ctx.fillText(fmt(Math.max(0, m.hp)) + ' / ' + fmt(m.maxHp), 0, yy + h + 23);
  ctx.restore();
}



/* ---------- 작은 마법진 5개 완성 → 하늘에서 네크로맨서에게 내리꽂는 빛 (연출만 · 피해 없음) ---------- */
let holySoundFor = 0;
function holyBeamSound(){
  if (!AC || AC.state !== 'running' || sfxVol <= 0) return;
  const t = AC.currentTime, out = AC.createGain(); out.gain.value = sfxVol; out.connect(AC.destination);
  const tone = (type, f0, f1, at, dur, vol) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = type;
    o.frequency.setValueAtTime(f0, t + at); o.frequency.exponentialRampToValueAtTime(f1, t + at + dur);
    g.gain.setValueAtTime(.0001, t + at); g.gain.exponentialRampToValueAtTime(vol, t + at + .03); g.gain.exponentialRampToValueAtTime(.0001, t + at + dur);
    o.connect(g); g.connect(out); o.start(t + at); o.stop(t + at + dur + .05); };
  tone('sine', 160, 32, 0, 1.4, .8);                                   // 쿵
  tone('sawtooth', 2400, 180, 0, .35, .25);                            // 벼락
  [523, 659, 784, 1047, 1568].forEach((f, i) => tone('triangle', f, f * 1.01, .06 * i, 2.2, .13));   // 성스러운 화음
}
function drawNecroHolyBeam(cx, cy){
  drawNecroGroggyStars(cx, cy);
  if (!necroStruckAt || !necroStyx()) return;
  const age = (performance.now() - necroStruckAt) / 1000 - THRONE_CIRCLES.lineSec;
  if (age < 0 || age > 2.2) return;
  if (holySoundFor !== necroStruckAt) { holySoundFor = necroStruckAt; holyBeamSound(); shake = Math.max(shake, 28); }
  const m = necromancer, x = m.x - cx, y = m.y - cy + 20;
  const top = Math.min(y - 300, Math.max(y - 470, 120));   // 작은 마법진 높이
  const a = Math.min(1, age / .12) * Math.min(1, (2.2 - age) / .8);
  const rt = 70, rb = 120, sq = .32, grow = necroEase(age / .25), ey = top + (y - top) * grow, er = rt + (rb - rt) * grow;
  const ring = (py, r, alpha, lw, from = 0, to = 6.2832) => { ctx.strokeStyle = 'rgba(255,236,160,' + alpha + ')'; ctx.lineWidth = lw; ctx.beginPath(); ctx.ellipse(x, py, r, r * sq, 0, from, to); ctx.stroke(); };
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
  // 원뿔형 빛: 겹겹이 (가장자리는 옅고 가운데는 밝게 → 입체감)
  for (const [k, al] of [[1, .10], [.72, .12], [.46, .16], [.2, .24]]) {
    const g = ctx.createLinearGradient(0, top, 0, y);
    g.addColorStop(0, 'rgba(255,250,215,' + al * 1.6 + ')'); g.addColorStop(1, 'rgba(255,205,70,' + al + ')');
    ctx.fillStyle = g; ctx.beginPath();
    ctx.ellipse(x, top, rt * k, rt * k * sq, 0, Math.PI, 0, true);   // 위쪽 앞 가장자리
    ctx.ellipse(x, ey, er * k, er * k * sq, 0, 0, Math.PI);          // 아래쪽 앞 가장자리
    ctx.closePath(); ctx.fill();
  }
  // 빛줄기를 타고 내려오는 고리 (뒤쪽은 흐리게, 앞쪽은 진하게)
  for (let i = 0; i < 3; i++) {
    const q = (age * .9 + i / 3) % 1, py = top + (ey - top) * q, r = rt + (er - rt) * q;
    ring(py, r, .15, 1.5, Math.PI, 6.2832); ring(py, r, .55 * (1 - q * .5), 2.5, 0, Math.PI);
  }
  // 위의 작은 마법진: 이중 고리 + 회전하는 육각별
  ring(top, rt * 1.3, .85, 3); ring(top, rt, .7, 1.5);
  ctx.beginPath();
  for (let t = 0; t < 2; t++) for (let i = 0; i <= 3; i++) {
    const an = age * 1.6 + t * Math.PI / 3 + i * Math.PI * 2 / 3, px = x + Math.cos(an) * rt * 1.25, py = top + Math.sin(an) * rt * 1.25 * sq;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.strokeStyle = 'rgba(255,240,170,.8)'; ctx.lineWidth = 2; ctx.stroke();
  // 바닥에 닿은 빛
  ctx.translate(x, y); ctx.scale(1, sq);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rb * 1.7); g.addColorStop(0, 'rgba(255,255,230,.6)'); g.addColorStop(.5, 'rgba(255,215,80,.25)'); g.addColorStop(1, 'rgba(255,180,30,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rb * 1.7, 0, 6.2832); ctx.fill();
  ctx.restore();
}
function drawNecroGroggyStars(cx, cy){
  if (!necroGroggy()) return;
  const m = necromancer, x = m.x - cx, y = m.y - cy - m.r * 3.6, T = performance.now() / 1000;
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '700 22px serif'; ctx.fillStyle = '#ffe27a';
  for (let i = 0; i < 4; i++) { const an = T * 4 + i * Math.PI / 2; ctx.fillText('★', x + Math.cos(an) * 46, y + Math.sin(an) * 14); }
  // 그로기 남은 시간 (노란 게이지)
  const left = Math.max(0, 1 - necroAtk.t / NECROMANCER.groggy.time), w = 120, h = 10, gy = m.y - cy - m.r * 4.3;
  ctx.fillStyle = 'rgba(10,6,16,.85)'; ctx.fillRect(x - w / 2 - 2, gy - 2, w + 4, h + 4);
  ctx.fillStyle = '#ffd92e'; ctx.fillRect(x - w / 2, gy, w * left, h);
  ctx.restore();
}
