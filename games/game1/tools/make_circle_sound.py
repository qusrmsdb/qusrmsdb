#!/usr/bin/env python3
"""네크로맨서 2페이즈 — 큰 마법진의 선이 켜질 때 나는 효과음 (circle_light). 외부 음원 없이 numpy 로 합성.
사용: python3 tools/make_circle_sound.py sounds/necromancer   (ffmpeg 필요)"""
import sys, os, subprocess
import numpy as np

SR, D = 44100, 3.4
t = np.arange(int(SR * D)) / SR
rng = np.random.default_rng(20261223)
y = np.zeros_like(t)
env = lambda t0, a, r: np.where(t < t0, 0.0, np.clip((t - t0) / a, 0, 1) * np.exp(-np.maximum(t - t0 - a, 0) / r))

# ① 선이 뻗어 나가는 상승음 (0 ~ 1.2초)
u = np.clip(t / 1.2, 0, 1)
ph = 2 * np.pi * np.cumsum(110 * 2 ** (u * 2.6)) / SR
y += (np.sin(ph) + .5 * np.sin(2.01 * ph) + .25 * np.sin(3.02 * ph)) * .22 * u ** 1.5 * (t < 1.25) * np.clip((1.25 - t) / .08, 0, 1)
n = rng.standard_normal(len(t)); n = np.diff(n, prepend=0)
y += n * .10 * u ** 2 * np.clip((1.3 - t) / .15, 0, 1)
# ② 꼭짓점 5곳이 차례로 울리는 종소리
for i, f in enumerate([523.25, 622.25, 783.99, 932.33, 1046.5]):
    for m, a in [(1, 1), (2.76, .35), (5.4, .12)]:
        y += np.sin(2 * np.pi * f * m * t) * env(.12 + i * .2, .004, .55 / m ** .5) * .13 * a
# ③ 완성되는 순간: 낮은 울림 + 화음
y += np.sin(2 * np.pi * np.cumsum(38 + 60 * np.exp(-np.maximum(t - 1.2, 0) * 7)) / SR) * env(1.2, .006, .6) * .9
for f in [130.81, 196.0, 261.63, 311.13, 392.0]:
    y += np.sin(2 * np.pi * f * t + .6 * np.sin(2 * np.pi * 5 * t)) * env(1.2, .05, .9) * .09
# 잔향
wet = y.copy()
for sec, g in [(.071, .35), (.113, .28), (.179, .22), (.263, .16)]:
    k = int(SR * sec); wet[k:] += y[:-k] * g
y = wet * np.clip((D - t) / .3, 0, 1)
y = y / np.abs(y).max() * .9
out = os.path.join(sys.argv[1], 'circle_light.mp3')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '128k', out],
               input=(y * 32767).astype('<i2').tobytes(), check=True)
print(out)
