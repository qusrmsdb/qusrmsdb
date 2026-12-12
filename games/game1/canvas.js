/* ==============================================================
   canvas.js — 캔버스 준비
   게임 화면(canvas) 연결, 화면 크기 맞춤, 잔디 무늬.
   ============================================================== */
"use strict";

/* ---------- 캔버스 ---------- */
const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
let vw = 0, vh = 0, dpr = 1;
function resize(){
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  vw = window.innerWidth; vh = window.innerHeight;
  cv.width = Math.floor(vw * dpr); cv.height = Math.floor(vh * dpr);
  cv.style.width = vw + 'px'; cv.style.height = vh + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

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
