/* ==============================================================
   main.js — 메인 루프 · 시작
   매 프레임 이동·공격·그리기를 돌리는 frame()과 게임 시작 코드. 항상 마지막에 로드.
   ============================================================== */
"use strict";

/* ---------- 루프 ---------- */
let hudStatT = 0;
function frame(now){
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  autoTarget = null;
  const m = Math.hypot(input.dx, input.dy);
  const kx = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0),
        ky = (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0);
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
    // 반경 제한 없음 — 대상이 없을 때만 깃발 지점에서 가장 가까운 적을 새로 고른다.
    // 한 번 고른 대상(lockTarget)은 처치될 때까지 바꾸지 않는다 (가까운 몬스터가 리스폰해도 갈아타지 않음 — 예전엔 한 대 치고 다른 적에게 달려가는 현상이 있었음)
    if (!lockTarget || lockTarget.dead || lockTarget.sandbag) {
      lockTarget = null;
      let fb = 1e9;
      for (const mo of monsters) {
        if (mo.dead) continue;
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

  player.x = Math.max(20, Math.min(WORLD.w - 20, player.x));
  player.y = Math.max(20, Math.min(WORLD.h - 20, player.y));
  {
    const rel = player.x - GRID_X, per = BLOCK + GAP, zi = Math.floor(rel / per);
    const zt = shopDist() < SHOP_LEAVE ? '드워프 상점' : rel < 0 ? '시작 지점' : zi >= ZONES ? '미개척 지역' : (rel - zi * per > BLOCK ? '구역 사이' : (zi + 1) + ' · ' + THEME[zi].n);
    zoneTxt = zt;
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
  const tcx = camClamp(player.x - zw/2, 0, WORLD.w - zw);
  const tcy = camClamp(player.y - (zh - zui)/2, 0, WORLD.h - zh + zui);
  if (!camInit) { camX = tcx; camY = tcy; camInit = true; }
  camX += (tcx - camX) * Math.min(1, dt*8);
  camY += (tcy - camY) * Math.min(1, dt*8);

  for (const mo of monsters) {
    if (mo.dead && now >= mo.respawn) { mo.dead = false; mo.hp = mo.maxHp; }
  }

  atkTimer -= dt * 1000;
  if (atkTimer <= 0) {
    // Auto Attack OFF 면 일반 공격을 자동으로는 하지 않음 (스킬은 스킬 바로 직접 사용). AUTO_ATTACK.offKeepsBasicAttack 이 true 면 일반 공격만 계속
    // Auto Attack OFF 여도 Z 키를 누르고 있으면(zAtk) 같은 공격 속도로 기본 공격 (상점·스탯 창이 열려 있으면 제외)
    const zNow = zAtk && !sheet.classList.contains('open') && !statPanel.classList.contains('show');
    if ((autoAtk || zNow || AUTO_ATTACK.offKeepsBasicAttack) && attackNearest()) atkTimer = Math.max(atkTimer, -50) + 1000 / atkSpeed();   // 초과분을 이월해서 설정한 초당 공격 횟수가 정확히 나오게 함
    else if (zNow && !autoAtk) { attackAir(); atkTimer = Math.max(atkTimer, -50) + 1000 / atkSpeed(); }   // Auto Attack OFF + Z: 대상이 없어도 허공에 기본공격 (같은 공격 속도)
    else atkTimer = 0;
  }
  updateSkill(dt);
  updateSkillBar();      // 스킬 바 쿨다운 표시 갱신 (skillbar.js — 자동공격 ON 이면 바로 반환)
  updateShopProximity();
  if (now - hudStatT > 250) { hudStatT = now; hudStats(); }   // 하단 정보창 갱신 (공격력·공속·위치)

  ctx.clearRect(0, 0, vw, vh);
  ctx.save();
  if (shake > .3) { ctx.translate((Math.random()-.5)*shake, (Math.random()-.5)*shake); shake *= Math.pow(.002, dt); } else shake = 0;
  // ── 월드 그리기 구간: 확대 배율 적용. render-*.js 의 화면 밖 판정이 vw/vh 를 쓰므로 이 구간에서만 "월드 단위 화면 크기"로 바꿔 둔다
  const screenW = vw, screenH = vh;
  vw = screenW / zoom; vh = screenH / zoom;
  ctx.scale(zoom, zoom);
  try {
  drawGround(camX, camY);
  drawShopFloor(camX, camY);
  if (skillFx) { drawSkillFloor(camX, camY); drawStormFloor(camX, camY); }   // 스킬 이펙트 OFF 면 스킬 바닥 연출 생략
  drawGroundItems(camX, camY);
  if (lockTarget && !lockTarget.dead && !lockTarget.sandbag) drawTargetMark(lockTarget, camX, camY);   // 지금 고정된 대상 표시 (자동사냥이 아니어도)

  const vis = [];
  for (const mo of monsters) {
    if (mo.dead) continue;
    const sx = mo.x - camX, sy = mo.y - camY;
    if (sx < -180 || sx > vw + 180 || sy < -180 || sy > vh + 180) continue;   // 날개·뿔이 있는 왕 몬스터까지 고려한 여유
    vis.push({ y: mo.y, d: () => drawMonster(mo, camX, camY) });
  }
  if (auto && flag) vis.push({ y: flag.y, d: () => drawFlag(camX, camY) });
  vis.push({ y: player.y, d: () => drawPlayer(camX, camY) });
  vis.push({ y: SHOP.y + 20, d: () => drawShop(camX, camY) });
  for (const d of dummies) vis.push({ y: d.y, d: () => drawSandbag(d, camX, camY) });
  if (skillFx && storm.left > 0) vis.push({ y: storm.y - .5, d: () => drawStorm(camX, camY) });
  if (skillFx) for (const sw of swords) if (sw.t >= 0) vis.push({ y: sw.y, d: () => drawSkillSword(sw, camX, camY) });
  vis.sort((a, b) => a.y - b.y).forEach(o => o.d());

  drawEffects(camX, camY, dt);
  drawFloaters(camX, camY, dt);
  } finally { vw = screenW; vh = screenH; }   // 화면 크기 복원 (조이스틱·비네트·UI 계산은 화면 픽셀 기준)
  ctx.restore();
  drawJoystick();
  vignette();

  requestAnimationFrame(frame);
}

/* ---------- 시작 ---------- */
// 모든 스크립트(audio.js · render.js)가 로드된 뒤에 시작해야 하므로 DOMContentLoaded 를 사용
document.addEventListener('DOMContentLoaded', () => {
  if (IN_LOBBY) return;          // 로비 상태(캐릭터를 아직 안 골랐음)에서는 게임을 시작하지 않는다 — lobby.js 가 화면을 그림
  hud();
  requestAnimationFrame(frame);
});
