import React from 'react';
import {
  AbsoluteFill,
  Easing,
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
import {TraditionalBackground} from './TraditionalBackground';

// ---- Timeline: 300 frames @ 30fps = 10s (silent) ----
//  0-147   clip A (man showing the packs)          title pop, then caption 1
//  136-233 clip B (packs lined up on the counter)   caption 1 -> caption 2
//  222-300 end card (traditional background)        title + pack + caption 2 + phone number
const T = {
  clipA: {from: 0, dur: 147},
  clipB: {from: 136, dur: 97, fadeIn: 10},
  outro: {from: 222, fadeIn: 10},
  title: {start: 8, exit: 78}, // lower-third pop title over clip A
  cap1: {start: 92, exit: 176},
  cap2: {start: 184}, // stays through the end card
  outroTitle: 228,
};

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const smooth = Easing.bezier(0.16, 1, 0.3, 1);

const extrusion = (side: string, n: number, step: number) =>
  Array.from({length: n}, (_, i) => `0 ${(i + 1) * step}px 0 ${side}`).join(', ');

// One word of pop-up text: springs in with a bounce, optional exit.
const Pop: React.FC<{
  text: string;
  start: number;
  size: number;
  face: string;
  side: string;
  stroke: string;
  rotate?: number;
  exit?: number; // frame when the exit (shrink + fade) begins
}> = ({text, start, size, face, side, stroke, rotate = 0, exit}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({frame: Math.max(0, frame - start), fps, config: {damping: 7, stiffness: 190, mass: 0.6}});
  const out = exit === undefined ? 0 : interpolate(frame, [exit, exit + 7], [0, 1], clamp);
  const started = frame >= start;
  return (
    <span
      style={{
        display: 'inline-block',
        fontFamily,
        fontSize: size,
        lineHeight: 1,
        whiteSpace: 'pre',
        color: face,
        WebkitTextStroke: `${Math.round(size * 0.06)}px ${stroke}`,
        paintOrder: 'stroke fill',
        textShadow: `${extrusion(side, 9, Math.max(1.5, size * 0.012))}, 0 ${size * 0.2}px ${size * 0.2}px rgba(0,0,0,0.55)`,
        opacity: started ? 1 - out : 0,
        translate: `0px ${(1 - p) * 70 + out * 30}px`,
        scale: (0.05 + 0.95 * p) * (1 - 0.25 * out),
        rotate: `${rotate * p}deg`,
        margin: '0 0.12em',
      }}
    >
      {text}
    </span>
  );
};

const Ribbon: React.FC<{text: string; start: number; size: number; exit?: number}> = ({text, start, size, exit}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({frame: Math.max(0, frame - start), fps, config: {damping: 10, stiffness: 150, mass: 0.7}});
  const out = exit === undefined ? 0 : interpolate(frame, [exit, exit + 7], [0, 1], clamp);
  return (
    <div
      style={{
        display: 'inline-block',
        padding: `${size * 0.08}px ${size * 0.55}px ${size * 0.2}px`,
        background: 'linear-gradient(180deg, #ff3b3b, #b80f1b)',
        border: '6px solid #fff3c4',
        borderRadius: 22,
        boxShadow: '0 10px 0 #5a0a0e, 0 20px 28px rgba(0,0,0,0.5)',
        fontFamily,
        fontSize: size,
        lineHeight: 1.1,
        color: '#fff',
        textShadow: '0 4px 0 #7a0a12',
        opacity: frame >= start ? 1 - out : 0,
        scale: (0.3 + 0.7 * p) * (1 - 0.2 * out),
        rotate: '-2deg',
        translate: `${(1 - p) * -260}px 0px`,
      }}
    >
      {text}
    </div>
  );
};

const GoldPill: React.FC<{text: string; start: number; size: number; exit?: number}> = ({text, start, size, exit}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({frame: Math.max(0, frame - start), fps, config: {damping: 9, stiffness: 170, mass: 0.6}});
  const out = exit === undefined ? 0 : interpolate(frame, [exit, exit + 7], [0, 1], clamp);
  return (
    <div
      style={{
        display: 'inline-block',
        padding: `${size * 0.06}px ${size * 0.6}px ${size * 0.16}px`,
        background: 'linear-gradient(180deg, #fff3a8, #ffd23a 50%, #f29a00)',
        border: '5px solid #fff7d1',
        borderRadius: 999,
        boxShadow: '0 9px 0 #8a4b00, 0 18px 24px rgba(0,0,0,0.45)',
        fontFamily,
        fontSize: size,
        lineHeight: 1.1,
        color: '#6e0b10',
        opacity: frame >= start ? 1 - out : 0,
        scale: (0.3 + 0.7 * p) * (1 - 0.2 * out),
        translate: `${(1 - p) * 260}px 0px`,
      }}
    >
      {text}
    </div>
  );
};

// Pop-up title: "READY TO EAT" + ribbon + gold pill
const TitleBlock: React.FC<{top: number; start: number; exit?: number; scale?: number}> = ({
  top,
  start,
  exit,
  scale = 1,
}) => (
  <div
    style={{
      position: 'absolute',
      left: 0,
      top,
      width: 1080,
      textAlign: 'center',
      scale,
      transformOrigin: '50% 0%',
    }}
  >
    <div style={{display: 'flex', justifyContent: 'center'}}>
      <Pop text="READY" start={start} size={150} face="#fff176" side="#c46a00" stroke="#5a2400" rotate={-3} exit={exit} />
      <Pop text="TO" start={start + 4} size={150} face="#ffffff" side="#c4101c" stroke="#5a0a10" rotate={2} exit={exit} />
      <Pop text="EAT" start={start + 8} size={150} face="#fff176" side="#c46a00" stroke="#5a2400" rotate={-2} exit={exit} />
    </div>
    <div style={{marginTop: 22}}>
      <Ribbon text="Gulai Daging Rias Pisang" start={start + 16} size={58} exit={exit} />
    </div>
    <div style={{marginTop: 20}}>
      <GoldPill text="Warisan Tok Ibu" start={start + 24} size={56} exit={exit} />
    </div>
  </div>
);

// Caption: pops in word by word, bold white with dark stroke; highlight words in gold
const Caption: React.FC<{
  lines: {words: {t: string; gold?: boolean}[]; size: number}[];
  top: number;
  start: number;
  exit?: number;
}> = ({lines, top, start, exit}) => {
  let n = 0;
  return (
    <div style={{position: 'absolute', left: 0, top, width: 1080, textAlign: 'center'}}>
      {lines.map((ln, li) => (
        <div key={li} style={{display: 'flex', justifyContent: 'center', marginTop: li ? 6 : 0}}>
          {ln.words.map((w) => {
            const s = start + 5 * n++;
            return (
              <Pop
                key={w.t}
                text={w.t}
                start={s}
                size={ln.size}
                face={w.gold ? '#fff176' : '#ffffff'}
                side={w.gold ? '#c46a00' : '#3a1a10'}
                stroke={w.gold ? '#5a2400' : '#1a0a05'}
                rotate={li % 2 ? 2 : -2}
                exit={exit}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
};

const Video: React.FC<{src: string; slow?: number}> = ({src, slow = 0.06}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  return (
    <AbsoluteFill style={{scale: 1 + slow * (frame / durationInFrames)}}>
      <OffthreadVideo src={staticFile(src)} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} />
    </AbsoluteFill>
  );
};

const WhatsApp: React.FC = () => (
  <svg width="124" height="124" viewBox="0 0 24 24" style={{flexShrink: 0}}>
    <circle cx="12" cy="12" r="12" fill="#fff" />
    <path
      fill="#1faa4d"
      d="M12 4.2a7.7 7.7 0 0 0-6.6 11.7L4.3 19.8l4-1.05A7.7 7.7 0 1 0 12 4.2zm4.2 10.7c-.2.55-1.1 1-1.5 1.05-.4.05-.9.1-2.9-.7-2.4-1-3.9-3.4-4-3.6-.1-.15-.95-1.25-.95-2.4 0-1.15.6-1.7.8-1.95.2-.2.45-.3.6-.3h.45c.15 0 .35-.05.55.4.2.5.7 1.7.75 1.8.05.1.1.25 0 .4-.1.15-.15.25-.3.4l-.4.5c-.1.1-.25.25-.1.5.15.25.65 1.1 1.4 1.75.95.85 1.75 1.1 2 1.25.25.1.4.1.55-.05.15-.2.65-.75.8-1 .2-.25.35-.2.6-.1l1.7.8c.25.1.4.2.5.3.05.15.05.65-.15 1.2z"
    />
  </svg>
);

export const ReadyToEat: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sp = (start: number, damping = 10, stiffness = 110, mass = 0.8) =>
    spring({frame: Math.max(0, frame - start), fps, config: {damping, stiffness, mass}});

  // legibility scrim for the captions over the footage
  const scrimOpacity = interpolate(frame, [0, 10, T.outro.from + 4, T.outro.from + 12], [0, 1, 1, 0], clamp);
  const outroOpacity = interpolate(frame, [T.outro.from, T.outro.from + T.outro.fadeIn], [0, 1], clamp);
  const bOpacity = interpolate(frame, [T.clipB.from, T.clipB.from + T.clipB.fadeIn], [0, 1], clamp);

  const pPack = sp(T.outroTitle + 8, 9, 100, 0.9);
  const pDish = sp(T.outroTitle + 16, 9, 110, 0.9);
  const pCta = sp(T.outroTitle + 30, 11, 120, 0.8);
  const bob = Math.sin(frame / 9) * 8;

  return (
    <AbsoluteFill style={{background: '#230b05', fontFamily}}>
      {/* ---- clip A ---- */}
      <Sequence from={T.clipA.from} durationInFrames={T.clipA.dur} layout="absolute-fill">
        <Video src="clips/clipA.mp4" />
      </Sequence>

      {/* ---- clip B (crossfades over A) ---- */}
      <Sequence from={T.clipB.from} durationInFrames={T.clipB.dur} layout="absolute-fill">
        <AbsoluteFill style={{opacity: bOpacity}}>
          <Video src="clips/clipB.mp4" />
        </AbsoluteFill>
      </Sequence>

      {/* bottom scrim so captions read clearly on the footage */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 1050,
          width: 1080,
          height: 870,
          background: 'linear-gradient(180deg, rgba(0,0,0,0), rgba(0,0,0,0.62) 45%, rgba(0,0,0,0.7))',
          opacity: scrimOpacity,
        }}
      />

      {/* title pop over clip A */}
      {frame < T.title.exit + 12 && <TitleBlock top={1230} start={T.title.start} exit={T.title.exit} />}

      {/* caption 1 over clip A -> B */}
      {frame >= T.cap1.start - 2 && frame < T.cap1.exit + 12 && (
        <Caption
          top={1330}
          start={T.cap1.start}
          exit={T.cap1.exit}
          lines={[
            {words: [{t: 'Ramai'}, {t: 'yang'}], size: 118},
            {words: [{t: 'telah'}, {t: 'cuba', gold: true}], size: 136},
          ]}
        />
      )}

      {/* ---- end card: traditional background ---- */}
      <Sequence from={T.outro.from} layout="absolute-fill">
        <AbsoluteFill style={{opacity: outroOpacity}}>
          <TraditionalBackground />
        </AbsoluteFill>
      </Sequence>

      {frame >= T.outro.from && (
        <AbsoluteFill style={{opacity: outroOpacity}}>
          {/* hero pack + dish */}
          <div
            style={{
              position: 'absolute',
              left: 540 - 250 - 120,
              top: 520,
              width: 500,
              height: Math.round((500 * 1297) / 897),
              scale: 0.3 + 0.7 * Math.min(pPack, 1.1),
              rotate: `${interpolate(pPack, [0, 1], [-18, -4])}deg`,
              translate: `0px ${interpolate(pPack, [0, 1], [-400, 0]) + bob}px`,
              opacity: frame >= T.outroTitle + 8 ? 1 : 0,
              filter: 'drop-shadow(0 36px 28px rgba(0,0,0,0.5))',
            }}
          >
            <Img src={staticFile('pack.png')} style={{width: '100%', height: '100%'}} />
          </div>
          <div
            style={{
              position: 'absolute',
              left: 540 + 40,
              top: 880,
              width: 400,
              height: 400,
              borderRadius: '50%',
              background: 'radial-gradient(circle at 35% 30%, #ffffff, #e9e4dc 60%, #cfc8bc)',
              boxShadow: '0 30px 26px rgba(0,0,0,0.5)',
              scale: 0.3 + 0.7 * Math.min(pDish, 1.1),
              rotate: `${interpolate(pDish, [0, 1], [90, 0])}deg`,
              translate: `0px ${-bob * 0.8}px`,
              opacity: frame >= T.outroTitle + 16 ? 1 : 0,
            }}
          >
            <div
              style={{
                position: 'absolute',
                inset: 26,
                borderRadius: '50%',
                overflow: 'hidden',
                boxShadow: 'inset 0 0 34px rgba(0,0,0,0.55)',
              }}
            >
              <Img
                src={staticFile('dish.png')}
                style={{width: '100%', height: '100%', rotate: `${frame * 0.9}deg`, scale: 1.18}}
              />
            </div>
          </div>
        </AbsoluteFill>
      )}

      {frame >= T.outroTitle && <TitleBlock top={95} start={T.outroTitle} scale={0.92} />}

      {/* caption 2 (stays from clip B through the end card) */}
      {frame >= T.cap2.start - 2 && (
        <Caption
          top={frame >= T.outro.from + 8 ? 1330 : 1330}
          start={T.cap2.start}
          lines={[
            {words: [{t: 'Anda'}, {t: 'bila'}], size: 118},
            {words: [{t: 'lagi??', gold: true}], size: 160},
          ]}
        />
      )}

      {/* phone number strip */}
      {frame >= T.outroTitle + 30 && (
        <div
          style={{
            position: 'absolute',
            left: 50,
            top: 1655,
            width: 980,
            height: 210,
            borderRadius: 105,
            overflow: 'hidden',
            background: 'linear-gradient(180deg, #34d964, #0e7a32)',
            border: '7px solid #fff7d1',
            boxShadow: `0 16px 34px rgba(0,0,0,0.5), 0 0 ${26 + 16 * Math.sin(frame / 6)}px rgba(255,236,140,0.55)`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 28,
            opacity: interpolate(pCta, [0, 0.3], [0, 1], clamp),
            translate: `0px ${interpolate(pCta, [0, 1], [180, 0])}px`,
            scale: interpolate(pCta, [0, 1], [0.75, 1]) * (1 + 0.012 * Math.sin(frame / 5)),
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: -20,
              bottom: -20,
              width: 130,
              left: interpolate((frame - T.outroTitle) % 54, [0, 54], [-260, 1200], clamp),
              background: 'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.5), rgba(255,255,255,0))',
              rotate: '18deg',
            }}
          />
          <WhatsApp />
          <div style={{textAlign: 'left', position: 'relative'}}>
            <div style={{fontSize: 40, lineHeight: 1, color: '#fff'}}>Tempah sekarang di WhatsApp:</div>
            <div style={{fontSize: 114, lineHeight: 1.05, color: '#fff7c2', textShadow: '0 6px 0 #0a4d20'}}>0174715578</div>
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
