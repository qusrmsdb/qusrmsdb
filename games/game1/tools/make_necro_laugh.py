#!/usr/bin/env python3
"""네크로맨서 웃음을 더 기괴하게 (laugh_original.mp3 → laugh.mp3). numpy · scipy · ffmpeg 필요.
사용: python3 tools/make_necro_laugh.py sounds/necromancer"""
import sys, os, subprocess
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

SR = 44100
d = sys.argv[1]

def load(rate=1.0, extra=''):
    """rate < 1 이면 낮고 느리게, > 1 이면 높고 빠르게"""
    af = f'asetrate={int(SR * rate)},aresample={SR}' + extra
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(d, 'laugh_original.mp3'), '-af', af,
                          '-f', 'f32le', '-ac', '1', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, '<f4').astype(float)
    return x / np.abs(x).max()

def filt(x, kind, f): return sosfilt(butter(4, f, kind, fs=SR, output='sos'), x)

y = np.zeros(int(SR * 6.2))
def add(x, at, gain):
    i = int(SR * at); n = min(len(x), len(y) - i); y[i:i + n] += x[:n] * gain

main = load(.82)                                   # 주 목소리: 낮게
demon = filt(load(.55), 'lowpass', 1400)           # 아래에 깔리는 악마 목소리
ghost = filt(load(1.32), 'highpass', 1500)         # 위에서 낄낄대는 혼령
t = np.arange(len(main)) / SR
growl = main * (.72 + .28 * np.sin(2 * np.pi * 34 * t))   # 목이 끓는 떨림

pre = .55
rng = np.random.default_rng(13)
tail = np.arange(int(SR * 2.2)) / SR
ir = filt(rng.standard_normal(len(tail)) * np.exp(-tail / .55), 'lowpass', 3500)   # 동굴 울림
ir /= np.sqrt((ir ** 2).sum())

# 웃기 직전, 거꾸로 빨려 들어오는 소리
swell = fftconvolve(main[:int(SR * .5)][::-1], ir)[:len(ir)][::-1]
swell = swell[-int(SR * pre):] * np.linspace(0, 1, int(SR * pre)) ** 2
add(swell / np.abs(swell).max(), 0, .45)

add(growl, pre, .8)
add(demon, pre + .04, .75)
add(ghost, pre + .13, .22)
add(ghost, pre + .41, .12)
for k, g in enumerate([.3, .17, .09]):             # 메아리
    add(filt(main, 'lowpass', 2200 - 500 * k), pre + .29 * (k + 1), g)

wet = fftconvolve(y, ir)[:len(y)]
y = y + wet * .35
T = np.arange(len(y)) / SR
drone = (np.sin(2 * np.pi * 43 * T) + np.sin(2 * np.pi * 45.5 * T)) * .5   # 낮게 웅웅거리는 불협 저음
y += drone * .16 * np.clip(T / .6, 0, 1) * np.clip((5.2 - T) / 1.5, 0, 1)

y = np.tanh(y / np.abs(y).max() * 2.0)             # 살짝 찌그러뜨려 거칠고 크게
y *= np.clip((len(y) / SR - T) / .8, 0, 1)
y = y / np.abs(y).max() * .93
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '128k',
                os.path.join(d, 'laugh.mp3')], input=(y * 32767).astype('<i2').tobytes(), check=True)
