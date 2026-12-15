/* ==============================================================
   main.js — 메인 루프 · 시작
   매 프레임 이동·공격·그리기를 돌리는 frame()과 게임 시작 코드. 항상 마지막에 로드.
   ============================================================== */
"use strict";

/* ---------- 루프 ---------- */
let hudStatT = 0;
function frame(now){
  // 저사양: 초당 프레임 제한 (너무 일찍 온 프레임은 건너뜀 — last 를 갱신하지 않으므로 dt 는 정상 누적)
  if (lowSpec && LOW_SPEC.fps > 0 && now - last < 1000 / LOW_SPEC.fps - 2) { requestAnimationFrame(frame); return; }
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  autoTarget = null;
  updatePlayerDeath(dt);   // 사망 · 부활 진행 (playerhp.js) — 쓰러져 있는 동안 아래 이동·공격 입력은 무시
  const dead = pdeath.on;
  updateRecall(dt);   // 귀환 시전 진행 · 취소 조건 · 잔광 (shop.js) — 순간이동이 끝나는 프레임에 카메라가 같이 맞춰지도록 맨 앞에서
  const m = dead ? 0 : Math.hypot(input.dx, input.dy);
  const kx = dead ? 0 : (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0),
        ky = dead ? 0 : (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0);
  const speed = moveSpeed();
  const km = Math.hypot(kx, ky);

  if (km > 0) {
    if (auto) { setAuto(false); toast('자동사냥 OFF · 직접 이동'); }   // 방향키로 움직이면 자동사냥 자동 OFF (스킬 잠금도 해제)
    player.x += kx / km * speed * dt;
    player.y += ky / km * speed * dt;
    player.dir = Math.atan2(ky, kx);
  } else if (m > 6) {
    if (auto) { setAuto(false); toast('자동사냥 OFF · 직접 이동'); }   // 조이스틱으로 움직여도 동일
    const sp = Math.min(1, m / MAXPULL);
    const nx = input.dx / m, ny = input.dy / m;
    player.x += nx * speed * sp * dt;
    player.y += ny * speed * sp * dt;
    player.dir = Math.atan2(ny, nx);
  } else if (!dead && auto && flag && !sheet.classList.contains('open')) {
    // 반경 제한 없음 — 대상이 없을 때만 깃발 지점에서 가장 가까운 적을 새로 고른다.
    // 한 번 고른 대상(lockTarget)은 처치될 때까지 바꾸지 않는다 (가까운 몬스터가 리스폰해도 갈아타지 않음 — 예전엔 한 대 치고 다른 적에게 달려가는 현상이 있었음)
    // 샌드백도 일반 적과 똑같이 대상이 된다 (SANDBAG.asEnemy). 샌드백은 죽지 않으므로 한 번 고르면 계속 때려서 DPS 측정이 가능
    if (!lockTarget || lockTarget.dead || (lockTarget.sandbag && !SANDBAG.asEnemy)) {
      lockTarget = null;
      let fb = 1e9;
      for (const mo of targets) {
        if (mo.sandbag && !SANDBAG.asEnemy) continue;
        if (mo.dead || (mo.dg ? !(dungeon.on || dungeon.field) : (dungeon.on || mo.map !== mapNow()))) continue;   // 던전 안/밖 · 다른 맵 몬스터를 섞어서 고르지 않음
        const fd = Math.hypot(mo.x - flag.x, mo.y - flag.y);
        if (fd < fb) { fb = fd; lockTarget = mo; }
      }
    }
    autoTarget = lockTarget;
    if (autoTarget) {
      const d = Math.hypot(autoTarget.x - player.x, autoTarget.y - player.y);
      if (d > reachOf(autoTarget) - 4) {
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

  updateBiyeon(dt);   // 비연 공격 패턴 · 칼날 · 플레이어 밀려남 (boss.js) — 아래 영역 보정 전에 불러야 밀려나도 방 밖으로 안 나감
  // 지금 맵 영역 안으로 가둔다 (맵은 서로 떨어져 있어 포털로만 오갈 수 있음 — maps.js). 던전 안이면 던전 맵 영역
  { const r0 = playRect();
    player.x = Math.max(r0.x + 20, Math.min(r0.x + r0.w - 20, player.x));
    player.y = Math.max(r0.y + 20, Math.min(r0.y + r0.h - 20, player.y)); }
  updateBell(dt, now);  // 비연의 종: 울리는 중 진행 · 유지시간 · 울림이 끝나면 비연 출현 (bell.js)
  updateField(dt);      // 비연 현장 보스전: 어둠·번개 연출 · 몬스터 전멸 · 등장 · 종료 (field.js)
  updateDungeon(now);   // 포털 유지시간 · 던전 제한시간 · 방 안으로 가두기 (dungeon.js — 시간 초과로 쫓겨나면 위치가 바뀌므로 아래에서 영역을 다시 구함)
  const pr = playRect(), cm = mapNow();
  {
    // 하단 정보창 위치 글자: '맵 이름 · 구역 번호 · 구역 이름' (맵 안 좌표로 몇 번째 구역인지 계산)
    const rel = player.x - pr.x - GRID_X, per = BLOCK + GAP, zl = Math.floor(rel / per), zi = cm * MAP_ZONES + zl;
    const zt = cm >= MAP_COUNT ? '비밀 던전' : shopDist() < SHOP_LEAVE ? '드워프 상점' : rel < 0 ? (cm === 0 ? '시작 지점' : '맵 입구') : zl >= MAP_ZONES ? (cm === MAP_COUNT - 1 ? '맵 끝' : '포털 지대') : (rel - zl * per > BLOCK ? '구역 사이' : (zi + 1) + ' · ' + THEME[zi].n);
    zoneTxt = dungeonZoneText(zt);
    if (!dungeon.on && cm < MAP_COUNT) zoneTxt = MAPS[cm].name + ' · ' + zoneTxt;
  }
  if (player.swing > 0) player.swing = Math.max(0, player.swing - dt);
  // 고정 대상 정리: 죽었거나, (자동사냥이 아닐 때) 내가 움직여서 사거리 밖으로 벗어났으면 풀어서 다음 공격 때 새로 고른다
  if (lockTarget && (lockTarget.dead || (!autoTarget && !inReach(lockTarget)))) lockTarget = null;

  // 확대 배율 zoom 이 목표(zoomTarget)를 부드럽게 따라간다 (zoom.js 가 목표를 바꿈)
  if (ZOOM_VIEW.smooth > 0) zoom += (zoomTarget - zoom) * Math.min(1, dt * ZOOM_VIEW.smooth);
  if (Math.abs(zoomTarget - zoom) < .0008) zoom = zoomTarget;
  // 월드 단위로 본 화면 크기 (배율 1 이면 화면 픽셀과 같음, 0.5 면 2배 넓게 보임)
  const zw = vw / zoom, zh = vh / zoom, zui = uiH / zoom;
  // 월드가 화면보다 작아지면(축소 시) 가운데에 놓는다
  const camClamp = (v, lo, hi) => hi < lo ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v));
  // 화면 아래 uiH 만큼은 하단 UI 가 가리므로, 보이는 영역(vh - uiH)의 가운데에 플레이어를 둔다
  const tcx = camClamp(player.x - zw/2, pr.x, pr.x + pr.w - zw);   // 카메라도 지금 맵 안에서만 움직임
  const tcy = camClamp(player.y - (zh - zui)/2, pr.y, pr.y + pr.h - zh + zui);
  if (!camInit) { camX = tcx; camY = tcy; camInit = true; }
  camX += (tcx - camX) * Math.min(1, dt*8);
  camY += (tcy - camY) * Math.min(1, dt*8);

  for (const mo of monsters) {
    if (mo.dead && now >= mo.respawn && !respawnBlocked(mo)) { mo.dead = false; mo.hp = mo.maxHp; }   // 비연 현장 보스전 동안 그 맵 몬스터는 리젠 안 함 (field.js)
  }

  atkTimer -= dt * 1000;
  if (dead) atkTimer = 0;   // 쓰러져 있는 동안은 공격하지 않음
  else if (atkTimer <= 0) {
    // 자동사냥 OFF 면 일반 공격을 자동으로는 하지 않음 (스킬은 스킬 바로 직접 사용). AUTO_ATTACK.offKeepsBasicAttack 이 true 면 일반 공격만 계속
    // 자동사냥 ON/OFF 와 상관없이 Z 키를 누르고 있으면(zAtk) 같은 공격 속도로 기본 공격 (상점·스탯 창이 열려 있으면 제외)
    const zNow = zAtk && !sheet.classList.contains('open') && !statPanel.classList.contains('show');
    if ((autoAtk || zNow || AUTO_ATTACK.offKeepsBasicAttack) && attackNearest()) atkTimer = Math.max(atkTimer, -50) + 1000 / atkSpeed();   // 초과분을 이월해서 설정한 초당 공격 횟수가 정확히 나오게 함
    else if (zNow) { attackAir(); atkTimer = Math.max(atkTimer, -50) + 1000 / atkSpeed(); }   // Z: ON/OFF 모두 사거리 안에 적이 없으면 허공에 기본공격 (같은 공격 속도)
    else atkTimer = 0;
  }
  updateSkill(dt);
  if (autoLocked() !== autoLockShown) paintAuto();   // 비연방에 들어가거나 나오면 자동사냥 버튼의 '잠금' 표시를 바꿈 (hud.js)
  updateSkillBar();      // 스킬 바 쿨다운 표시 갱신 (skillbar.js — 자동공격 ON 이면 바로 반환)
  updateShopProximity();
  updateReturnBtn(now);   // 귀환 버튼 재사용 대기 표시 (shop.js)
  if (now - hudStatT > 250) { hudStatT = now; hudStats(); }   // 하단 정보창 갱신 (공격력·공속·위치)

  ctx.clearRect(0, 0, vw, vh);
  ctx.save();
  if (shake > .3) { ctx.translate((Math.random()-.5)*shake, (Math.random()-.5)*shake); shake *= Math.pow(.002, dt); } else shake = 0;
  // ── 월드 그리기 구간: 확대 배율 적용. render-*.js 의 화면 밖 판정이 vw/vh 를 쓰므로 이 구간에서만 "월드 단위 화면 크기"로 바꿔 둔다
  const screenW = vw, screenH = vh;
  vw = screenW / zoom; vh = screenH / zoom;
  ctx.scale(zoom, zoom);
  try {
  // 지금 맵 밖은 온통 어둠 — 다른 맵이 (축소했을 때도) 보이지 않게 맵 영역으로 잘라서 그린다
  ctx.fillStyle = '#06080a'; ctx.fillRect(0, 0, vw, vh);
  ctx.beginPath(); ctx.rect(pr.x - camX, pr.y - camY, pr.w, pr.h); ctx.clip();
  drawGround(camX, camY);
  drawDungeonRoom(camX, camY);
  drawShopFloor(camX, camY);
  if (skillFx) { drawSkillFloor(camX, camY); for (const S of storms) { Object.assign(storm, S); drawStormFloor(camX, camY); } }   // 스킬 이펙트 OFF 면 스킬 바닥 연출 생략
  drawGroundItems(camX, camY);
  drawFieldDark(camX, camY);    // 비연 현장 보스전: 바닥 위 어둠 (render-field.js)
  drawFieldArena(camX, camY);   // 전투 구역 경계선
  drawBiyeonTele(camX, camY);   // 비연 공격 예고(바닥 부채꼴·원·직선 띠) — 피할 수 있게 항상 그림 (skillFx 와 무관, render-bossfx.js)
  drawBiyeonStorm(camX, camY);   // 상승 기류: 던전 방 테두리 회오리 구역 (예고 붉은 띠 → 회오리 · 영구) — 바닥 구간이라 플레이어·비연이 그 위에 그려짐 (render-bossfx.js)
  drawBiyeonEyeFloor(camX, camY);   // 폭풍의 눈: 바닥 소용돌이 · 거대한 회오리 기둥 · 투사체 예고 길 (render-bossfx.js, b.eye / biyeonDebris)
  drawRecallFloor(camX, camY);   // 귀환 시전 중 발밑 마법진 (render-recall.js)
  if (lockTarget && !lockTarget.dead && (!lockTarget.sandbag || SANDBAG.asEnemy)) drawTargetMark(lockTarget, camX, camY);   // 지금 고정된 대상 표시 (자동사냥이 아니어도)

  const vis = [];
  for (const mo of monsters) {
    if (mo.dead) continue;
    const sx = mo.x - camX, sy = mo.y - camY;
    if (sx < -180 || sx > vw + 180 || sy < -180 || sy > vh + 180) continue;   // 날개·뿔이 있는 왕 몬스터까지 고려한 여유
    vis.push({ y: mo.y, d: () => drawMonster(mo, camX, camY) });
  }
  { const bb = biyeonCur(); if (bb && !bb.hidden) vis.push({ y: bb.y, d: () => drawBiyeon(bb, camX, camY) }); }   // 비밀 던전 / 현장 보스전의 비연 (render-boss.js)
  if (auto && flag) vis.push({ y: flag.y, d: () => drawFlag(camX, camY) });
  vis.push({ y: player.y, d: () => { drawPlayer(camX, camY); } });   // 머리 위 HP 바(drawPlayerHp)는 삭제 — 하단 정보창 HP 바만 남음
  if (recall.on) vis.push({ y: player.y + 3, d: () => drawRecallFront(camX, camY) });   // 귀환 시전: 플레이어 앞(위) 빛기둥·입자·시전 바
  vis.push({ y: SHOP.y + 20, d: () => drawShop(camX, camY) });
  for (const d of dummies) vis.push({ y: d.y, d: () => drawSandbag(d, camX, camY) });
  if (skillFx) for (const S of storms) vis.push({ y: S.y - .5, d: () => { Object.assign(storm, S); drawStorm(camX, camY); } });   // 떠 있는 Storm Blade 전부 (storm 은 그리기용 자리표시자)
  if (skillFx) for (const sw of swords) if (sw.t >= 0) vis.push({ y: sw.y, d: () => drawSkillSword(sw, camX, camY) });
  vis.sort((a, b) => a.y - b.y).forEach(o => o.d());
  drawRecallFx(camX, camY);   // 귀환 출발/도착 잔광
  drawPortals(camX, camY);   // 포털은 몬스터가 빽빽해도 보이도록 몬스터 위에 그림
  drawBell(camX, camY);      // 비연의 종도 포털처럼 몬스터 위에 그림 (render-bell.js)
  drawFieldOverlay(camX, camY);   // 어둠 덧칠 · 번개 줄기 (render-field.js)
  drawBiyeonFront(camX, camY);   // 비연 공격 이펙트: 할퀴기 궤적 · 바람 고리 · 날아가는 진공 칼날 (render-bossfx.js)

  drawEffects(camX, camY, dt);
  drawFloaters(camX, camY, dt);
  } finally { vw = screenW; vh = screenH; }   // 화면 크기 복원 (조이스틱·비네트·UI 계산은 화면 픽셀 기준)
  ctx.restore();
  drawFieldFlash();   // 번개 번쩍임: 화면 전체 (render-field.js)
  drawJoystick();
  if (!lowSpec) vignette();   // 저사양이면 화면 가장자리 어둡게 생략
  drawDeathOverlay();         // 사망 · 부활: 붉은 가장자리 · 암전 · 글자 (render-player.js) — 가장 위

  requestAnimationFrame(frame);
}

/* ---------- 시작 ---------- */
// 모든 스크립트(audio.js · render.js)가 로드된 뒤에 시작해야 하므로 DOMContentLoaded 를 사용
document.addEventListener('DOMContentLoaded', () => {
  if (IN_LOBBY) return;          // 로비 상태(캐릭터를 아직 안 골랐음)에서는 게임을 시작하지 않는다 — lobby.js 가 화면을 그림
  hud();
  requestAnimationFrame(frame);
});
