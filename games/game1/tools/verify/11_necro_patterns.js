// 네크로맨서 검증 (Playwright): 상시 무적 삭제 · 새 스킬(장송의 일격 · 속박) 동작.
// 게임 폴더에서 `python3 -m http.server 8765` 후: node tools/verify/11_necro_patterns.js
const { chromium } = require(process.env.PW_MODULE || 'playwright');
(async () => {
  const browser = await chromium.launch();
  const res = []; const ok = (n, c, x = '') => res.push((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + x : ''));
  const page = await (await browser.newContext({ viewport: { width: 1100, height: 760 } })).newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });   // 없는 효과음 파일(404)은 무시 — 옛 소리로 대체됨
  await page.addInitScript(() => { localStorage.setItem('chars', JSON.stringify([{ id: 't1', name: '테스터', cls: 'knight', made: 1 }])); sessionStorage.setItem('activeChar', 't1'); });
  await page.goto(process.env.GAME_URL || 'http://localhost:8765/index.html'); await page.waitForTimeout(500);
  const wait = ms => page.waitForTimeout(ms), ev = (f, a) => page.evaluate(f, a);

  await ev(() => {
    playerHp.max = 60; playerHp.cur = 60; paintHp();
    const b = blockOrigin(5); player.x = b.x + 495; player.y = b.y + 560; camInit = false;
    necroSummon(); NECROMANCER.speed = 0;
  });
  await wait(300);
  let r = await ev(() => ({ n: monsters.includes(necromancer), g: graves.length, map: mapNow() === necromancer.map, inv: necromancer.invincible, cfg: 'invincible' in NECROMANCER }));
  ok('0 소환: 등장 · 무덤 · 무적 아님', r.n && r.g > 50 && r.map && !r.inv && !r.cfg, JSON.stringify(r));
  r = await ev(() => { const h0 = necromancer.hp; damageMonster(necromancer, 1000); const d = h0 - necromancer.hp; necromancer.hp = necromancer.maxHp; return d; });
  ok('1 피해가 들어감(무적 아님)', r === 1000, String(r));

  // 등장 연출이 끝날 때까지
  await wait(4700);
  r = await ev(() => ({ phase: necroAtk.phase }));
  ok('2 등장 연출 끝남', r.phase === null, JSON.stringify(r));
  await ev(() => { necroAtk.weakCd = 999; necroAtk.rotCd = 999; });   // 쇠약 · 부패는 아래 11a~d 에서 따로 검증 (앞 테스트에 끼어들지 않게)

  // ① 장송의 일격 — 범위 밖에서는 안 씀
  await ev(() => { necroAtk.cd = 0; necroAtk.strikeCd = 0; necroAtk.bindCd = 999; player.x = necromancer.x + 400; player.y = necromancer.y; });
  await wait(400);
  r = await ev(() => necroAtk.phase);
  ok('3 range 밖(400px)에서는 일격을 안 씀', r === null, String(r));

  // 다가오면 발동 → 조준 고정 뒤 옆으로 피하면 안 맞음
  await ev(() => { necroAtk.cd = 0; player.x = necromancer.x + 120; player.y = necromancer.y; });
  await wait(150);
  r = await ev(() => necroAtk.phase);
  ok('4 range 안(120px)으로 다가오면 장송의 일격 발동', r === 'strike', String(r));
  await wait(550);   // aimLock(.55) 지남
  await ev(() => { player.x = necromancer.x - 120; });   // 반대편(부채꼴 밖)
  await wait(900);
  r = await ev(() => playerHp.cur);
  ok('5 방향 고정 뒤 부채꼴 밖으로 피하면 피해 없음', r === 60, String(r));

  // 부채꼴 안에서 맞으면 피해
  await ev(() => { necroAtk.phase = null; necroAtk.cd = 0; necroAtk.strikeCd = 0; player.x = necromancer.x + 120; player.y = necromancer.y; });
  await wait(1900);
  r = await ev(() => ({ hp: playerHp.cur, phase: necroAtk.phase }));
  ok('6 부채꼴 안에서 맞으면 HP 1칸 감소', r.hp === 59, JSON.stringify(r));

  // ② 속박 — 즉시 묶임 → 방향키 연타로 해제
  await ev(() => { playerHp.cur = 60; paintHp(); necroAtk.phase = null; necroAtk.cd = 0; necroAtk.strikeCd = 999; necroAtk.bindCd = 0; player.x = necromancer.x + 400; player.y = necromancer.y; });
  await wait(1100);   // 예고(.6) 뒤 사슬이 솟음
  r = await ev(() => ({ st: necroBind.st, root: player.rootT, phase: necroAtk.phase }));
  ok('7 속박: 예고 후 즉시 묶임(rootT > 0)', r.st === 'hold' && r.root > 0, JSON.stringify(r));
  const p0 = await ev(() => ({ x: player.x, y: player.y }));
  await page.keyboard.down('ArrowRight'); await wait(400); await page.keyboard.up('ArrowRight');
  r = await ev(p => ({ moved: Math.hypot(player.x - p.x, player.y - p.y) }), p0);
  ok('8 묶인 동안 이동 불가', r.moved < 1, JSON.stringify(r));
  for (let i = 0; i < 16; i++) { await page.keyboard.press(i % 2 ? 'ArrowLeft' : 'ArrowRight'); await wait(30); }
  r = await ev(() => ({ root: player.rootT, imm: player.rootImmune, hp: playerHp.cur, st: necroBind.st }));
  ok('9 방향키 연타(need)로 해제 · 피해 없음 · 면역 시작', r.root === 0 && r.imm > 0 && r.hp === 60 && r.st === 'break', JSON.stringify(r));
  await wait(1900);
  r = await ev(() => player.rootImmune);
  ok('10 면역 시간 지나면 다시 걸릴 수 있음', r === 0, String(r));

  // 시간 초과 → 사슬이 조여 피해
  await ev(() => { NECROMANCER.bind.maxTime = .5; necroAtk.phase = null; necroAtk.cd = 0; necroAtk.bindCd = 0; necroBind.st = null; player.x = necromancer.x + 400; player.y = necromancer.y; });
  await wait(2200);
  r = await ev(() => ({ root: player.rootT, hp: playerHp.cur }));
  ok('11 못 풀면 시간 초과 → 풀리고 HP 1칸 감소', r.root === 0 && r.hp === 59, JSON.stringify(r));

  // ③ 쇠약 — 공격력 50% 감소, 지속 시간 없음
  await ev(() => { necroAtk.phase = null; necroAtk.cd = 0; necroAtk.strikeCd = 999; necroAtk.bindCd = 999; necroAtk.rotCd = 999; necroAtk.weakCd = 0; player.x = necromancer.x + 400; player.y = necromancer.y; window.__atk0 = atkPower(); });
  await wait(1900);
  r = await ev(() => ({ w: player.curseWeak, a0: window.__atk0, a1: atkPower() }));
  ok('11a 쇠약: 저주가 걸리고 공격력이 절반으로', r.w && r.a1 === Math.max(1, Math.floor(r.a0 * .5)), JSON.stringify(r));
  await wait(7000);
  r = await ev(() => ({ w: player.curseWeak, a1: atkPower(), ph: necroAtk.phase }));
  ok('11b 쇠약: 7초가 지나도 안 풀림(지속 시간 없음) · 다시 걸지 않음', r.w && r.ph === null, JSON.stringify(r));

  // ④ 부패 — 지속 피해, 체력 1칸 밑으로 안 내려감
  await ev(() => { NECROMANCER.rot.interval = .4; playerHp.cur = 4; paintHp(); necroAtk.phase = null; necroAtk.cd = 0; necroAtk.rotCd = 0; });
  await wait(1900);
  r = await ev(() => ({ rot: player.curseRot, hp: playerHp.cur }));
  ok('11c 부패: 저주가 걸리고 지속 피해로 HP 감소', r.rot && r.hp < 4, JSON.stringify(r));
  await wait(3500);
  r = await ev(() => ({ rot: player.curseRot, hp: playerHp.cur, dead: pdeath.on }));
  ok('11d 부패: HP 가 1칸에서 멈춤(죽지 않음) · 계속 걸려 있음', r.rot && r.hp === 1 && !r.dead, JSON.stringify(r));

  // 처치 → 스킬 상태 정리
  await ev(() => { NECROMANCER.bind.maxTime = 5; necroAtk.bindCd = 0; necroAtk.cd = 0; necroAtk.phase = null; necroBind.st = null; player.rootImmune = 0; });
  await wait(1100);
  r = await ev(() => { const bound = player.rootT > 0; necromancer.hp = 500; damageMonster(necromancer, 99999); return { bound, alive: monsters.includes(necromancer), root: player.rootT, st: necroBind.st }; });
  ok('12 묶인 채 처치 → 소멸 · 속박 해제', r.bound && !r.alive && r.root === 0 && r.st === null, JSON.stringify(r));
  r = await ev(() => ({ w: player.curseWeak, rot: player.curseRot, a: atkPower(), a0: window.__atk0 }));
  ok('12b 처치하면 쇠약 · 부패도 해제(공격력 복구)', !r.w && !r.rot && r.a === r.a0, JSON.stringify(r));
  await wait(300);
  ok('13 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '));

  console.log(res.join('\n')); await browser.close();
  process.exit(res.some(l => l.startsWith('FAIL')) ? 1 : 0);
})();
