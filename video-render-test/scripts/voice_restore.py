"""Tala tona suara watak utama selepas declip (lihat declip_voice.py) supaya kedengaran bersih dan berkualiti.

Rantaian: buang dengung rendah -> kurangkan kekeruhan -> sedikit 'presence' -> kurangkan desisan keras/hiss
-> pemampat lembut (kawal dinamik tanpa memotong) -> had puncak (lookahead) -> paras sasaran.
Tiada pemotongan (clipping) dibuat di sini; semua kawalan puncak melalui pemampat/had lembut.

Guna: python3 voice_restore.py <declip.npy> <output.wav> [rms_sasaran_dB=-10]
Output: wav float32 48kHz stereo.
"""
import subprocess, sys, wave
import numpy as np
from scipy import signal

IN, OUT = sys.argv[1], sys.argv[2]
TARGET_DB = float(sys.argv[3]) if len(sys.argv) > 3 else -10.0
SR = 48000


def peaking(f0, gain_db, q, fs=SR):
    """Penapis biquad peaking (RBJ) -> sos."""
    A = 10 ** (gain_db / 40)
    w = 2 * np.pi * f0 / fs
    al = np.sin(w) / (2 * q)
    b = np.array([1 + al * A, -2 * np.cos(w), 1 - al * A])
    a = np.array([1 + al / A, -2 * np.cos(w), 1 - al / A])
    return np.concatenate([b / a[0], a / a[0]])[None, :]


def shelf(f0, gain_db, high=True, fs=SR):
    A = 10 ** (gain_db / 40)
    w = 2 * np.pi * f0 / fs
    al = np.sin(w) / 2 * np.sqrt(2)
    c, sq = np.cos(w), 2 * np.sqrt(A) * al
    if high:
        b = np.array([A * ((A + 1) + (A - 1) * c + sq), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - sq)])
        a = np.array([(A + 1) - (A - 1) * c + sq, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - sq])
    else:
        b = np.array([A * ((A + 1) - (A - 1) * c + sq), 2 * A * ((A - 1) - (A + 1) * c), A * ((A + 1) - (A - 1) * c - sq)])
        a = np.array([(A + 1) + (A - 1) * c + sq, -2 * ((A - 1) + (A + 1) * c), (A + 1) + (A - 1) * c - sq])
    return np.concatenate([b / a[0], a / a[0]])[None, :]


y = np.load(IN)[0].astype(np.float64)

# --- EQ (fasa linear tidak diperlukan; sos biasa) ---
chain = [
    signal.butter(2, 80, 'high', fs=SR, output='sos'),      # buang dengung
    peaking(300, -2.0, 0.9),                                 # kurangkan 'boxy'
    peaking(3200, +1.8, 0.8),                                # kejelasan sebutan
    peaking(6500, -2.5, 1.2),                                # kurangkan desisan/rasa keras
    signal.butter(4, 11000, 'low', fs=SR, output='sos'),    # buang hiss atas
]
for s in chain:
    y = signal.sosfilt(s, y)

# --- pemampat lembut + had puncak melalui ffmpeg ---
# skala dahulu supaya sebahagian besar suara di bawah ambang (puncak asal sehingga ~8x)
act = np.abs(y) > 0.05
rms = np.sqrt(np.mean(y[act] ** 2))
g = 10 ** (TARGET_DB / 20) / rms
y = y * g
raw_in = '/tmp/_vr_in.f32'
y.astype('<f4').tofile(raw_in)
flt = ('acompressor=threshold=0.35:ratio=2.5:attack=6:release=140:knee=6:makeup=1,'
       'alimiter=limit=0.95:attack=3:release=50:level=0')
out = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', raw_in, '-af', flt,
                      '-f', 'f32le', '-'], capture_output=True, check=True).stdout
y = np.frombuffer(out, '<f4').astype(np.float64)[:len(y)]
act = np.abs(y) > 0.05
print('rms aktif dB %.1f  puncak %.3f (%.1f dBFS)' % (20 * np.log10(np.sqrt(np.mean(y[act] ** 2))), np.abs(y).max(),
                                                       20 * np.log10(np.abs(y).max())))
st = np.stack([y, y]).astype(np.float32)
np.save(OUT.replace('.wav', '.npy'), st)
with wave.open(OUT, 'wb') as wf:
    wf.setnchannels(2); wf.setsampwidth(2); wf.setframerate(SR)
    wf.writeframes((np.clip(st.T, -1, 1) * 32767).astype('<i2').tobytes())
print('ok', OUT)
