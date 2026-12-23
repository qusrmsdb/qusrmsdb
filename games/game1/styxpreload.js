/* ==============================================================
   styxpreload.js — 스틱스 강으로 가기 전에 그림을 미리 준비 (도착했을 때 렉 방지)
   설정: config-map.js STYX_PRELOAD
   · 데스나이트(대기 · 걷기 · 내리치기) · 다크레인저(서 있기 · 달리기 16장) · 스틱스 강 바닥은 원래 '처음 화면에 보일 때' 만들어져서,
     도착하는 순간 한꺼번에 만들다 화면이 멈칫했다. 이제는 이동하기 전에 미리 만들어 둔다.
   · 로딩 화면(styxLoad): 문이 열려 이동할 시간이 되면 전용 로딩 화면(진행 막대)이 화면 전체를 덮고, 준비가 끝나면(최소 loadMin 초) 이동 → 도착 후 첫 그림이 그려지는 동안(settle) 더 덮었다가 걷힌다.
   · 헬 게이트: 발동하는 순간(necro.js hellGateStart) 시작해서 시전 시간 동안 조금씩(gap 초마다 1개) 준비한다.
     문이 열려 이동할 시간이 됐는데도 준비가 안 끝났으면 이동을 미루고(necro.js updateHellGate → styxReadyToGo) 빠르게 마저 준비한다. 최대 maxWait 초까지만 기다림.
   · 지상 테스트 포털(maps.js travelMap): 준비가 안 끝났으면 준비가 끝날 때까지 이동을 미뤘다가(styxGoWhenReady) 자동으로 이동한다.
   · 만든 그림은 deathknight.js · darkranger.js · surface.js 의 변수(deathKnightArt …)에 그대로 들어가므로 도착한 뒤에는 새로 만들지 않는다.
   ============================================================== */
"use strict";

const styxPre = { on: false, done: false, tasks: [], i: 0, cd: 0, rush: false, waited: 0, pending: null, pendingT: 0 };

/* ───── 로딩 화면 (전용 오버레이) ─────
   phase: null · 'wait'(이동 전: 준비가 끝날 때까지) · 'settle'(도착 후: 첫 그림이 그려지는 동안) — 화면은 DOM 이라 캔버스 흔들림 · 배율과 무관하게 전체를 덮는다 */
const styxLoad = { phase: null, t: 0, el: null, bar: null, txt: null };
new Image().src = 'loading/River Styx/loading.png';   // 로딩창 그림을 미리 받아 둠 (임시 그림 — 같은 이름으로 바꾸면 교체됨)
function styxLoadEl(){
  if (styxLoad.el) return styxLoad.el;
  const d = document.createElement('div');
  d.id = 'styxLoading';
  d.style.cssText = 'position:fixed;inset:0;z-index:9000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;opacity:0;pointer-events:none;transition:opacity .35s;color:#cfeee8;font-family:inherit;text-align:center;' +
    'background:linear-gradient(rgba(1,4,8,.25),rgba(1,4,8,.55)),url("loading/River Styx/loading.png") center/cover no-repeat,radial-gradient(ellipse at 50% 45%,#0e2a2c 0%,#05121a 55%,#010408 100%)';
  d.innerHTML = '<div style="font-size:13px;letter-spacing:.5em;color:#6fd8c4;opacity:.8">S T Y X</div>' +
    '<div style="font-size:26px;font-weight:700;text-shadow:0 0 18px rgba(90,225,205,.6)">스틱스 강으로 이동 중…</div>' +
    '<div style="font-size:14px;opacity:.7">저승의 문 너머를 준비하고 있어요</div>' +
    '<div style="width:min(320px,70vw);height:6px;border-radius:3px;background:rgba(120,200,190,.18);overflow:hidden;margin-top:6px"><div class="bar" style="height:100%;width:0%;background:linear-gradient(90deg,#3fb8a8,#9ff5e3);transition:width .2s"></div></div>' +
    '<div class="txt" style="font-size:12px;opacity:.6"></div>';
  document.body.appendChild(d);
  styxLoad.el = d; styxLoad.bar = d.querySelector('.bar'); styxLoad.txt = d.querySelector('.txt');
  return d;
}
function styxLoadShow(){
  if (!STYX_PRELOAD.screen) return;
  const d = styxLoadEl(); d.style.opacity = '1'; d.style.pointerEvents = 'auto';   // pointerEvents: 로딩 중 화면 클릭 막음
  if (styxLoad.phase !== 'wait') { styxLoad.phase = 'wait'; styxLoad.t = 0; }
}
function styxLoadHide(){
  styxLoad.phase = null; styxPre.waited = 0;
  if (styxLoad.el) { styxLoad.el.style.opacity = '0'; styxLoad.el.style.pointerEvents = 'none'; }
}
function styxLoadPaint(){
  if (!styxLoad.el || !styxLoad.phase) return;
  const n = styxPre.tasks.length, p = styxPre.done || !n ? 1 : Math.min(1, styxPre.i / n);
  styxLoad.bar.style.width = (styxLoad.phase === 'settle' ? 100 : Math.round(p * 100)) + '%';
  styxLoad.txt.textContent = styxLoad.phase === 'settle' ? '도착하는 중…' : '불러오는 중 ' + Math.round(p * 100) + '%';
}
/* 이동이 일어난 직후(도착) 부름 — 로딩 화면은 첫 그림이 그려질 때까지 더 머문다 */
function styxLoadSettle(){ if (styxLoad.phase) { styxLoad.phase = 'settle'; styxLoad.t = 0; } }
function updateStyxLoad(dt){
  if (!styxLoad.phase) return;
  styxLoad.t += dt; styxLoadPaint();
  if (styxLoad.phase === 'wait') {   // 기다리는 이유(헬 게이트 대기 · 포털 대기)가 사라졌으면(플레이어 사망 등) 화면을 걷음
    const why = styxPre.pending || (typeof hellGate !== 'undefined' && hellGate.st === 'open');
    if (!why) styxLoadHide();
    return;
  }
  // settle: 최소 settle 초 + (지상이면) 다크레인저 달리기 그림이 다 구워지고 배율이 안정될 때까지, 최대 settleMax 초
  const busy = inSurface() && DARK_RANGER.enabled && darkRangerRunOk() && !(dr.warm && Math.abs(zoom - zoomTarget) < .02);
  if (styxLoad.t >= STYX_PRELOAD.settleMax || (styxLoad.t >= STYX_PRELOAD.settle && !busy)) styxLoadHide();
}

/* 도착한 뒤 화면 배율 — 헬 게이트 중이면 끝난 뒤 배율(zoom.after), 아니면 지금 목표 배율. 다크레인저 달리기 그림은 이 배율에 맞춰 구워야 도착 직후 다시 굽지 않는다 */
function styxFinalZoom(){
  const Z = (typeof NECROMANCER !== 'undefined' && NECROMANCER.hellgate) ? NECROMANCER.hellgate.zoom : null;
  const v = (Z && Z.on && typeof hellGateZoomed !== 'undefined' && hellGateZoomed) ? Z.after : zoomTarget;
  return typeof clampZoom === 'function' ? clampZoom(v) : v;
}

function styxPreloadTasks(){
  const T = [];
  T.push(() => { if (!surfaceImg) surfaceImg = surfaceBuild(); });   // 스틱스 강 바닥(큰 캔버스) — surface.js

  if (DEATH_KNIGHT.enabled) {
    const k = DEATH_KNIGHT.height / DK_TALL;
    T.push(() => {   // 대기 모션 (WebGL) — 한 번 그려서 그림 자원까지 올려 둠
      if (!deathKnightArt || deathKnightArt.idle?.lost()) deathKnightArt = deathKnightBuild(k * DK_RES);
      if (deathKnightArt.idle) deathKnightArt.idle.draw(performance.now() / 1000);
    });
    T.push(() => {   // 걷기 모션 — 못 쓰면 옆모습 그림으로 대신 (deathknight.js 와 같은 규칙)
      if (deathKnightWalkArt === null || (deathKnightWalkArt && deathKnightWalkArt.walk.lost())) deathKnightWalkArt = deathKnightWalkBuild(k * DK_RES, k) || false;
      if (deathKnightWalkArt) deathKnightWalkArt.walk.draw(0);
      else if (!deathKnightSideArt) deathKnightSideArt = deathKnightSideBuild(k * DK_RES);
    });
    if (DEATH_KNIGHT.attack && DEATH_KNIGHT.attack.enabled) T.push(() => {   // 내리치기 모션 (원래는 가까워질 때 만들어서 처음 한 번 끊겼음)
      if (deathKnightAtkArt === null || (deathKnightAtkArt && deathKnightAtkArt.atk.lost())) deathKnightAtkArt = deathKnightAtkBuild(DEATH_KNIGHT.height / DK_TALL * DK_RES) || false;
      if (deathKnightAtkArt) deathKnightAtkArt.atk.draw(0);
    });
  }

  if (DARK_RANGER.enabled && DEATH_KNIGHT.enabled) {
    T.push(() => { const k = darkRangerK(); if (darkRangerArt === null || (darkRangerArt && darkRangerArt.k !== k)) darkRangerArt = darkRangerBuild(k); });   // 서 있는 그림
    if (darkRangerRunOk()) {   // 달리기 그림 16장 — 한 장씩
      const n = DarkRangerRun.RUN.buckets;
      for (let i = 0; i < n; i++) T.push(() => {
        const q = darkRangerBakeQ(styxFinalZoom()), key = n + ':' + i + ':' + q;
        if (darkRangerBaked.has(key)) return;
        DarkRangerRun._internal.bakeFrame(n, i, q); darkRangerBaked.add(key);
      });
    }
  }
  if (SKELETON_WARRIOR.enabled || NECROMANCER.legion.enabled) {   // 스켈레톤 검사 (skeletonwarrior.js) — 해골검사 소환에도 같은 그림을 씀
    const warm = cv => { if (cv) ctx.drawImage(cv, 0, 0, 1, 1); };   // 한 번 찍어 둬야 처음 화면에 그릴 때 안 끊김 (다음 프레임에 덮여 안 보임)
    T.push(() => { const k = skeletonK(); if (skeletonArt === null || (skeletonArt && skeletonArt.k !== k)) skeletonArt = skeletonBuild(k); if (skeletonArt) warm(skeletonArt.cv); });   // 서 있는 그림
    if (SKELETON_WARRIOR.walk) for (let i = 0; i < SK_FRAMES; i++) T.push(() => warm(skeletonWalkFrame(i, skeletonK())));   // 걷기 16장
    for (let i = 0; i < SK_ATK_FRAMES; i++) T.push(() => warm(skeletonAttackFrame(i, skeletonK())));   // 공격 장
    if (NECROMANCER.legion.enabled) for (const part of SK_PARTS) T.push(() => warm(skeletonRisePart(part, skeletonK())));   // 땅에서 솟는 조각 (첫 소환 렉 방지)
  }
  return T;
}

/* 준비 시작 (이미 하는 중이면 무시). 이미 끝난 뒤에 다시 부르면 처음부터 다시 확인 — 이미 만든 것은 건너뛰고, 잃어버린 것(WebGL 컨텍스트)만 다시 만든다 */
function styxPreloadBegin(){
  if (!STYX_PRELOAD.enabled || styxPre.on) return;
  Object.assign(styxPre, { on: true, done: false, tasks: styxPreloadTasks(), i: 0, cd: 0, rush: false, waited: 0 });
}
const styxPreloadReady = () => !STYX_PRELOAD.enabled || styxPre.done;

function updateStyxPreload(dt){
  if (styxPre.on) {
    styxPre.cd -= dt;
    if (styxPre.cd <= 0) {
      const f = styxPre.tasks[styxPre.i++];
      if (f) { try { f(); } catch (e) { console.warn('스틱스 강 미리 준비 중 오류(건너뜀):', e); } }
      styxPre.cd = styxPre.rush ? STYX_PRELOAD.rushGap : STYX_PRELOAD.gap;
      if (styxPre.i >= styxPre.tasks.length) {
        styxPre.on = false; styxPre.done = true; styxPre.rush = false;
        if (typeof darkRangerWarmCd === 'number') darkRangerWarmCd = 0;
      }
    }
  }
  if (styxPre.pending) {   // 포털로 이동을 미뤄 둔 경우: 준비가 끝나고(로딩 화면 최소 시간 이후)거나 너무 오래 걸리면 이동
    styxPre.pendingT += dt;
    if (pdeath.on || playerHp.cur <= 0) styxPre.pending = null;
    else if ((styxPre.done && styxPre.pendingT >= (STYX_PRELOAD.screen ? STYX_PRELOAD.loadMin : 0)) || styxPre.pendingT >= STYX_PRELOAD.maxWait) { const f = styxPre.pending; styxPre.pending = null; f(); styxLoadSettle(); }
  }
  updateStyxLoad(dt);
}

/* 헬 게이트용: 이동해도 되는가? — 준비가 끝났거나 maxWait 초 넘게 기다렸으면 true. 아니면 서두르기 모드로 바꾸고 false (호출한 쪽이 이동을 미룸) */
function styxReadyToGo(dt){
  if (!STYX_PRELOAD.enabled) return true;
  styxLoadShow();                                   // 로딩 화면 (screen:false 면 아무 일도 안 함)
  if (!styxPreloadReady()) { styxPreloadBegin(); styxPre.rush = true; }
  styxPre.waited += dt;
  const minOk = !STYX_PRELOAD.screen || styxPre.waited >= STYX_PRELOAD.loadMin;   // 로딩 화면이 완전히 덮인 뒤에 이동
  if ((styxPreloadReady() && minOk) || styxPre.waited >= STYX_PRELOAD.maxWait) { styxPre.waited = 0; styxLoadSettle(); return true; }   // 이동 → 도착 후에도 화면이 머묾
  return false;
}

/* 포털용: 준비가 안 됐으면 이동 fn 을 미뤄 두고 true (호출한 쪽은 이동하지 않음). 준비됐으면 false (바로 이동) */
function styxGoWhenReady(fn){
  if (styxPreloadReady()) return false;
  if (styxPre.pending) return true;   // 이미 기다리는 중
  styxPreloadBegin(); styxPre.rush = true; styxPre.pending = fn; styxPre.pendingT = 0;
  if (STYX_PRELOAD.screen) styxLoadShow(); else toast('스틱스 강으로 가는 길을 여는 중이에요…');
  return true;
}
