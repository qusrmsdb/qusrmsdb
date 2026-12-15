/* ==============================================================
   render-monsters.js — 몬스터 15종 + 왕 몬스터 (구역 테마 오라 → 몸체)  ·  다크 판타지 리디자인
   (게임 규칙 없이 "모양"만 담당. 몸집 크기·체력 등 수치는 world.js / config.js)

   그림 규칙: 각 몬스터는 MONSTER_ART[key](R, t, now, ph, fine) 하나가 그린다.
     R    = 몬스터 반지름(px) — 모든 좌표를 R 의 배수로 써서 일반/왕(2배) 모두 같은 모양
     t    = world.js TYPES 항목 (body · dark · eye 색)
     now  = performance.now(), ph = 몬스터별 위상(m.wob) — 숨쉬기·깜박임이 서로 어긋나게
     fine = 세부 묘사 on/off (화면을 50~70%로 축소하면 자동으로 꺼서 가볍게)
   새 몬스터를 추가하면: ① world.js TYPES 에 key 추가(+ config.js 구역 배열 · render-ground.js THEME) ② 여기 MONSTER_ART 에 같은 key 함수 추가
                        ③ 아래 ART_TOP(머리 위 높이)·ART_SHADOW(그림자 폭) 에 값 추가
   ============================================================== */
"use strict";

/* 몬스터 머리 꼭대기 높이(R 배수) — 체력바·왕관 위치용 / 바닥 그림자 가로 폭(R 배수) */
const ART_TOP    = { slime:1.05, boar:1.45, wolf:1.35, goblin:1.1, skeleton:1.3, zombie:1.3, lizardman:1.7, orc:1.3, troll:1.25, ogre:1.3, golem:1.35, gargoyle:1.7, lich:1.8, demon:1.4, dragon:1.75 };
const ART_SHADOW = { slime:1.1, boar:1.15, wolf:1.15, goblin:1.0, skeleton:.95, zombie:1.0, lizardman:1.2, orc:1.1, troll:1.2, ogre:1.25, golem:1.15, gargoyle:1.2, lich:1.3, demon:1.3, dragon:1.5 };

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

  /* 불꽃/영혼불: (x, y) 바닥에서 위로 솟는 겹겹의 방울. c0 = 바깥 겹, cm = 가운데 겹(생략하면 c1), c1 = 속 겹 */
  function flame(x, y, s, p, c0, c1, cm){
    for (let k = 0; k < 3; k++) {
      const f = 1 - k * .28, w = s * f, h = s * 1.7 * f * (1 + .15 * Math.sin(p + k * 2));
      ctx.beginPath(); ctx.moveTo(x - w * .5, y); ctx.quadraticCurveTo(x - w * .6, y - h * .5, x + Math.sin(p + k) * w * .25, y - h); ctx.quadraticCurveTo(x + w * .6, y - h * .5, x + w * .5, y); ctx.closePath();
      ctx.fillStyle = k === 0 ? c0 : (k === 1 ? (cm || c1) : c1); ctx.globalAlpha = k === 2 ? .95 : .8; ctx.fill(); ctx.globalAlpha = 1;
    }
  }

  const art = {};

  /* ───────── 2구역 · 썩은 숲 — 광폭 멧돼지: 곰팡이가 자라난 썩은 몸, 핏빛 엄니 ───────── */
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

  /* ───────── 1구역 · 독 늪 — 독 슬라임: 용해된 해골이 비치는 맹독 점액 ───────── */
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

  /* ───────── 4구역 · 고블린 소굴 — 고블린: 누더기 두건, 뼈 목걸이, 녹슨 톱날 단검 ───────── */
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

  /* ───────── 5구역 · 망자의 묘지 — 스켈레톤: 금 간 두개골, 푸른 영혼불, 부러진 녹슨 검 ───────── */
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

  /* ───────── 8구역 · 핏빛 황무지 — 오크: 철가시 어깨갑옷, 전쟁 문양, 피 묻은 도끼칼 ───────── */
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

  /* ───────── 9구역 · 무너진 폐허 — 트롤: 이끼 낀 돌피부, 보랏빛 재생 균열, 부서진 기둥 몽둥이 ───────── */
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

  /* ───────── 11구역 · 골렘 광산 — 골렘: 각진 바위 몸, 이글거리는 용암 균열, 호박빛 광석 결정 ───────── */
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

  /* ───────── 12구역 · 저주받은 첨탑 — 가고일: 박쥐 날개, 휘어진 뿔, 붉게 새겨진 저주 문양 ───────── */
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

  /* ───────── 15구역 · 화산 용둥지 — 드래곤: 용암이 흐르는 비늘, 불타는 눈, 휘어진 뿔, 가죽 날개 ───────── */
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

  /* ───────── 3구역 · 달빛 설원 — 서리 늑대: 서리 맺힌 잿빛 갈기, 흉터 난 눈, 드러낸 송곳니 ───────── */
  art.wolf = (R, t, now, ph, fine) => {
    const sw = Math.sin(now / 650 + ph), jaw = R * (.05 + .05 * (.5 + .5 * Math.sin(now / 380 + ph))), ice = '#c4ecff';
    // 휘날리는 꼬리 (끝에 서리)
    const tx = 1.35 * R + sw * R * .1;
    ctx.beginPath(); ctx.moveTo(.5 * R, .72 * R); ctx.quadraticCurveTo(1.55 * R, .65 * R, tx, -.15 * R); ctx.quadraticCurveTo(1.05 * R, .3 * R, .32 * R, .92 * R); ctx.closePath();
    F(lin(-.2 * R, .9 * R, '#8a94a2', t.dark)); ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = ice; poly([tx, -.15 * R, tx - .2 * R, .1 * R, tx + .1 * R, .12 * R]); ctx.fill();
    // 등줄기 가시털
    ctx.fillStyle = '#2b3038';
    for (const [bx, tx2, ty] of [[-.8, -1.1, -.5], [-.55, -.85, -1.0], [-.25, -.4, -1.25], [.1, .1, -1.3], [.45, .55, -1.2], [.75, 1.0, -.85]]) { poly([(bx - .15) * R, -.1 * R, tx2 * R, ty * R, (bx + .15) * R, -.1 * R]); ctx.fill(); }
    // 몸통 · 앞다리 · 발톱
    ell(0, .42 * R, 1.0 * R, .66 * R); F(lin(-.3 * R, 1.0 * R, '#707a88', t.dark)); ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 1.2; ctx.stroke();
    both(() => { ctx.beginPath(); ctx.moveTo(.3 * R, .45 * R); ctx.lineTo(.72 * R, .4 * R); ctx.lineTo(.68 * R, .9 * R); ctx.lineTo(.36 * R, .9 * R); ctx.closePath(); F(lin(.4 * R, .95 * R, '#5d6572', t.dark));
                 ell(.52 * R, .94 * R, .24 * R, .1 * R); F('#1c2026');
                 ctx.fillStyle = '#ece7d8'; for (let i = -1; i <= 1; i++) { const x = (.52 + i * .13) * R; poly([x - .035 * R, .98 * R, x + .035 * R, .98 * R, x, 1.1 * R]); ctx.fill(); } });
    // 목 갈기 (들쭉날쭉한 털뭉치)
    ctx.beginPath();
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, rr = (i % 2 ? .8 : 1.1) * R + Math.sin(now / 520 + i * 1.7 + ph) * R * .02, x = Math.cos(a) * rr * 1.05, y = -.2 * R + Math.sin(a) * rr * .88; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    ctx.closePath(); F(rad(0, -.2 * R, R * .3, R * 1.1, [[0, '#c4cfdc'], [1, '#6c7684']])); ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 1; ctx.stroke();
    // 어깨의 서리 결정
    both(() => { ctx.globalAlpha = .85; poly([.66 * R, -.62 * R, .78 * R, -.98 * R, .9 * R, -.6 * R]); F(ice); poly([.9 * R, -.5 * R, 1.08 * R, -.74 * R, 1.06 * R, -.38 * R]); F('#9ed8f4'); ctx.globalAlpha = 1; });
    // 귀 (한쪽은 찢김)
    both((s) => { poly([.22 * R, -.66 * R, .6 * R, -1.3 * R, .78 * R, -.5 * R]); F(lin(-1.3 * R, -.5 * R, '#5a626e', '#2a2f36'));
                  poly([.3 * R, -.66 * R, .58 * R, -1.08 * R, .68 * R, -.55 * R]); F('#7a3a40');
                  if (s < 0) { poly([.5 * R, -1.1 * R, .6 * R, -.9 * R, .66 * R, -1.04 * R]); F('#4a525e'); } });
    // 머리
    ctx.beginPath(); ctx.moveTo(-.58 * R, -.52 * R); ctx.quadraticCurveTo(-.8 * R, -.1 * R, -.34 * R, .36 * R); ctx.quadraticCurveTo(0, .56 * R, .34 * R, .36 * R);
    ctx.quadraticCurveTo(.8 * R, -.1 * R, .58 * R, -.52 * R); ctx.quadraticCurveTo(0, -.78 * R, -.58 * R, -.52 * R); ctx.closePath();
    F(lin(-.7 * R, .5 * R, '#8a94a2', '#4b535f')); ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 1.2; ctx.stroke();
    ell(0, -.4 * R, .1 * R, .26 * R); F('rgba(225,235,245,.28)');
    // 주둥이 · 코
    ell(0, .16 * R, .3 * R, .24 * R); F(lin(-.1 * R, .4 * R, '#c3ccd8', '#8a94a2'));
    ctx.fillStyle = '#0c0e12'; poly([-.13 * R, .03 * R, .13 * R, .03 * R, 0, .2 * R]); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.5)'; ell(-.04 * R, .06 * R, .03 * R, .015 * R); ctx.fill();
    // 으르렁대는 입 + 송곳니 + 혀
    ctx.fillStyle = '#16080a'; poly([-.27 * R, .3 * R, .27 * R, .3 * R, .21 * R, .56 * R + jaw, -.21 * R, .56 * R + jaw]); ctx.fill();
    ell(0, .5 * R + jaw * .7, .1 * R, .05 * R + jaw * .25); F('#b02a3a');
    ctx.fillStyle = '#f4f0e2';
    for (const x of [-.2, .2]) { poly([(x - .05) * R, .3 * R, (x + .05) * R, .3 * R, x * R, .5 * R + jaw * .4]); ctx.fill(); poly([(x * .6 - .04) * R, .56 * R + jaw, (x * .6 + .04) * R, .56 * R + jaw, x * .6 * R, .4 * R + jaw * .7]); ctx.fill(); }
    for (const x of [-.1, 0, .1]) { poly([(x - .03) * R, .3 * R, (x + .03) * R, .3 * R, x * R, .4 * R]); ctx.fill(); }
    // 찌푸린 눈 · 가로지르는 흉터
    ctx.fillStyle = 'rgba(8,10,14,.72)'; poly([-.56 * R, -.3 * R, -.08 * R, -.2 * R, -.1 * R, -.42 * R, -.5 * R, -.52 * R]); ctx.fill(); poly([.56 * R, -.3 * R, .08 * R, -.2 * R, .1 * R, -.42 * R, .5 * R, -.52 * R]); ctx.fill();
    eye(-.28 * R, -.26 * R, .12 * R, .065 * R, t.eye, .4, .85 + .15 * Math.sin(now / 300 + ph)); eye(.28 * R, -.26 * R, .12 * R, .065 * R, t.eye, -.4, .85 + .15 * Math.sin(now / 300 + ph + 1));
    ctx.fillStyle = '#10130a'; ell(-.28 * R, -.26 * R, .018 * R, .055 * R, .4); ctx.fill(); ell(.28 * R, -.26 * R, .018 * R, .055 * R, -.4); ctx.fill();
    ctx.strokeStyle = 'rgba(236,200,200,.85)'; ctx.lineWidth = Math.max(1, R * .05); ctx.lineCap = 'round'; line(-.5 * R, -.52 * R, -.18 * R, -.02 * R); ctx.stroke();
    ctx.lineWidth = Math.max(.8, R * .03); for (let i = 0; i < 3; i++) { const x = (-.44 + i * .1) * R, y = (-.42 + i * .17) * R; line(x - .04 * R, y - .03 * R, x + .04 * R, y + .03 * R); ctx.stroke(); }
    // 서리 입김 · 눈송이
    for (let i = 0; i < 3; i++) { const fr = ((now / 1100) + ph + i * .33) % 1; ctx.globalAlpha = (1 - fr) * .45; circ((i - 1) * .22 * R + Math.sin(fr * 6 + i) * R * .05, .62 * R + jaw - fr * .5 * R, R * (.06 + fr * .14)); F('#dff4ff'); ctx.globalAlpha = 1; }
    if (fine) for (let i = 0; i < 4; i++) { const fr = ((now / 2200) + ph * .4 + i * .25) % 1; ctx.globalAlpha = Math.sin(fr * 3.14); circ(Math.sin(i * 2.1 + ph) * R * 1.1, -1.2 * R + fr * 2.0 * R, R * .028); F('#ffffff'); ctx.globalAlpha = 1; }
  };

  /* ───────── 6구역 · 역병의 마을 — 좀비: 썩은 살갗, 늘어진 턱, 못 박힌 판자, 피어오르는 독기 ───────── */
  art.zombie = (R, t, now, ph, fine) => {
    const sw = Math.sin(now / 700 + ph), jaw = R * (.12 + .05 * Math.sin(now / 420 + ph)), skin = '#6e8858', skinD = '#3a4a30';
    ctx.save(); ctx.translate(0, .95 * R); ctx.rotate(sw * .04); ctx.translate(0, -.95 * R);          // 비틀비틀 흔들림
    // 독기
    for (let i = 0; i < 3; i++) { const fr = ((now / 1700) + ph + i * .34) % 1; ctx.globalAlpha = (1 - fr) * .3; circ((i - 1) * .55 * R + Math.sin(fr * 5 + i) * R * .1, .3 * R - fr * 1.3 * R, R * (.12 + fr * .22)); F('#9bd060'); ctx.globalAlpha = 1; }
    // 다리 (너덜한 바지, 맨발)
    both(() => { poly([.12 * R, .5 * R, .5 * R, .5 * R, .46 * R, 1.0 * R, .18 * R, 1.0 * R]); F(lin(.5 * R, 1.0 * R, '#4a4030', '#241e14'));
                 ell(.33 * R, 1.0 * R, .24 * R, .1 * R); F(skinD); ctx.fillStyle = '#c9c2a0'; for (let i = 0; i < 3; i++) { circ((.2 + i * .12) * R, 1.06 * R, R * .035); ctx.fill(); } });
    // 몸통 (찢어진 셔츠)
    const hem = [.62, .86, .66, .9, .64, .84, .7];
    ctx.beginPath(); ctx.moveTo(-.68 * R, -.12 * R); ctx.lineTo(.68 * R, -.12 * R);
    for (let i = 0; i <= 6; i++) ctx.lineTo((.74 - i * .247) * R, hem[i] * R + Math.sin(now / 500 + i + ph) * R * .02);
    ctx.closePath(); F(lin(-.1 * R, .9 * R, '#6a5a3e', '#2e2618')); ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = 'rgba(80,20,14,.5)'; ell(.3 * R, .5 * R, .2 * R, .14 * R, .4); ctx.fill(); ell(-.45 * R, .1 * R, .12 * R, .09 * R); ctx.fill();            // 핏자국
    // 뜯겨 열린 가슴 + 드러난 갈비뼈
    ell(-.18 * R, .28 * R, .3 * R, .24 * R, -.2); F('#2a0e0c');
    ctx.strokeStyle = '#cfc7a8'; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1, R * .05); for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(-.18 * R, .12 * R + i * .1 * R, .2 * R, .4, 2.7); ctx.stroke(); }
    ctx.globalAlpha = .35 + .15 * Math.sin(now / 400 + ph); ell(-.18 * R, .3 * R, .2 * R, .16 * R); F('#7dff4a'); ctx.globalAlpha = 1;
    // 왼팔: 앞으로 뻗은 팔
    ctx.lineCap = 'round'; ctx.strokeStyle = skinD; ctx.lineWidth = Math.max(3, R * .3); line(-.62 * R, -.02 * R, -1.1 * R, .5 * R + sw * R * .04); ctx.stroke();
    ctx.strokeStyle = skin; ctx.lineWidth = Math.max(2.4, R * .22); line(-.62 * R, -.02 * R, -1.1 * R, .5 * R + sw * R * .04); ctx.stroke();
    circ(-1.14 * R, .54 * R + sw * R * .04, R * .15); F('#5c7448'); ctx.strokeStyle = '#3a4a30'; ctx.lineWidth = Math.max(1, R * .05); for (const a of [.5, 1.1, 1.7]) { line(-1.14 * R, .54 * R + sw * R * .04, (-1.14 + Math.cos(a) * .24) * R, (.54 + Math.sin(a) * .24) * R + sw * R * .04); ctx.stroke(); }
    ctx.fillStyle = '#4a4030'; ell(-.7 * R, -.06 * R, .3 * R, .18 * R, .5); ctx.fill();                                                                       // 찢어진 소매
    // 오른팔: 부러진 뼈가 튀어나온 팔 + 못 박힌 판자
    ctx.strokeStyle = skinD; ctx.lineWidth = Math.max(3, R * .3); line(.62 * R, -.02 * R, 1.0 * R, .3 * R); ctx.stroke();
    ctx.strokeStyle = skin; ctx.lineWidth = Math.max(2.4, R * .22); line(.62 * R, -.02 * R, 1.0 * R, .3 * R); ctx.stroke();
    ctx.strokeStyle = '#e4dcc0'; ctx.lineWidth = Math.max(1.6, R * .1); line(1.0 * R, .3 * R, 1.14 * R, .62 * R); ctx.stroke(); circ(1.0 * R, .3 * R, R * .1); F('#8a1a14');
    ctx.save(); ctx.translate(1.16 * R, .66 * R); ctx.rotate(.3 + sw * .05);
    ctx.fillStyle = lin(-1 * R, .3 * R, '#6a5232', '#3a2a16'); ctx.fillRect(-.1 * R, -1.1 * R, .2 * R, 1.4 * R); ctx.strokeStyle = '#1a1208'; ctx.lineWidth = 1; ctx.strokeRect(-.1 * R, -1.1 * R, .2 * R, 1.4 * R);
    ctx.fillStyle = '#a4aab2'; for (let i = 0; i < 5; i++) { const y = (-1.0 + i * .22) * R, d = i % 2 ? 1 : -1; poly([d * .1 * R, y - .03 * R, d * .1 * R, y + .03 * R, d * .26 * R, y]); ctx.fill(); }
    ctx.fillStyle = 'rgba(110,24,16,.7)'; ctx.fillRect(-.1 * R, -.4 * R, .2 * R, .12 * R); ctx.restore();
    circ(1.16 * R, .66 * R, R * .13); F('#5c7448');
    // 머리: 한쪽으로 기울어짐
    ctx.save(); ctx.translate(0, -.5 * R); ctx.rotate(-.12 + sw * .03);
    ctx.strokeStyle = '#2a2a22'; ctx.lineWidth = Math.max(1, R * .04); for (let i = 0; i < 5; i++) { const x = (-.3 + i * .15) * R; ctx.beginPath(); ctx.moveTo(x, -.46 * R); ctx.quadraticCurveTo(x - .06 * R, -.62 * R, x + (i % 2 ? .08 : -.1) * R, -.7 * R); ctx.stroke(); }   // 듬성한 머리칼
    ell(0, 0, .5 * R, .54 * R); F(lin(-.55 * R, .5 * R, '#82a06a', skinD)); ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = 'rgba(70,40,70,.35)'; ell(.28 * R, .1 * R, .16 * R, .12 * R, .4); ctx.fill(); ell(-.32 * R, -.28 * R, .12 * R, .09 * R); ctx.fill();                  // 멍 · 부패반점
    ctx.strokeStyle = '#2a1e1a'; ctx.lineWidth = Math.max(1, R * .04); line(-.36 * R, -.34 * R, .3 * R, -.26 * R); ctx.stroke(); for (let i = 0; i < 4; i++) { const x = (-.28 + i * .17) * R, y = (-.33 + i * .02) * R; line(x, y - .05 * R, x + .02 * R, y + .05 * R); ctx.stroke(); }   // 꿰맨 이마
    ctx.fillStyle = '#080c06'; ell(-.2 * R, -.04 * R, .14 * R, .16 * R); ctx.fill(); eye(-.2 * R, -.02 * R, .05 * R, .06 * R, '#a0ff60', 0, .7 + .3 * Math.sin(now / 260 + ph));  // 텅 빈 눈구멍
    circ(.2 * R, -.06 * R, .15 * R); F('#e8e6c8'); ctx.strokeStyle = 'rgba(160,30,24,.7)'; ctx.lineWidth = Math.max(.8, R * .03); for (const a of [.4, 2.2, 3.6, 5.2]) { line(.2 * R + Math.cos(a) * .15 * R, -.06 * R + Math.sin(a) * .15 * R, .2 * R + Math.cos(a) * .06 * R, -.06 * R + Math.sin(a) * .06 * R); ctx.stroke(); }
    ctx.fillStyle = '#3a2a10'; circ(.22 * R, -.04 * R, R * .045); ctx.fill(); ctx.fillStyle = 'rgba(30,40,20,.7)'; poly([.04 * R, -.2 * R, .36 * R, -.22 * R, .36 * R, -.1 * R, .04 * R, -.12 * R]); ctx.fill();   // 처진 눈꺼풀
    ctx.fillStyle = '#1a140e'; poly([-.05 * R, .12 * R, .05 * R, .12 * R, 0, .22 * R]); ctx.fill();                                                                     // 문드러진 코
    ctx.fillStyle = '#12080a'; ell(0, .3 * R + jaw * .45, .27 * R, .08 * R + jaw * .5); ctx.fill();                                                                       // 벌어진 입
    ctx.fillStyle = '#d8d0b0'; for (let i = -2; i <= 2; i++) { if (i === 1) continue; ctx.fillRect(i * .09 * R - .03 * R, .22 * R, .06 * R, .1 * R); } for (let i = -2; i <= 1; i++) ctx.fillRect(i * .1 * R - .03 * R, .3 * R + jaw * .8, .06 * R, .08 * R);
    ell(.04 * R, .42 * R + jaw, .08 * R, .13 * R); F('#7a2a3a');                                                                                                          // 늘어진 혀
    ctx.restore();
    if (fine) for (let i = 0; i < 3; i++) { const a = now / 260 + i * 2.1 + ph; circ(Math.cos(a) * R * .9, -.5 * R + Math.sin(a * 1.3) * R * .4, R * .03); F('#1a1a14'); }   // 파리
    ctx.restore();
  };

  /* ───────── 7구역 · 비늘 사원 — 리자드맨: 주홍빛 목 주름, 뼈 어깨갑옷, 독창과 부족 방패 ───────── */
  art.lizardman = (R, t, now, ph, fine) => {
    const sw = Math.sin(now / 560 + ph), tg = .5 + .5 * Math.sin(now / 260 + ph);
    // 휘감긴 꼬리
    ctx.beginPath(); ctx.moveTo(.3 * R, .5 * R); ctx.quadraticCurveTo(1.3 * R, .4 * R, 1.6 * R + sw * R * .1, .95 * R); ctx.quadraticCurveTo(1.0 * R, 1.02 * R, .3 * R, .96 * R); ctx.closePath();
    F(lin(.4 * R, 1.0 * R, '#3a8a50', t.dark)); ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#d8883a'; for (let i = 0; i < 3; i++) { const x = (.6 + i * .3) * R; poly([x - .08 * R, .52 * R + i * .06 * R, x, .32 * R + i * .1 * R, x + .08 * R, .52 * R + i * .06 * R]); ctx.fill(); }
    // 목 주름(프릴): 머리 뒤로 펼쳐진 부채
    ctx.beginPath(); ctx.moveTo(0, -.5 * R);
    for (let i = 0; i <= 8; i++) { const a = -Math.PI * 1.02 + i * (Math.PI * 1.04 / 8), rr = (i % 2 ? 1.02 : 1.5) * R; ctx.lineTo(Math.cos(a) * rr * 1.05, -.5 * R + Math.sin(a) * rr * .98); }
    ctx.closePath(); F(lin(-2 * R, -.4 * R, '#e8903a', '#8a2a18')); ctx.strokeStyle = '#4a1208'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.strokeStyle = 'rgba(60,10,4,.55)'; ctx.lineWidth = Math.max(.8, R * .03); for (let i = 0; i <= 8; i += 2) { const a = -Math.PI * 1.02 + i * (Math.PI * 1.04 / 8); line(0, -.5 * R, Math.cos(a) * 1.4 * R, -.5 * R + Math.sin(a) * 1.4 * R); ctx.stroke(); }
    // 다리 · 세 갈래 발톱
    both(() => { ell(.4 * R, .7 * R, .3 * R, .34 * R); F(lin(.4 * R, 1.0 * R, '#3f8a54', t.dark));
                 ctx.fillStyle = '#e8e0c0'; for (let i = -1; i <= 1; i++) { const x = (.5 + i * .14) * R; poly([x - .05 * R, .98 * R, x + .05 * R, .98 * R, x + i * .03 * R, 1.12 * R]); ctx.fill(); } });
    // 몸통 + 배 비늘판
    ell(0, .26 * R, .8 * R, .82 * R); F(lin(-.6 * R, 1.0 * R, '#4aa860', t.dark)); ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 1.2; ctx.stroke();
    ell(0, .42 * R, .44 * R, .52 * R); F(lin(-.1 * R, .95 * R, '#e0d894', '#8a7a3a'));
    ctx.strokeStyle = 'rgba(90,70,20,.5)'; ctx.lineWidth = Math.max(1, R * .035); for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(0, (.0 + i * .2) * R, R * (.42 - Math.abs(i - 1.5) * .03), R * .07, 0, .1, 3.04); ctx.stroke(); }
    if (fine) { ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = Math.max(.8, R * .03); for (let r = 0; r < 4; r++) for (const sgn of [-1, 1]) for (let c = 0; c < 2; c++) { const x = sgn * (.54 + c * .12 + (r % 2) * .06) * R, y = (-.05 + r * .22) * R; ctx.beginPath(); ctx.arc(x, y, R * .08, .2, 2.9); ctx.stroke(); } }
    // 뼈 어깨갑옷
    both(() => { ell(.74 * R, -.04 * R, .32 * R, .2 * R, -.3); F(lin(-.3 * R, .2 * R, '#e4dcc0', '#8a8062')); ctx.strokeStyle = '#3a3220'; ctx.lineWidth = 1; ctx.stroke();
                 ctx.fillStyle = '#6a5a38'; for (const [rx, ry] of [[.6, -.06], [.76, -.12], [.9, -.02]]) { circ(rx * R, ry * R, R * .035); ctx.fill(); } });
    // 왼팔 + 부족 방패
    ctx.lineCap = 'round'; ctx.strokeStyle = '#3a8a50'; ctx.lineWidth = Math.max(2.4, R * .2); line(-.72 * R, .05 * R, -.95 * R, .32 * R); ctx.stroke();
    ctx.save(); ctx.translate(-1.02 * R, .36 * R);
    circ(0, 0, .5 * R); F(rad(-.1 * R, -.1 * R, R * .05, R * .55, [[0, '#9a7444'], [1, '#4a3418']])); ctx.strokeStyle = '#241608'; ctx.lineWidth = Math.max(1.6, R * .07); ctx.stroke();
    ctx.strokeStyle = '#c8321e'; ctx.lineWidth = Math.max(1.2, R * .06); ctx.beginPath(); ctx.arc(0, 0, .3 * R, 0.4, 5.4); ctx.stroke(); line(-.34 * R, 0, .34 * R, 0); ctx.stroke(); line(0, -.34 * R, 0, .34 * R); ctx.stroke();
    circ(0, 0, R * .1); F('#9aa0a8'); ctx.strokeStyle = '#2a2c30'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#c8321e'; ell(-.18 * R, -.55 * R, .07 * R, .18 * R, -.3); ctx.fill(); ctx.fillStyle = '#e8c86a'; ell(.0, -.6 * R, .07 * R, .18 * R); ctx.fill(); ctx.fillStyle = '#3aa0a0'; ell(.18 * R, -.55 * R, .07 * R, .18 * R, .3); ctx.fill();   // 깃털 장식
    ctx.restore();
    // 오른팔 + 독창
    ctx.strokeStyle = '#3a8a50'; ctx.lineWidth = Math.max(2.4, R * .2); line(.72 * R, .05 * R, 1.0 * R, .3 * R); ctx.stroke();
    ctx.save(); ctx.translate(1.04 * R, .36 * R); ctx.rotate(.14 + sw * .02);
    ctx.fillStyle = lin(-1.4 * R, 1 * R, '#7a5a34', '#3a2a14'); ctx.fillRect(-.04 * R, -1.3 * R, .08 * R, 2.2 * R);
    poly([0, -1.84 * R, -.15 * R, -1.46 * R, 0, -1.3 * R, .15 * R, -1.46 * R]); F(lin(-1.9 * R, -1.3 * R, '#c8e8a0', '#4a8a2a')); ctx.strokeStyle = '#1e3a10'; ctx.lineWidth = 1; ctx.stroke();
    ctx.strokeStyle = 'rgba(190,255,120,.5)'; line(0, -1.8 * R, 0, -1.4 * R); ctx.stroke(); ctx.fillStyle = '#9aff4a'; ctx.globalAlpha = .5 + tg * .4; circ(.02 * R, -1.1 * R + tg * .12 * R, R * .04); ctx.fill(); ctx.globalAlpha = 1;     // 독 방울
    ctx.fillStyle = '#c8321e'; poly([-.04 * R, -1.28 * R, -.2 * R, -1.1 * R, -.04 * R, -1.16 * R]); ctx.fill(); poly([.04 * R, -1.28 * R, .2 * R, -1.1 * R, .04 * R, -1.16 * R]); ctx.fill();
    circ(0, .14 * R, R * .13); F('#3f8a54'); ctx.restore();
    // 머리: 길쭉한 주둥이, 금빛 세로눈동자, 날름이는 혀
    both(() => { poly([.34 * R, -.86 * R, .5 * R, -1.24 * R, .46 * R, -.78 * R]); F('#e4dcc0'); poly([.46 * R, -.48 * R, .92 * R, -.62 * R, .5 * R, -.2 * R]); F('#c8501e'); });
    ell(0, -.56 * R, .5 * R, .42 * R); F(lin(-1.0 * R, -.1 * R, '#58b870', '#2a6a3a')); ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 1.2; ctx.stroke();
    ell(0, -.2 * R, .32 * R, .3 * R); F(lin(-.5 * R, .1 * R, '#6ac880', '#3a8a50')); ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.stroke();
    ctx.fillStyle = 'rgba(10,36,16,.75)'; poly([-.54 * R, -.58 * R, -.1 * R, -.52 * R, -.12 * R, -.74 * R, -.5 * R, -.82 * R]); ctx.fill(); poly([.54 * R, -.58 * R, .1 * R, -.52 * R, .12 * R, -.74 * R, .5 * R, -.82 * R]); ctx.fill();
    eye(-.3 * R, -.62 * R, .13 * R, .1 * R, t.eye, .2, .85 + .15 * Math.sin(now / 340 + ph)); eye(.3 * R, -.62 * R, .13 * R, .1 * R, t.eye, -.2, .85 + .15 * Math.sin(now / 340 + ph + 1));
    ctx.fillStyle = '#10200a'; ell(-.3 * R, -.62 * R, .022 * R, .09 * R); ctx.fill(); ell(.3 * R, -.62 * R, .022 * R, .09 * R); ctx.fill();
    ctx.fillStyle = '#0a2410'; ell(-.1 * R, -.3 * R, .045 * R, .03 * R, .4); ctx.fill(); ell(.1 * R, -.3 * R, .045 * R, .03 * R, -.4); ctx.fill();
    ctx.strokeStyle = '#0a2410'; ctx.lineWidth = Math.max(1, R * .05); ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-.28 * R, -.08 * R); for (let i = 1; i <= 6; i++) ctx.lineTo((-.28 + i * .093) * R, (-.08 + (i % 2 ? .05 : 0)) * R); ctx.stroke();
    ctx.fillStyle = '#f2ecd0'; for (let i = 0; i < 5; i++) { const x = (-.22 + i * .11) * R; poly([x - .03 * R, -.07 * R, x + .03 * R, -.07 * R, x, .03 * R]); ctx.fill(); }
    const tl = (.18 + tg * .2) * R; ctx.strokeStyle = '#d8284a'; ctx.lineWidth = Math.max(1, R * .045); ctx.lineCap = 'round'; line(0, -.05 * R, 0, .05 * R + tl * .5); ctx.stroke(); line(0, .05 * R + tl * .5, -.07 * R, .05 * R + tl); ctx.stroke(); line(0, .05 * R + tl * .5, .07 * R, .05 * R + tl); ctx.stroke();
  };

  /* ───────── 10구역 · 식인 고개 — 오우거: 부푼 배, 부러진 외뿔, 가시 목줄, 사슬 달린 철퇴 ───────── */
  art.ogre = (R, t, now, ph, fine) => {
    const br = Math.sin(now / 560 + ph) * R * .03, sw = Math.sin(now / 640 + ph), skin = '#a08a5a';
    // 다리 · 가죽 장화
    both(() => { ell(.44 * R, .72 * R, .32 * R, .3 * R); F(lin(.4 * R, 1.0 * R, '#8a7448', '#3a2f18'));
                 ell(.5 * R, .97 * R, .32 * R, .13 * R); F('#2a1e12'); ctx.strokeStyle = '#120c06'; ctx.lineWidth = 1; ctx.stroke(); });
    // 몸통: 부푼 배
    ell(0, .26 * R + br, 1.06 * R, .94 * R); F(lin(-.6 * R, 1.1 * R, skin, '#4a3c20')); ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.strokeStyle = 'rgba(60,20,12,.55)'; ctx.lineWidth = Math.max(1, R * .045); ctx.lineCap = 'round'; line(-.5 * R, .0, -.2 * R, .4 * R); ctx.stroke(); line(-.4 * R, -.04 * R, -.32 * R, .22 * R); ctx.stroke(); line(.34 * R, .08 * R, .56 * R, .36 * R); ctx.stroke();   // 흉터
    ctx.fillStyle = 'rgba(40,24,10,.6)'; ell(.05 * R, .4 * R, .06 * R, .045 * R); ctx.fill();                                                                                                       // 배꼽
    if (fine) { ctx.fillStyle = 'rgba(40,28,12,.3)'; for (const [wx, wy] of [[-.62, .5], [.6, .52], [-.2, .74], [.3, .78]]) { circ(wx * R, wy * R, R * .03); ctx.fill(); } }
    // 허리띠 · 해골 버클 · 누더기 가죽 천
    poly([-.56 * R, .66 * R, .56 * R, .66 * R, .5 * R, 1.0 * R, .24 * R, .86 * R, 0, 1.02 * R, -.24 * R, .86 * R, -.5 * R, 1.0 * R]); F(lin(.66 * R, 1.0 * R, '#6a4a2a', '#2e1e10'));
    poly([-.9 * R, .56 * R, .9 * R, .56 * R, .9 * R, .72 * R, -.9 * R, .72 * R]); F('#3a2614'); ctx.strokeStyle = '#120a04'; ctx.lineWidth = 1; ctx.stroke();
    ell(0, .64 * R, .13 * R, .12 * R); F('#e4dcc0'); ctx.fillStyle = '#1a1208'; ell(-.045 * R, .63 * R, .03 * R, .035 * R); ctx.fill(); ell(.045 * R, .63 * R, .03 * R, .035 * R); ctx.fill();
    // 어깨 · 팔 · 주먹 (왼팔엔 철퇴 사슬)
    both((s) => { circ(.92 * R, -.04 * R, .4 * R); F(lin(-.5 * R, .4 * R, '#b09a68', '#4a3c20')); ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 1; ctx.stroke();
                  circ(1.04 * R, .54 * R, .3 * R); F(lin(.3 * R, .9 * R, '#a08a5a', '#3a2f18'));
                  ctx.strokeStyle = '#4a4e56'; ctx.lineWidth = Math.max(1.6, R * .09); ell(1.02 * R, .32 * R, .27 * R, .08 * R, .1); ctx.stroke();                                                        // 쇠 팔찌
                  ctx.fillStyle = 'rgba(0,0,0,.35)'; for (const kx of [.94, 1.04, 1.14]) { circ(kx * R, .62 * R, R * .045); ctx.fill(); } });
    // 철구 + 사슬 (왼손에서 늘어져 흔들림)
    const bx = -1.36 * R + sw * R * .14, by = 1.04 * R, hx = -1.04 * R, hy = .6 * R;
    for (let i = 1; i <= 5; i++) { const f = i / 6; ctx.strokeStyle = '#8a8e96'; ctx.lineWidth = Math.max(1.4, R * .06); ell(hx + (bx - hx) * f, hy + (by - hy) * f, R * .08, R * .05, i % 2 ? .9 : -.4); ctx.stroke(); }
    ctx.fillStyle = '#7a7e86'; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; poly([bx + Math.cos(a - .22) * R * .3, by + Math.sin(a - .22) * R * .3, bx + Math.cos(a) * R * .5, by + Math.sin(a) * R * .5, bx + Math.cos(a + .22) * R * .3, by + Math.sin(a + .22) * R * .3]); ctx.fill(); }
    circ(bx, by, R * .3); F(rad(bx - R * .1, by - R * .1, R * .03, R * .34, [[0, '#a8acb4'], [1, '#2a2c32']])); ctx.strokeStyle = '#101216'; ctx.lineWidth = 1; ctx.stroke();
    // 가시 목줄
    ctx.strokeStyle = '#5a5e66'; ctx.lineWidth = Math.max(2, R * .12); ctx.beginPath(); ctx.ellipse(0, -.08 * R, R * .52, R * .16, 0, .05, 3.09); ctx.stroke();
    ctx.fillStyle = '#9a9ea6'; for (let i = 0; i < 6; i++) { const a = .3 + i * .5, x = Math.cos(a) * R * .52, y = -.08 * R + Math.sin(a) * R * .16; poly([x - .05 * R, y - .01 * R, x + .05 * R, y - .01 * R, x, y + .14 * R]); ctx.fill(); }
    // 머리: 어깨에 파묻힌 작은 머리, 부러진 외뿔
    both(() => { poly([.4 * R, -.52 * R, .98 * R, -.7 * R, .6 * R, -.2 * R]); F('#7a6640'); poly([.48 * R, -.5 * R, .84 * R, -.62 * R, .6 * R, -.3 * R]); F('#4a2a22'); });
    ell(0, -.44 * R, .5 * R, .46 * R); F(lin(-.9 * R, .1 * R, '#b8a470', '#5a4a2a')); ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 1.2; ctx.stroke();
    poly([-.13 * R, -.8 * R, -.06 * R, -1.22 * R, .08 * R, -1.18 * R, .15 * R, -.8 * R]); F(lin(-1.2 * R, -.8 * R, '#d8cca4', '#6a5a38')); ctx.strokeStyle = '#2a2010'; ctx.lineWidth = 1; ctx.stroke();
    ctx.strokeStyle = 'rgba(60,40,16,.7)'; line(-.1 * R, -.98 * R, .1 * R, -.94 * R); ctx.stroke();
    ctx.fillStyle = 'rgba(20,12,6,.7)'; poly([-.5 * R, -.42 * R, -.04 * R, -.34 * R, -.04 * R, -.56 * R, -.44 * R, -.66 * R]); ctx.fill(); poly([.5 * R, -.42 * R, .04 * R, -.34 * R, .04 * R, -.56 * R, .44 * R, -.66 * R]); ctx.fill();   // 두툼한 눈두덩
    eye(-.22 * R, -.46 * R, .11 * R, .08 * R, t.eye, .1, .85 + .15 * Math.sin(now / 320 + ph)); eye(.22 * R, -.46 * R, .065 * R, .05 * R, t.eye, -.1, .85 + .15 * Math.sin(now / 320 + ph + 1));
    circ(0, -.26 * R, .15 * R); F(lin(-.4 * R, -.1 * R, '#c8b480', '#8a7448')); ctx.fillStyle = '#2a1a0c'; ell(-.06 * R, -.2 * R, .035 * R, .03 * R); ctx.fill(); ell(.06 * R, -.2 * R, .035 * R, .03 * R); ctx.fill();   // 주먹코
    ctx.fillStyle = '#16080a'; ell(0, -.04 * R, .34 * R, .11 * R); ctx.fill();
    both(() => { poly([.18 * R, -.02 * R, .3 * R, .0, .27 * R, -.4 * R]); F('#efe6c8'); ctx.strokeStyle = '#4a3a1a'; ctx.lineWidth = 1; ctx.stroke(); });   // 위로 솟은 아래 엄니
    ctx.fillStyle = '#d8cca4'; for (const x of [-.12, -.02, .08]) { poly([(x - .03) * R, -.08 * R, (x + .03) * R, -.08 * R, (x + .005) * R, .0]); ctx.fill(); }
    ctx.strokeStyle = 'rgba(220,230,200,.5)'; ctx.lineWidth = Math.max(1, R * .035); ctx.beginPath(); ctx.moveTo(-.2 * R, .04 * R); ctx.quadraticCurveTo(-.2 * R + sw * R * .02, .2 * R, -.16 * R, .3 * R + Math.abs(sw) * R * .06); ctx.stroke();   // 침
  };

  /* ───────── 13구역 · 죽음의 서고 — 리치: 룬 마법진 위에 떠 있는 해골 왕, 영혼불, 생명함 ───────── */
  art.lich = (R, t, now, ph, fine) => {
    const hov = Math.sin(now / 700 + ph) * R * .07, sw = Math.sin(now / 800 + ph), fl = .8 + .2 * Math.sin(now / 150 + ph * 3), pul = .6 + .4 * Math.sin(now / 480 + ph), bone = '#dcd8c4', boneD = '#8a8672';
    // 바닥의 룬 마법진 (천천히 회전)
    ctx.save(); ctx.translate(0, .96 * R); ctx.scale(1, .3); ctx.rotate(now / 2600 + ph);
    ctx.globalAlpha = .22; circ(0, 0, 1.25 * R); F('#6a64ff'); ctx.globalAlpha = .85; ctx.strokeStyle = '#8f8aff'; ctx.lineWidth = Math.max(1.6, R * .06);
    circ(0, 0, 1.2 * R); ctx.stroke(); circ(0, 0, .86 * R); ctx.stroke(); ctx.lineWidth = Math.max(1.2, R * .045);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; line(Math.cos(a) * .86 * R, Math.sin(a) * .86 * R, Math.cos(a) * 1.2 * R, Math.sin(a) * 1.2 * R); ctx.stroke(); }
    for (let k = 0; k < 2; k++) { ctx.beginPath(); for (let i = 0; i < 3; i++) { const a = k * Math.PI / 3 + i * TAU / 3; const x = Math.cos(a) * .8 * R, y = Math.sin(a) * .8 * R; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.closePath(); ctx.stroke(); }
    ctx.globalAlpha = 1; ctx.restore();
    ctx.save(); ctx.translate(0, hov);
    // 해골 지팡이 (왼쪽)
    ctx.save(); ctx.translate(-1.08 * R, 0); ctx.rotate(-.05 + sw * .02);
    ctx.fillStyle = lin(-1.2 * R, 1 * R, '#3a2c44', '#161020'); ctx.fillRect(-.045 * R, -1.1 * R, .09 * R, 2.1 * R);
    ctx.strokeStyle = '#6a5a7a'; ctx.lineWidth = Math.max(1.4, R * .06); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-.2 * R, -1.5 * R); ctx.quadraticCurveTo(-.3 * R, -1.0 * R, 0, -1.0 * R); ctx.quadraticCurveTo(.3 * R, -1.0 * R, .2 * R, -1.5 * R); ctx.stroke();
    ctx.globalAlpha = .45 * pul; circ(0, -1.34 * R, R * .3); F('#7affd9'); ctx.globalAlpha = 1; circ(0, -1.34 * R, R * .17); F(rad(0, -1.34 * R, 1, R * .17, [[0, '#eafff8'], [1, '#2ad0a0']])); ctx.restore();
    // 누더기 로브 (아래가 찢겨 떠다님)
    ctx.beginPath(); ctx.moveTo(-.7 * R, -.1 * R); ctx.lineTo(.7 * R, -.1 * R);
    const hm = [.9, 1.15, .95, 1.2, .98, 1.14, .92];
    for (let i = 0; i <= 6; i++) ctx.lineTo((.92 - i * .307) * R + Math.sin(now / 420 + i * 1.3 + ph) * R * .06, hm[i] * R);
    ctx.closePath(); F(lin(-.1 * R, 1.2 * R, '#4a4884', '#0e0d22')); ctx.strokeStyle = 'rgba(110,255,200,.45)'; ctx.lineWidth = Math.max(1, R * .04); ctx.stroke();
    ctx.strokeStyle = 'rgba(110,255,200,.35)'; ctx.lineWidth = Math.max(.8, R * .03); line(0, -.1 * R, 0, 1.0 * R); ctx.stroke();
    if (fine) { ctx.globalAlpha = .5 + .3 * pul; ctx.strokeStyle = '#7affd9'; ctx.lineWidth = Math.max(.8, R * .035); for (const [rx, ry] of [[-.4, .6], [.4, .7], [-.2, .9]]) { circ(rx * R, ry * R, R * .06); ctx.stroke(); line(rx * R - .09 * R, ry * R, rx * R + .09 * R, ry * R); ctx.stroke(); } ctx.globalAlpha = 1; }
    // 어깨 · 소매 · 가슴의 생명함
    both(() => { ell(.66 * R, -.02 * R, .34 * R, .2 * R, -.3); F(lin(-.3 * R, .2 * R, '#5a58a0', '#1e1c42')); ctx.strokeStyle = 'rgba(110,255,200,.5)'; ctx.lineWidth = 1; ctx.stroke(); });
    ctx.globalAlpha = .4 * pul; circ(0, .3 * R, R * .34); F('#7affd9'); ctx.globalAlpha = 1; circ(0, .3 * R, R * .17); F(rad(0, .3 * R, 1, R * .17, [[0, '#eafff8'], [.5, '#5af0b8'], [1, '#0a5a44']])); ctx.strokeStyle = '#2a2640'; ctx.lineWidth = Math.max(1.4, R * .06); ctx.stroke();
    ctx.strokeStyle = '#2a2640'; line(-.18 * R, -.1 * R, -.1 * R, .16 * R); ctx.stroke(); line(.18 * R, -.1 * R, .1 * R, .16 * R); ctx.stroke();
    // 오른손: 뼈 손 + 일렁이는 영혼불
    ctx.strokeStyle = '#2a2850'; ctx.lineWidth = Math.max(3, R * .26); line(.7 * R, -.02 * R, 1.0 * R, .26 * R); ctx.stroke();
    ctx.strokeStyle = bone; ctx.lineWidth = Math.max(1, R * .05); for (const a of [-.6, -.15, .3, .75]) { line(1.02 * R, .28 * R, 1.02 * R + Math.cos(a - 1.2) * R * .26, .28 * R + Math.sin(a - 1.2) * R * .26); ctx.stroke(); } circ(1.02 * R, .3 * R, R * .08); F(bone);
    ctx.globalAlpha = .35 * pul; circ(1.04 * R, -.1 * R, R * .34); F('#7affd9'); ctx.globalAlpha = 1; flame(1.04 * R, .06 * R, R * .3, now / 150 + ph, '#2ad0a0', '#7affd9');
    // 두건 + 두개골
    ctx.beginPath(); ctx.moveTo(-.66 * R, -.14 * R); ctx.quadraticCurveTo(-.78 * R, -1.1 * R, 0, -1.16 * R); ctx.quadraticCurveTo(.78 * R, -1.1 * R, .66 * R, -.14 * R); ctx.quadraticCurveTo(0, .0, -.66 * R, -.14 * R); ctx.closePath();
    F(lin(-1.2 * R, -.1 * R, '#3e3c78', '#12112c')); ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 1.2; ctx.stroke();
    ell(0, -.52 * R, .5 * R, .52 * R); F('#04030c');
    ell(0, -.56 * R, .37 * R, .4 * R); F(lin(-.95 * R, -.2 * R, '#e8e4d0', boneD)); ctx.strokeStyle = 'rgba(20,16,10,.7)'; ctx.lineWidth = 1; ctx.stroke();
    const jw = R * (.02 + .03 * (.5 + .5 * Math.sin(now / 460 + ph)));
    poly([-.22 * R, -.26 * R, -.2 * R, -.1 * R + jw, .2 * R, -.1 * R + jw, .22 * R, -.26 * R]); F(boneD); ctx.strokeStyle = 'rgba(20,16,10,.7)'; ctx.stroke();
    ctx.fillStyle = '#04030a'; ctx.fillRect(-.17 * R, -.27 * R, .34 * R, R * .09 + jw * .5); ctx.fillStyle = bone; for (let i = -2; i <= 2; i++) { ctx.fillRect(i * .07 * R - .022 * R, -.27 * R, .044 * R, .09 * R); ctx.fillRect(i * .07 * R - .022 * R, -.18 * R + jw * .5, .044 * R, .06 * R); }
    ctx.fillStyle = '#04030a'; poly([0, -.42 * R, -.05 * R, -.32 * R, .05 * R, -.32 * R]); ctx.fill();
    ctx.fillStyle = '#04030a'; ell(-.15 * R, -.55 * R, .12 * R, .14 * R, .1); ctx.fill(); ell(.15 * R, -.55 * R, .12 * R, .14 * R, -.1); ctx.fill();
    eye(-.15 * R, -.55 * R, .06 * R, .075 * R, t.eye, 0, fl); eye(.15 * R, -.55 * R, .06 * R, .075 * R, t.eye, 0, fl);
    flame(-.15 * R, -.66 * R, R * .1, now / 130 + ph, '#2ad0a0', '#7affd9'); flame(.15 * R, -.66 * R, R * .1, now / 130 + ph + 1.6, '#2ad0a0', '#7affd9');
    // 가시 왕관 (공중에 뜬 검은 쇠관)
    const cy = -.98 * R;
    poly([-.4 * R, cy + .14 * R, .4 * R, cy + .14 * R, .36 * R, cy, -.36 * R, cy]); F(lin(cy, cy + .14 * R, '#4a4a58', '#14141c')); ctx.strokeStyle = '#08080c'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#2a2a36'; for (const [x, h] of [[-.34, .26], [-.17, .42], [0, .52], [.17, .42], [.34, .26]]) { poly([(x - .08) * R, cy + .01 * R, x * R, cy - h * R, (x + .08) * R, cy + .01 * R]); ctx.fill(); ctx.strokeStyle = '#08080c'; ctx.stroke(); }
    circ(0, cy + .07 * R, R * .05); F('#ff3a5a'); circ(-.2 * R, cy + .07 * R, R * .035); F('#7affd9'); circ(.2 * R, cy + .07 * R, R * .035); F('#7affd9');
    // 떠도는 영혼
    for (let i = 0; i < 3; i++) { const a = now / 900 + i * 2.09 + ph, x = Math.cos(a) * 1.2 * R, y = -.1 * R + Math.sin(a) * .4 * R + Math.sin(a * 2) * R * .08;
      ctx.globalAlpha = .75; ctx.beginPath(); ctx.moveTo(x - Math.sin(a) * R * .3, y - Math.cos(a) * R * .12); ctx.quadraticCurveTo(x, y - R * .07, x + Math.sin(a) * R * .02, y + R * .02); ctx.quadraticCurveTo(x, y + R * .07, x - Math.sin(a) * R * .3, y - Math.cos(a) * R * .12); F('#9affdc'); circ(x, y, R * .06); F('#eafff8'); ctx.globalAlpha = 1; }
    ctx.restore();
  };

  /* ───────── 14구역 · 불타는 지옥문 — 데몬: 굽이친 양뿔, 불붙은 주먹, 가슴의 오망성, 가시 꼬리 ───────── */
  art.demon = (R, t, now, ph, fine) => {
    const flap = Math.sin(now / 420 + ph) * .13, pul = .6 + .4 * Math.sin(now / 380 + ph), sw = Math.sin(now / 520 + ph);
    both(() => batWing(R, 1.0, flap, { m0: '#8a1a2a', m1: '#2a0610', edge: '#14020a', bone: '#c8b090' }));
    // 가시 꼬리 (뒤에서 휘감아 올라옴)
    ctx.strokeStyle = '#4a0c1a'; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(3, R * .16);
    ctx.beginPath(); ctx.moveTo(.4 * R, .8 * R); ctx.bezierCurveTo(1.3 * R, 1.1 * R, 1.9 * R, .5 * R + sw * R * .1, 1.5 * R + sw * R * .08, -.1 * R); ctx.stroke();
    ctx.strokeStyle = '#a82040'; ctx.lineWidth = Math.max(1.8, R * .09); ctx.beginPath(); ctx.moveTo(.4 * R, .8 * R); ctx.bezierCurveTo(1.3 * R, 1.1 * R, 1.9 * R, .5 * R + sw * R * .1, 1.5 * R + sw * R * .08, -.1 * R); ctx.stroke();
    const tx = 1.5 * R + sw * R * .08; poly([tx - .14 * R, -.04 * R, tx, -.4 * R, tx + .14 * R, -.04 * R, tx, .08 * R]); F('#2a0610'); ctx.strokeStyle = '#ff7a3a'; ctx.lineWidth = 1; ctx.stroke();
    // 염소 다리 · 갈라진 발굽
    both(() => { ctx.beginPath(); ctx.moveTo(.2 * R, .5 * R); ctx.quadraticCurveTo(.7 * R, .55 * R, .62 * R, .85 * R); ctx.lineTo(.42 * R, .9 * R); ctx.quadraticCurveTo(.44 * R, .65 * R, .2 * R, .7 * R); ctx.closePath(); F(lin(.5 * R, .95 * R, '#8a1a30', '#2a0610'));
                 poly([.38 * R, .9 * R, .66 * R, .86 * R, .7 * R, 1.04 * R, .56 * R, 1.0 * R, .5 * R, 1.06 * R, .36 * R, 1.02 * R]); F('#14040a'); });
    // 몸통: 근육 · 균열 속 지옥불
    ell(0, .2 * R, .84 * R, .8 * R); F(lin(-.6 * R, 1.0 * R, '#b02444', '#3a0a18')); ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.fillStyle = 'rgba(255,120,120,.15)'; both(() => { ell(.28 * R, -.04 * R, .26 * R, .2 * R, -.2); ctx.fill(); });
    ctx.strokeStyle = 'rgba(20,2,8,.45)'; ctx.lineWidth = Math.max(.8, R * .035); for (let i = 0; i < 3; i++) { line(-.2 * R, (.62 + i * .13) * R, .2 * R, (.62 + i * .13) * R); ctx.stroke(); } 
    ctx.lineJoin = 'round'; for (const [w, a] of [[.09, .25 * pul], [.03, .9 * pul]]) { ctx.strokeStyle = 'rgba(255,170,40,' + a + ')'; ctx.lineWidth = R * w; ctx.beginPath(); ctx.moveTo(-.7 * R, .2 * R); ctx.lineTo(-.5 * R, .42 * R); ctx.lineTo(-.62 * R, .66 * R); ctx.stroke(); ctx.beginPath(); ctx.moveTo(.7 * R, .26 * R); ctx.lineTo(.5 * R, .46 * R); ctx.lineTo(.6 * R, .7 * R); ctx.stroke(); }
    // 가슴의 오망성 (맥동)
    const sx = 0, sy = .46 * R, sr = .27 * R;
    ctx.globalAlpha = .25 * pul; circ(sx, sy, sr * 1.5); F('#ffb02a'); ctx.globalAlpha = .9 * pul + .1; ctx.strokeStyle = '#ffc24a'; ctx.lineWidth = Math.max(1, R * .045);
    circ(sx, sy, sr); ctx.stroke(); ctx.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 4 * Math.PI / 5, x = sx + Math.cos(a) * sr, y = sy + Math.sin(a) * sr; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.closePath(); ctx.stroke(); ctx.globalAlpha = 1;
    // 팔 · 불붙은 주먹
    both(() => { ctx.lineCap = 'round'; ctx.strokeStyle = '#3a0a18'; ctx.lineWidth = Math.max(3.4, R * .34); line(.72 * R, -.12 * R, 1.14 * R, .34 * R); ctx.stroke(); ctx.strokeStyle = '#a82040'; ctx.lineWidth = Math.max(2.6, R * .26); line(.72 * R, -.12 * R, 1.14 * R, .34 * R); ctx.stroke();
                 circ(1.2 * R, .4 * R, .2 * R); F(lin(.2 * R, .6 * R, '#b02444', '#4a0c1a')); ctx.fillStyle = '#14040a'; for (let i = 0; i < 3; i++) { const x = (1.1 + i * .1) * R; poly([x - .04 * R, .52 * R, x + .04 * R, .52 * R, x + .02 * R, .7 * R]); ctx.fill(); } });
    ctx.globalAlpha = .3 * pul; circ(1.2 * R, .22 * R, R * .3); F('#ff7a1a'); circ(-1.2 * R, .22 * R, R * .3); F('#ff7a1a'); ctx.globalAlpha = 1;
    flame(1.2 * R, .26 * R, R * .24, now / 130 + ph, '#ff5a1a', '#ffe27a', '#ffa030'); flame(-1.2 * R, .26 * R, R * .24, now / 130 + ph + 2, '#ff5a1a', '#ffe27a', '#ffa030');
    // 굽이치는 양 뿔 + 뾰족한 귀
    both(() => { poly([.5 * R, -.6 * R, 1.0 * R, -.84 * R, .64 * R, -.3 * R]); F('#7a1630');
                 ctx.beginPath(); ctx.moveTo(.3 * R, -.84 * R); ctx.bezierCurveTo(1.0 * R, -1.3 * R, 1.55 * R, -.85 * R, 1.22 * R, -.3 * R); ctx.bezierCurveTo(1.4 * R, -.74 * R, .95 * R, -1.0 * R, .5 * R, -.7 * R); ctx.closePath();
                 F(lin(-1.3 * R, -.3 * R, '#2a1410', '#d8c09a')); ctx.strokeStyle = '#120503'; ctx.lineWidth = 1; ctx.stroke();
                 ctx.strokeStyle = 'rgba(70,30,14,.6)'; ctx.lineWidth = Math.max(.8, R * .03); for (let i = 0; i < 3; i++) { const x = (.74 + i * .2) * R, y = (-1.0 - Math.sin(i * .9) * .12 + i * .1) * R; line(x, y - .02 * R, x + .02 * R, y + .12 * R); ctx.stroke(); } });
    // 머리
    ell(0, -.5 * R, .58 * R, .52 * R); F(lin(-1.0 * R, .0, '#c02a4c', '#52101e')); ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = 'rgba(14,2,6,.78)'; poly([-.54 * R, -.46 * R, -.06 * R, -.4 * R, -.08 * R, -.62 * R, -.5 * R, -.74 * R]); ctx.fill(); poly([.54 * R, -.46 * R, .06 * R, -.4 * R, .08 * R, -.62 * R, .5 * R, -.74 * R]); ctx.fill();
    eye(-.26 * R, -.5 * R, .14 * R, .085 * R, t.eye, .4, pul + .3); eye(.26 * R, -.5 * R, .14 * R, .085 * R, t.eye, -.4, pul + .3);
    ctx.fillStyle = '#1a0408'; ell(-.26 * R, -.5 * R, .026 * R, .08 * R, .4); ctx.fill(); ell(.26 * R, -.5 * R, .026 * R, .08 * R, -.4); ctx.fill();
    ctx.fillStyle = '#14040a'; ell(-.08 * R, -.3 * R, .04 * R, .03 * R, .5); ctx.fill(); ell(.08 * R, -.3 * R, .04 * R, .03 * R, -.5); ctx.fill();
    // 찢어진 미소 + 송곳니 + 염소수염
    poly([-.1 * R, -.02 * R, .1 * R, -.02 * R, 0, .46 * R]); F('#52101e'); poly([-.06 * R, .0, .06 * R, .0, 0, .3 * R]); F('#2a0610');
    ctx.beginPath(); ctx.moveTo(-.42 * R, -.2 * R); ctx.quadraticCurveTo(0, .16 * R, .42 * R, -.2 * R); ctx.quadraticCurveTo(0, -.06 * R, -.42 * R, -.2 * R); F('#14020a');
    ctx.globalAlpha = .4 * pul; ell(0, -.12 * R, .36 * R, .06 * R); F('#ff7a1a'); ctx.globalAlpha = 1;
    ctx.fillStyle = '#f2ead6'; for (const [x, h] of [[-.3, .14], [-.14, .1], [.14, .1], [.3, .14]]) { poly([(x - .045) * R, -.14 * R, (x + .045) * R, -.14 * R, x * R, (-.14 + h) * R]); ctx.fill(); }
    if (fine) { ctx.strokeStyle = 'rgba(255,200,160,.55)'; ctx.lineWidth = Math.max(1, R * .04); ctx.lineCap = 'round'; line(.34 * R, -.7 * R, .5 * R, -.38 * R); ctx.stroke(); }
    // 피어오르는 불씨
    if (fine) for (let i = 0; i < 5; i++) { const fr = ((now / 1700) + ph * .5 + i * .2) % 1; ctx.globalAlpha = (1 - fr); circ(Math.sin(i * 2.3 + ph) * R * 1.0, .4 * R - fr * 1.9 * R, R * .03); F('#ffb347'); ctx.globalAlpha = 1; }
  };

  return art;
})();

/* ---------- 그리기: 구역 오라 → 몬스터 ---------- */
function drawMonster(m, cx, cy){
  const th = THEME[TYPES.indexOf(m.t)], sx = m.x - cx, sy = m.y - cy, R = m.r * (m.king ? 2.6 : 1.9);
  const al = m.king ? .45 + .15 * Math.sin(performance.now()/260) : .24;
  if (lowSpec) {   // 저사양: 그라데이션 대신 왕만 단색 후광 (일반 몬스터는 생략)
    if (m.king) { ctx.fillStyle = 'rgba(220,30,30,' + al * .5 + ')'; ctx.beginPath(); ctx.arc(sx, sy + m.r*.5, R * .7, 0, 6.3); ctx.fill(); }
  } else {
    const g = ctx.createRadialGradient(sx, sy + m.r*.5, 2, sx, sy + m.r*.5, R);
    g.addColorStop(0, m.king ? 'rgba(220,30,30,' + al + ')' : th.a + al + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy + m.r*.5, R, 0, 6.3); ctx.fill();
  }
  drawMonsterBase(m, cx, cy);
}

function drawMonsterBase(m, cx, cy){
  const sx = m.x - cx, sy = m.y - cy;
  const t = m.t, s = m.king ? 2 : 1, R = m.r, k = t.key;
  const now = performance.now();
  const bob = Math.sin(now/620 + m.wob) * (m.king ? 2.4 : 1.6);
  const fine = zoom >= 0.7 && !lowSpec;                                   // 많이 축소하면 세부 묘사를 생략해 가볍게
  const top = R * (ART_TOP[k] || 1.2);                        // 머리 꼭대기 높이 (체력바·왕관 위치)

  ctx.save();
  ctx.translate(sx, sy + bob);

  if (m.king && !lowSpec) {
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
