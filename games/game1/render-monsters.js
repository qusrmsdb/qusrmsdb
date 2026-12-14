/* ==============================================================
   render-monsters.js — 몬스터 9종 + 왕 몬스터 (구역 테마 오라 → 몸체)  ·  다크 판타지 리디자인
   (게임 규칙 없이 "모양"만 담당. 몸집 크기·체력 등 수치는 world.js / config.js)

   그림 규칙: 각 몬스터는 MONSTER_ART[key](R, t, now, ph, fine) 하나가 그린다.
     R    = 몬스터 반지름(px) — 모든 좌표를 R 의 배수로 써서 일반/왕(2배) 모두 같은 모양
     t    = world.js TYPES 항목 (body · dark · eye 색)
     now  = performance.now(), ph = 몬스터별 위상(m.wob) — 숨쉬기·깜박임이 서로 어긋나게
     fine = 세부 묘사 on/off (화면을 50~70%로 축소하면 자동으로 꺼서 가볍게)
   새 몬스터를 추가하면: ① world.js TYPES 에 key 추가 ② 여기 MONSTER_ART 에 같은 key 함수 추가
                        ③ 아래 ART_TOP(머리 위 높이)·ART_SHADOW(그림자 폭) 에 값 추가
   ============================================================== */
"use strict";

/* 몬스터 머리 꼭대기 높이(R 배수) — 체력바·왕관 위치용 / 바닥 그림자 가로 폭(R 배수) */
const ART_TOP    = { boar:1.45, slime:1.05, goblin:1.1, skeleton:1.3, orc:1.3, troll:1.25, golem:1.35, gargoyle:1.7, dragon:1.75 };
const ART_SHADOW = { boar:1.15, slime:1.1,  goblin:1.0, skeleton:.95,  orc:1.1, troll:1.2,  golem:1.15, gargoyle:1.2, dragon:1.5 };

const MONSTER_ART = (() => {
  const TAU = 6.2832;
  /* ---- 작은 그리기 도구 ---- */
  const ell  = (x, y, rx, ry, rot = 0) => { ctx.beginPath(); ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, TAU); };
  const circ = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, Math.abs(r), 0, TAU); };
  const poly = (p) => { ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.closePath(); };
  const line = (x0, y0, x1, y1) => { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); };
  const F = (c) => { ctx.fillStyle = c; ctx.fill(); };
  const S = (c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); };
  const FS = (f, s, w) => { ctx.fillStyle = f; ctx.fill(); ctx.strokeStyle = s; ctx.lineWidth = w; ctx.stroke(); };
  const both = (fn) => { fn(1); ctx.save(); ctx.scale(-1, 1); fn(-1); ctx.restore(); };   // 한쪽만 그리고 반대쪽은 좌우 뒤집어 그림
  const lin = (y0, y1, c0, c1) => { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, c0); g.addColorStop(1, c1); return g; };
  const rad = (x, y, r0, r1, stops) => { const g = ctx.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
  /* 빛나는 눈: 바깥 후광 → 눈 → 뜨거운 중심 */
  function eye(x, y, rx, ry, col, rot = 0, pulse = 1){
    ctx.globalAlpha = .2 * pulse; ell(x, y, rx * 1.9, ry * 1.9, rot); F(col);
    ctx.globalAlpha = 1; ell(x, y, rx, ry, rot); F(col);
    ctx.globalAlpha = .85; ell(x, y, rx * .45, ry * .45, rot); F('#fff');
    ctx.globalAlpha = 1;
  }
  /* 박쥐 날개 (오른쪽 기준, both 로 양쪽). 어깨 S → 팔꿈치 E → 손가락 3개 끝, 사이는 안쪽으로 파인 막 */
  function batWing(R, k, flap, c){
    const P = (x, y) => [x * R * k, y * R * k];
    const s = P(.42, -.1), e = P(1.2, -1.2), f1 = P(2.15, -.85), f2 = P(1.95, .1), f3 = P(1.45, .62), b = P(.5, .42);
    ctx.save(); ctx.translate(s[0], s[1]); ctx.rotate(-flap); ctx.translate(-s[0], -s[1]);
    ctx.beginPath(); ctx.moveTo(s[0], s[1]); ctx.lineTo(e[0], e[1]); ctx.lineTo(f1[0], f1[1]);
    ctx.quadraticCurveTo((f1[0] + f2[0]) / 2 - R * .22 * k, (f1[1] + f2[1]) / 2 - R * .05 * k, f2[0], f2[1]);
    ctx.quadraticCurveTo((f2[0] + f3[0]) / 2 - R * .2 * k, (f2[1] + f3[1]) / 2 - R * .02 * k, f3[0], f3[1]);
    ctx.quadraticCurveTo((f3[0] + b[0]) / 2 - R * .1 * k, (f3[1] + b[1]) / 2 + R * .12 * k, b[0], b[1]);
    ctx.closePath();
    ctx.fillStyle = lin(-1.4 * R * k, .6 * R * k, c.m0, c.m1); ctx.fill();
    ctx.strokeStyle = c.edge; ctx.lineWidth = Math.max(1, R * .05); ctx.stroke();
    ctx.strokeStyle = c.bone; ctx.lineWidth = Math.max(1.2, R * .075 * k); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(s[0], s[1]); ctx.lineTo(e[0], e[1]); ctx.stroke();
    for (const f of [f1, f2, f3]) { ctx.lineWidth = Math.max(1, R * .05 * k); ctx.beginPath(); ctx.moveTo(e[0], e[1]); ctx.lineTo(f[0], f[1]); ctx.stroke(); }
    ctx.fillStyle = c.bone; for (const f of [f1, f2, f3]) { circ(f[0], f[1], R * .05 * k); ctx.fill(); }   // 손톱 갈고리
    ctx.restore();
  }

  const art = {};

  /* ───────── 1구역 · 썩은 숲 — 광폭 멧돼지: 곰팡이가 자라난 썩은 몸, 핏빛 엄니 ───────── */
  art.boar = (R, t, now, ph, fine) => {
    const br = Math.sin(now / 430 + ph) * R * .03;
    // 등을 따라 솟은 뼈가시 갈기
    ctx.fillStyle = '#140b07';
    for (const [bx, tx, ty] of [[-.95, -1.3, -.55], [-.72, -1.0, -1.15], [-.42, -.6, -1.5], [-.1, -.12, -1.6], [.24, .34, -1.5], [.55, .75, -1.3], [.85, 1.15, -.95], [1.0, 1.4, -.4]]) {
      poly([bx * R - .15 * R, -.2 * R, tx * R, ty * R + br, bx * R + .15 * R, -.2 * R]); ctx.fill();
    }
    // 몸통
    ell(0, .12 * R, 1.12 * R, .84 * R); F(lin(-R, R, t.body, t.dark));
    ell(0, .12 * R, 1.12 * R, .84 * R); S('rgba(0,0,0,.5)', 1.2);
    if (fine) { ctx.strokeStyle = 'rgba(0,0,0,.38)'; ctx.lineWidth = Math.max(.8, R * .04);
      for (let i = 0; i < 7; i++) { const a = -2.6 + i * .5, x = Math.cos(a) * R * .95, y = .12 * R + Math.sin(a) * R * .7; line(x, y, x * .86, y * .9 + R * .1); ctx.stroke(); } }
    // 살점이 뜯겨 드러난 갈비뼈
    ell(-.66 * R, .3 * R, .3 * R, .24 * R, -.5); F('#4a0f0f');
    ctx.strokeStyle = '#d9cdb0'; ctx.lineWidth = Math.max(1, R * .05); ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(-.66 * R, .2 * R + i * .1 * R, .22 * R, 3.5, 5.6); ctx.stroke(); }
    // 등에 핀 독버섯 (은은히 빛남)
    for (const [mx, my, mr] of [[.58, -.5, .17], [-.28, -.66, .12], [.2, -.7, .09]]) {
      ctx.globalAlpha = .13 + .06 * Math.sin(now / 500 + mx * 5); circ(mx * R, my * R, mr * R * 1.7); F('#7dff9a'); ctx.globalAlpha = 1;
      ctx.fillStyle = '#cfd8b0'; ctx.fillRect(mx * R - mr * R * .22, my * R, mr * R * .44, mr * R * 1.3);
      ell(mx * R, my * R, mr * R, mr * R * .62); F('#59d87a');
      if (fine) { ctx.fillStyle = 'rgba(230,255,220,.8)'; circ(mx * R - mr * R * .3, my * R - mr * R * .1, mr * R * .16); ctx.fill(); }
    }
    // 머리
    ell(0, .24 * R, .68 * R, .56 * R); F(lin(-.4 * R, .8 * R, '#5a3d2c', t.dark)); ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 1; ctx.stroke();
    both(() => { poly([.5 * R, -.28 * R, .95 * R, -.62 * R, .78 * R, -.1 * R]); F(t.dark);            // 귀
                 poly([.55 * R, -.25 * R, .84 * R, -.5 * R, .74 * R, -.14 * R]); F('#6b3a30'); });
    ctx.fillStyle = 'rgba(8,4,2,.62)'; poly([-.7 * R, -.12 * R, -.1 * R, -.02 * R, -.1 * R, -.22 * R, -.66 * R, -.34 * R]); ctx.fill();   // 찌푸린 눈두덩
    poly([.7 * R, -.12 * R, .1 * R, -.02 * R, .1 * R, -.22 * R, .66 * R, -.34 * R]); ctx.fill();
    eye(-.3 * R, -.06 * R, .13 * R, .07 * R, t.eye, .35, .85 + .15 * Math.sin(now / 300 + ph));
    eye(.3 * R, -.06 * R, .13 * R, .07 * R, t.eye, -.35, .85 + .15 * Math.sin(now / 300 + ph));
    // 주둥이 · 콧김
    ell(0, .42 * R, .42 * R, .3 * R); F(lin(.1 * R, .7 * R, '#6a4632', '#2e1c12'));
    ctx.fillStyle = '#0d0603'; ell(-.15 * R, .38 * R, .07 * R, .05 * R, .4); ctx.fill(); ell(.15 * R, .38 * R, .07 * R, .05 * R, -.4); ctx.fill();
    for (let i = 0; i < 2; i++) { const fr = ((now / 1100) + ph + i * .5) % 1;
      ctx.globalAlpha = (1 - fr) * .35; circ((i ? .17 : -.17) * R + Math.sin(fr * 6) * R * .05, .3 * R - fr * .6 * R, R * (.06 + fr * .12)); F('#d8d4cc'); ctx.globalAlpha = 1; }
    // 핏빛 엄니 — 턱 양옆에서 위로 굽어 솟음
    both(() => { ctx.beginPath(); ctx.moveTo(.5 * R, .56 * R); ctx.quadraticCurveTo(.92 * R, .5 * R, .8 * R, -.1 * R); ctx.quadraticCurveTo(.68 * R, .2 * R, .38 * R, .46 * R); ctx.closePath();
                 FS('#eadfc2', 'rgba(40,20,10,.8)', 1);
                 ctx.beginPath(); ctx.moveTo(.79 * R, .02 * R); ctx.quadraticCurveTo(.82 * R, -.05 * R, .8 * R, -.1 * R); ctx.quadraticCurveTo(.7 * R, .08 * R, .66 * R, .16 * R); ctx.closePath(); F('#a3170f'); });
    // 갈라진 발굽
    both(() => { ell(.5 * R, .93 * R, .2 * R, .1 * R); F('#120a06'); ctx.strokeStyle = 'rgba(120,90,60,.5)'; ctx.lineWidth = 1; line(.5 * R, .85 * R, .5 * R, 1.0 * R); ctx.stroke(); });
    // 뺨의 깊은 흉터
    ctx.strokeStyle = 'rgba(214,176,160,.8)'; ctx.lineWidth = Math.max(1, R * .05); ctx.lineCap = 'round'; line(-.56 * R, -.04 * R, -.4 * R, .34 * R); ctx.stroke();
  };

  /* ───────── 2구역 · 독 늪 — 독 슬라임: 용해된 해골이 비치는 맹독 점액 ───────── */
  art.slime = (R, t, now, ph, fine) => {
    const w = Math.sin(now / 360 + ph);
    ell(0, .9 * R, 1.25 * R, .3 * R); F('rgba(60,200,120,.3)');                                  // 바닥에 번진 독 웅덩이
    ctx.save(); ctx.translate(0, .85 * R); ctx.scale(1 + w * .05, 1 - w * .07); ctx.translate(0, -.85 * R);
    ctx.beginPath(); ctx.moveTo(-1.08 * R, .82 * R);
    ctx.bezierCurveTo(-1.22 * R, .1 * R, -.92 * R, -.96 * R, -.1 * R, -1.02 * R);
    ctx.bezierCurveTo(.55 * R, -1.06 * R, 1.16 * R, -.5 * R, 1.1 * R, .32 * R);
    ctx.bezierCurveTo(1.08 * R, .62 * R, 1.16 * R, .82 * R, .96 * R, .86 * R);
    ctx.quadraticCurveTo(.62 * R, 1.0 * R, .3 * R, .86 * R); ctx.quadraticCurveTo(0, 1.0 * R, -.3 * R, .88 * R); ctx.quadraticCurveTo(-.65 * R, 1.02 * R, -1.08 * R, .82 * R); ctx.closePath();
    ctx.save(); ctx.clip();
    ctx.fillStyle = rad(-.25 * R, -.35 * R, R * .05, R * 1.3, [[0, 'rgba(206,255,140,.96)'], [.4, 'rgba(60,184,128,.95)'], [1, 'rgba(10,52,48,.98)']]); ctx.fillRect(-2 * R, -2 * R, 4 * R, 4 * R);
    // 안에서 녹고 있는 해골 · 뼛조각
    ctx.save(); ctx.translate(.3 * R, .22 * R); ctx.rotate(.3); ctx.globalAlpha = .55;
    ell(0, 0, .3 * R, .27 * R); F('#e4e6c8'); ctx.fillRect(-.16 * R, .14 * R, .32 * R, .2 * R);
    ctx.fillStyle = 'rgba(6,34,28,.85)'; ell(-.11 * R, .0, .08 * R, .09 * R); ctx.fill(); ell(.11 * R, .0, .08 * R, .09 * R); ctx.fill();
    ctx.fillStyle = 'rgba(6,34,28,.5)'; for (let i = -1; i <= 1; i++) ctx.fillRect(i * .08 * R - .015 * R, .22 * R, .03 * R, .1 * R);
    ctx.restore(); ctx.globalAlpha = .45; ctx.strokeStyle = '#dfe2c4'; ctx.lineWidth = R * .07; ctx.lineCap = 'round'; line(-.7 * R, .5 * R, -.34 * R, .62 * R); ctx.stroke(); ctx.globalAlpha = 1;
    // 번들거리는 하이라이트 · 안쪽 그늘
    ell(-.45 * R, -.55 * R, .3 * R, .13 * R, -.55); F('rgba(255,255,255,.42)');
    ctx.fillStyle = rad(0, .95 * R, R * .1, R * 1.1, [[0, 'rgba(0,25,20,.55)'], [1, 'rgba(0,25,20,0)']]); ctx.fillRect(-2 * R, -2 * R, 4 * R, 4 * R);
    // 떠오르는 기포
    if (fine) for (let i = 0; i < 3; i++) { const fr = ((now / 1900) + ph + i * .34) % 1, bx = (-.6 + i * .55) * R, by = .75 * R - fr * 1.5 * R, br = R * (.05 + .035 * i);
      ctx.globalAlpha = Math.min(1, (1 - fr) * 1.6) * .8; circ(bx, by, br); S('rgba(235,255,240,.9)', 1); ctx.fillStyle = 'rgba(255,255,255,.35)'; circ(bx - br * .3, by - br * .3, br * .3); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.restore();
    ctx.beginPath(); ctx.moveTo(-1.08 * R, .82 * R); ctx.bezierCurveTo(-1.22 * R, .1 * R, -.92 * R, -.96 * R, -.1 * R, -1.02 * R); ctx.bezierCurveTo(.55 * R, -1.06 * R, 1.16 * R, -.5 * R, 1.1 * R, .32 * R); S('rgba(170,255,200,.45)', 1.2);
    // 눈 — 크기가 다른 독기 어린 두 눈, 세로 동공
    eye(-.3 * R, -.2 * R, .2 * R, .17 * R, '#d8ff3c', 0, .8 + .2 * Math.sin(now / 420 + ph));
    eye(.32 * R, -.08 * R, .12 * R, .1 * R, '#d8ff3c', 0, .8 + .2 * Math.sin(now / 420 + ph + 1));
    ctx.fillStyle = '#10300a'; ell(-.3 * R, -.2 * R, .045 * R, .15 * R); ctx.fill(); ell(.32 * R, -.08 * R, .03 * R, .09 * R); ctx.fill();
    // 갈라진 입 + 이빨
    ctx.strokeStyle = '#052018'; ctx.lineWidth = Math.max(1, R * .07); ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-.5 * R, .32 * R);
    for (let i = 1; i <= 6; i++) ctx.lineTo((-.5 + i * .17) * R, (.32 + (i % 2 ? .12 : -.02)) * R); ctx.stroke();
    ctx.fillStyle = '#e9efd0'; for (let i = 0; i < 4; i++) { const x = (-.3 + i * .25) * R; poly([x - .04 * R, .33 * R, x + .04 * R, .33 * R, x, .43 * R]); ctx.fill(); }
    ctx.restore();
    // 뚝뚝 떨어지는 독액
    for (const dx of [-.62, .12, .66]) {
      const len = (.18 + .14 * Math.sin(now / 520 + dx * 7 + ph)) * R, x = dx * R, y0 = .86 * R;
      ctx.fillStyle = 'rgba(70,200,140,.95)'; ctx.fillRect(x - R * .045, y0 - R * .06, R * .09, len + R * .06); circ(x, y0 + len, R * .075); ctx.fill();
    }
  };

  /* ───────── 3구역 · 고블린 소굴 — 고블린: 누더기 두건, 뼈 목걸이, 녹슨 톱날 단검 ───────── */
  art.goblin = (R, t, now, ph, fine) => {
    const sk = lin(-R, R, '#6f8a36', '#2a3510');
    const tw = Math.sin(now / 700 + ph);
    // 몸통 (누더기 가죽 조끼)
    poly([-.62 * R, .4 * R, .62 * R, .4 * R, .52 * R, 1.02 * R, -.52 * R, 1.02 * R]); F(lin(.4 * R, R, '#5a4429', '#2a1e10'));
    ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#2a1c0e'; ctx.fillRect(-.56 * R, .74 * R, 1.12 * R, .1 * R); ctx.fillStyle = '#b8902c'; ctx.fillRect(-.07 * R, .73 * R, .14 * R, .12 * R);
    if (fine) { ctx.strokeStyle = 'rgba(200,170,110,.55)'; ctx.lineWidth = .8; ctx.setLineDash([2, 2]); poly([.1 * R, .5 * R, .4 * R, .5 * R, .4 * R, .68 * R, .1 * R, .68 * R]); ctx.stroke(); ctx.setLineDash([]); }
    both(() => { circ(.74 * R, .72 * R, .16 * R); F('#5b7a2c'); });                                   // 손
    // 귀 — 길고 찢어진 귀, 귀걸이
    both((s) => { poly([.66 * R, -.4 * R, .74 * R, .06 * R, 2.0 * R, -.5 * R + tw * R * .05]); F('#4f6a22');
                  poly([.8 * R, -.3 * R, .82 * R, -.04 * R, 1.6 * R, -.42 * R + tw * R * .04]); F('#7a4a3e');
                  ctx.strokeStyle = s > 0 ? '#d4aa3a' : '#e0d8be'; ctx.lineWidth = Math.max(1, R * .06); circ(1.28 * R, -.32 * R + tw * R * .02, R * .11); ctx.stroke();
                  poly([1.9 * R, -.52 * R, 1.78 * R, -.4 * R, 1.84 * R, -.3 * R]); F('#2a3510'); });  // 찢긴 귀끝
    // 머리
    circ(0, -.1 * R, .94 * R); F(sk); ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 1.2; ctx.stroke();
    // 누더기 두건
    ctx.beginPath(); ctx.moveTo(-.93 * R, -.22 * R); ctx.bezierCurveTo(-1.0 * R, -1.2 * R, 1.0 * R, -1.2 * R, .93 * R, -.22 * R);
    const hem = [[.72, -.42], [.5, -.3], [.3, -.5], [.1, -.34], [-.1, -.52], [-.3, -.32], [-.52, -.48], [-.72, -.34]];
    for (const [hx, hy] of hem) ctx.lineTo(hx * R, hy * R + tw * R * .01); ctx.closePath(); F(lin(-R, -.3 * R, '#4a3322', '#2a1c10')); ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.stroke();
    if (fine) { ctx.fillStyle = '#6a4d30'; poly([.18 * R, -.9 * R, .5 * R, -.82 * R, .46 * R, -.58 * R, .16 * R, -.62 * R]); ctx.fill(); ctx.strokeStyle = 'rgba(220,190,130,.6)'; ctx.setLineDash([2, 2]); ctx.lineWidth = .8; ctx.stroke(); ctx.setLineDash([]); circ(-.45 * R, -.75 * R, R * .07); F('rgba(0,0,0,.6)'); }
    // 눈썹 · 눈 (가늘게 째진 호박색 눈)
    ctx.strokeStyle = '#1a2208'; ctx.lineWidth = Math.max(1.4, R * .1); ctx.lineCap = 'round'; line(-.62 * R, -.26 * R, -.14 * R, -.12 * R); ctx.stroke(); line(.62 * R, -.26 * R, .14 * R, -.12 * R); ctx.stroke();
    eye(-.34 * R, -.06 * R, .19 * R, .11 * R, '#ffcf2e', .25, .9 + .1 * Math.sin(now / 350 + ph)); eye(.34 * R, -.06 * R, .19 * R, .11 * R, '#ffcf2e', -.25, .9 + .1 * Math.sin(now / 350 + ph));
    ctx.fillStyle = '#2a1500'; ell(-.34 * R, -.06 * R, .035 * R, .1 * R); ctx.fill(); ell(.34 * R, -.06 * R, .035 * R, .1 * R); ctx.fill();
    // 눈 위 흉터
    ctx.strokeStyle = 'rgba(210,190,150,.8)'; ctx.lineWidth = Math.max(1, R * .05); line(.18 * R, -.3 * R, .5 * R, .1 * R); ctx.stroke();
    // 갈고리코 · 사마귀
    ctx.beginPath(); ctx.moveTo(-.1 * R, -.06 * R); ctx.quadraticCurveTo(-.04 * R, .26 * R, .2 * R, .3 * R); ctx.quadraticCurveTo(.2 * R, .18 * R, .12 * R, -.06 * R); ctx.closePath(); F('#86a044');
    ctx.fillStyle = '#2a3510'; circ(.14 * R, .27 * R, R * .03); ctx.fill(); circ(-.02 * R, .27 * R, R * .03); ctx.fill();
    if (fine) { ctx.fillStyle = '#4b5a1c'; for (const [wx, wy] of [[-.62, .12], [.58, .2], [.08, .08]]) { circ(wx * R, wy * R, R * .045); ctx.fill(); } }
    // 입 — 찢어진 웃음 + 들쭉날쭉한 이빨
    ctx.beginPath(); ctx.moveTo(-.58 * R, .34 * R); ctx.quadraticCurveTo(0, .78 * R, .58 * R, .34 * R); ctx.quadraticCurveTo(0, .46 * R, -.58 * R, .34 * R); F('#180a08');
    ctx.fillStyle = '#ece4c4';
    [[-.44, .13], [-.3, .09], [-.15, .16], [.0, .08], [.16, .13], [.32, .1], [.46, .14]].forEach(([x, h], i) => { if (i === 3) return; poly([(x - .06) * R, (.38 + Math.abs(x) * .02) * R, (x + .06) * R, (.38 + Math.abs(x) * .02) * R, (x + .01) * R, (.38 + h) * R]); ctx.fill(); });
    poly([-.2 * R, .55 * R, -.12 * R, .55 * R, -.17 * R, .4 * R]); ctx.fill(); poly([.18 * R, .56 * R, .26 * R, .56 * R, .22 * R, .4 * R]); ctx.fill();
    // 뼈 목걸이
    ctx.strokeStyle = '#2a1c0e'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, .35 * R, .6 * R, .3, 2.85); ctx.stroke();
    ctx.fillStyle = '#ece4c4'; for (let i = 0; i < 5; i++) { const a = .5 + i * .5, x = Math.cos(a) * .6 * R, y = .35 * R + Math.sin(a) * .6 * R; poly([x - .05 * R, y, x + .05 * R, y, x, y + .13 * R]); ctx.fill(); }
    // 녹슨 톱날 단검 (오른손)
    ctx.save(); ctx.translate(.78 * R, .68 * R); ctx.rotate(.55 + tw * .05);
    ctx.fillStyle = '#4b3220'; ctx.fillRect(-.05 * R, -.05 * R, .1 * R, .3 * R); ctx.fillStyle = '#b8902c'; ctx.fillRect(-.17 * R, -.1 * R, .34 * R, .07 * R);
    poly([-.08 * R, -.1 * R, -.14 * R, -.3 * R, -.07 * R, -.45 * R, -.14 * R, -.65 * R, -.05 * R, -.85 * R, 0, -1.08 * R, .08 * R, -.7 * R, .13 * R, -.5 * R, .08 * R, -.1 * R]); F(lin(-R, 0, '#aab0b4', '#6a5a4a'));
    ctx.strokeStyle = '#2a2420'; ctx.lineWidth = 1; ctx.stroke(); ctx.fillStyle = 'rgba(140,60,24,.55)'; ctx.fillRect(-.04 * R, -.4 * R, .08 * R, .2 * R);
    ctx.fillStyle = 'rgba(150,20,20,.8)'; poly([-.02 * R, -.92 * R, .05 * R, -.72 * R, -.01 * R, -.6 * R]); ctx.fill();
    ctx.restore();
  };

  /* ───────── 4구역 · 망자의 묘지 — 스켈레톤: 금 간 두개골, 푸른 영혼불, 부러진 녹슨 검 ───────── */
  art.skeleton = (R, t, now, ph, fine) => {
    const sw = Math.sin(now / 520 + ph), bone = '#d6d0b8', boneD = '#8d8672';
    // 너덜너덜한 수의 (아래로 갈수록 찢어지고 흔들림)
    ctx.beginPath(); ctx.moveTo(-.78 * R, .05 * R); ctx.lineTo(.78 * R, .05 * R);
    const hemY = [.9, 1.12, .95, 1.15, .92, 1.1, .96];
    for (let i = 0; i <= 6; i++) ctx.lineTo((.95 - i * .317) * R + sw * R * .05 * (i % 2 ? 1 : -1), hemY[i] * R);
    ctx.closePath(); F(lin(0, 1.1 * R, '#262a34', '#0c0e14')); ctx.strokeStyle = 'rgba(120,150,200,.25)'; ctx.lineWidth = 1; ctx.stroke();
    // 갈비뼈 (뒤쪽 어둠 위에)
    ell(0, .42 * R, .6 * R, .5 * R); F('#080a0e');
    ctx.strokeStyle = bone; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.4, R * .1); line(0, -.2 * R, 0, .92 * R); ctx.stroke();
    for (let i = 0; i < 4; i++) { const y = (.02 + i * .2) * R, w = (.62 - i * .06) * R; ctx.lineWidth = Math.max(1.2, R * .085);
      ctx.beginPath(); ctx.moveTo(0, y); ctx.quadraticCurveTo(w * .95, y - R * .1, w, y + R * .18); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, y); ctx.quadraticCurveTo(-w * .95, y - R * .1, -w, y + R * .18); ctx.stroke(); }
    ctx.lineWidth = Math.max(1.4, R * .1); line(-.6 * R, -.22 * R, .6 * R, -.22 * R); ctx.stroke();       // 쇄골
    // 왼팔 + 녹슨 어깨갑옷
    ctx.lineWidth = Math.max(1.4, R * .09); line(-.8 * R, -.06 * R, -.94 * R, .6 * R); ctx.stroke(); circ(-.94 * R, .66 * R, R * .1); F(bone);
    ell(-.82 * R, -.04 * R, .3 * R, .2 * R, -.35); F(lin(-.3 * R, .2 * R, '#6a5a48', '#3a3028')); ctx.strokeStyle = '#1a1612'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = 'rgba(150,70,28,.6)'; ell(-.76 * R, .02 * R, .14 * R, .08 * R, -.35); ctx.fill();
    if (fine) { ctx.fillStyle = '#b7a58a'; for (const [rx, ry] of [[-1.02, -.12], [-.84, -.2], [-.64, -.04]]) { circ(rx * R, ry * R, R * .03); ctx.fill(); } }
    // 오른팔 + 부러진 녹슨 검
    ctx.strokeStyle = bone; ctx.lineWidth = Math.max(1.4, R * .09); line(.7 * R, -.12 * R, .96 * R, .46 * R); ctx.stroke();
    ctx.save(); ctx.translate(.98 * R, .5 * R); ctx.rotate(.5 + sw * .04);
    ctx.fillStyle = '#4b3220'; ctx.fillRect(-.05 * R, -.04 * R, .1 * R, .3 * R); ctx.fillStyle = '#6a6e74'; ctx.fillRect(-.2 * R, -.1 * R, .4 * R, .07 * R);
    poly([-.09 * R, -.1 * R, -.1 * R, -.7 * R, -.04 * R, -.82 * R, -.01 * R, -.74 * R, .05 * R, -1.0 * R, .1 * R, -.8 * R, .1 * R, -.1 * R]); F(lin(-R, 0, '#9aa4ac', '#5a4a3c'));
    ctx.strokeStyle = '#1e1c1a'; ctx.lineWidth = 1; ctx.stroke(); ctx.fillStyle = 'rgba(130,60,24,.6)'; ctx.fillRect(-.09 * R, -.46 * R, .1 * R, .18 * R);
    ctx.globalAlpha = .5; ctx.strokeStyle = '#7fe8ff'; ctx.lineWidth = 1; line(.1 * R, -.1 * R, .1 * R, -.78 * R); ctx.stroke(); ctx.globalAlpha = 1; ctx.restore();
    // 두개골
    ell(0, -.55 * R, .5 * R, .46 * R); F(lin(-1.0 * R, -.1 * R, '#e6e0c8', boneD)); ctx.strokeStyle = 'rgba(30,26,18,.7)'; ctx.lineWidth = 1; ctx.stroke();
    const jaw = R * (.03 + .03 * (.5 + .5 * Math.sin(now / 430 + ph)));
    poly([-.32 * R, -.2 * R, -.28 * R, .04 * R + jaw, .28 * R, .04 * R + jaw, .32 * R, -.2 * R]); F(boneD); ctx.strokeStyle = 'rgba(30,26,18,.7)'; ctx.stroke();
    ctx.fillStyle = '#14120c'; ctx.fillRect(-.24 * R, -.2 * R, .48 * R, R * .12 + jaw * .4);
    ctx.fillStyle = bone; for (let i = -3; i <= 3; i++) { if (i === 2) continue; ctx.fillRect(i * .07 * R - .025 * R, -.2 * R, .05 * R, .11 * R); ctx.fillRect(i * .07 * R - .025 * R, .0 + jaw * .3, .05 * R, .08 * R); }
    ctx.fillStyle = '#14120c'; poly([0, -.42 * R, -.07 * R, -.28 * R, .07 * R, -.28 * R]); ctx.fill();                       // 코 구멍
    ctx.strokeStyle = 'rgba(40,34,24,.8)'; ctx.lineWidth = Math.max(1, R * .035); ctx.beginPath(); ctx.moveTo(.12 * R, -1.0 * R); ctx.lineTo(.2 * R, -.88 * R); ctx.lineTo(.12 * R, -.8 * R); ctx.lineTo(.2 * R, -.68 * R); ctx.stroke();   // 금
    // 쪼개진 철제 투구 (왼쪽 절반)
    ctx.beginPath(); ctx.moveTo(0, -1.04 * R); ctx.quadraticCurveTo(-.64 * R, -1.0 * R, -.54 * R, -.5 * R); ctx.lineTo(-.28 * R, -.56 * R); ctx.lineTo(-.02 * R, -.64 * R); ctx.closePath();
    F(lin(-R, -.5 * R, '#5a5f6a', '#2a2d34')); ctx.strokeStyle = '#14161a'; ctx.lineWidth = 1; ctx.stroke(); ctx.fillStyle = 'rgba(150,70,28,.55)'; ell(-.38 * R, -.8 * R, .1 * R, .14 * R, .5); ctx.fill();
    // 눈구멍 속의 푸른 영혼불
    ctx.fillStyle = '#05060a'; ell(-.2 * R, -.55 * R, .15 * R, .17 * R, .15); ctx.fill(); ell(.2 * R, -.55 * R, .15 * R, .17 * R, -.15); ctx.fill();
    const fl = .8 + .2 * Math.sin(now / 160 + ph * 3);
    eye(-.2 * R, -.55 * R, .07 * R, .09 * R, '#6eefff', 0, fl); eye(.2 * R, -.55 * R, .07 * R, .09 * R, '#6eefff', 0, fl);
    for (let i = 0; i < 3; i++) { const fr = ((now / 1500) + ph * .3 + i * .33) % 1;   // 머리 위로 오르는 영혼
      ctx.globalAlpha = (1 - fr) * .5; const x = (i - 1) * .3 * R + Math.sin(fr * 7 + i) * R * .08, y = -1.0 * R - fr * .45 * R;
      ctx.beginPath(); ctx.moveTo(x, y + R * .12); ctx.quadraticCurveTo(x - R * .08, y, x, y - R * .12); ctx.quadraticCurveTo(x + R * .08, y, x, y + R * .12); F('#8af2ff'); ctx.globalAlpha = 1; }
  };

  /* ───────── 5구역 · 핏빛 황무지 — 오크: 철가시 어깨갑옷, 전쟁 문양, 피 묻은 도끼칼 ───────── */
  art.orc = (R, t, now, ph, fine) => {
    const skin = '#5c6c3a', skinD = '#232a12', br = Math.sin(now / 480 + ph) * R * .03;
    // 거대한 피 묻은 도끼칼
    ctx.save(); ctx.translate(1.0 * R, .62 * R); ctx.rotate(.5);
    ctx.fillStyle = '#4a3322'; ctx.fillRect(-.075 * R, -1.0 * R, .15 * R, 1.15 * R);
    ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 1; for (let i = 0; i < 5; i++) { line(-.075 * R, (-.1 - i * .16) * R, .075 * R, (-.02 - i * .16) * R); ctx.stroke(); }
    poly([-.1 * R, -.9 * R, .62 * R, -1.0 * R, .72 * R, -1.82 * R, .56 * R, -2.0 * R, .1 * R, -2.02 * R, -.1 * R, -1.3 * R]); F(lin(-2 * R, -.9 * R, '#aab4bc', '#58626b'));
    ctx.strokeStyle = '#1c2026'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#1c2026'; poly([.72 * R, -1.5 * R, .6 * R, -1.46 * R, .72 * R, -1.38 * R]); ctx.fill(); poly([.7 * R, -1.1 * R, .58 * R, -1.06 * R, .7 * R, -.98 * R]); ctx.fill();   // 이 빠진 날
    ctx.fillStyle = 'rgba(120,12,10,.7)'; poly([.3 * R, -1.9 * R, .7 * R, -1.82 * R, .66 * R, -1.3 * R, .4 * R, -1.5 * R]); ctx.fill();
    ctx.restore();
    // 몸통
    ell(0, .38 * R, 1.0 * R, .82 * R); F(lin(-R * .4, R * 1.1, '#6a7b44', skinD)); ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 1.2; ctx.stroke();
    if (fine) { ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.lineWidth = Math.max(.8, R * .04); line(0, .0, 0, .6 * R); ctx.stroke(); ctx.beginPath(); ctx.arc(-.3 * R, .25 * R, .26 * R, .3, 2.6); ctx.stroke(); ctx.beginPath(); ctx.arc(.3 * R, .25 * R, .26 * R, .5, 2.8); ctx.stroke();
      ctx.strokeStyle = 'rgba(214,190,170,.55)'; ctx.lineWidth = Math.max(.8, R * .035); line(.28 * R, .38 * R, .58 * R, .62 * R); ctx.stroke(); line(.32 * R, .62 * R, .52 * R, .4 * R); ctx.stroke(); }
    // 가죽 끈 + 허리띠 + 해골 전리품
    ctx.strokeStyle = '#2e2014'; ctx.lineWidth = R * .16; line(-.6 * R, -.1 * R, .55 * R, .72 * R); ctx.stroke();
    ctx.fillStyle = '#b4a888'; for (const [bx, by] of [[-.3, .12], [.0, .34], [.3, .54]]) { circ(bx * R, by * R, R * .035); ctx.fill(); }
    ctx.fillStyle = '#241811'; ctx.fillRect(-.88 * R, .74 * R, 1.76 * R, .17 * R); ctx.fillStyle = '#6a6e74'; ctx.fillRect(-.12 * R, .73 * R, .24 * R, .19 * R);
    ell(-.45 * R, .98 * R, .12 * R, .11 * R); F('#e6dfc8'); ctx.fillStyle = '#18100a'; circ(-.49 * R, .97 * R, R * .027); ctx.fill(); circ(-.41 * R, .97 * R, R * .027); ctx.fill();
    // 머리 (어깨 사이에 파묻힘)
    both(() => { poly([.5 * R, -.62 * R, .84 * R, -.84 * R, .66 * R, -.34 * R]); F(skinD); circ(.78 * R, -.74 * R, R * .045); F('#d4aa3a'); });   // 귀 + 귀걸이
    ctx.fillStyle = '#0c0c0e'; for (let i = -2; i <= 2; i++) { const x = i * .13 * R; poly([x - .07 * R, -.9 * R, x + i * .06 * R, (-1.3 + Math.abs(i) * .1) * R + br, x + .07 * R, -.9 * R]); ctx.fill(); }   // 검은 모히칸
    circ(0, -.5 * R, .56 * R); F(lin(-R, .1 * R, '#6c7e46', '#2e3818')); ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#34383e'; ctx.beginPath(); ctx.moveTo(-.56 * R, -.66 * R); ctx.quadraticCurveTo(0, -.86 * R, .56 * R, -.66 * R); ctx.lineTo(.54 * R, -.52 * R); ctx.quadraticCurveTo(0, -.7 * R, -.54 * R, -.52 * R); ctx.closePath(); ctx.fill();   // 철띠
    ctx.fillStyle = '#7e8892'; for (const rx of [-.4, 0, .4]) { circ(rx * R, -.66 * R + Math.abs(rx) * .12 * R, R * .03); ctx.fill(); }
    ctx.fillStyle = 'rgba(8,6,4,.7)'; poly([-.5 * R, -.5 * R, -.06 * R, -.44 * R, -.06 * R, -.56 * R, -.46 * R, -.62 * R]); ctx.fill(); poly([.5 * R, -.5 * R, .06 * R, -.44 * R, .06 * R, -.56 * R, .46 * R, -.62 * R]); ctx.fill();
    eye(-.24 * R, -.44 * R, .1 * R, .06 * R, '#ff8a1a', .2, .85 + .15 * Math.sin(now / 280 + ph)); eye(.24 * R, -.44 * R, .1 * R, .06 * R, '#ff8a1a', -.2, .85 + .15 * Math.sin(now / 280 + ph));
    ctx.strokeStyle = '#b3201c'; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.2, R * .07);                                        // 전쟁 문양
    for (let i = 0; i < 3; i++) { line(-.5 * R, (-.38 + i * .09) * R, -.3 * R, (-.26 + i * .09) * R); ctx.stroke(); line(.5 * R, (-.38 + i * .09) * R, .3 * R, (-.26 + i * .09) * R); ctx.stroke(); }
    ctx.fillStyle = '#1e2410'; ell(-.07 * R, -.28 * R, .045 * R, .05 * R); ctx.fill(); ell(.07 * R, -.28 * R, .045 * R, .05 * R); ctx.fill();
    ell(0, -.14 * R, .46 * R, .26 * R); F('#4c5a2e'); ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.stroke();                                       // 주걱턱
    ctx.fillStyle = '#120a08'; ell(0, -.12 * R, .32 * R, .1 * R); ctx.fill();
    both(() => { ctx.beginPath(); ctx.moveTo(.2 * R, -.1 * R); ctx.quadraticCurveTo(.38 * R, -.12 * R, .32 * R, -.46 * R); ctx.quadraticCurveTo(.2 * R, -.3 * R, .1 * R, -.1 * R); ctx.closePath(); FS('#ece2c4', 'rgba(40,24,10,.7)', 1); });   // 아래턱 엄니
    // 어깨 철갑 + 가시
    both(() => { ctx.fillStyle = '#16181c';
                 poly([.7 * R, -.2 * R, .62 * R, -.75 * R, .86 * R, -.3 * R]); ctx.fill(); poly([.9 * R, -.14 * R, .98 * R, -.7 * R, 1.06 * R, -.12 * R]); ctx.fill(); poly([1.1 * R, -.04 * R, 1.38 * R, -.5 * R, 1.26 * R, .08 * R]); ctx.fill();
                 ell(.9 * R, .0, .45 * R, .32 * R, .3); F(lin(-.3 * R, .3 * R, '#6a7078', '#2a2d33')); ctx.strokeStyle = '#101216'; ctx.lineWidth = 1.2; ctx.stroke();
                 ctx.fillStyle = 'rgba(120,56,24,.55)'; ell(.98 * R, .08 * R, .2 * R, .1 * R, .3); ctx.fill();
                 if (fine) { ctx.fillStyle = '#a4acb4'; for (const [rx, ry] of [[.7, -.08], [.95, -.14], [1.15, -.02]]) { circ(rx * R, ry * R, R * .035); ctx.fill(); } } });
  };

  /* ───────── 6구역 · 무너진 폐허 — 트롤: 이끼 낀 돌피부, 보랏빛 재생 균열, 부서진 기둥 몽둥이 ───────── */
  art.troll = (R, t, now, ph, fine) => {
    const br = Math.sin(now / 520 + ph) * R * .025, sw = Math.sin(now / 600 + ph);
    // 무너진 기둥 몽둥이
    ctx.save(); ctx.translate(1.02 * R, .5 * R); ctx.rotate(.42);
    poly([-.22 * R, .3 * R, .24 * R, .3 * R, .3 * R, -1.3 * R, .14 * R, -1.58 * R, .02 * R, -1.42 * R, -.14 * R, -1.66 * R, -.28 * R, -1.2 * R]); F(lin(-1.6 * R, .3 * R, '#8a877c', '#4a4842')); ctx.strokeStyle = '#1c1a16'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.strokeStyle = 'rgba(20,18,14,.7)'; ctx.lineWidth = 1; for (const y of [-.1, -.62, -1.1]) { line(-.26 * R, y * R, .28 * R, (y + .03) * R); ctx.stroke(); }
    ctx.fillStyle = 'rgba(66,110,44,.85)'; ell(-.05 * R, .12 * R, .26 * R, .12 * R); ctx.fill(); ell(.12 * R, -.5 * R, .12 * R, .07 * R); ctx.fill();
    ctx.strokeStyle = '#6a4a30'; ctx.lineWidth = Math.max(1.4, R * .06); line(.04 * R, -1.42 * R, .18 * R, -1.8 * R); ctx.stroke();                                // 삐져나온 철근
    ctx.restore();
    // 몸통
    ell(0, .22 * R, 1.1 * R, .94 * R); F(lin(-.7 * R, 1.1 * R, '#6a6284', '#1f1a2c')); ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 1.2; ctx.stroke();
    // 보랏빛 재생 균열
    ctx.lineJoin = 'round'; for (const [w, a] of [[.13, .22], [.045, .95]]) { ctx.strokeStyle = 'rgba(200,140,255,' + (a * (.7 + .3 * Math.sin(now / 420 + ph))) + ')'; ctx.lineWidth = R * w; ctx.beginPath(); ctx.moveTo(-.25 * R, .0); ctx.lineTo(.0, .22 * R); ctx.lineTo(-.14 * R, .46 * R); ctx.lineTo(.12 * R, .7 * R); ctx.stroke(); }
    // 이끼 · 덩굴
    ctx.fillStyle = 'rgba(62,102,44,.9)'; ell(-.62 * R, -.4 * R, .34 * R, .14 * R, -.3); ctx.fill(); ell(.55 * R, -.5 * R, .3 * R, .12 * R, .3); ctx.fill(); ell(-.4 * R, .7 * R, .3 * R, .1 * R, .2); ctx.fill();
    if (fine) { ctx.strokeStyle = '#3b6a2a'; ctx.lineWidth = Math.max(1, R * .04); ctx.beginPath(); ctx.moveTo(.6 * R, -.45 * R); ctx.quadraticCurveTo(.8 * R, 0, .66 * R, .5 * R); ctx.stroke(); ctx.fillStyle = '#4d8a36'; for (const [lx, ly] of [[.74, -.1], [.76, .22], [.68, .46]]) { ell(lx * R, ly * R, R * .07, R * .04, .6); ctx.fill(); } }
    // 팔 · 어깨 · 주먹 (왼팔엔 끊어진 족쇄)
    both((s) => { circ(.86 * R, -.08 * R, .4 * R); F(lin(-.5 * R, .4 * R, '#6a6284', '#2c263c')); circ(1.0 * R, .56 * R, .3 * R); F(lin(.3 * R, .9 * R, '#5a5274', '#241f33'));
                  if (s < 0) { ctx.strokeStyle = '#3a3a40'; ctx.lineWidth = Math.max(1.4, R * .09); ell(.98 * R, .3 * R, .26 * R, .09 * R, .15); ctx.stroke(); ctx.lineWidth = 1.2; ctx.fillStyle = '#4a4a52';
                    for (let i = 0; i < 3; i++) { const cx = (1.02 + sw * .04 * (i + 1)) * R, cy = (.4 + i * .13) * R; ell(cx, cy, R * .045, R * .07, i % 2 ? .6 : -.2); ctx.fill(); } }
                  ctx.fillStyle = 'rgba(0,0,0,.35)'; for (const kx of [.9, 1.0, 1.1]) { circ(kx * R, .66 * R, R * .045); ctx.fill(); } });
    // 머리 · 짓눌린 얼굴
    both(() => { poly([.46 * R, -.42 * R, .86 * R, -.2 * R, .8 * R, -.02 * R, .46 * R, -.2 * R]); F('#4a4260'); });                       // 늘어진 귀
    circ(0, -.34 * R, .52 * R); F(lin(-.9 * R, .2 * R, '#7a7298', '#2e2842')); ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.strokeStyle = '#1a1626'; ctx.lineWidth = Math.max(1, R * .04); for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo((-.3 + i * .2) * R, -.8 * R); ctx.quadraticCurveTo((-.34 + i * .22) * R, -.95 * R, (-.2 + i * .2) * R, -1.0 * R + sw * R * .03); ctx.stroke(); }   // 헝클어진 머리칼
    ctx.fillStyle = 'rgba(10,6,20,.6)'; poly([-.5 * R, -.42 * R, -.04 * R, -.3 * R, -.04 * R, -.52 * R, -.44 * R, -.6 * R]); ctx.fill(); poly([.5 * R, -.4 * R, .04 * R, -.28 * R, .04 * R, -.46 * R, .44 * R, -.56 * R]); ctx.fill();
    ell(-.22 * R, -.36 * R, .14 * R, .13 * R); F('#c8c0dc'); ctx.fillStyle = '#9a90c0'; ell(-.22 * R, -.36 * R, .08 * R, .08 * R); ctx.fill();                                       // 흐릿한 큰 눈
    ctx.fillStyle = '#1a1030'; circ(-.2 * R, -.35 * R, R * .035); ctx.fill();
    eye(.22 * R, -.32 * R, .08 * R, .045 * R, '#d49aff', -.2, .8 + .2 * Math.sin(now / 300 + ph));                                     // 작고 빛나는 눈
    ctx.beginPath(); ctx.ellipse(0, -.16 * R, R * .13, R * .2, 0, 0, TAU); F('#8a82a8'); ctx.fillStyle = 'rgba(12,8,24,.7)'; ell(-.06 * R, -.0, .035 * R, .03 * R); ctx.fill(); ell(.06 * R, -.0, .035 * R, .03 * R); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-.4 * R, .0); ctx.quadraticCurveTo(0, .24 * R, .4 * R, .0); ctx.quadraticCurveTo(0, .09 * R, -.4 * R, .0); F('#120a1c');
    ctx.fillStyle = '#e4dcc4'; poly([-.3 * R, .01 * R, -.2 * R, .0, -.25 * R, -.3 * R]); ctx.fill(); poly([.22 * R, .0, .3 * R, .01 * R, .26 * R, -.14 * R]); ctx.fill();   // 한쪽은 부러진 엄니
    if (fine) { ctx.fillStyle = '#4a4260'; for (const [wx, wy] of [[-.4, -.2], [.4, -.1], [-.12, -.58]]) { circ(wx * R, wy * R, R * .035); ctx.fill(); } }
  };

  /* ───────── 7구역 · 골렘 광산 — 골렘: 각진 바위 몸, 이글거리는 용암 균열, 호박빛 광석 결정 ───────── */
  art.golem = (R, t, now, ph, fine) => {
    const pul = .65 + .35 * Math.sin(now / 520 + ph);
    const rock = (pts, c0, c1) => { poly(pts); F(lin(-R, R, c0, c1)); ctx.strokeStyle = '#161714'; ctx.lineWidth = Math.max(1, R * .05); ctx.lineJoin = 'round'; ctx.stroke(); };
    // 팔
    both(() => { rock([1.0 * R, -.1 * R, 1.3 * R, .0, 1.32 * R, .8 * R, .92 * R, .86 * R], '#6a6c66', '#2c2d29');
                 rock([.88 * R, .76 * R, 1.34 * R, .74 * R, 1.42 * R, 1.08 * R, 1.1 * R, 1.22 * R, .78 * R, 1.02 * R], '#76786f', '#34352f'); });
    // 몸통 + 면(facet)
    const body = [-.88, -.3, -.52, -.5, .52, -.5, .88, -.3, 1.0, .5, .6, .98, -.6, .98, -1.0, .5].map(v => v * R);
    rock(body, '#6c6e68', '#25261f');
    ctx.save(); poly(body); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,.13)'; poly([-.88 * R, -.3 * R, -.52 * R, -.5 * R, .52 * R, -.5 * R, .88 * R, -.3 * R, 0, .1 * R]); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.22)'; poly([.88 * R, -.3 * R, 1.0 * R, .5 * R, .6 * R, .98 * R, 0, .1 * R]); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.16)'; poly([-1.0 * R, .5 * R, -.6 * R, .98 * R, .0, .1 * R]); ctx.fill();
    ctx.strokeStyle = 'rgba(14,14,12,.6)'; ctx.lineWidth = Math.max(1, R * .04); line(-.88 * R, -.3 * R, 0, .1 * R); ctx.stroke(); line(.88 * R, -.3 * R, 0, .1 * R); ctx.stroke(); line(0, .1 * R, 0, .98 * R); ctx.stroke();
    // 용암 균열 + 가슴의 불씨
    ctx.fillStyle = rad(0, .38 * R, R * .02, R * .38, [[0, 'rgba(255,190,70,' + (.9 * pul) + ')'], [1, 'rgba(255,90,20,0)']]); ctx.fillRect(-R, -.2 * R, 2 * R, 1.2 * R);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (const [w, a] of [[.16, .22 * pul], [.055, .95 * pul]]) { ctx.strokeStyle = 'rgba(255,' + (w > .1 ? 90 : 170) + ',30,' + a + ')'; ctx.lineWidth = R * w;
      ctx.beginPath(); ctx.moveTo(-.7 * R, -.1 * R); ctx.lineTo(-.4 * R, .12 * R); ctx.lineTo(-.55 * R, .4 * R); ctx.lineTo(-.2 * R, .62 * R); ctx.lineTo(-.34 * R, .9 * R); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(.7 * R, -.2 * R); ctx.lineTo(.42 * R, .08 * R); ctx.lineTo(.6 * R, .36 * R); ctx.lineTo(.28 * R, .6 * R); ctx.stroke(); }
    ctx.restore();
    // 어깨 바위 + 호박 결정
    both((s) => { rock([.5 * R, -.5 * R, 1.0 * R, -.46 * R, 1.22 * R, -.1 * R, 1.0 * R, .12 * R, .6 * R, .0], '#7a7c74', '#34352f');
                  for (const [cx, cy, sc, rot] of (s > 0 ? [[.86, -.5, 1, .2], [1.08, -.32, .62, .7]] : [[.8, -.52, .85, -.2], [1.0, -.4, .5, -.7]])) {
                    ctx.save(); ctx.translate(cx * R, cy * R); ctx.rotate(rot); ctx.scale(sc, sc);
                    ctx.globalAlpha = .16 * pul; circ(0, -.3 * R, R * .42); F('#ffb347'); ctx.globalAlpha = 1;
                    poly([0, -.78 * R, .13 * R, -.36 * R, .08 * R, .02 * R, -.08 * R, .02 * R, -.13 * R, -.36 * R]); F(lin(-.8 * R, 0, '#ffe2a0', '#e87a10')); ctx.strokeStyle = '#7a3a06'; ctx.lineWidth = 1; ctx.stroke();
                    ctx.fillStyle = 'rgba(255,255,255,.55)'; poly([-.02 * R, -.7 * R, .03 * R, -.4 * R, -.07 * R, -.38 * R]); ctx.fill(); ctx.restore(); } });
    // 박혀 있는 곡괭이
    ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = Math.max(2, R * .1); ctx.lineCap = 'round'; line(.84 * R, -.1 * R, 1.22 * R, -1.1 * R); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(.9 * R, -1.18 * R); ctx.quadraticCurveTo(1.25 * R, -1.46 * R, 1.62 * R, -1.1 * R); ctx.quadraticCurveTo(1.28 * R, -1.28 * R, .96 * R, -1.04 * R); ctx.closePath(); FS('#9aa4ac', '#20262a', 1);
    // 머리
    rock([-.46 * R, -.98 * R, -.28 * R, -1.14 * R, .28 * R, -1.14 * R, .46 * R, -.98 * R, .52 * R, -.54 * R, .32 * R, -.36 * R, -.32 * R, -.36 * R, -.52 * R, -.54 * R], '#80827a', '#383932');
    ctx.fillStyle = 'rgba(255,255,255,.14)'; poly([-.46 * R, -.98 * R, -.28 * R, -1.14 * R, .28 * R, -1.14 * R, .46 * R, -.98 * R, 0, -.8 * R]); ctx.fill();
    ctx.fillStyle = '#0c0b09'; poly([-.42 * R, -.84 * R, -.08 * R, -.78 * R, -.1 * R, -.62 * R, -.4 * R, -.68 * R]); ctx.fill(); poly([.42 * R, -.84 * R, .08 * R, -.78 * R, .1 * R, -.62 * R, .4 * R, -.68 * R]); ctx.fill();
    eye(-.24 * R, -.72 * R, .13 * R, .06 * R, '#ffa030', .15, pul); eye(.24 * R, -.72 * R, .13 * R, .06 * R, '#ffa030', -.15, pul);
    ctx.fillStyle = '#0c0b09'; ctx.fillRect(-.26 * R, -.52 * R, .52 * R, .09 * R); ctx.fillStyle = 'rgba(255,140,30,' + (.8 * pul) + ')'; for (let i = -2; i <= 2; i++) ctx.fillRect(i * .1 * R - .012 * R, -.52 * R, .024 * R, .09 * R);
    ctx.strokeStyle = 'rgba(14,14,12,.7)'; ctx.lineWidth = Math.max(1, R * .035); ctx.beginPath(); ctx.moveTo(-.1 * R, -1.14 * R); ctx.lineTo(-.04 * R, -1.0 * R); ctx.lineTo(-.14 * R, -.9 * R); ctx.stroke();
  };

  /* ───────── 8구역 · 저주받은 첨탑 — 가고일: 박쥐 날개, 휘어진 뿔, 붉게 새겨진 저주 문양 ───────── */
  art.gargoyle = (R, t, now, ph, fine) => {
    const flap = Math.sin(now / 560 + ph) * .09, pul = .6 + .4 * Math.sin(now / 500 + ph);
    both(() => batWing(R, 1, flap, { m0: '#3a3e4a', m1: '#15171d', edge: '#0c0d10', bone: '#5a5f6c' }));
    // 부서진 첨탑 받침돌
    poly([-.82 * R, .8 * R, .82 * R, .8 * R, 1.0 * R, 1.08 * R, .4 * R, 1.14 * R, -.1 * R, 1.06 * R, -.98 * R, 1.1 * R]); F(lin(.8 * R, 1.1 * R, '#4a4c54', '#1c1d22')); ctx.strokeStyle = '#0c0d10'; ctx.lineWidth = 1; ctx.stroke();
    ctx.strokeStyle = 'rgba(10,10,14,.7)'; line(.2 * R, .8 * R, .3 * R, 1.1 * R); ctx.stroke();
    // 다리 · 발톱
    both(() => { ell(.55 * R, .58 * R, .3 * R, .27 * R); F('#444853'); ctx.fillStyle = '#16181e'; for (let i = 0; i < 3; i++) { const x = (.34 + i * .17) * R; poly([x - .05 * R, .78 * R, x + .05 * R, .78 * R, x + .02 * R, .98 * R]); ctx.fill(); } });
    // 몸통
    ell(0, .2 * R, .8 * R, .72 * R); F(lin(-.5 * R, .9 * R, '#666a76', '#1e2026')); ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 1.2; ctx.stroke();
    if (fine) { ctx.strokeStyle = 'rgba(8,8,12,.5)'; ctx.lineWidth = Math.max(.8, R * .04); ctx.beginPath(); ctx.arc(-.28 * R, .1 * R, .3 * R, 3.5, 5.6); ctx.stroke(); ctx.beginPath(); ctx.arc(.28 * R, .1 * R, .3 * R, 3.8, 5.9); ctx.stroke(); line(-.3 * R, .6 * R, -.05 * R, .4 * R); ctx.stroke(); }
    // 팔 + 움켜쥔 발톱
    both(() => { ctx.save(); ctx.translate(.78 * R, .26 * R); ctx.rotate(.18); ell(0, 0, .2 * R, .42 * R); F(lin(-.4 * R, .4 * R, '#5a5e6a', '#24262d')); ctx.restore();
                 ctx.fillStyle = '#16181e'; for (let i = 0; i < 3; i++) { const x = (.66 + i * .13) * R; poly([x - .045 * R, .6 * R, x + .045 * R, .6 * R, x + .03 * R, .84 * R]); ctx.fill(); } });
    // 가슴의 저주 문양 (붉게 맥동)
    ctx.globalAlpha = .75 * pul; ctx.strokeStyle = '#ff3a2a'; ctx.lineWidth = Math.max(1, R * .05); circ(0, .3 * R, R * .18); ctx.stroke(); line(0, .06 * R, 0, .54 * R); ctx.stroke(); line(-.2 * R, .3 * R, .2 * R, .3 * R); ctx.stroke(); ctx.globalAlpha = .2 * pul; circ(0, .3 * R, R * .3); F('#ff2a2a'); ctx.globalAlpha = 1;
    // 머리 · 뿔 · 귀
    both(() => { ctx.beginPath(); ctx.moveTo(.3 * R, -.78 * R); ctx.quadraticCurveTo(.98 * R, -.92 * R, .86 * R, -1.68 * R); ctx.quadraticCurveTo(.62 * R, -1.1 * R, .08 * R, -.94 * R); ctx.closePath(); F(lin(-1.6 * R, -.8 * R, '#2a2c34', '#4a4e5a'));
                 ctx.strokeStyle = '#0c0d10'; ctx.lineWidth = 1; ctx.stroke(); ctx.strokeStyle = 'rgba(180,186,200,.3)'; ctx.beginPath(); ctx.moveTo(.4 * R, -.9 * R); ctx.quadraticCurveTo(.8 * R, -1.0 * R, .84 * R, -1.5 * R); ctx.stroke();
                 poly([.5 * R, -.52 * R, 1.05 * R, -.78 * R, .78 * R, -.3 * R]); F('#2e3038'); poly([.58 * R, -.5 * R, .92 * R, -.7 * R, .76 * R, -.36 * R]); F('#16171c'); });
    circ(0, -.4 * R, .56 * R); F(lin(-.9 * R, .2 * R, '#707480', '#262830')); ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = 'rgba(6,6,10,.68)'; poly([-.5 * R, -.34 * R, -.06 * R, -.3 * R, -.06 * R, -.5 * R, -.44 * R, -.62 * R]); ctx.fill(); poly([.5 * R, -.34 * R, .06 * R, -.3 * R, .06 * R, -.5 * R, .44 * R, -.62 * R]); ctx.fill();
    eye(-.24 * R, -.4 * R, .13 * R, .07 * R, '#ff2a2a', .35, pul + .2); eye(.24 * R, -.4 * R, .13 * R, .07 * R, '#ff2a2a', -.35, pul + .2);
    ctx.fillStyle = '#0a0a0e'; ell(-.06 * R, -.2 * R, .04 * R, .03 * R); ctx.fill(); ell(.06 * R, -.2 * R, .04 * R, .03 * R); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-.34 * R, -.1 * R); ctx.quadraticCurveTo(0, .2 * R, .34 * R, -.1 * R); ctx.quadraticCurveTo(0, -.04 * R, -.34 * R, -.1 * R); F('#0a0508');
    ctx.fillStyle = '#e6e2d4'; poly([-.26 * R, -.09 * R, -.16 * R, -.07 * R, -.22 * R, .06 * R]); ctx.fill(); poly([.26 * R, -.09 * R, .16 * R, -.07 * R, .22 * R, .06 * R]); ctx.fill(); poly([-.1 * R, .0, -.03 * R, .02 * R, -.07 * R, .1 * R]); ctx.fill(); poly([.1 * R, .0, .03 * R, .02 * R, .07 * R, .1 * R]); ctx.fill();
    if (fine) { ctx.strokeStyle = 'rgba(8,8,12,.55)'; ctx.lineWidth = Math.max(.8, R * .035); ctx.beginPath(); ctx.moveTo(-.1 * R, -.95 * R); ctx.lineTo(-.04 * R, -.84 * R); ctx.lineTo(-.12 * R, -.74 * R); ctx.stroke(); }
  };

  /* ───────── 9구역 · 화산 용둥지 — 드래곤: 용암이 흐르는 비늘, 불타는 눈, 휘어진 뿔, 가죽 날개 ───────── */
  art.dragon = (R, t, now, ph, fine) => {
    const flap = Math.sin(now / 640 + ph) * .07, pul = .6 + .4 * Math.sin(now / 420 + ph);
    both(() => batWing(R, 1.2, flap, { m0: '#7a1c10', m1: '#2a0805', edge: '#1a0503', bone: '#3a0f08' }));
    // 날개 막에 흐르는 용암 맥
    ctx.save(); ctx.globalAlpha = .45 * pul; ctx.strokeStyle = '#ff8a2a'; ctx.lineWidth = Math.max(1, R * .03); ctx.lineCap = 'round';
    both(() => { line(1.4 * R, -1.3 * R, 2.5 * R, -1.0 * R); ctx.stroke(); line(1.4 * R, -1.3 * R, 2.35 * R, .1 * R); ctx.stroke(); }); ctx.restore();
    // 몸통 + 배 비늘판
    ell(0, .3 * R, 1.0 * R, .86 * R); F(lin(-.6 * R, 1.1 * R, '#8a2a1c', t.dark)); ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 1.4; ctx.stroke();
    if (fine) { ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = Math.max(.8, R * .03); for (let r = 0; r < 4; r++) for (let c = -3; c <= 3; c++) { const x = (c * .26 + (r % 2) * .13) * R, y = (.0 + r * .2) * R; if (Math.hypot(x, y - .3 * R) > .9 * R) continue; ctx.beginPath(); ctx.arc(x, y, R * .1, .2, 2.9); ctx.stroke(); } }
    ell(0, .6 * R, .46 * R, .36 * R); F(lin(.3 * R, .95 * R, '#d49a52', '#7a4a1e'));
    ctx.strokeStyle = 'rgba(70,30,8,.6)'; ctx.lineWidth = Math.max(1, R * .035); for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(0, (.46 + i * .14) * R, R * (.4 - i * .04), R * .08, 0, .2, 2.94); ctx.stroke(); }
    ctx.globalAlpha = .55 * pul; ctx.fillStyle = rad(0, .5 * R, 2, R * .6, [[0, '#ffc060'], [1, 'rgba(255,90,20,0)']]); ctx.fillRect(-R, -.2 * R, 2 * R, 1.6 * R); ctx.globalAlpha = 1;    // 몸속 불꽃
    ctx.lineJoin = 'round'; for (const [w, a] of [[.1, .25 * pul], [.035, .9 * pul]]) { ctx.strokeStyle = 'rgba(255,150,40,' + a + ')'; ctx.lineWidth = R * w; ctx.beginPath(); ctx.moveTo(-.8 * R, .2 * R); ctx.lineTo(-.55 * R, .42 * R); ctx.lineTo(-.7 * R, .66 * R); ctx.stroke(); ctx.beginPath(); ctx.moveTo(.8 * R, .15 * R); ctx.lineTo(.58 * R, .38 * R); ctx.lineTo(.74 * R, .62 * R); ctx.stroke(); }
    // 등줄기 가시 + 큰 뿔
    ctx.fillStyle = '#1e0805'; for (const [x, h] of [[-.3, 1.0], [-.1, 1.28], [.1, 1.28], [.3, 1.0]]) { poly([(x - .09) * R, -.78 * R, x * R, -h * R - R * .1, (x + .09) * R, -.78 * R]); ctx.fill(); }
    both(() => { ctx.beginPath(); ctx.moveTo(.34 * R, -.78 * R); ctx.quadraticCurveTo(1.08 * R, -.86 * R, .96 * R, -1.62 * R); ctx.quadraticCurveTo(.7 * R, -1.04 * R, .1 * R, -.98 * R); ctx.closePath(); F(lin(-1.6 * R, -.8 * R, '#d9c3a0', '#2a1410'));
                 ctx.strokeStyle = '#120503'; ctx.lineWidth = 1; ctx.stroke(); ctx.strokeStyle = 'rgba(80,36,16,.55)'; ctx.lineWidth = Math.max(.8, R * .03); for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo((.5 + i * .12) * R, (-.92 - i * .22) * R); ctx.lineTo((.7 + i * .09) * R, (-.86 - i * .2) * R); ctx.stroke(); }
                 poly([.55 * R, -.5 * R, 1.05 * R, -.6 * R, .74 * R, -.2 * R]); F('#2a0a06'); });                                    // 뺨 가시
    // 머리 (정면) + 주둥이
    ell(0, -.5 * R, .6 * R, .5 * R); F(lin(-1.0 * R, .0, '#982e1e', '#4a120c')); ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 1.2; ctx.stroke();
    ell(0, -.2 * R, .38 * R, .3 * R); F(lin(-.5 * R, .1 * R, '#b04030', '#5a1810')); ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.stroke();
    ctx.fillStyle = 'rgba(20,4,2,.75)'; poly([-.56 * R, -.46 * R, -.08 * R, -.5 * R, -.1 * R, -.7 * R, -.52 * R, -.78 * R]); ctx.fill(); poly([.56 * R, -.46 * R, .08 * R, -.5 * R, .1 * R, -.7 * R, .52 * R, -.78 * R]); ctx.fill();   // 눈두덩
    eye(-.3 * R, -.58 * R, .14 * R, .085 * R, '#ffc21a', .4, pul + .3); eye(.3 * R, -.58 * R, .14 * R, .085 * R, '#ffc21a', -.4, pul + .3);
    ctx.fillStyle = '#1a0402'; ell(-.3 * R, -.58 * R, .028 * R, .08 * R, .4); ctx.fill(); ell(.3 * R, -.58 * R, .028 * R, .08 * R, -.4); ctx.fill();
    ctx.fillStyle = '#120302'; ell(-.12 * R, -.3 * R, .05 * R, .035 * R, .5); ctx.fill(); ell(.12 * R, -.3 * R, .05 * R, .035 * R, -.5); ctx.fill();
    // 입 속의 용암 불빛 + 송곳니
    ctx.beginPath(); ctx.moveTo(-.34 * R, -.12 * R); ctx.quadraticCurveTo(0, .12 * R, .34 * R, -.12 * R); ctx.quadraticCurveTo(0, -.02 * R, -.34 * R, -.12 * R); F('#ff7a1a'); ctx.globalAlpha = .35 * pul; ell(0, -.06 * R, .4 * R, .14 * R); F('#ffb347'); ctx.globalAlpha = 1;
    ctx.fillStyle = '#f2ead6'; poly([-.3 * R, -.12 * R, -.18 * R, -.1 * R, -.25 * R, .08 * R]); ctx.fill(); poly([.3 * R, -.12 * R, .18 * R, -.1 * R, .25 * R, .08 * R]); ctx.fill(); poly([-.1 * R, -.05 * R, -.03 * R, -.03 * R, -.07 * R, .05 * R]); ctx.fill(); poly([.1 * R, -.05 * R, .03 * R, -.03 * R, .07 * R, .05 * R]); ctx.fill();
    // 콧구멍의 연기 · 불씨
    for (let i = 0; i < 2; i++) { const fr = ((now / 1300) + ph + i * .5) % 1; ctx.globalAlpha = (1 - fr) * .4; circ((i ? .13 : -.13) * R + Math.sin(fr * 5 + i) * R * .06, -.32 * R - fr * .7 * R, R * (.05 + fr * .12)); F('#3a2a28'); ctx.globalAlpha = 1; }
    if (fine) for (let i = 0; i < 4; i++) { const fr = ((now / 1700) + ph * .5 + i * .25) % 1; ctx.globalAlpha = (1 - fr); circ(Math.sin(i * 2.3 + ph) * R * .8, .2 * R - fr * 1.6 * R, R * .03); F('#ffb347'); ctx.globalAlpha = 1; }
  };

  return art;
})();

/* ---------- 그리기: 구역 오라 → 몬스터 ---------- */
function drawMonster(m, cx, cy){
  const th = THEME[TYPES.indexOf(m.t)], sx = m.x - cx, sy = m.y - cy, R = m.r * (m.king ? 2.6 : 1.9);
  const al = m.king ? .45 + .15 * Math.sin(performance.now()/260) : .24;
  const g = ctx.createRadialGradient(sx, sy + m.r*.5, 2, sx, sy + m.r*.5, R);
  g.addColorStop(0, m.king ? 'rgba(220,30,30,' + al + ')' : th.a + al + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy + m.r*.5, R, 0, 6.3); ctx.fill();
  drawMonsterBase(m, cx, cy);
}

function drawMonsterBase(m, cx, cy){
  const sx = m.x - cx, sy = m.y - cy;
  const t = m.t, s = m.king ? 2 : 1, R = m.r, k = t.key;
  const now = performance.now();
  const bob = Math.sin(now/620 + m.wob) * (m.king ? 2.4 : 1.6);
  const fine = zoom >= 0.7;                                   // 많이 축소하면 세부 묘사를 생략해 가볍게
  const top = R * (ART_TOP[k] || 1.2);                        // 머리 꼭대기 높이 (체력바·왕관 위치)

  ctx.save();
  ctx.translate(sx, sy + bob);

  if (m.king) {
    const pulse = .55 + .25*Math.sin(now/420);
    const g = ctx.createRadialGradient(0, 0, R*0.4, 0, 0, R*2.6);
    g.addColorStop(0, 'rgba(198,40,40,' + (0.34*pulse) + ')');
    g.addColorStop(.55, 'rgba(150,24,24,' + (0.20*pulse) + ')');
    g.addColorStop(1, 'rgba(120,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, R*2.6, 0, 6.3); ctx.fill();
  }

  ctx.fillStyle = 'rgba(0,0,0,.4)';
  ctx.beginPath(); ctx.ellipse(0, R*0.9 - bob, R*(ART_SHADOW[k] || 1), R*0.36, 0, 0, 6.3); ctx.fill();

  ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
  (MONSTER_ART[k] || MONSTER_ART.boar)(R, t, now, m.wob, fine);
  ctx.globalAlpha = 1; ctx.lineCap = 'butt'; ctx.lineJoin = 'miter'; ctx.setLineDash([]);

  if (m.king) drawCrown(0, -top - 4, s);

  const near = Math.hypot(m.x - player.x, m.y - player.y) < 360;
  if (m.hp < m.maxHp || (m.king && near)) {
    const w = Math.max(R*2.2, 36), h = m.king ? 5 : 3.4;
    const yy = -top - (m.king ? 24 : 9);
    ctx.fillStyle = 'rgba(0,0,0,.65)';
    ctx.fillRect(-w/2, yy, w, h);
    ctx.fillStyle = m.king ? '#d24b3a' : '#b8503c';
    ctx.fillRect(-w/2, yy, w * Math.max(0, m.hp/m.maxHp), h);
    ctx.strokeStyle = m.king ? 'rgba(255,190,120,.85)' : 'rgba(0,0,0,.5)';
    ctx.lineWidth = m.king ? 1 : .6;
    ctx.strokeRect(-w/2, yy, w, h);
  }
  if (m.king && near) {
    ctx.font = '600 11px Hahmlet, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd9a0';
    ctx.shadowColor = 'rgba(0,0,0,.9)'; ctx.shadowBlur = 5;
    ctx.fillText(t.name + '왕', 0, -top - 28);
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}
