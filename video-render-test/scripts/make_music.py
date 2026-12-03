"""Sintesis muzik latar rancak gaya cha-cha (Am - Dm - E7 - Am), 118 BPM.
Semua bunyi dijana dalam kod (tiada sampel luar). Guna:
    python3 make_music.py <output.wav> <durasi_saat>
"""
import sys, wave
import numpy as np
from scipy import signal

SR = 48000
out, dur = sys.argv[1], float(sys.argv[2])
N = int(SR * dur)
rng = np.random.default_rng(11)

BPM = 118
BEAT = 60 / BPM
E8 = BEAT / 2          # suku-lapan
S16 = BEAT / 4
BAR = BEAT * 4

L = np.zeros(N)
R = np.zeros(N)


def add(sig, t0, pan=0.0, gain=1.0):
    i0 = int(round(t0 * SR))
    if i0 >= N or i0 + len(sig) <= 0:
        return
    a, b = max(i0, 0), min(i0 + len(sig), N)
    seg = sig[a - i0:b - i0] * gain
    L[a:b] += seg * (1 - max(pan, 0))
    R[a:b] += seg * (1 + min(pan, 0))


def hz(note):
    names = {'C': 0, 'C#': 1, 'D': 2, 'D#': 3, 'E': 4, 'F': 5, 'F#': 6, 'G': 7, 'G#': 8, 'A': 9, 'A#': 10, 'B': 11}
    k = note[:-1]
    o = int(note[-1])
    return 440.0 * 2 ** ((names[k] + 12 * (o + 1) - 69) / 12)


def tt(d):
    return np.arange(int(SR * d)) / SR


def sos_filt(x, kind, fc, order=2):
    sos = signal.butter(order, fc, btype=kind, fs=SR, output='sos')
    return signal.sosfilt(sos, x)


# ---------- alat ----------
def cowbell(accent=1.0):
    t = tt(0.22)
    s = np.sign(np.sin(2 * np.pi * 587 * t)) * 0.5 + np.sign(np.sin(2 * np.pi * 845 * t)) * 0.5
    s = sos_filt(s, 'band', [500, 3500])
    return s * np.exp(-t * 22) * 0.5 * accent


def guiro(long=False):
    d = 0.2 if long else 0.07
    t = tt(d)
    n = rng.standard_normal(len(t))
    n = sos_filt(n, 'band', [3500, 9000])
    # kikisan: modulasi pantas
    rasp = 0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 70 * t))
    env = np.exp(-t * (9 if long else 38))
    if long:
        env *= np.minimum(t / 0.01, 1)
    return n * rasp * env * 0.35


def shaker(accent=1.0):
    t = tt(0.06)
    n = sos_filt(rng.standard_normal(len(t)), 'high', 6500) * np.exp(-t * 55)
    return n * 0.16 * accent


def conga(kind='open'):
    t = tt(0.3)
    if kind == 'slap':
        s = sos_filt(rng.standard_normal(len(t)), 'band', [900, 4500]) * np.exp(-t * 60) * 0.9
        s += np.sin(2 * np.pi * (330 * np.exp(-t * 15) + 200) * t) * np.exp(-t * 22) * 0.5
        return s * 0.45
    f = 190 + 120 * np.exp(-t * 30)
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) * np.exp(-t * 11) + 0.25 * np.sin(2 * ph) * np.exp(-t * 20)
    return s * 0.5


def kick():
    t = tt(0.25)
    f = 95 * np.exp(-t * 22) + 45
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 14)
    return s * 0.55


def clave():
    t = tt(0.1)
    s = np.sin(2 * np.pi * 2300 * t) * np.exp(-t * 55)
    return s * 0.3


def bass_note(f, d):
    t = tt(d)
    s = np.sin(2 * np.pi * f * t) + 0.45 * np.sin(2 * np.pi * 2 * f * t) + 0.15 * np.sin(2 * np.pi * 3 * f * t)
    env = np.minimum(t / 0.008, 1) * np.exp(-t * 4.5) * np.minimum((d - t) / 0.03, 1)
    return s * env * 0.55


def epiano(f, d=0.45):
    t = tt(d)
    mod = np.sin(2 * np.pi * f * 3.0 * t) * 1.6 * np.exp(-t * 9)
    s = np.sin(2 * np.pi * f * t + mod) * np.exp(-t * 5.5)
    s += 0.3 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 9)
    s *= np.minimum(t / 0.004, 1)
    return s * 0.22


def brass(fs_, d=0.22):
    t = tt(d)
    s = np.zeros_like(t)
    for f in fs_:
        for dt in (-0.0035, 0, 0.0035):
            ph = 2 * np.pi * f * (1 + dt) * t
            s += signal.sawtooth(ph) * 0.12
    s = sos_filt(s, 'low', 2800)
    env = np.minimum(t / 0.012, 1) * np.exp(-t * 7) * np.minimum((d - t) / 0.03, 1)
    return s * env * 0.9


def flute(f, d):
    t = tt(d)
    vib = 1 + 0.006 * np.sin(2 * np.pi * 5.4 * t) * np.minimum(t / 0.2, 1)
    ph = 2 * np.pi * np.cumsum(f * vib) / SR
    s = np.sin(ph) + 0.18 * np.sin(2 * ph) + 0.05 * np.sin(3 * ph)
    s += sos_filt(rng.standard_normal(len(t)), 'band', [2500, 7000]) * 0.015
    env = np.minimum(t / 0.025, 1) * np.minimum((d - t) / 0.06, 1) * (0.7 + 0.3 * np.exp(-t * 3))
    return s * env * 0.2


# ---------- susunan ----------
CHORDS = [
    ('A', ['A3', 'C4', 'E4', 'A4'], ['A4', 'C5', 'E5']),
    ('D', ['D4', 'F4', 'A4', 'D5'], ['D5', 'F5', 'A5']),
    ('E', ['E4', 'G#4', 'B4', 'D5'], ['E5', 'G#5', 'B5']),
    ('A', ['A3', 'C4', 'E4', 'A4'], ['A4', 'C5', 'E5']),
]
BASS = {'A': ('A2', 'E2'), 'D': ('D2', 'A2'), 'E': ('E2', 'B2')}
# melodi 4 bar: (indeks suku-lapan, panjang, nota)
MELODY = [
    (0, 2, 'E5'), (2, 1, 'D5'), (3, 1, 'C5'), (4, 2, 'A4'), (6, 1, 'C5'), (7, 1, 'D5'),
    (8, 3, 'F5'), (11, 1, 'E5'), (12, 2, 'D5'), (14, 1, 'C5'), (15, 1, 'D5'),
    (16, 2, 'E5'), (18, 1, 'G#4'), (19, 1, 'B4'), (20, 2, 'D5'), (22, 1, 'B4'), (23, 1, 'G#4'),
    (24, 3, 'A4'), (27, 1, 'C5'), (28, 2, 'E5'), (30, 2, 'A5'),
]

n_bars = int(np.ceil(dur / BAR)) + 1
for bar in range(n_bars):
    b0 = bar * BAR
    root, chord, trio = CHORDS[bar % 4]
    r, fi = BASS[root]
    # perkusi
    for beat in range(4):
        tb = b0 + beat * BEAT
        add(cowbell(1.25 if beat in (0, 2) else 0.85), tb, pan=0.25)
        if beat in (0, 2):
            add(kick(), tb, gain=0.9)
    for e in range(8):
        te = b0 + e * E8
        add(shaker(1.0 if e % 2 == 0 else 0.7), te, pan=-0.4)
        add(shaker(0.5), te + S16, pan=-0.4)
    # guiro: panjang pada 1, pendek 2, 3, 4, 4&
    add(guiro(True), b0, pan=-0.3)
    for e in (2, 4, 6, 7):
        add(guiro(False), b0 + e * E8, pan=-0.3)
    # conga tumbao
    for e, k in ((2, 'slap'), (3, 'open'), (6, 'slap'), (7, 'open')):
        add(conga(k), b0 + e * E8, pan=0.4)
    # clave
    for e in (0, 3, 6):
        add(clave(), b0 + e * E8 + (S16 if e == 3 else 0), pan=0.2)
    # bass
    for e, f, d in ((0, r, 0.42), (3, fi, 0.3), (4, r, 0.42), (6, fi, 0.3), (7, r, 0.2)):
        add(bass_note(hz(f), d), b0 + e * E8)
    # piano montuno
    seq = [0, 2, 3, 5, 6, 7]
    for k, e in enumerate(seq):
        note = chord[(k * 2 + k // 3) % len(chord)]
        add(epiano(hz(note)), b0 + e * E8, pan=-0.15)
    # brass stab (bar ganjil, ketukan lemah)
    if bar % 2 == 1:
        for e in (3, 4):
            add(brass([hz(x) for x in trio], 0.2), b0 + e * E8 + (0.01 if e == 3 else 0), pan=0.1, gain=0.9)
    if bar % 4 == 3:
        add(brass([hz(x) for x in trio], 0.35), b0 + 7 * E8, gain=1.0)

# melodi mula selepas 2 bar, berulang setiap 4 bar
for bar0 in range(2, n_bars, 4):
    for (e, ln, nt) in MELODY:
        add(flute(hz(nt), ln * E8 * 0.92 + 0.04), bar0 * BAR + e * E8, pan=0.05)

m = np.stack([L, R])
# kilau stereo/ruang ringkas
ir = np.zeros(int(SR * 0.25))
ir[0] = 1
ir += rng.standard_normal(len(ir)) * np.exp(-np.arange(len(ir)) / SR * 14) * 0.08
m = np.stack([m[c] * 0.88 + 0.35 * signal.fftconvolve(m[c], ir)[:N] * 0.4 for c in range(2)])
# fade in/out
fi_, fo = int(SR * 0.4), int(SR * 0.8)
m[:, :fi_] *= np.linspace(0, 1, fi_)
m[:, -fo:] *= np.linspace(1, 0, fo)
# rms sasaran 0.2 (sebelum ducking)
rms = np.sqrt(np.mean(m ** 2))
m *= 0.2 / rms
peak = np.max(np.abs(m))
if peak > 0.95:
    m *= 0.95 / peak
pcm = (m.T * 32767).astype('<i2')
with wave.open(out, 'wb') as wf:
    wf.setnchannels(2); wf.setsampwidth(2); wf.setframerate(SR)
    wf.writeframes(pcm.tobytes())
print('ok', out, 'peak', round(float(np.max(np.abs(m))), 3))
