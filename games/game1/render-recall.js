/* ==============================================================
   render-recall.js — 귀환 연출 (리그 오브 레전드식 2초 시전)
   shop.js 의 recall(시전 상태) · recallFx(출발/도착 잔광)를 읽어서 그린다. (게임 규칙 없이 "모양"만 담당)

   시전 중 (진행도 p = recall.el / RETURN_HOME.castTime, 0 → 1)
     · 발밑 : 파란 마법진 — 바깥 고리·안쪽 고리가 서로 반대로 돌고, 큰 고리들이 안쪽으로 모여든다 (drawRecallFloor)
     · 몸 주변 : 빛기둥이 점점 굵고 밝아지고, 빛 알갱이가 소용돌이치며 떠오르고, 마지막 0.3초엔 번쩍임 (drawRecallFront)
     · 발 아래 : 시전 바(남은 시간) + '귀환' 글자
   시전이 끝나면 : 출발 자리에서 빛이 하늘로 솟구치고, 도착 자리에는 빛이 내려앉는다 (drawRecallFx, 0.8초)
   ============================================================== */
"use strict";

const RC_TAU = 6.2832;
const RC_FOOT = 13;          // 발 위치 (플레이어 중심에서 아래로 px)
const rcSeed = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };   // 입자마다 고정된 0~1 난수

/* 발밑 마법진 — 플레이어보다 먼저(아래에) 그린다 */
function drawRecallFloor(cx, cy){
  if (!recall.on) return;
  const T = RETURN_HOME.castTime, p = Math.min(1, recall.el / T), t = recall.el;
  const x = player.x - cx, y = player.y - cy + RC_FOOT;
  const fade = Math.min(1, t / .18);                         // 시작할 때 부드럽게 나타남
  const flare = p > .85 ? (p - .85) / .15 : 0;               // 끝나기 직전 번쩍
  ctx.save();
  ctx.translate(x, y); ctx.scale(1, .46);                    // 바닥에 누운 원처럼 납작하게
  ctx.globalCompositeOperation = 'lighter';
  // 바닥 빛무리
  const R = 46 + p * 16;
  const g = ctx.createRadialGradient(0, 0, 4, 0, 0, R * 1.5);
  g.addColorStop(0, 'rgba(150,225,255,' + ((.55 + flare * .4) * fade) + ')'); g.addColorStop(.55, 'rgba(60,150,255,' + (.25 * fade) + ')'); g.addColorStop(1, 'rgba(40,100,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R * 1.5, 0, RC_TAU); ctx.fill();
  // 안쪽으로 모여드는 고리 (0.8초 주기, 3개가 시간차로)
  for (let i = 0; i < 3; i++) {
    const k = ((t * 1.25 + i / 3) % 1), rr = 78 * (1 - k) + 14;
    ctx.strokeStyle = 'rgba(170,230,255,' + (Math.sin(k * Math.PI) * .75 * fade) + ')'; ctx.lineWidth = 2.4 * (1 - k * .5);
    ctx.beginPath(); ctx.arc(0, 0, rr, 0, RC_TAU); ctx.stroke();
  }
  // 바깥 고리(시계 방향) + 룬 눈금 · 안쪽 고리(반시계 방향)
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(190,235,255,' + (.95 * fade) + ')'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(0, 0, R, 0, RC_TAU); ctx.stroke();
  ctx.save(); ctx.rotate(t * 1.4);
  ctx.lineWidth = 3.4; ctx.strokeStyle = 'rgba(120,200,255,' + (.9 * fade) + ')';
  for (let i = 0; i < 12; i++) { const a = i / 12 * RC_TAU; ctx.beginPath(); ctx.arc(0, 0, R - 7, a, a + .2); ctx.stroke(); }
  ctx.restore();
  ctx.save(); ctx.rotate(-t * 2.1);
  ctx.setLineDash([9, 7]); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,' + (.85 * fade) + ')';
  ctx.beginPath(); ctx.arc(0, 0, R * .62, 0, RC_TAU); ctx.stroke();
  ctx.setLineDash([]);
  // 안쪽 별 무늬 (삼각형 두 개)
  ctx.lineWidth = 1.8; ctx.strokeStyle = 'rgba(150,215,255,' + (.8 * fade) + ')';
  for (let s = 0; s < 2; s++) {
    ctx.beginPath();
    for (let i = 0; i < 3; i++) { const a = (i / 3 + s / 6) * RC_TAU, px = Math.cos(a) * R * .62, py = Math.sin(a) * R * .62; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    ctx.closePath(); ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}

/* 플레이어 몸 주변 — 빛기둥 · 떠오르는 빛 알갱이 · 시전 바. 플레이어 위에 그린다 */
function drawRecallFront(cx, cy){
  if (!recall.on) return;
  const T = RETURN_HOME.castTime, p = Math.min(1, recall.el / T), t = recall.el;
  const x = player.x - cx, y = player.y - cy;
  const fade = Math.min(1, t / .18);
  const flare = p > .85 ? (p - .85) / .15 : 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalCompositeOperation = 'lighter';
  // 빛기둥: 발밑에서 위로, 갈수록 굵고 밝게
  const w = 9 + p * 26 + flare * 14, a = (.18 + p * .42 + flare * .35) * fade;
  const bg = ctx.createLinearGradient(0, RC_FOOT, 0, -150);
  bg.addColorStop(0, 'rgba(170,230,255,' + a + ')'); bg.addColorStop(.6, 'rgba(90,170,255,' + (a * .55) + ')'); bg.addColorStop(1, 'rgba(60,130,255,0)');
  ctx.fillStyle = bg; ctx.fillRect(-w, -150, w * 2, 150 + RC_FOOT);
  const cw = w * .38;                                        // 더 밝은 속 기둥
  const cg = ctx.createLinearGradient(0, RC_FOOT, 0, -120);
  cg.addColorStop(0, 'rgba(255,255,255,' + (a * 1.1) + ')'); cg.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = cg; ctx.fillRect(-cw, -120, cw * 2, 120 + RC_FOOT);
  // 몸을 감싸는 푸른 빛
  const dr = 26 + p * 20, dg = ctx.createRadialGradient(0, -4, 2, 0, -4, dr);
  dg.addColorStop(0, 'rgba(210,240,255,' + ((.22 + p * .3 + flare * .3) * fade) + ')'); dg.addColorStop(1, 'rgba(80,160,255,0)');
  ctx.fillStyle = dg; ctx.beginPath(); ctx.arc(0, -4, dr, 0, RC_TAU); ctx.fill();
  // 빛 알갱이: 발밑 원에서 시작해 소용돌이치며 위로
  const N = lowSpec ? 8 : 26;
  for (let i = 0; i < N; i++) {
    const sd = rcSeed(i), life = 1.0 + sd * .6, k = ((t / life) + sd * 3) % 1;      // 0(발밑) → 1(위)
    const ang = sd * RC_TAU + t * (2.2 + sd * 1.6) * (i % 2 ? 1 : -1);
    const rad = (34 - k * 22) * (.55 + sd * .6);
    const px = Math.cos(ang) * rad, py = RC_FOOT * .8 + Math.sin(ang) * rad * .42 - k * (70 + sd * 40);
    const al = Math.sin(k * Math.PI) * (.55 + p * .4) * fade, sz = 1.2 + sd * 1.8;
    ctx.fillStyle = 'rgba(' + (sd > .5 ? '200,240,255' : '120,200,255') + ',' + al + ')';
    ctx.beginPath(); ctx.arc(px, py, sz, 0, RC_TAU); ctx.fill();
    ctx.fillRect(px - .6, py, 1.2, 5 + sd * 5);                                    // 꼬리
  }
  ctx.globalCompositeOperation = 'source-over';
  // 시전 바: 발 아래
  const bw = 70, bh = 7, by = RC_FOOT + 20, left = Math.max(0, T - t);
  ctx.globalAlpha = fade;
  ctx.fillStyle = 'rgba(8,16,32,.85)'; ctx.strokeStyle = 'rgba(160,215,255,.9)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.rect(-bw / 2, by, bw, bh); ctx.fill(); ctx.stroke();
  const fg = ctx.createLinearGradient(0, by, 0, by + bh);
  fg.addColorStop(0, '#b8ecff'); fg.addColorStop(1, '#3d8fe8');
  ctx.fillStyle = fg; ctx.fillRect(-bw / 2 + 1, by + 1, (bw - 2) * p, bh - 2);
  ctx.font = '700 11px Hahmlet, Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  const label = '귀환 ' + left.toFixed(1) + 's', ty = by + bh + 13;
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(8,16,32,.85)'; ctx.strokeText(label, 0, ty);
  ctx.fillStyle = '#e6f6ff'; ctx.fillText(label, 0, ty);
  ctx.restore();
}

/* 귀환이 끝난 뒤의 잔광 — 출발 자리: 빛이 하늘로 솟구쳐 사라짐 / 도착 자리: 빛이 내려앉으며 퍼짐 */
function drawRecallFx(cx, cy){
  for (const f of recallFx) {
    const k = Math.min(1, f.age / RECALL_FX_LIFE), x = f.x - cx, y = f.y - cy;
    if (x < -200 || x > vw + 200 || y < -420 || y > vh + 200) continue;
    ctx.save();
    ctx.translate(x, y + RC_FOOT);
    ctx.globalCompositeOperation = 'lighter';
    const depart = f.kind === 'depart', e = 1 - Math.pow(1 - k, 2);                // e: 빠르게 시작해 느려지는 진행도
    // 빛기둥 — 출발: 아래부터 사라지며 위로 솟음 / 도착: 위에서 내려오며 점점 가늘어짐
    const H = 360, w = depart ? 34 * (1 - k * .7) : 12 + 30 * (1 - k), al = (1 - k) * .85;
    const top = depart ? -H * (.35 + e * .65) : -H;
    const bot = depart ? -H * e * .9 : -H * (e * 1.0) * .0;                       // 출발은 바닥에서 떨어져 올라감, 도착은 바닥에 붙어 있음
    const gg = ctx.createLinearGradient(0, bot, 0, top);
    gg.addColorStop(0, 'rgba(255,255,255,' + al + ')'); gg.addColorStop(.4, 'rgba(130,200,255,' + (al * .6) + ')'); gg.addColorStop(1, 'rgba(60,130,255,0)');
    ctx.fillStyle = gg; ctx.fillRect(-w, top, w * 2, bot - top);
    // 퍼지는 고리 + 바닥 섬광
    ctx.save(); ctx.scale(1, .46);
    const rr = 20 + e * 90;
    ctx.strokeStyle = 'rgba(190,235,255,' + ((1 - k) * .9) + ')'; ctx.lineWidth = 3.5 * (1 - k) + .5;
    ctx.beginPath(); ctx.arc(0, 0, rr, 0, RC_TAU); ctx.stroke();
    const fg = ctx.createRadialGradient(0, 0, 2, 0, 0, 60);
    fg.addColorStop(0, 'rgba(255,255,255,' + ((1 - k) * .9) + ')'); fg.addColorStop(1, 'rgba(90,170,255,0)');
    ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(0, 0, 60, 0, RC_TAU); ctx.fill();
    ctx.restore();
    // 흩어지는 빛 알갱이
    for (let i = 0; i < 16; i++) {
      const sd = rcSeed(i + 40), a = sd * RC_TAU, d = (10 + sd * 46) * e;
      const px = Math.cos(a) * d, py = (depart ? -1 : 1) * (sd * 90) * e * (depart ? 1.4 : -.6) - sd * 10;
      ctx.fillStyle = 'rgba(210,240,255,' + ((1 - k) * .9) + ')';
      ctx.beginPath(); ctx.arc(px, py, 1.4 + sd * 1.6, 0, RC_TAU); ctx.fill();
    }
    ctx.restore();
  }
}
