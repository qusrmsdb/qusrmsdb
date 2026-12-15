/* ==============================================================
   field.js — 비연 현장 보스전 (3구역 비밀 던전 포털 → 초원의 숲에서 비연 출현)
   · SECRET_BOSS.inField 가 true 이면, 3구역(SECRET_BOSS.zone) 비밀 던전 포털에서 Z 를 눌러도 던전 방으로 가지 않는다.
     대신 지금 서 있는 맵(초원의 숲)에서 비연이 나타난다 (dungeon.js enterDungeon → startFieldBoss).
   · 흐름 (시간·밝기는 config.js BIYEON_FIELD):
       intro  : 하늘이 어두워짐 → 번개 ①(경고) → 번개 ②(그 맵 몬스터 전체 제거) → 번개 ③(비연 등장) → 전투 시작
       fight  : 비연 공격 패턴 시작(boss.js). 플레이어는 비연 전투 구역(던전 방과 같은 크기의 사각형) 안에 갇힘. 어둠 유지
       out    : 비연을 쓰러뜨렸거나(win) 플레이어가 쓰러짐/귀환(abort) → 하늘이 개고, 사라졌던 몬스터가 다시 나타남
   · 비연을 쓰러뜨릴 때까지(= fight 가 끝날 때까지) 그 맵 몬스터는 리젠하지 않는다 (main.js 가 respawnBlocked 를 읽음).
   · 전투 구역(F.rect): ★ BIYEON_FIELD.fullMap 이 true 이면 '초원의 숲 맵 전체'(가장자리 mapMargin 안쪽)가 전투 구역이고, 그 대신 비연 스킬이 BIYEON_FIELD.skillScale 배로 커진다
     (boss.js biyeonApplyScale — biyeonInit 이 현장 보스전이면 자동으로 적용, 끝나면 beginFieldOut 이 1 로 되돌림).
     fullMap 이 false 이면 예전처럼 던전 방(DG_ROOM)과 같은 크기의 사각형을 포털 자리를 중심으로 맵 안에 놓고 그 안에서 싸운다(이때는 skillScale 을 1 로 두는 걸 권장).
     boss.js · render-bossfx.js 는 bossRoom() 으로 그 사각형을 읽는다.
   · 상태는 dungeon.field (null 이면 현장 보스전 아님). 저장하지 않음 — 새로고침하면 몬스터가 원래대로 돌아옴.
   · 그리기는 render-field.js. 호출 위치: dungeon.js(startFieldBoss) · boss.js(fieldAbort) · shop.js(fieldAbort) · main.js(updateField · respawnBlocked)
   ============================================================== */
"use strict";

/* 비연이 싸우는 '방' — 던전 안이면 던전 방, 현장 보스전이면 맵 위에 놓은 전투 구역 */
const bossRoom  = () => (dungeon.field ? dungeon.field.rect : DG_ROOM);
/* 지금 싸우고 있는 비연 (던전 안 또는 현장 보스전) — 없으면 null */
const biyeonCur = () => ((dungeon.on || dungeon.field) && dungeon.boss) || null;
/* 현장 보스전이 진행 중인가 (연출이 끝나 하늘이 개는 중 'out' 은 제외) */
const fieldBusy = () => !!dungeon.field && dungeon.field.phase !== 'out';
/* 이 몬스터는 지금 리젠하면 안 되는가 (현장 보스전 동안 그 맵의 일반 몬스터) */
const respawnBlocked = (m) => { const F = dungeon.field; return !!F && F.phase !== 'out' && !m.dg && m.map === F.map; };

const fieldClamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/* 번개 줄기 (world 좌표 x,y 에 내리꽂힘) — 그리기는 render-field.js drawFieldOverlay */
function fieldBolt(x, y, w){
  const F = dungeon.field; if (!F) return;
  F.bolts.push({ x, y, t: 0, life: .5, seed: Math.random() * 1000, w: w || 1 });
}
function fieldFlash(a, shk){
  const F = dungeon.field; if (!F) return;
  F.flash = Math.max(F.flash, a);
  shake = Math.max(shake, shk || 0);
  play('hit', .7); play('kill', .3);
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
function startFieldBoss(z, p){
  const map = Math.floor(z / MAP_ZONES), M = mapRect(map), W = DG_ROOM.w, H = DG_ROOM.h, FC = BIYEON_FIELD;
  // 전투 구역: fullMap 이면 맵 전체, 아니면 포털 자리를 중심으로 한 던전 방 크기 (둘 다 맵 밖으로 안 나가게)
  const rect = FC.fullMap
    ? { x: M.x + FC.mapMargin, y: M.y + FC.mapMargin, w: M.w - FC.mapMargin * 2, h: M.h - FC.mapMargin * 2 }
    : { x: fieldClamp(p.x - W / 2, M.x + 40, M.x + M.w - 40 - W), y: fieldClamp(p.y - H / 2, M.y + 40, M.y + M.h - 40 - H), w: W, h: H };
  const b = { x: rect.x + rect.w * .62, y: rect.y + rect.h / 2, name: SECRET_BOSS.name, hidden: true, intro: true };   // 등장 전에는 안 그리고, 연출이 끝날 때까지 공격하지 않음
  dungeon.boss = b;
  dungeon.field = { z, map, rect, t: 0, phase: 'intro', dark: 0, flash: 0, bolts: [], removed: [], did: {}, won: false, wonT: 0, nextAmb: 0 };   // (biyeonInit · bossRoom() 이 이걸 읽으므로 먼저 만듦)
  dungeon.field.nextAmb = BIYEON_FIELD.ambient.min + Math.random() * (BIYEON_FIELD.ambient.max - BIYEON_FIELD.ambient.min);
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
  toast('하늘이 어두워진다…'); callout('불길한 기운…', '#9fb4ff'); play('levelup', .3);
  fieldFullscreen();                   // 비연 출현 → 브라우저 전체화면
}

/* 번개 ②: 그 맵 몬스터 전체 제거 (보상·처치 수 없음. 비연전이 끝날 때까지 리젠 안 함) */
function fieldWipe(F){
  const zw = vw / zoom, zh = vh / zoom, seen = [];
  let n = 0;
  for (const m of monsters) {
    if (m.dg || m.map !== F.map || m.dead) continue;
    m.dead = true; m.respawn = Infinity; F.removed.push(m); n++;
    if (m.x > camX - 60 && m.x < camX + zw + 60 && m.y > camY - 60 && m.y < camY + zh + 60) seen.push(m);
  }
  if (lockTarget && lockTarget.dead) lockTarget = null;
  for (let i = seen.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [seen[i], seen[j]] = [seen[j], seen[i]]; }   // 화면 안 몬스터가 너무 많으면 무작위 일부만 연출
  seen.slice(0, lowSpec ? 8 : 40).forEach(m => addBurst(m.x, m.y, m.king ? 3 : 1.6));
  seen.slice(0, lowSpec ? 3 : 9).forEach(m => fieldBolt(m.x, m.y, m.king ? 1.6 : 1));
  fieldBolt(player.x + (Math.random() < .5 ? -1 : 1) * (160 + Math.random() * 140), player.y - 40 + Math.random() * 80, 1.8);   // 플레이어 곁에도 큰 번개 한 줄
  fieldFlash(1, 18);
  toast(MAPS[F.map].name + ' 몬스터가 모두 사라졌어요');
  return n;
}

/* 번개 ③: 비연 등장 */
function fieldAppear(){
  const b = dungeon.boss; if (!b) return;
  const g = biyeonGround(b);
  b.hidden = false;
  fieldBolt(g.x, g.y, 2.4);
  fieldFlash(1, 16);
  addBurst(g.x, g.y, 3.4);
  toast('비연이 나타났다!'); callout(SECRET_BOSS.name, '#cfd8ff');
}

/* 끝내기 시작: win=true 비연 처치, false 플레이어 쓰러짐/귀환 등. 하늘이 개고 몬스터가 다시 나타남 */
function beginFieldOut(F, win, msg){
  if (!F || F.phase === 'out') return;
  F.phase = 'out';
  const b = dungeon.boss, now = performance.now();
  if (b) {
    const i = targets.indexOf(b.tg); if (i >= 0) targets.splice(i, 1);
    if (lockTarget === b.tg) lockTarget = null;
    if (!win && !b.hidden) { const g = biyeonGround(b); fieldBolt(g.x, g.y, 1.6); fieldFlash(.7, 8); addBurst(g.x, g.y, 2.5); }   // 물러날 때 번개와 함께 사라짐
  }
  dungeon.boss = null; biyeonReset();   // 날아가던 칼날·회오리·이펙트 정리
  biyeonApplyScale(1);                  // 스킬 크기를 원래대로 (다음 던전 방 보스전 · fullMap 끄기 등에 영향 없게)
  healPlayer(playerHp.max);             // 던전에서 나올 때와 같이 HP 가득
  const spread = BIYEON_FIELD.respawnSpread * 1000;
  for (const m of F.removed) m.respawn = now + 1000 * NORMAL_RESPAWN + Math.random() * spread;   // 사라졌던 몬스터는 조금씩 시간차를 두고 다시 나타남
  toast(win ? '하늘이 개었어요 · ' + MAPS[F.map].name + ' 몬스터가 다시 나타납니다' : msg || '비연이 물러났어요');
}
function fieldAbort(msg){ if (dungeon.field) beginFieldOut(dungeon.field, false, msg); }

/* 매 프레임 (main.js 가 updateDungeon 앞에서 부름) */
function updateField(dt){
  const F = dungeon.field; if (!F) return;
  const C = BIYEON_FIELD, b = dungeon.boss;
  F.t += dt;
  F.flash = Math.max(0, F.flash - dt * 2.6);
  for (let i = F.bolts.length - 1; i >= 0; i--) { F.bolts[i].t += dt; if (F.bolts[i].t > F.bolts[i].life) F.bolts.splice(i, 1); }

  if (F.phase === 'out') {                      // 하늘이 갠다
    F.dark = Math.max(0, F.dark - dt / C.lightFade);
    if (F.dark <= 0 && !F.bolts.length && F.flash <= 0) dungeon.field = null;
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
  if (C.ambient.on && !F.won) {                  // 가끔 치는 약한 번개 (분위기만 — 전투 구역 바깥쪽, 피해 없음)
    F.nextAmb -= dt;
    if (F.nextAmb <= 0) {
      F.nextAmb = C.ambient.min + Math.random() * (C.ambient.max - C.ambient.min);
      if (C.fullMap) {   // 구역이 맵 전체라 '구역 바깥'은 안 보임 → 지금 화면 안쪽 무작위 자리에 (피해 없음)
        const zw = vw / zoom, zh = vh / zoom;
        fieldBolt(fieldClamp(camX + zw * (.08 + .84 * Math.random()), R.x, R.x + R.w), fieldClamp(camY + zh * (.4 + .5 * Math.random()), R.y, R.y + R.h), .6);
      } else {
        const left = Math.random() < .5;
        fieldBolt(left ? R.x - 60 - Math.random() * 120 : R.x + R.w + 60 + Math.random() * 120, R.y + Math.random() * R.h, .6);
      }
      F.flash = Math.max(F.flash, C.ambient.flash); play('hit', .25);
    }
  }
  if (!b) { beginFieldOut(F, false); return; }
  if (b.tg.dead && !F.won) {                     // 비연 처치 — 사라지는 연출(boss.js)이 끝날 때까지 기다렸다가 하늘이 갬
    F.won = true; F.wonT = F.t;
    toast('비연을 쓰러뜨렸어요!'); callout('비연 처치!', '#ffd27a'); play('levelup', .5);
  }
  if (F.won && F.t - F.wonT >= C.endDelay) beginFieldOut(F, true);
}
