/* ==============================================================
   hud.js — HUD · 자동사냥 버튼 · 알림(toast)
   레벨/경험치/골드 표시, 자동사냥 버튼, 화면 위 알림 문구.
   ============================================================== */
"use strict";

/* ---------- HUD ---------- */
const el = {
  lv: document.getElementById('lvNum'), expFill: document.getElementById('expFill'),
  expTxt: document.getElementById('expTxt'), gold: document.getElementById('goldNum'),
  atk: document.getElementById('atkNum'), spd: document.getElementById('spdNum'),
  zone: document.getElementById('zoneName'),
};
// 하단 정보창의 공격력·공속·현재 위치 (장비/처치 보너스/이동으로 바뀌므로 hud() 와 main.js 루프(약 4회/초)에서 갱신)
function hudStats(){
  el.atk.textContent = fmt(atkPower());
  el.spd.textContent = atkSpeed().toFixed(2) + '/초';
  if (zoneTxt !== el.zone.__t) { el.zone.__t = zoneTxt; el.zone.textContent = zoneTxt; }
}
function hud(){
  const max = isMax(), need = max ? 0 : expNeed(state.lvl);
  el.lv.textContent = state.lvl;
  el.expFill.style.width = max ? '100%' : Math.min(100, state.exp / need * 100) + '%';
  el.expTxt.textContent = max ? 'MAX' :
    (state.exp >= 100000 || need >= 100000 ? fmt(state.exp) + ' / ' + fmt(need) : Math.floor(state.exp) + ' / ' + need);
  el.gold.textContent = fmt(state.gold);
  hudStats();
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
  // 자동사냥은 공격이 자동으로 나가야 의미가 있으므로, 켜면 Auto Attack 도 같이 켠다
  if (auto && !autoAtk) { setAutoAtk(true); toast('Auto Attack ON'); }
});
paintAuto();

/* ---------- 자동공격 ON/OFF 버튼 ----------
   Auto Attack — Space 키 또는 버튼으로 ON/OFF
   ON : 일반 공격 자동 + 확률 스킬 자동 발동 (스킬 바 숨김)
   OFF: 일반 공격·확률 발동 정지. Z 키로 기본 공격, 스킬 바(Q W E A S D)로 스킬 직접 사용 (skillbar.js)
   OFF 로 바꾸면 자동사냥도 함께 꺼진다 (자동사냥은 공격이 자동일 때만 의미가 있음) */
const atkBtn = document.getElementById('atkBtn');
function paintAtk(){
  atkBtn.textContent = autoAtk ? 'Auto Attack ON' : 'Auto Attack OFF';
  atkBtn.classList.toggle('on', autoAtk);
  if (typeof syncSkillBar === 'function') syncSkillBar();     // 스킬 바 보임/숨김 (skillbar.js)
}
function setAutoAtk(on){
  autoAtk = !!on; put(K.autoAtk, autoAtk ? 1 : 0);
  if (!autoAtk && auto) { auto = false; flag = null; paintAuto(); }
  paintAtk();
}
function toggleAutoAtk(){
  setAutoAtk(!autoAtk);
  toast(autoAtk ? 'Auto Attack ON' : 'Auto Attack OFF · Z 기본공격 · Q W E A S D 스킬');
}
atkBtn.addEventListener('click', () => { unlock(); atkBtn.blur(); toggleAutoAtk(); });
paintAtk();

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
