/* ==============================================================
   surface.js — 지상 맵 「스틱스 강」 그리기 (설정: config.js SURFACE · 영역: world.js SURFACE_AREA · 포털: maps.js)
   · 위쪽은 저승으로 흐르는 검은 강(스틱스), 아래쪽은 강가의 차가운 기슭 — 나루터(부두) · 나룻배 · 묘비 · 부서진 기둥 · 죽은 나무 · 갈대 · 뼈
   · 강물 · 기슭 · 장식은 처음 한 번만 큰 캔버스에 그려 두고 매 프레임 복사 (렉 방지)
   · 물결 · 뱃등불 · 안개 · 떠도는 영혼 · 어둠은 매 프레임 덧그림
   · 강 안으로는 못 들어감 (main.js 가 styxShoreY 로 막음). 나루터 부두 위로는 걸어갈 수 있음.
   ============================================================== */
"use strict";

/* 강 기슭선 (지상 맵 안쪽 좌표 lx → 기슭의 y) — 그리기와 이동 제한이 같이 씀 */
const STYX = { dockX: SURFACE_AREA.w / 2, dockW: 30, dockLen: 95 };
const styxShoreLocal = lx => 340 + 40 * Math.sin(lx * .0042 + .6) + 22 * Math.sin(lx * .0125 + 2);
/* 월드 좌표 wx 에서 플레이어가 설 수 있는 가장 위쪽 y (main.js) — 부두 위는 강 쪽으로 더 나감 */
function styxShoreY(wx){
  const lx = wx - SURFACE_AREA.x, s = styxShoreLocal(lx);
  return SURFACE_AREA.y + (Math.abs(lx - STYX.dockX) < STYX.dockW ? s - STYX.dockLen + 12 : s + 14);
}

let surfaceImg = null;

function surfaceBuild(){
  const W = SURFACE_AREA.w, H = SURFACE_AREA.h;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const R = (a, b) => a + rnd() * (b - a);
  const oval = (x, y, rx, ry, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.3); g.fill(); };
  const path = (pts, col) => { g.fillStyle = col; g.beginPath(); pts.forEach(p => g.lineTo(p[0], p[1])); g.closePath(); g.fill(); };
  const shore = styxShoreLocal;
  const wide = W / 2200, big = W * H / (2200 * 1500);   // 넓어진 만큼 장식 수도 늘림
  const dockX = STYX.dockX, dockW = STYX.dockW, dockLen = STYX.dockLen;

  // ── 기슭 바닥: 차갑고 축축한 잿빛 흙 ──
  g.fillStyle = '#0f161a'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 900 * big; i++) oval(R(0, W), R(0, H), R(10, 70), R(6, 34), rnd() < .5 ? 'rgba(34,60,66,.22)' : 'rgba(3,8,12,.3)');   // 흙 얼룩
  for (let i = 0; i < 320 * big; i++) { const x = R(0, W), y = R(shore(x) + 30, H); oval(x, y, R(25, 90), R(8, 26), 'rgba(40,86,92,.10)'); }   // 젖은 자리
  for (let i = 0; i < 2600 * big; i++) {   // 시든 풀 (창백한 청록)
    const x = R(0, W), y = R(shore(x) + 20, H); g.strokeStyle = 'rgba(110,175,170,' + R(.15, .45) + ')'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(-4, 4), y - R(4, 11)); g.stroke();
  }
  for (let i = 0; i < 700 * big; i++) { const x = R(0, W), y = R(shore(x) + 30, H); oval(x, y, R(1.5, 5), R(1, 3), rnd() < .5 ? '#2a343a' : '#3b4950'); }   // 자갈

  // ── 강물: 위쪽 전체를 덮는 검은 물 ──
  const waterPath = () => { g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); for (let x = W; x >= 0; x -= 10) g.lineTo(x, shore(x)); g.closePath(); };
  waterPath();
  const wg = g.createLinearGradient(0, 0, 0, 400);
  wg.addColorStop(0, '#01060a'); wg.addColorStop(.55, '#051a20'); wg.addColorStop(1, '#0b3238');
  g.fillStyle = wg; g.fill();
  g.save(); waterPath(); g.clip();
  for (let i = 0; i < 520 * wide; i++) {   // 흐름 결
    const x = R(-60, W), y = R(40, 400), len = R(40, 190);
    g.strokeStyle = 'rgba(' + (rnd() < .5 ? '120,225,215' : '60,150,160') + ',' + R(.05, .15) + ')'; g.lineWidth = R(1, 2.4);
    g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + len * .3, y - R(3, 8), x + len * .7, y + R(3, 8), x + len, y); g.stroke();
  }
  for (let i = 0; i < 26 * wide; i++) {   // 물속에서 떠오르는 영혼의 빛
    const x = R(60, W - 60), y = R(70, 300), r = R(30, 90);
    const gr = g.createRadialGradient(x, y, 2, x, y, r); gr.addColorStop(0, 'rgba(150,255,225,.28)'); gr.addColorStop(1, 'rgba(90,220,200,0)');
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // 건너편 기슭: 안개 속 검은 절벽과 죽은 나무
  g.fillStyle = '#02070a'; g.beginPath(); g.moveTo(0, 0);
  for (let x = 0; x <= W; x += 20) g.lineTo(x, 34 + 22 * Math.sin(x * .011) + 14 * Math.sin(x * .031 + 1) + R(-3, 3));
  g.lineTo(W, 0); g.closePath(); g.fill();
  for (let i = 0; i < 34 * wide; i++) {
    const x = R(20, W - 20), y = 44 + 22 * Math.sin(x * .011) + 14 * Math.sin(x * .031 + 1), h = R(26, 58);
    g.strokeStyle = '#010507'; g.lineWidth = R(2, 4); g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(-3, 3), y - h);
    g.moveTo(x, y - h * .55); g.lineTo(x + R(10, 22), y - h * .85); g.moveTo(x, y - h * .4); g.lineTo(x - R(10, 20), y - h * .75); g.stroke();
  }
  const fb = g.createLinearGradient(0, 20, 0, 150); fb.addColorStop(0, 'rgba(120,190,190,.0)'); fb.addColorStop(1, 'rgba(120,190,190,.16)');
  g.fillStyle = fb; g.fillRect(0, 20, W, 140);   // 먼 곳의 안개
  g.restore();

  // ── 기슭: 젖은 흙띠 + 물거품 선 ──
  for (const [off, w, col] of [[22, 46, 'rgba(8,16,20,.55)'], [10, 22, 'rgba(24,44,50,.6)']]) {
    g.strokeStyle = col; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); for (let x = 0; x <= W; x += 10) g.lineTo(x, shore(x) + off); g.stroke();
  }
  g.strokeStyle = 'rgba(170,240,230,.4)'; g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= W; x += 10) g.lineTo(x, shore(x) + 2); g.stroke();
  g.strokeStyle = 'rgba(170,240,230,.16)'; g.lineWidth = 8; g.beginPath(); for (let x = 0; x <= W; x += 10) g.lineTo(x, shore(x) - 4); g.stroke();
  for (let i = 0; i < 260 * wide; i++) { const x = R(0, W); oval(x, shore(x) + R(6, 34), R(2, 7), R(1.5, 4), rnd() < .5 ? '#2c383e' : '#46565d'); }   // 기슭 자갈

  // ── 나루터: 부두 + 나룻배 ──
  const ds = shore(dockX), dockTop = ds - dockLen;
  oval(dockX, ds + 16, dockW + 26, 11, 'rgba(0,0,0,.4)');
  g.fillStyle = '#2b2218'; g.fillRect(dockX - dockW, dockTop, dockW * 2, dockLen + 18);
  for (let y = dockTop + 4; y < ds + 14; y += 13) {   // 판자
    g.fillStyle = rnd() < .5 ? '#3d3022' : '#352a1d'; g.fillRect(dockX - dockW + 2, y, dockW * 2 - 4, 11);
    g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(dockX - dockW + 2, y + 10, dockW * 2 - 4, 2);
  }
  for (const sx of [-1, 1]) for (let y = dockTop + 6; y < ds; y += 38) {   // 말뚝
    const px = dockX + sx * (dockW + 3);
    oval(px, y + 4, 9, 4, 'rgba(0,0,0,.5)'); g.fillStyle = '#1c150e'; g.fillRect(px - 4, y - 16, 8, 20); oval(px, y - 16, 4.5, 2.4, '#4c3b28');
  }
  g.strokeStyle = 'rgba(190,230,220,.35)'; g.lineWidth = 2; g.beginPath(); g.ellipse(dockX, dockTop, dockW + 6, 6, 0, 0, 6.3); g.stroke();   // 부두 끝 물결
  // 나룻배 (부두 오른쪽 물 위, 한 척)
  const bx = dockX + 150, by = ds - 55;
  oval(bx, by + 22, 92, 13, 'rgba(0,0,0,.45)');
  path([[bx - 96, by - 4], [bx - 70, by + 22], [bx + 70, by + 22], [bx + 104, by - 12], [bx + 80, by - 6], [bx - 70, by - 8]], '#1b1510');
  path([[bx - 96, by - 4], [bx - 70, by + 22], [bx + 70, by + 22], [bx + 104, by - 12], [bx + 80, by + 8], [bx - 66, by + 6]], '#2a2017');
  g.strokeStyle = '#4a3a28'; g.lineWidth = 2; g.beginPath(); g.moveTo(bx - 94, by - 3); g.lineTo(bx + 100, by - 11); g.stroke();
  g.strokeStyle = '#120d09'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(bx + 100, by - 12); g.lineTo(bx + 100, by - 54); g.stroke();   // 뱃머리 기둥 (등불은 매 프레임)
  g.beginPath(); g.moveTo(bx - 30, by + 6); g.lineTo(bx + 52, by - 70); g.stroke();   // 노
  oval(bx + 54, by - 71, 4, 9, '#120d09');
  g.strokeStyle = 'rgba(190,230,220,.3)'; g.lineWidth = 2; g.beginPath(); g.ellipse(bx, by + 22, 106, 10, 0, 0, 6.3); g.stroke();   // 배 둘레 물결
  g.strokeStyle = '#2a2017'; g.lineWidth = 3; g.beginPath(); g.moveTo(dockX + dockW, ds - 40); g.quadraticCurveTo(dockX + 80, ds - 40, bx - 80, by + 4); g.stroke();   // 밧줄

  // ── 장식 ──
  const A0 = SURFACE_AREA.baseH;
  const clear = (x, y) => Math.hypot(x - dockX, y - ds) > 150 && Math.hypot(x - W / 2, y - (A0 - 210)) > 150;
  const items = [];
  const add = (n, k, y0) => { for (let i = 0, t = 0; i < n && t < n * 30; t++) { const x = R(70, W - 70), y = R(Math.max(y0, 150), H - 70); if (y < shore(x) + 55 || !clear(x, y)) continue; items.push({ k, x, y, s: R(.7, 1.3) }); i++; } };
  add(Math.round(70 * big), 'grave', 0); add(Math.round(22 * big), 'tree', 0); add(Math.round(14 * big), 'pillar', 0); add(Math.round(45 * big), 'bone', 0);
  for (let i = 0; i < 90 * wide; i++) { const x = R(40, W - 40); if (Math.abs(x - dockX) < 60) continue; items.push({ k: 'reed', x, y: shore(x) + R(14, 40), s: R(.7, 1.3) }); }
  items.sort((a, b) => a.y - b.y);
  for (const o of items) {
    g.save(); g.translate(o.x, o.y); g.scale(o.s, o.s);
    if (o.k === 'grave') {
      oval(5, 3, 22, 7, 'rgba(0,0,0,.5)'); g.rotate(R(-.18, .18));
      g.fillStyle = '#3a4650'; g.beginPath(); g.moveTo(-14, 0); g.lineTo(-14, -24); g.arc(0, -24, 14, Math.PI, 0); g.lineTo(14, 0); g.fill();
      g.strokeStyle = 'rgba(130,235,215,.55)'; g.lineWidth = 2; g.beginPath(); g.arc(0, -24, 13, Math.PI * 1.1, Math.PI * 1.9); g.stroke();   // 영혼 빛 테두리
      g.strokeStyle = '#121a1f'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -30); g.lineTo(0, -12); g.moveTo(-7, -24); g.lineTo(7, -24); g.stroke();
    } else if (o.k === 'tree') {
      oval(12, 4, 44, 11, 'rgba(0,0,0,.5)');
      const branch = (x, y, a, len, w, d) => {
        const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
        g.strokeStyle = '#05090c'; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
        g.strokeStyle = 'rgba(120,220,205,.3)'; g.lineWidth = w * .22; g.beginPath(); g.moveTo(x + w * .25, y); g.lineTo(x2 + w * .25, y2); g.stroke();
        if (d > 0) { branch(x2, y2, a - R(.35, .8), len * .72, w * .62, d - 1); branch(x2, y2, a + R(.35, .8), len * .68, w * .58, d - 1); }
      };
      branch(0, 0, -Math.PI / 2 + R(-.15, .15), 46, 13, 3);
    } else if (o.k === 'pillar') {
      const h = R(30, 95);
      oval(10, 4, 30, 9, 'rgba(0,0,0,.5)');
      path([[-17, 0], [-17, -h], [-6, -h - 12], [2, -h + 2], [17, -h - 6], [17, 0]], '#323d46');
      path([[9, 0], [9, -h - 2], [17, -h - 6], [17, 0]], '#4d6c74');
      g.strokeStyle = '#141b21'; g.lineWidth = 2; for (let y = -18; y > -h; y -= 20) { g.beginPath(); g.moveTo(-17, y); g.lineTo(17, y); g.stroke(); }
    } else if (o.k === 'reed') {
      g.strokeStyle = 'rgba(8,14,12,.9)'; g.lineWidth = 2; g.lineCap = 'round';
      for (let j = 0; j < 5; j++) { const bx2 = (j - 2) * 4, h = R(24, 50); g.beginPath(); g.moveTo(bx2, 0); g.quadraticCurveTo(bx2 + R(-4, 4), -h * .6, bx2 + R(-9, 9), -h); g.stroke(); }
      g.strokeStyle = 'rgba(130,200,185,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-1, 0); g.lineTo(-2, -30); g.stroke();
    } else {
      g.strokeStyle = 'rgba(185,195,190,.5)'; g.lineWidth = 3; g.lineCap = 'round';
      g.beginPath(); g.moveTo(-9, -3); g.lineTo(8, 4); g.moveTo(-5, 5); g.lineTo(9, -4); g.stroke();
      if (rnd() < .4) { oval(14, 0, 6, 5.5, 'rgba(185,195,190,.65)'); oval(12, 0, 1.6, 1.8, '#0a1114'); oval(17, 0, 1.6, 1.8, '#0a1114'); }
    }
    g.restore();
  }
  g.strokeStyle = 'rgba(0,0,0,.75)'; g.lineWidth = 40; g.strokeRect(20, 20, W - 40, H - 40);
  return c;
}

/* 바닥 (render-ground.js drawGround 가 지상일 때 부름) */
function drawSurfaceGround(cx, cy){
  if (!surfaceImg) surfaceImg = surfaceBuild();
  const A = SURFACE_AREA, T = performance.now() / 1000;
  ctx.drawImage(surfaceImg, A.x - cx, A.y - cy);
  // 흐르는 물결 (강 위쪽 영역만)
  ctx.save(); ctx.lineCap = 'round';
  for (let i = 0, n = lowSpec ? 30 : 100; i < n; i++) {
    const lx = (i * 211 + T * (16 + i % 4 * 7)) % (A.w + 200) - 100, ly = 60 + (i * 97) % 260;
    if (ly > styxShoreLocal(lx) - 14) continue;
    const x = A.x + lx - cx, y = A.y + ly - cy, L = 34 + i % 5 * 12;
    if (x < -L || x > vw + L || y < -20 || y > vh + 20) continue;
    ctx.strokeStyle = 'rgba(150,240,228,' + (.12 + .1 * Math.sin(T * 1.6 + i)) + ')'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + L / 2, y + Math.sin(T * 2 + i) * 3, x + L, y); ctx.stroke();
  }
  ctx.restore();
  // 바닥에 비친 창백한 영혼 불빛 웅덩이
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const [u, v, r] of [[.5, .62, 420], [.18, .5, 250], [.82, .55, 290], [.27, .86, 270], [.74, .84, 240]]) {
    const x = A.x + A.w * u - cx + Math.sin(T * .25 + u * 9) * 18, y = A.y + A.baseH * v - cy;
    if (x < -r || x > vw + r || y < -r || y > vh + r) continue;
    const gr = ctx.createRadialGradient(x, y, 10, x, y, r);
    gr.addColorStop(0, 'rgba(40,150,150,' + (SURFACE.moonlight * (.22 + .03 * Math.sin(T * .8 + v * 7))) + ')'); gr.addColorStop(1, 'rgba(20,110,120,0)');
    ctx.fillStyle = gr; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // 나룻배 뱃머리 등불 (깜빡임)
  const ds = styxShoreLocal(STYX.dockX), lx = A.x + STYX.dockX + 150 + 100 - cx, ly = A.y + ds - 55 - 56 - cy, fl = .85 + .15 * Math.sin(T * 7) * Math.sin(T * 3.1);
  if (lx > -200 && lx < vw + 200 && ly > -200 && ly < vh + 200) {
    const r = 150 * fl, gr = ctx.createRadialGradient(lx, ly, 2, lx, ly, r);
    gr.addColorStop(0, 'rgba(170,255,210,.7)'); gr.addColorStop(.25, 'rgba(90,220,170,.3)'); gr.addColorStop(1, 'rgba(40,150,120,0)');
    ctx.fillStyle = gr; ctx.fillRect(lx - r, ly - r, r * 2, r * 2);
    ctx.fillStyle = '#eafff2'; ctx.beginPath(); ctx.arc(lx, ly, 4, 0, 6.3); ctx.fill();
  }
  ctx.restore();
}

/* 화면 좌표: 어둠 · 안개 · 영혼 (main.js 가 월드를 다 그린 뒤 부름) */
function drawSurfaceSky(){
  if (!inSurface()) return;
  const T = performance.now() / 1000;
  const px = (player.x - camX) * zoom, py = (player.y - camY) * zoom;
  ctx.save();
  // 어둠: 플레이어 주변만 조금 밝게
  const dk = ctx.createRadialGradient(px, py, 90, px, py, Math.max(vw, vh) * .75);
  dk.addColorStop(0, 'rgba(2,6,10,' + SURFACE.dark * .25 + ')'); dk.addColorStop(1, 'rgba(2,6,10,' + SURFACE.dark + ')');
  ctx.fillStyle = dk; ctx.fillRect(0, 0, vw, vh);

  // 강에서 피어오르는 차가운 안개
  for (let i = 0, n = lowSpec ? 4 : 9; i < n; i++) {
    const r = 120 + i % 3 * 50, x = ((i * 263 + T * (9 + i % 4 * 4)) % (vw + r * 4)) - r * 2, y = vh * (.35 + (i * .173) % .6);
    ctx.save(); ctx.translate(x, y); ctx.scale(2, .45);
    const f = ctx.createRadialGradient(0, 0, 5, 0, 0, r);
    f.addColorStop(0, 'rgba(110,190,195,.12)'); f.addColorStop(1, 'rgba(110,190,195,0)');
    ctx.fillStyle = f; ctx.fillRect(-r, -r, r * 2, r * 2); ctx.restore();
  }
  // 떠오르는 영혼의 불빛
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0, n = lowSpec ? 12 : 40; i < n; i++) {
    const x = (i * 197.3 + Math.sin(T * .6 + i) * 30) % vw, y = vh - ((i * 131.7 + T * (14 + i % 5 * 6)) % vh);
    ctx.fillStyle = 'rgba(' + (110 + i % 4 * 25) + ',255,' + (215 - i % 3 * 20) + ',' + (.3 + .25 * Math.sin(T * 3 + i)) + ')';
    ctx.beginPath(); ctx.arc(x, y, 1 + i % 3 * .6, 0, 6.3); ctx.fill();
  }
  ctx.restore();
}
