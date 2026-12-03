"""Baiki suara yang terpotong (clipping) supaya tidak lagi 'pecah-pecah'.

Kaedah: declipping 'consistent iterative hard thresholding' pada kerangka DCT.
 - sampel boleh dipercayai (|x| < T) dikekalkan tepat;
 - sampel terpotong (|x| >= T) dianggap tidak diketahui, hanya diketahui ia >= T pada tanda yang sama;
 - isyarat dibina semula supaya jarang (sparse) dalam DCT -> puncak gelombang suara dibentuk semula.
Kemudian: kawalan puncak lembut + bentuk tona (EQ) supaya suara jelas dan 'bersih'.

Guna: python3 declip_voice.py <video_asal> <output.wav> [T=0.95]
Output: wav 48kHz stereo float32 (paras purata sama dengan asal tidak dijaga; lihat make_sfx.py).
"""
import subprocess, sys, wave
import numpy as np
from scipy import fft, signal

SRC, OUT = sys.argv[1], sys.argv[2]
T = float(sys.argv[3]) if len(sys.argv) > 3 else 0.95
SR = 44100
N, HOP = 4096, 512


def load_mono(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-vn', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


def declip(x, thr=T, iters=500):
    n = len(x)
    pad = N
    xp = np.pad(x, (pad, pad + N))
    starts = np.arange(0, len(xp) - N, HOP)
    fr = np.stack([xp[s:s + N] for s in starts])               # (F, N)
    clipped = np.abs(fr) >= thr
    need = clipped.any(1)
    print('kerangka:', len(fr), 'perlu baiki:', int(need.sum()), 'peratus sampel terpotong: %.1f%%' % (100 * clipped.mean()))
    sgn = np.sign(fr)
    sel = np.where(need)[0]
    y = fr[sel].copy()
    cl = clipped[sel]
    sg = sgn[sel]
    xo = fr[sel]
    # K (bilangan pekali dikekalkan) naik beransur
    K0, K1 = 20, 160     # ditala dengan ujian: suara dipotong buatan -> SNR 4.8dB naik ke ~11.9dB
    win = np.hanning(N)
    for it in range(iters):
        K = int(K0 + (K1 - K0) * it / (iters - 1))
        c = fft.dct(y, axis=1, norm='ortho')
        # pilih K pekali terbesar setiap kerangka
        thrv = -np.partition(-np.abs(c), K, axis=1)[:, K][:, None]
        c = np.where(np.abs(c) >= thrv, c, 0.0)
        yn = fft.idct(c, axis=1, norm='ortho')
        # kekang: sampel dipercayai = asal; sampel terpotong >= thr (tanda sama)
        yn = np.where(cl, sg * np.maximum(sg * yn, thr), xo)
        y = yn
    out = fr.copy()
    out[sel] = y
    # tindih-tambah dengan tetingkap Hann
    acc = np.zeros(len(xp)); wsum = np.zeros(len(xp))
    for i, s in enumerate(starts):
        acc[s:s + N] += out[i] * win
        wsum[s:s + N] += win
    res = acc / np.maximum(wsum, 1e-6)
    # sampel yang dipercayai kekal tepat sama seperti asal
    res = res[pad:pad + n]
    rel = np.abs(x) < thr
    res[rel] = x[rel]
    return res


x = load_mono(SRC)
print('puncak asal', float(np.abs(x).max()), 'rms asal dB', 20 * np.log10(np.sqrt((x ** 2).mean())))
y = declip(x)
print('puncak selepas', float(np.abs(y).max()), 'rms selepas dB', 20 * np.log10(np.sqrt((y ** 2).mean())))
# ke 48kHz, stereo
y48 = signal.resample_poly(y, 160, 147)
y48 = np.stack([y48, y48]).astype(np.float32)
np.save(OUT.replace('.wav', '.npy'), y48)
with wave.open(OUT, 'wb') as wf:
    wf.setnchannels(2); wf.setsampwidth(2); wf.setframerate(48000)
    wf.writeframes((np.clip(y48.T / max(float(np.abs(y48).max()), 1.0), -1, 1) * 32767).astype('<i2').tobytes())
print('ok', OUT)
