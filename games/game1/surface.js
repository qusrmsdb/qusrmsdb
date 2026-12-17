/* ==============================================================
   surface.js — 지상 맵 「붉은 달의 폐허」 그리기 (설정: config.js SURFACE · 영역: world.js SURFACE_AREA · 포털: maps.js)
   · 바닥·폐허·묘비·죽은 나무·구멍은 처음 한 번만 큰 캔버스에 그려 두고 매 프레임 복사 (렉 방지)
   · 안개·불씨·어둠은 매 프레임 덧그림
   ============================================================== */
"use strict";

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

  g.fillStyle = '#171017'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 900; i++) oval(R(0, W), R(0, H), R(10, 70), R(6, 34), rnd() < .5 ? 'rgba(52,26,30,.22)' : 'rgba(6,3,9,.28)');   // 흙 얼룩
  for (let i = 0; i < 2600; i++) {   // 마른 풀
    const x = R(0, W), y = R(0, H); g.strokeStyle = 'rgba(125,62,58,' + R(.2, .55) + ')'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(-4, 4), y - R(4, 11)); g.stroke();
  }

  // 올라온 자리: 갈라진 구덩이 (장식)
  const hx = W / 2, hy = H / 2 - 60;
  for (let i = 0; i < 16; i++) {   // 뻗어 나가는 균열
    let a = i / 16 * 6.283 + R(-.15, .15), x = hx + Math.cos(a) * 190, y = hy + Math.sin(a) * 105;
    const pts = [[x, y]];
    for (let j = 0; j < 6; j++) { a += R(-.4, .4); x += Math.cos(a) * R(25, 60); y += Math.sin(a) * R(15, 40); pts.push([x, y]); }
    for (const [w, col] of [[9, 'rgba(0,0,0,.8)'], [2.5, 'rgba(210,35,30,.55)']]) {
      g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach(p => g.lineTo(p[0], p[1])); g.stroke();
    }
  }
  oval(hx, hy, 215, 122, '#2c1a1e'); oval(hx, hy, 195, 108, '#050205');
  const hg = g.createRadialGradient(hx, hy + 20, 5, hx, hy + 20, 180);
  hg.addColorStop(0, 'rgba(190,20,20,.65)'); hg.addColorStop(1, 'rgba(120,0,10,0)');
  oval(hx, hy + 12, 185, 96, hg);
  for (let i = 0; i < 70; i++) {   // 가장자리 바위 파편
    const a = R(0, 6.283), x = hx + Math.cos(a) * R(195, 250), y = hy + Math.sin(a) * R(110, 145), s = R(6, 19);
    path([[x - s, y + s * .4], [x - s * .4, y - s * .7], [x + s * .7, y - s * .4], [x + s, y + s * .4]], '#3a2a30');
    path([[x - s * .4, y - s * .7], [x + s * .7, y - s * .4], [x, y - s * .1]], '#6b3b3e');
  }

  const clear = (x, y) => Math.hypot(x - hx, (y - hy) * 1.6) > 300 && Math.hypot(x - hx, y - (H - 210)) > 150;
  const items = [];
  const add = (n, k) => { for (let i = 0, t = 0; i < n && t < n * 20; t++) { const x = R(70, W - 70), y = R(150, H - 70); if (!clear(x, y)) continue; items.push({ k, x, y, s: R(.7, 1.3) }); i++; } };
  add(75, 'grave'); add(22, 'tree'); add(14, 'pillar'); add(45, 'bone');
  items.sort((a, b) => a.y - b.y);
  for (const o of items) {
    g.save(); g.translate(o.x, o.y); g.scale(o.s, o.s);
    if (o.k === 'grave') {
      oval(5, 3, 22, 7, 'rgba(0,0,0,.5)'); g.rotate(R(-.18, .18));
      g.fillStyle = '#453b48'; g.beginPath(); g.moveTo(-14, 0); g.lineTo(-14, -24); g.arc(0, -24, 14, Math.PI, 0); g.lineTo(14, 0); g.fill();
      g.strokeStyle = 'rgba(235,70,60,.6)'; g.lineWidth = 2; g.beginPath(); g.arc(0, -24, 13, Math.PI * 1.1, Math.PI * 1.9); g.stroke();   // 달빛 테두리
      g.strokeStyle = '#19121c'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -30); g.lineTo(0, -12); g.moveTo(-7, -24); g.lineTo(7, -24); g.stroke();
    } else if (o.k === 'tree') {
      oval(12, 4, 44, 11, 'rgba(0,0,0,.5)');
      const branch = (x, y, a, len, w, d) => {
        const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
        g.strokeStyle = '#08050a'; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
        g.strokeStyle = 'rgba(190,45,45,.35)'; g.lineWidth = w * .22; g.beginPath(); g.moveTo(x + w * .25, y); g.lineTo(x2 + w * .25, y2); g.stroke();
        if (d > 0) { branch(x2, y2, a - R(.35, .8), len * .72, w * .62, d - 1); branch(x2, y2, a + R(.35, .8), len * .68, w * .58, d - 1); }
      };
      branch(0, 0, -Math.PI / 2 + R(-.15, .15), 46, 13, 3);
    } else if (o.k === 'pillar') {
      const h = R(30, 95);
      oval(10, 4, 30, 9, 'rgba(0,0,0,.5)');
      path([[-17, 0], [-17, -h], [-6, -h - 12], [2, -h + 2], [17, -h - 6], [17, 0]], '#3b3340');
      path([[9, 0], [9, -h - 2], [17, -h - 6], [17, 0]], '#70383c');
      g.strokeStyle = '#1c1520'; g.lineWidth = 2; for (let y = -18; y > -h; y -= 20) { g.beginPath(); g.moveTo(-17, y); g.lineTo(17, y); g.stroke(); }
    } else {
      g.strokeStyle = 'rgba(190,165,150,.55)'; g.lineWidth = 3; g.lineCap = 'round';
      g.beginPath(); g.moveTo(-9, -3); g.lineTo(8, 4); g.moveTo(-5, 5); g.lineTo(9, -4); g.stroke();
      if (rnd() < .4) { oval(14, 0, 6, 5.5, 'rgba(190,170,155,.7)'); oval(12, 0, 1.6, 1.8, '#140a0e'); oval(17, 0, 1.6, 1.8, '#140a0e'); }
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
  // 바닥에 비친 붉은 달빛 웅덩이
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const [u, v, r] of [[.5, .45, 420], [.18, .28, 250], [.82, .3, 290], [.27, .78, 270], [.74, .76, 240]]) {
    const x = A.x + A.w * u - cx + Math.sin(T * .25 + u * 9) * 18, y = A.y + A.h * v - cy;
    if (x < -r || x > vw + r || y < -r || y > vh + r) continue;
    const gr = ctx.createRadialGradient(x, y, 10, x, y, r);
    gr.addColorStop(0, 'rgba(150,14,22,' + (SURFACE.moonlight * (.34 + .03 * Math.sin(T * .8 + v * 7))) + ')'); gr.addColorStop(1, 'rgba(120,0,10,0)');
    ctx.fillStyle = gr; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.restore();
}

/* 화면 좌표: 어둠 · 안개 · 불씨 (main.js 가 월드를 다 그린 뒤 부름) */
function drawSurfaceSky(){
  if (!inSurface()) return;
  const T = performance.now() / 1000;
  const px = (player.x - camX) * zoom, py = (player.y - camY) * zoom;
  ctx.save();
  // 어둠: 플레이어 주변만 조금 밝게
  const dk = ctx.createRadialGradient(px, py, 90, px, py, Math.max(vw, vh) * .75);
  dk.addColorStop(0, 'rgba(5,0,8,' + SURFACE.dark * .25 + ')'); dk.addColorStop(1, 'rgba(5,0,8,' + SURFACE.dark + ')');
  ctx.fillStyle = dk; ctx.fillRect(0, 0, vw, vh);

  // 낮게 깔린 붉은 안개
  for (let i = 0, n = lowSpec ? 4 : 9; i < n; i++) {
    const r = 120 + i % 3 * 50, x = ((i * 263 + T * (9 + i % 4 * 4)) % (vw + r * 4)) - r * 2, y = vh * (.35 + (i * .173) % .6);
    ctx.save(); ctx.translate(x, y); ctx.scale(2, .45);
    const f = ctx.createRadialGradient(0, 0, 5, 0, 0, r);
    f.addColorStop(0, 'rgba(120,30,45,.13)'); f.addColorStop(1, 'rgba(120,30,45,0)');
    ctx.fillStyle = f; ctx.fillRect(-r, -r, r * 2, r * 2); ctx.restore();
  }
  // 떠오르는 불씨
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0, n = lowSpec ? 12 : 40; i < n; i++) {
    const x = (i * 197.3 + Math.sin(T * .6 + i) * 30) % vw, y = vh - ((i * 131.7 + T * (14 + i % 5 * 6)) % vh);
    ctx.fillStyle = 'rgba(255,' + (60 + i % 4 * 25) + ',50,' + (.35 + .25 * Math.sin(T * 3 + i)) + ')';
    ctx.beginPath(); ctx.arc(x, y, 1 + i % 3 * .6, 0, 6.3); ctx.fill();
  }
  ctx.restore();
}
