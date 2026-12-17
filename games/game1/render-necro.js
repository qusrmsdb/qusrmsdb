/* ==============================================================
   render-necro.js — 보스 '네크로맨서' 그리기 (게임 규칙 없이 "모양"만. 규칙은 necro.js, 수치는 config.js NECROMANCER)
   · 참고 그림을 캔버스 코드로 재현한 대기 동작(4초 반복): 떠오름·숨쉬기 · 낫/마법 팔 · 옷자락·사슬 · 붉은 소용돌이와 심장 · 눈 불꽃 · 번개 · 연기.
   · 그림은 몸 크기(m.r = 46 이 기본)에 비례해 커지고, (m.x, m.y)는 발 밑(타격 지점).
   · 부위 그림은 처음 보일 때 한 번만 만들어 두고, 매 프레임은 작은 화면(버퍼)에 합성해 게임 화면에 붙임.
     저사양 모드 = 정지 그림 1장 + 위아래 흔들림 / 많이 축소 = 초당 15번만 갱신 (평소 30번).
   ※ 쪼갠 파일(이 순서로 로드): render-necro-art.js(본체 그림) → render-necro.js(이 파일: 게임에 그리기·수확) → render-necro-fx.js(손아귀·영혼 흡수) → render-necro-ult.js(영혼 대폭발)
   ============================================================== */
"use strict";

/* ---------- 게임에 그리기 ---------- */
/* 영혼 대폭발 중 팔을 든 정도 (0~1): 이동하며 들어 올림 → 모으는 동안 유지 → 폭발 뒤 내림 */
function necroRaise(){
  const A = necroState(); if (!A) return 0;
  if (A.phase === 'ultMove') return necroEase(A.t / 1.2);
  if (A.phase === 'ultCharge') return 1;
  if (A.phase === 'ultBoom') return 1 - necroEase((A.t - 1) / .6);
  return 0;
}
const NECRO_FIT = { s: 267 / 966, x: 430, y: 1040, floor: 88 };   // 그림 → 게임 좌표: 배율, 그림의 가운데 x·바닥 y, 게임의 바닥 y
let necroView = null;

function necroBuild(){
  // 선명도: 화면 배율(dpr)에 맞춰 한 번 정함 (너무 크면 만드는 시간과 메모리가 늘어남)
  const Q = lowSpec ? .4 : Math.min(.8, Math.max(.45, NECRO_FIT.s * (window.devicePixelRatio || 1) * 1.5));
  const c = document.createElement('canvas'); c.width = Math.ceil(necroArt.W * Q); c.height = Math.ceil(necroArt.H * Q);
  return { Q, c, x: c.getContext('2d'), art: necroArt.create(Q), at: -1, low: lowSpec };
}

/* 무적 이펙트: 발 밑에만. 노란색 ↔ 빨간색이 번갈아 바뀌는 바닥 고리 (몸을 가리지 않게 본체보다 먼저 그림) */
const NECRO_INV = { colors: ['255,215,40', '255,40,30'], period: .35 };   // period = 한 색이 유지되는 시간(초)
function necroInvFx(T){
  const i = Math.floor(T / NECRO_INV.period) % 2, col = NECRO_INV.colors[i], other = NECRO_INV.colors[1 - i];
  const p = 1 + .03 * Math.sin(T * 9);
  ctx.save();
  ctx.fillStyle = 'rgba(' + col + ',.32)';
  ctx.beginPath(); ctx.ellipse(0, 82, 112 * p, 24 * p, 0, 0, 6.3); ctx.fill();
  ctx.strokeStyle = 'rgba(' + col + ',.95)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(0, 82, 112 * p, 24 * p, 0, 0, 6.3); ctx.stroke();
  ctx.strokeStyle = 'rgba(' + other + ',.95)'; ctx.lineWidth = 3; ctx.setLineDash([22, 26]); ctx.lineDashOffset = -T * 90;
  ctx.beginPath(); ctx.ellipse(0, 82, 128 * p, 30 * p, 0, 0, 6.3); ctx.stroke();
  ctx.restore();
}

/* ---------- 일어서기(등장) · 수확 연출 — 상태는 necro.js necroAtk ---------- */
const necroState = () => (typeof necroAtk !== 'undefined' && necroAtk.phase && mapNow() === necromancer.map) ? necroAtk : null;
const necroEase = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };

/* 자세: 1 = 서 있음, 0 = 낫을 땅에 짚고 주저앉음 */
function necroPose(){
  const A = necroState();
  if (A && A.phase === 'groggy') return necroEase((A.t - (NECROMANCER.ult.groggy.time - 1.2)) / 1.2);   // 무릎 꿇고 있다가 끝나기 1.2초 전부터 일어섬
  if (!A || A.phase !== 'rise') return 1;
  return necroEase((A.t - (NECROMANCER.rise.time - 1.3)) / 1.2);
}

/* 빈 손의 각도: 낫을 던지듯 치켜들었다가 내리침 */
function necroSwing(){
  const A = necroState(); if (!A) return 0;
  if (A.phase === 'grip') { const w = NECROMANCER.grip.windup; return A.t < w ? .5 * necroEase(A.t / .4) : -.8 * (1 - necroEase((A.t - w - .1) / .35)); }   // 손아귀: 치켜들었다가 내려찍음
  if (A.phase === 'cast') { const c = NECROMANCER.soul.cast; return A.t < c ? .5 * necroEase(A.t / .4) : .5 * (1 - necroEase((A.t - c) / .3)); }          // 영혼 흡수: 치켜든 채 유지
  if (A.phase === 'wind') return .5 * necroEase(A.t / .4);
  if (A.phase === 'strike') return A.t < .12 ? .5 - 1.3 * A.t / .12 : -.8 * (1 - necroEase((A.t - .3) / .35));
  return 0;
}

/* 부채꼴 예고 */
function drawNecroReapFloor(cx, cy){
  const A = necroState(); if (!A || A.phase !== 'wind') return;
  const R = NECROMANCER.reap, half = R.angle * Math.PI / 360, k = Math.min(1, A.t / R.windup), T = performance.now() / 1000;
  const fan = r => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, -half, half); ctx.closePath(); };
  const arc = (r, c, w, dash, off) => { ctx.beginPath(); ctx.arc(0, 0, r, -half, half); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.setLineDash(dash || []); ctx.lineDashOffset = off || 0; ctx.stroke(); ctx.setLineDash([]); };
  ctx.save(); ctx.translate(A.x - cx, A.y - cy); ctx.rotate(A.dir);
  fan(R.radius); ctx.fillStyle = 'rgba(220,30,30,.24)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,90,60,.95)'; ctx.lineWidth = 3 + 2 * Math.sin(T * 18) * k; ctx.stroke();
  fan(R.radius * k); ctx.fillStyle = 'rgba(255,60,30,.35)'; ctx.fill();
  ctx.globalCompositeOperation = 'lighter';
  arc(R.radius * k, 'rgba(255,210,140,.9)', 4);
  arc(R.radius * .9, 'rgba(120,255,170,.85)', 7, [6, 16], -T * 90);   // 회전하는 문양 고리
  arc(R.radius * .62, 'rgba(190,120,255,.8)', 4, [26, 12], T * 70);
  arc(R.radius * .34, 'rgba(120,255,170,.7)', 2);
  for (let i = 0, n = lowSpec ? 10 : 36; i < n; i++) {   // 꼭짓점으로 빨려드는 영혼
    const a = -half + 2 * half * ((i * .618) % 1), p = 1 - ((T * 1.3 + i * .137) % 1), r = R.radius * p;
    ctx.strokeStyle = 'rgba(150,255,200,' + k * (1 - p * .5) + ')'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); ctx.lineTo(Math.cos(a) * (r + 18), Math.sin(a) * (r + 18)); ctx.stroke();
  }
  ctx.restore();
}

/* 소환된 낫 + 베기 궤적 (잔상 낫 · 삼중 초승달 · 균열 · 영혼 파편) */
function drawNecroReapSlash(cx, cy){
  const A = necroState(); if (!A || !necroView || (A.phase !== 'wind' && A.phase !== 'strike')) return;
  const R = NECROMANCER.reap, half = R.angle * Math.PI / 360, strike = A.phase === 'strike';
  const k = strike ? necroEase(A.t / R.sweep) : 0, ang = A.dir - half + 2 * half * k, a0 = A.dir - half;
  const appear = strike ? 1 : necroEase(A.t / .25), fade = strike ? Math.max(0, 1 - Math.max(0, A.t - R.sweep) / R.recover) : 1;
  const grow = strike ? Math.min(1, A.t / (R.sweep + R.recover)) : 0;
  ctx.save(); ctx.translate(A.x - cx, A.y - cy);
  if (strike) {
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = fade;
    const moon = (out, inn, col) => { ctx.beginPath(); ctx.arc(0, 0, out, a0, ang); ctx.arc(0, 0, inn, ang, a0, true); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); };
    moon(R.radius * 1.04, R.radius * .45, 'rgba(60,255,150,.32)');
    moon(R.radius * (1 + .12 * grow), R.radius * .72, 'rgba(160,90,255,.45)');
    moon(R.radius * .97, R.radius * .88, 'rgba(235,255,245,.9)');
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(0, 0, R.radius * (.55 + i * .2 + grow * .25), a0, ang); ctx.strokeStyle = i === 1 ? '#fff' : '#7dffb4'; ctx.lineWidth = (6 - i) * fade; ctx.stroke(); }
    for (let i = 0, n = lowSpec ? 4 : 9; i < n; i++) {   // 바닥 균열
      const f = (i + .5) / n; if (f > k) break;
      const a = a0 + 2 * half * f;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * R.radius * .25, Math.sin(a) * R.radius * .25);
      for (let j = 1; j <= 4; j++) { const r = R.radius * (.25 + j * .19), w = a + ((i + j) % 2 ? .07 : -.07); ctx.lineTo(Math.cos(w) * r, Math.sin(w) * r); }
      ctx.strokeStyle = 'rgba(255,120,70,.9)'; ctx.lineWidth = 3; ctx.stroke();
    }
    for (let i = 0, n = lowSpec ? 14 : 48; i < n; i++) {   // 튀어 오르는 영혼 파편
      const f = (i * .618) % 1; if (f > k) continue;
      const a = a0 + 2 * half * f, r = R.radius * (.6 + (i % 5) * .1) + grow * (40 + i % 7 * 14);
      const x = Math.cos(a) * r, y = Math.sin(a) * r - grow * (20 + i % 4 * 18);
      ctx.fillStyle = i % 3 ? '#9dffc8' : '#d2a8ff'; ctx.beginPath(); ctx.arc(x, y, (2 + i % 4) * fade, 0, 6.3); ctx.fill();
    }
    if (A.t < .12) { ctx.fillStyle = 'rgba(210,255,230,' + .7 * (1 - A.t / .12) + ')'; ctx.beginPath(); ctx.arc(0, 0, R.radius * .5, 0, 6.3); ctx.fill(); }
    ctx.globalCompositeOperation = 'source-over';
  }
  // 낫: 자루 끝(360,935)이 꼭짓점, 날 쪽이 바깥. 벨 때는 잔상이 뒤따름
  const img = necroView.art.scythe, Q = necroView.art.scale, P = necroArt.PAD;
  const s = R.radius / 850 * (1.45 - .45 * appear);
  for (let i = strike && !lowSpec ? 4 : 0; i >= 0; i--) {
    ctx.save();
    ctx.globalAlpha = appear * fade * (i ? .4 - i * .08 : 1);
    ctx.rotate(Math.max(a0, ang - i * .22) - Math.atan2(-825, -110)); ctx.scale(s, s); ctx.translate(-360, -935);
    if (!i && !lowSpec) { ctx.shadowColor = '#6dffb0'; ctx.shadowBlur = 24; }
    ctx.drawImage(img, img.ox / Q - P, img.oy / Q - P, img.width / Q, img.height / Q);
    ctx.restore();
  }
  ctx.restore();
}

/* 낫을 땅에 짚은 자리의 균열·먼지 (그림 중심 좌표계) */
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

function drawNecromancer(m, cx, cy){
  const sx = m.x - cx, sy = m.y - cy, T = performance.now() / 1000, k = m.r / 46;
  const pulse = .6 + .4 * Math.sin(T * 2.4);
  const bob = Math.sin(T / 4 * Math.PI * 2) * 9 * NECRO_FIT.s;   // 그림 속 떠오름과 같은 박자 (이름표용)

  if (!necroView || necroView.low !== lowSpec) necroView = necroBuild();
  const v = necroView;
  // 버퍼 갱신
  const step = lowSpec ? 0 : Math.floor(T * (zoom >= .7 ? 30 : 15));
  const swing = necroSwing();
  const A = necroState(), pose = necroPose(), armed = !(A && (A.phase === 'wind' || A.phase === 'strike' || A.phase === 'grip' || A.phase === 'cast'));   // 시전 중엔 빈 손(낫은 잠시 사라짐)
  const raise = Math.round(necroRaise() * 30) / 30;
  const key = raise + ':' + step + ':' + swing.toFixed(3) + ':' + pose.toFixed(3) + ':' + armed;
  if (key !== v.at) {
    v.at = key;
    v.x.clearRect(0, 0, v.c.width, v.c.height);
    v.art.draw(v.x, necroArt.PAD * v.Q, necroArt.PAD * v.Q, lowSpec ? 0 : T, swing, pose, armed, raise);
  }

  ctx.save();
  ctx.translate(sx, sy - m.r * NECRO_FOOT); ctx.scale(k, k);   // 몸통 한가운데로 올려 그림
  // ── 바닥 그림자 + 큰 오라 ──
  ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.ellipse(0, 82, 96, 15, 0, 0, 6.3); ctx.fill();
  if (!lowSpec) {
    const ag = ctx.createRadialGradient(0, -40 + bob, 20, 0, -40 + bob, 190);
    ag.addColorStop(0, 'rgba(170,255,205,' + (.3 * pulse) + ')'); ag.addColorStop(.5, 'rgba(160,100,235,' + (.16 * pulse) + ')'); ag.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = ag; ctx.beginPath(); ctx.arc(0, -40 + bob, 190, 0, 6.3); ctx.fill();
  }
  if (m.invincible) necroInvFx(T);   // 발 밑 무적 고리
  if (A && (A.phase === 'grip' || A.phase === 'cast')) necroCastFx(A, T);   // 손아귀(보라) · 영혼 흡수(초록) 시전 고리
  if (A && A.phase === 'rise') { necroPose.fade = 1 - pose; necroPlantFx(A); }
  // ── 본체 ──
  if (A && A.phase === 'rise') ctx.globalAlpha = necroEase(A.t / .5);
  const s = NECRO_FIT.s, P = necroArt.PAD;
  const bx = -(NECRO_FIT.x + P) * s, by = NECRO_FIT.floor - (NECRO_FIT.y + P) * s + (lowSpec ? bob : 0), bw = necroArt.W * s, bh = necroArt.H * s;
  const baseA = ctx.globalAlpha;
  ctx.restore(); ctx.save();   // 잔상: 지나온 자리에 옅은 보라빛 분신 (몸 뒤에 그림)
  for (const e of m.trail) {
    const f = 1 - e.age / NECROMANCER.move.trail;
    ctx.save(); ctx.translate(e.x - cx, e.y - cy - m.r * NECRO_FOOT); ctx.scale(k, k);
    ctx.globalAlpha = .38 * f * f * baseA; ctx.translate(0, 82); ctx.rotate(e.tilt); ctx.translate(0, -82);
    ctx.drawImage(v.c, bx, by, bw, bh);
    ctx.restore();
  }
  ctx.restore(); ctx.save(); ctx.translate(sx, sy - m.r * NECRO_FOOT); ctx.scale(k, k); ctx.globalAlpha = baseA;
  ctx.translate(0, 82); ctx.rotate(m.tilt); ctx.translate(0, -82);   // 몸: 발 밑을 축으로 이동 방향으로 기욺
  ctx.drawImage(v.c, bx, by, bw, bh);
  if (necroEyePx) m.eyeW = necroEyePx.map(p => {   // 눈의 월드 좌표 (기울기 반영)
    const lx = bx + p.x * bw / v.c.width, ly = by + p.y * bh / v.c.height - 82, cs = Math.cos(m.tilt), sn = Math.sin(m.tilt);
    return [m.x + (lx * cs - ly * sn) * k, m.y - m.r * NECRO_FOOT + (lx * sn + ly * cs + 82) * k];
  });
  ctx.translate(0, 82); ctx.rotate(-m.tilt); ctx.translate(0, -82);   // 기울기 되돌림 (뒤의 빛 연출은 똑바로)
  if (A && A.phase === 'groggy') {   // 그로기: 머리 위를 도는 별 + 노란 탈진 고리
    const gl = Math.min(1, necroEase(A.t / .3)) * (1 - necroEase((A.t - (NECROMANCER.ult.groggy.time - .4)) / .4));
    ctx.save(); ctx.globalAlpha = gl;
    ctx.strokeStyle = 'rgba(255,210,110,.9)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(0, 82, 100, 20, 0, 0, 6.3); ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const a = T * 3 + i * 1.2566, sx2 = Math.cos(a) * 62, sy2 = -122 + Math.sin(a) * 16 + bob * .3;
      ctx.fillStyle = '#ffe27a'; ctx.strokeStyle = '#7a5410'; ctx.lineWidth = 2; ctx.beginPath();
      for (let j = 0; j < 10; j++) { const r2 = j % 2 ? 5 : 12, b2 = j * Math.PI / 5 - Math.PI / 2; ctx.lineTo(sx2 + Math.cos(b2) * r2, sy2 + Math.sin(b2) * r2); }
      ctx.closePath(); ctx.stroke(); ctx.fill();
    }
    ctx.restore();
  }
  const ab = (performance.now() - (m.absorbAt || -1e9)) / 650;   // 영혼을 흡수한 직후: 초록 빛이 몸에서 번짐
  if (ab >= 0 && ab < 1) {
    const q = 1 - ab; ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(120,255,170,' + .35 * q + ')'; ctx.beginPath(); ctx.arc(0, -30 + bob, 70 + 90 * ab, 0, 6.3); ctx.fill();
    ctx.strokeStyle = 'rgba(190,255,215,' + .8 * q + ')'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, -30 + bob, 40 + 140 * ab, 0, 6.3); ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();

  // ── 이름표 + 체력바 (항상 표시, 월드 단위가 아니라 화면 크기 그대로) ──
  const top = m.r * ART_TOP.necromancer + 6;
  ctx.save(); ctx.translate(sx, sy + bob * k);
  // 보스가 화면 위쪽에 있어도 이름표가 상단 보스 체력바(render-bosshud.js)에 가려지지 않게 그 아래에 고정
  const minName = (bossHudLayout().bottom + 22 + (A && (A.phase === 'ultMove' || A.phase === 'ultCharge' || A.phase === 'groggy') ? 60 : 0)) / zoom;   // 필살기 · 그로기 중엔 남은 시간 바 아래
  const w = Math.max(150, m.r * 3.2), h = 8, yy = necroRaise() > 0 ? 24 : Math.max(-top - 24, minName + 7 - (sy + bob * k));
  ctx.fillStyle = 'rgba(10,6,12,.85)'; ctx.fillRect(-w / 2 - 2, yy - 2, w + 4, h + 4);
  const gr = ctx.createLinearGradient(0, yy, 0, yy + h); gr.addColorStop(0, '#ff6a58'); gr.addColorStop(1, '#a01a24');   // 비연 체력바와 같은 빨강
  ctx.fillStyle = gr; ctx.fillRect(-w / 2, yy, w * Math.max(0, m.hp / m.maxHp), h);
  ctx.strokeStyle = 'rgba(222,178,92,.9)'; ctx.lineWidth = 1.6; ctx.strokeRect(-w / 2 - 2, yy - 2, w + 4, h + 4);
  // 영혼 대폭발 쿨타임 바 (체력바 바로 밑, 같은 가로 길이): 파랑으로 차오르다 다 차면 금색 · 시전 중엔 비어 있음
  const U = NECROMANCER.ult, cd = typeof necroAtk !== 'undefined' ? necroAtk.ultCd : null;
  if (U && U.enabled && U.cooldown > 0 && cd != null) {
    const by = yy + h + 6, charging = necroAtk.phase === 'ultCharge';   // 영혼을 모으는 중: 타격 게이지
    const fill = charging ? Math.min(1, (necroAtk.hits || 0) / U.safe.hits) : Math.max(0, Math.min(1, 1 - cd / U.cooldown));
    ctx.fillStyle = 'rgba(10,6,12,.85)'; ctx.fillRect(-w / 2 - 2, by - 1, w + 4, 8);
    ctx.fillStyle = charging ? (fill >= 1 ? '#7dffb0' : '#ffb02e') : cd > 0 ? '#6ab8ff' : '#ffd27a'; ctx.fillRect(-w / 2, by, w * fill, 5);
    ctx.strokeStyle = 'rgba(222,178,92,.9)'; ctx.lineWidth = 1; ctx.strokeRect(-w / 2 - 2, by - 1, w + 4, 8);
  }
  ctx.font = '700 13px Hahmlet, serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(10,6,16,.9)'; ctx.strokeText(m.t.name, 0, yy - 7);
  ctx.fillStyle = '#c9ffd9'; ctx.fillText(m.t.name, 0, yy - 7);
  ctx.font = '600 10px Hahmlet, serif'; ctx.lineWidth = 3; ctx.strokeText(m.invincible ? '무적' : fmt(Math.max(0, m.hp)) + ' / ' + fmt(m.maxHp), 0, yy + h + 23); ctx.fillStyle = '#e8e0ff'; ctx.fillText(m.invincible ? '무적' : fmt(Math.max(0, m.hp)) + ' / ' + fmt(m.maxHp), 0, yy + h + 23);
  ctx.restore();
}


