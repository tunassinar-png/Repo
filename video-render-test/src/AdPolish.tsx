import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Freeze,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {fontFamily} from './font';
import {Subtitles} from './Subtitles';

// Video asal (35.68s) ditingkatkan kualitinya. Satu-satunya pemanjangan: 3s "tahan" pada slide tawaran
// (beli 2 percuma 1) selepas "WOW" supaya muzik latar kedengaran jelas tanpa suara.
// 3 saat pertama kekal asal (suara jelas). Audio dibina berasingan dengan scripts/make_sfx.py lalu di-mux.
const FPS = 60;
const f = (s: number) => Math.round(s * FPS);

export const AD_FRAMES = 2141;
const X = f(11.72); // slide tawaran berakhir di sini (potongan ke klip seterusnya)
const EXT = f(3); // tempoh tahan (muzik sahaja)
export const TOTAL_FRAMES = AD_FRAMES + EXT;

// Masa tukar slide (saat, mengikut video asal) — sama dengan scripts/make_sfx.py.
// Potongan pada X ditukar menjadi tahan, jadi kesan tukar berlaku selepas tahan.
const SRC_CUTS = [1.77, 3.48, 5.72, 8.55, 9.37, 11.72, 13.63, 15.78, 18.87, 22.07, 23.9, 26.23, 27.45, 29.03, 30.78].map(f);
const CUTS = SRC_CUTS.map((c) => (c >= X ? c + EXT : c));

const T = {
  tagDaging: {start: f(7.0), exit: f(8.35)}, // minit 0:07: "Daging Tempatan + Batang Pisang Segar"
  wow: {start: f(11.1), exit: X + 90},
  tagReady: {start: f(13.95) + EXT, exit: f(15.45) + EXT},
  soldOut: {start: f(30.0), exit: f(31.0)}, // minit 0:30: cop "SOLD OUT" besar di tengah
  tagLaku: {start: f(27.0), exit: f(28.7)}, // minit 0:27: "Produk Laku Keras!" (besar, tengah frame)
  tagTuang: {start: f(17.0), exit: f(18.4)}, // minit 0:17 (masa keluaran): "Tuang dalam pinggan.. siap untuk dimakan"
};

// saat (video asal) -> bingkai keluaran (selepas tahan 3s pada X)
const toFrame = (sec: number) => f(sec) + (f(sec) >= X ? EXT : 0);

// Adegan grafik penuh (poster, promo hijau) dikecilkan supaya sari kata di jalur bawah tidak menutup teks/produk.
const SHRINK = 0.82;
const SH = {
  poster: {a: f(3.48), b: f(5.72), bg: '#2a130a'},
  promo: {a: f(9.37), b: f(11.12), bg: '#062a18'},
};
const useShrink = () => {
  const frame = useCurrentFrame();
  let p = 0;
  let bg = SH.poster.bg;
  if (frame >= SH.poster.a && frame < SH.poster.b) p = outCubic(Math.min((frame - SH.poster.a) / 12, 1));
  else if (frame >= SH.promo.a && frame < SH.promo.b + 16) {
    bg = SH.promo.bg;
    p = frame < SH.promo.b ? outCubic(Math.min((frame - SH.promo.a) / 12, 1)) : 1 - outCubic((frame - SH.promo.b) / 16);
  }
  return {scale: 1 - (1 - SHRINK) * p, p, bg};
};

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const outCubic = Easing.bezier(0.16, 1, 0.3, 1);

const extrusion = (side: string, n: number, step: number) =>
  Array.from({length: n}, (_, i) => `0 ${(i + 1) * step}px 0 ${side}`).join(', ');

// ---------- Tukar slide: zum-punch halus + kabur sekejap + sapuan cahaya ----------
const useTransition = () => {
  const frame = useCurrentFrame();
  let idx = -1;
  for (let i = 0; i < CUTS.length; i++) if (frame >= CUTS[i] && frame < CUTS[i] + 14) idx = i;
  if (idx < 0) return {scale: 1, tx: 0, blur: 0, flash: 0, sweep: -1};
  const lf = frame - CUTS[idx];
  const p = outCubic(Math.min(lf / 12, 1));
  const dir = idx % 2 === 0 ? 1 : -1;
  return {
    scale: 1 + 0.07 * (1 - p),
    tx: dir * 70 * (1 - p),
    blur: interpolate(lf, [0, 7], [7, 0], clamp),
    flash: interpolate(lf, [0, 5], [0.28, 0], clamp),
    sweep: lf / 13,
  };
};

const Hold = {from: X, dur: EXT};

const Base: React.FC = () => {
  const t = useTransition();
  const frame = useCurrentFrame();
  const hl = frame - Hold.from;
  const inHold = hl >= 0 && hl < Hold.dur;
  const holdZoom = inHold ? 1 + 0.04 * outCubic(hl / Hold.dur) : 1;
  const holdSweep = inHold ? (hl - 75) / 26 : -1; // satu sapuan cahaya di tengah tahan
  return (
    <AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
      <AbsoluteFill
        style={{
          scale: t.scale * holdZoom,
          translate: `${t.tx}px 0px`,
          filter: t.blur > 0.05 ? `blur(${t.blur}px)` : undefined,
        }}
      >
        <Sequence from={0} durationInFrames={X}>
          <OffthreadVideo src={staticFile('ads/base_clean_1080.mp4')} muted style={{width: 1080, height: 1920}} />
        </Sequence>
        <Sequence from={X} durationInFrames={EXT}>
          <Freeze frame={0}>
            <OffthreadVideo
              src={staticFile('ads/base_clean_1080.mp4')}
              startFrom={X - 1}
              muted
              style={{width: 1080, height: 1920}}
            />
          </Freeze>
        </Sequence>
        <Sequence from={X + EXT}>
          <OffthreadVideo src={staticFile('ads/base_clean_1080.mp4')} startFrom={X} muted style={{width: 1080, height: 1920}} />
        </Sequence>
      </AbsoluteFill>
      {holdSweep >= 0 && holdSweep <= 1 ? (
        <AbsoluteFill
          style={{
            mixBlendMode: 'screen',
            opacity: 0.35 * Math.sin(Math.PI * holdSweep),
            background: 'linear-gradient(105deg, transparent 38%, rgba(255,255,255,0.5) 50%, transparent 62%)',
            translate: `${interpolate(holdSweep, [0, 1], [-1100, 1100])}px 0px`,
          }}
        />
      ) : null}
      {t.sweep >= 0 && t.sweep <= 1 ? (
        <AbsoluteFill
          style={{
            mixBlendMode: 'screen',
            opacity: 0.5 * Math.sin(Math.PI * t.sweep),
            background:
              'linear-gradient(105deg, transparent 38%, rgba(255,255,255,0.55) 50%, transparent 62%)',
            translate: `${interpolate(t.sweep, [0, 1], [-1100, 1100])}px 0px`,
          }}
        />
      ) : null}
      {t.flash > 0.01 ? <AbsoluteFill style={{background: '#fff', opacity: t.flash}} /> : null}
    </AbsoluteFill>
  );
};

// ---------- Tag pop-up ----------
const Tag: React.FC<{
  text: string;
  start: number;
  exit: number;
  y: number;
  kind: 'gold' | 'red';
  size?: number;
  from?: 'left' | 'right';
  align?: 'center' | 'left';
}> = ({text, start, exit, y, kind, size = 62, from = 'left', align = 'center'}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (frame < start || frame > exit + 14) return null;
  const p = spring({frame: frame - start, fps, config: {damping: 10, stiffness: 150, mass: 0.7}});
  const out = interpolate(frame, [exit, exit + 12], [0, 1], clamp);
  const gold = kind === 'gold';
  return (
    <div style={{position: 'absolute', left: 0, width: 1080, top: y, display: 'flex', justifyContent: align === 'left' ? 'flex-start' : 'center', paddingLeft: align === 'left' ? 44 : 0}}>
      <div
        style={{
          padding: `${size * 0.08}px ${size * 0.55}px ${size * 0.18}px`,
          background: gold
            ? 'linear-gradient(180deg, #fff3a8, #ffd23a 50%, #f29a00)'
            : 'linear-gradient(180deg, #ff3b3b, #b80f1b)',
          border: `5px solid ${gold ? '#fff7d1' : '#fff3c4'}`,
          borderRadius: gold ? 999 : 22,
          boxShadow: gold
            ? '0 8px 0 #8a4b00, 0 16px 22px rgba(0,0,0,0.45)'
            : '0 8px 0 #5a0a0e, 0 16px 22px rgba(0,0,0,0.5)',
          fontFamily,
          fontSize: size,
          lineHeight: 1.1,
          whiteSpace: 'pre-line',
          textAlign: align === 'left' ? 'left' : 'center',
          color: gold ? '#6e0b10' : '#fff',
          textShadow: gold ? 'none' : '0 4px 0 #7a0a12',
          opacity: 1 - out,
          scale: (0.3 + 0.7 * p) * (1 - 0.2 * out),
          rotate: gold ? '2deg' : '-2deg',
          translate: `${(1 - p) * (from === 'left' ? -300 : 300)}px ${out * 24}px`,
        }}
      >
        {text}
      </div>
    </div>
  );
};

// ---------- Kad foto (lembu / batang pisang) bersama tag 0:07 ----------
const PhotoCard: React.FC<{
  src: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rot: number;
  start: number;
  exit: number;
  delay?: number;
}> = ({src, x, y, w, h, rot, start, exit, delay = 0}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (frame < start + delay || frame > exit + 14) return null;
  const p = spring({frame: frame - start - delay, fps, config: {damping: 11, stiffness: 170, mass: 0.7}});
  const out = interpolate(frame, [exit, exit + 12], [0, 1], clamp);
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: w,
        height: h,
        borderRadius: 26,
        border: '8px solid #fff',
        boxShadow: '0 8px 0 rgba(0,0,0,0.35), 0 18px 28px rgba(0,0,0,0.5)',
        overflow: 'hidden',
        opacity: 1 - out,
        transform: `translateY(${(1 - p) * 120 + out * 24}px) rotate(${rot}deg) scale(${(0.4 + 0.6 * p) * (1 - 0.2 * out)})`,
        background: '#000',
      }}
    >
      <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
    </div>
  );
};

// ---------- SOLD OUT: cop besar di tengah frame ----------
const SoldOut: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {start, exit} = T.soldOut;
  if (frame < start || frame > exit + 14) return null;
  const lf = frame - start;
  const p = spring({frame: lf, fps, config: {damping: 9, stiffness: 280, mass: 0.6}});
  const out = interpolate(frame, [exit, exit + 12], [0, 1], clamp);
  const shake = lf > 5 && lf < 20 ? Math.sin(lf * 2.6) * 7 * (1 - (lf - 5) / 15) : 0;
  const dim = interpolate(frame, [start, start + 6, exit, exit + 12], [0, 0.3, 0.3, 0], clamp);
  const flash = interpolate(lf, [0, 2, 9], [0, 0.55, 0], clamp);
  return (
    <AbsoluteFill style={{pointerEvents: 'none', justifyContent: 'center', alignItems: 'center'}}>
      <AbsoluteFill style={{background: '#000', opacity: dim}} />
      <AbsoluteFill style={{background: '#fff', opacity: flash}} />
      <div
        style={{
          padding: '10px 70px 28px',
          background: 'linear-gradient(180deg, #ff4a3d, #c4101c 60%, #8f0a14)',
          border: '12px solid #fff',
          borderRadius: 34,
          outline: '6px solid #c4101c',
          boxShadow: '0 14px 0 #5a0a0e, 0 28px 40px rgba(0,0,0,0.6)',
          fontFamily,
          fontSize: 172,
          lineHeight: 1.05,
          letterSpacing: 4,
          color: '#fff',
          textShadow: '0 8px 0 #7a0a12',
          whiteSpace: 'nowrap',
          opacity: Math.min(1, lf / 3) * (1 - out),
          transform: `translateX(${shake}px) rotate(-7deg) scale(${(2.6 - 1.6 * p) * (1 - 0.25 * out)})`,
        }}
      >
        SOLD OUT
      </div>
    </AbsoluteFill>
  );
};

// ---------- WOW: letusan cahaya + teks pop + percikan ----------
const SPARKS = Array.from({length: 14}, (_, i) => ({
  a: (i / 14) * Math.PI * 2 + (i % 2) * 0.2,
  d: 260 + ((i * 53) % 150),
  s: 14 + ((i * 7) % 16),
}));

const Wow: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {start, exit} = T.wow;
  if (frame < start || frame > exit + 14) return null;
  const lf = frame - start;
  const p = spring({frame: lf, fps, config: {damping: 7, stiffness: 190, mass: 0.6}});
  const out = interpolate(frame, [exit, exit + 12], [0, 1], clamp);
  const burst = interpolate(lf, [0, 8, 40], [0, 1, 0.55], clamp);
  const flash = interpolate(lf, [0, 6], [0.4, 0], clamp);
  const CY = 690;
  const size = 230;
  return (
    <>
      {flash > 0.01 ? <AbsoluteFill style={{background: '#fff', opacity: flash}} /> : null}
      {/* sinar berputar */}
      <div
        style={{
          position: 'absolute',
          left: 540 - 560,
          top: CY - 560,
          width: 1120,
          height: 1120,
          borderRadius: '50%',
          background:
            'repeating-conic-gradient(from 0deg, rgba(255,226,120,0.85) 0deg 7deg, rgba(255,226,120,0) 7deg 22deg)',
          WebkitMaskImage: 'radial-gradient(circle, #000 12%, transparent 66%)',
          maskImage: 'radial-gradient(circle, #000 12%, transparent 66%)',
          opacity: burst * (1 - out) * 0.9,
          scale: 0.4 + 0.75 * Math.min(lf / 14, 1),
          rotate: `${lf * 1.4}deg`,
        }}
      />
      {/* percikan */}
      {SPARKS.map((s, i) => {
        const q = interpolate(lf, [2, 30], [0, 1], clamp);
        const e = outCubic(q);
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: 540 + Math.cos(s.a) * s.d * e - s.s / 2,
              top: CY + Math.sin(s.a) * s.d * e * 0.8 - s.s / 2,
              width: s.s,
              height: s.s,
              background: '#fff6c0',
              clipPath: 'polygon(50% 0, 62% 38%, 100% 50%, 62% 62%, 50% 100%, 38% 62%, 0 50%, 38% 38%)',
              opacity: (1 - q) * (1 - out),
              scale: 1 + 0.6 * (1 - q),
            }}
          />
        );
      })}
      {/* teks WOW! */}
      <div style={{position: 'absolute', left: 0, width: 1080, top: CY - size * 0.55, display: 'flex', justifyContent: 'center'}}>
        <span
          style={{
            display: 'inline-block',
            fontFamily,
            fontSize: size,
            lineHeight: 1,
            color: '#ffe14a',
            WebkitTextStroke: `${Math.round(size * 0.06)}px #7a1208`,
            paintOrder: 'stroke fill',
            textShadow: `${extrusion('#b3220f', 9, 3)}, 0 ${size * 0.2}px ${size * 0.2}px rgba(0,0,0,0.55)`,
            opacity: 1 - out,
            scale: (0.05 + 0.95 * p) * (1 - 0.25 * out),
            translate: `0px ${(1 - p) * 90 + out * 30}px`,
            rotate: `${-7 * p}deg`,
          }}
        >
          WOW!
        </span>
      </div>
    </>
  );
};

const ShrinkWrap: React.FC<{children: React.ReactNode}> = ({children}) => {
  const sh = useShrink();
  return (
    <AbsoluteFill style={{background: sh.p > 0 ? sh.bg : '#000'}}>
      <AbsoluteFill
        style={{
          transform: `scale(${sh.scale})`,
          transformOrigin: '50% 0%',
          borderRadius: 44 * sh.p,
          overflow: 'hidden',
          boxShadow: sh.p > 0 ? '0 18px 40px rgba(0,0,0,0.5)' : undefined,
        }}
      >
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const AdPolish: React.FC = () => (
  <AbsoluteFill style={{background: '#000'}}>
    <ShrinkWrap>
      <Base />
    </ShrinkWrap>
    <Subtitles toFrame={toFrame} />
    <Tag text={"Daging Tempatan +\nBatang Pisang Segar"} kind="red" y={330} size={56} start={T.tagDaging.start} exit={T.tagDaging.exit} from="right" />
    <PhotoCard src="photos/lembu.jpg" x={176} y={522} w={340} h={226} rot={-3} start={T.tagDaging.start} exit={T.tagDaging.exit} delay={4} />
    <PhotoCard src="photos/batang-pisang.jpg" x={564} y={522} w={340} h={226} rot={3} start={T.tagDaging.start} exit={T.tagDaging.exit} delay={9} />
    <SoldOut />
    <Wow />
    <Tag text="Ready to Eat" kind="red" y={96} start={T.tagReady.start} exit={T.tagReady.exit} from="left" align="left" />
    <Tag text="Produk Laku Keras!" kind="red" y={885} size={92} start={T.tagLaku.start} exit={T.tagLaku.exit} from="left" />
    <Tag text={"Tuang dalam pinggan..\nsiap untuk dimakan"} kind="gold" y={236} size={48} start={T.tagTuang.start} exit={T.tagTuang.exit} from="right" align="left" />
  </AbsoluteFill>
);
