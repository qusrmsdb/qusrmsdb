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
const necroEase = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };

/* 자세: 1 = 서 있음, 0 = 지팡이를 땅에 짚고 주저앉음 */
function necroPose(){
  const A = necroState();
  if (!A || A.phase !== 'rise') return 1;
  return necroEase((A.t - (NECROMANCER.rise.time - 1.3)) / 1.2);
}

/* 지팡이 휘두르기 각도(rad, 양수 = 치켜듦 · 음수 = 내리침) — 장송의 일격 · 속박 시전 자세 */
function necroSwing(){
  const A = necroState(); if (!A) return 0;
  if (A.phase === 'strike') {
    const S = NECROMANCER.strike, up = .6, down = -1;
    if (A.t < S.windup) return up * necroEase(A.t / (S.windup * .6));                  // 천천히 치켜듦
    if (A.t < S.windup + S.swing) return up + (down - up) * necroEase((A.t - S.windup) / S.swing);   // 내려찍음
    return down * (1 - necroEase((A.t - S.windup - S.swing) / S.recover));              // 천천히 돌아옴
  }
  if (A.phase === 'hex') {   // 저주: 지팡이를 높이 치켜들고 떨며 시전 → 끝나면 천천히 내림
    const c = NECROMANCER[A.kind].cast;
    return A.t < c ? .6 * necroEase(A.t / .45) + Math.sin(A.t * 30) * .02 : .6 * (1 - necroEase((A.t - c) / .35));
  }
  if (A.phase === 'bind') {   // 치켜들었다가 사슬이 솟는 순간 땅을 찍음
    const w = NECROMANCER.bind.omen;
    return A.t < w ? .5 * necroEase(A.t / Math.max(.2, w * .6)) : -.7 * (1 - necroEase((A.t - w) / .4));
  }
  return 0;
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

function drawNecromancer(m, cx, cy){
  const sx = m.x - cx, sy = m.y - cy, T = performance.now() / 1000, k = m.r / 46;
  const pulse = .6 + .4 * Math.sin(T * 2.4);
  const bob = Math.sin(T / 4 * Math.PI * 2) * 9 * NECRO_FIT.s;   // 그림 속 떠오름과 같은 박자 (이름표용)

  if (!necroView || necroView.low !== lowSpec) necroView = necroBuild();
  const v = necroView;
  // 버퍼 갱신
  const step = lowSpec ? 0 : Math.floor(T * (zoom >= .7 ? 30 : 15));
  const swing = necroSwing(), A = necroState(), pose = necroPose();
  const key = step + ':' + swing.toFixed(3) + ':' + pose.toFixed(3);
  if (key !== v.at) {
    v.at = key;
    v.x.clearRect(0, 0, v.c.width, v.c.height);
    v.art.draw(v.x, necroArt.PAD * v.Q, necroArt.PAD * v.Q, lowSpec ? 0 : T, swing, pose, true);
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
  ctx.restore();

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


