import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';

// Classic Malay look: warm wood-brown base, songket diamond lattice, pucuk rebung (bamboo shoot)
// border, and a slowly turning flower medallion ("bunga") in gold.
const GOLD = '#e8b84a';
const GOLD_LIGHT = '#ffe29a';
const WOOD_DARK = '#5a2a08';

const svgUrl = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

// Songket diamond lattice (tile 120 x 120)
const SONGKET = svgUrl(`
<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
  <g fill="none" stroke="${GOLD}" stroke-width="2.2">
    <path d="M60 6L114 60L60 114L6 60Z"/>
    <path d="M60 26L94 60L60 94L26 60Z"/>
    <path d="M60 6V0M60 114V120M6 60H0M114 60H120"/>
  </g>
  <path d="M60 44L76 60L60 76L44 60Z" fill="${GOLD}" fill-opacity="0.7"/>
  <g fill="${GOLD}">
    <circle cx="0" cy="0" r="6"/><circle cx="120" cy="0" r="6"/>
    <circle cx="0" cy="120" r="6"/><circle cx="120" cy="120" r="6"/>
  </g>
</svg>`);

// Pucuk rebung triangles for the top border (tile 48 x 56)
const PUCUK_REBUNG = svgUrl(`
<svg xmlns="http://www.w3.org/2000/svg" width="48" height="56" viewBox="0 0 48 56">
  <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${GOLD_LIGHT}"/><stop offset="1" stop-color="#c98a1c"/>
  </linearGradient></defs>
  <path d="M24 2L46 54H2Z" fill="url(#g)" stroke="${WOOD_DARK}" stroke-width="2"/>
  <path d="M24 18L38 50H10Z" fill="none" stroke="${WOOD_DARK}" stroke-width="2"/>
  <path d="M24 32L30 48H18Z" fill="${WOOD_DARK}"/>
</svg>`);

// Diamond chain for the bottom strip (tile 40 x 32)
const CHAIN_H = svgUrl(`
<svg xmlns="http://www.w3.org/2000/svg" width="40" height="32" viewBox="0 0 40 32">
  <path d="M20 3L35 16L20 29L5 16Z" fill="${GOLD}" stroke="${WOOD_DARK}" stroke-width="1.5"/>
  <path d="M20 11L26 16L20 21L14 16Z" fill="${WOOD_DARK}"/>
</svg>`);

// Diamond chain for the side strips (tile 28 x 56)
const CHAIN_V = svgUrl(`
<svg xmlns="http://www.w3.org/2000/svg" width="28" height="56" viewBox="0 0 28 56">
  <path d="M14 4L24 28L14 52L4 28Z" fill="${GOLD}" stroke="${WOOD_DARK}" stroke-width="1.5"/>
  <path d="M14 20L18 28L14 36L10 28Z" fill="${WOOD_DARK}"/>
</svg>`);

const Medallion: React.FC<{size: number; rotate: number; opacity: number}> = ({size, rotate, opacity}) => {
  const petals = Array.from({length: 16});
  const bigPetals = Array.from({length: 8});
  const star = Array.from({length: 32}).map((_, i) => {
    const r = i % 2 === 0 ? 210 : 130;
    const a = (Math.PI * 2 * i) / 32;
    return `${Math.cos(a) * r},${Math.sin(a) * r}`;
  });
  return (
    <svg
      viewBox="-480 -480 960 960"
      width={size}
      height={size}
      style={{position: 'absolute', left: 540 - size / 2, top: 930 - size / 2, rotate: `${rotate}deg`, opacity}}
    >
      <g fill="none" stroke={GOLD} strokeWidth={3}>
        <circle r={470} />
        <circle r={445} strokeWidth={1.5} />
        <circle r={405} strokeWidth={7} strokeDasharray="2 16" strokeLinecap="round" />
        <circle r={365} strokeWidth={1.5} />
      </g>
      {petals.map((_, i) => (
        <ellipse
          key={i}
          cx={0}
          cy={-300}
          rx={34}
          ry={108}
          transform={`rotate(${(i * 360) / 16})`}
          fill={GOLD}
          fillOpacity={0.12}
          stroke={GOLD}
          strokeWidth={2}
        />
      ))}
      {bigPetals.map((_, i) => (
        <ellipse
          key={i}
          cx={0}
          cy={-215}
          rx={50}
          ry={140}
          transform={`rotate(${(i * 360) / 8 + 22.5})`}
          fill="none"
          stroke={GOLD_LIGHT}
          strokeWidth={2.5}
        />
      ))}
      <polygon points={star.join(' ')} fill={GOLD} fillOpacity={0.16} stroke={GOLD} strokeWidth={2} />
      <circle r={52} fill={GOLD} fillOpacity={0.25} stroke={GOLD_LIGHT} strokeWidth={3} />
    </svg>
  );
};

export const TraditionalBackground: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      {/* warm wood / lamp-lit base */}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 44%, #a24a18 0%, #5c210c 44%, #230b05 100%)'}} />

      {/* wood grain */}
      <AbsoluteFill
        style={{
          background:
            'repeating-linear-gradient(90deg, rgba(0,0,0,0.07) 0px, rgba(0,0,0,0.07) 2px, rgba(255,190,110,0.025) 2px, rgba(255,190,110,0.025) 9px)',
        }}
      />

      {/* songket lattice, drifting slowly, stronger toward the edges */}
      <AbsoluteFill
        style={{
          backgroundImage: SONGKET,
          backgroundSize: '120px 120px',
          backgroundPosition: `${frame * 0.35}px ${frame * 0.22}px`,
          opacity: 0.2,
          WebkitMaskImage: 'radial-gradient(ellipse at 50% 46%, rgba(0,0,0,0.25) 0%, #000 85%)',
          maskImage: 'radial-gradient(ellipse at 50% 46%, rgba(0,0,0,0.25) 0%, #000 85%)',
        }}
      />

      {/* turning flower medallions behind the product */}
      <Medallion size={1180} rotate={frame * 0.12} opacity={0.34} />
      <Medallion size={760} rotate={-frame * 0.2 + 11} opacity={0.3} />

      {/* soft vignette */}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, transparent 48%, rgba(10,3,1,0.6) 100%)'}} />

      {/* top border: pucuk rebung + gold rule */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: 1080,
          height: 56,
          backgroundImage: PUCUK_REBUNG,
          backgroundRepeat: 'repeat-x',
          backgroundSize: '48px 56px',
          backgroundPosition: `${-(frame * 0.5) % 48}px 0`,
          filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.5))',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 56,
          width: 1080,
          height: 7,
          background: `linear-gradient(180deg, ${GOLD_LIGHT}, #b9770f)`,
          boxShadow: '0 3px 8px rgba(0,0,0,0.5)',
        }}
      />

      {/* bottom border: diamond chain */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 1888,
          width: 1080,
          height: 32,
          backgroundImage: CHAIN_H,
          backgroundRepeat: 'repeat-x',
          backgroundSize: '40px 32px',
          backgroundPosition: `${(frame * 0.5) % 40}px 0`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 1882,
          width: 1080,
          height: 6,
          background: `linear-gradient(180deg, #b9770f, ${GOLD_LIGHT})`,
        }}
      />

      {/* side borders: diamond chains */}
      {[0, 1052].map((x) => (
        <div
          key={x}
          style={{
            position: 'absolute',
            left: x,
            top: 63,
            width: 28,
            height: 1819,
            backgroundImage: CHAIN_V,
            backgroundRepeat: 'repeat-y',
            backgroundSize: '28px 56px',
            backgroundPosition: `0 ${-(frame * 0.6) % 56}px`,
            filter: 'drop-shadow(0 0 4px rgba(0,0,0,0.5))',
          }}
        />
      ))}
    </AbsoluteFill>
  );
};
