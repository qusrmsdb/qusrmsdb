/* ==============================================================
   render-monsters.js — 몬스터 15종 + 왕 몬스터 (구역 테마 오라 → 몸체)  ·  다크 판타지 리디자인   [분할됨: 종류별 그림은 render-monsters-forest/cave/coast/ruins/demon.js]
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
const ART_TOP    = { slime:1.05, boar:1.45, wolf:1.35, goblin:1.1, skeleton:1.3, zombie:1.3, turtle:1.1, lizardman:1.7, seaserpent:1.75, ogre:1.3, golem:1.35, gargoyle:1.7, lich:1.8, demon:1.4, dragon:1.75 };
const ART_SHADOW = { slime:1.1, boar:1.15, wolf:1.15, goblin:1.0, skeleton:.95, zombie:1.0, turtle:1.45, lizardman:1.2, seaserpent:1.35, ogre:1.25, golem:1.15, gargoyle:1.2, lich:1.3, demon:1.3, dragon:1.5 };

const MONSTER_KIT = (() => {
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
  return { TAU, ell, circ, poly, line, F, S, FS, both, lin, rad, eye, batWing, flame };
})();

/* 종류별 그림 함수는 render-monsters-forest / cave / coast / ruins / demon.js 가 채웁니다 (이 파일 바로 다음에 로드) */
const MONSTER_ART = {};

/* ---------- 그리기: 구역 오라 → 몬스터 ---------- */
function drawMonster(m, cx, cy){
  if (m.nec) return drawNecromancer(m, cx, cy);   // 보스 네크로맨서는 전용 그림 (render-necro.js)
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
