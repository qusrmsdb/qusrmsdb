#!/usr/bin/env python3
"""맵별 배경음악 합성기 — 2~5번 맵 (32초 반복, 44.1kHz/16bit/mono wav). 1번 맵은 sounds/bgm/field.wav 그대로.
사용: python3 tools/make_map_bgm.py sounds/bgm      (seed 고정 → 다시 돌려도 같은 곡)
 map2_goblin_cave.wav  고블린 동굴  — 낮은 드론 + 부족 북소리 + 프리지안 음계 + 물방울
 map3_giant_tree.wav   거대 나무 숲 — 몽환적인 패드 + 플루트 + 종소리 + 바람·새소리
 map4_ruins.wav        유적지       — 고대 합창 패드 + 하프 아르페지오 + 징 + 먼 바람
 map5_demon_gate.wav   마왕성 입구  — 묵직한 전쟁 북 + 어두운 금관 + 합창 + 종 (하모닉 마이너)
"""
import sys, os, wave
import numpy as np
from scipy import signal
from scipy.signal import fftconvolve

SR = 44100
LOOP = 32.0
N = int(SR * LOOP)
mf = lambda k: 440 * 2 ** ((k - 69) / 12)


class Track:
    def __init__(self, seed):
        self.rng = np.random.default_rng(seed)
        self.buf = np.zeros(N)

    def add(self, x, t0, g=1.0):                       # 끝을 넘으면 앞으로 이어 붙임 → 이음매 없는 반복
        i = int(round(t0 * SR)) % N
        idx = (i + np.arange(len(x))) % N
        np.add.at(self.buf, idx, x * g)

    def noise(self, n):
        return self.rng.standard_normal(n)


def lp(x, fc, o=2):  return signal.sosfilt(signal.butter(o, min(fc, SR / 2 - 200), 'low', fs=SR, output='sos'), x)
def hp(x, fc, o=2):  return signal.sosfilt(signal.butter(o, fc, 'high', fs=SR, output='sos'), x)
def bp(x, a, b, o=2): return signal.sosfilt(signal.butter(o, [a, min(b, SR / 2 - 200)], 'band', fs=SR, output='sos'), x)
def tt(d): return np.arange(int(SR * d)) / SR
def adsr(t, a, d_, s, r, dur):
    e = np.interp(t, [0, a, a + d_, max(dur - r, a + d_ + 1e-3), dur], [0, 1, s, s, 0])
    return e


def pad(T, t0, notes, dur, vol, cut=600, det=(-8, 8), wave_='saw', att=2.5, rel=2.5):
    t = tt(dur)
    env = adsr(t, att, 0.5, .85, rel, dur)
    for i, k in enumerate(notes):
        for d in det:
            f = mf(k) * 2 ** (d / 1200)
            ph = (f * t) % 1
            x = (2 * ph - 1) if wave_ == 'saw' else np.sin(2 * np.pi * f * t)
            T.add(lp(x, cut + i * 80) * env, t0, vol)


def pluck(T, t0, k, vol, decay=.6, bright=3000, dur=None):
    dur = dur or decay * 5
    t = tt(dur); f = mf(k)
    x = sum(np.sin(2 * np.pi * f * h * t) / h ** 1.4 * np.exp(-t / (decay / h ** .5)) for h in range(1, 7))
    x = lp(x, bright) * np.minimum(1, t / .003)
    T.add(x, t0, vol)


def bell(T, t0, k, vol, decay=2.5):
    t = tt(decay * 3); f = mf(k)
    x = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t / (decay / (1 + .5 * j))) for j, (r, a) in enumerate([(1, 1), (2.76, .5), (5.4, .3), (8.93, .15)]))
    T.add(x * np.minimum(1, t / .002), t0, vol)


def flute(T, t0, k, dur, vol, vib=5.0):
    t = tt(dur); f = mf(k) * (1 + .004 * np.sin(2 * np.pi * vib * t) * np.minimum(1, t / .4))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + .25 * np.sin(2 * ph) + .08 * np.sin(3 * ph)
    x += lp(T.noise(len(t)), 3000) * .03
    T.add(x * adsr(t, .12, .1, .8, .25, dur), t0, vol)


def drum(T, t0, f0, f1, vol, decay=.25, nz=0.0, ncut=2500):
    t = tt(decay * 5)
    fr = f1 + (f0 - f1) * np.exp(-t / (decay * .22))
    x = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t / decay)
    if nz: x += lp(T.noise(len(t)), ncut) * np.exp(-t / (decay * .3)) * nz
    T.add(x, t0, vol)


def noise_burst(T, t0, dur, vol, lo, hi, att=.02, decay=None):
    t = tt(dur); x = bp(T.noise(len(t)), lo, hi)
    e = np.minimum(1, t / att) * (np.exp(-t / decay) if decay else np.minimum(1, (dur - t) / (dur * .5)))
    T.add(x * e, t0, vol)


def wind(T, vol, lo=200, hi=1200, rate=.12):
    n = N; x = bp(T.noise(n), lo, hi)
    mod = .55 + .45 * np.sin(2 * np.pi * rate * np.arange(n) / SR + 1.3)   # LOOP 안에 정수 주기 → 이음매 없음
    T.buf += x * mod * vol


def chirp(T, t0, f0, f1, dur, vol):
    t = tt(dur); f = f0 + (f1 - f0) * (t / dur) ** .7
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / dur) ** 2
    T.add(x, t0, vol)


def finish(T, path, wet=.5, ir_s=2.8, target_rms=None):
    n = int(SR * ir_s); r = np.random.default_rng(99)
    ir = r.uniform(-1, 1, n) * (1 - np.arange(n) / n) ** 2.6
    ir = lp(ir, 6000)
    w = fftconvolve(np.concatenate([T.buf, T.buf]), ir)[N:2 * N]
    w = w / (np.sqrt(np.mean(w ** 2)) + 1e-9) * np.sqrt(np.mean(T.buf ** 2)) * wet
    out = T.buf + w
    out = np.tanh(out * 1.0)
    rms = np.sqrt(np.mean(out ** 2)); out = out / rms * target_rms
    out = out / max(1, np.max(np.abs(out)) / .92)
    with wave.open(path, 'wb') as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR)
        f.writeframes((out * 32767).astype('<i2').tobytes())


# ───────────── 2. 고블린 동굴 : D 프리지안, 90bpm, 12마디 ─────────────
def goblin_cave():
    T = Track(2); beat = 60 / 90; bar = beat * 4
    # 낮은 드론 (D1 + 5도) — 마디마다 살짝 흔들림
    pad(T, 0, [26, 33], LOOP, .22, cut=260, att=3, rel=3, det=(-10, 10))
    pad(T, 0, [38], LOOP * .5, .08, cut=400, att=4, rel=4); pad(T, LOOP * .5, [37], LOOP * .5, .08, cut=400, att=4, rel=4)
    # 부족 북소리 (톰) — 마디 패턴
    for b in range(12):
        t0 = b * bar
        for beat_i, f0, f1, v in [(0, 150, 60, 1.0), (1.5, 190, 90, .55), (2, 150, 60, .8), (2.75, 220, 110, .5), (3.5, 190, 90, .6)]:
            drum(T, t0 + beat_i * beat, f0, f1, v * .6, decay=.22, nz=.1)
        if b % 2 == 1:
            for j in range(4):
                drum(T, t0 + (3 + j * .25) * beat, 260, 170, .22, decay=.08, nz=.15)
    # 프리지안 5음 가락 (D E♭ F G A) — 듬성듬성
    scale = [62, 63, 65, 67, 69, 74, 75]
    seq = [0, 2, 1, 0, 3, 2, 4, 3, 2, 1, 0, 1]
    for b in range(12):
        if b % 4 == 3: continue
        for j, off in enumerate([0, 1.5, 2.5]):
            idx = (seq[b] + j * 2) % len(scale)
            pluck(T, b * bar + off * beat, scale[idx] - 12, .16, decay=.4, bright=1800)
    # 물방울 + 박쥐 같은 높은 울림
    for t0, k in [(2.1, 86), (7.7, 91), (13.3, 84), (18.9, 89), (24.4, 86), (29.0, 93)]:
        pluck(T, t0, k, .12, decay=.18, bright=6000)
    noise_burst(T, 10, 4, .02, 150, 700); noise_burst(T, 25, 4, .02, 150, 700)
    finish(T, sys.argv[1] + '/map2_goblin_cave.wav', wet=.55, target_rms=RMS)


# ───────────── 3. 거대 나무 숲 : D 리디안 계열 몽환, 75bpm, 10마디 ─────────────
def giant_tree():
    T = Track(3); beat = 60 / 75; bar = beat * 4  # 12.8s/4마디... 10마디 = 32s
    chords = [[50, 57, 61, 66], [47, 54, 59, 62], [43, 50, 55, 59], [45, 52, 57, 61], [50, 57, 62, 66]]
    for i in range(10):                                   # 한 코드를 2마디씩 (5개 코드 × 6.4s)
        pass
    seg = LOOP / 5
    for i, ch in enumerate(chords):
        pad(T, i * seg - .5, ch, seg + 1.5, .075, cut=900, att=1.8, rel=2.2, wave_='saw')
        pad(T, i * seg - .5, [k + 12 for k in ch[:2]], seg + 1.5, .05, cut=1500, att=2, rel=2.5, wave_='sine')
    # 플루트 가락 (D 장조 펜타토닉)
    mel = [(0, 74, 1.6), (1.9, 78, 1.0), (3.0, 81, 2.2), (6.4, 79, 1.4), (8.1, 76, 1.8), (10.2, 74, 2.5),
           (12.8, 81, 1.6), (14.7, 79, 1.0), (15.9, 78, 2.4), (19.2, 76, 1.4), (20.9, 74, 1.8), (23.0, 71, 2.6),
           (25.6, 74, 1.5), (27.4, 78, 1.2), (28.8, 76, 2.8)]
    for t0, k, d in mel:
        flute(T, t0, k, d, .12)
    # 반짝이는 종 — 높은 아르페지오
    arp = [86, 90, 93, 98, 93, 90]
    for i in range(16):
        bell(T, i * 2.0 + .3, arp[i % 6] - (12 if i % 4 == 3 else 0), .05, decay=1.2)
    wind(T, .05, 300, 1400, rate=1 / 8)
    # 새소리
    for t0 in [3.5, 3.75, 11.2, 11.4, 11.65, 17.0, 17.3, 24.6, 24.85, 30.1]:
        chirp(T, t0, 3200 + T.rng.integers(0, 600), 4600 + T.rng.integers(0, 700), .13, .03)
    finish(T, sys.argv[1] + '/map3_giant_tree.wav', wet=.7, ir_s=3.2, target_rms=RMS)


# ───────────── 4. 유적지 : D 도리안, 60bpm, 8마디 ─────────────
def ruins():
    T = Track(4); beat = 1.0; bar = 4.0
    prog = [[38, 45, 53, 57], [36, 43, 52, 55], [41, 48, 57, 60], [38, 45, 53, 57]]    # Dm  C  F  Dm (8초씩)
    for i, ch in enumerate(prog):
        pad(T, i * 8 - .8, ch, 9.6, .075, cut=700, att=2.5, rel=3)
        # 합창 느낌: 밴드패스 걸친 톱니파 (모음 'oh')
        t = tt(9.6); env = adsr(t, 2.8, .5, .85, 3, 9.6)
        for k in (ch[1] + 12, ch[2] + 12, ch[3] + 12):
            ph = (mf(k) * (1 + .003 * np.sin(2 * np.pi * 5.5 * t)) * t) % 1
            x = bp(2 * ph - 1, 450, 900) + bp(2 * ph - 1, 1500, 2300) * .35
            T.add(x * env, i * 8 - .8, .1)
    # 하프 아르페지오 (D 도리안)
    arp = [[50, 57, 62, 65, 69, 65, 62, 57], [48, 55, 60, 64, 67, 64, 60, 55], [53, 60, 65, 69, 72, 69, 65, 60], [50, 57, 62, 65, 69, 65, 62, 57]]
    for i, a in enumerate(arp):
        for j, k in enumerate(a):
            pluck(T, i * 8 + j * 1.0 + (0 if j % 2 == 0 else .02), k + 12, .13, decay=1.1, bright=4500)
    # 징 · 먼 북
    for t0 in (0, 8, 16, 24):
        t = tt(5); x = sum(np.sin(2 * np.pi * f * t) * np.exp(-t / d) for f, d in [(92, 2.5), (141, 1.6), (233, 1.0), (387, .6)])
        T.add(x * np.minimum(1, t / .004), t0, .22)
    for t0 in (4, 12, 20, 28):
        drum(T, t0, 100, 48, .5, decay=.5, nz=.05)
    wind(T, .06, 250, 900, rate=1 / 16)
    for t0, k in [(6.0, 89), (14.5, 86), (22.0, 93), (30.0, 91)]:
        bell(T, t0, k, .05, decay=1.6)
    finish(T, sys.argv[1] + '/map4_ruins.wav', wet=.75, ir_s=3.4, target_rms=RMS)


# ───────────── 5. 마왕성 입구 : D 하모닉 마이너, 120bpm, 16마디 ─────────────
def demon_gate():
    T = Track(5); beat = .5; bar = 2.0
    roots = [38, 34, 31, 33]                                                   # D  B♭  G  A  (8초씩)
    chords = [[38, 45, 50, 53], [34, 41, 46, 50], [31, 38, 43, 46], [33, 40, 45, 49]]
    for i, ch in enumerate(chords):
        pad(T, i * 8 - .3, ch, 8.8, .1, cut=520, att=.8, rel=1.2, det=(-14, 14))
        pad(T, i * 8, [roots[i] - 12], 8.2, .22, cut=180, att=.3, rel=.6, det=(-4, 4))
        # 어두운 금관 — 마디 첫 박 스탭
        for b in (0, 2):
            t = tt(1.4); env = adsr(t, .08, .2, .6, .5, 1.4); s = np.zeros_like(t)
            for k in ch[1:]:
                s += 2 * ((mf(k + 12) * t) % 1) - 1
            sweep = lp(s, 700) * .6 + lp(s, 2200) * .25
            T.add(np.tanh(sweep * 1.5) * env, i * 8 + b * bar * 2, .12)
    # 전쟁 북 — 쿵·쿵·쿵쿵
    for b in range(16):
        t0 = b * bar
        drum(T, t0, 95, 38, 1.0, decay=.55, nz=.15, ncut=900)
        drum(T, t0 + 1.0, 95, 38, .75, decay=.5, nz=.12, ncut=900)
        drum(T, t0 + 1.5, 120, 50, .55, decay=.3, nz=.1, ncut=900)
        if b % 2 == 1:
            for j in range(4):
                drum(T, t0 + 1.5 + j * .125, 180, 110, .22, decay=.1, nz=.2)
        noise_burst(T, t0 + .5, .2, .06, 3000, 9000, att=.005, decay=.05)            # 스네어 느낌
        noise_burst(T, t0 + 1.5, .2, .06, 3000, 9000, att=.005, decay=.05)
    # 합창 (낮은 'ah') + 반음 불협
    for i, ch in enumerate(chords):
        t = tt(8.6); env = adsr(t, 2.5, .5, .85, 2.5, 8.6)
        for k in (ch[2] + 12, ch[3] + 12 + (1 if i % 2 else 0)):
            ph = (mf(k) * (1 + .004 * np.sin(2 * np.pi * 5 * t)) * t) % 1
            x = bp(2 * ph - 1, 600, 1100) + bp(2 * ph - 1, 1700, 2600) * .3
            T.add(x * env, i * 8 - .3, .09)
    # 종 (불길한 낮은 종소리)
    for t0 in (0, 8, 16, 24):
        bell(T, t0 + 4, 50, .1, decay=2.8); bell(T, t0 + 4, 57, .05, decay=2.4)
    # 높은 비명 같은 바람
    wind(T, .04, 600, 3000, rate=1 / 8)
    finish(T, sys.argv[1] + '/map5_demon_gate.wav', wet=.6, ir_s=2.6, target_rms=RMS)


if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    ref = os.path.join(out, 'field.wav')                  # 1번 맵 곡(기존 배경음악)과 비슷한 평균 음량으로 맞춤
    if os.path.exists(ref):
        w = wave.open(ref); a = np.frombuffer(w.readframes(w.getnframes()), '<i2') / 32768.0; RMS = float(np.sqrt(np.mean(a ** 2))); w.close()
    else:
        RMS = .12
    for fn in (goblin_cave, giant_tree, ruins, demon_gate):
        fn(); print('ok', fn.__name__)
