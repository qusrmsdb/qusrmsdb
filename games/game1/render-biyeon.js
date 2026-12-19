/* ==============================================================
   render-biyeon.js — 보스 「비연(飛燕)」 그리기 (달빛 설원 전투 구역)   [재작성판]
   참고 그림: 검푸른 제비 · 붉은 얼굴과 두건(금빛 소용돌이 문양) · 청록 눈빛 · 청동 어깨 갑옷 ·
             두 자루 곡도를 움켜쥔 발톱 · 가슴의 붉은 균열 · 푸른 바람 소용돌이 · 흩날리는 깃털.
   (게임 규칙 없이 "모양"만 담당. 보스 자리는 field.js 의 duel.biyeon, 설정은 config-biyeon.js BIYEON_BOSS)
   그림 좌표: 몸통 중심이 (0,0), 새는 왼쪽을 본다. 설계 폭 약 500px → BIYEON.size 로 배율을 줌.
   ★ 정적인 부분(깃털·몸통·머리·갑옷·단검)은 처음 한 번만 오프스크린에 구워 두고(스프라이트),
     매 프레임엔 날개 퍼덕임·두건·바람·광채만 새로 그린다 → 정교해져도 프레임 부담이 거의 없다.
   레이어 순서: 바닥 룬 진·오라 → 뒤 바람 → 꼬리 → 뒤 두건 → 먼 날개 → 몸통 → 단검·발톱 → 머리 → 목 두건 → 가까운 날개 → 어깨 갑옷 → 앞 두건 → 앞 바람 → 깃털·입자 → 이름표
   ============================================================== */
"use strict";

const BIYEON = { size: 0.3, aura: false, wind: false };   // aura: 몸 주변 파란 광채 · wind: 몸을 감싸는 파란 바람 고리 (끔)   // ★ 화면에 그려지는 크기 배율 (기존 1.0 의 1/4. 1 = 설계 폭 약 500px)

const biyeonArt = (() => {
  const PI = Math.PI, TAU = PI * 2;
  const FLAP_SPEED = 11;                         // ★ 날개 펄럭이는 속도 (클수록 빠름, 11 ≈ 초당 1.75회)
  const FLAP_POWER = 1.7;                        // ★ 날갯짓 세기 (1 = 예전. 클수록 날개를 더 크게 휘두름)
  let g = null, GS = 1, baking = false;          // g: 지금 그리는 대상(게임 ctx 또는 스프라이트), GS: 글로우 배율
  const lerp = (a, b, u) => a + (b - a) * u;
  const lg = (x0, y0, x1, y1, st) => { const q = g.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
  const rg = (x, y, r0, r1, st) => { const q = g.createRadialGradient(x, y, r0, x, y, r1); st.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
  const glow = (c, b) => { if (baking || !lowSpec) { g.shadowColor = c; g.shadowBlur = b * GS; } };
  const noGlow = () => { g.shadowBlur = 0; g.shadowColor = 'transparent'; };
  const rgb = (c, k = 1, a = 1) => 'rgba(' + Math.min(255, c[0] * k | 0) + ',' + Math.min(255, c[1] * k | 0) + ',' + Math.min(255, c[2] * k | 0) + ',' + a + ')';
  const mkRng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  /* ───────── 깃털 한 장: 뿌리(0,0)에서 +x 로 len. 비대칭 깃판 · 깃가지 결 · 갈라진 틈 · 깃대 · 끝 청백 광택 · 윗면 달빛 테두리 ───────── */
  function topEdge(len, w, a) {
    g.beginPath(); g.moveTo(0, 0);
    g.bezierCurveTo(len * .16, -w * .5 * a, len * .5, -w * a, len * .86, -w * .55 * a);
    g.bezierCurveTo(len * .96, -w * .3 * a, len * 1.01, -w * .08, len, 0);
  }
  function vane(len, w, a) {
    topEdge(len, w, a);
    g.bezierCurveTo(len * .99, w * .1, len * .97, w * .35, len * .86, w * .6);
    g.bezierCurveTo(len * .5, w * 1.02, len * .18, w * .62, 0, 0);
    g.closePath();
  }
  function feather(len, w, o) {
    const r = o.rnd || Math.random, a = o.asym || .78, j = 1 + (r() - .5) * (o.jit == null ? .24 : o.jit);
    vane(len, w, a);
    g.fillStyle = lg(0, 0, len, 0, [[0, rgb(o.c0, j)], [.5, rgb(o.c1, j)], [1, rgb(o.c2 || o.c1, j)]]); g.fill();
    g.fillStyle = lg(0, -w, 0, w, [[0, 'rgba(170,210,255,.16)'], [.5, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,12,.34)']]); g.fill();
    if (o.tip) { g.fillStyle = lg(len * .5, 0, len, 0, [[0, 'rgba(110,215,255,0)'], [1, 'rgba(165,235,255,' + o.tip + ')']]); g.fill(); }
    g.save(); g.clip();
    const nb = Math.max(7, Math.min(24, len / 4.5 | 0));
    g.beginPath();
    for (let i = 1; i < nb; i++) { const x = len * i / nb, sw = len * .13; g.moveTo(x, 0); g.lineTo(x + sw, -w * 1.1 * a); g.moveTo(x, 0); g.lineTo(x + sw * .9, w * 1.15); }
    g.strokeStyle = 'rgba(175,208,250,.2)'; g.lineWidth = Math.max(.45, w * .026); g.stroke();
    g.beginPath();
    for (let i = 0; i < 3; i++) { const x = len * (.3 + r() * .6), s = r() < .5 ? -1 : 1; g.moveTo(x, s * w * .12); g.lineTo(x + len * .1, s * w * 1.1); }
    g.strokeStyle = 'rgba(2,5,14,.55)'; g.lineWidth = .8; g.stroke();
    g.restore();
    vane(len, w, a); g.strokeStyle = o.line || 'rgba(3,6,16,.95)'; g.lineWidth = o.lw || 1.1; g.lineJoin = 'round'; g.stroke();
    g.beginPath(); g.moveTo(len * .05, 0); g.lineTo(len * .97, 0); g.strokeStyle = 'rgba(178,208,246,.5)'; g.lineWidth = Math.max(.6, w * .04); g.stroke();
    if (o.rim) { topEdge(len, w, a); g.strokeStyle = o.rim; g.lineWidth = 1.3; g.stroke(); }
  }

  /* ───────── 날개: 풍절깃(손) 과 이차깃·덮깃(팔) 을 따로 구움 → 퍼덕일 때 손이 한 번 더 꺾인다 ───────── */
  const WING = {
    near: { sh: [18, -52], wr: [132, -116], nrm: [-.49, -.872], k: 1, rim: true, seed: 11,
      pr: { n: 10, a0: -.82, a1: .12, l0: 184, l1: 100, w0: 26, w1: 20 },
      sec: { n: 12, a0: .10, a1: .86, l0: 126, l1: 78, w0: 26, w1: 20 } },
    far: { sh: [-88, -76], wr: [-152, -137], nrm: [.69, -.724], k: .78, rim: false, seed: 23,
      pr: { n: 10, a0: -2.40, a1: -3.36, l0: 124, l1: 82, w0: 22, w1: 17 },
      sec: { n: 11, a0: 3.05, a1: 2.34, l0: 100, l1: 64, w0: 22, w1: 17 } },
  };
  function wingHand(W) {
    const r = mkRng(W.seed), { wr, pr, k } = W, F = [];
    for (let i = 0; i < pr.n; i++) { const u = i / (pr.n - 1); F.push({ u, a: lerp(pr.a0, pr.a1, u), l: lerp(pr.l0, pr.l1, Math.pow(u, .9)) * (1 + .05 * Math.sin(u * PI)), w: lerp(pr.w0, pr.w1, u) }); }
    for (let i = F.length - 1; i >= 0; i--) {
      const f = F[i]; g.save(); g.translate(wr[0], wr[1]); g.rotate(f.a);
      feather(f.l, f.w, { c0: [10, 17, 38].map(v => v * k), c1: [24, 38, 72].map(v => v * k), c2: [52, 84, 128].map(v => v * k), tip: .42, rim: W.rim && f.u < .55 ? 'rgba(140,220,255,.6)' : null, rnd: r });
      g.restore();
    }
    for (const [off, fr, wf, c1] of [[.17, .46, .95, [26, 42, 78]], [.32, .3, .85, [22, 36, 68]]]) {
      for (let i = F.length - 1; i >= 0; i--) {
        const f = F[i]; g.save(); g.translate(wr[0], wr[1]); g.rotate(f.a); g.translate(f.l * off, 0);
        feather(f.l * fr, f.w * wf, { c0: [9, 14, 30].map(v => v * k), c1: c1.map(v => v * k), c2: [58, 92, 140].map(v => v * k), asym: .9, rnd: r, rim: W.rim && f.u < .5 ? 'rgba(150,222,255,.45)' : null });
        g.restore();
      }
    }
    g.beginPath(); g.arc(wr[0], wr[1], 13, 0, TAU); g.fillStyle = rgb([14, 22, 46], k); g.fill();
  }
  function wingArm(W) {
    const r = mkRng(W.seed + 7), { sh, wr, sec, nrm, k } = W;
    const P = u => [lerp(wr[0], sh[0], u), lerp(wr[1], sh[1], u)];
    g.beginPath(); g.moveTo(sh[0], sh[1]); g.lineTo(sh[0] + nrm[0] * 16, sh[1] + nrm[1] * 16);
    g.lineTo(wr[0] + nrm[0] * 12, wr[1] + nrm[1] * 12); g.lineTo(wr[0], wr[1]); g.closePath();
    g.fillStyle = rgb([14, 22, 46], k); g.fill();
    const S = [];
    for (let i = 0; i < sec.n; i++) { const u = i / (sec.n - 1); S.push({ u, p: P(u * .94), a: lerp(sec.a0, sec.a1, u), l: lerp(sec.l0, sec.l1, u), w: lerp(sec.w0, sec.w1, u) }); }
    for (let i = S.length - 1; i >= 0; i--) {
      const f = S[i]; g.save(); g.translate(f.p[0], f.p[1]); g.rotate(f.a);
      feather(f.l, f.w, { c0: [11, 17, 36].map(v => v * k), c1: [22, 35, 66].map(v => v * k), c2: [42, 68, 108].map(v => v * k), tip: .12, rnd: r, rim: W.rim && i < 4 ? 'rgba(140,220,255,.45)' : null });
      g.restore();
    }
    const rows = [[2, .5, .34, [24, 38, 72]], [9, .36, .3, [21, 33, 64]], [15, .25, .28, [18, 29, 56]]];
    rows.forEach(([off, fr, wf, c1], ri) => {
      for (let i = sec.n + 1; i >= 0; i--) {
        const u = i / (sec.n + 1), f = { p: P(u), a: lerp(sec.a0, sec.a1, u), l: lerp(sec.l0, sec.l1, u) };
        g.save(); g.translate(f.p[0] + nrm[0] * off, f.p[1] + nrm[1] * off); g.rotate(f.a + (r() - .5) * .1);
        feather(f.l * fr, f.l * fr * wf, { c0: [9, 14, 30].map(v => v * k), c1: c1.map(v => v * k), c2: [40, 64, 104].map(v => v * k), asym: .92, rnd: r, lw: .9, rim: W.rim && ri === 2 ? 'rgba(150,225,255,.5)' : null });
        g.restore();
      }
    });
  }

  /* ───────── 꼬리: 길게 갈라진 제비 꼬리 ───────── */
  function tail() {
    const r = mkRng(5);
    for (const [a, l, w] of [[.84, 126, 9], [.70, 134, 10], [.58, 140, 11], [.40, 124, 10], [.49, 196, 8]]) {
      g.save(); g.translate(34, 30); g.rotate(a);
      feather(l, w, { c0: [14, 22, 44], c1: [18, 30, 58], c2: [58, 92, 140], asym: .95, tip: .25, rnd: r });
      g.restore();
    }
  }

  /* ───────── 몸통: 쓸어 올린 비늘 깃털 + 달빛 광택 ───────── */
  function body() {
    g.save(); g.scale(.86, .86);
    const path = () => { g.beginPath(); g.moveTo(-60, -30); g.bezierCurveTo(-70, -6, -70, 26, -48, 46); g.bezierCurveTo(-30, 64, 6, 66, 32, 58); g.bezierCurveTo(52, 52, 68, 40, 70, 24); g.bezierCurveTo(60, 0, 40, -34, 10, -52); g.bezierCurveTo(-14, -66, -48, -62, -60, -30); g.closePath(); };
    path(); g.fillStyle = lg(-60, -50, 60, 66, [[0, '#3a4c7c'], [.45, '#1b2547'], [1, '#090e1f']]); g.fill();
    g.save(); path(); g.clip();
    const r = mkRng(3);
    for (let row = 0; row < 9; row++) for (let c = 0; c < 10; c++) {
      const x = -62 + c * 14 + (row % 2) * 7 + r() * 3, y = -48 + row * 12.5;
      g.beginPath(); g.moveTo(x - 7, y); g.quadraticCurveTo(x, y + 12, x + 7, y);
      g.strokeStyle = 'rgba(120,160,230,' + (.16 + r() * .12) + ')'; g.lineWidth = 1; g.stroke();
      g.beginPath(); g.moveTo(x - 7, y); g.quadraticCurveTo(x, y + 12, x + 7, y); g.quadraticCurveTo(x, y + 4, x - 7, y);
      g.fillStyle = 'rgba(6,10,24,.22)'; g.fill();
    }
    g.fillStyle = rg(-34, -18, 4, 90, [[0, 'rgba(130,195,255,.34)'], [1, 'rgba(130,195,255,0)']]); g.fillRect(-90, -80, 180, 160);
    g.fillStyle = lg(0, 20, 0, 66, [[0, 'rgba(0,0,10,0)'], [1, 'rgba(0,0,10,.45)']]); g.fillRect(-90, 20, 180, 60);
    g.restore();
    path(); g.strokeStyle = '#050813'; g.lineWidth = 2.4; g.stroke();
    g.restore();
  }
  const CRACKS = [[3, '#ff8a3a', [[-36, 34], [-24, 22], [-26, 8], [-10, 2], [-2, -12]]], [2.4, '#ff9a4a', [[-4, 36], [8, 26], [22, 22], [34, 8]]], [2, '#ffb060', [[6, -2], [18, 6], [28, -4]]], [2, '#ff8a3a', [[-46, 16], [-56, 4], [-52, -8]]], [1.6, '#ffc080', [[-14, 44], [-8, 54]]]];

  /* ───────── 머리 (참고 그림 기준): 둥근 남색 머리 · 이마의 붉은 깃털 무늬 · 눈 아래 붉은 볼/목 · 가운데서 빛나는 청록 눈 · 아래로 굽은 작은 회색 부리 ───────── */
  function fuzzy(pts, amp, r) {          // 점들을 잇되 변마다 깃털 끝처럼 작은 가시를 낸다
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length], dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1;
      for (const f of [.33, .66]) { const o = amp * (r() * 1.3 - .35); g.lineTo(p[0] + dx * f - dy / d * o, p[1] + dy * f + dx / d * o); }
      g.lineTo(q[0], q[1]);
    }
    g.closePath();
  }
  function head() {
    const r = mkRng(9);
    const skull = () => { g.beginPath(); g.moveTo(-31, 7); g.bezierCurveTo(-33, -17, -15, -32, 8, -31); g.bezierCurveTo(29, -30, 35, -6, 31, 13); g.bezierCurveTo(27, 29, 8, 35, -10, 31); g.bezierCurveTo(-24, 28, -30, 19, -31, 7); g.closePath(); };
    // 남색 머리 + 솜털 같은 결 + 달빛 하이라이트
    skull(); g.fillStyle = lg(-26, -30, 26, 30, [[0, '#3c5288'], [.5, '#1d2a4e'], [1, '#0b1226']]); g.fill();
    g.save(); skull(); g.clip();
    g.fillStyle = rg(-8, -20, 2, 34, [[0, 'rgba(130,175,255,.38)'], [1, 'rgba(130,175,255,0)']]); g.fillRect(-40, -40, 80, 80);
    for (let i = 0; i < 90; i++) {
      const x = -30 + r() * 62, y = -30 + r() * 62, a = .35 + (r() - .5) * .9, l = 5 + r() * 6;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5, y + Math.sin(a) * l * .5 - 1, x + Math.cos(a) * l, y + Math.sin(a) * l);
      g.strokeStyle = r() < .55 ? 'rgba(130,170,235,.26)' : 'rgba(0,0,12,.3)'; g.lineWidth = .8; g.stroke();
    }
    g.fillStyle = 'rgba(4,8,22,.4)'; g.beginPath(); g.ellipse(-12, 4, 9, 4, .15, 0, TAU); g.fill();            // 부리~눈 사이 어두운 그늘
    g.restore();
    skull(); g.strokeStyle = '#050813'; g.lineWidth = 2; g.stroke();

    // 이마의 붉은 무늬 (부리 위, 둥글고 깃털 끝이 거칠다)
    const fh = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; fh.push([-19 + Math.cos(a) * 11.5, -3 + Math.sin(a) * 10 + (Math.sin(a) > .3 ? 0 : 0)]); }
    fuzzy(fh, 2.6, r); g.fillStyle = rg(-22, -6, 1, 15, [[0, '#f0674a'], [.6, '#cc3b2c'], [1, '#8a2020']]); g.fill();
    g.strokeStyle = 'rgba(70,10,14,.55)'; g.lineWidth = .9; g.stroke();
    g.strokeStyle = 'rgba(255,175,130,.4)'; g.lineWidth = .8; for (let i = 0; i < 9; i++) { const x = -27 + i * 2.2, y = -10 + (i % 3) * 3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 2, y + 4, x + 3.5, y + 8); g.stroke(); }

    // 눈 아래 붉은 볼·목 (두건 쪽으로 이어짐, 위쪽 가장자리는 깃털 끝)
    const th = [[-23, 12], [-15, 8], [-7, 10], [1, 11], [10, 9], [18, 6], [25, 6], [28, 17], [26, 29], [10, 32], [-6, 28], [-17, 24], [-23, 18]];
    fuzzy(th, 2.2, r); g.fillStyle = lg(-20, 8, 22, 30, [[0, '#d94a36'], [.5, '#b2322a'], [1, '#7a1a1e']]); g.fill();
    g.strokeStyle = 'rgba(70,10,14,.5)'; g.lineWidth = .9; g.stroke();
    g.strokeStyle = 'rgba(255,170,130,.32)'; g.lineWidth = .8; for (let i = 0; i < 10; i++) { const x = -18 + i * 4.2, y = 12 + (i % 3) * 4; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 3, y + 3, x + 6, y + 2); g.stroke(); }

    // 부리: 짧고 아래로 굽은 회색 부리 (다문 입)
    g.beginPath(); g.moveTo(-27, 8); g.bezierCurveTo(-33, 10, -33, 19, -29, 28); g.bezierCurveTo(-23, 23, -16, 20, -7, 14); g.lineTo(-4, 12.5); g.bezierCurveTo(-12, 9, -20, 7, -27, 8); g.closePath();
    g.fillStyle = lg(-33, 8, -8, 28, [[0, '#b4bac6'], [.45, '#6a7080'], [1, '#2a2d38']]); g.fill();
    g.strokeStyle = '#0b0c12'; g.lineWidth = 1.4; g.stroke();
    g.beginPath(); g.moveTo(-28, 11); g.bezierCurveTo(-31, 14, -31, 20, -29.5, 25); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1; g.stroke();     // 부리 앞 하이라이트
    g.beginPath(); g.moveTo(-6, 13.5); g.bezierCurveTo(-13, 15.5, -20, 18, -27, 24); g.strokeStyle = 'rgba(10,10,16,.8)'; g.lineWidth = 1; g.stroke();         // 입선
    g.beginPath(); g.ellipse(-22, 11.6, 1.3, .9, .3, 0, TAU); g.fillStyle = '#07080d'; g.fill();                                                               // 콧구멍

    // 눈: 남색 눈두덩 속에서 빛나는 청록 구슬 + 무뚝뚝한 눈꺼풀 그늘
    g.fillStyle = rg(-3, 2.5, 3, 11, [[0, 'rgba(4,8,22,.65)'], [1, 'rgba(4,8,22,0)']]); g.beginPath(); g.ellipse(-3, 2.5, 11, 9, 0, 0, TAU); g.fill();
    g.save(); g.beginPath(); g.moveTo(-10.5, 0); g.quadraticCurveTo(-3, -4.2, 4.5, -2.2); g.lineTo(5, 9); g.lineTo(-11, 9); g.closePath(); g.clip();    // 윗눈꺼풀이 위쪽을 살짝 덮음
    g.beginPath(); g.ellipse(-3, 2.6, 5.6, 5, 0, 0, TAU); g.fillStyle = rg(-4, 1.6, .5, 6, [[0, '#f2ffff'], [.35, '#7aeaff'], [.75, '#2aa6d2'], [1, '#0d6a94']]); g.fill();
    g.restore();
    g.beginPath(); g.moveTo(-10.5, 0); g.quadraticCurveTo(-3, -4.2, 4.5, -2.2); g.strokeStyle = '#03060e'; g.lineWidth = 1.8; g.lineCap = 'round'; g.stroke();
    g.beginPath(); g.moveTo(-9, -3.5); g.quadraticCurveTo(-2, -8, 7, -6); g.strokeStyle = 'rgba(4,8,20,.7)'; g.lineWidth = 2.4; g.stroke();     // 눈썹 그늘
    g.beginPath(); g.arc(-5.2, 0.6, 1.1, 0, TAU); g.fillStyle = 'rgba(255,255,255,.95)'; g.fill();
    g.beginPath(); g.moveTo(-9.5, 6.5); g.quadraticCurveTo(-3, 9.5, 3.5, 7); g.strokeStyle = 'rgba(4,8,20,.55)'; g.lineWidth = 1; g.stroke();        // 아래눈꺼풀
  }

  /* ───────── 목에 감은 두건(정적 부분) : 감긴 천 + 매듭 + 금빛 테두리 ───────── */
  function spiral(cx, cy, rad, rot) {
    g.beginPath();
    for (let a = 0; a <= TAU * 1.6; a += .25) { const rr = rad * (1 - a / (TAU * 1.9)), x = cx + Math.cos(a + rot) * rr, y = cy + Math.sin(a + rot) * rr; a ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
  }
  function collar() {
    g.beginPath(); g.moveTo(-54, -66); g.bezierCurveTo(-42, -82, -18, -74, -8, -50); g.bezierCurveTo(-2, -30, -8, -10, -18, 2); g.bezierCurveTo(-30, 8, -46, 2, -54, -8); g.bezierCurveTo(-46, -22, -58, -44, -54, -66); g.closePath();
    g.fillStyle = lg(-56, -70, -6, 4, [[0, '#f0553a'], [.5, '#c32f28'], [1, '#7a1218']]); g.fill();
    g.strokeStyle = '#3a080c'; g.lineWidth = 1.8; g.stroke();
    g.strokeStyle = 'rgba(70,6,10,.45)'; g.lineWidth = 1.3;
    for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(-50 + k * 3, -60 + k * 12); g.quadraticCurveTo(-30 + k * 3, -52 + k * 14, -8 - k * 1.5, -36 + k * 9); g.stroke(); }
    g.strokeStyle = 'rgba(255,190,150,.4)'; g.beginPath(); g.moveTo(-50, -56); g.quadraticCurveTo(-32, -66, -14, -46); g.stroke();
    g.strokeStyle = '#e8bf5c'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-52, -62); g.bezierCurveTo(-42, -76, -20, -70, -11, -50); g.stroke();
    g.beginPath(); g.moveTo(-50, -10); g.bezierCurveTo(-42, -2, -28, 4, -18, -2); g.stroke();
    glow('#e8bf5c', 4); g.lineWidth = 1.1;
    spiral(-34, -44, 7, 0); spiral(-22, -22, 6, 1.2); noGlow();
    g.beginPath(); g.ellipse(-26, -56, 11, 8, .5, 0, TAU); g.fillStyle = lg(-36, -64, -16, -48, [[0, '#f46a4a'], [1, '#8a1a1e']]); g.fill(); g.strokeStyle = '#3a080c'; g.lineWidth = 1.5; g.stroke();
    g.strokeStyle = '#e8bf5c'; g.lineWidth = .9; spiral(-26, -56, 4.5, .4);
  }

  /* ───────── 청동 어깨 갑옷: 겹친 3장의 판 + 새겨진 문양 + 리벳 ───────── */
  function plate() {
    const band = (y, w, h, d, c) => {
      g.beginPath(); g.moveTo(-w, y); g.bezierCurveTo(-w, y - h, w, y - h, w, y); g.lineTo(w * .92, y + d);
      g.bezierCurveTo(w * .5, y + d * 1.4, -w * .5, y + d * 1.4, -w * .92, y + d); g.closePath();
      g.fillStyle = lg(-w, y - h, w, y + d, [[0, c[0]], [.4, c[1]], [1, c[2]]]); g.fill(); g.strokeStyle = '#2a1c0a'; g.lineWidth = 1.8; g.stroke();
      g.strokeStyle = 'rgba(255,244,200,.65)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-w + 3, y - 2); g.bezierCurveTo(-w + 3, y - h + 3, w - 8, y - h + 2, w * .3, y - h * .78); g.stroke();
    };
    const C = [['#f6e2a0', '#c29a50', '#5a4018'], ['#e8cf8a', '#b08a42', '#4a3414'], ['#dcc07c', '#a07c38', '#3e2c10']];
    band(-14, 24, 14, 12, C[0]); band(0, 31, 16, 13, C[1]); band(15, 38, 18, 14, C[2]);
    g.strokeStyle = 'rgba(30,20,6,.9)'; g.lineWidth = 1.5;                                  // 새겨진 소용돌이 문양
    g.beginPath(); g.moveTo(-18, 18); g.bezierCurveTo(-22, -4, -8, -12, 0, -8); g.bezierCurveTo(8, -12, 22, -4, 18, 18); g.stroke();
    g.beginPath(); g.ellipse(0, 6, 7, 10, 0, 0, TAU); g.fillStyle = '#1a1208'; g.fill(); g.strokeStyle = '#e8c77a'; g.lineWidth = 1; g.stroke();
    g.beginPath(); g.moveTo(0, -2); g.lineTo(0, 14); g.moveTo(-5, 6); g.lineTo(5, 6); g.strokeStyle = '#c9a050'; g.stroke();
    g.fillStyle = '#4a3512'; for (const [x, y] of [[-24, 8], [24, 8], [-16, -8], [16, -8], [-28, 22], [28, 22]]) { g.beginPath(); g.arc(x, y, 2, 0, TAU); g.fill(); }
    g.fillStyle = 'rgba(120,230,255,.5)'; g.beginPath(); g.arc(-18, -14, 2, 0, TAU); g.fill();
  }

  /* ───────── 곡도 + 발톱: 원점 = 날밑, +x = 칼끝. 휜 은빛 칼날 · 톱니 칼등 · 투각 문양 · 금빛 날밑 · 비늘 다리와 갈고리 발톱 ───────── */
  function dagger(L) {
    // 손잡이
    g.fillStyle = '#17131f'; g.fillRect(-46, -4.5, 48, 9);
    g.strokeStyle = '#8a6a30'; g.lineWidth = 1.6; g.beginPath(); for (let i = 0; i < 7; i++) { g.moveTo(-44 + i * 6.5, -4.5); g.lineTo(-40 + i * 6.5, 4.5); } g.stroke();
    g.beginPath(); g.arc(-50, 0, 6.5, 0, TAU); g.fillStyle = lg(-56, -6, -44, 6, [[0, '#f0d58a'], [1, '#6a4a18']]); g.fill(); g.strokeStyle = '#2b1f0c'; g.lineWidth = 1.3; g.stroke();
    // 칼날
    const bz = (p0, p1, p2, p3, u) => { const v = 1 - u; return [v * v * v * p0[0] + 3 * v * v * u * p1[0] + 3 * v * u * u * p2[0] + u * u * u * p3[0], v * v * v * p0[1] + 3 * v * v * u * p1[1] + 3 * v * u * u * p2[1] + u * u * u * p3[1]]; };
    const sp = [[L, 4], [L * .62, 14], [L * .3, 18], [12, 10]];
    g.beginPath(); g.moveTo(10, -8); g.bezierCurveTo(L * .2, -24, L * .6, -22, L, 4);
    for (let i = 1; i <= 16; i++) { const u = i / 16, p = bz(sp[0], sp[1], sp[2], sp[3], u); if (i === 5 || i === 8 || i === 11 || i === 14) { g.lineTo(p[0] + 6, p[1] + 10); g.lineTo(p[0] - 5, p[1] + 1); } else g.lineTo(p[0], p[1]); }
    g.closePath();
    g.fillStyle = lg(0, -32, 0, 28, [[0, '#7a879c'], [.3, '#e4ebf5'], [.55, '#aab6c8'], [1, '#5a6578']]); g.fill();
    g.strokeStyle = '#1c2432'; g.lineWidth = 1.6; g.lineJoin = 'round'; g.stroke();
    g.beginPath(); g.moveTo(14, -10); g.bezierCurveTo(L * .2, -24, L * .6, -22, L - 2, 3); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1; g.stroke();   // 날 선
    g.fillStyle = 'rgba(120,225,255,.22)'; g.beginPath(); g.moveTo(L * .6, -20); g.bezierCurveTo(L * .75, -16, L * .9, -6, L, 4); g.lineTo(L * .8, 4); g.closePath(); g.fill();
    // 투각 문양 (칼 한가운데 어두운 소용돌이와 구멍)
    g.strokeStyle = 'rgba(24,32,48,.9)'; g.lineWidth = 2.4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(26, 0); g.bezierCurveTo(L * .35, -12, L * .6, -10, L * .86, 4); g.stroke();
    g.lineWidth = 1.4; for (let i = 0; i < 4; i++) { const x = L * (.24 + i * .16); g.beginPath(); g.arc(x, -8 + i * 2.2, 5 - i * .8, 3.6, 6.2); g.stroke(); }
    g.fillStyle = 'rgba(14,20,32,.92)'; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(L * (.3 + i * .14), -3 + i * 2, 4.6 - i * .9, 2.8 - i * .4, .25, 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = .8; g.beginPath(); g.moveTo(28, -3); g.bezierCurveTo(L * .35, -15, L * .6, -13, L * .84, 2); g.stroke();
    // 날밑
    g.beginPath(); g.moveTo(-2, -26); g.quadraticCurveTo(16, -16, 20, -2); g.quadraticCurveTo(16, 14, -2, 24); g.quadraticCurveTo(7, 0, -2, -26); g.closePath();
    g.fillStyle = lg(0, -26, 0, 24, [[0, '#f6e2a0'], [.5, '#b08a42'], [1, '#5a4018']]); g.fill(); g.strokeStyle = '#2b1f0c'; g.lineWidth = 1.5; g.stroke();
    g.beginPath(); g.arc(8, -1, 3.2, 0, TAU); g.fillStyle = '#7cecff'; glow('#6ae8ff', 8); g.fill(); noGlow();
    // 다리 + 발톱 (손잡이를 움켜쥠)
    g.lineCap = 'round';
    g.strokeStyle = '#0c0d12'; g.lineWidth = 9; g.beginPath(); g.moveTo(-84, -26); g.lineTo(-52, -10); g.lineTo(-28, -4); g.stroke();
    g.strokeStyle = '#30323e'; g.lineWidth = 5.6; g.stroke();
    g.strokeStyle = '#5c6070'; g.lineWidth = 1; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(-80 + i * 8, -25 + i * 3); g.lineTo(-76 + i * 8, -22 + i * 3); g.stroke(); }
    const toe = (pts, claw) => {
      g.strokeStyle = '#0c0d12'; g.lineWidth = 6; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); g.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]); g.stroke();
      g.strokeStyle = '#363845'; g.lineWidth = 3.6; g.stroke();
      g.beginPath(); g.moveTo(pts[2][0] - 2, pts[2][1] - 2); g.quadraticCurveTo(claw[0], claw[1], claw[2], claw[3]); g.lineTo(pts[2][0] + 2, pts[2][1] - 1); g.closePath();
      g.fillStyle = '#e8ebf2'; g.fill(); g.strokeStyle = '#2a2c36'; g.lineWidth = .8; g.stroke();
    };
    toe([[-28, -4], [-20, 12], [-10, 10]], [-8, 16, -4, 20]);
    toe([[-28, -4], [-30, 14], [-22, 14]], [-22, 20, -19, 24]);
    toe([[-28, -4], [-38, 8], [-34, 12]], [-34, 18, -31, 21]);
    toe([[-28, -4], [-36, -12], [-44, -10]], [-48, -8, -52, -4]);
  }

  /* ───────── 바람 소용돌이: 양끝이 가늘어지는 초승달 호 3겹 + 바람결 ───────── */
  function wind(cx, cy, rx, ry, a0, span, w, alpha, rot) {
    g.save(); g.translate(cx, cy); g.rotate(rot);
    const N = 30;
    for (const [k, al, col] of [[1, .32, 'rgba(110,200,255,1)'], [.7, .55, 'rgba(165,230,255,1)'], [.4, .92, 'rgba(244,253,255,1)']]) {
      const th = w * k, s0 = a0 + (1 - k) * span * .1, spn = span * (1 - (1 - k) * .22);
      g.beginPath();
      for (let i = 0; i <= N; i++) { const u = i / N, a = s0 + spn * u, r = 1 + Math.pow(Math.sin(u * PI), .8) * th / rx * .5; g.lineTo(Math.cos(a) * rx * r, Math.sin(a) * ry * r); }
      for (let i = N; i >= 0; i--) { const u = i / N, a = s0 + spn * u, r = 1 - Math.pow(Math.sin(u * PI), .8) * th / rx * .5; g.lineTo(Math.cos(a) * rx * r, Math.sin(a) * ry * r); }
      g.closePath(); g.globalAlpha = alpha * al; g.fillStyle = col;
      if (k === 1) glow('#9fe8ff', 10); g.fill(); noGlow();
    }
    g.globalAlpha = alpha * .6; g.strokeStyle = 'rgba(220,248,255,1)'; g.lineWidth = .9;
    for (let j = 0; j < 4; j++) {
      const off = (j - 1.5) * w * .32 / rx, ua = a0 - .08 + j * .1, ub = a0 + span * (.55 + j * .1);
      g.beginPath(); for (let i = 0; i <= 14; i++) { const a = lerp(ua, ub, i / 14); g.lineTo(Math.cos(a) * rx * (1 + off), Math.sin(a) * ry * (1 + off)); } g.stroke();
    }
    g.restore(); g.globalAlpha = 1;
  }

  /* ───────── 휘날리는 두건 천: 중심선을 따라 펄럭 · 찢어진 끝 · 금빛 테두리 · 소용돌이 문양 ───────── */
  function cloth(cp, amp, t, ph, wfn, cols, gold, n) {
    const bez = u => { const v = 1 - u; return [v * v * v * cp[0][0] + 3 * v * v * u * cp[1][0] + 3 * v * u * u * cp[2][0] + u * u * u * cp[3][0], v * v * v * cp[0][1] + 3 * v * v * u * cp[1][1] + 3 * v * u * u * cp[2][1] + u * u * u * cp[3][1]]; };
    const cl = u => { const p = bez(u), q = Math.pow(u, 1.3); return [p[0] + Math.sin(u * 6 - t * 4 + ph) * amp * .5 * q, p[1] + Math.sin(u * 5.2 - t * 3.6 + ph + 1.3) * amp * q]; };
    const at = (u, off) => {
      const uc = Math.max(0, Math.min(1, u)), p = cl(uc), a = cl(Math.max(0, uc - .01)), b = cl(Math.min(1, uc + .01));
      let tx = b[0] - a[0], ty = b[1] - a[1]; const d = Math.hypot(tx, ty) || 1; tx /= d; ty /= d;
      const ex = u > 1 ? (u - 1) * 190 : 0, w = wfn(uc);
      return [p[0] + tx * ex - ty * off * w, p[1] + ty * ex + tx * off * w, tx, ty];
    };
    const N = 26;
    g.beginPath();
    for (let i = 0; i <= N; i++) { const p = at(i / N * .9, 1); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }
    for (const [u, o] of [[.97, 1], [.94, .5], [1.03, .3], [.98, -.1], [1.07, -.5], [.95, -1]]) { const p = at(u, o); g.lineTo(p[0], p[1]); }
    for (let i = N; i >= 0; i--) { const p = at(i / N * .9, -1); g.lineTo(p[0], p[1]); }
    g.closePath();
    const a = at(0, 0), b = at(1, 0);
    g.fillStyle = lg(a[0], a[1], b[0], b[1], cols); g.fill(); g.strokeStyle = '#3a080c'; g.lineWidth = 1.6; g.lineJoin = 'round'; g.stroke();
    g.lineWidth = 1.2;
    for (const o of [-.55, -.2, .25, .6]) { g.beginPath(); for (let i = 0; i <= N; i++) { const p = at(i / N * .85, o); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.strokeStyle = o > 0 ? 'rgba(70,6,10,.4)' : 'rgba(255,200,160,.3)'; g.stroke(); }
    if (gold) {
      g.strokeStyle = '#e8bf5c'; g.lineWidth = 1.5; g.lineCap = 'round';
      for (const o of [.86, -.86]) { g.beginPath(); for (let i = 0; i <= N; i++) { const p = at(i / N * .88, o); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.stroke(); }
      glow('#e8bf5c', 4); g.lineWidth = 1.1;
      for (let i = 0; i < n; i++) { const u = .1 + i * .8 / n, p = at(u, 0), s = 4 + wfn(u) * .3; spiral(p[0], p[1], s, Math.atan2(p[3], p[2])); }
      noGlow();
    }
  }

  /* ───────── 스프라이트 캐시 ───────── */
  const SPR = {}; let sprKey = '';
  function bake(name, x0, y0, x1, y1, fn, cs) {
    const cv = document.createElement('canvas'); cv.width = Math.ceil((x1 - x0) * cs); cv.height = Math.ceil((y1 - y0) * cs);
    const c = cv.getContext('2d'), pg = g, pGS = GS; g = c; GS = cs; baking = true;
    c.scale(cs, cs); c.translate(-x0, -y0); fn();
    g = pg; GS = pGS; baking = false;
    SPR[name] = { cv, x0, y0, w: x1 - x0, h: y1 - y0 };
  }
  const put = n => { const s = SPR[n]; g.drawImage(s.cv, s.x0, s.y0, s.w, s.h); };
  function ensure(S) {
    const dpr = Math.min(2, window.devicePixelRatio || 1), cs = Math.min(2.2, Math.max(.6, S * dpr * 2.2)), key = cs.toFixed(2);
    if (key === sprKey) return; sprKey = key;
    bake('tail', 0, 0, 260, 200, tail, cs);
    bake('farHand', -300, -250, -40, 0, () => wingHand(WING.far), cs);
    bake('farArm', -300, -250, -40, 0, () => wingArm(WING.far), cs);
    bake('nearHand', 0, -300, 330, 20, () => wingHand(WING.near), cs);
    bake('nearArm', 0, -300, 330, 20, () => { wingArm(WING.near); glow('#ff6a2a', 8); g.lineCap = 'round'; g.lineWidth = 1.8; g.strokeStyle = '#ff9a4a';
      for (const p of [[[46, -38], [58, -28], [66, -34], [80, -20]], [[84, -58], [96, -50], [106, -57]], [[60, -52], [70, -44]]]) { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke(); } noGlow(); }, cs);
    bake('body', -80, -80, 90, 90, body, cs);
    bake('head', -70, -70, 70, 70, head, cs);
    bake('collar', -80, -100, 20, 30, collar, cs);
    bake('plate', -50, -70, 50, 50, plate, cs);
    bake('dagA', -100, -70, 200, 70, () => dagger(165), cs);
    bake('dagB', -100, -70, 220, 70, () => dagger(185), cs);
    bake('drift', -2, -10, 40, 10, () => feather(34, 7, { c0: [16, 24, 48], c1: [40, 64, 110], c2: [80, 130, 190], rim: 'rgba(150,220,255,.6)', jit: 0 }), cs);
  }

  /* ───────── 한 프레임 그리기 (월드 → 이미 translate/scale 된 상태에서 호출) ───────── */
  function render(ctx2, t, S, pose) {
    g = ctx2; GS = S; ensure(S); g = ctx2; GS = S;
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    pose = pose || {};   // 공격 자세 (biyeon.js 가 정함): wing/wingH = 날개 높이(-1 아래 ~ 1 위, 없으면 평소 펄럭임) · claw = 발톱 수리검 각도 가감(라디안)
    const fw = pose.wing != null ? pose.wing : Math.sin(t * FLAP_SPEED), fh = pose.wing != null ? (pose.wingH != null ? pose.wingH : pose.wing * .9) : Math.sin(t * FLAP_SPEED - .9), pulse = .7 + .3 * Math.sin(t * 3.3);
    /* 날개 위아래 펄럭임: sgn=+1 오른쪽(가까운) 날개, -1 왼쪽(먼) 날개. 위로 올릴 땐 쫙 펴지고 내릴 땐 살짝 접힌다 */
    const wingDraw = (W, nh, na, sgn) => {
      const up = (fw + 1) / 2;                                   // 0(아래) ~ 1(위)
      g.save(); g.translate(W.sh[0], W.sh[1]); g.rotate(-sgn * fw * .5 * FLAP_POWER + sgn * .06); g.scale(.9 + .1 * up * FLAP_POWER, 1 - .08 * (1 - up) * FLAP_POWER); g.translate(-W.sh[0], -W.sh[1]);
      g.save(); g.translate(W.wr[0], W.wr[1]); g.rotate(-sgn * fh * .34 * FLAP_POWER); g.translate(-W.wr[0], -W.wr[1]); put(nh); g.restore();
      put(na); g.restore();
    };

    // 뒤쪽 바람
    if (BIYEON.wind) wind(-35, -65, 200, 150, 3.15, 1.6, 20, .6, Math.sin(t * .7) * .08);
    if (BIYEON.wind) wind(57, 25, 165, 105, -.15, 1.9, 22, .55, -Math.sin(t * .6) * .08);
    // 꼬리
    g.save(); g.translate(34, 30); g.rotate(Math.sin(t * FLAP_SPEED - 1) * .06); g.translate(-34, -30); put('tail'); g.restore();
    // 뒤 두건
    cloth([[-20, -55], [10, -100], [50, -130], [92, -126]], 8, t, 1.7, u => 5 + 6 * Math.sin(Math.min(1, u * 1.05) * PI * .9) + 2 * u, [[0, '#4a0c14'], [1, '#8a2430']], false, 0);
    // 먼 날개 + 갑옷
    wingDraw(WING.far, 'farHand', 'farArm', -1);
    g.save(); g.translate(-124, -112); g.rotate(-.55); g.scale(.62, .62); put('plate'); g.restore();
    // 몸통
    put('body');
    g.save(); g.globalAlpha = pulse; g.lineCap = 'round'; g.lineJoin = 'round'; glow('#ff6a2a', 10);
    for (const [w, c, pts] of CRACKS) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); }
    g.restore(); noGlow();
    // 곡도 + 발톱
    for (const [n, x, y, a, ph] of [['dagA', -98.6, 66, 2.555, 0], ['dagB', -22.4, 76.8, 2.63, 1]]) {
      g.save(); g.translate(x, y); g.rotate(a + Math.sin(t * 2 + ph) * .03 + (pose.claw || 0) * (ph ? .9 : 1)); put(n);
      const L = n === 'dagA' ? 165 : 185;
      g.save(); g.globalAlpha = .55 + .45 * Math.sin(t * 3 + ph); glow('#5fe6ff', 7); g.strokeStyle = '#7ff0ff'; g.lineWidth = 1.4;
      for (let i = 0; i < 4; i++) { const px = L * (.3 + i * .14), py = -6 + i * 2; g.beginPath(); g.moveTo(px - 3, py - 3); g.lineTo(px + 3, py); g.lineTo(px - 2, py + 3); g.stroke(); }
      g.restore(); noGlow(); g.restore();
    }
    // 머리 (+ 눈 광채)
    g.save(); g.translate(-72, -27); g.rotate(-.06 + Math.sin(t * 2) * .015); g.scale(1.18, 1.18); put('head');
    g.save(); g.globalAlpha = .3; g.beginPath(); g.moveTo(2, 0); g.quadraticCurveTo(40, -14, 110, -40); g.quadraticCurveTo(40, -2, 2, 5); g.fillStyle = 'rgba(110,230,255,.6)'; glow('#6ae8ff', 8); g.fill(); g.restore(); noGlow();
    g.save(); glow('#6ae8ff', 22); g.beginPath(); g.ellipse(-3, 2.6, 6.2, 5.4, 0, 0, TAU); g.fillStyle = 'rgba(126,234,255,' + (.08 + .14 * pulse) + ')'; g.fill(); g.restore(); noGlow();
    g.restore();
    g.save(); g.translate(0, Math.sin(t * 2) * .6); put('collar'); g.restore();
    g.save(); g.translate(-72, -74); g.rotate(-.1); g.scale(.5, .5); put('plate'); g.restore();
    // 가까운 날개 + 갑옷
    wingDraw(WING.near, 'nearHand', 'nearArm', 1);
    g.save(); g.translate(8, -52); g.rotate(.15); g.scale(.95, .95); put('plate'); g.restore();
    g.save(); g.translate(72, -100); g.rotate(.5); g.scale(.58, .58); put('plate'); g.restore();
    // 앞 두건 (목 → 위로 길게 휘날림)
    cloth([[-28, -60], [-6, -135], [30, -200], [135, -186]], 11, t, 0, u => 6 + 14 * Math.pow(Math.sin(Math.min(1, u * 1.05) * PI * .9), .8) + 5 * u, [[0, '#a41f24'], [.5, '#dd4430'], [1, '#f0715a']], true, 5);
    // 앞 바람
    if (BIYEON.wind) wind(20, 14, 270, 140, 3.9, 2.5, 14, .62, Math.sin(t * .8) * .1);
    if (BIYEON.wind) wind(-95, 92, 90, 90, 3.1, 1.45, 14, .6, Math.sin(t * .9 + 1) * .1);
    if (BIYEON.wind) wind(20, 158, 110, 60, 3.4, 1.9, 11, .5, Math.sin(t * .7 + 2) * .08);
    if (BIYEON.wind) wind(180, -100, 110, 70, 4.6, 1.3, 8, .4, Math.sin(t) * .08);
    // 흩날리는 깃털
    const nF = lowSpec ? 5 : 9;
    for (let i = 0; i < nF; i++) {
      const ph = t * .55 + i * 1.3, fx = Math.sin(ph * 1.2 + i * 1.7) * 270, fy = ((ph * 46 + i * 80) % 440) - 230;
      g.save(); g.translate(fx, fy); g.rotate(ph * 2 + i); g.globalAlpha = .85; put('drift'); g.restore();
    }
    // 달빛 입자
    g.save(); glow('#aee8ff', 6); g.fillStyle = 'rgba(200,240,255,.9)';
    const nP = lowSpec ? 10 : 22;
    for (let i = 0; i < nP; i++) {
      const ph = (t * .12 + i * .137) % 1, px = Math.sin(i * 12.9898) * 280 + Math.sin(t + i) * 12, py = 170 - ph * 440;
      g.globalAlpha = Math.sin(ph * PI) * .85; g.beginPath(); g.arc(px, py, 1.6 + (i % 3) * .8, 0, TAU); g.fill();
    }
    g.restore(); noGlow();
  }

  return { render, lg, rg, TAU, FLAP_SPEED, FLAP_POWER, use: c => { g = c; } };
})();

/* 바닥 룬 마법진 + 달빛 오라 (보스 발밑, 월드 배율 S 적용) */
function drawBiyeonFloor(S, t, pulse){
  const A = biyeonArt, TAU = A.TAU;
  ctx.save(); ctx.translate(0, 160 * S);
  ctx.scale(1, .26);
  const R = 330 * S;
  const g = A.rg(0, 0, R * .1, R * 1.05, [[0, 'rgba(110,200,255,.30)'], [.6, 'rgba(70,140,230,.14)'], [1, 'rgba(70,140,230,0)']]);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R * 1.05, 0, TAU); ctx.fill();
  ctx.lineWidth = 3 / .26 * .35; ctx.strokeStyle = 'rgba(150,225,255,' + (.55 * pulse) + ')';
  ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke();
  ctx.lineWidth = 1.6 / .26 * .35; ctx.strokeStyle = 'rgba(150,225,255,.45)';
  ctx.beginPath(); ctx.arc(0, 0, R * .84, 0, TAU); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, R * .5, 0, TAU); ctx.stroke();
  ctx.save(); ctx.rotate(t * .25);                                   // 회전하는 룬 눈금 + 별 모양
  ctx.strokeStyle = 'rgba(170,235,255,.65)'; ctx.lineWidth = 2 * Math.max(.5, S);
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, r0 = R * .86, r1 = R * (i % 3 === 0 ? .97 : .92); ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.stroke(); }
  ctx.rotate(-t * .5);
  ctx.beginPath(); for (let i = 0; i <= 5; i++) { const a = i * TAU * 2 / 5 - 1.5708, x = Math.cos(a) * R * .5, y = Math.sin(a) * R * .5; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
  ctx.restore();
  ctx.restore();
}

/* 비연 한 마리 그리기. b = {x, y, name} (월드 좌표) */
function drawBiyeon(b, cx, cy){
  const fadeA = b.st === 'dead' ? Math.max(0, 1 - b.t / 1.2) : 1;   // 쓰러지면 1.2초에 걸쳐 사라짐
  if (fadeA <= 0) return;
  const A = biyeonArt, now = performance.now(), t = now / 1000;
  const sx = b.x - cx, sy = b.y - cy, S = BIYEON.size, pad = Math.max(330 * S + 60, 160);
  if (sx < -pad || sx > vw + pad || sy < -pad || sy > vh + pad) return;   // 화면 밖
  const bob = Math.cos(t * A.FLAP_SPEED) * 9 * A.FLAP_POWER,   // 날개를 내릴 때 몸이 떠오름
         TAU = A.TAU, pulse = .75 + .25 * Math.sin(t * 2.4);

  ctx.save(); ctx.globalAlpha = fadeA;
  ctx.translate(sx, sy);
  A.use(ctx);

  // 바닥 그림자 + 룬 마법진 + 오라
  const z = b.z || 0, zk = 1 - Math.min(.45, z / 330);   // 공중에 뜨면 그림자가 작고 옅어짐
  // 바닥 그림자는 삭제 (ellipse 한 줄 — 되살리려면 fillStyle 'rgba(0,0,0,.45*zk)' 로 (0,160*S) 에 타원)
  // 바닥 룬 마법진 장판(drawBiyeonFloor)은 삭제 — 함수는 남겨 둠
  A.use(ctx);
  if (BIYEON.aura) {
    const aura = A.rg(0, -10 * S, 10 * S, 330 * S, [[0, 'rgba(130,210,255,' + (.34 * pulse) + ')'], [.5, 'rgba(70,120,220,.12)'], [1, 'rgba(70,120,220,0)']]);
    ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(0, -10 * S, 330 * S, 0, TAU); ctx.fill();
  }

  ctx.translate(0, (bob - z) * S);                                      // z = 공중으로 뜬 높이 (biyeon.js)
  ctx.scale(S, S);
  if (b.face > 0) ctx.scale(-1, 1);                                     // 그림은 왼쪽을 봄 → 오른쪽을 볼 땐 좌우 반전
  if (b.rot) { ctx.translate(0, 20); ctx.rotate(b.rot); ctx.translate(0, -20); }   // 공중제비 (반전된 좌표라 항상 '뒤로' 도는 방향)
  if (b.crouch) { ctx.translate(0, 120 * b.crouch * .12); ctx.scale(1 + .05 * b.crouch, 1 - .1 * b.crouch); }   // 웅크림
  ctx.scale(1 + Math.sin(t * 2) * .006, 1 + Math.sin(t * 2) * .01);   // 숨쉬기
  A.render(ctx, t, S, b.pose);
  ctx.restore();

  // ── 이름표 (보스 체력 장식 바 + 칭호) ──
  ctx.save(); ctx.globalAlpha = fadeA;
  const ny = Math.max(sy - 300 * S - 28 + bob * S, 62), bw = 260;   // 화면 위로 잘리지 않게 고정
  ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  ctx.font = '700 26px Hahmlet, serif'; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(10,8,16,.9)'; ctx.strokeText(b.name, sx, ny - 2);
  ctx.fillStyle = A.lg(0, ny - 24, 0, ny, [[0, '#fff1c4'], [1, '#e0a848']]); ctx.fillText(b.name, sx, ny - 2);
  ctx.fillStyle = 'rgba(10,6,12,.85)'; ctx.fillRect(sx - bw / 2 - 2, ny + 6, bw + 4, 12);
  ctx.fillStyle = A.lg(0, ny + 8, 0, ny + 16, [[0, '#ff6a58'], [1, '#a01a24']]); ctx.fillRect(sx - bw / 2, ny + 8, bw * Math.max(0, b.tg ? b.tg.hp / b.tg.maxHp : 1), 8);   // 남은 체력만큼
  ctx.strokeStyle = 'rgba(222,178,92,.9)'; ctx.lineWidth = 1.6; ctx.strokeRect(sx - bw / 2 - 2, ny + 6, bw + 4, 12);
  ctx.fillStyle = '#e8c068'; for (const dx of [-bw / 2 - 8, bw / 2 + 8]) { ctx.beginPath(); ctx.moveTo(sx + dx, ny + 12); ctx.lineTo(sx + dx + (dx < 0 ? 6 : -6), ny + 7); ctx.lineTo(sx + dx + (dx < 0 ? 6 : -6), ny + 17); ctx.closePath(); ctx.fill(); }
  // ── 폭풍의 눈 쿨타임 바 (체력바 바로 밑, 체력바와 같은 가로 길이. 다른 패턴 쿨타임은 표시하지 않음). 차오르면 금색 = 곧/지금 발동 가능 ──
  if (b.eyeCd != null && b.st !== 'dead' && BIYEON_AI.eye.cooldown > 0) {
    const cdT = BIYEON_AI.eye.cooldown, fill = 1 - Math.max(0, b.eyeCd) / cdT, ready = !(b.eyeCd > 0), by = ny + 22;
    ctx.fillStyle = 'rgba(10,6,12,.85)'; ctx.fillRect(sx - bw / 2 - 2, by - 1, bw + 4, 8);
    ctx.fillStyle = ready ? '#ffd27a' : '#6ab8ff'; ctx.fillRect(sx - bw / 2, by, bw * fill, 5);
    ctx.strokeStyle = 'rgba(222,178,92,.9)'; ctx.lineWidth = 1; ctx.strokeRect(sx - bw / 2 - 2, by - 1, bw + 4, 8);
  }
  ctx.restore();
}
