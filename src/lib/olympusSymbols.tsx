/**
 * Gates of Olympus — slot symbol SVG components.
 * Ancient Greek mythology themed, 100×100 viewBox.
 */

import type { SVGProps } from "react";

type SvgProps = SVGProps<SVGSVGElement> & { className?: string };

export function ZeusSymbol({ className, ...p }: SvgProps) {
  return (
    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" className={className} {...p}>
      <defs>
        <linearGradient id="zs-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0a1628"/>
          <stop offset="100%" stopColor="#050d1a"/>
        </linearGradient>
        <linearGradient id="zs-bolt" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fff176"/>
          <stop offset="50%" stopColor="#ffd600"/>
          <stop offset="100%" stopColor="#ff8f00"/>
        </linearGradient>
      </defs>
      <rect width="100" height="100" rx="14" fill="url(#zs-bg)"/>
      {/* glow */}
      <ellipse cx="50" cy="50" rx="34" ry="34" fill="#ffd60022"/>
      {/* lightning bolt */}
      <path d="M58 12 L38 48 L52 48 L42 88 L68 46 L54 46 Z" fill="url(#zs-bolt)"/>
      {/* inner highlight */}
      <path d="M56 16 L40 46 L50 46 L44 80 L62 50 L52 50 Z" fill="#fff9c4" opacity="0.4"/>
      {/* sparkles */}
      <circle cx="20" cy="22" r="3" fill="#ffd600" opacity="0.7"/>
      <circle cx="80" cy="30" r="2" fill="#ffd600" opacity="0.5"/>
      <circle cx="76" cy="76" r="3" fill="#ffd600" opacity="0.6"/>
    </svg>
  );
}

export function AthenaSymbol({ className, ...p }: SvgProps) {
  return (
    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" className={className} {...p}>
      <defs>
        <linearGradient id="ath-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0a1628"/>
          <stop offset="100%" stopColor="#050d1a"/>
        </linearGradient>
        <linearGradient id="ath-owl" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#90caf9"/>
          <stop offset="100%" stopColor="#1565c0"/>
        </linearGradient>
      </defs>
      <rect width="100" height="100" rx="14" fill="url(#ath-bg)"/>
      {/* owl body */}
      <ellipse cx="50" cy="62" rx="22" ry="24" fill="url(#ath-owl)"/>
      {/* wings */}
      <path d="M28 58 Q18 50 20 38 Q30 50 38 56Z" fill="#1565c0"/>
      <path d="M72 58 Q82 50 80 38 Q70 50 62 56Z" fill="#1565c0"/>
      {/* head */}
      <circle cx="50" cy="38" r="18" fill="url(#ath-owl)"/>
      {/* ear tufts */}
      <path d="M38 24 L34 14 L42 22Z" fill="#1565c0"/>
      <path d="M62 24 L66 14 L58 22Z" fill="#1565c0"/>
      {/* eyes */}
      <circle cx="42" cy="38" r="8" fill="#fff"/>
      <circle cx="58" cy="38" r="8" fill="#fff"/>
      <circle cx="43" cy="38" r="5" fill="#1a237e"/>
      <circle cx="59" cy="38" r="5" fill="#1a237e"/>
      <circle cx="44" cy="37" r="2" fill="white"/>
      <circle cx="60" cy="37" r="2" fill="white"/>
      {/* beak */}
      <polygon points="50,43 46,50 54,50" fill="#ff8f00"/>
      {/* belly stripes */}
      <line x1="44" y1="60" x2="56" y2="60" stroke="#64b5f6" strokeWidth="2" opacity="0.5"/>
      <line x1="43" y1="68" x2="57" y2="68" stroke="#64b5f6" strokeWidth="2" opacity="0.5"/>
      {/* feet */}
      <path d="M40 82 L36 90 M40 82 L40 90 M40 82 L44 90" stroke="#ff8f00" strokeWidth="2" strokeLinecap="round"/>
      <path d="M60 82 L56 90 M60 82 L60 90 M60 82 L64 90" stroke="#ff8f00" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  );
}

export function PoseidonSymbol({ className, ...p }: SvgProps) {
  return (
    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" className={className} {...p}>
      <defs>
        <linearGradient id="ps-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0a1628"/>
          <stop offset="100%" stopColor="#050d1a"/>
        </linearGradient>
        <linearGradient id="ps-tri" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#80deea"/>
          <stop offset="100%" stopColor="#00838f"/>
        </linearGradient>
      </defs>
      <rect width="100" height="100" rx="14" fill="url(#ps-bg)"/>
      {/* trident staff */}
      <rect x="47" y="30" width="6" height="60" rx="3" fill="url(#ps-tri)"/>
      {/* center prong */}
      <path d="M50 12 L44 32 L56 32 Z" fill="url(#ps-tri)"/>
      {/* left prong */}
      <path d="M36 18 L32 32 L40 32 Z" fill="url(#ps-tri)"/>
      {/* right prong */}
      <path d="M64 18 L60 32 L68 32 Z" fill="url(#ps-tri)"/>
      {/* crossbar */}
      <rect x="30" y="30" width="40" height="5" rx="2.5" fill="url(#ps-tri)"/>
      {/* highlights */}
      <path d="M50 12 L48 26" stroke="#b2ebf2" strokeWidth="2" opacity="0.5" strokeLinecap="round"/>
      {/* water swirl at base */}
      <path d="M30 82 Q40 76 50 82 Q60 88 70 82" stroke="#00acc1" strokeWidth="3" fill="none" strokeLinecap="round"/>
    </svg>
  );
}

export function HeraSymbol({ className, ...p }: SvgProps) {
  return (
    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" className={className} {...p}>
      <defs>
        <linearGradient id="hr-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0a1628"/>
          <stop offset="100%" stopColor="#050d1a"/>
        </linearGradient>
        <linearGradient id="hr-crown" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#e040fb"/>
          <stop offset="100%" stopColor="#7b1fa2"/>
        </linearGradient>
        <linearGradient id="hr-gold" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffe082"/>
          <stop offset="100%" stopColor="#f9a825"/>
        </linearGradient>
      </defs>
      <rect width="100" height="100" rx="14" fill="url(#hr-bg)"/>
      {/* crown band */}
      <rect x="22" y="55" width="56" height="14" rx="4" fill="url(#hr-crown)"/>
      {/* crown points */}
      <polygon points="28,55 32,28 36,55" fill="url(#hr-gold)"/>
      <polygon points="45,55 50,22 55,55" fill="url(#hr-gold)"/>
      <polygon points="64,55 68,28 72,55" fill="url(#hr-gold)"/>
      {/* gems on points */}
      <circle cx="32" cy="30" r="5" fill="#ff1744"/>
      <circle cx="50" cy="24" r="6" fill="#e040fb"/>
      <circle cx="68" cy="30" r="5" fill="#2979ff"/>
      {/* band gems */}
      <circle cx="38" cy="62" r="4" fill="url(#hr-gold)"/>
      <circle cx="50" cy="62" r="4" fill="url(#hr-gold)"/>
      <circle cx="62" cy="62" r="4" fill="url(#hr-gold)"/>
      {/* band highlight */}
      <rect x="22" y="55" width="56" height="4" rx="2" fill="white" opacity="0.15"/>
    </svg>
  );
}

export function RingSymbol({ className, ...p }: SvgProps) {
  return (
    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" className={className} {...p}>
      <defs>
        <linearGradient id="rn-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0a1628"/>
          <stop offset="100%" stopColor="#050d1a"/>
        </linearGradient>
        <linearGradient id="rn-band" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffe082"/>
          <stop offset="100%" stopColor="#f9a825"/>
        </linearGradient>
        <radialGradient id="rn-gem" cx="40%" cy="30%" r="60%">
          <stop offset="0%" stopColor="#80deea"/>
          <stop offset="50%" stopColor="#00bcd4"/>
          <stop offset="100%" stopColor="#006064"/>
        </radialGradient>
      </defs>
      <rect width="100" height="100" rx="14" fill="url(#rn-bg)"/>
      {/* ring band */}
      <ellipse cx="50" cy="68" rx="24" ry="10" fill="none" stroke="url(#rn-band)" strokeWidth="8"/>
      {/* band front half */}
      <path d="M26 68 Q50 78 74 68" stroke="url(#rn-band)" strokeWidth="8" fill="none"/>
      {/* gem setting */}
      <polygon points="50,18 60,32 74,34 64,46 66,60 50,52 34,60 36,46 26,34 40,32" fill="#f9a825"/>
      {/* gem */}
      <polygon points="50,22 58,32 70,34 62,44 64,56 50,50 36,56 38,44 30,34 42,32" fill="url(#rn-gem)"/>
      {/* gem facets */}
      <line x1="50" y1="22" x2="50" y2="50" stroke="white" strokeWidth="1" opacity="0.3"/>
      <line x1="30" y1="34" x2="70" y2="34" stroke="white" strokeWidth="1" opacity="0.3"/>
      {/* gem shine */}
      <polygon points="42,26 46,34 40,36" fill="white" opacity="0.5"/>
    </svg>
  );
}

export function ChaliceSymbol({ className, ...p }: SvgProps) {
  return (
    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" className={className} {...p}>
      <defs>
        <linearGradient id="ch-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0a1628"/>
          <stop offset="100%" stopColor="#050d1a"/>
        </linearGradient>
        <linearGradient id="ch-cup" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffe082"/>
          <stop offset="100%" stopColor="#e65100"/>
        </linearGradient>
      </defs>
      <rect width="100" height="100" rx="14" fill="url(#ch-bg)"/>
      {/* cup */}
      <path d="M28 20 L30 54 Q50 66 70 54 L72 20 Z" fill="url(#ch-cup)"/>
      {/* cup opening ellipse */}
      <ellipse cx="50" cy="20" rx="22" ry="6" fill="#ffe082"/>
      {/* liquid */}
      <ellipse cx="50" cy="22" rx="18" ry="4" fill="#ff6d00" opacity="0.7"/>
      {/* stem */}
      <rect x="46" y="56" width="8" height="20" rx="2" fill="url(#ch-cup)"/>
      {/* base */}
      <ellipse cx="50" cy="76" rx="18" ry="6" fill="url(#ch-cup)"/>
      {/* highlight */}
      <path d="M34 24 Q34 50 38 54" stroke="white" strokeWidth="4" fill="none" opacity="0.2" strokeLinecap="round"/>
      {/* gems on cup */}
      <circle cx="50" cy="36" r="5" fill="#ff1744" opacity="0.9"/>
      <circle cx="38" cy="30" r="3.5" fill="#00e5ff" opacity="0.9"/>
      <circle cx="62" cy="30" r="3.5" fill="#00e5ff" opacity="0.9"/>
    </svg>
  );
}

export function CoinSymbol({ className, ...p }: SvgProps) {
  return (
    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" className={className} {...p}>
      <defs>
        <linearGradient id="co-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0a1628"/>
          <stop offset="100%" stopColor="#050d1a"/>
        </linearGradient>
        <radialGradient id="co-face" cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#ffe082"/>
          <stop offset="100%" stopColor="#f57f17"/>
        </radialGradient>
      </defs>
      <rect width="100" height="100" rx="14" fill="url(#co-bg)"/>
      {/* coin shadow */}
      <ellipse cx="52" cy="58" rx="32" ry="32" fill="#e65100" opacity="0.5"/>
      {/* coin face */}
      <circle cx="50" cy="50" r="32" fill="url(#co-face)"/>
      {/* rim */}
      <circle cx="50" cy="50" r="32" fill="none" stroke="#e65100" strokeWidth="3"/>
      {/* inner rim */}
      <circle cx="50" cy="50" r="26" fill="none" stroke="#e65100" strokeWidth="1.5" opacity="0.6"/>
      {/* Omega symbol (ancient Greek) */}
      <text x="50" y="58" textAnchor="middle" fontSize="28" fontWeight="bold" fill="#e65100" fontFamily="serif">Ω</text>
      {/* shine */}
      <ellipse cx="38" cy="38" rx="10" ry="7" fill="white" opacity="0.25" transform="rotate(-30 38 38)"/>
    </svg>
  );
}

export function ScrollSymbol({ className, ...p }: SvgProps) {
  return (
    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" className={className} {...p}>
      <defs>
        <linearGradient id="sc2-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0a1628"/>
          <stop offset="100%" stopColor="#050d1a"/>
        </linearGradient>
        <linearGradient id="sc2-paper" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fff8e1"/>
          <stop offset="100%" stopColor="#ffe0b2"/>
        </linearGradient>
      </defs>
      <rect width="100" height="100" rx="14" fill="url(#sc2-bg)"/>
      {/* scroll body */}
      <rect x="24" y="28" width="52" height="44" rx="2" fill="url(#sc2-paper)"/>
      {/* top rod */}
      <rect x="20" y="24" width="60" height="10" rx="5" fill="#8d6e63"/>
      {/* bottom rod */}
      <rect x="20" y="66" width="60" height="10" rx="5" fill="#8d6e63"/>
      {/* rod ends */}
      <circle cx="20" cy="29" r="6" fill="#a1887f"/>
      <circle cx="80" cy="29" r="6" fill="#a1887f"/>
      <circle cx="20" cy="71" r="6" fill="#a1887f"/>
      <circle cx="80" cy="71" r="6" fill="#a1887f"/>
      {/* text lines */}
      <line x1="32" y1="40" x2="68" y2="40" stroke="#8d6e63" strokeWidth="2" opacity="0.7"/>
      <line x1="32" y1="48" x2="62" y2="48" stroke="#8d6e63" strokeWidth="2" opacity="0.5"/>
      <line x1="32" y1="56" x2="65" y2="56" stroke="#8d6e63" strokeWidth="2" opacity="0.5"/>
      {/* Greek symbol */}
      <text x="50" y="54" textAnchor="middle" fontSize="14" fontWeight="bold" fill="#5d4037" fontFamily="serif" opacity="0.8">Φ Σ Ω</text>
    </svg>
  );
}

export function OlympusScatterSymbol({ className, ...p }: SvgProps) {
  return (
    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" className={className} {...p}>
      <defs>
        <radialGradient id="os-bg" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#1a237e"/>
          <stop offset="100%" stopColor="#050d1a"/>
        </radialGradient>
        <radialGradient id="os-star" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fffde7"/>
          <stop offset="50%" stopColor="#ffd600"/>
          <stop offset="100%" stopColor="#ff8f00"/>
        </radialGradient>
      </defs>
      <rect width="100" height="100" rx="14" fill="url(#os-bg)"/>
      {/* outer rays */}
      {[0,30,60,90,120,150,180,210,240,270,300,330].map((angle, i) => {
        const r1 = 42, r2 = 32;
        const rad = (angle * Math.PI) / 180;
        const x1 = 50 + r1 * Math.cos(rad);
        const y1 = 50 + r1 * Math.sin(rad);
        const x2 = 50 + r2 * Math.cos(rad);
        const y2 = 50 + r2 * Math.sin(rad);
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#ffd600" strokeWidth="2.5" strokeLinecap="round"/>;
      })}
      {/* 5-point star */}
      <polygon
        points="50,16 57,36 78,36 62,50 68,70 50,58 32,70 38,50 22,36 43,36"
        fill="url(#os-star)"
      />
      {/* center */}
      <circle cx="50" cy="50" r="10" fill="#fff9c4"/>
      <text x="50" y="54" textAnchor="middle" fontSize="8" fontWeight="bold" fill="#e65100" fontFamily="sans-serif">FREE</text>
    </svg>
  );
}

export function OlympusMultiplierSymbol({ value, className, ...p }: SvgProps & { value?: number }) {
  return (
    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" className={className} {...p}>
      <defs>
        <radialGradient id="om-bg" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#1a237e"/>
          <stop offset="100%" stopColor="#050d1a"/>
        </radialGradient>
        <radialGradient id="om-bolt" cx="40%" cy="30%" r="60%">
          <stop offset="0%" stopColor="#fff176"/>
          <stop offset="100%" stopColor="#f9a825"/>
        </radialGradient>
      </defs>
      <rect width="100" height="100" rx="14" fill="url(#om-bg)"/>
      <path d="M58 12 L38 48 L52 48 L42 88 L68 46 L54 46 Z" fill="url(#om-bolt)" opacity="0.3"/>
      <circle cx="50" cy="50" r="26" fill="#0d1b4a" stroke="#ffd600" strokeWidth="2"/>
      <text x="50" y="46" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#ffd600" fontFamily="monospace">×{value ?? "?"}</text>
      <text x="50" y="60" textAnchor="middle" fontSize="8" fill="#ffe082" fontFamily="sans-serif">ZEUS</text>
    </svg>
  );
}

export const OLYMPUS_SYMBOL_COMPONENTS: Record<string, React.ComponentType<SvgProps & { value?: number }>> = {
  zeus:     ZeusSymbol,
  athena:   AthenaSymbol,
  poseidon: PoseidonSymbol,
  hera:     HeraSymbol,
  ring:     RingSymbol,
  chalice:  ChaliceSymbol,
  coin:     CoinSymbol,
  scroll:   ScrollSymbol,
  scatter:  OlympusScatterSymbol,
  zeusMultiplier: OlympusMultiplierSymbol,
};
