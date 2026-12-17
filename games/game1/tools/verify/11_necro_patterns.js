// 네크로맨서 새 패턴(망령의 손아귀 · 영혼 흡수) 검증 (Playwright). 게임 폴더에서 `python3 -m http.server 8765` 후: node tools/verify/11_necro_patterns.js
const { chromium } = require(process.env.PW_MODULE || 'playwright');
const OUT = process.env.OUT_DIR || '.';
(async () => {
  const browser = await chromium.launch();
  const res = []; const ok = (n, c, x = '') => res.push((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + x : ''));
  const page = await (await browser.newContext({ viewport: { width: 1100, height: 760 } })).newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await page.addInitScript(() => { localStorage.setItem('chars', JSON.stringify([{ id: 't1', name: '테스터', cls: 'knight', made: 1 }])); sessionStorage.setItem('activeChar', 't1'); });
  await page.goto(process.env.GAME_URL || 'http://localhost:8765/index.html'); await page.waitForTimeout(500);
  const wait = ms => page.waitForTimeout(ms), ev = (f, a) => page.evaluate(f, a);

  await ev(() => {
    playerHp.max = 60; playerHp.cur = 60; paintHp();
    const b = blockOrigin(5); player.x = b.x + 495; player.y = b.y + 560; camInit = false;
    necroSummon(); NECROMANCER.speed = 0;
  });
  await wait(300);
  let r = await ev(() => ({ n: monsters.includes(necromancer), g: graves.length, t: graves.every(g => g.t), map: mapNow() === necromancer.map }));
  ok('0 소환: 네크로맨서 등장 · 무덤 생김(몬스터 종류 기억)', r.n && r.g > 50 && r.t && r.map, JSON.stringify(r));
  await ev(() => { necroAtk.phase = null; necroAtk.cd = 999; necroAtk.t = 0; });   // 등장 연출 건너뜀 · 자동 패턴 정지(수동으로 시작)

  // ── 패턴 선택기
  r = await ev(() => { const c = { reap: 0, grip: 0, soul: 0 }; necroAtk.soulCd = 0; necroAtk.last = ''; for (let i = 0; i < 600; i++) c[necroPick()]++;
    player.rootT = 1; const rooted = new Set(); for (let i = 0; i < 100; i++) rooted.add(necroPick()); player.rootT = 0; return { c, rooted: [...rooted] }; });
  ok('1a 선택기: 세 패턴 모두 나옴', r.c.reap > 0 && r.c.grip > 0 && r.c.soul > 0, JSON.stringify(r.c));
  ok('1b 속박 중엔 수확·손아귀 안 나옴(연속기 방지)', r.rooted.every(k => k === 'soul'), JSON.stringify(r.rooted));

  // ── 망령의 손아귀: 가만히 서 있으면 속박
  await ev(() => { necroStart('grip'); });
  await wait(250);
  await page.screenshot({ path: OUT + '/necro_grip_wind.png' });
  await wait(1250);   // windup 1.35 직후
  r = await ev(() => ({ st: necroGrip.st, hit: necroGrip.hit, root: player.rootT, hp: playerHp.cur }));
  ok('2a 가만히 있으면 속박(이동 불가) · 피해 없음', r.hit && r.root > 0 && r.hp === 60, JSON.stringify(r));
  await page.screenshot({ path: OUT + '/necro_grip_hold.png' });
  const p0 = await ev(() => [player.x, player.y]);
  await page.keyboard.down('ArrowRight'); await wait(500); await page.keyboard.up('ArrowRight');
  await ev(() => { input.active = true; input.dx = 80; input.dy = 0; }); await wait(300); await ev(() => { input.dx = input.dy = 0; input.active = false; });
  const p1 = await ev(() => [player.x, player.y]);
  ok('2b 속박 중 방향키·조이스틱 이동 안 됨', Math.abs(p1[0] - p0[0]) < .5 && Math.abs(p1[1] - p0[1]) < .5, JSON.stringify([p0, p1]));
  await ev(() => { player.rootT = .05; });
  await wait(300);
  r = await ev(() => ({ imm: player.rootImmune > 0 })); ok('2c 풀린 뒤 면역 시간', r.imm);
  await page.keyboard.down('ArrowRight'); await wait(400); await page.keyboard.up('ArrowRight');
  const p2 = await ev(() => player.x); ok('2d 풀린 뒤 다시 이동 가능', p2 - p1[0] > 20, 'dx=' + (p2 - p1[0]).toFixed(0));

  // ── 손아귀: 고정 뒤 비켜서면 피함
  await ev(() => { player.rootImmune = 0; necroAtk.phase = null; necroGrip.st = null; necroStart('grip'); });
  await wait(800);   // 따라오는 구간(0.55초)이 끝나 고정된 뒤
  const gx = await ev(() => necroGrip.x);
  await ev(() => { player.x += 200; }); await wait(700);
  r = await ev(() => ({ fixed: Math.abs(necroGrip.x - 0) > 0, hit: necroGrip.hit, root: player.rootT, gx: necroGrip.x }));
  ok('3 고정된 장판에서 벗어나면 피함', !r.hit && r.root === 0 && Math.abs(r.gx - gx) < 1, JSON.stringify(r));
  await wait(1200); await ev(() => { necroAtk.phase = null; });

  // ── 영혼 흡수
  await ev(() => { necroAtk.soulCd = 0; necroAtk.phase = null; necroSouls.length = 0; necroStart('soul'); });
  await wait(300);
  await page.screenshot({ path: OUT + '/necro_soul_omen.png' });
  r = await ev(() => { const z = zoom;
    return necroSouls.map(s => ({ sx: (s.x - camX) * z, sy: (s.y - camY) * z, d: Math.hypot(s.x - player.x, s.y - player.y), own: s.own, st: s.st, vw, vh, uiH })); });
  ok('4a 망자 3마리 예고 · 전부 화면 안(하단 UI 제외) · 거리 범위', r.length === 3 && r.every(s => s.sx > 0 && s.sx < s.vw && s.sy > 0 && s.sy < s.vh - s.uiH && s.d >= 90 && s.d <= 520), JSON.stringify(r.map(s => [Math.round(s.sx), Math.round(s.sy), Math.round(s.d), s.own])));
  ok('4b 기존 무덤에서 깨어남', r.every(s => !s.own));
  await wait(2000);
  r = await ev(() => ({ n: necroSouls.filter(s => targets.includes(s)).length, inMon: monsters.some(m => m.soul) }));
  ok('4c 깨어난 망자는 targets 에만(monsters 아님)', r.n === 3 && !r.inMon, JSON.stringify(r));
  await page.screenshot({ path: OUT + '/necro_soul_idle.png' });

  // 두 번 때려 처치 → 흡수 안 됨
  r = await ev(() => { const s = necroSouls[0]; player.x = s.x - 20; player.y = s.y; lockTarget = null; const hp0 = necromancer.hp;
    attackNearest(); const mid = s.hp; atkTimer = 0; lockTarget = s; attackNearest();
    return { mid, dead: s.dead, st: s.st, inT: targets.includes(s) }; });
  ok('4d 기본공격 2번에 처치 · targets 에서 제거', r.mid === 1 && r.dead && r.st === 'dying' && !r.inT, JSON.stringify(r));

  // 제한 시간 초과 → 흡수 → 회복 (무적 해제 상태로)
  await ev(() => { necromancer.invincible = false; necromancer.hp = necromancer.maxHp * .5; player.x += 0; });
  await page.screenshot({ path: OUT + '/necro_soul_expire.png' });
  await wait(2400);
  await page.screenshot({ path: OUT + '/necro_soul_wisp.png' });
  await wait(3500);
  r = await ev(() => ({ ratio: necromancer.hp / necromancer.maxHp, left: necroSouls.length }));
  ok('4e 못 잡은 망자 2마리 흡수 → 체력 +10% (50% → 60%)', Math.abs(r.ratio - .6) < .005 && r.left === 0, JSON.stringify(r));

  // 자동사냥이 망자를 우선
  await ev(() => { necromancer.invincible = true; necroAtk.soulCd = 0; necroAtk.phase = null; setAuto(true); flag = { x: player.x, y: player.y }; necroStart('soul'); });
  await wait(2600);
  r = await ev(() => ({ soul: !!(lockTarget && lockTarget.soul) })); ok('5 자동사냥이 망자를 우선 대상으로 삼음', r.soul);
  await ev(() => setAuto(false));

  // ── 정리: 플레이어 사망/처치 시 패턴 해제
  await ev(() => { necroClear(); necroAtk.phase = null; necroAtk.soulCd = 0; necroStart('soul'); player.rootT = 2; necroGrip.st = 'hold'; necromancer.invincible = false; damageMonster(necromancer, 1e18); });
  r = await ev(() => ({ souls: necroSouls.length, root: player.rootT, grip: necroGrip.st, tl: targets.some(t => t.soul) }));
  ok('6 네크로맨서 처치 → 속박·망자 전부 해제', r.souls === 0 && r.root === 0 && !r.grip && !r.tl, JSON.stringify(r));

  // ── 자연 진행 (패턴 자동 반복, 오류 없는지)
  await ev(() => { necromancer.dead = false; necromancer.hp = necromancer.maxHp; necromancer.invincible = true; NECROMANCER.speed = 105; necroAtk.cd = 0; necroAtk.phase = null; necroAtk.soulCd = 0; playerHp.cur = 60; });
  const seen = new Set(); for (let i = 0; i < 70; i++) { await wait(300); const k = await ev(() => { playerHp.cur = 60; return necroAtk.last; }); if (k) seen.add(k); }
  ok('7 자동 진행 21초: 세 패턴이 자연스럽게 나옴', seen.size === 3, [...seen].join(','));
  ok('8 콘솔 오류 0건', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(res.join('\n')); await browser.close(); process.exit(res.some(x => x.startsWith('FAIL')) ? 1 : 0);
})();
