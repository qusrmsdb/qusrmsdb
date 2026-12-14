/* ==============================================================
   render-player.js — 플레이어 — 기사(망토 · 갑옷 · 투구 · 칼 · 휘두르기) · 궁수(두건 · 활) · 마법사(뾰족 모자 · 지팡이)
   drawPlayer() 가 로비에서 고른 캐릭터의 직업(ACTIVE.cls)에 맞는 그림 함수를 부른다. 궁수·마법사는 '대충' 만든 임시 모양.
   (render.js에서 분리됨. 게임 규칙 없이 "모양"만 담당)
   ============================================================== */
"use strict";

/* ---------- 그리기: 직업별 ---------- */
// 공통 준비: 발치 빛 번짐 + 그림자를 그리고, 플레이어 위치로 옮긴 뒤 바라보는 방향으로 돌려 둔다 (끝나면 호출한 쪽에서 ctx.restore())
function playerPrelude(cx, cy, glowRGB){
  const sx = player.x - cx, sy = player.y - cy;
  ctx.save();
  ctx.translate(sx, sy);
  const g = ctx.createRadialGradient(0, 0, 6, 0, 0, 96);
  g.addColorStop(0, 'rgba(' + glowRGB + ',.22)');
  g.addColorStop(1, 'rgba(' + glowRGB + ',0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, 96, 0, 6.3); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.42)';
  ctx.beginPath(); ctx.ellipse(0, PLAYER_R*0.92, PLAYER_R*0.95, PLAYER_R*0.36, 0, 0, 6.3); ctx.fill();
  ctx.rotate(player.dir + Math.PI/2);
}

/* 궁수: 초록 두건 · 가죽 갑옷 · 등 뒤 화살통 · 앞으로 내민 활 (공격하면 시위를 당겼다 놓음) */
function drawPlayerArcher(cx, cy){
  const now = performance.now(), flap = Math.sin(now/210) * 2.4;
  playerPrelude(cx, cy, '110,190,80');
  const capeG = ctx.createLinearGradient(0, 0, 0, 20);
  capeG.addColorStop(0, '#3f6a35'); capeG.addColorStop(1, '#101d0e');
  ctx.fillStyle = capeG;
  ctx.beginPath();
  ctx.moveTo(-7, -3); ctx.quadraticCurveTo(-11, 12 + flap, 0, 18 + flap); ctx.quadraticCurveTo(11, 12 - flap, 7, -3);
  ctx.closePath(); ctx.fill();
  // 등 뒤 화살통 + 화살 깃
  ctx.save(); ctx.rotate(-.3);
  ctx.fillStyle = '#6a4726'; ctx.fillRect(-3, 3, 6, 11);
  ctx.strokeStyle = '#e8ddc4'; ctx.lineWidth = 1.1;
  ctx.beginPath(); ctx.moveTo(-1.6, 3); ctx.lineTo(-1.6, -1); ctx.moveTo(0.4, 3); ctx.lineTo(0.9, -2); ctx.moveTo(2.2, 3); ctx.lineTo(2.6, -1); ctx.stroke();
  ctx.restore();
  // 가죽 갑옷 + 어깨
  const bg = ctx.createLinearGradient(-8, -8, 8, 10);
  bg.addColorStop(0, '#8a6038'); bg.addColorStop(1, '#3a2412');
  ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(0, 1, 7.6, 9, 0, 0, 6.3); ctx.fill();
  ctx.strokeStyle = '#2a1a0e'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(6, 6); ctx.stroke();
  [-1, 1].forEach(sg => { ctx.fillStyle = '#3f6a35'; ctx.beginPath(); ctx.ellipse(sg*8.6, -2, 4.4, 3.8, sg*.3, 0, 6.3); ctx.fill(); });
  // 활: 팔을 앞으로 내밀어 몸 앞에 가로로 든다. 쏘는 순간 시위를 뒤로 당겼다 놓음
  const sw = player.swing > 0 ? 1 - player.swing/.22 : 0;
  const pull = player.swing > 0 ? Math.sin(sw * Math.PI) * 5 : 0;
  ctx.save(); ctx.translate(0, -12);
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#7a5a32'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(-11, 3); ctx.quadraticCurveTo(0, -9, 11, 3); ctx.stroke();
  ctx.strokeStyle = 'rgba(240,232,208,.9)'; ctx.lineWidth = .9;
  ctx.beginPath(); ctx.moveTo(-11, 3); ctx.lineTo(0, 3 + pull); ctx.lineTo(11, 3); ctx.stroke();
  if (sw < .55) {                                   // 화살을 걸어 둔 상태 (발사 후에는 날아가서 안 보임)
    ctx.strokeStyle = '#c9a66a'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(0, 3 + pull); ctx.lineTo(0, -10); ctx.stroke();
    ctx.fillStyle = '#d9d4c0'; ctx.beginPath(); ctx.moveTo(-2, -9); ctx.lineTo(0, -13.5); ctx.lineTo(2, -9); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // 두건 + 얼굴
  const hg = ctx.createLinearGradient(-6, -12, 6, 0);
  hg.addColorStop(0, '#5a8f46'); hg.addColorStop(.6, '#2b4a24'); hg.addColorStop(1, '#0f1c0d');
  ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(0, -5.5, 6.6, 0, 6.3); ctx.fill();
  ctx.fillStyle = '#2b4a24'; ctx.beginPath(); ctx.moveTo(-3.5, -1); ctx.lineTo(3.5, -1); ctx.lineTo(0, 5); ctx.closePath(); ctx.fill();   // 뒤로 늘어진 두건 끝
  ctx.fillStyle = '#caa078'; ctx.beginPath(); ctx.ellipse(0, -8.2, 3.3, 2.4, 0, 0, 6.3); ctx.fill();
  ctx.fillStyle = '#bfff9a'; ctx.shadowColor = '#bfff9a'; ctx.shadowBlur = 5;
  ctx.fillRect(-2.6, -9, 1.5, 1.1); ctx.fillRect(1.1, -9, 1.5, 1.1); ctx.shadowBlur = 0;
  ctx.restore();
}

/* 마법사: 보랏빛 로브 · 뾰족 모자 · 마력 구슬 지팡이 (공격하면 구슬이 번쩍임) */
function drawPlayerMage(cx, cy){
  const now = performance.now(), flap = Math.sin(now/210) * 2.4;
  playerPrelude(cx, cy, '150,110,255');
  const capeG = ctx.createLinearGradient(0, 0, 0, 22);
  capeG.addColorStop(0, '#4b2f8a'); capeG.addColorStop(1, '#150a30');
  ctx.fillStyle = capeG;
  ctx.beginPath();
  ctx.moveTo(-8, -3); ctx.quadraticCurveTo(-13, 13 + flap, 0, 21 + flap); ctx.quadraticCurveTo(13, 13 - flap, 8, -3);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(217,180,90,.5)'; ctx.lineWidth = .8; ctx.stroke();
  // 로브 몸통 + 금빛 장식
  const rg = ctx.createLinearGradient(-8, -8, 8, 10);
  rg.addColorStop(0, '#6c4cc4'); rg.addColorStop(.5, '#3b2478'); rg.addColorStop(1, '#170c33');
  ctx.fillStyle = rg; ctx.beginPath(); ctx.ellipse(0, 1, 8.6, 9.6, 0, 0, 6.3); ctx.fill();
  ctx.strokeStyle = 'rgba(217,180,90,.9)'; ctx.lineWidth = 1.1;
  ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(0, 7); ctx.stroke();
  ctx.fillStyle = '#d9b45a'; [[-4, 3], [4, 5], [-3, -1]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, .9, 0, 6.3); ctx.fill(); });
  [-1, 1].forEach(sg => { ctx.fillStyle = '#4b2f8a'; ctx.beginPath(); ctx.ellipse(sg*9, -2, 4.6, 4, sg*.3, 0, 6.3); ctx.fill(); });
  // 지팡이 + 마력 구슬 (오른손)
  const sw = player.swing > 0 ? player.swing / .22 : 0;
  ctx.save(); ctx.translate(11, -3);
  ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, -15); ctx.stroke();
  const orbR = 3.4 + sw * 2.2;
  ctx.shadowColor = '#b79cff'; ctx.shadowBlur = 8 + sw * 10;
  const og = ctx.createRadialGradient(0, -17, .5, 0, -17, orbR);
  og.addColorStop(0, '#ffffff'); og.addColorStop(.5, '#c9b4ff'); og.addColorStop(1, '#7a56ff');
  ctx.fillStyle = og; ctx.beginPath(); ctx.arc(0, -17, orbR, 0, 6.3); ctx.fill();
  ctx.shadowBlur = 0;
  if (sw > 0) { ctx.strokeStyle = 'rgba(200,180,255,' + (sw * .7) + ')'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(0, -17, orbR + 5 * (1 - sw), 0, 6.3); ctx.stroke(); }
  ctx.restore();
  // 얼굴 + 뾰족 모자(위에서 본 모습: 챙 + 둥근 꼭대기 + 휘어진 끝)
  ctx.fillStyle = '#e0bf9c'; ctx.beginPath(); ctx.ellipse(0, -8.2, 4, 2.8, 0, 0, 6.3); ctx.fill();
  ctx.fillStyle = '#2a1858'; ctx.strokeStyle = '#d9b45a'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.ellipse(0, -4.6, 9.6, 8, 0, 0, 6.3); ctx.fill(); ctx.stroke();
  const hg = ctx.createRadialGradient(-2, -7, 1, 0, -4.5, 6.4);
  hg.addColorStop(0, '#6c4cc4'); hg.addColorStop(1, '#1d1040');
  ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(0, -4.4, 6, 0, 6.3); ctx.fill();
  ctx.strokeStyle = '#d9b45a'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(0, -4.4, 6, 2.4, 4.0); ctx.stroke();
  ctx.fillStyle = '#7fe9ff'; ctx.beginPath(); ctx.arc(-4.4, -7.2, 1.2, 0, 6.3); ctx.fill();   // 모자 장식 보석
  ctx.restore();
}

/* 기사 (기본) — 아래부터 */
function drawPlayer(cx, cy){
  const cls = ACTIVE ? ACTIVE.cls : 'knight';
  if (cls === 'archer') return drawPlayerArcher(cx, cy);
  if (cls === 'mage') return drawPlayerMage(cx, cy);
  const sx = player.x - cx, sy = player.y - cy;
  const now = performance.now();
  ctx.save();
  ctx.translate(sx, sy);

  const g = ctx.createRadialGradient(0, 0, 6, 0, 0, 96);
  g.addColorStop(0, 'rgba(170,30,30,.22)');
  g.addColorStop(1, 'rgba(170,30,30,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, 96, 0, 6.3); ctx.fill();

  ctx.fillStyle = 'rgba(0,0,0,.42)';
  ctx.beginPath(); ctx.ellipse(0, PLAYER_R*0.92, PLAYER_R*0.95, PLAYER_R*0.36, 0, 0, 6.3); ctx.fill();

  ctx.rotate(player.dir + Math.PI/2);

  const flap = Math.sin(now/210) * 2.4;
  const capeG = ctx.createLinearGradient(0, 0, 0, 20);
  capeG.addColorStop(0, '#5a0f14'); capeG.addColorStop(1, '#1c0507');
  ctx.fillStyle = capeG;
  ctx.beginPath();
  ctx.moveTo(-7.5, -3);
  ctx.quadraticCurveTo(-11.5, 12 + flap, 0, 19 + flap);
  ctx.quadraticCurveTo(11.5, 12 - flap, 7.5, -3);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(217,180,90,.35)'; ctx.lineWidth = .8; ctx.stroke();

  const armorG = ctx.createLinearGradient(-8, -8, 8, 10);
  armorG.addColorStop(0, '#4e4e5e'); armorG.addColorStop(.45, '#2c2c38'); armorG.addColorStop(1, '#121218');
  ctx.fillStyle = armorG;
  ctx.beginPath(); ctx.ellipse(0, 1, 8.2, 9.4, 0, 0, 6.3); ctx.fill();
  ctx.strokeStyle = 'rgba(50,62,70,.55)'; ctx.lineWidth = .9; ctx.stroke();

  ctx.strokeStyle = 'rgba(217,180,90,.85)'; ctx.lineWidth = 1.1;
  ctx.beginPath(); ctx.moveTo(0, -3.5); ctx.lineTo(0, 5); ctx.moveTo(-3, 0); ctx.lineTo(3, 0); ctx.stroke();

  [-1, 1].forEach(sgn => {
    const ag = ctx.createRadialGradient(sgn*9-1, -4, 1, sgn*9, -2, 6);
    ag.addColorStop(0, '#5a5a6c'); ag.addColorStop(.6, '#2c2c38'); ag.addColorStop(1, '#14141a');
    ctx.fillStyle = ag;
    ctx.beginPath(); ctx.ellipse(sgn*9, -2, 5.2, 4.4, sgn*0.3, 0, 6.3); ctx.fill();
    ctx.strokeStyle = 'rgba(217,180,90,.5)'; ctx.lineWidth = .8; ctx.stroke();
  });

  const hg = ctx.createLinearGradient(-6, -12, 6, 0);
  hg.addColorStop(0, '#52526a'); hg.addColorStop(.55, '#2a2a36'); hg.addColorStop(1, '#101016');
  ctx.fillStyle = hg;
  ctx.beginPath(); ctx.arc(0, -5.5, 6.6, 0, 6.3); ctx.fill();
  ctx.strokeStyle = 'rgba(50,62,70,.6)'; ctx.lineWidth = .9; ctx.stroke();
  ctx.fillStyle = '#050507';
  ctx.beginPath(); ctx.rect(-4.2, -7.4, 8.4, 3.2); ctx.fill();
  ctx.fillStyle = '#ff3b2a'; ctx.shadowColor = '#ff3b2a'; ctx.shadowBlur = 6; ctx.fillRect(-3, -6.4, 6, 1.1); ctx.shadowBlur = 0;
  ctx.strokeStyle = '#d9b45a'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, -7); ctx.stroke();
  ctx.strokeStyle = '#b83b30'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -11.4);
  ctx.quadraticCurveTo(3 + flap*0.4, -16, 8 + flap*0.5, -13.5);
  ctx.stroke();

  const sw = player.swing > 0 ? (1 - player.swing/.22) : 0;
  const ang = -1.15 + sw * 2.0;
  ctx.save();
  ctx.translate(10.5, -1.5);
  ctx.rotate(ang);
  ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(0, -2.5); ctx.stroke();
  ctx.strokeStyle = '#d9b45a'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(-4, -3); ctx.lineTo(4, -3); ctx.stroke();
  ctx.shadowColor = 'rgba(255,70,50,.95)'; ctx.shadowBlur = 9;
  const bg = ctx.createLinearGradient(0, -4, 0, -22);
  const blade = equip ? WEAPONS[equip.id].color : '#e6e6f0';
  bg.addColorStop(0, '#8f93a6'); bg.addColorStop(.5, blade); bg.addColorStop(1, equip ? blade : '#50546a');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(-1.7, -4); ctx.lineTo(-1.7, -18); ctx.lineTo(0, -22.5); ctx.lineTo(1.7, -18); ctx.lineTo(1.7, -4);
  ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,80,60,.9)'; ctx.lineWidth = .8;
  ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(0, -16); ctx.moveTo(-1, -10); ctx.lineTo(1, -12); ctx.stroke();
  ctx.restore();

  if (player.swing > 0) {
    const a = player.swing/.22;
    ctx.strokeStyle = 'rgba(255,110,90,' + (a*0.75) + ')';
    ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.arc(0, 0, 23, -1.5, 1.1); ctx.stroke();
    ctx.strokeStyle = 'rgba(246,226,162,' + (a*0.5) + ')';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, 0, 27, -1.4, 1.0); ctx.stroke();
  }

  ctx.restore();
}
