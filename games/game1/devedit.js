/* ==============================================================
   devedit.js — 개발자 모드: 하단 정보창 값 직접 수정 (hud.js 다음에 로드)
   개발자 ON 일 때 최대 체력칸(체력바) · 레벨(초상화의 Lv) · 골드 · 경험치 막대 · 공격력 · 공격속도 · 이동속도를 누르면 그 자리에 입력칸이 뜬다.
   Enter / 다른 곳 누르기 = 적용,  Esc = 취소.  '5000' · '1,000,000' · '5만' · '3억' 처럼 입력할 수 있다.
   · 최대 체력칸 · 공격력 · 공속 · 이속: 개발자 모드 동안만 적용 (devStats, 저장됨). 빈칸으로 적용하면 config DEV_MODE 값으로 되돌림.
   · 레벨 · 골드 · 경험치: 캐릭터의 실제 값이 바뀜 (개발자 OFF 해도 유지). 필요 경험치 이상을 넣으면 그만큼 레벨업.
   ============================================================== */
"use strict";

/* 레벨 직접 지정: 경험치는 그 레벨의 필요량 안으로 맞추고(안 그러면 다음 처치 때 도로 오름), 무기 · 스킬 바를 새 레벨 기준으로 갱신 */
function devSetLevel(v){
  state.lvl = v;
  state.exp = isMax() ? 0 : Math.min(state.exp, expNeed(v) - 1);
  pickEquip(true); renderInv();   // 레벨을 낮추면 착용 제한에 걸린 무기는 해제됨
  if (typeof syncSkillBar === 'function') syncSkillBar();
}

const DEV_FIELDS = [
  { sel: '#hpBar', name: '최대 체력칸', key: 'hp', min: 1, max: 9999, int: true },
  { sel: '.plv',   name: '레벨',     min: 1, max: MAX_LEVEL, int: true, get: () => state.lvl, set: devSetLevel },
  { sel: '.goldv', name: '골드',     min: 0, max: 1e15, int: true, get: () => state.gold, set: v => { state.gold = v; } },
  { sel: '.bu-info .bar', name: '현재 경험치', min: 0, max: 1e15, int: true, get: () => state.exp,
    block: () => isMax() ? '최고 레벨이라 경험치를 바꿀 수 없어요' : '', set: v => { state.exp = v; applyLevelUp(); } },
  { sel: '#atkNum', name: '공격력',   key: 'atk',       min: 1,   max: 1e15,  int: true },
  { sel: '#spdNum', name: '공격속도', key: 'atkSpeed',  min: 0.1, max: 100 },
  { sel: '#movNum', name: '이동속도', key: 'moveSpeed', min: 0,   max: 10000, int: true },
];

/* 입력 글자 → 숫자 (쉼표 · 만 · 억 허용). 알 수 없으면 NaN */
function devParse(text){
  const m = /^(\d+(?:\.\d+)?|\.\d+)(만|억)?$/.exec(String(text).replace(/[,\s]/g, ''));
  return m ? Number(m[1]) * (m[2] === '억' ? 1e8 : m[2] === '만' ? 1e4 : 1) : NaN;
}

let devInput = null;
function devCommit(f, text){
  if (!String(text).trim()) {            // 빈칸: 능력치는 기본값으로, 골드·경험치는 그대로
    if (!f.key) return;
    devStats[f.key] = f.key === 'hp' ? PLAYER_HP.cells : DEV_MODE[f.key];
  } else {
    let v = devParse(text);
    if (!Number.isFinite(v)) { toast('숫자를 입력해 주세요'); return; }
    v = Math.max(f.min, Math.min(f.max, f.int ? Math.floor(v) : v));
    if (f.key) devStats[f.key] = v; else f.set(v);
  }
  if (f.key) put(K.devStats, JSON.stringify(devStats));
  if (f.key === 'hp') applyDevHp(false);   // 최대치만 바꿈 (회복은 개발자 모드를 켜는 순간에만)
  saveCore(); hud();
  if (sheet.classList.contains('open')) renderShop();
  if (statPanel.classList.contains('show')) renderStats();
}
function devClose(apply){
  if (!devInput) return;
  const { box, f, first } = devInput; devInput = null;
  if (apply && box.value !== first) devCommit(f, box.value);   // 안 바꿨으면 그대로 (그 사이 늘어난 골드·경험치를 되돌리지 않게)
  box.remove();
}
function devOpen(f, anchor){
  devClose(true);
  const why = f.block ? f.block() : '';
  if (why) { toast(why); return; }
  const box = document.createElement('input'), r = anchor.getBoundingClientRect();
  const first = String(f.key ? devStats[f.key] : Math.floor(f.get()));
  box.id = 'devInput'; box.type = 'text'; box.inputMode = 'decimal'; box.autocomplete = 'off';
  box.value = first; box.setAttribute('aria-label', f.name); box.title = f.name + ' · Enter 적용 · Esc 취소';
  const w = Math.max(110, Math.min(r.width, 220));
  box.style.width = w + 'px';
  box.style.left = Math.max(4, Math.min(window.innerWidth - w - 4, r.right - w)) + 'px';
  box.style.top = (r.top + r.height / 2 - 13) + 'px';
  // 입력 중에는 게임 단축키(Z · Space · QWEASD · 방향키 · Ctrl)가 반응하지 않게
  box.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Enter') { e.preventDefault(); devClose(true); }
    else if (e.key === 'Escape') { e.preventDefault(); devClose(false); }
  });
  box.addEventListener('keyup', e => e.stopPropagation());
  box.addEventListener('blur', () => devClose(true));
  document.body.appendChild(box);
  devInput = { box, f, first };
  for (const k in keys) keys[k] = false;   // 누르고 있던 이동·공격 해제
  zAtk = false;
  box.focus(); box.select();
}
for (const f of DEV_FIELDS) {
  const a = document.querySelector(f.sel);
  a.addEventListener('click', e => { if (!devOn()) return; e.stopPropagation(); unlock(); devOpen(f, a); });
}
// 게임 화면(캔버스)은 기본 동작을 막아 blur 가 안 생기므로, 입력칸 밖을 누르면 직접 닫는다
for (const t of ['mousedown', 'touchstart']) window.addEventListener(t, e => { if (devInput && e.target !== devInput.box) devClose(true); }, { capture: true, passive: true });
window.addEventListener('resize', () => devClose(true));
devBtn.addEventListener('click', () => { if (!devOn()) devClose(false); });
