/* ==============================================================
   skillsound.js — 스킬 타격음 (audio.js 다음에 로드)
   Rising Slash · Storm Blade 가 적을 맞힐 때 나는 소리를 sounds/ 폴더의 wav 에서 골라 재생한다.
   · 번호 0 = 기존 효과음(hit) 그대로 / 1~10 = sounds/<스킬폴더>/소리N.wav
   · 소리 패널의 선택 상자에서 고르면 저장되고(localStorage) 바로 미리듣기가 나온다.
   · 파일을 못 불러오면(없거나 막힘) 자동으로 기존 hit 소리로 대신 낸다 → 게임은 항상 소리가 난다.
   · 재생 방식은 audio.js 와 같다: AudioContext 로 디코딩이 되면(서버 주소로 열었을 때) WebAudio,
     아니면(index.html 더블클릭 = file://) <audio> 요소 풀. 음량은 효과음 슬라이더(sfxVol)를 따른다.
   ============================================================== */
"use strict";

const SKILL_SOUND = {
  risingSlash: { dir: 'sounds/rising_slash', gap: 70,  pool: 5 },   // gap: 같은 소리 재생 최소 간격(ms)
  stormBlade:  { dir: 'sounds/storm_blade',  gap: 140, pool: 4 },   // Storm Blade 는 초당 20번 맞아서 간격을 넓게
};
const SKILL_SOUND_COUNT = 10;

const skillPick = {
  risingSlash: Math.max(0, Math.min(SKILL_SOUND_COUNT, Math.floor(num(K.rsSnd, SKILL_SFX.risingSlash)))),
  stormBlade:  Math.max(0, Math.min(SKILL_SOUND_COUNT, Math.floor(num(K.sbSnd, SKILL_SFX.stormBlade)))),
};
const skillPickKey = { risingSlash: K.rsSnd, stormBlade: K.sbSnd };

const skPools = {}, skBufs = {}, skFailed = {}, skLast = {}, skLoading = {}, skPrimed = new WeakSet();
const skUrl = (kind, n) => SKILL_SOUND[kind].dir + '/' + encodeURIComponent('소리' + n + '.wav');

// 해당 소리의 <audio> 풀을 만들어 둔다(처음 쓸 때 한 번)
function skPool(kind, n){
  const key = kind + ':' + n;
  if (skPools[key]) return skPools[key];
  const p = skPools[key] = { list: [], idx: 0 };
  for (let i = 0; i < SKILL_SOUND[kind].pool; i++) {
    const a = new Audio(skUrl(kind, n));
    a.preload = 'auto';
    a.addEventListener('error', () => { skFailed[key] = true; });
    p.list.push(a);
  }
  return p;
}
// 서버 주소(http/https)에서는 WebAudio 로도 읽어 둔다 (지연이 적고 겹쳐 울려도 안정적). file:// 이면 fetch 가 막혀 조용히 건너뜀
function skLoadBuf(kind, n){
  const key = kind + ':' + n;
  if (skLoading[key] || skBufs[key] || !AC || location.protocol === 'file:') return;
  skLoading[key] = true;
  fetch(skUrl(kind, n)).then(r => r.ok ? r.arrayBuffer() : Promise.reject())
    .then(ab => new Promise(res => AC.decodeAudioData(ab, res, () => res(null))))
    .then(b => { if (b) skBufs[key] = b; })
    .catch(() => {});
}
// 사용자 동작 안에서 <audio> 를 한 번 재생해 두면(아이폰 등) 나중에 마음대로 재생할 수 있다
// a._pr : 1 = 지금 '무음 시험 재생' 중 / 2 = 그 사이에 진짜 재생이 끼어들어 시험 재생을 취소함
function skPrime(){
  for (const kind in skillPick) {
    const n = skillPick[kind]; if (!n) continue;
    const p = skPool(kind, n); skLoadBuf(kind, n);
    p.list.forEach(a => {
      if (skPrimed.has(a) || a._pr === 1) return;
      a._pr = 1;
      const done = () => { if (a._pr !== 1) return; a._pr = 0; try { a.pause(); a.currentTime = 0; } catch(e){} a.muted = false; };
      try {
        a.muted = true;
        const r = a.play();
        if (r && r.then) r.then(() => { skPrimed.add(a); done(); }).catch(() => { if (a._pr === 1) { a._pr = 0; a.muted = false; } });
        else { skPrimed.add(a); done(); }
      } catch(e){ a._pr = 0; a.muted = false; }
    });
  }
}
['touchend','pointerup','mouseup','click','keydown'].forEach(ev => {
  window.addEventListener(ev, skPrime, { passive: true, capture: true });
});

/* 스킬 타격음 재생. kind = 'risingSlash' | 'stormBlade', vol = 기본 음량(0~1, 효과음 슬라이더가 곱해짐)
   force = true 면 간격 제한 없이 바로 재생(미리듣기용) */
function playSkillHit(kind, vol, force){
  const n = skillPick[kind], cfg = SKILL_SOUND[kind];
  if (!n) { play('hit', vol); return; }                       // 0 = 기존 효과음
  const key = kind + ':' + n;
  if (skFailed[key]) { play('hit', vol); return; }            // 파일을 못 불러오면 기존 hit 로 대신
  const v = vol * sfxVol;
  if (!audioReady || v < .002) return;
  const now = performance.now();
  if (!force && skLast[kind] && now - skLast[kind] < cfg.gap) return;
  skLast[kind] = now;

  skLoadBuf(kind, n);
  if (AC && skBufs[key] && webAudioOK() && AC.state === 'running') {
    const src = AC.createBufferSource(), g = AC.createGain();
    src.buffer = skBufs[key]; g.gain.value = v;
    src.connect(g); g.connect(AC.destination); src.start();
    return;
  }
  const p = skPool(kind, n);
  let a = null;
  for (let i = 0; i < p.list.length && !a; i++) { const c = p.list[(p.idx + i) % p.list.length]; if (c._pr !== 1) a = c; }
  if (!a) { a = p.list[p.idx % p.list.length]; a._pr = 2; a.muted = false; }   // 모두 시험 재생 중이면 하나를 뺏어서 진짜 재생
  p.idx++;
  a.volume = Math.min(1, v);
  try { a.currentTime = 0; } catch(e){}
  const r = a.play();
  if (r && r.catch) r.catch(() => {});
}

/* ---------- 소리 패널의 선택 상자 ---------- */
(function bindSkillSoundUI(){
  const UI = [['risingSlash', 'rsSel', 'rsTry', .6], ['stormBlade', 'sbSel', 'sbTry', .5]];
  for (const [kind, selId, tryId, vol] of UI) {
    const sel = document.getElementById(selId), btn = document.getElementById(tryId);
    if (!sel || !btn) continue;
    sel.innerHTML = '<option value="0">기본</option>' +
      Array.from({ length: SKILL_SOUND_COUNT }, (_, i) => '<option value="' + (i + 1) + '">소리' + (i + 1) + '</option>').join('');
    sel.value = String(skillPick[kind]);
    const preview = () => { unlock(); playSkillHit(kind, vol, true); };
    sel.addEventListener('change', () => {
      skillPick[kind] = Math.max(0, Math.min(SKILL_SOUND_COUNT, Number(sel.value) || 0));
      put(skillPickKey[kind], skillPick[kind]);
      preview();
    });
    btn.addEventListener('click', preview);
  }
})();
