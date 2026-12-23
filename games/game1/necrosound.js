/* ==============================================================
   necrosound.js — 네크로맨서 소리 (audio.js · skillsound.js 다음에 로드)
   네크로맨서와 관련된 모든 소리를 sounds/necromancer/ 폴더의 파일로 재생한다 (이름·음량은 config-sound.js NECRO_SOUND).
   · playNecro(이름, 음량배율)  : 효과음 재생. 처리했으면 true, 파일을 못 쓰고 옛 소리(old)도 없으면 false (bell.js 가 그때 합성 종소리를 냄)
   · updateNecroSound(dt)       : 매 프레임(main.js). 네크로맨서 배경음악(1페이즈 bgm · 2페이즈 bgm2)을 서서히 켜고 끈다. 헬 게이트 무릎 꿇기~문 열림 동안은 전부 끔 (체력이 hgMute.hp 미만이면 발동 즉시 끊음). 기본 배경음악은 같은 속도로 줄였다가 되돌림 (audio.js bgmDuck)
   · 파일을 못 불러오면(없거나 막힘) 그 소리는 config 의 old(기존 효과음)로 자동 대체 → 게임은 항상 소리가 난다.
   · 재생 방식은 skillsound.js 와 같다: 서버 주소(http/https)면 WebAudio(지연 적음·배경음악 끊김 없는 반복), index.html 더블클릭(file://)이면 <audio> 요소.
   · 음량: 효과음 = NECRO_SOUND.sfx[이름].vol × 소리 패널 '효과음' / 배경음악 = NECRO_SOUND.bgm.vol × 소리 패널 '배경음'
   ============================================================== */
"use strict";

const nsPools = {}, nsBufs = {}, nsFailed = {}, nsLast = {}, nsLoading = {}, nsPrimed = new WeakSet();
const nsFile = (e) => NECRO_SOUND.dir + e.file;

/* ---------- 효과음 ---------- */
function nsPool(name){               // 이름마다 <audio> 풀 (처음 쓸 때 한 번)
  if (nsPools[name]) return nsPools[name];
  const e = NECRO_SOUND.sfx[name], p = nsPools[name] = { list: [], idx: 0 };
  for (let i = 0; i < (e.pool || 2); i++) {
    const a = new Audio(nsFile(e));
    a.preload = 'auto';
    a.addEventListener('error', () => { nsFailed[name] = true; });
    p.list.push(a);
  }
  return p;
}
function nsLoadBuf(name){            // 서버 주소에서는 WebAudio 용으로도 읽어 둠 (file:// 이면 fetch 가 막혀 건너뜀)
  if (nsLoading[name] || nsBufs[name] || !AC || location.protocol === 'file:') return;
  nsLoading[name] = true;
  fetch(nsFile(NECRO_SOUND.sfx[name])).then(r => r.ok ? r.arrayBuffer() : Promise.reject())
    .then(ab => new Promise(res => AC.decodeAudioData(ab, res, () => res(null))))
    .then(b => { if (b) nsBufs[name] = b; })
    .catch(() => { nsFailed[name] = true; });      // 파일이 없음(404) → 옛 소리로 대체
}
// 사용자 동작 안에서 <audio> 를 한 번 재생해 두면(아이폰 등) 나중에 마음대로 재생할 수 있다
function nsPrimeEl(a){
  if (nsPrimed.has(a) || a._pr === 1) return;
  a._pr = 1;
  const done = () => { if (a._pr !== 1) return; a._pr = 0; try { a.pause(); a.currentTime = 0; } catch(e){} a.muted = false; };
  try {
    a.muted = true;
    const r = a.play();
    if (r && r.then) r.then(() => { nsPrimed.add(a); done(); }).catch(() => { if (a._pr === 1) { a._pr = 0; a.muted = false; } });
    else { nsPrimed.add(a); done(); }
  } catch(e){ a._pr = 0; a.muted = false; }
}
function nsPrime(){
  if (!NECRO_SOUND.enabled || IN_LOBBY) return;
  for (const name in NECRO_SOUND.sfx) {
    const e = NECRO_SOUND.sfx[name]; if (!e.file || nsFailed[name]) continue;
    nsPool(name).list.forEach(nsPrimeEl); nsLoadBuf(name);
  }
  for (const tr of nsTracks) { const C = tr.cfg(); if (C && C.enabled && C.file && !tr.failed) { nsPrimeEl(nsBgmEl(tr)); nsBgmLoadBuf(tr); } }
}
['touchend','pointerup','mouseup','click','keydown'].forEach(ev => {
  window.addEventListener(ev, nsPrime, { passive: true, capture: true });
});

function nsOld(e, scale){            // 파일을 못 쓸 때: 옛 효과음으로 대신
  if (!e.old) return false;
  for (const o of e.old) play(o[0], o[1] * scale);
  return true;
}

/* 비연 효과음 재생. scale = 음량 배율(기본 1) */
function playNecro(name, scale){
  const e = NECRO_SOUND.sfx[name]; if (!e) return false;
  if (scale == null) scale = 1;
  if (!NECRO_SOUND.enabled || !e.file || nsFailed[name]) return nsOld(e, scale);
  const v = e.vol * scale * sfxVol;
  if (!audioReady || v < .002) return true;
  const now = performance.now();
  if (e.gap && nsLast[name] && now - nsLast[name] < e.gap) return true;
  nsLast[name] = now;

  nsLoadBuf(name);
  if (AC && nsBufs[name] && webAudioOK() && AC.state === 'running') {
    const src = AC.createBufferSource(), g = AC.createGain();
    src.buffer = nsBufs[name]; g.gain.value = v;
    src.connect(g); g.connect(AC.destination); src.start();
    return true;
  }
  const p = nsPool(name);
  let a = p.list.find(c => c._pr !== 1 && (c.paused || c.ended));        // 놀고 있는 것 먼저
  if (!a) {
    for (let i = 0; i < p.list.length && !a; i++) { const c = p.list[(p.idx + i) % p.list.length]; if (c._pr !== 1) a = c; }
    if (!a) { a = p.list[p.idx % p.list.length]; a._pr = 2; a.muted = false; }   // 모두 시험 재생 중이면 하나를 뺏어서 진짜 재생
    p.idx++;
  }
  a.volume = Math.min(1, v);
  try { a.currentTime = 0; } catch(e){}
  const r = a.play();
  if (r && r.catch) r.catch(() => {});
  return true;
}

/* ---------- 배경음악 (네크로맨서 전투) ----------
   곡은 2개: p1 = 1페이즈(고블린 동굴 · NECRO_SOUND.bgm) / p2 = 2페이즈(스틱스 강 · NECRO_SOUND.bgm2).
   ·헬 게이트 무릎 꿇기(kneel) ~ 마법진(cast) ~ 문 열림(open) 동안은 네크로맨서 곡도, 그 맵의 기본 곡도 모두 꺼진다 (NECRO_SOUND.bgm.hgMute).
    스틱스 강에 도착하면 2페이즈 곡이 서서히 켜진다. */
const nsMkTrack = (key, cfg) => ({ key, cfg, level: 0, running: false, mode: '', src: null, gain: null, el: null, buf: null, loading: false, failed: false, retry: 0 });
const nsTracks = [nsMkTrack('p1', () => NECRO_SOUND.bgm), nsMkTrack('p2', () => NECRO_SOUND.bgm2)];
const nsB = nsTracks[0];      // (예전 이름 · p1) — 외부에서 nsB 를 직접 쓰지 말고 nsBgmRunning() / nsBgmDuck() 를 쓰세요
let nsMute = 0;               // 헬 게이트 침묵 0 → 1 (서서히)
const nsUrl = (tr) => NECRO_SOUND.dir + tr.cfg().file;
function nsBgmEl(tr){
  if (tr.el) return tr.el;
  const a = tr.el = new Audio(nsUrl(tr));
  a.preload = 'auto'; a.loop = true;
  a.addEventListener('error', () => { tr.failed = true; });
  return a;
}
function nsBgmLoadBuf(tr){
  if (tr.loading || tr.buf || !AC || location.protocol === 'file:') return;
  tr.loading = true;
  fetch(nsUrl(tr)).then(r => r.ok ? r.arrayBuffer() : Promise.reject())
    .then(ab => new Promise(res => AC.decodeAudioData(ab, res, () => res(null))))
    .then(b => { if (b) tr.buf = b; })
    .catch(() => { tr.failed = true; });
}
const nsPhase2 = () => typeof necroPhase2 === 'function' && necroPhase2();
/* 헬 게이트 연출 중(무릎 꿇기 · 마법진 · 문 열림)인가 — 이때 배경음악을 모두 끈다 */
function nsHgSilent(){
  const M = NECRO_SOUND.bgm.hgMute;
  if (!NECRO_SOUND.enabled || !M || !M.on || typeof hellGate === 'undefined' || !hellGate) return false;
  const st = hellGate.st;
  return st === 'kneel' || st === 'cast' || st === 'open';
}

/* 헬 게이트 시전 중(이동부터) 네크로맨서 체력이 hgMute.hp 미만인가 — 참이면 서서히가 아니라 즉시 끊음 */
function nsHgCut(){
  if (typeof necroDoom !== 'undefined' && necroDoom.t >= 0) return true;   // 백골의 심판: 음악 즉시 정지
  const M = NECRO_SOUND.bgm.hgMute;
  if (!NECRO_SOUND.enabled || !M || !M.on || typeof hellGate === 'undefined' || !hellGate || !hellGate.st) return false;
  return necromancer.hp < necromancer.maxHp * (M.hp || 0);
}

/* 지금 이 곡이 나와야 하는가 — 네크로맨서가 나와 있고(살아 있고) 플레이어가 같은 맵에 있을 때. p1 은 1페이즈, p2 는 2페이즈에서만 */
function nsBgmWanted(tr){
  const C = tr.cfg();
  if (!NECRO_SOUND.enabled || !C || !C.enabled || !C.file || tr.failed || IN_LOBBY || !audioReady) return false;
  if (!(NECROMANCER.enabled && monsters.includes(necromancer) && !necromancer.dead && !pdeath.on && mapNow() === necromancer.map)) return false;
  return (tr.key === 'p2') === nsPhase2();
}
function nsBgmRun(tr){
  if (tr.running) return;
  tr.running = true;
  nsBgmLoadBuf(tr);
  if (AC && tr.buf && webAudioOK() && AC.state === 'running') {       // WebAudio: 끊김 없는 반복
    const src = AC.createBufferSource(), g = AC.createGain();
    src.buffer = tr.buf; src.loop = true; g.gain.value = 0;
    src.connect(g); g.connect(AC.destination); src.start();
    tr.src = src; tr.gain = g; tr.mode = 'wa';
  } else {                                                              // <audio loop> (file:// · 아직 못 읽었을 때)
    const a = nsBgmEl(tr); a.volume = 0;
    try { a.currentTime = 0; } catch(e){}
    const r = a.play(); if (r && r.catch) r.catch(() => {});
    tr.mode = 'el'; tr.retry = performance.now() + 1000;
  }
}
function nsBgmStop(tr){
  if (!tr.running) return;
  tr.running = false;
  if (tr.mode === 'wa') { try { tr.src.stop(); tr.src.disconnect(); tr.gain.disconnect(); } catch(e){} tr.src = tr.gain = null; }
  else if (tr.el) { try { tr.el.pause(); tr.el.currentTime = 0; } catch(e){} }
  tr.mode = '';
}
function nsBgmApply(tr){
  const v = tr.cfg().vol * bgmVol * tr.level * (1 - nsMute);
  if (tr.mode === 'wa') tr.gain.gain.setTargetAtTime(v, AC.currentTime, .05);
  else if (tr.el) {
    tr.el.volume = Math.max(0, Math.min(1, v));
    const now = performance.now();
    if (tr.el.paused && !document.hidden && now > tr.retry) { tr.retry = now + 1000; const r = tr.el.play(); if (r && r.catch) r.catch(() => {}); }
  }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) nsTracks.forEach(tr => { if (tr.mode === 'el' && tr.el) { try { tr.el.pause(); } catch(e){} } }); });

/* 네크로맨서 곡이 하나라도 재생 중인가 (biyeonsound.js 가 기본 배경음악 음량을 정할 때 씀) */
const nsBgmRunning = () => nsTracks.some(tr => tr.running);
/* 그 맵의 기본 배경음악 음량 배율 0~1 — 네크로맨서 곡이 커지는 만큼 줄고, 헬 게이트 침묵 중에는 0 (biyeonsound.js updateBiyeonSound 가 비연 것과 곱함) */
function nsBgmDuck(){
  const lv = Math.max(0, ...nsTracks.map(tr => tr.running ? tr.level : 0));
  return (1 - lv) * (1 - nsMute);
}

/* 매 프레임 (main.js) — 기본 배경음악 줄이기(bgmDuck)는 biyeonsound.js updateBiyeonSound 가 비연·네크로맨서 것을 곱해서 한 번에 처리 */
function updateNecroSound(dt){
  const M = NECRO_SOUND.bgm.hgMute;
  if (nsHgCut()) {   // 네크로맨서 곡 · 맵 기본 곡 모두 즉시 정지
    if (nsMute < 1 || nsBgmRunning()) bgmCut();
    nsMute = 1;
    for (const tr of nsTracks) { tr.level = 0; nsBgmStop(tr); }
    return;
  }
  nsMute = Math.max(0, Math.min(1, nsMute + (nsHgSilent() ? 1 : -1) * dt / Math.max(.05, (M && M.fade) || .35)));
  for (const tr of nsTracks) {
    const C = tr.cfg(), step = dt / Math.max(.05, (C && C.fade) || 1.5);
    tr.level = Math.max(0, Math.min(1, tr.level + (nsBgmWanted(tr) ? step : -step)));
    if (tr.level > 0) nsBgmRun(tr); else nsBgmStop(tr);
    if (tr.running) nsBgmApply(tr);
  }
}
