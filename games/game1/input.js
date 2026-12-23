/* ==============================================================
   input.js — 입력 (키보드 · 조이스틱 · 터치)
   이동: 방향키 / 터치·마우스 조이스틱 (WASD 이동은 없음).
   상호작용: 오직 Z 키 (상점 열기/닫기 · 바닥 아이템 줍기 · 맵 포털). 터치 기기만 탭 보조 허용.
   Z 기본공격: 자동사냥 ON/OFF 와 상관없이, 상호작용할 게 없으면 Z(누르고 있으면 계속)가 기본 공격이 된다 — 사거리 안에 적이 없으면 허공 공격 (main.js 가 zAtk 를 읽음).
   Space: 자동사냥 ON/OFF 토글 (예전 '자동사냥' 과 'Auto Attack' 을 하나로 합침).
   B: 귀환 (2초 시전 — shop.js returnHome, 키는 config.js RETURN_HOME.key). I: 가방(6x3) 열기/닫기 (inventory.js toggleBag, 키는 config-items.js BAG_KEY).
   스킬 사용: 자동사냥 OFF 일 때만(ON 이면 스킬 바 잠김) Q W E A S D (SKILL_BAR.keys) → useSkillSlot() (skillbar.js). 상호작용이 아니라 '전투 키'라 Z 규칙과 별개.
   ============================================================== */
"use strict";

/* ---------- 입력 ---------- */
const input = { active:false, sx:0, sy:0, dx:0, dy:0 };
const MAXPULL = 62;
const EDGE_L = 44, EDGE_R = 30;

// 이동 키는 방향키만 (WASD 이동 기능은 삭제됨)
const keys = { ArrowUp:false, ArrowLeft:false, ArrowDown:false, ArrowRight:false };

/* ---------- 대쉬: ← 또는 → 를 빠르게 두 번 누르고 계속 누르고 있기 (설정 config.js DASH) ----------
   dashKey = 대쉬를 시작한 방향키. 그 키를 누르고 있는 동안만 유지 (main.js 가 keys[dashKey] 를 확인하고, 떼면 해제) */
let dashKey = null, tapKey = null, tapTime = 0;
function dashTap(code, now){
  if (code !== 'ArrowLeft' && code !== 'ArrowRight') return;
  if (tapKey === code && now - tapTime <= DASH.tapWindow * 1000) dashKey = code;
  tapKey = code; tapTime = now;
}

/* 상호작용 키: Z 하나로 통일
   1) 상점이 열려 있으면 닫기  2) 바닥 아이템이 닿는 거리면 줍기  3) 상점 근처면 열기
   반환: 위 셋 중 하나를 했으면 true, 할 게 없었으면 false (→ 못 했으면 Z 가 기본 공격이 됨) */
const INTERACT_KEY = 'KeyZ';
function interact(repeat){
  if (pdeath.on) return true;   // 쓰러져 있는 동안은 상호작용·기본 공격 모두 불가 (playerhp.js)
  if (sheet.classList.contains('open')) { if (!repeat) closeShop(); return true; }
  const r = pickGroundNear(player.x, player.y, PICK_RANGE, true);
  if (r === 'picked') return true;
  if (!repeat && bellInteract()) return true;       // 비연의 종 울리기 (bell.js)
  if (!repeat && pearlInteract()) return true;      // 고요한 해안가 진주 만지기 (pearl.js)
  if (!repeat && skullInteract()) return true;      // 고블린 동굴 해골 두들기기 (skull.js)
  if (!repeat && mapInteract()) return true;        // 맵 포털(다음/이전 맵) 타기 (maps.js)
  if (!repeat && shopDist() < SHOP_NEAR) { openShop(); return true; }
  if (r === 'full') { say('인벤토리가 가득 찼어요'); return true; }
  return false;
}
window.addEventListener('keydown', e => {
  if (IN_LOBBY) return;      // 로비에서는 게임 키(Z · Space · 방향키 · QWEASD)를 쓰지 않음 — 이름 입력을 방해하지 않게 (lobby.js 가 자기 키를 처리)
  if (e.code === 'Escape') { closeMenu(); closeShop(); closePanels(); }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code in keys) { if (!e.repeat) dashTap(e.code, e.timeStamp); keys[e.code] = true; e.preventDefault(); }
  else if (e.code === INTERACT_KEY) {
    e.preventDefault();
    const used = interact(e.repeat);
    // 처음 누른 순간 상호작용할 게 없었으면(ON/OFF 무관), 키를 누르고 있는 동안 기본 공격
    if (!used && !e.repeat && !statPanel.classList.contains('show') && !bossPanelOpen()) zAtk = true;
  }
  else if (e.code === 'Space') {
    // 자동사냥 ON/OFF 토글 (누르고 있어도 한 번만 / 선택 상자·슬라이더에 포커스가 있으면 무시)
    e.preventDefault();
    const tag = e.target && e.target.tagName;
    if (e.repeat || tag === 'SELECT' || tag === 'INPUT' || tag === 'TEXTAREA') return;
    unlock(); toggleAuto();
  }
  else if (e.code === RETURN_HOME.key) {
    // B = 귀환 (2초 시전 — shop.js returnHome). 입력 상자에 포커스가 있거나 스탯 창이 열려 있으면 무시
    const tag = e.target && e.target.tagName;
    if (e.repeat || tag === 'SELECT' || tag === 'INPUT' || tag === 'TEXTAREA' || statPanel.classList.contains('show') || bossPanelOpen()) return;
    e.preventDefault(); returnHome();
  }
  else if (e.code === BAG_KEY) {
    // I = 가방(6x3) 열기/닫기 (입력 상자에 포커스가 있으면 무시)
    const tag = e.target && e.target.tagName;
    if (e.repeat || tag === 'SELECT' || tag === 'INPUT' || tag === 'TEXTAREA') return;
    e.preventDefault(); toggleBag();
  }
  else if (SKILL_BAR.keys.includes(e.code)) {
    // Q W E A S D = 스킬 (ON 이면 useSkillSlot 이 '잠김' 표시만 함) (소리 패널의 선택 상자 등에 포커스가 있으면 무시)
    const tag = e.target && e.target.tagName;
    if (tag === 'SELECT' || tag === 'INPUT' || tag === 'TEXTAREA') return;
    e.preventDefault(); useSkillSlot(SKILL_BAR.keys.indexOf(e.code));
  }
});
window.addEventListener('keyup', e => {
  if (IN_LOBBY) return;
  if (e.code in keys) keys[e.code] = false;
  if (e.code === dashKey) dashKey = null;
  if (e.code === INTERACT_KEY) zAtk = false;
  if (e.code === 'Space') e.preventDefault();   // 선택된 버튼이 눌리는 것 방지
});
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; zAtk = false; dashKey = tapKey = null; });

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
    const wx = p.clientX / zoom + camX, wy = p.clientY / zoom + camY;   // 화면 좌표 → 월드 좌표 (확대 배율 반영)
    pickGroundAt(wx, wy);
    if (bellTapAt(wx, wy)) { e.preventDefault(); return; }      // 터치: 비연의 종을 탭해서 울리기 (bell.js)
    if (pearlTapAt(wx, wy)) { e.preventDefault(); return; }     // 터치: 진주 (pearl.js)
    if (skullTapAt(wx, wy)) { e.preventDefault(); return; }     // 터치: 해골을 탭해서 두들기기 (skull.js)
    if (mapTapAt(wx, wy)) { e.preventDefault(); return; }       // 터치: 맵 포털을 탭해서 맵 이동 (maps.js)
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
