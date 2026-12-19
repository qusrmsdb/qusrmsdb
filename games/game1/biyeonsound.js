/* ==============================================================
   biyeonsound.js — 비연 소리 (audio.js · skillsound.js 다음에 로드)
   비연과 관련된 모든 소리를 sounds/biyeon/ 폴더의 파일로 재생한다 (이름·음량은 config-biyeon.js BIYEON_SOUND).
   · playBiyeon(이름, 음량배율)  : 효과음 재생. 처리했으면 true, 파일을 못 쓰고 옛 소리(old)도 없으면 false (bell.js 가 그때 합성 종소리를 냄)
   · updateBiyeonSound(dt)       : 매 프레임(main.js). 비연 보스전 동안 배경음악(bgm)을 서서히 켜고 끈다. 기본 배경음악은 같은 속도로 줄였다가 되돌림 (audio.js bgmDuck)
   · 파일을 못 불러오면(없거나 막힘) 그 소리는 config 의 old(기존 효과음)로 자동 대체 → 게임은 항상 소리가 난다.
   · 재생 방식은 skillsound.js 와 같다: 서버 주소(http/https)면 WebAudio(지연 적음·배경음악 끊김 없는 반복), index.html 더블클릭(file://)이면 <audio> 요소.
   · 음량: 효과음 = BIYEON_SOUND.sfx[이름].vol × 소리 패널 '효과음' / 배경음악 = BIYEON_SOUND.bgm.vol × 소리 패널 '배경음'
         ★ 로비 '비연 소리 미리듣기'(lobby-sound.js)에서 소리마다 고른 음량은 localStorage 'biyeonVol' 에 저장되고, config 의 vol 보다 우선해서 쓴다 (bsVol)
   · stopBiyeonSounds()          : 비연전이 끝날 때(field.js beginFieldOut) — 재생 중이던 비연 효과음·배경음악을 전부 즉시 멈춤. 이후 하늘이 개는 동안(phase 'out')에는 새 소리도 내지 않음
   ============================================================== */
"use strict";

const bsPools = {}, bsBufs = {}, bsFailed = {}, bsLast = {}, bsLoading = {}, bsPrimed = new WeakSet();
const bsFile = (e) => BIYEON_SOUND.dir + e.file;
const bsLive = new Set();     // 지금 재생 중인 WebAudio 효과음(AudioBufferSourceNode) — stopBiyeonSounds 가 멈춤

/* 소리마다 음량: 로비 미리듣기에서 정한 값(localStorage 'biyeonVol' = { 이름: 0~1 })이 있으면 그것, 없으면 config 의 vol */
function bsVol(name, dflt){
  try {
    const o = JSON.parse(localStorage.getItem('biyeonVol') || 'null'), v = o && o[name];
    if (typeof v === 'number' && isFinite(v)) return Math.max(0, Math.min(1, v));
  } catch(e){}
  return dflt;
}

/* ---------- 효과음 ---------- */
function bsPool(name){               // 이름마다 <audio> 풀 (처음 쓸 때 한 번)
  if (bsPools[name]) return bsPools[name];
  const e = BIYEON_SOUND.sfx[name], p = bsPools[name] = { list: [], idx: 0 };
  for (let i = 0; i < (e.pool || 2); i++) {
    const a = new Audio(bsFile(e));
    a.preload = 'auto';
    a.addEventListener('error', () => { bsFailed[name] = true; });
    p.list.push(a);
  }
  return p;
}
function bsLoadBuf(name){            // 서버 주소에서는 WebAudio 용으로도 읽어 둠 (file:// 이면 fetch 가 막혀 건너뜀)
  if (bsLoading[name] || bsBufs[name] || !AC || location.protocol === 'file:') return;
  bsLoading[name] = true;
  fetch(bsFile(BIYEON_SOUND.sfx[name])).then(r => r.ok ? r.arrayBuffer() : Promise.reject())
    .then(ab => new Promise(res => AC.decodeAudioData(ab, res, () => res(null))))
    .then(b => { if (b) bsBufs[name] = b; })
    .catch(() => { bsFailed[name] = true; });      // 파일이 없음(404) → 옛 소리로 대체
}
// 사용자 동작 안에서 <audio> 를 한 번 재생해 두면(아이폰 등) 나중에 마음대로 재생할 수 있다
function bsPrimeEl(a){
  if (bsPrimed.has(a) || a._pr === 1) return;
  a._pr = 1;
  const done = () => { if (a._pr !== 1) return; a._pr = 0; try { a.pause(); a.currentTime = 0; } catch(e){} a.muted = false; };
  try {
    a.muted = true;
    const r = a.play();
    if (r && r.then) r.then(() => { bsPrimed.add(a); done(); }).catch(() => { if (a._pr === 1) { a._pr = 0; a.muted = false; } });
    else { bsPrimed.add(a); done(); }
  } catch(e){ a._pr = 0; a.muted = false; }
}
function bsPrime(){
  if (!BIYEON_SOUND.enabled || IN_LOBBY) return;
  for (const name in BIYEON_SOUND.sfx) {
    const e = BIYEON_SOUND.sfx[name]; if (!e.file || bsFailed[name]) continue;
    bsPool(name).list.forEach(bsPrimeEl); bsLoadBuf(name);
  }
  const C = BIYEON_SOUND.bgm;
  if (C.enabled && C.file && !bsB.failed) { bsPrimeEl(bsBgmEl()); bsBgmLoadBuf(); }
}
['touchend','pointerup','mouseup','click','keydown'].forEach(ev => {
  window.addEventListener(ev, bsPrime, { passive: true, capture: true });
});

function bsOld(e, scale){            // 파일을 못 쓸 때: 옛 효과음으로 대신
  if (!e.old) return false;
  for (const o of e.old) play(o[0], o[1] * scale);
  return true;
}

/* 비연 효과음 재생. scale = 음량 배율(기본 1) */
function playBiyeon(name, scale){
  const e = BIYEON_SOUND.sfx[name]; if (!e) return false;
  if (scale == null) scale = 1;
  if (!BIYEON_SOUND.enabled || !e.file || bsFailed[name]) return bsOld(e, scale);
  if (duel.field && duel.field.phase === 'out') return true;      // 비연전이 끝나 하늘이 개는 중 — 새 소리는 내지 않음 (stopBiyeonSounds 로 멈춘 뒤 다시 울리지 않게)
  const v = bsVol(name, e.vol) * scale * sfxVol;
  if (!audioReady || v < .002) return true;
  const now = performance.now();
  if (e.gap && bsLast[name] && now - bsLast[name] < e.gap) return true;
  bsLast[name] = now;

  bsLoadBuf(name);
  if (AC && bsBufs[name] && webAudioOK() && AC.state === 'running') {
    const src = AC.createBufferSource(), g = AC.createGain();
    src.buffer = bsBufs[name]; g.gain.value = v;
    src.connect(g); g.connect(AC.destination); src.start();
    bsLive.add(src); src.onended = () => { bsLive.delete(src); try { src.disconnect(); g.disconnect(); } catch(e){} };
    return true;
  }
  const p = bsPool(name);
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

/* ---------- 배경음악 (비연 보스전) ---------- */
const bsB = { level: 0, running: false, mode: '', src: null, gain: null, el: null, buf: null, loading: false, failed: false, retry: 0 };
const bsBgmUrl = () => BIYEON_SOUND.dir + BIYEON_SOUND.bgm.file;
function bsBgmEl(){
  if (bsB.el) return bsB.el;
  const a = bsB.el = new Audio(bsBgmUrl());
  a.preload = 'auto'; a.loop = true;
  a.addEventListener('error', () => { bsB.failed = true; });
  return a;
}
function bsBgmLoadBuf(){
  if (bsB.loading || bsB.buf || !AC || location.protocol === 'file:') return;
  bsB.loading = true;
  fetch(bsBgmUrl()).then(r => r.ok ? r.arrayBuffer() : Promise.reject())
    .then(ab => new Promise(res => AC.decodeAudioData(ab, res, () => res(null))))
    .then(b => { if (b) bsB.buf = b; })
    .catch(() => { bsB.failed = true; });
}

/* 지금 비연 배경음악이 나와야 하는가 */
function bsBgmWanted(){
  const C = BIYEON_SOUND.bgm;
  if (!BIYEON_SOUND.enabled || !C.enabled || !C.file || bsB.failed || IN_LOBBY || !audioReady) return false;
  const F = duel.field;
  if (F) return !F.won && (F.phase === 'fight' || (F.phase === 'intro' && C.from === 'intro'));      // 현장 보스전 (field.js) — 비연을 쓰러뜨리거나 'out' 이 되면 꺼짐
  const b = duel.biyeon;
  return false;
}
function bsBgmRun(){
  if (bsB.running) return;
  bsB.running = true;
  bsBgmLoadBuf();
  if (AC && bsB.buf && webAudioOK() && AC.state === 'running') {       // WebAudio: 끊김 없는 반복
    const src = AC.createBufferSource(), g = AC.createGain();
    src.buffer = bsB.buf; src.loop = true; g.gain.value = 0;
    src.connect(g); g.connect(AC.destination); src.start();
    bsB.src = src; bsB.gain = g; bsB.mode = 'wa';
  } else {                                                              // <audio loop> (file:// · 아직 못 읽었을 때)
    const a = bsBgmEl(); a.volume = 0;
    try { a.currentTime = 0; } catch(e){}
    const r = a.play(); if (r && r.catch) r.catch(() => {});
    bsB.mode = 'el'; bsB.retry = performance.now() + 1000;
  }
}
function bsBgmStop(){
  if (!bsB.running) return;
  bsB.running = false;
  if (bsB.mode === 'wa') { try { bsB.src.stop(); bsB.src.disconnect(); bsB.gain.disconnect(); } catch(e){} bsB.src = bsB.gain = null; }
  else if (bsB.el) { try { bsB.el.pause(); bsB.el.currentTime = 0; } catch(e){} }
  bsB.mode = '';
}
function bsBgmApply(){
  const v = bsVol('bgm', BIYEON_SOUND.bgm.vol) * bgmVol * bsB.level;
  if (bsB.mode === 'wa') bsB.gain.gain.setTargetAtTime(v, AC.currentTime, .05);
  else if (bsB.el) {
    bsB.el.volume = Math.max(0, Math.min(1, v));
    const now = performance.now();
    if (bsB.el.paused && !document.hidden && now > bsB.retry) { bsB.retry = now + 1000; const r = bsB.el.play(); if (r && r.catch) r.catch(() => {}); }
  }
}
document.addEventListener('visibilitychange', () => { if (document.hidden && bsB.mode === 'el' && bsB.el) { try { bsB.el.pause(); } catch(e){} } });

/* 비연전이 끝났을 때 (field.js beginFieldOut) — sounds/biyeon 에서 재생 중이던 소리를 전부 즉시 멈춘다 (효과음 · 배경음악) */
function stopBiyeonSounds(){
  bsLive.forEach(src => { try { src.onended = null; src.stop(); src.disconnect(); } catch(e){} });
  bsLive.clear();
  for (const name in bsPools) bsPools[name].list.forEach(a => { try { a.pause(); a.currentTime = 0; } catch(e){} });
  bsB.level = 0; bsBgmStop();
  if (typeof bgmDuck !== 'undefined' && !(typeof nsB !== 'undefined' && nsB.running)) { bgmDuck = 1; if (bgm && AC) bgm.out.gain.setTargetAtTime(bgmGain(), AC.currentTime, .1); }   // 기본 배경음악은 바로 제 음량으로
}

/* 매 프레임 (main.js) */
function updateBiyeonSound(dt){
  const C = BIYEON_SOUND.bgm, step = dt / Math.max(.05, C.fade || 1.5);
  bsB.level = Math.max(0, Math.min(1, bsB.level + (bsBgmWanted() ? step : -step)));
  if (bsB.level > 0) bsBgmRun(); else bsBgmStop();
  if (bsB.running) bsBgmApply();
  const duck = (bsB.running ? 1 - bsB.level : 1) * (typeof nsB !== 'undefined' && nsB.running ? 1 - nsB.level : 1);   // 기본 배경음악은 비연 · 네크로맨서(necrosound.js) 배경음악이 커지는 만큼 줄어듦
  if (duck !== bgmDuck) { bgmDuck = duck; if (bgm && AC) bgm.out.gain.setTargetAtTime(bgmGain(), AC.currentTime, .1); }
}
