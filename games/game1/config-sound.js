/* ==============================================================
   config-sound.js — 네크로맨서 소리(NECRO_SOUND)
   (config.js 를 쪼갠 파일 · config-items.js 다음에 로드)
   ============================================================== */
"use strict";

/* ═══════════════════ 네크로맨서 소리 (sounds/necromancer/ · necrosound.js) ═══════════════════
   biyeon 과 같은 구조. 이름: { file, vol(기본 음량 0~1, 소리 패널 '효과음' 슬라이더가 곱해짐), gap(같은 소리 최소 간격 ms), pool, old(파일을 못 쓸 때 대신 낼 기존 효과음) }
   소리를 바꾸려면 sounds/necromancer/ 의 mp3 를 같은 이름으로 덮어쓰거나 여기 file 이름만 바꾸세요. 배경음악은 네크로맨서가 나와 있는 동안(같은 맵) 기본 배경음악을 줄이고 반복 재생. */
/* 데스나이트 발소리 (sounds/deathknight/ · dksound.js) — 걷기 모션에서 발이 땅에 닿을 때마다 하나씩
   vol: 음량(효과음 슬라이더가 곱해짐)   near: 이 거리(px)까지는 최대 음량   far: 이 거리 밖에서는 안 들림 */
const DEATH_KNIGHT_SOUND = { enabled: true, dir: 'sounds/deathknight/', files: ['step1.wav', 'step2.wav', 'step3.wav'], vol: .9, near: 250, far: 1100 };

const NECRO_SOUND = {
  enabled: true,                 // ★ false 면 네크로맨서 소리 전체를 옛 소리로 되돌림 (배경음악도 안 나옴)
  dir:     'sounds/necromancer/',
  bgm:  { enabled: true, file: 'bgm.mp3',  vol: .5,  fade: 1.6, hgMute: { on: true, hp: .9, fade: .35 } },   // 1페이즈(고블린 동굴). hgMute: 헬 게이트 무릎 꿇기~문 열림 동안 모든 배경음악을 끔 (fade = 꺼지는 데 걸리는 초). ★ hp: 헬 게이트 시전 중 네크로맨서 체력이 이 비율 미만이면 음악을 즉시 끊음 (.9 = 90%, .5 = 50%, 0 = 즉시 끊기 안 씀)
  bgm2: { enabled: true, file: 'bgm2.mp3', vol: .45, fade: 1.6 },                                    // 2페이즈(스틱스 강 · 왕좌) — 임시곡, tools/make_necro_bgm2.py
  sfx: {
    laugh:       { file: 'laugh.mp3',       vol: 1,   old: [] },                                  // 백골의 심판: 네크로맨서의 웃음
  orb:         { file: 'orb.mp3',         vol: .7,  gap: 60, old: [['levelup', .35]] },          // 스켈레톤 검사가 남긴 붉은 구슬을 먹음 (tools/make_orb_sound.py)
    appear:      { file: 'appear.mp3',      vol: .8,  old: [['levelup', .5]] },                    // 해골에서 일어나 등장
    night_grab:  { file: 'night_grab.mp3',  vol: .7,  old: [['hit', .45]] },                       // 맵 가장자리·포털의 손에 끌려감
    strike_wind: { file: 'reap_wind.mp3',   vol: .6,  old: [['levelup', .2]] },                    // 장송의 일격: 치켜듦
    strike_hit:  { file: 'reap_slash.mp3',  vol: .75, old: [['hit', .5]] },                        // 장송의 일격: 내려찍음
    bind_cast:   { file: 'grip_wind.mp3',   vol: .55, old: [['levelup', .2]] },                    // 속박: 시전(사슬 문양)
    bind_snap:   { file: 'grip_snap.mp3',   vol: .7,  old: [['hit', .45]] },                       // 속박: 사슬이 묶음
    bind_hold:   { file: 'grip_hold.mp3',   vol: .5,  old: [] },                                   // 속박: 묶여 있는 동안
    bind_break:  { file: 'soul_kill.mp3',   vol: .5,  gap: 80, old: [['kill', .28]] },             // 속박: 사슬이 부서짐
    hex_cast:    { file: 'soul_cast.mp3',   vol: .6,  old: [['levelup', .2]] },                    // 쇠약 · 부패: 시전
    hex_weak:    { file: 'soul_drain.mp3',  vol: .65, old: [['hit', .35]] },                       // 쇠약: 저주가 걸림
    hex_rot:     { file: 'soul_rise.mp3',   vol: .6,  old: [['hit', .3]] },                        // 부패: 저주가 걸림
    rot_tick:    { file: 'hurt.mp3',        vol: .3,  gap: 400, old: [] },                         // 부패: 지속 피해 한 번
    circle_light: { file: 'circle_light.mp3', vol: .9, old: [['levelup', .6]] },               // 2페이즈: 작은 마법진 5개가 다 채워져 큰 마법진이 빛남
    hg_charge:   { file: 'ult_charge.mp3', vol: .8,  old: [['levelup', .4]] },                    // 헬 게이트: 마법진이 나타남
    hg_seg:      { file: 'ult_beat.mp3',   vol: .45, gap: 120, old: [['hit', .2]] },                // 헬 게이트: 칸 하나가 켜짐
    hg_boom:     { file: 'ult_boom.mp3',   vol: .85, old: [['hit', .6]] },                          // 헬 게이트: 전부 켜져 문이 열림
    hg_move:     { file: 'ult_move.mp3',   vol: .8,  old: [['levelup', .5]] },                    // 헬 게이트: 스틱스 강으로 이동
    death:       { file: 'death.mp3',       vol: .85, old: [['levelup', .5]] },                    // 처치·소멸
  },
};
