/* ==============================================================
   render-necro-art.js — 네크로맨서 본체 그림 (necroArt: 그림 좌표 864x1152 버퍼에 그리는 부분)
   (render-necro.js 를 쪼갠 파일 · render-monsters.js 의 ART_TOP 뒤, render-necro.js 앞에 로드)
   ============================================================== */
"use strict";

const NECRO_FOOT = typeof NECROMANCER !== 'undefined' ? NECROMANCER.footY : 82 / 46;   // m.y(발 밑 = 타격 지점)에서 몸통 한가운데까지 = r × 이 값
ART_TOP.necromancer = 3.9 + NECRO_FOOT;   // 발 밑에서 머리(낫 끝) 꼭대기까지 = r × 이 값 → 체력바·데미지 글자 위치

/* ---------- 보스 그림 (그림 좌표 864x1152, 바깥 이름과 겹치지 않게 통째로 감쌈) ---------- */
let necroEyePx = null;   // 그림 버퍼 안의 두 눈 위치
const necroArt = (() => {
  const TAU = Math.PI * 2;
  const LINE = '#0b0810';
  let g, S = 1, grain, live = false;

  // ───── 기본 도구 ─────
  let seed = 1;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const R = (a, b) => a + rnd() * (b - a);
  const P = d => new Path2D(d);
  function lg(x1, y1, x2, y2, ...c) {
    const gr = g.createLinearGradient(x1, y1, x2, y2);
    c.forEach((v, i) => gr.addColorStop(i / (c.length - 1), v));
    return gr;
  }
  function line(d, col, w = 2, a = 1) {
    g.save(); g.globalAlpha *= a; g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round';
    g.stroke(typeof d === 'string' ? P(d) : d); g.restore();
  }
  function fill(d, col, a = 1) {
    g.save(); g.globalAlpha *= a; g.fillStyle = col; g.fill(typeof d === 'string' ? P(d) : d); g.restore();
  }
  function orb(x, y, rx, ry, rgb, a = 1, comp) {
    g.save(); if (comp) g.globalCompositeOperation = comp; g.translate(x, y); g.scale(rx, ry);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(.55, `rgba(${rgb},${a * .45})`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore();
  }
  const blur = (px, fn) => { if (live) return fn(); g.save(); g.filter = `blur(${px * S}px)`; fn(); g.restore(); };
  const glow = (col, px, fn) => { if (live) return fn(); g.save(); g.shadowColor = col; g.shadowBlur = px * S; fn(); g.restore(); };

  // 입체 채색: 바탕 → 안쪽 그림자 → 림 라이트 → 입자 질감 → 외곽선
  const MAT = {
    bone: ['#d6c79c', '#8e7d58', '#362c22', 'rgba(255,245,205,.75)'],
    boneD: ['#998a66', '#5b4f3a', '#1d1712', 'rgba(230,215,170,.45)'],
    iron: ['#6a6872', '#33313c', '#121017', 'rgba(190,190,215,.45)'],
    cloth: ['#4b3157', '#271b32', '#0d0912', 'rgba(170,125,200,.35)'],
    clothD: ['#2c1e37', '#171020', '#07050b', 'rgba(130,95,165,.3)'],
    blade: ['#d8ffe6', '#2b9b66', '#0b2a20', 'rgba(230,255,240,.9)'],
    gem: ['#7fe3ae', '#1d6346', '#07241a', 'rgba(210,255,230,.8)']
  };
  function solid(d, mat, o = {}) {
    const p = P(d), [hi, mid, lo, rim] = MAT[mat];
    const n = d.match(/-?\d*\.?\d+/g).map(Number), X = n.filter((_, i) => !(i % 2)), Y = n.filter((_, i) => i % 2);
    const x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y);
    g.save(); g.fillStyle = lg(x0, y0, x0 + (x1 - x0) * .45, y1, hi, mid, mid, lo); g.fill(p);
    g.clip(p);
    const depth = Math.min(10, Math.max(3, Math.min(x1 - x0, y1 - y0) * .2));
    blur(depth * .45, () => { g.translate(-depth * .35, -depth * .5); line(p, 'rgba(4,2,9,.85)', depth * 1.3); });
    g.save(); g.translate(1.3, 1.6); line(p, rim, 1.7); g.restore();
    g.globalCompositeOperation = 'overlay'; g.globalAlpha = o.grain ?? .55; g.fillStyle = grain;
    g.fillRect(x0, y0, x1 - x0, y1 - y0);
    g.restore();
    line(p, LINE, o.w ?? 1.9);
  }

  // 끝이 가늘어지는 띠 (3차 베지어)
  const bez = (c, t) => {
    const u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
    return [0, 1].map(i => k[0] * c[i] + k[1] * c[i + 2] + k[2] * c[i + 4] + k[3] * c[i + 6]);
  };
  function ribbon(c, width, col, a = 1, wave = 0, phase = 0) {
    const L = [], Rr = [];
    for (let i = 0; i <= 36; i++) {
      const t = i / 36, [x, y] = bez(c, t), [nx, ny] = bez(c, Math.min(1, t + .01)), [px, py] = bez(c, Math.max(0, t - .01));
      const len = Math.hypot(nx - px, ny - py) || 1, ox = -(ny - py) / len, oy = (nx - px) / len;
      const w = width * Math.pow(Math.sin(Math.PI * (t * .9 + .05)), 1.3) * (1 - t * .5) / 2;
      const s = Math.sin(t * 13 + phase) * wave * t;
      L.push([x + ox * (s + w), y + oy * (s + w)]); Rr.push([x + ox * (s - w), y + oy * (s - w)]);
    }
    g.save(); g.globalAlpha *= a; g.fillStyle = col; g.beginPath();
    L.concat(Rr.reverse()).forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill(); g.restore();
  }
  // 연기 다발: 흐린 몸체 + 가는 결
  function smoke(c, w, body, hi, a = 1) {
    blur(7, () => ribbon(c, w * 1.7, body, a * .5, w * .25, c[0]));
    blur(1.6, () => ribbon(c, w, body, a * .7, w * .3, c[1]));
    for (let i = 0; i < 7; i++) {
      const d = c.map(v => v + R(-w * .5, w * .5));
      blur(.6, () => ribbon(d, R(2, w * .28), i % 3 ? body : hi, a * R(.45, .85), R(3, w * .5), R(0, 6)));
    }
  }

  // 휘어진 뼈 가시: (x,y) 밑동 → (tx,ty) 끝, bend = 휨
  function spike(x, y, tx, ty, w = 9, bend = 0, mat = 'bone') {
    const dx = tx - x, dy = ty - y, l = Math.hypot(dx, dy) || 1, ox = -dy / l, oy = dx / l;
    const mx = x + dx * .5 + ox * bend, my = y + dy * .5 + oy * bend;
    const f = v => v.toFixed(1);
    solid(`M${f(x + ox * w)} ${f(y + oy * w)}Q${f(mx + ox * w * .5)} ${f(my + oy * w * .5)} ${f(tx)} ${f(ty)}Q${f(mx - ox * w * .5)} ${f(my - oy * w * .5)} ${f(x - ox * w)} ${f(y - oy * w)}Z`, mat, { w: 1.4 });
    line(`M${f(x)} ${f(y)}Q${f(mx)} ${f(my)} ${f(x + dx * .82)} ${f(y + dy * .82)}`, 'rgba(255,240,195,.35)', 1);
  }
  function crack(x, y, len, n = 3) {
    for (let k = 0; k < n; k++) {
      let px = x + R(-len, len) * .5, py = y + R(-len, len) * .5, d = `M${px} ${py}`;
      for (let i = 0; i < 4; i++) { px += R(-3, 4); py += R(1, len / 3); d += `L${px} ${py}`; }
      line(d, 'rgba(22,13,8,.65)', .9);
    }
  }
  function skull(x, y, s, eye) {
    g.save(); g.translate(x, y); g.scale(s, s);
    solid('M-19 -3C-23 -28 23 -28 19 -3L17 6L11 9L10 19L4 23L-4 23L-10 19L-11 9L-17 6Z', 'bone', { w: 1.3 });
    fill('M-14 -5Q-8 -9 -3 -2L-5 5Q-12 8 -14 1ZM14 -5Q8 -9 3 -2L5 5Q12 8 14 1ZM0 3L-3.5 11L0 9.5L3.5 11Z', '#150d0c');
    line('M-9 16Q0 13 9 16M-6 12L-6 21M-2 13L-2 22M2 13L2 22M6 12L6 21', '#1b120c', 1.1);
    line('M-16 -9Q-9 -14 -2 -7M16 -9Q9 -14 2 -7', '#efe0b4', 1.6, .8);
    line('M3 -22L1 -15L5 -11', '#2a1b10', .9);
    if (eye) for (const ex of [-8, 8]) orb(ex, 0, 5, 5, eye, 1);
    g.restore();
  }
  function chain(x1, y1, cx, cy, x2, y2, s = 1) {
    const n = Math.max(2, Math.ceil(Math.hypot(x2 - x1, y2 - y1) * 1.06 / (8.5 * s)));
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t;
      const x = u * u * x1 + 2 * u * t * cx + t * t * x2, y = u * u * y1 + 2 * u * t * cy + t * t * y2;
      const a = Math.atan2(u * (cy - y1) + t * (y2 - cy), u * (cx - x1) + t * (x2 - cx));
      const link = new Path2D(); link.ellipse(x, y, 6.6 * s, (i % 2 ? 1.6 : 4.2) * s, a, 0, TAU);
      line(link, LINE, 4.6 * s); line(link, '#565d55', 2.2 * s);
      g.save(); g.translate(-.6, -.9); line(link, '#c3cbb9', .6, .45); g.restore();
    }
  }
  function charm(x, y, s = 1, a = 0) {
    g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
    solid('M-5 -14L5 -14L11 0L4 6L0 18L-4 6L-11 0Z', 'iron');
    glow('#3dff8b', 10, () => solid('M0 -8L5 0L0 8L-5 0Z', 'gem', { w: 1 }));
    g.restore();
  }
  function rune(x, y, a, s, col, w = 1.5) {
    g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
    let d = `M${R(-4, -2)} -6L${R(-4, 4)} ${R(-2, 2)}L${R(-4, 4)} 6M${R(-4, 4)} -5L${R(2, 5)} ${R(-3, 3)}`;
    if (rnd() < .5) d += `M-4 ${R(-2, 4)}L4 ${R(-4, 2)}`;
    line(d, col, w); g.restore();
  }

  // ───── 배경 효과 ─────
  function vortex() {
    seed = 11;
    const cx = 702, cy = 258;
    orb(cx, cy, 150, 150, '190,8,20', .28);
    const pt = (an, r) => [Math.min(859, cx + Math.cos(an) * r), cy + Math.sin(an) * r * 1.06];
    const arm = (a, r0, r1, sw) => [...pt(a, r0), ...pt(a + sw * .33, r0 + (r1 - r0) * .55), ...pt(a + sw * .67, r1 * 1.02), ...pt(a + sw, r1)];
    for (let k = 0; k < 6; k++) {
      const a = k * TAU / 6 + .3, len = [172, 190, 165, 185, 150, 180][k];
      blur(3, () => ribbon(arm(a, 10, len, 2.7), 46, '#a80a16', .8, 4, k));
      blur(.8, () => ribbon(arm(a + .06, 14, len - 8, 2.6), 24, '#d8161c', .95, 3, k + 2));
      ribbon(arm(a - .14, 22, len + 4, 2.7), 9, '#5c020c', .95, 4, k + 1);
      ribbon(arm(a + .2, 26, len - 20, 2.4), 6, '#ff7a55', .9, 2, k);
      for (let i = 0; i < 6; i++) blur(.4, () => ribbon(arm(a + R(-.4, .45), R(20, 70), len + R(-30, 14), R(1.8, 3)), R(1.5, 6), i % 2 ? '#7d0610' : '#e4352c', R(.5, .95), R(2, 9), R(0, 6)));
    }
    for (let i = 0; i < 60; i++) {
      const a = R(0, TAU), r = R(125, 188), x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      if (x < 852 && x > 585) ribbon([x, y, x - 4, y + 4, x - 8, y + 6, x - R(6, 16), y + R(4, 14)], R(2, 5), '#96101a', R(.35, .85));
    }
    orb(cx, cy, 62, 62, '255,75,40', .9);
    glow('#ff3b14', 9, () => {
      for (const [rx, ry, r, a1, a2] of [[716, 292, 148, -2.0, -.55], [704, 268, 105, -2.95, -1.7], [690, 268, 108, -.85, 1.35], [712, 262, 58, -1.9, -.1]]) {
        for (let a = a1; a < a2; a += 17 / r) rune(rx + Math.cos(a) * r, ry + Math.sin(a) * r, a + Math.PI / 2, r < 70 ? .72 : 1.05, '#ffd08a', 1.8);
      }
    });
  }
  function halo() {
    seed = 5;
    const cx = 440, cy = 213, r = 122;
    for (let k = -4; k <= 4; k++) { // 큰 파편
      const a = -Math.PI / 2 + k * .41, big = k % 2 === 0;
      if (!big) continue;
      g.save(); g.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.rotate(a + Math.PI / 2);
      const h = k ? 31 : 43;
      glow('rgba(40,190,110,.7)', 7, () => solid(`M0 ${-h}L5 ${-h * .45}L13 -2L5 8L0 ${h * .65}L-5 8L-13 -2L-5 ${-h * .45}Z`, 'gem'));
      line(`M0 ${-h * .8}L0 ${h * .5}`, '#0a2c1e', 1.5);
      glow('#3dff8b', 6, () => line('M0 -10L6 0L0 10L-6 0Z', '#a4ffcd', 1.6));
      g.restore();
    }
    for (let a = -Math.PI * 1.17; a < .18; a += .205) { // 룬 석판
      const k = (a + Math.PI / 2) / .82;
      if (Math.abs(k - Math.round(k)) < .2) continue;
      g.save(); g.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.rotate(a + Math.PI / 2);
      solid('M-10 -7L9 -8L11 6L-9 8Z', 'gem', { w: 1.3 });
      glow('#3dff8b', 4, () => rune(0, 0, 0, .7, '#8dffbe', 1.6));
      g.restore();
    }
  }
  function backMist() {
    seed = 21;
    orb(430, 1015, 260, 125, '60,200,120', .6);
    for (let i = 0; i < 26; i++) {
      const x = R(235, 640), y = R(985, 1075);
      smoke([x, y, x + R(-90, 40), y - R(10, 60), x + R(-30, 90), y - R(20, 90), x + R(-70, 70), y - R(60, 150)], R(12, 28), '#3fbc7b', '#baf5d2', .55);
    }
    smoke([560, 1010, 700, 960, 610, 890, 790, 780], 34, '#9468cf', '#dccbff', .75);
  }

  // ───── 옷 ─────
  // 찢어진 밑단: 점들 사이에 뾰족한 조각을 넣는다
  function tatters(pts, len, mat) {
    for (let i = 0; i < pts.length - 2; i += 2) {
      const x = pts[i], y = pts[i + 1], nx = pts[i + 2], ny = pts[i + 3];
      for (let j = 0; j < 3; j++) {
        const t = j / 3, bx = x + (nx - x) * t, by = y + (ny - y) * t, dx = (bx - 430) * .2;
        spike(bx, by - 14, bx + dx + R(-12, 12), by + R(len * .3, len), R(6, 13), R(-14, 14), mat);
      }
    }
  }
  function folds(n, fx, fy, tx, ty) {
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), x = fx[0] + (fx[1] - fx[0]) * t + R(-9, 9), ex = tx[0] + (tx[1] - tx[0]) * t + R(-18, 18);
      const y = fy + R(-20, 30), ey = ty + R(-60, 30);
      const c = [x, y, x + R(-18, 18), y + (ey - y) * .35, ex + R(-28, 28), y + (ey - y) * .7, ex, ey];
      blur(2.2, () => ribbon(c, R(9, 22), '#07040b', .75, R(1, 5), R(0, 6)));
      blur(.8, () => ribbon(c.map((v, k) => k % 2 ? v : v + R(6, 12)), R(2, 7), i % 2 ? '#6a4479' : '#4a3360', .65, R(1, 4), R(0, 6)));
    }
  }
  function robe() {
    seed = 41;
    // 뒷자락
    solid('M345 355C290 380 268 440 215 525L255 512L232 570L268 548L262 600L305 545L345 470Z', 'clothD');
    solid('M520 350C600 360 625 420 655 420L720 385C700 450 735 490 772 510L728 505L738 548L700 522L690 560L660 520C610 540 545 500 505 440Z', 'clothD');
    tatters([232, 530, 300, 540, 330, 500], 60, 'clothD');
    tatters([625, 500, 690, 520, 745, 505], 55, 'clothD');
    const back = 'M350 540C330 660 290 790 222 892L268 882L285 930L330 900L370 955L425 915L465 975L515 925L560 955L590 905L640 915L660 880L712 900C620 800 570 660 510 540Z';
    solid(back, 'clothD');
    tatters([225, 885, 290, 915, 360, 938, 430, 940, 500, 945, 580, 925, 650, 895, 710, 895], 85, 'clothD');
    folds(12, [365, 500], 600, [255, 665], 960);
    // 앞 치마
    solid('M365 560C350 660 330 760 290 852L335 838L350 900L390 850L415 915L445 862L482 925L500 855L545 885L545 830L600 850C545 760 520 650 495 560Z', 'cloth');
    folds(11, [385, 480], 590, [320, 575], 905);
    for (let i = 0; i < 13; i++) { // 해진 구멍
      const x = R(285, 585), y = R(790, 900);
      fill(`M${x} ${y}q${R(3, 9)} ${R(4, 12)} 1 ${R(16, 30)}q${-R(5, 10)} ${-R(8, 14)} -1 ${-R(18, 26)}Z`, '#06030a', .9);
    }
  }
  function shred() {
    seed = 47;
    g.save(); g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 30; i++) {
      const x = R(225, 690), y = R(890, 975), w = R(2, 6), h = R(14, 36), dx = (x - 430) * .12;
      fill(`M${x} ${y}Q${x + w} ${y + h * .3} ${x + dx * .4} ${y + h * .6}L${x + dx} ${y + h}Q${x - w} ${y + h * .5} ${x} ${y}Z`, '#000');
    }
    g.restore();
  }
  function sleeves() {
    seed = 43;
    solid('M352 385C330 420 310 450 275 462L215 465L232 492L205 540L245 522L240 570L285 515L300 540L335 490L385 430Z', 'cloth');
    solid('M510 375C560 385 575 420 615 418L655 385C650 430 680 470 700 500L665 488L668 530L640 495L628 540L605 488C560 485 525 450 500 420Z', 'cloth');
    for (const c of [[355, 400, 320, 440, 280, 470, 225, 530], [365, 420, 340, 470, 300, 490, 280, 530], [520, 400, 570, 420, 620, 450, 690, 495], [515, 420, 550, 465, 600, 460, 625, 525]]) {
      blur(2, () => ribbon(c, 17, '#07040b', .8, 3));
      ribbon(c.map((v, i) => v + (i % 2 ? -7 : 5)), 5, '#6a4479', .7, 2);
    }
  }

  // ───── 몸통 ─────
  function torso() {
    seed = 61;
    const d = 'M362 355C395 335 455 335 488 352L492 425L462 475L466 520L380 522L382 475L348 430Z';
    g.save(); g.fillStyle = '#0a2a1d'; g.fill(P(d)); g.clip(P(d));
    orb(420, 445, 75, 120, '46,230,130', .95);
    for (let i = 0; i < 60; i++) { // 영혼 소용돌이
      const x = R(355, 485), y = R(355, 520);
      blur(1.4, () => ribbon([x, y, x + R(-20, 20), y - R(0, 24), x + R(-24, 24), y - R(8, 30), x + R(-16, 16), y - R(10, 40)], R(4, 13), i % 3 ? '#0d5236' : '#8dffc0', R(.35, .8), 4, i));
    }
    for (const [x, y, s, a] of [[386, 383, .8, -.25], [455, 378, .85, .2], [396, 462, .9, -.3], [446, 472, .8, .35], [420, 502, .55, 0]]) {
      g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
      glow('#8dffc0', 8, () => fill('M-18 -4C-22 -27 22 -27 18 -4L10 8L8 22L-8 22L-10 8Z', '#54d995', .75));
      fill('M-13 -6L-3 0L-6 7L-13 3ZM13 -6L3 0L6 7L13 3ZM-4 13Q0 8 4 13L2 20L-2 20Z', '#043420');
      g.restore();
    }
    g.restore(); line(d, LINE, 2);
    // 척추와 갈비뼈
    for (let i = 0; i < 5; i++) solid(`M412 ${470 + i * 11}L428 ${470 + i * 11}L425 ${479 + i * 11}L415 ${479 + i * 11}Z`, 'boneD', { w: 1.2 });
    solid('M413 385L427 385L424 438L420 450L416 438Z', 'bone');
    for (let i = 0; i < 5; i++) {
      const y = 390 + i * 19, w = 66 - i * 5;
      for (const s of [-1, 1]) {
        const X = v => 420 + s * v;
        solid(`M${X(5)} ${y}Q${X(w * .7)} ${y - 20} ${X(w)} ${y - 5}Q${X(w + 8)} ${y + 8} ${X(w - 5)} ${y + 23}Q${X(w - 3)} ${y + 7} ${X(w - 12)} ${y + 3}Q${X(w * .55)} ${y - 9} ${X(7)} ${y + 10}Z`, 'bone', { w: 1.4 });
        if (i < 3) spike(X(w * .6), y - 10, X(w * .72), y - 24, 3.5, s * 3);
      }
    }
  }
  function collar() {
    seed = 67;
    for (const s of [-1, 1]) { // 쇄골
      solid(`M420 372Q${420 + s * 30} 340 ${420 + s * 70} 342L${420 + s * 66} 356Q${420 + s * 35} 357 ${420 + s * 6} 388Z`, 'bone');
      for (let i = 0; i < 3; i++) spike(420 + s * (20 + i * 17), 358 - i * 6, 420 + s * (25 + i * 21), 338 - i * 9, 4.5, s * 4);
    }
    skull(419, 385, 1.35, '40,200,115'); crack(419, 370, 14, 2);
    spike(410, 408, 402, 432, 4, -3); spike(430, 408, 438, 432, 4, 3);
  }

  // ───── 어깨 갑옷 ─────
  function pauldron(x, y, s) {
    seed = s > 0 ? 71 : 73;
    g.save(); g.translate(x, y); g.scale(s, 1);
    // +x = 바깥쪽. 위로 솟은 큰 가시 → 뼈 갑각 → 갈비 모양 투각
    spike(8, -20, 20, -68, 10, -9); spike(38, -20, 82, -78, 14, -20); spike(66, -4, 122, -48, 13, -18); spike(80, 18, 130, 4, 10, -10);
    const shell = 'M-30 -8C-8 -40 48 -40 100 -12L86 -2L114 22L80 20L100 48L62 36L66 62L34 46L14 56C-14 40 -34 18 -30 -8Z';
    solid(shell, 'bone');
    g.save(); g.clip(P(shell));
    for (const [x0, y0, x1, y1, x2, y2] of [[-12, -12, 28, -28, 74, -8], [-12, 4, 30, -10, 80, 12], [-8, 20, 24, 10, 68, 32], [-2, 34, 20, 30, 40, 44]]) {
      const hole = `M${x0} ${y0}Q${x1} ${y1} ${x2} ${y2}Q${x1} ${y1 + 17} ${x0} ${y0}Z`;
      fill(hole, '#221a22'); line(hole, LINE, 1.6); line(`M${x0} ${y0 - 2.5}Q${x1} ${y1 - 3} ${x2} ${y2 - 2}`, '#efe2b6', 1.6, .8);
      for (let k = 1; k < 4; k++) {
        const t = k / 4, px = x0 + (x2 - x0) * t, py = (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * y1 + t * t * y2;
        line(`M${px - 4} ${py - 1}Q${px + 3} ${py + 6} ${px + 8} ${py + 12}`, LINE, 5); line(`M${px - 4} ${py - 1}Q${px + 3} ${py + 6} ${px + 8} ${py + 12}`, '#a8976c', 3);
      }
    }
    g.restore();
    solid('M-32 -10C-10 -46 46 -46 104 -14L96 -8C50 -30 0 -30 -24 0Z', 'bone');
    for (let i = 0; i < 5; i++) spike(-12 + i * 22, -31 + i * i * 1.3, -8 + i * 25, -46 + i * i * 1.6, 4.5, -4);
    crack(30, -22, 16, 4); crack(60, 20, 14, 3);
    g.restore();
  }
  function shoulders() {
    pauldron(355, 342, -1); pauldron(493, 334, 1);
    skull(357, 372, .9); skull(492, 362, .9);
  }

  // ───── 허리 갑옷 ─────
  function faulds() {
    seed = 81;
    // 뼈 판 + 물방울 모양 투각
    const hole = (x, y, x2, y2, bulge) => {
      const mx = (x + x2) / 2, my = (y + y2) / 2, d = `M${x} ${y}Q${mx + bulge} ${my - bulge * .4} ${x2} ${y2}Q${mx - bulge * .5} ${my + bulge * .2} ${x} ${y}Z`;
      fill(d, '#1d151d'); line(d, LINE, 1.6); line(`M${x + 2} ${y}Q${mx + bulge + 3} ${my - bulge * .4} ${x2 + 2} ${y2}`, '#ead9a8', 1.3, .7);
    };
    for (const s of [-1, 1]) {
      g.save(); g.translate(420, 0); g.scale(s, 1);
      for (const [a, b, c, d] of [[108, 522, 154, 500], [126, 565, 168, 566], [134, 635, 156, 674], [96, 636, 98, 678]]) spike(a, b, c, d, 8, -6);
      solid('M26 510Q48 490 74 500Q88 525 122 514Q108 540 126 560Q120 582 152 612Q126 602 122 612L138 652Q112 626 98 626L88 652Q76 612 60 608Q52 590 34 588Z', 'bone');
      hole(42, 514, 70, 548, 14); hole(84, 530, 112, 522, 10); hole(48, 558, 74, 592, 13); hole(82, 550, 116, 566, 14); hole(86, 578, 132, 610, 15); hole(78, 596, 90, 626, 8);
      line('M36 505Q58 545 44 588M74 505Q76 545 104 570Q112 600 134 646M80 548Q70 580 86 640', '#d8c592', 2.6, .75);
      crack(70, 560, 26, 5);
      g.restore();
    }
    skull(527, 574, 1.15);
    const tab = 'M384 508Q420 488 456 508L446 536Q468 552 456 566L446 578Q462 600 448 612L440 640Q452 658 438 668L420 738L402 668Q388 658 400 640L392 612Q378 600 394 578L384 566Q372 552 394 536Z';
    solid(tab, 'bone');
    for (let i = 0; i < 5; i++) for (const k of [-1, 1]) {
      const y = 562 + i * 28, w = 28 - i * 3.6;
      hole(420 + k * 5, y + 14, 420 + k * w, y - 4, k * 7);
    }
    line('M420 560L420 728', LINE, 7); line('M420 560L420 728', '#b7a574', 4); line('M419 560L419 724', '#efe2b6', 1.2);
    for (let i = 0; i < 6; i++) for (const k of [-1, 1]) spike(420 + k * (34 - i * 4), 570 + i * 25, 420 + k * (52 - i * 6), 560 + i * 28, 4.5, k * 4);
    skull(419, 533, 1.6, '40,200,115'); crack(419, 515, 18, 3);
    for (const k of [-1, 1]) spike(420 + k * 28, 520, 420 + k * 54, 488, 8, k * -10);
  }

  // ───── 낫 ─────
  function scythe() {
    seed = 91;
    // 자루
    solid('M128 213L146 208L364 884L352 890Z', 'iron');
    line('M140 215L357 882', '#b9b6c8', 1, .45);
    for (const [a, b] of [[.33, .43], [.55, .6], [.9, .95]]) {
      for (let t = a; t < b; t += .016) {
        const x = 137 + 221 * t, y = 210 + 678 * t;
        solid(`M${x - 10} ${y}L${x + 9} ${y - 5}L${x + 11} ${y + 2}L${x - 8} ${y + 8}Z`, 'boneD', { w: 1 });
      }
    }
    // 하단 창날
    spike(350, 872, 325, 892, 6, 6, 'iron'); spike(363, 870, 385, 882, 6, -6, 'iron');
    solid('M347 872L367 868L372 898L360 940L344 902Z', 'iron');
    glow('#3dff8b', 10, () => solid('M356 882L364 897L359 928L351 899Z', 'gem', { w: 1 }));
    // 뒤쪽 갈고리 날
    solid('M92 178C55 190 25 230 36 292C50 255 62 240 82 232L72 265C98 248 115 225 122 205Z', 'blade');
    line('M88 188C60 205 42 235 40 278', '#eafff2', 1.6);
    // 큰 칼날
    const blade = 'M112 130C160 82 270 52 397 74C330 82 250 115 205 190L188 172L178 195L160 180L150 195Z';
    glow('rgba(61,255,139,.85)', 18, () => solid(blade, 'blade'));
    g.save(); g.clip(P(blade));
    blur(3, () => fill('M110 135C180 80 280 60 395 75C300 75 225 100 178 160Z', '#071d16', .85));
    for (let i = 0; i < 22; i++) { const x = R(160, 300), y = R(80, 160); ribbon([x, y, x + 20, y - 14, x + 40, y - 8, x + 70, y - R(15, 30)], R(2, 7), i % 4 ? '#2f7f5c' : '#b79cff', R(.3, .7), 4, i); }
    g.restore();
    line('M205 189C250 116 330 83 394 75', '#eafff2', 2.2); line('M178 162C225 103 300 80 370 75', '#8dffc0', 1, .8);
    line(blade, LINE, 1.8);
    // 칼등 뼈 (척추)
    for (const [x, y, tx, ty] of [[118, 130, 90, 88], [140, 115, 128, 72], [165, 102, 160, 68], [190, 92, 190, 66], [215, 84, 222, 61], [240, 78, 250, 62]]) spike(x, y + 4, tx, ty, 8, 8);
    solid('M70 165C90 120 150 90 262 70C225 95 205 108 190 130C172 140 160 165 150 195L135 215L110 205Z', 'boneD');
    solid('M80 160C105 122 155 98 235 80C200 98 180 120 165 145L140 195L112 188Z', 'bone');
    for (const [x, y, r, a] of [[128, 158, 12, -.8], [152, 132, 11, -.65], [176, 112, 9, -.5], [199, 98, 7, -.4]]) {
      g.save(); g.translate(x, y); g.rotate(a);
      fill(P(`M${-r} 0Q0 ${-r} ${r} 0Q0 ${r * .8} ${-r} 0Z`), '#07140e');
      glow('#3dff8b', 9, () => fill(`M${-r * .65} 0Q0 ${-r * .6} ${r * .65} 0Q0 ${r * .45} ${-r * .65} 0Z`, '#5cf59f'));
      orb(-r * .15, -r * .1, r * .3, r * .22, '240,255,245', 1);
      g.restore();
    }
    // 자루 상단 마디
    for (let i = 0; i < 7; i++) {
      const x = 118 + i * 9.6, y = 182 + i * 21.5;
      spike(x - 8, y, x - 34 + i, y + 16, 7, -7); spike(x + 10, y - 5, x + 36 - i, y - 10, 7, -7);
      solid(`M${x - 13} ${y - 9}Q${x} ${y - 16} ${x + 15} ${y - 13}L${x + 18} ${y + 8}Q${x + 3} ${y + 5} ${x - 8} ${y + 13}Z`, 'bone');
      glow('#3dff8b', 8, () => fill(`M${x - 4} ${y}q7 -10 13 -4q-4 10 -13 4Z`, '#6dffaa'));
    }
    // 머리 장식
    spike(100, 160, 74, 112, 11, 10); spike(92, 185, 56, 176, 9, 7);
    solid('M78 160L120 135L158 165L148 205L128 232L112 210L84 196Z', 'boneD');
    skull(118, 178, 1.45, '75,255,150'); crack(118, 158, 14, 3);
  }

  // ───── 손과 팔 ─────
  // 마디 뼈: 점 배열 [x,y,...]
  function finger(p, w) {
    for (let i = 0; i < p.length - 2; i += 2) {
      const [x1, y1, x2, y2] = p.slice(i, i + 4), wd = w * (1 - i * .09);
      line(`M${x1} ${y1}L${x2} ${y2}`, LINE, wd + 3);
      line(`M${x1} ${y1}L${x2} ${y2}`, '#85754f', wd);
      line(`M${x1 - 1} ${y1 - 1}L${x2 - 1} ${y2 - 1}`, '#ded0a2', wd * .35, .85);
      g.beginPath(); g.arc(x1, y1, wd * .7, 0, TAU); g.fillStyle = '#a3936a'; g.fill(); g.strokeStyle = LINE; g.lineWidth = 1.3; g.stroke();
    }
    const n = p.length, [a, b, x, y] = p.slice(n - 4), t = Math.atan2(y - b, x - a);
    spike(x, y, x + Math.cos(t + .25) * 19, y + Math.sin(t + .25) * 19, w * .38, 4, 'boneD');
  }
  function armScythe() {
    seed = 97;
    // 낫 쥔 팔
    solid('M340 428L300 448L232 455L226 492L300 500L352 466Z', 'iron');
    for (const [x, y, tx, ty] of [[335, 432, 338, 405], [305, 448, 300, 420], [278, 453, 268, 428], [250, 456, 236, 438], [300, 494, 290, 520]]) spike(x, y, tx, ty, 8, 6);
    solid('M330 432C300 440 270 458 228 452L232 466C270 472 300 458 338 450Z', 'bone');
    solid('M320 470C290 488 260 480 228 484L230 497C262 500 300 508 330 486Z', 'bone');
    solid('M208 447L236 446L246 468L240 496L212 502L198 480Z', 'boneD');
    finger([226, 454, 188, 455, 176, 468], 9); finger([228, 467, 188, 470, 178, 482], 9);
    finger([228, 480, 190, 484, 182, 495], 8.5); finger([226, 492, 196, 498, 190, 508], 8);
    finger([232, 448, 208, 436, 188, 440], 9);
  }
  function armCast() {
    seed = 98;
    solid('M568 420L605 392L668 350L695 374L645 440L600 455Z', 'iron');
    for (const [x, y, tx, ty] of [[598, 397, 588, 368], [628, 378, 620, 346], [655, 360, 652, 330], [640, 440, 655, 468], [665, 412, 690, 432]]) spike(x, y, tx, ty, 8, -6);
    solid('M585 405L665 345L678 358L605 420Z', 'bone');
    solid('M612 448L690 368L700 382L645 448Z', 'bone');
    glow('#3dff8b', 10, () => { for (const [x, y] of [[622, 418], [642, 402], [660, 385]]) rune(x, y, .9, 1.2, '#8dffbe', 2.4); });
    for (const [x, y] of [[600, 425], [668, 368]]) line(`M${x - 17} ${y - 17}L${x + 18} ${y + 17}`, '#b9a776', 7);
    solid('M668 356L676 336L702 326L718 342L704 364L688 374Z', 'boneD');
    finger([678, 343, 660, 322, 652, 302, 660, 289], 8.5);
    finger([688, 333, 678, 307, 678, 284, 690, 273], 9);
    finger([701, 330, 704, 301, 713, 277, 727, 271], 9);
    finger([713, 338, 732, 316, 744, 296, 744, 281], 8.5);
    finger([699, 364, 725, 356, 742, 338], 8);
  }
  function heart() {
    glow('#ff3a20', 22, () => {
      g.fillStyle = lg(682, 225, 725, 295, '#ff7a52', '#c51a18', '#520309');
      g.fill(P('M690 243C672 243 672 272 690 285L710 300C727 288 736 262 725 246C718 236 707 238 704 246C700 238 694 240 690 243Z'));
    });
    for (const [d, w] of [['M697 244C692 230 694 224 688 216', 8], ['M708 244C706 228 712 222 722 222', 9], ['M718 243C722 234 730 232 734 234', 6]]) {
      line(d, '#2a0206', w + 3); line(d, '#a3121a', w); line(d, '#ff8068', 1.4, .7);
    }
    line('M704 248C698 262 708 270 700 288M701 264L687 270M706 270L720 278M712 250L722 262', '#47030a', 2.4);
    line('M688 252Q682 262 688 272', '#ffd0b8', 2.5, .8);
  }

  // ───── 머리 ─────
  function hood() {
    solid('M378 272C384 228 414 212 442 212C478 214 504 234 506 275C506 320 492 350 470 368L440 352L408 370C385 345 374 310 378 272Z', 'cloth');
    fill('M398 268C404 238 476 238 482 268C490 310 468 345 440 345C410 345 392 310 398 268Z', '#08050c');
    orb(440, 340, 36, 30, '40,200,110', .45);
  }
  function crownAndSkull() {
    seed = 101;
    for (const s of [-1, 1]) {
      g.save(); g.translate(441, 0); g.scale(s, 1);
      // 큰 뿔
      const horn = 'M24 244C66 254 102 228 96 192C93 172 74 158 76 128C52 152 54 174 66 190C76 212 56 228 30 222Z';
      solid(horn, 'bone', { grain: .8 });
      g.save(); g.clip(P(horn));
      for (let i = 0; i < 12; i++) { const t = i / 12; line(`M${30 + Math.sin(t * 2.6) * 50} ${250 - t * 82}q18 -2 40 -14`, '#120d09', 2.6, .8); line(`M${30 + Math.sin(t * 2.6) * 50} ${247 - t * 82}q18 -2 40 -14`, '#cbb988', 1, .5); }
      g.restore();
      spike(36, 232, 43, 162, 8, -12); spike(20, 228, 22, 170, 6.5, -6);
      spike(46, 240, 80, 247, 5, -5);
      g.restore();
    }
    // 왕관
    spike(441, 230, 441, 128, 9, 0, 'iron');
    for (const s of [-1, 1]) spike(441 + s * 10, 233, 441 + s * 13, 176, 6, s * 3);
    solid('M403 246L408 222L421 233L441 206L461 233L474 222L479 246L462 242L441 252L420 242Z', 'iron');
    line('M406 243L421 240L441 249L461 240L476 243', '#cdb67c', 2);
    glow('#4ad8ff', 9, () => solid('M441 220L448 232L441 248L434 232Z', 'gem', { w: 1.2 }));
    orb(440, 230, 4, 5, '220,255,255', 1);
    // 해골
    solid('M409 262C408 235 474 235 473 262L470 280L462 287L460 297L423 297L421 287L412 280Z', 'bone');
    solid('M420 298L425 306L458 306L463 298L461 318L451 329L433 329L422 318Z', 'bone'); // 턱
    fill('M424 295Q441 291 459 295L456 310Q441 314 427 310Z', '#0b0608');
    for (let i = 0; i < 7; i++) {
      const x = 427.5 + i * 4.6;
      solid(`M${x - 2.2} 294L${x + 2.2} 294L${x + 1.3} ${301 + (i === 1 || i === 5 ? 3 : 0)}L${x - 1.3} ${301 + (i === 1 || i === 5 ? 3 : 0)}Z`, 'bone', { w: .8, grain: .2 });
      solid(`M${x - 1.3} ${305 - (i === 1 || i === 5 ? 3 : 0)}L${x + 1.3} ${305 - (i === 1 || i === 5 ? 3 : 0)}L${x + 2.2} 312L${x - 2.2} 312Z`, 'bone', { w: .8, grain: .2 });
    }
    fill('M414 263Q426 258 438 273L431 281Q418 281 414 263ZM468 263Q456 258 444 273L451 281Q464 281 468 263Z', '#0c0708');
    fill('M441 280L435 292L440 290L442 290L447 292Z', '#0c0708');
    line('M410 261Q424 250 439 268M472 261Q458 250 443 268', '#f1e3b6', 2.6, .85);
    line('M441 248L438 258L444 263L441 268', '#2b1c10', 1);
    g.save(); g.clip(P('M409 262C408 235 474 235 473 262L470 280L462 287L461 318L451 329L433 329L422 318L421 287L412 280Z')); orb(441, 268, 40, 44, '255,236,185', .55, 'screen'); g.restore();
    line('M416 284Q422 288 421 295M466 284Q460 288 461 295M425 316L432 323M457 316L450 323', '#3a2c1c', 1.6);
  }
  function eyes() {
    seed = 111;
    smoke([425, 267, 395, 268, 390, 232, 320, 214], 16, '#35e87c', '#e5fff0', .95);
    smoke([458, 267, 492, 270, 496, 234, 570, 206], 16, '#ee2b2b', '#ffdcd6', .95);
    for (const [x, c] of [[425, '60,255,135'], [458, '255,45,45']]) {
      orb(x, 267, 18, 11, c, .95); orb(x, 267, 6, 4, '255,255,255', 1);
    }
  }

  // 사슬: [x1,y1, cx,cy, x2,y2, 굵기, 시작점 부위, 끝점 부위, 장식 각도]
  const CHAINS = [
    [132,228,108,330,152,420,1,'scythe','scythe'], [150,232,200,340,168,420,.85,'scythe','scythe'],
    [196,505,120,640,228,590,1,'scythe','scythe'], [186,505,190,660,262,700,.9,'scythe','robe'],
    [240,610,215,770,340,865,1,'scythe','robe'],
    [362,378,352,450,358,486,.7,'chest','chest',0], [355,390,322,440,300,455,.7,'chest','scythe'],
    [495,372,510,480,548,538,1,'chest','body',-.3], [505,388,545,420,600,395,.8,'chest','cast'],
    [378,605,330,760,262,790,1,'body','robe',.7], [392,615,390,760,322,832,.85,'body','robe',.5],
    [462,560,465,590,462,618,.7,'body','body'], [470,580,520,700,652,710,1,'body','robe',-1.3],
    [500,600,520,760,612,840,.9,'body','robe',-.6]
  ];
  // 캐릭터에만 묻는 주변광
  function lighting() {
    g.save(); g.globalCompositeOperation = 'source-atop';
    orb(440, 1010, 320, 270, '44,255,136', .5);
    orb(705, 270, 215, 230, '255,36,24', .5);
    orb(150, 140, 190, 190, '82,255,157', .28);
    orb(600, 720, 140, 250, '154,85,255', .3);
    g.restore();
  }

  function lightning() {
    seed = 131;
    const bolt = (x1, y1, x2, y2, col, w) => {
      let d = `M${x1} ${y1}`;
      for (let i = 1; i <= 9; i++) d += `L${x1 + (x2 - x1) * i / 9 + R(-11, 11) * (i < 9)} ${y1 + (y2 - y1) * i / 9 + R(-11, 11) * (i < 9)}`;
      glow(col, 13, () => line(d, col, w * 1.8, .85)); line(d, '#ffffff', w * .6, .9);
    };
    for (const [a, b, c, e, col] of [[70, 170, 160, 62, '#4dff98'], [130, 80, 300, 48, '#4dff98'], [225, 70, 390, 72, '#b16cff'], [205, 175, 300, 100, '#b16cff'],
      [150, 225, 215, 330, '#4dff98'], [45, 200, 100, 330, '#b16cff'], [180, 190, 205, 290, '#b16cff']]) {
      bolt(a, b, c, e, col, 2);
      bolt((a + c) / 2, (b + e) / 2, (a + c) / 2 + R(-45, 45), (b + e) / 2 + R(-45, 45), col, 1);
    }
  }
  function frontMist() {
    seed = 141;
    const W = [['#32b873', '#c5ffdc'], ['#54d692', '#eafff3'], ['#8a5cc8', '#e6d8ff']];
    for (const [c, w, k] of [
      [[215, 1068, 180, 990, 330, 1040, 312, 885], 30, 0], [[250, 1085, 330, 1010, 420, 1095, 455, 955], 34, 1],
      [[340, 1095, 440, 1040, 500, 1110, 560, 985], 36, 0], [[420, 1078, 560, 1030, 500, 940, 620, 900], 24, 2],
      [[470, 1085, 560, 1055, 660, 1070, 655, 935], 30, 1], [[545, 1040, 650, 1020, 600, 900, 750, 865], 26, 0],
      [[480, 1010, 600, 960, 610, 880, 720, 820], 16, 2], [[300, 1045, 235, 970, 290, 960, 235, 915], 20, 1],
      [[380, 1060, 330, 990, 450, 985, 395, 895], 18, 0]
    ]) smoke(c, w, W[k][0], W[k][1], .9);
    glow('#3dff8b', 8, () => {
      for (let i = 0; i < 80; i++) { const x = R(255, 650), y = R(735, 1030), a = R(.4, 1); ribbon([x, y, x + 1, y - 3, x + 2, y - 6, x + R(1, 6), y - R(8, 15)], R(2, 4.5), '#a8ffc9', a); }
      for (const [x, y, a] of [[612, 870, -.3], [590, 828, .2], [330, 815, -.4], [284, 812, .3]]) rune(x, y, a, 1.5, '#8dffbe', 2);
    });
  }

  function makeGrain() {
    const c = document.createElement('canvas'); c.width = c.height = 192;
    const x = c.getContext('2d'); seed = 7;
    x.fillStyle = '#808080'; x.fillRect(0, 0, 192, 192);
    for (let i = 0; i < 2600; i++) {
      const v = rnd() < .5 ? 0 : 255;
      x.fillStyle = `rgba(${v},${v},${v},${R(.15, .6)})`;
      x.save(); x.translate(R(0, 192), R(0, 192)); x.rotate(R(-.5, .5)); x.fillRect(0, 0, R(.6, 2.2), R(.6, 7)); x.restore();
    }
    return c;
  }


  const PERIOD = 4, PAD = 110, W = 864 + PAD * 2, H = 1152 + PAD * 2;

  function createBossIdle(scale = 1) {
    const canvas = (w = W, h = H) => {
      const c = document.createElement('canvas'); c.width = Math.ceil(w * scale); c.height = Math.ceil(h * scale); return c;
    };
    const tile = makeGrain();
    // 한 번만 그려 두는 부위 레이어
    function bake(fn, lit) {
      const c = canvas(); S = scale; g = c.getContext('2d'); g.scale(scale, scale); g.translate(PAD, PAD);
      grain = g.createPattern(tile, 'repeat'); fn(); if (lit) lighting();
      const d = g.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
      for (let yy = 0; yy < c.height; yy++) for (let xx = 0; xx < c.width; xx++) if (d[(yy * c.width + xx) * 4 + 3] > 3) {
        x0 = Math.min(x0, xx); x1 = Math.max(x1, xx + 1); y0 = Math.min(y0, yy); y1 = Math.max(y1, yy + 1);
      }
      const o = document.createElement('canvas'); o.width = x1 - x0; o.height = y1 - y0;
      o.getContext('2d').drawImage(c, -x0, -y0); o.ox = x0; o.oy = y0; return o;
    }
    const headFn = () => { g.translate(441, 300); g.scale(1.13, 1.13); g.translate(-441, -302); crownAndSkull(); };
    const L = {
      vortex: bake(vortex), heart: bake(heart), halo: bake(halo), mist: bake(backMist),
      robe: bake(() => { robe(); shred(); }, true),
      body: bake(() => { torso(); faulds(); sleeves(); }, true),
      chest: bake(() => { hood(); collar(); shoulders(); }, true),
      head: bake(headFn, true),
      scythe: bake(scythe, true),
      hand: bake(armScythe, true),
      cast: bake(armCast, true),
      front: bake(() => { // 앞 안개의 바탕
        seed = 141; orb(430, 1035, 230, 85, '50,200,125', .45);
        for (const [c, w, col, hi] of [[[215,1068,180,990,330,1040,312,885],30,'#32b873','#c5ffdc'], [[340,1095,440,1040,500,1110,560,985],36,'#32b873','#c5ffdc'],
          [[470,1085,560,1055,660,1070,655,935],30,'#54d692','#eafff3'], [[420,1078,560,1030,500,940,620,900],24,'#8a5cc8','#e6d8ff']]) smoke(c, w, col, hi, .8);
      })
    };
    const sprite = (w, h, fn) => { const c = canvas(w, h); S = scale; g = c.getContext('2d'); g.scale(scale, scale); g.translate(w / 2, h / 2); grain = g.createPattern(tile, 'repeat'); fn(); return c; };
    const links = [4.2, 1.6].map(ry => sprite(24, 20, () => {
      const e = new Path2D(); e.ellipse(0, 0, 6.6, ry, 0, 0, TAU);
      line(e, LINE, 4.6); line(e, '#565d55', 2.2); g.translate(-.6, -.9); line(e, '#c3cbb9', .6, .45);
    }));
    const charmImg = sprite(56, 64, () => charm(0, 0, 1, 0));
    function liveChain(x1, y1, cx, cy, x2, y2, sz) {
      const n = Math.max(2, Math.ceil(Math.hypot(x2 - x1, y2 - y1) * 1.06 / (8.5 * sz)));
      for (let i = 0; i <= n; i++) {
        const q = i / n, u = 1 - q;
        g.save(); g.translate(u * u * x1 + 2 * u * q * cx + q * q * x2, u * u * y1 + 2 * u * q * cy + q * q * y2);
        g.rotate(Math.atan2(u * (cy - y1) + q * (y2 - cy), u * (cx - x1) + q * (x2 - cx))); g.scale(sz, sz);
        g.drawImage(links[i % 2], -12, -10, 24, 20); g.restore();
      }
    }

    function draw(ctx, x = 0, y = 0, time = 0, swing = 0, pose = 1, armed = true, raise = 0) {   // pose: 0 = 낫 짚고 주저앉음, 1 = 서 있음   // swing: 낫·낫 든 팔의 회전(rad, 음수 = 내리침)
      const t = ((time % PERIOD) + PERIOD) % PERIOD, p = t / PERIOD * TAU; // p: 한 주기 = 2π
      const put = c => g.drawImage(c, c.ox / scale - PAD, c.oy / scale - PAD, c.width / scale, c.height / scale);
      // 부위별 움직임: 중심(px,py) 기준 회전·확대 후 이동
      const M = (dx, dy, rot = 0, px = 0, py = 0, sx = 1, sy = 1) =>
        new DOMMatrix().translate(dx + px, dy + py).rotate(rot * 180 / Math.PI).scale(sx, sy).translate(-px, -py);
      const low = 1 - pose, drop = 150 * low, float = Math.sin(p) * 9 * pose, breath = Math.sin(p * 2 - .6);
      const T = {
        body: M(0, float + drop),
        chest: M(0, float + drop - breath * 2.5, .07 * low, 420, 440, 1 + breath * .012, 1 + breath * .008),
        head: M(0, float + drop + 88 * low + Math.sin(p - .7) * 4 - breath * 2, Math.sin(p - 1.2) * .03 + .14 * low, 441, 320, 1, 1 - .22 * low),
        scythe: M(0, float + 100 * low + Math.sin(p - .5) * 3 * pose, (Math.sin(p - .9) * .022 + swing) * pose + .315 * low, 215, 470),
        cast: M(0, float + drop - breath * 3, Math.sin(p * 2 - 1.4) * .035 + .55 * low, 585, 420)
      };
      const sq = 1 - .28 * low, sqY = yy => 1040 + (yy - 1040) * sq;   // 옷자락은 바닥 기준으로 눌림
      // 옷자락: 아래로 갈수록 크게 물결친다
      const sway = yy => { const k = Math.max(0, yy - 610) / 360; return (Math.sin(p * 2 - yy * .021) * 15 + Math.sin(p - yy * .011) * 8) * k * k; };
      const at = (who, px, py) => {
        if (who === 'robe') return [px + sway(py), sqY(py) + float];
        const q = T[who].transformPoint(new DOMPoint(px, py)); return [q.x, q.y];
      };
      const move = (m, fn) => { g.save(); g.transform(m.a, m.b, m.c, m.d, m.e, m.f); fn(); g.restore(); };
      // 가로 띠 단위로 흔들기 (정수 픽셀 경계라 이음매가 없다)
      const wave = (c, dy, fx) => {
        const h = Math.max(2, Math.round(4 * scale));
        for (let sy = 0; sy < c.height; sy += h) {
          const hh = Math.min(h, c.height - sy), ly = (c.oy + sy) / scale - PAD;
          g.drawImage(c, 0, sy, c.width, hh, c.ox / scale - PAD + fx(ly), ly + dy, c.width / scale, hh / scale);
        }
      };

      live = true; S = scale; g = ctx; g.save(); g.translate(x, y); g.scale(scale, scale);

      // 소용돌이: 천천히 돌며 맥동 (여섯 갈래라 1/6 회전이면 이어진다) — 두 장을 교차
      const k = t / PERIOD;
      for (const [f, a] of [[k, 1 - k], [k - 1, k]]) {
        g.save(); g.globalAlpha = Math.min(1, a * 1.6); g.globalAlpha *= pose; g.translate((702 + 18 * low) * (1 - raise) + 500 * raise, (258 + float * .6 + 690 * low) * (1 - raise) + (45 + float) * raise);
        g.rotate(f * TAU / 6); const z = 1 + Math.sin(p * 2) * .025; g.scale(z, z); g.translate(-702, -258); put(L.vortex); g.restore();
      }
      // 후광
      g.save(); g.globalAlpha = (.88 + Math.sin(p * 2) * .12) * pose; g.translate(440, 213 + drop + float * .7 + Math.sin(p - 1.5) * 3);
      g.rotate(Math.sin(p) * .06); g.translate(-440, -213); put(L.halo); g.restore();
      wave(L.mist, 0, yy => Math.sin(p - yy * .03) * 9);

      g.save(); g.translate(0, 1040 * (1 - sq)); g.scale(1, sq); wave(L.robe, float, sway); g.restore();
      move(T.body, () => put(L.body));
      move(T.chest, () => put(L.chest));
      // 가슴 속 영혼불
      orb(420, 450 + float + drop, 62 + breath * 6, 95 + breath * 8, '90,255,165', .12 + .1 * (breath + 1), 'screen');
      move(T.scythe, () => { if (armed) put(L.scythe); put(L.hand); });
      // 심장 든 손: 낮은 자세에서는 땅을 짚은 팔을 따로 그리고, 다 일어설 무렵 원래 팔 그림으로 바꿈
      const mix = (a, b) => a + (b - a) * pose, hx0 = mix(720, 695), hy0 = mix(985, 350 + float);
      const toCast = Math.max(0, Math.min(1, (pose - .85) / .15)) * (raise > 0 ? 0 : 1);
      if (toCast > 0) { g.save(); g.globalAlpha *= toCast; move(T.cast, () => put(L.cast)); g.restore(); }
      if (toCast < 1 && !raise) {
        const sx = 585, sy = 430 + float + drop, ex = (sx + hx0) / 2 + 72 - 52 * pose, ey = (sy + hy0) / 2 - 22 + 52 * pose;
        g.save(); g.globalAlpha *= 1 - toCast; seed = 98;
        for (const [d, col, w] of [[`M${sx} ${sy}L${ex} ${ey}`, '#4a4853', 34], [`M${ex} ${ey}L${hx0} ${hy0}`, '#a3936a', 22]]) {
          line(d, LINE, w + 5); line(d, col, w); line(d, '#ded0a2', w * .18, .5);
        }
        spike(ex, ey, ex + 46, ey - 22, 10, 6);
        g.translate(hx0, hy0);
        orb(0, 0, 24, 18, '163,147,106', 1);
        finger([0, 0, 34, 6, 52, 32], 10); finger([-4, 6, 16, 22, 22, 38], 9.5); finger([6, -8, 44, -6, 72, 26], 9); finger([-12, 4, -34, 16, -44, 36], 9);
        g.restore();
      }
      move(T.head, () => put(L.head));
      CHAINS.forEach(([x1, y1, cx, cy, x2, y2, s, a, b, ang], i) => {
        const A = at(a, x1, y1), B = at(b, x2, y2);
        const swing = Math.sin(p * 2 - i * .8) * 5 + Math.sin(p - i * 1.7) * 4;
        const C = [(A[0] + B[0]) / 2 + cx - (x1 + x2) / 2 + swing, (A[1] + B[1]) / 2 + cy - (y1 + y2) / 2 + Math.cos(p * 2 - i) * 3];
        liveChain(...A, ...C, ...B, s);
        if (ang !== undefined) { g.save(); g.translate(B[0], B[1] + 8); g.rotate(ang + swing * .025); g.drawImage(charmImg, -25, -29, 50, 58); g.restore(); }
      });

      // 심장 박동: 주기당 4번, 두근-두근
      const hb = (t % 1), beat = Math.exp(-((hb - .08) ** 2) / .0022) + .6 * Math.exp(-((hb - .28) ** 2) / .003);
      const [hx, hy] = [(705 + 18 * low) * (1 - raise) + 500 * raise, (260 + float * .6 + 685 * low) * (1 - raise) + (45 + float) * raise];
      orb(hx, hy, 55 + beat * 30, 55 + beat * 30, '255,60,35', .15 + beat * .45);
      g.save(); g.translate(hx, hy); g.scale(1 + beat * .13, 1 + beat * .13); g.translate(-705, -260); put(L.heart); g.restore();
      // 들어 올린 팔의 좌표 (아래 손가락·팔 그리기가 함께 씀 — 반드시 먼저 계산)
      const lift = (a, b) => a + (b - a) * raise;
      const sx = 585, sy = 430 + float, ex = lift(668, 662), ey = lift(410, 215) + float, ax = lift(695, 505), ay = lift(345, 108) + float;
      if (raise > 0) {   // 심장을 아래에서 받쳐 쥔 손가락
        g.save(); g.translate(ax, ay);
        finger([-6, 0, -48, -10, -52, -56], 10); finger([-2, -6, -26, -22, -24, -58], 9); finger([6, -6, 34, -22, 28, -60], 9); finger([10, 0, 54, -10, 54, -52], 10);
        g.restore();
      }

      // 영혼 대폭발: 심장을 든 팔을 머리 위로 (어깨 → 팔꿈치 → 손). 심장 뒤에 팔, 앞에 손가락
      if (raise > 0) {
        for (const [d, col, w] of [[`M${sx} ${sy}L${ex} ${ey}`, '#4a4853', 36], [`M${ex} ${ey}L${ax} ${ay}`, '#a3936a', 22]]) {
          line(d, LINE, w + 6); line(d, col, w); line(d, '#ded0a2', w * .18, .55);
        }
        line(`M${sx - 14} ${sy + 8}L${(sx + ex) / 2 + 34} ${(sy + ey) / 2 + 46}L${ex + 6} ${ey + 14}`, '#2c2833', 16);   // 늘어진 소매 자락
        spike(ex, ey, ex + 46, ey - 8, 10, 6);
        g.save(); g.translate(ax, ay); orb(0, 0, 24, 18, '163,147,106', 1); g.restore();
      }

      // 낫의 번개: 초당 12번 모양이 바뀜
      if (armed) move(T.scythe, () => {
        seed = 500 + Math.floor(t * 12) * 97;
        for (const [a, b, c, d, col] of [[70,170,160,62,'#4dff98'], [130,80,300,48,'#4dff98'], [225,70,390,72,'#b16cff'], [205,175,300,100,'#b16cff'],
          [150,225,215,330,'#4dff98'], [45,200,100,330,'#b16cff'], [180,190,205,290,'#b16cff']]) {
          if (rnd() < .4) continue;
          let path = `M${a} ${b}`;
          for (let i = 1; i <= 8; i++) path += `L${a + (c - a) * i / 8 + R(-13, 13) * (i < 8)} ${b + (d - b) * i / 8 + R(-13, 13) * (i < 8)}`;
          line(path, col, 9, .18); line(path, col, 3.5, .85); line(path, '#fff', 1.1, .9);
        }
      });

      // 앞 안개와 흐르는 연기 결
      wave(L.front, 0, yy => Math.sin(p - yy * .028) * 11 + Math.sin(p * 2 - yy * .05) * 4);
      [[250,1085,330,1010,420,1095,455,955,22,'#8dffc0'], [545,1040,650,1020,600,900,750,865,20,'#54d692'], [300,1045,235,970,290,960,235,915,15,'#eafff3'],
        [380,1060,330,990,450,985,395,895,14,'#54d692'], [480,1010,600,960,610,880,720,820,13,'#b79cff']].forEach((w, i) => {
        const q = w.slice(0, 8).map((v, j) => j < 2 ? v : v + Math.sin(p + i * 1.9 + j * 1.3) * 18);
        const al = .5 + .3 * Math.sin(p + i * 2.1); ribbon(q, w[8] * 1.6, w[9], al * .35, 9, -p * 2 + i); ribbon(q, w[8] * .7, w[9], al, 9, -p * 2 + i);
      });

      // 눈 불꽃
      move(T.head, () => {
        g.globalAlpha *= .3 + .7 * pose;
        { const M = g.getTransform(); necroEyePx = [425, 458].map(ex => M.transformPoint({ x: ex, y: 267 })); }
        for (const [ex, c, col, hi, dir] of [[425, '60,255,135', '#35e87c', '#e5fff0', -1], [458, '255,45,45', '#ee2b2b', '#ffdcd6', 1]]) {
          for (let i = 0; i < 4; i++) {
            const n = Math.sin(p * 3 + i * 1.7) * 10, m = Math.cos(p * 2 + i * 2.3) * 9;
            ribbon([ex, 267, ex + dir * 34, 268 - i * 3, ex + dir * 40 + n, 232 + m, ex + dir * (106 - i * 9) + m, 212 + n + i * 5],
              i ? 9 - i : 22, i === 3 ? hi : col, i ? .7 : .25, 6, -p * 4 + i * 2);
          }
          orb(ex, 267, 18 + Math.sin(p * 4) * 3, 11, c, .95); orb(ex, 267, 6, 4, '255,255,255', 1);
        }
      });

      // 떠오르는 영혼 입자
      seed = 999;
      for (let i = 0; i < 70; i++) {
        const bx = R(255, 650), by = R(800, 1040), rise = R(80, 230), ph = (rnd() + k * (1 + i % 2)) % 1;
        const px = bx + Math.sin(ph * TAU + i) * 9, py = by - ph * rise, a = Math.sin(ph * Math.PI);
        orb(px, py, 6, 8, '60,255,140', a * .5); orb(px, py, 1.8, 3, '225,255,235', a);
      }
      g.restore(); live = false;
    }
    return { draw, period: PERIOD, scythe: L.scythe, scale };
  }
  return { create: createBossIdle, PAD, W, H };
})();

