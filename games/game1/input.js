/* ==============================================================
   input.js — 입력 (키보드 · 조이스틱 · 터치)
   이동: 방향키 / 터치·마우스 조이스틱 (WASD 이동은 없음).
   상호작용: 오직 Z 키 (상점 열기/닫기 · 바닥 아이템 줍기). 터치 기기만 탭 보조 허용.
   스킬 사용: 자동공격 OFF 일 때 Q W E R T Y (SKILL_BAR.keys) → useSkillSlot() (skillbar.js). 상호작용이 아니라 '전투 키'라 Z 규칙과 별개.
   ============================================================== */
"use strict";

/* ---------- 입력 ---------- */
const input = { active:false, sx:0, sy:0, dx:0, dy:0 };
const MAXPULL = 62;
const EDGE_L = 44, EDGE_R = 30;

// 이동 키는 방향키만 (WASD 이동 기능은 삭제됨)
const keys = { ArrowUp:false, ArrowLeft:false, ArrowDown:false, ArrowRight:false };

/* 상호작용 키: Z 하나로 통일
   1) 상점이 열려 있으면 닫기  2) 바닥 아이템이 닿는 거리면 줍기  3) 상점 근처면 열기 */
const INTERACT_KEY = 'KeyZ';
function interact(repeat){
  if (sheet.classList.contains('open')) { if (!repeat) closeShop(); return; }
  const r = pickGroundNear(player.x, player.y, PICK_RANGE, true);
  if (r === 'picked') return;
  if (!repeat && shopDist() < SHOP_NEAR) { openShop(); return; }
  if (r === 'full') say('인벤토리가 가득 찼어요');
}
window.addEventListener('keydown', e => {
  if (e.code === 'Escape') { closeMenu(); closeShop(); closePanels(); }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code in keys) { keys[e.code] = true; e.preventDefault(); }
  else if (e.code === INTERACT_KEY) { e.preventDefault(); interact(e.repeat); }
  else if (!autoAtk && SKILL_BAR.keys.includes(e.code)) {
    // 자동공격 OFF 일 때만 Q W E R T Y 로 스킬 사용 (소리 패널의 선택 상자 등에 포커스가 있으면 무시)
    const tag = e.target && e.target.tagName;
    if (tag === 'SELECT' || tag === 'INPUT' || tag === 'TEXTAREA') return;
    e.preventDefault(); useSkillSlot(SKILL_BAR.keys.indexOf(e.code));
  }
});
window.addEventListener('keyup', e => {
  if (e.code in keys) keys[e.code] = false;
  if (e.code === 'Space') e.preventDefault();   // 선택된 버튼이 눌리는 것 방지
});
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

let joyId = null;   // 조이스틱을 잡은 손가락 (스킬 버튼을 동시에 눌러도 섞이지 않게)
const joyTouch = (list) => Array.prototype.find.call(list, t => t.identifier === joyId);
function ptDown(e){
  unlock();
  if (e.type === 'mousedown' && e.button !== 0) return;
  if (e.touches && input.active) { e.preventDefault(); return; }
  const p = e.touches ? e.changedTouches[0] : e;
  closeMenu(); closeSound();
  // 마우스 클릭으로는 상호작용하지 않음 (상호작용은 Z). 키보드가 없는 터치 기기에서만 탭을 보조로 허용
  if (e.touches) {
    const wx = p.clientX + camX, wy = p.clientY + camY;
    pickGroundAt(wx, wy);
    if (Math.abs(wx - SHOP.x) < 80 && wy > SHOP.y - 80 && wy < SHOP.y + 40) {
      if (shopDist() < SHOP_NEAR) { e.preventDefault(); openShop(); return; }
      say('상점에 더 가까이 가세요');
    }
  }
  if (p.clientX < EDGE_L || p.clientX > vw - EDGE_R) { input.active = false; return; }
  joyId = e.touches ? p.identifier : null;
  input.active = true; input.sx = p.clientX; input.sy = p.clientY; input.dx = 0; input.dy = 0;
  e.preventDefault();
}
function ptMove(e){
  if (!input.active) return;
  const p = e.touches ? joyTouch(e.touches) : e;
  if (!p) return;
  let dx = p.clientX - input.sx, dy = p.clientY - input.sy;
  const m = Math.hypot(dx, dy);
  if (m > MAXPULL) { dx = dx / m * MAXPULL; dy = dy / m * MAXPULL; }
  input.dx = dx; input.dy = dy;
  e.preventDefault();
}
function ptUp(e){
  if (e && e.changedTouches && !joyTouch(e.changedTouches)) return;
  input.active = false; input.dx = 0; input.dy = 0;
  if (e && e.preventDefault && e.type !== 'blur') e.preventDefault();
}
cv.addEventListener('touchstart', ptDown, {passive:false});
cv.addEventListener('touchmove', ptMove, {passive:false});
cv.addEventListener('touchend', ptUp, {passive:false});
cv.addEventListener('touchcancel', ptUp, {passive:false});
cv.addEventListener('mousedown', ptDown);
window.addEventListener('mousemove', ptMove);
window.addEventListener('mouseup', ptUp);
