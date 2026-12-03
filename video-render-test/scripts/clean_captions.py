"""Buang sari kata lama (kecil, di bawah skrin) daripada video asal supaya sari kata baharu boleh diletakkan.

- Adegan biasa: topeng teks (putih/limau + garis hitam) lalu inpaint (Telea).
- Adegan poster (3.48-5.72s): poster bersih (imej asal) diselaraskan per bingkai (ECC afin, kerana ada zum perlahan)
  dan ditampal pada piksel sari kata -> nombor telefon/teks poster kekal tajam.
- Adegan promo hijau (>=10.55s): plat bersih daripada bingkai selepas sari kata tamat.
Output: video 1080x1920 @60fps (kualiti dipertingkat, rantaian penapis sama seperti sebelum ini).

Guna: python3 clean_captions.py <video_asal> <poster.png> <output.mp4> [t_mula t_tamat]
"""
import subprocess, sys
import numpy as np
import cv2

SRC, POSTER, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
T0 = float(sys.argv[4]) if len(sys.argv) > 4 else 0.0
T1 = float(sys.argv[5]) if len(sys.argv) > 5 else 1e9
import os
W, H, FPS = 720, 1280, 60
OUT_W, OUT_H = (int(v) for v in os.environ.get('OUTSIZE', '1080x1920').split('x'))   # cth. OUTSIZE=2160x3840 untuk 4K

# tetingkap masa sari kata lama (saat) -- sama dengan masa lisan; dilebarkan sedikit
WINDOWS = [(1.80, 2.98), (3.0, 3.80), (3.85, 5.78), (5.70, 6.30), (6.55, 8.05), (8.5, 11.15), (11.7, 15.25),
           (15.85, 18.8), (18.9, 19.85), (20.3, 23.0), (23.1, 24.05), (27.9, 30.0), (31.1, 33.3)]
WINDOWS = [(a - 0.2, b + 0.2) for a, b in WINDOWS]
POSTER_RANGE = (3.46, 5.74)
PROMO_RANGE = (10.5, 11.72)


def in_windows(t):
    return any(a <= t <= b for a, b in WINDOWS)


def caption_mask(im):
    """Topeng sari kata lama: cari huruf (komponen putih/limau kecil yang dikelilingi garis hitam)."""
    h, w = im.shape[:2]
    B, G, R = [im[..., i].astype(np.int16) for i in range(3)]
    white = np.minimum(np.minimum(R, G), B) > 205
    lime = (G > 165) & (R < 200) & (B < 130) & (G - R > 30)
    bright = (white | lime).astype(np.uint8)
    dark = (np.maximum(np.maximum(R, G), B) < 60).astype(np.uint8)
    y0, y1, x0, x1 = int(h * 0.86), int(h * 0.985), int(w * 0.1), int(w * 0.9)
    sub = bright[y0:y1, x0:x1]
    dsub = cv2.dilate(dark, np.ones((5, 5), np.uint8))[y0:y1, x0:x1]
    n, lab, st, _ = cv2.connectedComponentsWithStats(sub, 8)
    letters = np.zeros_like(sub)
    for i in range(1, n):
        x, y, bw, bh, a = st[i]
        if 15 <= a <= 1100 and 9 <= bh <= 44 and bw <= 48:
            comp = lab == i
            ring = cv2.dilate(comp.astype(np.uint8), np.ones((5, 5), np.uint8)) - comp.astype(np.uint8)
            if (dsub[ring > 0]).mean() > 0.55:           # dikelilingi garis hitam
                letters[comp] = 1
    if letters.sum() < 120:
        return np.zeros((h, w), np.uint8)
    # kumpulan huruf -> baris teks; buang huruf terpencil
    grp = cv2.morphologyEx(letters, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_RECT, (29, 15)))
    n2, lab2, st2, _ = cv2.connectedComponentsWithStats(grp, 8)
    keep = np.zeros_like(letters)
    for i in range(1, n2):
        x, y, bw, bh, a = st2[i]
        cx = x0 + x + bw / 2
        if bw >= 40 and bh >= 12 and 0.28 * w < cx < 0.72 * w:
            keep[lab2 == i] = 1
    letters = letters & keep
    if letters.sum() < 120:
        return np.zeros((h, w), np.uint8)
    # kotak yang meliputi semua huruf yang dikesan (lebih tahan daripada topeng per huruf)
    ys, xs = np.where(letters > 0)
    m = np.zeros((h, w), np.uint8)
    ya, yb = y0 + ys.min() - 13, y0 + ys.max() + 15
    xa, xb = x0 + xs.min() - 16, x0 + xs.max() + 18
    m[max(0, ya):min(h, yb), max(0, xa):min(w, xb)] = 1
    return m


def inpaint(im, m):
    """Isi kotak (topeng segi empat) dengan tampalan Coons: interpolasi dari tepi kiri/kanan/atas/bawah.
    Garisan mendatar (belang baju, tepi meja) disambung merentasi kotak; ditambah bijian halus."""
    h, w = im.shape[:2]
    ys, xs = np.where(m > 0)
    ya, yb, xa, xb = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    ya2, yb2 = max(ya, 6), min(yb, h - 6)
    xa2, xb2 = max(xa, 6), min(xb, w - 6)
    f32 = im.astype(np.float32)
    k = 4
    L = f32[ya:yb, max(xa - k, 0):max(xa, 1)].mean(1)          # (hh, 3)
    R = f32[ya:yb, min(xb, w - 1):min(xb + k, w)].mean(1)
    T = f32[max(ya - k, 0):max(ya, 1), xa:xb].mean(0)           # (ww, 3)
    B = f32[min(yb, h - 1):min(yb + k, h), xa:xb].mean(0)
    hh, ww = yb - ya, xb - xa
    u = np.linspace(0, 1, ww, dtype=np.float32)[None, :, None]
    v = np.linspace(0, 1, hh, dtype=np.float32)[:, None, None]
    Hh = (1 - u) * L[:, None, :] + u * R[:, None, :]
    Vv = (1 - v) * T[None, :, :] + v * B[None, :, :]
    c00, c10, c01, c11 = T[0], T[-1], B[0], B[-1]
    corners = ((1 - u) * (1 - v) * c00 + u * (1 - v) * c10 + (1 - u) * v * c01 + u * v * c11)
    fill = Hh + Vv - corners
    # bijian setara dengan bahagian sekeliling
    ring = f32[max(ya - 14, 0):min(yb + 14, h), max(xa - 14, 0):min(xb + 14, w)]
    hf = ring - cv2.GaussianBlur(ring, (0, 0), 2)
    sd = float(1.4826 * np.median(np.abs(hf - np.median(hf))))   # sisihan sah (kebal terhadap tepi)
    rng = np.random.default_rng(int(ya * 131 + xa) % 99991)
    fill = fill + rng.normal(0, sd * 0.9, size=fill.shape).astype(np.float32)
    out = f32.copy()
    out[ya:yb, xa:xb] = np.clip(fill, 0, 255)
    # lembutkan tepi kotak
    soft = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 4.5)[..., None]
    soft = np.clip(soft * 1.3, 0, 1)
    hard = (m > 0)[..., None]
    mix = np.where(hard, 1.0, soft)
    return np.clip(f32 * (1 - mix) + out * mix, 0, 255).astype(np.uint8)


def blend(base, patch, m):
    soft = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.6)[..., None]
    soft = np.clip(soft * 1.4, 0, 1)
    return (base * (1 - soft) + patch * soft).astype(np.uint8)


poster_full = cv2.imread(POSTER)
poster = cv2.resize(poster_full, (W, H), interpolation=cv2.INTER_AREA)
SC = 0.4
poster_s = cv2.GaussianBlur(cv2.cvtColor(cv2.resize(poster, None, fx=SC, fy=SC, interpolation=cv2.INTER_AREA),
                                         cv2.COLOR_BGR2GRAY), (0, 0), 1.2).astype(np.float32)
crit = (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 80, 1e-6)
last_M = np.eye(2, 3, dtype=np.float32)


def warp_poster(frame, m):
    """Selaraskan poster bersih ke bingkai (ECC afin) dan pulangkan versi tersebut dalam koordinat bingkai."""
    global last_M
    tmpl = inpaint(frame, m)
    ts = cv2.GaussianBlur(cv2.cvtColor(cv2.resize(tmpl, None, fx=SC, fy=SC, interpolation=cv2.INTER_AREA),
                                       cv2.COLOR_BGR2GRAY), (0, 0), 1.2).astype(np.float32)
    M = last_M.copy()
    try:
        _, M = cv2.findTransformECC(ts, poster_s, M, cv2.MOTION_AFFINE, crit, None, 5)
        last_M = M.copy()
    except cv2.error:
        M = last_M.copy()
    Mf = M.copy()
    Mf[:, 2] /= SC                           # terjemahan ke piksel penuh
    return cv2.warpAffine(poster, Mf, (W, H), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP,
                          borderMode=cv2.BORDER_REPLICATE)


def read_frames(args):
    p = subprocess.Popen(['ffmpeg', '-v', 'error'] + args + ['-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'],
                         stdout=subprocess.PIPE)
    fs = W * H * 3
    while True:
        b = p.stdout.read(fs)
        if len(b) < fs:
            break
        yield np.frombuffer(b, np.uint8).reshape(H, W, 3).copy()


PRE = 'setparams=range=pc,fps=60,deblock=filter=weak:block=4,hqdn3d=1.6:1.6:3:3'

# plat promo: median bingkai bersih 11.2-11.65s
plate_frames = list(read_frames(['-ss', '11.2', '-to', '11.66', '-i', SRC, '-vf', PRE]))
plate = np.median(np.stack(plate_frames), axis=0).astype(np.uint8)
print('plat promo daripada', len(plate_frames), 'bingkai; gerak dalam plat:',
      float(np.abs(plate_frames[0].astype(int) - plate_frames[-1].astype(int)).mean()))

enc = subprocess.Popen(
    ['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
     '-vf', f'scale={OUT_W}:{OUT_H}:flags=lanczos+accurate_rnd+full_chroma_int,cas=strength=0.55,eq=contrast=1.03:saturation=1.08,format=yuv420p',
     '-c:v', 'libx264', '-crf', '17', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-g', '60',
     '-movflags', '+faststart', OUT],
    stdin=subprocess.PIPE)

stats = {'frames': 0, 'masked': 0}
for i, fr in enumerate(read_frames(['-i', SRC, '-vf', PRE])):
    t = i / FPS
    if t < T0 or t > T1:
        continue
    out = fr
    if in_windows(t):
        m = caption_mask(fr)
        if m.any():
            stats['masked'] += 1
            if POSTER_RANGE[0] <= t <= POSTER_RANGE[1]:
                out = blend(fr, warp_poster(fr, m), m)
            elif PROMO_RANGE[0] <= t <= PROMO_RANGE[1]:
                out = blend(fr, plate, m)
            else:
                out = inpaint(fr, m)
    enc.stdin.write(out.tobytes())
    stats['frames'] += 1
enc.stdin.close()
enc.wait()
print(stats)
