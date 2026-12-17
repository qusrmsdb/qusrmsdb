#!/usr/bin/env python3
"""네크로맨서 관련 임시 사운드 합성기 — 효과음 20종 + 배경음악 1곡 (44.1kHz / 16bit / mono wav).
사용: python3 tools/make_necro_sounds.py sounds/necromancer
외부 음원 없이 numpy/scipy 로 전부 합성한다 (seed 고정 → 다시 돌려도 같은 소리).
도구 함수(t_, lp, rev, place …)는 tools/make_biyeon_sounds.py 에서 가져다 쓴다 — 두 파일을 같은 폴더에 두세요.
※ 전부 '임시 소리' 입니다. 마음에 드는 wav 로 같은 이름으로 덮어쓰면 됩니다.
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from scipy import signal
import make_biyeon_sounds as B
from make_biyeon_sounds import (SR, TAU, t_, noise, lp, hp, bp, adsr, swell, geo, tone, saw, sweep_noise,
                                rev, place, fin, thump, bell_tone, mf, write_wav)

B.rng = np.random.default_rng(20261217)       # 네크로맨서 전용 seed (noise() 가 이 값을 씀)


def moan(f0, f1, d, vib=.03, vf=5.0, cut=900):
    """어둡게 울먹이는 소리 (톱니파 + 저역 통과 + 떨림)"""
    t = t_(d); u = t / d; f = f0 * (f1 / f0) ** u * (1 + vib * np.sin(TAU * vf * t))
    return lp(signal.sawtooth(np.cumsum(TAU * f / SR)), cut)


# ───────────── 등장 · 필살기 ─────────────
def appear():                       # 해골에서 일어나 등장 (콰르릉 + 울부짖음)
    d = 2.4; t = t_(d); n = len(t); b = np.zeros(n)
    b += lp(saw(41, d), 220) * swell(t, d, 1.3, .9) * .9
    b += sweep_noise(d, geo(100, 700), .9) * swell(t, d, 1.5, .7) * .5
    place(b, moan(620, 240, 1.3, .05, 6, 1800) * adsr(t_(1.3), .08, .8), .8, .55)
    place(b, thump(.9, 90, 28, .3), .9, 1.3)
    place(b, lp(noise(int(SR * .5)), 700) * adsr(t_(.5), .003, .12), .9, .8)
    return rev(b, 1.6, .3)

def ult_move():                     # 맵 중앙으로 휙 이동
    d = .9; b = np.zeros(int(SR * d)); t = t_(.7)
    place(b, sweep_noise(.7, geo(2600, 260), .8) * np.clip(t / .7, 0, 1) ** .8, 0, 1.0)
    place(b, moan(420, 120, .7, .04, 8, 900) * .4, 0)
    place(b, thump(.4, 100, 34, .14), .6, 1.0)
    return rev(b, .7, .2)

def ult_charge():                   # 무덤의 영혼을 오른손에 모음 — 점점 커지는 합창 + 바람 (8초 = config NECROMANCER.ult.charge)
    d = 8.0; t = t_(d); n = len(t); y = np.zeros(n)
    f = 55 * (2 ** (t / d * 1.0)); y += lp(signal.sawtooth(np.cumsum(TAU * f / SR)), 600) * .8 * swell(t, d, 5.0, .6)
    for k, f0 in enumerate([220, 277.2, 329.6, 440, 554.4]):            # 합창 느낌의 떨리는 화음
        vib = 1 + .012 * np.sin(TAU * (5 + k * .4) * t + k)
        y += np.sin(np.cumsum(TAU * f0 * (1 + .004 * k) * vib / SR)) * .16 * swell(t, d, 6.0, .8)
    y += sweep_noise(d, geo(180, 3200), .9) * swell(t, d, 6.2, .7) * .7 * (1 + .3 * np.sin(TAU * 5 * t))
    for k in range(24): place(y, hp(noise(int(SR * .25)), 3000) * adsr(t_(.25), .01, .06), 1.0 + k * .29, .08 + .012 * k)   # 영혼이 빨려 드는 '쉬익'
    return rev(y, 1.4, .25)

def ult_beat():                     # 점점 빨라지는 심장 박동 (한 번)
    b = np.zeros(int(SR * .4))
    place(b, thump(.3, 95, 36, .1), 0, 1.0); place(b, thump(.25, 80, 34, .08), .13, .6)
    return b

def ult_safe():                     # 초록 안전구역 출현 (맑은 종소리 3음)
    b = np.zeros(int(SR * 1.8)); p = [(1, 1, 1.2), (2.0, .4, .8), (3.0, .2, .5)]
    for k, f in enumerate([587.3, 740.0, 880.0]): place(b, bell_tone(f, p, 1.2), k * .13, .6)
    return rev(b, 1.1, .3)

def ult_boom():                     # 영혼 대폭발
    d = 3.4; b = np.zeros(int(SR * d)); n = len(b); t = t_(d)
    place(b, hp(noise(int(SR * .2)), 2200) * adsr(t_(.2), .001, .04), 0, 1.0)                    # 번쩍!
    place(b, lp(noise(int(SR * 2.8)), 500) * adsr(t_(2.8), .01, .9) * 1.8, 0)                    # 우르릉
    place(b, thump(1.6, 75, 20, .55), 0, 1.6)
    place(b, tone(1100, 40, 1.5) * adsr(t_(1.5), .004, .6) * .45, 0)
    b += lp(noise(n), 160) * adsr(t, .15, 1.2) * (1 + .5 * np.sin(TAU * 7 * t)) * .9
    y = rev(b, 2.2, .35)
    return np.tanh(y / np.max(np.abs(y)) * 2.6)

def ult_survive():                  # 안전구역에서 살아남음 (안도의 화음)
    b = np.zeros(int(SR * 2.4))
    for k, f in enumerate([261.6, 329.6, 392.0, 523.3]):
        tt = t_(1.9); place(b, (np.sin(TAU * f * tt) + .3 * np.sin(TAU * 2 * f * tt)) * adsr(tt, .02, .9), k * .1, .45)
    return rev(b, 1.6, .35)


# ───────────── 공격 패턴 ─────────────
def reap_wind():                    # 수확 예고 — 낫이 소환됨
    d = 1.0; t = t_(d); y = np.zeros(len(t))
    y += sweep_noise(d, geo(500, 3000), .7) * swell(t, d, .7, .3) * .7
    y += tone(1760, 2000, d) * adsr(t, .05, .5) * .12 + tone(2650, 2900, d) * adsr(t, .05, .4) * .08      # 금속성 떨림
    place(y, moan(260, 520, .9, .04, 7, 1400) * swell(t_(.9), .9, .5, .3) * .35, 0)
    return rev(y, .9, .25)

def reap_slash():                   # 수확 베기 — 묵직한 낫
    d = .75; b = np.zeros(int(SR * d)); t = t_(.35)
    place(b, sweep_noise(.35, geo(4800, 700), .8) * adsr(t, .01, .11), 0, 1.0)
    place(b, (np.sin(TAU * 1250 * t_(.6)) + .6 * np.sin(TAU * 1890 * t_(.6))) * adsr(t_(.6), .002, .2) * .22, .05)
    place(b, thump(.4, 120, 44, .12), .1, 1.0)
    return rev(b, .6, .2)

def grip_wind():                    # 손아귀 시전 — 속삭이는 망령 소리
    d = 1.5; t = t_(d); n = len(t)
    y = bp(noise(n), 700, 3200) * (.5 + .5 * np.sin(TAU * 7 * t + 1)) * swell(t, d, .8, .5) * .9
    y += moan(90, 150, d, .05, 4, 400) * swell(t, d, .9, .5) * .6
    y += sweep_noise(d, geo(300, 1200), .6) * swell(t, d, 1.0, .4) * .4
    return rev(y, 1.2, .3)

def grip_snap():                    # 움켜쥠
    d = .8; b = np.zeros(int(SR * d))
    place(b, thump(.5, 140, 46, .14), 0, 1.2)
    place(b, hp(noise(int(SR * .08)), 2000) * adsr(t_(.08), .001, .02), 0, .9)
    for k in range(4): place(b, bp(noise(int(SR * .04)), 1500, 5000) * adsr(t_(.04), .001, .01), .04 + k * .05 + B.rng.random() * .02, .5)   # 뼈 으스러지는 소리
    place(b, moan(300, 110, .5, .04, 9, 800) * adsr(t_(.5), .01, .25), .05, .4)
    return rev(b, .6, .2)

def grip_hold():                    # 속박 중 — 낮게 울먹이는 소리
    d = 1.8; t = t_(d)
    y = moan(130, 100, d, .06, 4.5, 700) * np.clip(t / .3, 0, 1) * np.clip((d - t) / .5, 0, 1) * .8
    y += lp(noise(len(t)), 260) * (1 + .5 * np.sin(TAU * 3 * t)) * .5
    return rev(y, 1.0, .25)

def soul_cast():                    # 영혼 흡수 시전 — 무덤을 깨우는 소리
    d = 1.8; b = np.zeros(int(SR * d)); t = t_(d)
    p = [(1, 1, 1.4), (2.4, .5, 1.0), (3.6, .3, .6)]
    place(b, bell_tone(196, p, 1.7), 0, .7); place(b, bell_tone(207.7, p, 1.5), .35, .5)               # 어긋난 두 종 = 불길한 느낌
    b += sweep_noise(d, geo(150, 1000), .8) * swell(t, d, 1.0, .6) * .45
    return rev(b, 1.4, .3)

def soul_rise():                    # 망자가 땅에서 올라옴
    d = 1.1; b = np.zeros(int(SR * d)); t = t_(d)
    b += lp(noise(len(t)), 420) * adsr(t, .06, .35) * 1.2
    for k in range(8): place(b, hp(noise(int(SR * .05)), 1800) * adsr(t_(.05), .001, .015), .05 + k * .09 + B.rng.random() * .03, .3)   # 흙 부서지는 소리
    place(b, moan(80, 170, .9, .05, 6, 500) * swell(t_(.9), .9, .5, .3) * .6, .1)
    return rev(b, .7, .2)

def soul_kill():                    # 망자 처치
    d = .8; b = np.zeros(int(SR * d))
    place(b, tone(620, 110, .7, .03, 8) * adsr(t_(.7), .004, .25) * .55, 0)
    place(b, bp(noise(int(SR * .15)), 600, 4000) * adsr(t_(.15), .001, .04), 0, .7)
    place(b, thump(.25, 150, 55, .07), 0, .7)
    return rev(b, .7, .2)

def soul_drain():                   # 못 잡은 영혼이 흡수됨 (네크로맨서 회복)
    d = 2.0; t = t_(d); y = np.zeros(len(t))
    y += sweep_noise(d, geo(2800, 320), .8) * swell(t, d, .5, 1.0) * .6
    y += tone(250, 980, d, .02, 7) * swell(t, d, .8, .8) * .35
    place(y, bell_tone(660, [(1, 1, 1), (2.76, .3, .6)], 1.0), 1.0, .45)
    return rev(y, 1.2, .3)


# ───────────── 상태 ─────────────
def groggy():                       # 탈진 (공격 기회)
    d = 1.6; b = np.zeros(int(SR * d))
    place(b, thump(.7, 110, 34, .22), 0, 1.2)
    place(b, moan(480, 110, 1.2, .03, 5, 1200) * adsr(t_(1.2), .05, .6) * .6, .15)
    place(b, lp(noise(int(SR * 1.0)), 1100) * adsr(t_(1.0), .12, .4) * .22, .2)
    return rev(b, 1.1, .25)

def hurt():
    b = np.zeros(int(SR * .35))
    place(b, thump(.25, 160, 58, .07), 0, 1.0)
    place(b, bp(noise(int(SR * .14)), 700, 3000) * adsr(t_(.14), .001, .035), 0, .65)
    place(b, moan(380, 190, .3, .04, 8, 1100) * adsr(t_(.3), .01, .12) * .45, .02)
    return b

def death():                        # 소멸 · 처치 (긴 울부짖음 + 흩어지는 소리)
    d = 3.4; b = np.zeros(int(SR * d)); t = t_(2.4)
    place(b, moan(900, 70, 2.4, .05, 6, 2600) * adsr(t, .03, 1.0) * .8, 0)
    place(b, tone(1500, 120, 2.0, .04, 7) * adsr(t_(2.0), .03, .7) * .22, .05)
    place(b, lp(noise(int(SR * 2.8)), 200) * adsr(t_(2.8), .2, 1.1) * 1.2, .2)
    place(b, sweep_noise(1.8, geo(500, 4200), .9) * swell(t_(1.8), 1.8, .5, 1.2) * .35, .8)               # 영혼이 흩어짐
    place(b, thump(1.0, 85, 26, .35), 1.1, 1.1)
    return rev(b, 1.8, .3)


# ───────────── 배경음악 (네크로맨서 전투용 · 처음과 끝이 이어지는 루프) ─────────────
def make_bgm():
    bpm, bars = 84, 16; beat = 60 / bpm; L = bars * 4 * beat; tail = 3.0
    buf = np.zeros(int((L + tail) * SR))
    chords = [([57, 60, 64], 33), ([53, 57, 60], 29), ([50, 53, 57], 26), ([52, 56, 59], 28)]   # Am · F · Dm · E (2마디씩)
    tom = thump(.55, 100, 46, .22); rim = bp(noise(int(SR * .08)), 2000, 6500) * adsr(t_(.08), .001, .02)
    mel = [None, 76, None, 72, 74, None, 71, None, 69, None, None, 72, 71, None, 68, None]        # 후반 8마디 선율 (마디당 2마디 = 16칸 · 반마디 단위)
    for bar in range(bars):
        t0 = bar * 4 * beat; ch, root = chords[(bar // 2) % 4]
        place(buf, tom, t0, .95); place(buf, tom, t0 + 2 * beat, .6); place(buf, tom, t0 + 3.5 * beat, .4)   # 느린 전쟁 북
        if bar >= 4:
            for b in (1, 3): place(buf, rim, t0 + b * beat, .25)
        dur = 4 * beat * 1.08; tt = t_(dur)                                                       # 낮은 베이스 드론 (마디마다)
        place(buf, lp(saw(mf(root), dur), 260) * np.clip(tt / .15, 0, 1) * np.clip((dur - tt) / .6, 0, 1), t0, .7)
        if bar % 2 == 0:                                                                          # 오르간 풍 패드 (2마디)
            dd = 8 * beat + .5; t2 = t_(dd)
            for k in ch:
                for det in (-.005, .005): place(buf, lp(saw(mf(k), dd, det), 900) * np.clip(t2 / .5, 0, 1) * np.clip((dd - t2) / .6, 0, 1), t0, .09)
        if bar % 4 == 0:                                                                          # 4마디마다 조종(弔鐘)
            place(buf, bell_tone(mf(root + 24), [(1, 1, 3.2), (2.76, .4, 2.0), (5.4, .2, 1.2)], 4.0), t0, .5)
        if bar % 4 == 2:                                                                          # 속삭임 바람
            place(buf, bp(noise(int(SR * 3.2)), 800, 3500) * swell(t_(3.2), 3.2, 1.4, 1.4), t0, .09)
        if bar >= 8:                                                                              # 후반 — 유령 같은 리드
            for s in range(8):
                k = mel[(bar - 8) % 2 * 8 + s]
                if k is None: continue
                dd = beat * 1.6; t3 = t_(dd); f = mf(k) * (1 + .006 * np.sin(TAU * 5.5 * t3))
                nt = (np.sin(np.cumsum(TAU * f / SR)) + .3 * np.sin(np.cumsum(TAU * 2 * f / SR))) * adsr(t3, .04, .6)
                place(buf, nt, t0 + s * beat / 2, .2)
    out = buf[:int(L * SR)].copy(); wrap = buf[int(L * SR):]; out[:len(wrap)] += wrap
    out = np.tanh(out * 1.2)
    return fin(out, .7, .0)


SFX = {
    'appear': appear,
    'reap_wind': reap_wind, 'reap_slash': reap_slash,
    'grip_wind': grip_wind, 'grip_snap': grip_snap, 'grip_hold': grip_hold,
    'soul_cast': soul_cast, 'soul_rise': soul_rise, 'soul_kill': soul_kill, 'soul_drain': soul_drain,
    'ult_move': ult_move, 'ult_charge': ult_charge, 'ult_beat': ult_beat, 'ult_safe': ult_safe, 'ult_boom': ult_boom, 'ult_survive': ult_survive,
    'groggy': groggy, 'hurt': hurt, 'death': death,
}

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 'sounds/necromancer'
    os.makedirs(out, exist_ok=True)
    for name, fn in SFX.items():
        x = fin(fn()); write_wav(os.path.join(out, name + '.wav'), x); print(f'{name}.wav  {len(x) / SR:.2f}s')
    x = make_bgm(); write_wav(os.path.join(out, 'bgm.wav'), x); print(f'bgm.wav  {len(x) / SR:.2f}s (loop)')
    names = list(SFX) + ['bgm']
    html = '<meta charset="utf-8"><title>네크로맨서 소리 미리듣기</title><body style="font:14px sans-serif;background:#111;color:#eee">' + \
           ''.join(f'<p>{n} <audio controls preload="none" src="{n}.wav"></audio></p>' for n in names)
    open(os.path.join(out, 'preview.html'), 'w', encoding='utf-8').write(html)
