/* ==============================================================
   dksound.js — 데스나이트 발소리 (audio.js 다음에 로드)
   playDeathKnightStep(거리) : 묵직한 쇠 갑옷 발소리 3종을 번갈아 재생. 멀수록 작아짐.
   서버 주소면 WebAudio, index.html 더블클릭(file://)이면 <audio> 요소 (necrosound.js 와 같은 방식).
   설정: config-sound.js DEATH_KNIGHT_SOUND · 소리 생성: tools/make_dk_steps.py
   ============================================================== */
"use strict";

let dkStepN = 0;
const dkBufs = [], dkEls = DEATH_KNIGHT_SOUND.files.map(f => { const a = new Audio(DEATH_KNIGHT_SOUND.dir + f); a.preload = 'auto'; return a; });
let dkLoaded = false;
const dkPrimed = new WeakSet();
function dkPrime(){   // 사용자 동작 안에서 한 번 깨워 둠 (아이폰 등)
  if (IN_LOBBY || !DEATH_KNIGHT_SOUND.enabled) return;
  for (const a of dkEls) {
    if (dkPrimed.has(a)) continue;
    dkPrimed.add(a); a.muted = true;
    const r = a.play();
    if (r) r.then(() => { a.pause(); a.currentTime = 0; a.muted = false; }).catch(() => { dkPrimed.delete(a); a.muted = false; });
  }
  if (!dkLoaded && AC && location.protocol !== 'file:') {
    dkLoaded = true;
    DEATH_KNIGHT_SOUND.files.forEach((f, i) => fetch(DEATH_KNIGHT_SOUND.dir + f).then(r => r.arrayBuffer())
      .then(ab => AC.decodeAudioData(ab, b => { dkBufs[i] = b; }, () => {})).catch(() => {}));
  }
}
['touchend', 'pointerup', 'mouseup', 'click', 'keydown'].forEach(ev => window.addEventListener(ev, dkPrime, { passive: true, capture: true }));

function playDeathKnightStep(dist){
  const S = DEATH_KNIGHT_SOUND; if (!S.enabled || !audioReady) return;
  const v = S.vol * sfxVol * Math.max(0, Math.min(1, (S.far - dist) / (S.far - S.near)));
  if (v < .002) return;
  const i = dkStepN++ % S.files.length;
  if (AC && dkBufs[i] && webAudioOK() && AC.state === 'running') {
    const src = AC.createBufferSource(), g = AC.createGain();
    src.buffer = dkBufs[i]; g.gain.value = v; src.connect(g); g.connect(AC.destination); src.start();
    return;
  }
  const a = dkEls[i]; a.muted = false; a.volume = Math.min(1, v);
  try { a.currentTime = 0; } catch (e) {}
  const r = a.play(); if (r) r.catch(() => {});
}
