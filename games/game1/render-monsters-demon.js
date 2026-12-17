/* ==============================================================
   render-monsters-demon.js — 몬스터 그림 · 마왕성 입구 (13~15구역)
   (render-monsters.js 를 쪼갠 파일 · 그림 도구 MONSTER_KIT 와 MONSTER_ART 는 render-monsters.js 에 있음 → 그 다음에 로드)
   각 몬스터는 MONSTER_ART[key](R, t, now, ph, fine) 하나가 그립니다. 새 몬스터는 해당 맵 파일에 같은 방식으로 추가.
   ============================================================== */
"use strict";

(() => {
  const art = MONSTER_ART;
  const { TAU, ell, circ, poly, line, F, S, FS, both, lin, rad, eye, batWing, flame } = MONSTER_KIT;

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
})();
