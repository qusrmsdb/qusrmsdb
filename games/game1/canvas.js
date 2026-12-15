/* ==============================================================
   canvas.js — 캔버스 준비
   게임 화면(canvas) 연결, 화면 크기 맞춤, 잔디 무늬.
   ============================================================== */
"use strict";

/* ---------- 캔버스 ---------- */
const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
let vw = 0, vh = 0, dpr = 1;
/* 저사양 모드 (config.js LOW_SPEC) — 저장값이 없으면 defaultOn('auto' = 터치 기기에서 켬). 버튼은 hud.js setLowSpec */
const isMobileDevice = (() => { try { return matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent); } catch (e) { return false; } })();
let lowSpec = (() => { const v = num(K.lowSpec, -1); if (v === 0 || v === 1) return v === 1; return LOW_SPEC.defaultOn === 'auto' ? isMobileDevice : !!LOW_SPEC.defaultOn; })();
// 그림자 번짐(shadowBlur)은 모바일에서 특히 느리다 → 저사양이면 이 캔버스에서 shadowBlur 설정을 통째로 무시 (그리는 코드는 그대로 둠)
function applyLowSpecCtx(){
  if (lowSpec) Object.defineProperty(ctx, 'shadowBlur', { get(){ return 0; }, set(v){}, configurable: true });
  else delete ctx.shadowBlur;
}
applyLowSpecCtx();
function resize(){
  dpr = lowSpec ? LOW_SPEC.pixelRatio : Math.min(window.devicePixelRatio || 1, 2);
  vw = window.innerWidth; vh = window.innerHeight;
  cv.width = Math.floor(vw * dpr); cv.height = Math.floor(vh * dpr);
  cv.style.width = vw + 'px'; cv.style.height = vh + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

/* ---------- 하단 UI 높이 (uiH) ----------
   화면 아래 #bottomUI 가 가리는 높이. 카메라 중심·조이스틱 안내 위치·상점 창 위치(CSS --ui-h)가 이 값을 쓴다.
   패널 크기가 바뀔 때마다(창 크기 변경, 스킬 바 토글 등) 자동으로 다시 잰다. */
const bottomUIEl = document.getElementById('bottomUI');
let uiH = 0;
function measureUI(){
  uiH = bottomUIEl ? Math.round(bottomUIEl.getBoundingClientRect().height) : 0;
  document.documentElement.style.setProperty('--ui-h', uiH + 'px');
}
if (bottomUIEl && window.ResizeObserver) new ResizeObserver(measureUI).observe(bottomUIEl);
window.addEventListener('resize', measureUI);
measureUI();

const tile = document.createElement('canvas');
tile.width = 180; tile.height = 180;
(() => {
  const c = tile.getContext('2d');
  c.fillStyle = '#5d9a43'; c.fillRect(0,0,180,180);
  for (let i = 0; i < 220; i++) {
    const x = Math.random()*180, y = Math.random()*180;
    c.strokeStyle = Math.random() < .5 ? 'rgba(165,220,115,.38)' : 'rgba(28,72,22,.22)';
    c.lineWidth = 1;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + (Math.random()*3-1.5), y - 3 - Math.random()*3); c.stroke();
  }
  for (let i = 0; i < 12; i++) {
    const x = Math.random()*180, y = Math.random()*180;
    c.fillStyle = 'rgba(84,146,58,.35)';
    c.beginPath(); c.ellipse(x, y, 12+Math.random()*18, 7+Math.random()*10, Math.random()*3, 0, 6.3); c.fill();
  }
})();
const grassPattern = ctx.createPattern(tile, 'repeat');
