#!/usr/bin/env python3
"""데스나이트 발소리 3종: 짧고 강렬한 아주 낮은 쇳덩이 '쿵!'. 사용: python3 tools/make_dk_steps.py sounds/deathknight
한 번의 타격만 냄 (잘그락 · 두 번 부딪힘 · 잔향 없음): ① 저음 펀치 ② 쇳덩이 울림(빨리 끊음) ③ 부딪히는 순간의 파열음"""
import sys, wave
import numpy as np

SR = 44100
N = int(SR * .58)
t = np.arange(N) / SR

def band(x, lo, hi):
    f = np.fft.rfftfreq(len(x), 1 / SR); X = np.fft.rfft(x); X[(f < lo) | (f > hi)] = 0
    return np.fft.irfft(X, len(x))

def step(seed):
    rng = np.random.default_rng(500 + seed)
    k = 1 + (seed - 2) * .045                                   # 세 걸음의 음높이를 살짝 다르게
    # ① 펀치: 70Hz 에서 26Hz 로 급강하
    punch = np.sin(2 * np.pi * np.cumsum(26 + 44 * np.exp(-t * 26)) / SR) * np.exp(-t * 9)
    # ② 쇳덩이: 어긋난 배음
    iron = np.zeros(N)
    for fr, amp, dec in [(39, 1.0, 7), (62, .95, 8), (93, .9, 9), (139, .75, 11), (204, .6, 14), (312, .42, 18), (495, .22, 26), (770, .1, 38)]:
        for d in (-.8, .8):
            iron += .5 * amp * np.sin(2 * np.pi * (fr * k + d) * t + rng.uniform(0, 6.28)) * np.exp(-t * dec)
    # ③ 파열음
    crack = band(rng.standard_normal(N), 35, 800) * np.exp(-t * 50)
    hi = band(iron, 150, 900)
    x = .6 * punch + 1.1 * iron / np.abs(iron).max() + 1.3 * hi / np.abs(hi).max() + .9 * crack / np.abs(crack).max()
    x = np.tanh(x * 1.8)                                        # 강하게 눌러서 꽉 찬 타격감
    x *= np.minimum(1, t / .0008) * np.exp(-np.maximum(t - .27, 0) * 12) * np.clip((t[-1] - t) / .04, 0, 1)
    return (x / np.abs(x).max() * .97 * 32767).astype('<i2')

for i in range(3):
    with wave.open(f'{sys.argv[1]}/step{i + 1}.wav', 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(step(i + 1).tobytes())
