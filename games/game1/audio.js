/* ==============================================================
   audio.js — 소리 (main.js 다음에 로드)
   효과음(base64 데이터 · 재생 · 아이폰 대응) · 배경음악(코드로 합성) · 소리 패널(음량 슬라이더).
   ※ 아래 SND_DATA 한 줄은 효과음 파일을 글자로 바꾼 데이터라 길고 수정하지 않는 것이 좋습니다.
   ============================================================== */
"use strict";

/* ---------- 사운드 ---------- */
const SND_DATA = {
"slash": "data:audio/mpeg;base64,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", 

"hit": "data:audio/mpeg;base64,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", 

"kill": "data:audio/mpeg;base64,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", 

"levelup": "data:audio/mpeg;base64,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"};
const SOUNDS = ['slash','hit','kill','levelup'];
const MIN_GAP = {slash:85, hit:60, kill:60, levelup:300};
const lastPlay = {};
// 효과음 · 배경음 음량 (소리 패널에서 조절, 브라우저에 저장)
const clamp01 = (v) => Math.max(0, Math.min(1, v));
let sfxVol = clamp01(num('sfxVol', SOUND.sfxDefault));
let bgmVol = clamp01(num('bgmVol', localStorage.getItem('bgm') === 'off' ? 0 : SOUND.bgmDefault));

// 효과음 파일 경로 (config.js SOUND_FILES). 파일 이름이 없으면 내장 데이터(SND_DATA)를 씀
const sfxFile = (k) => (SOUND_FILES.sfx[k] ? SOUND_FILES.dir + SOUND_FILES.sfx[k] : '');
const sfxSrc = (k) => sfxFile(k) || SND_DATA[k];

let AC = null;
const BUF = {};
const POOL = {};
SOUNDS.forEach(k => {
  POOL[k] = { list: [], idx: 0 };
  for (let i = 0; i < 5; i++) {
    const a = new Audio(sfxSrc(k));
    a.preload = 'auto';
    a.addEventListener('error', () => { if (a.src !== SND_DATA[k]) a.src = SND_DATA[k]; });   // 파일을 못 불러오면 내장 소리로 대신
    POOL[k].list.push(a);
  }
});

let audioReady = false;
let audioLoaded = false;
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const HAS_SESSION = !!(navigator.audioSession);
// 아이폰 무음 스위치가 켜져 있어도 소리가 나도록 (지원되는 기기에서)
try { if (HAS_SESSION) navigator.audioSession.type = 'playback'; } catch(e){}
// 무음 스위치 때문에 WebAudio가 묵음이 되는 아이폰(구형 iOS)은 <audio> 쪽으로 재생
const webAudioOK = () => !IOS || HAS_SESSION;
const primed = new WeakSet();

function unlock(){
  if (IN_LOBBY) return;      // 로비에서는 소리를 켜지 않는다 (배경음악은 게임에 들어간 뒤 시작)
  audioReady = true;
  const ACtx = window.AudioContext || window.webkitAudioContext;
  if (!AC && ACtx) {
    try { AC = new ACtx(); } catch(e) { AC = null; }
  }
  if (AC) {
    if (AC.state !== 'running') AC.resume().then(startBGM).catch(()=>{}); else startBGM();
    // 제스처 안에서 무음 버퍼를 한 번 재생해 오디오를 깨운다
    try {
      const b = AC.createBuffer(1, 1, 22050), s = AC.createBufferSource();
      s.buffer = b; s.connect(AC.destination); s.start(0);
    } catch(e){}
    if (!audioLoaded) {
      audioLoaded = true;
      SOUNDS.forEach(k => {
        fetch(sfxSrc(k))
          .then(r => r.ok ? r.arrayBuffer() : Promise.reject())
          .catch(() => fetch(SND_DATA[k]).then(r => r.arrayBuffer()))      // 파일이 없거나 막히면(file://) 내장 소리로
          .then(ab => new Promise(res => AC.decodeAudioData(ab, res, () => res(null))))
          .then(b => { if (b) BUF[k] = b; })
          .catch(()=>{});
      });
    }
  }
  // <audio> 요소는 사용자 터치 안에서 한 번 재생해 두어야 나중에 마음대로 재생할 수 있다
  SOUNDS.forEach(k => POOL[k].list.forEach(a => {
    if (primed.has(a)) return;
    try {
      a.muted = true;
      const r = a.play();
      const done = () => { try { a.pause(); a.currentTime = 0; } catch(e){} a.muted = false; };
      if (r && r.then) r.then(() => { primed.add(a); done(); }).catch(() => { a.muted = false; });
      else { primed.add(a); done(); }
    } catch(e){ a.muted = false; }
  }));
}
// 터치는 touchend/pointerup 에서야 '사용자 동작'으로 인정되는 브라우저가 많다
['touchstart','touchend','pointerdown','pointerup','mousedown','mouseup','click','keydown'].forEach(ev => {
  window.addEventListener(ev, unlock, { passive: true, capture: true });
});
document.addEventListener('visibilitychange', () => {
  if (!AC) return; if (document.hidden) AC.suspend().catch(()=>{}); else if (AC.state !== 'running') AC.resume().then(startBGM).catch(()=>{});
});

function play(k, vol){
  vol *= sfxVol;
  if (!audioReady || vol < .002) return;
  const now = performance.now();
  if (lastPlay[k] && now - lastPlay[k] < MIN_GAP[k]) return;
  lastPlay[k] = now;

  if (AC && BUF[k] && webAudioOK()) {
    if (AC.state === 'running') {
      const src = AC.createBufferSource();
      src.buffer = BUF[k];
      const g = AC.createGain();
      g.gain.value = vol;
      src.connect(g); g.connect(AC.destination);
      src.start();
      return;
    }
    AC.resume().catch(()=>{});   // 아직 깨어나지 않았으면 이번 소리는 <audio>로 대신 낸다
  }
  // AudioContext가 없는 화면(아이폰)용 — 미리 만들어둔 것을 돌려쓴다
  const p = POOL[k];
  const a = p.list[p.idx % p.list.length];
  p.idx++;
  a.volume = vol;
  try { a.currentTime = 0; } catch(e){}
  const r = a.play();
  if (r) r.catch(()=>{});
}

/* ---------- 배경음악: 어둡고 웅장한 오케스트라풍 (코드로 합성) ---------- */
let bgm = null;
const BGM_BASE = .22;                       // 배경음 슬라이더 100% 일 때의 실제 음량
let bgmDuck = 1;                          // 비연 보스전 배경음악이 나오는 동안 기본 배경음악을 줄이는 배율 0~1 (biyeonsound.js 가 바꿈)
const bgmGain = () => BGM_BASE * bgmVol * bgmDuck;

function bgmCut(){                        // 기본 배경음악을 서서히가 아니라 바로 끔 (necrosound.js 헬 게이트)
  bgmDuck = 0; bgmMaster = 0;
  if (!bgm || !AC) return;
  const g = bgm.out.gain;
  if (g.cancelScheduledValues) { g.cancelScheduledValues(AC.currentTime); g.setValueAtTime(0, AC.currentTime); }
  for (const u in bgmTracks) { const el = bgmTracks[u].el; if (el) el.volume = 0; }
}

/* ---------- 소리 패널: 효과음 · 배경음 음량 ---------- */
const sndBtn = document.getElementById('sndBtn'), soundPanel = document.getElementById('soundPanel'),
      sfxRange = document.getElementById('sfxRange'), bgmRange = document.getElementById('bgmRange'),
      sfxVal = document.getElementById('sfxVal'), bgmVal = document.getElementById('bgmVal');
function paintVol(){
  sfxRange.value = Math.round(sfxVol * 100); sfxVal.textContent = Math.round(sfxVol * 100) + '%';
  bgmRange.value = Math.round(bgmVol * 100); bgmVal.textContent = Math.round(bgmVol * 100) + '%';
  sndBtn.textContent = (sfxVol === 0 && bgmVol === 0) ? '소리 OFF' : '소리';
}
function closeSound(){ soundPanel.classList.remove('show'); }
function openSound(){
  closeStats(); closeMenu();
  soundPanel.classList.add('show'); paintVol();
  const r = sndBtn.getBoundingClientRect(), w = soundPanel.offsetWidth;
  soundPanel.style.top = 'auto';
  soundPanel.style.bottom = (uiH + 8) + 'px';               // 하단 UI 패널 바로 위로 펼침 (버튼들을 가리지 않게)
  soundPanel.style.left = Math.max(12, Math.min(vw - w - 12, r.right - w)) + 'px';
}
sndBtn.addEventListener('click', e => { e.stopPropagation(); unlock(); soundPanel.classList.contains('show') ? closeSound() : openSound(); });
soundPanel.addEventListener('click', e => e.stopPropagation());
sfxRange.addEventListener('input', () => { sfxVol = sfxRange.value / 100; put('sfxVol', sfxVol); paintVol(); });
sfxRange.addEventListener('change', () => { lastPlay.slash = 0; play('slash', .5); });     // 놓으면 미리듣기
bgmRange.addEventListener('input', () => {
  bgmVol = bgmRange.value / 100; put('bgmVol', bgmVol); paintVol();
  if (bgm && AC) bgm.out.gain.setTargetAtTime(bgmGain(), AC.currentTime, .08);
});

/* 배경음악: sounds/bgm/ 의 파일을 반복 재생. 맵마다 곡이 다르고(config.js SOUND_FILES.bgm.maps) 맵을 옮기면 서서히 바뀐다.
   기본 곡을 못 쓰면 아래 코드 합성곡(startBGMSynth)으로 대신. 다른 맵의 곡 파일만 못 쓰면 그 맵은 기본 곡으로.
   bgm.out.gain.setTargetAtTime(음량, …) 하나로 전체 음량을 바꾸는 점은 두 방식이 같다(audio.js · biyeonsound.js 가 그렇게 부름). */
let bgmFileFailed = false;
const bgmTracks = {};                                      // 파일 주소 → { url, level, buf, gain, src, el, loading, failed }
let bgmMaster = 1;                                         // <audio> 방식의 전체 음량 (bgm.out.gain.setTargetAtTime 이 바꿈)
const bgmFileUrl = () => (SOUND_FILES.bgm.enabled && SOUND_FILES.bgm.file) ? SOUND_FILES.dir + SOUND_FILES.bgm.file : '';
function bgmWantUrl(){                                     // 지금 맵에서 나와야 할 곡
  const dflt = bgmFileUrl(); if (!dflt) return '';
  let m = -1; try { m = mapNow(); } catch(e){}              // 전투 구역(비밀 전투 구역)이면 m >= 맵 수 → 기본 곡
  if ((SOUND_FILES.bgm.on || [])[m] === false) return '';
  let up = false; try { up = inSurface(); } catch(e){}
  const f = up ? SURFACE.bgm : (SOUND_FILES.bgm.maps || [])[m];
  const u = f ? SOUND_FILES.dir + f : dflt;
  return (bgmTracks[u] && bgmTracks[u].failed) ? dflt : u;
}
function bgmTrack(url){                                    // 곡 하나를 처음 쓸 때 준비 (서버 주소: WebAudio / file://: <audio loop>)
  let t = bgmTracks[url]; if (t) return t;
  t = bgmTracks[url] = { url, level: 0, buf: null, gain: null, src: null, el: null, loading: false, failed: false };
  if (location.protocol === 'file:') {
    const el = t.el = new Audio(url); el.loop = true; el.preload = 'auto'; el.volume = 0;
    el.addEventListener('error', () => { t.failed = true; try { el.pause(); } catch(e){} if (url === bgmFileUrl()) { bgmFileFailed = true; bgmStopFiles(); startBGMSynth(); } });
  } else {
    t.loading = true;
    fetch(url).then(r => r.ok ? r.arrayBuffer() : Promise.reject())
      .then(ab => new Promise((res, rej) => AC.decodeAudioData(ab, res, rej)))
      .then(buf => {
        t.loading = false; t.buf = buf;
        if (!bgm || !bgm.files) return;                   // 그 사이 합성곡으로 바뀌었으면 쓰지 않음
        t.gain = AC.createGain(); t.gain.gain.value = 0; t.gain.connect(bgm.out);
        t.src = AC.createBufferSource(); t.src.buffer = buf; t.src.loop = true; t.src.connect(t.gain); t.src.start();
      })
      .catch(() => { t.loading = false; t.failed = true; if (url === bgmFileUrl()) { bgmFileFailed = true; bgmStopFiles(); startBGMSynth(); } });
  }
  return t;
}
function bgmStopFiles(){                                   // 파일 방식 배경음악을 멈추고 치움 (기본 곡을 못 쓸 때 합성곡으로 넘어가기 전)
  for (const u in bgmTracks) { const t = bgmTracks[u]; try { if (t.src) t.src.stop(); if (t.el) t.el.pause(); } catch(e){} delete bgmTracks[u]; }
  if (bgm && bgm.files) { clearInterval(bgm.files); bgm = null; }
}
function bgmTick(dt){                                      // 곡마다 음량(level)을 목표(켜질 곡 1 / 나머지 0)로 서서히 이동
  const want = bgmWantUrl(), step = dt / Math.max(.2, SOUND_FILES.bgm.fade || 2);
  if (want) bgmTrack(want);
  for (const u in bgmTracks) {
    const t = bgmTracks[u], tgt = (u === want && !t.failed) ? 1 : 0;
    t.level = tgt > t.level ? Math.min(tgt, t.level + step) : Math.max(tgt, t.level - step);
    if (t.gain) t.gain.gain.value = t.level;
    if (t.el) {
      t.el.volume = clamp01(bgmMaster * t.level);
      if (t.level > 0 && t.el.paused && !document.hidden) { const r = t.el.play(); if (r && r.catch) r.catch(() => {}); }
      else if (t.level === 0 && !t.el.paused) { try { t.el.pause(); } catch(e){} }
    }
  }
}
function startBGM(){
  if (bgm || !AC || AC.state !== 'running') return;
  if (!bgmFileUrl() || bgmFileFailed) { startBGMSynth(); return; }
  bgmMaster = clamp01(bgmGain());
  let out;
  if (location.protocol === 'file:') out = { gain: { setTargetAtTime: (v) => { bgmMaster = v; } } };
  else { out = AC.createGain(); out.gain.value = 0; out.gain.linearRampToValueAtTime(bgmGain(), AC.currentTime + 3); out.connect(AC.destination); }
  bgm = { out };
  let last = performance.now();
  bgm.files = setInterval(() => { const n = performance.now(); bgmTick(Math.min(.5, (n - last) / 1000)); last = n; }, 100);
  bgmTick(.01);
}
document.addEventListener('visibilitychange', () => {     // <audio> 로 재생 중인 곡은 탭이 가려지면 멈춤 (보이면 bgmTick 이 다시 켬)
  if (!document.hidden) return;
  for (const u in bgmTracks) { const t = bgmTracks[u]; if (t.el) { try { t.el.pause(); } catch(e){} } }
});

/* ---------- 코드로 합성하는 기본 배경음악 (파일이 없을 때의 대체) ---------- */
function startBGMSynth(){
  if (bgm || !AC || AC.state !== 'running') return;
  const out = AC.createGain(); out.gain.value = 0;
  out.gain.linearRampToValueAtTime(bgmGain(), AC.currentTime + 3);
  const rev = AC.createConvolver(), wet = AC.createGain(), n = AC.sampleRate * 2.8, ib = AC.createBuffer(2, n, AC.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ib.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random()*2-1) * Math.pow(1 - i/n, 2.6); }
  rev.buffer = ib; wet.gain.value = .55;
  out.connect(AC.destination); out.connect(rev); rev.connect(wet); wet.connect(AC.destination);
  bgm = { out };
  const chords = [[38,50,57,65],[34,46,53,62],[31,43,50,58],[33,45,52,61]];
  const mf = k => 440 * Math.pow(2, (k - 69) / 12);
  let t = AC.currentTime + .1, ci = 0;
  function chord(t0, notes){
    notes.forEach((k, i) => [-7, 7].forEach(dt => {
      const o = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain();
      o.type = 'sawtooth'; o.frequency.value = mf(k); o.detune.value = dt;
      f.type = 'lowpass'; f.frequency.value = 380 + i * 140;
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.07, t0 + 2.6);
      g.gain.linearRampToValueAtTime(.07, t0 + 6); g.gain.linearRampToValueAtTime(0, t0 + 9);
      o.connect(f); f.connect(g); g.connect(out); o.start(t0); o.stop(t0 + 9.2);
    }));
  }
  function timp(t0, v){
    const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(120, t0); o.frequency.exponentialRampToValueAtTime(46, t0 + .3);
    g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + 1.4);
    o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + 1.5);
  }
  function sched(){
    while (t < AC.currentTime + 3) {
      chord(t, chords[ci % 4]); timp(t, .9); timp(t + 4, .55); timp(t + 4.55, .4);
      t += 8; ci++;
    }
  }
  sched(); setInterval(sched, 1000);
}

paintVol();
