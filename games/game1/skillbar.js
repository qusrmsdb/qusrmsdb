/* ==============================================================
   skillbar.js — 스킬 바 UI (자동공격 OFF 일 때만 보임)
   화면 아래 6칸 슬롯(Q W E R T Y): 키/클릭/터치로 스킬 사용, 쿨다운 표시, 상세 정보(마우스를 올리거나 '상세' 버튼).
   규칙(시전·쿨다운)은 skills.js 의 manualCast() 가 담당하고, 여기는 화면 표시와 입력 연결만 한다.
   새 스킬 추가: ① config.js 의 SKILL_BAR.slots 에 id 넣기 ② 아래 SKILL_DEFS 에 같은 id 로 항목 추가 ③ skills.js 의 manualCast 에 분기 추가
   ============================================================== */
"use strict";

/* ---------- 스킬 정의 (표시용) ----------
   cfg      : config.js 의 스킬 객체 (name, learnLevel)
   title()  : 현재 단계가 붙은 이름   cdLeft()/cdTotal() : 남은/전체 쿨다운(초)   active() : 지속 중 남은 시간(초, 없으면 0)
   rows()   : 상세 정보 [항목, 값] 목록 */
const secTxt = (s) => s > 0 ? (Math.round(s * 10) / 10) + '초' : '없음';
const iconSVG = (inner) => '<svg viewBox="0 0 48 48" aria-hidden="true">' + inner + '</svg>';
const SKILL_DEFS = {
  risingSlash: {
    cfg: SKILL, color: '#ff8a6a',
    icon: iconSVG('<g fill="#ffe3d6" stroke="#ff5a3a" stroke-width="1.6" stroke-linejoin="round">' +
      '<path d="M24 4 L29 30 L24 35 L19 30 Z"/><path d="M11.5 13 L15.5 32 L11.5 36 L7.5 32 Z" opacity=".85"/>' +
      '<path d="M36.5 13 L40.5 32 L36.5 36 L32.5 32 Z" opacity=".85"/></g>' +
      '<path d="M5 42 H43" stroke="#ff8a6a" stroke-width="3" stroke-linecap="round"/>'),
    desc: '바라보는 방향으로 칼날이 앞줄부터 차례로 솟아올라 범위 안의 적을 벤다.',
    title: () => skillTitle(skillTier().lv),
    cdLeft: () => skillCd, cdTotal: () => SKILL.cooldown, active: () => 0,
    rows: () => {
      const t = skillTier(), nu = nextUpgrade();
      return [
        ['재사용 대기', secTxt(SKILL.cooldown)],
        ['피해', '공격력 × ' + t.coefficient + '  (≈ ' + fmt(atkPower() * t.coefficient) + ')'],
        ['범위', t.width + '×' + t.length + '칸 · 바라보는 방향'],
        ['다음 강화', nu ? 'Lv ' + nu.level + ' → ' + nu.width + '×' + nu.length + '칸' : '최대 단계'],
      ];
    },
  },
  stormBlade: {
    cfg: STORM_BLADE, color: '#7fe9ff',
    icon: iconSVG('<g transform="translate(24 24)" fill="#c9f6ff" stroke="#3fb7e6" stroke-width="1.2" stroke-linejoin="round">' +
      [0, 1, 2, 3, 4, 5, 6, 7].map(i => '<path transform="rotate(' + i * 45 + ')" d="M0 -3 L4 -12 L0 -21 L-4 -12 Z"/>').join('') +
      '</g><circle cx="24" cy="24" r="3.2" fill="#fff"/>'),
    desc: '쓴 자리에 칼날 꽃이 피어 회전하며, 지속시간 동안 범위 안의 적에게 계속 피해를 준다. 플레이어를 따라다니지 않는다.',
    title: () => stormTitle(stormTier().lv),
    cdLeft: () => stormCd, cdTotal: () => STORM_BLADE.cooldown, active: () => storm.left,
    rows: () => {
      const t = stormTier(), nu = nextStormUpgrade();
      return [
        ['재사용 대기', secTxt(STORM_BLADE.cooldown) + ' (수동 사용)'],
        ['지속시간', secTxt(t.duration)],
        ['피해', '초당 공격력 × ' + t.coefficient + '  (≈ ' + fmt(atkPower() * t.coefficient) + ' / 초)'],
        ['범위', '반경 ' + t.radius + 'px (' + (Math.round(t.radius / CELL * 10) / 10) + '칸) · 소환한 자리 고정'],
        ['꽃잎', t.blades + '장'],
        ['다음 강화', nu ? 'Lv ' + nu.level + ' → 반경 ' + nu.radius + 'px' : '최대 단계'],
      ];
    },
  },
};

/* ---------- 화면 요소 ---------- */
const skillBarEl = document.getElementById('skillBar'), skSlotsEl = document.getElementById('skSlots'),
      skTipEl = document.getElementById('skTip'), skDetailEl = document.getElementById('skDetail'),
      skInfoBtn = document.getElementById('skInfoBtn');
const skKeyLabel = (i) => SKILL_BAR.keys[i].replace('Key', '');
const skSlotEls = [], skCache = [];
let skHover = -1, skInfoOpen = false, skTipT = 0;

SKILL_BAR.keys.forEach((_, i) => {
  const id = SKILL_BAR.slots[i], d = id && SKILL_DEFS[id];
  const s = document.createElement('div');
  s.className = 'sk' + (d ? '' : ' empty');
  if (d) s.style.setProperty('--c', d.color);
  s.innerHTML = '<i class="skic">' + (d ? d.icon : '') + '</i><b class="skkey">' + skKeyLabel(i) + '</b><span class="skcd"></span><em class="skt"></em>';
  s.addEventListener('pointerdown', e => {            // 마우스 클릭/터치로도 사용 가능 (키보드가 없는 기기용)
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault(); unlock(); useSkillSlot(i);
  });
  s.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { skHover = i; showTip(); } });
  s.addEventListener('pointerleave', () => { if (skHover === i) { skHover = -1; skTipEl.classList.remove('show'); } });
  skSlotsEl.appendChild(s); skSlotEls.push(s); skCache.push('');
});

/* ---------- 상세 정보 카드 ---------- */
function skillCardHTML(i){
  const id = SKILL_BAR.slots[i], key = skKeyLabel(i), d = id && SKILL_DEFS[id];
  if (!d) return '<div class="skh"><b>빈 슬롯</b><kbd>' + key + '</kbd></div><p class="skd">아직 배정된 스킬이 없어요.</p>';
  const learned = hasSkill(d.cfg), left = d.cdLeft(), act = d.active();
  const st = !learned ? '<span class="st lock">Lv ' + d.cfg.learnLevel + ' 습득</span>'
    : act > 0 ? '<span class="st act">발동 중 ' + secTxt(act) + '</span>'
    : left > 0 ? '<span class="st cd">재사용 ' + secTxt(left) + '</span>' : '<span class="st rdy">사용 가능</span>';
  let h = '<div class="skh"><i style="--c:' + d.color + '">' + d.icon + '</i><b>' + (learned ? d.title() : d.cfg.name) + '</b><kbd>' + key + '</kbd>' + st + '</div>';
  h += '<p class="skd">' + d.desc + '</p>';
  h += '<dl>' + d.rows().map(r => '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>').join('') + '</dl>';
  return h;
}
function showTip(){
  if (skHover < 0 || autoAtk) return;
  skTipEl.__h = skillCardHTML(skHover); skTipEl.innerHTML = skTipEl.__h;
  skTipEl.classList.add('show');
  const r = skSlotEls[skHover].getBoundingClientRect(), b = skillBarEl.getBoundingClientRect(), w = skTipEl.offsetWidth;
  skTipEl.style.left = Math.max(8, Math.min(vw - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
  skTipEl.style.bottom = (vh - b.top + 8) + 'px';
}
function renderSkillInfo(){
  let h = '<div class="skph"><b>스킬 상세</b><button id="skInfoClose" type="button">닫기</button></div>';
  const empty = [];
  SKILL_BAR.slots.forEach((id, i) => { if (id && SKILL_DEFS[id]) h += '<div class="skcard">' + skillCardHTML(i) + '</div>'; else empty.push(skKeyLabel(i)); });
  if (empty.length) h += '<p class="skd skempty">빈 슬롯: ' + empty.join(' · ') + '</p>';
  const top = skDetailEl.scrollTop;
  skDetailEl.innerHTML = h; skDetailEl.scrollTop = top;
}
function openSkillInfo(){
  if (autoAtk) return;
  skInfoOpen = true; renderSkillInfo(); skDetailEl.classList.add('show'); skInfoBtn.classList.add('on');
  skDetailEl.style.bottom = (vh - skillBarEl.getBoundingClientRect().top + 8) + 'px';
}
function closeSkillInfo(){ skInfoOpen = false; skDetailEl.classList.remove('show'); skInfoBtn.classList.remove('on'); }
skInfoBtn.addEventListener('pointerdown', e => { e.preventDefault(); unlock(); skInfoOpen ? closeSkillInfo() : openSkillInfo(); });
// 0.1초마다 다시 그려지므로 click 이 아니라 pointerdown 으로 닫기 (누르는 사이 버튼이 교체돼도 동작)
skDetailEl.addEventListener('pointerdown', e => { if (e.target.id === 'skInfoClose') { e.preventDefault(); closeSkillInfo(); } });
window.addEventListener('pointerdown', e => {          // 상세 창 바깥을 누르면 닫기
  if (skInfoOpen && !skDetailEl.contains(e.target) && e.target !== skInfoBtn) closeSkillInfo();
}, true);
window.addEventListener('keydown', e => { if (e.code === 'Escape') closeSkillInfo(); });

/* ---------- 사용 ---------- */
const flashSlot = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
function useSkillSlot(i){
  if (autoAtk) return;
  if (sheet.classList.contains('open') || statPanel.classList.contains('show')) return;   // 상점·스탯 창이 열려 있으면 사용 안 함
  const id = SKILL_BAR.slots[i], el = skSlotEls[i], d = id && SKILL_DEFS[id];
  if (!d) { flashSlot(el, 'deny'); return; }
  const r = manualCast(id);
  if (r === 'ok') flashSlot(el, 'cast');
  else if (r === 'locked') { flashSlot(el, 'deny'); toast(d.cfg.name + ' Lv ' + d.cfg.learnLevel + ' 습득'); }
  else if (r === 'cooldown') flashSlot(el, 'deny');
  updateSkillBar(true);
}

/* ---------- 보임/숨김 · 매 프레임 갱신 ---------- */
function syncSkillBar(){
  document.body.classList.toggle('sk-on', !autoAtk);       // 자동공격 ON 이면 스킬 바·상세 창 모두 숨김
  if (autoAtk) { closeSkillInfo(); skHover = -1; skTipEl.classList.remove('show'); }
  else updateSkillBar(true);
}
// 쿨다운 표시. 값이 바뀐 슬롯만 DOM 을 건드림 (force: 즉시 갱신)
function updateSkillBar(force){
  if (autoAtk) return;
  SKILL_BAR.slots.forEach((id, i) => {
    const d = id && SKILL_DEFS[id], el = skSlotEls[i];
    let state = 'empty', deg = 0, txt = '', act = false;
    if (d) {
      if (!hasSkill(d.cfg)) { state = 'locked'; txt = 'Lv' + d.cfg.learnLevel; }
      else {
        const left = d.cdLeft(), tot = d.cdTotal();
        act = d.active() > 0;
        if (left > 0) { state = 'cd'; deg = Math.round(Math.min(1, left / Math.max(.001, tot)) * 360); txt = left >= 10 ? String(Math.ceil(left)) : (Math.ceil(left * 10) / 10).toFixed(1); }
        else state = 'ready';
      }
    }
    const key = state + '|' + deg + '|' + txt + '|' + act;
    if (key === skCache[i]) return;
    const was = skCache[i].split('|')[0];
    skCache[i] = key;
    el.dataset.s = state; el.classList.toggle('act', act);
    el.style.setProperty('--p', deg + 'deg');
    el.querySelector('.skt').textContent = txt;
    if (state === 'ready' && was === 'cd') flashSlot(el, 'rdy');       // 쿨다운이 끝나는 순간 반짝임
  });
  const now = performance.now();                                         // 열려 있는 상세 카드는 0.1초마다 갱신 (남은 쿨다운 표시)
  if (force || now - skTipT > 100) {
    skTipT = now;
    if (skHover >= 0) { const h = skillCardHTML(skHover); if (h !== skTipEl.__h) { skTipEl.__h = h; skTipEl.innerHTML = h; } }
    if (skInfoOpen) renderSkillInfo();
  }
}
syncSkillBar();
