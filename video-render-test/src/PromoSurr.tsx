import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  interpolateColors,
  random,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {Audio} from '@remotion/media';
import {fontFamily} from './font';
import {TraditionalBackground} from './TraditionalBackground';

// ---- Layout (1080 x 1920) ----
const PACK_W = 500;
const PACK_H = Math.round((PACK_W * 1297) / 897);
const PACK_C = {x: 370, y: 660};
const DISH = 470;
const DISH_C = {x: 705, y: 1010};
const TEXT_C = {x: 540, y: 1500};

// ---- Timeline: 180 frames @ 30fps = 6s (speech ends ~3.6s, then ~2.4s hold on text + phone number) ----
// Voice-over (ms-MY-YasminNeural). Frame numbers come from the measured speech of each clip:
//   vo1 "Warisan Tok Ibu." plays from frame 9  -> Warisan f16, Tok f35, Ibu f41, ends ~f55
//   vo2 "Menggamit kenangan lalu." plays from frame 57 -> Menggamit f64, kenangan f80, lalu f93, ends ~f108
const VO = {
  vo1From: 9,
  vo2From: 57,
  brandWords: [16, 35, 41], // Warisan, Tok, Ibu
};
const T = {
  pack: 0,
  dish: 16,
  w1: 63, // "MENGGAMIT" letters pop across the spoken word (f64-f77)
  w2: 79, // "KENANGAN" (f80-f92)
  impact: 93, // "LALU" lands big on the spoken "lalu" + shockwave + camera shake
  cta: 112, // big WhatsApp strip springs in; scene shifts up to make room, then holds to the end
};

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const smooth = Easing.bezier(0.16, 1, 0.3, 1);

// A letter stack: many copies at different translateZ values -> real 3D extrusion that
// keeps its depth while the letter flips and the camera orbits.
const Extruded: React.FC<{
  text: string;
  size: number;
  face: string;
  sideNear: string;
  sideFar: string;
  stroke: string;
  depth?: number;
  hidden?: boolean;
}> = ({text, size, face, sideNear, sideFar, stroke, depth = 16, hidden}) => {
  const base: React.CSSProperties = {
    fontFamily,
    fontSize: size,
    lineHeight: 1,
    whiteSpace: 'pre',
    WebkitTextStroke: `${Math.round(size * 0.045)}px ${stroke}`,
    paintOrder: 'stroke fill',
  };
  return (
    <span style={{position: 'relative', display: 'inline-block', transformStyle: 'preserve-3d'}}>
      <span style={{...base, visibility: 'hidden'}}>{text}</span>
      {!hidden &&
        Array.from({length: depth}).map((_, k) => {
          const i = depth - k; // back -> front
          return (
            <span
              key={i}
              style={{
                ...base,
                position: 'absolute',
                left: 0,
                top: 0,
                color: interpolateColors(i / depth, [0, 1], [sideNear, sideFar]),
                transform: `translateZ(${-i * 3}px)`,
              }}
            >
              {text}
            </span>
          );
        })}
      {!hidden && (
        <span
          style={{
            ...base,
            position: 'absolute',
            left: 0,
            top: 0,
            color: face,
            transform: 'translateZ(0px)',
            textShadow: '0 0 0 transparent',
          }}
        >
          {text}
        </span>
      )}
    </span>
  );
};

const Letter: React.FC<{
  ch: string;
  idx: number;
  start: number;
  size: number;
  face: string;
  sideNear: string;
  sideFar: string;
  stroke: string;
  stretch?: boolean;
}> = ({ch, idx, start, size, face, sideNear, sideFar, stroke, stretch}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const started = frame >= start;
  const p = spring({
    frame: Math.max(0, frame - start),
    fps,
    config: {damping: 7, stiffness: 170, mass: 0.6},
  });
  const t = Math.max(0, frame - start);
  // "surrr" -> the R's stretch like a long, happy sound
  const sy = stretch ? 1 + 0.16 * Math.sin(t / 2.2) * Math.exp(-t / 18) : 1;
  const bob = frame > T.cta - 6 ? Math.sin((frame + idx * 5) / 6) * 6 : 0;
  return (
    <span
      style={{
        display: 'inline-block',
        transformStyle: 'preserve-3d',
        transformOrigin: '50% 80%',
        // Always mounted (only hidden) so Chrome keeps stable 3D layer bounds across frames.
        visibility: started ? 'visible' : 'hidden',
        transform: `translateY(${(1 - p) * 140 + bob}px) rotateX(${(1 - p) * -105}deg) scale(${0.1 + 0.9 * p}, ${(0.1 + 0.9 * p) * sy})`,
      }}
    >
      <Extruded text={ch} size={size} face={face} sideNear={sideNear} sideFar={sideFar} stroke={stroke} />
    </span>
  );
};

const Word: React.FC<{
  text: string;
  start: number;
  gap: number;
  size: number;
  face: string;
  sideNear: string;
  sideFar: string;
  stroke: string;
  stretchChars?: string;
}> = ({text, start, gap, stretchChars = '', ...rest}) => (
  <div style={{display: 'flex', justifyContent: 'center', transformStyle: 'preserve-3d'}}>
    {text.split('').map((ch, i) => (
      <Letter key={i} ch={ch} idx={i} start={start + i * gap} stretch={stretchChars.includes(ch)} {...rest} />
    ))}
  </div>
);

const Star: React.FC<{x: number; y: number; size: number; rot: number; opacity: number; color?: string}> = ({
  x,
  y,
  size,
  rot,
  opacity,
  color = '#fff3a8',
}) => (
  <div
    style={{
      position: 'absolute',
      left: x - size / 2,
      top: y - size / 2,
      width: size,
      height: size,
      background: color,
      clipPath: 'polygon(50% 0%, 61% 39%, 100% 50%, 61% 61%, 50% 100%, 39% 61%, 0% 50%, 39% 39%)',
      rotate: `${rot}deg`,
      opacity,
    }}
  />
);

export const PromoSurr: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sp = (start: number, damping = 10, stiffness = 100, mass = 0.9) =>
    spring({frame: Math.max(0, frame - start), fps, config: {damping, stiffness, mass}});

  const pPack = sp(T.pack, 9, 80, 1);
  const pDish = sp(T.dish, 9, 90, 1);
  const pBrand = sp(0, 14);
  const pCta = sp(T.cta, 11, 120, 0.8);

  // ---- camera: slow orbit + push-out + shake when LALU lands ----
  const orbitY = Math.sin(frame / 22) * 7;
  const orbitX = 5 + Math.sin(frame / 31) * 2;
  const zoom = interpolate(frame, [0, 22, 180], [1.12, 1.0, 1.04], {...clamp, easing: smooth});
  // after the last word, lift the whole 3D scene a little so the phone number gets its own clear space
  const shiftUp = interpolate(frame, [T.cta - 2, T.cta + 16], [0, -45], {...clamp, easing: smooth});
  const shakeT = frame - T.impact;
  const shake = shakeT >= 0 && shakeT < 12 ? Math.sin(shakeT * 3.1) * 16 * (1 - shakeT / 12) : 0;
  const shakeY = shakeT >= 0 && shakeT < 12 ? Math.cos(shakeT * 2.7) * 10 * (1 - shakeT / 12) : 0;

  // ---- hero pack ----
  const packRotY = interpolate(pPack, [0, 1], [-150, -16]) + (frame > 22 ? Math.sin((frame - 22) / 12) * 8 : 0);
  const packPulse = 1 + (frame >= T.impact ? 0.06 * Math.exp(-(frame - T.impact) / 6) * Math.cos((frame - T.impact) / 1.8) : 0);
  const packY = (frame > 20 ? Math.sin(frame / 9) * 12 : 0) + interpolate(pPack, [0, 1], [-260, 0]);
  const packScale = (0.3 + 0.7 * Math.min(pPack, 1.15)) * packPulse;
  const PACK_LAYERS = 9;

  // ---- dish ----
  const dishRotX = interpolate(pDish, [0, 1], [90, 56]);
  const dishY = interpolate(pDish, [0, 1], [700, 0]) + (frame > 30 ? Math.sin((frame + 8) / 10) * 10 : 0);
  const dishScale = 0.35 + 0.65 * Math.min(pDish, 1.15);
  const DISH_LAYERS = 8;

  // ---- text pop effects ----
  const shock = interpolate(frame, [T.impact, T.impact + 16], [0, 1], {...clamp, easing: smooth});
  const flash = interpolate(frame, [T.impact, T.impact + 3, T.impact + 14], [0, 0.55, 0], clamp);

  return (
    <AbsoluteFill style={{fontFamily, background: '#230b05', overflow: 'hidden'}}>
      {/* voice-over: female Malay (ms-MY-YasminNeural), two clips timed to the on-screen text */}
      <Audio src={staticFile('vo/vo1.mp3')} from={VO.vo1From} volume={1} />
      <Audio src={staticFile('vo/vo2.mp3')} from={VO.vo2From} volume={1} />

      {/* background: classic Malay look (songket, pucuk rebung, flower medallion) */}
      <TraditionalBackground />

      {/* floating sparkles */}
      {Array.from({length: 14}).map((_, i) => {
        const x = random(`sx${i}`) * 1080;
        const y0 = 300 + random(`sy${i}`) * 1500;
        const y = y0 - ((frame * (0.8 + random(`sv${i}`) * 1.2)) % 400);
        return (
          <Star
            key={i}
            x={x}
            y={y}
            size={14 + random(`ss${i}`) * 22}
            rot={frame * 2 + i * 20}
            opacity={0.35 + 0.35 * Math.sin(frame / 5 + i)}
          />
        );
      })}

      {/* brand */}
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
          opacity: interpolate(pBrand, [0, 0.4], [0, 1], clamp),
          translate: `0px ${interpolate(pBrand, [0, 1], [-60, 0])}px`,
        }}
      >
        <span style={{fontSize: 62, lineHeight: 1, fontStyle: 'italic', whiteSpace: 'pre'}}>
          {['Warisan', 'Tok', 'Ibu'].map((w, i) => {
            // each word lights up and bounces exactly when it is spoken
            const t = frame - VO.brandWords[i];
            const hit = t >= 0 ? spring({frame: t, fps, config: {damping: 6, stiffness: 220, mass: 0.5}}) : 0;
            const glow = t >= 0 ? Math.exp(-t / 9) : 0;
            return (
              <span
                key={w}
                style={{
                  display: 'inline-block',
                  marginRight: i < 2 ? 16 : 0,
                  color: interpolateColors(glow, [0, 1], ['#fff3c4', '#ffe14d']),
                  scale: 1 + 0.22 * Math.sin(Math.min(hit, 1) * Math.PI) * glow + 0.04 * glow,
                  textShadow: `0 0 ${24 * glow}px rgba(255,214,70,${glow})`,
                }}
              >
                {w}
              </span>
            );
          })}
        </span>
        <span style={{fontSize: 30, lineHeight: 1.1, color: '#f3c64a', letterSpacing: 2}}>GULAI DAGING RIAS PISANG</span>
      </div>

      {/* ================= 3D SCENE ================= */}
      <div style={{position: 'absolute', inset: 0, perspective: 1700, perspectiveOrigin: '50% 46%'}}>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transformStyle: 'preserve-3d',
            transformOrigin: '50% 55%',
            transform: `translate(${shake}px, ${shakeY + shiftUp}px) rotateX(${orbitX}deg) rotateY(${orbitY}deg) scale(${zoom})`,
          }}
        >
          {/* glow behind the product */}
          <div
            style={{
              position: 'absolute',
              left: 540 - 520,
              top: 880 - 520,
              width: 1040,
              height: 1040,
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(255,226,120,0.45), rgba(255,226,120,0) 62%)',
              transform: 'translateZ(-200px)',
              opacity: interpolate(pPack, [0, 0.5], [0, 1], clamp),
            }}
          />

          {/* ---- Pack: stacked slabs for real thickness ---- */}
          <div
            style={{
              position: 'absolute',
              left: PACK_C.x - PACK_W / 2,
              top: PACK_C.y - PACK_H / 2,
              width: PACK_W,
              height: PACK_H,
              transformStyle: 'preserve-3d',
              transform: `translateX(${interpolate(pPack, [0, 1], [-520, 0])}px) translateY(${packY}px) rotateY(${packRotY}deg) rotateZ(${interpolate(pPack, [0, 1], [-14, -3])}deg) scale(${packScale})`,
              filter: 'drop-shadow(0 40px 30px rgba(0,0,0,0.45))',
            }}
          >
            {Array.from({length: PACK_LAYERS}).map((_, k) => {
              const i = PACK_LAYERS - k;
              return (
                <Img
                  key={i}
                  src={staticFile('pack.png')}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    transform: `translateZ(${-i * 3}px)`,
                    filter: 'brightness(0.42) saturate(0.7)',
                  }}
                />
              );
            })}
            <Img
              src={staticFile('pack.png')}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                transform: 'translateZ(0px)',
                backfaceVisibility: 'hidden',
              }}
            />
          </div>

          {/* ---- Dish / bowl: ring + stacked bowl body, tilted toward the camera ---- */}
          <div
            style={{
              position: 'absolute',
              left: DISH_C.x - DISH / 2,
              top: DISH_C.y - DISH / 2,
              width: DISH,
              height: DISH,
              transformStyle: 'preserve-3d',
              transform: `translateZ(110px) translateY(${dishY}px) rotateX(${dishRotX}deg) scale(${dishScale})`,
              filter: 'drop-shadow(0 34px 28px rgba(0,0,0,0.5))',
            }}
          >
            {Array.from({length: DISH_LAYERS}).map((_, k) => {
              const i = DISH_LAYERS - k;
              return (
                <div
                  key={i}
                  style={{
                    position: 'absolute',
                    inset: i * 3,
                    borderRadius: '50%',
                    background: interpolateColors(i / DISH_LAYERS, [0, 1], ['#e9e4dc', '#8f8a82']),
                    transform: `translateZ(${-i * 7}px)`,
                  }}
                />
              );
            })}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                borderRadius: '50%',
                background: 'radial-gradient(circle at 35% 30%, #ffffff 0%, #f1ede6 55%, #d8d2c8 100%)',
                transform: 'translateZ(0px)',
                boxShadow: 'inset 0 0 26px rgba(0,0,0,0.18)',
              }}
            />
            <div
              style={{
                position: 'absolute',
                inset: 30,
                borderRadius: '50%',
                overflow: 'hidden',
                transform: 'translateZ(2px)',
                boxShadow: 'inset 0 0 40px rgba(0,0,0,0.55)',
                background: '#8a3a10',
              }}
            >
              <Img
                src={staticFile('dish.png')}
                style={{width: '100%', height: '100%', rotate: `${frame * 0.9}deg`, scale: 1.18}}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: '50%',
                  background: 'radial-gradient(circle at 32% 26%, rgba(255,255,255,0.35), rgba(255,255,255,0) 40%)',
                }}
              />
            </div>
          </div>

          {/* ---- steam rising from the gulai ---- */}
          {Array.from({length: 6}).map((_, i) => {
            const s = T.dish + 18 + i * 4;
            const t = Math.max(0, frame - s);
            const life = (t % 40) / 40;
            const on = frame >= s;
            return (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  left: DISH_C.x - 150 + i * 56 + Math.sin(t / 7 + i) * 26,
                  top: DISH_C.y - 40 - life * 360,
                  width: 90 + life * 90,
                  height: 90 + life * 90,
                  borderRadius: '50%',
                  background: 'radial-gradient(circle, rgba(255,255,255,0.8), rgba(255,255,255,0) 70%)',
                  filter: 'blur(14px)',
                  opacity: on ? 0.55 * Math.sin(life * Math.PI) : 0,
                  transform: 'translateZ(200px)',
                }}
              />
            );
          })}

          {/* ---- shockwave + burst behind the text ---- */}
          {frame >= T.impact && (
            <div
              style={{
                position: 'absolute',
                left: TEXT_C.x - 500,
                top: TEXT_C.y - 500,
                width: 1000,
                height: 1000,
                borderRadius: '50%',
                border: `${Math.max(2, 26 * (1 - shock))}px solid rgba(255,230,110,${1 - shock})`,
                transform: `translateZ(150px) scale(${0.15 + shock * 1.1})`,
              }}
            />
          )}
          {Array.from({length: 18}).map((_, i) => {
            const a = (i / 18) * Math.PI * 2;
            const dist = 160 + (i % 3) * 90;
            const t = interpolate(frame, [T.impact + 2, T.impact + 28], [0, 1], {...clamp, easing: smooth});
            return (
              <Star
                key={i}
                x={TEXT_C.x + Math.cos(a) * dist * (0.4 + t * 1.8)}
                y={TEXT_C.y + Math.sin(a) * dist * 0.7 * (0.4 + t * 1.8)}
                size={20 + (i % 3) * 14}
                rot={i * 30 + frame * 5}
                opacity={frame > T.impact + 1 ? 1 - t : 0}
                color={i % 2 ? '#ffffff' : '#ffd23a'}
              />
            );
          })}

          {/* ---- 3D pop-up text ---- */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: TEXT_C.y - 330,
              width: 1080,
              transformStyle: 'preserve-3d',
              transform: 'translateZ(170px)',
            }}
          >
            <Word
              text="MENGGAMIT"
              start={T.w1}
              gap={1.9}
              size={125}
              face="#ffffff"
              sideNear="#ff5a4a"
              sideFar="#7a0a12"
              stroke="#5a0a10"
            />
            <div style={{marginTop: 4, transformStyle: 'preserve-3d'}}>
              <Word
                text="KENANGAN"
                start={T.w2}
                gap={1.7}
                size={125}
                face="#ffffff"
                sideNear="#ff5a4a"
                sideFar="#7a0a12"
                stroke="#5a0a10"
              />
            </div>
            <div style={{marginTop: 4, transformStyle: 'preserve-3d'}}>
              <Word
                text="LALU"
                start={T.impact}
                gap={4}
                size={185}
                face="#fff176"
                sideNear="#ffb300"
                sideFar="#8a3d00"
                stroke="#5a2400"
              />
            </div>
          </div>
        </div>
      </div>

      {/* flash on impact */}
      <AbsoluteFill style={{background: '#fff6c2', opacity: flash, mixBlendMode: 'screen'}} />

      {/* closing CTA: big, clear phone number held until the end */}
      {frame >= T.cta && (
        <div
          style={{
            position: 'absolute',
            left: 50,
            top: 1665,
            width: 980,
            height: 220,
            borderRadius: 110,
            overflow: 'hidden',
            background: 'linear-gradient(180deg, #34d964, #0e7a32)',
            border: '7px solid #fff7d1',
            boxShadow: `0 16px 34px rgba(0,0,0,0.5), 0 0 ${28 + 18 * Math.sin((frame - T.cta) / 6)}px rgba(255,236,140,0.55)`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 30,
            opacity: interpolate(pCta, [0, 0.3], [0, 1], clamp),
            translate: `0px ${interpolate(pCta, [0, 1], [180, 0])}px`,
            scale:
              interpolate(pCta, [0, 1], [0.75, 1]) *
              (frame > T.cta + 24 ? 1 + 0.015 * Math.sin((frame - T.cta) / 5) : 1),
          }}
        >
          {/* moving shine across the strip */}
          <div
            style={{
              position: 'absolute',
              top: -20,
              bottom: -20,
              width: 130,
              left: interpolate((frame - T.cta - 18) % 54, [0, 54], [-260, 1200], clamp),
              background: 'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.5), rgba(255,255,255,0))',
              rotate: '18deg',
            }}
          />
          <svg width="128" height="128" viewBox="0 0 24 24" style={{flexShrink: 0}}>
            <circle cx="12" cy="12" r="12" fill="#fff" />
            <path
              fill="#1faa4d"
              d="M12 4.2a7.7 7.7 0 0 0-6.6 11.7L4.3 19.8l4-1.05A7.7 7.7 0 1 0 12 4.2zm4.2 10.7c-.2.55-1.1 1-1.5 1.05-.4.05-.9.1-2.9-.7-2.4-1-3.9-3.4-4-3.6-.1-.15-.95-1.25-.95-2.4 0-1.15.6-1.7.8-1.95.2-.2.45-.3.6-.3h.45c.15 0 .35-.05.55.4.2.5.7 1.7.75 1.8.05.1.1.25 0 .4-.1.15-.15.25-.3.4l-.4.5c-.1.1-.25.25-.1.5.15.25.65 1.1 1.4 1.75.95.85 1.75 1.1 2 1.25.25.1.4.1.55-.05.15-.2.65-.75.8-1 .2-.25.35-.2.6-.1l1.7.8c.25.1.4.2.5.3.05.15.05.65-.15 1.2z"
            />
          </svg>
          <div style={{textAlign: 'left', position: 'relative'}}>
            <div style={{fontSize: 42, lineHeight: 1, color: '#fff'}}>Tempah sekarang di WhatsApp:</div>
            <div style={{fontSize: 118, lineHeight: 1.05, color: '#fff7c2', textShadow: '0 6px 0 #0a4d20'}}>0174715578</div>
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
