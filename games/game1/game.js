/* ==============================================================
   game.js — 게임 본체 (config.js 다음에 로드)
   저장/불러오기 · 월드·구역·몬스터 배치 · 스탯 계산 · 입력(WASD·조이스틱) · HUD ·
   인벤토리 · 드워프 상점 · 전투/자동사냥 · 스킬 · 메인 루프 · 스탯 창 · 시작 코드.
   기능(규칙)을 추가하거나 고칠 때 여는 파일.
   ============================================================== */
"use strict";

/* ---------- 저장 ---------- */
const K = {gold:'gold', lvl:'lvl', exp:'exp', px:'px', py:'py', layout:'layout', inv:'inv', equip:'equip', kills:'kills', kingKills:'kingKills'};
const num = (k, d) => { const v = localStorage.getItem(k); const n = v === null ? NaN : Number(v); return Number.isFinite(n) ? n : d; };
const put = (k, v) => { try { localStorage.setItem(k, String(v)); } catch(e){} };
const loadJSON = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch(e){ return null; } };
const cntArr = (a) => ZONE_HP.map((_, i) => Math.max(0, Math.floor(Number(a && a[i]) || 0)));

const state = {
  gold: num(K.gold, 0),
  lvl: Math.min(MAX_LEVEL, Math.max(1, Math.floor(num(K.lvl, 1)))),
  exp: Math.max(0, num(K.exp, 0)),
  px: num(K.px, 0),
  py: num(K.py, 0),
  kills: cntArr(loadJSON(K.kills)),          // 구역별 일반 몬스터 처치 수
  kingKills: cntArr(loadJSON(K.kingKills)),  // 구역별 구역왕 처치 수
};

/* ---------- 월드 ---------- */
const PLAYER_R = 13;

const CELL = 90;                 // 몬스터 한 칸
const PER = 11;                   // 구역당 11 x 11
const BLOCK = CELL * PER;        // 구역 한 변
const GAP = 140;                 // 구역 사이 간격
const ZONES = 9;                 // 현재 구역 수 — 새 구역은 오른쪽으로만 추가
const ZONE_SLOTS = 30;           // 맵이 수용하는 구역 칸 수(오른쪽으로 아주 길게)
const MARGIN = 170;
const GRID_X = MARGIN;
const GRID_Y = 440;              // 1구역 위쪽에 상점 자리를 비워 둠
const WORLD = { w: MARGIN * 2 + ZONE_SLOTS * BLOCK + (ZONE_SLOTS - 1) * GAP, h: GRID_Y + BLOCK + MARGIN };
const SHOP = { x: GRID_X + BLOCK / 2, y: GRID_Y - 170 };   // 썩은 숲 위쪽 드워프 상점
const SHOP_NEAR = 110, SHOP_LEAVE = 170;
const SANDBAG_POS = { x: SHOP.x + SANDBAG.offsetX, y: SHOP.y + SANDBAG.offsetY };   // 샌드백 위치
const KING_ENABLED = true;      // 구역왕 활성화

const LAYOUT = 'row9x9-v2-shop';
const START = { x: GRID_X - 62, y: GRID_Y + BLOCK / 2 };

if (localStorage.getItem(K.layout) !== LAYOUT || !state.px || !state.py) {
  state.px = START.x; state.py = START.y;
  put(K.layout, LAYOUT);
}

const TYPES = [
  {key:'boar',     name:'멧돼지',   r:14, body:'#4a3326', dark:'#241610', eye:'#ff4a2a'},
  {key:'slime',    name:'슬라임',   r:15, body:'#2f5a52', dark:'#14302b', eye:'#9dffd9'},
  {key:'goblin',   name:'고블린',   r:15, body:'#4a5a2a', dark:'#22290f', eye:'#ffd23a'},
  {key:'skeleton', name:'스켈레톤', r:16, body:'#b9b4a2', dark:'#5a564a', eye:'#ff3b3b'},
  {key:'orc',      name:'오크',     r:19, body:'#5a3a2a', dark:'#2a160c', eye:'#ff9a2a'},
  {key:'troll',    name:'트롤',     r:21, body:'#54496a', dark:'#251f35', eye:'#c9a0ff'},
  {key:'golem',    name:'골렘',     r:23, body:'#5b5d58', dark:'#2a2c28', eye:'#ff7a2a'},
  {key:'gargoyle', name:'가고일',   r:24, body:'#44474f', dark:'#1b1d22', eye:'#ff2a2a'},
  {key:'dragon',   name:'드래곤',   r:28, body:'#6a1f18', dark:'#2a0805', eye:'#ffb21a'},
];
// 체력 · 골드 · 경험치는 위쪽 ★ 설정의 ZONE_HP / ZONE_GOLD / ZONE_EXP
TYPES.forEach((t, i) => {
  t.hp = ZONE_HP[i];
  t.gold = ZONE_GOLD[i];
  t.exp = ZONE_EXP[i];
});

/* ---------- 구역 배치 (가로 한 줄, 오른쪽일수록 상위 · 11x11) ---------- */
const monsters = [];
let seed = 20261207;
const rnd = () => { seed = (seed*1664525 + 1013904223) % 4294967296; return seed / 4294967296; };

function blockOrigin(i){
  return { x: GRID_X + i * (BLOCK + GAP), y: GRID_Y };
}

TYPES.forEach((t, ti) => {
  const b = blockOrigin(ti);
  for (let gy = 0; gy < PER; gy++) {
    for (let gx = 0; gx < PER; gx++) {
      const king = KING_ENABLED && gx === (PER >> 1) && gy === (PER >> 1);
      const x = b.x + gx * CELL + CELL / 2;
      const y = b.y + gy * CELL + CELL / 2;
      monsters.push({
        t, zone: ti, x, y,
        hp: t.hp * (king ? 10 : 1),
        maxHp: t.hp * (king ? 10 : 1),
        dead:false, respawn:0, wob: rnd()*6.28, king, r: t.r * (king ? 2 : 1)
      });
    }
  }
});

/* 샌드백 (체력 무제한 · 보상 없음) — SANDBAG.enabled 로 켜고 끔 */
const dummies = SANDBAG.enabled ? [{ sandbag: true, t: null, zone: -1, x: SANDBAG_POS.x, y: SANDBAG_POS.y,
  r: 20, hp: 1, maxHp: 1, dead: false, king: false, hitAt: -1e9 }] : [];
const targets = monsters.concat(dummies);   // 공격 · 스킬이 맞힐 수 있는 모든 대상

/* 장식 — 구역 안에는 놓지 않는다 */
function inGrid(x, y){
  for (let i = 0; i < ZONES; i++) {
    const b = blockOrigin(i);
    if (x > b.x - 30 && x < b.x + BLOCK + 30 && y > b.y - 30 && y < b.y + BLOCK + 30) return true;
  }
  return false;
}
const props = [];
let guard = 0;
while (props.length < 3500 && guard < 30000) {
  guard++;
  const x = 60 + rnd()*(WORLD.w-120), y = 60 + rnd()*(WORLD.h-120);
  if (inGrid(x, y)) continue;
  if (Math.abs(x - SHOP.x) < 150 && y > SHOP.y - 120 && y < GRID_Y) continue;
  if (SANDBAG.enabled && Math.hypot(x - SANDBAG_POS.x, y - SANDBAG_POS.y) < 70) continue;
  props.push({ x, y, s: 0.6 + rnd()*1.5, k: rnd() < .3 ? 'rock' : (rnd() < .55 ? 'bush' : 'tuft') });
}

/* ---------- 스탯 ---------- */
const isMax = () => state.lvl >= MAX_LEVEL;
const expNeed = (lvl) => Math.max(1, Math.floor(EXP_NEED.custom ? EXP_NEED.custom(lvl)
  : EXP_NEED.base * Math.pow(lvl, EXP_NEED.power) + EXP_NEED.flat * lvl));
const weaponAtk = (id, plus) => Math.floor(WEAPONS[id].atk * Math.pow(ENHANCE.atkGrowth, plus));
const weaponStat = (key) => equip ? WEAPONS[equip.id][key] : 0;
const byLevel = (base, per) => base + per * (state.lvl - 1);
// 구역 몬스터 처치로 쌓인 공격력 (구역왕은 kingMultiplier 배)
const killBonus = () => {
  if (!KILL_ATK.enabled) return 0;
  let t = 0;
  for (let i = 0; i < state.kills.length; i++) {
    t += (KILL_ATK.perKill[i] || 0) * (state.kills[i] + state.kingKills[i] * KILL_ATK.kingMultiplier);
  }
  return KILL_ATK.maxBonus > 0 ? Math.min(t, KILL_ATK.maxBonus) : t;
};
const atkPower = () => Math.max(1, Math.floor(
  PLAYER_STATS.atkBase + killBonus() + (equip ? weaponAtk(equip.id, equip.plus) : 0)));
const atkSpeed = () => Math.max(0.1, Math.min(PLAYER_STATS.atkSpeedMax,
  byLevel(PLAYER_STATS.atkSpeedBase, PLAYER_STATS.atkSpeedPerLevel) + weaponStat('atkSpeed')));
const moveSpeed = () => Math.max(0, Math.min(PLAYER_STATS.moveSpeedMax,
  byLevel(PLAYER_STATS.moveSpeedBase, PLAYER_STATS.moveSpeedPerLevel) + weaponStat('moveSpeed')));
const enhCost = (id, plus) => Math.floor(WEAPONS[id].enhCost * Math.pow(ENHANCE.costGrowth, plus));
const enhChance = (plus) => Math.max(ENHANCE.minChance, ENHANCE.baseChance - ENHANCE.chanceDown * plus);
const fmt = (n) => {
  if (n >= 1e12) return (n/1e12).toFixed(2).replace(/\.?0+$/,'') + 'T';
  if (n >= 1e8) return (n/1e8).toFixed(2).replace(/\.?0+$/,'') + '억';
  if (n >= 1e4) return (n/1e4).toFixed(2).replace(/\.?0+$/,'') + '만';
  return Math.round(n).toLocaleString();
};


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

/* ---------- 입력 ---------- */
const input = { active:false, sx:0, sy:0, dx:0, dy:0 };
const MAXPULL = 62;
const EDGE_L = 44, EDGE_R = 30;

// WASD 와 방향키 둘 다 이동
const keys = { KeyW:false, KeyA:false, KeyS:false, KeyD:false,
               ArrowUp:false, ArrowLeft:false, ArrowDown:false, ArrowRight:false };
window.addEventListener('keydown', e => {
  if (e.code === 'Escape') { closeMenu(); closeShop(); closePanels(); }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code in keys) { keys[e.code] = true; e.preventDefault(); }
  else if ((e.code === 'KeyE' || e.code === 'KeyF') && !e.repeat) {
    if (sheet.classList.contains('open')) closeShop();
    else if (shopDist() < SHOP_NEAR) openShop();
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
  const wx = p.clientX + camX, wy = p.clientY + camY;
  pickGroundAt(wx, wy);
  if (Math.abs(wx - SHOP.x) < 80 && wy > SHOP.y - 80 && wy < SHOP.y + 40) {
    if (shopDist() < SHOP_NEAR) { e.preventDefault(); openShop(); return; }
    say('상점에 더 가까이 가세요');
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

/* ---------- 상태 ---------- */
const player = { x: state.px, y: state.py, dir: -Math.PI/2, swing: 0 };
let camX = 0, camY = 0, camInit = false;
const floaters = [], bursts = [], sparks = [];
let atkTimer = 0;
let auto = false;
let flag = null;
let autoTarget = null, zoneTxt = '';
let last = performance.now();

function saveCore(){
  put(K.gold, state.gold); put(K.lvl, state.lvl); put(K.exp, state.exp);
  put(K.kills, JSON.stringify(state.kills)); put(K.kingKills, JSON.stringify(state.kingKills));
}
function savePos(){ put(K.px, Math.round(player.x)); put(K.py, Math.round(player.y)); }
window.addEventListener('pagehide', savePos);
document.addEventListener('visibilitychange', () => { if (document.hidden) savePos(); });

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

/* ---------- 인벤토리 · 바닥 아이템 (장비는 인벤토리에 넣으면 자동 장착) ---------- */
const isWeapon = (id) => Object.prototype.hasOwnProperty.call(WEAPONS, id);
const isItem = (id) => isWeapon(id) || Object.prototype.hasOwnProperty.call(MISC_ITEMS, id);
const itemDef = (id) => isWeapon(id) ? WEAPONS[id] : MISC_ITEMS[id];
const itemName = (id, plus) => itemDef(id).name + (plus ? ' +' + plus : '');
const sellPrice = (id, plus) => Math.floor(itemDef(id).sell * (1 + ENHANCE.sellBonus * (plus || 0)));
const weaponDesc = (id, plus) => {
  const w = WEAPONS[id];
  return '공격력 +' + fmt(weaponAtk(id, plus)) + (w.atkSpeed ? ' · 공속 +' + w.atkSpeed : '') +
    (w.moveSpeed ? ' · 이속 +' + w.moveSpeed : '');
};
const lvLocked = (id) => LEVEL_LIMIT_ON_EQUIP && state.lvl < WEAPONS[id].reqLevel;

// 칸 하나 = {id, n(개수), plus(강화)} — 같은 아이템·같은 강화 수치끼리 STACK_MAX 개까지 겹침
function addTo(list, id, plus, n){
  for (const s of list) {
    if (n <= 0) break;
    if (s && s.id === id && s.plus === plus && s.n < STACK_MAX) {
      const k = Math.min(n, STACK_MAX - s.n); s.n += k; n -= k;
    }
  }
  for (let i = 0; i < list.length && n > 0; i++) {
    if (!list[i]) { const k = Math.min(n, STACK_MAX); list[i] = { id, plus, n: k }; n -= k; }
  }
  return n;   // 못 넣고 남은 개수
}
function takeAt(list, i, n){
  list[i].n -= n;
  if (list[i].n <= 0) list[i] = null;
}
const copyInv = () => inv.map(s => s && { id: s.id, plus: s.plus, n: s.n });
const commitInv = (list) => list.forEach((s, i) => { inv[i] = s; });
const countOf = (id) => inv.reduce((a, s) => a + (s && s.id === id ? s.n : 0), 0);

const inv = new Array(INV_SIZE).fill(null);
const plusOf = (v) => Math.max(0, Math.floor(Number(v) || 0));
try {
  const saved = JSON.parse(localStorage.getItem(K.inv) || '[]');
  if (Array.isArray(saved)) saved.slice(0, INV_SIZE).forEach((s, i) => {
    if (typeof s === 'string') { if (isItem(s)) addTo(inv, s, 0, 1); }   // 예전 저장 방식
    else if (s && isItem(s.id) && s.n > 0) inv[i] = { id: s.id, plus: plusOf(s.plus), n: Math.min(STACK_MAX, Math.floor(s.n)) };
  });
} catch(e){}
// 예전 버전의 '장착칸' 무기는 인벤토리로 옮겨 줍니다 (한 번만)
try {
  const q = JSON.parse(localStorage.getItem(K.equip) || 'null');
  if (q && isWeapon(q.id)) addTo(inv, q.id, plusOf(q.plus), 1);
  localStorage.removeItem(K.equip);
} catch(e){}
const saveInv = () => put(K.inv, JSON.stringify(inv));

// 자동 장착: 인벤토리에서 (필요 레벨을 만족하는) 공격력이 가장 높은 무기 1개
let equip = null;   // { id, plus, idx }
function pickEquip(announce){
  let bi = -1, bv = -1;
  inv.forEach((s, i) => {
    if (!s || !isWeapon(s.id) || lvLocked(s.id)) return;
    const v = weaponAtk(s.id, s.plus);
    if (v > bv) { bv = v; bi = i; }
  });
  const prev = equip, s = bi < 0 ? null : inv[bi];
  equip = s ? { id: s.id, plus: s.plus, idx: bi } : null;
  if (announce && equip && (!prev || prev.id !== equip.id || prev.plus !== equip.plus)) {
    say(itemName(equip.id, equip.plus) + ' 자동 장착', true);
  }
}

const ground = [];
const invEl = document.getElementById('inv'), menuEl = document.getElementById('itemMenu'),
      imTitle = document.getElementById('imTitle'), imDesc = document.getElementById('imDesc'),
      imBtns = document.getElementById('imBtns');
let menuIdx = null;
const slotEls = [];
const say = (txt, gold) => floaters.push({ x: player.x, y: player.y - PLAYER_R - 8, txt, life: 1, gold: !!gold });

const swordSVG = (color) =>
  '<svg viewBox="0 0 32 32" width="30" height="30"><g transform="rotate(45 16 16)">' +
  '<path d="M16 1 L19 6 V21 H13 V6 Z" fill="' + color + '" stroke="#1a1014" stroke-width="1"/>' +
  '<path d="M16 4 V19" stroke="#fff" stroke-opacity=".55" stroke-width="1"/>' +
  '<rect x="9" y="21" width="14" height="3" rx="1" fill="#d9b45a"/>' +
  '<rect x="14.5" y="24" width="3" height="6" fill="#6b4a2a"/><circle cx="16" cy="30.5" r="1.8" fill="#d9b45a"/></g></svg>';
const iconHTML = (id) => isWeapon(id) ? swordSVG(WEAPONS[id].color) : '<div class="coin" style="width:30px">' + MISC_ITEMS[id].label + '</div>';

function renderInv(){
  slotEls.forEach((d, i) => {
    const s = inv[i], on = !!(equip && equip.idx === i);
    d.className = 'slot' + (s ? ' has' : '') + (on ? ' equipped' : '') + (i === menuIdx ? ' sel' : '');
    d.innerHTML = !s ? '' :
      (isWeapon(s.id) ? swordSVG(WEAPONS[s.id].color) : '<div class="coin">' + MISC_ITEMS[s.id].label + '</div>') +
      (s.plus ? '<span class="p">+' + s.plus + '</span>' : '') +
      (s.n > 1 ? '<span class="n">' + s.n + '</span>' : '') +
      (on ? '<span class="eq">장착</span>' : '');
    d.title = s ? itemName(s.id, s.plus) + (on ? ' (자동 장착 중)' : '') : '';
  });
}
function closeMenu(){ if (menuIdx === null) return; menuIdx = null; menuEl.classList.remove('show'); renderInv(); }
function openMenu(i){
  const s = inv[i];
  menuIdx = i;
  imTitle.textContent = itemName(s.id, s.plus) + (s.n > 1 ? ' × ' + s.n : '');
  if (isWeapon(s.id)) {
    const on = equip && equip.idx === i;
    imDesc.textContent = weaponDesc(s.id, s.plus) + '\n' +
      (on ? '자동 장착 중' : lvLocked(s.id) ? 'Lv ' + WEAPONS[s.id].reqLevel + ' 이상부터 장착됨' : '더 강한 무기가 장착 중');
  } else imDesc.textContent = '';
  const btns = [];
  if (s.n > 1) btns.push(['1개 떨어뜨리기', () => dropItem(i, 1)]);
  btns.push([s.n > 1 ? '전부 떨어뜨리기' : '바닥에 떨어뜨리기', () => dropItem(i, s.n)]);
  if (s.n > 1) btns.push(['1개 제거하기', () => removeItem(i, 1)]);
  btns.push([s.n > 1 ? '전부 제거하기' : '제거하기', () => removeItem(i, s.n)]);
  imBtns.textContent = '';
  btns.forEach(([label, fn]) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.addEventListener('click', e => { e.stopPropagation(); closeMenu(); fn(); });
    imBtns.appendChild(b);
  });
  menuEl.classList.add('show');
  const r = slotEls[i].getBoundingClientRect(), w = menuEl.offsetWidth;
  menuEl.style.left = Math.max(w/2 + 6, Math.min(vw - w/2 - 6, r.left + r.width/2)) + 'px';
  menuEl.style.bottom = (vh - r.top + 8) + 'px';
  renderInv();
}
for (let i = 0; i < INV_SIZE; i++) {
  const d = document.createElement('div');
  invEl.appendChild(d); slotEls.push(d);
  d.addEventListener('click', e => {
    e.stopPropagation(); unlock();
    if (!inv[i] || menuIdx === i) { closeMenu(); return; }
    openMenu(i);
  });
}
document.addEventListener('click', e => { if (!menuEl.contains(e.target)) closeMenu(); });

// 아이템이 바뀔 때마다 자동 장착을 다시 고르고, 저장하고, 화면 갱신
function refresh(){
  pickEquip(true); saveInv(); saveCore(); renderInv(); hud();
  if (sheet.classList.contains('open')) renderShop();
}
function removeItem(i, n){
  const s = inv[i];
  if (!s) return;
  say(itemName(s.id, s.plus) + (n > 1 ? ' × ' + n : '') + ' 제거');
  takeAt(inv, i, n); refresh();
}
// 지금 서 있는 그 자리에 떨어뜨림
function dropItem(i, n){
  const s = inv[i];
  if (!s) return;
  const x = player.x, y = player.y;
  const pile = ground.find(g => g.mine && g.id === s.id && g.plus === s.plus &&
    Math.hypot(g.x - x, g.y - y) < 4 && g.n + n <= STACK_MAX);
  if (pile) pile.n += n;
  else pushGround({ id: s.id, plus: s.plus, n, x, y, mine: true });
  say(itemName(s.id, s.plus) + (n > 1 ? ' × ' + n : '') + ' 떨어뜨림');
  takeAt(inv, i, n); refresh();
}
function pushGround(it){
  ground.push(it);
  if (ground.length > 500) {      // 너무 많으면 몬스터가 떨군 것부터 정리
    const k = ground.findIndex(g => !g.mine);
    ground.splice(k < 0 ? 0 : k, 1);
  }
}
function spawnDrop(id, x, y){
  pushGround({ id, plus: 0, n: 1, x: x + (Math.random() - .5) * 24, y: y + (Math.random() - .5) * 16 });
}
function pickGroundAt(wx, wy){
  let bi = -1, bd = 26 * 26;
  for (let i = 0; i < ground.length; i++) {
    const dx = ground[i].x - wx, dy = ground[i].y - wy, d2 = dx*dx + dy*dy;
    if (d2 <= bd) { bd = d2; bi = i; }
  }
  if (bi < 0) return;
  const g = ground[bi], left = addTo(inv, g.id, g.plus, g.n), got = g.n - left;
  if (!got) { say('인벤토리가 가득 찼어요'); return; }
  if (left) g.n = left; else ground.splice(bi, 1);
  say(itemName(g.id, g.plus) + (got > 1 ? ' × ' + got : '') + ' 획득', true);
  refresh();
}
pickEquip(false);
renderInv();

/* ---------- 드워프 상점: 구매 · 판매 · 조합 · 강화 ---------- */
const sheet = document.getElementById('sheet'), shopList = document.getElementById('shopList'),
      sGold = document.getElementById('sGold'), msgEl = document.getElementById('msg'),
      shopOpenBtn = document.getElementById('shopOpenBtn');
const tabBtns = [...document.querySelectorAll('.tabs button')];
let shopTab = 'buy';
const shopDist = () => Math.hypot(player.x - SHOP.x, player.y - (SHOP.y + 24));

const row = (icon, name, desc, buttons) =>
  '<div class="item"><div class="ic">' + icon + '</div><div class="tx"><div class="nm">' + name +
  '</div><div class="ds">' + desc + '</div></div><div class="bt">' + buttons + '</div></div>';
const btn = (act, arg, label, off, cls) =>
  '<button class="' + (cls || '') + '" data-act="' + act + '" data-arg="' + arg + '"' + (off ? ' disabled' : '') + '>' + label + '</button>';
const empty = (text) => '<div class="empty">' + text + '</div>';

const VIEWS = {
  buy: () => Object.keys(WEAPONS).map(id => {
    const w = WEAPONS[id], owned = countOf(id), lock = state.lvl < w.reqLevel;
    return row(iconHTML(id), w.name + (owned ? ' <small>(보유 ' + owned + ')</small>' : ''),
      weaponDesc(id, 0) + (w.reqLevel > 1 ? ' · 필요 Lv ' + w.reqLevel : '') +
        (lock ? '<br><b style="color:#ff7a6a">Lv ' + w.reqLevel + ' 이상부터 구매 가능 (현재 Lv ' + state.lvl + ')</b>' : ''),
      btn('buy', id, lock ? '🔒 Lv ' + w.reqLevel : fmt(w.price) + ' G', lock || state.gold < w.price, 'primary'));
  }).join(''),

  sell: () => inv.map((s, i) => s && row(iconHTML(s.id), itemName(s.id, s.plus) + (s.n > 1 ? ' × ' + s.n : ''),
      '개당 ' + fmt(sellPrice(s.id, s.plus)) + ' G',
      btn('sell1', i, '1개 판매') + (s.n > 1 ? btn('sellAll', i, '전부', false, 'primary') : '')))
    .filter(Boolean).join('') || empty('팔 물건이 없어요.'),

  craft: () => RECIPES.map((r, k) => {
    const have = countOf(r.need);
    // 실제로 쓰일 재료(강화 낮은 것부터)를 미리 보여줌
    const used = [];
    let left = r.count;
    inv.filter(s => s && s.id === r.need).sort((a, b) => a.plus - b.plus).forEach(s => {
      const n = Math.min(left, s.n); if (n > 0) used.push(itemName(s.id, s.plus) + ' ' + n + '개'); left -= n;
    });
    const warn = used.some(u => u.includes('+')) && have >= r.count;
    return row(iconHTML(r.result), itemDef(r.result).name,
      itemDef(r.need).name + ' ' + have + '/' + r.count + ' · 수수료 ' + fmt(r.gold) + ' G' +
      (warn ? '<br><b style="color:#ffb35a">강화한 검이 재료로 쓰임: ' + used.join(', ') + '</b>' : ''),
      btn('craft', k, '조합', have < r.count || state.gold < r.gold, 'primary'));
  }).join(''),

  enhance: () => {
    const targets = [];
    inv.forEach((s, i) => { if (s && isWeapon(s.id)) targets.push([i, s]); });
    return targets.map(([i, s]) => {
      const max = s.plus >= ENHANCE.maxLevel, cost = enhCost(s.id, s.plus);
      const name = itemName(s.id, s.plus) + (equip && equip.idx === i ? ' <small>(장착 중)</small>' : '') + (s.n > 1 ? ' <small>× ' + s.n + '</small>' : '');
      const desc = max ? '최대 강화 · 공격력 +' + fmt(weaponAtk(s.id, s.plus)) :
        '공격력 ' + fmt(weaponAtk(s.id, s.plus)) + ' → ' + fmt(weaponAtk(s.id, s.plus + 1)) +
        '<br>성공 ' + Math.round(enhChance(s.plus) * 100) + '% · ' + fmt(cost) + ' G';
      return row(iconHTML(s.id), name, desc, btn('enh', i, '강화', max || state.gold < cost, 'primary'));
    }).join('') || empty('강화할 무기가 없어요.<br>구매 탭에서 검을 먼저 사세요.');
  },
};

function renderShop(){
  const top = shopList.scrollTop;
  sGold.textContent = fmt(state.gold);
  tabBtns.forEach(b => b.classList.toggle('on', b.dataset.tab === shopTab));
  shopList.innerHTML = VIEWS[shopTab]();
  shopList.scrollTop = top;
}
function note(text, cls){ msgEl.textContent = text; msgEl.className = cls || ''; }

const ACTIONS = {
  buy(id){
    const w = WEAPONS[id];
    if (state.lvl < w.reqLevel) return note('Lv ' + w.reqLevel + ' 이상부터 살 수 있어.');
    if (state.gold < w.price) return note('골드가 부족해.');
    if (addTo(inv, id, 0, 1) > 0) return note('인벤토리가 가득 찼어.');
    state.gold -= w.price;
    note(w.name + ' 구매! 인벤토리에 있으면 가장 강한 무기가 자동 장착돼.');
    play('kill', .2);
  },
  sell1(i){ sellSlot(+i, 1); },
  sellAll(i){ if (inv[i]) sellSlot(+i, inv[i].n); },
  craft(k){
    const r = RECIPES[k];
    if (countOf(r.need) < r.count) return note('재료가 부족해.');
    if (state.gold < r.gold) return note('골드가 부족해.');
    const list = copyInv();
    let left = r.count;
    list.map((s, i) => [s, i]).filter(([s]) => s && s.id === r.need).sort((a, b) => a[0].plus - b[0].plus)
      .forEach(([s, i]) => { const n = Math.min(left, s.n); if (n > 0) { takeAt(list, i, n); left -= n; } });
    if (addTo(list, r.result, 0, 1) > 0) return note('인벤토리가 가득 찼어.');
    commitInv(list); state.gold -= r.gold;
    note('조합 성공! ' + itemDef(r.result).name + ' 획득');
    play('levelup', .45); toast(itemDef(r.result).name + ' 조합');
  },
  enh(key){
    const i = +key, s = inv[i];
    if (!s || !isWeapon(s.id) || s.plus >= ENHANCE.maxLevel) return;
    const cost = enhCost(s.id, s.plus);
    if (state.gold < cost) return note('골드가 부족해.');
    // 겹친 검 중 1개만 강화하므로, 결과를 넣을 칸이 있는지 먼저 확인
    const list = copyInv(); takeAt(list, i, 1);
    const mergeable = list.some(o => o && o.id === s.id && o.plus === s.plus + 1 && o.n < STACK_MAX);
    if (!list[i] && !mergeable) list[i] = { id: s.id, plus: s.plus + 1, n: 1 };   // 원래 칸에 그대로
    else if (addTo(list, s.id, s.plus + 1, 1) > 0) return note('강화한 검을 넣을 빈 칸이 필요해.');
    state.gold -= cost;
    if (Math.random() < enhChance(s.plus)) {
      const id = s.id, plus = s.plus + 1;
      commitInv(list);
      note('강화 성공! ' + itemName(id, plus), 'ok');
      play('levelup', .45); toast('강화 성공 +' + plus);
    } else {
      note('강화 실패… 무기는 그대로야.', 'fail');
      play('hit', .3);
    }
  },
};
function sellSlot(i, n){
  const s = inv[i];
  if (!s) return;
  const gain = sellPrice(s.id, s.plus) * n;
  note(itemName(s.id, s.plus) + ' ' + n + '개 판매 · +' + fmt(gain) + ' G');
  takeAt(inv, i, n); state.gold += gain;
  play('kill', .2);
}

shopList.addEventListener('click', e => {
  const b = e.target.closest('button[data-act]');
  if (!b || b.disabled) return;
  closeMenu();
  ACTIONS[b.dataset.act](b.dataset.arg);
  refresh();
});
tabBtns.forEach(b => b.addEventListener('click', () => {
  closeMenu(); shopTab = b.dataset.tab; note(''); shopList.scrollTop = 0; renderShop();
}));

function openShop(){
  unlock(); closeMenu();
  sheet.classList.add('open'); shopOpenBtn.classList.remove('show');
  note(''); renderShop();
  invEl.style.bottom = (sheet.offsetHeight + 10) + 'px';
}
function closeShop(){
  if (!sheet.classList.contains('open')) return;
  closeMenu();
  sheet.classList.remove('open'); invEl.style.bottom = '';
}
// 상점 근처면 "상점 열기" 버튼 표시, 멀어지면 창 닫기
function updateShopProximity(){
  const d = shopDist(), open = sheet.classList.contains('open');
  if (open && d > SHOP_LEAVE) closeShop();
  shopOpenBtn.classList.toggle('show', !open && d < SHOP_NEAR);
}
shopOpenBtn.addEventListener('click', e => { e.stopPropagation(); openShop(); });
document.getElementById('closeBtn').addEventListener('click', closeShop);
window.addEventListener('resize', () => { if (sheet.classList.contains('open')) invEl.style.bottom = (sheet.offsetHeight + 10) + 'px'; });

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

const toastEl = document.getElementById('toast');
let toastT = 0;
function toast(text){
  toastEl.textContent = text; toastEl.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 900);
}

/* ---------- 이펙트 ---------- */
let shake = 0;
function addBurst(x, y, size){
  bursts.push({ x, y, life:.38, max:.38, size });
  for (let i = 0; i < 14; i++) {
    const a = Math.random()*6.283, sp = 60 + Math.random()*150;
    sparks.push({ x, y, vx: Math.cos(a)*sp, vy: Math.sin(a)*sp, life:.42, max:.42,
      len: 4 + Math.random()*7, c: Math.random() < .5 ? '#ff5a3a' : (Math.random() < .5 ? '#ffb347' : '#ffe9d0') });
  }
}

/* ---------- 전투 ---------- */
// 샌드백 DPS 기록
const sb = { log: [], total: 0, last: 0 };
function sandbagHit(m, dmg){
  const now = performance.now();
  if (now - sb.last > 8000) { sb.total = 0; sb.log.length = 0; }   // 한동안 안 때렸으면 새로 시작
  sb.last = now; sb.total += dmg; sb.log.push({ t: now, d: dmg });
  m.hitAt = now;
  floaters.push({ x: m.x + (Math.random() - .5) * 18, y: m.y - m.r - 24, txt: '-' + fmt(dmg), life: .8, gold: false });
}
function sandbagDps(now){
  const w = SANDBAG.dpsWindow * 1000;
  while (sb.log.length && now - sb.log[0].t > w) sb.log.shift();
  if (!sb.log.length) return 0;
  let sum = 0; for (const e of sb.log) sum += e.d;
  return sum / Math.max(1, Math.min(SANDBAG.dpsWindow, (now - sb.log[0].t) / 1000));
}

function damageMonster(m, dmg){
  if (m.sandbag) { sandbagHit(m, dmg); return; }
  m.hp -= dmg;
  floaters.push({ x: m.x, y: m.y - m.r - 6, txt: '-' + fmt(dmg), life: .8, gold:false });
  if (m.hp > 0) return;
  m.dead = true; m.respawn = performance.now() + (m.king ? 10000 : 2000);
  const mul = m.king ? 10 : 1;
  state.gold += m.t.gold * mul;
  if (!isMax()) state.exp += m.t.exp * mul;
  addBurst(m.x, m.y, m.king ? 3 : 2); shake = Math.max(shake, m.king ? 14 : 8);
  floaters.push({ x: m.x, y: m.y - m.r - 22, txt: '+' + fmt(m.t.gold*mul) + ' G', life: 1.0, gold:true });
  play('kill', m.king ? .42 : .26);
  if (m.zone === 0) spawnDrop('gold1', m.x, m.y);   // 썩은 숲 몬스터: +1 골드 아이템

  // 구역 처치 보너스 (공격력 영구 상승)
  if (KILL_ATK.enabled && (!KILL_ATK.onlyAtMaxLevel || isMax())) {
    (m.king ? state.kingKills : state.kills)[m.zone]++;
  }

  let up = false;
  const before = state.lvl;
  while (!isMax() && state.exp >= expNeed(state.lvl)) { state.exp -= expNeed(state.lvl); state.lvl++; up = true; }
  if (isMax()) state.exp = 0;
  if (up) {
    pickEquip(true);   // 레벨이 올라 새로 장착 가능한 무기가 있으면 바로 장착
    const learnedNow = [SKILL, STORM_BLADE].filter(sk => before < sk.learnLevel && state.lvl >= sk.learnLevel);
    toast(before < MAX_LEVEL && isMax() ? 'MAX LEVEL 달성!' :
          learnedNow.length ? learnedNow.map(sk => sk.name).join(' · ') + ' 습득!' :
          'LEVEL UP  Lv ' + state.lvl);
    play('levelup', .5); shake = 12;
  }
  saveCore(); hud(); if (sheet.classList.contains('open')) renderShop();
}

function attackNearest(pref){
  let best = null, bd = 1e9;
  // 자동사냥: 깃발 지점에서 가장 가까운 적(pref)이 닿으면 우선 공격
  if (pref && !pref.dead && Math.hypot(pref.x - player.x, pref.y - player.y) < PLAYER_R + pref.r + 6) best = pref;
  else for (const m of targets) {
    if (m.dead) continue;
    const d = Math.hypot(m.x - player.x, m.y - player.y);
    if (d < PLAYER_R + m.r + 6 && d < bd) { bd = d; best = m; }
  }
  if (!best) return false;
  player.swing = .22;
  const dmg = Math.max(1, Math.round(atkPower() * (0.9 + Math.random()*0.2)));
  const hx = (player.x + best.x*1.6) / 2.6, hy = (player.y + best.y*1.6) / 2.6;
  addBurst(hx, hy, best.king ? 1.5 : 1.15); shake = Math.max(shake, best.king ? 5 : 3);
  play('slash', .16);
  play('hit', .55);
  damageMonster(best, dmg);
  tryProcSkills(best);      // 공격할 때마다 확률로 스킬 발동
  return true;
}

/* ---------- 스킬 (자동 습득 · 공격 중 확률 발동) ---------- */
const ROW_DELAY = 0.08;               // 검이 앞줄부터 차례로 솟는 간격(초)
const swords = [], pendingRows = [];
let skillCd = 0;
const hasSkill = (sk) => state.lvl >= sk.learnLevel;
const DIRS = [{x:1,y:0},{x:-1,y:0},{x:0,y:1},{x:0,y:-1}];
const callout = (txt, col) => floaters.push({ x: player.x, y: player.y - PLAYER_R - 28, txt, life: 1.1, size: 16, col });

// 바라보는 방향을 상하좌우 중 하나로 맞춤
function snapDir(a){
  const c = Math.cos(a), s = Math.sin(a);
  return Math.abs(c) >= Math.abs(s) ? { x: Math.sign(c) || 1, y: 0 } : { x: 0, y: Math.sign(s) || 1 };
}
// 스킬 범위 안에서 몇 번째 줄인지 (범위 밖이면 -1)
function skillRow(m, ox, oy, f){
  const dx = m.x - ox, dy = m.y - oy;
  const fwd = dx * f.x + dy * f.y, lat = dx * -f.y + dy * f.x, half = SKILL.width * CELL / 2;
  if (lat < -half || lat >= half) return -1;
  const r = Math.floor((fwd + 20) / CELL);
  return r >= 0 && r < SKILL.length ? r : -1;
}
function castSkill(f){
  const ox = player.x, oy = player.y;
  skillCd = SKILL.cooldown;
  player.dir = Math.atan2(f.y, f.x); player.swing = .22;
  for (let r = 0; r < SKILL.length; r++) {
    pendingRows.push({ row: r, ox, oy, f, t: -r * ROW_DELAY, power: atkPower() });
    for (let c = 0; c < SKILL.width; c++) {
      const fwd = r * CELL - 20 + CELL / 2, lat = (c - (SKILL.width - 1) / 2) * CELL;
      swords.push({ x: ox + f.x * fwd - f.y * lat, y: oy + f.y * fwd + f.x * lat,
        t: -r * ROW_DELAY, lean: (Math.random() - .5) * .22, burst: false });
    }
  }
}
// 때리고 있는 적 쪽을 우선하되, 가장 많은 적을 맞히는 방향으로 발사
function bestDir(target){
  const td = snapDir(Math.atan2(target.y - player.y, target.x - player.x));
  let best = td, bs = -1;
  for (const f of DIRS) {
    let n = 0;
    for (const m of targets) if (!m.dead && skillRow(m, player.x, player.y, f) >= 0) n++;
    const sc = n + (f.x === td.x && f.y === td.y ? .5 : 0);
    if (sc > bs) { bs = sc; best = f; }
  }
  return best;
}
function tryProcSkills(target){
  if (hasSkill(SKILL) && skillCd <= 0 && Math.random() < SKILL.procChance) {
    castSkill(bestDir(target)); callout(SKILL.name, '#ff8a6a');
  }
  if (hasSkill(STORM_BLADE) && Math.random() < STORM_BLADE.procChance) startStorm();
}

/* Storm Blade — 플레이어를 따라다니며 회전하는 칼날 꽃 */
const storm = { left: 0, age: 0, spin: 0, tick: 0 };
function startStorm(){
  if (storm.left <= 0) { storm.age = 0; storm.spin = Math.random() * 6.28; storm.tick = 1 / STORM_BLADE.tickRate; callout(STORM_BLADE.name, '#7fe9ff'); }
  storm.left = STORM_BLADE.duration;      // 이미 켜져 있으면 지속시간만 새로 채움
  play('levelup', .22);
}
function stormHit(){
  const R = STORM_BLADE.radius * Math.min(1, storm.age / .35);   // 펼쳐지는 동안은 범위도 함께 커짐
  const per = atkPower() * STORM_BLADE.coefficient / STORM_BLADE.tickRate;
  let hit = false;
  for (const m of targets) {
    if (m.dead) continue;
    const lim = R + m.r;
    if (Math.abs(m.x - player.x) > lim || Math.abs(m.y - player.y) > lim) continue;
    if (Math.hypot(m.x - player.x, m.y - player.y) > lim) continue;
    hit = true;
    bursts.push({ x: m.x, y: m.y, life: .24, max: .24, size: .7 });
    damageMonster(m, Math.max(1, Math.round(per * (0.9 + Math.random() * 0.2))));
  }
  if (hit) { play('hit', .3); shake = Math.max(shake, 3); }
}
function updateStorm(dt){
  if (storm.left <= 0) return;
  storm.left -= dt; storm.age += dt; storm.spin += dt * STORM_BLADE.spinSpeed;
  storm.tick -= dt;
  const step = 1 / STORM_BLADE.tickRate;
  while (storm.tick <= 1e-6) { storm.tick += step; stormHit(); }
  if (storm.left < 0) storm.left = 0;
}

function updateSkill(dt){
  if (skillCd > 0) skillCd = Math.max(0, skillCd - dt);
  for (let i = 0; i < pendingRows.length; i++) {
    const p = pendingRows[i];
    p.t += dt;
    if (p.t < 0.05) continue;       // 검이 올라오는 순간에 데미지
    pendingRows.splice(i--, 1);
    let hit = false;
    for (const m of targets) {
      if (m.dead || skillRow(m, p.ox, p.oy, p.f) !== p.row) continue;
      hit = true;
      damageMonster(m, Math.max(1, Math.round(p.power * SKILL.coefficient * (0.9 + Math.random()*0.2))));
    }
    shake = Math.max(shake, hit ? 9 : 5);
    play('slash', .5); if (hit) play('hit', .6);
  }
  for (let i = swords.length - 1; i >= 0; i--) {
    const s = swords[i];
    s.t += dt;
    if (s.t >= 0 && !s.burst) {
      s.burst = true;
      for (let k = 0; k < 9; k++) {
        const a = -Math.PI/2 + (Math.random() - .5) * 2.2, sp = 90 + Math.random()*170;
        sparks.push({ x: s.x + (Math.random()-.5)*24, y: s.y, vx: Math.cos(a)*sp, vy: Math.sin(a)*sp,
          life:.45, max:.45, len: 3 + Math.random()*5, c: Math.random() < .6 ? '#ff2a1a' : '#ff8a5a' });
      }
    }
    if (s.t > SWORD_LIFE) swords.splice(i, 1);
  }
  updateStorm(dt);
}
const SWORD_LIFE = 0.75;

/* ---------- 루프 ---------- */
function frame(now){
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  autoTarget = null;
  const m = Math.hypot(input.dx, input.dy);
  const kx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0),
        ky = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
  const speed = moveSpeed();
  const km = Math.hypot(kx, ky);

  if (km > 0) {
    if (auto) { auto = false; flag = null; paintAuto(); }
    player.x += kx / km * speed * dt;
    player.y += ky / km * speed * dt;
    player.dir = Math.atan2(ky, kx);
  } else if (m > 6) {
    if (auto) { auto = false; flag = null; paintAuto(); }
    const sp = Math.min(1, m / MAXPULL);
    const nx = input.dx / m, ny = input.dy / m;
    player.x += nx * speed * sp * dt;
    player.y += ny * speed * sp * dt;
    player.dir = Math.atan2(ny, nx);
  } else if (auto && flag && !sheet.classList.contains('open')) {
    // 반경 제한 없음 — 깃발 꽂은 지점에서 가장 가까운 적을 우선 공격
    let fb = 1e9;
    for (const mo of monsters) {
      if (mo.dead) continue;
      const fd = Math.hypot(mo.x - flag.x, mo.y - flag.y);
      if (fd < fb) { fb = fd; autoTarget = mo; }
    }
    if (autoTarget) {
      const d = Math.hypot(autoTarget.x - player.x, autoTarget.y - player.y);
      if (d > PLAYER_R + autoTarget.r + 2) {
        const nx = (autoTarget.x - player.x) / d, ny = (autoTarget.y - player.y) / d;
        player.x += nx * speed * dt;
        player.y += ny * speed * dt;
        player.dir = Math.atan2(ny, nx);
      }
    } else {
      const fd = Math.hypot(flag.x - player.x, flag.y - player.y);
      if (fd > 4) {
        const step = Math.min(fd, speed * dt);
        player.x += (flag.x - player.x) / fd * step;
        player.y += (flag.y - player.y) / fd * step;
        player.dir = Math.atan2(flag.y - player.y, flag.x - player.x);
      }
    }
  }

  player.x = Math.max(20, Math.min(WORLD.w - 20, player.x));
  player.y = Math.max(20, Math.min(WORLD.h - 20, player.y));
  {
    const rel = player.x - GRID_X, per = BLOCK + GAP, zi = Math.floor(rel / per);
    const zt = shopDist() < SHOP_LEAVE ? '드워프 상점' : rel < 0 ? '시작 지점' : zi >= ZONES ? '미개척 지역' : (rel - zi * per > BLOCK ? '구역 사이' : (zi + 1) + ' · ' + THEME[zi].n);
    zoneTxt = zt;
  }
  if (player.swing > 0) player.swing = Math.max(0, player.swing - dt);

  const tcx = Math.max(0, Math.min(WORLD.w - vw, player.x - vw/2));
  const tcy = Math.max(0, Math.min(WORLD.h - vh, player.y - vh/2));
  if (!camInit) { camX = tcx; camY = tcy; camInit = true; }
  camX += (tcx - camX) * Math.min(1, dt*8);
  camY += (tcy - camY) * Math.min(1, dt*8);

  for (const mo of monsters) {
    if (mo.dead && now >= mo.respawn) { mo.dead = false; mo.hp = mo.maxHp; }
  }

  atkTimer -= dt * 1000;
  if (atkTimer <= 0) {
    // 초과분을 이월해서 설정한 초당 공격 횟수가 정확히 나오게 함
    if (attackNearest(autoTarget)) atkTimer = Math.max(atkTimer, -50) + 1000 / atkSpeed();
    else atkTimer = 0;
  }
  updateSkill(dt);
  updateShopProximity();

  ctx.clearRect(0, 0, vw, vh);
  ctx.save();
  if (shake > .3) { ctx.translate((Math.random()-.5)*shake, (Math.random()-.5)*shake); shake *= Math.pow(.002, dt); } else shake = 0;
  drawGround(camX, camY);
  drawShopFloor(camX, camY);
  drawSkillFloor(camX, camY);
  drawStormFloor(camX, camY);
  drawGroundItems(camX, camY);
  if (autoTarget && !autoTarget.dead) drawTargetMark(autoTarget, camX, camY);

  const vis = [];
  for (const mo of monsters) {
    if (mo.dead) continue;
    const sx = mo.x - camX, sy = mo.y - camY;
    if (sx < -100 || sx > vw + 100 || sy < -100 || sy > vh + 100) continue;
    vis.push({ y: mo.y, d: () => drawMonster(mo, camX, camY) });
  }
  if (auto && flag) vis.push({ y: flag.y, d: () => drawFlag(camX, camY) });
  vis.push({ y: player.y, d: () => drawPlayer(camX, camY) });
  vis.push({ y: SHOP.y + 20, d: () => drawShop(camX, camY) });
  for (const d of dummies) vis.push({ y: d.y, d: () => drawSandbag(d, camX, camY) });
  if (storm.left > 0) vis.push({ y: player.y - .5, d: () => drawStorm(camX, camY) });
  for (const sw of swords) if (sw.t >= 0) vis.push({ y: sw.y, d: () => drawSkillSword(sw, camX, camY) });
  vis.sort((a, b) => a.y - b.y).forEach(o => o.d());

  drawEffects(camX, camY, dt);
  drawFloaters(camX, camY, dt);
  ctx.restore();
  drawJoystick();
  vignette();

  requestAnimationFrame(frame);
}


/* ---------- 스탯 탭 (스탯 버튼을 눌러 상세 확인) ---------- */
const statBtn = document.getElementById('statBtn'), statPanel = document.getElementById('statPanel'),
      statBody = document.getElementById('statBody');
let statTimer = 0;
const fd = (n) => n >= 1e4 ? fmt(n) : (Math.round(n * 100) / 100).toLocaleString();
const pct = (p) => (Math.round(p * 1000) / 10) + '%';
const srow = (k, v, small) => '<div class="srow"><span>' + k + '</span><b>' + v + (small ? '<small>' + small + '</small>' : '') + '</b></div>';

function renderStats(){
  pickEquip(false);
  const max = isMax(), lv = state.lvl - 1;
  const wa = equip ? weaponAtk(equip.id, equip.plus) : 0, kb = killBonus();
  const spdLv = PLAYER_STATS.atkSpeedPerLevel * lv, spdW = equip ? WEAPONS[equip.id].atkSpeed : 0;
  const movLv = PLAYER_STATS.moveSpeedPerLevel * lv, movW = equip ? WEAPONS[equip.id].moveSpeed : 0;
  let h = '<h3>기본 정보</h3>';
  h += srow('레벨', 'Lv ' + state.lvl + ' / ' + MAX_LEVEL);
  h += srow('경험치', max ? 'MAX' : fmt(state.exp) + ' / ' + fmt(expNeed(state.lvl)),
            max ? '' : '다음 레벨까지 ' + pct(state.exp / expNeed(state.lvl)));
  h += srow('골드', fmt(state.gold) + ' G');
  h += srow('현재 위치', zoneTxt || '-');

  h += '<h3>전투 능력치</h3>';
  h += srow('공격력', fmt(atkPower()),
    '기본 ' + fd(PLAYER_STATS.atkBase) + ' + 장비 ' + fd(wa) + ' + 처치 보너스 ' + fd(kb));
  h += srow('공격속도', atkSpeed().toFixed(2) + ' / 초',
    '기본 ' + PLAYER_STATS.atkSpeedBase.toFixed(2) + ' + 레벨 ' + spdLv.toFixed(2) + ' + 무기 ' + spdW.toFixed(2) +
    ' (상한 ' + PLAYER_STATS.atkSpeedMax + ')');
  h += srow('이동속도', Math.round(moveSpeed()),
    '기본 ' + PLAYER_STATS.moveSpeedBase + ' + 레벨 ' + movLv.toFixed(1) + ' + 무기 ' + movW + ' (상한 ' + PLAYER_STATS.moveSpeedMax + ')');
  h += srow('장착 무기', equip ? itemName(equip.id, equip.plus) : '없음',
    equip ? weaponDesc(equip.id, equip.plus) : '인벤토리에 무기를 넣으면 가장 강한 무기가 자동 장착돼요');

  h += '<h3>스킬 (공격 중 확률 발동)</h3>';
  h += srow(SKILL.name, hasSkill(SKILL) ? '발동 ' + pct(SKILL.procChance) : 'Lv ' + SKILL.learnLevel + ' 습득',
    '피해 공격력 × ' + SKILL.coefficient + ' · 재발동 ' + SKILL.cooldown + '초');
  h += srow(STORM_BLADE.name, hasSkill(STORM_BLADE) ? '발동 ' + pct(STORM_BLADE.procChance) : 'Lv ' + STORM_BLADE.learnLevel + ' 습득',
    '초당 공격력 × ' + STORM_BLADE.coefficient + ' · ' + STORM_BLADE.duration + '초 지속 · 반경 ' + STORM_BLADE.radius + 'px');

  h += '<h3>구역 처치 보너스</h3>';
  if (!KILL_ATK.enabled) h += '<div class="note">꺼져 있어요 (KILL_ATK.enabled)</div>';
  else {
    h += '<div class="zt"><div class="h">구역</div><div class="h r">처치</div><div class="h r">처치당</div><div class="h r">누적</div>';
    ZONE_HP.forEach((_, i) => {
      const k = state.kills[i], kk = state.kingKills[i], per = KILL_ATK.perKill[i] || 0;
      h += '<div>' + (i + 1) + '구역 ' + THEME[i].n + '</div><div class="r">' + fmt(k + kk) + '</div>' +
           '<div class="r">+' + fd(per) + '</div><div class="r">+' + fd(per * (k + kk * KILL_ATK.kingMultiplier)) + '</div>';
    });
    h += '</div>';
    h += srow('총 처치 보너스', '+' + fd(kb), KILL_ATK.maxBonus > 0 ? '상한 ' + fd(KILL_ATK.maxBonus) : '');
    if (KILL_ATK.onlyAtMaxLevel && !max) h += '<div class="note">최고 레벨(' + MAX_LEVEL + ') 달성 후의 처치부터 보너스로 인정돼요.</div>';
  }
  const top = statBody.scrollTop;
  statBody.innerHTML = h;
  statBody.scrollTop = top;
}
function openStats(){
  closeSound(); closeMenu();
  statPanel.classList.add('show'); renderStats();
  clearInterval(statTimer); statTimer = setInterval(renderStats, 300);
}
function closeStats(){ statPanel.classList.remove('show'); clearInterval(statTimer); }
function closePanels(){ closeStats(); closeSound(); }
statBtn.addEventListener('click', e => { e.stopPropagation(); unlock(); openStats(); });
document.getElementById('statClose').addEventListener('click', closeStats);
statPanel.addEventListener('click', e => { if (e.target === statPanel) closeStats(); });

/* ---------- 강화 결과 연출 ---------- */
new MutationObserver(() => {
  const c = msgEl.className;
  if (c !== 'ok' && c !== 'fail') return;
  const d = document.createElement('div'); d.className = 'fx ' + c; document.body.appendChild(d);
  setTimeout(() => d.remove(), 650);
  if (c === 'ok') shake = 10;
}).observe(msgEl, { attributes: true, attributeFilter: ['class'] });

/* ---------- 시작 ---------- */
// 모든 스크립트(audio.js · render.js)가 로드된 뒤에 시작해야 하므로 DOMContentLoaded 를 사용
document.addEventListener('DOMContentLoaded', () => {
  hud();
  requestAnimationFrame(frame);
});
