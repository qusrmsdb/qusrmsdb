/* ==============================================================
   render-monsters-cave.js — 몬스터 그림 · 고블린 동굴 (4~6구역)
   (render-monsters.js 를 쪼갠 파일 · 그림 도구 MONSTER_KIT 와 MONSTER_ART 는 render-monsters.js 에 있음 → 그 다음에 로드)
   각 몬스터는 MONSTER_ART[key](R, t, now, ph, fine) 하나가 그립니다. 새 몬스터는 해당 맵 파일에 같은 방식으로 추가.
   ============================================================== */
"use strict";

(() => {
  const art = MONSTER_ART;
  const { TAU, ell, circ, poly, line, F, S, FS, both, lin, rad, eye, batWing, flame } = MONSTER_KIT;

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
})();
