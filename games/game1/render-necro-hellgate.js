/* ==============================================================
   render-necro-hellgate.js — 네크로맨서 「헬 게이트」 그리기: 맵 위의 거대한 별(오망성) 모양 마법진 — 고정(돌지 않음) · 테두리 10개 변이 시계 방향으로 켜짐 + 화면 효과
   · 마법진 장식: 바깥 끊어진 고리 · 눈금 · 룬 고리 3겹(글자 10종) · 꼭짓점 보석 · 안쪽 별/점 고리 — 전부 고정(돌지 않음), 시계 방향으로 켜짐
   (상태는 necro.js 의 hellGate · 수치는 config-necro.js NECROMANCER.hellgate · render-necro-fx.js 앞에 로드)
   · drawHellGateFloor  : 바닥 마법진 (캐릭터 뒤) — main.js 가 drawNecroSkillFloor 앞에서 부름
   · drawHellGateScreen : 화면 전체 붉은 어둠 · 이동 순간 하얀 번쩍임 — main.js 가 drawBossHud 다음에 부름
   ============================================================== */
"use strict";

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
    ctx[i ? 'lineTo' : 'moveTo'](x + lx * ca - ly * sa, y + lx * sa + ly * ca);
  }
}
/* 룬 고리: 반지름 r 에 n 개. 12시부터 시계 방향으로 진행(prog)만큼 켜짐 (꺼진 것 = 어두운 붉은색, 켜진 것 = 밝은 금빛 + 번짐) */
function hgRuneRing(r, n, s, prog, oq, apE, hot, seed){
  const lit = [], dim = [];
  for (let i = 0; i < n; i++) ((i + .5) / n <= prog || oq > 0 ? lit : dim).push(i);
  const build = list => { ctx.beginPath(); for (const i of list) { const a = i / n * 6.2832 - Math.PI / 2; hgGlyph((i * 7 + (i >> 2) * 3 + seed) % 10, Math.cos(a) * r, Math.sin(a) * r, a + Math.PI / 2, s); } };
  build(dim); ctx.strokeStyle = 'rgba(170,50,80,' + .34 * apE + ')'; ctx.lineWidth = 1.6; ctx.stroke();
  if (!lit.length) return;
  build(lit);
  if (!lowSpec) { ctx.strokeStyle = 'rgba(255,90,60,' + .3 * apE + ')'; ctx.lineWidth = 6; ctx.stroke(); }
  ctx.strokeStyle = 'rgba(255,' + Math.round(205 + 50 * hot) + ',' + Math.round(150 + 90 * hot) + ',' + .95 * apE + ')'; ctx.lineWidth = 2.2; ctx.stroke();
}
/* 눈금 고리: len 이 양수면 바깥쪽, 음수면 안쪽으로 뻗음. every 번째마다 2배 길이 */
function hgTickRing(r, n, len, every, prog, oq, apE){
  const build = on => {
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      if (((i + .5) / n <= prog || oq > 0) !== on) continue;
      const a = i / n * 6.2832 - Math.PI / 2, c = Math.cos(a), sn = Math.sin(a), l = i % every ? len : len * 2;
      ctx.moveTo(c * r, sn * r); ctx.lineTo(c * (r + l), sn * (r + l));
    }
  };
  build(false); ctx.strokeStyle = 'rgba(170,50,80,' + .4 * apE + ')'; ctx.lineWidth = 1.2; ctx.stroke();
  build(true);  ctx.strokeStyle = 'rgba(255,170,140,' + .8 * apE + ')'; ctx.lineWidth = 1.4; ctx.stroke();
}
/* 12시부터 시계 방향으로 prog 만큼만 밝게 칠한 호 (고리가 차오르는 느낌) */
function hgSweep(r, prog, w, col){
  if (prog <= 0) return;
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + prog * 6.2832); ctx.stroke();
}

function drawHellGateFloor(cx, cy){
  const g = hellGate, G = NECROMANCER.hellgate;
  if (!g.st || g.st === 'move' || mapNow() !== necromancer.map) return;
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
  const outline = () => { ctx.beginPath(); for (let i = 0; i < N; i++) ctx[i ? 'lineTo' : 'moveTo'](P[i].x, P[i].y); ctx.closePath(); };

  ctx.save();
  ctx.translate(sx, sy); ctx.scale(1, tilt);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';

  const hot = oq, sh = .86 + .14 * Math.sin(T * 2.2);   // hot: 문이 열릴수록 뜨거운 색 · sh: 숨 쉬듯 일렁이는 밝기 (방향은 그대로 고정)
  const A12 = -Math.PI / 2, TAU = 6.2832;
  const ring = (r, w, col) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke(); };

  // 바닥 그을음 + 붉은 빛무리 + 마법진 안쪽 어두운 바닥
  let gr = ctx.createRadialGradient(0, 0, R * .1, 0, 0, R * 1.45);
  gr.addColorStop(0, 'rgba(40,0,12,' + .55 * apE + ')'); gr.addColorStop(.72, 'rgba(70,0,24,' + .42 * apE + ')'); gr.addColorStop(1, 'rgba(70,0,24,0)');
  ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, R * 1.45, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(28,0,12,' + .42 * apE + ')'; ctx.beginPath(); ctx.arc(0, 0, R * 1.24, 0, TAU); ctx.fill();

  // 바깥 틀: 가는 고리들 + 굵은 고리 + 끊어진 큰 고리(10토막) + 눈금
  ring(R * 1.35, 1.2, 'rgba(255,120,110,' + .28 * apE + ')');
  ring(R * 1.24, 1.6, 'rgba(255,150,120,' + .42 * apE + ')');
  ring(R * 1.20, 1.2, 'rgba(255,110,100,' + .34 * apE + ')');
  ring(R * 1.10, 1.2, 'rgba(255,110,100,' + .34 * apE + ')');
  ring(R * 1.06, 5, 'rgba(255,70,80,' + (.5 + .4 * prog) * apE + ')');
  hgSweep(R * 1.06, prog, 3, 'rgba(255,210,180,' + .8 * sh * apE + ')');
  const segArc = on => {   // 별의 꼭짓점 10방향에서 끊기는 바깥 고리 10토막
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      if (((i + 1) / 10 <= prog || oq > 0) !== on) continue;
      const a0 = A12 + i * .62832 + .05;
      ctx.moveTo(Math.cos(a0) * R * 1.32, Math.sin(a0) * R * 1.32); ctx.arc(0, 0, R * 1.32, a0, A12 + (i + 1) * .62832 - .05);
    }
  };
  segArc(false); ctx.strokeStyle = 'rgba(170,40,70,' + .55 * apE + ')'; ctx.lineWidth = 4; ctx.stroke();
  segArc(true);
  if (!lowSpec) { ctx.strokeStyle = 'rgba(255,90,60,' + .3 * apE + ')'; ctx.lineWidth = 11; ctx.stroke(); }
  ctx.strokeStyle = 'rgba(255,' + Math.round(190 + 60 * hot) + ',' + Math.round(150 + 90 * hot) + ',' + .9 * sh * apE + ')'; ctx.lineWidth = 4; ctx.stroke();
  hgTickRing(R * 1.35, lowSpec ? 90 : 180, -R * .014, 10, prog, oq, apE);

  // 룬 고리 (고정): 바깥 가는 글자 80개 · 안쪽 큰 글자 60개 — 12시부터 시계 방향으로 켜짐
  hgRuneRing(R * 1.28, lowSpec ? 40 : 80, R * .0095, prog, oq, apE, hot, 3);
  hgRuneRing(R * 1.15, 60, R * .016, prog, oq, apE, hot, 0);

  // 가시(스포크): 안쪽 꼭짓점에서 바깥 고리까지 뻗는 선 + 마름모 구슬 2개
  for (let k = 0; k < 5; k++) {
    const a = A12 + k * 1.25664 + .62832, c = Math.cos(a), sn = Math.sin(a), on = edgeT(2 * k + 1) > 0 || oq > 0;
    ctx.strokeStyle = on ? 'rgba(255,170,140,' + .75 * sh * apE + ')' : 'rgba(170,50,80,' + .34 * apE + ')'; ctx.lineWidth = on ? 2 : 1.4;
    ctx.beginPath(); ctx.moveTo(c * rIn, sn * rIn); ctx.lineTo(c * R * 1.06, sn * R * 1.06);
    for (const q of [.62, .86]) {
      const x = c * R * q, y = sn * R * q, d = R * .018;
      ctx.moveTo(x + c * d, y + sn * d); ctx.lineTo(x - sn * d * .6, y + c * d * .6); ctx.lineTo(x - c * d, y - sn * d); ctx.lineTo(x + sn * d * .6, y - c * d * .6); ctx.closePath();
    }
    ctx.stroke();
  }

  // ── 별 ──
  outline(); ctx.fillStyle = 'rgba(60,8,26,' + .5 * apE + ')'; ctx.fill();              // 꺼져 있는 별 바탕
  ctx.strokeStyle = 'rgba(170,40,70,' + .6 * apE + ')'; ctx.lineWidth = 3; ctx.stroke(); // 꺼져 있는 테두리
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 5; k++) {   // 꼭짓점 삼각형은 그 꼭짓점의 두 번째 변이 켜지면서 채워짐
    const f = edgeT(2 * k) * flick(2 * k), a = P[(2 * k + 9) % 10], b = P[2 * k], c = P[2 * k + 1];
    if (f <= .01) continue;
    ctx.fillStyle = 'rgba(255,' + Math.round(70 + 100 * f) + ',60,' + .4 * f + ')';
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.closePath(); ctx.fill();
  }
  // 안쪽 오각형 + 별 속 교차선: 진행할수록 밝아짐
  ctx.strokeStyle = 'rgba(255,120,110,' + (.15 + .6 * prog) * apE + ')'; ctx.lineWidth = 2;
  ctx.beginPath(); for (let k = 0; k < 5; k++) ctx[k ? 'lineTo' : 'moveTo'](P[2 * k + 1].x, P[2 * k + 1].y); ctx.closePath(); ctx.stroke();
  for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.moveTo(P[2 * k].x, P[2 * k].y); ctx.lineTo(P[(2 * k + 4) % 10].x, P[(2 * k + 4) % 10].y); ctx.stroke(); }
  // 켜지는 테두리: 변이 시작점에서 끝점까지 시계 방향으로 차오름
  for (let e = 0; e < N; e++) {
    const f = edgeT(e); if (f <= 0) continue;
    const A = P[e], B = P[(e + 1) % N], x = A.x + (B.x - A.x) * f, y = A.y + (B.y - A.y) * f, fl = flick(e);
    ctx.strokeStyle = 'rgba(255,90,70,' + .55 * fl + ')'; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(x, y); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,235,205,' + .95 * fl + ')'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(x, y); ctx.stroke();
    if (f < 1 && g.st === 'cast') {   // 차오르는 선두의 빛
      const hg = ctx.createRadialGradient(x, y, 0, x, y, 46); hg.addColorStop(0, 'rgba(255,240,210,.95)'); hg.addColorStop(1, 'rgba(255,90,60,0)');
      ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(x, y, 46, 0, 6.3); ctx.fill();
    }
  }
  ctx.restore();

  // 꼭짓점 보석: 바깥 꼭짓점마다 이중 원 + 룬, 안쪽 꼭짓점마다 작은 마디 (그 꼭짓점의 변이 켜지기 시작하면 켜짐)
  for (let k = 0; k < 5; k++) {
    const p = P[2 * k], f = edgeT(2 * k), on = f > 0 || oq > 0, r1 = R * .062;
    if (on) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const bg = ctx.createRadialGradient(p.x, p.y, r1 * .3, p.x, p.y, r1 * 2); bg.addColorStop(0, 'rgba(255,110,70,' + .45 * Math.max(f, oq) + ')'); bg.addColorStop(1, 'rgba(255,110,70,0)');
      ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(p.x, p.y, r1 * 2, 0, TAU); ctx.fill(); ctx.restore();
    }
    ctx.fillStyle = 'rgba(26,0,12,' + .9 * apE + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, r1, 0, TAU); ctx.fill();
    ctx.strokeStyle = on ? 'rgba(255,215,170,' + .95 * sh * apE + ')' : 'rgba(170,50,80,' + .55 * apE + ')';
    ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, r1, 0, TAU); ctx.stroke();
    ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(p.x, p.y, R * .046, 0, TAU); ctx.stroke();
    ctx.lineWidth = 2; ctx.beginPath(); hgGlyph(k * 3 + 1, p.x, p.y, 0, R * .018); ctx.stroke();
    const q = P[2 * k + 1], qon = edgeT(2 * k + 1) > 0 || oq > 0;
    ctx.fillStyle = 'rgba(26,0,12,' + .9 * apE + ')'; ctx.beginPath(); ctx.arc(q.x, q.y, R * .03, 0, TAU); ctx.fill();
    ctx.strokeStyle = qon ? 'rgba(255,200,160,' + .95 * apE + ')' : 'rgba(170,50,80,' + .55 * apE + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(q.x, q.y, R * .03, 0, TAU); ctx.stroke();
    if (qon) { ctx.fillStyle = 'rgba(255,230,200,' + .95 * sh * apE + ')'; ctx.beginPath(); ctx.arc(q.x, q.y, R * .011, 0, TAU); ctx.fill(); }
  }

  // 안쪽 장식: 안쪽 오각형에 접한 고리 + 룬 고리 + 점 고리 + 뒤집힌 작은 별
  const rc = R * .382;
  ring(rc, 2, 'rgba(170,40,70,' + .55 * apE + ')'); ring(R * .31, 1.2, 'rgba(255,110,100,' + .3 * apE + ')'); ring(R * .27, 1.2, 'rgba(255,110,100,' + .3 * apE + ')');
  hgSweep(rc, prog, 2.4, 'rgba(255,200,170,' + .75 * sh * apE + ')');
  hgRuneRing(R * .345, 30, R * .011, prog, oq, apE, hot, 5);
  for (const on of [false, true]) {   // 점 고리
    ctx.beginPath();
    for (let i = 0; i < 60; i++) {
      if (((i + .5) / 60 <= prog || oq > 0) !== on) continue;
      const a = i / 60 * TAU + A12, x = Math.cos(a) * R * .29, y = Math.sin(a) * R * .29;
      ctx.moveTo(x + 2.2, y); ctx.arc(x, y, 2.2, 0, TAU);
    }
    ctx.fillStyle = on ? 'rgba(255,200,160,' + .9 * apE + ')' : 'rgba(170,50,80,' + .45 * apE + ')'; ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,120,110,' + (.2 + .6 * prog) * sh * apE + ')'; ctx.lineWidth = 1.8; ctx.beginPath();   // 아래를 향한 작은 별 (거꾸로 선 오망성)
  for (let k = 0; k < 5; k++) { const a = Math.PI / 2 + ((k * 2) % 5) * 1.25664; ctx[k ? 'lineTo' : 'moveTo'](Math.cos(a) * R * .26, Math.sin(a) * R * .26); }
  ctx.closePath(); ctx.stroke();

  // 차오르는 선두의 빛 (바깥 굵은 고리 위를 시계 방향으로 도는 불빛)
  if (g.st === 'cast' && prog > 0 && prog < 1) {
    const a = A12 + prog * TAU, hx = Math.cos(a) * R * 1.06, hy = Math.sin(a) * R * 1.06, hg2 = ctx.createRadialGradient(hx, hy, 0, hx, hy, 70);
    hg2.addColorStop(0, 'rgba(255,240,210,.9)'); hg2.addColorStop(1, 'rgba(255,90,60,0)');
    ctx.fillStyle = hg2; ctx.beginPath(); ctx.arc(hx, hy, 70, 0, TAU); ctx.fill();
  }

  // 중심: 지옥의 문 (돌지 않고 숨 쉬듯 커졌다 작아짐). 진행할수록, 열릴수록 커짐
  const coreR = R * (.07 + .1 * prog + .22 * oq) * (1 + .05 * Math.sin(T * 3));
  gr = ctx.createRadialGradient(0, 0, 0, 0, 0, coreR * 1.6);
  gr.addColorStop(0, 'rgba(' + (oq > 0 ? '255,240,225' : '12,0,6') + ',' + (.55 + .45 * oq) * apE + ')');
  gr.addColorStop(.6, 'rgba(160,10,40,' + (.45 + .3 * prog) * apE + ')'); gr.addColorStop(1, 'rgba(160,10,40,0)');
  ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, coreR * 1.6, 0, 6.3); ctx.fill();
  ctx.strokeStyle = 'rgba(255,130,110,' + (.35 + .5 * prog) * apE + ')'; ctx.lineWidth = 2.2;
  for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.arc(0, 0, coreR * (.8 + .45 * j), 0, 6.3); ctx.stroke(); }
  ctx.restore();   // ← 납작하게 눕힌 좌표계 끝

  // ── 세워서 그리는 것: 변이 시작되는 꼭짓점에서 솟는 빛줄기 · 불씨 · 중앙 기둥 · 글자 ──
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let e = 0; e < N; e++) {
    const f = edgeT(e); if (f <= 0) continue;
    const bx = sx + P[e].x, by = sy + P[e].y * tilt, tip = e % 2 === 0;
    const h = (tip ? 70 + 150 * f : 30 + 60 * f) * flick(e) * (1 + .5 * oq), bg = ctx.createLinearGradient(0, by, 0, by - h);
    bg.addColorStop(0, 'rgba(255,110,80,' + .6 * Math.min(1, f * 2) + ')'); bg.addColorStop(1, 'rgba(255,110,80,0)');
    ctx.fillStyle = bg; ctx.fillRect(bx - (tip ? 9 : 5), by - h, tip ? 18 : 10, h);
  }
  const em = lowSpec ? 10 : 26;   // 떠오르는 불씨
  for (let i = 0; i < em; i++) {
    const u = (T * .32 + i * .137) % 1, a = i * 2.4, rad = R * .95 * Math.sqrt((i * .618) % 1);
    const x = sx + Math.cos(a) * rad, y = sy + Math.sin(a) * rad * tilt - u * 170, al = (1 - u) * .8 * apE * (.25 + prog);
    ctx.fillStyle = 'rgba(255,' + (120 + (i * 17) % 90) + ',70,' + al + ')'; ctx.beginPath(); ctx.arc(x, y, 2.2 + (i % 3), 0, 6.3); ctx.fill();
  }
  const pillar = Math.max(prog * prog * .35, oq);   // 중앙 빛기둥 (문이 열리며 하늘로 솟음)
  if (pillar > .02) {
    const h = 140 + 620 * pillar, w = 26 + 90 * oq, pg = ctx.createLinearGradient(0, sy, 0, sy - h);
    pg.addColorStop(0, 'rgba(255,' + Math.round(120 + 120 * oq) + ',' + Math.round(90 + 120 * oq) + ',' + (.5 + .4 * oq) * pillar * 1.4 + ')'); pg.addColorStop(1, 'rgba(255,90,80,0)');
    ctx.fillStyle = pg; ctx.fillRect(sx - w / 2, sy - h, w, h);
  }
  ctx.restore();

  // 글자: 이름 + 켜진 변 수
  const lit = Math.min(G.segments, g.lit);
  ctx.save(); ctx.font = '700 15px Hahmlet, serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  const ty = sy + R * tilt * 1.38 + 30, txt = G.name + '  ' + lit + ' / ' + G.segments;
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(20,0,10,.85)'; ctx.strokeText(txt, sx, ty);
  ctx.fillStyle = 'rgba(255,' + Math.round(170 - 90 * prog) + ',' + Math.round(150 - 90 * prog) + ',' + apE + ')'; ctx.fillText(txt, sx, ty);
  ctx.restore();
}

/* 화면 전체: 진행할수록 가장자리가 붉게 어두워짐 + 문이 열리는 순간 → 이동 직후 하얗게 번쩍였다 사라짐 */
function drawHellGateScreen(){
  const g = hellGate, G = NECROMANCER.hellgate;
  let white = 0;
  if (g.st && g.st !== 'move' && mapNow() === necromancer.map) {
    const N = G.segments, total = G.appear + N * G.segSec, prog = hgClamp((g.t - G.appear) / (N * G.segSec));
    const oq = g.st === 'open' ? hgClamp((g.t - total) / G.hold) : 0, ap = hgClamp(g.t / G.appear);
    const vg = ctx.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * .3, vw / 2, vh / 2, Math.max(vw, vh) * .75);
    vg.addColorStop(0, 'rgba(90,0,20,0)'); vg.addColorStop(1, 'rgba(90,0,20,' + (.18 + .32 * prog) * ap + ')');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, vw, vh);
    white = Math.max(0, (oq - .55) / .45);
  }
  const since = (performance.now() - hellGateWhite) / 1400;   // 이동 직후 → 서서히 걷힘
  if (since >= 0 && since < 1) white = Math.max(white, 1 - since);
  if (white > .01) { ctx.fillStyle = 'rgba(255,238,232,' + Math.min(1, white) + ')'; ctx.fillRect(0, 0, vw, vh); }
}
