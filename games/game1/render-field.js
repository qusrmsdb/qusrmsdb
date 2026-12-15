/* ==============================================================
   render-field.js — 비연 현장 보스전 연출: 어둠 · 전투 구역 경계 · 번개
   (게임 규칙 없이 "모양"만 담당. 상태는 field.js 의 dungeon.field, 수치는 config.js BIYEON_FIELD)
   · drawFieldDark    : 바닥 위에 어둠을 덧칠 (몬스터·캐릭터·예고 표시는 이 위에 그려져 밝게 보임)
   · drawFieldArena   : 비연 전투 구역 경계 (점선 + 옅은 빛)
   · drawFieldOverlay : 캐릭터 위에 옅은 푸른 어둠 + 번개 줄기
   · drawFieldFlash   : 번개 번쩍임 — 월드 좌표가 아닌 화면 전체 (main.js 가 ctx.restore() 뒤에 부름)
   ============================================================== */
"use strict";

function drawFieldDark(cx, cy){
  const F = dungeon.field; if (!F || F.dark <= 0) return;
  ctx.fillStyle = 'rgba(3,5,18,' + (BIYEON_FIELD.dark * F.dark) + ')';
  ctx.fillRect(0, 0, vw, vh);   // main.js 가 맵 영역으로 clip 해 둔 상태
}

function drawFieldArena(cx, cy){
  const F = dungeon.field; if (!F || F.dark <= 0 || F.phase === 'out' && F.dark < .02) return;
  const R = F.rect, x = R.x - cx, y = R.y - cy, a = F.dark;
  if (x > vw + 40 || y > vh + 40 || x + R.w < -40 || y + R.h < -40) return;
  const t = performance.now() / 1000, pulse = .65 + .35 * Math.sin(t * 2.4);
  ctx.save();
  ctx.fillStyle = 'rgba(150,170,255,' + (.05 * a) + ')'; ctx.fillRect(x, y, R.w, R.h);   // 구역 안 바닥이 살짝 밝게
  ctx.strokeStyle = 'rgba(170,190,255,' + (.55 * a * pulse) + ')'; ctx.lineWidth = 4;
  ctx.setLineDash([22, 14]); ctx.lineDashOffset = -t * 30; ctx.strokeRect(x, y, R.w, R.h);
  ctx.setLineDash([]); ctx.strokeStyle = 'rgba(255,255,255,' + (.22 * a) + ')'; ctx.lineWidth = 1.5; ctx.strokeRect(x + 5, y + 5, R.w - 10, R.h - 10);
  ctx.restore();
}

/* 번개 줄기 한 개: 화면 위쪽 밖에서 (B.x, B.y) 로 내리꽂힘. 깜빡이며 사라짐 */
function drawFieldBolt(B, cx, cy){
  const k = 1 - B.t / B.life; if (k <= 0) return;
  const x1 = B.x - cx, y1 = B.y - cy, y0 = -90, seed = B.seed + Math.floor(B.t * 28) * 7.31;   // 프레임마다 모양이 살짝 바뀌어 지직거림
  if (x1 < -300 || x1 > vw + 300 || y1 < -40) return;
  const rn = (i) => { const s = Math.sin(seed + i * 12.9898) * 43758.5453; return s - Math.floor(s) - .5; };
  const x0 = x1 + rn(99) * 120, n = 15, pts = [];
  for (let i = 0; i <= n; i++) { const u = i / n; pts.push([x0 + (x1 - x0) * u + (i === 0 || i === n ? 0 : rn(i) * 70 * B.w * (1 - u * .35)), y0 + (y1 - y0) * u]); }
  const path = (P) => { ctx.beginPath(); P.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); };
  const bi = 6 + Math.floor(rn(77) * 3), bp = [];   // 가지 하나
  for (let i = bi, m = 0; i <= n && m < 5; i++, m++) bp.push(i === bi ? pts[i] : [bp[m - 1][0] + 34 * (rn(200) > 0 ? 1 : -1) + rn(i + 40) * 26, bp[m - 1][1] + (y1 - y0) / n * .9]);
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (!lowSpec) {   // 바닥에 닿는 자리 빛무리
    const g = ctx.createRadialGradient(x1, y1, 4, x1, y1, 110 * B.w); g.addColorStop(0, 'rgba(210,225,255,' + (.7 * k) + ')'); g.addColorStop(1, 'rgba(120,150,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x1, y1, 120 * B.w, 55 * B.w, 0, 0, 6.3); ctx.fill();
    ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(110,140,255,' + (.28 * k) + ')'; ctx.lineWidth = 16 * B.w; path(pts); ctx.stroke();   // 바깥 번짐
    ctx.lineWidth = 9 * B.w; ctx.strokeStyle = 'rgba(170,195,255,' + (.35 * k) + ')'; path(bp); ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.strokeStyle = 'rgba(195,215,255,' + (.8 * k) + ')'; ctx.lineWidth = 6 * B.w; path(pts); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,' + k + ')'; ctx.lineWidth = 2.4 * B.w; path(pts); ctx.stroke();
  ctx.lineWidth = 1.6 * B.w; path(bp); ctx.stroke();
  ctx.restore();
}

function drawFieldOverlay(cx, cy){
  const F = dungeon.field; if (!F) return;
  if (F.dark > 0) { ctx.fillStyle = 'rgba(8,12,40,' + (.14 * F.dark) + ')'; ctx.fillRect(0, 0, vw, vh); }   // 캐릭터 위에도 옅게 — 바닥만 어둡고 캐릭터만 밝아 보이는 걸 줄임
  for (const B of F.bolts) drawFieldBolt(B, cx, cy);
}

function drawFieldFlash(){
  const F = dungeon.field; if (!F || F.flash <= .01) return;
  ctx.fillStyle = 'rgba(225,235,255,' + Math.min(.9, F.flash * .85) + ')';
  ctx.fillRect(0, 0, vw, vh);
}
