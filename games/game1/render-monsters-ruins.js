/* ==============================================================
   render-monsters-ruins.js — 몬스터 그림 · 유적지 (10~12구역)
   (render-monsters.js 를 쪼갠 파일 · 그림 도구 MONSTER_KIT 와 MONSTER_ART 는 render-monsters.js 에 있음 → 그 다음에 로드)
   각 몬스터는 MONSTER_ART[key](R, t, now, ph, fine) 하나가 그립니다. 새 몬스터는 해당 맵 파일에 같은 방식으로 추가.
   ============================================================== */
"use strict";

(() => {
  const art = MONSTER_ART;
  const { TAU, ell, circ, poly, line, F, S, FS, both, lin, rad, eye, batWing, flame } = MONSTER_KIT;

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
})();
