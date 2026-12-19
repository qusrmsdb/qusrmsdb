/* ==============================================================
   inventory.js — 인벤토리 · 장착 · 바닥 아이템
   아이템 정의 헬퍼, 인벤토리 칸, 자동 장착, 떨어뜨리기/줍기.
   칸 구성: inv[0 ~ EQUIP_SIZE-1] = 장비칸(하단 UI 3x2, 여기 있는 무기만 자동 장착 후보) / 그 뒤 BAG_SIZE 칸 = 가방(6x3, '가방' 버튼·B 키).
   칸끼리 드래그하면 옮기기·합치기·맞바꾸기, 게임 화면에 놓으면 바닥에 떨어짐.
   ============================================================== */
"use strict";

/* ---------- 인벤토리 · 바닥 아이템 (장비는 인벤토리에 넣으면 자동 장착) ---------- */
const isWeapon = (id) => Object.prototype.hasOwnProperty.call(WEAPONS, id);
const isItem = (id) => isWeapon(id) || Object.prototype.hasOwnProperty.call(MISC_ITEMS, id);
const itemDef = (id) => isWeapon(id) ? WEAPONS[id] : MISC_ITEMS[id];
const itemName = (id, plus) => itemDef(id).name + (plus ? ' +' + plus : '');
/* 아이템 분류: 무기 = 장비, 재료 아이템(끈적한 점액·멧돼지 가죽·늑대 발톱·부러진 수리검) = 재료, 그 외 = 기타. 이름 옆에 붙여 보여 줌(아이템 메뉴·칸 툴팁·상점 목록) */
/* 장비 등급(config-items.js WEAPON_GRADE): grade 를 안 적은 장비 = 일반장비, 'rare' = 레어장비(보라색) */
const weaponGrade = (id) => (isWeapon(id) && WEAPONS[id].grade) || 'normal';
const isRare = (id) => weaponGrade(id) === 'rare';
const itemCat = (id) => isWeapon(id) ? WEAPON_GRADE[weaponGrade(id)].label : MISC_ITEMS[id].gear ? '장비' : MISC_ITEMS[id].mat ? '재료' : '기타';
const catTag = (id) => ' <span class="cat ' + (isWeapon(id) ? 'eq' + (isRare(id) ? ' rare' : '') : MISC_ITEMS[id].mat ? 'mat' : 'etc') + '">' + itemCat(id) + '</span>';
const itemNameHTML = (id, plus) => isRare(id) ? '<span class="rarename">' + itemName(id, plus) + '</span>' : itemName(id, plus);   // 레어장비는 이름도 보라색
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
const invOverflow = [];   // 칸 수가 줄어서(7 → 6) 인벤토리에 못 들어간 옛 저장 아이템 — 아래에서 바닥에 내려놓음
let invMigrated = false;   // 저장된 칸 수가 지금보다 많았음(옛 7칸 저장) — 합치거나 옮긴 결과를 아래에서 새로 저장
try {
  const saved = JSON.parse(localStorage.getItem(K.inv) || '[]');
  if (Array.isArray(saved)) {
    invMigrated = saved.length > INV_SIZE;
    const rest = [];       // 칸 번호가 INV_SIZE 를 넘었거나 예전 저장 방식이라 자리를 새로 찾아야 하는 것들
    saved.forEach((s, i) => {
      if (typeof s === 'string') { if (isItem(s)) rest.push({ id: s, plus: 0, n: 1 }); }   // 예전 저장 방식
      else if (s && isItem(s.id) && s.n > 0) {
        const e = { id: s.id, plus: plusOf(s.plus), n: Math.min(STACK_MAX, Math.floor(s.n)) };
        if (i < INV_SIZE && !inv[i]) inv[i] = e; else rest.push(e);
      }
    });
    // 남은 칸 밖 아이템: 같은 아이템 스택에 합치고 → 빈칸에 넣고 → 그래도 남으면 invOverflow (조용히 버리지 않음)
    rest.forEach(e => { const left = addTo(inv, e.id, e.plus, e.n); if (left > 0) invOverflow.push({ id: e.id, plus: e.plus, n: left }); });
  }
} catch(e){}
// 예전 버전의 '장착칸' 무기는 인벤토리로 옮겨 줍니다 (한 번만)
try {
  const q = JSON.parse(localStorage.getItem(K.equip) || 'null');
  if (q && isWeapon(q.id)) addTo(inv, q.id, plusOf(q.plus), 1);
  localStorage.removeItem(K.equip);
} catch(e){}
const saveInv = () => put(K.inv, JSON.stringify(inv));

// 자동 장착: 장비칸에서 (필요 레벨을 만족하는) 공격력이 가장 높은 무기 1개
let equip = null;   // { id, plus, idx }
function pickEquip(announce){
  let bi = -1, bv = -1;
  inv.forEach((s, i) => {
    if (i >= EQUIP_SIZE) return;     // 가방에 든 무기는 장착되지 않음 — 장비칸에 있는 것만 후보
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
const invEl = document.getElementById('inv'), bagGrid = document.getElementById('bagGrid'), bagPanel = document.getElementById('bagPanel'),
      bagBtn = document.getElementById('bagBtn'), menuEl = document.getElementById('itemMenu'),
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
/* ---------- 장비 그림(WEAPONS[].art): 재료 그림(MAT_ART)과 같은 벡터 형식 — 인벤토리 SVG · 바닥 캔버스 공용 (32x32 기준) ----------
   shuriken = 비연의 수리검: '부러진 수리검'(MAT_ART.shuriken)과 같은 곡도 모양·색이지만 부러지지 않은 온전한 모습 — 칼날이 끝까지 이어지고, 금·이 빠진 자국·녹이 없음 */
const WEAPON_ART = {
  shuriken: [
    { d: 'M6.6 19.7L7.5 17.7L8.8 15.9L10.3 14.3L12 12.8L13.6 11.6L15.7 10.9L18 10.2L20 9.4L22 8.6L24.2 8L26.4 7.4L28 7.1L29.6 6.8L28.5 7.7L26.8 9L24.7 10.7L22.6 12.3L20.6 13.8L18.2 14.9L16.3 15.5L14.9 16.8L13.3 18.2L11.3 19.8L9.4 21.1L8.6 21.6Z', fill: '#a3b0c4', stroke: '#1c2432', sw: 1.3 },
    { d: 'M28.5 7.7L26.8 9L24.7 10.7L22.6 12.3L20.6 13.8L18.2 14.9L16.3 15.5L14.9 16.8L13.3 18.2L11.3 19.8L9.4 21.1', fill: 'none', stroke: '#c9a0ff', sw: 0.9, so: 0.85 },
    { d: 'M7.4 18.2L8.8 15.9L12 12.8L15.7 11.6L20 10.3L24.2 8.9L28 7.5', fill: 'none', stroke: '#f2f6fc', sw: 1, so: 0.85 },
    { d: 'M2.4 24.2L6 20.9L7 22L3.3 25.2Z', fill: '#4a3f5c', stroke: '#120e18', sw: 1.1 },
    { d: 'M0.4 25a2.1 2.1 0 1 0 4.2 0a2.1 2.1 0 1 0 -4.2 0Z', fill: '#cfa955', stroke: '#2b1f0c', sw: 1 },
    { d: 'M3.4 18.9L6.5 18.2L8.3 19.4L9.5 21.6L8.5 24.6L7.1 20.9Z', fill: '#c29a4a', stroke: '#2b1f0c', sw: 1.1 },
    { d: 'M5.8 20.7a1.2 1.2 0 1 0 2.5 0a1.2 1.2 0 1 0 -2.5 0Z', fill: '#6fe3f2', stroke: '#173a40', sw: 0.5 },
  ],
};
const layersSVG = (layers, size) => '<svg viewBox="0 0 32 32" width="' + (size || 30) + '" height="' + (size || 30) + '" class="mat">' +
  layers.map(l => '<path d="' + l.d + '" fill="' + l.fill + '"' + (l.fo != null ? ' fill-opacity="' + l.fo + '"' : '') +
    (l.stroke ? ' stroke="' + l.stroke + '" stroke-width="' + (l.sw || 1) + '" stroke-linejoin="round" stroke-linecap="round"' + (l.so != null ? ' stroke-opacity="' + l.so + '"' : '') : '') +
    (l.dash ? ' stroke-dasharray="' + l.dash + '"' : '') + '/>').join('') + '</svg>';
const weaponSVG = (id) => WEAPON_ART[WEAPONS[id].art] ? layersSVG(WEAPON_ART[WEAPONS[id].art]) : swordSVG(WEAPONS[id].color);
/* ---------- 재료 아이템 그림 (벡터 경로 하나로 인벤토리 SVG 와 바닥 캔버스 둘 다 그림 — 32x32 기준) ---------- */
const matCircle = (cx, cy, r) => 'M' + (cx - r) + ' ' + cy + 'a' + r + ' ' + r + ' 0 1 0 ' + (2 * r) + ' 0a' + r + ' ' + r + ' 0 1 0 ' + (-2 * r) + ' 0Z';
const MAT_ART = {
  boots: [   // 가죽신발
    { d: 'M10 4H19V17L27 21C29 22 29 25 29 26H8V17Z', fill: '#b07a45', stroke: '#3a2410', sw: 1.4 },
    { d: 'M8 26H29V29H8Z', fill: '#5a3a1e', stroke: '#2a1a0a', sw: 1 },
    { d: 'M10 8H19', fill: 'none', stroke: '#f0d2a0', sw: 1.2, dash: '2 2' },
  ],
  slime: [   // 끈적한 점액: 물방울 모양 덩어리
    { d: 'M16 3C19 9 26 14 26 21A10 10 0 0 1 6 21C6 14 13 9 16 3Z', fill: '#5fe0b0', stroke: '#14302b', sw: 1.4 },
    { d: 'M10 20C10 16 12 14 14 12C12 15 12 18 13 21C12 23 10 22 10 20Z', fill: '#ffffff', fo: .5 },
    { d: matCircle(20, 23, 1.7), fill: '#14302b', fo: .35 }, { d: matCircle(22.5, 18.5, 1.1), fill: '#ffffff', fo: .55 },
  ],
  hide: [    // 멧돼지 가죽: 박음질된 가죽 조각 + 거친 털
    { d: 'M5 9L11 6L16 8L22 5L27 10L25 16L28 22L21 27L15 25L8 27L5 20L7 14Z', fill: '#a8723f', stroke: '#3a2412', sw: 1.4 },
    { d: 'M8.5 11L12 9L16 11L21 8.5L24 12L22.5 16L24.5 21L20 24L15 22.5L9.5 24L8 19.5L9.5 15Z', fill: 'none', stroke: '#f0cf96', sw: 1, dash: '2 1.6' },
    { d: 'M12 14L14 17M17 13L19 16M13 19L15 22M19 19L21 21', fill: 'none', stroke: '#4a2c14', sw: 1.3, so: .65 },
  ],
  claw: [    // 늑대 발톱: 휜 송곳니 모양 발톱
    { d: 'M8 4C22 5 28 15 24 28C21 17 15 13 8 13C7 10 7 7 8 4Z', fill: '#eaf3ff', stroke: '#2a3442', sw: 1.4 },
    { d: 'M11 6.5C19 8 23 13 23 20', fill: 'none', stroke: '#ffffff', sw: 1.3, so: .85 },
    { d: 'M7 3h6v10H7Z', fill: '#6b7482', stroke: '#2a3442', sw: 1.2 },
  ],
  shuriken: [ // 부러진 수리검: 비연 발톱에 달린 곡도(곡도 수리검)가 부러진 모습 — 칼날이 중간에서 꺾여 칼끝 조각이 떨어져 있고, 녹·금·이 빠진 자국이 있음
    { d: 'M18 10.2L18.7 9.9L19.3 9.6L20 9.4L20.6 9.1L21.3 8.9L22 8.6L22.7 8.4L23.5 8.2L24.2 8L24.9 7.8L25.7 7.6L26.4 7.4L27.2 7.2L28 7.1L28.8 6.9L29.6 6.8L29.6 6.8L29 7.2L28.5 7.7L27.9 8.2L27.4 8.6L26.8 9L26.3 9.5L25.8 9.9L25.2 10.3L24.7 10.7L24.2 11.1L23.7 11.5L23.2 11.9L22.6 12.3L22.1 12.7L21.6 13.1L21.1 13.4L20.6 13.8L20.1 14.1L20 14.2L18.2 13.2L19.2 11.4L17.3 11.5L17.8 9.9Z', fill: '#8c9bb0', stroke: '#1c2432', sw: 1.2 },
    { d: 'M9.2 16.2L9.4 15.9L9.7 15.6L10 15.2L10.3 14.9L10.6 14.6L11 14.3L11.4 14L11.8 13.7L12.2 13.4L12.6 13.1L13.1 12.8L13.6 12.5L14.1 12.2L14.6 11.9L15.1 11.6L15.7 11.3L16.2 11', fill: 'none', stroke: '#e8eef8', sw: 0.9, so: 0.8 },
    { d: 'M6.6 19.7L6.7 19.4L6.8 19.1L6.9 18.8L7.1 18.4L7.3 18.1L7.5 17.7L7.7 17.4L7.9 17L8.2 16.6L8.5 16.3L8.8 15.9L9.2 15.5L9.5 15.1L9.9 14.7L10.3 14.3L10.7 14L11.1 13.6L11.6 13.2L12 12.8L12.5 12.4L13 12L13.6 11.6L13.4 13.2L15.1 12.8L14.5 14.8L16.3 15.5L15.8 16L15.4 16.4L14.9 16.8L14.5 17.1L14.1 17.5L13.7 17.8L13.3 18.2L12.9 18.5L12.5 18.9L12.1 19.2L11.7 19.5L11.3 19.8L11 20.1L10.6 20.3L10.2 20.6L9.8 20.9L9.4 21.1L9 21.3L8.6 21.6Z', fill: '#a3b0c4', stroke: '#1c2432', sw: 1.3 },
    { d: 'M7.1 18.4L7.3 18.1L7.5 17.7L7.7 17.4L7.9 17L8.2 16.6L8.5 16.3L8.8 15.9L9.2 15.5L9.5 15.1L9.9 14.7L10.3 14.3L10.7 14L11.1 13.6L11.6 13.2L12 12.8L12.5 12.4L13 12', fill: 'none', stroke: '#f2f6fc', sw: 1, so: 0.85 },
    { d: 'M14.8 18.7L12.9 18.8L13.3 18.2Z', fill: '#8c9bb0', stroke: '#1c2432', sw: 0.9 },
    { d: 'M12.4 20.6L10.5 20.7L11 20.1Z', fill: '#8c9bb0', stroke: '#1c2432', sw: 0.9 },
    { d: 'M2.4 24.2L6 20.9L7 22L3.3 25.2Z', fill: '#4a3f5c', stroke: '#120e18', sw: 1.1 },
    { d: 'M0.4 25a2.1 2.1 0 1 0 4.2 0a2.1 2.1 0 1 0 -4.2 0Z', fill: '#cfa955', stroke: '#2b1f0c', sw: 1 },
    { d: 'M3.4 18.9L6.5 18.2L8.3 19.4L9.5 21.6L8.5 24.6L7.1 20.9Z', fill: '#c29a4a', stroke: '#2b1f0c', sw: 1.1 },
    { d: 'M5.8 20.7a1.2 1.2 0 1 0 2.5 0a1.2 1.2 0 1 0 -2.5 0Z', fill: '#6fe3f2', stroke: '#173a40', sw: 0.5 },
    { d: 'M11.2 17.4a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0Z', fill: '#9b5a2a', fo: 0.75 },
    { d: 'M14 16.2a0.8 0.8 0 1 0 1.6 0a0.8 0.8 0 1 0 -1.6 0Z', fill: '#9b5a2a', fo: 0.7 },
    { d: 'M8.9 19.1a0.8 0.8 0 1 0 1.6 0a0.8 0.8 0 1 0 -1.6 0Z', fill: '#9b5a2a', fo: 0.65 },
    { d: 'M18.3 9a0.7 0.7 0 1 0 1.4 0a0.7 0.7 0 1 0 -1.4 0Z', fill: '#9b5a2a', fo: 0.7 },
    { d: 'M10.5 17.2L11.8 17.3L11.8 18.1L13.4 17.7', fill: 'none', stroke: '#1c2432', sw: 0.7, so: 0.75 },
    { d: 'M6.2 19.8L7.3 20.8L8 21.6', fill: 'none', stroke: '#173a40', sw: 0.5 },
    { d: 'M11 13.7L12.6 13.7L12 14.4Z', fill: '#1a1f27', fo: 0.9 },
  ],
};
const matIconSVG = (id, size) => layersSVG(MAT_ART[MISC_ITEMS[id].art], size);
// 장비가 아닌 아이템 아이콘: 재료는 그림, 그 외는 금화 글자
const miscIconHTML = (id, coinStyle) => MISC_ITEMS[id].art && MAT_ART[MISC_ITEMS[id].art] ? matIconSVG(id) : '<div class="coin"' + (coinStyle ? ' style="' + coinStyle + '"' : '') + '>' + MISC_ITEMS[id].label + '</div>';
const iconHTML = (id) => isWeapon(id) ? weaponSVG(id) : miscIconHTML(id, 'width:30px');

const bootsIdx = () => inv.findIndex((s, i) => i < EQUIP_SIZE && s && s.id === 'boots_leather');   // 장착 중인 신발 칸 (-1 = 없음)
function renderInv(){
  slotEls.forEach((d, i) => {
    const s = inv[i], on = !!(equip && equip.idx === i) || bootsIdx() === i;
    d.className = 'slot' + (i >= EQUIP_SIZE ? ' bag' : '') + (s ? ' has' : '') + (s && isRare(s.id) ? ' rare' : '') + (on ? ' equipped' : '') + (i === menuIdx ? ' sel' : '');
    d.innerHTML = !s ? '' :
      (isWeapon(s.id) ? weaponSVG(s.id) : miscIconHTML(s.id)) +
      (s.plus ? '<span class="p">+' + s.plus + '</span>' : '') +
      (s.n > 1 ? '<span class="n">' + s.n + '</span>' : '') +
      (on ? '<span class="eq">장착</span>' : '');
    d.removeAttribute('title');   // 기본 말풍선 대신 아래 상세 카드(itTip)를 씀
    d.setAttribute('aria-label', s ? itemName(s.id, s.plus) : (i >= EQUIP_SIZE ? '가방 빈칸' : '장비칸 빈칸'));
  });
  if (itHover >= 0) showItemTip();   // 카드가 떠 있는 동안 아이템·장착 상태가 바뀌면 같이 갱신 (없어졌으면 닫음)
}

/* ---------- 마우스를 올리면 뜨는 상세 카드 (장비 · 재료 · 기타) — 스킬 바 카드(skTip)와 같은 모양 ---------- */
const itTipEl = document.createElement('div');
itTipEl.id = 'itTip'; document.body.appendChild(itTipEl);
let itHover = -1;
const itRow = (k, v, cls) => '<div class="itr' + (cls ? ' ' + cls : '') + '"><span>' + k + '</span><b>' + v + '</b></div>';
function itemTipHTML(i){
  const s = inv[i]; if (!s) return '';
  const id = s.id, plus = s.plus || 0, total = sellPrice(id, plus) * s.n;
  let h = '<div class="skh"><i>' + iconHTML(id) + '</i><b>' + itemNameHTML(id, plus) + '</b>' + catTag(id) + '</div>';
  if (isWeapon(id)) {
    const w = WEAPONS[id], on = equip && equip.idx === i, locked = lvLocked(id);
    h += '<div class="itg">' +
      itRow('공격력', '+' + fmt(weaponAtk(id, plus)) + (plus ? ' <small>(기본 ' + fmt(w.atk) + ')</small>' : '')) +
      (w.atkSpeed ? itRow('공격 속도', '+' + w.atkSpeed) : '') + (w.moveSpeed ? itRow('이동 속도', '+' + w.moveSpeed) : '') +
      itRow('필요 레벨', 'Lv ' + w.reqLevel, locked ? 'bad' : '') +
      itRow('강화', '+' + plus + ' / +' + ENHANCE.maxLevel) + '</div>';
    if (plus < ENHANCE.maxLevel) h += '<div class="itn">다음 강화 +' + (plus + 1) + ' : 공격력 ' + fmt(weaponAtk(id, plus + 1)) + ' · 성공 ' + Math.round(enhChance(plus) * 100) + '% · ' + fmt(enhCost(id, plus)) + ' G</div>';
    h += '<div class="itst ' + (on ? 'on' : locked || i >= EQUIP_SIZE ? 'off' : '') + '">' +
      (on ? '자동 장착 중' : i >= EQUIP_SIZE ? '가방에 있어서 장착되지 않음 (장비칸으로 옮기면 자동 장착)' : locked ? 'Lv ' + w.reqLevel + ' 이상부터 장착됨' : '더 강한 무기가 장착 중') + '</div>';
  } else {
    const d = MISC_ITEMS[id];
    if (d.desc) h += '<p class="skd">' + d.desc + '</p>';
    if (d.gear) h += '<div class="itst ' + (bootsIdx() === i ? 'on">자동 장착 중' : 'off">' + (i >= EQUIP_SIZE ? '장비칸으로 옮기면 자동 장착' : '다른 신발이 장착 중')) + '</div>';
    if (s.n > 1) h += '<div class="itg">' + itRow('보유', s.n + '개') + '</div>';
  }
  h += '<div class="itg sell">' + itRow('판매가', fmt(sellPrice(id, plus)) + ' G' + (s.n > 1 ? ' <small>(×' + s.n + ' = ' + fmt(total) + ' G)</small>' : '')) + '</div>';
  return h;
}
function showItemTip(){
  if (itHover < 0 || !inv[itHover] || drag && drag.on || menuIdx !== null) { itTipEl.classList.remove('show'); if (!inv[itHover]) itHover = -1; return; }
  const h = itemTipHTML(itHover);
  if (itTipEl.__h !== h) { itTipEl.innerHTML = h; itTipEl.__h = h; }
  itTipEl.classList.add('show');
  const r = slotEls[itHover].getBoundingClientRect(), w = itTipEl.offsetWidth, th = itTipEl.offsetHeight, W = window.innerWidth;
  itTipEl.style.left = Math.max(8, Math.min(W - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
  itTipEl.style.top = (r.top - th - 8 < 4 ? r.bottom + 8 : r.top - th - 8) + 'px';   // 보통 칸 위쪽, 자리가 없으면 아래쪽
}
function hideItemTip(){ itHover = -1; itTipEl.classList.remove('show'); }
function closeMenu(){ if (menuIdx === null) return; menuIdx = null; menuEl.classList.remove('show'); renderInv(); }
function openMenu(i){
  const s = inv[i];
  menuIdx = i; hideItemTip();
  imTitle.innerHTML = itemNameHTML(s.id, s.plus) + catTag(s.id) + (s.n > 1 ? ' × ' + s.n : '');
  if (isWeapon(s.id)) {
    const on = equip && equip.idx === i;
    imDesc.textContent = weaponDesc(s.id, s.plus) + '\n' +
      (i >= EQUIP_SIZE ? '가방에 있어서 장착되지 않음 (장비칸으로 옮기면 자동 장착)' :
       on ? '자동 장착 중' : lvLocked(s.id) ? 'Lv ' + WEAPONS[s.id].reqLevel + ' 이상부터 장착됨' : '더 강한 무기가 장착 중');
  } else imDesc.textContent = (MISC_ITEMS[s.id].desc ? MISC_ITEMS[s.id].desc + '\n' : '') + '판매가 개당 ' + fmt(sellPrice(s.id, s.plus)) + ' G';
  const btns = [];
  btns.push([i >= EQUIP_SIZE ? '장비칸으로 옮기기' : '가방으로 옮기기', () => sendToGroup(i, i >= EQUIP_SIZE ? 'equip' : 'bag')]);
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
  d.dataset.i = i;
  (i < EQUIP_SIZE ? invEl : bagGrid).appendChild(d); slotEls.push(d);
  d.addEventListener('pointerdown', e => { hideItemTip(); dragStart(e, i); });
  d.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && inv[i]) { itHover = i; itTipEl.__h = null; showItemTip(); } });   // 마우스만 (터치는 탭하면 메뉴)
  d.addEventListener('pointerleave', () => { if (itHover === i) hideItemTip(); });
  d.addEventListener('click', e => {
    e.stopPropagation(); unlock();
    if (dragJustEnded) return;
    if (!inv[i] || menuIdx === i) { closeMenu(); return; }
    openMenu(i);
  });
}

/* ---------- 가방 열기/닫기 · 칸 옮기기 ---------- */
function setBag(on){
  bagPanel.classList.toggle('show', !!on); bagBtn.classList.toggle('on', !!on);
  if (!on) { closeMenu(); hideItemTip(); }
}
const toggleBag = () => { unlock(); setBag(!bagPanel.classList.contains('show')); };
const closeBag = () => setBag(false);
bagBtn.addEventListener('click', e => { e.stopPropagation(); bagBtn.blur(); toggleBag(); });
document.getElementById('bagClose').addEventListener('click', e => { e.stopPropagation(); closeBag(); });

// 칸 a 의 아이템을 칸 b 로: 빈칸이면 이동, 같은 아이템(강화 수치도 같음)이면 STACK_MAX 까지 합치기, 아니면 서로 맞바꾸기
function moveSlot(a, b){
  if (a === b || !inv[a]) return;
  const A = inv[a], B = inv[b];
  if (!B) { inv[b] = A; inv[a] = null; }
  else if (B.id === A.id && B.plus === A.plus) {
    const k = Math.min(A.n, STACK_MAX - B.n);
    if (k <= 0) { inv[a] = B; inv[b] = A; }          // 이미 가득 찬 스택끼리는 맞바꾸기
    else { B.n += k; A.n -= k; if (A.n <= 0) inv[a] = null; }
  } else { inv[a] = B; inv[b] = A; }
  refresh();
}
// 메뉴의 '장비칸/가방으로 옮기기': 반대쪽 그룹에서 같은 아이템 스택 → 빈칸 순으로 넣음
function sendToGroup(i, group){
  const s = inv[i];
  if (!s) return;
  const lo = group === 'equip' ? 0 : EQUIP_SIZE, hi = group === 'equip' ? EQUIP_SIZE : INV_SIZE;
  let n = s.n;
  for (let j = lo; j < hi && n > 0; j++) {
    const o = inv[j];
    if (o && o.id === s.id && o.plus === s.plus && o.n < STACK_MAX) { const k = Math.min(n, STACK_MAX - o.n); o.n += k; n -= k; }
  }
  for (let j = lo; j < hi && n > 0; j++) if (!inv[j]) { inv[j] = { id: s.id, plus: s.plus, n }; n = 0; }
  if (n === s.n) { say((group === 'equip' ? '장비칸' : '가방') + '이 가득 찼어요'); return; }
  if (n > 0) s.n = n; else inv[i] = null;
  refresh();
}
document.addEventListener('click', e => { if (!menuEl.contains(e.target)) closeMenu(); });

/* ---------- 드래그 앤 드롭으로 바닥에 떨어뜨리기 ----------
   인벤토리 칸을 끌어서 게임 화면(캔버스) 위에서 놓으면 그 자리 바닥에 떨어짐 (칸 전체).
   다른 칸(장비칸 ↔ 가방) 위에서 놓으면 그 칸으로 옮기기(같은 아이템이면 합치기, 다르면 맞바꾸기). 그 밖의 UI(버튼·상점 창 등)에서 놓거나 ESC 를 누르면 취소. 마우스·터치 공통(포인터 이벤트). */
const DRAG_START = 6;                    // 이 거리(px) 이상 움직여야 드래그로 인정 (그 전에는 그냥 클릭)
let drag = null;                         // { i, id, pid, x0, y0, on, ghost }
let dragJustEnded = false;               // 드래그 직후에 따라오는 click 으로 메뉴가 열리는 것 방지
const dragOverGame = (x, y) => document.elementFromPoint(x, y) === cv;
const dragSlotAt = (x, y) => { const el = document.elementFromPoint(x, y), d = el && el.closest && el.closest('.slot'); return d ? +d.dataset.i : -1; };   // 놓은 자리의 칸 번호 (없으면 -1)
function dragEnd(commit, x, y){
  const d = drag; drag = null;
  if (!d) return;
  document.body.classList.remove('dragging');
  if (d.ghost) d.ghost.remove();
  slotEls[d.i].classList.remove('drag');
  if (!d.on) return;
  dragJustEnded = true; setTimeout(() => { dragJustEnded = false; }, 0);
  slotEls.forEach(e => e.classList.remove('over'));
  if (commit && inv[d.i] && inv[d.i].id === d.id) {
    const to = dragSlotAt(x, y);
    if (to >= 0) moveSlot(d.i, to);                    // 다른 칸 위에 놓음 → 옮기기/합치기/맞바꾸기
    else if (dragOverGame(x, y)) dropItem(d.i, inv[d.i].n, x / zoom + camX, y / zoom + camY);   // 게임 화면 → 바닥에 떨어뜨림 (화면 좌표 → 월드 좌표, 확대 배율 반영)
  }
}
function dragStart(e, i){
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  if (!inv[i]) return;
  drag = { i, id: inv[i].id, pid: e.pointerId, x0: e.clientX, y0: e.clientY, on: false, ghost: null };
}
window.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.pid) return;
  if (!drag.on) {
    if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < DRAG_START) return;
    drag.on = true; unlock(); closeMenu();
    const g = document.createElement('div');
    g.id = 'dragGhost'; g.innerHTML = slotEls[drag.i].innerHTML;
    document.body.appendChild(g); drag.ghost = g;
    document.body.classList.add('dragging'); slotEls[drag.i].classList.add('drag');
  }
  drag.ghost.style.transform = 'translate(' + (e.clientX - 24) + 'px,' + (e.clientY - 24) + 'px)';
  const ov = dragSlotAt(e.clientX, e.clientY);
  slotEls.forEach((el, k) => el.classList.toggle('over', k === ov && k !== drag.i));   // 놓으면 그 칸으로 옮겨지는 칸 표시
  drag.ghost.classList.toggle('ok', ov < 0 && dragOverGame(e.clientX, e.clientY));   // 놓으면 바닥에 떨어지는 위치일 때 표시
  e.preventDefault();
});
window.addEventListener('pointerup', e => { if (drag && e.pointerId === drag.pid) dragEnd(true, e.clientX, e.clientY); });
window.addEventListener('pointercancel', e => { if (drag && e.pointerId === drag.pid) dragEnd(false); });
window.addEventListener('keydown', e => { if (e.code === 'Escape' && drag) dragEnd(false); });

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
// 기본은 지금 서 있는 그 자리에 떨어뜨림. (px, py) 를 주면 그 월드 좌표에 떨어뜨림 (드래그 앤 드롭)
function dropItem(i, n, px, py){
  const s = inv[i];
  if (!s) return;
  const R = playRect();   // 지금 있는 맵 안으로만 떨어뜨림
  const x = px === undefined ? player.x : Math.max(R.x + 20, Math.min(R.x + R.w - 20, px)),
        y = py === undefined ? player.y : Math.max(R.y + 20, Math.min(R.y + R.h - 20, py));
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
/* 재료 아이템 드랍 (config-items.js MATERIAL_DROP): 몬스터를 처치할 때 combat.js 가 부른다. 떨어뜨렸으면 true */
function rollMaterialDrop(m){
  const C = MATERIAL_DROP; if (!C || !C.enabled) return false;
  const d = m.bossId ? C.bosses[m.bossId] : (m.t && C.mobs[m.t.key]);
  if (!d || !isItem(d.id)) return false;
  const rate = d.rate * (m.king && !m.bossId ? (C.kingMul || 1) : 1);
  if (!(Math.random() < rate)) return false;
  spawnDrop(d.id, m.x, m.y);
  return true;   // 드랍 알림 글자·소리는 없음 (바닥에 떨어진 아이템 반짝임만)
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
// Z 키 줍기: 플레이어 주변(range px) 가장 가까운 바닥 아이템 1개 → 'picked' | 'full' | 'none'
const PICK_RANGE = 70;
function pickGroundNear(x, y, range, quiet){
  let bi = -1, bd = range * range;
  for (let i = 0; i < ground.length; i++) {
    const dx = ground[i].x - x, dy = ground[i].y - y, d2 = dx*dx + dy*dy;
    if (d2 <= bd) { bd = d2; bi = i; }
  }
  if (bi < 0) return 'none';
  const g = ground[bi], left = addTo(inv, g.id, g.plus, g.n), got = g.n - left;
  if (!got) { if (!quiet) say('인벤토리가 가득 찼어요'); return 'full'; }
  if (left) g.n = left; else ground.splice(bi, 1);
  say(itemName(g.id, g.plus) + (got > 1 ? ' × ' + got : '') + ' 획득', true);
  refresh();
  return 'picked';
}
pickEquip(false);
renderInv();

// 칸 수 축소로 못 들어간 옛 저장 아이템은 플레이어 발밑에 내려놓음 (Z 로 다시 주울 수 있음).
// 바닥 아이템은 저장되지 않는다 → 이 경우엔 일부러 지금 저장하지 않는다: 줍기 전에 새로고침해도 옛 저장에서 다시 나타나며,
// 인벤토리가 처음 바뀌는 순간(줍기·버리기 등)에 6칸 구조로 저장된다. 못 들어간 게 없으면 바로 6칸으로 정리해 저장.
if (invOverflow.length) {
  invOverflow.forEach((e, i) => pushGround({ id: e.id, plus: e.plus, n: e.n, x: player.x + (i - (invOverflow.length - 1) / 2) * 18, y: player.y + 14, mine: true }));
  toast('인벤토리에 다 못 들어간 ' + invOverflow.length + '종 아이템을 발밑에 두었어요 (Z로 줍기)');
} else if (invMigrated) saveInv();
