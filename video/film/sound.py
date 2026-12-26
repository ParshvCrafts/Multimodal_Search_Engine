"""Soundtrack: a licensed runway track cut to the film, plus effects made here and tuned to its key (E minor).

    py -3.11 sound.py <cat-walk.mp3>   ->  public/audio/film.wav   (-16 LUFS)

Film beat 16 (first search) is the bar where the track's full bass enters (29.46 s); beat 80 is where the
track itself breaks down, so the only splice sits there and lands the second drop (88.53 s) on beat 88.
"""
import json
import pathlib
import subprocess
import sys
import wave

import numpy as np

SR = 48000
here = pathlib.Path(__file__).resolve().parent
story = json.loads((here / "src/story.json").read_text())
BEAT, B = 60 / story["bpm"], story["beats"]
N = int(B * BEAT * SR)
A0, D2, SPLICE = 29.46 - 16 * BEAT, 88.53, 80


def take(src, beats):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{src:.4f}", "-t", f"{beats * BEAT + .1}", "-i", sys.argv[1], "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(float)


bt = np.arange(N) / SR / BEAT
music, xf = np.zeros((N, 2)), .04 / BEAT
for start, end, src in ((0, SPLICE + xf, A0), (SPLICE, B, D2 - (88 - SPLICE) * BEAT)):
    a, i = take(src, end - start), int(start * BEAT * SR)
    a = a[:N - i]
    music[i:i + len(a)] += a * np.interp(bt[i:i + len(a)], [start - 1e-6, start + xf, end - xf, end], [float(start == 0), 1, 1, 0])[:, None]


def env(*pts):
    return np.interp(bt, *zip(*pts))[:, None]


def lowpass(x, hz):
    S, f = np.fft.rfft(x, axis=0), np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(S / (1 + (f / hz) ** 4)[:, None], n=len(x), axis=0)


# Before each search the bass steps aside, so the results land with it.
thin = env((0, 0), (25.2, 0), (25.7, 1), (29.8, 1), (30, 0), (39.6, 0), (40.1, 1), (45.8, 1), (46, 0), (57.2, 0), (58, 1), (65.8, 1), (66, 0), (B, 0))
music -= lowpass(music, 170) * thin * .85
dip = env((0, 1), (15.55, 1), (15.7, .2), (15.95, .2), (16, 1), (87.5, 1), (87.65, .15), (87.95, .15), (88, 1), (B, 1))
fade = env((0, .0), (.25, .9), (104, 1), (110, .8), (122.5, .75), (B - .3, 0), (B, 0))
music *= dip * fade

rng, fx = np.random.default_rng(5), np.zeros((N + SR * 3, 2))
t = lambda d: np.arange(int(d * SR)) / SR


def put(b, s, g=1.0, pan=0.0):
    i = max(0, int(b * BEAT * SR))
    s = s[:len(fx) - i]
    fx[i:i + len(s)] += np.stack([s * (1 - max(0, pan)), s * (1 + min(0, pan))], 1) * g


def band(x, lo, hi):
    F, f = np.fft.rfft(x), np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(F * np.exp(-((np.log2(np.maximum(f, 1)) - np.log2((lo * hi) ** .5)) / np.log2(hi / lo)) ** 2 * 2), n=len(x))


def whoosh(d=.6, lo=250, hi=4000, peak=.7):
    x = t(d) / d
    e = np.where(x < peak, (x / peak) ** 2.5, ((1 - x) / (1 - peak)) ** 1.5)
    return band(rng.normal(size=len(x)), lo, hi) * e * 1.7


def W(b, d=.6, lo=250, hi=4000, g=.5, pan=0.0):  # the peak lands on the beat
    put(b - d * .7 / BEAT, whoosh(d, lo, hi), g, pan)


def key():
    x = t(.05)
    return (np.sin(2 * np.pi * rng.uniform(1500, 2100) * x) * .25 + band(rng.normal(size=len(x)), 1500, 7000)) * np.exp(-x * 150)


def click():
    x = t(.09)
    return (np.sin(2 * np.pi * 1318.5 * x) * .5 + np.sin(2 * np.pi * 164.8 * x)) * np.exp(-x * 70)


def boom():
    x = t(1.5)
    return np.sin(2 * np.pi * (41.2 * x - 4.5 * np.exp(-x * 14))) * np.exp(-x * 2.8)


def flick(f=1):  # a card turning: a short papery tick
    x = t(.07)
    return band(rng.normal(size=len(x)), 1200 * f, 6000 * f) * np.exp(-x * 60) * 1.4


def chime(fs=(659.3, 987.8, 1318.5)):
    x = t(1.6)
    return sum(np.sin(2 * np.pi * f * x) * np.exp(-x * (3 + i)) for i, f in enumerate(fs)) / 3


W(.5, .35, g=.5)
for b in (1, 4.6, 5.1, 8.3, 8.8, 25.6, 40.1):
    W(b, .4, 200, 2200, g=.4)
for start, per, n, press in ((10.2, .155, 20, 15.75), (26.7, .15, 10, 29.75), (41.6, .17, 10, 45.75), (49.55, .07, 12, 50.45), (52.6, .08, 9, 53.4), (63.4, .17, 8, 65.6), (70.1, .14, 4, 70.85), (75.1, .14, 4, 75.85)):
    for i in range(n):
        put(start + i * per, key(), .2 * rng.uniform(.7, 1), rng.uniform(-.2, .2))
    put(press, click(), .55)
for b in (16, 88):
    put(b, boom(), 1.0)
for b in (30, 46, 66):
    put(b, boom(), .55)
W(16.3, .8, g=.8), W(30.4, .8, 300, 5000, g=.65, pan=-.3), W(30.8, .7, 300, 5000, g=.5, pan=.4)
W(24.8, .8, 300, 5000, g=.6), W(38.9, .8, 180, 2500, g=.6), W(58.3, .9, 150, 2500, g=.65), W(61.2, .4, g=.35)
for i in range(5):
    put(18.25 + i * .2, flick(), .4, (i - 2) * .25)
    put(66.1 + i * .13, flick(1.1), .4, (i - 2) * .25)
for a, n, st in ((46, 14, .09), (55.5, 14, .07), (71.2, 6, .1), (76.2, 6, .1), (113.8, 18, .07), (120.2, 18, .07)):
    for i in range(n):
        put(a + i * st, flick(rng.uniform(.8, 1.3)), .28 if a < 100 else .1, (i / n - .5) * .8)
W(51.4, 1.0, 200, 2200, g=.5), W(54.4, 1.0, 200, 2200, g=.5)
for i in range(26):
    put(80.6 + (i / 26) ** .8 * 5.5, flick(rng.uniform(.7, 1.2)), .3, rng.uniform(-.6, .6))
W(89.2, 1.3, 120, 2600, g=.9), put(91.8, chime(), .22)
W(101.6, 1.0, 200, 4500, g=.7)
for i in range(30):
    put(102.6 + (i / 30) * 2.2, flick(rng.uniform(1, 1.6)), .18, rng.uniform(-.5, .5))
put(104.2, boom(), .5), put(104.4, chime((329.6, 493.9, 659.3, 987.8)), .28)
put(113, click(), .6), put(113.1, chime(), .2)

mix = music * .66 + fx[:N] * .46
mix *= .8 / np.abs(mix).max()
out = here / "public/audio"
out.mkdir(parents=True, exist_ok=True)
raw = out / "mix.wav"
with wave.open(str(raw), "wb") as f:
    f.setnchannels(2), f.setsampwidth(2), f.setframerate(SR), f.writeframes((mix * 32767).astype(np.int16).tobytes())
m = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(raw), "-af", "loudnorm=I=-16:TP=-2.5:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
j = json.loads(m[m.rindex("{"):m.rindex("}") + 1])
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(raw), "-af", f"loudnorm=I=-16:TP=-2.5:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true", "-ar", str(SR), str(out / "film.wav")], check=True)
raw.unlink()
print("ok", round(N / SR, 2), "s", j["input_i"], "LUFS before,", j["input_tp"], "dBTP before")
