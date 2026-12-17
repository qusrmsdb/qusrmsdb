#!/usr/bin/env python3
"""기본 배경음악(audio.js startBGM 의 코드 합성곡)을 32초 반복 wav 로 뽑는다.
사용: python3 tools/make_bgm.py sounds/bgm/field.wav   (seed 고정, 끝과 처음이 이어지도록 렌더)"""
import sys, wave
import numpy as np
from scipy import signal
SR = 44100
LOOP = 32.0
rng = np.random.default_rng(7)
mf = lambda k: 440 * 2 ** ((k - 69) / 12)
chords = [[38,50,57,65],[34,46,53,62],[31,43,50,58],[33,45,52,61]]
N = int(SR * LOOP)
buf = np.zeros(N)
def add(x, t0):                      # 반복 곡이라 끝을 넘어가면 앞으로 이어 붙임
    i = int(t0 * SR); idx = (i + np.arange(len(x))) % N
    np.add.at(buf, idx, x)
def lpf(x, fc):
    return signal.sosfilt(signal.butter(2, fc, 'low', fs=SR, output='sos'), x)
for ci in range(4):
    t0 = ci * 8.0
    d = 9.2; t = np.arange(int(SR * d)) / SR
    env = np.interp(t, [0, 2.6, 6, 9, d], [0, .07, .07, 0, 0])
    for i, k in enumerate(chords[ci]):
        for dt in (-7, 7):
            f = mf(k) * 2 ** (dt / 1200)
            saw = 2 * ((f * t) % 1) - 1
            add(lpf(saw, 380 + i * 140) * env, t0)
    for off, v in ((0, .9), (4, .55), (4.55, .4)):       # 팀파니
        tt = np.arange(int(SR * 1.5)) / SR
        fr = 46 + (120 - 46) * np.exp(-tt / (.3 / np.log(120 / 46)))
        ph = 2 * np.pi * np.cumsum(fr) / SR
        add(np.sin(ph) * v * np.exp(-tt / (1.4 / np.log(v / .001))), t0 + off)
# 리버브 (원곡처럼 감쇠 노이즈 임펄스) — 원형 합성곱이라 이음매 없음
n = int(SR * 2.8); ir = rng.uniform(-1, 1, n) * (1 - np.arange(n) / n) ** 2.6
from scipy.signal import fftconvolve
wet = fftconvolve(np.concatenate([buf, buf]), ir)[N:2 * N] * .55 * 0.02
out = buf + wet
out = out / np.max(np.abs(out)) * .8
pcm = (out * 32767).astype('<i2')
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
