/* ==============================================================
   render-field.js — 비연 현장 보스전 연출: 어둠 · 전투 구역 경계 · 번개
   (게임 규칙 없이 "모양"만 담당. 상태는 field.js 의 duel.field, 수치는 config-biyeon.js BIYEON_FIELD)
   · drawFieldDark    : 바닥 위에 어둠을 덧칠 (몬스터·캐릭터·예고 표시는 이 위에 그려져 밝게 보임)
   · drawFieldArena   : 비연 전투 구역 경계 (점선 + 옅은 빛)
   · drawFieldOverlay : 캐릭터 위에 옅은 푸른 어둠 + 비(drawFieldRain) + 번개 줄기
   · drawFieldRain    : 비연전 내내 내리는 비 (하늘이 어두워지면서 시작, 개면서 그침 — F.dark 를 세기로 씀. 설정 config-biyeon.js BIYEON_RAIN)
   · drawFieldFlash   : 번개 번쩍임 — 월드 좌표가 아닌 화면 전체 (main.js 가 ctx.restore() 뒤에 부름)
   ============================================================== */
"use strict";

function drawFieldDark(cx, cy){
  const F = duel.field; if (!F || F.dark <= 0) return;
  ctx.fillStyle = 'rgba(3,5,18,' + (BIYEON_FIELD.dark * F.dark) + ')';
  ctx.fillRect(0, 0, vw, vh);   // main.js 가 맵 영역으로 clip 해 둔 상태
}

function drawFieldArena(cx, cy){
  drawFieldScorch(cx, cy);   // 번개 그을음 자국 (구역 경계보다 먼저 — 바닥)
  const F = duel.field; if (!F || F.dark <= 0 || F.phase === 'out' && F.dark < .02) return;
  const R = F.rect, x = R.x - cx, y = R.y - cy, a = F.dark;
  if (x > vw + 40 || y > vh + 40 || x + R.w < -40 || y + R.h < -40) return;
  const t = performance.now() / 1000, pulse = .65 + .35 * Math.sin(t * 2.4);
  ctx.save();
  ctx.fillStyle = 'rgba(150,170,255,' + (.05 * a) + ')'; ctx.fillRect(x, y, R.w, R.h);   // 구역 안 바닥이 살짝 밝게
  ctx.strokeStyle = 'rgba(170,190,255,' + (.55 * a * pulse) + ')'; ctx.lineWidth = 4;
  ctx.setLineDash([22, 14]); ctx.lineDashOffset = -t * 30; ctx.strokeRect(x, y, R.w, R.h);
  ctx.setLineDash([]); ctx.strokeStyle = 'rgba(255,255,255,' + (.22 * a) + ')'; ctx.lineWidth = 1.5; ctx.strokeRect(x + 5, y + 5, R.w - 10, R.h - 10);
  ctx.restore();
}

/* 번개 줄기 한 개: 화면 위쪽 밖에서 (B.x, B.y) 로 내리꽂힘. 번쩍 → 잠깐 꺼짐 → 되받아침 → 잦아듦.
   모양은 render-biyeon-fx2.js 의 fx2Lightning(가지 번개) · fx2Impact(충격파·불꽃·먼지). 굵기·가지·충격파는 config-biyeon.js BIYEON_THUNDER */
function fieldBoltK(B){   // 시간에 따른 밝기 0~1
  const t = B.t, L = B.life;
  return t < 0 ? 0 : t < .1 ? 1 : t < .17 ? 1 - (t - .1) / .07 * .72 : t < .3 ? .28 + .67 * Math.min(1, (t - .17) / .05) : .95 * Math.pow(Math.max(0, 1 - (t - .3) / Math.max(.1, L - .3)), 1.7);
}
function drawFieldBolt(B, cx, cy){
  if (B.t < 0) return;   // 연달아 칠 때 아직 차례가 안 온 번개
  const k = fieldBoltK(B); if (k <= .01) return;
  const T = BIYEON_THUNDER, x1 = B.x - cx, y1 = B.y - cy;
  if (x1 < -400 || x1 > vw + 400 || y1 < -40) return;
  const y0 = -140, x0 = x1 + (fx2H(Math.floor(B.seed), 1, 5) - .5) * (B.big ? 260 : 160), W = Math.max(.6, Math.min(2.4, B.w)) * (T.width == null ? 1 : T.width);
  ctx.save();
  fx2Lightning(x0, y0, x1, y1, B.seed, k, .8 * W, { branches: (B.big ? 7 : 3) * (T.branches == null ? 1 : T.branches), sub: B.big ? .65 : .3, rough: .11, branchLen: B.big ? 1.25 : 1 });
  if (T.impact) fx2Impact(x1, y1, .6 + .4 * W, B.t, B.seed, { big: B.big });
  ctx.restore();
}
/* 땅에 남는 그을음 자국 (바닥 구간 — drawFieldArena 가 부름) */
function drawFieldScorch(cx, cy){
  const F = duel.field; if (!F || !F.scorch || !F.scorch.length) return;
  for (const S of F.scorch) {
    if (S.t < 0) continue;
    const x = S.x - cx, y = S.y - cy, u = S.t / S.life, a = (u < .04 ? u / .04 : Math.pow(1 - u, 1.3)) * Math.min(1, F.dark + .2);
    if (a <= .01 || x < -160 || x > vw + 160 || y < -100 || y > vh + 100) continue;
    ctx.save(); ctx.translate(x, y); ctx.scale(1, .5);
    const r = 46 * S.w, g = ctx.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, 'rgba(0,0,0,' + .6 * a + ')'); g.addColorStop(.6, 'rgba(8,6,20,' + .35 * a + ')'); g.addColorStop(1, 'rgba(8,6,20,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.3); ctx.fill();
    ctx.globalCompositeOperation = 'lighter'; const gl = Math.max(0, 1 - S.t / 1.2);   // 식어 가는 푸른 열기
    if (gl > 0) { ctx.fillStyle = 'rgba(120,150,255,' + .35 * gl + ')'; ctx.beginPath(); ctx.arc(0, 0, r * .45, 0, 6.3); ctx.fill(); }
    ctx.strokeStyle = 'rgba(0,0,0,' + .5 * a + ')'; ctx.lineWidth = 2; ctx.beginPath();   // 갈라진 금
    for (let i = 0; i < 6; i++) { const an = i * 1.05 + S.seed; ctx.moveTo(Math.cos(an) * r * .2, Math.sin(an) * r * .2); ctx.lineTo(Math.cos(an + .2) * r * (.8 + .3 * fx2H(i, Math.floor(S.seed), 9)), Math.sin(an + .2) * r * .9); }
    ctx.globalCompositeOperation = 'source-over'; ctx.stroke();
    ctx.restore();
  }
}

/* 비연전 비 — 화면 전체에 비스듬히 떨어지는 빗줄기 2겹(먼 비·가까운 비) + 땅에 튀는 빗방울.
   위치는 번호(i)로 정해지는 해시라 저장할 상태가 없고, 시간(now)만 흐르면 떨어진다. 세기 = F.dark (0~1) */
function drawFieldRain(cx, cy){
  const F = duel.field, R = typeof BIYEON_RAIN !== 'undefined' ? BIYEON_RAIN : null;
  if (!F || !R || !R.on || R.density <= 0) return;
  const k = F.dark; if (k <= .02) return;
  const now = performance.now() / 1000, area = Math.max(.5, Math.min(3, vw * vh / (1280 * 720)));
  const n = Math.round(260 * R.density * k * area * (lowSpec ? .5 : 1)), sl = R.slant == null ? .3 : R.slant, spd = R.speed == null ? 1 : R.speed, al = R.alpha == null ? 1 : R.alpha;
  if (n < 2) return;
  ctx.save(); ctx.lineCap = 'round';
  for (let pass = 0; pass < 2; pass++) {         // 0 = 먼 비(가늘고 흐림) · 1 = 가까운 비(굵고 밝음)
    ctx.strokeStyle = pass ? 'rgba(215,230,255,' + (.42 * al) + ')' : 'rgba(165,190,240,' + (.26 * al) + ')'; ctx.lineWidth = pass ? 1.6 : 1; ctx.beginPath();
    for (let i = pass; i < n; i += 2) {
      const sp = (pass ? 1300 : 950) * spd * (.85 + .3 * fx2H(i, 0, 301)), len = (pass ? 30 : 20) + 22 * fx2H(i, 0, 302);
      const y0 = ((now * sp + fx2H(i, 0, 303) * (vh + 240)) % (vh + 240)) - 120, x0 = fx2H(i, 0, 304) * (vw + 500) - 250 - y0 * sl;
      ctx.moveTo(x0, y0); ctx.lineTo(x0 - len * sl, y0 + len);
    }
    ctx.stroke();
  }
  if (R.splash && !lowSpec) {                    // 땅에 닿아 튀는 빗방울 (화면 아래쪽 3/5 무작위 자리에서 잠깐 퍼졌다 사라짐)
    const m = Math.round(26 * R.density * k * area);
    ctx.strokeStyle = 'rgba(200,220,255,.5)'; ctx.lineWidth = 1;
    for (let i = 0; i < m; i++) {
      const life = .35 + .2 * fx2H(i, 0, 311), u = ((now + fx2H(i, 0, 312) * 3) % (1.2 + fx2H(i, 0, 313))) / life;
      if (u >= 1) continue;
      const x = fx2H(i, Math.floor(now / 3), 314) * vw, y = vh * (.4 + .6 * fx2H(i, Math.floor(now / 3), 315)), r = 3 + 7 * u;
      ctx.globalAlpha = (1 - u) * .8 * al; ctx.beginPath(); ctx.ellipse(x, y, r, r * .4, 0, 0, 6.3); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawFieldOverlay(cx, cy){
  const F = duel.field; if (!F) return;
  if (F.dark > 0) { ctx.fillStyle = 'rgba(8,12,40,' + (.14 * F.dark) + ')'; ctx.fillRect(0, 0, vw, vh); }   // 캐릭터 위에도 옅게 — 바닥만 어둡고 캐릭터만 밝아 보이는 걸 줄임
  if (BIYEON_THUNDER.sky) {   // 번개가 칠 때 위쪽 구름이 환하게 번쩍
    let kk = 0, bx = vw / 2;
    for (const B of F.bolts) { const k = fieldBoltK(B); if (k > kk) { kk = k; bx = B.x - cx; } }
    if (kk > .02) {
      const g = ctx.createRadialGradient(bx, -40, 10, bx, -40, Math.max(vw, vh) * .75);
      g.addColorStop(0, 'rgba(200,215,255,' + .5 * kk + ')'); g.addColorStop(.5, 'rgba(130,150,255,' + .16 * kk + ')'); g.addColorStop(1, 'rgba(100,120,255,0)');
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(0, 0, vw, vh); ctx.restore();
    }
  }
  drawFieldRain(cx, cy);   // 비연전 내내 내리는 비 (번개 줄기보다 뒤에 그려 번개가 비 위에 보이게)
  for (const B of F.bolts) drawFieldBolt(B, cx, cy);
}

function drawFieldFlash(){
  const F = duel.field; if (!F || F.flash <= .01) return;
  ctx.fillStyle = 'rgba(225,235,255,' + Math.min(.9, F.flash * .85) + ')';
  ctx.fillRect(0, 0, vw, vh);
}
