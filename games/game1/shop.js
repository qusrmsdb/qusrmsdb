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

// 조합 재료 목록: needs:[{id,count}] 또는 옛 방식 need/count 를 같은 모양으로
const recipeNeeds = (r) => r.needs || [{ id: r.need, count: r.count }];

const VIEWS = {
  buy: () => Object.keys(WEAPONS).filter(id => !WEAPONS[id].noShop).map(id => {
    const w = WEAPONS[id], owned = countOf(id), lock = state.lvl < w.reqLevel;
    return row(iconHTML(id), itemNameHTML(id, 0) + catTag(id) + (owned ? ' <small>(보유 ' + owned + ')</small>' : ''),
      weaponDesc(id, 0) + (w.reqLevel > 1 ? ' · 필요 Lv ' + w.reqLevel : '') +
        (lock ? '<br><b style="color:#ff7a6a">Lv ' + w.reqLevel + ' 이상부터 구매 가능 (현재 Lv ' + state.lvl + ')</b>' : ''),
      btn('buy', id, lock ? '🔒 Lv ' + w.reqLevel : fmt(w.price) + ' G', lock || state.gold < w.price, 'primary'));
  }).join(''),

  sell: () => inv.map((s, i) => s && row(iconHTML(s.id), itemNameHTML(s.id, s.plus) + catTag(s.id) + (s.n > 1 ? ' × ' + s.n : ''),
      '개당 ' + fmt(sellPrice(s.id, s.plus)) + ' G',
      btn('sell1', i, '1개 판매') + (s.n > 1 ? btn('sellAll', i, '전부', false, 'primary') : '')))
    .filter(Boolean).join('') || empty('팔 물건이 없어요.'),

  craft: () => RECIPES.map((r, k) => {
    const needs = recipeNeeds(r);
    const enough = needs.every(n => countOf(n.id) >= n.count);
    const lines = needs.map(n => {
      const have = countOf(n.id), ok = have >= n.count;
      return '<span style="color:' + (ok ? '#7fe8c4' : '#ff9a8a') + '">' + itemDef(n.id).name + ' ' + have + '/' + n.count + '</span>';
    }).join(needs.length > 2 ? '<br>' : ' · ');
    // 강화한 검이 재료로 쓰이는 경우 미리 경고 (강화 낮은 것부터 사용)
    const used = [];
    needs.filter(n => isWeapon(n.id)).forEach(n => {
      let left = n.count;
      inv.filter(s => s && s.id === n.id).sort((a, b) => a.plus - b.plus).forEach(s => {
        const c = Math.min(left, s.n); if (c > 0) used.push(itemName(s.id, s.plus) + ' ' + c + '개'); left -= c;
      });
    });
    const warn = used.some(u => u.includes('+')) && enough;
    return row(iconHTML(r.result), itemNameHTML(r.result, 0) + catTag(r.result),
      lines + (r.gold ? (needs.length > 2 ? '<br>' : ' · ') + '수수료 ' + fmt(r.gold) + ' G' : '') +
      '<br><small>' + (isWeapon(r.result) ? weaponDesc(r.result, 0) + ' · 필요 Lv ' + itemDef(r.result).reqLevel : itemDef(r.result).desc) + '</small>' +
      (warn ? '<br><b style="color:#ffb35a">강화한 검이 재료로 쓰임: ' + used.join(', ') + '</b>' : ''),
      btn('craft', k, '조합', !enough || state.gold < r.gold, 'primary'));
  }).join(''),

  enhance: () => {
    const targets = [];
    inv.forEach((s, i) => { if (s && isWeapon(s.id)) targets.push([i, s]); });
    return targets.map(([i, s]) => {
      const max = s.plus >= ENHANCE.maxLevel, cost = enhCost(s.id, s.plus);
      const name = itemNameHTML(s.id, s.plus) + catTag(s.id) + (equip && equip.idx === i ? ' <small>(장착 중)</small>' : '') + (s.n > 1 ? ' <small>× ' + s.n + '</small>' : '');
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
    const r = RECIPES[k], needs = recipeNeeds(r);
    if (!needs.every(n => countOf(n.id) >= n.count)) return note('재료가 부족해.');
    if (state.gold < r.gold) return note('골드가 부족해.');
    const list = copyInv();
    needs.forEach(n => {
      let left = n.count;
      list.map((s, i) => [s, i]).filter(([s]) => s && s.id === n.id).sort((a, b) => a[0].plus - b[0].plus)
        .forEach(([s, i]) => { const c = Math.min(left, s.n); if (c > 0) { takeAt(list, i, c); left -= c; } });
    });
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
  if (pdeath.on) return;   // 쓰러져 있는 동안은 상점 열기 불가
  unlock(); closeMenu();
  sheet.classList.add('open'); shopOpenBtn.classList.remove('show');
  note(''); renderShop();
}
function closeShop(){
  if (!sheet.classList.contains('open')) return;
  closeMenu();
  sheet.classList.remove('open');
}
// 상점 근처면 "상점 열기" 버튼 표시, 멀어지면 창 닫기
function updateShopProximity(){
  const d = shopDist(), open = sheet.classList.contains('open');
  if (open && d > SHOP_LEAVE) closeShop();
  shopOpenBtn.classList.toggle('show', !open && d < SHOP_NEAR);
}
shopOpenBtn.addEventListener('click', e => { e.stopPropagation(); openShop(); });
document.getElementById('closeBtn').addEventListener('click', closeShop);

/* ---------- 귀환: 드워프 상점 앞으로 순간이동 (하단 UI '귀환' 버튼 / B 키) ----------
   리그 오브 레전드식 귀환: 누르면 RETURN_HOME.castTime(2초) 동안 '귀환 시전'(채널링)을 하고, 끝까지 버티면 순간이동한다.
   · 시전 중 이동 · Z 공격 · 스킬 사용 · 자동사냥 ON 을 하면 취소 (취소는 재사용 대기 없음). 버튼/B 를 다시 눌러도 취소.
   · 자동사냥은 시전을 시작할 때 OFF (깃발이 엉뚱한 곳에 남지 않도록).
   · 재사용 대기 RETURN_HOME.cooldown 초는 '귀환이 끝난 뒤'부터 센다. 이미 상점 근처면 시전하지 않음.
   · 도착 위치 = 상점 앞마당(상점 중심에서 아래로 RETURN_HOME.offsetY).
   · 연출은 render-recall.js (recall · recallFx 를 읽어서 그림) */
const homeBtn = document.getElementById('homeBtn');
let homeReadyAt = 0, homeLabel = '', homeOn = false;
const recall = { on: false, el: 0, x: 0, y: 0 };   // 귀환 시전 상태: el = 지금까지 흐른 시간(초), x·y = 시전 시작 위치
const recallFx = [];                               // 시전 끝난 뒤 남는 잔광: { x, y, kind: 'depart' | 'arrive', age }
const RECALL_FX_LIFE = .8;
function cancelRecall(msg){
  if (!recall.on) return;
  recall.on = false;
  if (msg) toast(msg);
}
function returnHome(){
  unlock();
  if (pdeath.on) return;   // 쓰러져 있는 동안은 귀환 불가
  if (recall.on) { cancelRecall('귀환 취소'); return; }   // 시전 중에 다시 누르면 취소
  const now = performance.now();
  if (now < homeReadyAt) { toast('귀환 재사용 대기 ' + Math.ceil((homeReadyAt - now) / 1000) + '초'); return; }
  if (shopDist() < SHOP_NEAR) { toast('이미 상점 근처에 있어요'); return; }
  closeMenu();
  if (auto) setAuto(false);
  zAtk = false; input.active = false; input.dx = input.dy = 0;
  recall.on = true; recall.el = 0; recall.x = player.x; recall.y = player.y;
  play('hit', .12);
}
function finishRecall(){
  recall.on = false;
  recallFx.push({ x: player.x, y: player.y, kind: 'depart', age: 0 });
  if (duel.field) fieldAbort('비연에게서 벗어났어요');   // 비연 현장 보스전 중 귀환하면 보스전 종료 (field.js)
  if (auto) setAuto(false);
  zAtk = false; input.active = false; input.dx = input.dy = 0;
  player.x = SHOP.x; player.y = SHOP.y + RETURN_HOME.offsetY; player.dir = Math.PI / 2;
  resetMove(); savePos();
  recallFx.push({ x: player.x, y: player.y, kind: 'arrive', age: 0 });
  addBurst(player.x, player.y, 1.6);
  play('levelup', .4); toast('드워프 상점으로 귀환'); say('귀환!', true);
  homeReadyAt = performance.now() + RETURN_HOME.cooldown * 1000;
}
// 매 프레임(main.js): 시전 진행 · 취소 조건 확인 · 연출 나이 갱신
function updateRecall(dt){
  for (let i = recallFx.length - 1; i >= 0; i--) { recallFx[i].age += dt; if (recallFx[i].age > RECALL_FX_LIFE) recallFx.splice(i, 1); }
  if (!recall.on) return;
  if (Math.hypot(player.x - recall.x, player.y - recall.y) > 1.5) return cancelRecall('귀환 취소 · 이동');
  if (zAtk) return cancelRecall('귀환 취소 · 공격');
  if (auto) return cancelRecall('귀환 취소 · 자동사냥');
  recall.el += dt;
  if (recall.el >= RETURN_HOME.castTime) finishRecall();
}
homeBtn.addEventListener('click', e => { e.stopPropagation(); homeBtn.blur(); returnHome(); });
// 매 프레임(main.js): 버튼 글자 — 시전 중이면 남은 초(소수 1자리, 누르면 취소), 재사용 대기 중이면 남은 초
function updateReturnBtn(now){
  let t, on = false, dis = false;
  if (recall.on) { t = '귀환 ' + Math.max(0, RETURN_HOME.castTime - recall.el).toFixed(1); on = true; }
  else {
    const left = Math.max(0, Math.ceil((homeReadyAt - now) / 1000));
    t = left > 0 ? '귀환 ' + left : '귀환'; dis = left > 0;
  }
  if (t !== homeLabel) { homeLabel = t; homeBtn.textContent = t; }
  if (dis !== homeBtn.disabled) homeBtn.disabled = dis;
  if (on !== homeOn) { homeOn = on; homeBtn.classList.toggle('on', on); }
}

/* ---------- 강화 결과 연출 ---------- */
new MutationObserver(() => {
  const c = msgEl.className;
  if (c !== 'ok' && c !== 'fail') return;
  const d = document.createElement('div'); d.className = 'fx ' + c; document.body.appendChild(d);
  setTimeout(() => d.remove(), 650);
  if (c === 'ok') shake = 10;
}).observe(msgEl, { attributes: true, attributeFilter: ['class'] });
