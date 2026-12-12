/* ==============================================================
   hud.js — HUD · 자동사냥 버튼 · 알림(toast)
   레벨/경험치/골드 표시, 자동사냥 버튼, 화면 위 알림 문구.
   ============================================================== */
"use strict";

/* ---------- HUD ---------- */
const el = {
  lv: document.getElementById('lvNum'), expFill: document.getElementById('expFill'),
  expTxt: document.getElementById('expTxt'), gold: document.getElementById('goldNum'),
};
function hud(){
  const max = isMax(), need = max ? 0 : expNeed(state.lvl);
  el.lv.textContent = state.lvl;
  el.expFill.style.width = max ? '100%' : Math.min(100, state.exp / need * 100) + '%';
  el.expTxt.textContent = max ? 'MAX' :
    (state.exp >= 100000 || need >= 100000 ? fmt(state.exp) + ' / ' + fmt(need) : Math.floor(state.exp) + ' / ' + need);
  el.gold.textContent = fmt(state.gold);
}

const autoBtn = document.getElementById('autoBtn');
function paintAuto(){
  autoBtn.textContent = auto ? '자동사냥 ON' : '자동사냥 OFF';
  autoBtn.classList.toggle('on', auto);
}
autoBtn.addEventListener('click', () => {
  unlock();
  auto = !auto;
  flag = auto ? { x: player.x, y: player.y } : null;
  paintAuto();
});
paintAuto();

/* ---------- 스킬 이펙트 ON/OFF 버튼 (끄면 Rising Slash · Storm Blade 의 화면 연출만 생략. 피해·소리는 그대로) ---------- */
const fxBtn = document.getElementById('fxBtn');
function paintFx(){
  fxBtn.textContent = skillFx ? '이펙트 ON' : '이펙트 OFF';
  fxBtn.classList.toggle('off', !skillFx);
}
function setSkillFx(on){
  skillFx = !!on; put(K.skillFx, skillFx ? 1 : 0); paintFx();
  if (!skillFx) { swords.length = 0; }          // 화면에 남은 Rising Slash 칼 연출 즉시 제거 (피해 예약 pendingRows 는 그대로)
}
fxBtn.addEventListener('click', () => {
  unlock();
  setSkillFx(!skillFx);
  toast(skillFx ? '스킬 이펙트 ON' : '스킬 이펙트 OFF');
});
paintFx();

const toastEl = document.getElementById('toast');
let toastT = 0;
function toast(text){
  toastEl.textContent = text; toastEl.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 900);
}
