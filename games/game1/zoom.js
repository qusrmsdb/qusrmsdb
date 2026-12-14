/* ==============================================================
   zoom.js — 화면 확대 / 축소 (50% ~ 300%)
   배율 값(zoom · zoomTarget)은 runtime.js, 실제 적용(카메라·그리기)은 main.js 가 한다.
   여기서는 "조작"만 담당: 휠 · 키보드(+ − 0) · 슬라이더/버튼 · 터치 핀치.
   범위·단계·민감도는 config.js 의 ZOOM_VIEW.
   ============================================================== */
"use strict";

const zoomCtlEl   = document.getElementById('zoomCtl');
const zoomRangeEl = document.getElementById('zoomRange');
const zoomValEl   = document.getElementById('zoomVal');
const clampZoom = v => Math.max(ZOOM_VIEW.min, Math.min(ZOOM_VIEW.max, v));

zoomRangeEl.min = Math.round(ZOOM_VIEW.min * 100);
zoomRangeEl.max = Math.round(ZOOM_VIEW.max * 100);
zoomRangeEl.step = 5;

let zoomSaveT = 0;
function paintZoom(){
  const pct = Math.round(zoomTarget * 100);
  zoomRangeEl.value = pct;
  zoomValEl.textContent = pct + '%';
  zoomCtlEl.classList.toggle('atmin', zoomTarget <= ZOOM_VIEW.min + 1e-6);
  zoomCtlEl.classList.toggle('atmax', zoomTarget >= ZOOM_VIEW.max - 1e-6);
}
function setZoom(v, instant){
  zoomTarget = clampZoom(Math.round(v * 1000) / 1000);
  if (instant || ZOOM_VIEW.smooth <= 0) zoom = zoomTarget;
  paintZoom();
  clearTimeout(zoomSaveT); zoomSaveT = setTimeout(() => put(K.zoom, zoomTarget), 300);   // 휠을 돌리는 동안 저장이 몰리지 않게
}
// +/− 버튼·키: step 의 배수 위치로 한 칸씩 (예: 100% → 125% → 150%)
function stepZoom(dir){
  const s = ZOOM_VIEW.step, z = zoomTarget;
  setZoom(dir > 0 ? (Math.floor(z / s + 1e-6) + 1) * s : (Math.ceil(z / s - 1e-6) - 1) * s);
}

/* 마우스 휠 / 트랙패드 핀치(ctrl+휠) — 게임 화면 위에서만 */
cv.addEventListener('wheel', e => {
  e.preventDefault();
  const unit = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1;   // 줄 단위 · 페이지 단위 휠도 같은 속도가 되게
  setZoom(zoomTarget * Math.exp(-e.deltaY * unit * ZOOM_VIEW.wheel));
}, { passive: false });

/* 키보드: + / = / 숫자패드 +  → 확대,  − / 숫자패드 − → 축소,  0 → 100% */
window.addEventListener('keydown', e => {
  if (IN_LOBBY || e.ctrlKey || e.metaKey || e.altKey) return;      // 로비에서는 확대/축소 키 무시
  const tag = e.target && e.target.tagName;
  if (tag === 'SELECT' || tag === 'TEXTAREA' || (tag === 'INPUT' && e.target.type !== 'range')) return;
  if (e.code === 'Equal' || e.code === 'NumpadAdd' || e.key === '+') { e.preventDefault(); stepZoom(1); }
  else if (e.code === 'Minus' || e.code === 'NumpadSubtract' || e.key === '-') { e.preventDefault(); stepZoom(-1); }
  else if (e.code === 'Digit0' || e.code === 'Numpad0') { e.preventDefault(); setZoom(1); }
});

/* 화면 오른쪽 위 조절 바 */
document.getElementById('zoomIn').addEventListener('click', () => stepZoom(1));
document.getElementById('zoomOut').addEventListener('click', () => stepZoom(-1));
zoomValEl.addEventListener('click', () => setZoom(1));
zoomRangeEl.addEventListener('input', () => setZoom(Number(zoomRangeEl.value) / 100));
zoomRangeEl.addEventListener('change', () => zoomRangeEl.blur());   // 슬라이더에 포커스가 남아 방향키가 슬라이더를 건드리지 않게

/* 터치: 두 손가락 핀치 (시작하면 조이스틱은 해제) */
let pinch = null;
const pinchDist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
cv.addEventListener('touchstart', e => {
  if (e.touches.length !== 2) return;
  pinch = { d: Math.max(1, pinchDist(e.touches)), z: zoomTarget };
  input.active = false; input.dx = 0; input.dy = 0; joyId = null;
  e.preventDefault();
}, { passive: false });
cv.addEventListener('touchmove', e => {
  if (!pinch || e.touches.length !== 2) return;
  setZoom(pinch.z * pinchDist(e.touches) / pinch.d, true);
  e.preventDefault();
}, { passive: false });
const endPinch = e => { if (e.touches.length < 2) pinch = null; };
cv.addEventListener('touchend', endPinch);
cv.addEventListener('touchcancel', endPinch);

paintZoom();
