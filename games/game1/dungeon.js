/* ==============================================================
   dungeon.js — 비밀 던전 포털
   · 구역 몬스터를 killsNeeded(config.js SECRET_DUNGEON) 마리 처치하면 그 구역 안 랜덤한 위치에 포털이 생긴다.
   · 포털 가까이에서 Z → 비밀 던전 입장 (같은 구역 몬스터 + 구역왕이 있는 방). 던전 안 '돌아가는 포털'에서 Z → 퇴장.
   · 던전 방은 월드 오른쪽 '미개척 지역'(world.js DG_ROOM)에 있고, 던전 몬스터는 들어갈 때 monsters/targets 에 넣었다가 나올 때 뺀다.
   · 처치 수 · 포털은 저장하지 않는다(새로고침하면 처음부터). 던전 몬스터(m.dg)는 포털 처치 수에 안 들어간다.
   · 그리기는 render-dungeon.js. 호출 위치: combat.js(dungeonKill) · input.js(dungeonInteract/dungeonTapAt) · main.js(updateDungeon 등)
   ============================================================== */
"use strict";

const PORTAL_NEAR = 70;   // 이 거리 안에서 Z 를 누르면 포털 사용
const dungeon = {
  on: false, zone: -1, ret: null, endAt: 0, cleared: false,
  boss: null,                          // 특수 던전 보스 {x, y, name} — 그리기 전용 (SECRET_BOSS)
  kills:   ZONE_HP.map(() => 0),      // 구역별 포털용 처치 수
  portals: ZONE_HP.map(() => null),   // 구역별 열린 포털 {x, y, zone, born}
  exit: { x: DG_ROOM.x + 80, y: DG_ROOM.y + DG_ROOM.h / 2 },   // 던전 안 '돌아가는 포털'
  field: null,                         // 현장 보스전(3구역 포털 → 초원의 숲에서 비연) 진행 상태 — field.js 가 채움
};
const dgLeft = () => { let n = 0; for (const m of monsters) if (m.dg && !m.dead) n++; return n; };

function spawnPortal(z){
  const b = blockOrigin(z), M = 90;
  dungeon.portals[z] = { x: b.x + M + Math.random() * (BLOCK - M * 2), y: b.y + M + Math.random() * (BLOCK - M * 2), zone: z, born: performance.now() };
  toast((z + 1) + '구역에 비밀 던전 포털이 열렸어요!');
  callout('비밀 던전 포털!', '#c9a0ff');
  play('levelup', .4);
}

/* 몬스터를 처치할 때마다 combat.js 가 부른다 */
function dungeonKill(m){
  if (!SECRET_DUNGEON.enabled) return;
  if (m.dg) {                                   // 던전 몬스터: 전부 잡으면 클리어
    if (dungeon.on && !dungeon.cleared && dgLeft() === 0) { dungeon.cleared = true; toast('던전 클리어! 돌아가는 포털에서 Z 로 나가세요'); callout('던전 클리어!', '#ffd27a'); play('levelup', .5); }
    return;
  }
  const z = m.zone, need = SECRET_DUNGEON.killsNeeded[z] || 0;
  if (dungeon.on || need <= 0 || dungeon.portals[z]) return;   // 포털이 떠 있는 동안은 세지 않음
  if (m.king && !SECRET_DUNGEON.countKing) return;
  if (++dungeon.kills[z] >= need) { dungeon.kills[z] = 0; spawnPortal(z); }
}

function dgMob(t, zone, x, y, king){
  const hp = t.hp * SECRET_DUNGEON.hpMul * (king ? 10 : 1);
  return { t, zone, x, y, hp, maxHp: hp, dead: false, respawn: Infinity, wob: Math.random() * 6.28, king, r: t.r * (king ? 2 : 1), dg: true, rw: SECRET_DUNGEON.rewardMul };
}

function enterDungeon(z){
  const p = dungeon.portals[z]; if (!p) return;
  dungeon.portals[z] = null;
  if (z === SECRET_BOSS.zone && SECRET_BOSS.inField) { startFieldBoss(z, p); return; }   // 던전 방으로 가지 않고 이 맵에서 비연 출현 (field.js)
  dungeon.on = true; dungeon.zone = z; dungeon.cleared = false; dungeon.ret = { x: p.x, y: p.y };
  dungeon.endAt = SECRET_DUNGEON.timeLimit > 0 ? performance.now() + SECRET_DUNGEON.timeLimit * 1000 : 0;
  const t = TYPES[z], R = DG_ROOM, bx = R.x + R.w * .62, by = R.y + R.h / 2;
  if (z === SECRET_BOSS.zone) {                  // 특수 던전: 일반 몬스터·구역왕 전부 없음, 보스(비연)만 그림
    dungeon.boss = { x: bx, y: by, name: SECRET_BOSS.name };
    if (auto) setAuto(false);                    // 비연방 입장: 자동사냥 강제 OFF · 방 안에서는 켤 수 없음 (hud.js autoLocked)
    biyeonInit(dungeon.boss);                    // 공격 패턴 시작 (boss.js)
    targets.push(dungeon.boss.tg);               // 플레이어가 비연을 때릴 수 있게 (퇴장 때 m.dg 라서 자동 제거됨)
    healPlayer(playerHp.max);                    // 보스전은 HP 를 가득 채우고 시작 (HP 회복 규칙이 아직 없어서)
    dungeon.endAt = SECRET_BOSS.timeLimit > 0 ? performance.now() + SECRET_BOSS.timeLimit * 1000 : 0;
    player.x = dungeon.exit.x + 90; player.y = dungeon.exit.y;
    resetMove(); toast('비밀 던전 입장!'); callout('비밀 던전', '#c9a0ff'); play('levelup', .4);
    return;
  }
  const cells = [];                              // 5 x 4 칸에 흩어 놓고 섞는다 (보스 근처 칸은 뺌)
  for (let cx = 0; cx < 5; cx++) for (let cy = 0; cy < 4; cy++) {
    const x = R.x + 230 + cx * ((R.w - 320) / 4) + (Math.random() - .5) * 40, y = R.y + 110 + cy * ((R.h - 220) / 3) + (Math.random() - .5) * 40;
    if (!(SECRET_DUNGEON.boss && Math.hypot(x - bx, y - by) < 150)) cells.push({ x, y });
  }
  for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
  const mobs = cells.slice(0, Math.max(0, SECRET_DUNGEON.mobCount)).map(c => dgMob(t, z, c.x, c.y, false));
  if (SECRET_DUNGEON.boss) mobs.push(dgMob(t, z, bx, by, true));
  for (const m of mobs) { monsters.push(m); targets.push(m); }
  if (!mobs.length) dungeon.cleared = true;
  player.x = dungeon.exit.x + 90; player.y = dungeon.exit.y;
  resetMove(); toast('비밀 던전 입장!'); callout('비밀 던전', '#c9a0ff'); play('levelup', .4);
}

function leaveDungeon(msg){
  if (!dungeon.on) return;
  for (const arr of [monsters, targets]) for (let i = arr.length - 1; i >= 0; i--) if (arr[i].dg) arr.splice(i, 1);
  dungeon.on = false; dungeon.boss = null;
  if (typeof biyeonReset === 'function') biyeonReset();   // 날아가던 칼날·이펙트 정리 (boss.js)
  healPlayer(playerHp.max);                                // 던전에서 나오면 HP 가득 (보스전에서 깎인 HP 가 그대로 남지 않게)
  player.x = dungeon.ret.x; player.y = dungeon.ret.y;
  resetMove(); savePos();
  if (msg) toast(msg);
}
function resetMove(){   // 자동사냥·고정 대상·카메라 정리 (이동 때 위치가 크게 바뀌므로)
  lockTarget = null; camInit = false;
  if (auto) flag = { x: player.x, y: player.y };   // 자동사냥은 유지하고 깃발만 새 자리로
}

/* Z 키: 포털 사용했으면 true */
function dungeonInteract(){
  if (!SECRET_DUNGEON.enabled) return false;
  if (fieldBusy()) return false;   // 비연 현장 보스전 중에는 다른 포털을 못 탐
  if (dungeon.on) {
    if (Math.hypot(player.x - dungeon.exit.x, player.y - dungeon.exit.y) < PORTAL_NEAR) { leaveDungeon(dungeon.cleared ? '던전을 클리어하고 돌아왔어요' : '던전에서 나왔어요'); return true; }
    return false;
  }
  for (const p of dungeon.portals) if (p && Math.hypot(player.x - p.x, player.y - p.y) < PORTAL_NEAR) { enterDungeon(p.zone); return true; }
  return false;
}
/* 터치 기기: 포털을 탭 */
function dungeonTapAt(wx, wy){
  if (!SECRET_DUNGEON.enabled) return false;
  if (fieldBusy()) return false;
  const list = dungeon.on ? [dungeon.exit] : dungeon.portals.filter(Boolean);
  for (const p of list) if (Math.hypot(wx - p.x, wy - p.y) < 60) { if (!dungeonInteract()) say('포털에 더 가까이 가세요'); return true; }
  return false;
}

/* 매 프레임: 포털 유지시간 · 던전 제한시간 · 방 안에 가두기 */
function updateDungeon(now){
  const ps = SECRET_DUNGEON.portalSeconds;
  if (ps > 0) dungeon.portals.forEach((p, z) => { if (p && now - p.born > ps * 1000) { dungeon.portals[z] = null; toast((z + 1) + '구역 포털이 사라졌어요'); } });
  if (!dungeon.on) return;
  if (dungeon.endAt && now > dungeon.endAt) { leaveDungeon('시간 초과! 던전에서 쫓겨났어요'); return; }
  player.x = Math.max(DG_ROOM.x + 24, Math.min(DG_ROOM.x + DG_ROOM.w - 24, player.x));
  player.y = Math.max(DG_ROOM.y + 24, Math.min(DG_ROOM.y + DG_ROOM.h - 24, player.y));
}

/* 하단 정보창의 위치 글자: 던전이면 남은 몬스터·시간, 구역 안이면 포털 처치 수 */
function dungeonZoneText(zt){
  if (!SECRET_DUNGEON.enabled) return zt;
  if (dungeon.field && dungeon.boss && !dungeon.boss.hidden) return zt + ' · 보스 ' + dungeon.boss.name;   // 현장 보스전 (field.js)
  if (dungeon.on) {
    const left = dungeon.endAt ? ' · ' + Math.max(0, Math.ceil((dungeon.endAt - performance.now()) / 1000)) + '초' : '';
    if (dungeon.boss) return '비밀 던전 · ' + (dungeon.zone + 1) + '구역 · 보스 ' + dungeon.boss.name + left;
    return '비밀 던전 · ' + (dungeon.zone + 1) + '구역 · 남은 몬스터 ' + dgLeft() + left;
  }
  if (/^\d+ · /.test(zt)) {
    const z = parseInt(zt, 10) - 1, need = SECRET_DUNGEON.killsNeeded[z] || 0;
    if (dungeon.portals[z]) return zt + ' · 포털 열림!';
    if (need > 0) return zt + ' · 포털 ' + dungeon.kills[z] + '/' + need;
  }
  return zt;
}
