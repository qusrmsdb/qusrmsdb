/* ==============================================================
   bell.js — 비연의 종 (초원의 숲 몬스터 처치 → 낮은 확률로 종 소환 → Z 로 울리면 비연 출현)
   · 비연이 출현하는 맵(SECRET_BOSS.zone 이 속한 맵 = 초원의 숲)의 일반 몬스터·구역왕을 처치할 때마다 확률(config.js BIYEON_BELL)로
     그 맵 구역 안 무작위 자리에 종이 나타난다. 종은 한 번에 하나, 울릴 때까지(seconds 가 0 이면) 사라지지 않는다.
   · 종 가까이에서 Z(터치는 탭) → 종이 흔들리며 종소리가 울리고, ringTime 초 뒤 3구역 비밀 던전 포털을 탔을 때와 똑같이 비연이 출현한다
     (dungeon.js enterDungeon → field.js startFieldBoss. 종이 포털 역할을 대신함). 울린 종은 사라진다.
   · 3구역 비밀 던전 포털(처치 수로 여는 것)은 그대로 있다 — 종은 그 포털과 별개로 나오는 또 하나의 입구.
   · 상태는 저장하지 않는다(새로고침하면 종이 사라짐). 그리기는 render-bell.js. 수치는 config.js BIYEON_BELL.
   · 호출 위치: combat.js(bellKill) · input.js(bellInteract / bellTapAt) · main.js(updateBell · drawBell) · field.js 쪽 fieldBusy 와 맞물림
   ============================================================== */
"use strict";

let bell = null;   // 지금 떠 있는 종 {x, y, zone, map, born, ringing, rt} — 없으면 null
const bellMap = () => Math.floor(SECRET_BOSS.zone / MAP_ZONES);   // 종이 나오는 맵 (= 비연이 출현하는 맵)

/* 종 소환: 그 맵 구역 3개 중 하나의 안쪽 무작위 자리 */
function spawnBell(){
  const C = BIYEON_BELL, map = bellMap();
  const z = map * MAP_ZONES + Math.floor(Math.random() * MAP_ZONES), b = blockOrigin(z), E = C.edge;
  bell = { x: b.x + E + Math.random() * (BLOCK - E * 2), y: b.y + E + Math.random() * (BLOCK - E * 2), zone: z, map, born: performance.now(), ringing: false, rt: 0 };
  toast((z + 1) + '구역에 낡은 종이 나타났어요!');
  callout('낡은 종이 나타났다!', '#cfd8ff');
  play('levelup', .4);
}

/* 몬스터를 처치할 때마다 combat.js 가 부른다 */
function bellKill(m){
  const C = BIYEON_BELL;
  if (!C.enabled || !SECRET_DUNGEON.enabled || m.dg || m.boss || m.map !== bellMap()) return;
  if (bell || dungeon.on || dungeon.field) return;           // 종이 이미 있거나, 던전·비연 보스전 중이면 굴리지 않음
  if (Math.random() < (m.king ? C.kingRate : C.dropRate)) spawnBell();
}

/* 종소리 합성 — 쇠종 배음(부분음) 여러 개를 겹쳐 지수로 줄어드는 소리. offset = 지금부터 몇 초 뒤에 칠지 */
function bellStrike(offset, vol){
  vol *= sfxVol;
  if (!audioReady || vol < .002) return;
  if (AC && AC.state === 'running' && webAudioOK()) {
    const t0 = AC.currentTime + offset, base = 311;                              // 낮은 '미♭' 정도의 묵직한 종
    const parts = [[.5, .5, 3.2], [1, 1, 3.6], [1.2, .55, 2.8], [2.0, .42, 2.3], [2.76, .3, 1.7], [4.07, .18, 1.1], [5.43, .12, .8]];   // [배율, 세기, 울림(초)]
    const out = AC.createGain(); out.gain.value = vol * .5; out.connect(AC.destination);
    for (const [r, a, d] of parts) {
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = 'sine'; o.frequency.value = base * r;
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(a, t0 + .004); g.gain.exponentialRampToValueAtTime(.0008, t0 + d);
      o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + d + .05);
    }
    return;
  }
  setTimeout(() => play('levelup', vol / Math.max(sfxVol, .01)), offset * 1000);   // 합성이 안 되는 기기는 기존 효과음으로 대신
}

/* Z: 종 가까이면 울림. 울렸으면 true */
function bellInteract(){
  if (!BIYEON_BELL.enabled || !bell || bell.ringing || dungeon.on || fieldBusy()) return false;
  if (Math.hypot(player.x - bell.x, player.y - bell.y) >= BIYEON_BELL.near) return false;
  bell.ringing = true; bell.rt = 0; bell.struck = 0; bell.pulses = [];
  closeMenu();
  callout('종을 울렸다…', '#cfd8ff');
  return true;
}
/* 터치 기기: 종을 탭 */
function bellTapAt(wx, wy){
  if (!BIYEON_BELL.enabled || !bell || bell.ringing || dungeon.on || fieldBusy()) return false;
  if (Math.hypot(wx - bell.x, wy - (bell.y - 40)) < 70) { if (!bellInteract()) say('종에 더 가까이 가세요'); return true; }
  return false;
}

/* 울린 종 → 비연 출현 (3구역 비밀 던전 포털을 탔을 때와 똑같이) */
function bellSummon(){
  const z = SECRET_BOSS.zone, p = { x: bell.x, y: bell.y, zone: z, born: performance.now() }, old = dungeon.portals[z];
  bell = null;
  dungeon.portals[z] = p;       // enterDungeon 은 dungeon.portals[z] 의 포털을 쓴다 — 종의 자리를 포털처럼 넘김
  enterDungeon(z);              // (SECRET_BOSS.inField 면 startFieldBoss, 아니면 던전 방 — dungeon.js)
  dungeon.portals[z] = old || null;   // 원래 열려 있던 3구역 포털이 있었다면 그대로 되돌려 둠 (보스전 중엔 fieldBusy 로 못 탐)
}

/* 매 프레임 (main.js) */
function updateBell(dt, now){
  if (!bell) return;
  const C = BIYEON_BELL;
  if (!C.enabled) { bell = null; return; }
  if (!bell.ringing) {
    if (C.seconds > 0 && now - bell.born > C.seconds * 1000) { bell = null; toast('종이 사라졌어요'); return; }
    return;
  }
  if (pdeath.on) { bell.ringing = false; bell.rt = 0; return; }   // 울리는 도중 쓰러지면 중단 — 종은 그대로 남음
  bell.rt += dt;
  const gap = C.ringTime / 3;                                      // 종소리는 3번: 시작 · 1/3 · 2/3 지점
  while (bell.struck < 3 && bell.rt >= bell.struck * gap) {
    bellStrike(0, bell.struck === 2 ? 1 : .8); bell.struck++;
    bell.pulses.push(bell.rt);                                     // 소리 파동 고리 (render-bell.js)
    shake = Math.max(shake, 5 + bell.struck * 2);
  }
  if (bell.rt >= C.ringTime) {
    if (dungeon.on || fieldBusy()) { bell.ringing = false; return; }
    bellSummon();
  }
}
