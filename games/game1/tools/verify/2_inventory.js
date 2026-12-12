// 브라우저 자동 검증 (Playwright + Chromium). 게임 폴더에서 `python3 -m http.server 8765` 를 띄운 뒤:
//   node tools/verify/2_inventory.js      (playwright 가 전역/로컬에 없으면 PW_MODULE=경로 지정, 주소는 GAME_URL, 스크린샷 폴더는 OUT_DIR)
// 게임 실행에는 필요 없는 개발용 파일. 자세한 설명은 README 「9. 작업 기록」 3차.
const { chromium } = require(process.env.PW_MODULE || 'playwright');
(async () => {
  const browser = await chromium.launch();
  const results = []; const ok = (n, c, extra='') => results.push((c ? 'PASS ' : 'FAIL ') + n + (extra ? '  ' + extra : ''));
  async function open(saved, vp) {
    const ctx = await browser.newContext({ viewport: vp || { width: 1100, height: 700 } });
    const page = await ctx.newPage();
    const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    if (saved) await page.addInitScript(([k, v]) => { if (!sessionStorage.getItem('seeded')) { for (const [a, b] of Object.entries(v)) localStorage.setItem(a, b); sessionStorage.setItem('seeded', '1'); } }, [0, saved]);
    await page.goto((process.env.GAME_URL || 'http://localhost:8765/index.html')); await page.waitForTimeout(400);
    return { ctx, page, errs };
  }
  const S = (id, n, plus) => ({ id, n, plus: plus || 0 });

  // E1. 7칸 모두 서로 다른 스택 → 6칸 + 1종 바닥
  {
    const saved = { lvl: '1', inv: JSON.stringify([S('sword_old', 1), S('sword_copper', 1), S('sword_iron', 1), S('sword_diamond', 1), S('gold1', 50), S('sword_old', 1, 3), S('sword_copper', 1, 2)]) };
    const { ctx, page, errs } = await open(saved);
    const r = await page.evaluate(() => ({ filled: inv.filter(Boolean).length, ground: ground.filter(g => g.mine).map(g => g.id + '+' + g.plus + 'x' + g.n), toast: document.getElementById('toast').textContent,
      saved: JSON.parse(localStorage.getItem('inv')).filter(Boolean).length }));
    r.savedAfterLoad = r.saved;
    ok('E1 7스택 저장 → 인벤토리 6칸 가득 + 7번째는 바닥에 보존, 저장소는 아직 옛 값 유지(새로고침 시 다시 나타남)', r.filled === 6 && r.ground.length === 1 && r.ground[0] === 'sword_copper+2x1' && /6칸/.test(r.toast) && r.saved === 7, JSON.stringify(r));
    // Z 로 주울 수 없음(가득) → 하나 버리고 주우면 들어감
    const r2 = await page.evaluate(() => { const full = pickGroundNear(player.x, player.y, 200, true); removeItem(0, 1); const got = pickGroundNear(player.x, player.y, 200, true); return [full, got, ground.length, inv.filter(Boolean).length].join(','); });
    ok('E2 가득 차면 줍기 거부 → 한 칸 비우면 줍기 성공', r2 === 'full,picked,0,6', r2);
    const sv = await page.evaluate(() => JSON.parse(localStorage.getItem('inv')).length);
    ok('E2b 인벤토리가 바뀐 뒤엔 6칸 구조로 저장', sv === 6, 'saved length=' + sv);
    ok('E3 오류 0건', errs.length === 0, errs.join('|'));
    await ctx.close();
  }
  // E4. 7번째 칸이 같은 아이템이면 합쳐짐(바닥 X)
  {
    const saved = { lvl: '1', inv: JSON.stringify([S('gold1', 40), S('sword_old', 1), null, null, null, null, S('gold1', 30)]) };
    const { ctx, page } = await open(saved);
    const r = await page.evaluate(() => ({ g: countOf('gold1'), ground: ground.length, slot0: inv[0] && inv[0].n }));
    ok('E4 7번째 칸 gold1 ×30 → 같은 스택(×40)에 합쳐져 ×70, 바닥 0', r.g === 70 && r.ground === 0 && r.slot0 === 70, JSON.stringify(r));
    await ctx.close();
  }
  // E5. 빈칸이 있으면 빈칸으로
  {
    const saved = { lvl: '1', inv: JSON.stringify([S('sword_old', 1), null, S('sword_iron', 1), null, null, null, S('sword_copper', 1)]) };
    const { ctx, page } = await open(saved);
    const r = await page.evaluate(() => ({ ids: inv.map(s => s ? s.id : '-').join(','), ground: ground.length }));
    ok('E5 중간에 빈칸이 있으면 7번째 칸 아이템이 빈칸으로 이동', r.ground === 0 && r.ids === 'sword_old,sword_copper,sword_iron,-,-,-', JSON.stringify(r));
    await ctx.close();
  }
  // E6. 예전 문자열 저장 방식 + 6칸 이하 정상 저장은 그대로
  {
    const saved = { lvl: '1', inv: JSON.stringify(['sword_old', S('gold1', 5)]) };
    const { ctx, page } = await open(saved);
    const r = await page.evaluate(() => ({ ids: inv.map(s => s ? s.id + 'x' + s.n : '-').join(','), ground: ground.length }));
    ok('E6 문자열(옛 방식) 저장도 정상 로드', r.ground === 0 && /sword_oldx1/.test(r.ids) && /gold1x5/.test(r.ids), JSON.stringify(r));
    await ctx.close();
  }
  // E7. 6칸 이하 저장은 자리 그대로(자동 장착 포함)
  {
    const saved = { lvl: '30', inv: JSON.stringify([null, S('sword_iron', 1), null, S('gold1', 9)]) };
    const { ctx, page } = await open(saved);
    const r = await page.evaluate(() => ({ idx: equip && equip.idx, id: equip && equip.id, g3: inv[3] && inv[3].id }));
    ok('E7 정상 저장은 칸 위치 유지 + 자동 장착', r.idx === 1 && r.id === 'sword_iron' && r.g3 === 'gold1', JSON.stringify(r));
    await ctx.close();
  }
  // E8. 좁은 화면(390px)에서 6칸 배치
  {
    const { ctx, page } = await open(null, { width: 390, height: 780 });
    const r = await page.evaluate(() => { const b = document.getElementById('inv').getBoundingClientRect(); const s = document.querySelector('.slot').getBoundingClientRect(); return { left: Math.round(b.left), right: Math.round(b.right), vw: innerWidth, slotW: Math.round(s.width) }; });
    ok('E8 390px 폭에서 인벤토리가 화면 안에 들어옴', r.left >= 0 && r.right <= r.vw, JSON.stringify(r));
    await page.screenshot({ path: (process.env.OUT_DIR || '.') + '/mobile.png' });
    await ctx.close();
  }
  // E9. 데스크톱 스크린샷
  {
    const { ctx, page } = await open({ lvl: '1', inv: JSON.stringify([S('sword_old', 1), S('sword_copper', 1), S('sword_iron', 1), null, S('gold1', 12), null]) });
    await page.screenshot({ path: (process.env.OUT_DIR || '.') + '/desktop_inv.png' });
    await ctx.close();
  }
  console.log(results.join('\n')); await browser.close();
})();
