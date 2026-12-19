/**
 * Sweet Bonanza — slot symbol SVG components.
 * Each symbol is a 100×100 viewBox SVG with gradients & shading.
 */

import type { SVGProps } from "react";

type SvgProps = SVGProps<SVGSVGElement> & { className?: string };

export function BananaSymbol({ className, ...p }: SvgProps) {
  return (
    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" className={className} {...p}>
      <defs>
        <linearGradient id="bn-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1a0a2e"/>
          <stop offset="100%" stopColor="#2d1040"/>
        </linearGradient>
        <linearGradient id="bn-body" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffe234"/>
          <stop offset="100%" stopColor="#f5a623"/>
        </linearGradient>
      </defs>
      <rect width="100" height="100" rx="14" fill="url(#bn-bg)"/>
      {/* banana body */}
      <path d="M28 72 Q32 40 78 34" stroke="url(#bn-body)" strokeWidth="14" strokeLinecap="round" fill="none"/>
      {/* highlight */}
      <path d="M31 68 Q35 40 72 36" stroke="#fff7a0" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.5"/>
      {/* tip */}
      <circle cx="78" cy="34" r="5" fill="#8B4513"/>
      <circle cx="28" cy="72" r="5" fill="#8B4513"/>
    </svg>
  );
}

export function GrapeSymbol({ className, ...p }: SvgProps) {
  return (
    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" className={className} {...p}>
      <defs>
        <linearGradient id="gr-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1a0a2e"/>
          <stop offset="100%" stopColor="#2d1040"/>
        </linearGradient>
        <radialGradient id="gr-ball" cx="35%" cy="30%" r="65%">
          <stop offset="0%" stopColor="#d580ff"/>
          <stop offset="100%" stopColor="#7b1fa2"/>
        </radialGradient>
      </defs>
      <rect width="100" height="100" rx="14" fill="url(#gr-bg)"/>
      {/* stem */}
      <line x1="50" y1="18" x2="50" y2="28" stroke="#4a7c59" strokeWidth="3" strokeLinecap="round"/>
      {/* leaf */}
      <path d="M50 22 Q60 14 66 20 Q60 28 50 22Z" fill="#4a7c59"/>
      {/* grape cluster — 10 balls */}
      {[
        [35,35],[50,35],[65,35],
        [28,48],[43,48],[57,48],[72,48],
        [35,61],[50,61],[65,61],
        [43,74],[57,74],
      ].map(([cx,cy],i) => (
        <g key={i}>
          <circle cx={cx} cy={cy} r="12" fill="url(#gr-ball)"/>
          <circle cx={cx-3} cy={cy-3} r="4" fill="#e8a0ff" opacity="0.45"/>
        </g>
      ))}
    </svg>
  );
}

export function AppleSymbol({ className, ...p }: SvgProps) {
  return (
    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" className={className} {...p}>
      <defs>
        <linearGradient id="ap-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1a0a2e"/>
          <stop offset="100%" stopColor="#2d1040"/>
        </linearGradient>
        <radialGradient id="ap-body" cx="35%" cy="25%" r="70%">
          <stop offset="0%" stopColor="#ff6b6b"/>
          <stop offset="100%" stopColor="#c0392b"/>
        </radialGradient>
      </defs>
      <rect width="100" height="100" rx="14" fill="url(#ap-bg)"/>
      {/* apple body */}
      <path d="M50 28 C28 28 20 45 20 58 C20 74 32 84 50 84 C68 84 80 74 80 58 C80 45 72 28 50 28Z" fill="url(#ap-body)"/>
      {/* indent top */}
      <path d="M50 28 C46 22 46 18 50 16 C54 18 54 22 50 28Z" fill="#c0392b"/>
      {/* stem */}
      <line x1="50" y1="16" x2="52" y2="10" stroke="#4a7c59" strokeWidth="3" strokeLinecap="round"/>
      {/* leaf */}
      <path d="M52 14 Q62 8 64 16 Q56 20 52 14Z" fill="#4a7c59"/>
      {/* shine */}
      <ellipse cx="38" cy="42" rx="8" ry="12" fill="white" opacity="0.25" transform="rotate(-20 38 42)"/>
    </svg>
  );
}

export function PlumSymbol({ className, ...p }: SvgProps) {
  return (
    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" className={className} {...p}>
      <defs>
        <linearGradient id="pl-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1a0a2e"/>
          <stop offset="100%" stopColor="#2d1040"/>
        </linearGradient>
        <radialGradient id="pl-body" cx="35%" cy="25%" r="70%">
          <stop offset="0%" stopColor="#ffb84d"/>
          <stop offset="100%" stopColor="#e07020"/>
        </radialGradient>
      </defs>
      <rect width="100" height="100" rx="14" fill="url(#pl-bg)"/>
      {/* peach/plum body */}
      <ellipse cx="50" cy="56" rx="28" ry="30" fill="url(#pl-body)"/>
      {/* crease */}
      <path d="M50 28 Q52 55 50 82" stroke="#d06010" strokeWidth="2.5" fill="none" opacity="0.6"/>
      {/* stem */}
      <line x1="50" y1="28" x2="53" y2="18" stroke="#4a7c59" strokeWidth="3" strokeLinecap="round"/>
      {/* leaf */}
      <path d="M53 22 Q64 14 66 22 Q58 27 53 22Z" fill="#4a7c59"/>
      {/* shine */}
      <ellipse cx="38" cy="44" rx="7" ry="10" fill="white" opacity="0.25" transform="rotate(-20 38 44)"/>
    </svg>
  );
}

export function WatermelonSymbol({ className, ...p }: SvgProps) {
  return (
    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" className={className} {...p}>
      <defs>
        <linearGradient id="wm-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1a0a2e"/>
          <stop offset="100%" stopColor="#2d1040"/>
        </linearGradient>
        <linearGradient id="wm-rind" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#5cb85c"/>
          <stop offset="100%" stopColor="#2d7a2d"/>
        </linearGradient>
        <linearGradient id="wm-flesh" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ff6b8a"/>
          <stop offset="100%" stopColor="#e0192b"/>
        </linearGradient>
      </defs>
      <rect width="100" height="100" rx="14" fill="url(#wm-bg)"/>
      {/* slice shape */}
      <path d="M18 70 L50 18 L82 70 Z" fill="url(#wm-rind)"/>
      {/* inner flesh */}
      <path d="M24 68 L50 24 L76 68 Z" fill="url(#wm-flesh)"/>
      {/* rind border */}
      <path d="M22 69 L50 20 L78 69" stroke="#2d7a2d" strokeWidth="4" fill="none" strokeLinejoin="round"/>
      {/* seeds */}
      {[[42,52],[50,58],[58,52],[46,64],[54,64]].map(([x,y],i) => (
        <ellipse key={i} cx={x} cy={y} rx="2.5" ry="4" fill="#1a0a0a" transform={`rotate(-15 ${x} ${y})`}/>
      ))}
      {/* white flesh line */}
      <path d="M24 68 L50 24 L76 68" stroke="white" strokeWidth="2" fill="none" opacity="0.2"/>
    </svg>
  );
}

export function BlueCandySymbol({ className, ...p }: SvgProps) {
  return (
    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" className={className} {...p}>
      <defs>
        <linearGradient id="bc-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1a0a2e"/>
          <stop offset="100%" stopColor="#2d1040"/>
        </linearGradient>
        <radialGradient id="bc-ball" cx="35%" cy="30%" r="65%">
          <stop offset="0%" stopColor="#60c8ff"/>
          <stop offset="100%" stopColor="#1565c0"/>
        </radialGradient>
      </defs>
      <rect width="100" height="100" rx="14" fill="url(#bc-bg)"/>
      {/* candy ball */}
      <circle cx="50" cy="46" r="28" fill="url(#bc-ball)"/>
      {/* swirl stripes */}
      <path d="M30 40 Q50 28 70 40" stroke="white" strokeWidth="4" fill="none" opacity="0.4" strokeLinecap="round"/>
      <path d="M25 52 Q50 38 75 52" stroke="white" strokeWidth="4" fill="none" opacity="0.3" strokeLinecap="round"/>
      {/* shine */}
      <ellipse cx="40" cy="36" rx="8" ry="6" fill="white" opacity="0.35" transform="rotate(-30 40 36)"/>
      {/* stick */}
      <rect x="47" y="70" width="6" height="18" rx="3" fill="#c8a060"/>
      {/* wrapper twist */}
      <path d="M44 70 Q50 66 56 70" stroke="#a06020" strokeWidth="2" fill="none"/>
    </svg>
  );
}

export function PinkCandySymbol({ className, ...p }: SvgProps) {
  return (
    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" className={className} {...p}>
      <defs>
        <linearGradient id="pc-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1a0a2e"/>
          <stop offset="100%" stopColor="#2d1040"/>
        </linearGradient>
        <radialGradient id="pc-ball" cx="35%" cy="30%" r="65%">
          <stop offset="0%" stopColor="#ff90c0"/>
          <stop offset="100%" stopColor="#d81b60"/>
        </radialGradient>
      </defs>
      <rect width="100" height="100" rx="14" fill="url(#pc-bg)"/>
      {/* lollipop ball */}
      <circle cx="50" cy="42" r="26" fill="url(#pc-ball)"/>
      {/* spiral */}
      <path d="M50 18 C68 18 74 42 50 42 C36 42 34 30 42 26" stroke="white" strokeWidth="4" fill="none" opacity="0.5" strokeLinecap="round"/>
      {/* shine */}
      <ellipse cx="40" cy="33" rx="7" ry="5" fill="white" opacity="0.4" transform="rotate(-30 40 33)"/>
      {/* stick */}
      <rect x="47" y="64" width="6" height="22" rx="3" fill="#c8a060"/>
      {/* stick highlight */}
      <rect x="48.5" y="64" width="2" height="22" rx="1" fill="white" opacity="0.3"/>
    </svg>
  );
}

export function ScatterSymbol({ className, ...p }: SvgProps) {
  return (
    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" className={className} {...p}>
      <defs>
        <radialGradient id="sc-bg" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#3a1a00"/>
          <stop offset="100%" stopColor="#1a0a00"/>
        </radialGradient>
        <radialGradient id="sc-star" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffe566"/>
          <stop offset="100%" stopColor="#f5a623"/>
        </radialGradient>
      </defs>
      <rect width="100" height="100" rx="14" fill="url(#sc-bg)"/>
      {/* glow ring */}
      <circle cx="50" cy="50" r="38" fill="none" stroke="#f5a623" strokeWidth="2" opacity="0.4"/>
      {/* 8-point star */}
      <polygon
        points="50,14 54,38 78,32 60,50 78,68 54,62 50,86 46,62 22,68 40,50 22,32 46,38"
        fill="url(#sc-star)"
      />
      {/* inner glow */}
      <circle cx="50" cy="50" r="12" fill="#fff7a0" opacity="0.6"/>
      {/* text */}
      <text x="50" y="55" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#1a0a00" fontFamily="sans-serif">SCATTER</text>
    </svg>
  );
}

export function MultiplierSymbol({ value, className, ...p }: SvgProps & { value?: number }) {
  return (
    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" className={className} {...p}>
      <defs>
        <radialGradient id="mp-bg" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#3a0066"/>
          <stop offset="100%" stopColor="#1a0033"/>
        </radialGradient>
        <radialGradient id="mp-star" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#e040fb"/>
          <stop offset="100%" stopColor="#7b1fa2"/>
        </radialGradient>
      </defs>
      <rect width="100" height="100" rx="14" fill="url(#mp-bg)"/>
      {/* starburst */}
      <polygon
        points="50,10 55,38 82,28 66,50 82,72 55,62 50,90 45,62 18,72 34,50 18,28 45,38"
        fill="url(#mp-star)"
      />
      <circle cx="50" cy="50" r="22" fill="#1a0033"/>
      <text x="50" y="47" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#e040fb" fontFamily="monospace">×{value ?? "?"}</text>
      <text x="50" y="60" textAnchor="middle" fontSize="8" fill="#c084fc" fontFamily="sans-serif">MULT</text>
    </svg>
  );
}

// ─── Symbol registry ──────────────────────────────────────────────────────────

export const SWEET_SYMBOL_COMPONENTS: Record<string, React.ComponentType<SvgProps & { value?: number }>> = {
  banana:     BananaSymbol,
  grape:      GrapeSymbol,
  apple:      AppleSymbol,
  plum:       PlumSymbol,
  watermelon: WatermelonSymbol,
  blueCandy:  BlueCandySymbol,
  pinkCandy:  PinkCandySymbol,
  scatter:    ScatterSymbol,
  multiplier: MultiplierSymbol,
};
