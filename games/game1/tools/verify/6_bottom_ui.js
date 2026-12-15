// 하단 UI(Warcraft 3 스타일) 브라우저 검증 (Playwright + Chromium).
//   node tools/verify/6_bottom_ui.js     (주소는 GAME_URL, playwright 경로는 PW_MODULE, 스크린샷 폴더는 OUT_DIR)
// 게임 실행에는 필요 없는 개발용 파일. 데스크톱(1000×700)과 모바일(390×780) 두 화면에서 확인한다.
const { chromium } = require(process.env.PW_MODULE || 'playwright');
(async () => {
  const browser = await chromium.launch();
  const OUT = process.env.OUT_DIR || '.';
  const results = []; const ok = (n, c, extra = '') => results.push((c ? 'PASS ' : 'FAIL ') + n + (extra ? '  ' + extra : ''));

  async function open(vp, touch) {
    const ctx = await browser.newContext({ viewport: vp, hasTouch: !!touch });
    const page = await ctx.newPage();
    const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await page.goto(process.env.GAME_URL || 'http://localhost:8765/index.html'); await page.waitForTimeout(600);
    return { ctx, page, errs };
  }
  const rect = (page, sel) => page.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height }; }, sel);

  for (const [tag, vp, touch] of [['데스크톱', { width: 1000, height: 700 }, false], ['모바일 390', { width: 390, height: 780 }, true]]) {
    const { ctx, page, errs } = await open(vp, touch);

    // 1. 패널이 화면 맨 아래 전체 폭에 붙어 있고, 위쪽 HUD 는 없음
    const ui = await rect(page, '#bottomUI');
    const noTop = await page.evaluate(() => !document.getElementById('hud'));
    ok(`${tag} 1 하단 패널이 화면 아래 가장자리 · 전체 폭, 상단 HUD 없음`, Math.abs(ui.b - vp.height) < 1 && Math.abs(ui.w - vp.width) < 1 && noTop, JSON.stringify(ui));

    // 2. 초상화(그림) · 정보 · 인벤토리 · 버튼이 모두 패널 안에 있고 화면 밖으로 안 나감
    const inside = await page.evaluate(() => {
      const P = document.getElementById('bottomUI').getBoundingClientRect();
      const ids = ['#portrait', '#expFill', '#goldNum', '#atkNum', '#inv', '#autoBtn', '#atkBtn', '#statBtn', '#sndBtn', '#fxBtn'];
      const bad = ids.filter(s => { const r = document.querySelector(s).getBoundingClientRect(); return !(r.left >= -0.5 && r.right <= innerWidth + 0.5 && r.top >= P.top - 0.5 && r.bottom <= P.bottom + 0.5); });
      return { bad, svg: !!document.querySelector('#portrait svg, #portrait img'), scrollW: document.documentElement.scrollWidth, vw: innerWidth, atk: document.getElementById('atkNum').textContent, spd: document.getElementById('spdNum').textContent };
    });
    ok(`${tag} 2 초상화 그림 있음 · 모든 요소가 패널/화면 안 · 가로 스크롤 없음 · 공격력/공속 표시`, inside.bad.length === 0 && inside.svg && inside.scrollW <= inside.vw && inside.atk !== '-' && /\/초/.test(inside.spd), JSON.stringify(inside));

    // 3. 버튼·인벤토리 칸이 다른 요소에 가려지지 않음 (가운데 점을 눌렀을 때 그 요소가 맞음)
    const covered = await page.evaluate(() => {
      const sels = ['#autoBtn', '#atkBtn', '#statBtn', '#sndBtn', '#fxBtn', '#inv .slot:nth-child(1)', '#inv .slot:nth-child(6)'];
      return sels.filter(s => { const e = document.querySelector(s), r = e.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !(t && (t === e || e.contains(t))); });
    });
    ok(`${tag} 3 버튼 5개 + 인벤토리 칸이 가려지지 않음`, covered.length === 0, covered.join(','));

    // 4. uiH(JS)와 --ui-h(CSS)가 실제 패널 높이와 같음
    const hs = await page.evaluate(() => ({ uiH, css: getComputedStyle(document.documentElement).getPropertyValue('--ui-h').trim(), real: Math.round(document.getElementById('bottomUI').getBoundingClientRect().height) }));
    ok(`${tag} 4 uiH · --ui-h 가 패널 높이와 일치`, hs.uiH === hs.real && hs.css === hs.real + 'px', JSON.stringify(hs));

    // 5. 자동공격 ON → OFF 로 바꿔도 패널 높이가 변하지 않음 + 스킬 슬롯이 정사각형(상점 .empty 와의 이름 충돌 회귀 방지) + 인벤토리와 겹치지 않음
    const hOn = hs.real;
    await page.click('#atkBtn'); await page.waitForTimeout(350);
    const off = await page.evaluate(() => {
      const slots = [...document.querySelectorAll('.sk')].map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; });
      const bar = document.getElementById('skillBar').getBoundingClientRect(), inv = document.getElementById('inv').getBoundingClientRect(), P = document.getElementById('bottomUI').getBoundingClientRect();
      const hit = !(bar.right <= inv.left || inv.right <= bar.left || bar.bottom <= inv.top || inv.bottom <= bar.top);
      return { h: Math.round(P.height), slots, barShown: bar.width > 0, hit, barInP: bar.left >= 0 && bar.right <= innerWidth && bar.bottom <= P.bottom + .5 };
    });
    ok(`${tag} 5 자동공격 OFF: 패널 높이 그대로(${hOn}) · 슬롯 6칸 모두 정사각형 · 스킬 바가 인벤토리와 안 겹침`, off.h === hOn && off.slots.length === 6 && off.slots.every(([w, h]) => w === h) && off.barShown && !off.hit && off.barInP, JSON.stringify(off));
    await page.screenshot({ path: `${OUT}/bottom_ui_${touch ? 'mobile' : 'desktop'}_skills.png` });
    await page.click('#atkBtn'); await page.waitForTimeout(250);

    // 6. 카메라: 하단 UI 가 가리는 만큼 플레이어를 보이는 영역 가운데에 둔다
    const cam = await page.evaluate(async () => {
      player.x = mapRect(0).x + MAP_W / 2; player.y = MAP_H / 2; camInit = false;
      await new Promise(r => setTimeout(r, 900));
      return { sy: Math.round(player.y - camY), want: Math.round((vh - uiH) / 2) };
    });
    ok(`${tag} 6 플레이어가 보이는 영역(하단 UI 제외) 세로 가운데에 위치`, Math.abs(cam.sy - cam.want) <= 3, JSON.stringify(cam));

    // 7. 상점 창이 하단 패널 '바로 위'에 열리고, 패널(초상화·인벤토리)은 계속 보임
    const shop = await page.evaluate(async () => {
      player.x = SHOP.x; player.y = SHOP.y + 70; await new Promise(r => setTimeout(r, 300));
      openShop(); await new Promise(r => setTimeout(r, 500));
      const s = sheet.getBoundingClientRect(), P = document.getElementById('bottomUI').getBoundingClientRect(), inv = document.getElementById('inv').getBoundingClientRect();
      const out = { open: sheet.classList.contains('open'), sheetBottom: Math.round(s.bottom), panelTop: Math.round(P.top), invVisible: inv.top >= s.bottom - 1 };
      closeShop(); return out;
    });
    ok(`${tag} 7 상점 창이 하단 패널 위에 열리고 인벤토리는 가려지지 않음`, shop.open && Math.abs(shop.sheetBottom - shop.panelTop) <= 1 && shop.invVisible, JSON.stringify(shop));

    // 8. 소리 패널·아이템 메뉴가 패널 위쪽으로 열림 (패널 안 버튼을 가리지 않음)
    const pops = await page.evaluate(async () => {
      inv[0] = { id: Object.keys(MISC_ITEMS)[0], n: 3, plus: 0 }; refresh();
      const P = document.getElementById('bottomUI').getBoundingClientRect();
      document.getElementById('sndBtn').click(); await new Promise(r => setTimeout(r, 200));
      const sp = soundPanel.getBoundingClientRect(); const soundAbove = soundPanel.classList.contains('show') && sp.bottom <= P.top + 1 && sp.left >= 0 && sp.right <= innerWidth;
      closeSound();
      document.querySelector('#inv .slot').click(); await new Promise(r => setTimeout(r, 200));
      const im = menuEl.getBoundingClientRect(); const menuAbove = menuEl.classList.contains('show') && im.bottom <= document.querySelector('#inv .slot').getBoundingClientRect().top && im.left >= 0 && im.right <= innerWidth;
      closeMenu(); return { soundAbove, menuAbove };
    });
    ok(`${tag} 8 소리 패널·아이템 메뉴가 화면 안, 패널 위쪽으로 열림`, pops.soundAbove && pops.menuAbove, JSON.stringify(pops));

    await page.screenshot({ path: `${OUT}/bottom_ui_${touch ? 'mobile' : 'desktop'}.png` });
    ok(`${tag} 9 콘솔/페이지 오류 0건`, errs.length === 0, errs.join('|'));
    await ctx.close();
  }

  await browser.close();
  console.log(results.join('\n'));
  process.exit(results.some(r => r.startsWith('FAIL')) ? 1 : 0);
})();
