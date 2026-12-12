/* ==============================================================
   main.js — 메인 루프 · 시작
   매 프레임 이동·공격·그리기를 돌리는 frame()과 게임 시작 코드. 항상 마지막에 로드.
   ============================================================== */
"use strict";

/* ---------- 루프 ---------- */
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
    // 반경 제한 없음 — 깃발 꽂은 지점에서 가장 가까운 적을 우선 공격
    let fb = 1e9;
    for (const mo of monsters) {
      if (mo.dead) continue;
      const fd = Math.hypot(mo.x - flag.x, mo.y - flag.y);
      if (fd < fb) { fb = fd; autoTarget = mo; }
    }
    if (autoTarget) {
      const d = Math.hypot(autoTarget.x - player.x, autoTarget.y - player.y);
      if (d > PLAYER_R + autoTarget.r + 2) {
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

  const tcx = Math.max(0, Math.min(WORLD.w - vw, player.x - vw/2));
  const tcy = Math.max(0, Math.min(WORLD.h - vh, player.y - vh/2));
  if (!camInit) { camX = tcx; camY = tcy; camInit = true; }
  camX += (tcx - camX) * Math.min(1, dt*8);
  camY += (tcy - camY) * Math.min(1, dt*8);

  for (const mo of monsters) {
    if (mo.dead && now >= mo.respawn) { mo.dead = false; mo.hp = mo.maxHp; }
  }

  atkTimer -= dt * 1000;
  if (atkTimer <= 0) {
    // 자동공격 OFF 면 일반 공격을 하지 않음 (스킬은 스킬 바로 직접 사용). AUTO_ATTACK.offKeepsBasicAttack 이 true 면 일반 공격만 계속
    if ((autoAtk || AUTO_ATTACK.offKeepsBasicAttack) && attackNearest(autoTarget)) atkTimer = Math.max(atkTimer, -50) + 1000 / atkSpeed();   // 초과분을 이월해서 설정한 초당 공격 횟수가 정확히 나오게 함
    else atkTimer = 0;
  }
  updateSkill(dt);
  updateSkillBar();      // 스킬 바 쿨다운 표시 갱신 (skillbar.js — 자동공격 ON 이면 바로 반환)
  updateShopProximity();

  ctx.clearRect(0, 0, vw, vh);
  ctx.save();
  if (shake > .3) { ctx.translate((Math.random()-.5)*shake, (Math.random()-.5)*shake); shake *= Math.pow(.002, dt); } else shake = 0;
  drawGround(camX, camY);
  drawShopFloor(camX, camY);
  if (skillFx) { drawSkillFloor(camX, camY); drawStormFloor(camX, camY); }   // 스킬 이펙트 OFF 면 스킬 바닥 연출 생략
  drawGroundItems(camX, camY);
  if (autoTarget && !autoTarget.dead) drawTargetMark(autoTarget, camX, camY);

  const vis = [];
  for (const mo of monsters) {
    if (mo.dead) continue;
    const sx = mo.x - camX, sy = mo.y - camY;
    if (sx < -100 || sx > vw + 100 || sy < -100 || sy > vh + 100) continue;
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
  ctx.restore();
  drawJoystick();
  vignette();

  requestAnimationFrame(frame);
}

/* ---------- 시작 ---------- */
// 모든 스크립트(audio.js · render.js)가 로드된 뒤에 시작해야 하므로 DOMContentLoaded 를 사용
document.addEventListener('DOMContentLoaded', () => {
  hud();
  requestAnimationFrame(frame);
});
