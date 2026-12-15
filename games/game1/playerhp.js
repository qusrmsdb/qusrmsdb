/* ==============================================================
   playerhp.js — 플레이어 HP (칸 단위)
   · 기본 PLAYER_HP.cells(config.js) = 4칸. 하단 정보창의 HP 바(#hpBar) + 캐릭터 머리 위 작은 바로 표시.
   · 지금은 표시만 한다(피해 규칙 없음). 나중에 피해를 넣을 땐 hurtPlayer(칸수) / healPlayer(칸수) 를 부르면 화면이 같이 갱신된다.
   · HP 는 저장하지 않는다(새로 시작하면 가득 참).
   ============================================================== */
"use strict";

const playerHp = { max: PLAYER_HP.cells, cur: PLAYER_HP.cells };
const hpBarEl = document.getElementById('hpBar');

function paintHp(){
  if (!hpBarEl) return;
  if (hpBarEl.children.length !== playerHp.max) {
    hpBarEl.innerHTML = '';
    for (let i = 0; i < playerHp.max; i++) hpBarEl.appendChild(document.createElement('i'));
  }
  [...hpBarEl.children].forEach((c, i) => c.classList.toggle('on', i < playerHp.cur));
  hpBarEl.title = 'HP ' + playerHp.cur + ' / ' + playerHp.max;
}
function hurtPlayer(n = 1){ playerHp.cur = Math.max(0, playerHp.cur - n); paintHp(); }
function healPlayer(n = 1){ playerHp.cur = Math.min(playerHp.max, playerHp.cur + n); paintHp(); }
paintHp();

/* 캐릭터 머리 위 HP 바 (월드 그리기 구간에서 drawPlayer 직후 호출) */
function drawPlayerHp(cx, cy){
  const n = playerHp.max, w = 11, h = 5, gap = 2, tw = n * w + (n - 1) * gap;
  const x0 = player.x - cx - tw / 2, y0 = player.y - cy - PLAYER_R - 22;
  ctx.save();
  ctx.fillStyle = 'rgba(8,4,6,.8)'; ctx.fillRect(x0 - 2, y0 - 2, tw + 4, h + 4);
  for (let i = 0; i < n; i++) {
    const x = x0 + i * (w + gap);
    ctx.fillStyle = '#2a0f12'; ctx.fillRect(x, y0, w, h);
    if (i < playerHp.cur) {
      const g = ctx.createLinearGradient(0, y0, 0, y0 + h);
      g.addColorStop(0, '#ff7a6a'); g.addColorStop(1, '#b8202a');
      ctx.fillStyle = g; ctx.fillRect(x, y0, w, h);
    }
  }
  ctx.strokeStyle = 'rgba(214,170,90,.75)'; ctx.lineWidth = 1; ctx.strokeRect(x0 - 1.5, y0 - 1.5, tw + 3, h + 3);
  ctx.restore();
}
