// 브라우저 자동 검증 (Playwright + Chromium). 게임 폴더에서 `python3 -m http.server 8765` 를 띄운 뒤:
//   node tools/verify/1_tiers_damage_stats.js      (playwright 가 전역/로컬에 없으면 PW_MODULE=경로 지정, 주소는 GAME_URL, 스크린샷 폴더는 OUT_DIR)
// 게임 실행에는 필요 없는 개발용 파일. 자세한 설명은 README 「9. 작업 기록」 3차.
const { chromium } = require(process.env.PW_MODULE || 'playwright');
(async () => {
  const browser = await chromium.launch();
  const results = []; const ok = (n, c, extra='') => { results.push((c ? 'PASS ' : 'FAIL ') + n + (extra ? '  ' + extra : '')); };

  async function open(init, opts = {}) {
    const ctx = await browser.newContext({ viewport: opts.vp || { width: 1100, height: 700 } });
    const page = await ctx.newPage();
    const errs = []; page.on('pageerror', e => errs.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
    if (init) await page.addInitScript(init);
    await page.goto((process.env.GAME_URL || 'http://localhost:8765/index.html'));
    await page.waitForTimeout(400);
    return { ctx, page, errs };
  }

  // ---------- A. 기본 로드 · 6칸 ----------
  {
    const { ctx, page, errs } = await open();
    const n = await page.evaluate(() => ({ size: INV_SIZE, len: inv.length, slots: document.querySelectorAll('#inv .slot').length }));
    ok('A1 INV_SIZE=6, inv 길이 6, 슬롯 DOM 6개', n.size === 6 && n.len === 6 && n.slots === 6, JSON.stringify(n));
    const tiers = await page.evaluate(() => [19, 20, 49, 50, 89, 90, 139, 140, 5000].map(l => { const t = stormTierAt(l); return l + ':Lv' + t.lv + '/r' + t.radius + '/b' + t.blades + '/c' + t.coefficient + '/d' + t.duration; }));
    ok('A2 stormTierAt 경계값', tiers.join(' ') === '19:Lv1/r150/b8/c1.5/d3 20:Lv1/r150/b8/c1.5/d3 49:Lv1/r150/b8/c1.5/d3 50:Lv2/r200/b10/c1.5/d3 89:Lv2/r200/b10/c1.5/d3 90:Lv3/r260/b12/c1.5/d3 139:Lv3/r260/b12/c1.5/d3 140:Lv4/r330/b14/c1.5/d3 5000:Lv4/r330/b14/c1.5/d3', tiers.join(' '));
    const rs = await page.evaluate(() => [29, 30, 60, 100].map(l => skillTierAt(l).lv).join(','));
    ok('A3 Rising Slash 단계 회귀 없음(29,30,60,100 → 1,2,3,4)', rs === '1,2,3,4', rs);
    ok('A4 로드 오류 0건', errs.length === 0, errs.join(' | '));
    await ctx.close();
  }

  // ---------- B. 실제 피해 범위 (단계별) ----------
  for (const [lvl, tierLv, rad] of [[20, 1, 150], [50, 2, 200], [90, 3, 260], [140, 4, 330]]) {
    const { ctx, page, errs } = await open(() => { localStorage.setItem('lvl', '__LVL__'); });
    await page.evaluate(l => { state.lvl = l; }, lvl);
    const r = await page.evaluate(([rad]) => {
      storm.left = 0; startStorm();
      const mk = (d) => ({ x: storm.x + d, y: storm.y, r: 10, hp: 1e15, maxHp: 1e15, dead: false, king: false, zone: 1, t: { gold: 0, exp: 0 } });
      const inside = mk(rad - 2), edge = mk(rad + 8), outside = mk(rad + 14);   // 몬스터 반경 10 → 닿는 한계는 rad+10
      targets.push(inside, edge, outside);
      storm.age = 1;                      // 이미 펼쳐진 상태
      for (let i = 0; i < 5; i++) stormHit();
      const res = { lv: storm.tier.lv, radius: storm.tier.radius, inside: inside.hp < 1e15, edge: edge.hp < 1e15, outside: outside.hp < 1e15 };
      targets.splice(targets.indexOf(inside), 1); targets.splice(targets.indexOf(edge), 1); targets.splice(targets.indexOf(outside), 1);
      return res;
    }, [rad]);
    ok('B Lv' + lvl + ' → Storm Lv.' + tierLv + ' 반경 ' + rad + ' (안쪽 O / 경계 O / 바깥 X)', r.lv === tierLv && r.radius === rad && r.inside && r.edge && !r.outside, JSON.stringify(r));
    await ctx.close();
  }

  // ---------- C. 레벨업 알림 · 단계 스냅샷 ----------
  {
    const { ctx, page } = await open();
    const r = await page.evaluate(() => {
      const out = {};
      state.lvl = 49; state.exp = expNeed(49) - 1;
      const m = { x: 5000, y: 5000, r: 10, hp: 1, maxHp: 1, dead: false, king: false, zone: 1, t: { gold: 1, exp: 1 } };
      damageMonster(m, 5);
      out.lvl = state.lvl; out.toast = document.getElementById('toast').textContent;
      out.callouts = floaters.filter(f => /Storm Blade Lv\.2/.test(f.txt)).length;
      // 발동 중 스냅샷: Lv.1 로 켜 둔 폭풍은 레벨업해도 같은 발동 동안 반경 유지, 갱신(재발동) 시 새 단계로
      state.lvl = 49; storm.left = 0; startStorm(); const a = storm.tier.radius;
      state.lvl = 50; const mid = storm.tier.radius; startStorm(); const b = storm.tier.radius;
      out.snap = [a, mid, b].join('>');
      return out;
    });
    ok('C1 Lv49→50 레벨업 토스트에 "Storm Blade Lv.2 강화!"', /Storm Blade Lv\.2 강화!/.test(r.toast) && r.lvl === 50, JSON.stringify(r));
    ok('C2 강화 말풍선(callout) 생성', r.callouts >= 1);
    ok('C3 발동 중 레벨업: 그 발동은 유지(150), 재발동하면 새 단계(200)', r.snap === '150>150>200', r.snap);
    await ctx.close();
  }

  // ---------- D. 스탯 창 ----------
  {
    const { ctx, page } = await open();
    const txt = await page.evaluate(() => { state.lvl = 55; renderStats(); return document.getElementById('statBody').innerText; });
    ok('D1 스탯 창에 Storm Blade Lv.2 / 반경 200px / 바깥 겹 검 10자루 / 다음 강화 Lv 90', /Storm Blade Lv\.2/.test(txt) && /반경 200px/.test(txt) && /바깥 겹 검 10자루/.test(txt) && /다음 강화 Lv 90/.test(txt), txt.split('\n').filter(l => /Storm/.test(l)).join(' / '));
    const txt2 = await page.evaluate(() => { state.lvl = 140; renderStats(); return document.getElementById('statBody').innerText; });
    ok('D2 최대 단계 표시', /Storm Blade Lv\.4/.test(txt2) && /최대 단계/.test(txt2));
    const txt3 = await page.evaluate(() => { state.lvl = 5; renderStats(); return document.getElementById('statBody').innerText; });
    ok('D3 미습득(Lv5) 표시: "Lv 20 습득"', /Lv 20 습득/.test(txt3));
    await ctx.close();
  }

  console.log(results.join('\n'));
  await browser.close();
})();
