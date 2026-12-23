/* ==============================================================
     대신 지금 서 있는 맵(초원의 숲)에서 비연이 나타난다 (field.js enterDungeon → startBiyeonField).
   · 흐름 (시간·밝기는 config-biyeon.js BIYEON_FIELD):
       intro  : 하늘이 어두워짐 → 번개 ①(경고) → 번개 ②(그 맵 몬스터 전체 제거) → 번개 ③(비연 등장) → 전투 시작
       out    : 비연을 쓰러뜨렸거나(win) 플레이어가 쓰러짐/귀환(abort) → 하늘이 개고, 사라졌던 몬스터가 다시 나타남 (이때 비연 소리 전부 중지 — stopBiyeonSounds)
       ★ 비연전이 시작되면(intro) 하늘이 어두워지는 동안 비가 내리기 시작해 전투 내내 계속 내리고, 하늘이 갤 때 같이 그침 (render-field.js drawFieldRain · config-biyeon.js BIYEON_RAIN)
   · 비연을 쓰러뜨릴 때까지(= fight 가 끝날 때까지) 그 맵 몬스터는 리젠하지 않는다 (main.js 가 respawnBlocked 를 읽음).
   · 전투 구역(F.rect): ★ BIYEON_FIELD.fullMap 이 true 이면 '초원의 숲 맵 전체'(가장자리 mapMargin 안쪽)가 전투 구역이고, 그 대신 비연 스킬이 BIYEON_FIELD.skillScale 배로 커진다
     biyeon.js · render-biyeon-fx.js 는 biyeonRoom() 으로 그 사각형을 읽는다.
   · 상태는 duel.field (null 이면 현장 보스전 아님). 저장하지 않음 — 새로고침하면 몬스터가 원래대로 돌아옴.
   · 그리기는 render-field.js. 호출 위치: field.js(startBiyeonField) · biyeon.js(fieldAbort) · shop.js(fieldAbort) · main.js(updateField · respawnBlocked)
   ============================================================== */
"use strict";

/* 비연이 싸우는 '방' — 맵 밖이면 전투 구역, 현장 보스전이면 맵 위에 놓은 전투 구역 */
const duel = { field: null, biyeon: null };   // 비연 보스전 상태
function fieldZoneText(zt){ return duel.field && duel.biyeon && !duel.biyeon.hidden ? zt + ' · 보스 ' + duel.biyeon.name : zt; }
const biyeonRoom  = () => (duel.field ? duel.field.rect : mapRect(0));
/* 지금 싸우고 있는 비연 (전투 구역 안 또는 현장 보스전) — 없으면 null */
const biyeonCur = () => (duel.field && duel.biyeon) || null;
/* 현장 보스전이 진행 중인가 (연출이 끝나 하늘이 개는 중 'out' 은 제외) */
const fieldBusy = () => !!duel.field && duel.field.phase !== 'out';
/* 이 몬스터는 지금 리젠하면 안 되는가 (현장 보스전 동안 그 맵의 일반 몬스터) */
const respawnBlocked = (m) => { const F = duel.field; return !!F && F.phase !== 'out' && !m.temp && m.map === F.map; };

const fieldClamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/* 번개 줄기 (world 좌표 x,y 에 내리꽂힘) — 그리기는 render-field.js drawFieldOverlay
   w = 굵기·크기 배율(1.6 이상이면 큰 번개)   opt.big = 큰 번개로 강제   opt.delay = 이 시간(초) 뒤에 침 (연달아 칠 때) */
function fieldBolt(x, y, w, opt){
  const F = duel.field; if (!F) return;
  const o = opt || {}, W = w || 1, big = o.big != null ? !!o.big : W >= 1.6;
  F.bolts.push({ x, y, t: -(o.delay || 0), life: big ? 1.0 : .7, seed: Math.random() * 1000, w: W, big, ambient: !!o.ambient });
  if (BIYEON_THUNDER.impact && BIYEON_THUNDER.scorch > 0) (F.scorch || (F.scorch = [])).push({ x, y, t: -(o.delay || 0), life: BIYEON_THUNDER.scorch, w: big ? 1.5 : .9, seed: Math.random() * 6 });   // 땅에 남는 그을음
}
function fieldFlash(a, shk, snd){
  const F = duel.field; if (!F) return;
  F.flash = Math.max(F.flash, a);
  shake = Math.max(shake, shk || 0);
  playBiyeon(snd || 'thunder');
}
/* 잠시 뒤에 실행 (번개가 연달아 칠 때 번쩍임·소리를 줄기마다 맞추기 위함) */
function fieldLater(delay, fn){
  const F = duel.field; if (!F) return;
  if (delay <= 0) { fn(); return; }
  (F.later || (F.later = [])).push({ t: delay, fn });
}
/* 다음 랜덤 번개까지 남은 시간 (config-biyeon.js BIYEON_THUNDER) */
function fieldNextThunder(first){
  const T = BIYEON_THUNDER;
  let lo = first && T.firstMax > 0 ? T.firstMin : T.min, hi = first && T.firstMax > 0 ? T.firstMax : T.max;
  if (hi < lo) { const t = lo; lo = hi; hi = t; }
  return Math.max(.2, lo + Math.random() * (hi - lo));
}
/* 전투 중 랜덤 번개 한 번 (피해 없음). 한 번에 burst 줄기가 연달아 칠 수 있고, 큰 번개가 섞임 */
function fieldAmbientStrike(F){
  const T = BIYEON_THUNDER, R = F.rect, big = Math.random() < T.bigChance;
  let n = T.burst[0] + Math.floor(Math.random() * (Math.max(T.burst[0], T.burst[1]) - T.burst[0] + 1));
  n = Math.max(1, lowSpec ? 1 : n);
  for (let i = 0; i < n; i++) {
    const delay = i * T.burstGap, bigOne = big && i === 0;   // 큰 번개는 첫 줄기만, 나머지는 작은 번개
    let x, y, clampIn = true;
    if (Math.random() < T.nearPlayer) {   // 플레이어 근처 (닿지는 않음)
      const a = Math.random() * Math.PI * 2, d = T.nearMin + Math.random() * Math.max(0, T.nearMax - T.nearMin);
      x = player.x + Math.cos(a) * d; y = player.y + Math.sin(a) * d * .6;
    } else if (BIYEON_FIELD.fullMap) {    // 구역이 맵 전체라 '구역 바깥'은 안 보임 → 지금 화면 안쪽 무작위 자리에
      const zw = vw / zoom, zh = vh / zoom;
      x = camX + zw * (.08 + .84 * Math.random()); y = camY + zh * (.4 + .5 * Math.random());
    } else {
      const left = Math.random() < .5; clampIn = false;
      x = left ? R.x - 60 - Math.random() * 120 : R.x + R.w + 60 + Math.random() * 120; y = R.y + Math.random() * R.h;
    }
    if (clampIn) { x = fieldClamp(x, R.x, R.x + R.w); y = fieldClamp(y, R.y, R.y + R.h); }   // 구역 밖으로 나가지 않게 (구역 바깥에서 치는 번개는 제외)
    fieldBolt(x, y, bigOne ? 1.7 + Math.random() * .5 : .6 + Math.random() * .4, { big: bigOne, delay, ambient: true });
    fieldLater(delay, () => { F.flash = Math.max(F.flash, bigOne ? T.bigFlash : T.flash); shake = Math.max(shake, bigOne ? T.bigShake : T.shake); });
    const snd = bigOne ? T.bigSound : T.sound;
    if (snd) fieldLater(delay + T.soundDelay, () => playBiyeon(snd, (T.soundVol == null ? 1 : T.soundVol) * (i ? .65 : 1)));
  }
}

/* 브라우저 전체화면 (BIYEON_FIELD.fullscreen). 브라우저는 '사용자가 방금 누른 키/클릭' 직후(약 5초 안)에만 허용하므로
   Z 로 종·포털을 쓴 직후 시작되는 보스전 시작 때 부른다. 이미 전체화면이거나 지원 안 하는 기기(아이폰 등)·거부되면 조용히 넘어감 */
function fieldFullscreen(){
  if (!BIYEON_FIELD.fullscreen) return;
  const de = document.documentElement;
  if (document.fullscreenElement || document.webkitFullscreenElement) return;
  const req = de.requestFullscreen || de.webkitRequestFullscreen;
  if (!req) return;
  try { const p = req.call(de); if (p && p.catch) p.catch(() => {}); } catch (e) {}
}

/* 3구역 포털에서 Z → 비연 출현 시작. p = 쓴 포털 {x, y, zone} */
function startBiyeonField(z, p){
  const map = Math.floor(z / MAP_ZONES), M = mapRect(map), W = BLOCK, H = 750, FC = BIYEON_FIELD;
  // 전투 구역: fullMap 이면 맵 전체, 아니면 포털 자리를 중심으로 한 전투 구역 크기 (둘 다 맵 밖으로 안 나가게)
  const rect = FC.fullMap
    ? { x: M.x + FC.mapMargin, y: M.y + FC.mapMargin, w: M.w - FC.mapMargin * 2, h: M.h - FC.mapMargin * 2 }
    : { x: fieldClamp(p.x - W / 2, M.x + 40, M.x + M.w - 40 - W), y: fieldClamp(p.y - H / 2, M.y + 40, M.y + M.h - 40 - H), w: W, h: H };
  const b = { x: rect.x + rect.w * .62, y: rect.y + rect.h / 2, name: BIYEON_BOSS.name, hidden: true, intro: true };   // 등장 전에는 안 그리고, 연출이 끝날 때까지 공격하지 않음
  duel.biyeon = b;
  duel.field = { z, map, rect, t: 0, phase: 'intro', dark: 0, flash: 0, bolts: [], removed: [], did: {}, won: false, wonT: 0, nextAmb: 0 };   // (biyeonInit · biyeonRoom() 이 이걸 읽으므로 먼저 만듦)
  duel.field.nextAmb = fieldNextThunder(true);     // 랜덤 번개 첫 주기 (config-biyeon.js BIYEON_THUNDER)
  biyeonApplyScale(FC.skillScale);     // 스킬 크기 배율 (biyeonInit 도 같은 값을 적용하지만, 아래 등장 자리 계산이 비연 활동 범위(biyeonBounds)를 쓰므로 먼저)
  if (FC.fullMap) {                    // 비연은 플레이어에서 맵 가운데 쪽으로 spawnDist 만큼 떨어진 곳에 등장 (구역이 넓어서 가운데 고정이면 너무 멂)
    const Bd = biyeonBounds(), side = (rect.x + rect.w / 2 >= p.x) ? 1 : -1;
    let gx = p.x + side * FC.spawnDist; if (gx < Bd.x0 || gx > Bd.x1) gx = p.x - side * FC.spawnDist;
    gx = fieldClamp(gx, Bd.x0, Bd.x1); const gy = fieldClamp(p.y, Bd.y0, Bd.y1);
    b.x = gx; b.y = gy - BIYEON_AI.footY;
  }
  biyeonInit(b);                       // 공격 패턴 준비 + 공격 대상(b.tg) 만들기 (아직 targets 에는 안 넣음 — 전투 시작 때 넣음)
  closeMenu();
  lockTarget = null;
  if (auto) setAuto(false);            // 비연방 입장: 자동사냥 강제 OFF — 이후 보스전이 끝날 때까지 켤 수 없음 (hud.js autoLocked) · 직접 사냥만
  healPlayer(playerHp.max);            // 보스전은 HP 를 가득 채우고 시작
  player.x = fieldClamp(player.x, rect.x + 24, rect.x + rect.w - 24);   // 구역 가장자리에서 눌렀어도 구역 안으로
  player.y = fieldClamp(player.y, rect.y + 24, rect.y + rect.h - 24);
  toast('하늘이 어두워진다…'); callout('불길한 기운…', '#9fb4ff'); playBiyeon('omen');
  fieldFullscreen();                   // 비연 출현 → 브라우저 전체화면
}

/* 번개 ②: 그 맵 몬스터 전체 제거 (보상·처치 수 없음. 비연전이 끝날 때까지 리젠 안 함) */
function fieldWipe(F){
  const zw = vw / zoom, zh = vh / zoom, seen = [];
  let n = 0;
  for (const m of monsters) {
    if (m.temp || m.map !== F.map || m.dead) continue;
    m.dead = true; m.respawn = Infinity; F.removed.push(m); n++;
    if (m.x > camX - 60 && m.x < camX + zw + 60 && m.y > camY - 60 && m.y < camY + zh + 60) seen.push(m);
  }
  if (lockTarget && lockTarget.dead) lockTarget = null;
  for (let i = seen.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [seen[i], seen[j]] = [seen[j], seen[i]]; }   // 화면 안 몬스터가 너무 많으면 무작위 일부만 연출
  seen.slice(0, lowSpec ? 8 : 40).forEach(m => addBurst(m.x, m.y, m.king ? 3 : 1.6));
  seen.slice(0, lowSpec ? 3 : 9).forEach(m => fieldBolt(m.x, m.y, m.king ? 1.6 : 1));
  fieldBolt(player.x + (Math.random() < .5 ? -1 : 1) * (160 + Math.random() * 140), player.y - 40 + Math.random() * 80, 1.8);   // 플레이어 곁에도 큰 번개 한 줄
  fieldFlash(1, 18, 'thunder_wipe');
  toast(MAPS[F.map].name + ' 몬스터가 모두 사라졌어요');
  return n;
}

/* 번개 ③: 비연 등장 */
function fieldAppear(){
  const b = duel.biyeon; if (!b) return;
  const g = biyeonGround(b);
  b.hidden = false;
  fieldBolt(g.x, g.y, 2.4);
  fieldFlash(1, 16);
  addBurst(g.x, g.y, 3.4);
  playBiyeon('appear');
  toast('비연이 나타났다!'); callout(BIYEON_BOSS.name, '#cfd8ff');
}

/* 끝내기 시작: win=true 비연 처치, false 플레이어 쓰러짐/귀환 등. 하늘이 개고 몬스터가 다시 나타남 */
function beginFieldOut(F, win, msg){
  if (!F || F.phase === 'out') return;
  F.phase = 'out';
  const b = duel.biyeon, now = performance.now();
  if (b) {
    const i = targets.indexOf(b.tg); if (i >= 0) targets.splice(i, 1);
    if (lockTarget === b.tg) lockTarget = null;
    if (!win && !b.hidden) { const g = biyeonGround(b); fieldBolt(g.x, g.y, 1.6); fieldFlash(.7, 8); addBurst(g.x, g.y, 2.5); }   // 물러날 때 번개와 함께 사라짐
  }
  duel.biyeon = null; biyeonReset();   // 날아가던 칼날·회오리·이펙트 정리
  biyeonApplyScale(1);                  // 스킬 크기를 원래대로 (다음 전투 구역 보스전 · fullMap 끄기 등에 영향 없게)
  healPlayer(playerHp.max);             // 전투 구역에서 나올 때와 같이 HP 가득
  const spread = BIYEON_FIELD.respawnSpread * 1000;
  for (const m of F.removed) m.respawn = now + 1000 * NORMAL_RESPAWN + Math.random() * spread;   // 사라졌던 몬스터는 조금씩 시간차를 두고 다시 나타남
  toast(win ? '하늘이 개었어요 · ' + MAPS[F.map].name + ' 몬스터가 다시 나타납니다' : msg || '비연이 물러났어요');
  stopBiyeonSounds();                   // 비연전이 끝났으니 sounds/biyeon 에서 재생 중이던 소리(효과음·배경음악)를 전부 멈춤 (biyeonsound.js). 하늘이 개는 동안 새 소리도 안 냄
}
function fieldAbort(msg){ if (duel.field) beginFieldOut(duel.field, false, msg); }

/* 매 프레임 (main.js 가 updateDungeon 앞에서 부름) */
function updateField(dt){
  const F = duel.field; if (!F) return;
  const C = BIYEON_FIELD, b = duel.biyeon;
  F.t += dt;
  F.flash = Math.max(0, F.flash - dt * 2.6);
  for (let i = F.bolts.length - 1; i >= 0; i--) { F.bolts[i].t += dt; if (F.bolts[i].t > F.bolts[i].life) F.bolts.splice(i, 1); }
  if (F.scorch) for (let i = F.scorch.length - 1; i >= 0; i--) { F.scorch[i].t += dt; if (F.scorch[i].t > F.scorch[i].life) F.scorch.splice(i, 1); }
  if (F.later) for (let i = F.later.length - 1; i >= 0; i--) { const L = F.later[i]; L.t -= dt; if (L.t <= 0) { F.later.splice(i, 1); L.fn(); } }   // 예약된 번쩍임·소리

  if (F.phase === 'out') {                      // 하늘이 갠다
    F.dark = Math.max(0, F.dark - dt / C.lightFade);
    if (F.dark <= 0 && !F.bolts.length && F.flash <= 0 && !(F.later && F.later.length)) duel.field = null;
    return;
  }
  F.dark = Math.min(1, F.dark + dt / C.darkIn);

  // 전투 구역 밖으로 못 나감 (밀려나거나 끌려가도)
  const R = F.rect;
  player.x = fieldClamp(player.x, R.x + 24, R.x + R.w - 24);
  player.y = fieldClamp(player.y, R.y + 24, R.y + R.h - 24);

  if (F.phase === 'intro') {
    if (!F.did.s1 && F.t >= C.strike1) {        // 번개 ①: 경고 — 플레이어 근처에 떨어지지만 피해는 없음
      F.did.s1 = true;
      fieldBolt(player.x + (Math.random() < .5 ? -1 : 1) * (220 + Math.random() * 160), player.y - 60 + Math.random() * 120, 1.1);
      fieldFlash(.5, 6);
    }
    if (!F.did.wipe && F.t >= C.wipeAt) { F.did.wipe = true; fieldWipe(F); }   // 번개 ②
    if (!F.did.appear && F.t >= C.appearAt) { F.did.appear = true; fieldAppear(); }   // 번개 ③
    if (F.t >= C.fightAt) {                      // 전투 시작
      F.phase = 'fight'; F.fightT = F.t;
      b.intro = false;
      targets.push(b.tg);                        // 이제 플레이어 공격·스킬·자동사냥이 비연을 때릴 수 있음
      lockTarget = null;
    }
    return;
  }

  // fight
  if (BIYEON_THUNDER.on && !F.won) {             // 가끔 치는 랜덤 번개 (분위기만 — 피해 없음. 주기·개수·연출은 config-biyeon.js BIYEON_THUNDER)
    F.nextAmb -= dt;
    if (F.nextAmb <= 0) { F.nextAmb = fieldNextThunder(false); fieldAmbientStrike(F); }
  }
  if (!b) { beginFieldOut(F, false); return; }
  if (b.tg.dead && !F.won) {                     // 비연 처치 — 사라지는 연출(biyeon.js)이 끝날 때까지 기다렸다가 하늘이 갬
    F.won = true; F.wonT = F.t;
    bossClearShow(BIYEON_BOSS.name, F.t - F.fightT);   // 클리어타임: 전투 시작(등장 연출 뒤) ~ 처치 (render-bosshud.js)
    toast('비연을 쓰러뜨렸어요!'); callout('비연 처치!', '#ffd27a'); playBiyeon('victory');
  }
  if (F.won && F.t - F.wonT >= C.endDelay) beginFieldOut(F, true);
}
