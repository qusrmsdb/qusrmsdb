// 비연의 종(초원의 숲 몬스터 처치 -> 낮은 확률로 종 소환 -> Z 로 울리면 비연 출현) 자동 검증 (Playwright + Chromium).
// 게임 폴더에서 `python3 -m http.server 8765` 를 띄운 뒤:  node tools/verify/9_bell.js   (playwright 가 없으면 PW_MODULE=경로, 주소는 GAME_URL, 스크린샷 폴더는 OUT_DIR)
// 확인: 처치 확률 · 맵/구역 범위 · 한 번에 하나 · 던전 몬스터/보스 제외 · 종 위치(초원의 숲 구역 안) · 먼 곳 Z 무반응 · 가까이서 Z -> 울림 -> 비연 현장 보스전 시작 · 종 소멸 · 기존 3구역 포털 보존 · 비활성화 스위치 · 오류 0건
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

  // 몬스터 처치를 흉내 내는 헬퍼: 지정한 몬스터에 대해 bellKill 만 호출 (combat.js 가 처치 때 부르는 그 함수)
  const killsWith = (rate, king, mapIdx, n) => page.evaluate(([rate, king, mapIdx, n]) => {
    BIYEON_BELL.dropRate = rate; BIYEON_BELL.kingRate = rate;
    const m = monsters.find(x => !x.dg && x.map === mapIdx && !!x.king === king);
    let spawned = 0;
    for (let i = 0; i < n; i++) { bell = null; bellKill(m); if (bell) spawned++; }
    bell = null; return spawned;
  }, [rate, king, mapIdx, n]);

  // 0. 확률
  ok('0a 확률 0 이면 종이 안 나옴', (await killsWith(0, false, 0, 200)) === 0);
  ok('0b 확률 1 이면 항상 나옴', (await killsWith(1, false, 0, 50)) === 50);
  ok('0c 구역왕도 굴림', (await killsWith(1, true, 0, 10)) === 10);
  ok('0d 다른 맵(고블린 동굴) 몬스터를 잡아도 안 나옴', (await killsWith(1, false, 1, 50)) === 0);
  const r2 = await killsWith(.02, false, 0, 20000);
  ok('0e 기본 확률 2% 근처(20000회 중 300~500)', r2 > 300 && r2 < 500, 'spawned=' + r2);

  let r;
  r = await page.evaluate(() => { BIYEON_BELL.dropRate = 1; const m = monsters.find(x => !x.dg && x.map === 0); bell = null; m.dg = true; bellKill(m); const a = !!bell; m.dg = false; bell = null; m.boss = true; bellKill(m); const b = !!bell; m.boss = false; return { a, b }; });
  ok('0f 던전 몬스터·보스는 종을 못 냄', !r.a && !r.b, JSON.stringify(r));

  // 1. 위치: 초원의 숲 구역 3개 중 하나의 안쪽
  r = await page.evaluate(() => {
    BIYEON_BELL.dropRate = 1; let bad = 0; const zs = new Set();
    for (let i = 0; i < 300; i++) {
      bell = null; bellKill(monsters.find(x => !x.dg && x.map === 0));
      const b = blockOrigin(bell.zone), E = BIYEON_BELL.edge; zs.add(bell.zone);
      if (!(bell.zone >= 0 && bell.zone <= 2 && bell.x >= b.x + E && bell.x <= b.x + BLOCK - E && bell.y >= b.y + E && bell.y <= b.y + BLOCK - E && mapAt(bell.x) === 0)) bad++;
    }
    bell = null; return { bad, zones: [...zs].sort() };
  });
  ok('1 종 위치: 300번 모두 초원의 숲 1~3구역 안쪽, 3개 구역 다 나옴', r.bad === 0 && r.zones.length === 3, JSON.stringify(r));

  // 2. 한 번에 하나만
  r = await page.evaluate(() => { BIYEON_BELL.dropRate = 1; bell = null; bellKill(monsters.find(x => !x.dg && x.map === 0)); const first = bell; bellKill(monsters.find(x => !x.dg && x.map === 0)); return { same: bell === first }; });
  ok('2 종이 있는 동안은 새 종이 안 나옴(위치 유지)', r.same);

  // 3. 실제 전투 경로: 슬라임 1마리를 실제로 죽여 combat.js -> bellKill 연결 확인
  r = await page.evaluate(() => {
    BIYEON_BELL.dropRate = 1; bell = null;
    const m = monsters.find(x => !x.dg && x.map === 0 && !x.king && !x.dead);
    player.x = m.x + 10; player.y = m.y; camInit = false;
    damageMonster(m, 1e12);
    return { dead: m.dead, bell: !!bell };
  });
  ok('3 실제로 몬스터를 처치하면 종이 소환됨(combat.js 연결)', r.dead && r.bell, JSON.stringify(r));

  // 4. 먼 곳에서 Z -> 반응 없음 / 가까이서 Z -> 울림
  await page.evaluate(() => { BIYEON_BELL.dropRate = 0; bell = { x: player.x + 600, y: player.y, zone: 0, map: 0, born: performance.now(), ringing: false, rt: 0 }; });
  await page.keyboard.down('KeyZ'); await page.keyboard.up('KeyZ'); await wait(150);
  r = await page.evaluate(() => ({ ringing: bell && bell.ringing }));
  ok('4a 멀리서 Z 는 종을 못 울림', r.ringing === false, JSON.stringify(r));
  await page.evaluate(() => { const g = monsters.filter(m => !m.dg && m.map === 0); g.forEach(m => { m.dead = true; m.respawn = Infinity; }); bell.x = player.x + 30; bell.y = player.y; });   // 구경하기 쉽게 주변 몬스터는 치워 둠(공격 방지)
  await wait(100); await page.screenshot({ path: OUT + '/bell_1_idle.png' });
  await page.evaluate(() => { dungeon.portals[2] = { x: player.x - 400, y: player.y, zone: 2, born: performance.now() }; window.__oldPortal = dungeon.portals[2]; });   // 원래 열려 있던 3구역 포털이 있어도 보존되는지
  await page.keyboard.down('KeyZ'); await page.keyboard.up('KeyZ'); await wait(500);
  r = await page.evaluate(() => ({ ringing: bell && bell.ringing, rt: bell && bell.rt, field: !!dungeon.field }));
  ok('4b 가까이서 Z -> 울리는 중(아직 비연은 안 나옴)', r.ringing === true && r.rt > 0 && !r.field, JSON.stringify(r));
  await page.screenshot({ path: OUT + '/bell_2_ringing.png' });

  // 5. 울림이 끝나면 비연 현장 보스전 시작 + 종 소멸 + 기존 포털 보존
  await page.waitForFunction(() => !!dungeon.field, null, { timeout: 5000 }); await wait(300);
  r = await page.evaluate(() => { const F = dungeon.field; return { bell: bell, phase: F.phase, map: F.map, on: dungeon.on, fullMap: F.rect.w > 3000, portalKept: dungeon.portals[2] === window.__oldPortal, boss: !!dungeon.boss, inMap: mapNow() }; });
  ok('5a 종이 사라지고 비연 현장 보스전이 시작(3구역 포털과 같은 흐름)', r.bell === null && r.phase === 'intro' && r.map === 0 && !r.on && r.boss && r.inMap === 0, JSON.stringify(r));
  ok('5b 원래 열려 있던 3구역 포털은 그대로 보존', r.portalKept);
  await wait(800); await page.screenshot({ path: OUT + '/bell_3_dark.png' });
  await page.waitForFunction(() => dungeon.field && dungeon.field.did && dungeon.field.did.appear, null, { timeout: 6000 }); await wait(300);
  await page.screenshot({ path: OUT + '/bell_4_biyeon.png' });
  r = await page.evaluate(() => ({ hidden: dungeon.boss.hidden, phase: dungeon.field.phase }));
  ok('5c 연출 진행 후 비연 등장', r.hidden === false, JSON.stringify(r));

  // 6. 보스전 중에는 종이 새로 안 나오고, 보스전이 끝난 뒤 다시 나올 수 있음
  r = await page.evaluate(() => { BIYEON_BELL.dropRate = 1; bell = null; bellKill(monsters.find(x => !x.dg && x.map === 0)); return { bell: !!bell }; });
  ok('6a 비연 보스전 중에는 종이 안 나옴', !r.bell);
  await page.evaluate(() => { fieldAbort('시험'); }); await page.waitForFunction(() => !dungeon.field, null, { timeout: 8000 });
  r = await page.evaluate(() => { bell = null; bellKill(monsters.find(x => !x.dg && x.map === 0)); const b = !!bell; bell = null; return b; });
  ok('6b 보스전이 끝나면 다시 종이 나올 수 있음', r);

  // 7. 스위치
  r = await page.evaluate(() => { BIYEON_BELL.enabled = false; BIYEON_BELL.dropRate = 1; bell = null; bellKill(monsters.find(x => !x.dg && x.map === 0)); const a = !!bell; BIYEON_BELL.enabled = true; return a; });
  ok('7 enabled:false 면 종이 안 나옴', !r);

  // 8. 터치 탭 보조
  r = await page.evaluate(() => { bell = { x: player.x + 20, y: player.y, zone: 0, map: 0, born: performance.now(), ringing: false, rt: 0 }; const a = bellTapAt(player.x + 20, player.y - 40); return { a, ringing: bell.ringing }; });
  ok('8 터치: 종을 탭하면 울림', r.a && r.ringing, JSON.stringify(r));
  await page.evaluate(() => { bell = null; });

  ok('9 콘솔/페이지 오류 0건', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(results.join('\n'));
  await browser.close();
  process.exit(results.some(x => x.startsWith('FAIL')) ? 1 : 0);
})();
