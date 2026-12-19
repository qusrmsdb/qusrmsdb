/* ==============================================================
   necrosound.js — 네크로맨서 소리 (audio.js · skillsound.js 다음에 로드)
   네크로맨서와 관련된 모든 소리를 sounds/necromancer/ 폴더의 파일로 재생한다 (이름·음량은 config-sound.js NECRO_SOUND).
   · playNecro(이름, 음량배율)  : 효과음 재생. 처리했으면 true, 파일을 못 쓰고 옛 소리(old)도 없으면 false (bell.js 가 그때 합성 종소리를 냄)
   · updateNecroSound(dt)       : 매 프레임(main.js). 비연 보스전 동안 배경음악(bgm)을 서서히 켜고 끈다. 기본 배경음악은 같은 속도로 줄였다가 되돌림 (audio.js bgmDuck)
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
  const C = NECRO_SOUND.bgm;
  if (C.enabled && C.file && !nsB.failed) { nsPrimeEl(nsBgmEl()); nsBgmLoadBuf(); }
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

/* ---------- 배경음악 (비연 보스전) ---------- */
const nsB = { level: 0, running: false, mode: '', src: null, gain: null, el: null, buf: null, loading: false, failed: false, retry: 0 };
const nsBgmUrl = () => NECRO_SOUND.dir + NECRO_SOUND.bgm.file;
function nsBgmEl(){
  if (nsB.el) return nsB.el;
  const a = nsB.el = new Audio(nsBgmUrl());
  a.preload = 'auto'; a.loop = true;
  a.addEventListener('error', () => { nsB.failed = true; });
  return a;
}
function nsBgmLoadBuf(){
  if (nsB.loading || nsB.buf || !AC || location.protocol === 'file:') return;
  nsB.loading = true;
  fetch(nsBgmUrl()).then(r => r.ok ? r.arrayBuffer() : Promise.reject())
    .then(ab => new Promise(res => AC.decodeAudioData(ab, res, () => res(null))))
    .then(b => { if (b) nsB.buf = b; })
    .catch(() => { nsB.failed = true; });
}

/* 지금 네크로맨서 배경음악이 나와야 하는가 — 네크로맨서가 나와 있고(살아 있고) 플레이어가 같은 맵에 있을 때 */
function nsBgmWanted(){
  const C = NECRO_SOUND.bgm;
  if (!NECRO_SOUND.enabled || !C.enabled || !C.file || nsB.failed || IN_LOBBY || !audioReady) return false;
  return NECROMANCER.enabled && monsters.includes(necromancer) && !necromancer.dead && !pdeath.on && mapNow() === necromancer.map;
}
function nsBgmRun(){
  if (nsB.running) return;
  nsB.running = true;
  nsBgmLoadBuf();
  if (AC && nsB.buf && webAudioOK() && AC.state === 'running') {       // WebAudio: 끊김 없는 반복
    const src = AC.createBufferSource(), g = AC.createGain();
    src.buffer = nsB.buf; src.loop = true; g.gain.value = 0;
    src.connect(g); g.connect(AC.destination); src.start();
    nsB.src = src; nsB.gain = g; nsB.mode = 'wa';
  } else {                                                              // <audio loop> (file:// · 아직 못 읽었을 때)
    const a = nsBgmEl(); a.volume = 0;
    try { a.currentTime = 0; } catch(e){}
    const r = a.play(); if (r && r.catch) r.catch(() => {});
    nsB.mode = 'el'; nsB.retry = performance.now() + 1000;
  }
}
function nsBgmStop(){
  if (!nsB.running) return;
  nsB.running = false;
  if (nsB.mode === 'wa') { try { nsB.src.stop(); nsB.src.disconnect(); nsB.gain.disconnect(); } catch(e){} nsB.src = nsB.gain = null; }
  else if (nsB.el) { try { nsB.el.pause(); nsB.el.currentTime = 0; } catch(e){} }
  nsB.mode = '';
}
function nsBgmApply(){
  const v = NECRO_SOUND.bgm.vol * bgmVol * nsB.level;
  if (nsB.mode === 'wa') nsB.gain.gain.setTargetAtTime(v, AC.currentTime, .05);
  else if (nsB.el) {
    nsB.el.volume = Math.max(0, Math.min(1, v));
    const now = performance.now();
    if (nsB.el.paused && !document.hidden && now > nsB.retry) { nsB.retry = now + 1000; const r = nsB.el.play(); if (r && r.catch) r.catch(() => {}); }
  }
}
document.addEventListener('visibilitychange', () => { if (document.hidden && nsB.mode === 'el' && nsB.el) { try { nsB.el.pause(); } catch(e){} } });

/* 매 프레임 (main.js) — 기본 배경음악 줄이기(bgmDuck)는 biyeonsound.js updateBiyeonSound 가 비연·네크로맨서 것을 곱해서 한 번에 처리 */
function updateNecroSound(dt){
  const C = NECRO_SOUND.bgm, step = dt / Math.max(.05, C.fade || 1.5);
  nsB.level = Math.max(0, Math.min(1, nsB.level + (nsBgmWanted() ? step : -step)));
  if (nsB.level > 0) nsBgmRun(); else nsBgmStop();
  if (nsB.running) nsBgmApply();
}
