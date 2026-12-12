/* ==============================================================
   shop.js — 드워프 상점 (구매 · 판매 · 조합 · 강화)
   상점 창의 화면 구성(VIEWS), 동작(ACTIONS), 열기/닫기, 강화 결과 연출.
   ============================================================== */
"use strict";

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

/* ---------- 강화 결과 연출 ---------- */
new MutationObserver(() => {
  const c = msgEl.className;
  if (c !== 'ok' && c !== 'fail') return;
  const d = document.createElement('div'); d.className = 'fx ' + c; document.body.appendChild(d);
  setTimeout(() => d.remove(), 650);
  if (c === 'ok') shake = 10;
}).observe(msgEl, { attributes: true, attributeFilter: ['class'] });
