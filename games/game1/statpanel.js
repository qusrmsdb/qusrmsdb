/* ==============================================================
   statpanel.js — 스탯 창
   "스탯" 버튼을 눌렀을 때 뜨는 상세 정보 창.
   ============================================================== */
"use strict";

/* ---------- 스탯 탭 (스탯 버튼을 눌러 상세 확인) ---------- */
const statBtn = document.getElementById('statBtn'), statPanel = document.getElementById('statPanel'),
      statBody = document.getElementById('statBody');
let statTimer = 0;
const fd = (n) => n >= 1e4 ? fmt(n) : (Math.round(n * 100) / 100).toLocaleString();
const pct = (p) => (Math.round(p * 1000) / 10) + '%';
const srow = (k, v, small) => '<div class="srow"><span>' + k + '</span><b>' + v + (small ? '<small>' + small + '</small>' : '') + '</b></div>';

function renderStats(){
  pickEquip(false);
  const max = isMax(), lv = state.lvl - 1;
  const wa = equip ? weaponAtk(equip.id, equip.plus) : 0, kb = killBonus();
  const spdLv = PLAYER_STATS.atkSpeedPerLevel * lv, spdW = equip ? WEAPONS[equip.id].atkSpeed : 0;
  const movLv = PLAYER_STATS.moveSpeedPerLevel * lv, movW = equip ? WEAPONS[equip.id].moveSpeed : 0;
  let h = '<h3>기본 정보</h3>';
  h += srow('레벨', 'Lv ' + state.lvl + ' / ' + MAX_LEVEL);
  h += srow('경험치', max ? 'MAX' : fmt(state.exp) + ' / ' + fmt(expNeed(state.lvl)),
            max ? '' : '다음 레벨까지 ' + pct(state.exp / expNeed(state.lvl)));
  h += srow('골드', fmt(state.gold) + ' G');
  h += srow('현재 위치', zoneTxt || '-');

  h += '<h3>전투 능력치</h3>';
  h += srow('공격력', fmt(atkPower()),
    '(기본 ' + fd(PLAYER_STATS.atkBase) + ' + 장비 ' + fd(wa) + ' + 처치 보너스 ' + fd(kb) + ')' + (classDef().atk !== 1 ? ' × 직업 ' + classDef().atk : '') + (curseMul() !== 1 ? ' × 쇠약 저주 ' + curseMul() : '') +
    (PLAYER_STATS.atkPerLevelMul && PLAYER_STATS.atkPerLevelMul !== 1 ? ' × 레벨 보너스 ' + (atkLevelMul() >= 1e4 ? fmt(atkLevelMul()) : atkLevelMul().toFixed(2)) + ' (레벨당 +' + +((PLAYER_STATS.atkPerLevelMul - 1) * 100).toFixed(2) + '%)' : ''));
  h += srow('공격속도', atkSpeed().toFixed(2) + ' / 초',
    '기본 ' + PLAYER_STATS.atkSpeedBase.toFixed(2) + ' + 레벨 ' + spdLv.toFixed(2) + ' + 무기 ' + spdW.toFixed(2) +
    ' (상한 ' + PLAYER_STATS.atkSpeedMax + ')');
  h += srow('이동속도', Math.round(moveSpeed()),
    '기본 ' + PLAYER_STATS.moveSpeedBase + ' + 레벨 ' + movLv.toFixed(1) + ' + 무기 ' + movW + ' + 신발 ' + bootsSpeed() + ' (상한 ' + PLAYER_STATS.moveSpeedMax + ')');
  h += srow('장착 무기', equip ? itemName(equip.id, equip.plus) : '없음',
    equip ? weaponDesc(equip.id, equip.plus) : '인벤토리에 무기를 넣으면 가장 강한 무기가 자동 장착돼요');

  h += '<h3>스킬 (자동사냥 ON: 확률 발동 / OFF: ' + SKILL_BAR.keys.map(k => k.replace('Key', '')).join(' ') + ' 직접 사용)</h3>';
  const tr = skillTier(), nu = nextUpgrade();
  h += srow(hasSkill(SKILL) ? skillTitle(tr.lv) : SKILL.name, hasSkill(SKILL) ? '발동 ' + pct(SKILL.procChance) : 'Lv ' + SKILL.learnLevel + ' 습득',
    hasSkill(SKILL) ? '범위 ' + tr.width + '×' + tr.length + '칸 · 바라보는 방향 · 피해 공격력 × ' + tr.coefficient + ' · 재발동 ' + tr.cooldown + '초 · 수동 Q' +
      (nu ? ' · 다음 강화 Lv ' + nu.level + ' (' + nu.width + '×' + nu.length + '칸' + (nu.coefficient != null && nu.coefficient !== tr.coefficient ? ', 계수 ×' + nu.coefficient : '') + (nu.cooldown != null && nu.cooldown !== tr.cooldown ? ', 쿨타임 ' + nu.cooldown + '초' : '') + ')' : ' · 최대 단계') :
      '피해 공격력 × ' + SKILL.coefficient + ' · 범위 ' + SKILL.width + '×' + SKILL.length + '칸 · 재발동 ' + SKILL.cooldown + '초');
  const st = stormTier(), sn = nextStormUpgrade();
  const stormInfo = (t) => '초당 공격력 × ' + t.coefficient + ' · ' + t.duration + '초 지속 · 반경 ' + t.radius + 'px (' + (Math.round(t.radius / CELL * 10) / 10) + '칸) · 바깥 겹 검 ' + t.blades + '자루 · 회전 ' + t.spinSpeed + ' · 초당 ' + t.tickRate + '틱';
  h += srow(hasSkill(STORM_BLADE) ? stormTitle(st.lv) : STORM_BLADE.name, hasSkill(STORM_BLADE) ? '발동 ' + pct(STORM_BLADE.procChance) : 'Lv ' + STORM_BLADE.learnLevel + ' 습득',
    hasSkill(STORM_BLADE) ?
      stormInfo(st) + ' · 수동(W) 재사용 ' + st.cooldown + '초' + (sn ? ' · 다음 강화 Lv ' + sn.level + ' (반경 ' + sn.radius + 'px' + (sn.coefficient != null && sn.coefficient !== st.coefficient ? ', 계수 ×' + sn.coefficient : '') + (sn.cooldown != null && sn.cooldown !== st.cooldown ? ', 쿨타임 ' + sn.cooldown + '초' : '') + ')' : ' · 최대 단계') :
      stormInfo(st));

  h += '<h3>구역 처치 보너스</h3>';
  if (!KILL_ATK.enabled) h += '<div class="note">꺼져 있어요 (KILL_ATK.enabled)</div>';
  else {
    h += '<div class="zt"><div class="h">구역</div><div class="h r">처치</div><div class="h r">최대</div><div class="h r">현재</div>';
    ZONE_HP.forEach((_, i) => {
      if (i % MAP_ZONES === 0) h += '<div class="h" style="grid-column:1/-1;padding-top:6px">' + (i / MAP_ZONES + 1) + '번 맵 · ' + MAPS[i / MAP_ZONES].name + '</div>';
      const k = state.kills[i], kk = state.kingKills[i], cap = KILL_ATK.cap[i] || 0;
      h += '<div>' + (i + 1) + '구역 ' + THEME[i].n + '</div><div class="r">' + fmt(k + kk) + '</div>' +
           '<div class="r">+' + fd(cap) + '</div><div class="r">+' + fd(zoneKillBonus(i)) + ' <small>(' + pct(cap ? zoneKillBonus(i) / cap : 0) + ')</small></div>';
    });
    h += '</div>';
    h += srow('총 처치 보너스', '+' + fd(kb), KILL_ATK.maxBonus > 0 ? '상한 ' + fd(KILL_ATK.maxBonus) : '');
    if (KILL_ATK.onlyAtMaxLevel && !max) h += '<div class="note">최고 레벨(' + MAX_LEVEL + ') 달성 후의 처치부터 보너스로 인정돼요.</div>';
  }
  const top = statBody.scrollTop;
  statBody.innerHTML = h;
  statBody.scrollTop = top;
}
function openStats(){
  closeSound(); closeMenu();
  statPanel.classList.add('show'); renderStats();
  clearInterval(statTimer); statTimer = setInterval(renderStats, 300);
}
function closeStats(){ statPanel.classList.remove('show'); clearInterval(statTimer); }
function closePanels(){ closeStats(); closeSound(); closeBag(); if (typeof closeBossPanel === 'function') closeBossPanel(); }
statBtn.addEventListener('click', e => { e.stopPropagation(); unlock(); openStats(); });
document.getElementById('statClose').addEventListener('click', closeStats);
statPanel.addEventListener('click', e => { if (e.target === statPanel) closeStats(); });
