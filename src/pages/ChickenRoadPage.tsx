import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useAuthStore } from "../stores/authStore";
import { useCosmeticsStore } from "../stores/cosmeticsStore";
import AppShell from "../components/layout/AppShell";

// ─── Constants ────────────────────────────────────────────────────────────────

const MULTIPLIERS = [
  0, 0.85, 1.30, 1.90, 2.80, 4.20,
  6.50, 10.50, 17.00, 28.00, 46.00,
  75.00, 125.00, 200.00, 320.00, 500.00,
];
const LANE_WIDTH = 120;
const ROAD_HEIGHT = 400;
const CHICKEN_VIEWPORT_LANE = 2; // chicken stays at this lane-slot in viewport
const TOTAL_LANES = 16;
const BET_CHIPS = [25, 50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000];
/** Must match convex/chickenRoad.ts MIN_BET / MAX_BET */
const CHICKEN_MIN_BET = 25;
const CHICKEN_MAX_BET = 50000;

type GamePhase = "idle" | "active" | "dead" | "cashed_out";
type ChickAnim = "idle" | "walk" | "dead" | "happy";

// ─── Car config helpers ───────────────────────────────────────────────────────

interface CarDef {
  type: "sedan" | "truck" | "delivery" | "bus";
  color: string;
  w: number;
  h: number;
  delay: number; // fraction 0-1 of period as initial delay
  dir: "down" | "up";
}

const LANE_COLORS = ["#e74c3c","#3498db","#f39c12","#2ecc71","#9b59b6","#1abc9c","#e67e22","#16a085"];

function carsForLane(lane: number): CarDef[] {
  const dir: CarDef["dir"] = lane % 2 === 1 ? "down" : "up";
  const c = LANE_COLORS[(lane - 1) % LANE_COLORS.length];
  const c2 = LANE_COLORS[(lane + 2) % LANE_COLORS.length];
  if (lane <= 3) return [
    { type: "sedan",    color: c,  w: 40, h: 72,  delay: 0.1,  dir },
    { type: "sedan",    color: c2, w: 40, h: 72,  delay: 0.6,  dir },
  ];
  if (lane <= 6) return [
    { type: "truck",    color: c,  w: 46, h: 88,  delay: 0.0,  dir },
    { type: "sedan",    color: c2, w: 40, h: 72,  delay: 0.45, dir },
    { type: "sedan",    color: LANE_COLORS[(lane+3)%LANE_COLORS.length], w: 40, h: 72, delay: 0.75, dir },
  ];
  if (lane <= 10) return [
    { type: "delivery", color: "#e67e22", w: 52, h: 96,  delay: 0.0,  dir },
    { type: "truck",    color: c,         w: 46, h: 88,  delay: 0.35, dir },
    { type: "sedan",    color: c2,        w: 40, h: 72,  delay: 0.65, dir },
  ];
  return [
    { type: "delivery", color: "#e67e22", w: 52, h: 96,  delay: 0.0,  dir },
    { type: "bus",      color: "#f1c40f", w: 48, h: 110, delay: 0.25, dir },
    { type: "truck",    color: c,         w: 46, h: 88,  delay: 0.55, dir },
    { type: "sedan",    color: c2,        w: 40, h: 72,  delay: 0.78, dir },
  ];
}

function laneDurationMs(lane: number) {
  if (lane <= 3)  return 2600;
  if (lane <= 6)  return 1900;
  if (lane <= 10) return 1300;
  return 750;
}

function getCarTopAtTime(car: CarDef, lane: number, nowMs: number): number {
  const dur = laneDurationMs(lane);
  const loop = ((nowMs / dur) + car.delay) % 1;
  const travel = ROAD_HEIGHT + 260;
  if (car.dir === "down") {
    return -130 + loop * travel;
  }
  return ROAD_HEIGHT + 130 - loop * travel;
}

function isLaneWindowOpen(lane: number, nowMs: number): boolean {
  if (lane <= 0 || lane >= TOTAL_LANES) return false;
  const cars = carsForLane(lane);
  const chickenTop = ROAD_HEIGHT / 2 - 36;
  const chickenBottom = chickenTop + 72;
  const safetyPad = 8;
  return cars.every((car) => {
    const top = getCarTopAtTime(car, lane, nowMs);
    const bottom = top + car.h;
    const overlap = top < (chickenBottom - safetyPad) && bottom > (chickenTop + safetyPad);
    return !overlap;
  });
}

// ─── SVG cars (top-down view) ─────────────────────────────────────────────────

function SvgSedan({ color, w, h }: { color: string; w: number; h: number }) {
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <ellipse cx={w/2} cy={h-3} rx={w/2-2} ry={5} fill="rgba(0,0,0,.28)" />
      <rect x={4} y={h*.25} width={w-8} height={h*.6} rx={6} fill={color} />
      <rect x={8} y={h*.12} width={w-16} height={h*.3} rx={5} fill={color} opacity={.88} />
      <rect x={10} y={h*.14} width={w-20} height={h*.16} rx={3} fill="#a8d8ea" opacity={.72} />
      <rect x={6}  y={h*.22} width={8} height={5} rx={2} fill="#fffde7" />
      <rect x={w-14} y={h*.22} width={8} height={5} rx={2} fill="#fffde7" />
      <rect x={6}  y={h*.76} width={8} height={5} rx={2} fill="#e74c3c" />
      <rect x={w-14} y={h*.76} width={8} height={5} rx={2} fill="#e74c3c" />
      <rect x={0} y={h*.3}  width={8} height={14} rx={3} fill="#222" />
      <rect x={w-8} y={h*.3}  width={8} height={14} rx={3} fill="#222" />
      <rect x={0} y={h*.58} width={8} height={14} rx={3} fill="#222" />
      <rect x={w-8} y={h*.58} width={8} height={14} rx={3} fill="#222" />
    </svg>
  );
}

function SvgTruck({ color, w, h }: { color: string; w: number; h: number }) {
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <ellipse cx={w/2} cy={h-3} rx={w/2-2} ry={6} fill="rgba(0,0,0,.3)" />
      <rect x={4} y={h*.4} width={w-8} height={h*.5} rx={4} fill={color} />
      <rect x={6} y={h*.1} width={w-12} height={h*.38} rx={5} fill={color} opacity={.9} />
      <rect x={9} y={h*.13} width={w-18} height={h*.18} rx={3} fill="#a8d8ea" opacity={.7} />
      <rect x={7}  y={h*.07} width={9} height={5} rx={2} fill="#fffde7" />
      <rect x={w-16} y={h*.07} width={9} height={5} rx={2} fill="#fffde7" />
      <rect x={7}  y={h*.82} width={9} height={5} rx={2} fill="#e74c3c" />
      <rect x={w-16} y={h*.82} width={9} height={5} rx={2} fill="#e74c3c" />
      <rect x={0} y={h*.17} width={9} height={14} rx={3} fill="#222" />
      <rect x={w-9} y={h*.17} width={9} height={14} rx={3} fill="#222" />
      <rect x={0} y={h*.55} width={9} height={16} rx={3} fill="#222" />
      <rect x={w-9} y={h*.55} width={9} height={16} rx={3} fill="#222" />
    </svg>
  );
}

function SvgDelivery({ w, h }: { w: number; h: number }) {
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <ellipse cx={w/2} cy={h-3} rx={w/2-2} ry={7} fill="rgba(0,0,0,.33)" />
      <rect x={3} y={h*.08} width={w-6} height={h*.82} rx={6} fill="#e67e22" />
      <rect x={5} y={h*.08} width={w-10} height={h*.25} rx={5} fill="#2c3e50" />
      <text x={w/2} y={h*.54} textAnchor="middle" fontSize={8} fontWeight="bold" fill="white" fontFamily="sans-serif">iN</text>
      <text x={w/2} y={h*.65} textAnchor="middle" fontSize={8} fontWeight="bold" fill="white" fontFamily="sans-serif">OUT</text>
      <rect x={8} y={h*.11} width={w-16} height={h*.14} rx={3} fill="#a8d8ea" opacity={.6} />
      <rect x={6}  y={h*.06} width={10} height={5} rx={2} fill="#fffde7" />
      <rect x={w-16} y={h*.06} width={10} height={5} rx={2} fill="#fffde7" />
      <rect x={6}  y={h*.84} width={10} height={5} rx={2} fill="#e74c3c" />
      <rect x={w-16} y={h*.84} width={10} height={5} rx={2} fill="#e74c3c" />
      <rect x={0} y={h*.15} width={8} height={14} rx={3} fill="#222" />
      <rect x={w-8} y={h*.15} width={8} height={14} rx={3} fill="#222" />
      <rect x={0} y={h*.62} width={8} height={16} rx={3} fill="#222" />
      <rect x={w-8} y={h*.62} width={8} height={16} rx={3} fill="#222" />
    </svg>
  );
}

function SvgBus({ w, h }: { w: number; h: number }) {
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <ellipse cx={w/2} cy={h-3} rx={w/2-2} ry={7} fill="rgba(0,0,0,.33)" />
      <rect x={3} y={h*.05} width={w-6} height={h*.88} rx={5} fill="#f1c40f" />
      <rect x={8} y={h*.12} width={w-16} height={h*.14} rx={2} fill="#a8d8ea" opacity={.65} />
      <rect x={8} y={h*.32} width={w-16} height={h*.12} rx={2} fill="#a8d8ea" opacity={.5} />
      <rect x={8} y={h*.5}  width={w-16} height={h*.12} rx={2} fill="#a8d8ea" opacity={.38} />
      <rect x={6}  y={h*.03} width={10} height={5} rx={2} fill="#fffde7" />
      <rect x={w-16} y={h*.03} width={10} height={5} rx={2} fill="#fffde7" />
      <rect x={6}  y={h*.87} width={10} height={5} rx={2} fill="#e74c3c" />
      <rect x={w-16} y={h*.87} width={10} height={5} rx={2} fill="#e74c3c" />
      <rect x={0} y={h*.12} width={8} height={15} rx={3} fill="#222" />
      <rect x={w-8} y={h*.12} width={8} height={15} rx={3} fill="#222" />
      <rect x={0} y={h*.55} width={8} height={15} rx={3} fill="#222" />
      <rect x={w-8} y={h*.55} width={8} height={15} rx={3} fill="#222" />
    </svg>
  );
}

function CarSvg({ car }: { car: CarDef }) {
  if (car.type === "sedan")    return <SvgSedan    color={car.color} w={car.w} h={car.h} />;
  if (car.type === "truck")    return <SvgTruck    color={car.color} w={car.w} h={car.h} />;
  if (car.type === "delivery") return <SvgDelivery w={car.w} h={car.h} />;
  return <SvgBus w={car.w} h={car.h} />;
}

// ─── Themed obstacle SVGs ─────────────────────────────────────────────────────

function SvgLavaBall({ w, h }: { w: number; h: number }) {
  const id = `lg_${w}`;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <defs>
        <radialGradient id={id} cx="38%" cy="35%">
          <stop offset="0%" stopColor="#fff176" />
          <stop offset="35%" stopColor="#ff6d00" />
          <stop offset="100%" stopColor="#b71c1c" />
        </radialGradient>
      </defs>
      <ellipse cx={w/2} cy={h-4} rx={w/2-3} ry={4} fill="rgba(0,0,0,.3)" />
      <circle cx={w/2} cy={h/2-2} r={w/2-5} fill={`url(#${id})`} />
      {/* Flame tips */}
      <path d={`M${w/2-9} ${h/2-6} Q${w/2} ${h/2-22} ${w/2+9} ${h/2-6}`} fill="#ff6d00" opacity={.75} />
      <path d={`M${w/2-5} ${h/2-8} Q${w/2} ${h/2-18} ${w/2+5} ${h/2-8}`} fill="#fff176" opacity={.55} />
      {/* Cracks */}
      <path d={`M${w/2-4} ${h/2-2} L${w/2} ${h/2+4} L${w/2+5} ${h/2-1}`} stroke="#ff1744" strokeWidth={1.2} fill="none" opacity={.7} />
    </svg>
  );
}

function SvgAsteroid({ w, h }: { w: number; h: number }) {
  const cx = w/2, cy = h/2;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <ellipse cx={cx} cy={h-3} rx={w/2-4} ry={4} fill="rgba(0,0,0,.25)" />
      <polygon
        points={`${cx},${cy-h*.42} ${cx+w*.38},${cy-h*.12} ${cx+w*.42},${cy+h*.28} ${cx+w*.1},${cy+h*.42} ${cx-w*.28},${cy+h*.38} ${cx-w*.42},${cy} ${cx-w*.2},${cy-h*.32}`}
        fill="#6d4c41" stroke="#4e342e" strokeWidth={1.5}
      />
      {/* Craters */}
      <circle cx={cx-4} cy={cy-5} r={4} fill="#4e342e" opacity={.7} />
      <circle cx={cx+6} cy={cy+5} r={3} fill="#4e342e" opacity={.6} />
      <circle cx={cx-2} cy={cy+8} r={2.5} fill="#4e342e" opacity={.5} />
      {/* Highlight */}
      <ellipse cx={cx-5} cy={cy-8} rx={5} ry={3} fill="#a1887f" opacity={.35} transform={`rotate(-20 ${cx-5} ${cy-8})`} />
    </svg>
  );
}

function SvgShark({ w, h }: { w: number; h: number }) {
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      {/* Shadow */}
      <ellipse cx={w/2} cy={h-3} rx={w/2-3} ry={4} fill="rgba(0,0,0,.25)" />
      {/* Body */}
      <ellipse cx={w/2} cy={h*.55} rx={w*.42} ry={h*.2} fill="#546e7a" />
      {/* Belly */}
      <ellipse cx={w/2} cy={h*.6} rx={w*.3} ry={h*.12} fill="#eceff1" />
      {/* Dorsal fin */}
      <polygon points={`${w/2} ${h*.2} ${w/2+14} ${h*.48} ${w/2-8} ${h*.48}`} fill="#546e7a" />
      {/* Tail */}
      <path d={`M${w*.12},${h*.52} L${w*.04},${h*.3} L${w*.18},${h*.5} L${w*.04},${h*.72} Z`} fill="#546e7a" />
      {/* Pectoral fins */}
      <path d={`M${w*.4},${h*.6} L${w*.25},${h*.72} L${w*.42},${h*.68} Z`} fill="#546e7a" />
      {/* Eye */}
      <circle cx={w*.72} cy={h*.5} r={4} fill="white" />
      <circle cx={w*.73} cy={h*.5} r={2} fill="#1a1a1a" />
      <circle cx={w*.74} cy={h*.49} r={.8} fill="white" />
      {/* Teeth */}
      {[0,1,2,3].map(i => (
        <path key={i} d={`M${w*.6+i*5} ${h*.61} L${w*.625+i*5} ${h*.67} L${w*.65+i*5} ${h*.61}`}
          fill="white" stroke="#ccc" strokeWidth={.5} />
      ))}
    </svg>
  );
}

function SvgSnowplow({ w, h }: { w: number; h: number }) {
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <ellipse cx={w/2} cy={h-3} rx={w/2-2} ry={5} fill="rgba(0,0,0,.22)" />
      {/* Plow blade */}
      <path d={`M${w*.06},${h*.45} L${w*.94},${h*.45} L${w*.98},${h*.35} L${w*.02},${h*.35} Z`} fill="#e0e0e0" stroke="#bdbdbd" strokeWidth={1} />
      {/* Body */}
      <rect x={4} y={h*.4} width={w-8} height={h*.5} rx={5} fill="#f57f17" />
      {/* Cabin */}
      <rect x={7} y={h*.12} width={w-14} height={h*.32} rx={5} fill="#e65100" />
      {/* Window */}
      <rect x={10} y={h*.16} width={w-20} height={h*.16} rx={3} fill="#b3e5fc" opacity={.85} />
      {/* Warning stripes on body */}
      {[0,1,2].map(i => (
        <rect key={i} x={8+i*14} y={h*.41} width={7} height={h*.48} rx={1}
          fill="black" opacity={.15} />
      ))}
      {/* Lights */}
      <rect x={6} y={h*.08} width={9} height={6} rx={2} fill="#fffde7" />
      <rect x={w-15} y={h*.08} width={9} height={6} rx={2} fill="#fffde7" />
      <rect x={6} y={h*.8} width={9} height={5} rx={2} fill="#e74c3c" />
      <rect x={w-15} y={h*.8} width={9} height={5} rx={2} fill="#e74c3c" />
      {/* Wheels */}
      {[h*.28, h*.58].map((y,i) => (
        <g key={i}>
          <rect x={-1} y={y} width={10} height={16} rx={4} fill="#212121" />
          <rect x={w-9} y={y} width={10} height={16} rx={4} fill="#212121" />
        </g>
      ))}
    </svg>
  );
}

function SvgJeep({ w, h }: { w: number; h: number }) {
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <ellipse cx={w/2} cy={h-3} rx={w/2-2} ry={5} fill="rgba(0,0,0,.28)" />
      {/* Mudflaps / skid plate */}
      <rect x={2} y={h*.78} width={w-4} height={h*.12} rx={3} fill="#2e4a1a" />
      {/* Body */}
      <rect x={3} y={h*.3} width={w-6} height={h*.55} rx={5} fill="#558b2f" />
      {/* Cabin / roll cage */}
      <rect x={6} y={h*.1} width={w-12} height={h*.28} rx={4} fill="#33691e" />
      {/* Window */}
      <rect x={9} y={h*.14} width={w-18} height={h*.14} rx={2} fill="#a8d8ea" opacity={.65} />
      {/* Roof rack */}
      <rect x={8} y={h*.08} width={w-16} height={4} rx={2} fill="#2e4a1a" />
      {/* Cargo / jerry can shape */}
      <rect x={w*.7} y={h*.32} width={8} height={12} rx={2} fill="#1b5e20" />
      {/* Lights */}
      <rect x={5} y={h*.07} width={9} height={5} rx={2} fill="#fffde7" />
      <rect x={w-14} y={h*.07} width={9} height={5} rx={2} fill="#fffde7" />
      <rect x={5} y={h*.78} width={9} height={5} rx={2} fill="#e74c3c" />
      <rect x={w-14} y={h*.78} width={9} height={5} rx={2} fill="#e74c3c" />
      {/* Big off-road wheels */}
      {[h*.25, h*.57].map((y,i) => (
        <g key={i}>
          <rect x={-3} y={y} width={12} height={18} rx={5} fill="#1a1a1a" />
          <rect x={w-9} y={y} width={12} height={18} rx={5} fill="#1a1a1a" />
          <rect x={-1} y={y+3} width={8} height={12} rx={3} fill="#333" />
          <rect x={w-7} y={y+3} width={8} height={12} rx={3} fill="#333" />
        </g>
      ))}
    </svg>
  );
}

function SvgHighwayCar({ color, w, h }: { color: string; w: number; h: number }) {
  // Sporty highway car — sleeker profile
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <ellipse cx={w/2} cy={h-3} rx={w/2-2} ry={4} fill="rgba(0,0,0,.28)" />
      {/* Low body */}
      <rect x={3} y={h*.35} width={w-6} height={h*.52} rx={4} fill={color} />
      {/* Low sleek roof */}
      <path d={`M${w*.15},${h*.35} Q${w*.3},${h*.1} ${w*.7},${h*.1} Q${w*.85},${h*.35} ${w*.85},${h*.35} Z`} fill={color} opacity={.9} />
      {/* Windshield */}
      <path d={`M${w*.18},${h*.34} Q${w*.33},${h*.14} ${w*.65},${h*.14} Q${w*.78},${h*.34} ${w*.78},${h*.34} Z`} fill="#a8d8ea" opacity={.75} />
      {/* Spoiler */}
      <rect x={w*.68} y={h*.28} width={w*.2} height={3} rx={1} fill={color} />
      {/* Racing stripe */}
      <rect x={w*.1} y={h*.42} width={w*.8} height={3} rx={1} fill="rgba(255,255,255,.2)" />
      {/* Lights */}
      <rect x={4} y={h*.22} width={9} height={4} rx={2} fill="#fffde7" />
      <rect x={w-13} y={h*.22} width={9} height={4} rx={2} fill="#fffde7" />
      <rect x={4} y={h*.76} width={9} height={4} rx={2} fill="#e74c3c" />
      <rect x={w-13} y={h*.76} width={9} height={4} rx={2} fill="#e74c3c" />
      {/* Wheels */}
      {[h*.32, h*.6].map((y,i) => (
        <g key={i}>
          <rect x={0} y={y} width={8} height={13} rx={3} fill="#111" />
          <rect x={w-8} y={y} width={8} height={13} rx={3} fill="#111" />
        </g>
      ))}
    </svg>
  );
}

type MapTheme = {
  obstacleType: string;
  roadColor: string;
  roadColorPast: string;
  startGradient: string;
};

const DEFAULT_MAP_THEME: MapTheme = {
  obstacleType: "cars",
  roadColor: "#8B8B7A",
  roadColorPast: "#6b6b5a",
  startGradient: "linear-gradient(90deg,#3a6b20 0%,#4a7c2f 60%,#5a8c3f 100%)",
};

function ThemedObstacleSvg({ car, mapTheme }: { car: CarDef; mapTheme: MapTheme }) {
  const t = mapTheme.obstacleType;

  if (t === "lava")         return <SvgLavaBall w={car.w} h={car.h} />;
  if (t === "asteroids")    return <SvgAsteroid  w={car.w} h={car.h} />;
  if (t === "sharks")       return <SvgShark     w={car.w} h={car.h} />;
  if (t === "snowplows")    return <SvgSnowplow  w={car.w} h={car.h} />;
  if (t === "jeeps")        return <SvgJeep      w={car.w} h={car.h} />;
  if (t === "highway_cars") return <SvgHighwayCar color={car.color} w={car.w} h={car.h} />;
  // default cars
  return <CarSvg car={car} />;
}

// ─── Barrier SVG ──────────────────────────────────────────────────────────────

function BarrierSvg() {
  return (
    <svg width={86} height={52} viewBox="0 0 86 52">
      <rect x={8}  y={20} width={70} height={18} rx={4} fill="#F5A623" />
      {[0,1,2,3,4].map(i => (
        <line key={i} x1={10+i*15} y1={20} x2={4+i*15} y2={38}
              stroke="#1a1a1a" strokeWidth={7} />
      ))}
      <rect x={8} y={20} width={70} height={18} rx={4}
            fill="none" stroke="#F5A623" strokeWidth={2} />
      <rect x={12} y={12} width={9} height={28} rx={3} fill="#bdc3c7" />
      <rect x={65} y={12} width={9} height={28} rx={3} fill="#bdc3c7" />
    </svg>
  );
}

// ─── Chicken SVG ──────────────────────────────────────────────────────────────

interface ChickenSkinProps {
  bodyColor?: string;
  combColor?: string;
  accessory?: string;
}

function ChickenSvg({ bodyColor = "white", combColor = "#e74c3c", accessory }: ChickenSkinProps) {
  const isWhite = bodyColor === "white";
  const wingColor = isWhite ? "#f0f0f0" : bodyColor;
  const strokeColor = isWhite ? "#e0e0e0" : bodyColor;

  return (
    <svg width={64} height={72} viewBox="0 0 64 72">
      <ellipse cx={32} cy={68} rx={17} ry={5} fill="rgba(0,0,0,.18)" />
      {/* Body */}
      <ellipse cx={34} cy={46} rx={20} ry={18} fill={bodyColor} stroke={strokeColor} strokeWidth={1} />
      {/* Wings */}
      <ellipse cx={20} cy={47} rx={9} ry={7}  fill={wingColor} transform="rotate(-15 20 47)" />
      <ellipse cx={48} cy={47} rx={9} ry={7}  fill={wingColor} transform="rotate(15 48 47)" />
      {/* Tail */}
      <ellipse cx={52} cy={52} rx={7} ry={5}  fill={bodyColor} transform="rotate(30 52 52)" />
      {/* Head */}
      <circle cx={28} cy={24} r={16} fill={bodyColor} stroke={strokeColor} strokeWidth={1} />
      {/* Comb */}
      <path d="M22 12 Q24 5 26 10 Q28 3 30 9 Q32 2 34 8 Q34 13 28 15Z" fill={combColor} />
      {/* Wattle */}
      <ellipse cx={24} cy={30} rx={4} ry={5} fill={combColor} />
      {/* Eye */}
      <circle cx={32} cy={22} r={4}   fill="white" />
      <circle cx={33} cy={21} r={2.5} fill="#2c3e50" />
      <circle cx={34} cy={20} r={1}   fill="white" />
      {/* Beak */}
      <path d="M37 25 L45 26 L37 28Z" fill="#f39c12" />
      {/* Feet */}
      <line x1={26} y1={62} x2={22} y2={70} stroke="#f39c12" strokeWidth={2.5} strokeLinecap="round"/>
      <line x1={22} y1={70} x2={18} y2={70} stroke="#f39c12" strokeWidth={2}   strokeLinecap="round"/>
      <line x1={22} y1={70} x2={22} y2={74} stroke="#f39c12" strokeWidth={2}   strokeLinecap="round"/>
      <line x1={36} y1={62} x2={40} y2={70} stroke="#f39c12" strokeWidth={2.5} strokeLinecap="round"/>
      <line x1={40} y1={70} x2={44} y2={70} stroke="#f39c12" strokeWidth={2}   strokeLinecap="round"/>
      <line x1={40} y1={70} x2={40} y2={74} stroke="#f39c12" strokeWidth={2}   strokeLinecap="round"/>
      {/* Accessories */}
      {accessory === "headband" && (
        <rect x={14} y={16} width={28} height={5} rx={2} fill="#e74c3c" opacity={0.9} />
      )}
      {accessory === "helmet" && (
        <>
          <ellipse cx={28} cy={18} rx={17} ry={14} fill="none" stroke="#94a3b8" strokeWidth={3} />
          <ellipse cx={28} cy={18} rx={14} ry={11} fill="rgba(147,210,255,0.15)" />
        </>
      )}
      {accessory === "visor" && (
        <rect x={16} y={18} width={22} height={8} rx={3} fill="#3b82f6" opacity={0.7} />
      )}
      {accessory === "cape" && (
        <path d="M14 38 Q8 50 14 58 Q28 52 42 58 Q48 50 50 38 Q40 44 28 44 Q18 44 14 38Z"
          fill="#7c3aed" opacity={0.85} />
      )}
      {accessory === "fire" && (
        <>
          <path d="M18 12 Q22 2 26 8 Q28 0 32 6 Q36-2 38 8 Q34 14 28 16 Q22 14 18 12Z"
            fill={combColor} opacity={0.85} />
          <path d="M22 12 Q25 5 28 9 Q31 3 34 9 Q32 13 28 15 Q24 13 22 12Z"
            fill="#fbbf24" opacity={0.7} />
        </>
      )}
    </svg>
  );
}

// ─── Fake wins fallback ───────────────────────────────────────────────────────

const FAKE_WINS = [
  { id:"f1", username:"KaraKuş88",  avatar:"🦅", payout:3420,  multiplier:5.53  },
  { id:"f2", username:"TavukKral",  avatar:"👑", payout:12500, multiplier:12.5  },
  { id:"f3", username:"YıldızAvcı", avatar:"⭐", payout:8200,  multiplier:8.2   },
  { id:"f4", username:"GüçlüAslan", avatar:"🦁", payout:18000, multiplier:18    },
  { id:"f5", username:"HızlıBurak", avatar:"💨", payout:1728,  multiplier:3.45  },
  { id:"f6", username:"ZenginFaruk",avatar:"💰", payout:26500, multiplier:26.5  },
  { id:"f7", username:"ŞansliMert", avatar:"🍀", payout:5530,  multiplier:5.53  },
  { id:"f8", username:"AltınElin",  avatar:"✨", payout:38000, multiplier:38    },
];

// ─── Sub-components ───────────────────────────────────────────────────────────

function LiveTicker() {
  const wins = useMemo(() => {
    const src = FAKE_WINS.slice(0, 16);
    return [...src, ...src]; // duplicate for seamless loop
  }, []);

  return (
    <div style={{
      overflow:"hidden", flex:1,
      maskImage:"linear-gradient(90deg,transparent,black 6%,black 94%,transparent)",
      WebkitMaskImage:"linear-gradient(90deg,transparent,black 6%,black 94%,transparent)",
    }}>
      <div style={{
        display:"flex", gap:28, whiteSpace:"nowrap",
        animation:"crTicker 32s linear infinite",
        width:"max-content",
      }}>
        {wins.map((w,i) => (
          <span key={`${w.id}_${i}`} style={{
            display:"inline-flex", alignItems:"center", gap:5,
            fontSize:13, fontFamily:"Inter,sans-serif",
          }}>
            <span>{w.avatar}</span>
            <span style={{color:"#86efac"}}>{w.username}</span>
            <span style={{color:"#4ade80",fontFamily:"JetBrains Mono,monospace",fontWeight:700}}>
              +{w.payout.toLocaleString("tr-TR")}
            </span>
            <span style={{color:"#22c55e",opacity:.7}}>({w.multiplier.toFixed(2)}x)</span>
          </span>
        ))}
      </div>
    </div>
  );
}

// Lane component — memoised so only the changed lane re-renders
interface LaneProps {
  idx: number;
  currentLane: number;
  gameActive: boolean;
  phase: GamePhase;
  safeWindowOpen: boolean;
  mapTheme: MapTheme;
}
const LaneCell = ({ idx, currentLane, gameActive, phase, safeWindowOpen, mapTheme }: LaneProps) => {
  const isCurrent = idx === currentLane;
  const isPast    = idx > 0 && idx < currentLane;
  const isFuture  = idx > currentLane;
  const isStart   = idx === 0;
  const mult      = MULTIPLIERS[idx] ?? 0;
  const durMs     = idx > 0 ? laneDurationMs(idx) : 0;
  const cars      = useMemo(() => idx > 0 ? carsForLane(idx) : [], [idx]);

  if (isStart) {
    return (
      <div style={{
        width:LANE_WIDTH, height:ROAD_HEIGHT, flexShrink:0,
        background: mapTheme.startGradient,
        borderRight:"3px solid rgba(255,255,255,.25)",
        position:"relative", display:"flex",
        alignItems:"flex-end", justifyContent:"center", paddingBottom:10,
      }}>
        <span style={{fontSize:10,color:"rgba(255,255,255,.5)",fontWeight:700,letterSpacing:2}}>START</span>
      </div>
    );
  }

  return (
    <div style={{
      width:LANE_WIDTH, height:ROAD_HEIGHT, flexShrink:0,
      background: isPast ? mapTheme.roadColorPast : mapTheme.roadColor,
      borderLeft:"2px dashed rgba(255,255,255,.22)",
      position:"relative", overflow:"hidden",
    }}>
      {/* dim overlay for passed lanes */}
      {isPast && <div style={{position:"absolute",inset:0,background:"rgba(0,0,0,.3)",zIndex:2}} />}

      {/* Obstacles (active lanes move, passed lanes stop at the barrier) */}
      {gameActive && !isPast && cars.map((car,i) => (
        <div key={i} style={{
          position:"absolute",
          left:(LANE_WIDTH - car.w)/2,
          top:0,
          width:car.w, height:car.h,
          animation:`crCar${car.dir==="down"?"Down":"Up"} ${durMs}ms linear infinite`,
          animationDelay:`${-car.delay * durMs}ms`,
          zIndex:1,
        }}>
          <ThemedObstacleSvg car={car} mapTheme={mapTheme} />
        </div>
      ))}
      {isPast && cars.length > 0 && (
        <div style={{
          position:"absolute",
          left: LANE_WIDTH - 52,
          top: ROAD_HEIGHT / 2 - cars[0]!.h / 2,
          width: cars[0]!.w,
          height: cars[0]!.h,
          zIndex: 4,
          opacity: 0.82,
          filter: "saturate(0.65)",
        }}>
          <ThemedObstacleSvg car={{ ...cars[0]!, dir: "down" }} mapTheme={mapTheme} />
        </div>
      )}

      {/* Safe-window pulse ring on current lane */}
      {isCurrent && phase==="active" && safeWindowOpen && (
        <div style={{
          position:"absolute",inset:0,
          border:"2px solid rgba(52,211,153,.55)",
          animation:"crSafe 1.1s ease-in-out infinite",
          zIndex:3, pointerEvents:"none",
        }}/>
      )}

      {/* Barrier behind chicken */}
      {isPast && (
        <div style={{
          position:"absolute",
          bottom: ROAD_HEIGHT/2 - 26,
          left: LANE_WIDTH - 44,
          zIndex:6,
        }}>
          <BarrierSvg />
        </div>
      )}

      {/* Multiplier badge — future lane */}
      {isFuture && (
        <div style={{
          position:"absolute",
          bottom: ROAD_HEIGHT/2 + 8,
          left:"50%", transform:"translateX(-50%)",
          zIndex:4,
          background:"#1a1a2e",
          borderRadius:"50%",
          width:58, height:58,
          display:"flex", alignItems:"center", justifyContent:"center",
          border:"2px solid rgba(148,163,184,.28)",
          boxShadow:"0 2px 8px rgba(0,0,0,.45)",
        }}>
          <span style={{
            color:"#94A3B8",
            fontSize: mult>=100 ? 9 : mult>=10 ? 10 : 11,
            fontFamily:"Cinzel,serif", fontWeight:700,
            textAlign:"center", lineHeight:1.1,
          }}>
            {mult>=100 ? mult.toFixed(0) : mult.toFixed(2)}x
          </span>
        </div>
      )}

      {/* Current lane badge */}
      {isCurrent && currentLane>0 && (
        <div style={{
          position:"absolute",
          bottom: ROAD_HEIGHT/2 + 8,
          left:"50%", transform:"translateX(-50%)",
          zIndex:4,
          background:"#1e3a8a",
          borderRadius:"50%",
          width:62, height:62,
          display:"flex", alignItems:"center", justifyContent:"center",
          border:"2px solid rgba(147,197,253,.5)",
          boxShadow:"0 0 18px rgba(59,130,246,.45)",
          animation:"crBadge 1.6s ease-in-out infinite",
        }}>
          <span style={{
            color:"white",
            fontSize: mult>=100 ? 9 : mult>=10 ? 10 : 11,
            fontFamily:"Cinzel,serif", fontWeight:700,
            textAlign:"center", lineHeight:1.1,
          }}>
            {mult>=100 ? mult.toFixed(0) : mult.toFixed(2)}x
          </span>
        </div>
      )}
    </div>
  );
};

// ─── Stats + History panels ───────────────────────────────────────────────────

function StatsPanel({ userId: _userId }: { userId: string }) {
  const rows = [
    { label:"Oyun",         val: "47" },
    { label:"En İyi Şerit", val: "8" },
    { label:"En İyi Çarpan",val: "4.20x" },
    { label:"Toplam Kazanç",val: "12.500 🪙" },
  ];
  return (
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
      {rows.map(r => (
        <div key={r.label} style={{
          background:"rgba(255,255,255,.05)", borderRadius:10,
          padding:"8px 12px", border:"1px solid rgba(255,255,255,.07)",
        }}>
          <div style={{fontSize:10,color:"#94a3b8",marginBottom:2}}>{r.label}</div>
          <div style={{fontSize:13,fontWeight:700,color:"#e2e8f0",fontFamily:"JetBrains Mono,monospace"}}>{r.val}</div>
        </div>
      ))}
    </div>
  );
}

const MOCK_HISTORY = [
  { id: '1', status: 'cashed_out', cashOutLane: 5, cashOutMultiplier: 2.10, betAmount: 200, payout: 420 },
  { id: '2', status: 'dead', cashOutLane: 0, cashOutMultiplier: 0, betAmount: 100, payout: 0 },
  { id: '3', status: 'cashed_out', cashOutLane: 3, cashOutMultiplier: 1.50, betAmount: 150, payout: 225 },
];

function HistoryPanel({ userId: _userId }: { userId: string }) {
  return (
    <div style={{display:"flex",flexDirection:"column",gap:4,maxHeight:200,overflowY:"auto"}}>
      {MOCK_HISTORY.map(g => (
        <div key={g.id} style={{
          display:"flex", alignItems:"center", justifyContent:"space-between",
          background:"rgba(255,255,255,.04)", borderRadius:8, padding:"5px 10px",
          border:`1px solid ${g.status==="cashed_out"?"rgba(74,222,128,.2)":"rgba(239,68,68,.2)"}`,
        }}>
          <div style={{display:"flex",alignItems:"center",gap:8}}>
            <span style={{fontSize:13}}>{g.status==="cashed_out"?"✅":"💀"}</span>
            <div>
              <div style={{fontSize:12,color:"#cbd5e1"}}>
                {g.status==="cashed_out" ? `Şerit ${g.cashOutLane} · ${g.cashOutMultiplier.toFixed(2)}x` : "Ezildi"}
              </div>
              <div style={{fontSize:10,color:"#64748b"}}>Bahis: {g.betAmount.toLocaleString("tr-TR")} 🪙</div>
            </div>
          </div>
          <div style={{fontSize:13,fontWeight:700,fontFamily:"JetBrains Mono,monospace",color:g.status==="cashed_out"?"#4ade80":"#f87171"}}>
            {g.status==="cashed_out" ? `+${g.payout.toLocaleString("tr-TR")}` : `-${g.betAmount.toLocaleString("tr-TR")}`}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function ChickenRoadPage() {
  const { user, updateCoins, addXP, recordGame } = useAuthStore();
  const { equipped } = useCosmeticsStore();

  // ── Core state ────────────────────────────────────────────────────────
  const [phase, setPhase]           = useState<GamePhase>("idle");
  const [gameId, setGameId]         = useState<string | null>(null);
  const [lane, setLane]             = useState(0);
  const [bet, setBet]               = useState(100);
  const [autoAt, setAutoAt]         = useState<number | "">("");
  const [isMoving, setIsMoving]     = useState(false);
  const [chickAnim, setChickAnim]   = useState<ChickAnim>("idle");

  // ── Overlay / particle state ──────────────────────────────────────────
  const [deathVisible,   setDeathVisible]   = useState(false);
  const [cashVisible,    setCashVisible]    = useState(false);
  const [cashAmt,        setCashAmt]        = useState(0);
  const [cashMult,       setCashMult]       = useState(0);
  const [feathers,       setFeathers]       = useState<{id:number;dx:number;dy:number;rot:number}[]>([]);
  const [featherT,       setFeatherT]       = useState(0);
  const [showCoins,      setShowCoins]      = useState(false);

  // ── Collapsible panels ────────────────────────────────────────────────
  const [showStats,   setShowStats]   = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [tickNow, setTickNow] = useState(() => Date.now());
  const [startError, setStartError]   = useState<string | null>(null);
  const [isStarting, setIsStarting]   = useState(false);

  const moveLock = useRef(false);
  const featherTimer = useRef<ReturnType<typeof setInterval>|null>(null);

  // No server-side game recovery in demo mode

  useEffect(() => {
    if (phase !== "active") return;
    const t = setInterval(() => setTickNow(Date.now()), 80);
    return () => clearInterval(t);
  }, [phase]);

  // ── Derived ───────────────────────────────────────────────────────────
  const curMult   = MULTIPLIERS[lane] ?? 0;
  const curPayout = lane > 0 ? Math.floor(bet * curMult) : 0;
  // viewport scroll: keep chicken visually at CHICKEN_VIEWPORT_LANE slot
  const scrollX   = Math.max(0, lane - CHICKEN_VIEWPORT_LANE) * LANE_WIDTH;
  const chickLeft = Math.min(lane, CHICKEN_VIEWPORT_LANE) * LANE_WIDTH + (LANE_WIDTH - 64) / 2;
  const nextLane = Math.min(TOTAL_LANES - 1, lane + 1);
  const canMoveNow = phase === "active" && lane < 15 && isLaneWindowOpen(nextLane, tickNow);

  // ── Death animation ───────────────────────────────────────────────────
  const triggerDeath = useCallback(() => {
    setChickAnim("dead");
    const f = Array.from({length:8},(_,i)=>({
      id:i,
      dx: Math.cos(i/8*Math.PI*2)*85,
      dy: Math.sin(i/8*Math.PI*2)*65 - 18,
      rot: Math.random()*360,
    }));
    setFeathers(f);
    setFeatherT(0);
    let t=0;
    featherTimer.current = setInterval(()=>{
      t+=30; setFeatherT(t);
      if(t>=900){ clearInterval(featherTimer.current!); setFeathers([]); }
    },30);
    setDeathVisible(true);
    setTimeout(()=>{ setDeathVisible(false); setChickAnim("idle"); setPhase("dead"); },1500);
  },[]);

  // ── Cash-out animation ────────────────────────────────────────────────
  const triggerCashOut = useCallback((amt:number, mult:number)=>{
    setCashAmt(amt); setCashMult(mult);
    setChickAnim("happy");
    setCashVisible(true);
    setShowCoins(true);
    setTimeout(()=>{ setCashVisible(false); setShowCoins(false); setChickAnim("idle"); setPhase("cashed_out"); },2100);
  },[]);

  // ── Keyboard ──────────────────────────────────────────────────────────
  useEffect(()=>{
    const onKey=(e:KeyboardEvent)=>{
      if((e.code==="Space"||e.code==="ArrowRight") && phase==="active" && !moveLock.current){
        e.preventDefault();
        void handleMove();
      }
    };
    window.addEventListener("keydown",onKey);
    return ()=>window.removeEventListener("keydown",onKey);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[phase, gameId, lane]);

  const clampedBet = useMemo(() => {
    const raw = Number(bet);
    if (!Number.isFinite(raw)) return CHICKEN_MIN_BET;
    const stepped = Math.round(raw / 25) * 25;
    return Math.min(CHICKEN_MAX_BET, Math.max(CHICKEN_MIN_BET, stepped));
  }, [bet]);

  // ── Start ─────────────────────────────────────────────────────────────
  const handleStart = async () => {
    if (!user || phase !== "idle" || isStarting) return;
    const coins = Number(user.coins);
    if (!Number.isFinite(coins) || coins < clampedBet) {
      setStartError("Yetersiz bakiye");
      return;
    }
    setStartError(null);
    setIsStarting(true);
    await new Promise(r => setTimeout(r, 400));
    setGameId('mock-game-' + Date.now());
    setLane(0);
    setPhase("active");
    setChickAnim("idle");
    updateCoins(-clampedBet);
    if (clampedBet !== bet) setBet(clampedBet);
    setIsStarting(false);
  };

  // ── Move (client-side simulation) ─────────────────────────────────────
  const handleMove = useCallback(async ()=>{
    if(!user||!gameId||phase!=="active"||moveLock.current) return;
    moveLock.current=true;
    setIsMoving(true);
    setChickAnim("walk");
    await new Promise(r => setTimeout(r, 300));
    const newLane = lane + 1;
    // 20% chance of death per step, increasing with lane
    const deathChance = Math.min(0.05 + newLane * 0.015, 0.45);
    const dead = Math.random() < deathChance;
    setLane(newLane);
    if(dead){
      recordGame(false); addXP(10);
      triggerDeath();
    } else {
      // Auto cash out check
      const mult = MULTIPLIERS[newLane] ?? 1;
      const autoVal = autoAt !== "" ? Number(autoAt) : undefined;
      if(autoVal && mult >= autoVal) {
        const payout = Math.floor(bet * mult);
        updateCoins(payout);
        addXP(newLane>=10?100:25);
        recordGame(true);
        triggerCashOut(payout, mult);
        setGameId(null);
      } else {
        setChickAnim("idle");
      }
    }
    setTimeout(()=>{ setIsMoving(false); moveLock.current=false; }, 650);
  },[user,gameId,phase,lane,autoAt,bet,updateCoins,addXP,recordGame,triggerDeath,triggerCashOut]);

  // ── Cash Out ──────────────────────────────────────────────────────────
  const handleCashOut = async ()=>{
    if(!user||!gameId||phase!=="active"||lane===0) return;
    const mult = MULTIPLIERS[lane] ?? 1;
    const payout = Math.floor(bet * mult);
    updateCoins(payout);
    addXP(lane>=10?100:25);
    recordGame(true);
    triggerCashOut(payout, mult);
    setGameId(null);
  };

  const handleReset = ()=>{
    setPhase("idle"); setLane(0); setGameId(null); setChickAnim("idle"); setStartError(null);
  };

  // Tekrar oyna
  const handlePlayAgain = async () => {
    if (!user || isStarting) return;
    handleReset();
    setTimeout(() => handleStart(), 100);
  };

  if(!user) return null;

  const chipDisabled = phase!=="idle";

  // Equipped chicken skin data
  const chickenSkin = (equipped as any)?.chicken?.previewData ?? {};
  const chickenBodyColor = chickenSkin.bodyColor ?? "white";
  const chickenCombColor = chickenSkin.combColor ?? "#e74c3c";
  const chickenAccessory = chickenSkin.accessory;

  // Equipped map theme
  const equippedMapData = (equipped as any)?.chicken_map?.previewData;
  const activeMapTheme: MapTheme = equippedMapData
    ? {
        obstacleType: equippedMapData.obstacleType ?? "cars",
        roadColor: equippedMapData.roadColor ?? DEFAULT_MAP_THEME.roadColor,
        roadColorPast: equippedMapData.roadColorPast ?? DEFAULT_MAP_THEME.roadColorPast,
        startGradient: equippedMapData.startGradient ?? DEFAULT_MAP_THEME.startGradient,
      }
    : DEFAULT_MAP_THEME;

  // ─────────────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────────────
  return (
    <AppShell title="Chicken Road">
      {/* ── Keyframes ── */}
      <style>{`
        @keyframes crCar { }
        @keyframes crCarDown {
          from { transform:translateY(-130px); }
          to   { transform:translateY(${ROAD_HEIGHT+130}px); }
        }
        @keyframes crCarUp {
          from { transform:translateY(${ROAD_HEIGHT+130}px) scaleY(-1); }
          to   { transform:translateY(-130px) scaleY(-1); }
        }
        @keyframes crBob {
          0%,100%{ transform:translateY(0); }
          50%    { transform:translateY(-5px); }
        }
        @keyframes crWalk {
          0%  { transform:translateX(0)   rotate(0deg);  }
          30% { transform:translateX(7px) rotate(-9deg); }
          70% { transform:translateX(-4px)rotate(5deg);  }
          100%{ transform:translateX(0)   rotate(0deg);  }
        }
        @keyframes crDead {
          0%  { transform:scaleY(1)    rotate(0deg);   }
          18% { transform:scaleY(.14)  rotate(180deg); }
          100%{ transform:scaleY(.14)  rotate(720deg); }
        }
        @keyframes crHappy {
          0%,100%{ transform:translateY(0)    rotate(0deg);   }
          25%    { transform:translateY(-20px) rotate(-12deg); }
          75%    { transform:translateY(-10px) rotate(12deg);  }
        }
        @keyframes crBadge {
          0%,100%{ box-shadow:0 0 16px rgba(59,130,246,.4); }
          50%    { box-shadow:0 0 28px rgba(59,130,246,.85);}
        }
        @keyframes crSafe {
          0%,100%{ opacity:.35; }
          50%    { opacity:1;   }
        }
        @keyframes crTicker {
          from{ transform:translateX(0); }
          to  { transform:translateX(-50%); }
        }
        @keyframes crRedFlash {
          0%  { opacity:.55; }
          100%{ opacity:0;   }
        }
        @keyframes crGreenFlash {
          0%  { opacity:.45; }
          80% { opacity:.25; }
          100%{ opacity:0;   }
        }
        @keyframes crSquashed {
          0%  { transform:translateY(-70px) scale(1);   opacity:0; }
          18% { opacity:1; }
          75% { transform:translateY(0)    scale(1);   opacity:1; }
          100%{ transform:translateY(8px)  scale(1);   opacity:0; }
        }
        @keyframes crCashFloat {
          0%  { transform:translateY(0)    scale(.8); opacity:0; }
          18% { opacity:1; transform:translateY(-12px) scale(1.12);}
          78% { transform:translateY(-65px)scale(1);  opacity:1; }
          100%{ transform:translateY(-85px)scale(.9); opacity:0; }
        }
        @keyframes crCoinBurst {
          0%  { transform:translate(0,0) scale(.5);            opacity:1; }
          100%{ transform:translate(var(--dx),var(--dy)) scale(1); opacity:0; }
        }
      `}</style>

      <div style={{display:"flex",flexDirection:"column",gap:14,maxWidth:920,margin:"0 auto"}}>

        {/* ── Top bar ───────────────────────────────────────────── */}
        <div style={{
          display:"flex",alignItems:"center",gap:14,
          background:"#0f172a",borderRadius:16,padding:"10px 18px",
          border:"1px solid rgba(255,255,255,.07)",
        }}>
          <div style={{display:"flex",alignItems:"center",gap:8,flexShrink:0}}>
            <span style={{fontSize:24}}>🐔</span>
            <span style={{
              fontFamily:"Cinzel,serif",fontWeight:700,fontSize:16,
              color:"#C9A84C",letterSpacing:".1em",
            }}>CHICKEN ROAD</span>
          </div>
          <LiveTicker />
          <div style={{
            flexShrink:0,
            background:"rgba(201,168,76,.12)",
            border:"1px solid rgba(201,168,76,.25)",
            borderRadius:10, padding:"6px 14px",
            display:"flex",alignItems:"center",gap:6,
          }}>
            <span>🪙</span>
            <span style={{
              fontFamily:"JetBrains Mono,monospace",fontWeight:700,
              color:"#C9A84C",fontSize:14,
            }}>
              {(user.coins).toLocaleString("tr-TR")}
            </span>
          </div>
        </div>

        {/* ── Game viewport ─────────────────────────────────────── */}
        <div style={{
          position:"relative",
          background:"#0a0e17",
          borderRadius:20,
          border:"1px solid rgba(255,255,255,.07)",
          overflow:"hidden",
        }}>
          {/* Road strip */}
          <div
            style={{
              height:ROAD_HEIGHT, overflow:"hidden",
              cursor: phase==="active"?"pointer":"default",
              userSelect:"none",
            }}
            onClick={()=>{ if(phase==="active"&&!moveLock.current) void handleMove(); }}
          >
            {/* Scrolling track */}
            <div style={{
              display:"flex", height:ROAD_HEIGHT,
              transform:`translateX(-${scrollX}px)`,
              transition:"transform .28s cubic-bezier(.4,0,.2,1)",
              width:`${LANE_WIDTH*TOTAL_LANES}px`,
            }}>
              {Array.from({length:TOTAL_LANES},(_,i)=>(
                <LaneCell
                  key={i}
                  idx={i}
                  currentLane={lane}
                  gameActive={phase==="active"}
                  phase={phase}
                  safeWindowOpen={canMoveNow}
                  mapTheme={activeMapTheme}
                />
              ))}
            </div>

            {/* Chicken */}
            <div style={{
              position:"absolute",
              left: chickLeft,
              top: ROAD_HEIGHT/2 - 36,
              width:64, height:72,
              transition:"left .28s cubic-bezier(.4,0,.2,1)",
              animation:
                chickAnim==="idle"  ? "crBob .85s ease-in-out infinite" :
                chickAnim==="walk"  ? "crWalk .38s ease-in-out" :
                chickAnim==="dead"  ? "crDead .85s ease-in-out forwards" :
                                      "crHappy .5s ease-in-out 3",
              zIndex:10, pointerEvents:"none",
              transformOrigin:"center bottom",
            }}>
              <ChickenSvg bodyColor={chickenBodyColor} combColor={chickenCombColor} accessory={chickenAccessory} />
              {/* Multiplier badge under chicken */}
              {phase==="active" && lane>0 && (
                <div style={{
                  position:"absolute", bottom:-28, left:"50%",
                  transform:"translateX(-50%)",
                  background:"#1e3a8a", borderRadius:20,
                  padding:"2px 10px", whiteSpace:"nowrap",
                  border:"1px solid rgba(147,197,253,.4)",
                  boxShadow:"0 2px 8px rgba(0,0,0,.5)",
                }}>
                  <span style={{
                    fontFamily:"Cinzel,serif",fontWeight:700,fontSize:12,color:"white",
                  }}>{curMult.toFixed(2)}x</span>
                </div>
              )}
            </div>

            {/* Feather particles */}
            {feathers.map(f=>{
              const t = featherT/800;
              const x = chickLeft + 32 + f.dx*t;
              const y = ROAD_HEIGHT/2-36+36 + f.dy*t + 70*t*t;
              return (
                <div key={f.id} style={{
                  position:"absolute", left:x, top:y,
                  opacity:Math.max(0,1-t*1.2),
                  transform:`rotate(${f.rot+t*360}deg)`,
                  pointerEvents:"none", zIndex:15,
                }}>
                  <svg width={11} height={17} viewBox="0 0 11 17">
                    <ellipse cx={5.5} cy={8.5} rx={4.5} ry={7.5} fill="white" opacity={.88}/>
                    <line x1={5.5} y1={0} x2={5.5} y2={17} stroke="#ddd" strokeWidth={1}/>
                  </svg>
                </div>
              );
            })}

            {/* Coin burst */}
            {showCoins && (
              <div style={{
                position:"absolute",
                left: chickLeft+32, top: ROAD_HEIGHT/2-36+36,
                zIndex:20, pointerEvents:"none",
              }}>
                {Array.from({length:12},(_,i)=>{
                  const angle = i/12*Math.PI*2;
                  const dist  = 55+Math.random()*35;
                  return (
                    <div key={i} style={{
                      position:"absolute",fontSize:16,
                      animation:"crCoinBurst .85s ease-out forwards",
                      animationDelay:`${i*28}ms`,
                      "--dx":`${Math.cos(angle)*dist}px`,
                      "--dy":`${Math.sin(angle)*dist-38}px`,
                    } as React.CSSProperties}>🪙</div>
                  );
                })}
              </div>
            )}

            {/* Death overlay */}
            {deathVisible && (
              <div style={{
                position:"absolute",inset:0,
                background:"rgba(239,68,68,.22)",
                animation:"crRedFlash 1.5s ease-out forwards",
                zIndex:30, display:"flex",
                alignItems:"center",justifyContent:"center",
                pointerEvents:"none",
              }}>
                <div style={{
                  fontFamily:"Cinzel,serif",fontSize:50,fontWeight:900,
                  color:"#fca5a5",
                  textShadow:"0 0 32px rgba(239,68,68,.9)",
                  animation:"crSquashed 1.5s ease-out forwards",
                  letterSpacing:".05em",
                }}>SQUASHED!</div>
              </div>
            )}

            {/* Cash-out overlay */}
            {cashVisible && (
              <div style={{
                position:"absolute",inset:0,
                background:"rgba(74,222,128,.13)",
                animation:"crGreenFlash 2.1s ease-out forwards",
                zIndex:30, display:"flex",
                alignItems:"center",justifyContent:"center",
                pointerEvents:"none",
              }}>
                <div style={{
                  animation:"crCashFloat 2.1s ease-out forwards",
                  display:"flex",flexDirection:"column",alignItems:"center",gap:4,
                }}>
                  <div style={{
                    fontFamily:"Cinzel,serif",fontSize:38,fontWeight:900,
                    color:"#4ade80",textShadow:"0 0 22px rgba(74,222,128,.75)",
                  }}>+{cashAmt.toLocaleString("tr-TR")} 🪙</div>
                  <div style={{
                    fontFamily:"Cinzel,serif",fontSize:20,fontWeight:600,color:"#86efac",
                  }}>{cashMult.toFixed(2)}x</div>
                </div>
              </div>
            )}

            {/* Idle prompt */}
            {phase==="idle" && (
              <div style={{
                position:"absolute",inset:0,
                display:"flex",alignItems:"center",justifyContent:"center",
                pointerEvents:"none",
              }}>
                <div style={{
                  background:"rgba(10,14,23,.72)",borderRadius:16,
                  padding:"16px 30px",border:"1px solid rgba(201,168,76,.3)",textAlign:"center",
                }}>
                  <div style={{fontSize:32,marginBottom:6}}>🐔</div>
                  <div style={{
                    fontFamily:"Cinzel,serif",color:"#C9A84C",fontSize:14,fontWeight:700,
                  }}>Bahisini seç ve yola çık!</div>
                  <div style={{color:"#64748b",fontSize:11,marginTop:4}}>
                    SPACE · Sağ Ok · Ya da yola tıkla
                  </div>
                </div>
              </div>
            )}

            {/* Post-game result card */}
            {(phase==="dead"||phase==="cashed_out") && !deathVisible && !cashVisible && (
              <div style={{
                position:"absolute",inset:0,
                background:"rgba(10,14,23,.78)",
                display:"flex",alignItems:"center",justifyContent:"center",
                zIndex:25,
              }}>
                <div style={{
                  background:"#111827",borderRadius:20,
                  padding:"24px 38px",
                  border: phase==="dead"
                    ? "1px solid rgba(239,68,68,.42)"
                    : "1px solid rgba(74,222,128,.42)",
                  textAlign:"center", minWidth:240,
                }}>
                  <div style={{fontSize:40,marginBottom:8}}>
                    {phase==="dead"?"💀":"🏆"}
                  </div>
                  <div style={{
                    fontFamily:"Cinzel,serif",fontSize:22,fontWeight:700,
                    color: phase==="dead"?"#f87171":"#4ade80",marginBottom:8,
                  }}>
                    {phase==="dead"?"EZİLDİN!":"KAZANDIN!"}
                  </div>
                  {phase==="cashed_out" && (
                    <div style={{
                      fontFamily:"JetBrains Mono,monospace",fontSize:26,
                      fontWeight:700,color:"#C9A84C",marginBottom:10,
                    }}>+{cashAmt.toLocaleString("tr-TR")} 🪙</div>
                  )}
                  {phase==="dead" && (
                    <div style={{color:"#94a3b8",fontSize:13,marginBottom:12}}>
                      {bet.toLocaleString("tr-TR")} coin kaybettin
                    </div>
                  )}
                  {startError && (
                    <div style={{
                      fontSize:12,color:"#f87171",
                      background:"rgba(239,68,68,.12)",
                      border:"1px solid rgba(239,68,68,.35)",
                      borderRadius:8,padding:"6px 10px",marginBottom:8,
                    }}>{startError}</div>
                  )}
                  <button
                    onClick={()=>void handlePlayAgain()}
                    disabled={isStarting }
                    style={{
                      background: isStarting ? "rgba(201,168,76,.4)" : "linear-gradient(135deg,#C9A84C,#f59e0b)",
                      color:"#0a0e17",border:"none",borderRadius:12,
                      padding:"10px 28px",fontFamily:"Cinzel,serif",
                      fontWeight:700,fontSize:14,
                      cursor: isStarting ? "not-allowed" : "pointer",
                      width:"100%",opacity: isStarting ? 0.7 : 1,
                    }}
                  >{isStarting ? "Başlatılıyor…" : "Tekrar Oyna"}</button>
                </div>
              </div>
            )}
          </div>

          {/* Move hint strip */}
          {phase==="active" && (
            <div style={{
              background:"rgba(59,130,246,.07)",
              borderTop:"1px solid rgba(59,130,246,.14)",
              padding:"5px 16px",textAlign:"center",
              color:"#93c5fd",fontSize:12,
            }}>
              {canMoveNow
                ? "Güvenli pencere açık — SPACE · Sağ Ok · Yola tıkla"
                : "Araba geçiyor... güvenli boşluk açılınca ilerle"}
            </div>
          )}
        </div>

        {/* ── Control panel ─────────────────────────────────────── */}
        <div style={{
          background:"#0f172a",borderRadius:20,
          border:"1px solid rgba(255,255,255,.07)",
          padding:"18px 20px",
          display:"flex",flexDirection:"column",gap:14,
        }}>
          {/* Chip buttons */}
          <div>
            <div style={{
              fontSize:10,color:"#64748b",fontWeight:600,
              textTransform:"uppercase",letterSpacing:".08em",marginBottom:8,
            }}>Bahis Miktarı</div>
            <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
              {BET_CHIPS.map(chip=>(
                <button key={chip}
                  onClick={()=>!chipDisabled&&setBet(chip)}
                  style={{
                    padding:"7px 14px",borderRadius:10,cursor:chipDisabled?"not-allowed":"pointer",
                    border: bet===chip?"2px solid #C9A84C":"1px solid rgba(255,255,255,.1)",
                    background: bet===chip?"rgba(201,168,76,.2)":"rgba(255,255,255,.04)",
                    color: bet===chip?"#C9A84C":"#94a3b8",
                    fontFamily:"JetBrains Mono,monospace",fontWeight:700,fontSize:13,
                    opacity: chipDisabled ? 0.55 : 1, transition:"all .13s",
                  }}
                >{chip.toLocaleString("tr-TR")}</button>
              ))}
            </div>
            {/* Slider */}
            <div style={{marginTop:10,display:"flex",alignItems:"center",gap:10}}>
              <span style={{fontSize:10,color:"#475569",width:28,textAlign:"right"}}>MIN</span>
              <input type="range" min={25} max={50000} step={25} value={bet}
                disabled={chipDisabled}
                onChange={e=>setBet(Number(e.target.value))}
                style={{flex:1,accentColor:"#C9A84C"}}
              />
              <span style={{fontSize:10,color:"#475569",width:28}}>MAX</span>
            </div>
          </div>

          {/* Auto cash-out + action buttons */}
          <div style={{display:"flex",gap:10,alignItems:"flex-end"}}>
            <div style={{flex:"0 0 140px"}}>
              <div style={{
                fontSize:10,color:"#64748b",fontWeight:600,
                textTransform:"uppercase",letterSpacing:".08em",marginBottom:6,
              }}>Auto Cash Out</div>
              <div style={{position:"relative"}}>
                <input
                  type="number" placeholder="ör. 5.0" step=".5" min="1"
                  value={autoAt}
                  disabled={chipDisabled}
                  onChange={e=>setAutoAt(e.target.value===""?"":Number(e.target.value))}
                  style={{
                    width:"100%",boxSizing:"border-box",
                    background:"rgba(255,255,255,.05)",
                    border:"1px solid rgba(255,255,255,.1)",
                    borderRadius:10,padding:"9px 32px 9px 12px",
                    color:"#e2e8f0",fontFamily:"JetBrains Mono,monospace",fontSize:13,outline:"none",
                  }}
                />
                <span style={{
                  position:"absolute",right:10,top:"50%",transform:"translateY(-50%)",
                  color:"#475569",fontSize:13,pointerEvents:"none",
                }}>x</span>
              </div>
            </div>

            <div style={{display:"flex",flexDirection:"column",gap:8,flex:1}}>
              {phase === "idle" && startError && (
                <div style={{
                  fontSize:12,color:"#f87171",background:"rgba(239,68,68,.12)",
                  border:"1px solid rgba(239,68,68,.35)",borderRadius:10,padding:"8px 10px",
                  lineHeight:1.35,
                }}>{startError}</div>
              )}
              <div style={{display:"flex",gap:8,flex:1}}>
              {phase==="idle" && (
                <button
                  type="button"
                  onClick={() => void handleStart()}
                  disabled={
                    
                    isStarting ||
                    !Number.isFinite(Number(user.coins)) ||
                    Number(user.coins) < clampedBet
                  }
                  style={{
                  flex:1,padding:"12px 0",borderRadius:14,border:"none",
                  background:
                    true &&
                    !isStarting &&
                    Number.isFinite(Number(user.coins)) &&
                    Number(user.coins) >= clampedBet
                    ? "linear-gradient(135deg,#C9A84C,#f59e0b)"
                    : "#374151",
                  color:
                    true &&
                    !isStarting &&
                    Number.isFinite(Number(user.coins)) &&
                    Number(user.coins) >= clampedBet
                    ? "#0a0e17"
                    : "#6b7280",
                  fontFamily:"Cinzel,serif",fontWeight:700,fontSize:16,
                  cursor:
                    true &&
                    !isStarting &&
                    Number.isFinite(Number(user.coins)) &&
                    Number(user.coins) >= clampedBet
                    ? "pointer"
                    : "not-allowed",
                  letterSpacing:".08em",transition:"all .14s",
                }}
                >
                  {false ? "" : "BAŞLA"}
                </button>
              )}

              {phase==="active" && (<>
                <button
                  type="button"
                  onClick={() => void handleCashOut()}
                  disabled={lane===0}
                  style={{
                  flex:1,padding:"12px 0",borderRadius:14,
                  border:"1px solid rgba(74,222,128,.4)",
                  background: lane>0?"rgba(74,222,128,.14)":"rgba(255,255,255,.04)",
                  color: lane>0?"#4ade80":"#475569",
                  fontFamily:"Cinzel,serif",fontWeight:700,fontSize:13,
                  cursor: lane>0?"pointer":"not-allowed",
                  lineHeight:1.3, transition:"all .14s",
                }}>
                  CASH OUT
                  {lane>0 && (
                    <div style={{
                      fontSize:11,fontFamily:"JetBrains Mono,monospace",
                      color:"#86efac",marginTop:2,
                    }}>{curPayout.toLocaleString("tr-TR")} 🪙</div>
                  )}
                </button>
                <button
                  type="button"
                  onClick={()=>!moveLock.current&&void handleMove()}
                  disabled={isMoving}
                  style={{
                    flex:1,padding:"12px 0",borderRadius:14,border:"none",
                    background: isMoving
                      ? "rgba(201,168,76,.4)"
                      : "linear-gradient(135deg,#C9A84C,#f59e0b)",
                    color:"#0a0e17",fontFamily:"Cinzel,serif",fontWeight:700,fontSize:16,
                    cursor: isMoving?"not-allowed":"pointer",
                    letterSpacing:".08em",transition:"opacity .14s",
                  }}
                >İLERİ</button>
              </>)}

              {(phase==="dead"||phase==="cashed_out") && !deathVisible && !cashVisible && (
                <button type="button" onClick={()=>void handlePlayAgain()} style={{
                  flex:1,padding:"12px 0",borderRadius:14,border:"none",
                  background:"linear-gradient(135deg,#C9A84C,#f59e0b)",
                  color:"#0a0e17",fontFamily:"Cinzel,serif",fontWeight:700,fontSize:16,
                  cursor:"pointer",letterSpacing:".08em",
                }}>TEKRAR</button>
              )}
              </div>
            </div>
          </div>

          {/* Active game info strip */}
          {phase==="active" && (
            <div style={{
              display:"flex",gap:12,
              background:"rgba(59,130,246,.07)",
              borderRadius:12,padding:"10px 14px",
              border:"1px solid rgba(59,130,246,.15)",
              alignItems:"center",justifyContent:"space-between",
            }}>
              <div style={{display:"flex",gap:18}}>
                {[
                  {label:"Bahis", val:`${bet.toLocaleString("tr-TR")} 🪙`,  color:"#e2e8f0"},
                  {label:"Şerit", val:lane.toString(),                       color:"#93c5fd"},
                  {label:"Çarpan",val:lane>0?`${curMult.toFixed(2)}x`:"—",  color:"#C9A84C"},
                ].map(({label,val,color})=>(
                  <div key={label}>
                    <div style={{fontSize:9,color:"#64748b"}}>{label}</div>
                    <div style={{
                      fontFamily:label==="Çarpan"?"Cinzel,serif":"JetBrains Mono,monospace",
                      fontSize:14,fontWeight:700,color,
                    }}>{val}</div>
                  </div>
                ))}
              </div>
              <div style={{textAlign:"right"}}>
                <div style={{fontSize:9,color:"#64748b"}}>Kazanç</div>
                <div style={{
                  fontFamily:"JetBrains Mono,monospace",fontSize:16,
                  fontWeight:700,color:lane>0?"#4ade80":"#475569",
                }}>
                  {lane>0?`+${curPayout.toLocaleString("tr-TR")}`:"—"} 🪙
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ── Collapsible stats / history ───────────────────────── */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
          {[
            {
              key:"stats", label:"📊 İstatistikler",
              open:showStats, toggle:()=>setShowStats(v=>!v),
              content:<StatsPanel userId={user._id}/>,
            },
            {
              key:"hist", label:"📜 Son Oyunlar",
              open:showHistory, toggle:()=>setShowHistory(v=>!v),
              content:<HistoryPanel userId={user._id}/>,
            },
          ].map(panel=>(
            <div key={panel.key} style={{
              background:"#0f172a",borderRadius:16,
              border:"1px solid rgba(255,255,255,.07)",overflow:"hidden",
            }}>
              <button onClick={panel.toggle} style={{
                width:"100%",padding:"12px 16px",
                background:"transparent",border:"none",color:"#94a3b8",
                display:"flex",alignItems:"center",justifyContent:"space-between",
                cursor:"pointer",fontSize:13,fontWeight:600,
              }}>
                <span>{panel.label}</span>
                <span>{panel.open?"▲":"▼"}</span>
              </button>
              {panel.open && (
                <div style={{padding:"0 12px 12px"}}>{panel.content}</div>
              )}
            </div>
          ))}
        </div>

        {/* ── Multiplier reference table ────────────────────────── */}
        <div style={{
          background:"#0f172a",borderRadius:16,
          border:"1px solid rgba(255,255,255,.07)",
          padding:"14px 16px",
        }}>
          <div style={{
            fontSize:10,color:"#64748b",fontWeight:600,
            textTransform:"uppercase",letterSpacing:".08em",marginBottom:10,
          }}>Çarpan Tablosu</div>
          <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>
            {MULTIPLIERS.slice(1).map((m,i)=>{
              const l=i+1;
              const active = phase==="active"&&l===lane;
              const past   = phase==="active"&&l<lane;
              return (
                <div key={l} style={{
                  background: active?"#1e3a8a":past?"rgba(255,255,255,.02)":"rgba(255,255,255,.05)",
                  borderRadius:8,padding:"5px 7px",
                  border: active?"1px solid rgba(147,197,253,.4)":"1px solid rgba(255,255,255,.06)",
                  textAlign:"center",minWidth:48,
                }}>
                  <div style={{fontSize:9,color:"#475569"}}>Ş{l}</div>
                  <div style={{
                    fontSize:10,fontFamily:"Cinzel,serif",fontWeight:700,
                    color:active?"white":past?"#374151":"#94a3b8",
                  }}>{m>=100?`${m.toFixed(0)}x`:`${m.toFixed(2)}x`}</div>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </AppShell>
  );
}
