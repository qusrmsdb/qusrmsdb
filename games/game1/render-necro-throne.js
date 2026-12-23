/* ==============================================================
   render-necro-throne.js — 네크로맨서의 왕좌 (2페이즈 스틱스 강)
   · 좌표: 네크로맨서 몸 중심이 원점 (바닥 y = 88 · 좌석 y 30~80 은 몸 위치 그대로). render-necro.js drawNecromancer 가 necroThrone() 을 부름.
   · 움직이지 않는 부분(돌기둥 · 날개 · 계단 · 등받이 장식)은 처음 한 번만 캔버스 2장에 구워 두고, 매 프레임은 그림 2장 + 빛 · 불꽃 · 영혼만 덧그림.
     뒤 그림(back) → 도는 후광 고리 → 앞 그림(front) → 불꽃 · 보석 빛 · 영혼 순서.
   ============================================================== */
"use strict";

const THRONE_BOX = { x: -460, y: -480, w: 920, h: 690 };   // 구워 두는 영역 (게임 좌표)
let throneCache = null;

function throneBake(Q){
  const mk = paint => {
    const c = document.createElement('canvas'); c.width = Math.ceil(THRONE_BOX.w * Q); c.height = Math.ceil(THRONE_BOX.h * Q);
    const g = c.getContext('2d'); g.scale(Q, Q); g.translate(-THRONE_BOX.x, -THRONE_BOX.y); g.lineJoin = 'round'; g.lineCap = 'round';
    paint(g, throneKit(g)); return c;
  };
  return { Q, back: mk(throneBack), front: mk(throneFront) };
}

/* 그리기 도구 */
function throneKit(g){
  const INK = '#07050a';
  const lin = (x0, y0, x1, y1, ...stops) => { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c)); return gr; };
  const trace = pts => { g.beginPath(); pts.forEach(p => g.lineTo(p[0], p[1])); g.closePath(); };
  const poly = (pts, fill, line = INK, w = 2) => { trace(pts); g.fillStyle = fill; g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = w; g.stroke(); } };
  const path = (pts, col, w) => { g.beginPath(); pts.forEach(p => g.lineTo(p[0], p[1])); g.strokeStyle = col; g.lineWidth = w; g.stroke(); };
  const disc = (x, y, r, fill, line, w = 1.5) => { g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fillStyle = fill; g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = w; g.stroke(); } };
  const gold = (x0, x1) => lin(x0, 0, x1, 0, '#6e4c1c', '#f3d58a', '#a8792f', '#ffe7a8', '#7a5420');
  const skull = (x, y, r, horns) => {
    if (horns) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * r * .5, y - r * .55); g.quadraticCurveTo(x + s * r * 2, y - r * .7, x + s * r * 1.75, y - r * 2); g.quadraticCurveTo(x + s * r * 1.35, y - r * 1.15, x + s * r * .85, y - r * .05); g.closePath(); g.fillStyle = lin(x, y - r * 2, x, y, '#f2e7c6', '#6f6550'); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.2; g.stroke(); }
    const bone = lin(x - r, y - r, x + r, y + r * 1.3, '#eee3c4', '#b5a986', '#5f574a');
    poly([[x - r * .6, y + r * .4], [x + r * .6, y + r * .4], [x + r * .45, y + r * 1.25], [x - r * .45, y + r * 1.25]], bone, INK, 1.2);
    disc(x, y, r, bone, INK, 1.2);
    g.fillStyle = '#150d14'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * r * .4, y + r * .1, r * .28, r * .24, s * .35, 0, 6.3); g.fill(); }
    trace([[x, y + r * .35], [x - r * .14, y + r * .65], [x + r * .14, y + r * .65]]); g.fill();
    for (let i = -2; i <= 2; i++) path([[x + i * r * .17, y + r * .88], [x + i * r * .17, y + r * 1.2]], '#2a2028', Math.max(.6, r * .07));
  };
  const chain = (x0, y0, x1, y1, sag) => {
    const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 9);
    for (let i = 0; i <= n; i++) {
      const u = i / n, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u + Math.sin(Math.PI * u) * sag;
      const a = Math.atan2(y1 - y0 + Math.cos(Math.PI * u) * Math.PI * sag, x1 - x0);
      g.beginPath(); g.ellipse(x, y, 6.5, i % 2 ? 1.6 : 4, a, 0, 6.3); g.strokeStyle = '#0b0a0e'; g.lineWidth = 3.6; g.stroke(); g.strokeStyle = '#7d788c'; g.lineWidth = 1.5; g.stroke();
    }
  };
  return { INK, lin, trace, poly, path, disc, gold, skull, chain };
}

/* 뒤: 오벨리스크 4개 + 깃발 + 뼈 날개 */
function throneBack(g, K){
  const { INK, lin, poly, path, disc, gold, skull } = K;
  // 뼈 날개: 가시 끝을 이은 어두운 날개막 → 마디 있는 뼈대
  for (const s of [-1, 1]) {
    const root = [s * 80, -50], tips = [[334, -372], [420, -262], [414, -140], [356, -36], [268, 40]];
    g.beginPath(); g.moveTo(root[0], root[1]); g.lineTo(s * tips[0][0], tips[0][1]);
    for (let i = 1; i < tips.length; i++) g.quadraticCurveTo(s * (tips[i - 1][0] + tips[i][0]) * .34, (tips[i - 1][1] + tips[i][1]) / 2 + 6, s * tips[i][0], tips[i][1]);
    g.lineTo(s * 90, 60); g.closePath();
    g.fillStyle = lin(s * 80, 0, s * 420, -200, 'rgba(24,8,22,.95)', 'rgba(92,26,52,.85)', 'rgba(40,12,44,.6)'); g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke();
    tips.forEach(([tx, ty], i) => {
      const ex = s * (80 + (tx - 80) * .48), ey = -50 + (ty + 50) * .48 - 44 + i * 6;
      for (const [w, c] of [[13 - i, INK], [9 - i, '#8f856c'], [3, '#d9ceac']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(root[0], root[1] + i * 14); g.quadraticCurveTo(ex, ey, s * tx, ty); g.stroke(); }
      disc(s * (80 + (tx - 80) * .5), -50 + (ty + 50) * .5 - 20 + i * 5, 7 - i * .5, '#cfc4a2', INK);
      poly([[s * tx - 5 * s, ty - 4], [s * (tx + 24), ty - 20 + i * 4], [s * tx, ty + 7]], '#e6dbb8', INK, 1.2);
    });
  }
  // 흑요석 오벨리스크 (바깥 큰 것 · 안쪽 작은 것)
  for (const s of [-1, 1]) for (const [x, top, w, base] of [[s * 392, -286, 27, 134], [s * 186, -336, 18, 80]]) {
    poly([[x - w - 9, base], [x + w + 9, base], [x + w + 3, base - 20], [x - w - 3, base - 20]], lin(x - w, 0, x + w, 0, '#4b405e', '#2a2236', '#120e19'));
    poly([[x - w, base - 20], [x - w * .72, top + 40], [x, top + 40], [x, base - 20]], lin(0, top, 0, base, '#584c70', '#251e32', '#17121f'));
    poly([[x, base - 20], [x, top + 40], [x + w * .72, top + 40], [x + w, base - 20]], lin(0, top, 0, base, '#2c2440', '#14101d', '#0b0910'));
    for (const y of [top + 46, base - 44]) { const hw = w * (y < 0 ? .84 : 1.04); poly([[x - hw, y], [x + hw, y], [x + hw, y + 9], [x - hw, y + 9]], gold(x - hw, x + hw), INK, 1.2); }
    poly([[x - w * .9, top + 40], [x, top - 34], [x + w * .9, top + 40]], lin(x - w, 0, x + w, 0, '#6a5c86', '#2a2238', '#0e0b15'));
    path([[x, top - 34], [x, top + 40]], 'rgba(190,170,255,.35)', 1.2);
    skull(x, top + 70, w * .46, true);
    g.strokeStyle = 'rgba(130,255,200,.75)'; g.lineWidth = 1.8;   // 새겨진 룬
    for (let i = 0, y = top + 108; y < base - 56; i++, y += 30) { g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x + 6, y + (i % 2 ? 10 : 0)); g.lineTo(x - 6 + (i % 3) * 6, y + 18); g.moveTo(x, y - 2); g.lineTo(x, y + (i % 2 ? 8 : 18)); g.stroke(); }
  }
  // 바깥 오벨리스크 안쪽에 걸린 찢어진 깃발
  for (const s of [-1, 1]) {
    const x = s * 330, y = -138;
    path([[x - 34, y], [x + 34, y]], '#a8792f', 5); disc(x - 34, y, 5, '#f3d58a', INK); disc(x + 34, y, 5, '#f3d58a', INK);
    poly([[x - 28, y + 3], [x + 28, y + 3], [x + 26, y + 150], [x + 14, y + 128], [x + 4, y + 172], [x - 8, y + 134], [x - 18, y + 158], [x - 27, y + 138]], lin(x - 28, 0, x + 28, 0, '#4a0f22', '#8c1f38', '#3a0b1c', '#6d1830', '#2a0814'));
    path([[x - 22, y + 10], [x - 21, y + 126]], '#c79a4a', 1.6); path([[x + 22, y + 10], [x + 21, y + 126]], '#c79a4a', 1.6);
    disc(x, y + 54, 19, 'rgba(15,4,10,.55)', '#d9ae5c', 2); skull(x, y + 50, 10, true);
  }
}

/* 앞: 계단식 제단 · 등받이(첨탑 · 장미창 · 갈비뼈 · 금 장식) · 팔걸이 · 좌석 · 왕관 해골 */
function throneFront(g, K){
  const { INK, lin, poly, path, disc, gold, skull, chain } = K;
  // ── 5단 제단 (위에서 아래로 넓어짐): 윗면은 밝게, 앞면은 어둡게 ──
  [[150, 80, 92], [192, 92, 106], [238, 106, 123], [290, 123, 143], [346, 143, 168]].forEach(([w, y0, y1], i) => {
    poly([[-w, y0], [w, y0], [w + 14, y0 + 7], [-w - 14, y0 + 7]], lin(-w, 0, w, 0, '#2e2640', '#66597f', '#2e2640'));
    poly([[-w - 14, y0 + 7], [w + 14, y0 + 7], [w + 14, y1 + 3], [-w - 14, y1 + 3]], lin(0, y0, 0, y1, '#2b2338', '#110d18'));
    path([[-w - 12, y0 + 8], [w + 12, y0 + 8]], gold(-w, w), 2);
    g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 1.4;   // 돌 이음매
    for (let x = -w + (i % 2 ? 24 : 0); x <= w; x += 48) { g.beginPath(); g.moveTo(x, y0 + 10); g.lineTo(x, y1 + 2); g.stroke(); }
  });
  // 붉은 융단 (계단을 따라 흘러내림)
  poly([[-48, 80], [48, 80], [66, 124], [82, 172], [52, 162], [30, 178], [0, 166], [-30, 178], [-52, 162], [-82, 172], [-66, 124]], lin(-80, 0, 80, 0, '#35081a', '#8e1d38', '#b02a47', '#8e1d38', '#35081a'));
  for (const s of [-1, 1]) path([[s * 40, 82], [s * 56, 124], [s * 70, 164]], '#d9ae5c', 2.2);
  for (const [y, w] of [[92, 52], [106, 58], [123, 66], [143, 72]]) path([[-w, y + 4], [w, y + 4]], 'rgba(0,0,0,.45)', 3);
  g.strokeStyle = '#e0b864'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(0, 110); g.lineTo(17, 136); g.lineTo(0, 160); g.lineTo(-17, 136); g.closePath(); g.stroke(); disc(0, 135, 6, '#e0b864');
  // 제단 앞 해골 부조
  for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) skull(s * (112 + i * 58), 147, 9.5, false); skull(s * 318, 122, 11, true); }
  // 계단 양끝의 뼈 무더기
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 16; i++) { const x = s * (300 + rnd() * 72), y = 160 + rnd() * 20, a = rnd() * 3.14, dx = Math.cos(a) * 14, dy = Math.sin(a) * 6; path([[x - dx, y - dy], [x + dx, y + dy]], INK, 6); path([[x - dx, y - dy], [x + dx, y + dy]], '#b9ad8c', 3.4); }
    skull(s * 322, 165, 10, false); skull(s * 352, 171, 8, false); skull(s * 342, 154, 9, false);
  }
  // ── 불꽃 화로 받침 ──
  for (const s of [-1, 1]) {
    const x = s * 232;
    poly([[x - 26, 112], [x + 26, 112], [x + 17, 96], [x - 17, 96]], lin(x - 26, 0, x + 26, 0, '#5a4d72', '#2d2539', '#15111d'));
    poly([[x - 11, 96], [x - 8, 36], [x + 8, 36], [x + 11, 96]], lin(x - 11, 0, x + 11, 0, '#6a5c86', '#2d2539', '#100c18'));
    for (const y of [44, 66, 88]) poly([[x - 13, y], [x + 13, y], [x + 13, y + 6], [x - 13, y + 6]], gold(x - 13, x + 13), INK, 1);
    poly([[x - 36, 14], [x + 36, 14], [x + 22, 37], [x - 22, 37]], lin(x - 36, 0, x + 36, 0, '#7a6a98', '#3a3050', '#191422'));
    poly([[x - 40, 8], [x + 40, 8], [x + 36, 16], [x - 36, 16]], gold(x - 40, x + 40), INK, 1.4);
    skull(x, 24, 8, true);
  }
  // ── 등받이 바깥 틀: 겹첨탑 ──
  const spire = [[-112, 40], [-134, -156], [-112, -138], [-118, -250], [-80, -200], [-74, -306], [-42, -236], [-28, -318], [0, -392], [28, -318], [42, -236], [74, -306], [80, -200], [118, -250], [112, -138], [134, -156], [112, 40]];
  poly(spire, lin(-134, -300, 134, 40, '#6b5b88', '#362c4a', '#1c1628', '#0d0a13'), INK, 3);
  path(spire, 'rgba(180,155,240,.35)', 1.2);
  const inner = [[-90, 34], [-98, -150], [-76, -212], [-40, -224], [0, -300], [40, -224], [76, -212], [98, -150], [90, 34]];
  poly(inner, '#171120', gold(-98, 98), 4.5);
  const velvet = [[-76, 30], [-82, -142], [-60, -190], [-30, -206], [0, -262], [30, -206], [60, -190], [82, -142], [76, 30]];
  poly(velvet, lin(-82, 0, 82, 0, '#24060f', '#6a1530', '#8a1e3c', '#6a1530', '#24060f'), gold(-82, 82), 2);
  g.strokeStyle = 'rgba(232,190,110,.2)'; g.lineWidth = 1;   // 융단의 마름모 누빔
  g.save(); K.trace(velvet); g.clip();
  for (let i = -12; i <= 12; i++) { g.beginPath(); g.moveTo(i * 22 - 150, 40); g.lineTo(i * 22 + 150, -270); g.moveTo(i * 22 + 150, 40); g.lineTo(i * 22 - 150, -270); g.stroke(); }
  g.restore();
  // 장미창 (색유리)
  const RY = -178, RR = 52;
  disc(0, RY, RR + 9, '#171120', gold(-RR, RR), 5);
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * 6.2832, b = a + .5236;
    g.beginPath(); g.moveTo(0, RY); g.arc(0, RY, RR, a, b); g.closePath(); g.fillStyle = ['#5a1f7a', '#1d7a62', '#9a1f3e'][i % 3]; g.fill(); g.strokeStyle = '#d9ae5c'; g.lineWidth = 2; g.stroke();
    disc(Math.cos(a + .26) * RR * .74, RY + Math.sin(a + .26) * RR * .74, 8, ['#a85ad0', '#5affc0', '#ff5a78'][i % 3], '#d9ae5c', 1.5);
  }
  disc(0, RY, RR * .42, '#120d1a', gold(-22, 22), 3);
  // 갈비뼈 (좌우 4쌍)
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const y = 14 - i * 36;
    for (const [w, c] of [[8 - i * .5, INK], [5 - i * .4, '#c4b896'], [1.6, '#f1e7c8']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(s * 10, y - 6); g.quadraticCurveTo(s * 58, y - 30 - i * 3, s * (72 - i * 2), y + 12); g.stroke(); }
  }
  for (let y = 22; y > -112; y -= 14) disc(0, y, 6, '#c4b896', INK);   // 척추
  // 첨탑 끝 가시 · 금 구슬
  for (const [x, y] of [[0, -392], [74, -306], [118, -250], [134, -156]]) for (const s of x ? [-1, 1] : [1]) { disc(s * x, y, 6, gold(s * x - 6, s * x + 6), INK); poly([[s * x - 3, y - 6], [s * x, y - 24], [s * x + 3, y - 6]], '#f3d58a', INK, 1); }
  for (const s of [-1, 1]) { skull(s * 108, -154, 14, true); chain(s * 118, -250, s * 174, -270, 34); chain(s * 128, -140, s * 372, -232, 74); chain(s * 112, -10, s * 214, 14, 30); }
  // ── 좌석 · 팔걸이 ──
  poly([[-86, 26], [86, 26], [92, 40], [-92, 40]], lin(0, 26, 0, 40, '#a82c48', '#5a1028'));
  poly([[-92, 40], [92, 40], [98, 82], [-98, 82]], lin(0, 40, 0, 82, '#392e4c', '#16111f'));
  path([[-90, 40], [90, 40]], gold(-90, 90), 3); path([[-95, 76], [95, 76]], gold(-95, 95), 2);
  for (const x of [-60, -30, 30, 60]) disc(x, 58, 5, '#54e8b4', '#d9ae5c', 2);
  skull(0, 53, 13, true);
  for (const s of [-1, 1]) {
    poly([[s * 76, 84], [s * 80, 2], [s * 130, 2], [s * 122, 84]], lin(s * 76, 0, s * 130, 0, '#4a3e62', '#2a2238', '#120e1a'));
    for (const x of [92, 104, 116]) path([[s * x, 14], [s * x, 74]], 'rgba(0,0,0,.6)', 4);
    poly([[s * 66, -14], [s * 142, -14], [s * 136, 4], [s * 70, 4]], lin(0, -14, 0, 4, '#7c6c9c', '#2c2440'));
    path([[s * 67, -13], [s * 141, -13]], '#f3d58a', 2.2);
    for (let i = 0; i < 4; i++) path([[s * (132 + i * 3), -10 + i * 3], [s * (150 + i * 2), 6 + i * 6]], '#d9ceac', 3.6);   // 해골 손톱
    skull(s * 128, -30, 17, true);
  }
  // ── 왕관 해골 (꼭대기) ──
  skull(0, -392, 24, true);
  poly([[-28, -408], [-38, -444], [-18, -428], [0, -462], [18, -428], [38, -444], [28, -408]], gold(-38, 38), INK, 2);
  for (const [x, y] of [[-38, -444], [0, -462], [38, -444]]) disc(x, y, 4, '#ff4a62', INK, 1);
  // ── 초 ──
  for (const s of [-1, 1]) for (const [x, y, h] of THRONE_CANDLES) {
    poly([[s * x - 4, y], [s * x + 4, y], [s * x + 4, y - h], [s * x - 4, y - h]], lin(s * x - 4, 0, s * x + 4, 0, '#f4ead2', '#b7a98a'), INK, 1);
    path([[s * x + 2, y - h], [s * x + 2.5, y - h + 9]], '#fff6dd', 2.4);
  }
}
const THRONE_CANDLES = [[164, 92, 18], [178, 93, 11], [264, 123, 22], [278, 125, 13], [252, 124, 9]];

function necroThrone(){
  const T = performance.now() / 1000, low = typeof lowSpec !== 'undefined' && lowSpec, pulse = .6 + .4 * Math.sin(T * 2.4);
  const Q = low ? .8 : Math.min(2, Math.max(1, Math.ceil((window.devicePixelRatio || 1) * (typeof zoom === 'number' ? zoom : 1) * 2) / 2));
  if (!throneCache || throneCache.Q !== Q) throneCache = throneBake(Q);
  const B = THRONE_BOX;
  const glow = (x, y, r, rgb, a) => { if (low) return; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fill(); };
  const flame = (x, y, sc, seed) => {   // 영혼 불꽃 (청록 · 흰 심지)
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const [col, w, hh] of [['rgba(60,230,170,.85)', 1, 1], ['rgba(170,255,215,.9)', .62, .8], ['rgba(255,255,255,.9)', .3, .6]]) {
      const h = (62 + 16 * Math.sin(T * 7 + seed) + 8 * Math.sin(T * 13 + seed * 2)) * sc * hh, ww = 17 * sc * w, sw = Math.sin(T * 5 + seed) * 6 * sc;
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x - ww, y); ctx.quadraticCurveTo(x - ww * 1.1 + sw * .4, y - h * .55, x + sw, y - h); ctx.quadraticCurveTo(x + ww * 1.1 + sw * .4, y - h * .55, x + ww, y); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  };
  ctx.save();
  glow(0, 70, 460, '150,90,235', .34 * pulse);
  ctx.drawImage(throneCache.back, B.x, B.y, B.w, B.h);
  // 후광 고리 (등받이 뒤 · 서로 반대로 도는 두 겹)
  ctx.save(); ctx.translate(0, -180);
  ctx.strokeStyle = 'rgba(200,160,255,' + (.5 + .35 * pulse) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 160, 0, 6.3); ctx.stroke();
  ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(0, 0, 192, 0, 6.3); ctx.stroke();
  ctx.strokeStyle = 'rgba(130,255,200,' + (.45 + .3 * pulse) + ')'; ctx.setLineDash([3, 12]); ctx.lineWidth = 7; ctx.lineDashOffset = T * 18; ctx.beginPath(); ctx.arc(0, 0, 176, 0, 6.3); ctx.stroke();
  ctx.setLineDash([14, 6, 3, 6]); ctx.lineWidth = 3; ctx.lineDashOffset = -T * 26; ctx.beginPath(); ctx.arc(0, 0, 202, 0, 6.3); ctx.stroke();
  ctx.restore();
  ctx.drawImage(throneCache.front, B.x, B.y, B.w, B.h);
  // ── 살아 움직이는 빛 ──
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  glow(0, -178, 78, '190,110,255', .42 * pulse);
  glow(0, -398, 54, '255,70,70', .35 * pulse);
  for (const s of [-1, 1]) {
    glow(s * 232, -18, 130, '90,255,190', .34 * pulse);
    glow(s * 128, -28, 16, '255,70,70', .7 * pulse);
    glow(s * 392, -216, 40, '130,255,200', .35 * pulse);
    glow(s * 186, -266, 30, '130,255,200', .35 * pulse);
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(' + (200 + 55 * pulse | 0) + ',40,70,1)'; ctx.beginPath(); ctx.moveTo(0, -198); ctx.lineTo(14, -178); ctx.lineTo(0, -158); ctx.lineTo(-14, -178); ctx.closePath(); ctx.fill();   // 장미창의 붉은 보석
  ctx.fillStyle = 'rgba(255,215,215,.8)'; ctx.beginPath(); ctx.moveTo(0, -193); ctx.lineTo(6, -180); ctx.lineTo(0, -173); ctx.lineTo(-5, -181); ctx.closePath(); ctx.fill();
  for (const s of [-1, 1]) flame(s * 232, 9, 1.15, s * 1.7);
  let i = 0;
  for (const s of [-1, 1]) for (const [x, y, h] of THRONE_CANDLES) flame(s * x, y - h - 1, .2, i++ * 1.9);
  if (!low) {   // 떠도는 영혼
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let j = 0; j < 11; j++) {
      const a = T * (.5 + j % 3 * .12) + j * .57, rx = 260 + j % 3 * 45, x = Math.cos(a) * rx, y = -100 + Math.sin(a * 1.3) * 90 - j * 6 + Math.sin(T * 2 + j) * 8, z = Math.sin(a) > 0 ? 1 : .7;
      glow(x, y, 20 * z, '170,255,220', .55 * z);
      ctx.fillStyle = 'rgba(230,255,240,' + .8 * z + ')'; ctx.beginPath(); ctx.arc(x, y, 3.2 * z, 0, 6.3); ctx.fill();
      ctx.strokeStyle = 'rgba(170,255,220,' + .25 * z + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(a) * 20, y + 10); ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}
