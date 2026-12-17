/* ==============================================================
   config-sound.js — 네크로맨서 소리(NECRO_SOUND)
   (config.js 를 쪼갠 파일 · config-items.js 다음에 로드)
   ============================================================== */
"use strict";

/* ═══════════════════ 네크로맨서 소리 (sounds/necromancer/ · necrosound.js) ═══════════════════
   biyeon 과 같은 구조. 이름: { file, vol(기본 음량 0~1, 소리 패널 '효과음' 슬라이더가 곱해짐), gap(같은 소리 최소 간격 ms), pool, old(파일을 못 쓸 때 대신 낼 기존 효과음) }
   소리를 바꾸려면 sounds/necromancer/ 의 mp3 를 같은 이름으로 덮어쓰거나 여기 file 이름만 바꾸세요. 배경음악은 네크로맨서가 나와 있는 동안(같은 맵) 기본 배경음악을 줄이고 반복 재생. */
const NECRO_SOUND = {
  enabled: true,                 // ★ false 면 네크로맨서 소리 전체를 옛 소리로 되돌림 (배경음악도 안 나옴)
  dir:     'sounds/necromancer/',
  bgm: { enabled: true, file: 'bgm.mp3', vol: .5, fade: 1.6 },
  sfx: {
    appear:      { file: 'appear.mp3',      vol: .8,  old: [['levelup', .5]] },                    // 해골에서 일어나 등장
    reap_wind:   { file: 'reap_wind.mp3',   vol: .55, old: [['levelup', .2]] },                    // 수확: 낫 소환(예고 시작)
    reap_slash:  { file: 'reap_slash.mp3',  vol: .65, old: [['slash', .7]] },                      // 수확: 베기
    grip_wind:   { file: 'grip_wind.mp3',   vol: .55, old: [['levelup', .2]] },                    // 망령의 손아귀: 시전
    grip_snap:   { file: 'grip_snap.mp3',   vol: .7,  old: [['hit', .45]] },                       // 손아귀: 움켜쥠
    grip_hold:   { file: 'grip_hold.mp3',   vol: .5,  old: [] },                                   // 손아귀: 속박 중
    soul_cast:   { file: 'soul_cast.mp3',   vol: .65, old: [['levelup', .25]] },                   // 영혼 흡수: 시전
    soul_rise:   { file: 'soul_rise.mp3',   vol: .5,  gap: 120, pool: 4, old: [['hit', .25]] },    // 망자가 땅에서 올라옴
    soul_hit:    { file: 'soul_hit.mp3',    vol: .3,  gap: 40,  pool: 4, old: [['hit', .3]] },    // 망자를 때림
    soul_kill:   { file: 'soul_kill.mp3',   vol: .5,  gap: 80,  pool: 4, old: [['kill', .28]] },   // 망자 처치(정화)
    soul_drain:  { file: 'soul_drain.mp3',  vol: .55, gap: 200, pool: 3, old: [['levelup', .18]] },// 못 잡은 영혼이 흡수됨
    night_grab:  { file: 'night_grab.mp3',  vol: .7,  old: [['hit', .45]] },                       // 맵 가장자리·포털의 손에 끌려감
    ult_move:    { file: 'ult_move.mp3',    vol: .7,  old: [['levelup', .5]] },                    // 영혼 대폭발: 맵 중앙으로 이동
    ult_charge:  { file: 'ult_charge.mp3',  vol: .75, old: [] },                                   // 영혼 모으기 (8초)
    ult_beat:    { file: 'ult_beat.mp3',    vol: .5,  gap: 100, pool: 3, old: [['hit', .3]] },     // 점점 빨라지는 박동 (음량 배율을 받음)
    ult_safe:    { file: 'ult_safe.mp3',    vol: .6,  old: [['levelup', .35]] },                   // 안전구역 출현
    ult_boom:    { file: 'ult_boom.mp3',    vol: .95, old: [['kill', 1], ['slash', 1]] },          // 대폭발
    ult_survive: { file: 'ult_survive.mp3', vol: .6,  old: [] },                                   // 안전구역에서 살아남음
    groggy:      { file: 'groggy.mp3',      vol: .65, old: [['levelup', .4]] },                    // 그로기(탈진)
    hurt:        { file: 'hurt.mp3',        vol: .6,  old: [['hit', .6]] },                        // 수확에 맞음
    death:       { file: 'death.mp3',       vol: .85, old: [['levelup', .5]] },                    // 처치·소멸
  },
};
