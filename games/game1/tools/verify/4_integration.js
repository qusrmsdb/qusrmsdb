// 브라우저 자동 검증 (Playwright + Chromium). 게임 폴더에서 `python3 -m http.server 8765` 를 띄운 뒤:
//   node tools/verify/4_integration.js      (playwright 가 전역/로컬에 없으면 PW_MODULE=경로 지정, 주소는 GAME_URL, 스크린샷 폴더는 OUT_DIR)
// 게임 실행에는 필요 없는 개발용 파일. 자세한 설명은 README 「9. 작업 기록」 3차.
const { chromium } = require(process.env.PW_MODULE || 'playwright');
(async () => {
  const browser = await chromium.launch();
  const results = []; const ok = (n, c, extra='') => results.push((c ? 'PASS ' : 'FAIL ') + n + (extra ? '  ' + extra : ''));
  for (const fx of [true, false]) {
    const ctx = await browser.newContext({ viewport: { width: 1000, height: 700 } });
    const page = await ctx.newPage();
    const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await page.goto((process.env.GAME_URL || 'http://localhost:8765/index.html')); await page.waitForTimeout(300);
    await page.evaluate((fx) => {
      setSkillFx(fx);
      state.lvl = 140; STORM_BLADE.procChance = 1; SKILL.procChance = 1; SKILL.cooldown = 0.3;
      const m = monsters[60]; player.x = m.x - 40; player.y = m.y; player.dir = 0;
      window.__hp0 = monsters.filter(x => !x.dead).reduce((a, x) => a + x.hp, 0);
    }, fx);
    await page.waitForTimeout(3500);
    const r = await page.evaluate(() => ({ stormLv: storm.tier.lv, stormR: storm.tier.radius, swords: swords.length, hp1: monsters.filter(x => !x.dead).reduce((a, x) => a + x.hp, 0), hp0: window.__hp0, gold: state.gold, kills: state.kills.reduce((a, b) => a + b, 0), rsTier: skillTier().lv }));
    ok(`F(fx=${fx}) 자연 발동 후 Storm Lv.4(반경 330), Rising Slash Lv.4`, r.stormLv === 4 && r.stormR === 330 && r.rsTier === 4, JSON.stringify(r));
    const cast = await page.evaluate(() => { skillCd = 0; swords.length = 0; castSkill({ x: 1, y: 0 }); return swords.length; });
    ok(`F(fx=${fx}) Rising Slash Lv.4 시전 직후 칼 개수`, fx ? cast === 25 : cast === 0, 'swords=' + cast + (fx ? ' (기대 5×5=25)' : ' (기대 0)'));
    ok(`F(fx=${fx}) 피해/처치 발생(몬스터 처치 ${r.kills}마리)`, r.kills > 0 || r.hp1 < r.hp0);
    ok(`F(fx=${fx}) 콘솔/페이지 오류 0건`, errs.length === 0, errs.join('|'));
    await ctx.close();
  }
  // 저장 호환: 옛 저장(lvl, inv 7칸, skillFx 등)으로 시작해도 오류 없이 동작
  {
    const ctx = await browser.newContext(); const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.addInitScript(() => { if (!sessionStorage.s) { sessionStorage.s = 1; localStorage.setItem('lvl', '75'); localStorage.setItem('gold', '12345'); localStorage.setItem('skillFx', '0'); localStorage.setItem('rsSnd', '3'); localStorage.setItem('inv', JSON.stringify(Array.from({ length: 7 }, (_, i) => ({ id: ['sword_old', 'sword_copper', 'sword_iron', 'sword_diamond', 'gold1', 'sword_old', 'sword_copper'][i], plus: i === 5 ? 2 : 0, n: 1 })))); } });
    await page.goto((process.env.GAME_URL || 'http://localhost:8765/index.html')); await page.waitForTimeout(400);
    const r = await page.evaluate(() => ({ lvl: state.lvl, gold: state.gold, fx: skillFx, st: stormTier().lv, inv: inv.filter(Boolean).length, ground: ground.length, copper: countOf('sword_copper') }));
    ok('G 옛 저장(Lv75·7칸) 로드: 레벨/골드/이펙트 유지, Storm Lv.2, 7번째 구리검은 같은 스택에 합쳐짐(인벤 6, 바닥 0)', r.lvl === 75 && r.gold === 12345 && r.fx === false && r.st === 2 && r.inv === 6 && r.ground === 0 && r.copper === 2 && errs.length === 0, JSON.stringify(r) + errs.join('|'));
    // 새로고침 후에도 안정(저장된 인벤은 6칸)
    await page.reload(); await page.waitForTimeout(300);
    const r2 = await page.evaluate(() => ({ inv: inv.length, saved: JSON.parse(localStorage.getItem('inv')).length }));
    ok('G2 새로고침 후 저장된 인벤 길이 6', r2.inv === 6 && r2.saved === 6, JSON.stringify(r2));
    await ctx.close();
  }
  console.log(results.join('\n')); await browser.close();
})();
