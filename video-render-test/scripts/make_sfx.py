"""Bina trek audio akhir untuk AdPolish: audio asal + whoosh pada setiap tukar slide,
pop pada tag, dan 'wow' + kilauan apabila voice over sebut 'beli 2 percuma 1'.

Guna: python3 make_sfx.py <video_asal|suara_dibaiki.wav> <wow.mp3> <output.wav> <durasi_saat> [muzik.wav]
Env: VOICE_MIX (lalai 0.72 untuk audio asal; 1.0 untuk suara yang telah dibaiki oleh voice_restore.py),
     OTHER_SCALE (skala muzik+kesan bunyi; lalai 1.0) -> kekalkan nisbah suara:muzik bila paras suara berubah.
"""
import os, subprocess, sys
import numpy as np
from scipy import signal

SR = 48000
src, wow_mp3, out, dur = sys.argv[1], sys.argv[2], sys.argv[3], float(sys.argv[4])
N = int(SR * dur)
rng = np.random.default_rng(7)

HOLD_AT, HOLD = 11.72, 3.0   # tahan 3s pada slide tawaran (muzik sahaja); selepas ini semua masa anjak +3s
_CUTS = [1.77, 3.48, 5.72, 8.55, 9.37, 11.72, 13.63, 15.78, 18.87, 22.07, 23.90, 26.23, 27.45, 29.03, 30.78]
CUTS = [c + HOLD if c >= HOLD_AT else c for c in _CUTS]
TAGS = [7.0, 13.85 + HOLD, 27.0]   # masa tag pop (saat): 7.0 daging tempatan, 16.85 Ready to Eat, 27.0 Produk Laku Keras!
WOW_T = 11.12                # 'wow' bermula (saat)
VOICE_DB = float(os.environ.get('VOICE_DB', -42))   # ambang pengesanan suara (dB)
MUSIC_LOUD = 2.4             # kelantangan muzik bila tiada suara
MUSIC_SOFT = float(os.environ.get('MUSIC_SOFT', 0.54))            # kelantangan muzik semasa suara
MUSIC_SOFT_END = 0.40        # lebih perlahan semasa suara penutup (kad akhir)
END_FROM = 30.2              # mula beransur ke paras penutup (saat, selepas anjakan tahan)
END_VO = (33.85, 36.65)      # suara penutup (perlahan) - muzik diturunkan lebih lanjut
END_VO_GAIN = 0.7            # muzik di suara penutup (suara sendiri sudah dikuatkan)
END_VO_BOOST_DB = float(os.environ.get('END_VO_BOOST_DB', 9.0))        # kuatkan suara penutup yang perlahan


def load(path):
    raw = subprocess.run(
        ['ffmpeg', '-v', 'error', '-i', path, '-vn', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'],
        capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).T.copy()


def place(track, sig, t0):
    """Letak isyarat (2,n) pada masa t0 (boleh negatif)."""
    i0 = int(round(t0 * SR))
    a, b = max(i0, 0), min(i0 + sig.shape[1], track.shape[1])
    if b > a:
        track[:, a:b] += sig[:, a - i0:b - i0]


def whoosh(length=0.42, rising=True, gain=0.5):
    n = int(SR * length)
    t = np.linspace(0, 1, n)
    noise = rng.standard_normal(n)
    # sapuan frekuensi tengah penapis (bandpass bergerak) dibuat dengan blok
    out = np.zeros(n)
    block = 512
    for s in range(0, n, block):
        p = t[min(s + block // 2, n - 1)]
        pos = p if rising else 1 - p
        fc = 500 * (14 ** pos)               # 500Hz -> 7kHz
        bw = fc * 0.9
        lo, hi = max(fc - bw / 2, 80), min(fc + bw / 2, 0.45 * SR)
        sos = signal.butter(2, [lo, hi], btype='band', fs=SR, output='sos')
        seg = noise[s:s + block + 256]
        out[s:s + block] = signal.sosfilt(sos, seg)[:min(block, n - s)]
    env = np.sin(np.pi * np.clip(t, 0, 1)) ** 1.6
    env *= np.where(t < 0.55, 1.0, 1.0)
    out = out * env
    out /= np.max(np.abs(out)) + 1e-9
    w = out * gain
    pan = 0.15 if rising else -0.15
    return np.stack([w * (1 - max(pan, 0)), w * (1 + min(pan, 0))])


def pop(gain=0.45):
    n = int(SR * 0.22)
    t = np.arange(n) / SR
    f = 520 + 900 * np.exp(-t * 28)
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) * np.exp(-t * 17)
    s += 0.35 * np.sin(2 * ph) * np.exp(-t * 30)
    click = rng.standard_normal(n) * np.exp(-t * 400) * 0.25
    s = (s + click) * gain
    return np.stack([s, s])


def bling(gain=0.35):
    """Kilauan loceng naik (arpeggio pentatonik tinggi)."""
    n = int(SR * 1.4)
    t = np.arange(n) / SR
    s = np.zeros(n)
    for k, f in enumerate([1318.5, 1568.0, 1975.5, 2637.0, 3136.0]):
        d = 0.055 * k
        env = np.where(t >= d, np.exp(-(t - d) * 4.2), 0)
        s += env * (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * f * 2.01 * t)) / (1 + 0.15 * k)
    s *= gain / (np.max(np.abs(s)) + 1e-9)
    return np.stack([s, s * 0.95])


def boom(gain=0.55):
    n = int(SR * 0.7)
    t = np.arange(n) / SR
    f = 120 * np.exp(-t * 5) + 38
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 6.5)
    s *= gain
    return np.stack([s, s])


def wow_voice(path, gain=1.0):
    w = load(path)
    # pantulan ringkas supaya ia 'bulat' dan ceria
    ir_n = int(SR * 0.18)
    ir = rng.standard_normal(ir_n) * np.exp(-np.arange(ir_n) / SR * 24)
    ir[0] = 1.0
    wet = np.stack([signal.fftconvolve(w[c], ir)[:w.shape[1]] for c in range(2)])
    wet *= 0.18
    return (w + wet) * gain


# ---- audio asal (dibersihkan sedikit) ----
orig = load(src)
sos = signal.butter(2, 70, btype='high', fs=SR, output='sos')
orig = signal.sosfilt(sos, orig, axis=1)
# sisip senyap (HOLD) pada HOLD_AT supaya suara asal kekal sejajar dengan video
_i = int(HOLD_AT * SR)
orig = np.concatenate([orig[:, :_i], np.zeros((2, int(HOLD * SR))), orig[:, _i:]], axis=1)
orig = orig[:, :N] if orig.shape[1] >= N else np.pad(orig, ((0, 0), (0, N - orig.shape[1])))

# kuatkan suara lelaki bertanya "Kak, ada lagi tak, Kak?" (perlahan dalam rakaman asal).
# Tetingkap sempit (masa asal 28.12-29.07s, +HOLD); gain menyesuaikan diri: suku kata paling perlahan naik paling banyak,
# yang sudah kuat tidak diubah; tidak menyentuh suara kakak sebelum/selepasnya.
from scipy import ndimage as _nd
MAN_WIN = (28.12 + HOLD, 29.07 + HOLD)
MAN_MAXG = float(os.environ.get('MAN_MAXG', 14.0))      # gain maksimum (dB)
MAN_REL = float(os.environ.get('MAN_REL', -1.0))        # sasaran relatif kepada aras suara biasa (dB)
_hop = SR // 200                                        # 5ms
_nf = N // _hop
_lv = 20 * np.log10(np.sqrt(np.mean(orig[0, :_nf * _hop].reshape(_nf, _hop) ** 2, axis=1)) + 1e-9)
_lv = 10 * np.log10(_nd.uniform_filter1d(10 ** (_lv / 10), 4, mode='nearest') + 1e-18)    # purata 20ms
_ref = float(np.percentile(_lv[_lv > -35], 75))          # aras suara biasa
_gdb = np.clip(_ref + MAN_REL - _lv, 0, MAN_MAXG)
_gdb = _nd.uniform_filter1d(_gdb, 12, mode='nearest')    # lembutkan 60ms
_tf = (np.arange(_nf) + 0.5) * _hop / SR
_mw = np.clip(np.minimum((_tf - (MAN_WIN[0] - 0.04)) / 0.04, (MAN_WIN[1] + 0.03 - _tf) / 0.03), 0, 1)
_gain_man = np.interp(np.arange(N) / SR, _tf, 10 ** (_gdb * _mw / 20))
orig = orig * _gain_man
print('suara lelaki: aras rujukan %.1f dB, gain purata dalam tetingkap %.1f dB' % (
    _ref, float(np.mean(20 * np.log10(_gain_man[int(MAN_WIN[0] * SR):int(MAN_WIN[1] * SR)])))))

# kuatkan suara penutup (perlahan dalam video asal) dengan lengkung lembut
_tt = np.arange(N) / SR
_wb = np.clip(np.minimum((_tt - (END_VO[0] - 0.1)) / 0.2, (END_VO[1] + 0.05 - _tt) / 0.3), 0, 1)
orig = orig * (1 + (10 ** (END_VO_BOOST_DB / 20) - 1) * _wb)

fx = np.zeros((2, N))
for i, c in enumerate(CUTS):
    place(fx, whoosh(rising=(i % 2 == 0), gain=0.42), c - 0.24)
for t in TAGS:
    place(fx, pop(), t)
# detik 'wow'
WOW_LEAD = 0.208                                   # senyap di awal fail TTS
place(fx, wow_voice(wow_mp3, 1.35), WOW_T - WOW_LEAD)
place(fx, boom(), WOW_T - 0.05)
place(fx, boom(0.8), 30.0 - 0.03)                     # hentaman cop "SOLD OUT" (0:30)
place(fx, pop(0.5), 30.0)
place(fx, bling(), WOW_T + 0.04)
place(fx, whoosh(0.5, True, 0.5), WOW_T - 0.42)    # naik menuju 'wow'
place(fx, whoosh(0.4, False, 0.22), HOLD_AT + 1.25 - 0.2)   # sapuan cahaya semasa tahan

import os
VOICE_MIX = float(os.environ.get('VOICE_MIX', '0.72'))
OTHER_SCALE = float(os.environ.get('OTHER_SCALE', '1.0'))
fx = fx * OTHER_SCALE
mix = orig * VOICE_MIX + fx

# ---- muzik latar dengan ducking mengikut suara ----
if len(sys.argv) > 5:
    from scipy import ndimage
    mus = load(sys.argv[5])
    mus = mus[:, :N] if mus.shape[1] >= N else np.pad(mus, ((0, 0), (0, N - mus.shape[1])))
    # aktiviti suara dari audio asal (RMS 10ms)
    hop = SR // 100
    mono = orig.mean(axis=0)
    nfr = N // hop
    rms_db = 20 * np.log10(np.sqrt(np.mean(mono[:nfr * hop].reshape(nfr, hop) ** 2, axis=1)) + 1e-9)
    act = (rms_db > VOICE_DB).astype(float)
    act = ndimage.maximum_filter1d(act, size=int(0.12 * 100))               # tutup jurang kecil
    act = ndimage.uniform_filter1d(act, size=int(0.30 * 100), mode='nearest')   # jangkaan + tahan
    act = np.clip(act * 1.6, 0, 1)
    # lancarkan: serang cepat, lepas perlahan
    g = np.zeros(nfr); cur = 0.0
    for i in range(nfr):
        a = 0.35 if act[i] > cur else 0.07
        cur += (act[i] - cur) * a
        g[i] = cur
    duck = np.interp(np.arange(N) / SR, (np.arange(nfr) + 0.5) / 100, g)
    _t = np.arange(N) / SR
    soft = MUSIC_SOFT + (MUSIC_SOFT_END - MUSIC_SOFT) * np.clip((_t - END_FROM) / 1.0, 0, 1)
    gain = MUSIC_LOUD + (soft - MUSIC_LOUD) * duck                    # lantang bila senyap
    _w = np.clip(np.minimum((_t - END_VO[0]) / 0.25, (END_VO[1] - _t) / 0.35), 0, 1)
    gain = gain * (1 - (1 - END_VO_GAIN) * _w)
    mix = mix + mus * gain * OTHER_SCALE
    if os.environ.get('STEMS'):
        np.save(os.environ['STEMS'] + '_voice.npy', (orig * VOICE_MIX).astype(np.float32))
        np.save(os.environ['STEMS'] + '_music.npy', (mus * gain * OTHER_SCALE).astype(np.float32))
    print('muzik: purata gain', round(float(gain.mean()), 3), 'peratus suara', round(float(act.mean()), 2))
# had puncak lembut
# float -> wav 16-bit; had puncak dibuat oleh ffmpeg alimiter semasa mux
peak = float(np.max(np.abs(mix)))
mix = mix / max(peak / 2.0, 1.0)        # elak limpahan sebelum limiter (headroom 2x)
mix = mix * 0.5
print('peak asal', round(peak, 3))
pcm = (np.clip(mix, -1, 1).T * 32767).astype('<i2')
import wave
with wave.open(out, 'wb') as wf:
    wf.setnchannels(2); wf.setsampwidth(2); wf.setframerate(SR)
    wf.writeframes(pcm.tobytes())
print('ok', out)
