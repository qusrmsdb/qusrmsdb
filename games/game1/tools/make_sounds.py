#!/usr/bin/env python3
"""스킬 타격음 합성기 — Rising Slash 10종 + Storm Blade 10종 (44.1kHz / 16bit / mono wav).
사용: python3 make_sounds.py <출력폴더>
외부 음원 없이 numpy/scipy 로 전부 합성한다. (seed 고정 → 다시 돌려도 같은 소리)
"""
import sys, os, wave
import numpy as np
from scipy import signal

SR = 44100
TAU = 2 * np.pi
rng = np.random.default_rng(20261212)


def t_(dur):
    return np.arange(int(SR * dur)) / SR


def env_exp(t, decay, attack=0.002):
    a = np.minimum(1, t / max(attack, 1e-4))
    return a * np.exp(-t / decay)


def noise(n):
    return rng.standard_normal(n)


def lp(x, fc, order=2):
    return signal.sosfilt(signal.butter(order, min(fc, SR / 2 - 100), 'low', fs=SR, output='sos'), x)


def hp(x, fc, order=2):
    return signal.sosfilt(signal.butter(order, fc, 'high', fs=SR, output='sos'), x)


def bp(x, f1, f2, order=2):
    return signal.sosfilt(signal.butter(order, [f1, min(f2, SR / 2 - 100)], 'band', fs=SR, output='sos'), x)


def _rms1(x):
    return x / (np.sqrt(np.mean(x ** 2)) + 1e-9)


def nlp(x, fc, order=2):
    """노이즈용 로우패스 (필터 후 RMS=1 로 맞춤 — 대역이 좁아도 소리가 묻히지 않게)"""
    return _rms1(lp(x, fc, order))


def nhp(x, fc, order=2):
    return _rms1(hp(x, fc, order))


def nbp(x, f1, f2, order=2):
    return _rms1(bp(x, f1, f2, order))


def sweep(t, f0, f1, curve=4.0):
    """f0→f1 으로 지수적으로 변하는 주파수의 사인파 (위상 적분)"""
    d = t[-1] if len(t) else 1
    f = f1 + (f0 - f1) * np.exp(-curve * t / max(d, 1e-6))
    return np.sin(TAU * np.cumsum(f) / SR)


def partials(t, f0, ratios, amps, decays):
    out = np.zeros_like(t)
    for r, a, d in zip(ratios, amps, decays):
        out += a * np.sin(TAU * f0 * r * t) * np.exp(-t / d)
    return out


def sat(x, drive=2.0):
    return np.tanh(x * drive) / np.tanh(drive)


def place(dst, src, at):
    """src 를 dst 의 at(초) 위치에 더한다. 조각이 뚝 끊기며 '틱' 소리가 나지 않도록 끝 12ms 를 부드럽게 줄인다."""
    i = int(at * SR)
    src = np.array(src, dtype=float)
    f = min(len(src), int(SR * 0.012))
    if f > 1:
        src[-f:] *= 0.5 * (1 + np.cos(np.linspace(0, np.pi, f)))
    n = min(len(src), len(dst) - i)
    if n > 0:
        dst[i:i + n] += src[:n]


def finish(x, peak=0.89, fade_ms=6, tail_ms=18, rms_cap=0.105):
    x = x - np.mean(x)
    x = hp(x, 28, 1)
    m = np.max(np.abs(x)) + 1e-9
    x = x / m * peak
    r = np.sqrt(np.mean(x ** 2))
    if r > rms_cap:          # 음량 편차 줄이기: 유난히 꽉 찬 소리(사각파·전기음 등)는 낮춘다
        x = x * (rms_cap / r)
    fi = int(SR * 0.0008)
    fo = int(SR * tail_ms / 1000)
    x[:fi] *= np.linspace(0, 1, fi)
    x[-fo:] *= np.linspace(1, 0, fo)
    return x


def metal_clang(dur, f0, bright=1.0, decay=0.12):
    t = t_(dur)
    ratios = [1, 2.76, 5.40, 8.93, 13.34]
    amps = [1, .7 * bright, .5 * bright, .3 * bright, .18 * bright]
    decs = [decay, decay * .7, decay * .5, decay * .35, decay * .25]
    return partials(t, f0, ratios, amps, decs)


def thump(dur, f0=170, f1=48, decay=0.09):
    t = t_(dur)
    return sweep(t, f0, f1, 9) * env_exp(t, decay, .001)


def swoosh(dur, f_a, f_b, up=True, q=1.0):
    n = int(SR * dur)
    t = np.arange(n) / SR
    x = noise(n)
    fc = np.linspace(f_a, f_b, n)
    out = np.zeros(n)
    # 시간에 따라 중심주파수가 이동하는 밴드패스 (짧은 블록 단위)
    blk = 256
    for s in range(0, n, blk):
        c = fc[min(s, n - 1)]
        sos = signal.butter(2, [max(80, c * .6), min(SR / 2 - 100, c * 1.5)], 'band', fs=SR, output='sos')
        out[s:s + blk] = signal.sosfilt(sos, x[s:s + blk])
    w = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** (1.2 if up else 0.8)
    return _rms1(out) * w * 0.9


# ═════════════════ Rising Slash — 땅에서 솟는 붉은 검이 적을 베는 타격음 ═════════════════
def rs01():
    """묵직한 철검 타격: 저음 쿵 + 쇳소리"""
    d = 0.55; x = np.zeros(int(SR * d)); t = t_(d)
    place(x, thump(.3, 190, 42, .12) * 1.3, 0)
    place(x, nhp(noise(int(SR * .05)), 1500) * env_exp(t_(.05), .012, .0005) * .8, 0)
    place(x, metal_clang(.5, 520, 1.0, .16) * .55, 0.004)
    return x

def rs02():
    """날카로운 강철 베기: 위로 올라가는 휘익 + 밝은 팅"""
    d = 0.42; x = np.zeros(int(SR * d))
    place(x, swoosh(.14, 1400, 6500) * 1.0, 0)
    place(x, metal_clang(.35, 1850, 1.2, .09) * .7, .11)
    place(x, thump(.15, 140, 60, .05) * .5, .11)
    return x

def rs03():
    """땅이 갈라지며 솟구침: 저음 럼블 + 균열 + 검 울림"""
    d = 0.7; n = int(SR * d); t = t_(d); x = np.zeros(n)
    rumble = nlp(noise(n), 260, 3) * env_exp(t, .22, .01) * 2.2
    x += rumble
    for k in range(5):
        place(x, nhp(noise(int(SR * .012)), 2200) * rng.uniform(.4, .9), rng.uniform(0, .09))
    place(x, thump(.3, 120, 36, .14) * 1.1, 0.02)
    place(x, metal_clang(.5, 380, .8, .2) * .45, .07)
    return x

def rs04():
    """살을 가르는 베기: 젖은 슬라이스 + 둔탁한 충격"""
    d = 0.38; n = int(SR * d); x = np.zeros(n)
    sl = nbp(noise(int(SR * .17)), 700, 4200) * np.sin(np.pi * np.clip(t_(.17) / .17, 0, 1)) ** .7
    place(x, sl * 1.2, 0)
    place(x, nlp(noise(int(SR * .1)), 500) * env_exp(t_(.1), .035) * 1.4, .1)
    place(x, thump(.2, 135, 55, .07) * 1.1, .11)
    return x

def rs05():
    """불꽃 검: 화르륵 + 타격"""
    d = 0.6; n = int(SR * d); t = t_(d); x = np.zeros(n)
    fire = nbp(noise(n), 900, 5200) * env_exp(t, .22, .03)
    crack = (noise(n) * (rng.random(n) > .992)) * env_exp(t, .25)
    x += fire * .8 + hp(crack, 1800) * 2.5
    place(x, swoosh(.16, 600, 3000) * .8, 0)
    place(x, thump(.25, 160, 45, .1) * 1.2, .13)
    place(x, metal_clang(.3, 700, .6, .1) * .35, .13)
    return x

def rs06():
    """수정 같은 마법 검: 종소리 + 반짝임"""
    d = 0.75; t = t_(d); x = np.zeros(int(SR * d))
    f0 = 660
    mod = np.sin(TAU * f0 * 3.5 * t) * 2.2 * np.exp(-t / .08)
    x += np.sin(TAU * f0 * t + mod) * env_exp(t, .28, .001)
    x += partials(t, f0 * 2.0, [1, 2.4, 3.9], [.35, .25, .15], [.3, .2, .15])
    place(x, nhp(noise(int(SR * .04)), 3000) * env_exp(t_(.04), .01) * .9, 0)
    place(x, thump(.18, 150, 60, .06) * .6, 0)
    sh = nhp(noise(len(t)), 7000) * env_exp(t, .12) * (0.5 + 0.5 * np.sin(TAU * 38 * t))
    x += sh * .35
    return x

def rs07():
    """일본도 울림: 높은 링 + 틱"""
    d = 0.9; t = t_(d); x = np.zeros(int(SR * d))
    f0 = 1180
    x += partials(t, f0, [1, 2.0, 3.01, 4.2], [1, .35, .2, .1], [.5, .3, .2, .12]) * .8
    x += partials(t, f0 * 1.005, [1], [.5], [.45])  # 맥놀이
    place(x, nhp(noise(int(SR * .02)), 2500) * env_exp(t_(.02), .005) * 1.4, 0)
    place(x, swoosh(.09, 3000, 8000) * .5, 0)
    place(x, thump(.12, 210, 90, .04) * .5, 0)
    return x

def rs08():
    """아케이드풍: 사각파 피치 다운 + 노이즈"""
    d = 0.32; t = t_(d)
    f = 900 * np.exp(-9 * t) + 120
    ph = np.cumsum(f) / SR
    sq = np.sign(np.sin(TAU * ph)) * env_exp(t, .1, .0005)
    n8 = (np.sign(nlp(noise(len(t)), 3500)) * 0.6) * env_exp(t, .05)
    x = sq * .8 + n8
    x = np.round(x * 12) / 12  # 비트 크러시
    return x

def rs09():
    """두 번 연속 타격 (슬래시-쿵, 쿵)"""
    d = 0.6; x = np.zeros(int(SR * d))
    place(x, swoosh(.1, 1800, 5500) * .9, 0)
    place(x, thump(.2, 170, 50, .08) * 1.1, .07)
    place(x, metal_clang(.25, 1100, 1.0, .07) * .5, .07)
    place(x, thump(.25, 140, 40, .1) * 1.3, .2)
    place(x, metal_clang(.4, 640, .9, .14) * .55, .2)
    place(x, nhp(noise(int(SR * .03)), 1800) * env_exp(t_(.03), .008) * .8, .2)
    return x

def rs10():
    """어둠의 검: 디튠 톱니파 하강 + 왜곡 쿵"""
    d = 0.7; t = t_(d); x = np.zeros(len(t))
    for det in (-0.012, 0, 0.012):
        f = (420 * (1 + det)) * np.exp(-3.2 * t) + 55
        x += signal.sawtooth(TAU * np.cumsum(f) / SR) * 0.45
    x = lp(x, 1800, 2) * env_exp(t, .3, .004)
    x = sat(x, 3.0)
    place(x, thump(.35, 150, 34, .16) * 1.4, 0)
    place(x, nhp(noise(int(SR * .05)), 900) * env_exp(t_(.05), .015) * .9, 0)
    return x


# ═════════════════ Storm Blade — 회전하는 칼날 연꽃이 적을 쓸고 지나가는 타격음 ═════════════════
# (초당 20번 피해가 들어가므로 짧고 가볍고 반복해도 거슬리지 않게 0.15~0.4초)
def sb01():
    """짧은 쇳소리 '샥'"""
    d = 0.22; x = np.zeros(int(SR * d))
    place(x, nhp(noise(int(SR * .06)), 2500) * env_exp(t_(.06), .02, .0005) * 1.0, 0)
    place(x, metal_clang(.2, 2300, 1.0, .05) * .7, 0.004)
    return x

def sb02():
    """회전 윙 + 팅"""
    d = 0.3; n = int(SR * d); t = t_(d)
    w = nbp(noise(n), 900, 3600) * (0.55 + 0.45 * np.sin(TAU * 26 * t)) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** .6
    x = w * 1.0
    place(x, metal_clang(.22, 1750, 1.1, .06) * .6, .04)
    return x

def sb03():
    """연속 3타 틱틱틱"""
    d = 0.3; x = np.zeros(int(SR * d))
    for i, (f, g) in enumerate([(2600, 1), (3100, .85), (3700, .7)]):
        at = i * .07
        place(x, nhp(noise(int(SR * .02)), 3000) * env_exp(t_(.02), .005, .0003) * g, at)
        place(x, metal_clang(.12, f, .8, .03) * .6 * g, at)
    return x

def sb04():
    """유리 칼날 차임"""
    d = 0.5; t = t_(d); x = np.zeros(len(t))
    f0 = 1568
    x += partials(t, f0, [1, 2.32, 4.25, 6.63], [1, .55, .3, .15], [.22, .14, .1, .07])
    place(x, nhp(noise(int(SR * .015)), 4000) * env_exp(t_(.015), .004) * 1.1, 0)
    x += nhp(noise(len(t)), 8000) * env_exp(t, .05) * .25
    return x

def sb05():
    """바람 가르는 짧은 슬라이스"""
    d = 0.2; x = np.zeros(int(SR * d))
    place(x, swoosh(.16, 2200, 9000) * 1.2, 0)
    place(x, nhp(noise(int(SR * .025)), 2000) * env_exp(t_(.025), .007) * .8, .09)
    return x

def sb06():
    """칼날 긁는 소리 (금속 스크레이프)"""
    d = 0.35; n = int(SR * d); t = t_(d)
    nz = noise(n)
    # 짧은 지연 합성(콤 필터)으로 금속성
    out = np.copy(nz)
    for dly, g in ((int(SR / 1450), .8), (int(SR / 2310), .6)):
        tmp = np.zeros(n); tmp[dly:] = out[:-dly] * g; out = out + tmp
    out = nbp(out, 1200, 7000) * env_exp(t, .09, .004)
    out *= 0.6 + 0.4 * np.sin(TAU * 55 * t)
    return out

def sb07():
    """소프트 쿵 + 팅"""
    d = 0.3; x = np.zeros(int(SR * d))
    place(x, thump(.15, 220, 90, .045) * .9, 0)
    place(x, metal_clang(.28, 1500, .8, .07) * .55, .005)
    place(x, nhp(noise(int(SR * .02)), 2500) * env_exp(t_(.02), .006) * .5, 0)
    return x

def sb08():
    """전기 지지직 (FM 버스트)"""
    d = 0.25; t = t_(d)
    mod = np.sin(TAU * 440 * t) * 6 * np.exp(-t / .05)
    x = np.sin(TAU * 1250 * t + mod) * env_exp(t, .06, .0005)
    x += nhp(noise(len(t)), 3000) * env_exp(t, .04) * .5
    x = sat(x, 2.0)
    return x

def sb09():
    """꽃잎 흩날림: 가벼운 그레인 + 음정 블립"""
    d = 0.4; n = int(SR * d); x = np.zeros(n)
    for i in range(7):
        at = i * .035 + rng.uniform(0, .01)
        f = rng.choice([1760, 2093, 2349, 2637, 3136])
        g = np.sin(TAU * f * t_(.06)) * env_exp(t_(.06), .018, .001) * (1 - i / 9)
        place(x, g * .7, at)
        place(x, nhp(noise(int(SR * .012)), 4500) * env_exp(t_(.012), .004) * .35, at)
    return x

def sb10():
    """짧은 공명 징: 낮은 부분음 + 빠른 감쇠"""
    d = 0.45; t = t_(d); x = np.zeros(len(t))
    x += partials(t, 310, [1, 1.51, 2.37, 3.66, 5.1], [1, .6, .5, .3, .2], [.2, .15, .1, .08, .05])
    place(x, thump(.1, 180, 80, .03) * .7, 0)
    place(x, nhp(noise(int(SR * .015)), 2200) * env_exp(t_(.015), .004) * .6, 0)
    return x


RISING = [rs01, rs02, rs03, rs04, rs05, rs06, rs07, rs08, rs09, rs10]
STORM = [sb01, sb02, sb03, sb04, sb05, sb06, sb07, sb08, sb09, sb10]


def save_wav(path, x):
    pcm = (np.clip(x, -1, 1) * 32767).astype('<i2')
    with wave.open(path, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(pcm.tobytes())


def main(out):
    for folder, fns in (('rising_slash', RISING), ('storm_blade', STORM)):
        d = os.path.join(out, folder)
        os.makedirs(d, exist_ok=True)
        for i, fn in enumerate(fns, 1):
            x = finish(fn(), peak=0.89 if folder == 'rising_slash' else 0.8, rms_cap=0.105 if folder == 'rising_slash' else 0.09)
            save_wav(os.path.join(d, '소리%d.wav' % i), x)
            print(folder, i, '%.2fs' % (len(x) / SR), fn.__doc__.strip().split(':')[0])


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'sounds')
