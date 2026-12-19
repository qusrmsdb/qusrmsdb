/* ==============================================================
   lobby-sound.js — 로비 '비연 소리 미리듣기' (config-biyeon.js BIYEON_PREVIEW)
   · 캐릭터 선택(로비) 화면에서만 동작. 게임 안 소리 시스템(audio.js 등)과 무관하게 <audio> 로 바로 재생 → file:// 더블클릭 실행에서도 됨
   · BIYEON_PREVIEW.enabled 가 false 면 버튼도 창도 만들지 않음
   · 목록은 config-biyeon.js BIYEON_PREVIEW.files (파일 이름 · 설명 · 분류)
   · ★ 음량은 게임 안과 똑같이 맞춘다:  재생 음량 = 그 소리의 음량(BIYEON_SOUND 의 vol, 또는 아래 슬라이더로 고친 값) × 소리 패널의 효과음/배경음 값(localStorage sfxVol · bgmVol)
     소리마다 있는 슬라이더로 고친 값은 localStorage 'biyeonVol' ({ 이름: 0~1 }) 에 저장 → 게임 안(biyeonsound.js bsVol)이 그대로 읽어 씀.
     창 위쪽 '효과음 / 배경음' 슬라이더는 게임 안 소리 패널의 슬라이더와 같은 저장값이다.
   ============================================================== */
"use strict";

if (typeof IN_LOBBY !== 'undefined' && IN_LOBBY && typeof BIYEON_PREVIEW !== 'undefined' && BIYEON_PREVIEW.enabled) {
  document.addEventListener('DOMContentLoaded', () => {
    const P = BIYEON_PREVIEW, VOL_KEY = 'biyeonVol';
    const actions = document.querySelector('#lobby .lb-actions'), root = document.getElementById('lobby');
    if (!actions || !root) return;
    const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const urlOf = (f) => encodeURI(P.dir + f);
    const fmtT = (t) => (isFinite(t) ? Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0') : '-:--');

    const clamp01 = (v) => Math.max(0, Math.min(1, v));
    const SND = (typeof BIYEON_SOUND !== 'undefined') ? BIYEON_SOUND : { sfx: {}, bgm: {} };
    /* 게임 안(audio.js)과 같은 방식으로 읽는 효과음 · 배경음 음량 (소리 패널 슬라이더와 같은 저장값) */
    const readMaster = (key, dflt) => { try { const v = parseFloat(localStorage.getItem(key)); if (isFinite(v)) return clamp01(v); } catch (e) {} return dflt; };
    const SD = (typeof SOUND !== 'undefined') ? SOUND : { sfxDefault: 1, bgmDefault: 1 };
    let sfxM = readMaster('sfxVol', SD.sfxDefault);
    let bgmM = readMaster('bgmVol', (function () { try { return localStorage.getItem('bgm') === 'off' ? 0 : SD.bgmDefault; } catch (e) { return SD.bgmDefault; } })());

    /* 파일 → 게임 안 소리 이름 (config-biyeon.js BIYEON_SOUND). 게임이 쓰지 않는 파일은 name 이 없고, 이 창 안에서만 쓰는 음량을 가짐 */
    const nameOf = {};
    Object.keys(SND.sfx || {}).forEach(n => { if (SND.sfx[n] && SND.sfx[n].file) nameOf[SND.sfx[n].file] = n; });
    if (SND.bgm && SND.bgm.file) nameOf[SND.bgm.file] = 'bgm';
    const cfgVol = (file) => { const n = nameOf[file]; if (!n) return .8; return n === 'bgm' ? SND.bgm.vol : SND.sfx[n].vol; };
    let saved = {}; try { saved = JSON.parse(localStorage.getItem(VOL_KEY) || '{}') || {}; } catch (e) {}
    const keyOf = (file) => nameOf[file] || ('file:' + file);
    const rowVol = (file) => { const v = saved[keyOf(file)]; return typeof v === 'number' && isFinite(v) ? clamp01(v) : clamp01(cfgVol(file)); };
    const masterOf = (file) => (nameOf[file] === 'bgm' ? bgmM : sfxM);
    const effVol = (file) => clamp01(rowVol(file) * masterOf(file));     // ★ 게임 안에서 실제로 나는 크기
    const saveSaved = () => { try { localStorage.setItem(VOL_KEY, JSON.stringify(saved)); } catch (e) {} };

    /* ----- 버튼 ----- */
    const openBtn = document.createElement('button');
    openBtn.type = 'button'; openBtn.id = 'lbSoundBtn'; openBtn.className = 'lb-ghost'; openBtn.textContent = '비연 소리 미리듣기';
    actions.appendChild(openBtn);

    /* ----- 창 ----- */
    const groups = [], map = {};
    P.files.forEach(([file, label, cat]) => { const c = cat || '기타'; (map[c] || (map[c] = (groups.push({ name: c, items: [] }), groups[groups.length - 1]))).items.push({ file, label }); });
    let rows = '';
    groups.forEach(g => {
      rows += '<h3 class="lbs-cat">' + esc(g.name) + '</h3>';
      g.items.forEach(it => {
        const used = !!nameOf[it.file];
        rows += '<div class="lbs-row" data-file="' + esc(it.file) + '"><button type="button" class="lbs-play" aria-label="재생">▶</button>' +
          '<div class="lbs-info"><b>' + esc(it.label) + '</b><span>' + esc(it.file) + (used ? '' : ' · 게임에서 안 씀') + '</span><i class="lbs-bar"><u></u></i></div>' +
          '<label class="lbs-rv" title="' + (used ? '이 소리의 음량 — 게임 안에도 그대로 적용돼요' : '게임에서 쓰지 않는 파일이라 이 창에서만 쓰는 음량이에요') + '"><input type="range" class="lbs-rvr" min="0" max="100" step="1" aria-label="이 소리 음량"><b class="lbs-rvv"></b></label>' +
          '<em class="lbs-time"></em></div>';
      });
    });
    const modal = document.createElement('div');
    modal.id = 'lbSound'; modal.className = 'lb-modal'; modal.hidden = true;
    modal.innerHTML = '<div class="lb-dlg lbs-dlg" role="dialog" aria-modal="true" aria-labelledby="lbsTitle">' +
      '<h2 id="lbsTitle">비연 소리 미리듣기</h2>' +
      '<div class="lbs-top"><label class="lbs-vol"><span>효과음</span><input id="lbsSfx" type="range" min="0" max="100" step="1"><b id="lbsSfxV"></b></label>' +
      '<label class="lbs-vol"><span>배경음</span><input id="lbsBgm" type="range" min="0" max="100" step="1"><b id="lbsBgmV"></b></label>' +
      '<button type="button" id="lbsStop" class="lb-ghost">모두 정지</button><button type="button" id="lbsReset" class="lb-ghost" title="모든 소리의 음량을 config.js 기본값으로">음량 초기화</button></div>' +
      '<p class="lbs-note">여기서 들리는 크기 = 게임 안에서 나는 크기예요. 소리마다 있는 슬라이더로 음량을 고치면 게임에도 그대로 적용돼요.</p>' +
      '<div class="lbs-list">' + rows + '</div>' +
      '<div class="lb-dlg-btns"><button type="button" id="lbsClose" class="lb-primary">닫기</button></div></div>';
    root.appendChild(modal);

    const sfxIn = modal.querySelector('#lbsSfx'), sfxV = modal.querySelector('#lbsSfxV'), bgmIn = modal.querySelector('#lbsBgm'), bgmV = modal.querySelector('#lbsBgmV');

    /* ----- 재생 (한 번에 하나) ----- */
    let cur = null;   // { file, a, row }
    function paintVol(){
      sfxIn.value = Math.round(sfxM * 100); sfxV.textContent = Math.round(sfxM * 100) + '%';
      bgmIn.value = Math.round(bgmM * 100); bgmV.textContent = Math.round(bgmM * 100) + '%';
      modal.querySelectorAll('.lbs-row').forEach(r => {
        const v = Math.round(rowVol(r.dataset.file) * 100);
        r.querySelector('.lbs-rvr').value = v; r.querySelector('.lbs-rvv').textContent = v + '%';
      });
      if (cur) cur.a.volume = effVol(cur.file);
    }
    function stop(){
      if (!cur) return;
      try { cur.a.pause(); } catch (e) {}
      cur.a.removeAttribute('src'); try { cur.a.load(); } catch (e) {}
      cur.row.classList.remove('on', 'err'); cur.row.querySelector('.lbs-play').textContent = '▶';
      cur.row.querySelector('.lbs-bar u').style.width = '0'; cur.row.querySelector('.lbs-time').textContent = '';
      cur = null;
    }
    function play(row){
      const file = row.dataset.file;
      if (cur && cur.file === file) { stop(); return; }   // 같은 걸 다시 누르면 정지
      stop();
      const a = new Audio(urlOf(file)); a.volume = effVol(file);
      const st = { file, a, row }; cur = st;
      row.classList.add('on'); row.classList.remove('err'); row.querySelector('.lbs-play').textContent = '■';
      const bar = row.querySelector('.lbs-bar u'), tm = row.querySelector('.lbs-time');
      a.addEventListener('timeupdate', () => { if (cur !== st) return; bar.style.width = (a.duration ? a.currentTime / a.duration * 100 : 0) + '%'; tm.textContent = fmtT(a.currentTime) + ' / ' + fmtT(a.duration); });
      a.addEventListener('ended', () => { if (cur === st) stop(); });
      a.addEventListener('error', () => { if (cur === st) { row.classList.remove('on'); row.classList.add('err'); row.querySelector('.lbs-play').textContent = '▶'; tm.textContent = '파일 없음'; cur = null; } });
      const r = a.play(); if (r && r.catch) r.catch(() => { if (cur === st) stop(); });
    }

    modal.addEventListener('click', e => {
      const b = e.target.closest('.lbs-play'); if (b) play(b.closest('.lbs-row'));
    });
    /* 효과음 · 배경음 마스터 — 게임 안 소리 패널과 같은 저장값(sfxVol · bgmVol) */
    sfxIn.addEventListener('input', () => { sfxM = sfxIn.value / 100; paintVol(); try { localStorage.setItem('sfxVol', String(sfxM)); } catch (e) {} });
    bgmIn.addEventListener('input', () => { bgmM = bgmIn.value / 100; paintVol(); try { localStorage.setItem('bgmVol', String(bgmM)); } catch (e) {} });
    /* 소리마다 음량 */
    modal.addEventListener('input', e => {
      const r = e.target.closest && e.target.closest('.lbs-rvr'); if (!r) return;
      const row = r.closest('.lbs-row'), file = row.dataset.file;
      saved[keyOf(file)] = r.value / 100; saveSaved(); paintVol();
    });
    modal.querySelector('#lbsStop').addEventListener('click', stop);
    modal.querySelector('#lbsReset').addEventListener('click', () => { saved = {}; saveSaved(); paintVol(); });

    function open(){ modal.hidden = false; paintVol(); modal.querySelector('#lbsClose').focus({ preventScroll: true }); }
    function close(){ stop(); modal.hidden = true; openBtn.focus({ preventScroll: true }); }
    openBtn.addEventListener('click', open);
    modal.querySelector('#lbsClose').addEventListener('click', close);
    modal.addEventListener('pointerdown', e => { if (e.target === modal) close(); });
    window.addEventListener('keydown', e => { if (e.code === 'Escape' && !modal.hidden) { e.preventDefault(); close(); } });
    paintVol();
  });
}
