// 브라우저 자동 검증 (Playwright + Chromium) — 자동공격 ON/OFF · 스킬 바(Q W E R T Y) · 쿨다운 · 상세 UI.
// 게임 폴더에서 `python3 -m http.server 8765` 를 띄운 뒤:
//   node tools/verify/5_autoattack_skillbar.js   (playwright 가 없으면 PW_MODULE=경로, 주소는 GAME_URL, 스크린샷 폴더는 OUT_DIR)
// 게임 실행에는 필요 없는 개발용 파일. 설명은 README 「9. 작업 기록 4차」.
const { chromium } = require(process.env.PW_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://localhost:8765/index.html', OUT = process.env.OUT_DIR || '.';
(async () => {
  const browser = await chromium.launch();
  const results = []; const ok = (n, c, extra = '') => results.push((c ? 'PASS ' : 'FAIL ') + n + (extra ? '  ' + extra : ''));
  const open = async (opts = {}, init) => {
    const ctx = await browser.newContext({ viewport: opts.viewport || { width: 1000, height: 700 }, hasTouch: !!opts.touch, isMobile: !!opts.touch });
    const page = await ctx.newPage(); page.errs = [];
    page.on('pageerror', e => page.errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') page.errs.push(m.text()); });
    if (init) await page.addInitScript(init);
    await page.goto(URL); await page.waitForTimeout(300);
    return { ctx, page };
  };
  const visible = (page, sel) => page.evaluate(s => { const e = document.querySelector(s); return !!e && getComputedStyle(e).display !== 'none' && e.offsetWidth > 0; }, sel);
  // 샌드백 옆에 세우기 (샌드백은 체력 무제한이라 받은 피해 sb.total 로 확인 가능)
  const nearDummy = (page) => page.evaluate(() => { const d = dummies[0]; player.x = d.x - 30; player.y = d.y; player.dir = 0; sb.total = 0; sb.log.length = 0; sb.last = performance.now(); });

  // 시전 횟수 세기: castSkill/startStorm 을 감싼다 (쿨다운·지속시간은 시간이 지나면 변하므로 상태값 대신 횟수로 확인)
  const countCasts = (page) => page.evaluate(() => { window.__rs = 0; window.__sb = 0; const a = castSkill, b = startStorm;
    castSkill = function (f) { window.__rs++; return a(f); }; startStorm = function () { window.__sb++; return b(); }; });
  const casts = (page) => page.evaluate(() => window.__rs + window.__sb);

  /* ---------- A. 기본값(ON): 스킬 바 숨김, QWERTY 무반응, 일반 공격 + 확률 발동 ---------- */
  {
    const { ctx, page } = await open();
    await page.evaluate(() => { state.lvl = 30; SKILL.procChance = 1; });
    const a = await page.evaluate(() => ({ autoAtk, txt: document.getElementById('atkBtn').textContent }));
    ok('A1 기본값 자동공격 ON, 버튼 문구 "자동공격 ON"', a.autoAtk === true && a.txt === '자동공격 ON', JSON.stringify(a));
    ok('A2 자동공격 ON 이면 스킬 바 숨김', !(await visible(page, '#skillBar')));
    await page.keyboard.press('q'); await page.keyboard.press('w'); await page.waitForTimeout(80);
    const k = await page.evaluate(() => ({ cd: skillCd, sc: stormCd, storm: storm.left, rows: pendingRows.length }));
    ok('A3 ON 에서 Q/W 눌러도 스킬 안 나감', k.cd === 0 && k.sc === 0 && k.storm === 0 && k.rows === 0, JSON.stringify(k));
    await countCasts(page); await nearDummy(page); await page.waitForTimeout(1500);
    const hit = await page.evaluate(() => ({ dmg: sb.total, rs: window.__rs }));
    ok('A4 ON: 일반 공격이 자동으로 나가고(피해>0) 확률 100% 로 Rising Slash 자동 발동(시전 횟수>0)', hit.dmg > 0 && hit.rs > 0, JSON.stringify(hit));
    ok('A5 콘솔/페이지 오류 0건', page.errs.length === 0, page.errs.join('|'));
    await ctx.close();
  }

  /* ---------- B. OFF: 스킬 바 표시, 일반 공격/확률 발동 정지, 키로 사용, 쿨다운 ---------- */
  {
    const { ctx, page } = await open({}, () => { if (!sessionStorage.s) { sessionStorage.s = 1; localStorage.setItem('lvl', '1'); } });
    await page.click('#atkBtn');
    const b = await page.evaluate(() => ({ autoAtk, txt: document.getElementById('atkBtn').textContent, saved: localStorage.getItem('autoAtk') }));
    ok('B1 버튼 클릭 → OFF, 문구/저장값(0)', b.autoAtk === false && b.txt === '자동공격 OFF' && b.saved === '0', JSON.stringify(b));
    ok('B2 OFF 이면 스킬 바 표시 + 슬롯 6개 + 키 라벨 QWERTY', (await visible(page, '#skillBar')) &&
       (await page.evaluate(() => [...document.querySelectorAll('.sk .skkey')].map(e => e.textContent).join('') === 'QWERTY')));
    const st1 = await page.evaluate(() => [...document.querySelectorAll('.sk')].map(e => e.dataset.s).join(','));
    ok('B3 Lv1: Rising Slash·Storm Blade 슬롯 잠김, 나머지 4칸 빈 슬롯', st1 === 'locked,locked,empty,empty,empty,empty', st1);
    await page.keyboard.press('q'); await page.waitForTimeout(60);
    ok('B4 미습득 Q: 스킬 안 나감 + "Lv 10 습득" 안내', await page.evaluate(() => skillCd === 0 && pendingRows.length === 0 && document.getElementById('toast').textContent.includes('Lv 10')));

    // OFF: 일반 공격/확률 발동 정지
    await page.evaluate(() => { state.lvl = 30; SKILL.procChance = 1; STORM_BLADE.procChance = 1; });
    await countCasts(page); await nearDummy(page); await page.waitForTimeout(1500);
    const off = await page.evaluate(() => ({ dmg: sb.total, rs: window.__rs, sb: window.__sb }));
    ok('B5 OFF: 일반 공격 정지(피해 0), 확률 100% 여도 자동 발동 없음(시전 0회)', off.dmg === 0 && off.rs === 0 && off.sb === 0, JSON.stringify(off));

    // Q: Rising Slash
    await page.evaluate(() => { state.lvl = 30; skillCd = 0; swords.length = 0; });
    await page.keyboard.press('q'); await page.waitForTimeout(100);
    const q = await page.evaluate(() => ({ cd: skillCd, swords: swords.length, s: document.querySelector('.sk').dataset.s, txt: document.querySelector('.sk .skt').textContent, p: getComputedStyle(document.querySelector('.sk')).getPropertyValue('--p').trim() }));
    ok('B6 Q → Rising Slash 시전(Lv.2: 3×3=9개 칼), 쿨다운 ≈1초, 슬롯이 cd 상태 + 남은 시간 표시 + 어둡게(--p>0)',
       q.swords === 9 && q.cd > 0.7 && q.cd <= 1 && q.s === 'cd' && /^\d/.test(q.txt) && parseInt(q.p) > 200, JSON.stringify(q));
    await page.keyboard.press('q'); await page.waitForTimeout(50);
    ok('B7 쿨다운 중 Q 재입력은 무시(칼 개수 그대로)', (await page.evaluate(() => swords.length)) === 9);
    await page.waitForTimeout(1100);
    ok('B8 쿨다운이 끝나면 슬롯이 ready 로 돌아옴', (await page.evaluate(() => document.querySelector('.sk').dataset.s)) === 'ready');
    await page.keyboard.press('q'); await page.waitForTimeout(60);
    ok('B9 쿨다운 후 Q 다시 시전', (await page.evaluate(() => skillCd)) > 0.7);

    // W: Storm Blade — 쿨다운 6초, 시전 자리 고정
    await page.evaluate(() => { player.x = 3000; player.y = 600; });
    await page.keyboard.press('w'); await page.waitForTimeout(100);
    const w = await page.evaluate(() => ({ left: storm.left, sc: stormCd, x: storm.x, s: document.querySelectorAll('.sk')[1].dataset.s, act: document.querySelectorAll('.sk')[1].classList.contains('act') }));
    ok('B10 W → Storm Blade 시전(지속 중), 쿨다운 ≈6초, 슬롯 cd + 지속 중 표시(act)', w.left > 2 && w.sc > 5.5 && w.sc <= 6 && w.s === 'cd' && w.act, JSON.stringify(w));
    await page.evaluate(() => { player.x += 400; });
    await page.keyboard.press('w'); await page.waitForTimeout(50);
    ok('B11 쿨다운 중 W 무시(위치 그대로)', (await page.evaluate(() => Math.abs(storm.x - 3000) < 5)));
    // 키 반복(꾹 누름)과 한글 입력 상태: code 기준이라 동작 — KeyboardEvent 직접 발생
    await page.evaluate(() => { stormCd = 0; storm.left = 0; document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'ㅈ', bubbles: true })); window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'ㅈ' })); });
    await page.waitForTimeout(50);
    ok('B12 한글 입력 상태(key=ㅈ, code=KeyW)에서도 W 동작', (await page.evaluate(() => stormCd > 5)));
    // E R T Y: 빈 슬롯은 아무 일 없음
    await page.evaluate(() => { skillCd = 0; stormCd = 0; }); await countCasts(page);
    for (const k of ['e', 'r', 't', 'y']) await page.keyboard.press(k);
    ok('B13 E R T Y(빈 슬롯)는 시전 0회, 쿨다운도 안 걸리고 오류 없음', (await casts(page)) === 0 && (await page.evaluate(() => skillCd === 0 && stormCd === 0)) && page.errs.length === 0, page.errs.join('|'));

    // 마우스 클릭으로도 사용
    await page.evaluate(() => { skillCd = 0; swords.length = 0; });
    await page.click('.sk >> nth=0'); await page.waitForTimeout(80);
    ok('B14 슬롯 클릭으로도 시전', (await page.evaluate(() => skillCd)) > 0.5);
    await page.screenshot({ path: OUT + '/sk_bar_cd.png' });

    // 상점 창이 열려 있으면 사용 안 함
    await page.evaluate(() => { skillCd = 0; player.x = SHOP.x; player.y = SHOP.y + 50; openShop(); });   // 상점 근처에서 열기 (멀면 자동으로 닫힘)
    await page.waitForTimeout(100); await page.screenshot({ path: OUT + '/sk_with_shop.png' });
    await page.keyboard.press('q'); await page.waitForTimeout(50);
    ok('B15 상점 창이 열려 있으면 Q 무시', (await page.evaluate(() => sheet.classList.contains('open') && skillCd === 0)));
    await page.evaluate(() => closeShop());

    // 저장: 새로고침해도 OFF 유지
    await page.reload(); await page.waitForTimeout(300);
    const r = await page.evaluate(() => ({ autoAtk, shown: getComputedStyle(document.getElementById('skillBar')).display }));
    ok('B16 새로고침 후에도 OFF 유지 + 스킬 바 표시', r.autoAtk === false && r.shown === 'flex', JSON.stringify(r));
    ok('B17 콘솔/페이지 오류 0건', page.errs.length === 0, page.errs.join('|'));
    await ctx.close();
  }

  /* ---------- C. 상세 UI (툴팁 · 상세 창) ---------- */
  {
    const { ctx, page } = await open({}, () => { if (!sessionStorage.s) { sessionStorage.s = 1; localStorage.setItem('lvl', '55'); localStorage.setItem('autoAtk', '0'); } });
    await page.hover('.sk >> nth=1'); await page.waitForTimeout(150);
    const tip = await page.evaluate(() => ({ vis: getComputedStyle(document.getElementById('skTip')).display, t: document.getElementById('skTip').innerText }));
    ok('C1 슬롯에 마우스를 올리면 상세 카드(이름 Lv.2·재사용 대기·피해·범위·다음 강화)', tip.vis === 'block' && /Storm Blade Lv\.2/.test(tip.t) && /재사용 대기/.test(tip.t) && /초당 공격력/.test(tip.t) && /반경 200px/.test(tip.t) && /다음 강화/.test(tip.t) && /Lv 90/.test(tip.t), tip.t.replace(/\n/g, ' | '));
    await page.screenshot({ path: OUT + '/sk_tip.png' });
    await page.mouse.move(5, 300); await page.waitForTimeout(100);
    ok('C2 마우스를 치우면 카드가 사라짐', (await visible(page, '#skTip')) === false);
    await page.click('#skInfoBtn'); await page.waitForTimeout(200);
    const det = await page.evaluate(() => ({ vis: getComputedStyle(document.getElementById('skDetail')).display, t: document.getElementById('skDetail').innerText }));
    ok('C3 "상세" 버튼 → 전체 스킬 상세 창(두 스킬 + 빈 슬롯 안내)', det.vis === 'block' && /Rising Slash Lv\.2/.test(det.t) && /Storm Blade Lv\.2/.test(det.t) && /빈 슬롯: E · R · T · Y/.test(det.t), det.t.replace(/\n/g, ' | ').slice(0, 200));
    await page.evaluate(() => { skillCd = 0; }); await page.keyboard.press('q'); await page.waitForTimeout(350);
    ok('C4 상세 창이 열려 있는 동안 남은 쿨다운이 실시간 갱신("재사용 0.x초")', /재사용 \d(\.\d)?초/.test(await page.evaluate(() => document.getElementById('skDetail').innerText)));
    await page.screenshot({ path: OUT + '/sk_detail.png' });
    await page.click('#skInfoClose'); await page.waitForTimeout(100);
    ok('C5 상세 창 "닫기" 버튼', (await visible(page, '#skDetail')) === false);
    await page.click('#skInfoBtn'); await page.waitForTimeout(80); await page.keyboard.press('Escape'); await page.waitForTimeout(80);
    ok('C6 ESC 로 상세 창 닫기', (await visible(page, '#skDetail')) === false);
    await page.click('#skInfoBtn'); await page.waitForTimeout(80);
    await page.click('#atkBtn'); await page.waitForTimeout(100);
    ok('C7 상세 창이 열린 채 자동공격 ON → 스킬 바·상세 창 모두 숨김', (await visible(page, '#skDetail')) === false && (await visible(page, '#skillBar')) === false);
    ok('C8 콘솔/페이지 오류 0건', page.errs.length === 0, page.errs.join('|'));
    await ctx.close();
  }

  /* ---------- D. 자동사냥과의 연동 · 옵션 ---------- */
  {
    const { ctx, page } = await open({}, () => { if (!sessionStorage.s) { sessionStorage.s = 1; localStorage.setItem('lvl', '30'); } });
    await page.click('#autoBtn'); await page.waitForTimeout(50);
    ok('D1 자동사냥 ON 상태에서 자동공격을 끄면 자동사냥도 꺼짐', await page.evaluate(() => { setAutoAtk(false); return auto === false && autoAtk === false; }));
    await page.click('#autoBtn'); await page.waitForTimeout(50);
    ok('D2 자동공격이 꺼져 있을 때 자동사냥을 켜면 자동공격도 같이 켜짐(스킬 바 숨김)', (await page.evaluate(() => auto === true && autoAtk === true)) && !(await visible(page, '#skillBar')));
    // offKeepsBasicAttack: OFF 여도 일반 공격은 유지, 확률 발동만 정지
    await page.evaluate(() => { AUTO_ATTACK.offKeepsBasicAttack = true; setAutoAtk(false); SKILL.procChance = 1; });
    await nearDummy(page); await page.waitForTimeout(1200);
    const d = await page.evaluate(() => ({ dmg: sb.total, cd: skillCd, rows: pendingRows.length }));
    ok('D3 offKeepsBasicAttack=true: OFF 에서도 일반 공격 유지, 확률 발동은 정지', d.dmg > 0 && d.cd === 0 && d.rows === 0, JSON.stringify(d));
    ok('D4 콘솔/페이지 오류 0건', page.errs.length === 0, page.errs.join('|'));
    await ctx.close();
  }

  /* ---------- E. 모바일(터치): 배치 · 탭으로 사용 ---------- */
  {
    const { ctx, page } = await open({ viewport: { width: 390, height: 780 }, touch: true }, () => { if (!sessionStorage.s) { sessionStorage.s = 1; localStorage.setItem('lvl', '60'); localStorage.setItem('autoAtk', '0'); } });
    const lay = await page.evaluate(() => {
      const r = document.getElementById('skillBar').getBoundingClientRect(), i = document.getElementById('inv').getBoundingClientRect();
      return { l: Math.round(r.left), r: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom), invTop: Math.round(i.top), vw: innerWidth, scrollW: document.documentElement.scrollWidth };
    });
    ok('E1 390px 폭: 스킬 바가 화면 안에 들어오고 인벤토리와 겹치지 않음', lay.l >= 0 && lay.r <= lay.vw && lay.bottom <= lay.invTop && lay.scrollW <= lay.vw, JSON.stringify(lay));
    await page.tap('.sk >> nth=0'); await page.waitForTimeout(80);
    ok('E2 터치: 슬롯을 탭하면 시전', (await page.evaluate(() => skillCd)) > 0.5);
    await page.tap('#skInfoBtn'); await page.waitForTimeout(200);
    const dd = await page.evaluate(() => { const r = document.getElementById('skDetail').getBoundingClientRect(); return { vis: getComputedStyle(document.getElementById('skDetail')).display, l: r.left, r: r.right, vw: innerWidth, top: r.top }; });
    ok('E3 터치: 상세 창이 열리고 화면 안에 들어옴', dd.vis === 'block' && dd.l >= 0 && dd.r <= dd.vw && dd.top >= 0, JSON.stringify(dd));
    await page.screenshot({ path: OUT + '/sk_mobile.png' });
    ok('E4 콘솔/페이지 오류 0건', page.errs.length === 0, page.errs.join('|'));
    await ctx.close();
  }

  console.log(results.join('\n')); console.log(results.filter(r => r.startsWith('FAIL')).length ? '\n*** 실패 있음 ***' : '\n전부 통과');
  await browser.close();
})();
