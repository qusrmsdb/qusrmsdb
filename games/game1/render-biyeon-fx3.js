/* ==============================================================
   render-biyeon-fx3.js — 폭풍의 눈 「허리케인 + 용오름」 이펙트 (모양만 — 판정·피해 없음)
   · 바닥(fx3EyeGround): 허리케인처럼 나선형 비구름 띠(레인밴드)가 눈으로 빨려 들어감 — 안쪽일수록 빨라지는 바람 줄기 · 먼지 · 오므라드는 충격파 · 바닥 번개
   · 중앙(fx3EyeSpout) : 눈 한가운데에서 대기가 용오름(회오리 기둥)처럼 하늘로 솟구침 — 바닥 물보라 치마 · 눈벽 구름 · 위로 흐르는 줄무늬/나선 리본 ·
                         기류 입자 · 휘말려 올라가는 파편 · 기둥 속 번개 · 꼭대기에서 퍼져 나가는 구름(유출)
   · render-biyeon-fx.js 의 drawBiyeonEyeFloor 가 fx3Active() 일 때 예전 바닥 소용돌이/기둥 대신 이 둘을 부름 (즉사 코어 bfxEyeCore 는 그대로, 그 위에 점선 범위만 다시 그림)
   · 세기·개수는 config-biyeon.js BIYEON_FX.eye.hurricane 로 조절 (on:false 면 예전 모양으로 되돌아감)
   ============================================================== */
"use strict";

function fx3Cfg(){ return (typeof BIYEON_FX !== 'undefined' && BIYEON_FX.eye && BIYEON_FX.eye.on && BIYEON_FX.eye.hurricane && BIYEON_FX.eye.hurricane.on) ? BIYEON_FX.eye.hurricane : null; }
function fx3Active(){ return !!fx3Cfg(); }

/* ---------- 스프라이트 (부드러운 덩어리 — 한 번만 만들어 재사용) ---------- */
const fx3Sprites = {};
function fx3Blob(kind){
  if (fx3Sprites[kind]) return fx3Sprites[kind];
  const P = {
    dust:  ['rgba(210,195,165,.85)', 'rgba(135,120,98,.32)', 'rgba(90,80,66,0)'],
    spray: ['rgba(246,253,255,.95)', 'rgba(190,226,250,.38)', 'rgba(150,200,240,0)'],
    cloud: ['rgba(78,94,150,.9)', 'rgba(46,58,112,.5)', 'rgba(26,34,76,0)'],
    shade: ['rgba(8,12,34,.95)', 'rgba(10,16,42,.55)', 'rgba(6,10,30,0)'],
    glow:  ['rgba(205,228,255,.95)', 'rgba(150,175,255,.35)', 'rgba(110,120,230,0)'],
  }[kind];
  const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'), rg = g.createRadialGradient(48, 48, 0, 48, 48, 48);
  rg.addColorStop(0, P[0]); rg.addColorStop(.45, P[1]); rg.addColorStop(1, P[2]); g.fillStyle = rg; g.fillRect(0, 0, 96, 96);
  return fx3Sprites[kind] = c;
}
function fx3Puff(kind, x, y, r, a){ if (a <= .005) return; ctx.globalAlpha = Math.min(1, a); ctx.drawImage(fx3Blob(kind), x - r, y - r, r * 2, r * 2); ctx.globalAlpha = 1; }
const fx3R = (i, k) => fx2H(i, 0, 300 + k);   // 번호 i 의 고정 난수 0~1 (k = 용도 구분)

/* ==============================================================
   ① 바닥: 허리케인 나선 — 눈 쪽으로 감겨 들어가는 비구름 띠 + 빨려드는 바람
   좌표는 '눌린 타원 공간'(translate(x,y) · scale(1,.6)) 안에서 그림. u = 0(안쪽 눈벽) ~ 1(바깥), 반지름은 지수로 커져 안쪽이 촘촘함
   ============================================================== */
function fx3EyeGround(x, y, s, now, q, ER, maxR, mode, K){
  const TAU = Math.PI * 2, arms = 5, r0 = ER * 1.3, L = Math.log(maxR / r0), SW = 8.2, om = 1.15 * K.speed;
  const rr = (u) => r0 * Math.exp(L * u);
  const arm = (k, u) => k * TAU / arms - now * om + u * SW;   // 시계 반대 방향(위에서 본 북반구 허리케인)으로 돌고, 바깥 끝이 뒤로 처진 나선
  const pal = fx2EyePal(mode), A = pal.a;
  ctx.save(); ctx.translate(x, y); ctx.scale(1, .6);

  // 바닥 장판: 눈 주변은 보랏빛, 바깥은 남색으로 사라짐
  let g = ctx.createRadialGradient(0, 0, ER * .6, 0, 0, maxR);
  g.addColorStop(0, 'rgba(60,22,110,' + (.55 * s) + ')'); g.addColorStop(.28, 'rgba(20,38,96,' + (.46 * s) + ')'); g.addColorStop(1, 'rgba(8,18,44,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, maxR, 0, TAU); ctx.fill();

  // 비구름 띠(레인밴드): 어두운 몸통 → 빛 받은 안쪽 가장자리 → 흰 심 + 띠를 따라 뭉게뭉게 구름
  const NB = K.bands > 0 ? 30 : 0, bandG = ctx.createRadialGradient(0, 0, r0, 0, 0, maxR);
  bandG.addColorStop(0, 'rgba(215,235,255,.62)'); bandG.addColorStop(.35, 'rgba(140,175,240,.34)'); bandG.addColorStop(1, 'rgba(100,130,220,0)');
  const band = (k, wMul) => {
    const left = [], right = [];
    for (let i = 0; i <= NB; i++) {
      const u = i / NB, r = rr(u), a = arm(k, u), taper = Math.pow(Math.sin(Math.PI * (.04 + .92 * u)), .8), w = (9 + r * .115) * taper * wMul * K.bands;
      left.push([Math.cos(a) * (r - w), Math.sin(a) * (r - w)]); right.push([Math.cos(a) * (r + w), Math.sin(a) * (r + w)]);
    }
    ctx.beginPath(); left.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]); ctx.closePath();
  };
  for (let k = 0; k < arms; k++) { band(k, 1.25); ctx.fillStyle = 'rgba(8,14,40,' + (.34 * s) + ')'; ctx.fill(); }
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < arms; k++) {
    band(k, .62); ctx.globalAlpha = s * (k % 2 ? .75 : 1); ctx.fillStyle = bandG; ctx.fill(); ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(' + (k % 2 ? '200,170,255' : '215,240,255') + ',' + (.4 * s) + ')'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath();   // 띠 한가운데 흰 심(바람결)
    for (let i = 1; i < NB; i++) { const u = i / NB, r = rr(u), a = arm(k, u); i > 1 ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    ctx.stroke();
  }
  ctx.restore();
  for (let k = 0; k < arms; k++) {   // 띠를 따라 흐르는 뭉게구름
    for (let j = 0, n = Math.round(11 * q); j < n; j++) {
      const u = .06 + .9 * ((j + .5 * fx3R(k * 20 + j, 1)) / Math.max(1, n)), r = rr(u), a = arm(k, u) + (fx3R(k * 20 + j, 2) - .5) * .1, sz = (26 + r * .13) * (.7 + .6 * fx3R(k * 20 + j, 3)) * K.bands, fade = Math.sin(Math.PI * u);
      fx3Puff(j % 3 ? 'cloud' : 'shade', Math.cos(a) * r, Math.sin(a) * r, sz, .55 * s * fade);
      if (j % 4 === 0) { ctx.globalCompositeOperation = 'lighter'; fx3Puff('spray', Math.cos(a) * (r * .97), Math.sin(a) * (r * .97), sz * .6, .16 * s * fade); ctx.globalCompositeOperation = 'source-over'; }
    }
  }

  // 빨려드는 먼지·안개 (바깥에서 나선을 그리며 눈벽으로)
  if (K.dust > 0) for (let i = 0, n = Math.round(15 * q * K.dust); i < n; i++) {
    const f = (now * (.045 + .05 * fx3R(i, 4)) + fx3R(i, 5)) % 1, u = 1 - Math.pow(f, 1.3), r = rr(u), a = arm(i % arms, u) + (fx3R(i, 6) - .5) * .5;
    fx3Puff(i % 3 ? 'dust' : 'cloud', Math.cos(a) * r, Math.sin(a) * r, 44 + 64 * fx3R(i, 7), .3 * s * Math.sin(Math.PI * f));
  }

  // 눈벽 고리: 눈 가까이에서 빠르게 도는 단단한 고리(바깥보다 훨씬 빠름)
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  for (let j = 0; j < 7; j++) {
    const rj = ER * (1.28 + .09 * j), a0 = -now * (3.2 - .25 * j) * K.speed + j * 1.7, len = .9 + .3 * (j % 3);
    ctx.strokeStyle = 'rgba(' + (j % 2 ? '205,175,255' : '190,230,255') + ',' + ((.5 - .04 * j) * s) + ')'; ctx.lineWidth = 5 - j * .4;
    ctx.beginPath(); ctx.arc(0, 0, rj, a0, a0 + len); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, rj, a0 + TAU / 2, a0 + TAU / 2 + len * .7); ctx.stroke();
  }
  ctx.restore();

  // 눈으로 빨려드는 바람 줄기: 나선을 따라 안쪽으로 가속하며 밝아지고 꼬리가 길어짐
  if (K.inflow > 0) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let i = 0, n = Math.round(130 * q * K.inflow); i < n; i++) {
      const f = (now * (.12 + .12 * fx3R(i, 8)) * K.speed + fx3R(i, 9)) % 1, base = fx3R(i, 10) * TAU, jit = (fx3R(i, 11) - .5) * .35, tail = .035 + .06 * (f * f);
      const pt = (ff) => { const u = 1 - Math.pow(Math.max(0, ff), 1.6), r = rr(u); return [Math.cos(base - now * om + u * SW + jit) * r, Math.sin(base - now * om + u * SW + jit) * r, u]; };
      const p0 = pt(f); if (p0[2] < .005) continue;
      const bright = Math.min(1, .25 + .95 * f), a = bright * s * Math.sin(Math.PI * Math.min(1, f * 1.15));
      ctx.strokeStyle = 'rgba(' + (i % 4 ? '228,246,255' : '218,190,255') + ',' + a + ')'; ctx.lineWidth = .9 + 2.6 * f;
      ctx.beginPath(); ctx.moveTo(p0[0], p0[1]);
      for (let j = 1; j <= 4; j++) { const p = pt(f - tail * j / 4); ctx.lineTo(p[0], p[1]); }
      ctx.stroke();
    }
    ctx.restore();
  }

  // 바깥에서 눈으로 오므라드는 충격파
  for (let i = 0; i < 3; i++) {
    const u = 1 - ((now * .5 + i / 3) % 1), r = ER + (maxR - ER) * u;
    ctx.strokeStyle = 'rgba(' + A + ',' + (.16 * s * Math.sin(Math.PI * (1 - u))) + ')'; ctx.lineWidth = 2 + 4 * (1 - u); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
  }
  // 바닥을 가르는 번개
  for (let j = 0, n = q < 1 ? 1 : 2; j < n; j++) {
    const f = bfxFlash(now, 1.3, j + 3); if (f.k <= 0) continue;
    const a = bfxNoise(f.seed, 2) * TAU;
    bfxBolt(Math.cos(a) * maxR * .92, Math.sin(a) * maxR * .92, Math.cos(a + .25) * ER * 1.6, Math.sin(a + .25) * ER * 1.6, f.seed, f.k * s, 40);
  }
  ctx.restore();
}

/* 즉사 범위(가로로 긴 점선 타원)는 기둥 아래에 가려지지 않게 기둥을 그린 뒤 한 번 더 또렷하게 그림 */
function fx3CoreRing(x, y, s, now, ER, mode){
  const lethal = mode === 'lethal', pal = fx2EyePal(mode), pulse = .5 + .5 * Math.sin(now * 4.2);
  ctx.save(); ctx.translate(x, y); ctx.scale(1, .6); ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = 'rgba(' + pal.a + ',' + ((lethal ? .55 : .3 + .2 * pulse) * s) + ')'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(0, 0, ER * 1.02, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([9, 7]); ctx.lineDashOffset = now * 34; ctx.strokeStyle = 'rgba(255,255,255,' + ((.6 + .3 * pulse) * s) + ')'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(0, 0, ER * 1.12, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  ctx.restore();
}

/* ==============================================================
   ② 중앙: 용오름 — 눈에서 하늘로 솟구치는 가늘고 빛나는 밧줄형 회오리 기둥
   반지름 rAt(u): 바닥은 나팔처럼 퍼진 물보라 치마 → 아주 가는 목 → 높은 곳(꼭대기)에서만 크게 퍼짐 (u = 0 바닥 ~ 1 꼭대기)
   몸통은 '원통 음영 + 위로 흐르는 줄무늬' 텍스처를 높이 조각마다 입혀서(가산 합성) 어두운 바닥 위에서도 환하게 빛남
   ============================================================== */
/* 기둥 텍스처: 가로는 원통 음영(가운데 밝고 가장자리 투명), 세로는 비스듬한 바람결 줄무늬(위아래로 이어 붙어도 끊김 없음) — 색별로 한 번만 만듦 */
function fx3SpoutTex(kind){
  const key = 'spout_' + kind; if (fx3Sprites[key]) return fx3Sprites[key];
  const C = { v: ['196,150,255', '240,226,255'], b: ['120,168,255', '214,236,255'], p: ['186,214,255', '255,255,255'] }[kind];
  const W = 64, T = 256, SH = 64, c = document.createElement('canvas'); c.width = W; c.height = T + SH; const g = c.getContext('2d');
  const hg = g.createLinearGradient(0, 0, W, 0);   // 가로 원통 음영
  hg.addColorStop(0, 'rgba(' + C[0] + ',0)'); hg.addColorStop(.1, 'rgba(' + C[0] + ',.38)'); hg.addColorStop(.32, 'rgba(' + C[0] + ',.62)'); hg.addColorStop(.5, 'rgba(' + C[1] + ',.92)'); hg.addColorStop(.68, 'rgba(' + C[0] + ',.62)'); hg.addColorStop(.9, 'rgba(' + C[0] + ',.38)'); hg.addColorStop(1, 'rgba(' + C[0] + ',0)');
  g.fillStyle = hg; g.fillRect(0, 0, W, T + SH);
  g.lineCap = 'round';
  for (let i = 0; i < 26; i++) {   // 바람결: 어두운 줄 + 밝은 줄 (세로로 타일링되게 위아래 한 바퀴씩 더 그림)
    const x0 = fx3R(i, 40) * W * 1.4 - W * .2, y0 = fx3R(i, 41) * T, sl = .55 + 1.1 * fx3R(i, 42), len = 30 + 80 * fx3R(i, 43), bright = i % 3 !== 0;
    for (let o = -1; o <= 1; o++) {
      g.strokeStyle = bright ? 'rgba(255,255,255,' + (.16 + .3 * fx3R(i, 44)) + ')' : 'rgba(10,8,40,' + (.2 + .22 * fx3R(i, 44)) + ')'; g.lineWidth = 1.2 + 3.4 * fx3R(i, 45);
      g.beginPath(); g.moveTo(x0, y0 + o * T); g.lineTo(x0 + len / sl * .5, y0 + o * T - len); g.stroke();
    }
  }
  const eg = g.createLinearGradient(0, 0, W, 0);   // 가장자리는 다시 부드럽게 지워 줄무늬가 윤곽 밖으로 번지지 않게
  eg.addColorStop(0, 'rgba(0,0,0,0)'); eg.addColorStop(.06, 'rgba(0,0,0,1)'); eg.addColorStop(.94, 'rgba(0,0,0,1)'); eg.addColorStop(1, 'rgba(0,0,0,0)');
  g.globalCompositeOperation = 'destination-in'; g.fillStyle = eg; g.fillRect(0, 0, W, T + SH);
  g.globalCompositeOperation = 'source-over'; g.clearRect(0, T, W, SH); g.drawImage(c, 0, 0, W, SH, 0, T, W, SH);   // 맨 위 SH 줄을 아래에 복사 → 이음매 없음
  return fx3Sprites[key] = c;
}

function fx3EyeSpout(x, y, s, now, q, ER0, H, mode, K){
  if (H < 24) return;
  const Z = K.spoutSize != null ? K.spoutSize : 1, ER = ER0 * Z;   // spoutSize: 용오름 기둥·눈벽 구름·물보라·파편 전체 크기 배율 (판정 범위 ER0 는 그대로)
  const TAU = Math.PI * 2, bsc = Math.sqrt(biyeonScale) * Z, pal = fx2EyePal(mode), up = K.rise, dir = -1, vb = bfxViewBox();
  const sq = (u) => .6 - .28 * u;                                                   // 눌림: 바닥은 지면과 같게, 위로 갈수록 납작
  const sway = (u) => (Math.sin(now * 1.1 + u * 3.2) * 26 + Math.sin(now * 2.3 + u * 7.1) * 8) * u * u * biyeonScale * Z * s * (.6 + .4 * K.spout);   // 밧줄처럼 휘는 가로 흔들림 (위쪽일수록 큼)
  const k = (.4 + .6 * s) * K.spout;
  // 반지름: 바닥 나팔(눈 구멍과 맞닿음) → 가는 목(ER 의 약 .2배) → 높은 곳에서만 퍼짐
  const rAt = (u) => ER * k * (.2 * (1 + .45 * u) + .62 * Math.exp(-u * H / (ER * k * .27)) + 1.5 * Math.pow(u, 6.5)) * (1 + .05 * Math.sin(now * 3.1 + u * 17));
  const cx = (u) => x + sway(u), cy = (u) => y - u * H, yt = y - H * .92;
  if (y - H > vb.h + 200 || y + ER * 2 < -80) return;   // 화면 밖이면 생략
  const Hs = Math.min(H, vb.h + 260);                      // 화면 위로 한참 벗어난 부분은 조각을 만들지 않음(그려도 안 보임)
  const un = Math.min(1, Hs / H);                           // 실제로 그리는 높이 비율

  // 밑동 녹아들기: 바닥에서 footH 까지 0 → 1 로 서서히 진해져 잘린 선이 생기지 않음
  const footH = Math.max(30, ER * k * .8), foot = (u) => { const t = Math.min(1, u * H / footH); return t * t * (3 - 2 * t); };
  const footGrad = (rgb, a) => { const g = ctx.createLinearGradient(0, y, 0, y - footH); g.addColorStop(0, 'rgba(' + rgb + ',0)'); g.addColorStop(.5, 'rgba(' + rgb + ',' + (a * .5) + ')'); g.addColorStop(1, 'rgba(' + rgb + ',' + a + ')'); return g; };

  /* ── 눈벽 구름 + 바닥 물보라 치마: 뒤쪽 절반은 기둥 뒤에, 앞쪽 절반은 기둥 앞에 ── */
  const skirt = (front) => {
    if (K.eyewall > 0) for (let i = 0, n = Math.round(26 * q * K.eyewall); i < n; i++) {   // 눈벽: 눈 둘레에서 솟아올라 바깥으로 말려 퍼지는 벽구름
      const a = i / n * TAU + dir * now * 1.2 * K.speed + fx3R(i, 12) * .3; if ((Math.sin(a) > 0) !== front) continue;
      const f = (now * (.1 + .08 * fx3R(i, 13)) * up + fx3R(i, 14)) % 1, rw = ER * (1.3 + .5 * f), z = f * H * .26, sz = (40 + 36 * fx3R(i, 15)) * (.6 + .9 * f) * bsc;
      fx3Puff(i % 3 ? 'cloud' : 'shade', x + Math.cos(a) * rw, y + Math.sin(a) * rw * .6 - z, sz, .42 * s * Math.sin(Math.PI * f));
      if (i % 3 === 0) { ctx.globalCompositeOperation = 'lighter'; fx3Puff('glow', x + Math.cos(a) * rw * .93, y + Math.sin(a) * rw * .6 - z, sz * .6, .2 * s * Math.sin(Math.PI * f)); ctx.globalCompositeOperation = 'source-over'; }
    }
    if (K.spray > 0) {   // 땅이 빨려 올라가며 일으키는 환한 물보라·흙먼지 (눈 가장자리에서 솟아 기둥 쪽으로 말려 올라감)
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0, n = Math.round(34 * q * K.spray); i < n; i++) {
        const a = i / n * TAU + dir * now * 2.6 * K.speed + fx3R(i, 16) * .5; if ((Math.sin(a) > 0) !== front) continue;
        const f = (now * (.34 + .22 * fx3R(i, 17)) * up + fx3R(i, 18)) % 1, rw = ER * (1.05 - .8 * f), z = Math.pow(f, .8) * H * .2 + 4, sz = (26 + 30 * fx3R(i, 19)) * (.55 + .8 * f) * bsc;
        fx3Puff(i % 3 ? 'spray' : 'dust', x + Math.cos(a) * rw + sway(f * .2), y + Math.sin(a) * rw * .6 - z, sz, .34 * s * Math.sin(Math.PI * f));
      }
      ctx.globalCompositeOperation = 'source-over';
    }
  };
  skirt(false);

  /* ── 바닥: 눈 구멍에서 기둥이 솟는 자리 — 환한 빛 웅덩이 + 땅을 때리며 퍼지는 충격 고리 ── */
  ctx.save(); ctx.translate(x, y); ctx.scale(1, .6); ctx.globalCompositeOperation = 'lighter';
  let bgl = ctx.createRadialGradient(0, 0, 0, 0, 0, ER * 1.15);
  bgl.addColorStop(0, 'rgba(225,210,255,' + (.34 * s) + ')'); bgl.addColorStop(.3, 'rgba(150,110,255,' + (.2 * s) + ')'); bgl.addColorStop(.7, 'rgba(100,80,220,' + (.08 * s) + ')'); bgl.addColorStop(1, 'rgba(90,80,220,0)');
  ctx.fillStyle = bgl; ctx.beginPath(); ctx.arc(0, 0, ER * 1.15, 0, TAU); ctx.fill();
  for (let i = 0; i < 3; i++) {   // 기둥 밑동에서 바깥으로 퍼지는 충격 고리
    const f = (now * .75 * up + i / 3) % 1, r = ER * (.3 + .85 * f);
    ctx.strokeStyle = 'rgba(' + (i % 2 ? '215,190,255' : '205,238,255') + ',' + (.5 * s * (1 - f)) + ')'; ctx.lineWidth = 2 + 5 * (1 - f); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
  }
  ctx.restore();

  /* ── 기둥 몸통 ── */
  const N = Math.max(12, Math.min(90, Math.round(Hs / 11))), Nu = un;   // 조각 수 (그리는 높이에 비례)
  const U = (i) => Math.pow(i / N, 1.3) * Nu;   // 밑동일수록 조각을 잘게
  // (1) 어두운 윤곽 음영: 밝은 몸통이 어두운 바닥·하늘에서 또렷하게 떠 보이도록
  ctx.beginPath(); ctx.moveTo(cx(0) - rAt(0) * 1.12, y);
  for (let i = 1; i <= N; i++) { const u = U(i); ctx.lineTo(cx(u) - rAt(u) * 1.14 - 3, cy(u)); }
  for (let i = N; i >= 0; i--) { const u = U(i); ctx.lineTo(cx(u) + rAt(u) * 1.14 + 3, cy(u)); }
  ctx.closePath(); ctx.fillStyle = footGrad('6,8,30', .5 * s); ctx.fill();
  // (2) 빛나는 원통 조각들: 높이마다 색이 보라 → 파랑 → 연한 하늘색으로 바뀌고, 줄무늬가 위로 흘러 올라감
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const texs = [fx3SpoutTex('v'), fx3SpoutTex('b'), fx3SpoutTex('p')], off = (now * 70 * up * K.speed) % 256;
  for (let i = 0; i < N; i++) {
    const um = U(i + .5), r = rAt(um), w = r * 2, yy = Math.round(y - U(i + 1) * H), hh = Math.round(y - U(i) * H) - yy, xc = cx(um);
    const srcH = hh * .853, sy = ((U(i + 1) * H * .853 - off) % 256 + 256) % 256;   // 높이 300px 마다 한 바퀴 도는 무늬 — 조각이 서로 이어져 가로 줄이 안 생김
    const pos = Math.min(1.999, um * 2.4), id = Math.floor(pos), t = pos - id, fade = Math.min(1, (1 - um) * 5) * foot(um);   // 꼭대기는 사라지듯 옅게
    ctx.globalAlpha = (1 - t) * .78 * s * fade; ctx.drawImage(texs[id], 0, sy, 64, srcH, xc - r, yy, w, hh);
    if (t > .02) { ctx.globalAlpha = t * .78 * s * fade; ctx.drawImage(texs[id + 1], 0, sy, 64, srcH, xc - r, yy, w, hh); }
  }
  ctx.globalAlpha = 1;
  // (3) 가장자리 림 라이트(두 가닥)와 축을 따라 번지는 빛무리
  for (const sd of [-1, 1]) {
    ctx.strokeStyle = footGrad(sd < 0 ? '190,225,255' : '215,190,255', .5 * s); ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.beginPath();
    for (let i = 0; i <= N; i++) { const u = U(i); i ? ctx.lineTo(cx(u) + sd * rAt(u) * .96, cy(u)) : ctx.moveTo(cx(u) + sd * rAt(u) * .96, cy(u)); }
    ctx.stroke();
  }
  for (let i = 0; i <= N; i += 2) { const u = U(i), r = rAt(u); fx3Puff('glow', cx(u), cy(u), r * 1.7 + 18, (.1 - .05 * u) * s); }   // 물기둥 둘레 부드러운 빛무리
  // 가운데 심지: 아래는 눈 색(보라·분홍), 위로 갈수록 흰색 — 가늘게 꼬이며 올라감
  const cg = ctx.createLinearGradient(0, y - Hs, 0, y); cg.addColorStop(0, 'rgba(255,255,255,0)'); cg.addColorStop(.5, 'rgba(235,245,255,' + (.6 * s) + ')'); cg.addColorStop(Math.max(.51, 1 - footH / Hs), 'rgba(' + pal.b + ',' + (.85 * s) + ')'); cg.addColorStop(1, 'rgba(' + pal.b + ',0)');
  ctx.strokeStyle = cg; ctx.lineCap = 'round'; ctx.lineWidth = 5 * bsc; ctx.beginPath();
  for (let i = 0; i <= N; i++) { const u = U(i), px = cx(u) + Math.sin(now * 3.4 - u * 22) * rAt(u) * .18; i ? ctx.lineTo(px, cy(u)) : ctx.moveTo(px, cy(u)); } ctx.stroke();
  // (4) 위로 흘러 올라가는 줄무늬 고리 — 높이가 계속 올라가며 앞쪽 호만 밝게
  const NR = Math.round(18 * (q < 1 ? .6 : 1));
  for (let i = 0; i < NR; i++) {
    const u = ((i / NR + now * .09 * up * K.speed) % 1) * Nu, rx = rAt(u) * 1.04, ry = rx * sq(u), a0 = dir * now * (6.4 - u * 3) * K.speed + fx3R(i, 20) * TAU, len = 2 + 1.5 * fx3R(i, 21), fade = Math.sin(Math.PI * u / Math.max(.01, Nu));
    const fr = Math.max(0, Math.sin(a0 + len / 2)) * .75 + .25;
    ctx.strokeStyle = (i % 3 ? 'rgba(220,244,255,' : 'rgba(228,205,255,') + (.7 * fr * fade * s) + ')'; ctx.lineWidth = (2.2 + 3.2 * fr) * (1 - u * .4);
    ctx.beginPath(); ctx.ellipse(cx(u), cy(u), rx, ry, 0, a0, a0 + len); ctx.stroke();
  }
  // (5) 위로 휘감아 오르는 나선 리본
  const SN = q < 1 ? 3 : 4, SEG = 34;
  for (let kk = 0; kk < SN; kk++) for (const front of [false, true]) {
    ctx.beginPath();
    for (let i = 0; i < SEG; i++) {
      const u0 = i / SEG * Nu, u1 = (i + 1) / SEG * Nu, ph = (u) => kk * TAU / SN + u * 9 + dir * now * 3.8 * K.speed, a0 = ph(u0), a1 = ph(u1);
      if ((Math.sin(a0) > 0) !== front) continue;
      ctx.moveTo(cx(u0) + Math.cos(a0) * rAt(u0) * 1.03, cy(u0) + Math.sin(a0) * rAt(u0) * sq(u0)); ctx.lineTo(cx(u1) + Math.cos(a1) * rAt(u1) * 1.03, cy(u1) + Math.sin(a1) * rAt(u1) * sq(u1));
    }
    ctx.strokeStyle = footGrad(kk % 2 ? '228,205,255' : '214,248,255', (front ? .85 : .2) * s); ctx.lineWidth = front ? 4 : 1.6; ctx.stroke();
  }
  // (6) 몸통 속 번개가 칠 때 기둥 전체가 환해짐
  const fl = bfxFlash(now, 2.1, 8); if (fl.k > 0) for (let i = 0; i <= N; i += 2) { const u = U(i); fx3Puff('glow', cx(u), cy(u), rAt(u) * 2.4 + 24, .3 * fl.k * s); }
  ctx.restore();

  // 뿌리: 지면의 바람결이 나선으로 감겨 들어오며 그대로 기둥 밑동으로 말려 올라감
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  for (let i = 0, n = q < 1 ? 10 : 16; i < n; i++) {
    const a0 = i / n * TAU + dir * now * 3.2 * K.speed, P = (t) => { const a = a0 + dir * t * 2.6, r = rAt(0) * (1.35 - .6 * t), u = t * t * t * footH / H; return [cx(u) + Math.cos(a) * r, cy(u) + Math.sin(a) * r * .6]; };
    let p = P(0);
    for (let j = 1; j <= 20; j++) {
      const t = j / 20, n1 = P(t);
      ctx.strokeStyle = (i % 2 ? 'rgba(228,205,255,' : 'rgba(214,244,255,') + (.38 * s * Math.sin(Math.PI * t)) + ')'; ctx.lineWidth = .6 + 2.2 * Math.sin(Math.PI * t);
      ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(n1[0], n1[1]); ctx.stroke(); p = n1;
    }
  }
  ctx.restore();

  /* ── 기류 입자(위로 치솟는 가는 줄) ── */
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  if (K.updraft > 0) for (let i = 0, n = Math.round(90 * q * K.updraft); i < n; i++) {
    const f = (now * (.15 + .22 * fx3R(i, 22)) * up + fx3R(i, 23)) % 1, h1 = fx3R(i, 24), rad = (.2 + .95 * h1);
    const P = (ff) => { const u = Math.pow(Math.max(0, ff), 1.45) * Nu, a = fx3R(i, 25) * TAU + dir * now * (3.6 - 2 * u) * K.speed + u * 6, r = rAt(u) * rad; return [cx(u) + Math.cos(a) * r, cy(u) + Math.sin(a) * r * sq(u), u]; };
    const p0 = P(f), p1 = P(f - .03 - .02 * f); if (p0[1] < -60 || p0[1] > vb.h + 60) continue;
    ctx.strokeStyle = 'rgba(' + (i % 5 === 0 ? '255,230,200' : i % 3 ? '225,248,255' : '215,185,255') + ',' + (s * Math.sin(Math.PI * f) * (.4 + .6 * h1)) + ')'; ctx.lineWidth = 1 + 1.8 * (1 - p0[2]);
    ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
  }
  ctx.restore();

  /* ── 휘말려 올라가는 파편(돌조각·나뭇조각·잎): 위로 갈수록 작아지고 바깥으로 흩어짐 ── */
  if (K.debris > 0) for (let i = 0, n = Math.round(18 * q * K.debris); i < n; i++) {
    const f = (now * (.07 + .09 * fx3R(i, 26)) * up + fx3R(i, 27)) % 1, u = Math.pow(f, 1.3) * Nu, a = fx3R(i, 28) * TAU + dir * now * (3.2 - 1.8 * u) * K.speed + u * 5, r = rAt(u) * (.8 + .6 * fx3R(i, 29)) * (1 + .9 * u * u);
    const px = cx(u) + Math.cos(a) * r, py = cy(u) + Math.sin(a) * r * sq(u); if (py < -40 || py > vb.h + 40 || px < -40 || px > vb.w + 40) continue;
    const sz = (3 + 6 * fx3R(i, 30)) * (1 - .55 * u) * bsc, al = s * Math.min(1, (.45 + .55 * (Math.sin(a) + 1) / 2) * 2 * Math.sin(Math.PI * f)), t = i & 3, rot = now * (4 + 5 * fx3R(i, 31)) + i;
    if (t === 0) fx2Leaf(px, py, sz * 1.2, rot, '#58b052', al);
    else { ctx.save(); ctx.translate(px, py); ctx.rotate(rot); ctx.globalAlpha = al; ctx.fillStyle = t === 1 ? '#7b756a' : '#6b4a26'; if (t === 1) ctx.fillRect(-sz, -sz * .6, sz * 2, sz * 1.2); else ctx.fillRect(-sz * 1.5, -1.3, sz * 3, 2.6); ctx.restore(); }
  }

  skirt(true);   // 앞쪽 눈벽 구름·물보라

  /* ── 기둥 속 번개 (꼭대기 구름 → 바닥) ── */
  for (let j = 0, n = q < 1 ? 1 : 2; j < n; j++) {
    const f = bfxFlash(now, 2.1, j + 8); if (f.k <= 0) continue;
    const o = (bfxNoise(f.seed, 3) - .5) * rAt(.3) * 1.2;
    bfxBolt(cx(Nu * .97) + o * .4, cy(Nu * .97), cx(0) + o, y, f.seed, f.k * s, 26);
  }

  /* ── 꼭대기: 올라온 공기가 퍼져 나가는 구름(유출) — 시계 반대로 돌며 바깥으로 풀려남 ── */
  if (K.spout > 0 && H > 120) {
    const rT = rAt(1);
    for (let i = 0, n = Math.round(22 * q); i < n; i++) {
      const f = (now * (.12 + .06 * fx3R(i, 32)) * up + fx3R(i, 33)) % 1, a = fx3R(i, 34) * TAU + dir * now * (1.5 - f * .7) * K.speed, r = rT * (.5 + 1.25 * f), sz = (52 + 50 * fx3R(i, 35)) * bsc * (.7 + .8 * f);
      fx3Puff(i % 3 ? 'cloud' : 'shade', cx(1) + Math.cos(a) * r, yt + Math.sin(a) * r * sq(1) - f * 34 * bsc, sz, .5 * s * Math.sin(Math.PI * f));
      if (i % 4 === 0) { ctx.globalCompositeOperation = 'lighter'; fx3Puff('glow', cx(1) + Math.cos(a) * r * .9, yt + Math.sin(a) * r * sq(1) - f * 34 * bsc, sz * .5, .16 * s * Math.sin(Math.PI * f)); ctx.globalCompositeOperation = 'source-over'; }
    }
  }
}

/* ==============================================================
   ③ 상승 기류(updraft)의 테두리 회오리 — 작은 용오름 여러 개
   예전 bfxTornado(어두운 원뿔 + 나선 고리) 대신, 폭풍의 눈 기둥과 같은 방식(원통 음영·바람결 텍스처, 가산 합성)으로
   밑동이 퍼진 가는 밧줄형 기둥을 그림: 밑동 빛 웅덩이 + 충격 고리 · 환한 물보라 · 위로 흐르는 줄무늬 · 휘감는 리본 · 기류 입자 · 꼭대기 구름
   (render-biyeon-fx.js drawBiyeonStorm 이 fx3UpActive() 일 때 bfxTornado 대신 fx3UpSpout 를 부름 · 설정 BIYEON_FX.updraft.spout)
   ============================================================== */
function fx3UpCfg(){ return (typeof BIYEON_FX !== 'undefined' && BIYEON_FX.updraft && BIYEON_FX.updraft.on && BIYEON_FX.updraft.spout && BIYEON_FX.updraft.spout.on) ? BIYEON_FX.updraft.spout : null; }
function fx3UpActive(){ return !!fx3UpCfg(); }
function fx3UpHeight(S){ const K = fx3UpCfg(); return K ? 108 * S * (K.height != null ? K.height : 3) : 108 * S; }   // 기둥 높이(화면 컬링용)
function fx3UpSpoutLive(x, y, S, t, ph, ctx){   // ctx 를 인자로 받음 → 화면이 아니라 미리 그려 두는 그림(캐시)에도 그릴 수 있음
  const K = fx3UpCfg(); if (!K || S <= .02) return;
  const fx3Puff = (kind, px, py, r, a) => { if (a <= .005) return; ctx.globalAlpha = Math.min(1, a); ctx.drawImage(fx3Blob(kind), px - r, py - r, r * 2, r * 2); ctx.globalAlpha = 1; };
  const q = (typeof fx2Q === 'function' ? fx2Q() : 1) * (BIYEON_FX.quality != null ? BIYEON_FX.quality : 1), TAU = Math.PI * 2, rise = K.rise != null ? K.rise : 1, gl = K.glow != null ? K.glow : 1;
  const Hh = fx3UpHeight(S), lav = (Math.floor(ph * 3) % 2) === 1, dir = -1;
  const sq = (u) => .6 - .26 * u, sway = (u) => Math.sin(t * 1.6 + ph + u * 3.4) * 9 * S * u * u + Math.sin(t * 2.9 + ph * 1.7 + u * 7) * 3 * S * u;
  const rAt = (u) => S * (7 * (1 + .55 * u) + 21 * Math.exp(-u * 19) + 20 * Math.pow(u, 5.2)) * (1 + .05 * Math.sin(t * 3.3 + ph + u * 15));
  const cx = (u) => x + sway(u), cy = (u) => y - u * Hh;
  ctx.save();
  // 밑동: 빛 웅덩이 + 땅을 때리며 퍼지는 충격 고리
  ctx.globalCompositeOperation = 'lighter';
  ctx.save(); ctx.translate(x, y); ctx.scale(1, .42);
  const bg = ctx.createRadialGradient(0, 0, 0, 0, 0, 52 * S);
  bg.addColorStop(0, lav ? 'rgba(228,205,255,' + (.5 * gl) + ')' : 'rgba(215,242,255,' + (.5 * gl) + ')'); bg.addColorStop(.45, lav ? 'rgba(150,110,255,' + (.2 * gl) + ')' : 'rgba(90,170,255,' + (.2 * gl) + ')'); bg.addColorStop(1, 'rgba(80,100,255,0)');
  ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(0, 0, 52 * S, 0, TAU); ctx.fill();
  for (let i = 0; i < 2; i++) { const f = (t * .8 * rise + ph * .3 + i / 2) % 1; ctx.strokeStyle = (lav ? 'rgba(220,196,255,' : 'rgba(200,240,255,') + (.55 * (1 - f)) + ')'; ctx.lineWidth = (1 + 3 * (1 - f)) * S; ctx.beginPath(); ctx.arc(0, 0, S * (12 + 40 * f), 0, TAU); ctx.stroke(); }
  ctx.restore();
  // 물보라(밑동에서 말려 올라감)
  for (let i = 0, n = q < 1 ? 3 : 5; i < n; i++) {
    const f = (t * (.5 + .3 * fx3R(i + ph * 7, 50)) * rise + fx3R(i + ph * 7, 51)) % 1, a = fx3R(i + ph * 7, 52) * TAU + dir * t * 3.4;
    fx3Puff(i % 2 ? 'spray' : 'glow', x + Math.cos(a) * S * 30 * (1 - .7 * f), y + Math.sin(a) * S * 14 * (1 - .7 * f) - f * Hh * .2, S * (14 + 14 * f), .45 * gl * Math.sin(Math.PI * f));
  }
  ctx.globalCompositeOperation = 'source-over';
  const N = q < 1 ? 16 : 28;   // 조각이 촘촘해야 윤곽이 계단처럼 안 보임
  // 어두운 윤곽(밝은 몸통이 떠 보이도록)
  ctx.beginPath(); ctx.moveTo(cx(0) - rAt(0) * 1.1, y);
  for (let i = 1; i <= N; i++) { const u = i / N; ctx.lineTo(cx(u) - rAt(u) * 1.12 - 1, cy(u)); }
  for (let i = N; i >= 0; i--) { const u = i / N; ctx.lineTo(cx(u) + rAt(u) * 1.12 + 1, cy(u)); }
  ctx.closePath(); ctx.fillStyle = 'rgba(8,10,36,.34)'; ctx.fill();
  // 빛나는 원통 조각(색은 보라 ↔ 파랑 계열을 기둥마다 달리), 줄무늬가 위로 흐름
  ctx.globalCompositeOperation = 'lighter';
  const texs = [fx3SpoutTex(lav ? 'v' : 'b'), fx3SpoutTex(lav ? 'b' : 'p'), fx3SpoutTex('p')], off = (t * 90 * rise + ph * 40) % 256;
  for (let i = 0; i < N; i++) {
    const um = (i + .5) / N, r = rAt(um), hh = Hh / N + 1, yy = y - (i + 1) / N * Hh, xc = cx(um), srcH = hh * .853 * (1 / Math.max(.35, S)) * .5, sy = ((((i + 1) / N * Hh) * .853 / Math.max(.35, S) * .5 - off) % 256 + 256) % 256;
    const pos = Math.min(1.999, um * 2.2), id = Math.floor(pos), tt = pos - id, fade = Math.min(1, (1 - um) * 4.5) * Math.min(1, .7 + um * 5);
    ctx.globalAlpha = (1 - tt) * .62 * fade; ctx.drawImage(texs[id], 0, sy, 64, srcH, xc - r, yy, r * 2, hh);
    if (tt > .02) { ctx.globalAlpha = tt * .62 * fade; ctx.drawImage(texs[id + 1], 0, sy, 64, srcH, xc - r, yy, r * 2, hh); }
  }
  ctx.globalAlpha = 1;
  // 림 라이트 + 빛무리 + 흰 심지
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  for (const sd of [-1, 1]) { ctx.strokeStyle = sd < 0 ? 'rgba(190,228,255,.5)' : 'rgba(220,196,255,.5)'; ctx.lineWidth = 1.6 * Math.max(.6, S); ctx.beginPath(); for (let i = 0; i <= N; i++) { const u = i / N; i ? ctx.lineTo(cx(u) + sd * rAt(u) * .96, cy(u)) : ctx.moveTo(cx(u) + sd * rAt(u) * .96, cy(u)); } ctx.stroke(); }
  for (let i = 0; i <= N; i += 3) { const u = i / N; fx3Puff('glow', cx(u), cy(u), rAt(u) * 1.9 + 10 * S, (.12 - .06 * u) * gl); }
  ctx.strokeStyle = 'rgba(255,255,255,' + (.6 * gl) + ')'; ctx.lineWidth = 2 * Math.max(.6, S); ctx.beginPath();
  for (let i = 0; i <= N; i++) { const u = i / N, px = cx(u) + Math.sin(t * 3.6 + ph - u * 20) * rAt(u) * .18; i ? ctx.lineTo(px, cy(u)) : ctx.moveTo(px, cy(u)); } ctx.stroke();
  // 위로 흘러 올라가는 줄무늬 고리 + 휘감는 리본
  for (let i = 0, nr = q < 1 ? 5 : 8; i < nr; i++) {
    const u = (i / nr + t * .16 * rise + ph * .13) % 1, rx = rAt(u) * 1.05, a0 = dir * t * (6.4 - u * 3) + fx3R(i + ph * 9, 53) * TAU, len = 2 + 1.4 * fx3R(i + ph * 9, 54), fr = Math.max(0, Math.sin(a0 + len / 2)) * .75 + .25;
    ctx.strokeStyle = (i % 3 ? 'rgba(220,244,255,' : 'rgba(228,205,255,') + (.75 * fr * Math.sin(Math.PI * u)) + ')'; ctx.lineWidth = (1 + 2.4 * fr) * Math.max(.6, S);
    ctx.beginPath(); ctx.ellipse(cx(u), cy(u), rx, rx * sq(u), 0, a0, a0 + len); ctx.stroke();
  }
  ctx.strokeStyle = lav ? 'rgba(228,205,255,.85)' : 'rgba(214,248,255,.85)'; ctx.lineWidth = 2.2 * Math.max(.6, S); ctx.beginPath();
  for (let i = 0, SEG = 22; i < SEG; i++) { const u0 = i / SEG, u1 = (i + 1) / SEG, a0 = u0 * 9 + dir * t * 4 + ph, a1 = u1 * 9 + dir * t * 4 + ph; if (Math.sin(a0) <= 0) continue; ctx.moveTo(cx(u0) + Math.cos(a0) * rAt(u0) * 1.03, cy(u0) + Math.sin(a0) * rAt(u0) * sq(u0)); ctx.lineTo(cx(u1) + Math.cos(a1) * rAt(u1) * 1.03, cy(u1) + Math.sin(a1) * rAt(u1) * sq(u1)); }
  ctx.stroke();
  // 솟구치는 기류 입자
  for (let i = 0, n = q < 1 ? 4 : 8; i < n; i++) {
    const f = (t * (.3 + .35 * fx3R(i + ph * 5, 55)) * rise + fx3R(i + ph * 5, 56)) % 1, u = Math.pow(f, 1.3), a = fx3R(i + ph * 5, 57) * TAU + dir * t * 4 + u * 6, r = rAt(u) * (.3 + .9 * fx3R(i + ph * 5, 58));
    const px = cx(u) + Math.cos(a) * r, py = cy(u) + Math.sin(a) * r * sq(u);
    ctx.strokeStyle = (i % 3 ? 'rgba(225,248,255,' : 'rgba(215,185,255,') + (Math.sin(Math.PI * f) * .85) + ')'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py + 8 + 10 * S); ctx.stroke();
  }
  // 꼭대기: 퍼져 나가는 구름 + 빛
  const rT = rAt(1);
  for (let i = 0, n = q < 1 ? 2 : 4; i < n; i++) {
    const f = (t * (.2 + .1 * i) * rise + i * .27 + ph * .1) % 1, a = fx3R(i + ph * 3, 59) * TAU + dir * t * 1.6, r = rT * (.4 + 1.1 * f), sz = S * (22 + 18 * fx3R(i, 60)) * (.7 + .8 * f);
    ctx.globalCompositeOperation = 'source-over'; fx3Puff(i % 2 ? 'cloud' : 'shade', cx(1) + Math.cos(a) * r, cy(.96) + Math.sin(a) * r * .3 - f * 14 * S, sz, .4 * Math.sin(Math.PI * f));
    ctx.globalCompositeOperation = 'lighter'; fx3Puff('glow', cx(1) + Math.cos(a) * r * .9, cy(.96) + Math.sin(a) * r * .3 - f * 14 * S, sz * .6, .16 * gl * Math.sin(Math.PI * f));
  }
  ctx.restore();
}

/* ----------------------------------------------------------------------------
   ★ 상승 기류 회오리 최적화: 기둥 하나는 조각 28개 · 고리 · 입자 · 구름 등 캔버스 명령이 150개 가까이 들고,
     띠 안에 기둥이 100개 넘게 서기 때문에 매 프레임 그대로 그리면 심하게 끊겼음.
     → 기둥을 (보라 · 파랑) 두 가지 색으로 짧은 반복 영상(프레임 그림)으로 미리 그려 두고, 화면에는 그림 한 장씩만 찍음.
       · 미리 그리기는 예고(warn) 시간(1.8초) 동안 프레임마다 조금씩 나눠서 함 (시전 순간에 몰려서 끊기지 않게)
       · 반복 이음매는 앞뒤를 섞어(크로스페이드) 티 나지 않게 함
   ---------------------------------------------------------------------------- */
const FX3_UC = { T: 2.4, X: .45, FPS: 20, vars: null, ready: false };
function fx3UcInit(){
  const K = fx3UpCfg(); if (!K) return null;
  const lowS = typeof lowSpec !== 'undefined' && lowSpec, SC = lowS ? .5 : .75, hgt = K.height != null ? K.height : 3;
  const AY = Math.ceil(108 * hgt + 90), W = 200, H = AY + 48, n = Math.round((FX3_UC.T + FX3_UC.X) * (lowS ? 14 : FX3_UC.FPS));
  FX3_UC.SC = SC; FX3_UC.AX = W / 2; FX3_UC.AY = AY; FX3_UC.W = W; FX3_UC.H = H; FX3_UC.n = n; FX3_UC.fps = n / (FX3_UC.T + FX3_UC.X); FX3_UC.height = hgt;
  FX3_UC.vars = [{ ph: .1, frames: [] }, { ph: .5, frames: [] }];   // ph .1 → 파랑 계열, ph .5 → 보라 계열 (fx3UpSpoutLive 의 lav 판정과 같음)
  FX3_UC.ready = false; return FX3_UC;
}
function fx3UcBuild(budgetMs){
  const C = FX3_UC.vars ? FX3_UC : fx3UcInit(); if (!C || C.ready) return;
  const t0 = performance.now();
  for (const v of C.vars) while (v.frames.length < C.n) {
    const i = v.frames.length, cv = document.createElement('canvas'); cv.width = Math.ceil(C.W * C.SC); cv.height = Math.ceil(C.H * C.SC);
    const g = cv.getContext('2d'); g.setTransform(C.SC, 0, 0, C.SC, 0, 0);
    fx3UpSpoutLive(C.AX, C.AY, 1, i / C.fps, v.ph, g);
    v.frames.push(cv);
    if (performance.now() - t0 > budgetMs) return;
  }
  C.ready = true;
}
function fx3UpPrewarm(budgetMs){ if (fx3UpActive()) fx3UcBuild(budgetMs != null ? budgetMs : 4); }   // drawBiyeonStorm 의 예고 단계에서 프레임마다 호출
function fx3UpSpout(x, y, S, t, ph){
  const K = fx3UpCfg(); if (!K || S <= .02) return;
  let C = FX3_UC; if (!C.ready) { fx3UcBuild(6); if (!C.ready) return; }   // 아직 덜 그렸으면 이번 프레임은 건너뜀
  const v = C.vars[(Math.floor(ph * 3) % 2) === 1 ? 1 : 0], tau = (((t + ph * 1.37) % C.T) + C.T) % C.T, f = tau * C.fps, i = Math.min(C.n - 1, Math.floor(f));
  const dw = C.W * S, dh = C.H * S, dx = x - C.AX * S, dy = y - C.AY * S;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  if (tau < C.X) {   // 반복 이음매: 끝 장면(T 이후 프레임)과 처음 장면을 섞음
    const w = tau / C.X, j = Math.min(C.n - 1, Math.floor((tau + C.T) * C.fps));
    ctx.globalAlpha = 1 - w; ctx.drawImage(v.frames[j], dx, dy, dw, dh);
    ctx.globalAlpha = w; ctx.drawImage(v.frames[i], dx, dy, dw, dh);
  } else { ctx.globalAlpha = 1; ctx.drawImage(v.frames[i], dx, dy, dw, dh); }
  ctx.restore();
}

/* ---------- 진입점: render-biyeon-fx.js drawBiyeonEyeFloor 가 호출 ---------- */
function fx3EyeFloor(x, y, s, now, q, ER, maxR, H, mode){
  const K = fx3Cfg(); if (!K) return;
  const Kq = Object.assign({ speed: 1, bands: 1, inflow: 1, dust: 1, spout: 1, rise: 1, updraft: 1, spray: 1, debris: 1, eyewall: 1, size: 1 }, K);
  const qq = q * (typeof BIYEON_FX !== 'undefined' && BIYEON_FX.quality != null ? BIYEON_FX.quality : 1);
  fx3EyeGround(x, y, s, now, qq, ER, maxR * Kq.size, mode, Kq);   // size: 나선 바닥 이펙트 크기 배율 (방 크기 제한 없이 바깥으로 넓어짐)
}
function fx3EyeColumn(x, y, s, now, q, ER, H, mode){
  const K = fx3Cfg(); if (!K) return;
  const Kq = Object.assign({ speed: 1, bands: 1, inflow: 1, dust: 1, spout: 1, rise: 1, updraft: 1, spray: 1, debris: 1, eyewall: 1, size: 1, spoutSize: 1 }, K);
  const qq = q * (typeof BIYEON_FX !== 'undefined' && BIYEON_FX.quality != null ? BIYEON_FX.quality : 1);
  fx3EyeSpout(x, y, s, now, qq, ER, H, mode, Kq);
  fx3CoreRing(x, y, s, now, ER, mode);
}
