// 비연 현장 보스전(3구역 비밀 던전 포털 → 초원의 숲에서 출현) 자동 검증 (Playwright + Chromium). 게임 폴더에서 `python3 -m http.server 8765` 를 띄운 뒤:
//   node tools/verify/8_field_biyeon.js     (playwright 가 없으면 PW_MODULE=경로, 주소는 GAME_URL, 스크린샷 폴더는 OUT_DIR)
// 확인: 포털 Z → 던전으로 이동하지 않고 같은 맵에서 시작 · 어두워짐 · 번개로 초원의 숲 몬스터 전체 제거(보상 없음) · 비연 등장/전투 시작 · 전투 중 리젠 없음 ·
//       전투 구역 가둠 · 폭풍의 눈이 전투 구역 중앙 · 자동사냥이 비연을 대상으로 삼음 · 처치 후 하늘 갬 + 몬스터 복귀 + 보상 · 플레이어 쓰러짐/귀환 시 종료 · inField=false 면 예전 던전 · 오류 0건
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
  await page.goto(process.env.GAME_URL || 'http://localhost:8765/index.html'); await page.waitForTimeout(500);
  const wait = ms => page.waitForTimeout(ms);
  const alive0 = () => page.evaluate(() => monsters.filter(m => !m.dg && m.map === 0 && !m.dead).length);

  // 3구역 한가운데에 서서, 포털을 그 자리에 열어 둔다 (시험용으로 HP 칸을 크게)
  const setup = async () => page.evaluate(() => {
    playerHp.max = 60; playerHp.cur = 60; paintHp();
    const b = blockOrigin(2); player.x = b.x + 495; player.y = b.y + 495; camInit = false;
    dungeon.portals[2] = { x: player.x + 20, y: player.y, zone: 2, born: performance.now() };
    window.__g0 = { gold: state.gold, exp: state.exp, kills: JSON.stringify(state.kills), kk: JSON.stringify(state.kingKills) };
  });
  await setup();
  let r = await page.evaluate(() => ({ n: monsters.filter(m => !m.dg && m.map === 0).length, alive: monsters.filter(m => !m.dg && m.map === 0 && !m.dead).length, map: mapNow() }));
  ok('0 시작: 초원의 숲 몬스터 363마리 전부 살아 있음', r.n === 363 && r.alive === 363 && r.map === 0, JSON.stringify(r));

  // ── 1. Z 키로 포털 상호작용 → 던전으로 가지 않고 이 맵에서 시작
  await page.keyboard.down('KeyZ'); await page.keyboard.up('KeyZ');
  await wait(350);
  r = await page.evaluate(() => { const F = dungeon.field, b = dungeon.boss; return { field: !!F, phase: F && F.phase, on: dungeon.on, map: mapNow(), portal: dungeon.portals[2], hidden: b && b.hidden, intro: b && b.intro, inT: targets.includes(b.tg), dark: F && F.dark, inRect: F && player.x >= F.rect.x && player.x <= F.rect.x + F.rect.w && player.y >= F.rect.y && player.y <= F.rect.y + F.rect.h }; });
  ok('1a Z → 현장 보스전 시작(던전 방으로 이동 안 함, 맵 0 그대로)', r.field && r.phase === 'intro' && !r.on && r.map === 0 && r.inRect, JSON.stringify(r));
  ok('1b 포털은 소모됨 · 비연은 아직 숨겨져 있고 공격 대상 아님', r.portal === null && r.hidden && r.intro && !r.inT, JSON.stringify(r));
  ok('1c 어두워지는 중', r.dark > 0 && r.dark < 1, 'dark=' + (r.dark || 0).toFixed(2));
  ok('1d 아직 몬스터는 살아 있음(번개 전)', (await alive0()) === 363);
  await page.screenshot({ path: OUT + '/field_1_darkening.png' });

  // ── 2. 번개 ② (2.0초): 몬스터 전체 제거, 보상·처치 수 없음
  await page.waitForFunction(() => dungeon.field.did.wipe); await wait(120);   // 번개 ② 직후
  await page.screenshot({ path: OUT + '/field_2_lightning.png' });
  r = await page.evaluate(() => { const F = dungeon.field; return { alive: monsters.filter(m => !m.dg && m.map === 0 && !m.dead).length, flash: F.flash, bolts: F.bolts.length, removed: F.removed.length, inf: F.removed.every(m => m.respawn === Infinity), kinds: new Set(F.removed.map(m => m.king)).size,
    gold: state.gold - __g0.gold, exp: state.exp - __g0.exp, kills: JSON.stringify(state.kills) === __g0.kills, kk: JSON.stringify(state.kingKills) === __g0.kk, dark: F.dark }; });
  ok('2a 번개로 초원의 숲 몬스터 전체 제거(363 → 0, 구역왕 포함)', r.alive === 0 && r.removed === 363 && r.kinds === 2, JSON.stringify(r));
  ok('2b 번개 줄기 · 번쩍임 연출', r.bolts > 0, 'bolts=' + r.bolts + ' flash=' + r.flash.toFixed(2));
  ok('2c 제거는 처치가 아님: 골드·경험치·처치 수 변화 없음', r.gold === 0 && r.exp === 0 && r.kills && r.kk, JSON.stringify(r));
  ok('2d 아주 어두워짐', r.dark > .9, 'dark=' + r.dark.toFixed(2));

  // ── 3. 번개 ③ (3.0초) 비연 등장 → 3.8초 전투 시작
  await page.waitForFunction(() => dungeon.field.did.appear); await wait(150);   // 번개 ③ 직후
  await page.screenshot({ path: OUT + '/field_2b_appear.png' });
  r = await page.evaluate(() => { const b = dungeon.boss; return { hidden: b.hidden, intro: b.intro, st: b.st, inT: targets.includes(b.tg) }; });
  ok('3a 등장했지만(보임) 아직 공격·피격 불가', !r.hidden && r.intro && r.st === 'idle' && !r.inT, JSON.stringify(r));
  await wait(1100);   // t ≈ 4.25
  r = await page.evaluate(() => { const F = dungeon.field, b = dungeon.boss; return { phase: F.phase, intro: b.intro, inT: targets.includes(b.tg), alive: monsters.filter(m => !m.dg && m.map === 0 && !m.dead).length, bt: b.t }; });
  ok('3b 전투 시작: 비연이 공격 대상이 됨', r.phase === 'fight' && !r.intro && r.inT, JSON.stringify(r));
  ok('3c 전투 중 몬스터 리젠 없음(제거 후 4초 이상 지났는데 0마리)', r.alive === 0, JSON.stringify(r));
  await page.screenshot({ path: OUT + '/field_3_fight.png' });
  await wait(1500);
  r = await page.evaluate(() => { const b = dungeon.boss; return { st: b.st, last: b.last }; });
  ok('3d 비연 AI 작동(패턴을 골라 사용)', r.st !== 'idle' || r.last !== '', JSON.stringify(r));
  r = await page.evaluate(() => ({ alive: monsters.filter(m => !m.dg && m.map === 0 && !m.dead).length }));
  ok('3e 한참 지나도 리젠 없음', r.alive === 0);

  // ── 4. 전투 구역 가둠 · 폭풍의 눈 중앙 · 자동사냥
  r = await page.evaluate(() => { const F = dungeon.field, R = F.rect; player.x = R.x - 600; player.y = R.y + R.h + 500; return 1; });
  await wait(150);
  r = await page.evaluate(() => { const R = dungeon.field.rect; return { inx: player.x >= R.x + 24 - .01 && player.x <= R.x + R.w - 24 + .01, iny: player.y >= R.y + 24 - .01 && player.y <= R.y + R.h - 24 + .01 }; });
  ok('4a 전투 구역 밖으로 못 나감', r.inx && r.iny, JSON.stringify(r));
  r = await page.evaluate(() => { const b = dungeon.boss, F = dungeon.field, R = F.rect; b.slashCd = b.windCd = b.swoopCd = b.throwCd = 999; b.cd = 999; b.eyeCd = 0; return 1; });
  await wait(2800);
  r = await page.evaluate(() => { const b = dungeon.boss, c = eyeCenter(), R = dungeon.field.rect, g = biyeonGround(b); return { st: b.st, phase: b.eye && b.eye.phase, cx: Math.abs(c.x - (R.x + R.w / 2)) < 1 && Math.abs(c.y - (R.y + R.h / 2)) < 1, dBoss: Math.hypot(g.x - c.x, g.y - c.y) }; });
  ok('4b 폭풍의 눈: 중심이 전투 구역 한가운데, 비연이 그리로 이동', r.st === 'eye' && r.cx && r.dBoss < 120, JSON.stringify(r));
  await page.screenshot({ path: OUT + '/field_4_eye.png' });
  // 필살기 정리하고 자동사냥 확인
  await page.evaluate(() => { const b = dungeon.boss; biyeonEnd(b); b.eye = null; b.eyeCd = 999; b.slashCd = b.windCd = b.swoopCd = b.throwCd = 999; b.cd = 999; });
  r = await page.evaluate(() => { setAuto(true); flag = { x: player.x, y: player.y }; return 1; });
  await wait(500);
  r = await page.evaluate(() => ({ lock: lockTarget && lockTarget.boss === true }));
  ok('4c 자동사냥이 비연을 대상으로 고름', r.lock, JSON.stringify(r));
  await page.evaluate(() => setAuto(false));

  // ── 5. 비연 처치 → 보상 · 하늘 갬 · 몬스터 복귀
  const g1 = await page.evaluate(() => ({ gold: state.gold, exp: state.exp }));
  await page.evaluate(() => { const t = dungeon.boss.tg; t.hp = 1; damageMonster(t, 999); });
  await wait(300);
  r = await page.evaluate(() => { const F = dungeon.field; return { won: F.won, phase: F.phase, gold: state.gold, exp: state.exp, alive: monsters.filter(m => !m.dg && m.map === 0 && !m.dead).length }; });
  ok('5a 처치: 보상(골드·경험치) 지급', r.gold > g1.gold && r.exp >= g1.exp, JSON.stringify(r) + ' 전 ' + JSON.stringify(g1));
  ok('5b 처치 직후엔 아직 리젠 안 함(처치 연출이 끝날 때까지)', r.won && r.phase === 'fight' && r.alive === 0, JSON.stringify(r));
  await wait(1600);
  r = await page.evaluate(() => { const F = dungeon.field; return { phase: F && F.phase, boss: dungeon.boss, inT: targets.some(t => t.boss), hp: playerHp.cur === playerHp.max }; });
  ok('5c 하늘이 개기 시작: 보스 정리 · HP 가득', r.phase === 'out' && r.boss === null && !r.inT && r.hp, JSON.stringify(r));
  await wait(6500);
  r = await page.evaluate(() => ({ field: dungeon.field, alive: monsters.filter(m => !m.dg && m.map === 0 && !m.dead).length, total: monsters.filter(m => !m.dg && m.map === 0).length, king: monsters.filter(m => !m.dg && m.map === 0 && m.king && !m.dead).length }));
  ok('5d 어둠이 완전히 걷히고 초원의 숲 몬스터 전부 복귀(구역왕 포함)', r.field === null && r.alive === 363 && r.king === 3, JSON.stringify(r));
  await page.screenshot({ path: OUT + '/field_5_after.png' });
  // 복귀 후 다시 일반 포털을 탈 수 있음 / 다시 시작 가능
  await setup();
  r = await page.evaluate(() => { dungeonInteract(); return { f: !!dungeon.field }; });
  ok('5e 다시 포털을 타면 또 시작됨', r.f);

  // ── 6. 플레이어 쓰러짐 → 종료 (몬스터 복귀)
  await wait(4300);
  await page.evaluate(() => { hurtPlayer(playerHp.max); });
  await wait(1800);
  r = await page.evaluate(() => { const F = dungeon.field; return { phase: F && F.phase, boss: dungeon.boss, hp: playerHp.cur === playerHp.max }; });
  ok('6a 쓰러지면 비연이 물러나고 종료(HP 회복)', r.phase === 'out' && r.boss === null && r.hp, JSON.stringify(r));
  await wait(6500);
  r = await page.evaluate(() => ({ field: dungeon.field, alive: monsters.filter(m => !m.dg && m.map === 0 && !m.dead).length }));
  ok('6b 이후 몬스터 복귀', r.field === null && r.alive === 363, JSON.stringify(r));

  // ── 7. 보스전 중 귀환 → 종료
  await setup(); await page.evaluate(() => dungeonInteract());
  await wait(4300);
  await page.evaluate(() => { recall.on = true; recall.el = 0; recall.x = player.x; recall.y = player.y; finishRecall(); });
  r = await page.evaluate(() => { const F = dungeon.field; return { phase: F && F.phase, boss: dungeon.boss, nearShop: Math.hypot(player.x - SHOP.x, player.y - SHOP.y) < 200 }; });
  ok('7a 귀환하면 보스전 종료 + 상점으로 이동', r.phase === 'out' && r.boss === null && r.nearShop, JSON.stringify(r));
  await wait(6500);
  r = await page.evaluate(() => ({ field: dungeon.field, alive: monsters.filter(m => !m.dg && m.map === 0 && !m.dead).length }));
  ok('7b 이후 몬스터 복귀', r.field === null && r.alive === 363, JSON.stringify(r));

  // ── 8. 진행 중에는 다른 포털 못 탐 / inField=false 면 예전 던전
  await setup(); await page.evaluate(() => dungeonInteract());
  await wait(300);
  r = await page.evaluate(() => { dungeon.portals[0] = { x: player.x, y: player.y, zone: 0, born: performance.now() }; const used = dungeonInteract(); return { used, on: dungeon.on, p0: !!dungeon.portals[0], field: !!dungeon.field }; });
  ok('8a 보스전 중 다른 포털은 못 탐', !r.used && !r.on && r.p0 && r.field, JSON.stringify(r));
  await page.evaluate(() => { dungeon.portals[0] = null; fieldAbort('시험'); });
  await wait(6500);
  await page.evaluate(() => { SECRET_BOSS.inField = false; });
  await setup(); await page.evaluate(() => dungeonInteract());
  await wait(300);
  r = await page.evaluate(() => ({ on: dungeon.on, field: dungeon.field, map: mapNow(), mapCount: MAP_COUNT, boss: !!dungeon.boss, inRoom: player.x >= DG_ROOM.x && player.x <= DG_ROOM.x + DG_ROOM.w, alive: monsters.filter(m => !m.dg && m.map === 0 && !m.dead).length }));
  ok('8b inField=false: 예전처럼 던전 방으로 이동 · 현장 보스전 아님 · 몬스터 그대로', r.on && r.field === null && r.map === r.mapCount && r.boss && r.inRoom && r.alive === 363, JSON.stringify(r));

  ok('9 페이지 오류 0건', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(results.join('\n'));
  const fails = results.filter(x => x.startsWith('FAIL')).length;
  console.log(fails ? `\n${fails}개 실패` : '\n전부 통과');
  await browser.close(); process.exit(fails ? 1 : 0);
})();
