"""Sediakan muzik latar daripada lagu yang dimuat naik pengguna untuk durasi video.
Lagu lebih pendek daripada video, jadi ia dipanjangkan dengan melompat ke belakang sebanyak
satu tempoh berulang (dicari dengan autokorelasi onset) dan crossfade pendek,
lalu fade-out di hujung. Output: wav stereo 48kHz dengan RMS ~0.2 (sama seperti make_music.py).

Guna: python3 prepare_music.py <lagu.mp3> <output.wav> <durasi_saat> [masa_lompat_saat]
"""
import subprocess, sys, wave
import numpy as np
from scipy import signal

SR = 48000
src, out, dur = sys.argv[1], sys.argv[2], float(sys.argv[3])
JUMP_AT = float(sys.argv[4]) if len(sys.argv) > 4 else 20.0
XF = 0.35

raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', src, '-vn', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'],
                     capture_output=True, check=True).stdout
x = np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).T.copy()
L = x.shape[1] / SR
N = int(SR * dur)
print('lagu', round(L, 2), 's, perlu', dur, 's')

if L >= dur:
    y = x[:, :N].copy()
else:
    # onset envelope (100Hz)
    mono = x.mean(axis=0)
    hp = signal.sosfilt(signal.butter(2, 200, 'high', fs=SR, output='sos'), mono)
    hop = SR // 100
    n = len(hp) // hop
    e = np.sqrt((hp[:n * hop].reshape(n, hop) ** 2).mean(1))
    o = np.maximum(np.diff(e), 0)
    o -= o.mean()
    ac = np.correlate(o, o, 'full')[len(o) - 1:]
    need = dur - L
    lo, hi = int(max(need, 3.0) * 100), int(min(12.0, L - 4) * 100)
    cand = np.arange(lo, hi)
    D = cand[np.argmax(ac[cand] / (len(o) - cand))] / 100.0     # tempoh ulang (saat)
    print('tempoh ulang D =', D, 's')
    # laraskan titik lompat kepada onset terkuat berhampiran supaya jatuh pada degupan
    j0 = int(JUMP_AT * 100)
    win = o[j0 - 25:j0 + 25]
    Tj = (j0 - 25 + int(np.argmax(win))) / 100.0
    print('lompat pada', Tj, 's -> kembali ke', round(Tj - D, 2), 's')
    a = x[:, :int((Tj + XF) * SR)]
    b = x[:, int((Tj - D) * SR):]
    nx = int(XF * SR)
    fade = np.linspace(0, 1, nx)
    cf = a[:, -nx:] * np.cos(fade * np.pi / 2) + b[:, :nx] * np.sin(fade * np.pi / 2)
    y = np.concatenate([a[:, :-nx], cf, b[:, nx:]], axis=1)
    y = y[:, :N] if y.shape[1] >= N else np.pad(y, ((0, 0), (0, N - y.shape[1])))

fo = int(SR * 1.3)
y[:, -fo:] *= np.linspace(1, 0, fo) ** 1.5
rms = np.sqrt(np.mean(y ** 2))
y *= 0.2 / rms
peak = np.max(np.abs(y))
if peak > 0.95:
    y *= 0.95 / peak
pcm = (y.T * 32767).astype('<i2')
with wave.open(out, 'wb') as wf:
    wf.setnchannels(2); wf.setsampwidth(2); wf.setframerate(SR)
    wf.writeframes(pcm.tobytes())
print('ok', out, 'peak', round(float(np.max(np.abs(y))), 3))
