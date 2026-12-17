/**
 * render-DeathKnight-attack.js — 데스나이트 양손 내리치기(검을 두 손으로 쥐고 위에서 아래로) 모션
 * 화면 왼쪽을 향한 3/4 측면. render-DeathKnight.js(onStage 훅 판)를 먼저 불러오세요.
 *
 *   const atk = createDeathKnightAttack(canvas, { artScale, effects, strength, period, view });
 *   atk.draw(초)        // 한 번 그리기 (period 초마다 반복: 준비 → 치켜들기 → 내리치기 → 충격 → 복귀)
 *   atk.start()/stop()  // requestAnimationFrame 루프
 *   atk.hitTime         // 검이 땅에 닿는 순간(초, 주기 안). 피해 판정 타이밍으로 쓰세요.
 *   atk.view            // 화면에 보일 그림 영역 [x, y, 너비, 높이] — 치켜든 검이 위로 넘어가므로 기본값이 위·왼쪽으로 넓음
 *
 * 원본 그림을 부위별 레이어로 한 번만 그린 뒤, 검 든 팔(FK) + 받치는 팔(2본 IK) + 2본 다리(IK) + 스키닝 메시로 변형해 WebGL 로 합성합니다.
 * 두 번째 손은 검자루를 따라 GRIP_GAP 만큼 떨어진 곳을 잡습니다. 손 위치가 그림과 어긋나면 GRIP_GAP(부호 포함)·NEAR_HAND 를 조정하세요.
 * 검 궤적 잔상 · 충격파 · 파편 · 화면 흔들림은 셰이더로 그립니다. 외부 이미지는 없습니다.
 */
(function (root) {
  'use strict';
  const W = 868, H = 1160, TAU = Math.PI * 2, D = Math.PI / 180;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const ap = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  const mul = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3],
    A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
  const rotTo = (a, rx, ry, tx, ty) => { const c = Math.cos(a), s = Math.sin(a); return [c, s, -s, c, tx - c * rx + s * ry, ty - s * rx - c * ry]; };
  const rotAbout = (a, cx, cy, dx = 0, dy = 0) => rotTo(a, cx, cy, cx + dx, cy + dy);

  /* ───────── 뼈대 (원본 그림 좌표) ───────── */
  const RIG = {
    L: { H: [336, 640], K: [338, 775], A: [345, 985], kb: [742, 808], fb: [960, 1000], gnd: [318, 1052] },
    R: { H: [500, 625], K: [553, 790], A: [575, 1010], kb: [750, 835], fb: [985, 1025], gnd: [598, 1108] },
    shN: [585, 350], elN: [638, 495], shF: [305, 350], elF: [252, 495], hand: [268, 655], neck: [437, 275], waist: [445, 560], pelC: [445, 640]
  };
  for (const k of ['L', 'R']) {
    const g = RIG[k]; g.L1 = Math.hypot(g.K[0] - g.H[0], g.K[1] - g.H[1]); g.L2 = Math.hypot(g.A[0] - g.K[0], g.A[1] - g.K[1]);
    g.a1 = Math.atan2(g.K[1] - g.H[1], g.K[0] - g.H[0]); g.a2 = Math.atan2(g.A[1] - g.K[1], g.A[0] - g.K[0]);
  }
  const U0 = Math.atan2(RIG.elF[1] - RIG.shF[1], RIG.elF[0] - RIG.shF[0]), V0 = Math.atan2(RIG.hand[1] - RIG.elF[1], RIG.hand[0] - RIG.elF[0]);
  const IDLE_TILT = 0.54;                                   // 원본 그림에서 검이 기울어진 각도
  const NEAR_HAND = [622, 655];                              // 가까운 쪽 팔의 손목 위치 (원본 그림 좌우대칭으로 추정)
  const GRIP_GAP = 64;                                       // 두 번째 손이 첫 손에서 검자루 쪽(+) / 검날 쪽(-)으로 떨어진 거리
  const G2OFF = [GRIP_GAP * Math.sin(IDLE_TILT), -GRIP_GAP * Math.cos(IDLE_TILT)];   // 원본 그림 좌표에서의 두 번째 손 오프셋
  const N1 = Math.hypot(RIG.elN[0] - RIG.shN[0], RIG.elN[1] - RIG.shN[1]), N2 = Math.hypot(NEAR_HAND[0] - RIG.elN[0], NEAR_HAND[1] - RIG.elN[1]);
  const UN0 = Math.atan2(RIG.elN[1] - RIG.shN[1], RIG.elN[0] - RIG.shN[0]), VN0 = Math.atan2(NEAR_HAND[1] - RIG.elN[1], NEAR_HAND[0] - RIG.elN[0]);
  const F1 = Math.hypot(RIG.elF[0] - RIG.shF[0], RIG.elF[1] - RIG.shF[1]), F2 = Math.hypot(RIG.hand[0] - RIG.elF[0], RIG.hand[1] - RIG.elF[1]);
  const lerpAng = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;

  /* ───────── 타임라인 (한 주기 = 0~1) ─────────
     0.12 깊게 웅크림 → 0.16~0.34 검을 끌어올리며 받치는 손이 자루를 잡음 → 0.38~0.43 몸을 젖히고 검을 머리 뒤로 한계까지 치켜듦
     → 0.43~0.505 체중을 실어 내리침(급가속) → 0.505 땅에 닿음 → +0.022 히트스톱(몸이 순간 멈춤) → 0.64 충격 유지 → 손을 풀며 1.0 복귀
     [시간, 값, 가속 지수(선택)]  가속 지수가 있으면 그 구간은 점점 빨라지다 급정지
     윗팔/팔꿈치 각도는 두 손이 모두 자루에 닿도록 손 위치를 역산(IK)해 정한 값입니다. */
  const HIT = 0.505, STRIKE = 0.43, HOLD = 0.022;
  const T = {
    U:   [[0, 110.1], [.12, 111.7], [.38, 336.6], [STRIKE, 331.5], [1, 331.5]],                                              // 윈드업용(FK) 윗팔 절대각(도)
    E:   [[0, -25.8], [.12, -37.7], [.38, -69], [STRIKE, -57.5], [1, -57.5]],                                                 // 윈드업용(FK) 팔꿈치 굽힘(도)
    hx:  [[.38, 440], [STRIKE, 452], [HIT, 360, 1.7], [.64, 362], [.86, 262], [1, 268]],                                      // 치켜든 뒤(IK) 검 쥔 손의 위치 — 몸 앞 중심선을 따라 곧게 내려옴
    hy:  [[.38, 128], [STRIKE, 116], [HIT, 625, 1.7], [.64, 628], [.86, 640], [1, 655]],
    PHI: [[0, 31], [.12, 44], [.38, 208], [STRIKE, 218], [HIT, 58, 2.2], [.64, 60], [.86, 36], [1, 31]],                     // 검날 방향(도): 0=아래, 90=왼쪽, 180=위
    lean: [[0, 0], [.12, .06], [.38, .30], [STRIKE, .36], [HIT, -.46, 2], [.64, -.42], [.86, -.08], [1, 0]],                 // 상체 숙임(rad, 음수=앞)
    pdx: [[0, 0], [.12, 4], [.38, 18], [STRIKE, 22], [HIT, -62, 2], [.64, -58], [.86, -6], [1, 0]],
    pdy: [[0, 0], [.12, 20], [.38, 2], [STRIKE, -4], [HIT, 30, 2], [.64, 28], [.86, 8], [1, 0]],
    aN:  [[0, 0], [.12, -.05], [.34, .5], [.42, .55], [HIT, -.5, 2.2], [.64, -.45], [.86, -.1], [1, 0]],                    // 빈 손일 때 팔 균형
    grip: [[0, 0], [.28, 0], [.36, 1], [.70, 1], [.90, 0], [1, 0]],                                                           // 받치는 손이 자루를 잡은 정도 (0=놓음, 1=잡음)
    head: [[0, 0], [.38, .10], [STRIKE, .12], [HIT, -.14], [.64, -.10], [1, 0]],
    lx:  [[0, 0], [.12, 0], [.38, 14], [STRIKE, 16], [HIT, -84, 2], [.64, -82], [.86, -10], [1, 0]],                         // 앞발(화면 왼쪽) 디딤
    rx:  [[0, 0], [.38, 26], [STRIKE, 28], [HIT, 38], [.64, 38], [.86, 6], [1, 0]]                                          // 뒷발
  };
  const key = (k, u) => {
    let i = 0; while (i < k.length - 2 && u > k[i + 1][0]) i++;
    const a = k[i], b = k[i + 1], s = clamp((u - a[0]) / (b[0] - a[0]), 0, 1);
    return a[1] + (b[1] - a[1]) * (b[2] ? Math.pow(s, b[2]) : s * s * (3 - 2 * s));
  };

  function solveLeg(g, Hw, Tg) {
    const dx = Tg[0] - Hw[0], dy = Tg[1] - Hw[1], d = Math.hypot(dx, dy);
    const dd = clamp(d, Math.abs(g.L1 - g.L2) * 1.05 + 1, (g.L1 + g.L2) * 0.9995);
    const a = Math.acos(clamp((g.L1 * g.L1 + dd * dd - g.L2 * g.L2) / (2 * g.L1 * dd), -1, 1)), base = Math.atan2(dy, dx);
    const k1 = [Hw[0] + g.L1 * Math.cos(base + a), Hw[1] + g.L1 * Math.sin(base + a)], k2 = [Hw[0] + g.L1 * Math.cos(base - a), Hw[1] + g.L1 * Math.sin(base - a)];
    const K = k1[0] < k2[0] ? k1 : k2, vx = Tg[0] - K[0], vy = Tg[1] - K[1], vl = Math.hypot(vx, vy) || 1;
    const A = [K[0] + vx / vl * g.L2, K[1] + vy / vl * g.L2];
    return { K, A, th1: Math.atan2(K[1] - Hw[1], K[0] - Hw[0]) - g.a1, th2: Math.atan2(A[1] - K[1], A[0] - K[0]) - g.a2 };
  }

  // 2본 팔 IK: 어깨 S 에서 손 Tg 까지. 팔꿈치는 어깨-손 선의 아래쪽으로 굽힘 (side=+1 가까운 팔, -1 먼 팔) — 한 방향만 쓰므로 궤적 내내 팔꿈치가 튀지 않음
  function solveArm(S, l1, l2, Tg, side) {
    const dx = Tg[0] - S[0], dy = Tg[1] - S[1], d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
    const dd = clamp(d, Math.abs(l1 - l2) + 1, (l1 + l2) * 0.999), a = (l1 * l1 - l2 * l2 + dd * dd) / (2 * dd), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    const K = [S[0] + ux * a + side * uy * h, S[1] + uy * a - side * ux * h], H = [S[0] + ux * dd, S[1] + uy * dd];
    return { K, H, th1: Math.atan2(K[1] - S[1], K[0] - S[0]), th2: Math.atan2(H[1] - K[1], H[0] - K[0]), miss: d - dd };
  }

  function pose(u, ks = 1) {
    const imp = u > HIT ? Math.exp(-(u - HIT) * 9) : 0;
    // 몸의 시간: 타격 직후 HOLD 동안 멈췄다가(히트스톱) 남은 구간에 복귀 동작을 몰아 넣어 주기 끝에서 정확히 원위치로 돌아옴
    const ub = u <= HIT ? u : u < HIT + HOLD ? HIT : HIT + (u - HIT - HOLD) * (1 - HIT) / (1 - HIT - HOLD);
    const P = { u, ks, imp };
    P.pel = rotTo(0, 0, 0, key(T.pdx, ub) * ks, key(T.pdy, ub) * ks);
    P.chest = mul(P.pel, rotAbout(key(T.lean, ub) * ks, RIG.waist[0], RIG.waist[1], 0, imp * 6 * Math.sin(u * 140)));
    P.shT = P.chest;
    P.headT = mul(P.chest, rotAbout(key(T.head, ub) * ks, RIG.neck[0], RIG.neck[1]));
    P.legs = {}; P.ground = {};
    for (const [k, tk] of [['L', 'lx'], ['R', 'rx']]) {
      const g = RIG[k], Hw = ap(P.pel, g.H[0], g.H[1]), s = solveLeg(g, Hw, [g.A[0] + key(T[tk], ub) * ks, g.A[1]]);
      P.legs[k] = { T1: rotTo(s.th1, g.H[0], g.H[1], Hw[0], Hw[1]), T2: rotTo(s.th2, g.K[0], g.K[1], s.K[0], s.K[1]), T3: rotTo(0, g.A[0], g.A[1], s.A[0], s.A[1]) };
      P.ground[k] = { x: s.A[0] + (g.gnd[0] - g.A[0]), y: g.gnd[1] };
    }
    // 검을 든 팔(먼 쪽): 어깨·팔꿈치 각도로 직접 움직임
    // 윈드업(~0.38)은 FK, 치켜든 자세에서 같은 자세로 이어받아 이후는 손 위치 지정 IK (두 팔이 같은 자루를 잡아야 하므로)
    const wi = sstep(.38, STRIKE, ub);
    const hT = [RIG.hand[0] + (key(T.hx, ub) - RIG.hand[0]) * Math.min(ks, 1), RIG.hand[1] + (key(T.hy, ub) - RIG.hand[1]) * Math.min(ks, 1)], ikF = solveArm(RIG.shF, F1, F2, hT, -1);
    const thU = lerpAng(U0 + (key(T.U, ub) * D - U0) * ks, ikF.th1, wi), thF = lerpAng(V0 + ((key(T.U, ub) + key(T.E, ub)) * D - V0) * ks, ikF.th2, wi);
    P.upF = rotAbout(thU - U0, RIG.shF[0], RIG.shF[1]);
    const el = ap(P.upF, RIG.elF[0], RIG.elF[1]);
    P.foreF = rotTo(thF - V0, RIG.elF[0], RIG.elF[1], el[0], el[1]);
    const hf = ap(P.foreF, RIG.hand[0], RIG.hand[1]);
    const Sloc = rotTo((key(T.PHI, ub) * D - IDLE_TILT) * ks, RIG.hand[0], RIG.hand[1], hf[0], hf[1]);
    P.sword = mul(P.chest, Sloc);
    P.fist = P.sword;
    // 받치는 팔(가까운 쪽): 자루를 잡는 동안은 두 번째 손 위치로 IK, 놓는 동안은 균형 잡는 FK. 둘 사이를 각도로 섞음
    const g2 = ap(Sloc, RIG.hand[0] + G2OFF[0], RIG.hand[1] + G2OFF[1]), wg = key(T.grip, ub) * sstep(.55, .9, ks), ik = solveArm(RIG.shN, N1, N2, g2, 1);
    const aN = key(T.aN, ub) * ks;
    const th1 = lerpAng(UN0 + aN, ik.th1, wg), th2 = lerpAng(VN0 + aN + 0.08 + 0.2 * Math.abs(aN), ik.th2, wg);
    P.upN = rotAbout(th1 - UN0, RIG.shN[0], RIG.shN[1]);
    const elN = ap(P.upN, RIG.elN[0], RIG.elN[1]);
    P.foreN = rotTo(th2 - VN0, RIG.elN[0], RIG.elN[1], elN[0], elN[1]);
    P.grip = wg; P.gripMiss = ik.miss * wg; P.hand2 = ap(P.chest, g2[0], g2[1]);
    P.eyes = [ap(P.headT, 397, 217), ap(P.headT, 431, 217)];
    const b = root.DK_BLADE || [183, 600, 211, 1077];
    P.blade = [...ap(P.sword, b[0], b[1]), ...ap(P.sword, b[2], b[3])];
    return P;
  }

  /* ───────── 부위별 스킨 ───────── */
  const spine = (x, y, P) => { const w = 1 - sstep(430, 640, y), a = ap(P.pel, x, y), c = ap(P.chest, x, y); return [lerp(a[0], c[0], w), lerp(a[1], c[1], w)]; };
  const legSkin = k => (x, y, P) => {
    const g = RIG[k], L = P.legs[k], a = ap(L.T1, x, y), b = ap(L.T2, x, y), c = ap(L.T3, x, y), ws = sstep(g.kb[0], g.kb[1], y), wf = sstep(g.fb[0], g.fb[1], y);
    return [lerp(a[0], lerp(b[0], c[0], wf), ws), lerp(a[1], lerp(b[1], c[1], wf), ws)];
  };
  const armSkin = (up, fore) => (x, y, P) => { const a = ap(P[up], x, y), b = ap(P[fore], x, y), w = sstep(455, 525, y); return ap(P.chest, lerp(a[0], b[0], w), lerp(a[1], b[1], w)); };
  const SKIN = {
    cape: (x, y, P) => {                                     // 몸을 따라가되 아래·바깥일수록 뒤늦게 끌려오며 펄럭임
      const [bx, by] = spine(x, y, P), att = sstep(470, 900, y) * sstep(520, 640, x), ph = P.u * 2;
      const lag = Math.sin(clamp((P.u - STRIKE) / (HIT - STRIKE), 0, 1) * Math.PI) * 60 + P.imp * 44;      // 내리칠 때 뒤로 휘날림
      return [bx + att * P.ks * (10 + lag + 9 * Math.sin(TAU * ph - y * 0.019 - x * 0.006)), by + att * P.ks * (3 * Math.sin(TAU * ph - x * 0.025) - lag * 0.25 + P.imp * 18)];
    },
    under: spine, pelvis: spine, torso: spine, legL: legSkin('L'), legR: legSkin('R'),
    armN: armSkin('upN', 'foreN'), armF: armSkin('upF', 'foreF'),
    shoulders: (x, y, P) => ap(P.shT, x, y), head: (x, y, P) => ap(P.headT, x, y), sword: (x, y, P) => ap(P.sword, x, y), fist: (x, y, P) => ap(P.fist, x, y),
    fist2: (x, y, P) => ap(P.sword, x + G2OFF[0], y + G2OFF[1])      // 같은 주먹 그림을 자루 위쪽에 한 번 더 (받치는 손)
  };
  const ORDER = ['cape', 'under', 'legL', 'legR', 'pelvis', 'torso', 'armN', 'armF', 'shoulders', 'head', 'sword', 'fist', 'fist2'];

  /* ───────── 레이어 분리 ───────── */
  const layerCache = {};
  function extractLayers(scale) {
    if (layerCache[scale]) return layerCache[scale];
    const mk = () => document.createElement('canvas'), raw = {};
    root.deathKnightPaint(mk(), {
      width: W * scale, shadow: false,
      onStage(name, c, finish) {
        finish(); const cp = mk(); cp.width = c.width; cp.height = c.height; cp.getContext('2d').drawImage(c, 0, 0); raw[name] = cp;
        const cx = c.getContext('2d'); cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, c.width, c.height); cx.restore();
      }
    });
    const out = {};
    function crop(name, src, xa, xb) {
      const w = src.width, h = src.height, d = new Uint32Array(src.getContext('2d').getImageData(0, 0, w, h).data.buffer);
      let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
      for (let y = 0; y < h; y++) for (let x = xa; x < xb; x++) if ((d[y * w + x] >>> 24) > 6) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (x1 < 0) return;
      x0 = Math.max(xa, x0 - 2); y0 = Math.max(0, y0 - 2); x1 = Math.min(xb - 1, x1 + 2); y1 = Math.min(h - 1, y1 + 2);
      const cv = mk(); cv.width = x1 - x0 + 1; cv.height = y1 - y0 + 1; cv.getContext('2d').drawImage(src, x0, y0, cv.width, cv.height, 0, 0, cv.width, cv.height);
      out[name] = { cv, rect: [x0 / scale, y0 / scale, (x1 + 1) / scale, (y1 + 1) / scale] };
    }
    for (const n of Object.keys(raw)) {
      if (n === 'legs') { const mid = Math.round(450 * scale); crop('legL', raw.legs, 0, mid); crop('legR', raw.legs, mid, raw.legs.width); } else crop(n, raw[n], 0, raw[n].width);
    }
    return (layerCache[scale] = out);
  }

  /* ───────── WebGL ───────── */
  const VS_L = 'attribute vec2 a; attribute vec2 uv; uniform vec4 view; varying vec2 v; void main(){ v=uv; vec2 q=(a-view.xy)/view.zw; gl_Position=vec4(q.x*2.-1., 1.-q.y*2., 0., 1.); }';
  const FS_L = 'precision mediump float; varying vec2 v; uniform sampler2D tex; uniform float alpha; void main(){ gl_FragColor = texture2D(tex, v) * alpha; }';
  const VS_P = 'attribute vec2 a; varying vec2 uv; void main(){ uv=vec2(a.x*.5+.5,.5-a.y*.5); gl_Position=vec4(a,0.,1.); }';
  const FS_P = `
precision highp float;
varying vec2 uv; uniform sampler2D tex;
uniform float fx, tm, glow, ia, ge, gb; uniform vec4 view, bl, tr[24]; uniform float tw[24]; uniform vec2 eA, eB, ip;
const float TAU = 6.2831853;
float gauss(vec2 p, vec2 c, vec2 r){ vec2 q=(p-c)/r; return exp(-dot(q,q)); }
float hash(float n){ return fract(sin(n*91.7)*43758.5453); }
void add(inout vec4 c, vec3 col, float a){ a=clamp(a,0.,1.); c.rgb += col*a; c.a = max(c.a, a*.9); }
vec2 seg(vec2 p, vec2 a, vec2 b){ vec2 ba=b-a; float h=clamp(dot(p-a,ba)/dot(ba,ba),0.,1.); return vec2(length(p-a-ba*h),h); }
void main(){
  vec2 p = view.xy + uv*view.zw;
  vec4 c = texture2D(tex, vec2(uv.x, 1.-uv.y));
  if (fx > .5) {
    vec3 ice = vec3(.25,.75,1.);
    float pulse = (.75 + .1*sin(TAU*tm*3.) + .5*glow) * ge;   // ge: 눈빛 켜기(0/1)
    for (int i=0;i<2;i++){
      vec2 e = i==0 ? eA : eB; float sx = i==0 ? .55 : 1.;
      add(c, ice, gauss(p,e,vec2(9.*sx,4.))*pulse); add(c, vec3(.85,.97,1.), gauss(p,e,vec2(4.*sx,2.))*pulse); add(c, ice, gauss(p,e,vec2(27.*sx,15.))*.28*pulse);
    }
    // 검날을 타고 흐르는 냉기 (내리칠 때 강해짐)
    vec2 ba = bl.zw - bl.xy; float hb = clamp(dot(p-bl.xy, ba)/dot(ba,ba), 0., 1.);
    float db = length(p - bl.xy - ba*hb);
    add(c, ice, exp(-db*db/(22.*22.)) * c.a * pow(.5+.5*sin(hb*13. + TAU*tm*2.), 6.) * (.45 + .9*glow) * gb);   // gb: 검날 냉기 켜기(0/1)
    // 검 궤적 잔상
    float tl = 0.;
    for (int i=0;i<24;i++){ vec2 s = seg(p, tr[i].xy, tr[i].zw); tl = max(tl, exp(-s.x*s.x/(26.*26.)) * smoothstep(.12,1.,s.y) * tw[i]); }
    add(c, mix(ice, vec3(.95,.99,1.), tl*tl), tl*.95);
    // 충격: 바닥 충격파 · 섬광 · 파편
    if (ia > 0.) {
      float f = 1.-ia, r = 40.+520.*(1.-pow(f,2.2)), d = length((p-ip)*vec2(1.,3.4));
      add(c, ice, exp(-(d-r)*(d-r)/420.)*f*1.2);
      add(c, vec3(.9,.98,1.), gauss(p,ip,vec2(130.,70.))*pow(f,3.)*1.6);
      for (int i=0;i<28;i++){
        float fi=float(i), an=hash(fi)*3.14159, sp=160.+420.*hash(fi+4.), sg=hash(fi+8.)>.5?1.:-1.;
        vec2 s = ip + vec2(cos(an)*sp*ia*sg, -sin(an)*sp*ia + 760.*ia*ia);
        add(c, vec3(.7,.92,1.), gauss(p,s,vec2(4.5))*f*1.5);
      }
    }
  }
  gl_FragColor = c;
}`;

  function createDeathKnightAttack(canvas, opts = {}) {
    if (!root.deathKnightPaint) throw new Error('render-DeathKnight.js 를 먼저 불러오세요.');
    const gl = canvas.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true, alpha: true });
    if (!gl) throw new Error('WebGL을 사용할 수 없습니다.');
    const prog = (vs, fs) => {
      const p = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); gl.attachShader(p, sh); }
      gl.bindAttribLocation(p, 0, 'a'); gl.bindAttribLocation(p, 1, 'uv'); gl.linkProgram(p); return p;
    };
    const pL = prog(VS_L, FS_L), pP = prog(VS_P, FS_P), uL = n => gl.getUniformLocation(pL, n), uP = n => gl.getUniformLocation(pP, n);
    const locP = {}; for (const n of ['tex', 'fx', 'tm', 'glow', 'ia', 'view', 'bl', 'tr', 'tw', 'eA', 'eB', 'ip', 'ge', 'gb']) locP[n] = uP(n);
    const scale = opts.artScale || 2, CELL = 22, layers = extractLayers(scale), meshes = [];
    const mkTex = cv => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
      for (const [n, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, n, v);
      return t;
    };
    const mkMesh = (tex, rect, nx, ny) => {
      const [x0, y0, x1, y1] = rect, rest = [], uvs = [], idx = [];
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { rest.push(x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny); uvs.push(i / nx, j / ny); }
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
      const ibo = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
      return { tex, rest, uvs, n: idx.length, vbo: gl.createBuffer(), ibo, buf: new Float32Array(rest.length * 2) };
    };
    for (const name of ORDER) {
      const L = layers[name === 'fist2' ? 'fist' : name]; if (!L) continue;
      const m = mkMesh(mkTex(L.cv), L.rect, Math.max(1, Math.ceil((L.rect[2] - L.rect[0]) / CELL)), Math.max(1, Math.ceil((L.rect[3] - L.rect[1]) / CELL))); m.name = name; meshes.push(m);
    }
    const sc = document.createElement('canvas'); sc.width = 128; sc.height = 32;
    { const x = sc.getContext('2d'); x.translate(64, 16); x.scale(1, 0.25); const g = x.createRadialGradient(0, 0, 0, 0, 0, 64); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(-64, -64, 128, 128); }
    const shadowMesh = mkMesh(mkTex(sc), [0, 0, 1, 1], 1, 1);

    let fbo = null, fboTex = null, fw = 0, fh = 0;
    const ensureFbo = () => {
      if (fbo && fw === canvas.width && fh === canvas.height) return;
      fw = canvas.width; fh = canvas.height; if (!fbo) { fbo = gl.createFramebuffer(); fboTex = gl.createTexture(); }
      gl.bindTexture(gl.TEXTURE_2D, fboTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, fw, fh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [n, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, n, v);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fboTex, 0);
    };
    const tri = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, tri); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const drawMesh = (m, pos) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, m.vbo); const b = m.buf, n = m.rest.length / 2;
      for (let i = 0; i < n; i++) { b[i * 4] = pos[i * 2]; b[i * 4 + 1] = pos[i * 2 + 1]; b[i * 4 + 2] = m.uvs[i * 2]; b[i * 4 + 3] = m.uvs[i * 2 + 1]; }
      gl.bufferData(gl.ARRAY_BUFFER, b.subarray(0, n * 4), gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 16, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 16, 8);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ibo); gl.bindTexture(gl.TEXTURE_2D, m.tex); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0);
    };
    const gate = u => sstep(STRIKE - 0.02, STRIKE + 0.03, u) * (1 - sstep(HIT + 0.005, HIT + 0.05, u));   // 궤적 잔상이 보이는 구간
    const tr = new Float32Array(96), tw = new Float32Array(24);

    const api = {
      lost: () => gl.isContextLost(),
      period: opts.period || 2.2,
      effects: opts.effects !== false,
      eyes: opts.eyes !== false,           // 눈빛 (false 면 끔)
      bladeFx: opts.bladeFx !== false,     // 검날을 타고 흐르는 냉기 (false 면 끔) — 검 궤적 잔상·충격파는 effects 로 따로 켜고 끔
      strength: opts.strength ?? 1,
      view: opts.view || [-330, -440, 1260, 1640],
      get hitTime() { return HIT * api.period; },
      draw(sec) {
        const u = (((sec / api.period) % 1) + 1) % 1, P = pose(u, api.strength), v = api.view.slice();
        const sh = u > HIT ? Math.exp(-(u - HIT) * 17) * 26 * api.strength : 0;            // 충격 순간 화면 흔들림
        v[0] += sh * Math.sin(u * 900); v[1] += sh * Math.cos(u * 700);
        ensureFbo(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, fw, fh);
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(pL); gl.uniform4f(uL('view'), v[0], v[1], v[2], v[3]); gl.uniform1i(uL('tex'), 0);
        for (const k of ['L', 'R']) { const g = P.ground[k], w = 92, h = 18; gl.uniform1f(uL('alpha'), 1); drawMesh(shadowMesh, [g.x - w, g.y - h, g.x + w, g.y - h, g.x - w, g.y + h, g.x + w, g.y + h]); }
        for (const m of meshes) { const skin = SKIN[m.name], n = m.rest.length / 2, pos = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const q = skin(m.rest[i * 2], m.rest[i * 2 + 1], P); pos[i * 2] = q[0]; pos[i * 2 + 1] = q[1]; } drawMesh(m, pos); }
        // 후처리
        for (let i = 0; i < 24; i++) {
          const ui = u - i * 0.0042, Pi = ui >= 0 ? pose(ui, api.strength) : P;
          tr.set(Pi.blade, i * 4); tw[i] = ui >= 0 ? gate(ui) * Math.pow(1 - i / 24, 1.5) : 0;
        }
        const hp = pose(HIT, api.strength).blade;
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.disable(gl.BLEND);
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(pP);
        gl.bindBuffer(gl.ARRAY_BUFFER, tri); gl.enableVertexAttribArray(0); gl.disableVertexAttribArray(1); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.bindTexture(gl.TEXTURE_2D, fboTex); gl.uniform1i(locP.tex, 0);
        gl.uniform1f(locP.fx, api.effects ? 1 : 0); gl.uniform1f(locP.ge, api.eyes ? 1 : 0); gl.uniform1f(locP.gb, api.bladeFx ? 1 : 0); gl.uniform1f(locP.tm, sec); gl.uniform1f(locP.glow, sstep(.3, STRIKE, u) * (1 - sstep(HIT, HIT + .2, u)));
        gl.uniform1f(locP.ia, u > HIT ? clamp((u - HIT) / 0.3, 0, 1) : 0); gl.uniform2f(locP.ip, hp[2], hp[3]);
        gl.uniform4f(locP.view, v[0], v[1], v[2], v[3]); gl.uniform4f(locP.bl, ...P.blade);
        gl.uniform4fv(locP.tr, tr); gl.uniform1fv(locP.tw, tw);
        gl.uniform2f(locP.eA, ...P.eyes[0]); gl.uniform2f(locP.eB, ...P.eyes[1]);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      start() { api.stop(); const tick = ms => { api.draw(ms / 1000); api.id = requestAnimationFrame(tick); }; api.id = requestAnimationFrame(tick); },
      stop() { cancelAnimationFrame(api.id); }
    };
    return api;
  }
  root.createDeathKnightAttack = createDeathKnightAttack;
  root.deathKnightAttackPose = pose;
})(typeof window !== 'undefined' ? window : globalThis);
