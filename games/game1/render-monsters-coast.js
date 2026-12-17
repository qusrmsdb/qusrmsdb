/* ==============================================================
   render-monsters-coast.js — 몬스터 그림 · 고요한 해안가 (7~9구역)
   (render-monsters.js 를 쪼갠 파일 · 그림 도구 MONSTER_KIT 와 MONSTER_ART 는 render-monsters.js 에 있음 → 그 다음에 로드)
   각 몬스터는 MONSTER_ART[key](R, t, now, ph, fine) 하나가 그립니다. 새 몬스터는 해당 맵 파일에 같은 방식으로 추가.
   ============================================================== */
"use strict";

(() => {
  const art = MONSTER_ART;
  const { TAU, ell, circ, poly, line, F, S, FS, both, lin, rad, eye, batWing, flame } = MONSTER_KIT;

  /* ───────── 7구역 · 거북 모래톱 — 거북이: 따개비 붙은 바위 등껍질, 부리, 지느러미발 ───────── */
  art.turtle = (R, t, now, ph, fine) => {
    const br = Math.sin(now / 620 + ph) * R * .03, step = Math.sin(now / 420 + ph) * .14, nod = Math.sin(now / 760 + ph) * R * .05;
    // 지느러미발
    both((s) => {
      ell(1.02 * R, .46 * R, .46 * R, .2 * R, .45 + step * s); F(lin(.2 * R, .8 * R, '#7fae70', t.dark)); S('rgba(0,0,0,.5)', 1);
      ell(.62 * R, .82 * R, .28 * R, .17 * R, .2); F('#4a7048'); S('rgba(0,0,0,.45)', 1);
    });
    // 등껍질: 가장자리 → 돔 → 육각 무늬
    ell(0, .2 * R + br, 1.16 * R, .8 * R); F(lin(-.5 * R, 1.0 * R, '#c9b06a', '#5a4422')); S('#2a1e0c', 1.4);
    ell(0, .05 * R + br, .98 * R, .76 * R); F(rad(-.3 * R, -.3 * R, R * .1, R * 1.2, [[0, '#8fbf6a'], [.55, t.body], [1, t.dark]])); S('#142418', 1.2);
    const hex = (x, y, r) => { const p = []; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; p.push(x + Math.cos(a) * r, y + br + Math.sin(a) * r * .8); } poly(p); FS('rgba(200,224,130,.22)', 'rgba(16,36,20,.75)', Math.max(1, R * .05)); };
    hex(0, .08 * R, .34 * R);
    for (const [x, y] of [[-.55, -.1], [.55, -.1], [-.54, .34], [.54, .34], [0, -.4]]) hex(x * R, y * R, .23 * R);
    if (fine) for (const [x, y, r] of [[-.72, .12, .08], [-.6, .04, .05], [.34, -.52, .07], [.74, .3, .06]]) { circ(x * R, y * R + br, r * R); FS('#d8d2bc', '#6a6450', 1); circ(x * R, y * R + br, r * R * .35); F('#3a3628'); }   // 따개비
    // 머리
    ell(0, .56 * R + nod, .4 * R, .36 * R); F(lin(.2 * R, .92 * R, '#9cc884', '#3f6a44')); S('rgba(0,0,0,.55)', 1.2);
    poly([-.16 * R, .76 * R + nod, .16 * R, .76 * R + nod, 0, 1.0 * R + nod]); FS('#d8b45a', '#5a4418', 1);   // 부리
    eye(-.18 * R, .5 * R + nod, .085 * R, .1 * R, t.eye); eye(.18 * R, .5 * R + nod, .085 * R, .1 * R, t.eye);
    ctx.fillStyle = '#10200a'; ell(-.18 * R, .5 * R + nod, .032 * R, .06 * R); ctx.fill(); ell(.18 * R, .5 * R + nod, .032 * R, .06 * R); ctx.fill();
    both(() => { line(.3 * R, .36 * R + nod, .07 * R, .44 * R + nod); S('#1e3426', Math.max(1, R * .06)); });   // 눈썹
  };

  /* ───────── 8구역 · 리자드맨 갯바위 — 리자드맨: 지느러미 볏, 산호 삼지창, 조개 방패 ───────── */
  art.lizardman = (R, t, now, ph, fine, pose) => {   // pose = {x, y} 를 주면 맨손 + 두 손을 그 자리(R 배수)에 (진주 의식, render-pearl.js)
    const sw = Math.sin(now / 560 + ph), br = Math.sin(now / 420 + ph) * R * .025;
    // 꼬리 (끝에 지느러미)
    ctx.beginPath(); ctx.moveTo(.2 * R, .45 * R); ctx.quadraticCurveTo(1.25 * R, .5 * R, (1.55 + sw * .1) * R, .2 * R); ctx.quadraticCurveTo(1.3 * R, 1.12 * R, .2 * R, .96 * R); ctx.closePath();
    FS(lin(.3 * R, 1.0 * R, t.body, t.dark), 'rgba(0,0,0,.5)', 1);
    poly([(1.48 + sw * .1) * R, .3 * R, (1.82 + sw * .12) * R, -.08 * R, (1.6 + sw * .1) * R, .5 * R]); FS('#e8785a', '#6a2418', 1);
    // 다리
    both(() => { ell(.4 * R, .72 * R, .28 * R, .32 * R); F(lin(.4 * R, 1.05 * R, t.body, t.dark));
                 for (let i = -1; i <= 1; i++) { poly([(.45 + i * .14) * R, .96 * R, (.55 + i * .14) * R, .96 * R, (.5 + i * .18) * R, 1.11 * R]); F('#e8e0c0'); } });
    // 몸통 · 배 비늘
    ell(0, .24 * R + br, .72 * R, .76 * R); FS(lin(-.5 * R, 1.0 * R, '#48b4a4', t.dark), 'rgba(0,0,0,.5)', 1.2);
    ell(0, .38 * R + br, .4 * R, .5 * R); F(lin(-.1 * R, .9 * R, '#e6dcae', '#9a8a54'));
    for (let i = 0; i < 4; i++) { line(-.32 * R, (.14 + i * .17) * R + br, .32 * R, (.14 + i * .17) * R + br); S('rgba(90,70,20,.45)', Math.max(1, R * .035)); }
    poly([-.7 * R, .6 * R, .7 * R, .6 * R, .46 * R, .82 * R, 0, .72 * R, -.46 * R, .82 * R]); FS('#7a5a34', '#2a1c0c', 1);   // 그물 허리띠
    if (!pose) {   // 팔 · 방패 · 삼지창
    both(() => { ctx.lineCap = 'round'; line(.62 * R, .02 * R, 1.02 * R, .34 * R); S(t.body, Math.max(2.6, R * .22)); });
    // 왼손: 조개 방패
    ctx.save(); ctx.translate(-1.04 * R, .42 * R);
    ctx.beginPath(); ctx.moveTo(0, .42 * R); for (let i = 0; i <= 6; i++) { const a = Math.PI * (1.08 + i * .14); ctx.quadraticCurveTo(Math.cos(a - .22) * .66 * R, Math.sin(a - .22) * .66 * R, Math.cos(a) * .52 * R, Math.sin(a) * .52 * R); } ctx.closePath();
    FS(lin(-.6 * R, .4 * R, '#f4d8c4', '#b87860'), '#5a3020', Math.max(1.2, R * .06));
    for (let i = 1; i < 6; i++) { const a = Math.PI * (1.08 + i * .14); line(0, .38 * R, Math.cos(a) * .46 * R, Math.sin(a) * .46 * R); S('rgba(110,56,36,.6)', 1); }
    ctx.restore();
    // 오른손: 산호 삼지창
    ctx.save(); ctx.translate(1.08 * R, .36 * R); ctx.rotate(.12 + sw * .03);
    ctx.fillStyle = '#6a4a2a'; ctx.fillRect(-.045 * R, -1.25 * R, .09 * R, 2.0 * R);
    ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-.26 * R, -1.68 * R); ctx.quadraticCurveTo(-.3 * R, -1.22 * R, 0, -1.22 * R); ctx.quadraticCurveTo(.3 * R, -1.22 * R, .26 * R, -1.68 * R); ctx.moveTo(0, -1.22 * R); ctx.lineTo(0, -1.86 * R); S('#ff8a6a', Math.max(1.8, R * .11));
    circ(0, .14 * R, R * .13); F(t.body); ctx.restore();
    }
    // 지느러미 볏 + 귀지느러미
    poly([-.34 * R, -.84 * R, -.3 * R, -1.36 * R, -.1 * R, -1.06 * R, .04 * R, -1.62 * R, .16 * R, -1.08 * R, .38 * R, -1.34 * R, .34 * R, -.84 * R]); FS(lin(-1.6 * R, -.8 * R, '#ffa070', '#b03a28'), '#5a1a10', 1.1);
    both(() => { poly([.4 * R, -.7 * R, .98 * R, -.92 * R, .76 * R, -.6 * R, .94 * R, -.38 * R, .42 * R, -.36 * R]); FS('#d8644a', '#5a1a10', 1); });
    // 머리 · 주둥이
    ell(0, -.58 * R, .52 * R, .42 * R); FS(lin(-1.0 * R, -.1 * R, '#5cc8b4', '#20706a'), 'rgba(0,0,0,.55)', 1.2);
    ell(0, -.26 * R, .34 * R, .28 * R); FS(lin(-.5 * R, .05 * R, '#74d4c0', t.body), 'rgba(0,0,0,.45)', 1);
    both(() => { eye(.28 * R, -.64 * R, .13 * R, .095 * R, t.eye, -.22); ell(.28 * R, -.64 * R, .024 * R, .085 * R); F('#10200a'); line(.48 * R, -.84 * R, .1 * R, -.71 * R); S('#0e3834', Math.max(1.2, R * .08)); });
    ctx.fillStyle = '#0a2a28'; circ(-.09 * R, -.36 * R, .032 * R); ctx.fill(); circ(.09 * R, -.36 * R, .032 * R); ctx.fill();
    line(-.27 * R, -.13 * R, .27 * R, -.13 * R); S('#0a2a28', Math.max(1, R * .05));
    for (const x of [-.2, -.08, .08, .2]) { poly([(x - .035) * R, -.13 * R, (x + .035) * R, -.13 * R, x * R, -.02 * R]); F('#f2ecd0'); }
    if (fine) for (const [x, y] of [[-.52, .08], [.52, .1], [-.56, .34], [.55, .36]]) { ctx.beginPath(); ctx.arc(x * R, y * R, R * .09, .3, 2.8); S('rgba(0,0,0,.35)', 1); }
    if (pose) both(() => {   // 맨팔: 어깨 → 바깥으로 굽은 팔꿈치 → 손
      const sx = .6 * R, sy = .02 * R, hx = pose.x * R, hy = pose.y * R;
      ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo((sx + hx) / 2 + .3 * R, (sy + hy) / 2, hx, hy);
      S(t.dark, R * .24 + 2); S(t.body, R * .24);
      circ(hx, hy, R * .15); FS(t.body, t.dark, 1);
      for (let i = -1; i <= 1; i++) { line(hx, hy, hx - .2 * R, hy + i * .11 * R); S('#e8e0c0', Math.max(1, R * .05)); }
    });
  };

  /* ───────── 9구역 · 바다뱀 여울 — 바다뱀: 물웅덩이에서 똬리를 틀고 솟은 몸, 목 지느러미, 독니 ───────── */
  art.seaserpent = (R, t, now, ph, fine) => {
    const sw = Math.sin(now / 540 + ph), tg = .5 + .5 * Math.sin(now / 240 + ph), hx = sw * R * .14;
    // 물웅덩이 · 파문
    ell(0, .82 * R, 1.34 * R, .42 * R); F('rgba(40,140,170,.5)');
    const p = (now / 1500 + ph) % 1; ell(0, .82 * R, (.8 + p * .65) * R, (.24 + p * .2) * R); S('rgba(220,248,255,' + ((1 - p) * .7).toFixed(3) + ')', 1.4);
    // 굵은 몸통 선: 어두운 테두리 → 몸 색 → 밝은 배
    const tube = (path, w) => { ctx.lineCap = 'round'; path(); S(t.dark, w * R + 2.4); path(); S(t.body, w * R); path(); S('rgba(170,226,236,.55)', w * R * .3); };
    // 꼬리 · 똬리
    tube(() => { ctx.beginPath(); ctx.moveTo(.8 * R, .6 * R); ctx.quadraticCurveTo(1.45 * R, .4 * R, (1.34 + sw * .08) * R, -.12 * R); }, .2);
    poly([(1.34 + sw * .08) * R, -.02 * R, (1.62 + sw * .14) * R, -.5 * R, (1.2 + sw * .08) * R, -.34 * R]); FS('#e8607a', '#5a1428', 1);
    tube(() => { ctx.beginPath(); ctx.ellipse(0, .6 * R, .86 * R, .3 * R, 0, 0, TAU); }, .36);
    // 목 (S 자)
    const neck = () => { ctx.beginPath(); ctx.moveTo(.3 * R, .62 * R); ctx.bezierCurveTo(-.95 * R, .3 * R, .8 * R, -.18 * R, hx, -.86 * R); };
    // 등지느러미
    poly([-.28 * R, .34 * R, -.82 * R, .06 * R, -.3 * R, .04 * R, -.54 * R, -.34 * R, .02 * R, -.22 * R, hx - .5 * R, -.66 * R, hx - .08 * R, -.6 * R]); FS('#e8607a', '#5a1428', 1);
    tube(neck, .46);
    if (fine) for (const [x, y] of [[-.22, .26], [-.02, .08], [.1, -.14], [.08, -.4]]) { ctx.beginPath(); ctx.arc(x * R, y * R, R * .1, .2, 2.9); S('rgba(8,20,44,.55)', 1.2); }
    // 머리
    ctx.save(); ctx.translate(hx, -1.0 * R);
    both(() => { poly([.3 * R, -.12 * R, .98 * R, -.6 * R, .72 * R, -.14 * R, 1.0 * R, .06 * R, .34 * R, .18 * R]); FS('#e8607a', '#5a1428', 1); line(.36 * R, .02 * R, .86 * R, -.42 * R); S('#7a1c34', 1); });
    ell(0, 0, .5 * R, .38 * R); FS(lin(-.4 * R, .4 * R, '#5a94d0', t.dark), 'rgba(0,0,0,.6)', 1.2);
    ell(0, .24 * R, .36 * R, .26 * R); FS('#4a80bc', 'rgba(0,0,0,.45)', 1);
    both(() => { eye(.25 * R, -.06 * R, .14 * R, .085 * R, t.eye, -.3); ell(.25 * R, -.06 * R, .022 * R, .08 * R, -.3); F('#2a0612'); });
    ell(0, .34 * R, .24 * R, .1 * R); F('#3a0a1e');
    both(() => { poly([.1 * R, .28 * R, .2 * R, .28 * R, .14 * R, .52 * R]); F('#f6f0dc'); });   // 독니
    const tl = (.5 + tg * .14) * R; line(0, .38 * R, 0, tl); line(0, tl, -.08 * R, tl + .12 * R); S('#ff4a6a', Math.max(1, R * .045)); line(0, tl, .08 * R, tl + .12 * R); S('#ff4a6a', Math.max(1, R * .045));
    ctx.restore();
    // 앞쪽 똬리 (목 밑동을 덮음)
    tube(() => { ctx.beginPath(); ctx.ellipse(0, .6 * R, .86 * R, .3 * R, 0, .15, 3.0); }, .36);
    // 물방울
    if (fine) for (let i = 0; i < 4; i++) { const f = (now / 900 + i * .25 + ph) % 1; circ((i - 1.5) * .6 * R, (.8 - Math.sin(f * Math.PI) * .45) * R, R * .045); F('rgba(220,248,255,' + (1 - f).toFixed(3) + ')'); }
  };
})();
