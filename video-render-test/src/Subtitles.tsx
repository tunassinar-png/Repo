import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {subFont} from './font';

// Sari kata gaya video rujukan: huruf besar tebal, putih, perkataan yang disebut diserlahkan hijau limau.
// Disusun di bawah skrin dan tidak menutup teks/produk (adegan grafik dikecilkan dalam AdPolish).
// Masa (saat) mengikut video asal; kata dikumpul mengikut baris, hl = [masa mula, indeks kata mula, indeks kata akhir].
type Cap = {t0: number; t1: number; lines: string[][]; hl: [number, number, number][]};

export const CAPTIONS: Cap[] = [
  {t0: 1.87, t1: 2.97, lines: [['HAI', 'HANGPA'], ['KAK']], hl: [[1.87, 0, 1], [2.77, 2, 2]]},
  {t0: 3.0, t1: 3.75, lines: [['NAK', 'HABAQ', 'NI']], hl: [[3.0, 0, 2]]},
  {
    t0: 3.85,
    t1: 5.38,
    lines: [['KAK', 'JUAL'], ['GULAI', 'DAGING'], ['CAMPUR']],
    hl: [[3.85, 0, 1], [4.35, 2, 3], [5.0, 4, 4]],
  },
  {t0: 5.38, t1: 6.3, lines: [['DENGAN', 'BATANG'], ['PISANG']], hl: [[5.38, 0, 0], [5.73, 1, 1], [5.93, 2, 2]]},
  {t0: 6.6, t1: 8.0, lines: [['BULAN', 'NI', 'KAK'], ['BAGI', 'HARGA']], hl: [[6.6, 0, 2], [7.5, 3, 4]]},
  {
    t0: 8.57,
    t1: 11.12,
    lines: [['POWER', 'PUNYA'], ['BELI', '2', 'PERCUMA', '1']],
    hl: [[8.57, 0, 1], [9.93, 2, 3], [10.4, 4, 5]],
  },
  {
    t0: 11.73,
    t1: 13.08,
    lines: [['KOYAK', 'NI', 'TAK'], ['PAYAH', 'PERANGAT']],
    hl: [[11.73, 0, 2], [12.47, 3, 3], [12.6, 4, 4]],
  },
  {
    t0: 13.13,
    t1: 14.31,
    lines: [['TAK', 'PAYAH', 'APA'], ['DAH', 'TUANG', 'DALAM']],
    hl: [[13.13, 0, 2], [13.57, 3, 4], [14.13, 5, 5]],
  },
  {t0: 14.33, t1: 15.2, lines: [['PINGGAN'], ['MAKAN']], hl: [[14.33, 0, 0], [15.0, 1, 1]]},
  {
    t0: 15.9,
    t1: 18.45,
    lines: [['NI', 'NAK', 'HABAQ'], ['BAGI', 'MAK', 'TOK'], ['BELI', 'GULAI']],
    hl: [[15.9, 0, 2], [16.7, 3, 5], [17.4, 6, 7]],
  },
  {t0: 18.47, t1: 18.75, lines: [['DAGING']], hl: [[18.47, 0, 0]]},
  {t0: 18.93, t1: 19.75, lines: [['RIAS', 'PISANG']], hl: [[18.93, 0, 1]]},
  {t0: 20.37, t1: 20.97, lines: [['MEMANG', 'SEDAP']], hl: [[20.37, 0, 1]]},
  {
    t0: 20.97,
    t1: 22.27,
    lines: [['RASA', 'DIA', 'MACAM'], ['KITA', 'PI', 'MAKAN']],
    hl: [[20.97, 0, 1], [21.37, 2, 4], [22.0, 5, 5]],
  },
  {
    t0: 22.27,
    t1: 23.05,
    lines: [['KENDURI', 'DALAM'], ['KAMPUNG']],
    hl: [[22.27, 0, 0], [22.67, 1, 1], [22.77, 2, 2]],
  },
  {t0: 23.17, t1: 24.0, lines: [['NI', 'NAK', 'HABAQ'], ['BAGI']], hl: [[23.17, 0, 2], [23.73, 3, 3]]},
  {
    t0: 27.93,
    t1: 29.78,
    lines: [['KAK', 'ADA', 'LAGI'], ['DAK', 'KAK', '..', 'ALAMAK']],
    hl: [[27.93, 0, 2], [28.93, 3, 4], [29.17, 5, 6]],
  },
  {t0: 29.8, t1: 30.0, lines: [['HABIS']], hl: [[29.8, 0, 0]]},
];

const AUDIO_LAG = 0.05; // audio video asal lewat ~48ms berbanding video rujukan
const LIME = '#7dff1f';
const FONT = 80;
const LINE_H = 88;
const BOTTOM = 1860; // tepi bawah blok (px dalam 1920)

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

export const Subtitles: React.FC<{toFrame: (sec: number) => number}> = ({toFrame}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const caps = CAPTIONS.map((c) => ({
    ...c,
    a: toFrame(c.t0 + AUDIO_LAG),
    b: toFrame(c.t1 + AUDIO_LAG),
  }));

  // skrim gelap lembut di bawah semasa sari kata ada (gabung sari kata yang bersambung)
  const wins: {a: number; b: number}[] = [];
  caps.forEach((c) => {
    const last = wins[wins.length - 1];
    if (last && c.a - last.b < 24) last.b = Math.max(last.b, c.b);
    else wins.push({a: c.a, b: c.b});
  });
  const scrim = wins.reduce((m, w) => Math.max(m, interpolate(frame, [w.a - 6, w.a + 4, w.b - 2, w.b + 8], [0, 1, 1, 0], clamp)), 0);

  const cur = caps.find((c) => frame >= c.a && frame < c.b);
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {scrim > 0.01 ? (
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 1320,
            width: 1080,
            height: 600,
            opacity: scrim,
            background: 'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.5) 70%, rgba(0,0,0,0.62) 100%)',
          }}
        />
      ) : null}
      {cur ? <CapBlock cap={cur} frame={frame} fps={fps} toFrame={toFrame} /> : null}
    </AbsoluteFill>
  );
};

const CapBlock: React.FC<{
  cap: Cap & {a: number; b: number};
  frame: number;
  fps: number;
  toFrame: (s: number) => number;
}> = ({cap, frame, fps, toFrame}) => {
  const p = spring({frame: frame - cap.a, fps, config: {damping: 14, stiffness: 260, mass: 0.5}});
  // kata yang sedang diserlahkan
  let hlFrom = -1;
  let hlTo = -2;
  for (const [t, from, to] of cap.hl) {
    if (frame >= toFrame(t + AUDIO_LAG)) {
      hlFrom = from;
      hlTo = to;
    }
  }
  let idx = 0;
  const n = cap.lines.length;
  const h = n * LINE_H;
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        width: 1080,
        top: BOTTOM - h,
        height: h,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        scale: 0.88 + 0.12 * p,
        opacity: Math.min(1, p * 2),
        transformOrigin: '50% 100%',
      }}
    >
      {cap.lines.map((line, li) => (
        <div
          key={li}
          style={{
            display: 'flex',
            gap: 22,
            height: LINE_H,
            alignItems: 'center',
            fontFamily: subFont,
            fontWeight: 800,
            fontSize: FONT,
            lineHeight: 1,
            letterSpacing: 1,
            whiteSpace: 'pre',
          }}
        >
          {line.map((w) => {
            const i = idx++;
            const on = i >= hlFrom && i <= hlTo;
            return (
              <span
                key={i}
                style={{
                  color: on ? LIME : '#fff',
                  WebkitTextStroke: '11px #000',
                  paintOrder: 'stroke fill',
                  textShadow: '0 6px 0 rgba(0,0,0,0.85), 0 10px 18px rgba(0,0,0,0.45)',
                }}
              >
                {w}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};
