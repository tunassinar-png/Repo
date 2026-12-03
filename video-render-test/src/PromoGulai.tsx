import React from 'react';
import {
  AbsoluteFill,
  cancelRender,
  continueRender,
  delayRender,
  Easing,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

// Baloo 2 (ExtraBold) is bundled in public/fonts so rendering works without network access.
const fontFamily = 'Baloo2Local';
const fontHandle = delayRender('Loading Baloo 2 font');
new FontFace(fontFamily, `url(${staticFile('fonts/Baloo2-800.ttf')})`, {weight: '800'})
  .load()
  .then((face) => {
    document.fonts.add(face);
    continueRender(fontHandle);
  })
  .catch((err) => cancelRender(err));

// ---- Layout constants (1080 x 1920) ----
const PACK_W = 290;
const PACK_H = Math.round((PACK_W * 1297) / 897);
const STAGE_TOP = 800;
const CX = {A: 190, B: 540, C: 890};

// ---- Timeline (frames @ 30fps, total 120 = 4s) ----
const T = {
  packA: 4, // beli 1 pek -> RM10
  moveA: 38,
  packB: 48, // beli 2 pek
  packC: 84, // percuma 1 pek
  footer: 56,
};

const GOLD = 'linear-gradient(180deg, #fff3a8 0%, #ffd23a 45%, #f29a00 100%)';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const smooth = Easing.bezier(0.16, 1, 0.3, 1);

const starburst = (spikes: number, inner: number) => {
  const pts: string[] = [];
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? 50 : inner;
    const a = (Math.PI * i) / spikes - Math.PI / 2;
    pts.push(`${50 + r * Math.cos(a)}% ${50 + r * Math.sin(a)}%`);
  }
  return `polygon(${pts.join(',')})`;
};

const Pack: React.FC<{
  cx: number;
  y: number;
  rotate: number;
  scale?: number;
  opacity: number;
  glow?: number;
}> = ({cx, y, rotate, scale = 1, opacity, glow = 0}) => (
  <div
    style={{
      position: 'absolute',
      left: cx - PACK_W / 2,
      top: STAGE_TOP + y,
      width: PACK_W,
      height: PACK_H,
      opacity,
      rotate: `${rotate}deg`,
      scale,
      filter: `drop-shadow(0 28px 26px rgba(0,0,0,0.55)) drop-shadow(0 0 ${glow}px rgba(255,214,70,${glow ? 0.95 : 0}))`,
    }}
  >
    <Img src={staticFile('pack.png')} style={{width: '100%', height: '100%'}} />
  </div>
);

const PriceTag: React.FC<{cx: number; p: number; struck?: number; dy?: number}> = ({
  cx,
  p,
  struck = 0,
  dy = 0,
}) => (
  <div
    style={{
      position: 'absolute',
      left: cx - 120,
      top: STAGE_TOP + PACK_H + 34 + dy,
      width: 240,
      height: 92,
      borderRadius: 46,
      background: GOLD,
      border: '5px solid #fff7d1',
      boxShadow: '0 10px 0 #8a4b00, 0 18px 24px rgba(0,0,0,0.4)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      opacity: interpolate(p, [0, 0.3], [0, 1], clamp),
      scale: interpolate(p, [0, 1], [0.4, 1]),
      filter: struck ? `grayscale(${struck * 0.85}) brightness(${1 - struck * 0.15})` : undefined,
    }}
  >
    <span style={{fontFamily, fontSize: 64, color: '#6e0b10', lineHeight: 1, position: 'relative'}}>
      RM10
      {struck > 0 && (
        <span
          style={{
            position: 'absolute',
            left: -10,
            top: '50%',
            height: 9,
            width: `calc(${struck * 100}% + 20px)`,
            background: '#d90f1f',
            borderRadius: 5,
            rotate: '-8deg',
            boxShadow: '0 2px 6px rgba(0,0,0,0.5)',
          }}
        />
      )}
    </span>
  </div>
);

const Plus: React.FC<{cx: number; p: number}> = ({cx, p}) =>
  p <= 0.02 ? null : (
  <div
    style={{
      position: 'absolute',
      left: cx - 30,
      top: STAGE_TOP + PACK_H / 2 - 30,
      width: 60,
      height: 60,
      borderRadius: 30,
      background: '#fff',
      color: '#b3121b',
      fontFamily,
      fontSize: 56,
      lineHeight: '56px',
      textAlign: 'center',
      boxShadow: '0 6px 14px rgba(0,0,0,0.45)',
      scale: interpolate(p, [0, 1], [0.05, 1]),
      rotate: `${interpolate(p, [0, 1], [-180, 0])}deg`,
      zIndex: 5,
    }}
  >
    +
  </div>
  );

export const PromoGulai: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const sp = (start: number, damping = 11) =>
    spring({
      frame: Math.max(0, frame - start),
      fps,
      config: {damping, stiffness: 150, mass: 0.7},
    });

  const pA = sp(T.packA);
  const pB = sp(T.packB);
  const pC = sp(T.packC, 9);
  const tagA = sp(T.packA + 8, 12);
  const tagB = sp(T.packB + 8, 12);
  const tagC = sp(T.packC + 8, 12);
  const plus1 = sp(T.packB + 10, 10);
  const plus2 = sp(T.packC + 4, 10);
  const burst = sp(T.packC + 3, 8);

  const aX = interpolate(frame, [T.moveA, T.moveA + 16], [540, CX.A], {...clamp, easing: smooth});
  const bob = (phase: number) => Math.sin((frame + phase) / 9) * 6;

  // headline layers (crossfading text blocks)
  const layer = (s: number, e: number) => ({
    opacity: interpolate(frame, [s, s + 7, e - 7, e], [0, 1, 1, 0], clamp),
    translate: `0px ${interpolate(frame, [s, s + 12], [60, 0], {...clamp, easing: smooth})}px`,
  });

  const shadowWhite = '0 7px 0 #4a070b, 0 16px 26px rgba(0,0,0,0.5)';
  const goldText: React.CSSProperties = {
    background: GOLD,
    WebkitBackgroundClip: 'text',
    backgroundClip: 'text',
    color: 'transparent',
    filter: 'drop-shadow(0 8px 0 #4a070b) drop-shadow(0 14px 18px rgba(0,0,0,0.45))',
  };

  const rayRotate = frame * 0.5;
  const footerP = sp(T.footer, 14);
  const strike = interpolate(frame, [T.packC + 14, T.packC + 24], [0, 1], {...clamp, easing: smooth});

  return (
    <AbsoluteFill style={{fontFamily, background: '#06361a', overflow: 'hidden'}}>
      {/* Background */}
      <AbsoluteFill
        style={{background: 'radial-gradient(ellipse at 50% 38%, #25a84f 0%, #12713a 45%, #06361a 100%)'}}
      />
      <div
        style={{
          position: 'absolute',
          left: 540 - 1500,
          top: 1000 - 1500,
          width: 3000,
          height: 3000,
          rotate: `${rayRotate}deg`,
          background:
            'repeating-conic-gradient(from 0deg, rgba(255,210,90,0.13) 0deg 9deg, rgba(255,210,90,0) 9deg 18deg)',
          WebkitMaskImage: 'radial-gradient(circle, #000 12%, transparent 48%)',
          maskImage: 'radial-gradient(circle, #000 12%, transparent 48%)',
        }}
      />
      <AbsoluteFill
        style={{background: 'radial-gradient(ellipse at 50% 50%, transparent 55%, rgba(0,0,0,0.45) 100%)'}}
      />

      {/* Brand */}
      <div
        style={{
          position: 'absolute',
          top: 70,
          left: 190,
          width: 700,
          height: 120,
          borderRadius: 60,
          background: 'linear-gradient(180deg, #8d1219, #5c090e)',
          border: '5px solid #f3c64a',
          boxShadow: '0 10px 24px rgba(0,0,0,0.45)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: interpolate(frame, [0, 10], [0, 1], clamp),
          translate: `0px ${interpolate(frame, [0, 14], [-40, 0], {...clamp, easing: smooth})}px`,
        }}
      >
        <span style={{fontSize: 62, lineHeight: 1, color: '#fff3c4', fontStyle: 'italic'}}>Warisan Tok Ibu</span>
        <span style={{fontSize: 30, lineHeight: 1.1, color: '#f3c64a', letterSpacing: 2}}>
          GULAI DAGING RIAS PISANG
        </span>
      </div>

      {/* Headline: phase 1 — beli 1 pek RM10 */}
      <div
        style={{
          position: 'absolute',
          top: 235,
          width: '100%',
          textAlign: 'center',
          ...layer(2, T.packB + 4),
        }}
      >
        <div style={{fontSize: 120, lineHeight: 1, color: '#fff', textShadow: shadowWhite}}>JOM BELI 1 PEK</div>
        <div style={{display: 'flex', justifyContent: 'center', alignItems: 'flex-end', gap: 8, marginTop: 6}}>
          <span style={{fontSize: 170, lineHeight: 1.15, ...goldText}}>RM</span>
          <span style={{fontSize: 330, lineHeight: 0.95, ...goldText}}>10</span>
          <span style={{fontSize: 80, lineHeight: 1.9, color: '#fff', textShadow: shadowWhite, marginLeft: 10}}>
            sahaja!
          </span>
        </div>
      </div>

      {/* Headline: phase 2 — beli 2 pek */}
      <div
        style={{
          position: 'absolute',
          top: 270,
          width: '100%',
          textAlign: 'center',
          ...layer(T.packB - 2, T.packC + 2),
        }}
      >
        <div style={{fontSize: 210, lineHeight: 1, ...goldText}}>BELI 2</div>
        <div style={{fontSize: 130, lineHeight: 1.05, color: '#fff', textShadow: shadowWhite}}>PEK</div>
        <div style={{fontSize: 56, color: '#ffe9a0', marginTop: 6}}>Sepek RM10 sahaja!</div>
      </div>

      {/* Headline: phase 3 — percuma 1 pek */}
      <div
        style={{
          position: 'absolute',
          top: 255,
          width: '100%',
          textAlign: 'center',
          ...layer(T.packC, 9999),
        }}
      >
        <div style={{fontSize: 120, lineHeight: 1, color: '#fff', textShadow: shadowWhite}}>BELI 2, DAPAT</div>
        <div
          style={{
            display: 'inline-block',
            marginTop: 14,
            padding: '6px 40px 18px',
            background: 'linear-gradient(180deg, #ff3b3b, #c4101c)',
            border: '6px solid #fff3c4',
            borderRadius: 24,
            boxShadow: '0 12px 0 #5a0a0e, 0 22px 30px rgba(0,0,0,0.5)',
            rotate: '-2deg',
            scale: interpolate(frame, [T.packC, T.packC + 14], [0.7, 1], {...clamp, easing: Easing.out(Easing.back(2))}),
          }}
        >
          <span style={{fontSize: 104, lineHeight: 1.1, color: '#fff', textShadow: '0 6px 0 #7a0a12'}}>
            1 PEK PERCUMA!
          </span>
        </div>
      </div>

      {/* Floor shadow glow under packs */}
      <div
        style={{
          position: 'absolute',
          left: 40,
          top: STAGE_TOP + PACK_H - 20,
          width: 1000,
          height: 70,
          borderRadius: '50%',
          background: 'radial-gradient(ellipse, rgba(0,0,0,0.45), transparent 70%)',
          opacity: interpolate(frame, [T.packA, T.packA + 10], [0, 1], clamp),
        }}
      />

      {/* Packs */}
      <Pack
        cx={aX}
        y={
          interpolate(pA, [0, 1], [-900, 0]) +
          interpolate(frame, [T.moveA, T.moveA + 16], [-30, 0], {...clamp, easing: smooth}) +
          (frame > T.packA + 18 ? bob(0) : 0)
        }
        rotate={interpolate(pA, [0, 1], [-28, -4])}
        scale={interpolate(frame, [T.moveA, T.moveA + 16], [1.3, 1], {...clamp, easing: smooth})}
        opacity={frame >= T.packA ? 1 : 0}
      />
      <Pack
        cx={CX.B + interpolate(pB, [0, 1], [800, 0])}
        y={frame > T.packB + 18 ? bob(20) : 0}
        rotate={interpolate(pB, [0, 1], [24, 2])}
        opacity={frame >= T.packB ? 1 : 0}
      />
      <Pack
        cx={CX.C}
        y={interpolate(pC, [0, 1], [-1000, 0]) + (frame > T.packC + 18 ? bob(40) : 0)}
        rotate={interpolate(pC, [0, 1], [30, 4])}
        scale={interpolate(pC, [0, 1], [0.55, 1])}
        opacity={frame >= T.packC ? 1 : 0}
        glow={interpolate(frame, [T.packC + 6, T.packC + 16, T.packC + 40], [0, 34, 20], clamp)}
      />

      {/* Free badge on pack C */}
      {frame >= T.packC + 3 && (
        <div
          style={{
            position: 'absolute',
            left: CX.C - 62,
            top: STAGE_TOP - 78,
            width: 190,
            height: 190,
            clipPath: starburst(14, 40),
            background: 'linear-gradient(180deg, #ff4a3d, #c4101c)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            scale: interpolate(burst, [0, 1], [0.05, 1]),
            rotate: `${interpolate(burst, [0, 1], [-90, 12])}deg`,
            zIndex: 6,
          }}
        >
          <span style={{fontSize: 33, lineHeight: 1, color: '#fff', textAlign: 'center', paddingTop: 4}}>
            YEAY!
            <br />
            <span style={{fontSize: 38, color: '#ffe36b'}}>PERCUMA</span>
          </span>
        </div>
      )}

      {/* Plus signs */}
      <Plus cx={(CX.A + CX.B) / 2} p={plus1} />
      <Plus cx={(CX.B + CX.C) / 2} p={plus2} />

      {/* Sparkle burst when the free pack lands */}
      {Array.from({length: 16}).map((_, i) => {
        const a = (i / 16) * Math.PI * 2;
        const t = interpolate(frame, [T.packC + 5, T.packC + 26], [0, 1], {...clamp, easing: smooth});
        const dist = 120 + (i % 2) * 70;
        const x = CX.C + Math.cos(a) * dist * t * 1.6;
        const y = STAGE_TOP + PACK_H / 2 + Math.sin(a) * dist * t * 1.6;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x - 9,
              top: y - 9,
              width: i % 2 ? 18 : 12,
              height: i % 2 ? 18 : 30,
              borderRadius: i % 2 ? 9 : 4,
              background: i % 3 === 0 ? '#fff' : '#ffd23a',
              rotate: `${(a * 180) / Math.PI + 90}deg`,
              opacity: t > 0 && t < 1 ? 1 - t : 0,
              zIndex: 7,
            }}
          />
        );
      })}

      {/* Price tags */}
      <PriceTag
        cx={aX}
        p={tagA}
        dy={interpolate(frame, [T.moveA, T.moveA + 16], [50, 0], {...clamp, easing: smooth})}
      />
      <PriceTag cx={CX.B} p={tagB} />
      <PriceTag cx={CX.C} p={tagC} struck={strike} />

      {/* Footer: tarikh, lokasi, WhatsApp */}
      <div
        style={{
          position: 'absolute',
          left: 60,
          top: 1480,
          width: 960,
          height: 96,
          borderRadius: 48,
          background: 'linear-gradient(180deg, #8d1219, #5c090e)',
          border: '5px solid #f3c64a',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 40,
          color: '#fff3c4',
          opacity: interpolate(footerP, [0, 0.4], [0, 1], clamp),
          translate: `0px ${interpolate(footerP, [0, 1], [90, 0])}px`,
          whiteSpace: 'nowrap',
        }}
      >
        10 – 30 Disember 2026 &nbsp;•&nbsp; Palm Mall Seremban
      </div>

      <div
        style={{
          position: 'absolute',
          left: 60,
          top: 1620,
          width: 960,
          height: 220,
          borderRadius: 110,
          background: 'linear-gradient(180deg, #2fd05c, #0e7a32)',
          border: '6px solid #fff7d1',
          boxShadow: '0 14px 30px rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 28,
          opacity: interpolate(footerP, [0, 0.4], [0, 1], clamp),
          translate: `0px ${interpolate(footerP, [0, 1], [140, 0])}px`,
        }}
      >
        <svg width="120" height="120" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="12" fill="#fff" />
          <path
            fill="#1faa4d"
            d="M12 4.2a7.7 7.7 0 0 0-6.6 11.7L4.3 19.8l4-1.05A7.7 7.7 0 1 0 12 4.2zm4.2 10.7c-.2.55-1.1 1-1.5 1.05-.4.05-.9.1-2.9-.7-2.4-1-3.9-3.4-4-3.6-.1-.15-.95-1.25-.95-2.4 0-1.15.6-1.7.8-1.95.2-.2.45-.3.6-.3h.45c.15 0 .35-.05.55.4.2.5.7 1.7.75 1.8.05.1.1.25 0 .4-.1.15-.15.25-.3.4l-.4.5c-.1.1-.25.25-.1.5.15.25.65 1.1 1.4 1.75.95.85 1.75 1.1 2 1.25.25.1.4.1.55-.05.15-.2.65-.75.8-1 .2-.25.35-.2.6-.1l1.7.8c.25.1.4.2.5.3.05.15.05.65-.15 1.2z"
          />
        </svg>
        <div style={{textAlign: 'left'}}>
          <div style={{fontSize: 38, lineHeight: 1, color: '#fff'}}>Jom tempah di WhatsApp:</div>
          <div style={{fontSize: 108, lineHeight: 1, color: '#fff7c2', textShadow: '0 5px 0 #0a4d20'}}>
            0174715578
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
