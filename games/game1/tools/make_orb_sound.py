#!/usr/bin/env python3
"""스켈레톤 검사의 붉은 구슬 획득음 (orb.mp3). numpy 로 합성.
사용: python3 tools/make_orb_sound.py sounds/necromancer   (ffmpeg 필요)"""
import sys, os, subprocess
import numpy as np

SR, D = 44100, .55
t = np.arange(int(SR * D)) / SR
y = np.zeros_like(t)
for t0, f in [(0, 659.25), (.07, 987.77), (.14, 1318.5)]:   # 올라가는 세 음
    u = np.maximum(t - t0, 0)
    e = np.where(t < t0, 0.0, np.clip(u / .006, 0, 1) * np.exp(-u / .13))
    y += (np.sin(2 * np.pi * f * u) + .3 * np.sin(4 * np.pi * f * u)) * e
y *= np.clip((D - t) / .08, 0, 1)
y = y / np.abs(y).max() * .85
out = os.path.join(sys.argv[1], 'orb.mp3')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '128k', out],
               input=(y * 32767).astype('<i2').tobytes(), check=True)
