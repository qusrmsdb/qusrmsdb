// 비연 필살기 「폭풍의 눈」 자동 검증 (Playwright + Chromium). 게임 폴더에서 `python3 -m http.server 8765` 를 띄운 뒤:
//   node tools/verify/7_eye_of_storm.js     (playwright 가 없으면 PW_MODULE=경로, 주소는 GAME_URL, 스크린샷 폴더는 OUT_DIR)
// 확인: 체력과 무관한 쿨타임 발동 · 스킬명 표시 · 끌어당김 · 중앙 눈 안 끌림 없음 · 투사체 예고/피해 · 그로기(피해 배율·착지) · 종료 후 복귀 · 비연 처치 시 정리 · 오류 0건
const { chromium } = require(process.env.PW_MODULE || 'playwright');
const OUT = process.env.OUT_DIR || '.';
(async () => {
  const browser = await chromium.launch();
  const results = []; const ok = (n, c, extra = '') => results.push((c ? 'PASS ' : 'FAIL ') + n + (extra ? '  ' + extra : ''));
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 760 } });
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await page.addInitScript(() => {
    localStorage.setItem('chars', JSON.stringify([{ id: 't1', name: '테스터', cls: 'knight', made: 1 }]));
    sessionStorage.setItem('activeChar', 't1');
  });
  await page.goto(process.env.GAME_URL || 'http://localhost:8765/index.html'); await page.waitForTimeout(400);

  // 시험용 설정: 끌어당김 5초 · 그로기 3초, 플레이어는 죽지 않게 HP 칸을 크게
  await page.evaluate(() => {
    BIYEON_AI.eye.pullTime = 5; BIYEON_AI.eye.stun = 3;
    playerHp.max = 60; playerHp.cur = 60; paintHp();
    dungeon.portals[2] = { x: player.x, y: player.y, zone: 2, born: performance.now() }; enterDungeon(2);
    // 다른 패턴이 끼어들지 않게 쿨타임·대기를 길게 (필살기만 시험)
    const b = dungeon.boss; b.slashCd = b.windCd = b.swoopCd = b.throwCd = 999; b.cd = 999;
  });
  // ── 1. 체력과 무관(100%)하게 쿨타임이 차면 발동 / 쿨타임이 남았으면 안 나옴
  let r = await page.evaluate(() => { const b = dungeon.boss; b.eyeCd = 5; return { hp: b.tg.hp / b.tg.maxHp }; });
  await page.waitForTimeout(400);
  r = await page.evaluate(() => { const b = dungeon.boss; return { st: b.st, cd: b.eyeCd }; });
  ok('1a 쿨타임이 남았으면 발동 안 함', r.st === 'idle', JSON.stringify(r));
  await page.evaluate(() => { dungeon.boss.eyeCd = 0; });
  await page.waitForTimeout(300);
  r = await page.evaluate(() => { const b = dungeon.boss; return { st: b.st, phase: b.eye && b.eye.phase, hp: b.tg.hp / b.tg.maxHp, phase2: b.phase2, say: floaters.some(f => f.txt === '폭풍의 눈' && f.col === '#5aa9ff') }; });
  ok('1b 체력 100%에서도 쿨타임이 차면 폭풍의 눈 발동(상승 기류 없이)', r.st === 'eye' && r.phase === 'rise' && r.hp === 1 && !r.phase2, JSON.stringify(r));
  ok('1c 머리 위에 파란 스킬명 \'폭풍의 눈\' 표시', r.say);
  // ── 2. 상승 → 중앙 이동 · 끌림 없음
  await page.evaluate(() => { const R = DG_ROOM; player.x = R.x + 260; player.y = R.y + 150; window.__p0 = { x: player.x, y: player.y }; });
  await page.waitForTimeout(900);
  r = await page.evaluate(() => { const b = dungeon.boss, c = eyeCenter(), g = biyeonGround(b); return { moved: Math.hypot(player.x - __p0.x, player.y - __p0.y), z: b.z, dBoss: Math.hypot(g.x - c.x, g.y - c.y) }; });
  ok('2a 상승 중엔 플레이어가 끌려가지 않음', r.moved < 5, JSON.stringify(r));
  ok('2b 비연이 공중(z>0)으로 떠올라 중앙으로 이동 중', r.z > 50, JSON.stringify(r));
  await page.screenshot({ path: OUT + '/eye_1_rise.png' });

  // ── 3. 끌어당김
  await page.waitForTimeout(1500);   // 상승(1.6초) 끝 + 끌림 램프
  const d0 = await page.evaluate(() => { const c = eyeCenter(); window.__q0 = { x: player.x, y: player.y }; return Math.hypot(player.x - c.x, player.y - c.y); });
  await page.waitForTimeout(1500);
  r = await page.evaluate(() => { const c = eyeCenter(), b = dungeon.boss; return { d: Math.hypot(player.x - c.x, player.y - c.y), phase: b.eye && b.eye.phase, debris: biyeonDebris.length, warn: biyeonDebris.filter(x => x.state === 'warn').length, fly: biyeonDebris.filter(x => x.state === 'fly').length }; });
  ok('3a 끌어당김: 1.5초 사이 중앙과의 거리가 100px 이상 줄어듦', d0 - r.d > 100 && r.phase === 'pull', `전 ${d0 | 0} → 후 ${r.d | 0}`);
  ok('3b 투사체가 생김(예고 또는 비행 중)', r.debris > 0, JSON.stringify(r));
  await page.screenshot({ path: OUT + '/eye_2_pull.png' });
  // 투사체 종류 · 예고 길이 플레이어를 향하는지
  r = await page.evaluate(() => { const arr = biyeonDebris.filter(x => x.state === 'warn' || x.state === 'fly'); return arr.map(x => x.k); });
  // 중앙 눈 안쪽은 끌림 없음: 눈 안에 두면 안 움직임
  await page.evaluate(() => { const c = eyeCenter(); player.x = c.x + 30; player.y = c.y + 10; window.__e0 = { x: player.x, y: player.y }; });
  await page.waitForTimeout(500);
  r = await page.evaluate(() => Math.hypot(player.x - __e0.x, player.y - __e0.y));
  ok('3c 중앙 눈(반경 70px) 안은 끌림 없음', r < 3, 'moved=' + r.toFixed(1));

  // ── 4. 투사체 피해: 날아가는 돌/나무를 플레이어 위에 두면 피해(돌 1칸, 나무 2칸), 맞으면 사라짐
  const hit = await page.evaluate(() => {
    biyeonPl.inv = 0; biyeonDebris.length = 0; const out = {};
    for (const k of ['rock', 'tree']) {
      biyeonPl.inv = 0; const hp0 = playerHp.cur;
      biyeonDebris.push({ k, state: 'fly', x: player.x - 30, y: player.y, px: player.x - 30, py: player.y, sx: 0, sy: 0, ang: 0, jit: 0, w: 1, dist: 0, t: .1, rot: 0, seed: 3 });
      out[k] = { hp: hp0 };
    }
    return out;
  });
  await page.waitForTimeout(250);
  r = await page.evaluate(() => ({ hp: playerHp.cur, left: biyeonDebris.filter(x => x.state === 'fly').length }));
  ok('4a 돌·나무가 맞으면 피해(1+2=3칸, 피격 무적 0.15초 때문에 둘 다 맞으려면 시차) — 최소 1칸 이상 감소', 60 - r.hp >= 1, JSON.stringify(r));
  await page.evaluate(() => { biyeonPl.inv = 0; biyeonDebris.length = 0; const hp0 = playerHp.cur; window.__hp = hp0; biyeonDebris.push({ k: 'tree', state: 'fly', x: player.x - 30, y: player.y, px: player.x - 30, py: player.y, sx: 0, sy: 0, ang: 0, jit: 0, w: 1, dist: 0, t: .1, rot: 0, seed: 3 }); });
  await page.waitForTimeout(120);
  r = await page.evaluate(() => ({ lost: __hp - playerHp.cur, left: biyeonDebris.length }));
  ok('4b 나무 한 개 = 2칸 피해, 맞으면 사라짐', r.lost === 2 && r.left === 0, JSON.stringify(r));
  // 예고 길 위에서 비켜 서 있으면 피해 없음: 플레이어에서 멀리 떨어진 곳으로 날아가는 투사체
  await page.evaluate(() => { biyeonPl.inv = 0; biyeonDebris.length = 0; window.__hp = playerHp.cur; biyeonDebris.push({ k: 'rock', state: 'fly', x: player.x - 200, y: player.y + 120, px: player.x - 200, py: player.y + 120, sx: 0, sy: 0, ang: 0, jit: 0, w: 1, dist: 0, t: .1, rot: 0, seed: 5 }); });
  await page.waitForTimeout(900);
  r = await page.evaluate(() => __hp - playerHp.cur);
  ok('4c 비켜 있으면 무피해', r === 0, 'lost=' + r);

  // ── 5. 그로기
  await page.evaluate(() => { playerHp.cur = playerHp.max; paintHp(); });
  for (let i = 0; i < 60; i++) { const ph = await page.evaluate(() => dungeon.boss.eye && dungeon.boss.eye.phase); if (ph === 'stun') break; await page.waitForTimeout(250); }
  await page.waitForTimeout(1300);
  r = await page.evaluate(() => { const b = dungeon.boss; return { phase: b.eye && b.eye.phase, vuln: b.tg.vuln, z: b.z, warn: biyeonDebris.filter(x => x.state === 'warn').length, crouch: b.crouch }; });
  ok('5a 그로기: 피해 배율 1.5 · 땅에 착지(z=0) · 예고 중 투사체 취소', r.phase === 'stun' && r.vuln === 1.5 && r.z === 0 && r.warn === 0, JSON.stringify(r));
  const dm = await page.evaluate(() => { const t = dungeon.boss.tg, h0 = t.hp; damageMonster(t, 100); return h0 - t.hp; });
  ok('5b 그로기 중 100 피해 → 150', dm === 150, 'dmg=' + dm);
  // 그로기 중엔 공격(피해)·끌림 없음
  r = await page.evaluate(() => { const c = eyeCenter(); player.x = c.x + 300; player.y = c.y; window.__s0 = player.x; return 0; });
  await page.waitForTimeout(600);
  r = await page.evaluate(() => Math.abs(player.x - __s0));
  ok('5c 그로기 중엔 끌어당기지 않음', r < 3, 'moved=' + r.toFixed(1));
  await page.screenshot({ path: OUT + '/eye_3_stun.png' });
  await page.waitForTimeout(2600);
  r = await page.evaluate(() => { const b = dungeon.boss; return { st: b.st, eye: b.eye, vuln: b.tg.vuln, z: b.z }; });
  ok('6 그로기가 끝나면 대기로 복귀 · 피해 배율 1 · 필살기는 다시 안 나옴', r.st === 'idle' && r.eye === null && r.vuln === 1, JSON.stringify(r));
  await page.evaluate(() => { const b = dungeon.boss; b.cd = 0; b.slashCd = b.windCd = b.swoopCd = b.throwCd = 999; });
  await page.waitForTimeout(500);
  r = await page.evaluate(() => dungeon.boss.st);
  ok('6b 끝난 뒤 쿨타임 45초가 다시 시작(바로 재발동 안 함)', r !== 'eye', 'st=' + r);

  // ── 7. 필살기 도중 비연 처치 → 투사체·회오리 정리
  await page.evaluate(() => { const b = dungeon.boss; b.eyeCd = 0; b.cd = 0; });
  await page.waitForTimeout(300);
  await page.waitForTimeout(2200);
  r = await page.evaluate(() => { const b = dungeon.boss; damageMonster(b.tg, 1e9); return 1; });
  await page.waitForTimeout(300);
  r = await page.evaluate(() => { const b = dungeon.boss; return { st: b.st, eye: b.eye, debris: biyeonDebris.length }; });
  ok('7 필살기 중 비연이 쓰러지면 회오리·투사체 제거', r.st === 'dead' && r.eye === null && r.debris === 0, JSON.stringify(r));
  ok('8 콘솔/페이지 오류 0건', errs.length === 0, errs.join(' | '));
  await browser.close();
  console.log(results.join('\n')); process.exit(results.some(x => x.startsWith('FAIL')) ? 1 : 0);
})();
