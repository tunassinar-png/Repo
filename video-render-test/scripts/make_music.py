"""Generate a 30s upbeat, ukulele-style jingle (no external assets) -> public/audio/music.wav

Run:  python3 scripts/make_music.py
"""
import numpy as np
import wave

SR = 44100
BPM = 124
DUR = 30.0
BEAT = 60.0 / BPM
N = int(SR * DUR)
rng = np.random.default_rng(7)


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def pluck(freq, dur, decay=0.996, bright=0.5):
    """Karplus-Strong plucked string."""
    n = int(SR * dur)
    p = max(2, int(SR / freq))
    buf = (rng.random(p) * 2 - 1) * bright + (rng.random(p) * 2 - 1) * (1 - bright) * 0.3
    out = np.empty(n)
    for i in range(n):
        j = i % p
        out[i] = buf[j]
        buf[j] = decay * 0.5 * (buf[j] + buf[(j + 1) % p])
    return out


def mallet(freq, dur):
    """Soft marimba-like tone for the lead."""
    t = np.arange(int(SR * dur)) / SR
    env = np.exp(-t * 7)
    return env * (np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(2 * np.pi * freq * 4 * t) * np.exp(-t * 18))


def kick():
    t = np.arange(int(SR * 0.28)) / SR
    f = 50 + 110 * np.exp(-t * 28)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 11)


def clap():
    t = np.arange(int(SR * 0.22)) / SR
    n = rng.standard_normal(t.size)
    env = np.exp(-t * 20) + 0.6 * np.exp(-((t - 0.012) ** 2) * 9e4)
    return n * env * 0.55


def hat(open_=False):
    t = np.arange(int(SR * (0.16 if open_ else 0.05))) / SR
    n = rng.standard_normal(t.size)
    n = np.diff(n, prepend=0)  # crude high-pass
    return n * np.exp(-t * (22 if open_ else 70)) * 0.35


def bass(freq, dur):
    t = np.arange(int(SR * dur)) / SR
    env = np.minimum(1, t * 120) * np.exp(-t * 4.5)
    return env * (np.sin(2 * np.pi * freq * t) + 0.25 * np.sin(2 * np.pi * freq * 2 * t))


mix = np.zeros(N + SR * 2)


def put(sig, start_s, gain=1.0):
    i = int(start_s * SR)
    if i >= N:
        return
    seg = sig[: N - i + SR]
    mix[i : i + seg.size] += seg * gain


# chord roots / voicings (C - G - Am - F), midi
chords = [
    ([60, 64, 67, 72], 36),  # C
    ([59, 62, 67, 71], 31),  # G
    ([60, 64, 69, 72], 33),  # Am
    ([60, 65, 69, 72], 29),  # F
]
# lead motif per bar (offset in beats, midi) - C major pentatonic hook
lead = [
    [(0, 76), (1, 79), (1.5, 76), (2, 74), (3, 72)],
    [(0, 74), (1, 76), (1.5, 74), (2, 71), (3, 74)],
    [(0, 72), (1, 76), (1.5, 79), (2, 81), (3, 79)],
    [(0, 77), (1, 76), (1.5, 74), (2, 72), (3, 72)],
]

bars = int(np.ceil(DUR / (BEAT * 4)))
cache = {}
for b in range(bars):
    bt = b * 4 * BEAT
    notes, root = chords[b % 4]
    intense = b >= 1  # full groove from bar 2 (hook already moves at bar 1)

    # ukulele strum: down-down-up-up-down-up pattern on 8ths
    strum = [0, 1, 1.5, 2.5, 3, 3.5]
    for k, off in enumerate(strum):
        gain = 0.55 if k % 2 == 0 else 0.38
        for si, nt in enumerate(notes):
            key = (nt, 0.45)
            if key not in cache:
                cache[key] = pluck(hz(nt), 0.45, 0.994, 0.6)
            put(cache[key], bt + off * BEAT + si * 0.012, gain * 0.5)

    # bass on 1 and the "and" of 2 / 4
    for off, oct_up in [(0, 0), (1.5, 0), (2, 0), (3.5, 12)]:
        put(bass(hz(root + oct_up), 0.4), bt + off * BEAT, 0.55)

    # drums
    for beat in range(4):
        if intense or beat in (0, 2):
            put(kick(), bt + beat * BEAT, 0.8)
        if beat in (1, 3):
            put(clap(), bt + beat * BEAT, 0.6 if intense else 0.4)
        put(hat(), bt + beat * BEAT + BEAT / 2, 0.5)
        put(hat(), bt + beat * BEAT, 0.3)
    if b % 4 == 3:
        put(hat(True), bt + 3.5 * BEAT, 0.6)

    # lead hook (kicks in from bar 2 for energy, always from bar 5 on)
    if b >= 1:
        for off, nt in lead[b % 4]:
            put(mallet(hz(nt), 0.5), bt + off * BEAT, 0.33)

# opening hook stinger: quick rising pluck run in the first beat
for i, nt in enumerate([60, 64, 67, 72, 76]):
    put(mallet(hz(nt), 0.4), i * BEAT / 6, 0.3)

# final stinger chord on the last bar boundary
end = DUR - 0.9
for nt in [60, 64, 67, 72, 76]:
    put(pluck(hz(nt), 1.2, 0.997, 0.7), end, 0.35)
put(kick(), end, 0.9)
put(clap(), end, 0.7)

out = mix[:N].copy()
# gentle tape-ish saturation + normalise
out = np.tanh(out * 1.4)
out /= np.max(np.abs(out)) * 1.08
# fade in/out
fi, fo = int(0.01 * SR), int(0.7 * SR)
out[:fi] *= np.linspace(0, 1, fi)
out[-fo:] *= np.linspace(1, 0, fo)

pcm = (out * 32767).astype("<i2")
with wave.open("public/audio/music.wav", "wb") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print("ok", N / SR, "s")
