#!/usr/bin/env python3
"""네크로맨서 2페이즈(스틱스 강 · 왕좌) 임시 배경음악 — 44.1kHz mono wav, 처음과 끝이 이어지는 루프.
사용: python3 tools/make_necro_bgm2.py sounds/necromancer/bgm2.wav   (이후 ffmpeg -i bgm2.wav -b:a 96k bgm2.mp3)
make_necro_sounds.py 의 도구 함수를 가져다 쓴다 (같은 폴더에 두세요). seed 고정 → 다시 돌려도 같은 곡.
1페이즈 곡(Am · 84bpm)보다 낮고(Dm) 빠르고(104bpm) 묵직한 '왕좌의 장송곡': 달리는 저음 8분음, 거센 팀파니, 성가대 풍 패드, 종, 후반 하모닉 마이너 선율.
※ 임시 소리입니다. 마음에 드는 곡을 sounds/necromancer/bgm2.mp3 로 덮어쓰면 됩니다.
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from scipy import signal
import make_biyeon_sounds as B
from make_biyeon_sounds import SR, TAU, t_, noise, lp, hp, bp, adsr, swell, saw, rev, place, fin, thump, bell_tone, mf, write_wav

B.rng = np.random.default_rng(20261221)


def choir(k, dur, vib=.004):
    """성가대 풍 '아~' — 톱니파 3겹 + 모음(포먼트) 대역 통과"""
    t = t_(dur); y = np.zeros_like(t); f = mf(k)
    for det in (-.007, 0, .007):
        v = 1 + vib * np.sin(TAU * 5.2 * t + det * 300)
        y += signal.sawtooth(np.cumsum(TAU * f * (1 + det) * v / SR))
    y = bp(y, 500, 900) * 1.0 + bp(y, 1100, 1700) * .6 + bp(y, 2300, 3000) * .25
    return y * np.clip(t / (dur * .35), 0, 1) ** 1.5 * np.clip((dur - t) / (dur * .3), 0, 1) ** 1.5


def make_bgm2():
    bpm, bars = 104, 16; beat = 60 / bpm; L = bars * 4 * beat; tail = 3.5
    buf = np.zeros(int((L + tail) * SR))
    # 마디별 코드 (8마디 진행 × 2): Dm · Dm · Bb · Bb · Gm · Gm · A · A  (마지막은 A 메이저 = 긴장)
    prog = [([62, 65, 69], 26), ([62, 65, 69], 26), ([58, 62, 65], 22), ([58, 62, 65], 22),
            ([55, 58, 62], 19), ([55, 58, 62], 19), ([57, 61, 64], 21), ([57, 61, 64], 21)]
    tim = thump(.9, 95, 40, .38); tim2 = thump(.7, 120, 52, .24)
    rim = bp(noise(int(SR * .06)), 2500, 7000) * adsr(t_(.06), .001, .015)
    # 후반 8마디 선율 (마디당 8칸 = 8분음) — D 하모닉 마이너
    mel = [74, None, 77, None, 76, 74, None, 73,   72, None, 74, None, 70, None, 69, None,
           67, None, 70, None, 69, 67, None, 65,   69, 73, 76, None, 74, None, None, None]
    for bar in range(bars):
        t0 = bar * 4 * beat; ch, root = prog[bar % 8]
        # 팀파니: 1박 · 3박 크게, 4박 뒤 당김음, 4마디마다 롤
        place(buf, tim, t0, 1.0); place(buf, tim, t0 + 2 * beat, .8)
        place(buf, tim2, t0 + 2.75 * beat, .55); place(buf, tim2, t0 + 3.5 * beat, .6)
        if bar % 4 == 3:
            for i in range(6): place(buf, tim2, t0 + 3 * beat + i * beat / 6, .3 + .09 * i)
        if bar >= 2:
            for b in (1, 3): place(buf, rim, t0 + b * beat, .22)                      # 뒷박 림
        # 달리는 저음 8분음 (스타카토 톱니파)
        for s in range(8):
            d = beat * .42; tt = t_(d)
            accent = 1.0 if s % 4 == 0 else .62
            note = root + (12 if s % 8 == 5 else 0)
            place(buf, lp(saw(mf(note), d), 420 + 160 * accent) * adsr(tt, .004, .16), t0 + s * beat / 2, .55 * accent)
        # 깊은 드론
        dur = 4 * beat * 1.08; tt = t_(dur)
        place(buf, lp(saw(mf(root - 12), dur), 180) * np.clip(tt / .2, 0, 1) * np.clip((dur - tt) / .5, 0, 1), t0, .75)
        # 성가대 패드 (2마디마다)
        if bar % 2 == 0:
            dd = 8 * beat + .4
            for k in ch: place(buf, choir(k + 12, dd), t0, .075)
            place(buf, choir(ch[0], dd), t0, .09)
        # 종: 4마디마다 (처음엔 낮은 종, 8마디마다 높은 종 겹침)
        if bar % 4 == 0:
            place(buf, bell_tone(mf(root + 24), [(1, 1, 3.4), (2.76, .45, 2.2), (5.4, .22, 1.3)], 4.2), t0, .5)
        if bar % 8 == 4:
            place(buf, bell_tone(mf(root + 36), [(1, 1, 2.6), (2.76, .35, 1.6)], 3.0), t0 + 2 * beat, .22)
        # 바람 (불길한 숨소리)
        if bar % 4 == 2:
            place(buf, bp(noise(int(SR * 3.0)), 700, 3800) * swell(t_(3.0), 3.0, 1.3, 1.3), t0, .1)
        # 후반 — 유령 같은 리드 (톱니 + 사인, 조금 거칠게)
        if bar >= 8:
            for s in range(8):
                k = mel[(bar - 8) % 4 * 8 + s]
                if k is None: continue
                dd = beat * 1.1; t3 = t_(dd); f = mf(k) * (1 + .007 * np.sin(TAU * 5.6 * t3))
                nt = (np.sin(np.cumsum(TAU * f / SR)) + .35 * np.sin(np.cumsum(TAU * 2 * f / SR)) + .12 * signal.sawtooth(np.cumsum(TAU * f / SR))) * adsr(t3, .03, .45)
                place(buf, nt, t0 + s * beat / 2, .2)
    # 루프 이음매: 꼬리를 앞으로 접어 더함
    out = buf[:int(L * SR)].copy(); wrap = buf[int(L * SR):]; out[:len(wrap)] += wrap
    out = rev(out, 1.6, .22)
    out = np.tanh(out * 1.25)
    return fin(out, .72, .0)


if __name__ == '__main__':
    path = sys.argv[1] if len(sys.argv) > 1 else 'sounds/necromancer/bgm2.wav'
    x = make_bgm2(); write_wav(path, x); print(f'{path}  {len(x) / SR:.2f}s (loop)')
