/* ==============================================================
   render-monsters-forest.js — 몬스터 그림 · 초원의 숲 (1~3구역)
   (render-monsters.js 를 쪼갠 파일 · 그림 도구 MONSTER_KIT 와 MONSTER_ART 는 render-monsters.js 에 있음 → 그 다음에 로드)
   각 몬스터는 MONSTER_ART[key](R, t, now, ph, fine) 하나가 그립니다. 새 몬스터는 해당 맵 파일에 같은 방식으로 추가.
   ============================================================== */
"use strict";

(() => {
  const art = MONSTER_ART;
  const { TAU, ell, circ, poly, line, F, S, FS, both, lin, rad, eye, batWing, flame } = MONSTER_KIT;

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
})();
