/* render-DarkRanger.js — 다크레인저 (정지 상태 / idle still) · 정교화 버전 v5 (데스나이트식: 부위 위에만 지는 그림자 · 노이즈 질감 · 링 단위 사슬 · 판금 능선 · 2배 슈퍼샘플)
 * 사용법: DarkRanger.draw(ctx, footX, footY, scale, opts)
 *   footX,footY : 발 사이 바닥 중심 좌표, scale : 1 = 440x600 기준 크기
 *   opts.shadow(기본 true), opts.flip(좌우반전)
 * DarkRanger.W / DarkRanger.H / DarkRanger.createSprite(scale) 제공 (API 동일)
 * 로컬 좌표계: 440 x 600, 발 중심 (220, 565)
 * 내부 작화는 참고 일러스트 좌표(864x1150)로 하고 draw()에서 440x600으로 변환 */
(function (root) {
  /* ★ 설정 ─────────────────────────────────────────────
   * SIZE : 캐릭터 크기 배율 (1 = 이전 크기, 0.9 = 10% 작게). 발 위치(바닥 기준)는 그대로 유지됩니다.
   * SS   : 내부 최소 슈퍼샘플 배율 (2 = 화면보다 2배 해상도로 그린 뒤 줄여서 선명하게) */
  const SIZE = 0.9, SS = 2;
  const W = 440, H = 600, FX = 220, FY = 565, K = 0.515 * SIZE;
  let ATOP = false;   // true 이면 그림자가 이미 그려진 부위 위에만 지고 배경으로는 번지지 않음

  /* ★ 자세 설정 — 역동적인 궁수 자세 (넓게 벌린 스탠스 · 왼쪽[화면 왼쪽] 다리에 체중 · 활을 앞으로 뻗고 오른손은 시위에)
   * 좌표는 모두 내부 작화 좌표(864x1150) · 각도는 라디안 · 시계방향(+)이 화면 기준 오른쪽/아래로 도는 방향
   * 다리는 힙 → 무릎 → 발목 3관절 체인으로 그려지고, 두 발목 y 는 항상 ground 로 맞춰진다(정강이 길이를 자동 보정). */
  const BUST = 1.06;   // 흉갑 컵 볼륨 배율 (1 = 새로 그린 기본 곡면 · 1.15 정도까지 안전)
  const PAULD = 1.0;  // 견갑 크기 배율 (1 = 새로 그린 작고 둥근 견갑)
  const HEAD_SCALE = 0.93;  // 머리/후드 크기 (몸 대비 작게)
  const POSE = {
    W: [430, 545],                                   // 허리 회전축: 상체와 골반이 이 점을 중심으로 기울어진다
    ground: 985,                                     // 두 발목의 바닥 높이(y). 두 발의 y 는 항상 같다
    torso: { a: 0.05, dx: -12, dy: 4 },              // 상체: a 기울기(+ = 오른쪽 어깨가 내려감), dx/dy 평행이동(앞으로 숙이며 활 쪽으로 비틂)
    pelvis: { a: -0.1, dx: -6, dy: 10 },             // 골반: a 기울기(- = 왼쪽 엉덩이가 내려감 → 어깨와 반대 = S자), dx/dy 체중 다리 쪽으로 처짐
    head: { a: -0.1, dx: -7, dy: 0, P: [440, 292] }, // 머리: a 기울기, dx/dy 활 쪽으로 살짝 돌림, P 회전 중심(목)
    leg: {
      // 다리 3관절 체인 — hip: 골반(회전 전) 좌표의 힙 관절 · a1: 허벅지 각도(수직 아래 기준, + = 화면 오른쪽)
      //   a2: 무릎 굽힘(정강이 각도 = a1 + a2) · T: 허벅지(힙→무릎 중심) 길이 · fa: 발 바닥 기울기(0 = 바닥과 평행)
      L: { hip: [388, 632], a1: -0.47, a2: 0.62, T: 200, fa: 0 },  // 체중 다리: 허벅지는 바깥으로 벌어지고 무릎이 접혀 정강이가 안쪽으로 내려온다
      R: { hip: [482, 632], a1: 0.28, a2: 0.14, T: 200, fa: 0 }    // 뻗은 다리: 허벅지 살짝 바깥, 무릎은 약간만 굽힘
    },
    skirt: { spread: [1.3, 1.22], drop: [22, 4] },   // 치마: [왼쪽, 오른쪽] 밑단이 옆으로 퍼지는 배율 / 처지는 양
    armL: { S: [352, 372], U: 93, F: 123, side: 1 }, // 활 든 왼팔: 어깨 · 상완/전완 길이 · 팔꿈치가 꺾이는 쪽(±1). 손목은 활 손잡이에 고정(IK)
    armR: { S: [516, 372], U: 94, F: 112, Lh: 58, wr: 0, side: -1 }, // 시위 당기는 오른팔: Lh 손목→시위 거리 · wr 손목 꺾임 · side 팔꿈치 쪽. 손가락 끝이 시위 앵커에 닿도록 IK
    bow: { a: -0.04, dx: 0, dy: 0 },                 // 활: 손잡이를 축으로 한 기울기 / 이동 (손도 같이 움직인다)
    string: { top: 0.06, bot: 0.935, hand: 0.5, pull: 22 } // 시위: top/bot 활 길이 비율 위치에 걸림 · hand 손이 잡는 위치(시위 비율) · pull 손으로 당긴 거리
  };

  /* ───────── 유틸 ───────── */
  function rng(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function bbox(p) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const q of p) { a = Math.min(a, q[0]); b = Math.min(b, q[1]); c = Math.max(c, q[0]); d = Math.max(d, q[1]); } return [a, b, c, d]; }
  function poly(ctx, p, r) { // 모서리 둥근 다각형
    ctx.beginPath(); const n = p.length;
    if (!r) { ctx.moveTo(p[0][0], p[0][1]); for (let i = 1; i < n; i++) ctx.lineTo(p[i][0], p[i][1]); ctx.closePath(); return; }
    const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], s0 = m(p[n - 1], p[0]); ctx.moveTo(s0[0], s0[1]);
    for (let i = 0; i < n; i++) { const e = m(p[i], p[(i + 1) % n]); ctx.arcTo(p[i][0], p[i][1], e[0], e[1], r); }
    ctx.closePath();
  }
  function sm(ctx, p, open) { // Catmull-Rom 부드러운 곡선 (점 3번째 값 1 = 뾰족한 모서리)
    const n = p.length; ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]); const L = open ? n - 1 : n;
    for (let i = 0; i < L; i++) {
      const b = p[i], c = p[(i + 1) % n], a = (open && i === 0) ? b : p[(i - 1 + n) % n], d = (open && i + 2 >= n) ? c : p[(i + 2) % n];
      const c1 = b[2] ? b : [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6], c2 = c[2] ? c : [c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6];
      ctx.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], c[0], c[1]);
    }
    if (!open) ctx.closePath();
  }
  function dense(p, per) { // 곡선 샘플링
    const o = [], n = p.length;
    for (let i = 0; i < n - 1; i++) {
      const a = p[Math.max(i - 1, 0)], b = p[i], c = p[i + 1], d = p[Math.min(i + 2, n - 1)];
      const c1 = [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6], c2 = [c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6];
      for (let k = 0; k < per; k++) { const t = k / per, u = 1 - t; o.push([u * u * u * b[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * c[0], u * u * u * b[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * c[1]]); }
    }
    o.push(p[n - 1]); return o;
  }
  function jag(p, amp, seed, n) {
    const r = rng(seed), o = []; n = n || 2;
    for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; o.push(a); for (let k = 1; k <= n; k++) { const t = k / (n + 1), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, d = (r() - .5) * 2 * amp; o.push([a[0] + dx * t - dy / l * d, a[1] + dy * t + dx * 0 + dx / l * d]); } }
    return o;
  }
  function lin(ctx, x0, y0, x1, y1, st) { const g = ctx.createLinearGradient(x0, y0, x1, y1); st.forEach(s => g.addColorStop(s[0], s[1])); return g; }
  function line(ctx, a, b, c, w) { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); }
  function curve(ctx, q, c, w) { ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.quadraticCurveTo(q[2], q[3], q[4], q[5]); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke(); }
  function etch(ctx, q) { ctx.save(); ctx.translate(1.6, 1.6); curve(ctx, q, 'rgba(205,215,232,.30)', 1.4); ctx.restore(); curve(ctx, q, 'rgba(0,0,0,.7)', 2.4); }


  /* ───────── 부드러운 그림자 헬퍼 (shadowBlur는 CTM의 영향을 받지 않으므로 실제 배율을 곱한다) ───────── */
  function dev(ctx) { try { const m = ctx.getTransform(); return Math.hypot(m.a, m.b) || 1; } catch (e) { return 1; } }
  function dropShadow(ctx, P, blur, ox, oy, a) { // 도형 뒤에 번지는 접촉 그림자
    const s = dev(ctx); ctx.save(); if (ATOP) ctx.globalCompositeOperation = 'source-atop'; ctx.shadowColor = 'rgba(0,0,0,' + a + ')'; ctx.shadowBlur = blur * s; ctx.shadowOffsetX = ox * s; ctx.shadowOffsetY = oy * s;
    P(); ctx.fillStyle = '#000'; ctx.fill(); ctx.restore();
  }
  function innerAO(ctx, P, blur, a, lw) { // 클립 안에서 호출: 가장자리 안쪽으로 번지는 음영 (우하단이 더 어둡게)
    const s = dev(ctx); ctx.save(); ctx.shadowColor = 'rgba(0,0,0,' + a + ')'; ctx.shadowBlur = blur * s; ctx.shadowOffsetX = -2500 * s - 2.2 * s; ctx.shadowOffsetY = -3.2 * s;
    ctx.translate(2500, 0); P(); ctx.strokeStyle = '#000'; ctx.lineWidth = lw || 6; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore();
  }

  /* ───────── 월드좌표 노이즈 (전 파츠에 일관된 녹/때) ───────── */
  function hash(ix, iy, s) { let h = Math.imul(ix | 0, 374761393) ^ Math.imul(iy | 0, 668265263) ^ Math.imul(s | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function vnoise(x, y, s) { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), a = hash(ix, iy, s), b = hash(ix + 1, iy, s), c = hash(ix, iy + 1, s), d = hash(ix + 1, iy + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  function fbm(x, y, s) { return vnoise(x, y, s) * .56 + vnoise(x * 2.07, y * 2.07, s + 7) * .29 + vnoise(x * 4.13, y * 4.13, s + 13) * .15; }
  /* DK식 타일 질감: 값 노이즈를 알파로 쓰는 256px 타일 */
  let _tx = null;
  function noiseTex(size, cell, color, lo, hi, seed) {
    const c = mkCanvas(); if (!c) return null; c.width = size; c.height = size;
    const x = c.getContext('2d'), img = x.createImageData(size, size), r = rng(seed);
    const layers = [1, 2, 4].map(f => { const n = Math.max(2, Math.round(size / cell * f)); return { n, v: Array.from({ length: n * n }, r) }; });
    const s3 = t => t * t * (3 - 2 * t);
    for (let py = 0; py < size; py++) for (let px = 0; px < size; px++) {
      let v = 0, amp = .57;
      for (const L of layers) {
        const n = L.n, g = L.v, fx = px / size * n, fy = py / size * n, ix = fx | 0, iy = fy | 0, tx = s3(fx - ix), ty = s3(fy - iy);
        const a = g[iy * n + ix], b = g[iy * n + (ix + 1) % n], cc = g[((iy + 1) % n) * n + ix], d = g[((iy + 1) % n) * n + (ix + 1) % n];
        v += amp * ((a + (b - a) * tx) * (1 - ty) + (cc + (d - cc) * tx) * ty); amp *= .5;
      }
      const t = Math.max(0, Math.min(1, (v - lo) / (hi - lo))), i = (py * size + px) * 4;
      img.data[i] = color[0]; img.data[i + 1] = color[1]; img.data[i + 2] = color[2]; img.data[i + 3] = t * 255;
    }
    x.putImageData(img, 0, 0); return c;
  }
  function TX() {
    return _tx || (_tx = {
      grime: noiseTex(256, 40, [4, 3, 3], .46, .74, 101), rust: noiseTex(256, 48, [108, 52, 34], .55, .78, 102),
      pale: noiseTex(256, 30, [168, 180, 184], .56, .82, 103), pit: noiseTex(256, 5, [0, 0, 0], .62, .8, 104),
      grain: noiseTex(192, 2.2, [205, 196, 188], .55, .95, 105)
    });
  }
  function texture(ctx, tex, alpha, box, scale, seed) { // 클립 안에서 호출
    if (!tex) return; const pat = ctx.createPattern(tex, 'repeat'), ox = hash(seed | 0, 1, 5) * 256, oy = hash(seed | 0, 2, 5) * 256;
    ctx.save(); ctx.globalAlpha = alpha; ctx.translate(box[0], box[1]); ctx.scale(scale, scale); ctx.translate(-ox, -oy);
    ctx.fillStyle = pat; ctx.fillRect(ox - 2, oy - 2, (box[2] - box[0]) / scale + 4, (box[3] - box[1]) / scale + 4); ctx.restore();
  }
  function ridge(ctx, p, w, a) { // 판금 능선: 어두운 그림자선 + 밝은 모서리선 + 가는 하이라이트
    w = w || 1.6; a = a == null ? .6 : a;
    const ln = (pp, c, lw) => { ctx.beginPath(); pp.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); };
    ln(p.map(q => [q[0] + 1.6, q[1] + 1]), 'rgba(0,0,0,.75)', w * 1.8); ln(p, 'rgba(190,188,188,' + a + ')', w); ln(p.map(q => [q[0] - .4, q[1] - .4]), 'rgba(240,240,244,' + (a * .5) + ')', w * .4);
  }
  function rustField(ctx, x0, y0, x1, y1, amt) { // 클립 안에서 호출: 노이즈 기반 녹 번짐 + 검은 때
    const st = 3;
    for (let y = Math.floor(y0 / st) * st; y < y1; y += st) for (let x = Math.floor(x0 / st) * st; x < x1; x += st) {
      const n = fbm(x / 34, y / 34, 2) * .62 + fbm(x / 8, y / 64, 5) * .5, a = Math.min(.36, Math.max(0, (n - .63) * 2.3)) * amt;
      if (a > .03) { ctx.fillStyle = 'rgba(' + (n > .86 ? '128,70,38,' : '92,52,38,') + a.toFixed(2) + ')'; ctx.fillRect(x, y, st + .6, st + .6); }
      const d = fbm(x / 21, y / 21, 11), b = Math.min(.5, Math.max(0, (d - .6) * 2.6)) * amt;
      if (b > .04) { ctx.fillStyle = 'rgba(6,5,6,' + b.toFixed(2) + ')'; ctx.fillRect(x, y, st + .6, st + .6); }
    }
  }
  function crack(ctx, x, y, a, len, seed, dep) { // 갈라진 균열 (가지 포함)
    const r = rng(seed), p = [[x, y]], br = []; let px = x, py = y;
    for (let i = 0; i < 6; i++) { a += (r() - .5) * 1.2; const l = len / 6 * (.6 + r() * .8); px += Math.cos(a) * l; py += Math.sin(a) * l; p.push([px, py]); if (dep < 2 && r() > .62) br.push([px, py, a + (r() > .5 ? .9 : -.9), len * .38, seed + i * 17 + 3]); }
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); p.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.lineWidth = 1.8 - dep * .5; ctx.stroke();
    ctx.beginPath(); p.forEach((q, i) => i ? ctx.lineTo(q[0] + 1.1, q[1] + 1.1) : ctx.moveTo(q[0] + 1.1, q[1] + 1.1)); ctx.strokeStyle = 'rgba(205,208,218,.3)'; ctx.lineWidth = .8; ctx.stroke();
    br.forEach(b => crack(ctx, b[0], b[1], b[2], b[3], b[4], dep + 1));
  }

  /* ───────── 재질 ───────── */
  /* 녹슨 흑철 판금: 무광 곡면 + 사면 + 점식 + 균열 + 녹 번짐/녹물 + 모서리 칠 벗겨짐 + 흠집 + 핏자국 */
  function metal(ctx, pts, o) {
    o = o || {}; const [x0, y0, x1, y1] = bbox(pts), w = x1 - x0, h = y1 - y0, P = () => o.sm ? sm(ctx, pts) : poly(ctx, pts, o.r == null ? 5 : o.r);
    const lt = (o.lt == null ? 1 : o.lt) * .7, ru = o.rust == null ? 3 : o.rust;
    dropShadow(ctx, P, 9, 3, 6, .66);
    P(); ctx.fillStyle = lin(ctx, x0, y0, x1 + w * .2, y1, [[0, o.c0 || '#575a62'], [.4, o.c1 || '#2a292d'], [1, o.c2 || '#0b0a0c']]); ctx.fill();
    ctx.save(); P(); ctx.clip(); ctx.lineJoin = 'round';
    ctx.fillStyle = 'rgba(54,34,28,.14)'; ctx.fillRect(x0, y0, w, h);
    const rg = ctx.createRadialGradient(x0 + w * .3, y0 + h * .25, 1, x0 + w * .3, y0 + h * .25, Math.max(w, h) * .75);
    rg.addColorStop(0, 'rgba(196,206,226,' + (.34 * lt) + ')'); rg.addColorStop(.45, 'rgba(150,160,180,' + (.1 * lt) + ')'); rg.addColorStop(1, 'rgba(150,160,180,0)'); ctx.fillStyle = rg; ctx.fillRect(x0, y0, w, h);
    const sp = lin(ctx, x0, y0, x0 + w, y0 + h * .55, [[0, 'rgba(235,242,255,0)'], [.2, 'rgba(235,242,255,0)'], [.27, 'rgba(235,242,255,' + (.26 * lt) + ')'], [.34, 'rgba(235,242,255,0)'], [.66, 'rgba(160,175,200,0)'], [.74, 'rgba(160,175,200,.1)'], [.82, 'rgba(160,175,200,0)']]); ctx.fillStyle = sp; ctx.fillRect(x0, y0, w, h);
    const ao = o.ao == null ? 1 : o.ao;   // 1 = 기존 음영 · 사지 판금은 <1 로 안쪽 어둠을 줄여 속이 파여 보이지 않게
    P(); ctx.strokeStyle = 'rgba(0,0,0,' + (.28 * ao) + ')'; ctx.lineWidth = Math.min(22, Math.max(w, h) * .3); ctx.stroke();
    innerAO(ctx, P, Math.min(18, Math.max(6, Math.min(w, h) * .3)), .92 * ao, 7); innerAO(ctx, P, 4, .8 * ao, 3);
    ctx.translate(2.4, 2.4); P(); ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 4; ctx.stroke(); ctx.translate(-4.8, -4.8); P(); ctx.strokeStyle = 'rgba(210,218,236,' + (.6 * lt) + ')'; ctx.lineWidth = 2.6; ctx.stroke(); ctx.translate(2.4, 2.4);
    if (w > 34 && h > 30 && o.trim !== false) { const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; ctx.save(); ctx.translate(cx, cy); ctx.scale(.8, .8); ctx.translate(-cx, -cy); P(); ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 2.6; ctx.stroke(); ctx.translate(2, 2); P(); ctx.strokeStyle = 'rgba(200,210,230,.2)'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore(); }
    { const bx = [x0, y0, x1, y1], sd = (o.seed || 1) * 7; texture(ctx, TX().grime, .6, bx, .55, sd); texture(ctx, TX().rust, ru / 3 * .13, bx, .5, sd + 1); texture(ctx, TX().pale, .36 * lt / .7, bx, .34, sd + 2); texture(ctx, TX().pit, .3, bx, .7, sd + 3); }
    if (w > 30 && h > 30) { const hg = ctx.createRadialGradient(x0 + w * .3, y0 + h * .22, 0, x0 + w * .3, y0 + h * .22, Math.max(w, h) * .2); hg.addColorStop(0, 'rgba(240,243,250,' + (.4 * lt) + ')'); hg.addColorStop(1, 'rgba(240,243,250,0)'); ctx.fillStyle = hg; ctx.fillRect(x0, y0, w, h); }
    /* 녹/때 (월드 노이즈) */
    if (ru > 0) rustField(ctx, x0, y0, x1, y1, ru / 3);
    const r = rng((o.seed || 1) * 977 + 13), n = o.scr == null ? 8 : o.scr; ctx.lineCap = 'round';
    /* 균열 */
    const nc = o.crack == null ? (w * h > 9000 ? 2 : (w * h > 3200 ? 1 : 0)) : o.crack;
    for (let i = 0; i < nc; i++) crack(ctx, x0 + w * (.15 + r() * .7), y0 + h * (.1 + r() * .6), r() * 6.28, Math.min(w, h) * .7 + 10, (o.seed || 1) * 31 + i * 7, 0);
    /* 흠집 */
    for (let i = 0; i < n; i++) { const x = x0 + r() * w, y = y0 + r() * h, l = 8 + r() * 24, a = r() * 3.14; ctx.strokeStyle = 'rgba(200,210,225,.3)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke(); if (r() > .5) { ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.beginPath(); ctx.moveTo(x + 1.5, y + 1.5); ctx.lineTo(x + 1.5 + Math.cos(a) * l * .7, y + 1.5 + Math.sin(a) * l * .7); ctx.stroke(); } }
    /* 점식(pitting) */
    for (let i = 0; i < 70; i++) { const x = x0 + r() * w, y = y0 + r() * h; ctx.fillStyle = r() > .5 ? 'rgba(0,0,0,.26)' : 'rgba(190,200,215,.12)'; ctx.fillRect(x, y, 1 + r() * 2.6, 1 + r() * 2.6); }
    /* 녹물 줄무늬 */
    for (let i = 0; i < Math.ceil(ru / 2); i++) { const x = x0 + r() * w, y = y0 + r() * h * .6, l = 10 + r() * h * .5; ctx.strokeStyle = lin(ctx, x, y, x, y + l, [[0, 'rgba(96,50,34,.26)'], [1, 'rgba(96,50,34,0)']]); ctx.lineWidth = 1.5 + r() * 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (r() - .5) * 3, y + l); ctx.stroke(); }
    for (let i = 0; i < (o.blood == null ? 1 : o.blood); i++) { const x = x0 + r() * w, y = y0 + r() * h, q = 4 + r() * 12, gg = ctx.createRadialGradient(x, y, 0, x, y, q); gg.addColorStop(0, 'rgba(110,20,16,.62)'); gg.addColorStop(1, 'rgba(110,20,16,0)'); ctx.fillStyle = gg; ctx.fillRect(x - q, y - q, q * 2, q * 2); }
    /* 좌상단 모서리 반짝임 */
    { let b = pts[0]; for (const q of pts) if (q[0] + q[1] * 1.2 < b[0] + b[1] * 1.2) b = q; const gl = ctx.createRadialGradient(b[0] + 3, b[1] + 3, 0, b[0] + 3, b[1] + 3, Math.min(14, Math.max(w, h) * .22)); gl.addColorStop(0, 'rgba(245,248,255,' + (.55 * lt) + ')'); gl.addColorStop(1, 'rgba(245,248,255,0)'); ctx.fillStyle = gl; ctx.fillRect(b[0] - 14, b[1] - 14, 34, 34); }
    /* 모서리 칠 벗겨짐 */
    P(); ctx.setLineDash([2, 6, 4, 13]); ctx.strokeStyle = 'rgba(200,196,190,.3)'; ctx.lineWidth = 2.2; ctx.stroke(); ctx.setLineDash([]);
    ctx.restore(); P(); ctx.strokeStyle = '#050507'; ctx.lineWidth = o.lw || 2.8; ctx.lineJoin = 'round'; ctx.stroke();
  }
  function spike(ctx, x, y, tx, ty, w, bone) { // 곡선 가시 (금속/뼈)
    tx = x + (tx - x) * .78; ty = y + (ty - y) * .78; w *= .9;
    const dx = tx - x, dy = ty - y, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, nx = -uy, ny = ux, h = w / 2, k = .13;
    const b1 = [x + nx * h, y + ny * h], b2 = [x - nx * h, y - ny * h], tp = [tx + nx * l * k * .6, ty + ny * l * k * .6];
    const c1 = [x + ux * l * .55 + nx * (h * .5 + l * k), y + uy * l * .55 + ny * (h * .5 + l * k)], c2 = [x + ux * l * .55 + nx * (-h * .5 + l * k), y + uy * l * .55 + ny * (-h * .5 + l * k)];
    const S = () => { ctx.beginPath(); ctx.moveTo(b1[0], b1[1]); ctx.quadraticCurveTo(c1[0], c1[1], tp[0], tp[1]); ctx.quadraticCurveTo(c2[0], c2[1], b2[0], b2[1]); ctx.closePath(); };
    dropShadow(ctx, S, 4, 1.5, 3, .6);
    ctx.fillStyle = bone ? lin(ctx, x, y, tp[0], tp[1], [[0, '#2a2218'], [.4, '#8c826c'], [1, '#d8d0bc']]) : lin(ctx, x, y, tp[0], tp[1], [[0, '#141417'], [.4, '#4b4f57'], [1, '#a4a9b2']]); S(); ctx.fill();
    ctx.save(); S(); ctx.clip();
    if (!bone) { ctx.fillStyle = lin(ctx, x, y, x + ux * l * .62, y + uy * l * .62, [[0, 'rgba(118,60,34,.6)'], [1, 'rgba(118,60,34,0)']]); ctx.fillRect(x - l, y - l, l * 3, l * 3); }
    ctx.fillStyle = lin(ctx, x - nx * h, y - ny * h, x + nx * h, y + ny * h, [[0, 'rgba(0,0,0,.5)'], [.55, 'rgba(0,0,0,0)']]); ctx.fillRect(x - l, y - l, l * 3, l * 3);
    ctx.beginPath(); ctx.moveTo(x + nx * h * .3, y + ny * h * .3); ctx.quadraticCurveTo((c1[0] + c2[0]) / 2, (c1[1] + c2[1]) / 2, tp[0], tp[1]); ctx.strokeStyle = 'rgba(240,244,252,.4)'; ctx.lineWidth = 1.3; ctx.stroke(); ctx.restore();
    S(); ctx.strokeStyle = '#050507'; ctx.lineWidth = 1.8; ctx.lineJoin = 'round'; ctx.stroke();
  }
  function rivet(ctx, x, y, r) {
    r = r || 3.3; ctx.beginPath(); ctx.arc(x + 1, y + 1.5, r, 0, 6.3); ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fillStyle = lin(ctx, x - r, y - r, x + r, y + r, [[0, '#8c8f97'], [.6, '#44464d'], [1, '#1d1e22']]); ctx.fill(); ctx.strokeStyle = '#050507'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.beginPath(); ctx.arc(x + r * .25, y + r * .35, r * .55, 0, 6.3); ctx.fillStyle = 'rgba(112,58,34,.3)'; ctx.fill();
    ctx.beginPath(); ctx.arc(x - r * .3, y - r * .3, r * .32, 0, 6.3); ctx.fillStyle = 'rgba(235,238,245,.5)'; ctx.fill();
  }
  function leather(ctx, pts, seed, c0, c1, o) { // 가죽: 결(자글자글) → 갈라진 주름 → 균열 → 쓸림 → 땀/때 → 모서리 닳음 → 박음질 구멍
    o = o || {}; const [x0, y0, x1, y1] = bbox(pts), P = () => o.sm ? sm(ctx, pts) : poly(ctx, pts, 5), w = x1 - x0, h = y1 - y0, area = w * h, r = rng(seed || 3), bx = [x0, y0, x1, y1];
    dropShadow(ctx, P, 7, 2, 5, .62);
    P(); ctx.fillStyle = lin(ctx, x0, y0, x1, y1, [[0, c0 || '#5e4636'], [.5, (c0 && c1) ? c1 : '#2e211a'], [1, c1 || '#170b07']]); ctx.fill();
    ctx.save(); P(); ctx.clip(); ctx.lineCap = 'round';
    // 1) 가죽 결: 작은 알갱이 (어두운 홈 + 밝은 볼록)
    for (let i = 0, n = Math.min(900, area / 12 | 0); i < n; i++) { const x = x0 + r() * w, y = y0 + r() * h; ctx.fillStyle = r() < .6 ? 'rgba(0,0,0,.2)' : 'rgba(214,160,122,.07)'; ctx.fillRect(x, y, .7 + r() * 1.3, .7 + r() * 1.1); }
    // 2) 주름: 짙은 골 + 바로 옆 밝은 마루 (짝선), 일부는 가지를 쳐서 갈라진 모양
    const horiz = w > h * 1.15;
    for (let i = 0, n = 2 + Math.min(7, area / 1300 | 0); i < n; i++) {
      const x = x0 + r() * w, y = y0 + r() * h, a = (horiz ? 1.45 : .12) + (r() - .5) * .7, l = 12 + r() * Math.min(34, Math.max(w, h) * .45), ex = x + Math.sin(a) * l, ey = y + Math.cos(a) * l * (horiz ? -1 : 1), cx = (x + ex) / 2 + (r() - .5) * 8, cy = (y + ey) / 2 + (r() - .5) * 8;
      curve(ctx, [x, y, cx, cy, ex, ey], 'rgba(0,0,0,.5)', 1.3); ctx.save(); ctx.translate(.9, 1.2); curve(ctx, [x, y, cx, cy, ex, ey], 'rgba(214,160,122,.16)', 1); ctx.restore();
      if (r() < .45) { const t = .3 + r() * .4, px = x + (ex - x) * t, py = y + (ey - y) * t; curve(ctx, [px, py, px + (r() - .5) * 8, py + (r() - .5) * 8, px + (r() - .5) * 14, py + (r() - .5) * 14], 'rgba(0,0,0,.42)', .8); }
    }
    // 3) 마른 균열 (가는 꺾인 선 + 옆의 밝은 모서리)
    for (let i = 0, n = Math.min(5, area / 2400 | 0); i < n; i++) {
      let x = x0 + r() * w, y = y0 + r() * h, a = r() * 6.28; const seg = []; seg.push([x, y]);
      for (let k = 0; k < 4; k++) { a += (r() - .5) * 1.4; x += Math.cos(a) * (3 + r() * 5); y += Math.sin(a) * (3 + r() * 5); seg.push([x, y]); }
      ctx.beginPath(); seg.forEach((p, k) => k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = .8; ctx.stroke();
      ctx.beginPath(); seg.forEach((p, k) => k ? ctx.lineTo(p[0] + .8, p[1] + .9) : ctx.moveTo(p[0] + .8, p[1] + .9)); ctx.strokeStyle = 'rgba(214,170,134,.14)'; ctx.lineWidth = .6; ctx.stroke();
    }
    // 4) 쓸림 자국: 모서리/튀어나온 곳이 닳아 밝아진 자리 + 긁힌 선
    for (let i = 0, n = 2 + Math.min(5, area / 1800 | 0); i < n; i++) {
      const ed = r() < .6, x = ed ? (r() < .5 ? x0 + r() * w * .2 : x1 - r() * w * .2) : x0 + r() * w, y = ed ? (r() < .5 ? y0 + r() * h * .25 : y1 - r() * h * .25) : y0 + r() * h, q = 5 + r() * 11, gg = ctx.createRadialGradient(x, y, 0, x, y, q);
      gg.addColorStop(0, 'rgba(196,166,140,.22)'); gg.addColorStop(1, 'rgba(196,166,140,0)'); ctx.save(); ctx.translate(x, y); ctx.rotate(r() * 3); ctx.scale(1.6, .7); ctx.translate(-x, -y); ctx.fillStyle = gg; ctx.fillRect(x - q, y - q, q * 2, q * 2); ctx.restore();
      for (let k = 0; k < 3; k++) { const a = -.5 + r() * .9, l = 3 + r() * 8, sx = x + (r() - .5) * q, sy = y + (r() - .5) * q * .6; line(ctx, [sx, sy], [sx + Math.cos(a) * l, sy + Math.sin(a) * l], 'rgba(222,190,156,.3)', .7); }
    }
    // 5) 땀·때: 큰 어두운 얼룩 + 아래쪽 그을음
    for (let i = 0; i < 5; i++) { const x = x0 + r() * w, y = y0 + r() * h, q = 8 + r() * 18, gg = ctx.createRadialGradient(x, y, 0, x, y, q); gg.addColorStop(0, 'rgba(12,7,5,.42)'); gg.addColorStop(1, 'rgba(12,7,5,0)'); ctx.fillStyle = gg; ctx.fillRect(x - q, y - q, q * 2, q * 2); }
    ctx.fillStyle = lin(ctx, 0, y0 + h * .5, 0, y1, [[0, 'rgba(8,4,3,0)'], [1, 'rgba(8,4,3,.36)']]); ctx.fillRect(x0, y0 + h * .5, w, h * .52);
    texture(ctx, TX().grime, .66, bx, .3, (seed || 3) * 5); texture(ctx, TX().pale, .1, bx, .2, (seed || 3) * 5 + 1); texture(ctx, TX().rust, .03, bx, .4, (seed || 3) * 5 + 2); texture(ctx, TX().pit, .22, bx, .35, (seed || 3) * 5 + 3);
    // 6) 박음질: 솔기 둘레의 땀 번짐 → 바늘구멍 → 실 (그림자 + 실)
    if (o.stitch) {
      const sc = Math.max(.72, 1 - 7 / Math.min(w, h)), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, S = () => { ctx.save(); ctx.translate(cx, cy); ctx.scale(sc, sc); ctx.translate(-cx, -cy); P(); ctx.restore(); };
      ctx.lineWidth = 9; ctx.strokeStyle = 'rgba(8,4,3,.2)'; S(); ctx.stroke(); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(8,4,3,.22)'; S(); ctx.stroke();
      ctx.save(); ctx.translate(cx, cy); ctx.scale(sc, sc); ctx.translate(-cx, -cy); ctx.lineCap = 'butt'; ctx.lineJoin = 'round';
      P(); ctx.setLineDash([3.4, 4.6]); ctx.translate(.7, .9); ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 1.7; ctx.stroke(); ctx.translate(-.7, -.9);
      P(); ctx.strokeStyle = 'rgba(214,186,148,.4)'; ctx.lineWidth = 1.1; ctx.stroke();
      ctx.lineCap = 'round'; P(); ctx.setLineDash([.01, 8]); ctx.lineDashOffset = -5.6; ctx.strokeStyle = 'rgba(0,0,0,.65)'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.setLineDash([]); ctx.restore();
    }
    innerAO(ctx, P, Math.min(12, Math.max(4, Math.min(w, h) * .35)), .85, 5);
    // 7) 모서리: 좌상단 밝은 스침 + 불규칙하게 닳아 벗겨진 가장자리 + 우하단 그림자
    ctx.translate(-2, -2); P(); ctx.strokeStyle = 'rgba(215,160,125,.2)'; ctx.lineWidth = 2.2; ctx.stroke();
    { const d = []; for (let i = 0; i < 14; i++) d.push(2 + r() * 10, 3 + r() * 16); ctx.setLineDash(d); P(); ctx.strokeStyle = 'rgba(214,176,140,.34)'; ctx.lineWidth = 1.8; ctx.stroke(); ctx.setLineDash([]); }
    ctx.translate(4, 4); P(); ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
    P(); ctx.strokeStyle = '#0a0504'; ctx.lineWidth = 2.6; ctx.lineJoin = 'round'; ctx.stroke();
  }
  function strap(ctx, a, b, w, c) { // 가죽 띠: 박음질 + 가로 주름 + 가장자리 닳음 + 땀자국
    ctx.lineCap = 'butt'; line(ctx, [a[0] + 1.5, a[1] + 3], [b[0] + 1.5, b[1] + 3], 'rgba(0,0,0,.45)', w + 3);
    line(ctx, a, b, '#0a0504', w + 3.4); line(ctx, a, b, c || '#4d3b2e', w);
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux, r = rng((a[0] * 7.3 + a[1] * 13.1 + b[0] * 3.7 + w) | 0);
    const at = (t, s) => [a[0] + dx * t + nx * s, a[1] + dy * t + ny * s];
    // 아래쪽(우하단) 가장자리 그늘 / 위쪽 가장자리 밝은 스침
    line(ctx, at(0, w * .3), at(1, w * .3), 'rgba(0,0,0,.26)', w * .4);
    ctx.save(); ctx.translate(-1.4, -1.4); line(ctx, a, b, 'rgba(205,170,140,.26)', Math.max(1.4, w * .22)); ctx.restore();
    // 땀·때: 양끝(버클·리벳 쪽)이 더 어둡다
    [a, b].forEach(p => { const q = w * 1.4, g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], q); g.addColorStop(0, 'rgba(8,4,3,.38)'); g.addColorStop(1, 'rgba(8,4,3,0)'); ctx.fillStyle = g; ctx.fillRect(p[0] - q, p[1] - q, q * 2, q * 2); });
    // 가로 주름 (구부러지는 자리): 짙은 골 + 옆 밝은 마루
    for (let i = 0, n = Math.min(8, Math.max(1, L / 15 | 0)); i < n; i++) { const t = .06 + r() * .88, bl = (r() - .5) * 3, p = at(t, -w * .44), q = at(t, w * .44), m = at(t, bl); ctx.lineCap = 'round'; curve(ctx, [p[0], p[1], m[0], m[1], q[0], q[1]], 'rgba(0,0,0,.5)', 1.1); ctx.save(); ctx.translate(ux * 1.2, uy * 1.2); curve(ctx, [p[0], p[1], m[0], m[1], q[0], q[1]], 'rgba(214,160,122,.15)', .9); ctx.restore(); }
    // 쓸린 자국 + 가장자리 닳음 (불규칙한 대시)
    for (let i = 0, n = 2 + (L / 30 | 0); i < n; i++) { const t = r(), s = (r() - .5) * w * .7, p = at(t, s), l = (3 + r() * 10) / L; line(ctx, p, at(Math.min(1, t + l), s), 'rgba(205,172,140,.28)', .7 + r() * .8); }
    [-1, 1].forEach(sd => { const d = []; for (let i = 0; i < 14; i++) d.push(1 + r() * 7, 3 + r() * 14); ctx.setLineDash(d); line(ctx, at(0, sd * w * .5), at(1, sd * w * .5), sd < 0 ? 'rgba(214,176,140,.34)' : 'rgba(0,0,0,.3)', 1.1); ctx.setLineDash([]); });
    // 박음질: 그림자 + 실 + 바늘구멍
    ctx.lineCap = 'butt'; [.32, -.32].forEach((k, j) => { const A = at(0, w * k), B = at(1, w * k); ctx.setLineDash([3.4, 4.6]); line(ctx, [A[0] + .6, A[1] + .8], [B[0] + .6, B[1] + .8], 'rgba(0,0,0,.5)', 1.3); line(ctx, A, B, j ? 'rgba(225,195,150,.3)' : 'rgba(225,195,150,.4)', 1); ctx.setLineDash([.01, 8]); ctx.lineCap = 'round'; ctx.lineDashOffset = -5.6; line(ctx, A, B, 'rgba(0,0,0,.6)', 1.3); ctx.lineDashOffset = 0; ctx.lineCap = 'butt'; ctx.setLineDash([]); });
  }
  function buckle(ctx, x, y, w, h) {
    metal(ctx, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { r: 2.5, c0: '#8a8f99', c1: '#3b3e45', scr: 2, rust: 0, blood: 0, lw: 2, trim: false });
    ctx.fillStyle = '#08080a'; ctx.fillRect(x + w * .26, y + h * .26, w * .48, h * .48); ctx.fillStyle = '#9aa0aa'; ctx.fillRect(x + w * .46, y + 2, 3, h - 4);
  }
  let _mail = null;
  function mailPattern(ctx) {
    if (_mail) return _mail;
    const c = (typeof document !== 'undefined') ? document.createElement('canvas') : new OffscreenCanvas(12, 12); c.width = 12; c.height = 12;
    const m = c.getContext('2d'); m.fillStyle = '#07070a'; m.fillRect(0, 0, 12, 12); m.lineCap = 'round';
    const ring = (x, y) => {
      m.beginPath(); m.arc(x, y, 3.5, 0, 6.3); m.strokeStyle = '#141519'; m.lineWidth = 2.5; m.stroke();
      m.beginPath(); m.arc(x, y, 3.5, 0, 6.3); m.strokeStyle = '#30323a'; m.lineWidth = 1.5; m.stroke();
      m.beginPath(); m.arc(x, y, 3.5, 3.4, 5.0); m.strokeStyle = '#7a7f8a'; m.lineWidth = 1.2; m.stroke();
      m.beginPath(); m.arc(x, y, 3.5, .3, 1.4); m.strokeStyle = 'rgba(0,0,0,.75)'; m.lineWidth = 1.2; m.stroke();
    };
    for (const p of [[3, 3], [9, 3], [-3, 3], [15, 3], [0, 9], [6, 9], [12, 9], [0, -3], [6, -3], [12, -3], [3, 15], [9, 15], [-3, 15], [15, 15]]) ring(p[0], p[1]);
    _mail = ctx.createPattern(c, 'repeat'); return _mail;
  }
  function mail(ctx, pts, o) { // 링 하나하나를 어긋나게 쌓은 사슬 (링마다 약간 흔들리고 우측으로 갈수록 어두움)
    o = o || {}; const P = () => o.sm ? sm(ctx, pts) : poly(ctx, pts, 4), [x0, y0, x1, y1] = bbox(pts), rr = rng(Math.round(x0 * 7 + y0 * 13) + 5), R = 3.1;
    dropShadow(ctx, P, 8, 3, 6, .6);
    P(); ctx.fillStyle = '#0b0a0a'; ctx.fill();
    ctx.save(); P(); ctx.clip(); ctx.lineCap = 'round'; let row = 0;
    for (let y = y0; y < y1 + R; y += R * 1.25, row++) for (let x = x0 + (row % 2) * R; x < x1 + R; x += R * 2) {
      const jx = x + (rr() - .5) * .8, jy = y + (rr() - .5) * .8, v = 1 - (x - x0) / (x1 - x0 + 1) * .45, ang = row % 2 ? .5 : -.5;
      ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgb(' + (66 * v | 0) + ',' + (61 * v | 0) + ',' + (58 * v | 0) + ')'; ctx.beginPath(); ctx.ellipse(jx, jy, R, R * .8, ang, 0, 7); ctx.stroke();
      ctx.lineWidth = .8; ctx.strokeStyle = 'rgba(196,190,182,' + ((.15 + rr() * .4) * v).toFixed(2) + ')'; ctx.beginPath(); ctx.ellipse(jx, jy, R, R * .8, ang, 3.4, 4.9); ctx.stroke();
    }
    const bx = [x0, y0, x1, y1]; texture(ctx, TX().grime, .55, bx, .5, Math.round(x0 + y0));
    ctx.fillStyle = lin(ctx, x0, y0, x1, y1, [[0, 'rgba(0,0,0,.04)'], [1, 'rgba(0,0,0,.62)']]); ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    ctx.fillStyle = 'rgba(56,32,22,.2)'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    rustField(ctx, x0, y0, x1, y1, .5);
    innerAO(ctx, P, 14, .9, 8); innerAO(ctx, P, 5, .8, 3); ctx.restore();
    P(); ctx.strokeStyle = '#040405'; ctx.lineWidth = 2.4; ctx.stroke();
  }
  function cloth(ctx, pts, c0, c1, seed, folds, o) {
    o = o || {}; const [x0, y0, x1, y1] = bbox(pts), P = () => o.sm ? sm(ctx, pts) : poly(ctx, pts, 0);
    P(); ctx.fillStyle = lin(ctx, x0, y0, x1, y1, [[0, c0 || '#4a4642'], [.5, c1 ? c1 : '#16151a'], [1, c1 || '#0a0a0b']]); ctx.fill();
    ctx.save(); P(); ctx.clip(); const r = rng(seed || 5); ctx.lineCap = 'round';
    for (let i = 0; i < (folds || 8); i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), l = 30 + r() * 80, dir = o.dir || 1; ctx.strokeStyle = r() > .5 ? 'rgba(0,0,0,.46)' : 'rgba(165,160,152,.1)'; ctx.lineWidth = 2 + r() * 4; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + (r() * 24 - 12) * dir, y + l / 2, x + r() * 26 - 13, y + l); ctx.stroke(); }
    for (let i = 0; i < (folds || 8) * 6; i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), l = 8 + r() * 24; ctx.strokeStyle = r() > .5 ? 'rgba(0,0,0,.3)' : 'rgba(170,164,156,.08)'; ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (r() - .5) * 3, y + l); ctx.stroke(); }
    for (let i = 0; i < 4; i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), q = 14 + r() * 30, gg = ctx.createRadialGradient(x, y, 0, x, y, q); gg.addColorStop(0, 'rgba(6,5,5,.4)'); gg.addColorStop(1, 'rgba(6,5,5,0)'); ctx.fillStyle = gg; ctx.fillRect(x - q, y - q, q * 2, q * 2); }
    { const bx = [x0, y0, x1, y1]; texture(ctx, TX().grime, .6, bx, .8, (seed || 5) * 3); texture(ctx, TX().rust, .03, bx, .7, (seed || 5) * 3 + 1); texture(ctx, TX().pale, .06, bx, .5, (seed || 5) * 3 + 2); }
    innerAO(ctx, P, 16, .85, 8); ctx.restore();
    P(); ctx.strokeStyle = '#040404'; ctx.lineWidth = 2.2; ctx.lineJoin = 'round'; ctx.stroke();
  }
  function shred(ctx, x, y, len, w, bend, seed, c0, c1) { // 해진 천 가닥
    const r = rng(seed), L = 8, a = [], b = [];
    for (let i = 0; i <= L; i++) { const t = i / L, cx = x + bend * t * t + Math.sin(t * 5 + seed) * 3 * r(), cy = y + len * t, ww = w * (1 - t * .92) * (.7 + r() * .5); a.push([cx - ww / 2, cy]); b.push([cx + ww / 2, cy]); }
    sm(ctx, a.concat(b.reverse()).map((p, i, arr) => i === L || i === L + 1 ? [p[0], p[1], 1] : p));
    ctx.fillStyle = lin(ctx, x, y, x + bend, y + len, [[0, c0 || '#3a3835'], [1, c1 || '#0c0c0e']]); ctx.fill(); ctx.strokeStyle = '#050505'; ctx.lineWidth = 1.6; ctx.stroke();
  }

  /* ───────── 파츠 (참고 일러스트 좌표계) ───────── */
  /* ───────── 데스나이트식 겹판 도우미 ───────── */
  function tone(t) { const k = (r, g, b) => 'rgb(' + (r * t | 0) + ',' + (g * t | 0) + ',' + (b * t | 0) + ')'; return { c0: k(128, 132, 141), c1: k(76, 75, 82), c2: k(30, 29, 34) }; }
  function pl(ctx, pts, t, o) { // 톤(t)이 다른 판금 한 장 — 위 판은 어둡게, 아래/끝 판은 밝게 겹쳐서 입체감을 낸다
    return metal(ctx, pts, Object.assign({ r: 3, lt: Math.min(1.35, t), scr: 4, rust: 2, blood: 0, trim: false, crack: 0, lw: 2.2 }, tone(t), o || {}));
  }
  function axisPt(A, B, t, w) { const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1; return [A[0] + dx * t - dy / L * w, A[1] + dy * t + dx / L * w]; }
  function lamePoly(A, B, t0, t1, w0, w1, ext) { // 축 A→B 위에 놓이는 겹판 (끝이 살짝 뾰족하게 튀어나옴)
    ext = ext == null ? .035 : ext; const m = (t0 + t1) / 2;
    return [axisPt(A, B, t0, w0), axisPt(A, B, m, w0 * 1.06 + .3 * (w1 - w0)), axisPt(A, B, t1, w1), axisPt(A, B, t1 + ext, 0), axisPt(A, B, t1, -w1), axisPt(A, B, m, -(w0 * 1.06 + .3 * (w1 - w0))), axisPt(A, B, t0, -w0)];
  }
  function lameHi(ctx, A, B, t0, w0) { // 겹판 시작 모서리: 위쪽 밝은 선 + 아래쪽 그림자 이음선
    const a = axisPt(A, B, t0 + .012, w0 * .9), b = axisPt(A, B, t0 + .012, -w0 * .9), c = axisPt(A, B, t0 + .05, w0 * .8), d = axisPt(A, B, t0 + .05, -w0 * .8);
    line(ctx, c, d, 'rgba(0,0,0,.38)', 2.4); line(ctx, a, b, 'rgba(232,236,246,.5)', 1.3);
  }
  function bandPts(A, B, t, w) { return [axisPt(A, B, t, w), axisPt(A, B, t, -w)]; }

  /* ───────── 관절 도우미 (뼈대 좌표계 · 2본 IK · 다리 포즈) ───────── */
  function rotPt(p, c, a) { const s = Math.sin(a), k = Math.cos(a), x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * k - y * s, c[1] + x * s + y * k]; }
  function boneFrame(O, ang, len) { // 뼈 좌표계: 원점 O · y 축 = 뼈 방향(ang = 수직 아래 기준, + 는 화면 오른쪽) · x 축 = 뼈의 오른쪽. P(x,y) 가 뼈 기준 좌표를 월드 좌표로 바꾼다
    const ux = Math.sin(ang), uy = Math.cos(ang), rx = uy, ry = -ux;
    return { O: O, ang: ang, len: len, u: [ux, uy], r: [rx, ry], P: (x, y) => [O[0] + x * rx + y * ux, O[1] + x * ry + y * uy], end: [O[0] + len * ux, O[1] + len * uy] };
  }
  function ik2(S, T, l1, l2, side) { // 어깨 S → 목표 T 를 잇는 길이 l1·l2 두 뼈의 관절(팔꿈치) 위치. side(±1) 로 꺾이는 쪽을 고른다
    const dx = T[0] - S[0], dy = T[1] - S[1], d = Math.hypot(dx, dy) || 1, dd = Math.min(Math.max(d, Math.abs(l1 - l2) + 1e-3), l1 + l2 - 1e-3);
    const a = (l1 * l1 - l2 * l2 + dd * dd) / (2 * dd), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)), ux = dx / d, uy = dy / d;
    return [S[0] + ux * a - uy * h * side, S[1] + uy * a + ux * h * side];
  }
  function reach(S, T, U, F, Lh, wr, side) { // 어깨 S, 상완 U, 전완 F, 손(손목→걸이 Lh, 손목 꺾임 wr)이 목표 T 에 닿는 팔 포즈. 각도는 수직 아래 기준
    const l2 = Math.sqrt(F * F + Lh * Lh + 2 * F * Lh * Math.cos(wr)), phi = Math.atan2(Lh * Math.sin(wr), F + Lh * Math.cos(wr));
    const E = ik2(S, T, U, l2, side), aF = Math.atan2(T[0] - E[0], T[1] - E[1]) - phi;
    return { S: S, E: E, Wr: [E[0] + Math.sin(aF) * F, E[1] + Math.cos(aF) * F], aU: Math.atan2(E[0] - S[0], E[1] - S[1]), aF: aF, aH: aF + wr };
  }
  function pelvisPt(p) { const q = rotPt(p, POSE.W, POSE.pelvis.a); return [q[0] + POSE.pelvis.dx, q[1] + POSE.pelvis.dy]; } // 골반 좌표 → 월드(골반 기울기·이동 적용)
  function legPose(side) { // 다리 FK: 힙(골반 따라감) → 무릎(a1, T) → 발목(a1+a2). 정강이 길이는 발목이 ground 에 닿도록 계산
    const p = POSE.leg[side], H = pelvisPt(p.hip), T = p.T, a1 = p.a1, a2 = p.a1 + p.a2;
    const K = [H[0] + Math.sin(a1) * T, H[1] + Math.cos(a1) * T], S = (POSE.ground - K[1]) / Math.cos(a2);
    return { H: H, K: K, A: [K[0] + Math.sin(a2) * S, POSE.ground], T: T, S: S, a1: a1, a2: a2 };
  }

  /* 망토 도우미: 곡선 리본(주름) — 양끝이 가늘어지는 폴리곤이라 알파가 겹쳐도 구슬 무늬가 생기지 않는다 */
  function qpt(a, c, b, t) { const u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; }
  function ribbon(ctx, a, c, b, w, dx, col, prof) { // 곡선 a→c→b 를 따라 폭 w 의 부드러운 리본을 칠한다
    const N = 18, L = [], R = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, p = qpt(a, c, b, t), q = qpt(a, c, b, Math.min(1, t + .02)), o = qpt(a, c, b, Math.max(0, t - .02));
      let tx = q[0] - o[0], ty = q[1] - o[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
      const ww = w * (prof ? prof(t) : Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.15 + .02)), .7)) / 2;
      L.push([p[0] + dx - ty * ww, p[1] + ty * 0 + tx * ww]); R.push([p[0] + dx + ty * ww, p[1] - tx * ww]);
    }
    sm(ctx, L.concat(R.reverse()).map((p, i, arr) => i === N || i === N + 1 || i === 0 || i === arr.length - 1 ? [p[0], p[1], 1] : p)); ctx.fillStyle = col; ctx.fill();
  }
  function fibre(ctx, x, y, ex, ey, w, color, r) { // 끝으로 갈수록 가늘어지는 천 올 (DK wisp)
    const mx = (x + ex) / 2 + (r() - .5) * 14, my = (y + ey) / 2 + (r() - .35) * 12;
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.quadraticCurveTo(mx - w / 3, my, ex, ey); ctx.quadraticCurveTo(mx + w / 2, my, x + w / 2, y); ctx.fill();
  }
  function cloakLayer(ctx, pts, o) { // 천 한 겹: 그라데이션 → 주름 리본 → 올 → 질감 → 안쪽/아래 어둠 → AO
    const bb = bbox(pts), [x0, y0, x1, y1] = bb, P = () => o.sm ? sm(ctx, pts) : poly(ctx, pts, 0), r = rng(o.seed);
    P(); ctx.fillStyle = lin(ctx, x0, y0, x1, y1, o.stops.map((c, i, a) => [i / (a.length - 1), c])); ctx.fill();
    ctx.save(); P(); ctx.clip(); ctx.lineCap = 'round';
    // 1) 주름 리본 : 부드러운 어두운 골 → 짙은 코어 → 마루의 옅은 림라이트
    for (const [a, c, b, w] of o.folds) {
      ribbon(ctx, a, c, b, w * 3.4, w * .7, 'rgba(0,0,0,.10)'); ribbon(ctx, a, c, b, w * 2.3, w * .6, 'rgba(0,0,0,.17)');
      ribbon(ctx, a, c, b, w * 1.2, w * .55, 'rgba(0,0,0,.42)');
      ribbon(ctx, a, c, b, w * 1.9, -w * .5, 'rgba(130,124,118,.1)'); ribbon(ctx, a, c, b, w * .5, -w * .55, 'rgba(176,168,158,' + (o.rim || .17) + ')');
    }
    // 2) 가는 올 결 (주름 방향과 비슷하게 아래로)
    const n = (x1 - x0) * (y1 - y0) / 190;
    for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), l = 8 + r() * 28; ctx.strokeStyle = r() < .55 ? 'rgba(0,0,0,.3)' : 'rgba(150,142,132,.1)'; ctx.lineWidth = .5 + r() * .9; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + (r() - .3) * 4, y + l / 2, x + (r() - .1) * 8, y + l); ctx.stroke(); }
    // 3) 얼룩진 큰 그림자/먼지
    for (let i = 0, nb = Math.max(4, Math.min(26, (x1 - x0) * (y1 - y0) / 9000 | 0)); i < nb; i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), q = (o.blob || 14) + r() * (o.blob ? o.blob * 1.5 : 34), g = ctx.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, r() < .65 ? 'rgba(4,4,4,.34)' : 'rgba(150,146,140,.08)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.save(); ctx.translate(x, y); ctx.scale(.55, 1.7); ctx.translate(-x, -y); ctx.fillStyle = g; ctx.fillRect(x - q, y - q, q * 2, q * 2); ctx.restore(); }
    texture(ctx, TX().grime, .62, bb, .8, o.seed * 3); texture(ctx, TX().rust, .04, bb, .7, o.seed * 3 + 1); texture(ctx, TX().pale, .07, bb, .5, o.seed * 3 + 2);
    // 4) 안쪽(몸 쪽, 왼쪽)과 아래쪽이 더 어둡게
    if (!o.flat) {
    ctx.fillStyle = lin(ctx, x0, 0, x0 + (x1 - x0) * .55, 0, [[0, 'rgba(0,0,0,.5)'], [.55, 'rgba(0,0,0,.08)'], [1, 'rgba(0,0,0,0)']]); ctx.fillRect(x0 - 40, y0 - 40, x1 - x0 + 80, y1 - y0 + 80);
    ctx.fillStyle = lin(ctx, 0, y0 + (y1 - y0) * .42, 0, y1, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.5)']]); ctx.fillRect(x0 - 40, y0 + (y1 - y0) * .42, x1 - x0 + 80, (y1 - y0) * .6);
    ctx.fillStyle = lin(ctx, 0, y0, 0, y0 + 150, [[0, 'rgba(200,205,220,.1)'], [1, 'rgba(200,205,220,0)']]); ctx.fillRect(x0 - 40, y0, x1 - x0 + 80, 150); // 어깨 위 키라이트
    }
    innerAO(ctx, P, o.ao || 20, .9, o.aow || 9);
    ctx.restore();
  }
  function drawCloak(ctx) {
    const pts = jag([[514, 270], [566, 298], [610, 356], [632, 446], [664, 534], [726, 596], [792, 654], [772, 686], [792, 744], [764, 774], [772, 836], [742, 884], [716, 948], [700, 892], [678, 934], [660, 860], [632, 888], [612, 808], [580, 840], [552, 782], [522, 824], [486, 864], [470, 770], [494, 662], [490, 540], [480, 440], [478, 336]], 6, 11, 3);
    const hemIdx = [];  // 아랫단(들쭉날쭉한 끝)에 해당하는 점들
    pts.forEach((p, i) => { if (p[1] > 640 && p[0] > 470) hemIdx.push(i); });
    // ── 뒷겹 (안쪽 천): 더 어둡고 살짝 어긋나게
    const back = pts.map(p => [p[0] - 20, p[1] + 12]);
    cloakLayer(ctx, back, { seed: 12, stops: ['#2e2a26', '#141315', '#08080a'], rim: .1, folds: [[[560, 300], [540, 560], [520, 820], 12], [[530, 420], [520, 640], [500, 860], 10], [[600, 420], [610, 680], [590, 900], 10]] });
    { const r = rng(90); ctx.save(); ctx.globalCompositeOperation = 'source-over'; hemIdx.forEach((i, k) => { if (k % 2) return; const p = back[i]; for (let j = 0; j < 3; j++) fibre(ctx, p[0] - r() * 10, p[1] - 14 - r() * 20, p[0] + (r() - .6) * 22, p[1] + 14 + r() * 36, 1.5 + r() * 4, r() < .72 ? 'rgba(10,9,10,.9)' : 'rgba(58,55,52,.5)', r); }); ctx.restore(); }
    // ── 앞겹 (바깥 천)
    cloakLayer(ctx, pts, {
      seed: 11, stops: ['#6a645d', '#3e3a36', '#1f1e20', '#0e0e10'], rim: .3,
      folds: [[[590, 262], [650, 520], [722, 790], 11], [[570, 330], [606, 610], [650, 910], 13], [[612, 300], [700, 500], [786, 706], 8], [[556, 430], [566, 650], [566, 810], 10],
      [[604, 400], [650, 700], [706, 930], 12], [[640, 350], [706, 560], [764, 770], 6], [[540, 520], [526, 700], [496, 850], 8], [[652, 480], [696, 650], [738, 884], 8], [[582, 500], [624, 760], [626, 890], 6], [[520, 330], [560, 470], [600, 560], 7]]
    });
    // ── 접힌 주름이 겹치는 곳의 깊은 그림자 (좁고 진한 골)
    ctx.save(); poly(ctx, pts, 0); ctx.clip(); ctx.lineCap = 'round';
    [[[598, 300], [660, 540], [730, 800]], [[574, 380], [604, 640], [654, 920]], [[620, 420], [660, 700], [712, 930]], [[560, 460], [566, 660], [560, 820]]].forEach(q => { curve(ctx, [q[0][0], q[0][1], q[1][0], q[1][1], q[2][0], q[2][1]], 'rgba(0,0,0,.34)', 3.2); curve(ctx, [q[0][0], q[0][1], q[1][0], q[1][1], q[2][0], q[2][1]], 'rgba(0,0,0,.5)', 1.3); });
    ctx.restore();
    // ── 윤곽선 (굵고 거의 검정)
    poly(ctx, pts, 0); ctx.strokeStyle = '#040405'; ctx.lineWidth = 3.2; ctx.lineJoin = 'round'; ctx.stroke();
    // ── 구멍: 밝은 테두리를 먼저 칠한 뒤 가운데를 파낸다 (파낸 뒤엔 천 쪽 테두리만 남음)
    {
      const rr = rng(404);
      [[640, 520, 14, 26, .3], [700, 640, 18, 30, .2], [742, 764, 12, 22, .45], [662, 742, 10, 24, .25], [600, 600, 8, 16, .5], [584, 800, 7, 15, .15], [706, 860, 6, 14, .4]].forEach(([x, y, rx, ry, a]) => {
        const q = [], N = 9; for (let i = 0; i < N; i++) { const t = i / N * 6.283, m = .6 + rr() * .75; q.push([x + Math.cos(t) * rx * .62 * m * Math.cos(a) - Math.sin(t) * ry * .62 * m * Math.sin(a), y + Math.cos(t) * rx * .62 * m * Math.sin(a) + Math.sin(t) * ry * .62 * m * Math.cos(a)]); }
        sm(ctx, q); ctx.strokeStyle = 'rgba(0,0,0,.65)'; ctx.lineWidth = 7; ctx.stroke();
        ctx.save(); ctx.translate(-1, -1); sm(ctx, q); ctx.strokeStyle = 'rgba(176,168,158,.3)'; ctx.lineWidth = 2.2; ctx.stroke(); ctx.restore();
        ctx.save(); ctx.globalCompositeOperation = 'destination-out'; sm(ctx, q); ctx.fillStyle = '#000'; ctx.fill(); ctx.restore();
        for (let k = 0; k < 5; k++) { const t = rr() * 6.283, px = x + Math.cos(t) * rx * .55, py = y + Math.sin(t) * ry * .55; fibre(ctx, px, py, px + (rr() - .5) * 8, py + 6 + rr() * 12, 1.2 + rr() * 1.6, 'rgba(8,8,9,.85)', rr); }
      });
    }
    // ── 해진 아랫단: 가는 올을 빽빽하게 (어둡게 70% / 옅은 빛 30%), 가장 아래는 길게
    {
      const r = rng(505);
      hemIdx.forEach((i, k) => {
        const p = pts[i], low = Math.min(1, Math.max(0, (p[1] - 640) / 300)), cnt = 5 + (k % 3);
        for (let j = 0; j < cnt; j++) { const sx = p[0] - 6 + r() * 12, sy = p[1] - 12 - r() * 30, len = 22 + r() * (30 + 50 * low); fibre(ctx, sx, sy, sx + (r() - .55) * 20, p[1] + len * .55 + r() * 10, .9 + r() * 4.6, r() < .72 ? 'rgba(10,9,10,.93)' : 'rgba(86,82,78,' + (.25 + r() * .3) + ')', r); }
      });
      // 옆 가장자리(오른쪽 곡선)에도 보풀
      for (let i = 3; i < 9; i++) { const p = pts[i * 4 % pts.length]; if (p[0] < 600) continue; for (let j = 0; j < 4; j++) fibre(ctx, p[0] - 8 - r() * 8, p[1] + r() * 10, p[0] + 2 + r() * 8, p[1] + 20 + r() * 36, .8 + r() * 2.2, r() < .6 ? 'rgba(10,9,10,.85)' : 'rgba(100,95,90,.3)', r); }
      // 몸통 위쪽 천 위의 가는 올 (표면 보풀)
      ctx.save(); poly(ctx, pts, 0); ctx.clip(); for (let i = 0; i < 70; i++) { const x = 540 + r() * 230, y = 330 + r() * 560; fibre(ctx, x, y, x + 6 + r() * 24, y + 22 + r() * 60, .7 + r() * 1.9, r() < .5 ? 'rgba(4,4,5,.62)' : 'rgba(112,106,100,.22)', r); } ctx.restore();
    }
  }
  function drawQuiver(ctx) {
    ctx.save(); ctx.translate(-18, 22);
    const ends = [[564, 124], [586, 116], [608, 120], [628, 134], [645, 154], [598, 138], [574, 140]], base = [[548, 212], [558, 208], [568, 204], [578, 202], [588, 204], [564, 206], [554, 206]];
    ends.forEach((e, i) => {
      const b = base[i]; line(ctx, b, e, '#0b0807', 5); line(ctx, b, e, '#4a3a30', 2.6);
      const dx = e[0] - b[0], dy = e[1] - b[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, nx = -uy, ny = ux, bx = e[0] - ux * 44, by = e[1] - uy * 44;
      sm(ctx, [[bx, by, 1], [bx + nx * 8 + ux * 14, by + ny * 8 + uy * 14], [e[0] + nx * 6 - ux * 2, e[1] + ny * 6 - uy * 2], [e[0] + ux * 8, e[1] + uy * 8, 1], [e[0] - nx * 6 - ux * 2, e[1] - ny * 6 - uy * 2], [bx - nx * 8 + ux * 14, by - ny * 8 + uy * 14]]);
      ctx.fillStyle = lin(ctx, bx, by, e[0], e[1], [[0, '#101012'], [1, '#2a2a30']]); ctx.fill(); ctx.strokeStyle = '#4d4d58'; ctx.lineWidth = 1.2; ctx.stroke();
      line(ctx, [bx + ux * 4, by + uy * 4], [e[0] - ux * 2, e[1] - uy * 2], 'rgba(200,200,216,.32)', 1); for (let k = 1; k < 10; k++) { const q = k * 4.2; line(ctx, [bx + ux * q, by + uy * q], [bx + ux * q + nx * 7 + ux * 3, by + uy * q + ny * 7 + uy * 3], 'rgba(165,165,182,.36)', .8); line(ctx, [bx + ux * q, by + uy * q], [bx + ux * q - nx * 7 + ux * 3, by + uy * q - ny * 7 + uy * 3], 'rgba(0,0,0,.5)', .8); }
    });
    leather(ctx, [[526, 210], [580, 182], [604, 220], [596, 268], [546, 268]], 21, '#4a392e', '#150b08', { sm: true, stitch: true });
    ctx.beginPath(); ctx.ellipse(556, 196, 32, 11, -.5, 0, 6.3); ctx.fillStyle = '#0a0605'; ctx.fill(); ctx.strokeStyle = '#6a4636'; ctx.lineWidth = 3; ctx.stroke();
    { const rq = rng(217), d = []; for (let i = 0; i < 12; i++) d.push(2 + rq() * 9, 3 + rq() * 12); ctx.save(); ctx.setLineDash(d); ctx.beginPath(); ctx.ellipse(556, 196, 32, 11, -.5, 0, 6.3); ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 3; ctx.stroke(); ctx.setLineDash(d.slice().reverse()); ctx.beginPath(); ctx.ellipse(556, 195, 32, 11, -.5, 3.4, 6.3); ctx.strokeStyle = 'rgba(214,176,140,.35)'; ctx.lineWidth = 1.2; ctx.stroke(); ctx.restore(); }
    ends.forEach((e, i) => { const b = base[i]; line(ctx, [b[0], b[1] + 4], [b[0], b[1] - 2], '#0b0807', 5); });
    strap(ctx, [530, 232], [596, 236], 9); rivet(ctx, 540, 232); rivet(ctx, 586, 236);
    ctx.restore();
  }
  function bowGeom() { // 활 곡선(중심선 D · 법선 nm · 두께 ws): 그리기와 시위 걸이 계산이 같은 곡선을 쓴다
    const B = [[78, 125], [124, 172], [142, 232], [118, 300], [102, 362], [116, 432], [146, 480], [192, 528], [226, 596], [256, 666], [282, 744], [324, 794], [402, 834], [452, 886], [486, 948]];
    const D = dense(B, 14), n = D.length, nm = [], ws = [];
    for (let i = 0; i < n; i++) { const a = D[Math.max(i - 1, 0)], c = D[Math.min(i + 1, n - 1)], dx = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dx, dy) || 1; nm.push([-dy / l, dx / l]); const t = i / (n - 1), e = Math.min(1, t / .09, (1 - t) / .09), mid = Math.exp(-Math.pow((t - .5) / .1, 2)); ws.push((9 + 5 * Math.sin(Math.PI * t) + 5 * mid + 2.5 * Math.pow(Math.max(0, Math.sin(t * 46)), 3)) * (.25 + .75 * e)); }
    return { D: D, n: n, nm: nm, ws: ws };
  }
  function drawBow(ctx) {
    const g = bowGeom(), D = g.D, n = g.n, nm = g.nm, ws = g.ws;
    const side = s => D.map((p, i) => [p[0] + nm[i][0] * ws[i] * s, p[1] + nm[i][1] * ws[i] * s]);
    const L = side(1), R = side(-1).reverse(), outline = () => { ctx.beginPath(); L.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); R.forEach(p => ctx.lineTo(p[0], p[1])); ctx.closePath(); };
    ctx.save(); ctx.translate(4, 6); outline(); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill(); ctx.restore();
    outline(); ctx.fillStyle = lin(ctx, 80, 120, 480, 950, [[0, '#4a3d32'], [.5, '#2b2119'], [1, '#120c09']]); ctx.fill();
    ctx.save(); outline(); ctx.clip(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); D.forEach((p, i) => { const q = [p[0] - nm[i][0] * ws[i] * .35, p[1] - nm[i][1] * ws[i] * .35]; i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }); ctx.strokeStyle = 'rgba(185,165,140,.4)'; ctx.lineWidth = 3.4; ctx.stroke();
    ctx.beginPath(); D.forEach((p, i) => { const q = [p[0] + nm[i][0] * ws[i] * .55, p[1] + nm[i][1] * ws[i] * .55]; i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }); ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 5; ctx.stroke();
    const r = rng(77); for (let i = 0; i < 70; i++) { const k = (r() * (n - 2)) | 0, s = (r() - .5) * 1.4, p = D[k], q = D[k + 1], m = ws[k] * s; ctx.beginPath(); ctx.moveTo(p[0] + nm[k][0] * m, p[1] + nm[k][1] * m); ctx.lineTo(q[0] + nm[k + 1][0] * m, q[1] + nm[k + 1][1] * m); ctx.strokeStyle = r() > .5 ? 'rgba(15,8,5,.6)' : 'rgba(170,140,105,.2)'; ctx.lineWidth = .8 + r() * 1.2; ctx.stroke(); }
    ctx.restore(); outline(); ctx.strokeStyle = '#080503'; ctx.lineWidth = 2.6; ctx.lineJoin = 'round'; ctx.stroke();
    // 가죽 감김 (손잡이 + 마디)
    const band = (t, len, c0, c1) => { const i = Math.round(t * (n - 1)), p = D[i], m = nm[i], w = ws[i] + 4, tx = -m[1], ty = m[0], q = [[p[0] + m[0] * w - tx * len, p[1] + m[1] * w - ty * len], [p[0] + m[0] * w + tx * len, p[1] + m[1] * w + ty * len], [p[0] - m[0] * w + tx * len, p[1] - m[1] * w + ty * len], [p[0] - m[0] * w - tx * len, p[1] - m[1] * w - ty * len]]; leather(ctx, q, i, c0 || '#7e5642', c1 || '#2a170f'); };
    for (let t = .445; t < .565; t += .0135) band(t, 3.4, '#54433a', '#1d120d');
    [.12, .2, .3, .36, .4, .6, .66, .74, .84].forEach((t, k) => band(t, 6, '#6e5646', '#241711'));
    // 뼈 가시
    const sp = [[.1, 1, 34], [.18, -1, 40], [.27, -1, 34], [.34, 1, 30], [.38, -1, 50], [.43, -1, 62], [.57, -1, 66], [.62, 1, 44], [.69, -1, 40], [.78, 1, 36], [.86, -1, 32], [.93, 1, 26]];
    sp.forEach(([t, sd, ln]) => { const i = Math.round(t * (n - 1)), p = D[i], m = nm[i], tx = -m[1], ty = m[0], sg = sd, bx = p[0] + m[0] * ws[i] * sg * .8, by = p[1] + m[1] * ws[i] * sg * .8; spike(ctx, bx, by, bx + m[0] * sg * ln * .8 + tx * ln * .55, by + m[1] * sg * ln * .8 + ty * ln * .55, 15 + ln * .18, true); });
    { const bandT = [.12, .2, .3, .36, .4, .6, .66, .74, .84];   // 뼈 활 몸통에 새긴 룬 자국
      for (let t = .07; t < .94; t += .03) { if ((t > .43 && t < .575) || bandT.some(b => Math.abs(b - t) < .022)) continue;
        const i = Math.round(t * (n - 1)), p = D[i], m = nm[i], tx = -m[1], ty = m[0], w = ws[i], k = ((t * 100) | 0) % 3,
          a = [p[0] - tx * 3 + m[0] * w * .3, p[1] - ty * 3 + m[1] * w * .3], b = [p[0] + tx * (k ? 1 : 3) - m[0] * w * .3, p[1] + ty * (k ? 1 : 3) - m[1] * w * .3];
        line(ctx, a, b, 'rgba(8,4,2,.7)', 1.4); line(ctx, [a[0] + 1, a[1] + 1.2], [b[0] + 1, b[1] + 1.2], 'rgba(205,175,135,.32)', .7); } }
    spike(ctx, 80, 128, 62, 96, 9, true); spike(ctx, 484, 944, 494, 986, 9, true);
    ctx.lineCap = 'round'; return { D, nm, ws };
  }
  function drawString(ctx, rig) {
    /* 시위: 활 위 걸이(top) → 오른손 앵커(anchor) → 활 아래 걸이(bot). 세 점 모두 rig 에서 한 번만 계산해 손과 시위가 어긋나지 않는다 */
    const a = rig.top, h = rig.anchor, b = rig.bot;
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(a[0] + 1, a[1] + 1); ctx.lineTo(h[0] + 1, h[1] + 1); ctx.lineTo(b[0] + 1, b[1] + 1); ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(h[0], h[1]); ctx.lineTo(b[0], b[1]); ctx.strokeStyle = 'rgba(225,220,205,.78)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.restore();
  }

  /* ───────── 데스나이트식 사바톤(판금 부츠) ─────────
   * 데스나이트의 발 판금 좌표를 그대로 옮겨 DR 재질(pl/ridge/rivet)로 겹쳐 그린다.
   * 발목 보호대 → 뒤꿈치 블록 → 발등 겹판 3단 → 쐐기형 앞코 + 능선 + 리벳 */
  function drawSabaton(ctx, side, g) {
    /* ★ 작고 날렵한 사바톤: 발목에서 가늘게 모이는 발목판 → 낮은 굽 → 얇은 발등 겹판 3단 → 뾰족한 앞코. 발목 중심 (ax, ay) 기준.
     * 발 본체는 항상 바닥과 평행(POSE.leg.fa 로만 기울임)하고 바깥(L=왼쪽, R=오른쪽)을 향하며, 발목 보호대·안감만 정강이 각도(g.a2)를 따라 꺾인다 */
    const L = side === 'L', ax = g.A[0], ay = g.A[1], d = L ? -1 : 1, fa = POSE.leg[side].fa || 0, sd = L ? 60 : 80;
    ctx.save(); ctx.translate(ax, ay); ctx.rotate(fa); ctx.translate(-ax, -ay);
    const G = str => str.trim().split(/\s+/).map(t => { const a = t.split(',').map(Number); return [ax + d * a[0], ay + a[1]]; });
    const Gs = str => G(str).map(p => rotPt(p, [ax, ay], g.a2 - fa));   // 정강이 축을 따라 기운 발목 부위
    const Q = (str, t, o, f) => pl(ctx, (f || G)(str), t, Object.assign({ r: 1.6, scr: 4, rust: 2.2, lw: 2.2, sm: false }, o || {}));
    leather(ctx, Gs('-11,-8 11,-8 13,18 -13,18'), 85 + (L ? 0 : 1), '#241712', '#080302');
    Q('-13,10 13,8 14,30 -14,32', .9, { seed: sd }, Gs);                                     // 발목 보호대
    Q('-20,58 -24,92 44,96 52,92 40,74 8,58', .86, { seed: sd + 1, r: 2 });                 // 밑창/앞코 받침 (어두움)
    Q('-20,28 6,28 12,56 14,88 -6,92 -26,88 -26,56', 1.0, { seed: sd + 2 });                 // 뒤꿈치 블록
    Q('-10,22 14,20 28,42 44,72 48,90 18,92 2,66 -10,46', 1.06, { seed: sd + 3, sm: true }); // 발등 한 장판 (발목에서 앞코로 흘러내림)
    Q('-8,34 14,32 22,44 0,50', .9, { seed: sd + 4, r: 1.5 });                               // 겹판 1
    Q('2,54 22,52 34,68 12,74', 1.12, { seed: sd + 5, r: 1.5 });                             // 겹판 2
    Q('36,72 48,80 52,92 36,94', 1.3, { seed: sd + 6, lt: 1.35, r: 1.5 });                   // 앞코 덮개
    ridge(ctx, G('-2,26 16,46 34,72 48,88'), 1.3, .55);
    ridge(ctx, G('-18,40 -20,66 -18,88'), 1.1, .4);
    G('0,34 14,40 16,60 -14,70').forEach(q => rivet(ctx, q[0], q[1], 1.9));
    spike(ctx, ax - d * 24, ay + 56, ax - d * 38, ay + 48, 6);
    ctx.restore();
  }

  function legBody(ctx, side, g) {
    /* ★ 다리 한 짝 = 3관절 체인. 허벅지 판은 힙→무릎 축, 그리브는 무릎→발목 축, 무릎 보호대는 두 뼈의 이등분 축에 맞춰 그려서
     *   관절이 접혀도 판이 겹치며 이어진다. 원본(수직 다리) 좌표를 뼈 좌표로 변환해 재사용 (허벅지 y=620~820, 정강이 y=820~985) */
    const out = side === 'L' ? -1 : 1, sd = side === 'L' ? 81 : 82;
    const th = boneFrame(g.H, g.a1, g.T), sh = boneFrame(g.K, g.a2, g.S), kf = boneFrame(g.K, (g.a1 + g.a2) / 2, 0);
    const tp = (x, y) => th.P(x, (y - 620) * g.T / 200), sp = (x, y) => sh.P(x, (y - 820) * g.S / 165), kp = (x, y) => kf.P(x, y - 820);
    const TP = a => a.map(q => tp(q[0], q[1])), SP = a => a.map(q => sp(q[0], q[1])), KP = a => a.map(q => kp(q[0], q[1]));
    const rv = (p, r) => rivet(ctx, p[0], p[1], r), sk = (a, b, w) => spike(ctx, a[0], a[1], b[0], b[1], w);
    // 안감(가죽): 허벅지 → 무릎 관절 → 정강이 순으로 이어지는 3조각 (무릎이 접혀도 틈이 안 보이게 관절 조각을 둔다)
    leather(ctx, TP([[-40, 620], [40, 620], [38, 700], [32, 770], [29, 828], [-29, 828], [-32, 770], [-38, 700]]), sd, '#33271f', '#0b0605', { sm: true });
    leather(ctx, SP([[-27, 812], [27, 812], [30, 872], [25, 924], [16, 972], [-16, 972], [-25, 924], [-30, 872]]), sd + 1, '#33271f', '#0b0605', { sm: true });
    leather(ctx, KP([[-31, 800], [0, 792], [31, 800], [35, 826], [0, 856], [-35, 826]]), sd + 2, '#2a1f19', '#0b0605', { sm: true });
    // 허벅지 갑(퀴스): 판 2장 + 사슬 받침
    mail(ctx, TP([[-37, 640], [37, 640], [30, 760], [-30, 760]]), { sm: true });
    pl(ctx, TP([[-36, 668], [0, 661], [36, 668], [34, 724], [27, 774], [0, 781], [-27, 774], [-34, 724]]), .9, { seed: sd + 3, sm: true, scr: 5, rust: 2, ao: .62 });
    pl(ctx, TP([[-30, 748], [0, 742], [30, 748], [27, 786], [0, 797], [-27, 786]]), 1.08, { seed: sd + 4, sm: true, scr: 4, ao: .62 });
    ridge(ctx, dense(TP([[-3, 676], [-2, 720], [-1, 770]]), 5), 1.4, .5); ridge(ctx, dense(TP([[-31, 682], [-28, 730], [-22, 774]]), 5), 1.1, .35); ridge(ctx, dense(TP([[32, 684], [30, 730], [24, 774]]), 5), 1.1, .3);
    [[-22, 690, 2.2], [22, 688, 2.2], [-17, 758, 2.1], [17, 758, 2.1]].forEach(q => rv(tp(q[0], q[1]), q[2]));
    // 무릎 보호대(폴레인): 이등분 축 기준 · 바깥쪽 가시 하나
    pl(ctx, KP([[-29, 804], [0, 788], [29, 804], [31, 830], [0, 853], [-31, 830]]), 1.26, { seed: sd + 5, sm: true, scr: 5, rust: 3, ao: .7 });
    pl(ctx, KP([[-29, 804], [2, 822], [0, 853], [-31, 830]]), .84, { seed: sd + 6, r: 2, scr: 3, ao: .7 });
    pl(ctx, KP([[29, 804], [31, 830], [0, 853], [2, 822]]), 1.4, { seed: sd + 7, r: 2, scr: 3, ao: .7 });
    ridge(ctx, dense(KP([[9, 794], [2, 822], [0, 848]]), 5), 1.4, .6); rv(kp(-15, 816), 2.2); rv(kp(17, 818), 2.2);
    sk(kp(out * 29, 820), kp(out * 47, 810), 9);
    // 정강이(그리브): 무릎 아래에서 발목으로 가늘어지는 겹판 3장
    const ax = sp(0, 846), bx = sp(0, 972);
    [[.0, .36, 23, 25, .84], [.3, .66, 25, 21, 1.0], [.6, .98, 21, 14.5, 1.3]].forEach(([a, b, w0, w1, t], i) => pl(ctx, lamePoly(ax, bx, a, b, w0, w1, .035), t, { seed: sd + 10 + i, sm: false, scr: 4, crack: i === 1 ? 1 : 0, rust: 2, ao: .62 }));
    [.0, .3, .6].forEach((t, i) => lameHi(ctx, ax, bx, t, [23, 25, 21][i]));
    ridge(ctx, [.04, .4, .7, .96].map(t => axisPt(ax, bx, t, 0)), 1.4, .5);
    ridge(ctx, [.06, .5, .92].map(t => axisPt(ax, bx, t, -17)), 1, .3);
    [[-13, 862], [13, 860], [-12, 912], [12, 910]].forEach(q => rv(sp(q[0], q[1]), 2));
    strap(ctx, sp(-19, 922), sp(19, 920), 5);
    sk(sp(out * 22, 900), sp(out * 38, 892), 6);
  }

  function drawLegs(ctx) {
    /* 다리는 월드 좌표(골반 기울기가 반영된 힙 위치)에서 직접 그린다 → 발목 y 가 두 다리 모두 ground 로 같다 */
    const gL = legPose('L'), gR = legPose('R'), tl = boneFrame(gL.H, gL.a1, gL.T), tr = boneFrame(gR.H, gR.a1, gR.T);
    // 두 허벅지 사이를 메우는 어두운 속옷 천 (다리를 벌렸을 때 사타구니가 비치지 않도록)
    const a = tl.P(10, 20), b = tr.P(-10, 20), c = tr.P(-22, 150), e = tl.P(22, 150), mid = [(c[0] + e[0]) / 2, Math.min(c[1], e[1]) + 30];
    cloth(ctx, jag([a, b, c, [mid[0] + 22, mid[1] + 10], [mid[0], mid[1] + 34], [mid[0] - 22, mid[1] + 8], e], 4, 5, 1), '#2b2826', '#0a0a0b', 33, 6, { dir: 1 });
    legBody(ctx, 'L', gL); drawSabaton(ctx, 'L', gL);
    legBody(ctx, 'R', gR); drawSabaton(ctx, 'R', gR);
  }

  function drawSkirt(ctx) {
    /* ★ 허리에서 엉덩이로 퍼지는 짧은 A라인 치마 + 양 엉덩이 둥근 태셋. 골반이 처지고 다리가 벌어진 만큼 밑단이 옆으로 늘어나고(spread) 체중 쪽이 더 내려온다(drop).
     *   원래 윤곽 점들을 wp() 로 휘어서 그린다 (허리선 y≈556 은 고정, 아래로 갈수록 영향이 커짐) */
    const SK = POSE.skirt, cx = 435, s01 = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
    const wp = p => { const dx = p[0] - cx, s = dx < 0 ? 0 : 1, k = s01((p[1] - 556) / 150), e = Math.min(1, Math.abs(dx) / 90); return [cx + dx * (1 + (SK.spread[s] - 1) * k), p[1] + k * SK.drop[s] * e].concat(p.slice(2)); };
    const W2 = a => a.map(wp), wq = q => { const a = wp([q[0], q[1]]), b = wp([q[2], q[3]]), c = wp([q[4], q[5]]); return [a[0], a[1], b[0], b[1], c[0], c[1]]; };
    cloth(ctx, jag(W2([[352, 560], [518, 556], [530, 614], [536, 660], [520, 694], [498, 676], [476, 700], [454, 680], [432, 706], [410, 680], [386, 700], [364, 674], [346, 620]]), 4, 3, 1), '#3c3835', '#0a0a0c', 15, 18, { dir: 1 });
    [[392, 580, 384, 630, 376, 686], [430, 580, 432, 640, 428, 718], [468, 580, 474, 630, 484, 692]].forEach(q => { q = wq(q); curve(ctx, q, 'rgba(0,0,0,.5)', 4); ctx.save(); ctx.translate(3, 0); curve(ctx, q, 'rgba(160,155,148,.13)', 2); ctx.restore(); });
    mail(ctx, W2([[356, 592], [384, 590], [380, 650], [352, 654]]), { sm: true }); mail(ctx, W2([[486, 590], [514, 592], [518, 650], [490, 654]]), { sm: true });
    // 중앙 찢긴 앞치마 천 (다리를 벌려 길게 늘어뜨림)
    cloth(ctx, jag(W2([[418, 584], [452, 584], [458, 690], [450, 792], [438, 726], [428, 816], [414, 700]]), 4, 9, 1), '#2b2826', '#0a0a0b', 31, 8, { dir: 1 });
    // 태셋: 엉덩이 곡선을 따르는 둥근 가죽+판금
    leather(ctx, W2([[319, 566], [372, 570], [382, 612], [370, 660], [343, 677], [322, 640], [311, 600]]), 51, '#58463a', '#1a0d09', { sm: true, stitch: true });
    pl(ctx, W2([[326, 624], [376, 620], [370, 662], [344, 681], [322, 654]]), 1.12, { seed: 151, sm: true, scr: 4 });
    leather(ctx, W2([[488, 570], [551, 566], [561, 604], [548, 644], [524, 673], [498, 660], [486, 616]]), 52, '#58463a', '#1a0d09', { sm: true, stitch: true });
    pl(ctx, W2([[498, 622], [552, 624], [544, 664], [524, 681], [496, 656]]), 1.12, { seed: 152, sm: true, scr: 4 });
    [[337, 598], [356, 610], [346, 644], [504, 602], [527, 598], [534, 636]].forEach(p => { const q = wp(p); rivet(ctx, q[0], q[1], 2.6); });
    strap(ctx, wp([332, 620]), wp([378, 616]), 5);
  }

  function strapC(ctx, ctrl, w, c) { // 곡선을 따라 흐르는 가죽띠 (가슴 곡면 / 허리선을 따라가는 띠)
    const D = dense(ctrl, 10), n = D.length, nrm = i => { const a = D[Math.max(i - 1, 0)], b = D[Math.min(i + 1, n - 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; };
    const path = (ox, oy, off) => { ctx.beginPath(); D.forEach((p, i) => { const q = nrm(i), x = p[0] + q[0] * (off || 0) + ox, y = p[1] + q[1] * (off || 0) + oy; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); };
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
    path(1.5, 3); ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = w + 3; ctx.stroke();
    path(0, 0); ctx.strokeStyle = '#0a0504'; ctx.lineWidth = w + 3.4; ctx.stroke();
    path(0, 0); ctx.strokeStyle = c || '#4d3b2e'; ctx.lineWidth = w; ctx.stroke();
    path(0, 0, w * .3); ctx.strokeStyle = 'rgba(0,0,0,.26)'; ctx.lineWidth = w * .4; ctx.stroke();
    path(-1.4, -1.4); ctx.strokeStyle = 'rgba(205,170,140,.26)'; ctx.lineWidth = Math.max(1.4, w * .22); ctx.stroke();
    [.32, -.32].forEach((k, j) => { path(0, 0, w * k); ctx.setLineDash([3.4, 4.6]); ctx.strokeStyle = j ? 'rgba(225,195,150,.3)' : 'rgba(225,195,150,.42)'; ctx.lineWidth = 1; ctx.stroke(); ctx.setLineDash([]); });
    const r = rng((ctrl[0][0] * 7 + ctrl[0][1] * 3 + w) | 0);
    for (let i = 0; i < 6; i++) { const k = 3 + ((r() * (n - 6)) | 0), q = nrm(k), p = D[k]; curve(ctx, [p[0] - q[0] * w * .44, p[1] - q[1] * w * .44, p[0] + (r() - .5) * 3, p[1] + (r() - .5) * 3, p[0] + q[0] * w * .44, p[1] + q[1] * w * .44], 'rgba(0,0,0,.5)', 1.1); }
    ctx.restore();
  }
  function drawBody(ctx) {
    /* ★ 여성 실루엣: 어깨(좁음) → 가슴 → 갈비뼈 아래 → 잘록한 허리(±36) → 둥근 엉덩이(±84). 중심선 x = 435 */
    mail(ctx, [[404, 294], [466, 294], [506, 322], [506, 366], [496, 412], [480, 452], [477, 488], [491, 526], [516, 566], [524, 606], [346, 606], [354, 566], [379, 526], [393, 488], [390, 452], [374, 412], [364, 366], [364, 322]], { sm: true });
    /* 왼쪽 허리 주머니 / 오른쪽 단검 (엉덩이 곡선을 따라 매달림) */
    leather(ctx, [[324, 566], [352, 556], [358, 612], [336, 620], [320, 596]], 61, '#4f3d31', '#170b07', { sm: true, stitch: true }); strap(ctx, [326, 578], [356, 572], 5); rivet(ctx, 340, 600, 3);
    ctx.save(); ctx.translate(-40, 18); ctx.lineCap = 'round'; line(ctx, [494, 516], [590, 690], '#070404', 18); line(ctx, [494, 516], [590, 690], '#46302a', 13); ctx.save(); ctx.translate(-3, -2); line(ctx, [494, 516], [590, 690], 'rgba(210,150,115,.25)', 3.4); ctx.restore();
    metal(ctx, [[580, 672], [608, 706], [590, 700]], { scr: 0, blood: 0, rust: 0, trim: false }); line(ctx, [585, 678], [598, 702], '#a2a8b3', 4); ctx.restore();
    /* 코르셋 판: 갈비뼈 → 허리까지 점점 좁아지고, 위쪽 가장자리가 곡선으로 휘어 몸통 곡면을 따른다 */
    const lame = (yt, yb, wt, wb, sag, seed, c0) => metal(ctx, [[435 - wt, yt], [435, yt + sag], [435 + wt, yt], [435 + wb, yb], [435, yb + sag * .8], [435 - wb, yb]], { seed, c0, scr: 3, rust: 1, blood: 0, r: 4 });
    lame(440, 462, 56, 50, 6, 20, '#5f6570'); lame(458, 480, 50, 44, 6, 21, '#565c66'); lame(476, 498, 44, 40, 5, 24, '#4b5059');
    etch(ctx, [388, 450, 435, 468, 482, 450]); etch(ctx, [394, 468, 435, 485, 476, 468]); etch(ctx, [398, 486, 435, 500, 472, 486]);
    /* 흉갑: 좌우 컵을 곡선으로 새로 그림 (BUST 로 볼륨 조절, 안쪽 위 모서리 기준으로 바깥/아래로만 커짐) */
    const cup = (sg, seed, o) => {
      ctx.save(); ctx.translate(435, 346); ctx.scale(BUST, BUST); ctx.translate(-435, -346);
      const X = x => 435 + (x - 435) * sg;
      metal(ctx, [[433, 344], [410, 332], [384, 338], [366, 358], [362, 388], [372, 416], [394, 432], [418, 430], [434, 414], [436, 380]].map(p => [X(p[0]), p[1]]), Object.assign({ seed, c0: '#838a96', c1: '#2e323a', sm: true, scr: 6, trim: false }, o));
      ctx.restore();
    };
    cup(1, 22); cup(-1, 23, { blood: 2 });
    line(ctx, [435, 344], [435, 424], 'rgba(0,0,0,.7)', 3.2); ctx.save(); ctx.translate(2.2, 0); line(ctx, [435, 350], [435, 416], 'rgba(205,215,232,.3)', 1.3); ctx.restore();
    [[402, 384], [468, 386]].forEach(([x, y]) => { const g = ctx.createRadialGradient(x - 5 * (x < 435 ? 1 : -1), y - 10, 1, x, y, 32 * BUST); g.addColorStop(0, 'rgba(240,244,252,.62)'); g.addColorStop(.5, 'rgba(200,210,230,.14)'); g.addColorStop(1, 'rgba(235,240,250,0)'); ctx.fillStyle = g; ctx.fillRect(x - 44, y - 44, 88, 88); });
    curve(ctx, [364, 404, 398, 446, 434, 424], 'rgba(0,0,0,.65)', 3); curve(ctx, [506, 406, 472, 448, 436, 426], 'rgba(0,0,0,.65)', 3);
    ctx.save(); ctx.translate(0, 2.6); curve(ctx, [365, 404, 398, 446, 434, 424], 'rgba(205,215,232,.3)', 1.3); curve(ctx, [505, 406, 472, 448, 436, 426], 'rgba(205,215,232,.3)', 1.3); ctx.restore();
    // 흉곽 아래 겹판(컵 아래를 감싸는 곡선판) · 쇄골판 (목선을 따라 둥글게) · 흉골 능선판
    pl(ctx, [[368, 412], [398, 436], [435, 444], [472, 436], [502, 412], [500, 438], [470, 456], [435, 462], [400, 456], [370, 438]], 1.14, { seed: 26, sm: true, scr: 5, rust: 3 });
    pl(ctx, [[388, 320], [410, 308], [435, 304], [460, 308], [482, 320], [490, 338], [466, 346], [435, 342], [404, 346], [380, 338]], .8, { seed: 27, sm: true, scr: 5, rust: 3 });
    pl(ctx, [[428, 340], [435, 334], [442, 340], [441, 394], [435, 414], [429, 394]], 1.2, { seed: 28, sm: true, scr: 3, rust: 2 });
    ridge(ctx, dense([[435, 346], [435, 380], [435, 414]], 5), 1.4, .6); ridge(ctx, dense([[392, 340], [435, 332], [478, 340]], 6), 1.1, .45);
    ridge(ctx, dense([[372, 428], [435, 448], [498, 428]], 6), 1.3, .5);
    [[392, 330], [478, 330], [435, 336], [380, 420], [490, 420], [435, 448], [406, 462], [464, 462]].forEach(([x, y]) => rivet(ctx, x, y, 2.3));
    [[388, 352, .3, 22, 7], [482, 356, 2.4, 18, 8]].forEach(([x, y, a, l, sd]) => { ctx.save(); ctx.lineCap = 'round'; const q = rng(sd), pts = [[x, y]]; let px = x, py = y, aa = a; for (let k = 0; k < 4; k++) { aa += (q() - .5) * 1.2; px += Math.cos(aa) * l / 4; py += Math.sin(aa) * l / 4; pts.push([px, py]); } ctx.beginPath(); pts.forEach((p, k) => k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.lineWidth = 1.2; ctx.stroke(); ctx.translate(.9, .9); ctx.beginPath(); pts.forEach((p, k) => k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.strokeStyle = 'rgba(214,222,238,.25)'; ctx.lineWidth = .8; ctx.stroke(); ctx.restore(); });
    /* 가죽띠: 왼쪽 어깨에서 가슴 곡면을 따라 오른쪽 옆구리로 / 반대편 가는 띠가 갈비뼈 아래에서 교차 */
    strapC(ctx, [[480, 344], [470, 400], [448, 440], [424, 470]], 6, '#4a2c20');
    strapC(ctx, [[384, 328], [418, 366], [456, 404], [500, 430]], 10); buckle(ctx, 436, 380, 14, 16);
    rivet(ctx, 392, 336); rivet(ctx, 494, 432);
    /* 허리 코르셋 끈 + 엉덩이에 걸치는 낮은 벨트(가운데가 처진 곡선) */
    strapC(ctx, [[400, 498], [435, 506], [470, 498]], 7, '#6a402f');
    leather(ctx, [[358, 540], [396, 548], [435, 554], [474, 548], [512, 540], [522, 556], [514, 580], [474, 586], [435, 590], [396, 586], [356, 580], [348, 556]], 71, '#80503c', '#24130d', { stitch: true, sm: true });
    strapC(ctx, [[356, 566], [435, 576], [514, 566]], 7, '#5e3a2c');
    buckle(ctx, 418, 556, 34, 30); for (let x = 366; x < 510; x += 22) if (x < 410 || x > 458) rivet(ctx, x, 578 - Math.abs(x - 435) * .02, 2.8);
    strap(ctx, [444, 586], [450, 654], 8); buckle(ctx, 441, 620, 14, 14);
    shred(ctx, 372, 584, 60, 14, -10, 21); shred(ctx, 412, 588, 54, 10, 6, 22); shred(ctx, 490, 584, 62, 12, 12, 23);
  }

  function drawArm(ctx, S, E, Wr, o) {
    /* 팔 한 짝: 상완(사슬 + 겹판 2) · 전완(사슬 + 겹판 4 + 끈) · 팔꿈치 보호대 · 손목 보호대.
     * 어깨 S → 팔꿈치 E → 손목 Wr 의 실제 뼈 축을 따라 그려서 어떤 각도에서도 이음새가 맞는다. o.part: 'upper' | 'fore' | 'all' */
    o = o || {}; const part = o.part || 'all', sd = o.seed || 70, sw = o.sw || 1;
    const U = Math.hypot(E[0] - S[0], E[1] - S[1]), F = Math.hypot(Wr[0] - E[0], Wr[1] - E[1]);
    const aU = Math.atan2(E[0] - S[0], E[1] - S[1]), aF = Math.atan2(Wr[0] - E[0], Wr[1] - E[1]), eb = boneFrame(E, (aU + aF) / 2, 0), EP = a => a.map(q => eb.P(q[0], q[1]));
    if (part !== 'fore') {
      mail(ctx, lamePoly(S, E, -.04, 1.03, 17, 15.5, 0), {});
      [[.4, .64, 17, 17.5, .85], [.6, .86, 17.5, 16, 1.0]].forEach(([a, b, w0, w1, t], i) => pl(ctx, lamePoly(S, E, a, b, w0, w1, .03), t, { seed: sd + i, sm: false, ao: .62 }));
      [[.52, 6], [.74, -6]].forEach(([t, w]) => { const p = axisPt(S, E, t, w); rivet(ctx, p[0], p[1], 2.2); });
    }
    if (part === 'upper') return;
    // 전완
    mail(ctx, lamePoly(E, Wr, 0, .97, 16, 11, 0), {});
    const FP = [[.08, .38, 19, 19, 1.0], [.32, .6, 19, 16, 1.12], [.54, .8, 16, 13.5, 1.2], [.74, .94, 13.5, 11.5, 1.08]];
    FP.forEach(([a, b, w0, w1, t], i) => pl(ctx, lamePoly(E, Wr, a, b, w0, w1, .04), t, { seed: sd + 10 + i, scr: 4, crack: i === 1 ? 1 : 0, ao: .62 }));
    FP.forEach((q, i) => lameHi(ctx, E, Wr, q[0], q[2]));
    ridge(ctx, [.1, .4, .68, .93].map(t => axisPt(E, Wr, t, 3)), 1.4, .5);
    [.36, .66].forEach(t => { const [p, q] = bandPts(E, Wr, t, 17); strap(ctx, p, q, 4.5); });
    FP.forEach(q => { const p = axisPt(E, Wr, q[0], 10), r = axisPt(E, Wr, q[0], -10); rivet(ctx, p[0], p[1], 1.9); rivet(ctx, r[0], r[1], 1.9); });
    { const p = axisPt(E, Wr, .5, 18 * sw), q = axisPt(E, Wr, .5, 35 * sw); spike(ctx, p[0], p[1], q[0] - 6 * sw, q[1] - 2, 8); }
    // 팔꿈치 보호대: 두 뼈의 이등분 축 기준, 작고 둥글게 + 가시 하나(굽은 바깥쪽)
    pl(ctx, EP([[-22, -11], [0, -20], [22, -11], [26, 11], [4, 26], [-20, 15]]), 1.2, { seed: sd + 20, sm: true, crack: 1, scr: 5, rust: 3, ao: .7 });
    pl(ctx, EP([[-22, -11], [2, 4], [4, 26], [-20, 15]]), .84, { seed: sd + 21, r: 2, scr: 3, ao: .7 });
    pl(ctx, EP([[22, -11], [26, 11], [4, 26], [2, 4]]), 1.4, { seed: sd + 22, r: 2, scr: 3, ao: .7 });
    ridge(ctx, dense(EP([[8, -16], [2, 4], [2, 22]]), 5), 1.4, .6); { const p = eb.P(2, -2); rivet(ctx, p[0], p[1], 2.4); }
    { let ix = (S[0] - E[0]) / U + (Wr[0] - E[0]) / F, iy = (S[1] - E[1]) / U + (Wr[1] - E[1]) / F; const il = Math.hypot(ix, iy); let sx, sy;
      if (il > .35) { sx = -ix / il; sy = -iy / il; } else { sx = -(Wr[1] - E[1]) / F * sw; sy = (Wr[0] - E[0]) / F * sw; }
      spike(ctx, E[0] + sx * 21, E[1] + sy * 21, E[0] + sx * 46, E[1] + sy * 46, 9); }
    // 손목 보호대
    pl(ctx, lamePoly(E, Wr, .9, 1.03, 12.5, 11.5, 0), .9, { seed: sd + 30, r: 2, ao: .7 }); { const [p, q] = bandPts(E, Wr, .95, 12.5); strap(ctx, p, q, 4); }
  }
  function drawHandL(ctx) { // 활 손잡이를 쥔 손: 활 좌표계에서 원본 좌표 그대로 그린다 (손잡이에 고정)
    pl(ctx, [[200, 548], [240, 543], [250, 572], [234, 592], [208, 584], [196, 566]], .92, { seed: 89, sm: true });
    rivet(ctx, 216, 559, 2); rivet(ctx, 234, 557, 2); ridge(ctx, dense([[206, 554], [226, 550], [244, 554]], 5), 1.1, .4);
    for (let i = 0; i < 4; i++) {
      const y = 553 + i * 9.2, x = 206 + i * 2;
      pl(ctx, [[x - 4, y - 3.6], [x + 20, y - 4.2], [x + 22, y + 3.8], [x - 4, y + 4.4]], 1.3, { seed: 90 + i, r: 1.6, scr: 1, rust: 1, lw: 1.4 });
      pl(ctx, [[x + 20, y - 4.2], [x + 42, y - 3.6], [x + 45, y + 2.6], [x + 22, y + 3.8]], 1.15, { seed: 95 + i, r: 1.6, scr: 1, rust: 1, lw: 1.4 });
      line(ctx, [x + 20, y - 4.2], [x + 22, y + 3.8], 'rgba(0,0,0,.75)', 1.4); line(ctx, [x + 2, y - 3], [x + 18, y - 3.4], 'rgba(215,222,238,.3)', .9);
    }
    pl(ctx, [[208, 544], [236, 535], [244, 537], [246, 548], [214, 557]], 1.15, { seed: 99, r: 2, scr: 2 });
    pl(ctx, [[238, 535], [256, 540], [256, 550], [245, 550]], 1.0, { seed: 100, r: 2, scr: 1 });
    line(ctx, [238, 535], [245, 550], 'rgba(0,0,0,.75)', 1.4);
  }
  function drawHandR(ctx, hb) { // 시위를 거는 오른손: 손목 Wr 에서 손 방향(hb)으로 그린다. 손가락 걸이가 시위 앵커에 닿는다
    const H = a => a.map(q => hb.P(q[0], q[1])), P = (x, y) => hb.P(x, y);
    pl(ctx, H([[-10, 0], [10, -3], [15, 22], [8, 40], [-8, 40], [-14, 20]]), 1.12, { seed: 60, sm: true });
    [[-4, 12], [6, 12]].forEach(q => { const p = P(q[0], q[1]); rivet(ctx, p[0], p[1], 2); }); ridge(ctx, dense(H([[-8, 8], [0, 5], [10, 8]]), 5), 1.1, .4);
    [-9, -3, 3, 9].forEach((dx, i) => {
      const L = [30, 36, 34, 28][i], x = dx - 2.6, y = 38;
      pl(ctx, H([[x, y], [x + 5.2, y], [x + 5.4, y + L * .48], [x, y + L * .48]]), 1.3, { seed: 61 + i, r: 1.4, scr: 1, rust: 1, lw: 1.3 });
      pl(ctx, H([[x, y + L * .48], [x + 5.4, y + L * .48], [x + 4, y + L * .92], [x + 2.6, y + L], [x + 1, y + L * .9]]), 1.15, { seed: 66 + i, r: 1.2, scr: 1, rust: 1, lw: 1.3 });
      line(ctx, P(x, y + L * .48), P(x + 5.4, y + L * .48), 'rgba(0,0,0,.75)', 1.3);
    });
    pl(ctx, H([[-16, 6], [-8, 2], [-6, 28], [-12, 42], [-20, 26]]), 1.15, { seed: 70, r: 2, scr: 2 });
    line(ctx, P(-18, 20), P(-8, 22), 'rgba(0,0,0,.7)', 1.3);
  }

  function stitchLine(ctx, P, off, col, dash, lw) { // 클립 안에서: 가장자리에서 안쪽으로 off 만큼 들어간 박음질 선
    ctx.save(); ctx.translate(off[0], off[1]); P(); ctx.setLineDash(dash); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.stroke(); ctx.setLineDash([]); ctx.restore();
  }
  function drawCowl(ctx) {
    const pts = [[388, 264, 1], [416, 254], [452, 258], [484, 252], [498, 270, 1], [490, 302], [466, 328], [436, 348], [406, 328], [384, 302]], P = () => sm(ctx, pts), r = rng(912);
    dropShadow(ctx, P, 8, 2, 5, .6);
    cloakLayer(ctx, pts, { sm: true, seed: 91, flat: true, blob: 8, ao: 12, aow: 6, rim: .16, stops: ['#5e5a53', '#2e2c2a', '#121214'],
      folds: [[[378, 280], [420, 316], [500, 298], 6], [[384, 300], [432, 334], [496, 312], 5], [[404, 262], [414, 304], [434, 342], 6], [[470, 260], [480, 300], [462, 334], 6], [[440, 262], [452, 300], [448, 340], 4], [[372, 262], [388, 290], [400, 322], 4]] });
    ctx.save(); P(); ctx.clip();
    ctx.fillStyle = lin(ctx, 0, 300, 0, 346, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.55)']]); ctx.fillRect(360, 296, 160, 56);   // 아래쪽 어둠
    ctx.fillStyle = lin(ctx, 372, 0, 440, 0, [[0, 'rgba(0,0,0,.35)'], [1, 'rgba(0,0,0,0)']]); ctx.fillRect(366, 246, 80, 106);      // 안쪽(몸 쪽) 어둠
    stitchLine(ctx, P, [1.5, -4], 'rgba(0,0,0,.55)', [4, 4], 1.6); stitchLine(ctx, P, [0, -5.2], 'rgba(176,168,158,.28)', [4, 4], 1);  // 아랫단 박음질
    ctx.restore();
    P(); ctx.strokeStyle = '#040405'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
    for (let i = 0; i < 20; i++) { const x = 380 + r() * 124, y = 326 + r() * 12 - Math.abs(x - 440) * .06; fibre(ctx, x, y, x + (r() - .5) * 8, y + 5 + r() * 12, .8 + r() * 2, r() < .7 ? 'rgba(10,9,10,.9)' : 'rgba(92,88,82,.35)', r); }
  }
  function drawHead(ctx) {
    const hood = () => sm(ctx, [[444, 86], [402, 98], [372, 142], [362, 202], [366, 250], [382, 272, 1], [446, 280], [502, 264, 1], [507, 226], [503, 180], [484, 114]]);
    const hp = [[444, 86], [402, 98], [372, 142], [362, 202], [366, 250], [382, 272, 1], [446, 280], [502, 264, 1], [507, 226], [503, 180], [484, 114]];
    const faceP = () => sm(ctx, [[372, 176], [394, 150], [426, 150], [448, 182], [452, 232], [436, 260], [406, 270], [382, 258], [368, 222]]);
    dropShadow(ctx, hood, 9, 2, 5, .55);
    cloakLayer(ctx, hp, { sm: true, seed: 88, flat: true, blob: 10, ao: 16, aow: 9, rim: .3, stops: ['#625e57', '#35322f', '#17161a', '#09090b'],
      folds: [[[440, 92], [392, 150], [376, 250], 7], [[452, 94], [424, 140], [404, 262], 5], [[462, 100], [486, 170], [496, 266], 9], [[470, 104], [506, 180], [510, 258], 6], [[420, 96], [378, 150], [368, 236], 5], [[446, 100], [458, 190], [446, 276], 7], [[480, 120], [488, 200], [486, 270], 4]] });
    ctx.save(); hood(); ctx.clip(); const r = rng(88);
    // 얼굴 둘레 깊은 그늘 (안쪽으로 갈수록 검게)
    faceP(); ctx.strokeStyle = 'rgba(0,0,0,.22)'; ctx.lineWidth = 56; ctx.lineJoin = 'round'; ctx.stroke(); faceP(); ctx.strokeStyle = 'rgba(0,0,0,.34)'; ctx.lineWidth = 38; ctx.stroke(); faceP(); ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 22; ctx.stroke(); faceP(); ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.lineWidth = 10; ctx.stroke();
    // 이마 위 천이 말려 접힌 부분의 그림자 + 정수리 키라이트
    sm(ctx, [[392, 112], [424, 100], [468, 112], [486, 146], [466, 140], [430, 130], [400, 138]]); ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fill();
    const sh = ctx.createRadialGradient(432, 108, 4, 432, 108, 80); sh.addColorStop(0, 'rgba(215,210,200,.2)'); sh.addColorStop(1, 'rgba(215,210,200,0)'); ctx.fillStyle = sh; ctx.fillRect(340, 80, 200, 200);
    // 닳아 바랜 부분 + 얼룩
    [[480, 150, 14, 30, .1], [392, 178, 7, 18, -.2], [500, 224, 10, 22, .1]].forEach(([x, y, rx, ry, aa]) => { ctx.save(); ctx.translate(x, y); ctx.rotate(aa); ctx.scale(rx, ry); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, 'rgba(150,144,134,.14)'); g.addColorStop(1, 'rgba(150,144,134,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, 6.3); ctx.fill(); ctx.restore(); });
    // 뒷중심 솔기: 짙은 이음선 + 박음질
    ctx.lineCap = 'round'; const sq = [470, 96, 504, 170, 498, 268]; curve(ctx, sq, 'rgba(0,0,0,.5)', 2.4); ctx.save(); ctx.translate(-2, 0); ctx.setLineDash([3, 4]); curve(ctx, sq, 'rgba(180,172,160,.24)', .9); ctx.restore(); ctx.setLineDash([]);
    // 올이 풀린 표면 보풀
    for (let i = 0; i < 40; i++) { const x = 368 + r() * 146, y = 104 + r() * 160; fibre(ctx, x, y, x + (r() - .3) * 10, y + 10 + r() * 28, .6 + r() * 1.3, r() < .55 ? 'rgba(4,4,5,.5)' : 'rgba(120,114,106,.2)', r); }
    // 후드 바깥 테두리: 우하단 어둠 + 좌상단 림라이트
    hood(); ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 12; ctx.stroke();
    ctx.save(); ctx.translate(2.2, 2.6); hood(); ctx.strokeStyle = 'rgba(200,194,182,.34)'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
    ctx.restore(); hood(); ctx.strokeStyle = '#040404'; ctx.lineWidth = 3.4; ctx.stroke();
    /* 해진 가장자리 */
    sm(ctx, [[500, 192, 1], [510, 220, 1], [503, 228, 1], [513, 252, 1], [500, 250, 1], [506, 272, 1], [492, 262, 1]]); ctx.fillStyle = '#131212'; ctx.fill(); ctx.strokeStyle = '#030303'; ctx.lineWidth = 1.6; ctx.stroke();
    /* 얼굴 공동: 갸름한 타원 */
    const face = () => sm(ctx, [[372, 176], [394, 150], [426, 150], [448, 182], [452, 232], [436, 260], [406, 270], [382, 258], [368, 222]]);
    const fg = ctx.createRadialGradient(410, 210, 4, 410, 210, 70); fg.addColorStop(0, '#000'); fg.addColorStop(1, '#121114'); face(); ctx.fillStyle = fg; ctx.fill();
    ctx.save(); face(); ctx.clip(); ctx.translate(-5, -7); face(); ctx.strokeStyle = 'rgba(0,0,0,.95)'; ctx.lineWidth = 20; ctx.stroke(); ctx.restore();
    /* 눈매: 불빛 없이 어둠 속에 묻힌 눈 (눈썹 없음) */
    [[392, 196, -1], [430, 196, 1]].forEach(([x, y, d]) => { 
      curve(ctx, [x - 9, y, x, y - 6, x + 9, y - 1], 'rgba(0,0,0,.85)', 1.8); curve(ctx, [x + d * 9, y - 1, x + d * 13, y - 4, x + d * 16, y - 8], 'rgba(0,0,0,.9)', 1.3); curve(ctx, [x + d * 7, y - 3, x + d * 10, y - 7, x + d * 12, y - 11], 'rgba(0,0,0,.8)', 1.1); });
    /* 복면: 콧날과 턱선이 드러나는 천 */
    const mk = () => sm(ctx, [[376, 206], [394, 204], [410, 210], [426, 204], [446, 206], [452, 230], [442, 254], [424, 268], [406, 270], [388, 258], [376, 236]]);
    mk(); ctx.fillStyle = lin(ctx, 376, 204, 452, 270, [[0, '#3e3d44'], [.5, '#1e1d22'], [1, '#0d0d0f']]); ctx.fill(); ctx.strokeStyle = '#050506'; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.save(); mk(); ctx.clip();
    ctx.fillStyle = lin(ctx, 0, 204, 0, 272, [[0, 'rgba(0,0,0,.55)'], [.35, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.4)']]); ctx.fillRect(370, 200, 90, 74);
    const nb = ctx.createLinearGradient(402, 0, 436, 0); nb.addColorStop(0, 'rgba(0,0,0,0)'); nb.addColorStop(.5, 'rgba(215,215,228,.24)'); nb.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = nb; ctx.fillRect(402, 204, 34, 44); /* 콧날 */
    { const rm = rng(66);
      [[[380, 232], [412, 252], [448, 234], 5], [[382, 250], [412, 266], [440, 252], 4], [[404, 212], [390, 240], [386, 264], 4], [[430, 212], [444, 240], [438, 266], 4]].forEach(([p0, p1, p2, w]) => {
        ribbon(ctx, p0, p1, p2, w * 2.6, w * .6, 'rgba(0,0,0,.14)'); ribbon(ctx, p0, p1, p2, w * 1.2, w * .5, 'rgba(0,0,0,.3)'); ribbon(ctx, p0, p1, p2, w * .5, -w * .55, 'rgba(190,190,206,.12)'); });
      texture(ctx, TX().grime, .55, [370, 200, 460, 276], .7, 661); texture(ctx, TX().pale, .06, [370, 200, 460, 276], .5, 662);
      for (let i = 0; i < 26; i++) { const x = 376 + rm() * 76, y = 206 + rm() * 62; ctx.strokeStyle = rm() < .6 ? 'rgba(0,0,0,.3)' : 'rgba(170,170,186,.12)'; ctx.lineWidth = .5 + rm() * .8; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rm() - .5) * 10, y + 3 + rm() * 6); ctx.stroke(); }
      stitchLine(ctx, mk, [0, 4.2], 'rgba(0,0,0,.5)', [3, 3.4], 1.4); stitchLine(ctx, mk, [-.6, 3.6], 'rgba(200,200,214,.3)', [3, 3.4], .9);
      innerAO(ctx, mk, 8, .7, 5); }
    curve(ctx, [382, 236, 412, 252, 446, 236], 'rgba(0,0,0,.5)', 2.2); curve(ctx, [386, 252, 414, 264, 440, 252], 'rgba(0,0,0,.45)', 2); curve(ctx, [384, 220, 412, 232, 446, 220], 'rgba(190,190,205,.2)', 1.6);
    ctx.restore();
    /* 후드 앞 테두리: 말아 박은 단 (그림자 → 두툼한 단 → 림라이트 → 박음질) */
    { const E = [[362, 232], [360, 178], [380, 126], [424, 104], [452, 116], [434, 120], [394, 150], [372, 186], [372, 236]];
      sm(ctx, E, true); ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 11; ctx.stroke();
      sm(ctx, E, true); ctx.strokeStyle = lin(ctx, 360, 110, 380, 240, [[0, '#6a655d'], [.5, '#3c3935'], [1, '#1c1b1a']]); ctx.lineWidth = 6.4; ctx.stroke();
      ctx.save(); ctx.translate(-1.2, -1.2); sm(ctx, E, true); ctx.strokeStyle = 'rgba(205,198,186,.4)'; ctx.lineWidth = 1.2; ctx.stroke(); ctx.restore();
      ctx.save(); ctx.translate(2.4, 2); sm(ctx, E, true); ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 1.6; ctx.stroke(); ctx.restore();
      ctx.save(); ctx.translate(3.6, 1.2); sm(ctx, E, true); ctx.setLineDash([2.4, 3.2]); ctx.strokeStyle = 'rgba(214,206,190,.42)'; ctx.lineWidth = .9; ctx.stroke(); ctx.setLineDash([]); ctx.restore();
      sm(ctx, E, true); ctx.strokeStyle = '#050505'; ctx.lineWidth = 1.5; ctx.stroke();
      const rf = rng(321); for (let i = 0; i < 8; i++) { const t = rf(), p = qpt([362, 232], [358, 160], [424, 104], t); fibre(ctx, p[0] - 2, p[1], p[0] - 3 - rf() * 6, p[1] + 8 + rf() * 12, .6 + rf() * 1.2, 'rgba(14,13,13,.75)', rf); } }
    /* 흘러내린 머리카락 (여성 실루엣) */
    [[[376, 214], [364, 250], [368, 296], [378, 344]], [[370, 232], [360, 266], [358, 300], [364, 330]], [[380, 240], [374, 276], [384, 322], [398, 366]], [[498, 236], [508, 268], [506, 304], [514, 338]], [[490, 250], [498, 284], [494, 318], [502, 350]]].forEach((L, i) => {
      const w = [7, 4, 5.5, 6, 4][i], a = [], b2 = [];
      dense(L, 8).forEach((p, k, arr) => { const t = k / (arr.length - 1), q = arr[Math.min(k + 1, arr.length - 1)], pr = arr[Math.max(k - 1, 0)], dx = q[0] - pr[0], dy = q[1] - pr[1], l = Math.hypot(dx, dy) || 1, ww = w * (1 - t * .85) / 2 + .4; a.push([p[0] - dy / l * ww, p[1] + dx / l * ww]); b2.push([p[0] + dy / l * ww, p[1] - dx / l * ww]); });
      const pl = a.concat(b2.reverse()); ctx.beginPath(); pl.forEach((p, k) => k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.fillStyle = lin(ctx, L[0][0], L[0][1], L[3][0], L[3][1], [[0, '#6a5242'], [.5, '#33261e'], [1, '#0c0807']]); ctx.fill(); ctx.strokeStyle = '#030303'; ctx.lineWidth = 1.1; ctx.stroke();
      ctx.beginPath(); dense(L, 8).forEach((p, k) => k ? ctx.lineTo(p[0] - 1, p[1]) : ctx.moveTo(p[0] - 1, p[1])); ctx.strokeStyle = 'rgba(200,170,145,.42)'; ctx.lineWidth = .9; ctx.stroke();
    });
  }
  function drawPauldrons(ctx) {
    /* ★ 작고 둥근 견갑: 어깨선이 좁아지도록 안쪽으로 이동, 둥근 돔 + 겹판 2장, 가시는 작은 1~2개 */
    const dome = (cx, cy, sg, seedA) => {
      ctx.save(); ctx.translate(cx, cy); ctx.scale(PAULD, PAULD); ctx.translate(-cx, -cy);
      const X = x => cx + (x - cx) * sg;
      metal(ctx, [[cx - 38, cy + 4], [cx - 30, cy - 26], [cx - 4, cy - 40], [cx + 26, cy - 30], [cx + 38, cy - 2], [cx + 30, cy + 24], [cx - 6, cy + 30]].map(p => [X(p[0]), p[1]]), { seed: seedA, c0: '#7b828e', sm: true, scr: 8, rust: 3, blood: seedA === 54 ? 2 : 0 });
      metal(ctx, [[cx - 36, cy + 22], [cx + 34, cy + 16], [cx + 32, cy + 44], [cx - 28, cy + 50]].map(p => [X(p[0]), p[1]]), { seed: seedA + 1, c0: '#59606a', sm: true });
      metal(ctx, [[cx - 28, cy + 46], [cx + 28, cy + 42], [cx + 22, cy + 68], [cx - 20, cy + 70]].map(p => [X(p[0]), p[1]]), { seed: seedA + 2, c0: '#4b5059', sm: true });
      spike(ctx, X(cx - 34), cy - 8, X(cx - 52), cy - 30, 13); spike(ctx, X(cx + 12), cy - 38, X(cx + 18), cy - 62, 12);
      etch(ctx, [X(cx - 26), cy - 4, X(cx), cy - 22, X(cx + 26), cy - 6]); etch(ctx, [X(cx - 24), cy + 36, X(cx), cy + 32, X(cx + 24), cy + 34]);
      [[cx - 14, cy - 14], [cx + 14, cy - 12], [cx, cy + 22]].forEach(p => rivet(ctx, X(p[0]), p[1], 2.8));
      ridge(ctx, dense([[X(cx - 34), cy + 2], [X(cx - 24), cy - 24], [X(cx), cy - 36], [X(cx + 24), cy - 26]], 6), 1.6, .6); ridge(ctx, dense([[X(cx - 30), cy + 40], [X(cx), cy + 34], [X(cx + 28), cy + 38]], 6), 1.3, .5);
      ctx.restore();
    };
    dome(358, 344, 1, 51);
    dome(514, 340, -1, 54);
  }

  function drawBraid(ctx) {
    /* ★ 더 굵고 긴 땋은머리: 후드 안에서 나와 왼쪽 어깨를 넘어 가슴 곡면과 허리선을 따라 S자로 흘러 엉덩이까지 내려온다 */
    const P = dense([[358, 268], [354, 304], [366, 340], [390, 374], [404, 412], [396, 458], [384, 500], [390, 546], [404, 592], [406, 634]], 10), n = P.length;
    ctx.save(); ctx.translate(3, 5); ctx.beginPath(); P.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.stroke(); ctx.restore();
    for (let i = 0; i < n - 1; i += 2) {
      const p = P[i], q = P[Math.min(i + 2, n - 1)], t = i / n, w = 11.5 - 5.5 * t, ang = Math.atan2(q[1] - p[1], q[0] - p[0]), sd = (i / 2) % 2 ? 1 : -1;
      ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(ang + sd * .5); ctx.beginPath(); ctx.ellipse(0, 0, w * 1.05, w * .62, 0, 0, 6.3);
      ctx.fillStyle = lin(ctx, -w, -w, w, w, [[0, '#6a5242'], [.5, '#33261e'], [1, '#0e0908']]); ctx.fill(); ctx.strokeStyle = '#050403'; ctx.lineWidth = 1.3; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-w * .7, -w * .15); ctx.quadraticCurveTo(0, -w * .5, w * .7, -w * .1); ctx.strokeStyle = 'rgba(205,175,150,.45)'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
    }
    const e = P[n - 1]; leather(ctx, [[e[0] - 7, e[1] - 6], [e[0] + 7, e[1] - 6], [e[0] + 7, e[1] + 6], [e[0] - 7, e[1] + 6]], 99, '#7a4a38', '#1c0e09'); rivet(ctx, e[0], e[1], 2);
    shred(ctx, e[0] - 5, e[1] + 4, 36, 10, -3, 41, '#4a382e', '#0c0807'); shred(ctx, e[0] + 4, e[1] + 4, 30, 8, 4, 42, '#4a382e', '#0c0807');
  }

  const GRIP_T = 0.535, WRIST_L = [230, 546];   // 활 손잡이 위치(활 길이 비율) / 활 손잡이를 쥔 왼손목(활 좌표)
  function computeRig() {
    /* 활·시위·양팔의 연결점을 한 번만 계산한다 (상체 좌표계). 시위 끝은 활 곡선에서 구하고, 오른손 앵커는 시위 위의 한 점 → 손과 시위가 같은 점을 쓴다 */
    const P = POSE, B = bowGeom(), grip0 = B.D[Math.round(GRIP_T * (B.n - 1))];
    const bp = p => { const q = rotPt(p, grip0, P.bow.a); return [q[0] + P.bow.dx, q[1] + P.bow.dy]; };            // 활 좌표 → 상체 좌표
    const nock = t => { const i = Math.round(t * (B.n - 1)), nm = B.nm[i], w = B.ws[i]; return bp([B.D[i][0] - nm[0] * w * .9, B.D[i][1] - nm[1] * w * .9]); };
    const top = nock(P.string.top), bot = nock(P.string.bot), cx = bot[0] - top[0], cy = bot[1] - top[1], cl = Math.hypot(cx, cy) || 1;
    const anchor = [top[0] + cx * P.string.hand + cy / cl * P.string.pull, top[1] + cy * P.string.hand - cx / cl * P.string.pull];
    const aL = P.armL, aR = P.armR;
    return { bp: bp, grip0: grip0, top: top, bot: bot, anchor: anchor,
      L: reach(aL.S, bp(WRIST_L), aL.U, aL.F, 0, 0, aL.side),
      R: reach(aR.S, anchor, aR.U, aR.F, aR.Lh, aR.wr, aR.side) };
  }
  function scene(ctx) {
    const P = POSE, W = P.W, rot = (a, p) => { ctx.translate(p[0], p[1]); ctx.rotate(a); ctx.translate(-p[0], -p[1]); }, rig = computeRig();
    const torso = () => { ctx.translate(P.torso.dx, P.torso.dy); rot(P.torso.a, W); };
    const bowT = () => { ctx.translate(P.bow.dx, P.bow.dy); rot(P.bow.a, rig.grip0); };
    // 1) 맨 뒤: 망토·화살통 (상체를 따라 기움)
    ctx.save(); torso(); drawCloak(ctx); drawQuiver(ctx); ctx.restore();
    // 2) 하체: 다리(월드 좌표, 두 발 같은 바닥선) → 치마·태셋(골반을 따라 기울고 늘어남)
    drawLegs(ctx);
    ctx.save(); ctx.translate(P.pelvis.dx, P.pelvis.dy); rot(P.pelvis.a, W); drawSkirt(ctx); ctx.restore();
    // 3) 상체: 활(아래 활채가 다리 앞) → 몸통 → 왼팔+손 → 오른팔 윗부분 → 머리 → 견갑 → 땋은머리 → 시위 → 오른팔 아랫부분(몸통·땋은머리 앞)
    ctx.save(); torso();
    ctx.save(); bowT(); drawBow(ctx); ctx.restore();
    drawBody(ctx);
    drawArm(ctx, rig.L.S, rig.L.E, rig.L.Wr, { seed: 71, sw: 1 });
    ctx.save(); bowT(); drawHandL(ctx); ctx.restore();
    drawArm(ctx, rig.R.S, rig.R.E, rig.R.Wr, { seed: 41, sw: 1, part: 'upper' });
    drawCowl(ctx);
    ctx.save(); rot(P.head.a, P.head.P); ctx.translate(P.head.dx, P.head.dy); ctx.translate(440, 286); ctx.scale(HEAD_SCALE, HEAD_SCALE); ctx.translate(-440, -286); drawHead(ctx); ctx.restore();
    drawPauldrons(ctx); drawBraid(ctx);
    drawString(ctx, rig);
    drawArm(ctx, rig.R.S, rig.R.E, rig.R.Wr, { seed: 41, sw: 1, part: 'fore' });
    drawHandR(ctx, boneFrame(rig.R.Wr, rig.R.aH, 0));
    { const h = rig.anchor, ux = (rig.bot[0] - rig.top[0]), uy = (rig.bot[1] - rig.top[1]), l = Math.hypot(ux, uy) || 1; // 손가락이 시위를 걸고 있도록 앵커 주변 시위를 손 위에 다시 그린다
      line(ctx, [h[0] - ux / l * 9 + 1, h[1] - uy / l * 9 + 1], [h[0] + ux / l * 9 + 1, h[1] + uy / l * 9 + 1], 'rgba(0,0,0,.55)', 2.4); line(ctx, [h[0] - ux / l * 9, h[1] - uy / l * 9], [h[0] + ux / l * 9, h[1] + uy / l * 9], 'rgba(225,220,205,.85)', 1.4); }
    ctx.restore();
  }
  function mkCanvas() { if (typeof document !== 'undefined') return document.createElement('canvas'); if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(1, 1); return null; }
  function shadowBlob(ctx) { const g = ctx.createRadialGradient(FX, FY - 2, 4, FX, FY - 2, 120 * SIZE); g.addColorStop(0, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.save(); ctx.translate(FX, FY - 2); ctx.scale(1, .16); ctx.translate(-FX, -(FY - 2)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(FX, FY - 2, 120 * SIZE, 0, 6.3); ctx.fill(); ctx.restore(); }
  function lightPass(c, w, h, q) { // 전체 조명 + 거친 입자/얼룩 (데스나이트풍 무광 질감)
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = lin(c, 0, 0, w, h, [[0, 'rgba(196,208,232,.11)'], [.45, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,12,.46)']]); c.fillRect(0, 0, w, h);
    c.fillStyle = lin(c, 0, h * .55, 0, h, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.34)']]); c.fillRect(0, 0, w, h);
    const g = c.createRadialGradient(w * .5, h * .3, h * .1, w * .5, h * .5, h * .75); g.addColorStop(0, 'rgba(255,236,214,.05)'); g.addColorStop(1, 'rgba(0,0,0,.22)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'source-over';
    q = q || 1; let id; try { id = c.getImageData(0, 0, w, h); } catch (e) { return; }
    const d = id.data, inv = 1 / q;
    for (let y = 0; y < h; y++) {
      const v = y * inv;
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4; if (d[i + 3] < 6) continue;
        const u = x * inv, mt = fbm(u / 20, v / 20, 21), gr = hash(x, y, 9) - .5;
        let R = d[i], G = d[i + 1], B = d[i + 2];
        const hA = vnoise(u / 2.2, v / 2.2, 31) * .6 + vnoise(u / 5, v / 5, 33) * .4, hB = vnoise((u - .9) / 2.2, (v - .9) / 2.2, 31) * .6 + vnoise((u - .9) / 5, (v - .9) / 5, 33) * .4;
        const lum = R * .3 + G * .59 + B * .11, k = 1 + (mt - .5) * .44 + gr * .2 + (hA - hB) * .42 * Math.min(1, .15 + lum / 85);
        d[i] = (lum + (R - lum) * .9) * k; d[i + 1] = (lum + (G - lum) * .9) * k; d[i + 2] = (lum + (B - lum) * .9) * k;
      }
    }
    c.putImageData(id, 0, 0);
  }
  function finishPass(c, w, h) { // DK식 마감: 키라이트 번짐 + 바닥쪽 어둠 + 미세 입자
    c.globalCompositeOperation = 'source-atop';
    const blob = (x, y, r, col) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
    blob(w * .42, h * .3, h * .3, 'rgba(206,212,226,.1)'); blob(w * .66, h * .27, h * .15, 'rgba(206,212,226,.1)'); blob(w * .45, h * .16, h * .1, 'rgba(0,0,0,.28)');
    c.fillStyle = 'rgba(70,52,46,.04)'; c.fillRect(0, 0, w, h);
    c.fillStyle = lin(c, 0, h * .8, 0, h, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.16)']]); c.fillRect(0, h * .8, w, h * .2);
    const t = TX().grain; if (t) { c.globalAlpha = .08; c.fillStyle = c.createPattern(t, 'repeat'); c.fillRect(0, 0, w, h); c.globalAlpha = 1; }
    c.globalCompositeOperation = 'source-over';
  }
  function gradePass(c, w, h) { // 데스나이트의 명도 분포에 맞춘 톤 커브: 검정은 더 깊게, 하이라이트는 더 밝게 (뿌연 느낌 제거)
    let id; try { id = c.getImageData(0, 0, w, h); } catch (e) { return; }
    const X = [0, 22, 28, 40, 58, 84, 99, 132, 175, 255], Y = [0, 11, 21, 34, 60, 97, 117, 147, 170, 232], lut = new Float32Array(256);
    for (let i = 0, j = 0; i < 256; i++) { while (j < X.length - 2 && i > X[j + 1]) j++; lut[i] = Y[j] + (Y[j + 1] - Y[j]) * (i - X[j]) / (X[j + 1] - X[j]); }
    const d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 6) continue;
      const R = d[i], G = d[i + 1], B = d[i + 2], l = R * .3 + G * .59 + B * .11, L = lut[Math.max(0, Math.min(255, l | 0))], k = l > 1 ? L / l : 1;
      d[i] = (L + (R * k - L) * 1.25); d[i + 1] = (L + (G * k - L) * 1.25); d[i + 2] = (L + (B * k - L) * 1.25);
    }
    c.putImageData(id, 0, 0);
  }
  let _cache = null;
  function bake(q) { // 본체를 q배 해상도로 한 번만 그려 보관
    if (_cache && _cache.q === q) return _cache.cv;
    const oc = mkCanvas(); oc.width = Math.ceil(W * q); oc.height = Math.ceil(H * q);
    const c = oc.getContext('2d'); ATOP = true;
    try { c.scale(q, q); c.translate(220, 566); c.scale(K, K); c.translate(-430, -1100); scene(c); } finally { ATOP = false; }
    c.setTransform(1, 0, 0, 1, 0, 0); lightPass(c, oc.width, oc.height, q); finishPass(c, oc.width, oc.height); gradePass(c, oc.width, oc.height);
    _cache = { q, cv: oc }; return oc;
  }
  function draw(ctx, fx, fy, s, o) {
    o = o || {}; s = s || 1; ctx.save(); ctx.translate(fx, fy); ctx.scale(o.flip ? -s : s, s); ctx.translate(-FX, -FY);
    if (o.shadow !== false) shadowBlob(ctx);
    if (o.light !== false && mkCanvas()) {
      let sc = 1; try { const m = ctx.getTransform(); sc = Math.hypot(m.a, m.b) || 1; } catch (e) { sc = 1; }
      const q = Math.min(3, Math.max(SS, Math.ceil(sc * 2) / 2));
      ctx.imageSmoothingEnabled = true; try { ctx.imageSmoothingQuality = 'high'; } catch (e) { }
      ctx.drawImage(bake(q), 0, 0, W, H);
    } else { ctx.translate(220, 566); ctx.scale(K, K); ctx.translate(-430, -1100); scene(ctx); }
    ctx.restore();
  }
  function createSprite(scale) {
    scale = scale || 1; const c = document.createElement('canvas'); c.width = Math.ceil(W * scale); c.height = Math.ceil(H * scale);
    draw(c.getContext('2d'), FX * scale, FY * scale, scale, { shadow: false }); return c;
  }
  const API = { draw, createSprite, W, H, footX: FX, footY: FY };
  /* [run-cycle 확장용] 내부 부품 노출 — 동작은 전혀 바꾸지 않는 순수 추가. render-DarkRanger-run.js 가 같은 부품·같은 마감 패스를 재사용한다.
   *   POSE 는 같은 객체를 돌려주므로 확장 모듈이 그리는 동안만 값을 바꿨다가 반드시 복원한다. setATOP 은 bake() 가 하는 ATOP 토글과 같다. */
  API._internal = {
    POSE, K, FX, FY, SS, SIZE, HEAD_SCALE, GRIP_T, WRIST_L,
    setATOP: v => { ATOP = !!v; },
    mkCanvas, shadowBlob, lightPass, finishPass, gradePass,
    rotPt, boneFrame, reach, bowGeom, pelvisPt, jag, cloth,
    drawCloak, drawQuiver, drawBow, drawBody, drawArm, drawHandL, drawHandR, drawCowl, drawHead, drawPauldrons, drawBraid, drawString, drawSkirt,
    legBody, drawSabaton
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.DarkRanger = API;
})(typeof window !== 'undefined' ? window : globalThis);
