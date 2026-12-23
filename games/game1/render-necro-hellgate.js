/* ==============================================================
   render-necro-hellgate.js — 네크로맨서 「헬 게이트」 그리기: 맵 위의 거대한 별(오망성) 모양 마법진 — 고정(돌지 않음) · 테두리 10개 변이 시계 방향으로 켜짐 + 화면 효과
   · 마법진 장식: 바깥 끊어진 고리 · 눈금 · 룬 고리 3겹(글자 10종) · 꼭짓점 보석 · 안쪽 별/점 고리 — 전부 고정(돌지 않음), 시계 방향으로 켜짐
   (상태는 necro.js 의 hellGate · 수치는 config-necro.js NECROMANCER.hellgate · render-necro-fx.js 앞에 로드)
   · drawHellGateFloor  : 바닥 마법진 (캐릭터 뒤) — main.js 가 drawNecroSkillFloor 앞에서 부름
   · drawHellGateScreen : 화면 전체 붉은 어둠 · 이동 순간 하얀 번쩍임 — main.js 가 drawBossHud 다음에 부름
   ============================================================== */
"use strict";

let hgc = null;   // 지금 그리는 대상 — 평소엔 게임 화면(ctx), 바닥 마법진을 갱신하는 순간만 캐시 캔버스
const hgClamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/* 룬 글자 10종 — 획마다 [x,y] 점 목록 (글자의 위쪽 -y 가 바깥을 향함) */
const HG_GLYPHS = [
  [[[0,-1.3],[0,1.3]], [[-1,0],[1,0]]],                                 // 십자
  [[[-1,1],[0,-1.3],[1,1],[-1,1]]],                                     // 삼각
  [[[-1,-1],[1,1]], [[1,-1],[-1,1]]],                                   // X
  [[[-1,-1.2],[-1,1.2]], [[1,-1.2],[1,1.2]], [[-1,0],[1,0]]],           // 사다리
  [[[0,1.2],[0,-1.2]], [[-1,-.2],[0,-1.2],[1,-.2]]],                    // 화살
  [[[-1,-1.2],[1,-.4],[-1,.4],[1,1.2]]],                                // 번개
  [[[0,-1.3],[1,0],[0,1.3],[-1,0],[0,-1.3]]],                           // 마름모
  [[[-1,-1.2],[-.5,0],[.5,0],[1,-1.2]], [[0,0],[0,1.3]]],               // 뿔
  [[[-1,-1.2],[-1,.2],[1,.2],[1,-1.2]], [[0,-1.3],[0,1.3]]],            // 삼지창
  [[[-.8,-1.3],[-.8,1.3]], [[-.8,-.8],[.8,0],[-.8,.8]]],                // 갈고리
];
function hgGlyph(t, x, y, rot, s){   // 현재 경로에 글자 하나를 이어 붙임 (x,y = 중심, rot = 회전, s = 크기)
  const ca = Math.cos(rot), sa = Math.sin(rot), G = HG_GLYPHS[t % HG_GLYPHS.length];
  for (const st of G) for (let i = 0; i < st.length; i++) {
    const lx = st[i][0] * s, ly = st[i][1] * s;
    hgc[i ? 'lineTo' : 'moveTo'](x + lx * ca - ly * sa, y + lx * sa + ly * ca);
  }
}
/* 룬 고리: 반지름 r 에 n 개. 12시부터 시계 방향으로 진행(prog)만큼 켜짐 (꺼진 것 = 어두운 붉은색, 켜진 것 = 밝은 금빛 + 번짐) */
function hgRuneRing(r, n, s, prog, oq, apE, hot, seed){
  const lit = [], dim = [];
  for (let i = 0; i < n; i++) ((i + .5) / n <= prog || oq > 0 ? lit : dim).push(i);
  const build = list => { hgc.beginPath(); for (const i of list) { const a = i / n * 6.2832 - Math.PI / 2; hgGlyph((i * 7 + (i >> 2) * 3 + seed) % 10, Math.cos(a) * r, Math.sin(a) * r, a + Math.PI / 2, s); } };
  build(dim); hgc.strokeStyle = 'rgba(170,50,80,' + .34 * apE + ')'; hgc.lineWidth = 1.6; hgc.stroke();
  if (!lit.length) return;
  build(lit);
  if (!lowSpec) { hgc.strokeStyle = 'rgba(255,90,60,' + .3 * apE + ')'; hgc.lineWidth = 6; hgc.stroke(); }
  hgc.strokeStyle = 'rgba(255,' + Math.round(205 + 50 * hot) + ',' + Math.round(150 + 90 * hot) + ',' + .95 * apE + ')'; hgc.lineWidth = 2.2; hgc.stroke();
}
/* 눈금 고리: len 이 양수면 바깥쪽, 음수면 안쪽으로 뻗음. every 번째마다 2배 길이 */
function hgTickRing(r, n, len, every, prog, oq, apE){
  const build = on => {
    hgc.beginPath();
    for (let i = 0; i < n; i++) {
      if (((i + .5) / n <= prog || oq > 0) !== on) continue;
      const a = i / n * 6.2832 - Math.PI / 2, c = Math.cos(a), sn = Math.sin(a), l = i % every ? len : len * 2;
      hgc.moveTo(c * r, sn * r); hgc.lineTo(c * (r + l), sn * (r + l));
    }
  };
  build(false); hgc.strokeStyle = 'rgba(170,50,80,' + .4 * apE + ')'; hgc.lineWidth = 1.2; hgc.stroke();
  build(true);  hgc.strokeStyle = 'rgba(255,170,140,' + .8 * apE + ')'; hgc.lineWidth = 1.4; hgc.stroke();
}
/* 12시부터 시계 방향으로 prog 만큼만 밝게 칠한 호 (고리가 차오르는 느낌) */
function hgSweep(r, prog, w, col){
  if (prog <= 0) return;
  hgc.strokeStyle = col; hgc.lineWidth = w; hgc.beginPath(); hgc.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + prog * 6.2832); hgc.stroke();
}

/* ───── 성능: 큰 그라데이션은 작은 그림으로 한 번(또는 작게) 만들어 늘려 그린다 ─────
   예전에는 반지름 R×1.45(수천 px) 짜리 방사형 그라데이션 · 문의 빛무리 · 전체 화면 붉은 테두리를 매 프레임 원래 크기로 채워서
   마법진이 켜지는 동안 프레임이 크게 떨어졌다. 부드러운 그라데이션은 작은 캔버스에 그려 늘려도 차이가 없다. */
let hgSootImg = null;   // 바닥 그을음 (색 고정 — 나타나는 정도 apE 는 globalAlpha 로)
function hgSoot(){
  if (hgSootImg) return hgSootImg;
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), h = S / 2, gr = g.createRadialGradient(h, h, h * .1 / 1.45, h, h, h);   // 반지름 h = R×1.45 (안쪽 R×.1)
  gr.addColorStop(0, 'rgba(40,0,12,.55)'); gr.addColorStop(.72, 'rgba(70,0,24,.42)'); gr.addColorStop(1, 'rgba(70,0,24,0)');
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  return hgSootImg = c;
}
const hgTmp = document.createElement('canvas'); hgTmp.width = hgTmp.height = 96;   // 문의 빛무리: 색이 매 프레임 바뀌므로 작은 캔버스에 매번 그린 뒤 늘림
const hgVig = { c: document.createElement('canvas'), key: '' };   // 전체 화면 붉은 테두리 — 화면 해상도 그대로 한 번만 만들어 두고 1:1 로 찍음 (늘려 그리면 오히려 느림)
function hgVignette(){
  const dp = typeof dpr === 'number' ? dpr : 1, W = Math.max(2, Math.round(vw * dp)), H = Math.max(2, Math.round(vh * dp)), key = W + 'x' + H;
  if (hgVig.key !== key) {   // 창 크기가 바뀔 때만 다시 만듦
    hgVig.key = key; hgVig.c.width = W; hgVig.c.height = H;
    const g = hgVig.c.getContext('2d'), gr = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .3, W / 2, H / 2, Math.max(W, H) * .75);
    gr.addColorStop(0, 'rgba(90,0,20,0)'); gr.addColorStop(1, 'rgba(90,0,20,1)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }
  return hgVig.c;
}

const hgFloor = { c: null, t: -1e9, st: '' };   // 바닥 마법진 캐시
function drawHellGateFloor(cx, cy){
  hgc = ctx;
  const g = hellGate, G = NECROMANCER.hellgate;
  if (!g.st || g.st === 'move' || g.st === 'kneel' || mapNow() !== necromancer.map) return;
  const R = G.radius, tilt = G.tilt, N = 10;   // N: 별 테두리의 변 10개 (꼭짓점 5 + 안쪽 꼭짓점 5) — config-necro.js hellgate.segments 도 10
  const sx = g.x - cx, sy = g.y - cy, X = R * 1.45;
  if (sx + X < 0 || sx - X > vw || sy + X * tilt + 700 < 0 || sy - X * tilt > vh) return;
  const T = performance.now() / 1000;
  const total = G.appear + G.segments * G.segSec;
  const ap = hgClamp(g.t / G.appear), apE = 1 - (1 - ap) * (1 - ap);   // 나타나는 정도
  const prog = hgClamp((g.t - G.appear) / (G.segments * G.segSec));      // 0 → 1 (전체 진행)
  const oq = g.st === 'open' ? hgClamp((g.t - total) / G.hold) : 0;     // 문이 열리는 정도
  const edgeT = e => hgClamp((g.t - (G.appear + e * G.segSec)) / G.segSec);   // e 번째 변이 켜진 길이(0~1)
  const flick = e => .88 + .12 * Math.sin(T * 9 + e * 1.7);

  // 별 꼭짓점 (고정 — 돌지 않음): 12시 방향 꼭짓점에서 시계 방향. P[2k] = 바깥 꼭짓점, P[2k+1] = 안쪽 꼭짓점
  const rIn = R * .382, P = [];
  for (let k = 0; k < 5; k++) {
    const a = -Math.PI / 2 + k * 1.25664;
    P.push({ x: Math.cos(a) * R, y: Math.sin(a) * R });
    P.push({ x: Math.cos(a + .62832) * rIn, y: Math.sin(a + .62832) * rIn });
  }
  const outline = () => { hgc.beginPath(); for (let i = 0; i < N; i++) hgc[i ? 'lineTo' : 'moveTo'](P[i].x, P[i].y); hgc.closePath(); };

  const hot = oq, sh = .86 + .14 * Math.sin(T * 2.2);   // hot: 문이 열릴수록 뜨거운 색 · sh: 숨 쉬듯 일렁이는 밝기 (방향은 그대로 고정)
  const A12 = -Math.PI / 2, TAU = 6.2832;
  const ring = (r, w, col) => { hgc.strokeStyle = col; hgc.lineWidth = w; hgc.beginPath(); hgc.arc(0, 0, r, 0, TAU); hgc.stroke(); };

  /* 납작하게 눕힌 좌표계(원점 = 마법진 중심)에 바닥 마법진을 그리는 부분 — 아래에서 '캐시 캔버스' 또는 '화면' 에 그림 */
  const paintFloor = () => {
  hgc.lineCap = 'round'; hgc.lineJoin = 'round';

  // 바닥 그을음 + 붉은 빛무리 + 마법진 안쪽 어두운 바닥
  hgc.globalAlpha = apE; hgc.drawImage(hgSoot(), -R * 1.45, -R * 1.45, R * 2.9, R * 2.9); hgc.globalAlpha = 1;   // 큰 그라데이션을 매번 채우지 않고 작은 그림을 늘려 그림
  hgc.fillStyle = 'rgba(28,0,12,' + .42 * apE + ')'; hgc.beginPath(); hgc.arc(0, 0, R * 1.24, 0, TAU); hgc.fill();

  // 바깥 틀: 가는 고리들 + 굵은 고리 + 끊어진 큰 고리(10토막) + 눈금
  ring(R * 1.35, 1.2, 'rgba(255,120,110,' + .28 * apE + ')');
  ring(R * 1.24, 1.6, 'rgba(255,150,120,' + .42 * apE + ')');
  ring(R * 1.20, 1.2, 'rgba(255,110,100,' + .34 * apE + ')');
  ring(R * 1.10, 1.2, 'rgba(255,110,100,' + .34 * apE + ')');
  ring(R * 1.06, 5, 'rgba(255,70,80,' + (.5 + .4 * prog) * apE + ')');
  hgSweep(R * 1.06, prog, 3, 'rgba(255,210,180,' + .8 * sh * apE + ')');
  const segArc = on => {   // 별의 꼭짓점 10방향에서 끊기는 바깥 고리 10토막
    hgc.beginPath();
    for (let i = 0; i < 10; i++) {
      if (((i + 1) / 10 <= prog || oq > 0) !== on) continue;
      const a0 = A12 + i * .62832 + .05;
      hgc.moveTo(Math.cos(a0) * R * 1.32, Math.sin(a0) * R * 1.32); hgc.arc(0, 0, R * 1.32, a0, A12 + (i + 1) * .62832 - .05);
    }
  };
  segArc(false); hgc.strokeStyle = 'rgba(170,40,70,' + .55 * apE + ')'; hgc.lineWidth = 4; hgc.stroke();
  segArc(true);
  if (!lowSpec) { hgc.strokeStyle = 'rgba(255,90,60,' + .3 * apE + ')'; hgc.lineWidth = 11; hgc.stroke(); }
  hgc.strokeStyle = 'rgba(255,' + Math.round(190 + 60 * hot) + ',' + Math.round(150 + 90 * hot) + ',' + .9 * sh * apE + ')'; hgc.lineWidth = 4; hgc.stroke();
  hgTickRing(R * 1.35, lowSpec ? 90 : 180, -R * .014, 10, prog, oq, apE);

  // 룬 고리 (고정): 바깥 가는 글자 80개 · 안쪽 큰 글자 60개 — 12시부터 시계 방향으로 켜짐
  hgRuneRing(R * 1.28, lowSpec ? 40 : 80, R * .0095, prog, oq, apE, hot, 3);
  hgRuneRing(R * 1.15, 60, R * .016, prog, oq, apE, hot, 0);

  // 가시(스포크): 안쪽 꼭짓점에서 바깥 고리까지 뻗는 선 + 마름모 구슬 2개
  for (let k = 0; k < 5; k++) {
    const a = A12 + k * 1.25664 + .62832, c = Math.cos(a), sn = Math.sin(a), on = edgeT(2 * k + 1) > 0 || oq > 0;
    hgc.strokeStyle = on ? 'rgba(255,170,140,' + .75 * sh * apE + ')' : 'rgba(170,50,80,' + .34 * apE + ')'; hgc.lineWidth = on ? 2 : 1.4;
    hgc.beginPath(); hgc.moveTo(c * rIn, sn * rIn); hgc.lineTo(c * R * 1.06, sn * R * 1.06);
    for (const q of [.62, .86]) {
      const x = c * R * q, y = sn * R * q, d = R * .018;
      hgc.moveTo(x + c * d, y + sn * d); hgc.lineTo(x - sn * d * .6, y + c * d * .6); hgc.lineTo(x - c * d, y - sn * d); hgc.lineTo(x + sn * d * .6, y - c * d * .6); hgc.closePath();
    }
    hgc.stroke();
  }

  // ── 별 ──
  outline(); hgc.fillStyle = 'rgba(60,8,26,' + .5 * apE + ')'; hgc.fill();              // 꺼져 있는 별 바탕
  hgc.strokeStyle = 'rgba(170,40,70,' + .6 * apE + ')'; hgc.lineWidth = 3; hgc.stroke(); // 꺼져 있는 테두리
  hgc.save(); hgc.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 5; k++) {   // 꼭짓점 삼각형은 그 꼭짓점의 두 번째 변이 켜지면서 채워짐
    const f = edgeT(2 * k) * flick(2 * k), a = P[(2 * k + 9) % 10], b = P[2 * k], c = P[2 * k + 1];
    if (f <= .01) continue;
    hgc.fillStyle = 'rgba(255,' + Math.round(70 + 100 * f) + ',60,' + .4 * f + ')';
    hgc.beginPath(); hgc.moveTo(a.x, a.y); hgc.lineTo(b.x, b.y); hgc.lineTo(c.x, c.y); hgc.closePath(); hgc.fill();
  }
  // 안쪽 오각형 + 별 속 교차선: 진행할수록 밝아짐
  hgc.strokeStyle = 'rgba(255,120,110,' + (.15 + .6 * prog) * apE + ')'; hgc.lineWidth = 2;
  hgc.beginPath(); for (let k = 0; k < 5; k++) hgc[k ? 'lineTo' : 'moveTo'](P[2 * k + 1].x, P[2 * k + 1].y); hgc.closePath(); hgc.stroke();
  for (let k = 0; k < 5; k++) { hgc.beginPath(); hgc.moveTo(P[2 * k].x, P[2 * k].y); hgc.lineTo(P[(2 * k + 4) % 10].x, P[(2 * k + 4) % 10].y); hgc.stroke(); }
  // 켜지는 테두리: 변이 시작점에서 끝점까지 시계 방향으로 차오름
  for (let e = 0; e < N; e++) {
    const f = edgeT(e); if (f <= 0) continue;
    const A = P[e], B = P[(e + 1) % N], x = A.x + (B.x - A.x) * f, y = A.y + (B.y - A.y) * f, fl = flick(e);
    hgc.strokeStyle = 'rgba(255,90,70,' + .55 * fl + ')'; hgc.lineWidth = 14; hgc.beginPath(); hgc.moveTo(A.x, A.y); hgc.lineTo(x, y); hgc.stroke();
    hgc.strokeStyle = 'rgba(255,235,205,' + .95 * fl + ')'; hgc.lineWidth = 5; hgc.beginPath(); hgc.moveTo(A.x, A.y); hgc.lineTo(x, y); hgc.stroke();
    if (f < 1 && g.st === 'cast') {   // 차오르는 선두의 빛
      const hg = hgc.createRadialGradient(x, y, 0, x, y, 46); hg.addColorStop(0, 'rgba(255,240,210,.95)'); hg.addColorStop(1, 'rgba(255,90,60,0)');
      hgc.fillStyle = hg; hgc.beginPath(); hgc.arc(x, y, 46, 0, 6.3); hgc.fill();
    }
  }
  hgc.restore();

  // 꼭짓점 보석: 바깥 꼭짓점마다 이중 원 + 룬, 안쪽 꼭짓점마다 작은 마디 (그 꼭짓점의 변이 켜지기 시작하면 켜짐)
  for (let k = 0; k < 5; k++) {
    const p = P[2 * k], f = edgeT(2 * k), on = f > 0 || oq > 0, r1 = R * .062;
    if (on) {
      hgc.save(); hgc.globalCompositeOperation = 'lighter';
      const bg = hgc.createRadialGradient(p.x, p.y, r1 * .3, p.x, p.y, r1 * 2); bg.addColorStop(0, 'rgba(255,110,70,' + .45 * Math.max(f, oq) + ')'); bg.addColorStop(1, 'rgba(255,110,70,0)');
      hgc.fillStyle = bg; hgc.beginPath(); hgc.arc(p.x, p.y, r1 * 2, 0, TAU); hgc.fill(); hgc.restore();
    }
    hgc.fillStyle = 'rgba(26,0,12,' + .9 * apE + ')'; hgc.beginPath(); hgc.arc(p.x, p.y, r1, 0, TAU); hgc.fill();
    hgc.strokeStyle = on ? 'rgba(255,215,170,' + .95 * sh * apE + ')' : 'rgba(170,50,80,' + .55 * apE + ')';
    hgc.lineWidth = 3; hgc.beginPath(); hgc.arc(p.x, p.y, r1, 0, TAU); hgc.stroke();
    hgc.lineWidth = 1.4; hgc.beginPath(); hgc.arc(p.x, p.y, R * .046, 0, TAU); hgc.stroke();
    hgc.lineWidth = 2; hgc.beginPath(); hgGlyph(k * 3 + 1, p.x, p.y, 0, R * .018); hgc.stroke();
    const q = P[2 * k + 1], qon = edgeT(2 * k + 1) > 0 || oq > 0;
    hgc.fillStyle = 'rgba(26,0,12,' + .9 * apE + ')'; hgc.beginPath(); hgc.arc(q.x, q.y, R * .03, 0, TAU); hgc.fill();
    hgc.strokeStyle = qon ? 'rgba(255,200,160,' + .95 * apE + ')' : 'rgba(170,50,80,' + .55 * apE + ')'; hgc.lineWidth = 2; hgc.beginPath(); hgc.arc(q.x, q.y, R * .03, 0, TAU); hgc.stroke();
    if (qon) { hgc.fillStyle = 'rgba(255,230,200,' + .95 * sh * apE + ')'; hgc.beginPath(); hgc.arc(q.x, q.y, R * .011, 0, TAU); hgc.fill(); }
  }

  // 안쪽 장식: 안쪽 오각형에 접한 고리 + 룬 고리 + 점 고리 + 뒤집힌 작은 별
  const rc = R * .382;
  ring(rc, 2, 'rgba(170,40,70,' + .55 * apE + ')'); ring(R * .31, 1.2, 'rgba(255,110,100,' + .3 * apE + ')'); ring(R * .27, 1.2, 'rgba(255,110,100,' + .3 * apE + ')');
  hgSweep(rc, prog, 2.4, 'rgba(255,200,170,' + .75 * sh * apE + ')');
  hgRuneRing(R * .345, 30, R * .011, prog, oq, apE, hot, 5);
  for (const on of [false, true]) {   // 점 고리
    hgc.beginPath();
    for (let i = 0; i < 60; i++) {
      if (((i + .5) / 60 <= prog || oq > 0) !== on) continue;
      const a = i / 60 * TAU + A12, x = Math.cos(a) * R * .29, y = Math.sin(a) * R * .29;
      hgc.moveTo(x + 2.2, y); hgc.arc(x, y, 2.2, 0, TAU);
    }
    hgc.fillStyle = on ? 'rgba(255,200,160,' + .9 * apE + ')' : 'rgba(170,50,80,' + .45 * apE + ')'; hgc.fill();
  }
  hgc.strokeStyle = 'rgba(255,120,110,' + (.2 + .6 * prog) * sh * apE + ')'; hgc.lineWidth = 1.8; hgc.beginPath();   // 아래를 향한 작은 별 (거꾸로 선 오망성)
  for (let k = 0; k < 5; k++) { const a = Math.PI / 2 + ((k * 2) % 5) * 1.25664; hgc[k ? 'lineTo' : 'moveTo'](Math.cos(a) * R * .26, Math.sin(a) * R * .26); }
  hgc.closePath(); hgc.stroke();

  // 차오르는 선두의 빛 (바깥 굵은 고리 위를 시계 방향으로 도는 불빛)
  if (g.st === 'cast' && prog > 0 && prog < 1) {
    const a = A12 + prog * TAU, hx = Math.cos(a) * R * 1.06, hy = Math.sin(a) * R * 1.06, hg2 = hgc.createRadialGradient(hx, hy, 0, hx, hy, 70);
    hg2.addColorStop(0, 'rgba(255,240,210,.9)'); hg2.addColorStop(1, 'rgba(255,90,60,0)');
    hgc.fillStyle = hg2; hgc.beginPath(); hgc.arc(hx, hy, 70, 0, TAU); hgc.fill();
  }

  // 중심: 지옥의 문 (돌지 않고 숨 쉬듯 커졌다 작아짐). 진행할수록, 열릴수록 커짐
  const coreR = R * (.07 + .1 * prog + .22 * oq) * (1 + .05 * Math.sin(T * 3));
  { const tg = hgTmp.getContext('2d'), h = hgTmp.width / 2, gr = tg.createRadialGradient(h, h, 0, h, h, h);   // 작은 캔버스에 그린 뒤 coreR×1.6 크기로 늘림 (문이 열리면 반지름이 수백 px)
    gr.addColorStop(0, 'rgba(' + (oq > 0 ? '255,240,225' : '12,0,6') + ',' + (.55 + .45 * oq) * apE + ')');
    gr.addColorStop(.6, 'rgba(160,10,40,' + (.45 + .3 * prog) * apE + ')'); gr.addColorStop(1, 'rgba(160,10,40,0)');
    tg.clearRect(0, 0, h * 2, h * 2); tg.fillStyle = gr; tg.fillRect(0, 0, h * 2, h * 2);
    hgc.drawImage(hgTmp, -coreR * 1.6, -coreR * 1.6, coreR * 3.2, coreR * 3.2); }
  hgc.strokeStyle = 'rgba(255,130,110,' + (.35 + .5 * prog) * apE + ')'; hgc.lineWidth = 2.2;
  for (let j = 0; j < 3; j++) { hgc.beginPath(); hgc.arc(0, 0, coreR * (.8 + .45 * j), 0, 6.3); hgc.stroke(); }
  };   // ← paintFloor 끝 (납작하게 눕힌 좌표계)

  /* 성능: 바닥 마법진은 고리 · 룬 · 별 · 그라데이션이 수백 개라 매 프레임 다시 그리면 렉이 심했다.
     → 보이는 크기에 맞춘 캐시 캔버스에 초당 hz 번만 그려 두고, 매 프레임은 그 그림 한 장만 찍는다 (켜지는 변 · 숨 쉬는 밝기는 hz 만큼 갱신). config-necro.js hellgate.floorCache */
  const FC = G.floorCache || { on: false };
  if (FC.on) {
    const hz = lowSpec ? (FC.lowHz || 12) : (FC.hz || 20), X2 = X + 24;
    const k = Math.min(2048 / (2 * X2), Math.max(.35, Math.ceil((typeof zoom === 'number' ? zoom : 1) * (typeof dpr === 'number' ? dpr : 1) * 4) / 4));   // 화면 해상도에 맞춘 배율(최대 2048px)
    const W = Math.ceil(2 * X2 * k), H = Math.ceil(2 * X2 * tilt * k), now = performance.now(), cc = hgFloor;
    if (!cc.c) cc.c = document.createElement('canvas');
    if (cc.c.width !== W || cc.c.height !== H) { cc.c.width = W; cc.c.height = H; cc.t = -1e9; }
    if (now - cc.t >= 1000 / hz || cc.st !== g.st) {
      cc.t = now; cc.st = g.st;
      const screen = hgc; hgc = cc.c.getContext('2d');
      try { hgc.setTransform(1, 0, 0, 1, 0, 0); hgc.clearRect(0, 0, W, H); hgc.translate(W / 2, H / 2); hgc.scale(k, k * tilt); paintFloor(); }
      finally { hgc = screen; }
    }
    hgc.drawImage(cc.c, sx - X2, sy - X2 * tilt, 2 * X2, 2 * X2 * tilt);
  } else {   // 캐시 끄기: 예전처럼 매 프레임 직접 그림
    hgc.save(); hgc.translate(sx, sy); hgc.scale(1, tilt); paintFloor(); hgc.restore();
  }

  // ── 세워서 그리는 것: 변이 시작되는 꼭짓점에서 솟는 빛줄기 · 불씨 · 중앙 기둥 · 글자 ──
  hgc.save(); hgc.globalCompositeOperation = 'lighter';
  for (let e = 0; e < N; e++) {
    const f = edgeT(e); if (f <= 0) continue;
    const bx = sx + P[e].x, by = sy + P[e].y * tilt, tip = e % 2 === 0;
    const h = (tip ? 70 + 150 * f : 30 + 60 * f) * flick(e) * (1 + .5 * oq), bg = hgc.createLinearGradient(0, by, 0, by - h);
    bg.addColorStop(0, 'rgba(255,110,80,' + .6 * Math.min(1, f * 2) + ')'); bg.addColorStop(1, 'rgba(255,110,80,0)');
    hgc.fillStyle = bg; hgc.fillRect(bx - (tip ? 9 : 5), by - h, tip ? 18 : 10, h);
  }
  const em = lowSpec ? 10 : 26;   // 떠오르는 불씨
  for (let i = 0; i < em; i++) {
    const u = (T * .32 + i * .137) % 1, a = i * 2.4, rad = R * .95 * Math.sqrt((i * .618) % 1);
    const x = sx + Math.cos(a) * rad, y = sy + Math.sin(a) * rad * tilt - u * 170, al = (1 - u) * .8 * apE * (.25 + prog);
    hgc.fillStyle = 'rgba(255,' + (120 + (i * 17) % 90) + ',70,' + al + ')'; hgc.beginPath(); hgc.arc(x, y, 2.2 + (i % 3), 0, 6.3); hgc.fill();
  }
  const pillar = Math.max(prog * prog * .35, oq);   // 중앙 빛기둥 (문이 열리며 하늘로 솟음)
  if (pillar > .02) {
    const h = 140 + 620 * pillar, w = 26 + 90 * oq, pg = hgc.createLinearGradient(0, sy, 0, sy - h);
    pg.addColorStop(0, 'rgba(255,' + Math.round(120 + 120 * oq) + ',' + Math.round(90 + 120 * oq) + ',' + (.5 + .4 * oq) * pillar * 1.4 + ')'); pg.addColorStop(1, 'rgba(255,90,80,0)');
    hgc.fillStyle = pg; hgc.fillRect(sx - w / 2, sy - h, w, h);
  }
  hgc.restore();

  // 글자: 이름 + 켜진 변 수
  const lit = Math.min(G.segments, g.lit);
  hgc.save(); hgc.font = '700 15px Hahmlet, serif'; hgc.textAlign = 'center'; hgc.lineJoin = 'round';
  const ty = sy + R * tilt * 1.38 + 30, txt = G.name + '  ' + lit + ' / ' + G.segments;
  hgc.lineWidth = 4; hgc.strokeStyle = 'rgba(20,0,10,.85)'; hgc.strokeText(txt, sx, ty);
  hgc.fillStyle = 'rgba(255,' + Math.round(170 - 90 * prog) + ',' + Math.round(150 - 90 * prog) + ',' + apE + ')'; hgc.fillText(txt, sx, ty);
  hgc.restore();
}

/* 화면 전체: 진행할수록 가장자리가 붉게 어두워짐 + 문이 열리는 순간 → 이동 직후 하얗게 번쩍였다 사라짐 */
function drawHellGateScreen(){
  hgc = ctx;
  const g = hellGate, G = NECROMANCER.hellgate;
  let white = 0;
  if (g.st && g.st !== 'move' && g.st !== 'kneel' && mapNow() === necromancer.map) {
    const N = G.segments, total = G.appear + N * G.segSec, prog = hgClamp((g.t - G.appear) / (N * G.segSec));
    const oq = g.st === 'open' ? hgClamp((g.t - total) / G.hold) : 0, ap = hgClamp(g.t / G.appear);
    hgc.globalAlpha = (.18 + .32 * prog) * ap; hgc.drawImage(hgVignette(), 0, 0, vw, vh); hgc.globalAlpha = 1;   // 작은 그림을 화면 크기로 늘림 (매 프레임 화면 전체 그라데이션 금지)
    white = Math.max(0, (oq - .55) / .45);
  }
  const since = (performance.now() - hellGateWhite) / 1400;   // 이동 직후 → 서서히 걷힘
  if (since >= 0 && since < 1) white = Math.max(white, 1 - since);
  if (white > .01) { hgc.fillStyle = 'rgba(255,238,232,' + Math.min(1, white) + ')'; hgc.fillRect(0, 0, vw, vh); }
}
