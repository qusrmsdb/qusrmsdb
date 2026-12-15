/* ==============================================================
   render-player.js — 플레이어 (기사 · 궁수 · 마법사)  ·  몬스터에 밀리지 않는 크기와 디테일로 리디자인
   drawPlayer() 가 로비에서 고른 캐릭터의 직업(ACTIVE.cls)에 맞는 그림 함수를 부른다.

   ★ 크기 조절: 아래 PLAYER_SCALE 한 줄만 바꾸면 세 직업이 같이 커지고 작아진다. (충돌·사거리는 PLAYER_R 그대로라 게임 규칙은 안 바뀜)
   그림은 "위에서 내려다본" 모습이고, 바라보는 방향(player.dir)이 화면 위쪽(-y)이 되도록 돌려 그린다.
   player.swing(.22→0) = 공격 모션 진행도, player.side(1 | -1) = 기사가 이번에 휘두르는 방향(번갈아 가며 좌우로 벰)
   (게임 규칙 없이 "모양"만 담당)
   ============================================================== */
"use strict";

const PLAYER_SCALE = 1.4;       // ★ 플레이어 그림 배율 (1 = 예전 크기, 1.8 = 처음 리디자인 크기)

/* ---------- 작은 그리기 도구 ---------- */
const PTAU = 6.2832;
const pEll  = (x, y, rx, ry, rot) => { ctx.beginPath(); ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot || 0, 0, PTAU); };
const pCirc = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, Math.abs(r), 0, PTAU); };
const pFill = (c) => { ctx.fillStyle = c; ctx.fill(); };
const pStroke = (c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); };
const pFS = (f, s, w) => { ctx.fillStyle = f; ctx.fill(); ctx.strokeStyle = s; ctx.lineWidth = w; ctx.stroke(); };
const pLin = (x0, y0, x1, y1, stops) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
const pRad = (x, y, r0, r1, stops) => { const g = ctx.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
const pPoly = (p) => { ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.closePath(); };
// 빛나는 점 (눈 · 보석): 바깥 후광 → 본체 → 흰 중심
function pGlow(x, y, rx, ry, col){
  ctx.globalAlpha = .25; pEll(x, y, rx * 2, ry * 2.2); pFill(col);
  ctx.globalAlpha = 1;  pEll(x, y, rx, ry); pFill(col);
  ctx.globalAlpha = .9; pEll(x, y, rx * .4, ry * .4); pFill('#fff');
  ctx.globalAlpha = 1;
}

/* 공통 준비: 발치 마법진/빛 번짐 + 그림자를 그리고, 플레이어 위치로 옮긴 뒤 바라보는 방향으로 돌리고 PLAYER_SCALE 만큼 키워 둔다.
   (끝나면 호출한 쪽에서 ctx.restore()) */
function playerPrelude(cx, cy, glowRGB, ringRGB){
  const now = performance.now();
  ctx.save();
  ctx.translate(player.x - cx, player.y - cy);
  const K = PLAYER_SCALE / 1.8, GR = 120 * K;
  if (!lowSpec) {   // 저사양이면 몸 주변 빛 번짐 생략
    const g = ctx.createRadialGradient(0, 0, 8, 0, 0, GR);
    g.addColorStop(0, 'rgba(' + glowRGB + ',.26)'); g.addColorStop(1, 'rgba(' + glowRGB + ',0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, GR, 0, PTAU); ctx.fill();
  }
  // 발밑 기운 고리 (천천히 숨쉬듯)
  const pulse = .5 + .5 * Math.sin(now / 480);
  ctx.strokeStyle = 'rgba(' + (ringRGB || glowRGB) + ',' + (.28 + .18 * pulse) + ')'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.ellipse(0, 6 * K, (27 + pulse * 1.5) * K, (11 + pulse * .6) * K, 0, 0, PTAU); ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,.45)';
  ctx.beginPath(); ctx.ellipse(0, PLAYER_R * 1.05, PLAYER_R * 1.7 * K, PLAYER_R * .6 * K, 0, 0, PTAU); ctx.fill();
  ctx.rotate(player.dir + Math.PI / 2);
  ctx.scale(PLAYER_SCALE, PLAYER_SCALE);
}
// 몸 주위를 도는 작은 불씨/빛 알갱이 (세부 묘사 켜진 화면에서만)
function playerMotes(now, rgb, n, rad){
  for (let i = 0; i < n; i++) {
    const a = now / 1400 + i * PTAU / n, fl = .5 + .5 * Math.sin(now / 260 + i * 2.1);
    ctx.globalAlpha = .25 + .5 * fl; pCirc(Math.cos(a) * rad, Math.sin(a) * rad * .8 + 2, .55 + fl * .5); pFill('rgb(' + rgb + ')');
  }
  ctx.globalAlpha = 1;
}

/* ================= 기사 ================= */
function drawPlayerKnight(cx, cy){
  const now = performance.now(), fine = zoom >= .7;
  const flap = Math.sin(now / 210) * 2.4, side = player.side || 1;
  const sw = player.swing > 0 ? 1 - player.swing / .22 : 0;                   // 0 → 1 공격 진행도
  playerPrelude(cx, cy, '190,40,40', '230,70,50');
  const br = 1 + Math.sin(now / 520) * .015; ctx.scale(br, br);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (fine) playerMotes(now, '255,120,80', 7, 19);

  /* 망토: 두 겹 + 주름 + 금빛 테두리 */
  ctx.beginPath(); ctx.moveTo(-9, -3); ctx.bezierCurveTo(-15, 12 + flap, -8, 24 + flap, 0, 27 + flap); ctx.bezierCurveTo(8, 24 - flap, 15, 12 - flap, 9, -3); ctx.closePath();
  pFS(pLin(0, -3, 0, 27, [[0, '#7a1520'], [.55, '#4a0c12'], [1, '#14040a']]), 'rgba(217,180,90,.65)', .9);
  if (fine) {
    ctx.strokeStyle = 'rgba(230,90,80,.32)'; ctx.lineWidth = .8;
    for (const k of [-5.5, -2, 2, 5.5]) { ctx.beginPath(); ctx.moveTo(k * .5, 1); ctx.quadraticCurveTo(k * 1.3, 14, k * 1.1 + (k > 0 ? -flap : flap) * .4, 24 + (k > 0 ? -flap : flap)); ctx.stroke(); }
  }

  /* 방패 (왼팔) */
  ctx.save(); ctx.translate(-13.2, -3.5); ctx.rotate(-.18);
  ctx.beginPath(); ctx.moveTo(0, -10); ctx.bezierCurveTo(7, -9, 8, -3, 6.6, 3); ctx.bezierCurveTo(5.4, 8, 2.4, 11.5, 0, 14); ctx.bezierCurveTo(-2.4, 11.5, -5.4, 8, -6.6, 3); ctx.bezierCurveTo(-8, -3, -7, -9, 0, -10); ctx.closePath();
  pFS(pLin(-7, -10, 7, 14, [[0, '#8a8ea4'], [.45, '#3d3f50'], [1, '#14141b']]), '#d9b45a', 1.3);
  ctx.beginPath(); ctx.moveTo(0, -7.5); ctx.lineTo(0, 10.5); ctx.moveTo(-4.8, -1.5); ctx.lineTo(4.8, -1.5); pStroke('#b83b30', 1.9);   // 붉은 십자
  pCirc(0, -1.5, 2.1); pFS('#d9b45a', '#5a3a0c', .7); pCirc(0, -1.5, .8); pFill('#ff5a3a');
  if (fine) { ctx.fillStyle = '#d9b45a'; for (const [x, y] of [[-4.4, -6.2], [4.4, -6.2], [-4.6, 3.4], [4.6, 3.4]]) { pCirc(x, y, .55); ctx.fill(); } }
  ctx.restore();

  /* 몸통: 판금 + 띠 + 허리띠 + 치마갑 */
  for (const sg of [-1, 1]) { pEll(sg * 3.6, 11.4, 3.4, 4.6, sg * .15); pFS(pLin(0, 7, 0, 16, [[0, '#4c4e60'], [1, '#17171e']]), '#0b0b10', .8); }
  pEll(0, 1, 8.4, 9.8); pFS(pLin(-8, -8, 8, 10, [[0, '#6c6e84'], [.45, '#33343f'], [1, '#101016']]), 'rgba(15,15,22,.9)', 1);
  ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = .8;
  for (const y of [-2.6, 1.4, 5]) { ctx.beginPath(); ctx.moveTo(-6.8 + Math.abs(y) * .2, y); ctx.quadraticCurveTo(0, y + 1.2, 6.8 - Math.abs(y) * .2, y); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(0, -7.6); ctx.lineTo(0, 9.4); pStroke('rgba(217,180,90,.9)', 1.2);
  ctx.beginPath(); ctx.rect(-7.4, 5.9, 14.8, 2.1); pFS('#6a4a1e', '#d9b45a', .6); pEll(0, 7, 1.7, 1.4); pFS('#d9b45a', '#5a3a0c', .5);
  pEll(-2.4, -3.6, 2.8, 1.4, -.2); pFill('rgba(255,255,255,.14)');                                   // 가슴 하이라이트

  /* 어깨갑옷: 3겹 판금 + 금테 + 보석 + 가시 */
  for (const sg of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      pEll(sg * (10.2 + i * .9), -1.4 + i * 1.5, 5.8 - i * .7, 4.8 - i * .5, sg * .3);
      pFS(pLin(0, -6, 0, 4, [[0, i ? '#4a4c5e' : '#7a7d94'], [1, '#17171e']]), '#d9b45a', .8 - i * .12);
    }
    ctx.beginPath(); ctx.moveTo(sg * 13.2, -3.6); ctx.lineTo(sg * 17.8, -5.8); ctx.lineTo(sg * 14.6, -.8); ctx.closePath(); pFS('#8a8ea4', '#0b0b10', .7);   // 가시
    pCirc(sg * 10.4, -2.2, 1.35); pFS('#ff4a3a', '#5a0f14', .6);
  }

  /* 오른팔 (장갑) */
  ctx.beginPath(); ctx.moveTo(9.6, -1.4); ctx.lineTo(11.8, -4.8); pStroke('#2c2c38', 4.4); ctx.beginPath(); ctx.moveTo(9.6, -1.4); ctx.lineTo(11.8, -4.8); pStroke('#6a6c82', 2.6);

  /* 투구: 큰 투구 + 볼가드 + 이마 장식 + 붉은 깃털 */
  pEll(0, -5.6, 7.4, 7.6); pFS(pLin(-7, -13, 7, 2, [[0, '#7a7d94'], [.5, '#32333f'], [1, '#101016']]), 'rgba(8,8,12,.95)', 1.1);
  ctx.beginPath(); ctx.moveTo(-7.2, -3.4); ctx.lineTo(-6.2, 1.2); ctx.lineTo(-3, 2.2); ctx.lineTo(-3.4, -3.6); ctx.closePath(); pFS('#34353f', '#0b0b10', .7);     // 볼 보호대
  ctx.beginPath(); ctx.moveTo(7.2, -3.4); ctx.lineTo(6.2, 1.2); ctx.lineTo(3, 2.2); ctx.lineTo(3.4, -3.6); ctx.closePath(); pFS('#34353f', '#0b0b10', .7);
  ctx.beginPath(); ctx.rect(-5, -9.2, 10, 3.9); pFill('#040406');                                           // 바이저 구멍
  ctx.shadowColor = '#ff3b2a'; ctx.shadowBlur = 7; ctx.fillStyle = '#ff4a35'; ctx.fillRect(-3.8, -8, 7.6, 1.3); ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffd0a0'; ctx.fillRect(-3, -7.7, 6, .5);
  ctx.beginPath(); ctx.moveTo(-6.4, -10.4); ctx.quadraticCurveTo(0, -13.2, 6.4, -10.4); pStroke('#d9b45a', 1.1);
  const pl = [[-1.5, -4], [-2.7, 1], [-2 + flap * .2, 6.6], [0, 8.4 + flap * .2], [2 + flap * .2, 6.6], [2.7, 1], [1.5, -4]];       // 깃털(투구 위 → 뒤로 늘어짐)
  ctx.beginPath(); ctx.moveTo(pl[0][0], pl[0][1]); for (let i = 1; i < pl.length; i++) ctx.lineTo(pl[i][0], pl[i][1]); ctx.closePath();
  pFS(pLin(0, -4, 0, 8.4, [[0, '#e5675a'], [.5, '#b83b30'], [1, '#4a0c12']]), '#5a0f14', .8);
  ctx.beginPath(); ctx.moveTo(0, -3); ctx.quadraticCurveTo(-.5, 3, flap * .2, 7.2); pStroke('rgba(255,190,170,.6)', .8);
  ctx.beginPath(); ctx.moveTo(0, -12.6); ctx.lineTo(0, -9.2); pStroke('#d9b45a', 1.2);

  /* 검: 번갈아 좌우로 베는 콤보 (side) + 휘두르는 궤적 */
  const ang = player.swing > 0 ? side * (-1.35 + sw * 2.7) : side * -.5;        // 공격 중엔 몸 앞을 가로질러 베고, 평소엔 검을 바깥쪽으로 비스듬히 든다
  const blade = equip && WEAPONS[equip.id] ? WEAPONS[equip.id].color : '#e6e6f0';
  const glowC = equip && WEAPONS[equip.id] ? WEAPONS[equip.id].color : 'rgba(255,70,50,.95)';
  if (player.swing > 0) {                                                                      // 칼끝이 지나간 자리: 겹쳐 그린 빛 줄기
    const fade = player.swing / .22, tip = (s) => -Math.PI / 2 + side * (-1.35 + s * 2.7);
    const a1 = tip(sw), a0 = tip(Math.max(0, sw - .55));
    ctx.save(); ctx.translate(11.8, -4.8); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (const [w, col, al] of [[9, '255,70,50', .22], [5.2, '255,170,90', .4], [2, '255,245,225', .85]]) {
      ctx.strokeStyle = 'rgba(' + col + ',' + (al * fade) + ')'; ctx.lineWidth = w;
      ctx.beginPath(); ctx.arc(0, 0, 25, Math.min(a0, a1), Math.max(a0, a1)); ctx.stroke();
    }
    ctx.restore();
  }
  ctx.save(); ctx.translate(11.8, -4.8); ctx.rotate(ang);
  ctx.beginPath(); ctx.moveTo(0, 4.2); ctx.lineTo(0, -1.6); pStroke('#5a3a1a', 3); ctx.beginPath(); ctx.moveTo(-.2, 4); ctx.lineTo(-.2, -1.4); pStroke('#9a6a34', 1);   // 손잡이
  pCirc(0, 5, 1.7); pFS('#d9b45a', '#5a3a0c', .6);                                                 // 폼멜
  ctx.beginPath(); ctx.moveTo(-5.4, -2.6); ctx.lineTo(-3.4, -4.2); ctx.lineTo(3.4, -4.2); ctx.lineTo(5.4, -2.6); ctx.lineTo(3.4, -2); ctx.lineTo(-3.4, -2); ctx.closePath(); pFS('#d9b45a', '#5a3a0c', .7);  // 날밑
  pCirc(0, -3.1, .95); pFill('#ff4a3a');
  ctx.shadowColor = glowC; ctx.shadowBlur = 10 + sw * 8;
  ctx.beginPath(); ctx.moveTo(-2.2, -4.2); ctx.lineTo(-2.2, -23); ctx.lineTo(0, -29); ctx.lineTo(2.2, -23); ctx.lineTo(2.2, -4.2); ctx.closePath();
  pFill(pLin(-2.2, 0, 2.2, 0, [[0, '#9ea3b8'], [.5, blade], [1, '#5b5f78']]));
  ctx.shadowBlur = 0;
  ctx.beginPath(); ctx.moveTo(0, -5.4); ctx.lineTo(0, -24); pStroke('rgba(255,255,255,.55)', .7);                   // 날 가운데 홈
  ctx.beginPath(); ctx.moveTo(-2.2, -4.2); ctx.lineTo(-2.2, -23); ctx.lineTo(0, -29); pStroke('rgba(255,235,220,.8)', .7);   // 날 끝 반짝임
  if (fine) { ctx.strokeStyle = 'rgba(255,90,60,.85)'; ctx.lineWidth = .6; ctx.beginPath(); ctx.moveTo(-.9, -9); ctx.lineTo(.9, -11); ctx.moveTo(-.9, -15); ctx.lineTo(.9, -17); ctx.stroke(); }  // 룬 무늬
  ctx.restore();

  ctx.restore();
}

/* ================= 궁수 ================= */
function drawPlayerArcher(cx, cy){
  const now = performance.now(), fine = zoom >= .7, flap = Math.sin(now / 210) * 2.4;
  const sw = player.swing > 0 ? 1 - player.swing / .22 : 0;
  const pull = player.swing > 0 ? Math.sin(sw * Math.PI) * 6.5 : 0;                // 시위를 당겼다 놓음
  playerPrelude(cx, cy, '110,190,80', '150,230,110');
  const br = 1 + Math.sin(now / 520) * .015; ctx.scale(br, br);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (fine) playerMotes(now, '185,240,138', 6, 19);

  /* 망토 (나뭇잎처럼 갈라진 끝) */
  ctx.beginPath(); ctx.moveTo(-8.6, -3);
  ctx.bezierCurveTo(-13, 10 + flap, -9, 20 + flap, -5, 24 + flap); ctx.lineTo(-2.4, 20 + flap); ctx.lineTo(0, 26 + flap); ctx.lineTo(2.4, 20 - flap); ctx.lineTo(5, 24 - flap);
  ctx.bezierCurveTo(9, 20 - flap, 13, 10 - flap, 8.6, -3); ctx.closePath();
  pFS(pLin(0, -3, 0, 26, [[0, '#4a7a3c'], [.6, '#22401c'], [1, '#0c160a']]), 'rgba(160,220,110,.45)', .8);
  /* 등 뒤 화살통 + 화살 */
  ctx.save(); ctx.translate(2, 6); ctx.rotate(-.28);
  ctx.beginPath(); ctx.rect(-3.4, -2, 6.8, 13); pFS(pLin(-3.4, 0, 3.4, 0, [[0, '#8a6038'], [1, '#3a2412']]), '#1b110a', .8);
  ctx.beginPath(); ctx.rect(-3.4, -2, 6.8, 1.6); pFill('#d9b45a');
  for (const [x, col] of [[-2, '#e8ddc4'], [0, '#bfe88a'], [2, '#e8ddc4']]) { ctx.beginPath(); ctx.moveTo(x, -2); ctx.lineTo(x * 1.2, -6.4); pStroke('#c9a66a', .9); ctx.beginPath(); ctx.moveTo(x * 1.2, -6.4); ctx.lineTo(x * 1.2 - 1.3, -9.2); ctx.moveTo(x * 1.2, -6.4); ctx.lineTo(x * 1.2 + 1.3, -9.2); pStroke(col, 1.1); }
  ctx.restore();
  /* 몸통: 가죽 갑옷 + 어깨끈 + 허리띠 */
  pEll(0, 1.4, 7.6, 9.4); pFS(pLin(-8, -8, 8, 10, [[0, '#9a6c3e'], [.5, '#5a3c1e'], [1, '#2a180a']]), '#1b110a', 1);
  ctx.beginPath(); ctx.moveTo(-6, -5); ctx.lineTo(6, 7.4); pStroke('#2a1a0e', 3.2); ctx.beginPath(); ctx.moveTo(-6, -5); ctx.lineTo(6, 7.4); pStroke('#6a4726', 1.6);
  pCirc(1.4, 1.2, 1.5); pFS('#d9b45a', '#5a3a0c', .5);
  ctx.beginPath(); ctx.rect(-7, 5.8, 14, 2); pFS('#3a2412', '#d9b45a', .5);
  ctx.fillStyle = '#6a4726'; pEll(5.8, 8.6, 2.2, 2.6, .2); pFS('#6a4726', '#1b110a', .6);                // 허리 주머니
  /* 어깨 덮개 (잎사귀 무늬) */
  for (const sg of [-1, 1]) {
    pEll(sg * 9, -2, 5, 4.2, sg * .3); pFS(pLin(0, -6, 0, 3, [[0, '#6aa24e'], [1, '#1c3417']]), '#07100a', .8);
    ctx.beginPath(); ctx.moveTo(sg * 6.6, -3.4); ctx.quadraticCurveTo(sg * 9, -5.2, sg * 11.6, -2.6); pStroke('rgba(215,255,170,.55)', .7);
  }
  /* 활: 왼팔을 앞으로 뻗어 든다 */
  ctx.save(); ctx.translate(0, -14);
  ctx.beginPath(); ctx.moveTo(-8.6, 13); ctx.lineTo(-3, 6); pStroke('#3a2412', 4); ctx.beginPath(); ctx.moveTo(-8.6, 13); ctx.lineTo(-3, 6); pStroke('#7a9a5a', 2.2);   // 왼팔(팔 보호대)
  const bowC = 'rgba(240,232,208,.92)';
  ctx.beginPath(); ctx.moveTo(-14, 5.2); ctx.bezierCurveTo(-10, -10, 10, -10, 14, 5.2); pStroke('#3a2412', 4.2);
  ctx.beginPath(); ctx.moveTo(-14, 5.2); ctx.bezierCurveTo(-10, -10, 10, -10, 14, 5.2); pStroke('#a07a46', 2.6);
  ctx.beginPath(); ctx.moveTo(-14, 5.2); ctx.bezierCurveTo(-10, -10, 10, -10, 14, 5.2); pStroke('rgba(255,235,190,.35)', .8);
  pCirc(-14, 5.2, 1.3); pFill('#d9b45a'); pCirc(14, 5.2, 1.3); pFill('#d9b45a');                       // 활 끝 장식
  ctx.beginPath(); ctx.rect(-1.6, -4.2, 3.2, 4.6); pFS('#d9b45a', '#5a3a0c', .5);                     // 손잡이 감은 부분
  ctx.beginPath(); ctx.moveTo(-14, 5.2); ctx.lineTo(0, 5.2 + pull); ctx.lineTo(14, 5.2); pStroke(bowC, .9);
  if (sw < .55) {                                                                                  // 화살을 건 상태
    ctx.beginPath(); ctx.moveTo(0, 5.2 + pull); ctx.lineTo(0, -15); pStroke('#c9a66a', 1.5);
    ctx.beginPath(); ctx.moveTo(-2.4, -13); ctx.lineTo(0, -19.5); ctx.lineTo(2.4, -13); ctx.closePath(); pFS('#e8ece0', '#7a8a6a', .5);
    ctx.shadowColor = '#bfff9a'; ctx.shadowBlur = 5 + pull; ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(0, -19.4); pStroke('#eaffd0', 1.2); ctx.shadowBlur = 0;
    ctx.beginPath(); ctx.moveTo(0, 4 + pull); ctx.lineTo(-1.6, 1 + pull); ctx.moveTo(0, 4 + pull); ctx.lineTo(1.6, 1 + pull); pStroke('#bfe88a', 1);
  }
  ctx.beginPath(); ctx.moveTo(8.6, 13); ctx.lineTo(2.2, 5.2 + pull); pStroke('#3a2412', 3.6); ctx.beginPath(); ctx.moveTo(8.6, 13); ctx.lineTo(2.2, 5.2 + pull); pStroke('#7a9a5a', 2);   // 시위 당기는 오른팔
  ctx.restore();
  /* 두건 + 복면 + 빛나는 눈 */
  ctx.beginPath(); ctx.moveTo(-3.6, 0); ctx.quadraticCurveTo(0, 3, 3.6, 0); ctx.lineTo(1.2, 9.4 + flap * .3); ctx.lineTo(-1.2, 9.4 + flap * .3); ctx.closePath(); pFS('#2b4a24', '#07100a', .7);   // 뒤로 늘어진 두건 끝
  pEll(0, -5.6, 7.6, 7.8); pFS(pLin(-7, -13, 7, 2, [[0, '#6aa24e'], [.55, '#2b4a24'], [1, '#0c160a']]), '#07100a', 1.1);
  pEll(0, -8.4, 4.4, 3.2); pFill('#c89a72');
  ctx.beginPath(); ctx.moveTo(-4.6, -9.6); ctx.quadraticCurveTo(0, -12.2, 4.6, -9.6); ctx.lineTo(4.6, -11); ctx.quadraticCurveTo(0, -14, -4.6, -11); ctx.closePath(); pFill('#0f1c0d');   // 이마 그늘
  ctx.beginPath(); ctx.moveTo(-4.4, -6.8); ctx.quadraticCurveTo(0, -3.2, 4.4, -6.8); ctx.lineTo(3.4, -5.2); ctx.quadraticCurveTo(0, -2.4, -3.4, -5.2); ctx.closePath(); pFill('#2b4a24');           // 복면
  ctx.shadowColor = '#bfff9a'; ctx.shadowBlur = 6; pGlow(-1.9, -9, 1.1, .75, '#bfff9a'); pGlow(1.9, -9, 1.1, .75, '#bfff9a'); ctx.shadowBlur = 0;
  ctx.beginPath(); ctx.moveTo(0, -13.4); ctx.lineTo(0, -10); pStroke('rgba(215,255,170,.5)', .7);   // 두건 솔기
  ctx.restore();
}

/* ================= 마법사 ================= */
function drawPlayerMage(cx, cy){
  const now = performance.now(), fine = zoom >= .7, flap = Math.sin(now / 210) * 2.4;
  const sw = player.swing > 0 ? player.swing / .22 : 0;                             // 1 → 0 (번쩍임 세기)
  playerPrelude(cx, cy, '150,110,255', '170,130,255');
  // 발밑 마법진 (천천히 회전) — 회전하기 전의 화면 좌표계에서 그린다
  ctx.save(); ctx.rotate(-(player.dir + Math.PI / 2)); ctx.scale(1, .42); ctx.rotate(now / 2600); ctx.translate(0, 0);
  ctx.strokeStyle = 'rgba(190,160,255,' + (.34 + sw * .4) + ')'; ctx.lineWidth = .9;
  ctx.beginPath(); ctx.arc(0, 8, 15, 0, PTAU); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 8, 11.5, 0, PTAU); ctx.stroke();
  for (let i = 0; i < 6; i++) { const a = i * PTAU / 6; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 11.5, 8 + Math.sin(a) * 11.5); ctx.lineTo(Math.cos(a + 2.094) * 11.5, 8 + Math.sin(a + 2.094) * 11.5); ctx.stroke(); }
  ctx.restore();
  const br = 1 + Math.sin(now / 520) * .015; ctx.scale(br, br);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (fine) playerMotes(now, '210,190,255', 8, 20);

  /* 망토/로브 자락 (별무늬 + 금테) */
  ctx.beginPath(); ctx.moveTo(-9.6, -3); ctx.bezierCurveTo(-16, 13 + flap, -9, 24 + flap, 0, 27 + flap); ctx.bezierCurveTo(9, 24 - flap, 16, 13 - flap, 9.6, -3); ctx.closePath();
  pFS(pLin(0, -3, 0, 27, [[0, '#5b3aa6'], [.6, '#2a1858'], [1, '#0e0722']]), 'rgba(217,180,90,.7)', 1);
  if (fine) { ctx.fillStyle = '#e8dcff'; for (const [x, y, r] of [[-5, 10, .7], [4, 14, .6], [-2, 20, .6], [6, 8, .5], [0, 12, .45]]) { ctx.globalAlpha = .55 + .4 * Math.sin(now / 300 + x * 3); pCirc(x, y + flap * .2, r); ctx.fill(); } ctx.globalAlpha = 1; }
  /* 로브 몸통 + 금빛 띠 + 허리 매듭 */
  pEll(0, 1.4, 9, 10); pFS(pLin(-9, -8, 9, 10, [[0, '#8a68e0'], [.5, '#3b2478'], [1, '#150a30']]), '#0b0618', 1);
  ctx.beginPath(); ctx.moveTo(-5.6, -5.6); ctx.quadraticCurveTo(0, 1.6, 5.6, -5.6); pStroke('rgba(217,180,90,.95)', 1.4);
  ctx.beginPath(); ctx.moveTo(0, -1.6); ctx.lineTo(0, 10.4); pStroke('rgba(217,180,90,.8)', 1.1);
  ctx.beginPath(); ctx.rect(-8, 5.6, 16, 1.9); pFS('#d9b45a', '#6a4a1a', .5); pCirc(0, 6.6, 1.5); pFS('#7fe9ff', '#2a5a6a', .5);
  /* 소매 + 어깨 */
  for (const sg of [-1, 1]) {
    pEll(sg * 9.6, -2, 5, 4.4, sg * .3); pFS(pLin(0, -6, 0, 3, [[0, '#7a58d6'], [1, '#22125a']]), '#0b0618', .8);
    ctx.beginPath(); ctx.moveTo(sg * 6.6, -3.4); ctx.quadraticCurveTo(sg * 9.6, -5.6, sg * 12.8, -2.4); pStroke('#d9b45a', .8);
  }
  /* 왼손: 떠 있는 마법책 */
  ctx.save(); ctx.translate(-12, -7); ctx.rotate(-.3 + Math.sin(now / 700) * .05);
  ctx.beginPath(); ctx.rect(-4.2, -3.2, 8.4, 6.4); pFS('#4a2a7a', '#d9b45a', .7);
  ctx.beginPath(); ctx.moveTo(0, -3.2); ctx.lineTo(0, 3.2); pStroke('rgba(217,180,90,.8)', .6);
  pGlow(0, 0, 1.4, 1.4, '#7fe9ff'); ctx.restore();
  /* 오른손: 지팡이 + 구슬 */
  ctx.save(); ctx.translate(13.2, -4);
  ctx.beginPath(); ctx.moveTo(0, 14); ctx.lineTo(0, -17); pStroke('#3a2412', 3.6); ctx.beginPath(); ctx.moveTo(0, 14); ctx.lineTo(0, -17); pStroke('#8a6038', 2); ctx.beginPath(); ctx.moveTo(-.5, 12); ctx.lineTo(-.5, -15); pStroke('rgba(255,225,170,.3)', .6);
  for (const y of [-2, 4]) { ctx.beginPath(); ctx.rect(-1.9, y, 3.8, 1.3); pFill('#d9b45a'); }
  const oy = -21 + Math.sin(now / 520) * 1, orb = 4.4 + sw * 2.8;
  ctx.beginPath(); ctx.moveTo(-3.8, -15.5); ctx.quadraticCurveTo(-5.6, -21, -3.6, -25); ctx.moveTo(3.8, -15.5); ctx.quadraticCurveTo(5.6, -21, 3.6, -25); pStroke('#d9b45a', 1.4);   // 구슬 받침 갈고리
  ctx.shadowColor = '#b79cff'; ctx.shadowBlur = 11 + sw * 14;
  pCirc(0, oy, orb); pFill(pRad(0, oy, .5, orb, [[0, '#ffffff'], [.5, '#cdbcff'], [1, '#7a56ff']]));
  ctx.shadowBlur = 0;
  for (let i = 0; i < 2; i++) { const a = now / 380 + i * Math.PI; pCirc(Math.cos(a) * (orb + 4.4), oy + Math.sin(a) * (orb + 4.4) * .55, 1); pFill('#e8dcff'); }   // 구슬 주위 도는 불꽃
  if (sw > 0) { ctx.strokeStyle = 'rgba(200,180,255,' + (sw * .75) + ')'; ctx.lineWidth = 1.5; pCirc(0, oy, orb + 6 * (1 - sw)); ctx.stroke(); }
  ctx.restore();
  /* 얼굴 + 넓은 챙의 뾰족 모자 */
  pEll(0, -8.8, 4.6, 3.4); pFill('#e0bf9c'); pEll(0, -9.2, 2.6, 1); pFill('rgba(255,255,255,.18)');
  pGlow(-2, -9.6, .9, .7, '#7fe9ff'); pGlow(2, -9.6, .9, .7, '#7fe9ff');
  pEll(0, -4.2, 12.4, 10.2); pFS(pLin(-12, -14, 12, 6, [[0, '#3a2278'], [1, '#150a30']]), '#d9b45a', 1.1);          // 챙
  pEll(0, -4.2, 8.2, 6.6); ctx.strokeStyle = 'rgba(217,180,90,.65)'; ctx.lineWidth = .8; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-6, -3.6); ctx.quadraticCurveTo(-2, -14, 3.4 + flap * .2, -2); ctx.quadraticCurveTo(8, 6, 7.6 + flap * .4, 11); ctx.quadraticCurveTo(5, 3, 4.6, -1); ctx.quadraticCurveTo(-1, -7.6, -6, -3.6);  // 휘어 늘어진 모자 끝
  pFS(pLin(-6, -8, 8, 11, [[0, '#8a68e0'], [.5, '#4a2e96'], [1, '#1a0e3e']]), '#0b0618', .9);
  pCirc(-1.6, -5.4, 3.6); pFS(pRad(-2.6, -6.4, .5, 4, [[0, '#a07cf0'], [1, '#2a1858']]), '#0b0618', .8);              // 모자 윗부분
  ctx.beginPath(); ctx.arc(-1.6, -5.4, 4.2, 2.3, 4.2); pStroke('#d9b45a', 1.4);
  pCirc(-6.4, -7.4, 1.4); pFS('#7fe9ff', '#d9b45a', .6);
  ctx.restore();
}

/* ================= 사망 · 부활 연출 (상태 pdeath · 시간표 pdeathTimes — playerhp.js, 설정 PLAYER_DEATH — config.js) =================
   · 쓰러지는 모션: 직업 그림을 그대로 쓰되 몸 전체를 옆으로 눕히고(회전 + 납작하게) 흑백으로 바램 — 세 직업 공통
   · 몸 아래 붉은 파문·핏빛 웅덩이, 몸 위로 떠오르는 푸른 혼불 / 부활: 금빛 빛기둥·파문·반짝임 + 일어서는 모션
   · 화면 전체: 붉은 비네팅 → 암전 → 밝아짐 + '쓰러졌다…' 글자 (drawDeathOverlay — 맨 마지막에 그림) */
const pdEase = (u) => 1 - Math.pow(1 - Math.max(0, Math.min(1, u)), 3);
function pdeathPose(){          // 0 = 서 있음 → 1 = 완전히 쓰러짐 (부활하면 다시 0 으로)
  const T = pdeathTimes(), t = pdeath.t;
  if (t < T.fall) return pdEase(t / T.fall);
  if (t < T.blackEnd + .15) return 1;
  return 1 - pdEase((t - T.blackEnd - .15) / .6);
}
function pdGlow(x, y, r, rgb, a){
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, PTAU); ctx.fill();
}
function drawPlayerDeadBelow(px, py, k){        // 몸 아래: 핏빛 웅덩이 + 퍼지는 붉은 파문
  const T = pdeathTimes(), t = pdeath.t;
  if (t >= T.tele) return;
  ctx.save();
  ctx.fillStyle = 'rgba(96,8,18,' + (.42 * Math.min(1, t / .6)) + ')';
  ctx.beginPath(); ctx.ellipse(px, py + 8, 12 + 26 * k, 5 + 10 * k, 0, 0, PTAU); ctx.fill();
  const u = Math.min(1, t / .9);
  if (u < 1) { ctx.strokeStyle = 'rgba(255,70,60,' + (.7 * (1 - u)) + ')'; ctx.lineWidth = 3 * (1 - u) + .6; ctx.beginPath(); ctx.ellipse(px, py + 6, 14 + 56 * pdEase(u), 6 + 22 * pdEase(u), 0, 0, PTAU); ctx.stroke(); }
  ctx.restore();
}
function drawPlayerDeadAbove(px, py){           // 몸 위: 떠오르는 혼불(쓰러진 뒤) · 부활 빛기둥
  const T = pdeathTimes(), D = PLAYER_DEATH, t = pdeath.t, q = lowSpec ? 3 : 5;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  if (t < T.tele) {
    for (let i = 0; i < q; i++) {
      const s = t - T.fall * .5 - i * .17; if (s <= 0) continue;
      const a = Math.min(1, s * 3) * Math.max(0, 1 - s / 1.25);
      if (a <= .02) continue;
      pdGlow(px + Math.sin(s * 3.2 + i * 2) * 8 + (i - q / 2) * 4, py - 6 - s * 38, 7 * (1 - s / 1.8) + 2, '150,205,255', .85 * a);
    }
  } else if (t >= T.blackEnd) {
    const u = (t - T.blackEnd) / D.revive;
    if (u < 1) {
      const h = 170 * pdEase(u * 2.2), w = 30 * (1 - u * .45), a = Math.pow(1 - u, 1.2);
      const g = ctx.createLinearGradient(0, py + 8, 0, py + 8 - h);
      g.addColorStop(0, 'rgba(255,226,140,' + (.75 * a) + ')'); g.addColorStop(1, 'rgba(255,226,140,0)');
      ctx.fillStyle = g; ctx.fillRect(px - w / 2, py + 8 - h, w, h);
      ctx.strokeStyle = 'rgba(255,236,170,' + (.8 * a) + ')'; ctx.lineWidth = 2.2 * (1 - u) + .5;
      ctx.beginPath(); ctx.ellipse(px, py + 8, 12 + 62 * pdEase(u), 5 + 24 * pdEase(u), 0, 0, PTAU); ctx.stroke();
      for (let i = 0; i < (lowSpec ? 4 : 9); i++) {
        const ph = (u * 1.6 + i * .37) % 1;
        pdGlow(px + Math.sin(i * 2.4 + ph * 4) * 20, py + 4 - ph * 90, 3.2 * (1 - ph) + 1, '255,236,170', .9 * a * (1 - ph));
      }
    }
  }
  ctx.restore();
}
function drawPlayerDead(cx, cy){
  const k = pdeathPose(), px = player.x - cx, py = player.y - cy;
  drawPlayerDeadBelow(px, py, k);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(pdeath.side * k * 1.45);               // 옆으로 쓰러짐
  ctx.scale(1 + .1 * k, 1 - .3 * k);                // 납작하게 널브러짐
  ctx.translate(0, 5 * k); ctx.translate(-px, -py);
  if (k > .02 && 'filter' in ctx) ctx.filter = 'grayscale(' + Math.round(k * 65) + '%) brightness(' + Math.round(100 - k * 30) + '%)';   // 색이 바램 (filter 가 없는 브라우저는 그대로)
  const cls = ACTIVE ? ACTIVE.cls : 'knight';
  if (cls === 'archer') drawPlayerArcher(cx, cy); else if (cls === 'mage') drawPlayerMage(cx, cy); else drawPlayerKnight(cx, cy);
  ctx.restore();
  drawPlayerDeadAbove(px, py);
}
/* 화면 전체 덧칠 (main.js 가 맨 마지막에 부름): 붉은 가장자리 → 암전 → 밝아짐 + 글자 */
function drawDeathOverlay(){
  if (!pdeath.on) return;
  const T = pdeathTimes(), D = PLAYER_DEATH, t = pdeath.t;
  const red = t < T.tele ? Math.min(1, t / T.fall) * .4 : Math.max(0, 1 - (t - T.blackEnd) / D.fadeIn) * .0;
  let black = 0;
  if (t >= T.lieEnd && t < T.tele) black = (t - T.lieEnd) / D.fadeOut;
  else if (t >= T.tele && t < T.blackEnd) black = 1;
  else if (t >= T.blackEnd) black = 1 - Math.min(1, (t - T.blackEnd) / D.fadeIn);
  ctx.save();
  if (red > .01) {
    const g = ctx.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * .25, vw / 2, vh / 2, Math.max(vw, vh) * .75);
    g.addColorStop(0, 'rgba(140,0,12,0)'); g.addColorStop(1, 'rgba(140,0,12,' + red + ')');
    ctx.fillStyle = g; ctx.fillRect(0, 0, vw, vh);
  }
  if (black > .005) { ctx.fillStyle = 'rgba(0,0,0,' + Math.min(1, black) + ')'; ctx.fillRect(0, 0, vw, vh); }
  const ta = Math.min(1, Math.max(0, (t - T.fall * .6) / .5)) * (t < T.blackEnd ? 1 : Math.max(0, 1 - (t - T.blackEnd) / .35));
  if (ta > .01) {
    const cy = (vh - (typeof uiH === 'number' ? uiH : 0)) * .45;
    ctx.globalAlpha = ta; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '800 42px Pretendard, sans-serif'; ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.fillStyle = '#d8453a';
    ctx.strokeText('쓰러졌다…', vw / 2, cy); ctx.fillText('쓰러졌다…', vw / 2, cy);
    if (t >= T.tele - .1) { ctx.font = '600 17px Pretendard, sans-serif'; ctx.lineWidth = 4; ctx.fillStyle = '#e8d9c0'; ctx.strokeText('드워프 상점 앞에서 부활합니다', vw / 2, cy + 40); ctx.fillText('드워프 상점 앞에서 부활합니다', vw / 2, cy + 40); }
  }
  ctx.restore();
}

/* ================= 호출 ================= */
function drawPlayer(cx, cy){
  if (pdeath.on) return drawPlayerDead(cx, cy);   // 사망 · 부활 연출 중
  const cls = ACTIVE ? ACTIVE.cls : 'knight';
  if (cls === 'archer') return drawPlayerArcher(cx, cy);
  if (cls === 'mage') return drawPlayerMage(cx, cy);
  return drawPlayerKnight(cx, cy);
}
