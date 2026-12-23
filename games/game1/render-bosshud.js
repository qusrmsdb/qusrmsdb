/* ==============================================================
   render-bosshud.js — 보스전 상단 보스 체력바 (화면 위쪽 가로로 긴 바 + 보스 초상화)   ※ 보스 전체를 다루는 파일 (비연 · 네크로맨서 …)
   · 보스전이 '시작될 때'(비연은 등장 연출이 끝나 공격을 시작할 때, 네크로맨서는 그 맵에 서 있는 동안) 위에서 스르륵 내려오고,
     보스가 사라지면 위로 올라가며 사라짐. 그리는 것만 담당 (게임 규칙 없음).
   · 지금 어떤 보스가 싸우는 중인지는 아래 BOSS_LIVE (보스 id → 체력 상태를 돌려주는 함수). 보스를 늘리면 거기 한 줄 추가.
   · 체력바: 남은 체력(붉은색) + 방금 깎인 만큼 잠깐 남는 노란 잔상 + 숫자(현재/최대) + (비연) 상승 기류 발동선(config-biyeon.js BIYEON_AI.updraft.triggerHp)
   · 초상화: portraits/boss/<id>.png (boss.js bossPortraitSrc). 파일이 없으면 게임 그림에서 한 번만 잘라 구움 (BOSS_FACE) — 매 프레임 다시 그리지 않음
   · main.js 의 frame() 끝(화면 좌표 구간)에서 drawBossHud() 를 부름. render-biyeon.js · render-necro-art.js 뒤에 로드.
   ★ 크기·색은 아래 BOSS_HUD 값만 고치면 됨.
   ============================================================== */
"use strict";

const BOSS_HUD = {
  maxW: 900,      // 바 전체 가로 최대 길이(px) — 화면이 좁으면 자동으로 줄어듦
  portrait: 100,  // 초상화 세로(px) — 작은 화면에서는 자동으로 줄어듦
  wide: 1.6,      // 초상화 가로 = 세로 × 이 값 (1 = 정사각형)
  barH: 28,       // 체력바 두께(px)
  top: 12,        // 화면 위에서 떨어진 거리(px)
  slide: 130,      // 나타날 때 위에서 내려오는 거리(px)
  cropW: 210,     // 초상화로 보여 줄 그림 범위(설계 px, 작을수록 얼굴이 크게 나옴)
};
const bossHud = { a: 0, shown: false, lag: 1, last: null, t: performance.now(), cv: null, cvKey: '' };

// 지금 화면에 맞는 크기 (초상화 128px 기준으로 함께 줄어듦)
function bossHudLayout(){
  const H = BOSS_HUD, P = Math.round(Math.min(H.portrait, Math.max(80, Math.min(vw * .22, vh * .2))));
  const W = Math.min(H.maxW, vw - 24), x0 = Math.round((vw - W) / 2);
  const top = H.top + (x0 + W > vw - 250 ? 44 : 0);                     // 오른쪽 위 확대 슬라이더와 겹치면 그 아래로
  return { P, PW: Math.round(P * H.wide), W, x0, top, s: P / 128, bottom: top + P };
}

// 초상화 그림: portraits/boss/<보스 id>.png (config-boss.js BOSSES · 경로는 boss.js bossPortraitSrc)
const bossImg = {};
for (const b of BOSSES) { const im = new Image(); im.src = bossPortraitSrc(b); bossImg[b.id] = im; }
const necroImg2 = new Image();   // 네크로맨서 2페이즈 초상화 (config-necro.js NECROMANCER.portrait2)
necroImg2.src = bossPortraitSrc({ id: 'necromancer', portrait: NECROMANCER.portrait2 });
// 파일이 없을 때 쓰는 임시 초상화 — 보스 id → 액자 크기에 맞춘 캔버스를 돌려주는 함수 (아래에 있음). 없는 보스는 빈 액자
const BOSS_FACE = { biyeon: () => biyeonPortraitCanvas(), necromancer: () => necroPortraitCanvas() };
function drawBossPortrait(id, x, y, PW, P, phase2){
  const im = phase2 && necroImg2.complete && necroImg2.naturalWidth ? necroImg2 : bossImg[id], face = BOSS_FACE[id];
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, PW, P, 12); ctx.clip();
  if (im && im.complete && im.naturalWidth) {   // 비율이 달라도 가운데를 꽉 차게
    const s = Math.max(PW / im.naturalWidth, P / im.naturalHeight), sw = PW / s, sh = P / s;
    ctx.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, x, y, PW, P);
  } else if (face) ctx.drawImage(face(), x, y, PW, P);
  else { ctx.fillStyle = '#132319'; ctx.fillRect(x, y, PW, P); }
  ctx.restore();
}

// 초상화: 비연 그림을 머리 중심으로 잘라서 둥근 사각 액자 안에 한 번만 그림
function biyeonPortraitCanvas(){
  const P = BOSS_HUD.portrait, PW = Math.round(P * BOSS_HUD.wide), d = Math.min(2, window.devicePixelRatio || 1), key = P + '|' + PW + '|' + d + '|' + BOSS_HUD.cropW;
  if (bossHud.cv && bossHud.cvKey === key) return bossHud.cv;
  const cv = document.createElement('canvas'); cv.width = Math.ceil(PW * d); cv.height = Math.ceil(P * d);
  const c = cv.getContext('2d'); c.scale(d, d);
  const rr = (x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  c.save(); rr(0, 0, PW, P, 12); c.clip();
  const bg = c.createRadialGradient(PW * .45, P * .4, 4, PW / 2, P / 2, PW * .75); bg.addColorStop(0, '#2d4a78'); bg.addColorStop(1, '#0a1020');
  c.fillStyle = bg; c.fillRect(0, 0, PW, P);
  try {
    const k = P / BOSS_HUD.cropW;
    c.translate(PW / 2, P / 2); c.scale(k, k); c.translate(72, 27);   // 머리 중심(-72,-27)을 상자 가운데로
    biyeonArt.render(c, 0.7, BIYEON.size, {});                      // S 를 본체와 같게 줘서 스프라이트 캐시를 다시 굽지 않음
  } catch (e) {}
  biyeonArt.use(ctx);   // 그림 도구가 계속 메인 캔버스를 쓰도록 되돌림
  c.restore();
  bossHud.cv = cv; bossHud.cvKey = key;
  return cv;
}

// 네크로맨서 초상화: 서 있는 그림의 머리를 잘라 한 번만 액자에 담음
let necroFace = null;
function necroPortraitCanvas(){
  if (necroFace) return necroFace;
  if (!necroView) necroView = necroBuild();
  const P = BOSS_HUD.portrait, PW = Math.round(P * BOSS_HUD.wide), d = Math.min(2, window.devicePixelRatio || 1), Q = necroView.Q, A = necroArt.PAD;
  const full = document.createElement('canvas'); full.width = necroView.c.width; full.height = necroView.c.height;
  necroView.art.draw(full.getContext('2d'), A * Q, A * Q, 0, 0);
  const cv = document.createElement('canvas'); cv.width = Math.ceil(PW * d); cv.height = Math.ceil(P * d);
  const c = cv.getContext('2d'); c.scale(d, d);
  c.beginPath(); c.roundRect(0, 0, PW, P, 12); c.clip();
  c.fillStyle = '#132319'; c.fillRect(0, 0, PW, P);
  c.drawImage(full, (A + 441 - 115 * BOSS_HUD.wide) * Q, (A + 300 - 115) * Q, 230 * BOSS_HUD.wide * Q, 230 * Q, 0, 0, PW, P);
  return necroFace = cv;
}

/* 지금 체력바에 띄울 보스 — 보스 id → { name, hp, max } 또는 null (싸우는 중이 아님). BOSSES 순서대로 보고 먼저 걸리는 보스를 띄움 */
const BOSS_LIVE = {
  biyeon: () => {   // 현장 보스전: 등장 연출(hidden · intro)이 끝난 뒤부터
    const b = biyeonCur();
    return b && b.tg && !b.hidden && !b.intro ? { name: b.name, hp: b.tg.hp, max: b.tg.maxHp } : null;
  },
  necromancer: () => {   // 고블린 동굴에 서 있는 동안
    const m = necromancer;
    return monsters.includes(m) && mapNow() === m.map ? { name: m.t.name, hp: m.hp, max: m.maxHp, phase2: necroPhase2() } : null;
  },
};
function bossLiveNow(){
  for (const b of BOSSES) { const f = BOSS_LIVE[b.id], s = f && f(); if (s) return { id: b.id, name: s.name, hp: Math.max(0, s.hp), max: s.max, phase2: s.phase2 }; }
  return null;
}

function drawBossHud(){
  const now = performance.now(), dt = Math.min(.1, (now - bossHud.t) / 1000); bossHud.t = now;
  const live = bossLiveNow(), on = !!live;
  if (live) bossHud.last = live;
  if (on && !bossHud.shown) { bossHud.lag = bossHud.last.hp / bossHud.last.max; }   // 새 전투 시작: 잔상 초기화
  bossHud.shown = on;
  bossHud.a += ((on ? 1 : 0) - bossHud.a) * Math.min(1, dt * 7);
  if (bossHud.a < .01 || !bossHud.last) { if (!on) bossHud.a = 0; return; }

  const L = bossHud.last, ratio = L.max > 0 ? L.hp / L.max : 0, H = BOSS_HUD;
  bossHud.lag = bossHud.lag > ratio ? Math.max(ratio, bossHud.lag - dt * .35) : ratio;   // 잔상: 천천히 따라 내려옴

  const { P, PW, W, x0, top, s } = bossHudLayout();
  const y0 = Math.round(top - (1 - bossHud.a) * H.slide);
  const barH = Math.round(H.barH * s), ph = Math.round(84 * s);
  const px = x0, py = y0, bx = x0 + PW + 14, bw = W - PW - 14 - 14, by = y0 + Math.round(P / 2);

  ctx.save();
  ctx.globalAlpha = bossHud.a;
  // 뒤 판
  const panelY = y0 + (P - ph) / 2;
  const g = ctx.createLinearGradient(0, panelY, 0, panelY + ph); g.addColorStop(0, 'rgba(26,14,20,.92)'); g.addColorStop(1, 'rgba(10,6,10,.92)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x0 + PW / 2, panelY, W - PW / 2, ph, [0, 10, 10, 0]); ctx.fill();
  ctx.strokeStyle = 'rgba(222,178,92,.85)'; ctx.lineWidth = 1.5; ctx.stroke();
  // 이름 · 숫자
  ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
  ctx.textAlign = 'left'; ctx.font = '700 ' + Math.round(Math.max(18, 27 * s)) + 'px Hahmlet, serif';
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,6,10,.9)'; ctx.strokeText(L.name, bx, by - 9); ctx.fillStyle = '#f3d58a'; ctx.fillText(L.name, bx, by - 9);
  ctx.textAlign = 'right'; ctx.font = '600 ' + Math.round(Math.max(12, 17 * s)) + 'px Pretendard, sans-serif'; ctx.fillStyle = 'rgba(240,226,200,.92)';
  ctx.fillText(fmt(Math.ceil(L.hp)) + ' / ' + fmt(L.max) + '  (' + Math.ceil(ratio * 100) + '%)', bx + bw, by - 9);
  // 체력바
  ctx.fillStyle = 'rgba(0,0,0,.65)'; ctx.fillRect(bx - 2, by - 1, bw + 4, barH + 2);
  ctx.fillStyle = '#ffe08a'; ctx.fillRect(bx, by, bw * bossHud.lag, barH);                // 방금 깎인 잔상
  const hg = ctx.createLinearGradient(0, by, 0, by + barH); hg.addColorStop(0, '#ff7a66'); hg.addColorStop(1, '#a01a24');
  ctx.fillStyle = hg; ctx.fillRect(bx, by, bw * ratio, barH);
  ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(bx, by, bw * ratio, 3);              // 윗면 광택
  if (L.id === 'biyeon' && typeof BIYEON_AI !== 'undefined' && BIYEON_AI.updraft && BIYEON_AI.updraft.triggerHp > 0 && BIYEON_AI.updraft.triggerHp < 1) {   // 상승 기류 발동 체력선
    const tx = bx + bw * BIYEON_AI.updraft.triggerHp; ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(Math.round(tx) - 1, by - 2, 2, barH + 4);
  }
  ctx.strokeStyle = 'rgba(222,178,92,.9)'; ctx.lineWidth = 1.4; ctx.strokeRect(bx - 2, by - 1, bw + 4, barH + 2);
  // 초상화 + 금 테두리
  drawBossPortrait(L.id, px, py, PW, P, L.phase2);
  ctx.beginPath(); ctx.roundRect(px, py, PW, P, 12); ctx.strokeStyle = '#e0b45a'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.beginPath(); ctx.roundRect(px + 3, py + 3, PW - 6, P - 6, 9); ctx.strokeStyle = 'rgba(40,22,10,.7)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.restore();
}

/* 보스 처치 클리어타임 — 화면 가운데 위쪽에 SHOW 초 동안 표시 (field.js 가 bossClearShow 를 부름, main.js 가 drawBossClear 로 그림) */
const bossClear = { t0: -1e9, name: '', time: '', SHOW: 6 };
function bossClearShow(name, sec){
  const cs = Math.max(0, Math.floor(sec * 100)), p = n => String(n).padStart(2, '0');   // 1/100초
  Object.assign(bossClear, { t0: performance.now(), name, time: p(Math.floor(cs / 6000)) + ':' + p(Math.floor(cs / 100) % 60) + '.' + p(cs % 100) });
}
function drawBossClear(){
  const t = (performance.now() - bossClear.t0) / 1000;
  if (t < 0 || t > bossClear.SHOW) return;
  const w = Math.min(380, vw - 32), h = 112, x = (vw - w) / 2, y = Math.round(vh * .39);
  ctx.save();
  ctx.globalAlpha = Math.min(1, t / .25, (bossClear.SHOW - t) / .6);
  ctx.fillStyle = 'rgba(18,10,16,.9)'; ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(222,178,92,.95)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f3d58a'; ctx.font = '700 18px Hahmlet, serif'; ctx.fillText(bossClear.name + ' 처치 · 클리어타임', vw / 2, y + 30);
  ctx.fillStyle = '#fff'; ctx.font = '800 44px Pretendard, sans-serif'; ctx.fillText(bossClear.time, vw / 2, y + 74);
  ctx.restore();
}
