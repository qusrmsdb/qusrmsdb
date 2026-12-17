/* render-DarkRanger.js — 다크레인저 (정지 상태 / idle still)
 * 사용법: DarkRanger.draw(ctx, footX, footY, scale, opts)
 *   footX,footY : 발 사이 바닥 중심 좌표, scale : 1 = 440x600 기준 크기
 *   opts.shadow(기본 true), opts.flip(좌우반전)
 * DarkRanger.W / DarkRanger.H / DarkRanger.createSprite(scale) 제공
 * 로컬 좌표계: 440 x 600, 발 중심 (220, 565) */
(function (root) {
  const W = 440, H = 600, FX = 220, FY = 565;

  function rng(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function bbox(p) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const q of p) { a = Math.min(a, q[0]); b = Math.min(b, q[1]); c = Math.max(c, q[0]); d = Math.max(d, q[1]); } return [a, b, c, d]; }
  function path(ctx, p, r) {
    ctx.beginPath(); const n = p.length;
    if (!r) { ctx.moveTo(p[0][0], p[0][1]); for (let i = 1; i < n; i++) ctx.lineTo(p[i][0], p[i][1]); ctx.closePath(); return; }
    const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], s0 = m(p[n - 1], p[0]); ctx.moveTo(s0[0], s0[1]);
    for (let i = 0; i < n; i++) { const e = m(p[i], p[(i + 1) % n]); ctx.arcTo(p[i][0], p[i][1], e[0], e[1], r); }
    ctx.closePath();
  }
  function jag(p, amp, seed, n) {
    const r = rng(seed), o = []; n = n || 2;
    for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; o.push(a); for (let k = 1; k <= n; k++) { const t = k / (n + 1), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, d = (r() - .5) * 2 * amp; o.push([a[0] + dx * t - dy / l * d, a[1] + dy * t + dx / l * d]); } }
    return o;
  }
  function etch(ctx, q) {
    for (const [ox, col, w] of [[0, 'rgba(0,0,0,.6)', 1.2], [.9, 'rgba(215,220,230,.32)', .7]]) { ctx.save(); ctx.translate(ox, ox); ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.quadraticCurveTo(q[2], q[3], q[4], q[5]); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke(); ctx.restore(); }
  }

  /* 금속 판금: 겹침 그림자 + 그라데이션 + 반사 띠 + 사면 + 음각 테두리 + 흠집/핏자국 */
  function plate(ctx, pts, o) {
    o = o || {}; const R = o.r == null ? 3 : o.r, [x0, y0, x1, y1] = bbox(pts), P = () => path(ctx, pts, R);
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, o.c0 || '#8d9096'); g.addColorStop(.38, o.c1 || '#45474d'); g.addColorStop(1, o.c2 || '#121215');
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.65)'; ctx.shadowBlur = o.sh == null ? 7 : o.sh; ctx.shadowOffsetX = 1.5; ctx.shadowOffsetY = 3; P(); ctx.fillStyle = g; ctx.fill(); ctx.restore();
    ctx.save(); P(); ctx.clip(); ctx.lineJoin = 'round';
    const sp = ctx.createLinearGradient(x0, y0, x1, y1); sp.addColorStop(0, 'rgba(240,245,255,0)'); sp.addColorStop(.16, 'rgba(240,245,255,0)'); sp.addColorStop(.23, 'rgba(240,245,255,.34)'); sp.addColorStop(.3, 'rgba(240,245,255,0)'); sp.addColorStop(.62, 'rgba(180,190,210,0)'); sp.addColorStop(.7, 'rgba(180,190,210,.13)'); sp.addColorStop(.78, 'rgba(180,190,210,0)');
    ctx.fillStyle = sp; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    ctx.translate(-1.5, -1.5); P(); ctx.strokeStyle = 'rgba(220,225,235,.42)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.translate(3, 3); P(); ctx.strokeStyle = 'rgba(0,0,0,.62)'; ctx.lineWidth = 3.2; ctx.stroke(); ctx.translate(-1.5, -1.5);
    const w = x1 - x0, h = y1 - y0;
    if (w > 16 && h > 16 && o.trim !== false) { const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; ctx.save(); ctx.translate(cx, cy); ctx.scale(.78, .78); ctx.translate(-cx, -cy); P(); ctx.strokeStyle = 'rgba(0,0,0,.42)'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.translate(1.2, 1.2); P(); ctx.strokeStyle = 'rgba(215,220,230,.22)'; ctx.lineWidth = .9; ctx.stroke(); ctx.restore(); }
    const r = rng((o.seed || 1) * 977 + 13), n = o.scr == null ? 6 : o.scr;
    ctx.lineWidth = .6;
    for (let i = 0; i < n; i++) { const x = x0 + r() * w, y = y0 + r() * h, l = 4 + r() * 12, a = r() * 3.14; ctx.strokeStyle = 'rgba(205,210,220,.32)'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke(); if (r() > .6) { ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.moveTo(x + 1, y + 1); ctx.lineTo(x + 1 + Math.cos(a) * l * .7, y + 1 + Math.sin(a) * l * .7); ctx.stroke(); } }
    for (let i = 0; i < 18; i++) { const x = x0 + r() * w, y = y0 + r() * h; ctx.fillStyle = r() > .5 ? 'rgba(0,0,0,.18)' : 'rgba(190,195,205,.12)'; ctx.fillRect(x, y, .8 + r() * 1.6, .8 + r() * 1.6); }
    for (let i = 0; i < (o.blood == null ? 1 : o.blood); i++) { const x = x0 + r() * w, y = y0 + r() * h, q = 2 + r() * 7, gg = ctx.createRadialGradient(x, y, 0, x, y, q); gg.addColorStop(0, 'rgba(115,26,20,.6)'); gg.addColorStop(1, 'rgba(115,26,20,0)'); ctx.fillStyle = gg; ctx.fillRect(x - q, y - q, q * 2, q * 2); }
    const rs = ctx.createLinearGradient(x0, y0, x0, y1); rs.addColorStop(0, 'rgba(70,40,25,.0)'); rs.addColorStop(.7, 'rgba(60,35,20,.0)'); rs.addColorStop(1, 'rgba(70,40,25,.22)'); ctx.fillStyle = rs; ctx.fillRect(x0, y0, w, h);
    const og = ctx.createLinearGradient(x0, y1 - h * .4, x0, y1); og.addColorStop(0, 'rgba(0,0,0,0)'); og.addColorStop(1, 'rgba(0,0,0,.38)'); ctx.fillStyle = og; ctx.fillRect(x0, y0, w, h);
    ctx.restore();
    P(); ctx.strokeStyle = '#07070a'; ctx.lineWidth = o.lw || 1.5; ctx.lineJoin = 'round'; ctx.stroke();
  }
  function spike(ctx, x, y, tx, ty, w, k) {
    k = k == null ? .14 : k; const dx = tx - x, dy = ty - y, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, nx = -uy, ny = ux, h = w / 2;
    const b1 = [x + nx * h, y + ny * h], b2 = [x - nx * h, y - ny * h], tp = [tx + nx * l * k * .6, ty + ny * l * k * .6];
    const c1 = [x + ux * l * .55 + nx * (h * .5 + l * k), y + uy * l * .55 + ny * (h * .5 + l * k)], c2 = [x + ux * l * .55 + nx * (-h * .5 + l * k), y + uy * l * .55 + ny * (-h * .5 + l * k)];
    const S = () => { ctx.beginPath(); ctx.moveTo(b1[0], b1[1]); ctx.quadraticCurveTo(c1[0], c1[1], tp[0], tp[1]); ctx.quadraticCurveTo(c2[0], c2[1], b2[0], b2[1]); ctx.closePath(); };
    const g = ctx.createLinearGradient(x, y, tp[0], tp[1]); g.addColorStop(0, '#1d1d21'); g.addColorStop(.35, '#6d7076'); g.addColorStop(1, '#d5d8de');
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 3; ctx.shadowOffsetY = 1.5; S(); ctx.fillStyle = g; ctx.fill(); ctx.restore();
    ctx.save(); S(); ctx.clip(); ctx.beginPath(); ctx.moveTo(x + nx * h * .25, y + ny * h * .25); ctx.quadraticCurveTo((c1[0] + c2[0]) / 2, (c1[1] + c2[1]) / 2, tp[0], tp[1]); ctx.strokeStyle = 'rgba(235,240,250,.55)'; ctx.lineWidth = .8; ctx.stroke(); ctx.restore();
    S(); ctx.strokeStyle = '#06060a'; ctx.lineWidth = 1; ctx.lineJoin = 'round'; ctx.stroke();
  }
  function rivet(ctx, x, y, r) {
    r = r || 1.7; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fillStyle = '#8b8e94'; ctx.fill(); ctx.strokeStyle = '#050507'; ctx.lineWidth = .9; ctx.stroke();
    ctx.beginPath(); ctx.arc(x - r * .3, y - r * .3, r * .35, 0, 6.3); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fill();
  }
  function leather(ctx, pts, seed, c0, c1) {
    const [x0, y0, x1, y1] = bbox(pts), g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, c0 || '#6b4636'); g.addColorStop(1, c1 || '#23140f');
    path(ctx, pts, 2.5); ctx.fillStyle = g; ctx.fill();
    ctx.save(); path(ctx, pts, 2.5); ctx.clip(); const r = rng(seed || 3);
    for (let i = 0; i < 14; i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0); ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.lineWidth = .7; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + r() * 8 - 4, y + r() * 6); ctx.stroke(); }
    ctx.translate(-1, -1); path(ctx, pts, 2.5); ctx.strokeStyle = 'rgba(200,150,120,.25)'; ctx.lineWidth = 1.6; ctx.stroke(); ctx.restore();
    path(ctx, pts, 2.5); ctx.strokeStyle = '#0a0605'; ctx.lineWidth = 1.3; ctx.lineJoin = 'round'; ctx.stroke();
  }
  function strap(ctx, a, b, w, seed) {
    ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.strokeStyle = '#0a0605'; ctx.lineWidth = w + 2; ctx.stroke();
    ctx.strokeStyle = '#5b3a2b'; ctx.lineWidth = w; ctx.stroke();
    ctx.save(); ctx.translate(-.8, -.8); ctx.strokeStyle = 'rgba(190,140,110,.35)'; ctx.lineWidth = Math.max(1, w * .25); ctx.stroke(); ctx.restore();
    ctx.setLineDash([2, 5]); ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(a[0], a[1] + w * .3); ctx.lineTo(b[0], b[1] + w * .3); ctx.stroke(); ctx.setLineDash([]);
  }
  function buckle(ctx, x, y, w, h) {
    plate(ctx, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { c0: '#b0b3b9', c1: '#5a5c62', c2: '#202024', scr: 2, blood: 0, lw: 1.2 });
    ctx.fillStyle = '#0a0a0c'; ctx.fillRect(x + w * .3, y + h * .3, w * .4, h * .4); ctx.fillStyle = '#7b7e84'; ctx.fillRect(x + w * .46, y + 1, 1.6, h - 2);
  }
  let _mail = null;
  function mailPattern(ctx) {
    if (_mail) return _mail;
    const c = (typeof document !== 'undefined') ? document.createElement('canvas') : new OffscreenCanvas(8, 8); c.width = 8; c.height = 8;
    const m = c.getContext('2d'); m.fillStyle = '#121214'; m.fillRect(0, 0, 8, 8); m.lineWidth = 1;
    for (const [x, y] of [[2, 2], [6, 6], [6, -2], [-2, 6], [6, 2], [2, 6]]) { m.beginPath(); m.arc(x, y, 2.3, 0, 6.3); m.strokeStyle = '#5b5e65'; m.stroke(); m.beginPath(); m.arc(x, y, 2.3, 3.5, 5.2); m.strokeStyle = '#a2a5ab'; m.stroke(); }
    _mail = ctx.createPattern(c, 'repeat'); return _mail;
  }
  function mail(ctx, pts) {
    path(ctx, pts); ctx.fillStyle = mailPattern(ctx); ctx.fill();
    ctx.save(); path(ctx, pts); ctx.clip(); const [x0, y0, x1, y1] = bbox(pts), g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, 'rgba(0,0,0,.15)'); g.addColorStop(1, 'rgba(0,0,0,.7)'); ctx.fillStyle = g; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); ctx.restore();
    path(ctx, pts); ctx.strokeStyle = '#050506'; ctx.lineWidth = 1.2; ctx.stroke();
  }
  function cloth(ctx, pts, c0, c1, seed, folds) {
    const [x0, y0, x1, y1] = bbox(pts), g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, c0 || '#3b3835'); g.addColorStop(1, c1 || '#0c0c0d');
    path(ctx, pts); ctx.fillStyle = g; ctx.fill();
    ctx.save(); path(ctx, pts); ctx.clip(); const r = rng(seed || 5);
    for (let i = 0; i < (folds || 8); i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), l = 14 + r() * 40; ctx.strokeStyle = r() > .5 ? 'rgba(0,0,0,.4)' : 'rgba(150,145,140,.14)'; ctx.lineWidth = 1 + r() * 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + r() * 10 - 5, y + l / 2, x + r() * 12 - 6, y + l); ctx.stroke(); }
    ctx.restore(); path(ctx, pts); ctx.strokeStyle = '#050505'; ctx.lineWidth = 1.2; ctx.lineJoin = 'round'; ctx.stroke();
  }

  /* ───────── 파츠 ───────── */
  function drawCloak(ctx) {
    cloth(ctx, jag([[290, 118], [332, 134], [346, 190], [352, 250], [362, 300], [380, 330], [404, 338], [388, 352], [400, 392], [380, 388], [386, 430], [366, 420], [372, 470], [352, 440], [352, 486], [334, 436], [330, 470], [318, 420], [312, 360], [296, 320]], 3.2, 7, 2), '#47433f', '#0a0a0b', 11, 18);
    ctx.lineCap = 'round';
    [[318, 150, 336, 270, 365, 335], [324, 210, 342, 330, 372, 425], [314, 270, 328, 380, 340, 470]].forEach(l => { ctx.beginPath(); ctx.moveTo(l[0], l[1]); ctx.quadraticCurveTo(l[2], l[3], l[4], l[5]); ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 3; ctx.stroke(); ctx.translate(2, 0); ctx.strokeStyle = 'rgba(160,155,150,.13)'; ctx.lineWidth = 1.4; ctx.stroke(); ctx.translate(-2, 0); });
  }
  function drawQuiver(ctx) {
    const sh = [[272, 98], [281, 92], [290, 80], [300, 70], [310, 64], [322, 60]];
    const ends = [[290, 70], [299, 64], [308, 60], [316, 62], [324, 66], [312, 72]];
    ends.forEach((e, i) => {
      ctx.beginPath(); ctx.moveTo(278 + i * 2, 98); ctx.lineTo(e[0], e[1]); ctx.strokeStyle = '#1a1511'; ctx.lineWidth = 2.2; ctx.stroke();
      const dx = e[0] - (278 + i * 2), dy = e[1] - 98, l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, nx = -uy, ny = ux;
      const bx = e[0] - ux * 14, by = e[1] - uy * 14;
      path(ctx, [[bx, by], [bx + nx * 4 + ux * 6, by + ny * 4 + uy * 6], [e[0] + nx * 3, e[1] + ny * 3], [e[0] + ux * 5, e[1] + uy * 5], [e[0] - nx * 3, e[1] - ny * 3], [bx - nx * 4 + ux * 6, by - ny * 4 + uy * 6]]);
      ctx.fillStyle = '#17171a'; ctx.fill(); ctx.strokeStyle = '#4a4a52'; ctx.lineWidth = .7; ctx.stroke();
    });
    leather(ctx, [[260, 104], [292, 86], [304, 126], [272, 146]], 21, '#4b3226', '#150b08');
    strap(ctx, [264, 118], [298, 104], 5); rivet(ctx, 268, 124); rivet(ctx, 296, 106);
  }
  function drawBow(ctx) {
    const P = () => { ctx.beginPath(); ctx.moveTo(38, 64); ctx.bezierCurveTo(72, 92, 76, 128, 62, 160); ctx.bezierCurveTo(50, 190, 55, 225, 82, 262); ctx.bezierCurveTo(100, 285, 112, 300, 118, 322); ctx.bezierCurveTo(126, 352, 140, 385, 165, 410); ctx.bezierCurveTo(190, 432, 225, 445, 246, 486); };
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    P(); ctx.strokeStyle = '#0b0806'; ctx.lineWidth = 15; ctx.stroke();
    P(); ctx.strokeStyle = '#43342a'; ctx.lineWidth = 11.5; ctx.stroke();
    ctx.save(); ctx.translate(-1.6, -1.2); P(); ctx.strokeStyle = 'rgba(160,135,105,.55)'; ctx.lineWidth = 3.4; ctx.stroke(); ctx.restore();
    ctx.save(); ctx.translate(2.2, 1.8); P(); ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
    // 나뭇결
    const r = rng(77); ctx.lineWidth = .7; P(); ctx.save(); ctx.setLineDash([6, 9, 3, 12]); ctx.strokeStyle = 'rgba(20,12,8,.7)'; ctx.lineWidth = 1.2; ctx.stroke(); ctx.restore();
    // 손잡이 가죽 감김
    ctx.save(); ctx.beginPath(); ctx.moveTo(100, 276); ctx.bezierCurveTo(110, 292, 116, 304, 119, 326); ctx.strokeStyle = '#2a1812'; ctx.lineWidth = 15; ctx.stroke(); ctx.strokeStyle = '#6a4636'; ctx.lineWidth = 12; ctx.stroke(); ctx.setLineDash([2.5, 2.5]); ctx.strokeStyle = '#1a0e0a'; ctx.lineWidth = 12; ctx.stroke(); ctx.restore();
    // 마디 감김끈
    [[64, 150, 1], [56, 200, 0], [88, 268, 1], [130, 362, 1], [152, 398, 0]].forEach(([x, y, k], i) => { ctx.save(); ctx.translate(x, y); ctx.rotate(k ? .7 : -.5 + i * .2); leather(ctx, [[-8, -3], [8, -3], [8, 3], [-8, 3]], 30 + i, '#7a5642', '#26150f'); ctx.restore(); });
    // 뼈 가시
    [[60, 118, 40, 106, 7], [56, 170, 32, 160, 8], [58, 214, 34, 224, 8], [84, 262, 60, 262, 8], [119, 328, 84, 342, 10], [136, 378, 112, 396, 9], [165, 410, 128, 424, 10], [246, 486, 262, 505, 6], [38, 64, 16, 52, 7], [64, 100, 82, 84, 5]].forEach(s => { spike(ctx, s[0], s[1], s[2], s[3], s[4]); });
    ctx.lineCap = 'round';
    // 활시위
    ctx.beginPath(); ctx.moveTo(70, 100); ctx.lineTo(232, 452); ctx.strokeStyle = '#0b0b0b'; ctx.lineWidth = 1.6; ctx.stroke(); ctx.strokeStyle = 'rgba(220,215,200,.55)'; ctx.lineWidth = .6; ctx.translate(-.5, -.5); ctx.stroke(); ctx.translate(.5, .5);
  }
  function drawLegs(ctx) {
    // 왼다리(관객 기준 좌)
    plate(ctx, [[168, 366], [208, 366], [210, 412], [170, 416]], { seed: 3 });
    mail(ctx, [[176, 350], [204, 350], [206, 372], [174, 372]]);
    plate(ctx, [[166, 410], [208, 408], [212, 430], [190, 450], [166, 436]], { seed: 4, c0: '#a1a4aa' });
    spike(ctx, 190, 448, 188, 466, 8); spike(ctx, 168, 420, 154, 410, 7);
    plate(ctx, [[170, 446], [211, 444], [207, 492], [205, 522], [176, 522], [171, 492]], { seed: 5 });
    ctx.beginPath(); ctx.moveTo(190, 452); ctx.lineTo(188, 516); ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 2; ctx.stroke(); ctx.translate(1.4, 0); ctx.strokeStyle = 'rgba(210,215,225,.35)'; ctx.lineWidth = 1; ctx.stroke(); ctx.translate(-1.4, 0);
    spike(ctx, 171, 470, 156, 460, 7); spike(ctx, 172, 490, 158, 494, 6);
    strap(ctx, [170, 480], [210, 478], 5); buckle(ctx, 196, 474, 8, 9);
    leather(ctx, [[174, 514], [210, 514], [216, 540], [206, 548], [180, 536], [152, 546], [130, 552], [136, 540], [162, 528]], 41, '#3b2922', '#0d0807');
    plate(ctx, [[176, 508], [208, 508], [214, 534], [160, 556], [133, 553], [150, 538], [176, 526]], { seed: 6, scr: 6 });
    spike(ctx, 133, 553, 120, 558, 5); rivet(ctx, 188, 520);
    plate(ctx, [[146, 546], [176, 530], [186, 548], [150, 560]], { seed: 8, scr: 3, blood: 0 });
    // 오른다리
    plate(ctx, [[246, 372], [292, 374], [296, 404], [252, 410]], { seed: 9 });
    mail(ctx, [[252, 356], [284, 356], [286, 376], [252, 376]]);
    plate(ctx, [[252, 398], [298, 394], [302, 420], [278, 438], [254, 424]], { seed: 10, c0: '#a1a4aa' });
    spike(ctx, 300, 406, 314, 396, 8); spike(ctx, 278, 438, 280, 454, 8);
    plate(ctx, [[266, 432], [308, 430], [312, 480], [308, 522], [274, 522], [268, 482]], { seed: 11 });
    ctx.beginPath(); ctx.moveTo(288, 438); ctx.lineTo(290, 516); ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 2; ctx.stroke(); ctx.translate(1.4, 0); ctx.strokeStyle = 'rgba(210,215,225,.35)'; ctx.lineWidth = 1; ctx.stroke(); ctx.translate(-1.4, 0);
    spike(ctx, 309, 468, 326, 454, 8); spike(ctx, 310, 490, 324, 492, 7);
    strap(ctx, [268, 484], [310, 482], 5); buckle(ctx, 284, 478, 8, 9);
    plate(ctx, [[272, 516], [306, 516], [312, 540], [322, 562], [290, 566], [282, 546]], { seed: 12, scr: 6 });
    leather(ctx, [[284, 548], [316, 548], [322, 566], [290, 568]], 44, '#3b2922', '#0d0807'); spike(ctx, 322, 564, 334, 568, 5); rivet(ctx, 290, 524);
  }
  function drawBody(ctx) {
    // 허리 사슬 + 치마
    mail(ctx, [[176, 276], [262, 276], [262, 368], [176, 368]]);
    cloth(ctx, jag([[192, 276], [248, 276], [248, 322], [242, 366], [234, 344], [230, 392], [220, 352], [212, 384], [204, 340], [196, 372], [190, 330]], 1.8, 3, 1), '#34302d', '#0a0a0b', 15, 10);
    leather(ctx, [[164, 274], [194, 280], [197, 356], [172, 374], [160, 338]], 51, '#68443a', '#1d100c');
    leather(ctx, [[246, 280], [278, 274], [284, 348], [262, 368], [246, 356]], 52, '#68443a', '#1d100c');
    [[176, 296], [180, 322], [176, 346], [268, 296], [270, 322], [268, 344]].forEach(p => rivet(ctx, p[0], p[1], 1.9));
    [[185, 290], [185, 340], [255, 292], [255, 342]].forEach(p => rivet(ctx, p[0], p[1], 1.4));
    // 파우치
    leather(ctx, [[150, 262], [174, 258], [174, 302], [152, 304]], 61); strap(ctx, [152, 272], [174, 270], 3); rivet(ctx, 163, 282);
    leather(ctx, [[272, 262], [294, 266], [292, 296], [272, 292]], 62); rivet(ctx, 282, 278);
    // 단검 + 칼집
    ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(262, 280); ctx.lineTo(306, 360); ctx.strokeStyle = '#080505'; ctx.lineWidth = 10; ctx.stroke(); ctx.strokeStyle = '#3d2a22'; ctx.lineWidth = 7; ctx.stroke();
    plate(ctx, [[300, 352], [312, 372], [304, 362]], { scr: 0, blood: 0 }); ctx.beginPath(); ctx.moveTo(304, 352); ctx.lineTo(314, 372); ctx.strokeStyle = '#8a8d93'; ctx.lineWidth = 4; ctx.stroke();
    plate(ctx, [[248, 264], [268, 258], [270, 264], [250, 270]], { scr: 0, blood: 0 }); spike(ctx, 249, 267, 238, 276, 5);
    // 흉갑 하단 사슬 + 몸통
    mail(ctx, [[178, 150], [264, 150], [266, 262], [176, 262]]);
    plate(ctx, [[190, 226], [250, 226], [246, 242], [220, 254], [194, 242]], { seed: 20, c0: '#9ea1a7' });
    plate(ctx, [[196, 244], [244, 244], [238, 260], [220, 268], [202, 260]], { seed: 21 });
    plate(ctx, [[172, 162], [219, 158], [220, 206], [200, 226], [176, 206]], { seed: 22, c0: '#b0b3b9', scr: 7 });
    plate(ctx, [[221, 158], [268, 164], [266, 206], [244, 226], [221, 206]], { seed: 23, c0: '#b0b3b9', scr: 7 });
    ctx.beginPath(); ctx.moveTo(220, 160); ctx.lineTo(220, 228); ctx.strokeStyle = 'rgba(0,0,0,.65)'; ctx.lineWidth = 2; ctx.stroke();
    // 가슴 하이라이트
    [[198, 182], [244, 184]].forEach(([x, y]) => { const g = ctx.createRadialGradient(x, y, 1, x, y, 16); g.addColorStop(0, 'rgba(235,238,245,.45)'); g.addColorStop(1, 'rgba(235,238,245,0)'); ctx.fillStyle = g; ctx.fillRect(x - 16, y - 16, 32, 32); });
    etch(ctx, [178, 192, 198, 214, 217, 200]); etch(ctx, [264, 192, 244, 214, 224, 200]); etch(ctx, [198, 236, 220, 250, 242, 236]); etch(ctx, [202, 252, 220, 262, 238, 252]);
    etch(ctx, [180, 172, 196, 168, 214, 170]); etch(ctx, [262, 174, 246, 168, 228, 170]);
    // 대각 가죽띠
    strap(ctx, [194, 166], [266, 216], 7); strap(ctx, [172, 202], [258, 252], 6);
    buckle(ctx, 226, 190, 9, 10); buckle(ctx, 206, 220, 9, 10);
    // 허리 벨트
    leather(ctx, [[174, 252], [268, 252], [270, 270], [172, 270]], 71, '#74493a', '#251510');
    leather(ctx, [[172, 268], [270, 268], [270, 280], [172, 280]], 72, '#5a392d', '#1b0e0a');
    buckle(ctx, 210, 252, 20, 16); for (let x = 180; x < 266; x += 12) if (x < 204 || x > 232) rivet(ctx, x, 261, 1.5);
    strap(ctx, [236, 280], [240, 316], 5); buckle(ctx, 234, 296, 8, 8);
  }
  function drawArms(ctx) {
    // 왼팔(활 든 팔)
    mail(ctx, [[160, 180], [188, 184], [168, 250], [142, 244]]);
    plate(ctx, [[158, 178], [190, 182], [180, 222], [150, 218]], { seed: 31 });
    plate(ctx, [[132, 236], [158, 244], [170, 262], [146, 272], [128, 256]], { seed: 32, c0: '#a1a4aa' });
    spike(ctx, 130, 244, 112, 232, 9); spike(ctx, 138, 232, 128, 214, 8);
    plate(ctx, [[122, 244], [158, 250], [132, 300], [102, 288]], { seed: 33, scr: 8 });
    spike(ctx, 120, 250, 100, 240, 8); spike(ctx, 114, 262, 94, 258, 8); spike(ctx, 108, 276, 90, 276, 7);
    etch(ctx, [124, 256, 134, 272, 120, 288]); etch(ctx, [138, 256, 146, 270, 134, 288]);
    strap(ctx, [114, 270], [140, 262], 4);
    // 장갑 + 손가락
    leather(ctx, [[96, 284], [122, 282], [130, 300], [118, 314], [98, 308]], 34, '#2c2b30', '#09090a');
    plate(ctx, [[98, 286], [120, 284], [124, 294], [100, 298]], { seed: 35, scr: 2, blood: 0 });
    [[116, 300], [118, 308], [114, 316]].forEach((f, i) => { leather(ctx, [[f[0] - 12, f[1] - 3], [f[0] + 10, f[1] - 3], [f[0] + 12, f[1] + 3], [f[0] - 10, f[1] + 4]], 36 + i, '#3a393f', '#0a0a0b'); });
    // 오른팔(내린 팔)
    mail(ctx, [[274, 196], [304, 198], [306, 224], [278, 224]]);
    plate(ctx, [[270, 166], [308, 166], [312, 200], [272, 206]], { seed: 41 });
    plate(ctx, [[276, 206], [314, 206], [316, 224], [278, 226]], { seed: 42, c0: '#a1a4aa' }); spike(ctx, 314, 212, 330, 204, 8);
    plate(ctx, [[282, 224], [318, 222], [326, 262], [320, 304], [292, 304], [284, 264]], { seed: 43, scr: 8 });
    spike(ctx, 322, 232, 340, 212, 10); spike(ctx, 324, 252, 342, 240, 9); spike(ctx, 322, 272, 338, 268, 9);
    ctx.beginPath(); ctx.moveTo(300, 230); ctx.lineTo(302, 298); ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 2; ctx.stroke();
    etch(ctx, [292, 234, 296, 264, 294, 296]); etch(ctx, [310, 234, 314, 264, 310, 296]);
    strap(ctx, [284, 262], [322, 260], 4); strap(ctx, [286, 286], [320, 284], 4); rivet(ctx, 296, 262); rivet(ctx, 298, 285);
    // 손(발톱 장갑)
    leather(ctx, [[288, 302], [318, 302], [316, 326], [304, 338], [290, 326]], 45, '#2c2b30', '#09090a');
    plate(ctx, [[290, 304], [316, 304], [314, 316], [292, 316]], { seed: 46, scr: 2, blood: 0 });
    [[292, 330, 288, 344], [299, 334, 297, 350], [306, 334, 308, 349], [312, 328, 316, 340]].forEach(f => { spike(ctx, f[0], f[1], f[2], f[3], 4.5); });
  }
  function drawHead(ctx) {
    // 후드 외곽
    const hood = () => { ctx.beginPath(); ctx.moveTo(186, 108); ctx.bezierCurveTo(176, 70, 200, 44, 228, 46); ctx.bezierCurveTo(262, 48, 284, 78, 276, 116); ctx.bezierCurveTo(274, 132, 288, 146, 300, 160); ctx.lineTo(262, 172); ctx.lineTo(200, 172); ctx.bezierCurveTo(186, 152, 188, 130, 186, 108); ctx.closePath(); };
    const g = ctx.createLinearGradient(190, 46, 280, 170); g.addColorStop(0, '#4a4743'); g.addColorStop(.5, '#201f1e'); g.addColorStop(1, '#08080a');
    hood(); ctx.fillStyle = g; ctx.fill();
    ctx.save(); hood(); ctx.clip(); const r = rng(88);
    for (let i = 0; i < 12; i++) { const x = 190 + r() * 90, y = 50 + r() * 110; ctx.strokeStyle = r() > .5 ? 'rgba(0,0,0,.45)' : 'rgba(170,165,158,.14)'; ctx.lineWidth = 1 + r() * 2.2; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + r() * 12 - 6, y + 18, x + r() * 14 - 7, y + 36 + r() * 14); ctx.stroke(); }
    const sh = ctx.createRadialGradient(222, 56, 4, 222, 56, 60); sh.addColorStop(0, 'rgba(210,205,198,.28)'); sh.addColorStop(1, 'rgba(210,205,198,0)'); ctx.fillStyle = sh; ctx.fillRect(170, 40, 130, 100);
    ctx.restore(); hood(); ctx.strokeStyle = '#040404'; ctx.lineWidth = 1.6; ctx.stroke();
    // 해진 후드 가장자리
    path(ctx, [[274, 124], [284, 138], [278, 142], [292, 156], [282, 156], [296, 168], [270, 166]]); ctx.fillStyle = '#151414'; ctx.fill(); ctx.strokeStyle = '#030303'; ctx.stroke();
    path(ctx, [[182, 112], [188, 122], [183, 128], [190, 140], [182, 142], [192, 158], [196, 130]]); ctx.fillStyle = '#121211'; ctx.fill();
    // 얼굴 공동(어둠)
    const face = () => { ctx.beginPath(); ctx.moveTo(190, 86); ctx.bezierCurveTo(192, 70, 210, 64, 222, 72); ctx.bezierCurveTo(232, 84, 228, 112, 214, 126); ctx.bezierCurveTo(202, 130, 190, 116, 190, 86); ctx.closePath(); };
    const fg = ctx.createRadialGradient(212, 98, 2, 212, 98, 34); fg.addColorStop(0, '#000'); fg.addColorStop(1, '#0b0a0c'); face(); ctx.fillStyle = fg; ctx.fill();
    ctx.save(); face(); ctx.clip(); ctx.translate(-3, -3); face(); ctx.strokeStyle = 'rgba(0,0,0,.9)'; ctx.lineWidth = 8; ctx.stroke(); ctx.restore();
    // 마스크(복면 천)
    ctx.beginPath(); ctx.moveTo(191, 100); ctx.bezierCurveTo(204, 94, 220, 96, 228, 104); ctx.bezierCurveTo(226, 124, 216, 132, 204, 128); ctx.bezierCurveTo(194, 122, 191, 112, 191, 100); ctx.closePath();
    const mg = ctx.createLinearGradient(192, 96, 226, 130); mg.addColorStop(0, '#4b4a4e'); mg.addColorStop(1, '#1b1b1e'); ctx.fillStyle = mg; ctx.fill(); ctx.strokeStyle = '#050506'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(196, 108); ctx.quadraticCurveTo(210, 112, 224, 108); ctx.moveTo(198, 118); ctx.quadraticCurveTo(210, 122, 222, 118); ctx.stroke();
    ctx.strokeStyle = 'rgba(170,170,180,.2)'; ctx.beginPath(); ctx.moveTo(196, 104); ctx.quadraticCurveTo(210, 100, 224, 104); ctx.stroke();
    // 후드 앞 테두리
    ctx.beginPath(); ctx.moveTo(188, 120); ctx.bezierCurveTo(186, 80, 200, 62, 224, 64); ctx.bezierCurveTo(238, 70, 240, 100, 226, 128); ctx.strokeStyle = '#3a3633'; ctx.lineWidth = 3.4; ctx.stroke(); ctx.strokeStyle = '#050505'; ctx.lineWidth = .9; ctx.stroke();
  }
  function drawCowl(ctx) {
    cloth(ctx, [[182, 132], [214, 144], [246, 136], [264, 152], [252, 174], [222, 180], [194, 172], [178, 154]], '#4a4743', '#0d0d0e', 91, 9);
    ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(190, 150); ctx.quadraticCurveTo(222, 166, 252, 150); ctx.moveTo(200, 164); ctx.quadraticCurveTo(222, 174, 244, 164); ctx.stroke();
  }
  function drawPauldrons(ctx) {
    // 좌측
    plate(ctx, [[150, 152], [172, 134], [202, 142], [200, 170], [160, 174]], { seed: 51, c0: '#b0b3b9', scr: 7 });
    plate(ctx, [[152, 168], [200, 168], [196, 184], [156, 186]], { seed: 52 }); plate(ctx, [[156, 182], [194, 182], [190, 196], [160, 198]], { seed: 53, c0: '#7d8086' });
    spike(ctx, 152, 152, 138, 130, 11); spike(ctx, 154, 168, 136, 160, 9); spike(ctx, 157, 184, 142, 188, 8); spike(ctx, 176, 136, 176, 116, 9);
    etch(ctx, [158, 158, 178, 148, 198, 158]); etch(ctx, [158, 176, 176, 172, 196, 176]);
    [[168, 150], [186, 152], [176, 176]].forEach(p => rivet(ctx, p[0], p[1], 1.7));
    // 우측(큼)
    plate(ctx, [[246, 152], [270, 128], [304, 124], [322, 152], [314, 172], [256, 174]], { seed: 54, c0: '#b8bbc1', scr: 9, blood: 2 });
    plate(ctx, [[250, 168], [316, 168], [314, 188], [254, 190]], { seed: 55 }); plate(ctx, [[256, 184], [312, 184], [308, 204], [260, 206]], { seed: 56, c0: '#7d8086' });
    spike(ctx, 304, 127, 308, 106, 11); spike(ctx, 320, 150, 340, 138, 12); spike(ctx, 316, 176, 334, 172, 10); spike(ctx, 288, 126, 286, 108, 8);
    etch(ctx, [262, 176, 288, 170, 312, 178]); etch(ctx, [270, 196, 290, 192, 308, 198]); etch(ctx, [262, 160, 280, 150, 296, 142]);
    [[268, 146], [292, 140], [310, 150], [284, 178], [300, 196]].forEach(p => rivet(ctx, p[0], p[1], 1.8));
    ctx.beginPath(); ctx.moveTo(262, 150); ctx.quadraticCurveTo(286, 136, 312, 154); ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 1.8; ctx.stroke();
  }

  function draw(ctx, fx, fy, s, o) {
    o = o || {}; s = s || 1; ctx.save(); ctx.translate(fx, fy); ctx.scale(o.flip ? -s : s, s); ctx.translate(-FX, -FY);
    if (o.shadow !== false) { const g = ctx.createRadialGradient(FX, FY - 2, 4, FX, FY - 2, 110); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.save(); ctx.translate(FX, FY - 2); ctx.scale(1, .16); ctx.translate(-FX, -(FY - 2)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(FX, FY - 2, 110, 0, 6.3); ctx.fill(); ctx.restore(); }
    drawCloak(ctx); drawQuiver(ctx); drawBow(ctx);
    drawLegs(ctx); drawBody(ctx); drawArms(ctx); drawCowl(ctx); drawHead(ctx); drawPauldrons(ctx);
    ctx.restore();
  }
  function createSprite(scale) {
    scale = scale || 1; const c = document.createElement('canvas'); c.width = Math.ceil(W * scale); c.height = Math.ceil(H * scale);
    draw(c.getContext('2d'), FX * scale, FY * scale, scale, { shadow: false }); return c;
  }
  const API = { draw, createSprite, W, H, footX: FX, footY: FY };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.DarkRanger = API;
})(typeof window !== 'undefined' ? window : globalThis);
