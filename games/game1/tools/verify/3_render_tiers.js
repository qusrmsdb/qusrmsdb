// 브라우저 자동 검증 (Playwright + Chromium). 게임 폴더에서 `python3 -m http.server 8765` 를 띄운 뒤:
//   node tools/verify/3_render_tiers.js      (playwright 가 전역/로컬에 없으면 PW_MODULE=경로 지정, 주소는 GAME_URL, 스크린샷 폴더는 OUT_DIR)
// 게임 실행에는 필요 없는 개발용 파일. 자세한 설명은 README 「9. 작업 기록」 3차.
const { chromium } = require(process.env.PW_MODULE || 'playwright');
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1000, height: 760 } });
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto((process.env.GAME_URL || 'http://localhost:8765/index.html')); await page.waitForTimeout(400);
  // 몬스터 밀집 지역으로 이동
  await page.evaluate(() => { const m = monsters[60]; player.x = m.x; player.y = m.y + 45; camX = player.x - vw / 2; camY = player.y - vh / 2; });
  const out = [];
  for (const [lvl, name] of [[20, 'tier1'], [50, 'tier2'], [150, 'tier3'], [250, 'tier4']]) {
    await page.evaluate(l => { state.lvl = l; storm.left = 0; startStorm(); }, lvl);
    // 활짝 핀 상태로 고정: 매 프레임 age/left 유지
    await page.evaluate(() => { window.__hold = setInterval(() => { storm.age = 1.3; storm.left = 2; }, 10); });
    await page.waitForTimeout(250);
    await page.screenshot({ path: (process.env.OUT_DIR || '.') + `/storm_${name}.png` });
    // 렌더 비용: drawStorm + drawStormFloor 200회
    const ms = await page.evaluate(() => { clearInterval(window.__hold); storm.age = 1.3; storm.left = 2; const t = performance.now(); for (let i = 0; i < 200; i++) { storm.spin += .03; drawStormFloor(camX, camY); drawStorm(camX, camY); } return (performance.now() - t) / 200; });
    const swordsN = await page.evaluate(() => SB_N);
    out.push(`${name}: swords=${swordsN} draw=${ms.toFixed(2)}ms/frame (headless 소프트웨어 렌더)`);
    await page.evaluate(() => { storm.left = 0; });
  }
  console.log(out.join('\n'));
  console.log('errors:', errs.length ? errs.join(' | ') : 0);
  await browser.close();
})();
