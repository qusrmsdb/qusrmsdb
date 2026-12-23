// 네크로맨서 「헬 게이트」 검증 (Playwright): 체력 90% 미만 → 마법진 → 칸이 시계 방향으로 켜짐 → 스틱스 강 이동.
// 게임 폴더에서 `python3 -m http.server 8765` 후: node tools/verify/12_necro_hellgate.js
const { chromium } = require(process.env.PW_MODULE || 'playwright');
(async () => {
  const browser = await chromium.launch();
  const res = []; const ok = (n, c, x = '') => res.push((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + x : ''));
  const page = await (await browser.newContext({ viewport: { width: 1100, height: 760 } })).newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await page.addInitScript(() => { localStorage.setItem('chars', JSON.stringify([{ id: 't1', name: '테스터', cls: 'knight', made: 1 }])); sessionStorage.setItem('activeChar', 't1'); });
  await page.goto(process.env.GAME_URL || 'http://localhost:8765/index.html'); await page.waitForTimeout(500);
  const wait = ms => page.waitForTimeout(ms), ev = (f, a) => page.evaluate(f, a);

  await ev(() => {
    playerHp.max = 60; playerHp.cur = 60; paintHp();
    const b = blockOrigin(5); player.x = b.x + 495; player.y = b.y + 560; camInit = false;
    necroSummon(); NECROMANCER.speed = 0;
    NECROMANCER.hellgate.appear = .4; NECROMANCER.hellgate.segSec = .25; NECROMANCER.hellgate.hold = .4;   // 시험용으로 빠르게
  });
  await wait(4800);   // 등장 연출 끝날 때까지
  await ev(() => { necroAtk.cd = 999; necroAtk.strikeCd = necroAtk.bindCd = necroAtk.weakCd = necroAtk.rotCd = 999; });   // 다른 스킬이 끼어들지 않게

  let r = await ev(() => ({ st: hellGate.st, fired: hellGate.fired }));
  ok('1 체력 가득이면 안 나옴', r.st === null && !r.fired, JSON.stringify(r));
  await ev(() => { necromancer.hp = necromancer.maxHp * .905; });
  await wait(300);
  r = await ev(() => ({ st: hellGate.st, fired: hellGate.fired }));
  ok('2 체력 90.5% 에서도 안 나옴', r.st === null && !r.fired, JSON.stringify(r));

  await ev(() => { necromancer.hp = necromancer.maxHp * .89; });
  await wait(250);
  r = await ev(() => ({ st: hellGate.st, fired: hellGate.fired, phase: necroAtk.phase, far: Math.hypot(necromancer.x - (playRect().x + playRect().w / 2), necromancer.y - (playRect().y + playRect().h / 2)) }));
  ok('3a 90% 미만 → 네크로맨서가 맵 한가운데로 이동 시작(아직 마법진 없음)', r.st === 'move' && r.fired && r.phase === 'gate' && r.far > 50, JSON.stringify(r));
  for (let i = 0; i < 40 && (await ev(() => hellGate.st)) === 'move'; i++) await wait(100);
  r = await ev(() => ({ st: hellGate.st, lit: hellGate.lit, pose: necroPose(), amt: hgKneelAmt() }));
  ok('3k 도착하면 바로 시전하지 않고 무릎을 꿇음(마법진 아직 없음)', r.st === 'kneel' && r.lit === 0, JSON.stringify(r));
  await wait(700); r = await ev(() => ({ pose: necroPose() }));
  ok('3l 무릎 꿇은 자세(서 있지 않음)', r.pose < .3, JSON.stringify(r));
  await page.screenshot({ path: '/tmp/hg_kneel.png' });
  for (let i = 0; i < 40 && (await ev(() => hellGate.st)) === 'kneel'; i++) await wait(100);
  r = await ev(() => { const pr = playRect(); return { st: hellGate.st, dx: Math.round(necromancer.x - (pr.x + pr.w / 2)), dy: Math.round(necromancer.y - (pr.y + pr.h / 2)), cx: hellGate.x === necromancer.x, R: NECROMANCER.hellgate.radius }; });
  ok('3 도착 뒤 한가운데에서 마법진 시작(반지름 760)', r.st === 'cast' && r.dx === 0 && r.dy === 0 && r.cx && r.R === 900, JSON.stringify(r));

  r = await ev(() => ({ t: zoomTarget, z: zoom }));
  ok('3b 발동하면 화면 배율 50%', Math.abs(r.t - .5) < 1e-6 && r.z < .9, JSON.stringify(r));
  // 칸이 순서대로(시계 방향) 늘어나는지: 0 → N 으로 증가만 해야 함
  const seen = [];
  for (let i = 0; i < 14; i++) { seen.push(await ev(() => hellGate.lit)); await wait(150); }
  const mono = seen.every((v, i) => i === 0 || v >= seen[i - 1]);
  ok('4 칸이 하나씩 늘어남(되돌아가지 않음)', mono && seen.some(v => v > 0 && v < 10), seen.join(','));
  const shot = await ev(() => hellGate.st);
  if (shot === 'cast' || shot === 'open') await page.screenshot({ path: '/tmp/hg_mid.png' });

  // 이동
  for (let i = 0; i < 120 && !(await ev(() => inSurface())); i++) await wait(150);
  r = await ev(() => ({ surf: inSurface(), st: hellGate.st, atMap: mapNow() }));
  ok('5 전부 켜지면 스틱스 강(지상)으로 이동', r.surf && r.st === null, JSON.stringify(r));
  await wait(1500);
  r = await ev(() => ({ t: zoomTarget, z: zoom })); ok('5b 이동 뒤 배율 100% 복귀', r.t === 1 && Math.abs(r.z - 1) < .02, JSON.stringify(r));
  r = await ev(() => ({ vanished: !monsters.includes(necromancer), curse: player.curseWeak || player.curseRot, root: player.rootT }));
  ok('6 이동 뒤 네크로맨서 소멸 · 저주/속박 정리', r.vanished && !r.curse && r.root === 0, JSON.stringify(r));
  await page.screenshot({ path: '/tmp/hg_after.png' });

  // 다시 소환하면 또 발동 가능
  await ev(() => { const b = blockOrigin(5); player.x = b.x + 495; player.y = b.y + 560; camInit = false; necroSummon(); });
  r = await ev(() => hellGate.fired);
  ok('7 다시 소환하면 헬 게이트 다시 사용 가능', r === false, String(r));

  // 처치하면 마법진 취소
  await wait(4800);
  await ev(() => { necroAtk.cd = 999; necromancer.hp = necromancer.maxHp * .5; });
  await wait(300);
  r = await ev(() => hellGate.st); ok('8a 두 번째 발동', r === 'cast', String(r));
  await ev(() => { necroKilled(necromancer); });
  r = await ev(() => hellGate.st); ok('8b 처치하면 마법진이 사라짐', r === null, String(r));
  r = await ev(() => zoomTarget); ok('8c 처치해도 배율 100% 복귀', r === 1, String(r));

  // escape 모드: 마법진 밖이면 안 끌려감
  await ev(() => { const b = blockOrigin(5); player.x = b.x + 495; player.y = b.y + 560; camInit = false; necroSummon(); NECROMANCER.hellgate.escape = true; });
  await wait(4800);
  await ev(() => { necroAtk.cd = 999; necromancer.hp = necromancer.maxHp * .5; });
  await wait(300);
  await ev(() => { player.x += 700; });   // 마법진 밖으로
  for (let i = 0; i < 20 && (await ev(() => hellGate.st)); i++) await wait(150);
  r = await ev(() => ({ surf: inSurface(), st: hellGate.st }));
  ok('9 escape=true: 밖에 있으면 이동 안 함', !r.surf && r.st === null, JSON.stringify(r));

  ok('10 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(res.join('\n')); await browser.close();
  process.exit(res.some(x => x.startsWith('FAIL')) ? 1 : 0);
})();
