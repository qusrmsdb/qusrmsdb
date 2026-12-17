/**
 * render-DeathKnight.js — 데스나이트 벡터 렌더러 + 대기 모션 (화면 왼쪽을 바라보는 3/4 측면 버전)
 * 부위별 판금·사슬·천을 코드로 직접 그립니다. 외부 이미지는 없습니다. (drawImage 는 내부 레이어 합성에만 사용)
 *
 *   renderDeathKnight(ctx, x, y, scale)   // 정지 그림. scale 1 = 864×1152, 배경 투명
 *   createDeathKnightIdle(canvas, { artScale, effects, strength }).draw(초)   // 4초 반복 대기 모션 (WebGL, 파일 아래쪽)
 */
(function (root) {
  'use strict';
  const W = 868, H = 1160;
  // 검을 쥔 자세: hand = 늘어뜨린 손(주먹) 위치 · tilt = 검이 화면 왼쪽 아래로 기운 각도(rad) · scale = 검 크기 · fist = 주먹 크기
  const DK_SWORD = { hand: [268, 655], tilt: 0.54, scale: 0.64, fist: 0.9 };
  const dkSwordPt = (x, y) => {            // 옛 검 좌표 → 지금 그림 좌표
    const dx = (x - 158) * DK_SWORD.scale, dy = (y - 330) * DK_SWORD.scale, c = Math.cos(DK_SWORD.tilt), s = Math.sin(DK_SWORD.tilt);
    return [DK_SWORD.hand[0] + dx * c - dy * s, DK_SWORD.hand[1] + dx * s + dy * c];
  };
  const DK_TIP = dkSwordPt(211, 1077), DK_BLADE = [...dkSwordPt(190, 600), ...DK_TIP];   // 대기 모션의 냉기 흐름이 따라갈 날

  function paint(canvas, opts) {
    opts = Object.assign({ width: W, pixelRatio: 1, background: null, shadow: true, seed: 7 }, opts);
    const k = opts.width / W, dpr = opts.pixelRatio, S = k * dpr;
    const cw = Math.round(W * S), ch = Math.round(H * S);
    const make = opts.createCanvas || ((w, h) => typeof document !== 'undefined'
      ? Object.assign(document.createElement('canvas'), { width: w, height: h }) : new OffscreenCanvas(w, h));
    canvas.width = cw; canvas.height = ch;
    const main = canvas.getContext('2d');
    main.setTransform(1, 0, 0, 1, 0, 0); main.clearRect(0, 0, cw, ch);
    let ctx = main;
    ctx.setTransform(S, 0, 0, S, 0, 0);

    // 부위별 레이어 추출용 훅(선택): opts.onStage(이름, canvas, finish) — 걷기 모션이 사용
    const stage = (name) => { if (opts.onStage) opts.onStage(name, canvas, finish); };

    let s = opts.seed >>> 0;
    const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    const R = (a, b) => a + rnd() * (b - a);

    /* ================= 좌표 도우미 =================
       부위별 측정 좌표를 기준 좌표계로 옮깁니다. ("x,y x,y ..." 문자열) */
    const region = (ox, oy, sc) => str => str.trim().split(/\s+/).map(t => { const [x, y] = t.split(',').map(Number); return [ox + x / sc, oy + y / sc]; });
    const HD = region(230, 60, 2.683), TO = region(240, 260, 2.75), SW = region(50, 220, 2.2),
          HP = region(260, 480, 3.056), LG = region(230, 720, 2.558), CP = region(520, 400, 1.803);

    // 아래 부위 위에만 지는 그림자 (배경으로는 번지지 않음)
    function cast(shape, blur, dy, a = 0.75) {
      ctx.save(); ctx.globalCompositeOperation = 'source-atop'; ctx.shadowColor = `rgba(0,0,0,${a})`; ctx.shadowBlur = blur * S; ctx.shadowOffsetY = dy * S;
      shape(); ctx.fillStyle = '#000'; ctx.fill(); ctx.restore();
    }
    // 검 아래쪽 좌표 보정 (칼끝을 지면까지 연장)
    const BL = str => SW(str).map(([x, y]) => { const t = Math.max(0, y - 720) / 330; return [x + t * 17, y + t * 27]; });
    function trace(p, close = true) {
      ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]);
      for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]);
      if (close) ctx.closePath();
    }
    function traceSmooth(p) {
      const n = p.length, m = i => [(p[i % n][0] + p[(i + 1) % n][0]) / 2, (p[i % n][1] + p[(i + 1) % n][1]) / 2];
      ctx.beginPath(); ctx.moveTo(...m(n - 1));
      for (let i = 0; i < n; i++) ctx.quadraticCurveTo(p[i][0], p[i][1], ...m(i));
      ctx.closePath();
    }
    const bbox = p => { const xs = p.map(a => a[0]), ys = p.map(a => a[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
    const line = (p, color, w, close = false) => { trace(p, close); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); };
    const fill = (p, color) => { trace(p); ctx.fillStyle = color; ctx.fill(); };
    function blob(x, y, r, color, sy = 1, ang = 0) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(1, sy);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, color); g.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'));
      ctx.fillStyle = g; ctx.fillRect(-r, -r, r * 2, r * 2); ctx.restore();
    }

    /* ================= 절차적 질감 (값 노이즈) ================= */
    function noiseTex(size, cell, color, lo, hi) {
      const c = make(size, size), x = c.getContext('2d'), img = x.createImageData(size, size);
      const layers = [1, 2, 4].map(f => { const n = Math.max(2, Math.round(size / cell * f)); return { n, v: Array.from({ length: n * n }, rnd) }; });
      const sm = t => t * t * (3 - 2 * t);
      for (let py = 0; py < size; py++) for (let px = 0; px < size; px++) {
        let v = 0, amp = 0.57;
        for (const { n, v: g } of layers) {
          const fx = px / size * n, fy = py / size * n, ix = fx | 0, iy = fy | 0, tx = sm(fx - ix), ty = sm(fy - iy);
          const a = g[iy * n + ix], b = g[iy * n + (ix + 1) % n], cc = g[((iy + 1) % n) * n + ix], d = g[((iy + 1) % n) * n + (ix + 1) % n];
          v += amp * ((a + (b - a) * tx) * (1 - ty) + (cc + (d - cc) * tx) * ty); amp *= 0.5;
        }
        const t = Math.max(0, Math.min(1, (v - lo) / (hi - lo))), i = (py * size + px) * 4;
        img.data[i] = color[0]; img.data[i + 1] = color[1]; img.data[i + 2] = color[2]; img.data[i + 3] = t * 255;
      }
      x.putImageData(img, 0, 0); return c;
    }
    const TEX = {
      grime: noiseTex(256, 40, [4, 3, 3], 0.46, 0.74),
      rust:  noiseTex(256, 48, [108, 52, 34], 0.55, 0.78),
      pale:  noiseTex(256, 30, [168, 180, 184], 0.56, 0.82),
      pit:   noiseTex(256, 5,  [0, 0, 0], 0.62, 0.8)
    };
    function texture(tex, alpha, box, scale = 0.6) {
      const pat = ctx.createPattern(tex, 'repeat'), ox = rnd() * 256, oy = rnd() * 256;
      ctx.save(); ctx.globalAlpha = alpha; ctx.translate(box[0], box[1]); ctx.scale(scale, scale); ctx.translate(-ox, -oy);
      ctx.fillStyle = pat; ctx.fillRect(ox - 2, oy - 2, (box[2] - box[0]) / scale + 4, (box[3] - box[1]) / scale + 4); ctx.restore();
    }

    /* ================= 금속 판 ================= */
    function plate(p, o = {}) {
      const t = o.t ?? 1, box = bbox(p), [x0, y0, x1, y1] = box, w = x1 - x0, h = y1 - y0;
      const shape = () => o.s ? traceSmooth(p) : trace(p);
      const col = (r, g, b) => `rgb(${r * t | 0},${g * t | 0},${b * t | 0})`;
      // 아래 판에 드리우는 그림자
      cast(shape, 7, 3.5);
      const g = ctx.createLinearGradient(x0, y0, x0 + w * 0.7, y1);
      g.addColorStop(0, col(116, 116, 119)); g.addColorStop(0.45, col(64, 60, 60)); g.addColorStop(1, col(25, 22, 23));
      shape(); ctx.fillStyle = g; ctx.fill();

      ctx.save(); shape(); ctx.clip();
      // 곡면 광택
      const [hx, hy] = o.hl || [0.36, 0.28], rad = Math.max(w, h);
      blob(x0 + w * hx, y0 + h * hy, rad * 0.55, `rgba(194,198,208,${0.46 * (o.gloss ?? 1)})`, 0.75, -0.5);
      blob(x0 + w * 0.82, y0 + h * 0.85, rad * 0.6, 'rgba(0,0,0,.55)');
      // 얼룩 · 녹 · 도장 벗겨짐 · 부식 구멍
      texture(TEX.grime, 0.66, box, 0.55);
      texture(TEX.rust, o.rust ?? 0.42, box, 0.5);
      texture(TEX.pale, 0.3 * t, box, 0.34);
      texture(TEX.pit, 0.3, box, 0.7);
      blob(x0 + w * hx, y0 + h * hy, rad * 0.2, `rgba(240,242,248,${0.46 * (o.gloss ?? 1)})`, 0.5, -0.6);
      // 모서리 음영(AO)
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.9)'; ctx.shadowBlur = Math.min(9, rad * 0.14) * S;
      ctx.beginPath(); ctx.rect(x0 - 60, y0 - 60, w + 120, h + 120); p.forEach((q, i) => i ? ctx.lineTo(...q) : ctx.moveTo(...q)); ctx.closePath();
      ctx.fillStyle = '#000'; ctx.fill('evenodd'); ctx.restore();
      // 베벨: 좌상단은 밝게, 우하단은 어둡게
      ctx.lineJoin = 'round';
      ctx.save(); ctx.translate(1.5, 1.9); shape(); ctx.strokeStyle = `rgba(214,212,212,${0.62 * Math.min(1.15, t)})`; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
      ctx.save(); ctx.translate(-1.7, -2.1); shape(); ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.lineWidth = 2.2; ctx.stroke(); ctx.restore();
      // 흠집
      const n = Math.min(26, Math.ceil(w * h / 380));
      for (let i = 0; i < n; i++) {
        const x = x0 + rnd() * w, y = y0 + rnd() * h, a = R(-1.1, 0.2), L = R(2, 11);
        const q = [[x, y], [x + Math.cos(a) * L, y + Math.sin(a) * L]];
        line(q, 'rgba(0,0,0,.6)', 1.1); line(q.map(v => [v[0] + 0.7, v[1] + 0.8]), 'rgba(214,208,200,.24)', 0.6);
      }
      ctx.restore();

      shape(); ctx.lineJoin = 'round'; ctx.lineWidth = o.ow ?? 1.9; ctx.strokeStyle = '#070606'; ctx.stroke();
      // 닳아서 드러난 윗모서리
      let A = 0; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; A += a[0] * b[1] - b[0] * a[1]; });
      const sg = A > 0 ? 1 : -1;
      if (!o.s) p.forEach((a, i) => {
        const b = p[(i + 1) % p.length], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
        const nx = sg * dy / L, ny = -sg * dx / L, d = nx * -0.55 + ny * -0.83;
        if (d < 0.3) return;
        const t0 = R(0.02, 0.3), t1 = R(0.65, 0.98);
        line([[a[0] + dx * t0 - nx, a[1] + dy * t0 - ny], [a[0] + dx * t1 - nx, a[1] + dy * t1 - ny]], `rgba(232,232,236,${0.8 * d * Math.min(1, t)})`, 1);
      });
    }
    function ridge(p, w = 1.6, a = 0.6) {
      line(p.map(q => [q[0] + 1.6, q[1] + 1]), 'rgba(0,0,0,.75)', w * 1.8);
      line(p, `rgba(190,188,188,${a})`, w);
      line(p.map(q => [q[0] - 0.4, q[1] - 0.4]), `rgba(240,240,244,${a * 0.5})`, w * 0.4);
    }
    function rivet(x, y, r = 2.8) {
      blob(x + 0.8, y + 1.2, r * 2, 'rgba(0,0,0,.8)');
      const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, 0, x, y, r);
      g.addColorStop(0, '#d8d4cc'); g.addColorStop(0.35, '#77706a'); g.addColorStop(1, '#171413');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    }
    const rivets = (p, r) => p.forEach(q => rivet(q[0], q[1], r));
    // 원뿔형 가시: 밝은 면 / 어두운 면 + 밑동 링
    function spike(bx, by, tx, ty, w) {
      const dx = tx - bx, dy = ty - by, L = Math.hypot(dx, dy), px = -dy / L * w / 2, py = dx / L * w / 2;
      const a = [bx + px, by + py], b = [bx - px, by - py], tip = [tx, ty];
      const lit = (px * -0.55 + py * -0.83) > 0;
      cast(() => trace([a, tip, b]), 5, 2, 0.7); fill([a, tip, b], '#242223');
      const g = ctx.createLinearGradient(bx, by, tx, ty); g.addColorStop(0, '#34302f'); g.addColorStop(1, '#a8a5a6');
      trace([[bx, by], lit ? a : b, tip]); ctx.fillStyle = g; ctx.fill();
      line([[bx, by], tip], 'rgba(225,224,228,.55)', 0.8);
      line([a, tip, b], '#070606', 1.5);
      line([[a[0] + dx * 0.1, a[1] + dy * 0.1], [b[0] + dx * 0.1, b[1] + dy * 0.1]], 'rgba(0,0,0,.7)', 2);
    }
    const spikes = (str, fn, w) => { const p = fn(str); for (let i = 0; i < p.length; i += 2) spike(...p[i], ...p[i + 1], w); };
    function crack(x, y, ang, len, w = 1.3) {
      const p = [[x, y]];
      for (let i = 0; i < len; i++) { ang += R(-0.7, 0.7); const d = R(3, 7); x += Math.cos(ang) * d; y += Math.sin(ang) * d; p.push([x, y]); }
      for (let i = 0; i < p.length - 1; i++) line([p[i], p[i + 1]], 'rgba(3,2,2,.92)', w * (1 - i / p.length) + 0.3);
      line(p.map(q => [q[0] + 0.9, q[1] + 1]), 'rgba(205,198,190,.28)', 0.7);
    }

    /* ================= 사슬 · 가죽 · 천 ================= */
    function mail(p, r = 3.1) {
      const [x0, y0, x1, y1] = bbox(p);
      cast(() => trace(p), 6, 0, 0.6); fill(p, '#0b0a0a');
      ctx.save(); trace(p); ctx.clip(); ctx.lineCap = 'round';
      let row = 0;
      for (let y = y0; y < y1 + r; y += r * 1.25, row++) for (let x = x0 + (row % 2) * r; x < x1 + r; x += r * 2) {
        const jx = x + R(-0.4, 0.4), jy = y + R(-0.4, 0.4), v = 1 - (x - x0) / (x1 - x0 + 1) * 0.45;
        ctx.lineWidth = 1.5; ctx.strokeStyle = `rgb(${66 * v | 0},${61 * v | 0},${58 * v | 0})`; ctx.beginPath(); ctx.ellipse(jx, jy, r, r * 0.8, row % 2 ? 0.5 : -0.5, 0, 7); ctx.stroke();
        ctx.lineWidth = 0.8; ctx.strokeStyle = `rgba(196,190,182,${R(0.15, 0.55) * v})`; ctx.beginPath(); ctx.ellipse(jx, jy, r, r * 0.8, row % 2 ? 0.5 : -0.5, 3.4, 4.9); ctx.stroke();
      }
      texture(TEX.grime, 0.55, [x0, y0, x1, y1]);
      blob((x0 + x1) / 2, y0, (x1 - x0) * 0.7, 'rgba(0,0,0,.6)', 0.6);
      blob(x1, y1, Math.max(x1 - x0, y1 - y0) * 0.8, 'rgba(0,0,0,.6)');
      ctx.restore();
    }
    function strap(a, b, w, stitch = true) {
      const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = -dy / L * w / 2, ny = dx / L * w / 2;
      const p = [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]];
      cast(() => trace(p), 5, 2.5, 0.8);
      const g = ctx.createLinearGradient(p[0][0], p[0][1], p[3][0], p[3][1]);
      g.addColorStop(0, '#3a2419'); g.addColorStop(0.5, '#7c563e'); g.addColorStop(1, '#3b251a');
      fill(p, g);
      ctx.save(); trace(p); ctx.clip(); const box = bbox(p); texture(TEX.grime, 0.65, box, 0.3); texture(TEX.pale, 0.12, box, 0.2); ctx.restore();
      line(p, '#0b0705', 1.4, true);
      if (stitch) { ctx.setLineDash([2.5, 2.5]); for (const f of [0.62, -0.62]) line([[a[0] + nx * f, a[1] + ny * f], [b[0] + nx * f, b[1] + ny * f]], 'rgba(176,142,108,.5)', 0.8); ctx.setLineDash([]); }
    }
    function buckle(x, y, w, h, ang) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
      plate([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], { t: 1.5, ow: 1.2 });
      fill([[-w / 4, -h / 4], [w / 4, -h / 4], [w / 4, h / 4], [-w / 4, h / 4]], '#140d09');
      line([[-w / 4, 0], [w / 2 - 1, 0]], '#aaa29a', 1.3); ctx.restore();
    }
    // 찢어진 천: 윤곽 → 주름 → 질감 → 구멍
    function cloth(p, o) {
      const [x0, y0, x1, y1] = bbox(p), box = [x0, y0, x1, y1];
      const g = ctx.createLinearGradient(x0, y0, x1, y1); o.stops.forEach((c, i) => g.addColorStop(i / (o.stops.length - 1), c));
      fill(p, g);
      ctx.save(); trace(p); ctx.clip(); ctx.lineCap = 'round';
      for (const [a, c, b, w] of o.folds) {
        for (const [dx, color, lw] of [[w * 0.55, 'rgba(0,0,0,.2)', w * 1.9], [w * 0.55, 'rgba(0,0,0,.35)', w], [-w * 0.45, 'rgba(116,112,112,.09)', w * 1.2], [-w * 0.45, 'rgba(138,132,128,.14)', w * 0.45]]) {
          ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(a[0] + dx, a[1]); ctx.quadraticCurveTo(c[0] + dx, c[1], b[0] + dx, b[1]); ctx.stroke();
        }
      }
      for (let i = 0; i < (x1 - x0) * (y1 - y0) / 260; i++) {
        const x = R(x0, x1), y = R(y0, y1);
        line([[x, y], [x + R(0, 7), y + R(8, 26)]], rnd() < 0.55 ? 'rgba(0,0,0,.28)' : 'rgba(132,124,116,.11)', R(0.5, 1.4));
      }
      texture(TEX.grime, 0.6, box, 0.8); texture(TEX.rust, 0.14, box, 0.7);
      ctx.restore();
      ctx.save(); ctx.globalCompositeOperation = 'destination-out';
      for (const [x, y, rx, ry, a] of o.holes || []) {
        const n = 9, q = [];
        for (let i = 0; i < n; i++) { const t = i / n * 6.283, m = R(0.55, 1.35); q.push([x + Math.cos(t) * rx * m * Math.cos(a) - Math.sin(t) * ry * m * Math.sin(a), y + Math.cos(t) * rx * m * Math.sin(a) + Math.sin(t) * ry * m * Math.cos(a)]); }
        fill(q, '#000');
      }
      ctx.restore();
    }
    // 가닥: 끝으로 갈수록 가늘어지는 천 올
    function wisp(x, y, ex, ey, w, color) {
      const mx = (x + ex) / 2 + R(-7, 7), my = (y + ey) / 2 + R(-4, 8);
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x - w / 2, y);
      ctx.quadraticCurveTo(mx - w / 3, my, ex, ey); ctx.quadraticCurveTo(mx + w / 2, my, x + w / 2, y); ctx.fill();
    }
    // 분리 레이어 (구멍이 다른 부위를 뚫지 않도록)
    function layer(draw) {
      const c = make(cw, ch), prev = ctx; ctx = c.getContext('2d'); ctx.setTransform(S, 0, 0, S, 0, 0);
      draw(); ctx = prev; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(c, 0, 0); ctx.restore();
    }

    /* ================= 1. 바닥 그림자 ================= */
    if (opts.shadow) {
      blob(300, 1052, 70, 'rgba(0,0,0,.34)', 0.11); blob(590, 1106, 72, 'rgba(0,0,0,.4)', 0.12);
      blob(DK_TIP[0], DK_TIP[1], 28, 'rgba(0,0,0,.34)', 0.16);
    }

    /* ================= 2. 망토 ================= */
    layer(() => {
      const cape = CP('20,0 120,30 190,120 225,215 265,300 285,385 335,430 385,480 420,530 455,590 478,585 462,660 470,715 500,700 478,745 505,830 462,800 470,890 438,865 430,950 405,920 415,1010 385,955 362,985 355,1045 325,1080 340,1000 300,1010 305,945 275,975 270,895 235,940 215,860 190,905 170,850 140,880 110,820 70,760 20,640 0,420');
      const fold = (a, c, b, w) => [...CP(a + ' ' + c + ' ' + b), w];
      cloth(cape, {
        stops: ['#131416', '#2a292b', '#1b1a1b', '#100f10'],
        folds: [fold('150,130', '260,330', '440,600', 9), fold('140,220', '200,450', '430,760', 11), fold('120,300', '190,560', '400,900', 10),
                fold('200,320', '330,460', '470,690', 6), fold('90,420', '170,640', '335,990', 12), fold('70,520', '110,720', '280,930', 9),
                fold('180,480', '300,640', '400,870', 6), fold('40,300', '40,620', '190,880', 10), fold('250,560', '340,700', '365,960', 5)],
        holes: [[...CP('372,690')[0], 4, 13, 0.35], [...CP('315,880')[0], 3.5, 15, 0.3], [...CP('425,790')[0], 3, 10, 0.5], [...CP('245,830')[0], 2.5, 9, 0.2], [...CP('290,760')[0], 2, 6, 0.6], [...CP('430,645')[0], 2.5, 8, 0.7]]
      });
      for (let i = 0; i < 46; i++) { const q = CP(`${R(120, 440)},${R(420, 940)}`)[0]; blob(q[0], q[1], R(10, 26), rnd() < 0.6 ? 'rgba(0,0,0,.2)' : 'rgba(126,126,132,.11)', 2.6, -0.45); }
      const tips = CP('478,585 500,700 505,830 470,890 430,950 415,1010 355,1045 325,1080 300,1010 275,975 235,940 190,905 140,880 462,660 385,480 335,430');
      for (const [x, y] of tips) for (let i = 0; i < 6; i++) {
        const sx = x - R(8, 28), sy = y - R(20, 55);
        wisp(sx, sy, x + R(-14, 10), y + R(-12, 16), R(1.5, 6), rnd() < 0.7 ? 'rgba(22,21,22,.92)' : 'rgba(70,68,68,.55)');
      }
      for (let i = 0; i < 70; i++) { const q = CP(`${R(180, 420)},${R(350, 900)}`)[0]; wisp(q[0], q[1], q[0] + R(8, 30), q[1] + R(24, 75), R(0.8, 2.6), rnd() < 0.5 ? 'rgba(5,5,6,.7)' : 'rgba(104,100,98,.28)'); }
      // 왼쪽 겨드랑이 뒤 잔여 자락
      for (let i = 0; i < 34; i++) { const x = R(308, 366), y = R(360, 500); wisp(x, y, x + R(-26, 4), y + R(60, 150), R(2, 9), rnd() < 0.65 ? 'rgba(26,25,27,.9)' : 'rgba(82,79,80,.5)'); }
    });

    stage('cape');

    /* ================= 3. 몸 안쪽 어둠 ================= */
    fill(TO('180,170 330,60 640,50 800,190 820,330 740,520 700,720 720,900 300,900 270,700 180,500 100,330'), '#0d0c0c');
    fill(HP('180,330 700,300 780,700 640,900 560,760 420,800 300,720 130,720'), '#0b0a0a');

    stage('under');

    /* ================= 4. 다리 ================= */
    mail(HP('150,480 345,450 350,760 240,800 120,700'));
    mail(HP('640,390 800,420 830,640 720,800 650,700'));
    // --- 화면 왼쪽 다리
    plate(LG('225,200 420,215 440,300 405,420 420,520 405,640 390,700 250,690 240,620 265,500 255,380'), { t: 0.72, hl: [0.4, 0.3] });
    plate(LG('258,370 300,345 410,352 405,440 385,520 400,620 390,690 300,668 262,640 285,500'), { t: 0.95, hl: [0.35, 0.35] });
    ridge(LG('352,360 330,470 325,560 345,662'));
    for (const y of [372, 560]) { strap(LG(`370,${y}`)[0], LG(`465,${y - 22}`)[0], 9); buckle(...LG(`428,${y - 13}`)[0], 9, 11, -0.22); }
    plate(LG('215,270 300,300 395,285 425,330 385,340 405,380 340,372 315,420 285,385 235,395 245,345'), { t: 1.05 });
    ridge(LG('232,378 285,362 315,400 345,355 395,365'), 1.2, 0.45);
    for (let i = 0; i < 3; i++) { const y = 520 + i * 38, x = 325 - i * 8; plate(LG(`${x},${y} ${x + 45},${y + 14} ${x + 88},${y - 6} ${x + 82},${y + 30} ${x + 44},${y + 52} ${x + 4},${y + 30}`), { t: 0.85 + i * 0.05, ow: 1.4 }); }
    // 무릎
    plate(LG('180,75 260,45 385,100 372,200 400,250 340,300 270,330 225,300 185,190'), { t: 1.2, hl: [0.42, 0.34], gloss: 1.25 });
    plate(LG('195,85 262,55 375,105 362,135 265,105 200,125'), { t: 1.05 });
    ridge(LG('262,108 300,200 290,315'), 1.8);
    plate(LG('220,240 290,268 372,230 395,255 345,265 330,300 290,292 260,335 250,295'), { t: 0.9 });
    spikes('215,190 112,132', LG, 17);
    // 발
    plate(LG('238,630 390,690 432,700 442,775 405,800 330,790 300,740 215,680'), { t: 0.9 });
    plate(LG('205,668 300,715 345,815 270,825 165,722'), { t: 1.02 });
    plate(LG('165,718 225,725 282,828 215,838 120,765'), { t: 1.1 });
    plate(LG('118,752 165,724 228,840 160,860 40,866 70,815'), { t: 1.2, hl: [0.5, 0.3] });
    ridge(LG('60,852 112,790 162,736'), 1.5);
    plate(LG('210,640 262,648 345,668 392,640 372,700 335,690 318,722 290,690 222,670'), { t: 1.05 });
    rivets(LG('312,746 325,785 214,822 232,790'), 2.2);
    // --- 화면 오른쪽 다리
    spikes('968,500 1022,452 975,610 1024,592 970,790 1012,830', LG, 16);
    plate(LG('720,190 930,210 975,330 965,520 990,640 955,760 990,800 900,860 820,830 805,740 840,690 790,560 745,420 725,300'), { t: 0.72 });
    plate(LG('745,400 860,370 960,420 940,560 930,660 950,730 900,760 840,745 815,720 840,640 790,520'), { t: 0.98, hl: [0.42, 0.25] });
    ridge(LG('880,385 875,520 915,735'), 2);
    ridge(LG('800,500 850,560 868,690'), 1, 0.3); ridge(LG('950,470 915,560 915,660'), 1, 0.3);
    plate(LG('718,275 790,300 860,250 935,300 990,305 955,370 930,360 900,420 860,385 820,425 795,375 730,380'), { t: 0.95 });
    plate(LG('728,350 800,370 862,330 925,375 965,372 935,430 900,425 868,480 830,440 795,450 780,400 738,405'), { t: 1.05 });
    ridge(LG('740,385 800,388 863,455 925,400 952,392'), 1.3);
    for (let i = 0; i < 3; i++) { const y = 455 + i * 62, x = 800 + i * 18; plate(LG(`${x},${y} ${x + 58},${y + 6} ${x + 120},${y - 22} ${x + 105},${y + 28} ${x + 70},${y + 66} ${x + 18},${y + 30}`), { t: 0.96 + i * 0.06, ow: 1.4 }); }
    // 무릎
    plate(LG('680,155 800,40 968,45 955,140 1000,260 940,265 920,310 860,345 800,295 720,300 700,215'), { t: 1.15, hl: [0.42, 0.3], gloss: 1.3 });
    plate(LG('680,155 800,40 968,45 950,85 815,75 710,175'), { t: 1.05 });
    plate(LG('720,170 800,85 880,90 925,200 870,270 760,250'), { t: 1.3, hl: [0.4, 0.3], gloss: 1.4 });
    ridge(LG('835,90 850,180 862,262'), 1.5);
    spikes('940,215 1005,190', LG, 18);
    // 발
    plate(LG('820,700 850,750 900,720 955,760 950,720 990,800 965,860 880,875 815,815 805,760'), { t: 1.0 });
    plate(LG('812,790 900,750 985,815 1000,860 910,830 840,875'), { t: 1.12 });
    plate(LG('832,850 910,815 1010,865 1030,910 915,870 838,905'), { t: 1.18 });
    plate(LG('830,890 915,840 1050,905 1070,930 975,1008 920,985 860,950 832,925'), { t: 1.22, hl: [0.45, 0.3] });
    ridge(LG('910,825 962,880 972,995'), 1.7);
    rivets(LG('842,865 985,850 850,915 1040,918'), 2.2);
    crack(...LG('305,150')[0], 1.9, 4); crack(...LG('810,160')[0], 1.2, 5); crack(...LG('890,560')[0], 1.8, 5);

    stage('legs');

    /* ================= 5. 천 치마 · 타셋 · 허리띠 ================= */
    layer(() => {
      const skirt = HP('350,210 540,200 640,330 635,520 665,700 640,770 655,850 615,800 600,905 575,850 545,950 535,870 500,900 505,975 470,905 440,985 430,900 395,930 385,850 355,880 350,800 300,850 320,740 290,760 330,620 340,450 310,300');
      const fold = (a, c, b, w) => [...HP(a + ' ' + c + ' ' + b), w];
      cloth(skirt, {
        stops: ['#3a332e', '#292420', '#1a1716', '#100e0e'],
        folds: [fold('400,330', '375,560', '355,840', 6), fold('450,560', '430,700', '440,950', 7), fold('500,540', '525,720', '505,920', 8), fold('560,500', '590,660', '600,860', 6), fold('375,500', '400,640', '395,870', 4)],
        holes: [[...HP('400,840')[0], 3, 7, 0.2], [...HP('455,860')[0], 2.5, 5, 0], [...HP('590,800')[0], 3.5, 8, -0.3], [...HP('615,740')[0], 2, 5, 0.1], [...HP('385,780')[0], 2, 4, 0], [...HP('540,880')[0], 2.5, 6, 0.3]]
      });
      for (const [x, y] of HP('320,740 355,880 395,930 440,985 505,975 545,950 600,905 655,850 640,770')) for (let i = 0; i < 4; i++)
        wisp(x + R(-9, 3), y - R(14, 30), x + R(-7, 7), y + R(-2, 16), R(1.5, 4.5), 'rgba(20,17,16,.95)');
    });
    // 골반 옆 판 (겹판 3단)
    plate(HP('215,330 345,345 320,470 200,560 105,640 90,600 160,450'), { t: 0.72 });
    plate(HP('175,420 320,405 318,500 270,515 230,565 180,575 95,650 120,560'), { t: 0.88 });
    plate(HP('160,320 340,300 330,420 270,425 240,470 200,470 110,505 150,420'), { t: 0.98 });
    plate(HP('235,100 350,190 360,300 290,330 260,380 220,355 135,335 180,240'), { t: 1.12, hl: [0.5, 0.3] });
    ridge(HP('150,328 225,320 265,355 290,305 350,292'), 1.2, 0.5);
    rivets(HP('265,243 230,400 178,512'), 3);
    plate(HP('630,330 850,290 870,500 940,600 850,580 790,640 760,560 700,550 690,420'), { t: 0.75 });
    plate(HP('650,300 835,265 850,420 900,490 830,480 790,530 750,460 700,470 660,400'), { t: 0.92 });
    plate(HP('640,220 810,110 860,100 850,260 890,360 815,345 790,395 745,340 675,365 640,310'), { t: 1.05 });
    plate(HP('635,215 700,165 795,100 890,100 860,150 870,265 800,235 770,305 720,250 665,265'), { t: 1.18, hl: [0.4, 0.35] });
    ridge(HP('668,250 718,233 766,282 800,215 855,235'), 1.2, 0.5);
    rivets(HP('697,258 745,410 790,522'), 3.2);
    // 앞 갑판 (마름모 2단)
    plate(HP('385,235 440,270 540,215 545,420 505,450 520,500 465,585 425,520 380,540 395,450 350,420'), { t: 0.82 });
    plate(HP('380,190 440,215 545,175 540,330 500,350 510,385 447,465 400,385 365,390 395,320'), { t: 1.02 });
    plate(HP('400,110 440,60 520,120 545,200 495,230 505,265 440,340 385,260 355,250 400,200'), { t: 1.15 });
    ridge(HP('440,68 438,335'), 1.5); ridge(HP('447,345 447,455'), 1.2, 0.4);
    rivets(HP('510,375 520,300 385,330'), 2.6);
    // 허리띠 3줄 + 늘어진 띠
    strap(...HP('300,150 720,95'), 15);
    strap(...HP('310,125 650,275'), 13.5);
    strap(...HP('315,250 640,125'), 13.5);
    strap(...HP('555,190 575,545'), 14);
    plate(HP('553,545 593,540 596,575 574,603 555,578'), { t: 1.0 });
    buckle(...HP('345,142')[0], 17, 19, 0.2); buckle(...HP('512,135')[0], 17, 18, -0.3); buckle(...HP('565,232')[0], 16, 15, 0.05);
    strap(...HP('668,70 678,150'), 9, false);
    rivets(HP('565,345 568,420 570,535'), 2.2);

    stage('pelvis');

    /* ================= 6. 흉갑 · 복부 ================= */
    // 옆구리 사슬
    mail(TO('190,400 300,330 320,520 290,640 240,520'));
    mail(TO('740,360 830,330 840,480 730,620 700,520'));
    // 복부 겹판
    plate(TO('330,520 680,500 690,700 560,760 450,770 330,700'), { t: 0.55 });
    plate(TO('345,600 420,585 470,620 560,580 660,600 640,690 540,700 500,740 440,700 355,690'), { t: 0.7 });
    plate(TO('320,510 390,500 440,560 500,520 560,555 640,480 700,500 650,610 570,600 520,660 440,650 400,600 340,610'), { t: 0.82 });
    crack(...TO('545,545')[0], 2.2, 9, 2.2); crack(...TO('590,620')[0], 1.7, 5);
    // 흉갑 본체
    plate(TO('250,210 370,150 455,190 540,140 700,200 750,290 725,420 700,500 640,450 610,520 545,480 500,545 455,500 410,540 385,470 310,500 290,420 245,330'), { t: 0.98, hl: [0.62, 0.22], gloss: 1.15 });
    // 늑골 장식
    const rib = str => {
      const p = TO(str);
      plate(p, { t: 1.12, ow: 1.5, hl: [0.4, 0.25], rust: 0.3 });
    };
    rib('430,260 370,268 320,252 268,230 285,262 325,292 380,305 430,298');
    rib('430,322 375,335 325,325 275,298 288,338 330,365 385,368 432,352');
    rib('432,378 385,398 342,395 298,372 308,412 345,432 395,430 436,405');
    rib('440,432 405,455 368,455 325,440 345,478 385,492 420,480 442,458');
    rib('500,255 555,272 620,268 712,228 690,275 640,305 570,315 505,295');
    rib('502,318 555,340 625,340 718,305 690,358 640,380 570,372 505,350');
    rib('500,375 545,398 610,405 690,378 665,422 615,440 555,432 500,405');
    rib('495,428 535,455 590,462 640,445 620,485 575,500 530,488 492,458');
    // 흉골
    plate(TO('440,180 465,165 495,180 505,300 488,420 478,520 465,548 450,515 437,420 428,300'), { t: 1.2, hl: [0.4, 0.3] });
    ridge(TO('466,178 466,300 464,535'), 1.8, 0.65);
    // 가슴 상판
    plate(TO('300,130 395,120 468,165 545,110 660,135 645,200 560,205 525,250 470,285 420,250 385,200 310,195'), { t: 1.18, hl: [0.68, 0.35] });
    ridge(TO('318,185 392,190 425,240 470,270 520,240 553,195 640,190'), 1.3, 0.5);
    rivets(TO('360,158 556,172 630,152 325,150'), 3);
    // X자 흉터
    for (const [a, b] of [['572,228', '642,322'], ['632,240', '590,282']]) { const [p, q] = TO(a + ' ' + b); line([p, q], 'rgba(2,1,1,.95)', 2.6); line([[p[0] + 1.6, p[1]], [q[0] + 1.6, q[1]]], 'rgba(214,208,200,.45)', 0.9); }
    { const [x, y] = TO('606,266')[0]; fill([[x - 7, y], [x - 1.5, y - 2], [x, y - 8], [x + 2, y - 2], [x + 7, y + 1], [x + 1.5, y + 2], [x, y + 8], [x - 2, y + 2]], '#050303'); }
    crack(...TO('600,385')[0], 2.1, 8, 2.4); crack(...TO('330,300')[0], 0.7, 4); crack(...TO('650,300')[0], 2.4, 4);
    // 목가리개
    plate(TO('330,30 395,90 420,80 455,120 500,70 540,75 625,30 640,120 545,120 470,180 400,115 335,125'), { t: 0.98 });
    plate(TO('390,82 420,75 455,118 500,68 540,72 535,110 470,168 410,115'), { t: 1.2 });
    ridge(TO('468,125 470,165'), 1.2);
    rivets(TO('362,110 605,95'), 3.2);

    stage('torso');

    /* ================= 7. 늘어뜨린 팔 (오른팔 · 왼팔은 좌우 반전해서 재사용) ================= */
    const armHang = (gripping) => {
    mail(TO('760,230 905,300 960,480 900,560 820,500 790,370'));
    strap(...TO('800,450 940,360'), 11);
    // 상완 겹판
    plate(TO('800,200 1000,210 1050,300 960,330 850,300'), { t: 0.8 });
    plate(TO('830,260 1020,280 1055,345 940,350 890,385 845,330'), { t: 0.98 });
    plate(TO('880,330 1040,340 1075,410 975,400 920,440 890,390'), { t: 1.05 });
    rivets(TO('920,335 975,378'), 2.8);
    // 팔꿈치 + 전완
    mail(TO('880,420 1000,430 990,540 900,540'));
    plate(CP('135,115 215,92 270,135 292,140 262,190 215,205 180,250 150,215 110,205'), { t: 1.15, hl: [0.4, 0.35] });
    spikes('262,143 322,135', CP, 18);
    plate(CP('145,170 215,205 265,150 270,230 255,330 228,420 205,450 150,430 135,380 120,280'), { t: 0.88 });
    plate(CP('150,168 250,150 268,225 290,205 258,285 215,265 175,300 130,285'), { t: 1.08, hl: [0.35, 0.3] });
    plate(CP('138,272 215,280 262,250 252,330 282,325 240,372 205,358 180,392 150,360 132,350'), { t: 1.0 });
    plate(CP('140,350 205,365 250,338 232,420 255,425 215,460 195,440 170,465 150,420'), { t: 1.05 });
    ridge(CP('200,170 178,300 178,455'), 1.6, 0.5);
    strap(...CP('118,215 135,420'), 8);
    rivets(CP('155,190 245,170 150,300'), 2.6);
      if (gripping) return;   // 검을 쥔 손은 11·12 에서 따로 그림
    // 건틀릿 (늘어뜨린 손)
    plate(CP('125,410 205,440 228,465 220,520 180,540 120,500 110,450'), { t: 0.9 });
    for (const str of ['118,478 145,480 135,540 112,575 100,548 108,505', '142,488 172,492 165,550 140,592 128,565 134,520', '170,492 198,492 196,548 172,588 158,560 162,520', '196,480 222,488 224,530 205,565 190,540 193,510']) {
      plate(CP(str), { t: 1.08, ow: 1.5 });
      const p = CP(str); line([p[5], p[1]], 'rgba(0,0,0,.8)', 1.6); line([p[4], p[2]], 'rgba(0,0,0,.8)', 1.6);
    }
    plate(CP('122,420 200,445 225,478 185,498 130,480 112,452'), { t: 1.15 });
    rivets(CP('135,455 165,468 195,476'), 2.4);

    };
    armHang(false);
    stage('armN');
    const ARM_AX = 445;                                  // 왼팔을 만들 때 뒤집는 기준 x (몸 중심)
    ctx.save(); ctx.translate(2 * ARM_AX, 0); ctx.scale(-1, 1); armHang(true); ctx.restore();
    stage('armF');

    /* ================= 9. 목 털 · 어깨 갑옷 ================= */
    for (const str of ['420,430 470,450 450,560 360,560 370,470', '640,440 700,455 750,500 760,600 660,580']) fill(HD(str), '#151210');
    for (let i = 0; i < 520; i++) {
      const right = i % 2, x = right ? R(466, 512) : R(366, 406), y = right ? R(224, 292) : R(226, 292);
      wisp(x, y, x + (right ? R(-3, 12) : R(-12, 3)), y + R(6, 19), R(1.5, 4.5), ['#0c0b0a', '#1c1916', '#332d28', '#4a423a'][rnd() * 4 | 0]);
    }
    // --- 화면 왼쪽 어깨
    spikes('150,575 105,535 190,545 165,478 250,540 232,508 320,545 300,470', HD, 20);
    plate(HD('255,560 330,545 440,575 430,700 350,760 270,830 230,800 250,740 180,700'), { t: 0.75 });
    plate(HD('140,640 300,600 420,620 390,720 300,730 270,790 220,760 140,770 160,710'), { t: 0.98 });
    plate(HD('100,720 260,690 350,720 310,775 260,780 230,830 180,800 90,820 135,765'), { t: 0.85 });
    plate(HD('140,590 215,545 300,560 345,520 430,540 450,590 400,640 330,650 290,700 240,680 130,720 75,745 110,665'), { t: 1.08, s: false, hl: [0.5, 0.3] });
    ridge(HD('100,718 135,690 238,660 288,680 325,630 395,620 430,588'), 1.6);
    const dome = (p, hx, hy) => {
      const [x0, y0, x1, y1] = bbox(p), r = Math.max(x1 - x0, y1 - y0);
      ctx.save(); trace(p); ctx.clip();
      const x = x0 + (x1 - x0) * hx, y = y0 + (y1 - y0) * hy, g = ctx.createRadialGradient(x, y, 0, x, y, r * 0.8);
      g.addColorStop(0, 'rgba(226,230,240,.34)'); g.addColorStop(0.28, 'rgba(160,164,176,.08)'); g.addColorStop(0.62, 'rgba(0,0,0,.2)'); g.addColorStop(1, 'rgba(0,0,0,.66)');
      ctx.fillStyle = g; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); ctx.restore();
    };
    dome(HD('140,590 215,545 300,560 345,520 430,540 450,590 400,640 330,650 290,700 240,680 130,720 75,745 110,665'), 0.55, 0.28);
    spikes('160,640 112,583 210,605 185,560 140,690 80,660 350,560 352,512', HD, 21);
    rivets(HD('170,690 260,645 380,600 300,590'), 3);
    crack(...HD('300,575')[0], 1.9, 6);
    // --- 화면 오른쪽 어깨
    spikes('830,470 866,396 960,490 1038,432 1040,580 1090,540 1060,680 1112,660 770,500 800,438', HD, 25);
    plate(HD('760,720 900,690 1080,720 1100,810 1000,800 940,850 870,780 780,790'), { t: 0.72 });
    plate(HD('700,640 860,640 1060,640 1085,750 990,735 950,780 870,720 760,740 690,700'), { t: 0.95 });
    plate(HD('735,520 810,475 890,500 955,475 1045,570 1085,660 1070,715 990,690 930,735 870,680 780,690 700,665 690,600'), { t: 1.1, hl: [0.34, 0.3], gloss: 1.35, rust: 0.6 });
    plate(HD('735,520 810,475 890,500 955,475 985,510 900,540 815,520 750,560'), { t: 1.2 });
    dome(HD('735,520 810,475 890,500 955,475 1045,570 1085,660 1070,715 990,690 930,735 870,680 780,690 700,665 690,600'), 0.32, 0.3);
    ridge(HD('710,640 775,668 868,655 928,708 990,665 1065,688'), 1.8);
    ridge(HD('760,575 840,545 930,560 1010,610'), 1.2, 0.4);
    { const [x, y] = HD('960,625')[0]; fill([[x - 12, y - 6], [x - 2, y - 13], [x + 11, y - 7], [x + 8, y + 3], [x + 14, y + 11], [x, y + 9], [x - 7, y + 14], [x - 9, y + 3]], '#070505'); line([[x - 7, y + 14], [x, y + 9], [x + 14, y + 11]], 'rgba(206,200,194,.6)', 1); }
    spikes('885,600 892,545 1000,540 1040,490 778,610 735,575', HD, 25);
    rivets(HD('725,635 800,655 1040,665 862,690 775,535'), 3.3);
    crack(...HD('840,545')[0], 2.3, 8, 2); crack(...HD('1010,600')[0], 1.4, 6); crack(...HD('790,590')[0], 0.6, 5);

    stage('shoulders');

    /* ================= 10. 투구 · 왕관 (화면 왼쪽을 바라보는 3/4 측면) ================= */
    // 투구를 원통으로 보고 YAW 만큼 왼쪽으로 돌립니다. 정면 좌표 → 돌린 뒤 좌표
    const YAW = 0.62, HCX = 555, HR = 127;                      // 회전각(rad) · 투구 중심 x · 반지름 (HD 좌표)
    const hx = a => HCX + HR * Math.sin(a);                      // 보이는 각도 a → x
    const turn = x => hx(Math.max(-Math.PI / 2, Math.asin(Math.max(-1, Math.min(1, (x - HCX) / HR))) - YAW));
    const hpt = (x, y) => [230 + x / 2.683, 60 + y / 2.683];     // HD 좌표 한 점
    const HT = str => HD(str.trim().split(/\s+/).map(t => { const [x, y] = t.split(',').map(Number); return turn(x) + ',' + y; }).join(' '));
    const rimTop = a => 302 + 9 * Math.cos(a), rimBot = a => 374 + 16 * Math.cos(a);

    // 뒤쪽(오른쪽)에 보이는 목 사슬
    fill(HD('540,430 700,390 740,520 720,640 560,660 520,560'), '#0d0c0c');
    mail(HD('560,430 700,392 736,520 706,620 600,640 548,560'));
    // 투구 돔
    plate(HD('432,330 440,270 480,225 550,205 620,225 665,270 675,330 682,420 660,470 560,500 450,470 428,420'), { t: 0.9, s: true, hl: [0.3, 0.3] });
    // 옆면(관자놀이·뒤통수) 판: 돌린 만큼 오른쪽 면이 넓게 보임
    plate(HD('585,232 625,226 668,272 678,332 684,420 662,474 608,494 596,430 604,350 596,290'), { t: 0.74, hl: [0.55, 0.3] });
    plate(HD('530,215 585,232 596,290 604,350 596,430 574,470 548,420 556,330 540,260'), { t: 0.95, hl: [0.4, 0.3] });
    ridge(HD('596,238 610,320 614,420 606,480'), 1.5, 0.5); ridge(HD('560,228 578,300 582,380 574,460'), 1.2, 0.35);
    rivets(HD('628,292 646,352 650,420 630,466 570,300'), 2.4);
    crack(...HD('640,380')[0], 1.6, 6, 1.2); crack(...HD('612,262')[0], 2.2, 4, 1);

    // 얼굴 개구부 안쪽
    fill(HT('455,390 650,390 640,500 610,600 500,600 465,500'), '#020101');
    // 면갑 좌/우 (왼쪽 면은 좁게, 오른쪽 면은 넓게)
    plate(HT('428,375 452,362 540,440 548,470 525,455 500,440 508,530 530,600 505,590 462,520 432,460'), { t: 1.0, hl: [0.3, 0.3] });
    plate(HT('680,375 655,362 572,440 562,470 588,455 612,440 603,530 578,600 603,590 648,520 678,460'), { t: 0.86, hl: [0.35, 0.3] });
    ridge(HT('455,385 510,430 545,462'), 1.3); ridge(HT('462,450 492,520 522,588'), 1.2, 0.5); ridge(HT('655,385 600,430 566,462'), 1.1, 0.4);
    line(HT('450,378 478,398 535,405 552,440 566,405 625,398 658,378'), '#030202', 4.5);
    ridge(HT('438,385 470,455 515,520 528,590'), 1.6, 0.85); ridge(HT('670,385 640,455 595,520 582,590'), 1.4, 0.6);
    line(HT('505,450 512,530 535,598'), 'rgba(226,226,232,.7)', 1.2); line(HT('605,450 598,530 576,598'), 'rgba(226,226,232,.45)', 1);
    // 코 가리개
    plate(HT('530,345 578,345 568,400 558,440 550,442 542,400'), { t: 1.2 });
    for (const m of [x => x, x => 1108 - x]) {
      const q = str => HT(str.trim().split(/\s+/).map(t => { const [x, y] = t.split(',').map(Number); return m(x) + ',' + y; }).join(' '));
      const eye = q('462,402 488,400 540,428 543,447 505,446 476,432');
      fill(eye, '#000'); line(eye, '#000', 2, true); line(q('464,398 492,398 546,427'), 'rgba(228,228,234,.8)', 1.2);
      line(q('478,436 506,450 540,451'), 'rgba(200,198,200,.55)', 0.9);
    }
    fill(HT('541,440 567,440 573,520 590,590 554,602 518,590 535,520'), '#000');
    line(HT('538,450 532,520 515,590'), 'rgba(220,220,226,.7)', 1.2); line(HT('570,450 576,520 593,590'), 'rgba(220,220,226,.4)', 1);
    ridge(HT('554,350 554,436'), 1.6, 0.8);
    rivets(HT('452,425 660,425 470,488 640,488'), 2.2);
    crack(...HT('470,460')[0], 1.1, 4, 1);

    // 왕관: 가시 (각도 phi 에 놓고 돌린 만큼 이동·폭 축소, 뒤로 넘어간 것은 생략)
    const prongAt = (phi, tipY, lean, bw, t = 1.12) => {
      const a = phi - YAW, c = Math.cos(a); if (c < 0.03) return;
      const xb = hx(a), yb = rimTop(a) + 26, w = bw * (0.3 + 0.7 * c), xt = xb + Math.sin(a) * lean, xm = xb + Math.sin(a) * lean * 0.45, ym = (yb + tipY) / 2 + 24;
      const p = [hpt(xb - w, yb), hpt(xm - w * 0.55, ym), hpt(xt, tipY), hpt(xm + w * 0.5, ym + 6), hpt(xb + w, yb - 18)];
      plate(p, { t, ow: 1.4, rust: 0.25 }); line([p[2], [(p[0][0] + p[4][0]) / 2, p[0][1]]], 'rgba(222,220,224,.6)', 0.9);
    };
    prongAt(2.0, 160, 18, 26, 1.0);        // 뒤통수 쪽
    prongAt(1.38, 124, 20, 30);            // 오른쪽 바깥
    prongAt(0.85, 186, 14, 28, 1.0);       // 오른쪽 안쪽
    prongAt(-0.9, 188, -10, 28, 1.0);      // 왼쪽 안쪽 (옆으로 거의 선 상태)
    {
      // 가운데 가시: 정면 모양을 돌린 방향으로 폭만 줄여 그림
      const xc = hx(-YAW), cw = Math.cos(YAW);
      plate('515,295 535,195 528,160 543,140 555,52 568,140 582,160 576,195 595,295'.split(' ').map(s => { const [x, y] = s.split(',').map(Number); return hpt(xc + (x - 555) * cw - (y < 250 ? (250 - y) * 0.03 : 0), y); }), { t: 1.25, ow: 1.4, rust: 0.25 });
    }
    // 왕관 테두리
    {
      const top = [], bot = [];
      for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + i * Math.PI / 12; top.push(hpt(hx(a), rimTop(a))); bot.unshift(hpt(hx(a), rimBot(a))); }
      const v = hx(-YAW), n = bot.length;                               // 코 가리개 쪽으로 내려오는 V 문양
      bot.splice(Math.round(n * 0.62), 0, hpt(v - 18, 410), hpt(v - 2, 442), hpt(v + 22, 408));
      plate(top.concat(bot), { t: 1.08, hl: [0.3, 0.3] });
    }
    const scroll = (str, w) => { const p = HD(str); for (const [c, lw, o] of [['rgba(0,0,0,.9)', w * 2, 1], ['rgba(190,184,178,.75)', w, 0]]) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(p[0][0] + o, p[0][1] + o); ctx.bezierCurveTo(p[1][0] + o, p[1][1] + o, p[2][0] + o, p[2][1] + o, p[3][0] + o, p[3][1] + o); ctx.stroke(); } };
    for (const m of [x => x, x => 1108 - x]) {
      const q = (...a) => a.map(([x, y]) => `${turn(m(x))},${y}`).join(' ');
      scroll(q([424, 325], [450, 365], [490, 365], [500, 305]), 1.5);
      scroll(q([550, 355], [520, 350], [500, 330], [526, 312]), 1.3);
      scroll(q([426, 366], [465, 352], [510, 370], [552, 425]), 1.5);
      scroll(q([470, 325], [475, 345], [470, 360], [455, 362]), 1);
    }
    ridge(HT('555,285 555,435'), 1.8, 0.75);
    plate(HT('555,318 570,345 555,378 540,345'), { t: 1.45, ow: 1.2 });
    rivets(HT('432,345 478,372 632,372 678,345'), 2);

    stage('head');

    /* ================= 11. 대검 (아래로 늘어뜨린 손에 쥠) ================= */
    // 검은 원래 그림(옛 좌표)을 손 위치 P 에 맞춰 옮기고, 화면 왼쪽 아래로 DK_SWORD.tilt 만큼 기울여 그림
    const GRIP = [158, 330], FISTC = [148, 402];            // 옛 좌표: 손잡이 위쪽 쥐는 점 · 주먹 중심
    const hand = DK_SWORD.hand, tilt = DK_SWORD.tilt;
    const swordXf = (sc, c) => { ctx.translate(hand[0], hand[1]); ctx.rotate(tilt); ctx.scale(sc, sc); ctx.translate(-c[0], -c[1]); };
    ctx.save(); swordXf(DK_SWORD.scale, GRIP);
    {
      // 손잡이
      const grip = SW('205,150 262,148 268,480 214,482');
      const gg = ctx.createLinearGradient(grip[0][0], 0, grip[1][0], 0); gg.addColorStop(0, '#171009'); gg.addColorStop(0.4, '#55422f'); gg.addColorStop(1, '#120c08');
      fill(grip, gg);
      ctx.save(); trace(grip); ctx.clip();
      for (let y = 160; y < 500; y += 19) { const p = SW(`190,${y + 12} 285,${y - 14}`); line(p, 'rgba(0,0,0,.85)', 2.6); line(p.map(q => [q[0], q[1] + 2.4]), 'rgba(168,132,94,.4)', 0.9); }
      for (let y = 190; y < 260; y += 24) line(SW(`200,${y - 14} 275,${y + 16}`), 'rgba(10,6,4,.9)', 1.8);
      texture(TEX.grime, 0.55, bbox(grip), 0.3); ctx.restore(); line(grip, '#050303', 1.6, true);
      for (const y of [148, 270]) plate(SW(`198,${y} 270,${y - 2} 272,${y + 18} 200,${y + 20}`), { t: 1.15, ow: 1.4 });
      // 폼멜
      plate(SW('220,18 236,52 258,42 260,72 292,66 270,108 252,122 262,150 205,152 214,122 195,108 174,96 182,68 206,74 204,46'), { t: 1.12 });
      ridge(SW('220,24 228,90 232,142'), 1.3); ridge(SW('184,76 214,104 248,104 284,72'), 1.1, 0.45);
      rivet(...SW('230,92')[0], 3.6);
      // 칼날
      const edgeL = '190,545 196,558 228,600 224,630 180,672 198,690 226,715 226,748 182,790 200,815 222,840 232,900 240,960 224,985 241,1000 246,1100';
      const blade = BL(edgeL + ' 250,1180 262,1300 270,1450 276,1600 284,1700 318,1826 358,1735 368,1640 372,1510 362,1495 370,1470 368,1350 360,1200 352,1100 344,985 354,960 341,940 336,880 345,840 372,790 372,768 340,720 338,690 362,655 362,640 332,600 326,560 340,545');
      const bb = bbox(blade);
      const bg = ctx.createLinearGradient(130, 0, 222, 0);
      bg.addColorStop(0, '#77767a'); bg.addColorStop(0.45, '#56504e'); bg.addColorStop(1, '#343032');
      fill(blade, bg);
      ctx.save(); trace(blade); ctx.clip();
      // 베벨면
      fill(BL('160,540 232,545 268,600 250,700 262,800 268,900 284,1100 300,1450 318,1826 240,1700 200,1000'), 'rgba(196,198,206,.2)');
      fill(BL('390,540 318,545 292,600 306,700 300,800 304,900 318,1100 336,1450 318,1826 400,1700 400,600'), 'rgba(0,0,0,.36)');
      texture(TEX.grime, 0.55, bb, 0.6); texture(TEX.rust, 0.78, bb, 0.42); texture(TEX.pit, 0.4, bb, 0.6); texture(TEX.pale, 0.2, bb, 0.3);
      for (let i = 0; i < 90; i++) { const [x, y] = BL(`${R(210, 360)},${R(560, 1750)}`)[0]; line([[x, y], [x + R(-2, 2), y + R(6, 34)]], rnd() < 0.5 ? 'rgba(232,230,228,.2)' : 'rgba(10,6,5,.45)', R(0.5, 1.1)); }
      blob(...BL('305,1350')[0], 60, 'rgba(120,56,36,.5)', 3);
      blob(...BL('270,700')[0], 36, 'rgba(230,232,240,.2)', 2.4);
      // 중앙 홈
      const groove = BL('238,545 320,545 296,620 290,720 283,790 273,700 258,620');
      fill(groove, 'rgba(14,11,11,.9)'); line(groove, 'rgba(190,186,186,.55)', 1.2, true);
      ridge(BL('279,545 279,760'), 1.4, 0.55);
      ridge(BL('281,800 292,1100 307,1450 318,1810'), 1.6, 0.6);
      // 칼날 연마선
      line(BL(edgeL + ' 250,1180 262,1300 270,1450 276,1600 284,1700 318,1826'), 'rgba(226,228,234,.85)', 3.2);
      line(BL('338,545 326,600 362,645 336,720 370,775 334,880 352,960 344,985 368,1350 372,1510 368,1640 358,1735 318,1826'), 'rgba(168,168,176,.55)', 2.4);
      ctx.restore();
      line(blade, '#080606', 2, true);
      for (const [x, y, a] of [['252,1215', 0.7], ['356,1180', 2.4], ['265,1420', 0.9], ['354,980', 2.2]].map(([p, a]) => [...BL(p)[0], a])) crack(x, y, a, 4, 1.4);
      // 가드
      plate(SW('35,548 72,500 92,535 140,540 190,520 225,498 262,485 300,500 345,512 405,492 440,470 488,505 462,532 440,520 405,535 350,548 325,575 300,600 285,640 265,590 235,560 190,552 135,558 100,570 80,590 70,562'), { t: 1.18, hl: [0.3, 0.2] });
      ridge(SW('50,546 100,550 190,536 262,500'), 1.5); ridge(SW('278,500 350,530 410,514 476,503'), 1.3, 0.5);
      plate(SW('262,486 300,520 285,570 275,625 262,570 232,525'), { t: 1.4, ow: 1.3 });
      ridge(SW('264,492 275,615'), 1.2, 0.7);
      rivet(...SW('266,520')[0], 3.6);
    }
    ctx.restore();

    stage('sword');

    /* ================= 12. 검을 쥔 주먹 (검 앞) ================= */
    // 손목 보호대: 늘어뜨린 팔 끝과 주먹을 이음
    plate([[hand[0] - 25, hand[1] - 46], [hand[0] + 22, hand[1] - 50], [hand[0] + 27, hand[1] - 12], [hand[0] - 28, hand[1] - 8]], { t: 1.05, ow: 1.5 });
    strap([hand[0] - 26, hand[1] - 34], [hand[0] + 24, hand[1] - 36], 7);
    ctx.save(); swordXf(DK_SWORD.fist, FISTC);
    // 손등 + 손가락
    plate(SW('255,345 320,332 355,400 350,465 300,485 245,470 270,420'), { t: 0.95 });
    for (let i = 0; i < 4; i++) {
      const y = 322 + i * 40, x = 164 + [8, 0, 4, 16][i];
      plate(SW(`${x},${y + 14} ${x + 18},${y} ${x + 56},${y + 4} ${x + 54},${y + 38} ${x + 14},${y + 40}`), { t: 1.1, ow: 1.5 });
      plate(SW(`${x + 56},${y + 4} ${x + 100},${y + 10} ${x + 98},${y + 40} ${x + 54},${y + 38}`), { t: 0.95, ow: 1.5 });
    }
    plate(SW('268,338 292,318 318,328 310,362 280,392 258,372'), { t: 1.18, ow: 1.5 });
    rivets(SW('312,375 322,440'), 2.4);
    ctx.restore();

    stage('fist');

    /* ================= 13. 마감 ================= */
    function finish() {
      ctx.globalCompositeOperation = 'source-atop';
      blob(420, 340, 190, 'rgba(206,212,226,.13)'); blob(566, 292, 100, 'rgba(206,212,226,.14)'); blob(560, 800, 90, 'rgba(206,212,226,.1)');
      const side = ctx.createLinearGradient(100, 120, 780, 900);
      side.addColorStop(0, 'rgba(196,208,232,.09)'); side.addColorStop(0.45, 'rgba(0,0,0,0)'); side.addColorStop(1, 'rgba(0,0,0,.26)');
      ctx.fillStyle = side; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(70,38,28,.09)'; ctx.fillRect(0, 0, W, H);
      const floor = ctx.createLinearGradient(0, 800, 0, 1120);
      floor.addColorStop(0, 'rgba(0,0,0,0)'); floor.addColorStop(1, 'rgba(0,0,0,.18)');
      ctx.fillStyle = floor; ctx.fillRect(0, 800, W, 360);
      blob(415, 262, 46, 'rgba(0,0,0,.45)', 0.6);
      ctx.fillStyle = ctx.createPattern(noiseTex(192, 2.2, [205, 196, 188], 0.55, 0.95), 'repeat'); ctx.globalAlpha = 0.09; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
    finish();
    if (opts.background) { ctx.globalCompositeOperation = 'destination-over'; ctx.fillStyle = opts.background; ctx.fillRect(0, 0, W, H); }
    ctx.globalCompositeOperation = 'source-over';
    return canvas;
  }

  let cache = null;   // 그리기 비용이 커서 마지막 배율의 결과를 보관
  function renderDeathKnight(ctx, x = 0, y = 0, scale = 1) {
    if (!cache || cache.scale !== scale) {
      const cv = document.createElement('canvas');
      paint(cv, { width: W * scale, shadow: false });
      cache = { scale, cv };
    }
    ctx.drawImage(cache.cv, x, y);
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { renderDeathKnight, deathKnightPaint: paint, DK_BLADE };
  else { root.renderDeathKnight = renderDeathKnight; root.deathKnightPaint = paint; root.DK_BLADE = DK_BLADE; }
})(typeof window !== 'undefined' ? window : globalThis);

/* ───── 대기 모션: 벡터 그림을 한 번 그려 텍스처로 올리고 셰이더로 변형 ───── */
(function (root) {
  'use strict';
  const VS = 'attribute vec2 p; varying vec2 uv; void main(){ uv=vec2(p.x*.5+.5,.5-p.y*.5); gl_Position=vec4(p,0.,1.); }';
  const FS = `
precision highp float;
varying vec2 uv;
uniform sampler2D tex;
uniform float t, k, fx, ge, gb, ga;            // t: 0~1 반복 위상
uniform vec4 bl;                   // 검날 양 끝(x0,y0,x1,y1) — 냉기가 날을 따라 흐름
const float TAU = 6.2831853;
const vec2 SIZE = vec2(864., 1152.);

float gauss(vec2 p, vec2 c, vec2 r){ vec2 q=(p-c)/r; return exp(-dot(q,q)); }
float hash(float n){ return fract(sin(n*91.7)*43758.5453); }
float noise(vec2 p){
  vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  float n=i.x+i.y*57.;
  return mix(mix(hash(n),hash(n+1.),f.x), mix(hash(n+57.),hash(n+58.),f.x), f.y);
}
// 들숨(0→1)과 날숨. lag 만큼 늦게 따라옵니다.
float breath(float lag){ return .5-.5*cos(TAU*(t-lag)); }

vec2 motion(vec2 p){
  float b = breath(0.);
  // 몸통: 발은 고정, 위로 갈수록 크게 오르내림
  float h = 1.-smoothstep(520.,1040.,p.y);
  vec2 body = vec2(2.5*sin(TAU*t)*h, -7.*b*h);
  // 가슴 팽창
  body.x += (p.x-430.)*.028*b*gauss(p, vec2(430.,380.), vec2(130.,110.));
  // 어깨는 한 박자 늦게 들림
  float s = gauss(p, vec2(315.,305.), vec2(75.,70.)) + gauss(p, vec2(565.,300.), vec2(85.,75.));
  body.y -= 4.5*breath(.08)*s;
  // 투구: 천천히 숙였다 드는 고갯짓
  float head = (1.-smoothstep(245.,305.,p.y)) * (1.-smoothstep(65.,115.,abs(p.x-435.)));
  body += head*vec2(1.8*sin(TAU*(t-.18)), 3.*breath(.2));

  // 대검은 손에 쥐고 있으므로 몸과 함께 움직임
  vec2 d = body;

  // 망토와 찢어진 천자락: 아래·바깥일수록 크게 펄럭임
  float cape = smoothstep(625.,760.,p.x) * smoothstep(500.,850.,p.y);
  float rag = gauss(p, vec2(470.,905.), vec2(55.,75.));
  float wave = sin(TAU*2.*t - p.y*.022 - p.x*.008);
  float flut = sin(TAU*3.*t - p.y*.05);
  d += cape*vec2(13.*wave+3.*flut, 4.*sin(TAU*2.*t-p.x*.03));
  d += rag*vec2(7.*wave+2.*flut, 0.);
  return d*k;
}

void over(inout vec4 c, vec3 col, float a){ a=clamp(a,0.,1.); c = vec4(col*a,a) + c*(1.-a); }
void add(inout vec4 c, vec3 col, float a){ a=clamp(a,0.,1.); c.rgb += col*a; c.a = max(c.a, a*.9); }

void main(){
  vec2 p = uv*SIZE;
  vec2 q = p - motion(p);
  q = p - motion(q);                       // 역변환 보정
  vec4 c = texture2D(tex, q/SIZE);         // premultiplied alpha
  if (fx > .5) {
    vec3 ice = vec3(.25,.75,1.);
    // 눈빛: 원본 좌표 q 기준이라 투구를 따라 움직임
    float pulse = (.72 + .2*breath(.25) + .08*sin(TAU*9.*t)*sin(TAU*4.*t)) * ge;   // ge: 눈빛 켜기(0/1)
    for (int i=0;i<2;i++){
      vec2 e = vec2(i==0 ? 397. : 431., 217.);   // 왼쪽을 향한 3/4 측면: 먼 쪽 눈은 좁게, 가까운 쪽 눈은 넓게
      float sx = i==0 ? .55 : 1.;
      add(c, ice, gauss(q,e,vec2(9.*sx,4.))*pulse);
      add(c, vec3(.85,.97,1.), gauss(q,e,vec2(4.*sx,2.))*pulse);
      add(c, ice, gauss(q,e,vec2(27.*sx,15.))*.28*pulse);
    }
    // 대검을 타고 흐르는 냉기
    vec2 ba = bl.zw - bl.xy;
    float hb = clamp(dot(q-bl.xy, ba)/dot(ba,ba), 0., 1.);
    float db = length(q - bl.xy - ba*hb);
    float blade = exp(-db*db/(22.*22.)) * c.a;
    float flow = pow(.5+.5*sin(hb*13. + TAU*t), 6.);
    add(c, ice, blade*flow*.45*gb);   // gb: 검날 냉기 켜기(0/1)
    // 입김: 날숨(후반)에만
    float out_ = max(0., sin(TAU*(t-.5)))*ga;
    vec2 m = vec2(414., 265.+38.*fract(t+.5));
    add(c, vec3(.6,.8,.9), gauss(p,m,vec2(20.,22.))*out_*.3*noise(p*.09 - vec2(0.,t*12.)));
    // 바닥 냉기 안개 (원형 경로의 노이즈로 끊김 없이 반복)
    vec2 o = vec2(cos(TAU*t), sin(TAU*t));
    float n = noise(p*vec2(.014,.035)+o*1.3)*.65 + noise(p*vec2(.035,.07)-o*2.)*.35;
    float fog = gauss(p, vec2(420.,1085.), vec2(230.,38.));
    over(c, vec3(.45,.65,.8), fog*smoothstep(.25,.85,n)*.5*ga);
    // 떠오르는 영혼 입자
    for (int i=0;i<26;i++){
      float fi=float(i), life=fract(t+hash(fi));
      vec2 s = vec2(130.+600.*hash(fi+3.) + 14.*sin(TAU*(life+hash(fi+7.))), 1100.-(180.+520.*hash(fi+5.))*life);
      float r = 1.5+2.5*hash(fi+9.);
      add(c, ice, gauss(p,s,vec2(r))*sin(3.14159*life)*.85*ga);
    }
  }
  gl_FragColor = c;
}`;

  function createDeathKnightIdle(canvas, opts = {}) {
    const render = opts.render || root.renderDeathKnight;
    const gl = canvas.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true });
    if (!gl) throw new Error('WebGL을 사용할 수 없습니다.');
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      gl.attachShader(prog, sh);
    }
    gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    // 원본 벡터를 2배 해상도로 한 번만 그립니다.
    const art = document.createElement('canvas');
    const s = opts.artScale || 2;          // 화면에 보일 크기에 맞춰 그리면 계단 현상이 적음
    art.width = Math.ceil(864 * s); art.height = Math.ceil(1152 * s);
    render(art.getContext('2d'), 0, 0, s);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art);
    for (const [n, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
      gl.texParameteri(gl.TEXTURE_2D, n, v);

    const U = n => gl.getUniformLocation(prog, n);
    const uT = U('t'), uK = U('k'), uF = U('fx'), uB = U('bl'), uGe = U('ge'), uGb = U('gb'), uGa = U('ga');
    const blade = root.DK_BLADE || [183, 600, 211, 1077];
    const api = {
      lost: () => gl.isContextLost(),
      period: 4,
      effects: opts.effects !== false,
      eyes: opts.eyes !== false,
      ambient: opts.ambient !== false,     // 바닥 안개 · 영혼 입자 · 입김 (false 면 끔)           // 눈빛 (false 면 끔)
      bladeFx: opts.bladeFx !== false,     // 검날을 타고 흐르는 냉기 (false 면 끔)
      strength: opts.strength ?? 1,
      draw(sec) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform1f(uT, (sec / api.period) % 1);
        gl.uniform1f(uK, api.strength);
        gl.uniform1f(uF, api.effects ? 1 : 0); gl.uniform1f(uGe, api.eyes ? 1 : 0); gl.uniform1f(uGb, api.bladeFx ? 1 : 0); gl.uniform1f(uGa, api.ambient ? 1 : 0);
        gl.uniform4f(uB, blade[0], blade[1], blade[2], blade[3]);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      start() {
        api.stop();
        const tick = ms => { api.draw(ms / 1000); api.id = requestAnimationFrame(tick); };
        api.id = requestAnimationFrame(tick);
      },
      stop() { cancelAnimationFrame(api.id); }
    };
    return api;
  }
  root.createDeathKnightIdle = createDeathKnightIdle;
})(window);
