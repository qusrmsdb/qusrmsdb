/* ==============================================================
   bossui.js — 「지역 보스」 칸 + 창 (화면 표시만 담당 · 규칙은 boss.js)   ※ 보스 전체를 다루는 파일
   · 가방 · 귀환 버튼 바로 아래 박스(#bossRow): 보스 초상화 작은 그림(처치한 보스만 밝게) + 처치 합계 숫자.
   · 칸을 누르면 창(#bossPanel)이 열려 보스마다 초상화 · 지역 · 처치 횟수를 보여 준다.
   · 목록은 config-boss.js BOSSES, 처치 수는 state.bossKills, 초상화는 portraits/boss/<id>.png (파일이 없으면 BOSS_FACE 임시 그림).
   · 보스를 쓰러뜨리면 boss.js bossDefeated → renderBossUI(true) 로 숫자가 오르고 칸이 반짝인다.
   ============================================================== */
"use strict";

const bossRowEl = document.getElementById('bossRow'), bossMiniEl = document.getElementById('bossMini'), bossNumEl = document.getElementById('bossNum'),
      bossPanelEl = document.getElementById('bossPanel'), bossBodyEl = document.getElementById('bossBody');

const bossEsc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const bossImgHTML = (b) => '<img src="' + bossPortraitSrc(b) + '" alt="" draggable="false" data-boss="' + b.id + '">';

/* 초상화 파일이 없으면 게임 그림에서 잘라 만든 임시 초상화로 바꿔 끼움 (render-bosshud.js BOSS_FACE). 그것도 없으면 빈 칸 그대로 */
document.addEventListener('error', (e) => {
  const im = e.target;
  if (!im || im.tagName !== 'IMG' || !im.dataset || !im.dataset.boss || im.dataset.fb) return;
  im.dataset.fb = '1';
  try { const f = typeof BOSS_FACE !== 'undefined' && BOSS_FACE[im.dataset.boss]; if (f) im.src = f().toDataURL(); } catch (err) {}
}, true);

function renderBossPanel(){
  const total = bossKillTotal(), kinds = bossKindsDefeated();
  let h = '<div class="bsum"><span>지역 보스 처치 <b>' + total + '</b>회</span><span><b>' + kinds + '</b> / ' + BOSSES.length + '종</span></div>';
  const list = BOSSES.slice().sort((a, b) => a.map - b.map);
  for (const b of list) {
    const n = bossKillsOf(b.id);
    h += '<div class="bcard' + (n ? ' on' : '') + '">' +
      '<div class="bpt">' + bossImgHTML(b) + '</div>' +
      '<div class="bin"><b>' + bossEsc(b.name) + '</b><span>' + (b.map + 1) + '번 맵 · ' + bossEsc(bossRegionName(b)) + '</span></div>' +
      '<div class="bk">' + (n ? '<b>' + n + '</b><small>회 처치</small>' : '<small>미처치</small>') + '</div></div>';
  }
  const top = bossBodyEl.scrollTop;
  bossBodyEl.innerHTML = h;
  bossBodyEl.scrollTop = top;
}

/* 하단 칸 + (열려 있으면) 창을 다시 그림. pulse = true 면 칸이 잠깐 반짝임 (보스를 쓰러뜨린 순간) */
function renderBossUI(pulse){
  let m = '';
  for (const b of BOSSES) {
    const n = bossKillsOf(b.id);
    m += '<i class="bm' + (n ? ' on' : '') + '" title="' + bossEsc(b.name) + (n ? ' · ' + n + '회 처치' : ' · 아직 못 잡았어요') + '">' + bossImgHTML(b) + '</i>';
  }
  if (m !== bossMiniEl.__h) { bossMiniEl.__h = m; bossMiniEl.innerHTML = m; }   // 바뀔 때만 (그림이 깜빡이지 않게)
  bossNumEl.textContent = bossKillTotal();
  if (pulse) { bossRowEl.classList.remove('pulse'); void bossRowEl.offsetWidth; bossRowEl.classList.add('pulse'); }
  if (bossPanelEl.classList.contains('show')) renderBossPanel();
}

const bossPanelOpen = () => bossPanelEl.classList.contains('show');   // 창이 열려 있으면 Z 공격 · 스킬 키를 막음 (스탯 창과 같은 규칙)
function openBossPanel(){
  closeSound(); closeMenu(); closeStats();
  bossPanelEl.classList.add('show'); renderBossPanel();
}
function closeBossPanel(){ bossPanelEl.classList.remove('show'); }

bossRowEl.addEventListener('click', e => { e.stopPropagation(); unlock(); openBossPanel(); });
bossRowEl.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); unlock(); openBossPanel(); } });
document.getElementById('bossClose').addEventListener('click', closeBossPanel);
bossPanelEl.addEventListener('click', e => { if (e.target === bossPanelEl) closeBossPanel(); });
renderBossUI(false);
