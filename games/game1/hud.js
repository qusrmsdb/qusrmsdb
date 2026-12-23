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
  mov: document.getElementById('movNum'),
  zone: document.getElementById('zoneName'),
};
// 하단 정보창의 공격력·공속·현재 위치 (장비/처치 보너스/이동으로 바뀌므로 hud() 와 main.js 루프(약 4회/초)에서 갱신)
function hudStats(){
  el.atk.textContent = fmt(atkPower());
  el.spd.textContent = atkSpeed().toFixed(2) + '/초';
  el.mov.textContent = Math.round(moveSpeed());
  if (zoneTxt !== el.zone.__t) { el.zone.__t = zoneTxt; el.zone.textContent = zoneTxt; }
}
function hud(){
  const max = isMax(), need = max ? 0 : expNeed(state.lvl);
  el.lv.textContent = state.lvl;
  el.expFill.style.width = max ? '100%' : Math.min(100, state.exp / need * 100) + '%';
  const pct = max ? 100 : Math.min(100, Math.floor(state.exp / need * 1000) / 10);   // 현재 경험치 % (소수 첫째 자리, 올림하지 않아 100.0% 로 미리 보이지 않음)
  el.expTxt.textContent = max ? 'MAX' :
    (state.exp >= 100000 || need >= 100000 ? fmt(state.exp) + ' / ' + fmt(need) : Math.floor(state.exp) + ' / ' + need) + ' (' + pct.toFixed(1) + '%)';
  el.gold.textContent = fmt(state.gold);
  hudStats();
}

/* ---------- 자동사냥 ON/OFF 버튼 (11차: 예전 '자동사냥' + 'Auto Attack' 을 하나로 합침) ----------
   ON : 지금 자리에 깃발을 세우고, 깃발에서 가장 가까운 적을 쫓아가 처치 (한번 정해진 적은 처치할 때까지 안 바뀜 — main.js lockTarget).
        일반 공격 + 확률 스킬 자동 발동, 스킬 바는 잠김 (body.sk-lock). 방향키/조이스틱으로 직접 움직이면 자동으로 OFF (main.js).
   OFF: 스킬 바 잠금 해제 → Q W E A S D 로 스킬 수동 사용.
   ON/OFF 와 상관없이 Z 키는 기본 공격 (사거리 안에 적이 없으면 허공 공격 — combat.js attackAir). Space 키·버튼으로 토글. */
const autoBtn = document.getElementById('autoBtn');
/* 비연(보스)방 잠금: 비연 현장 보스전(등장 연출 포함)의 비연방 안에서는 자동사냥을 켤 수 없다 — 직접(수동)으로만 사냥.
   (fieldBusy 는 나중에 로드되는 파일 것이라 try 로 감쌈 — 이 파일이 실행될 때는 아직 없음) */
const autoLocked = () => { try { return fieldBusy() || nightOn(); } catch (e) { return false; } };   // nightOn: 네크로맨서가 나와 있는 동안(necro-night.js)도 같은 잠금 — 스틱스 강까지 따라가도 유지
let autoLockShown = false;   // 버튼에 '잠금' 을 표시 중인가 (main.js 가 바뀔 때만 paintAuto 를 다시 부름)
function paintAuto(){
  autoLockShown = autoLocked();
  autoBtn.textContent = autoLockShown ? '자동사냥 잠금' : auto ? '자동사냥 ON' : '자동사냥 OFF';
  autoBtn.classList.toggle('on', auto);
  autoBtn.classList.toggle('locked', autoLockShown);
  if (typeof syncSkillBar === 'function') syncSkillBar();     // 스킬 바 잠금/해제 (skillbar.js)
}
function setAuto(on){
  if (on && autoLocked()) { toast('보스방에서는 자동사냥을 쓸 수 없어요 · 직접 사냥하세요'); return; }   // 잠금: 켜기만 막고 끄기는 항상 허용
  auto = autoAtk = !!on;
  flag = auto ? { x: player.x, y: player.y } : null;
  lockTarget = null;                                          // 켤 때 깃발 기준으로 새로 고른다
  put(K.autoMode, auto ? 1 : 0);
  paintAuto();
}
function toggleAuto(){
  if (!auto && autoLocked()) { toast('보스방에서는 자동사냥을 쓸 수 없어요 · 직접 사냥하세요'); return; }
  setAuto(!auto);
  toast(auto ? '자동사냥 ON · 깃발 근처 적 우선 처치 · 스킬 잠금' : '자동사냥 OFF · Z 기본공격 · Q W E A S D 스킬');
}
autoBtn.addEventListener('click', () => { unlock(); autoBtn.blur(); toggleAuto(); });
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

/* ---------- 저사양 모드 버튼 (모바일 렉 줄이기 — config.js LOW_SPEC · canvas.js lowSpec). 켜면 스킬 이펙트도 같이 끔(다시 켤 수 있음) ---------- */
const lowBtn = document.getElementById('lowBtn');
function paintLow(){
  lowBtn.textContent = lowSpec ? '저사양 ON' : '저사양 OFF';
  lowBtn.classList.toggle('on', lowSpec);
}
function setLowSpec(on){
  lowSpec = !!on; put(K.lowSpec, lowSpec ? 1 : 0); paintLow();
  applyLowSpecCtx(); resize();                       // 해상도·shadowBlur 즉시 반영
  if (lowSpec && skillFx) setSkillFx(false);
}
lowBtn.addEventListener('click', () => {
  unlock(); lowBtn.blur();
  setLowSpec(!lowSpec);
  toast(lowSpec ? '저사양 모드 ON · 해상도/프레임/효과 줄임' : '저사양 모드 OFF');
});
paintLow();

/* ---------- 개발자 모드 버튼 (켜면 공격력·공격속도·이동속도가 config.js DEV_MODE 값으로 고정 — stats.js devOn) ----------
   DEV_MODE.buttonEnabled 가 false 면 버튼 자체를 숨긴다. 상태는 공유 설정(K.devMode)으로 저장. */
const devBtn = document.getElementById('devBtn');
function paintDev(){
  devBtn.textContent = devMode ? '개발자 ON' : '개발자 OFF';
  devBtn.classList.toggle('on', devMode);
  document.body.classList.toggle('dev', devMode);   // 켜지면 하단 정보창 값이 눌러서 수정 가능한 표시로 바뀜 (devedit.js)
}
function setDevMode(on){
  devMode = DEV_MODE.buttonEnabled && !!on; put(K.devMode, devMode ? 1 : 0); paintDev();
  applyDevHp(devMode);                                           // 켜는 순간에만 체력 가득 (playerhp.js)
  hud();                                                         // 하단 정보창(공격력·공속) 즉시 갱신
  if (typeof renderStats === 'function' && statPanel.classList.contains('show')) renderStats();   // 스탯 창이 열려 있으면 같이 갱신
}
if (!DEV_MODE.buttonEnabled) { devBtn.hidden = true; devBtn.style.display = 'none'; }
devBtn.addEventListener('click', () => {
  unlock(); devBtn.blur();
  setDevMode(!devMode);
  toast(devMode ? '개발자 모드 ON · 체력 회복 · 하단 값을 눌러 수정' : '개발자 모드 OFF');
});
paintDev();

/* 단축키: Ctrl 만 눌렀다 떼면 개발자 모드 ON/OFF (Ctrl+R, Ctrl+휠 같은 조합은 제외) */
let ctrlAlone = false;
window.addEventListener('keydown', e => { ctrlAlone = e.key === 'Control' && !e.repeat ? !IN_LOBBY : (e.key === 'Control' && ctrlAlone); });
window.addEventListener('keyup', e => {
  if (e.key === 'Control' && ctrlAlone && DEV_MODE.buttonEnabled) devBtn.click();
  ctrlAlone = false;
});
for (const t of ['wheel', 'mousedown', 'blur']) window.addEventListener(t, () => { ctrlAlone = false; }, { passive: true });

const toastEl = document.getElementById('toast');
let toastT = 0;
function toast(text){
  toastEl.textContent = text; toastEl.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 900);
}
