/* ==============================================================
   playerhp.js — 플레이어 HP (칸 단위)
   · 기본 PLAYER_HP.cells(config.js) = 4칸. 하단 정보창의 HP 바(#hpBar) + 캐릭터 머리 위 작은 바로 표시.
   · 지금은 표시만 한다(피해 규칙 없음). 나중에 피해를 넣을 땐 hurtPlayer(칸수) / healPlayer(칸수) 를 부르면 화면이 같이 갱신된다.
   · HP 는 저장하지 않는다(새로 시작하면 가득 참).
   ============================================================== */
"use strict";

const hpMaxNow = () => devOn() ? devStats.hp : PLAYER_HP.cells;   // 개발자 모드면 직접 정한 최대 체력칸
const playerHp = { max: hpMaxNow(), cur: hpMaxNow() };
const hpBarEl = document.getElementById('hpBar');

const HP_CELL_LIMIT = 50;
function paintHp(){
  if (!hpBarEl) return;
  const gauge = playerHp.max > HP_CELL_LIMIT, n = gauge ? 1 : playerHp.max;   // 칸이 너무 많으면 숫자가 적힌 막대 하나로
  if (hpBarEl.children.length !== n || hpBarEl.classList.contains('gauge') !== gauge) {
    hpBarEl.innerHTML = '';
    hpBarEl.classList.toggle('gauge', gauge);
    for (let i = 0; i < n; i++) hpBarEl.appendChild(document.createElement('i'));
  }
  if (gauge) {
    const c = hpBarEl.firstChild;
    c.style.setProperty('--hp', (playerHp.cur / playerHp.max * 100) + '%');
    c.textContent = playerHp.cur + ' / ' + playerHp.max;
  } else [...hpBarEl.children].forEach((c, i) => c.classList.toggle('on', i < playerHp.cur));
  hpBarEl.title = 'HP ' + playerHp.cur + ' / ' + playerHp.max;
}
function hurtPlayer(n = 1){ playerHp.cur = Math.max(0, playerHp.cur - n); paintHp(); if (playerHp.cur <= 0) startPlayerDeath(); }
function healPlayer(n = 1){ playerHp.cur = Math.min(playerHp.max, playerHp.cur + n); paintHp(); }
paintHp();
/* 개발자 모드의 최대 체력칸 반영. fill = true 는 개발자 모드를 켠 순간에만 (가득 채움 — 무적은 아님). 쓰러져 있는 동안에는 채우지 않음 */
function applyDevHp(fill){
  playerHp.max = hpMaxNow();
  playerHp.cur = fill && !pdeath.on ? playerHp.max : Math.min(playerHp.cur, playerHp.max);
  paintHp();
}

/* ---------- 사망 · 부활 (설정 config.js PLAYER_DEATH, 그리기 render-player.js) ----------
   HP 0 → startPlayerDeath(): 입력을 막고 쓰러지는 모션 시작
   → updatePlayerDeath(dt) (main.js 가 매 프레임 부름): 쓰러짐 → 암전 시작 → 암전이 끝나는 순간 respawnPlayer() (비연전 종료 · 1번 맵 드워프 상점 앞으로 이동 · HP 가득)
   → 밝아지며 일어나는 부활 연출 → 끝.   pdeath.on 이 true 인 동안은 이동 · 공격 · 스킬 · 상호작용 · 귀환 불가 (main.js · skills.js · input.js · shop.js 가 확인) */
const pdeath = { on: false, t: 0, teleported: false, side: 1, x: 0, y: 0 };
const pdeathTimes = () => { const D = PLAYER_DEATH, a = D.fall, b = a + D.hold, c = b + D.fadeOut, d = c + D.black, e = d + D.revive; return { fall: a, lieEnd: b, tele: c, blackEnd: d, end: e }; };

function startPlayerDeath(){
  if (pdeath.on) return;
  Object.assign(pdeath, { on: true, t: 0, teleported: false, side: Math.random() < .5 ? -1 : 1, x: player.x, y: player.y });
  // 하던 행동 전부 멈춤 (귀환 시전 · 상점/메뉴 · 키 입력 · 공격 대상)
  if (typeof cancelRecall === 'function') cancelRecall();
  closeMenu(); closeShop();
  zAtk = false; input.active = false; input.dx = input.dy = 0;
  for (const k in keys) keys[k] = false;
  lockTarget = null; player.swing = 0;
  if (auto) setAuto(false);
  if (typeof necroVanish === 'function') necroVanish();   // 네크로맨서와 싸우다 쓰러지면 네크로맨서도 소멸 (necro.js)
  shake = Math.max(shake, 14); play('hit', .7);
  toast('쓰러졌어요…');
}

/* 암전이 가장 어두운 순간에 호출: 비연전을 끝내고 1번 맵(초원의 숲) 드워프 상점 앞으로 옮겨 HP 가득 부활 */
function respawnPlayer(){
  if (duel.field) fieldAbort('쓰러졌어요… 비연이 물러났어요');   // 비연 현장 보스전 종료 · 몬스터 다시 등장 (field.js)
  healPlayer(playerHp.max);
  const fromStyx = inSurface();                                     // 스틱스 강(네크로맨서 2페이즈 전용)에서 쓰러지면 고블린 동굴에서 부활
  const s = shopPos(fromStyx ? 1 : PLAYER_DEATH.respawnMap);
  player.x = s.x; player.y = s.y + RETURN_HOME.offsetY; player.dir = Math.PI / 2;
  zAtk = false; input.active = false; input.dx = input.dy = 0;
  resetMove(); savePos();                                             // 카메라 즉시 이동 · 고정 대상 해제 (field.js)
  pdeath.x = player.x; pdeath.y = player.y;
  recallFx.push({ x: player.x, y: player.y, kind: 'arrive', age: 0 });
  addBurst(player.x, player.y, 1.6);
  play('levelup', .5); toast((fromStyx ? MAPS[1].name + ' ' : '') + '드워프 상점 앞에서 부활했어요'); callout('부활!', '#ffe9a8');
}

function updatePlayerDeath(dt){
  if (!pdeath.on) return;
  const T = pdeathTimes();
  pdeath.t += dt;
  if (!pdeath.teleported && pdeath.t >= T.tele) { pdeath.teleported = true; respawnPlayer(); }
  if (pdeath.t >= T.end) pdeath.on = false;
}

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
