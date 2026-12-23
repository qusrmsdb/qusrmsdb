/* ==============================================================
   darkranger.js — 다크레인저 (스틱스 강)
   설정: config-map.js DARK_RANGER · 그림: render-DarkRanger.js(서 있기) · render-DarkRanger-run.js(달리기)
   · 처음에는 데스나이트 옆자리에 서 있다가, 플레이어를 향해 천천히 달려옴 (DARK_RANGER.speed).
     stopDist 거리까지 오면 멈춰서 서 있는 모습(숨쉬기)으로 돌아가고, 플레이어가 멀어지면 다시 달려옴.
   · 항상 플레이어 쪽을 바라봄. 지금은 장식(공격/피해 없음).
   · 달리기 모션은 발이 땅에서 미끄러지지 않도록 "움직인 거리"에 맞춰 진행됨. 달리기 그림(16장)은 처음에 한 프레임씩 나눠 구워 둠(끊김 방지) — 다 구워지기 전에는 서 있음.
   · 그림은 처음 화면에 보일 때 한 번만 구워 둔 뒤 계속 재사용 — 매 프레임 다시 그리지 않음.
   ============================================================== */
"use strict";

const DR_FOOT = { x: 220, y: 565 };    // render-DarkRanger.js 그림(440×600)에서 발 사이 지점
const DR_SIZE = { w: 440, h: 600 };    // 그림 크기
const DR_TALL = 519;                   // 그림에서 후드 끝 ~ 발끝 높이 → DARK_RANGER.height 와 비교해 배율을 정함
const DR_RES  = 2;                     // 확대해도 덜 흐리도록 2배 해상도로 준비

const dr = { x: null, y: null, face: 1, t: 0, moving: false, phase: 0, warm: false };   // phase: 달리기 사이클 진행(0~1, 움직인 거리에 비례) · warm: 달리기 그림 준비 끝
let darkRangerArt = null;              // { cv, k } · false = 사용 불가

/* 데스나이트 옆 목표 자리 (발 기준) */
const darkRangerGoal = () => { const p = deathKnightSpot(); return { x: p.x + DARK_RANGER.sideX, y: p.y + DARK_RANGER.offsetY }; };
const darkRangerSpot = () => { if (dr.x === null) Object.assign(dr, darkRangerGoal()); return dr; };

/* ───── 달리기 그림 준비 (render-DarkRanger-run.js) ─────
   프레임 하나를 굽는 데 시간이 걸려서(약 0.1~0.3초) 한 번에 16장을 구우면 화면이 멈춘다 → 매 프레임 1장씩 나눠서 굽는다.
   굽는 배율은 DarkRangerRun.draw 가 실제로 쓰는 값과 같게 맞춘다(화면 배율 = dpr × zoom × k) — 달라지면 그리는 순간 한 장씩 새로 구워짐 */
const darkRangerK = () => DARK_RANGER.height / DR_TALL;
/* 화면 배율 z 에서 달리기 그림을 구울 때 쓰는 해상도 — DarkRangerRun.draw 가 그릴 때 고르는 값(dpr × zoom × k)과 같은 식. 미리 준비(styxpreload.js)도 이 식을 씀 */
const darkRangerBakeQ = z => Math.min(3, Math.max(DarkRanger._internal.SS, Math.ceil((typeof dpr === 'number' ? dpr : 1) * z * darkRangerK() * 2) / 2));
const darkRangerRunOk = () => DARK_RANGER.run !== false && typeof DarkRangerRun !== 'undefined' && typeof DarkRanger !== 'undefined' && DarkRanger._internal && !darkRangerRunBroken;
let darkRangerRunBroken = false;       // 굽다가 오류가 나면 true → 달리기 대신 예전처럼 서서 따라다님
const darkRangerBaked = new Set();     // 이미 구운 프레임 열쇠 'n:i:q'
let darkRangerWarmCd = 0;              // 다음 한 장을 굽기까지 남은 시간(초) — 연달아 구우면 화면이 멈칫하므로 간격을 둠
function darkRangerWarmStep(dt){
  if (!darkRangerRunOk()) return;
  if (darkRangerWarmCd > 0) { darkRangerWarmCd -= dt; if (!dr.warm) return; }
  try {
    const n = DarkRangerRun.RUN.buckets, q = darkRangerBakeQ(typeof zoomTarget === 'number' ? zoomTarget : 1);   // 부드럽게 변하는 중인 zoom 이 아니라 목표 배율로 구워 둠 (도착 직후 배율이 움직여도 다시 굽지 않게)
    for (let i = 0; i < n; i++) {
      const key = n + ':' + i + ':' + q;
      if (darkRangerBaked.has(key)) continue;
      dr.warm = false;                   // 이 배율의 프레임이 모자람 → 다 구울 때까지 서 있음 (달리면서 한 장씩 새로 굽다 끊기지 않게)
      DarkRangerRun._internal.bakeFrame(n, i, q); darkRangerBaked.add(key); darkRangerWarmCd = .08;   // 한 번에 1장만
      return;
    }
    dr.warm = true;                    // 현재 배율의 프레임이 모두 준비됨
  } catch (e) {
    console.warn('다크레인저 달리기 그림 사용 불가:', e);
    darkRangerRunBroken = true; dr.warm = false;
  }
}

function updateDarkRanger(dt){
  if (!DARK_RANGER.enabled || !DEATH_KNIGHT.enabled || !inSurface()) { dr.moving = false; return; }
  const s = darkRangerSpot();
  dr.t += dt;
  darkRangerWarmStep(dt);
  const dx = player.x - s.x, dy = player.y - s.y, d = Math.hypot(dx, dy), stop = DARK_RANGER.stopDist || 0;
  if (Math.abs(dx) > 1) dr.face = dx > 0 ? 1 : -1;                    // 항상 플레이어 쪽을 바라봄
  if (!dr.warm || !darkRangerRunOk() || Math.abs(zoom - zoomTarget) > .02) { dr.moving = false; return; }  // 달리기 그림이 준비되기 전 · 화면 배율이 바뀌는 중에는 서 있음
  if (dr.moving ? d <= stop : d <= stop + (DARK_RANGER.restartGap || 25)) { dr.moving = false; return; }   // 멈춘 뒤에는 조금 멀어져야 다시 달림(깜빡임 방지)
  dr.moving = true;
  const step = Math.min(d - stop, (DARK_RANGER.speed || 75) * dt);
  s.x += dx / d * step; s.y += dy / d * step;
  dr.phase = (dr.phase + step / (DarkRangerRun.RUN.stride * DarkRanger._internal.K * darkRangerK())) % 1;   // 한 사이클 = 보폭만큼 이동 → 발이 미끄러지지 않음
}

/* 처음 화면에 보일 때 한 번만 준비 — render-DarkRanger.js 를 못 쓰면 false(그리지 않음) */
function darkRangerBuild(k){
  try {
    if (typeof DarkRanger === 'undefined') throw new Error('render-DarkRanger.js 가 불러와지지 않음');
    return { cv: DarkRanger.createSprite(k * DR_RES), k };
  } catch (e) {
    console.warn('다크레인저 그림 사용 불가:', e);
    return false;
  }
}

function drawDarkRanger(cx, cy){
  const s = darkRangerSpot(), h = DARK_RANGER.height, k = h / DR_TALL;
  const x = s.x - cx, y = s.y - cy;
  if (x < -h || x > vw + h || y < -60 || y > vh + h + 60) return;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,.5)';                                                                // 발밑 그림자
  ctx.beginPath(); ctx.ellipse(x, y - 3, h * .2, h * .045, 0, 0, 6.3); ctx.fill();
  if (dr.moving && darkRangerRunOk()) {                                                            // 달리는 중: 달리기 사이클 (왼쪽을 보는 그림 · 오른쪽으로 달릴 땐 flip)
    try { DarkRangerRun.draw(ctx, x, y, k, { phase: dr.phase, flip: dr.face === 1, shadow: false }); ctx.restore(); return; }
    catch (e) { console.warn('다크레인저 달리기 그리기 실패:', e); darkRangerRunBroken = true; }
  }
  if (darkRangerArt === null || (darkRangerArt && darkRangerArt.k !== k)) darkRangerArt = darkRangerBuild(k);
  const art = darkRangerArt; if (!art) { ctx.restore(); return; }
  const bob = Math.sin(dr.t * 1.6) * h * .003;                                                     // 서 있을 땐 숨쉬기
  ctx.translate(x, y - bob); ctx.scale(-dr.face, 1);                                               // 그림은 왼쪽을 봄 — 오른쪽을 볼 땐 뒤집기 (데스나이트와 같은 규칙)
  ctx.drawImage(art.cv, -DR_FOOT.x * k, -DR_FOOT.y * k, DR_SIZE.w * k, DR_SIZE.h * k);
  ctx.restore();
}
