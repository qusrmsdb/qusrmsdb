/* ==============================================================
   render-coast.js — 해안가 맵(config.js MAPS.sea) 그리기: 모래사장 · 해안선 · 바다 · 해변 장식
   게임 규칙 없이 "모양"만 담당. 좌표 함수(shoreY · seaSpot)는 world.js.
   ★ 레비아탄 예정: seaSpot(m) 주변의 깊은 바다(SEA_LAIR)는 장식 없이 비워 둠 — 보스는 여기서 솟아오르게 하면 됨
   ============================================================== */
"use strict";

const SEA_LAIR = { rx: 540, ry: 210 };   // 깊은 바다(보스 자리) 크기

const sandPattern = (() => {
  const c0 = document.createElement('canvas'); c0.width = c0.height = 180;
  const c = c0.getContext('2d');
  c.fillStyle = '#b7a077'; c.fillRect(0, 0, 180, 180);
  for (let i = 0; i < 700; i++) {
    c.fillStyle = Math.random() < .5 ? 'rgba(240,226,188,.4)' : 'rgba(110,90,58,.28)';
    const s = Math.random() < .93 ? 1 : 2.2;
    c.fillRect(Math.random() * 178, Math.random() * 178, s, s);
  }
  return ctx.createPattern(c0, 'repeat');
})();

function drawCoast(m, cx, cy){
  const R = mapRect(m), now = performance.now() / 1000;
  const x0 = Math.max(R.x, cx - 40), x1 = Math.min(R.x + R.w, cx + vw + 40);
  if (x1 <= x0) return;

  // 모래사장 (무늬는 월드에 고정)
  ctx.save(); ctx.translate(-cx, -cy);
  ctx.fillStyle = sandPattern; ctx.fillRect(x0, Math.max(R.y, cy - 40), x1 - x0, Math.min(R.y + R.h, cy + vh + 40) - Math.max(R.y, cy - 40));

  if (cy < 160) {
    // 해안선을 따라가는 띠: off 만큼 밀고 amp 만큼 출렁이는 곡선 아래 경계
    const edge = (off, amp, sp) => { for (let x = x0; x <= x1 + 24; x += 24) { const y = shoreY(x) + off + Math.sin(x / 70 + now * sp) * amp; if (x === x0) ctx.moveTo(x, y); else ctx.lineTo(x, y); } };
    const band = (off, color, amp, sp) => { ctx.beginPath(); edge(off, amp, sp); ctx.lineTo(x1 + 24, R.y); ctx.lineTo(x0, R.y); ctx.closePath(); ctx.fillStyle = color; ctx.fill(); };
    const foam = (off, a, w, amp, sp) => { ctx.beginPath(); edge(off, amp, sp); ctx.strokeStyle = 'rgba(236,250,248,' + a + ')'; ctx.lineWidth = w; ctx.stroke(); };
    const tide = Math.sin(now * .7) * 9;   // 잔잔하게 들고 나는 물

    band(46, 'rgba(105,82,50,.38)', 2, .4);                 // 젖은 모래
    const g = ctx.createLinearGradient(0, R.y, 0, 60);
    g.addColorStop(0, '#0c2c4a'); g.addColorStop(.45, '#14537a'); g.addColorStop(.8, '#23889a'); g.addColorStop(1, '#6cc4b8');
    band(tide, g, 3, 1.1);                                   // 바다
    foam(tide, .9, 4, 3, 1.1);
    foam(tide - 16, .3, 2, 5, .8);

    // 밀려오는 잔물결
    for (let i = 0; i < 4; i++) {
      const p = (now * .09 + i / 4) % 1;
      foam(-190 + p * 170, (Math.sin(p * Math.PI) * .26).toFixed(3), 2, 7, .6 + i * .1);
    }

    // 깊은 바다 (레비아탄 자리)
    const L = seaSpot(m);
    ctx.save(); ctx.translate(L.x, L.y); ctx.scale(1, SEA_LAIR.ry / SEA_LAIR.rx);
    const d = ctx.createRadialGradient(0, 0, 30, 0, 0, SEA_LAIR.rx);
    d.addColorStop(0, 'rgba(2,8,22,.85)'); d.addColorStop(.6, 'rgba(4,20,42,.55)'); d.addColorStop(1, 'rgba(4,20,42,0)');
    ctx.fillStyle = d; ctx.beginPath(); ctx.arc(0, 0, SEA_LAIR.rx, 0, 6.3); ctx.fill();
    for (let i = 0; i < 3; i++) {   // 천천히 번지는 파문
      const p = (now * .12 + i / 3) % 1;
      ctx.strokeStyle = 'rgba(150,220,230,' + ((1 - p) * .22).toFixed(3) + ')'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 60 + p * (SEA_LAIR.rx - 100), 0, 6.3); ctx.stroke();
    }
    ctx.restore();

    // 햇빛 반짝임 · 양 끝의 갯바위 (가운데는 비워 둠)
    if (!lowSpec) for (let i = 0; i < 110; i++) {
      const x = R.x + (i * 397.3) % R.w, y = R.y + 30 + (i * 151.7) % (-R.y - 60), a = Math.sin(now * 1.6 + i * 2.4);
      if (a <= .3 || x < x0 || x > x1) continue;
      ctx.fillStyle = 'rgba(220,248,255,' + ((a - .3) * .6).toFixed(3) + ')'; ctx.fillRect(x - 5, y, 10, 1.6);
    }
    for (const [rx, ry, s] of [[180, -300, 1.5], [300, -255, .8], [R.w - 230, -340, 1.7], [R.w - 380, -290, .9]]) {
      const x = R.x + rx;
      if (x < x0 - 90 || x > x1 + 90) continue;
      ctx.strokeStyle = 'rgba(236,250,248,' + (.45 + .2 * Math.sin(now * 2 + rx)).toFixed(3) + ')'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(x, ry + 4, 48 * s, 12 * s, 0, 0, 6.3); ctx.stroke();
      ctx.fillStyle = '#34424a'; ctx.beginPath();
      ctx.moveTo(x - 42 * s, ry); ctx.lineTo(x - 22 * s, ry - 34 * s); ctx.lineTo(x - 2 * s, ry - 24 * s); ctx.lineTo(x + 14 * s, ry - 48 * s); ctx.lineTo(x + 44 * s, ry); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#56686e'; ctx.beginPath(); ctx.moveTo(x - 22 * s, ry - 34 * s); ctx.lineTo(x - 10 * s, ry - 4 * s); ctx.lineTo(x - 36 * s, ry - 4 * s); ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
}

/* 해변 장식 — world.js props 의 k */
function drawCoastProp(p, x, y){
  const s = p.s;
  ctx.save(); ctx.translate(x, y);
  const oval = (ox, oy, rx, ry, c, rot = 0) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(ox, oy, rx, ry, rot, 0, 6.3); ctx.fill(); };
  if (p.k === 'pebble') { oval(0, 0, 3.6 * s, 2.4 * s, '#8f8a7c'); oval(6 * s, 2 * s, 2 * s, 1.5 * s, '#d6cfbc'); }
  else if (p.k === 'shell') {
    ctx.fillStyle = '#f1ddd0'; ctx.beginPath(); ctx.moveTo(0, 3 * s); ctx.arc(0, 3 * s, 7 * s, Math.PI * 1.15, Math.PI * 1.85); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#b98a7c'; ctx.lineWidth = .8; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(0, 3 * s); ctx.lineTo(i * 3.2 * s, -3 * s); ctx.stroke(); }
  } else if (p.k === 'starfish') {
    ctx.rotate(p.x % 6); ctx.fillStyle = '#d2714a'; ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = (i % 2 ? 2.4 : 6.5) * s; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    ctx.closePath(); ctx.fill(); oval(0, 0, 1.4 * s, 1.4 * s, '#f0ac80');
  } else if (p.k === 'driftwood') {
    ctx.rotate((p.x % 10) / 10 - .5); ctx.strokeStyle = '#6f573d'; ctx.lineCap = 'round';
    ctx.lineWidth = 4.5 * s; ctx.beginPath(); ctx.moveTo(-13 * s, 0); ctx.lineTo(12 * s, 0); ctx.stroke();
    ctx.lineWidth = 2.2 * s; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(6 * s, -7 * s); ctx.stroke();
  } else {   // reed: 모래 언덕 풀
    ctx.strokeStyle = 'rgba(110,128,62,.85)'; ctx.lineWidth = 1.3; ctx.beginPath();
    for (let i = -2; i <= 2; i++) { ctx.moveTo(i * 2, 0); ctx.quadraticCurveTo(i * 3, -6 * s, i * 6, -9 * s + Math.abs(i) * 2); }
    ctx.stroke();
  }
  ctx.restore();
}
