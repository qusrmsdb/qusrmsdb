#!/usr/bin/env python3
"""비연 관련 임시 사운드 합성기 — 효과음 23종 + 배경음악 1곡 (44.1kHz / 16bit / mono wav).
사용: python3 tools/make_biyeon_sounds.py sounds/biyeon
외부 음원 없이 numpy/scipy 로 전부 합성한다 (seed 고정 → 다시 돌려도 같은 소리).
※ 전부 '임시 소리' 입니다. 마음에 드는 wav 로 같은 이름으로 덮어쓰거나, config.js 의 BIYEON_SOUND 에서 파일 이름만 바꾸세요.
"""
import sys, os, wave
import numpy as np
from scipy import signal

SR = 44100
TAU = 2 * np.pi
rng = np.random.default_rng(20261216)


# ───────────── 기본 도구 ─────────────
def t_(d): return np.arange(int(SR * d)) / SR
def noise(n): return rng.standard_normal(n)
def lp(x, fc, o=2): return signal.sosfilt(signal.butter(o, min(fc, SR / 2 - 100), 'low', fs=SR, output='sos'), x)
def hp(x, fc, o=2): return signal.sosfilt(signal.butter(o, fc, 'high', fs=SR, output='sos'), x)
def bp(x, f1, f2, o=2): return signal.sosfilt(signal.butter(o, [f1, min(f2, SR / 2 - 100)], 'band', fs=SR, output='sos'), x)
def adsr(t, a, d): return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)                        # 빠른 어택 + 지수 감쇠
def swell(t, dur, a, r): return np.clip(t / a, 0, 1) ** 1.5 * np.clip((dur - t) / r, 0, 1) ** 1.5   # 서서히 커졌다가 사라짐
def geo(f0, f1): return lambda u: f0 * (f1 / f0) ** u                                              # 주파수 곡선 (지수)
def tone(f0, f1, dur, vib=0.0, vf=6.0):                                                            # 주파수가 변하는 사인파
    t = t_(dur); u = t / dur; f = f0 * (f1 / f0) ** u * (1 + vib * np.sin(TAU * vf * t))
    return np.sin(np.cumsum(TAU * f / SR))
def saw(f, dur, det=0.0):
    t = t_(dur); return signal.sawtooth(TAU * f * (1 + det) * t)

def sweep_noise(dur, fc, bw=0.6):
    """중심 주파수가 fc(u) 로 움직이는 대역 통과 잡음 (휘익, 바람 소리)"""
    n = int(SR * dur); x = noise(n); y = np.zeros(n); B = 256; zi = None
    for i in range(0, n, B):
        c = fc((i + B / 2) / n)
        sos = signal.butter(2, [max(40, c * (1 - bw / 2)), min(SR / 2 - 200, c * (1 + bw / 2))], 'band', fs=SR, output='sos')
        if zi is None: zi = np.zeros((sos.shape[0], 2))
        y[i:i + B], zi = signal.sosfilt(sos, x[i:i + B], zi=zi)
    return y / (np.std(y) + 1e-9)

def rev(x, tail=1.2, wet=0.25):
    ir = noise(int(SR * tail)) * np.exp(-t_(tail) * 6.0 / tail)
    y = signal.fftconvolve(x, ir)[:len(x)]
    return x + wet * y / (np.max(np.abs(y)) + 1e-9) * np.max(np.abs(x))

def place(buf, sig, t0, g=1.0):
    i = int(t0 * SR); j = min(len(buf), i + len(sig))
    if i < len(buf): buf[i:j] += g * sig[:j - i]
    return buf

def fin(x, peak=0.85, fade=0.012):
    x = x - np.mean(x); x = x / (np.max(np.abs(x)) + 1e-9) * peak
    n = int(SR * fade)
    if n > 0: x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n)
    return x

def thump(dur=.4, f0=130, f1=40, dec=.12): t = t_(dur); return tone(f0, f1, dur) * adsr(t, .002, dec)
def bell_tone(base, parts, dur):
    t = t_(dur); y = np.zeros_like(t)
    for r, a, d in parts: y += a * np.sin(TAU * base * r * t) * adsr(t, .004, d / 6.9)
    return y


# ───────────── 효과음 ─────────────
def bell_appear():
    p = [(1, 1, 1.4), (2.76, .5, 1.0), (5.4, .25, .6)]
    b = np.zeros(int(SR * 2.0)); place(b, bell_tone(880, p, 1.6), 0, .8); place(b, bell_tone(1175, p, 1.6), .2, .7)
    return rev(b, 1.0, .3)

def bell_ring():   # 게임 코드에 있던 합성 종과 같은 구성 (묵직한 종)
    parts = [(.5, .5, 3.2), (1, 1, 3.6), (1.2, .55, 2.8), (2.0, .42, 2.3), (2.76, .3, 1.7), (4.07, .18, 1.1), (5.43, .12, .8)]
    return bell_tone(311, parts, 3.8)

def omen():
    d = 2.8; t = t_(d)
    y = lp(saw(55, d), 300) * .8 + lp(saw(82.4 * 1.0595, d, .01), 400) * .4 + sweep_noise(d, geo(150, 900), .8) * .5
    return rev(y * swell(t, d, 1.9, .9), 1.5, .3)

def thunder(d=2.2, low=200, crack=1.0):
    t = t_(d); n = len(t)
    y = hp(noise(n), 2500) * np.exp(-t / .03) * crack + lp(noise(n), 900) * np.exp(-t / .25) * .9
    y += lp(noise(n), low) * adsr(t, .06, .9) * (1 + .5 * np.sin(TAU * 9 * t)) * 1.6
    y = rev(y, 1.2, .25)
    return np.tanh(y / np.max(np.abs(y)) * 2.4)          # 우르릉 소리가 너무 작게 들리지 않게 눌러 줌

def thunder_soft():
    t = t_(1.8); return rev(lp(noise(len(t)), 150) * adsr(t, .25, .55) * (1 + .4 * np.sin(TAU * 7 * t)), .8, .2)

def appear():
    d = 1.5; t = t_(d); n = len(t); b = np.zeros(n); tt = t_(.9)
    place(b, (tone(1900, 650, .9, .02, 9) + .4 * tone(3800, 1300, .9, .02, 9)) * adsr(tt, .01, .45), 0, .8)     # 날카로운 울음
    b += lp(noise(n), 700) * (.5 + .5 * np.sin(TAU * 11 * t)) * adsr(t, .05, .5) * .6                            # 날갯짓
    place(b, thump(.7, 95, 35, .2), 0, 1.1)
    return rev(b, 1.4, .3)

def portal():
    b = np.zeros(int(SR * 1.8))
    for k, f in enumerate([392, 523, 659, 784, 1047]):
        tt = t_(1.2); place(b, (np.sin(TAU * f * tt) + .3 * np.sin(TAU * f * 2.01 * tt)) * adsr(tt, .005, .35), k * .09, .5)
    place(b, sweep_noise(1.0, geo(500, 4500), .5) * swell(t_(1.0), 1.0, .6, .4) * .25, 0)
    return rev(b, 1.2, .35)

def enter():
    d = 1.2; b = np.zeros(int(SR * d)); t = t_(d)
    place(b, sweep_noise(.9, lambda u: 300 + 2200 * np.sin(np.pi * u), .7) * swell(t_(.9), .9, .3, .5) * .8, 0)
    place(b, thump(.8, 85, 32, .25), .35, 1.2)
    return rev(b, .8, .25)

def slash():
    t = t_(.45); n = len(t); b = np.zeros(n)
    b[:int(SR * .3)] += sweep_noise(.3, geo(6500, 1300), .8) * adsr(t_(.3), .01, .09)
    b += (np.sin(TAU * 1850 * t) + .6 * np.sin(TAU * 2790 * t)) * adsr(t, .002, .09) * .25
    return b

def wind():
    d = .85; t = t_(d)
    y = sweep_noise(d, lambda u: 700 + 2800 * abs(np.sin(np.pi * u)) ** 1.3, .7) * np.abs(np.sin(np.pi * np.clip(t / d, 0, 1))) ** 1.2
    return y + .15 * tone(380, 760, d) * np.abs(np.sin(np.pi * t / d))

def swoop():
    d = 1.1; b = np.zeros(int(SR * d)); t = t_(.62)
    place(b, sweep_noise(.62, geo(3000, 450), .7) * np.clip(t / .62, 0, 1) ** 1.2, 0, 1.0)
    place(b, tone(520, 160, .62) * np.clip(t / .62, 0, 1) * .25, 0)
    place(b, thump(.45, 110, 38, .13), .6, 1.3); place(b, lp(noise(int(SR * .3)), 1200) * adsr(t_(.3), .003, .08), .6, .8)
    return b

def throw():
    b = np.zeros(int(SR * .65))
    for k in range(3):
        tt = t_(.14); place(b, sweep_noise(.14, geo(5500, 2500), .7) * adsr(tt, .004, .05), k * .09, .8)
        place(b, np.sin(TAU * (2200 - k * 150) * tt) * adsr(tt, .002, .03), k * .09, .2)
    return b

def updraft_cast():
    d = 1.4; b = np.zeros(int(SR * d)); t = t_(d)
    place(b, sweep_noise(d, geo(200, 1800), .8) * swell(t, d, .9, .4) * .9, 0)
    for f0 in (.12, .55, .95): place(b, lp(noise(int(SR * .25)), 350) * adsr(t_(.25), .01, .07), f0, 1.2)
    return rev(b, .8, .2)

def updraft_grow():
    d = 1.9; t = t_(d)
    y = sweep_noise(d, geo(300, 1300), .9) * (1 + .35 * np.sin(TAU * 6 * t)) * swell(t, d, .7, .7)
    return y + .35 * np.sin(TAU * 62 * t) * swell(t, d, .8, .6)

def eye_cast():
    d = 2.0; t = t_(d); n = len(t)
    f = 55 * (2 ** (t / d)); y = lp(signal.sawtooth(np.cumsum(TAU * f / SR)), 500) * .8
    y += sweep_noise(d, geo(200, 1200), .9) * swell(t, d, 1.2, .6) * .6
    for k in range(6): place(y, lp(noise(int(SR * .2)), 300) * adsr(t_(.2), .008, .06), .1 + k * .26, 1.0)
    return rev(y * swell(t, d, .5, .5) ** .5, 1.0, .25)

def eye_pull():
    d = 2.6; t = t_(d)
    y = sweep_noise(d, lambda u: 650 + 330 * np.sin(TAU * 2.2 * u), .9) * (1 + .4 * np.sin(TAU * 3 * t)) * swell(t, d, .5, 1.0)
    return y + lp(noise(len(t)), 120) * 1.3 * swell(t, d, .4, .8)

def debris():
    b = np.zeros(int(SR * .7))
    place(b, sweep_noise(.4, geo(2600, 700), .8) * adsr(t_(.4), .02, .14), 0, .8)
    place(b, hp(noise(int(SR * .15)), 1500) * adsr(t_(.15), .001, .03), .32, .9); place(b, thump(.3, 140, 50, .08), .32, .9)   # 퍽! 부딪힘
    return b

def groggy():
    d = 1.4; b = np.zeros(int(SR * d))
    place(b, thump(.6, 125, 38, .2), 0, 1.2); place(b, lp(noise(int(SR * .3)), 900) * adsr(t_(.3), .003, .08), 0, .7)
    place(b, tone(520, 170, .9, .015, 5) * adsr(t_(.9), .05, .5) * .5, .25)
    place(b, lp(noise(int(SR * .9)), 1500) * adsr(t_(.9), .1, .4) * .25, .25)
    return rev(b, 1.0, .25)

def eye_land():
    d = 1.0; b = np.zeros(int(SR * d))
    place(b, thump(.9, 115, 30, .3), 0, 1.3); place(b, lp(noise(int(SR * .4)), 500) * adsr(t_(.4), .002, .12), 0, .9)
    for k in range(5): place(b, hp(noise(int(SR * .05)), 2500) * adsr(t_(.05), .001, .015), .1 + k * .07 + rng.random() * .03, .25)
    return rev(b, .9, .3)

def hurt():
    b = np.zeros(int(SR * .3)); place(b, thump(.25, 170, 60, .07), 0, 1.0)
    place(b, bp(noise(int(SR * .12)), 800, 3500) * adsr(t_(.12), .001, .03), 0, .7); return b

def instakill():
    d = 1.3; b = np.zeros(int(SR * d))
    place(b, thump(1.0, 100, 28, .3), 0, 1.3); place(b, tone(700, 55, .9) * adsr(t_(.9), .01, .35) * .55, 0)
    place(b, tone(740, 58, .9) * adsr(t_(.9), .01, .35) * .4, 0)    # 살짝 어긋난 두 번째 음 (불길한 느낌)
    place(b, lp(noise(int(SR * .6)), 1500) * adsr(t_(.6), .002, .15), 0, .8)
    return rev(b, 1.0, .25)

def death():
    d = 2.8; b = np.zeros(int(SR * d)); t = t_(1.6)
    place(b, tone(1500, 190, 1.6, .03, 7) * adsr(t, .02, .8), 0, .8)
    place(b, tone(1500, 190, 1.6, .03, 7.5) ** 3 * adsr(t, .02, .5) * .2, 0)
    place(b, lp(noise(int(SR * 2.4)), 160) * adsr(t_(2.4), .15, .9) * 1.4, .2)
    place(b, thump(.9, 90, 30, .3), .9, 1.0)
    return rev(b, 1.6, .3)

def victory():
    d = 3.0; b = np.zeros(int(SR * d))
    for k, f in enumerate([261.6, 329.6, 392.0, 523.3, 659.3]):
        tt = t_(2.2); place(b, (np.sin(TAU * f * tt) + .35 * np.sin(TAU * f * 2 * tt)) * adsr(tt, .01, .9), k * .14, .45)
    for f in (130.8, 196.0, 261.6, 329.6):
        place(b, lp(saw(f, 2.6), 900) * swell(t_(2.6), 2.6, .3, 1.0) * .22, .5)
    return rev(b, 1.6, .35)


# ───────────── 배경음악 (보스전용 · 처음과 끝이 이어지는 루프) ─────────────
def mf(k): return 440 * 2 ** ((k - 69) / 12)

def make_bgm():
    bpm, bars = 150, 16; beat = 60 / bpm; L = bars * 4 * beat; tail = 2.5
    buf = np.zeros(int((L + tail) * SR))
    chords = [([62, 65, 69], 38), ([58, 62, 65], 34), ([55, 58, 62], 31), ([57, 61, 64], 33)]   # Dm · B♭ · Gm · A  (2마디씩, 총 16마디)
    kick = thump(.3, 125, 44, .1)
    snare = bp(noise(int(SR * .2)), 1400, 7000) * adsr(t_(.2), .001, .06) + .5 * np.sin(TAU * 190 * t_(.2)) * adsr(t_(.2), .001, .05)
    hat = hp(noise(int(SR * .06)), 7500) * adsr(t_(.06), .001, .018)
    for bar in range(bars):
        t0 = bar * 4 * beat
        for b in range(4):
            place(buf, kick, t0 + b * beat, .9)
            if b in (1, 3): place(buf, snare, t0 + b * beat, .55)
        place(buf, kick, t0 + 2.5 * beat, .6)                                                    # 싱코페이션 킥
        for e in range(8): place(buf, hat, t0 + e * beat / 2, .16 if e % 2 == 0 else .3)
        ch, root = chords[(bar // 2) % 4]
        for e in range(8):                                                                       # 8분음표 베이스 (끝에서 옥타브 점프)
            k = root + (12 if e in (3, 7) else 0)
            nt = lp(saw(mf(k), beat / 2 * 1.1), 520 + 250 * (bar >= 8)) * adsr(t_(beat / 2 * 1.1), .004, .16)
            place(buf, nt, t0 + e * beat / 2, .55)
        if bar % 2 == 0:                                                                         # 현악 패드: 2마디 지속
            dur = 8 * beat + .4; tt = t_(dur)
            for k in ch:
                for det in (-.006, .006): place(buf, lp(saw(mf(k), dur, det), 1100) * np.clip(tt / .35, 0, 1) * np.clip((dur - tt) / .4, 0, 1), t0, .1)
        if bar >= 8 and bar % 2 == 0:                                                            # 후반 8마디: 리드 아르페지오
            notes = [mf(k + 12) for k in ch] + [mf(ch[0] + 24)]
            for s, idx in enumerate([3, 2, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1, 2, 3, 3]):
                dd = beat / 2 * 1.3; tt = t_(dd)
                nt = lp(saw(notes[idx], dd) * .6 + signal.square(TAU * notes[idx] * tt) * .4, 3200) * adsr(tt, .003, .12)
                place(buf, nt, t0 + s * beat / 2, .22)
    out = buf[:int(L * SR)].copy(); wrap = buf[int(L * SR):]; out[:len(wrap)] += wrap          # 끝의 잔향을 처음에 겹쳐 → 이음매 없는 루프
    out = np.tanh(out * 1.25)
    return fin(out, .7, .0)


def write_wav(path, x):
    with wave.open(path, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())


SFX = {
    'bell_appear': bell_appear, 'bell_ring': bell_ring, 'omen': omen, 'thunder': thunder, 'thunder_soft': thunder_soft,
    'appear': appear, 'portal': portal, 'enter': enter, 'slash': slash, 'wind': wind, 'swoop': swoop, 'throw': throw,
    'updraft_cast': updraft_cast, 'updraft_grow': updraft_grow, 'eye_cast': eye_cast, 'eye_pull': eye_pull,
    'debris': debris, 'groggy': groggy, 'eye_land': eye_land, 'hurt': hurt, 'instakill': instakill, 'death': death, 'victory': victory,
}

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 'sounds/biyeon'
    os.makedirs(out, exist_ok=True)
    for name, fn in SFX.items():
        x = fin(fn()); write_wav(os.path.join(out, name + '.wav'), x); print(f'{name}.wav  {len(x) / SR:.2f}s')
    x = make_bgm(); write_wav(os.path.join(out, 'bgm.wav'), x); print(f'bgm.wav  {len(x) / SR:.2f}s (loop)')
