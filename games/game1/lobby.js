/* ==============================================================
   lobby.js — 캐릭터 로비 · 캐릭터 저장소 (config.js 바로 다음, save.js 보다 먼저 로드)
   ① 캐릭터 목록(생성 · 삭제)과 "지금 플레이 중인 캐릭터(ACTIVE)"를 관리한다.
   ② 캐릭터마다 저장 키가 따로다: localStorage 의 '<캐릭터id>:gold' 처럼 앞에 id 가 붙는다 (save.js 의 K 가 CK() 로 만듦).
      → 골드·레벨·경험치·위치·인벤토리·처치 수가 캐릭터별로 완전히 분리된다.
      → 소리·이펙트·자동공격·확대 배율 같은 '설정'은 모든 캐릭터가 공유한다 (키 앞에 id 없음).
   ③ 예전(로비 없던 때) 저장이 남아 있으면 첫 실행 때 "기사" 캐릭터 하나로 자동 이전한다 (진행 상황 보존).
   ④ ACTIVE 가 없으면(= 로비 상태) body 에 'lobby' 클래스가 붙고, 게임 루프는 시작하지 않는다 (main.js).
      로비에서 캐릭터를 고르면 sessionStorage 에 id 를 적고 새로고침 → 그 캐릭터로 게임 시작.
      게임 중 '로비' 버튼 = 저장하고 id 를 지운 뒤 새로고침. (탭을 닫았다 다시 열면 로비부터 시작, F5 새로고침은 게임 유지)
   ============================================================== */
"use strict";

const CHARS_KEY = 'chars';          // 캐릭터 목록 JSON  [{id, name, cls, made}]
const ACTIVE_KEY = 'activeChar';    // sessionStorage: 지금 플레이 중인 캐릭터 id
const LAST_KEY = 'lastChar';        // 로비에서 마지막으로 고른 캐릭터 id (선택 표시 복원용)
// 캐릭터별로 따로 저장되는 항목 (save.js 의 K 와 같은 이름). 삭제 시에는 'id:' 로 시작하는 키를 전부 지운다
const CHAR_DATA_KEYS = ['gold', 'lvl', 'exp', 'px', 'py', 'layout', 'inv', 'equip', 'kills', 'kingKills', 'bossKills'];

/* ---------- 캐릭터 목록 읽기/쓰기 ---------- */
const loadChars = () => {
  try {
    const a = JSON.parse(localStorage.getItem(CHARS_KEY));
    return Array.isArray(a) ? a.filter(c => c && typeof c.id === 'string' && typeof c.name === 'string' && CLASSES[c.cls]) : [];
  } catch (e) { return []; }
};
const saveChars = (a) => { try { localStorage.setItem(CHARS_KEY, JSON.stringify(a)); } catch (e) {} };
const newCharId = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

/* ---------- 옛 저장 → '기사' 캐릭터로 이전 (한 번만) ---------- */
(function migrateOldSave(){
  try {
    if (localStorage.getItem(CHARS_KEY) !== null) return;
    if (!['lvl', 'gold', 'inv', 'exp', 'px'].some(k => localStorage.getItem(k) !== null)) return;   // 옛 데이터 없음 = 새로 시작
    const id = newCharId();
    CHAR_DATA_KEYS.forEach(k => { const v = localStorage.getItem(k); if (v !== null) localStorage.setItem(id + ':' + k, v); });
    localStorage.setItem(CHARS_KEY, JSON.stringify([{ id, name: (typeof PORTRAIT !== 'undefined' && PORTRAIT.name) || '기사', cls: 'knight', made: Date.now() }]));
    localStorage.setItem(LAST_KEY, id);
    CHAR_DATA_KEYS.forEach(k => localStorage.removeItem(k));        // 복사가 끝난 뒤에만 옛 키를 지움
  } catch (e) {}
})();

/* ---------- 지금 플레이 중인 캐릭터 ---------- */
let ACTIVE = null;
try { const id = sessionStorage.getItem(ACTIVE_KEY); ACTIVE = loadChars().find(c => c.id === id) || null; } catch (e) {}
const IN_LOBBY = !ACTIVE;
if (IN_LOBBY) document.documentElement.classList.add('lobby');
// 저장 키 만들기: 캐릭터 id 를 앞에 붙인다. 로비 상태에서는 '__lobby:' (save.js 의 put 이 쓰기를 무시함)
const CK = (k) => (ACTIVE ? ACTIVE.id : '__lobby') + ':' + k;
// 직업 정보 (인자가 없으면 지금 캐릭터의 직업)
const classDef = (cls) => CLASSES[cls || (ACTIVE && ACTIVE.cls)] || CLASSES.knight;

function enterGame(id){
  try { sessionStorage.setItem(ACTIVE_KEY, id); localStorage.setItem(LAST_KEY, id); } catch (e) {}
  location.reload();
}
function deleteChar(id){
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && k.indexOf(id + ':') === 0) localStorage.removeItem(k);
    }
  } catch (e) {}
  saveChars(loadChars().filter(c => c.id !== id));
  try { if (localStorage.getItem(LAST_KEY) === id) localStorage.removeItem(LAST_KEY); } catch (e) {}
}
function createChar(name, cls){
  const c = { id: newCharId(), name, cls, made: Date.now() };
  saveChars(loadChars().concat(c));
  return c;
}

/* ---------- 게임 중 '로비' 버튼 (누르면 바로 저장하고 로비로 나감) ---------- */
function leaveToLobby(){
  try { savePos(); saveCore(); if (typeof saveInv === 'function') saveInv(); } catch (e) {}
  try { sessionStorage.removeItem(ACTIVE_KEY); } catch (e) {}
  location.reload();
}
if (!IN_LOBBY) {
  const lb = document.getElementById('lobbyBtn');
  if (lb) lb.addEventListener('click', leaveToLobby);
}

/* ==============================================================
   로비 화면 (ACTIVE 가 없을 때만)
   ============================================================== */
if (IN_LOBBY) document.addEventListener('DOMContentLoaded', () => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const slotsEl = $('lbSlots'), startBtn = $('lbStart'), delBtn = $('lbDelete'), msgEl = $('lbMsg');
  const createEl = $('lbCreate'), confirmEl = $('lbConfirm');
  const nameIn = $('lbName'), errEl = $('lbErr'), classEl = $('lbClasses');

  let chars = loadChars(), sel = null, pickCls = 'knight';
  try { sel = localStorage.getItem(LAST_KEY); } catch (e) {}
  if (!chars.some(c => c.id === sel)) sel = chars.length ? chars[0].id : null;

  const info = (c) => {                // 카드에 보여 줄 진행 상황 (캐릭터별 저장에서 읽음)
    const n = (k, d) => { const v = Number(localStorage.getItem(c.id + ':' + k)); return Number.isFinite(v) && localStorage.getItem(c.id + ':' + k) !== null ? v : d; };
    return { lvl: Math.max(1, Math.floor(n('lvl', 1))), gold: n('gold', 0) };
  };
  const say = (t) => { msgEl.textContent = t || ''; };
  const modalOpen = () => !createEl.hidden || !confirmEl.hidden || !!document.querySelector('#lbSound:not([hidden])');   // (#lbSound = lobby-sound.js 소리 미리듣기 창)

  /* ----- 목록 그리기 ----- */
  function render(){
    chars = loadChars();
    if (!chars.some(c => c.id === sel)) sel = chars.length ? chars[0].id : null;
    let h = '';
    chars.forEach((c, i) => {
      const d = classDef(c.cls), f = info(c), on = c.id === sel;
      h += '<li class="lb-slot' + (on ? ' on' : '') + '" style="--cc:' + d.color + '">' +
        '<button type="button" class="lb-card" data-id="' + c.id + '" aria-pressed="' + on + '" aria-label="' + esc(c.name) + ', ' + d.name + ', 레벨 ' + f.lvl + '">' +
        '<span class="lb-in"><span class="lb-pt">' + portraitSVG(c.cls, 'lb' + i) + '</span>' +
        '<b class="lb-name">' + esc(c.name) + '</b>' +
        '<span class="lb-cls">' + d.name + '</span>' +
        '<span class="lb-meta"><i>Lv ' + f.lvl + '</i><i>' + fmt(f.gold) + ' G</i></span></span></button></li>';
    });
    for (let i = chars.length; i < CHAR_LIMIT.max; i++) {
      h += '<li class="lb-slot empty"><button type="button" class="lb-add" data-new="1"><span class="lb-plus" aria-hidden="true">+</span><span>새 캐릭터</span></button></li>';
    }
    slotsEl.innerHTML = h;
    startBtn.disabled = !sel; delBtn.disabled = !sel;
    $('lbCount').textContent = chars.length + ' / ' + CHAR_LIMIT.max;
    $('lbEmpty').hidden = chars.length > 0;
  }
  function select(id){ sel = id; render(); const b = slotsEl.querySelector('.lb-card[data-id="' + id + '"]'); if (b) b.focus({ preventScroll: true }); }
  function start(){ if (sel) enterGame(sel); }

  slotsEl.addEventListener('click', e => {
    const add = e.target.closest('[data-new]'); if (add) { openCreate(); return; }
    const b = e.target.closest('.lb-card'); if (b) { sel = b.dataset.id; start(); }   // 초상화 좌클릭 = 바로 게임 시작
  });
  startBtn.addEventListener('click', start);
  delBtn.addEventListener('click', openConfirm);

  /* ----- 캐릭터 만들기 ----- */
  function drawClassPicker(){
    classEl.innerHTML = Object.keys(CLASSES).map(k => {
      const d = CLASSES[k], pc = v => Math.round(v * 100) + '%', cell = (typeof CELL !== 'undefined' ? CELL : 90);
      return '<button type="button" role="radio" aria-checked="' + (k === pickCls) + '" class="lb-cls-opt' + (k === pickCls ? ' on' : '') + '" data-cls="' + k + '" style="--cc:' + d.color + '">' +
        '<span class="lb-pt sm">' + portraitSVG(k, 'cp' + k) + '</span>' +
        '<b>' + d.name + '</b><em>' + d.tag + '</em><span class="lb-desc">' + d.desc + '</span>' +
        '<span class="lb-chips"><i>공격력 ' + pc(d.atk) + '</i><i>공격속도 ' + pc(d.spd) + '</i><i>이동 ' + pc(d.move) + '</i><i>' + (d.reach ? '사거리 +' + (d.reach / cell).toFixed(1) + '칸' : '근접') + '</i></span></button>';
    }).join('');
  }
  function openCreate(){
    if (chars.length >= CHAR_LIMIT.max) { say('캐릭터는 최대 ' + CHAR_LIMIT.max + '개까지 만들 수 있어요'); return; }
    nameIn.value = ''; nameIn.maxLength = CHAR_LIMIT.nameMax; errEl.textContent = ''; pickCls = 'knight';
    drawClassPicker(); createEl.hidden = false; setTimeout(() => nameIn.focus(), 30);
  }
  function closeCreate(){ createEl.hidden = true; }
  classEl.addEventListener('click', e => {
    const b = e.target.closest('.lb-cls-opt'); if (!b) return;
    pickCls = b.dataset.cls; drawClassPicker(); const nb = classEl.querySelector('.on'); if (nb) nb.focus();
  });
  function checkName(raw){
    const n = raw.replace(/\s+/g, ' ').trim();
    if (!n) return { err: '이름을 입력하세요' };
    if ([...n].length > CHAR_LIMIT.nameMax) return { err: '이름은 ' + CHAR_LIMIT.nameMax + '자까지 쓸 수 있어요' };
    if (chars.some(c => c.name.toLowerCase() === n.toLowerCase())) return { err: '이미 같은 이름의 캐릭터가 있어요' };
    return { name: n };
  }
  function submitCreate(){
    const r = checkName(nameIn.value);
    if (r.err) { errEl.textContent = r.err; nameIn.focus(); return; }
    const c = createChar(r.name, pickCls);
    sel = c.id; closeCreate(); render();
    say('「' + c.name + '」 (' + classDef(c.cls).name + ') 캐릭터를 만들었어요');
    startBtn.focus({ preventScroll: true });
  }
  $('lbCreateOk').addEventListener('click', submitCreate);
  $('lbCreateNo').addEventListener('click', closeCreate);
  nameIn.addEventListener('input', () => { errEl.textContent = ''; });
  nameIn.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); submitCreate(); } });

  /* ----- 삭제 확인 ----- */
  function openConfirm(){
    const c = chars.find(x => x.id === sel); if (!c) return;
    const f = info(c);
    $('lbConfirmTxt').innerHTML = '<b>' + esc(c.name) + '</b> (' + classDef(c.cls).name + ' · Lv ' + f.lvl + ') 캐릭터를 삭제할까요?<br>골드 · 장비 · 사냥 기록이 모두 사라지고 되돌릴 수 없어요.';
    confirmEl.hidden = false; $('lbConfirmNo').focus();
  }
  function closeConfirm(){ confirmEl.hidden = true; delBtn.focus({ preventScroll: true }); }
  $('lbConfirmNo').addEventListener('click', closeConfirm);
  $('lbConfirmOk').addEventListener('click', () => {
    const c = chars.find(x => x.id === sel); confirmEl.hidden = true;
    if (c) { deleteChar(c.id); sel = null; render(); say('「' + c.name + '」 캐릭터를 삭제했어요'); }
  });
  [createEl, confirmEl].forEach(m => m.addEventListener('pointerdown', e => { if (e.target === m) { createEl.hidden = true; confirmEl.hidden = true; } }));

  /* ----- 키보드: ← → 로 고르기, Enter 로 시작, Esc 로 창 닫기 ----- */
  window.addEventListener('keydown', e => {
    if (e.code === 'Escape') { if (!createEl.hidden) closeCreate(); else if (!confirmEl.hidden) closeConfirm(); return; }
    if (modalOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if ((e.code === 'ArrowLeft' || e.code === 'ArrowRight') && chars.length) {
      e.preventDefault();
      const i = Math.max(0, chars.findIndex(c => c.id === sel)), n = chars.length;
      select(chars[(i + (e.code === 'ArrowRight' ? 1 : n - 1)) % n].id);
    } else if (e.code === 'Enter' && sel && (tag === 'BODY' || (e.target.classList && e.target.classList.contains('lb-card')))) {
      e.preventDefault(); start();
    }
  });

  render();
  if (!chars.length) openCreate();          // 처음 실행이면 바로 캐릭터 만들기부터
});
