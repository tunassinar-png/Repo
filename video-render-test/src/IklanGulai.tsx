import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

/* ------------------------------------------------------------------ */
/*  Iklan 30s 9:16 — Gulai Daging Rias Pisang · Warisan Tok Ibu        */
/*  1080x1920 @30fps = 900 frames                                       */
/* ------------------------------------------------------------------ */

const C = {
  bg: '#2a0c05',
  brown: '#5a1d0b',
  red: '#d62b1a',
  gold: '#ffc23c',
  cream: '#fff3da',
};
const FONT = 'Inter, "DejaVu Sans", sans-serif';
const GRADE = 'contrast(1.1) saturate(1.25) brightness(1.06) sepia(0.12)';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

const outline = (w = 14, c = C.bg): React.CSSProperties => ({
  WebkitTextStroke: `${w}px ${c}`,
  paintOrder: 'stroke fill',
  textShadow: '0 8px 0 rgba(0,0,0,0.35)',
});

/* ---------- building blocks ---------- */

const Clip: React.FC<{
  src: string;
  dur: number;
  trim?: number; // seconds into the source clip
  rate?: number;
  z0?: number;
  z1?: number;
  ox?: string;
  oy?: string;
  dim?: number;
  objPos?: string;
}> = ({src, dur, trim = 0, rate = 1, z0 = 1.05, z1 = 1.2, ox = '50%', oy = '50%', dim = 0, objPos = '50% 50%'}) => {
  const f = useCurrentFrame();
  const z = interpolate(f, [0, dur], [z0, z1], clamp);
  return (
    <AbsoluteFill style={{overflow: 'hidden', background: '#000'}}>
      <OffthreadVideo
        src={staticFile(`clips/${src}.mp4`)}
        trimBefore={Math.round(trim * 30)}
        playbackRate={rate}
        muted
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          objectPosition: objPos,
          transform: `scale(${z})`,
          transformOrigin: `${ox} ${oy}`,
          filter: GRADE,
        }}
      />
      {dim > 0 && <AbsoluteFill style={{background: `rgba(30,8,2,${dim})`}} />}
    </AbsoluteFill>
  );
};

const Vignette: React.FC<{top?: number; bottom?: number}> = ({top = 0.6, bottom = 0.75}) => (
  <>
    <AbsoluteFill
      style={{
        background: `linear-gradient(180deg, rgba(25,6,2,${top}) 0%, rgba(25,6,2,0) 38%, rgba(25,6,2,0) 55%, rgba(25,6,2,${bottom}) 100%)`,
      }}
    />
    <AbsoluteFill style={{boxShadow: 'inset 0 0 260px rgba(0,0,0,0.55)'}} />
  </>
);

const Pop: React.FC<{
  at: number;
  from?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
  rot?: number;
}> = ({at, from = 1.9, children, style, rot = 0}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: Math.max(0, f - at), fps, config: {damping: 11, stiffness: 170, mass: 0.6}});
  const o = interpolate(f - at, [0, 3], [0, 1], clamp);
  return (
    <div
      style={{
        opacity: o,
        transform: `scale(${interpolate(s, [0, 1], [from, 1])}) rotate(${rot}deg)`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

const SlideIn: React.FC<{at: number; children: React.ReactNode; style?: React.CSSProperties}> = ({
  at,
  children,
  style,
}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: Math.max(0, f - at), fps, config: {damping: 14, stiffness: 140}});
  return (
    <div
      style={{
        opacity: interpolate(f - at, [0, 4], [0, 1], clamp),
        transform: `translateX(${interpolate(s, [0, 1], [-700, 0])}px)`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

const Steam: React.FC<{count?: number}> = ({count = 14}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{pointerEvents: 'none', overflow: 'hidden'}}>
      {Array.from({length: count}).map((_, i) => {
        const seed = i * 97.13;
        const speed = 2.2 + (i % 5) * 0.55;
        const y = 2100 - ((f * speed + seed * 9) % 2300);
        const x = ((seed * 53) % 1080) + Math.sin(f / 28 + i) * 50;
        const size = 160 + (i % 4) * 70;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x - size / 2,
              top: y,
              width: size,
              height: size,
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(255,236,200,0.20), rgba(255,236,200,0))',
              filter: 'blur(14px)',
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

const Check: React.FC<{size?: number}> = ({size = 64}) => (
  <svg width={size} height={size} viewBox="0 0 64 64">
    <circle cx="32" cy="32" r="30" fill={C.gold} stroke={C.bg} strokeWidth="4" />
    <path d="M18 33 L28 43 L47 22" fill="none" stroke={C.bg} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const starPoints = (n: number, ro: number, ri: number) =>
  Array.from({length: n * 2})
    .map((_, i) => {
      const r = i % 2 === 0 ? ro : ri;
      const a = (Math.PI * i) / n - Math.PI / 2;
      return `${(50 + r * Math.cos(a)).toFixed(2)}% ${(50 + r * Math.sin(a)).toFixed(2)}%`;
    })
    .join(',');

/* ---------- captions (timed to the voice-over script) ---------- */

type Cap = {from: number; to: number; text: string};
const CAPS: Cap[] = [
  {from: 3, to: 88, text: 'Rindu gulai kampung, tapi malas nak masak?'},
  {from: 92, to: 208, text: 'Kenalkan Gulai Daging Rias Pisang, Warisan Tok Ibu!'},
  {from: 212, to: 403, text: 'Daging tempatan & batang pisang segar, resipi tradisional Melayu. Kuah pekat, daging lembut!'},
  {from: 407, to: 628, text: 'Ready to eat! Panaskan, hidang, siap! Tahan sehingga 2 tahun!'},
  {from: 645, to: 895, text: 'Jom dapatkan Gulai Daging Rias Pisang Warisan Tok Ibu sekarang! Beli 2 pek percuma 1 pek. Hanya RM20!'},
];

const Captions: React.FC = () => {
  const f = useCurrentFrame();
  const cap = CAPS.find((c) => f >= c.from && f < c.to);
  if (!cap) return null;
  const words = cap.text.split(' ');
  const progress = (f - cap.from) / (cap.to - cap.from);
  const cur = Math.min(words.length - 1, Math.floor(progress * words.length * 1.15));
  // show a rolling window of max 6 words so captions stay big & readable
  const start = Math.floor(cur / 6) * 6;
  const win = words.slice(start, start + 6);
  return (
    <div
      style={{
        position: 'absolute',
        left: 70,
        right: 130,
        top: 1290,
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: '6px 18px',
        fontFamily: FONT,
        fontWeight: 900,
        fontSize: 70,
        lineHeight: 1.08,
        textAlign: 'center',
      }}
    >
      {win.map((w, i) => {
        const idx = start + i;
        const active = idx === cur;
        return (
          <span
            key={idx}
            style={{
              color: active ? C.gold : C.cream,
              transform: `scale(${active ? 1.12 : 1})`,
              ...outline(16),
            }}
          >
            {w}
          </span>
        );
      })}
    </div>
  );
};

const CornerBrand: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const bob = Math.sin((f / fps) * Math.PI * 1.5) * 4;
  const inO = interpolate(f, [0, 10], [0, 1], clamp);
  return (
    <>
      {/* logo — penjuru kiri atas */}
      <div style={{position: 'absolute', top: 130, left: 36, width: 175, height: 175, opacity: inO, transform: `translateY(${bob}px)`, filter: 'drop-shadow(0 8px 10px rgba(0,0,0,0.55))'}}>
        <img src={staticFile('img/logo.png')} style={{width: '100%', height: '100%', borderRadius: '50%', border: `5px solid ${C.cream}`, boxSizing: 'border-box'}} />
      </div>
      {/* poster — penjuru kanan atas */}
      <div style={{position: 'absolute', top: 130, right: 36, width: 175, opacity: inO, transform: `translateY(${-bob}px) rotate(3deg)`, filter: 'drop-shadow(0 8px 10px rgba(0,0,0,0.55))'}}>
        <img src={staticFile('img/poster.jpg')} style={{display: 'block', width: '100%', borderRadius: 14, border: `5px solid ${C.gold}`, boxSizing: 'border-box'}} />
      </div>
    </>
  );
};

const Flash: React.FC<{at: number}> = ({at}) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [at, at + 1, at + 5], [0, 0.85, 0], clamp);
  return <AbsoluteFill style={{background: '#fff6e0', opacity: o, pointerEvents: 'none'}} />;
};

/* ---------- scenes ---------- */

// 0–3s · HOOK
const SceneHook: React.FC = () => {
  const f = useCurrentFrame();
  const shake = f < 10 ? Math.sin(f * 4) * (10 - f) * 1.2 : 0;
  return (
    <AbsoluteFill>
      <Clip src="line" dur={90} rate={0.87} z0={1.25} z1={1.0} ox="45%" oy="55%" />
      <Vignette top={0.75} bottom={0.7} />
      <AbsoluteFill style={{transform: `translateX(${shake}px)`}}>
        <Pop at={3} style={{position: 'absolute', top: 330, width: '100%', textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 118, letterSpacing: 4, color: C.cream, ...outline(18)}}>
          RINDU
        </Pop>
        <Pop at={11} style={{position: 'absolute', top: 450, width: '100%', textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 150, lineHeight: 1, color: C.gold, ...outline(22)}}>
          GULAI<br />KAMPUNG?
        </Pop>
        <Pop at={42} rot={-3} style={{position: 'absolute', top: 820, width: '100%', display: 'flex', justifyContent: 'center'}}>
          <div style={{background: C.red, color: C.cream, fontFamily: FONT, fontWeight: 900, fontSize: 74, padding: '14px 44px', borderRadius: 18, border: `6px solid ${C.cream}`, boxShadow: '0 10px 0 rgba(0,0,0,0.4)'}}>
            TAPI MALAS MASAK?
          </div>
        </Pop>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// 3–7s · PRODUCT REVEAL
const SceneReveal: React.FC = () => {
  const f = useCurrentFrame();
  const lineW = interpolate(f, [26, 56], [0, 760], {...clamp, easing: Easing.out(Easing.cubic)});
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={60}>
        <Clip src="line" dur={60} trim={1.6} rate={0.5} z0={1.0} z1={1.3} ox="50%" oy="42%" />
      </Sequence>
      <Sequence from={60} durationInFrames={60}>
        <Clip src="clean" dur={60} rate={0.5} z0={1.1} z1={1.3} ox="30%" oy="55%" />
      </Sequence>
      <Vignette top={0.8} bottom={0.65} />
      <Pop at={4} style={{position: 'absolute', top: 290, width: '100%', textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 56, letterSpacing: 10, color: C.gold, ...outline(10)}}>
        KENALKAN
      </Pop>
      <Pop at={10} style={{position: 'absolute', top: 370, width: '100%', textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 122, lineHeight: 1.02, color: C.cream, ...outline(20)}}>
        GULAI DAGING<br /><span style={{color: C.gold}}>RIAS PISANG</span>
      </Pop>
      <div style={{position: 'absolute', top: 700, left: (1080 - lineW) / 2, width: lineW, height: 10, borderRadius: 6, background: C.gold}} />
      <Pop at={30} from={1.4} style={{position: 'absolute', top: 735, width: '100%', textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 62, letterSpacing: 6, color: C.cream, ...outline(12)}}>
        WARISAN TOK IBU
      </Pop>
    </AbsoluteFill>
  );
};

// 7–13.5s · KEISTIMEWAAN
const FEATURES = ['Daging tempatan', 'Batang pisang segar', 'Resipi tradisional Melayu'];

const SceneFeatures: React.FC = () => (
  <AbsoluteFill>
    <Sequence from={0} durationInFrames={66}>
      <Clip src="line" dur={66} trim={0.2} rate={0.75} z0={1.5} z1={1.25} ox="75%" oy="60%" />
    </Sequence>
    <Sequence from={66} durationInFrames={66}>
      <Clip src="stack" dur={66} trim={0.2} rate={0.5} z0={1.45} z1={1.3} ox="40%" oy="75%" />
    </Sequence>
    <Sequence from={132} durationInFrames={63}>
      <Clip src="stack" dur={63} trim={1.3} rate={0.5} z0={1.3} z1={1.5} ox="60%" oy="75%" />
    </Sequence>
    <Vignette top={0.8} bottom={0.7} />
    <Pop at={2} from={1.3} style={{position: 'absolute', top: 290, width: '100%', textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 64, letterSpacing: 5, color: C.gold, ...outline(12)}}>
      KENAPA SEDAP?
    </Pop>
    {FEATURES.map((t, i) => (
      <SlideIn key={t} at={6 + i * 62} style={{position: 'absolute', top: 395 + i * 150, left: 60, right: 130}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 22, padding: '18px 34px 18px 22px', borderRadius: 26, background: 'rgba(42,12,5,0.86)', border: `4px solid ${C.gold}`, boxShadow: '0 10px 0 rgba(0,0,0,0.35)', fontFamily: FONT, fontWeight: 900, fontSize: 56, color: C.cream}}>
          <Check size={74} />
          {t}
        </div>
      </SlideIn>
    ))}
  </AbsoluteFill>
);

// 13.5–21s · KEMUDAHAN + TAHAN LAMA
const STEPS = [
  {n: '1', t: 'KOYAK'},
  {n: '2', t: 'PANASKAN'},
  {n: '3', t: 'HIDANG'},
];

const SceneEase: React.FC = () => {
  const f = useCurrentFrame();
  const bgShift = interpolate(f, [0, 225], [0, 40]);
  return (
    <AbsoluteFill style={{background: `linear-gradient(${160 + bgShift / 4}deg, ${C.red} 0%, ${C.brown} 55%, ${C.bg} 100%)`}}>
      <Steam />
      {/* footage window */}
      <Pop at={4} from={1.2} style={{position: 'absolute', top: 290, left: 90, width: 900, height: 470, borderRadius: 36, overflow: 'hidden', border: `8px solid ${C.gold}`, boxShadow: '0 18px 0 rgba(0,0,0,0.4)'}}>
        <Sequence from={0} durationInFrames={225}>
          <Clip src="clean" dur={110} trim={0} rate={0.55} z0={1.35} z1={1.5} ox="8%" oy="50%" objPos="50% 45%" />
        </Sequence>
      </Pop>
      {/* READY TO EAT stamp */}
      <Pop at={24} from={2.4} rot={-9} style={{position: 'absolute', top: 650, right: 60}}>
        <div style={{background: C.gold, color: C.bg, fontFamily: FONT, fontWeight: 900, fontSize: 52, padding: '12px 30px', borderRadius: 16, border: `6px solid ${C.bg}`, boxShadow: '0 8px 0 rgba(0,0,0,0.4)'}}>
          READY TO EAT
        </div>
      </Pop>
      {/* steps */}
      <div style={{position: 'absolute', top: 850, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 46}}>
        {STEPS.map((s, i) => (
          <Pop key={s.n} at={40 + i * 28} style={{textAlign: 'center', width: 270}}>
            <div style={{width: 150, height: 150, margin: '0 auto', borderRadius: '50%', background: C.gold, border: `8px solid ${C.cream}`, display: 'grid', placeItems: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 96, color: C.bg, boxShadow: '0 10px 0 rgba(0,0,0,0.4)'}}>
              {s.n}
            </div>
            <div style={{marginTop: 14, fontFamily: FONT, fontWeight: 900, fontSize: 46, color: C.cream, ...outline(10)}}>{s.t}</div>
          </Pop>
        ))}
      </div>
      {/* shelf-life badge */}
      <Pop at={140} from={2.2} rot={4} style={{position: 'absolute', top: 1125, width: '100%', display: 'flex', justifyContent: 'center'}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 20, background: C.cream, color: C.bg, padding: '16px 40px', borderRadius: 100, border: `6px solid ${C.gold}`, fontFamily: FONT, fontWeight: 900, fontSize: 52, boxShadow: '0 10px 0 rgba(0,0,0,0.4)'}}>
          <span style={{fontSize: 80, lineHeight: 1, color: C.red}}>2</span>
          TAHUN — TAHAN LAMA
        </div>
      </Pop>
    </AbsoluteFill>
  );
};

// 21–30s · TAWARAN + CTA
const SceneOffer: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const pulse = 1 + 0.05 * Math.sin((f / fps) * Math.PI * 4);
  const spin = f * 0.6;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={90}>
        <Clip src="clean" dur={90} rate={0.45} z0={1.15} z1={1.0} ox="30%" oy="60%" dim={0.15} />
      </Sequence>
      <Sequence from={90} durationInFrames={180}>
        <Clip src="stack" dur={180} trim={0.5} rate={0.4} z0={1.4} z1={1.2} ox="50%" oy="75%" dim={0.35} />
      </Sequence>
      <Vignette top={0.8} bottom={0.8} />
      <Steam count={8} />

      {/* offer slam 0–3s */}
      <Sequence from={0} durationInFrames={92}>
        <Pop at={4} style={{position: 'absolute', top: 330, width: '100%', textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 190, lineHeight: 1, color: C.cream, ...outline(26)}}>
          BELI 2
        </Pop>
        <Pop at={22} rot={-4} style={{position: 'absolute', top: 540, width: '100%', display: 'flex', justifyContent: 'center'}}>
          <div style={{position: 'relative', width: 760, height: 520, display: 'grid', placeItems: 'center'}}>
            <div style={{position: 'absolute', inset: 0, background: C.red, clipPath: `polygon(${starPoints(14, 50, 40)})`, transform: `rotate(${spin}deg)`}} />
            <div style={{position: 'relative', textAlign: 'center', fontFamily: FONT, fontWeight: 900, color: C.gold, lineHeight: 0.95, ...outline(16)}}>
              <div style={{fontSize: 108}}>PERCUMA</div>
              <div style={{fontSize: 200}}>1 PEK</div>
            </div>
          </div>
        </Pop>
      </Sequence>

      {/* price + CTA 3–9s */}
      <Sequence from={90} durationInFrames={180}>
        <Pop at={2} from={1.6} style={{position: 'absolute', top: 300, width: '100%', textAlign: 'center'}}>
          <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 60, letterSpacing: 4, color: C.cream, ...outline(12)}}>3 PEK × 150gm HANYA</div>
          <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 250, lineHeight: 1.05, color: C.gold, ...outline(28)}}>RM20</div>
        </Pop>
        <Pop at={16} from={1.3} rot={-3} style={{position: 'absolute', top: 760, width: '100%', display: 'flex', justifyContent: 'center'}}>
          <div style={{background: C.red, color: C.cream, fontFamily: FONT, fontWeight: 900, fontSize: 52, padding: '10px 36px', borderRadius: 16, border: `5px solid ${C.cream}`, boxShadow: '0 8px 0 rgba(0,0,0,0.4)'}}>
            BELI 2 PERCUMA 1
          </div>
        </Pop>
        <Pop at={90} from={1.5} style={{position: 'absolute', top: 1010, width: '100%', display: 'flex', justifyContent: 'center'}}>
          <div style={{transform: `scale(${pulse})`, background: C.gold, color: C.bg, fontFamily: FONT, fontWeight: 900, fontSize: 56, padding: '24px 54px', borderRadius: 100, border: `7px solid ${C.cream}`, boxShadow: '0 14px 0 rgba(0,0,0,0.45)', textAlign: 'center'}}>
            JOM DAPATKAN SEKARANG!
          </div>
        </Pop>
      </Sequence>
    </AbsoluteFill>
  );
};

/* ---------- root composition ---------- */

export type IklanProps = {hasVo?: boolean};

export const IklanGulai: React.FC<IklanProps> = ({hasVo = false}) => {
  const frame = useCurrentFrame();
  const musicVol = (hasVo ? 0.32 : 0.85) *
    interpolate(frame, [0, 6, 870, 899], [0, 1, 1, 0], clamp);
  return (
    <AbsoluteFill style={{background: '#000', fontFamily: FONT}}>
      <Sequence from={0} durationInFrames={90}><SceneHook /></Sequence>
      <Sequence from={90} durationInFrames={120}><SceneReveal /></Sequence>
      <Sequence from={210} durationInFrames={195}><SceneFeatures /></Sequence>
      <Sequence from={405} durationInFrames={225}><SceneEase /></Sequence>
      <Sequence from={630} durationInFrames={270}><SceneOffer /></Sequence>

      <CornerBrand />
      <Captions />
      {[90, 210, 405, 630].map((at) => (
        <Flash key={at} at={at} />
      ))}

      <Audio src={staticFile('audio/music.mp3')} volume={musicVol} />
      {hasVo && <Audio src={staticFile('audio/vo.mp3')} volume={1} />}
    </AbsoluteFill>
  );
};
