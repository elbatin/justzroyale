import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { useCosmeticsStore } from '../stores/cosmeticsStore';
import WinEffectOverlay from '../components/cosmetics/WinEffectOverlay';

// --- Constants ---
const CHIP_VALUES = [10, 50, 100, 500, 1000];
const TARGET_PROFITABLE_SPIN_RATE = 0.1;

const WHEEL_ORDER = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];

const RED_NUMBERS = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];

type RouletteColor = "red" | "black" | "green";
type RouletteBetType = "straight" | "dozen" | "red" | "black" | "odd" | "even" | "low" | "high";

type RouletteBet = {
  type: RouletteBetType;
  numbers: number[];
  amount: number;
};

type RouletteWinningBet = RouletteBet & {
  payout?: number;
  winningNumber?: number;
  winningColor?: RouletteColor;
};

type RouletteSpinResult = {
  winningNumber: number;
  winningColor: RouletteColor;
  totalPayout: number;
  winningBets: RouletteWinningBet[];
};

type RouletteResult = RouletteSpinResult & {
  number: number;
  color: RouletteColor;
};

type RouletteHistoryItem = {
  id: string;
  result: { number: number; color: RouletteColor };
  totalBet: number;
  totalPayout: number;
  profit: number;
  createdAt: number;
};

type RouletteBallPosition = {
  angle: number;
  radius: number;
};

function getNumberColor(number: number): RouletteColor {
  if (number === 0) return "green";
  return RED_NUMBERS.includes(number) ? "red" : "black";
}

function normalizeAngle(angle: number) {
  return ((angle % 360) + 360) % 360;
}

function getPocketAngle(index: number) {
  return normalizeAngle(index * (360 / WHEEL_ORDER.length) - 90);
}

function easeOutCubic(value: number) {
  return 1 - Math.pow(1 - value, 3);
}

function easeInOutCubic(value: number) {
  return value < 0.5
    ? 4 * value * value * value
    : 1 - Math.pow(-2 * value + 2, 3) / 2;
}

function calculateTotalPayout(bets: RouletteBet[], winningNumber: number) {
  const winningColor = getNumberColor(winningNumber);

  return bets.reduce((total, bet) => {
    switch (bet.type) {
      case "straight":
        return bet.numbers.includes(winningNumber) ? total + bet.amount * 36 : total;
      case "dozen": {
        const winningDozen = winningNumber === 0 ? 0 : Math.floor((winningNumber - 1) / 12) + 1;
        return bet.numbers[0] === winningDozen ? total + bet.amount * 3 : total;
      }
      case "low":
        return winningNumber >= 1 && winningNumber <= 18 ? total + bet.amount * 2 : total;
      case "high":
        return winningNumber >= 19 && winningNumber <= 36 ? total + bet.amount * 2 : total;
      case "even":
        return winningNumber !== 0 && winningNumber % 2 === 0 ? total + bet.amount * 2 : total;
      case "odd":
        return winningNumber % 2 === 1 ? total + bet.amount * 2 : total;
      case "red":
        return winningColor === "red" ? total + bet.amount * 2 : total;
      case "black":
        return winningColor === "black" ? total + bet.amount * 2 : total;
      default:
        return total;
    }
  }, 0);
}

function pickWeightedWinningNumber(bets: RouletteBet[]) {
  const totalBet = bets.reduce((sum, bet) => sum + bet.amount, 0);
  const profitableNumbers: number[] = [];
  const nonProfitableNumbers: number[] = [];

  for (const number of WHEEL_ORDER) {
    const payout = calculateTotalPayout(bets, number);

    if (payout > totalBet) {
      profitableNumbers.push(number);
    } else {
      nonProfitableNumbers.push(number);
    }
  }

  let pool = WHEEL_ORDER;

  if (profitableNumbers.length > 0 && nonProfitableNumbers.length > 0) {
    pool = Math.random() < TARGET_PROFITABLE_SPIN_RATE ? profitableNumbers : nonProfitableNumbers;
  } else if (profitableNumbers.length > 0) {
    pool = profitableNumbers;
  } else if (nonProfitableNumbers.length > 0) {
    pool = nonProfitableNumbers;
  }

  return pool[Math.floor(Math.random() * pool.length)];
}

function createLocalSpinResult(bets: RouletteBet[]): RouletteSpinResult {
  const winningNumber = pickWeightedWinningNumber(bets);
  const winningColor = getNumberColor(winningNumber);
  const totalPayout = calculateTotalPayout(bets, winningNumber);

  return {
    winningNumber,
    winningColor,
    totalPayout,
    winningBets: [],
  };
}

// --- Roulette Wheel Component ---
function RouletteWheel({ spinning, result, ballPosition, isSlowing }: {
  spinning: boolean; 
  result: RouletteResult | null;
  ballPosition: RouletteBallPosition;
  isSlowing: boolean;
}) {
  const displayedNumber = result?.number ?? result?.winningNumber;
  const displayedColor = result?.color ?? result?.winningColor;
  const pocketOrbitRadius = 164;
  const pocketRadius = 13.5;
  const ballTrackRadius = spinning ? ballPosition.radius : 188;

  return (
    <div className="relative w-full max-w-[420px] aspect-square mx-auto">
      <svg viewBox="0 0 420 420" className="w-full h-full">
        <circle
          cx="210" cy="210" r="194"
          fill="#5B2C06"
          stroke="#C9A84C"
          strokeWidth="6"
        />
        <circle
          cx="210" cy="210" r="178"
          fill="#7A3E0C"
          stroke="#F4D77A"
          strokeWidth="3"
        />
        <circle
          cx="210" cy="210" r="150"
          fill="#8B4513"
          stroke="#B8860B"
          strokeWidth="16"
        />
        <circle
          cx="210" cy="210" r="118"
          fill="#6E360E"
          stroke="#C9A84C"
          strokeWidth="4"
        />

        {WHEEL_ORDER.map((num, index) => {
          const angle = getPocketAngle(index) * Math.PI / 180;
          const color = getNumberColor(num);
          const x = 210 + pocketOrbitRadius * Math.cos(angle);
          const y = 210 + pocketOrbitRadius * Math.sin(angle);

          return (
            <g key={num}>
              <circle
                cx={x} cy={y}
                r={pocketRadius}
                fill={color === "red" ? "#DC2626" : color === "black" ? "#1F2937" : "#059669"}
                stroke="#F9FAFB"
                strokeWidth="1.5"
              />
              <text
                x={x}
                y={y + 0.5}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="white"
                fontSize="9"
                fontWeight="bold"
              >
                {num}
              </text>
            </g>
          );
        })}

        <circle cx="210" cy="210" r="36" fill="#C9A84C" />
        <circle cx="210" cy="210" r="21" fill="#0A0E17" />

        <circle
          cx="210" cy="210" r={ballTrackRadius}
          fill="none"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="10"
        />

        {/* Ball */}
        {spinning && (
          <circle
            cx={210 + ballPosition.radius * Math.cos(ballPosition.angle * Math.PI / 180)}
            cy={210 + ballPosition.radius * Math.sin(ballPosition.angle * Math.PI / 180)}
            r="8"
            fill="white"
            stroke="#FFD700"
            strokeWidth="2"
            style={{
              filter: isSlowing ? 'drop-shadow(0 0 8px rgba(255, 255, 255, 0.8))' : 'drop-shadow(0 0 4px rgba(255, 255, 255, 0.6))'
            }}
          />
        )}
        
        {/* Pointer */}
        <polygon
          points="210,14 200,38 220,38"
          fill="#C9A84C"
          stroke="white"
          strokeWidth="2"
        />
      </svg>
      
      {/* Result display */}
      {result && !spinning && displayedNumber !== undefined && displayedColor && (
        <motion.div
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          className="absolute inset-0 flex items-center justify-center pointer-events-none"
        >
          <div className="bg-black/80 rounded-xl p-4 text-center">
            <div className={`text-6xl font-bold mb-2 ${
              displayedColor === "red" ? "text-red-500" : 
              displayedColor === "black" ? "text-gray-300" : "text-green-500"
            }`}>
              {displayedNumber}
            </div>
            <div className="text-white capitalize">{displayedColor}</div>
          </div>
        </motion.div>
      )}
    </div>
  );
}

// --- Betting Table Component ---
function BettingTable({ 
  bets, 
  onPlaceBet, 
  spinning 
}: { 
  bets: RouletteBet[]; 
  onPlaceBet: (type: RouletteBetType, numbers: number[]) => void; 
  spinning: boolean;
}) {
  const getBetAmount = (type: string, numbers: number[]) => {
    const bet = bets.find(b => b.type === type && JSON.stringify(b.numbers) === JSON.stringify(numbers));
    return bet?.amount || 0;
  };

  return (
    <div className="bg-green-800 rounded-xl p-2 sm:p-4 border-4 border-[#8B4513]">
      {/* Number grid (0-36) */}
      <div className="mb-3">
        {/* Zero */}
        <button
          onClick={() => onPlaceBet("straight", [0])}
          disabled={spinning}
          className="relative w-full h-9 sm:h-12 bg-green-600 border-2 border-white rounded-lg flex items-center justify-center font-bold text-white text-sm sm:text-base hover:bg-green-500 disabled:opacity-50 mb-1"
        >
          0
          {getBetAmount("straight", [0]) > 0 && (
            <div className="absolute -top-2 -right-2 bg-yellow-400 text-black rounded-full w-5 h-5 text-xs flex items-center justify-center leading-none z-10">
              {getBetAmount("straight", [0])}
            </div>
          )}
        </button>
        
        {/* 1-36 grid */}
        <div
          className="grid gap-px sm:gap-1"
          style={{ gridTemplateColumns: 'repeat(12, minmax(0, 1fr))' }}
        >
          {Array.from({ length: 36 }, (_, i) => i + 1).map(num => {
            const color = getNumberColor(num);
            const betAmount = getBetAmount("straight", [num]);
            
            return (
              <button
                key={num}
                onClick={() => onPlaceBet("straight", [num])}
                disabled={spinning}
                className={`h-8 sm:h-12 w-full min-w-0 flex items-center justify-center font-bold text-white text-[11px] sm:text-sm border border-white/60 relative ${
                  color === "red" ? "bg-red-600 hover:bg-red-500 active:bg-red-400" : "bg-gray-800 hover:bg-gray-700 active:bg-gray-600"
                } disabled:opacity-50 touch-manipulation`}
              >
                {num}
                {betAmount > 0 && (
                  <div className="absolute -top-1.5 -right-1.5 bg-yellow-400 text-black rounded-full w-4 h-4 sm:w-5 sm:h-5 text-[8px] sm:text-xs flex items-center justify-center leading-none z-10">
                    {betAmount}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Outside bets */}
      <div className="grid grid-cols-3 gap-1 sm:gap-2">
        {/* Dozens */}
        <button
          onClick={() => onPlaceBet("dozen", [1])}
          disabled={spinning}
          className="bg-green-600 border-2 border-white rounded-lg py-2 sm:py-3 text-xs sm:text-sm font-bold text-white hover:bg-green-500 disabled:opacity-50"
        >
          1st 12
          {getBetAmount("dozen", [1]) > 0 && (
            <div className="text-xs">({getBetAmount("dozen", [1])})</div>
          )}
        </button>
        <button
          onClick={() => onPlaceBet("dozen", [2])}
          disabled={spinning}
          className="bg-green-600 border-2 border-white rounded-lg py-2 sm:py-3 text-xs sm:text-sm font-bold text-white hover:bg-green-500 disabled:opacity-50"
        >
          2nd 12
          {getBetAmount("dozen", [2]) > 0 && (
            <div className="text-xs">({getBetAmount("dozen", [2])})</div>
          )}
        </button>
        <button
          onClick={() => onPlaceBet("dozen", [3])}
          disabled={spinning}
          className="bg-green-600 border-2 border-white rounded-lg py-2 sm:py-3 text-xs sm:text-sm font-bold text-white hover:bg-green-500 disabled:opacity-50"
        >
          3rd 12
          {getBetAmount("dozen", [3]) > 0 && (
            <div className="text-xs">({getBetAmount("dozen", [3])})</div>
          )}
        </button>

        {/* Even money bets */}
        <button
          onClick={() => onPlaceBet("low", [])}
          disabled={spinning}
          className="bg-green-600 border-2 border-white rounded-lg py-2 sm:py-3 text-xs sm:text-sm font-bold text-white hover:bg-green-500 disabled:opacity-50"
        >
          1-18
          {getBetAmount("low", []) > 0 && (
            <div className="text-xs">({getBetAmount("low", [])})</div>
          )}
        </button>
        <button
          onClick={() => onPlaceBet("even", [])}
          disabled={spinning}
          className="bg-green-600 border-2 border-white rounded-lg py-2 sm:py-3 text-xs sm:text-sm font-bold text-white hover:bg-green-500 disabled:opacity-50"
        >
          ÇİFT
          {getBetAmount("even", []) > 0 && (
            <div className="text-xs">({getBetAmount("even", [])})</div>
          )}
        </button>
        <button
          onClick={() => onPlaceBet("red", [])}
          disabled={spinning}
          className="bg-red-600 border-2 border-white rounded-lg py-2 sm:py-3 text-xs sm:text-sm font-bold text-white hover:bg-red-500 disabled:opacity-50"
        >
          KIRMIZI
          {getBetAmount("red", []) > 0 && (
            <div className="text-xs">({getBetAmount("red", [])})</div>
          )}
        </button>

        <button
          onClick={() => onPlaceBet("black", [])}
          disabled={spinning}
          className="bg-gray-800 border-2 border-white rounded-lg py-2 sm:py-3 text-xs sm:text-sm font-bold text-white hover:bg-gray-700 disabled:opacity-50"
        >
          SİYAH
          {getBetAmount("black", []) > 0 && (
            <div className="text-xs">({getBetAmount("black", [])})</div>
          )}
        </button>
        <button
          onClick={() => onPlaceBet("odd", [])}
          disabled={spinning}
          className="bg-green-600 border-2 border-white rounded-lg py-2 sm:py-3 text-xs sm:text-sm font-bold text-white hover:bg-green-500 disabled:opacity-50"
        >
          TEK
          {getBetAmount("odd", []) > 0 && (
            <div className="text-xs">({getBetAmount("odd", [])})</div>
          )}
        </button>
        <button
          onClick={() => onPlaceBet("high", [])}
          disabled={spinning}
          className="bg-green-600 border-2 border-white rounded-lg py-2 sm:py-3 text-xs sm:text-sm font-bold text-white hover:bg-green-500 disabled:opacity-50"
        >
          19-36
          {getBetAmount("high", []) > 0 && (
            <div className="text-xs">({getBetAmount("high", [])})</div>
          )}
        </button>
      </div>
    </div>
  );
}

export default function RoulettePage() {
  const navigate = useNavigate();
  const { user, updateCoins } = useAuthStore();
  const { equipped } = useCosmeticsStore();
  const [selectedChip, setSelectedChip] = useState(100);
  const [bets, setBets] = useState<RouletteBet[]>([]);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<RouletteResult | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [showWinEffect, setShowWinEffect] = useState(false);
  const [history, setHistory] = useState<RouletteHistoryItem[]>([]);
  const [ballPosition, setBallPosition] = useState({ angle: 270, radius: 188 });
  const [isSlowing, setIsSlowing] = useState(false);
  const animationFrameRef = useRef<number | null>(null);
  const resultTimeoutRef = useRef<number | null>(null);

  const clearPendingSpin = () => {
    if (animationFrameRef.current !== null) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    if (resultTimeoutRef.current !== null) {
      window.clearTimeout(resultTimeoutRef.current);
      resultTimeoutRef.current = null;
    }
  };

  useEffect(() => clearPendingSpin, []);

  if (!user) {
    navigate('/auth');
    return null;
  }

  const handlePlaceBet = (type: RouletteBetType, numbers: number[]) => {
    if (spinning) return;
    
    // Check if bet already exists
    const existingBetIndex = bets.findIndex(
      b => b.type === type && JSON.stringify(b.numbers) === JSON.stringify(numbers)
    );
    
    if (existingBetIndex >= 0) {
      // Add to existing bet
      const newBets = [...bets];
      newBets[existingBetIndex].amount += selectedChip;
      setBets(newBets);
    } else {
      // Create new bet
      setBets([...bets, { type, numbers, amount: selectedChip }]);
    }
  };

  const handleClearBets = () => {
    if (spinning) return;
    setBets([]);
  };

  const totalBet = bets.reduce((sum, bet) => sum + bet.amount, 0);
  const displayedHistory: RouletteHistoryItem[] = history;

  const handleSpin = async () => {
    if (bets.length === 0 || spinning || totalBet > user.coins) return;

    try {
      clearPendingSpin();

      const placedBets: RouletteBet[] = [...bets];
      const stake = placedBets.reduce((sum, bet) => sum + bet.amount, 0);
      const spinResult = createLocalSpinResult(placedBets);

      const winningNumber = spinResult.winningNumber;
      const winningColor = spinResult.winningColor;
      const totalPayout = spinResult.totalPayout;
      const winningIndex = WHEEL_ORDER.indexOf(winningNumber);
      const startBallAngle = 270;
      const finalBallAngle = getPocketAngle(winningIndex);
      const ballTravel = 360 * 6 + normalizeAngle(finalBallAngle - startBallAngle);
      const duration = 5200;

      updateCoins(-stake);
      setShowResult(false);
      setShowWinEffect(false);
      setResult(null);
      setSpinning(true);
      setBallPosition({ angle: startBallAngle, radius: 188 });
      setIsSlowing(false);

      const finalResult = {
        number: winningNumber,
        color: winningColor,
        winningNumber,
        winningColor,
        totalPayout,
        winningBets: spinResult.winningBets ?? []
      };

      const startTime = performance.now();
      const animateSpin = (currentTime: number) => {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const nextBallAngle = startBallAngle + ballTravel * easeOutCubic(progress);
        const inwardProgress = progress < 0.58 ? 0 : (progress - 0.58) / 0.42;
        const nextRadius = 188 - 22 * easeInOutCubic(Math.min(inwardProgress, 1));

        setBallPosition({ angle: nextBallAngle, radius: nextRadius });
        setIsSlowing(progress > 0.65);

        if (progress < 1) {
          animationFrameRef.current = requestAnimationFrame(animateSpin);
          return;
        }

        animationFrameRef.current = null;
        setBallPosition({ angle: finalBallAngle, radius: 166 });
        setIsSlowing(false);
        setSpinning(false);
        setResult(finalResult);
        setBets([]);

        if (totalPayout > 0) {
          updateCoins(totalPayout);
          setShowWinEffect(true);
          setTimeout(() => setShowWinEffect(false), 3000);
        }

        setHistory(prev => [{
          id: Date.now().toString(),
          result: { number: winningNumber, color: winningColor },
          totalBet: stake,
          totalPayout,
          profit: totalPayout - stake,
          createdAt: Date.now()
        }, ...prev.slice(0, 9)]);

        resultTimeoutRef.current = window.setTimeout(() => {
          setShowResult(true);
          resultTimeoutRef.current = null;
        }, 450);
      };

      animationFrameRef.current = requestAnimationFrame(animateSpin);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Rulet çevrilirken bir hata oluştu';
      alert(message);
      setSpinning(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#0A0E17] text-white overflow-x-hidden">
      <WinEffectOverlay effect={equipped.effect} active={showWinEffect} />
      <nav className="border-b border-white/10 bg-black/20 p-3 sm:p-4 flex justify-between items-center">
        <button onClick={() => navigate('/home')} className="text-white/70 hover:text-white text-sm sm:text-base">← Ana Sayfa</button>
        <h1 className="text-lg sm:text-xl font-bold text-[#C9A84C] font-serif tracking-widest">🎡 RULET</h1>
        <div className="font-mono text-[#C9A84C] font-bold text-sm sm:text-base">{user.coins.toLocaleString()} 🪙</div>
      </nav>

      <div className="max-w-7xl mx-auto px-2 py-3 sm:p-6">
        <div className="grid lg:grid-cols-2 gap-4 lg:gap-8">
          {/* Wheel Section — hidden on mobile until spin, shown on lg */}
          <div className="hidden lg:flex flex-col space-y-6">
            <RouletteWheel
              spinning={spinning}
              result={result}
              ballPosition={ballPosition}
              isSlowing={isSlowing}
            />
            
            {/* Chip Selection */}
            <div id="chip-selection-desktop" className="bg-black/50 rounded-xl p-4 border border-white/10">
              <h3 className="text-lg font-bold mb-3">Chip Değeri</h3>
              <div className="flex gap-2 flex-wrap">
                {CHIP_VALUES.map(value => (
                  <button
                    key={value}
                    onClick={() => setSelectedChip(value)}
                    disabled={spinning}
                    className={`w-16 h-16 rounded-full text-base font-bold transition-all ${
                      selectedChip === value 
                        ? 'bg-[#C9A84C] text-black scale-110' 
                        : 'bg-white/10 text-white hover:bg-white/20'
                    } ${spinning ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>

            {/* Bet Summary */}
            <div className="bg-black/50 rounded-xl p-4 border border-white/10">
              <div className="flex justify-between items-center mb-3">
                <span className="text-lg font-bold">Toplam Bahis</span>
                <span className="text-2xl font-bold text-yellow-400">{totalBet} 🪙</span>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={handleClearBets}
                  disabled={spinning || bets.length === 0}
                  className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg disabled:opacity-50"
                >
                  Temizle
                </button>
                <button
                  onClick={() => void handleSpin()}
                  disabled={spinning || bets.length === 0 || totalBet > user.coins}
                  className="flex-1 py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-lg disabled:opacity-50"
                >
                  {spinning ? 'Dönüyor...' : 'ÇEVİR'}
                </button>
              </div>
            </div>
          </div>

          {/* Betting Table */}
          <div className="space-y-3 sm:space-y-6">
            {/* Mobile-only wheel (compact) */}
            <div className="lg:hidden">
              <RouletteWheel
                spinning={spinning}
                result={result}
                ballPosition={ballPosition}
                isSlowing={isSlowing}
              />
            </div>

            {/* Mobile chip selection */}
            <div id="chip-selection" className="lg:hidden bg-black/50 rounded-xl p-3 border border-white/10">
              <h3 className="text-sm font-bold mb-2 text-white/70">Chip Değeri</h3>
              <div className="flex gap-2 flex-wrap">
                {CHIP_VALUES.map(value => (
                  <button
                    key={value}
                    onClick={() => setSelectedChip(value)}
                    disabled={spinning}
                    className={`w-12 h-12 rounded-full text-xs font-bold transition-all ${
                      selectedChip === value 
                        ? 'bg-[#C9A84C] text-black scale-110' 
                        : 'bg-white/10 text-white hover:bg-white/20'
                    } ${spinning ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>

            <BettingTable
              bets={bets}
              onPlaceBet={handlePlaceBet}
              spinning={spinning}
            />

            {/* Mobile: Bet Summary + Spin */}
            <div className="lg:hidden bg-black/50 rounded-xl p-3 border border-white/10">
              <div className="flex justify-between items-center mb-3">
                <span className="text-base font-bold">Toplam Bahis</span>
                <span className="text-xl font-bold text-yellow-400">{totalBet} 🪙</span>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={handleClearBets}
                  disabled={spinning || bets.length === 0}
                  className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg disabled:opacity-50 text-sm"
                >
                  Temizle
                </button>
                <button
                  onClick={() => void handleSpin()}
                  disabled={spinning || bets.length === 0 || totalBet > user.coins}
                  className="flex-1 py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-lg disabled:opacity-50 text-sm"
                >
                  {spinning ? 'Dönüyor...' : 'ÇEVİR'}
                </button>
              </div>
            </div>

            {/* History */}
            <div className="bg-black/50 rounded-xl p-3 sm:p-4 border border-white/10">
              <h3 className="text-base sm:text-lg font-bold mb-3">Sonuç Geçmişi</h3>
              <div className="flex flex-wrap gap-1.5 sm:hidden">
                {displayedHistory.length > 0 ? (
                  displayedHistory.slice(0, 10).map((round) => (
                    <div
                      key={round.id}
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white border border-white/30 ${
                        round.result.color === "red" ? "bg-red-600" : 
                        round.result.color === "black" ? "bg-gray-800" : "bg-green-600"
                      }`}
                      title={`${round.result.color} — ${round.profit >= 0 ? '+' : ''}${round.profit}`}
                    >
                      {round.result.number}
                    </div>
                  ))
                ) : (
                  <p className="text-gray-400 text-sm">Henüz sonuç yok</p>
                )}
              </div>
              <div className="hidden sm:block space-y-2 max-h-40 overflow-y-auto">
                {displayedHistory.length > 0 ? (
                  displayedHistory.map((round) => (
                    <div key={round.id} className="flex justify-between items-center p-2 bg-white/5 rounded">
                      <div className="flex items-center gap-2">
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                          round.result.color === "red" ? "bg-red-600" : 
                          round.result.color === "black" ? "bg-gray-800" : "bg-green-600"
                        }`}>
                          {round.result.number}
                        </div>
                        <span className="text-sm">{round.result.color}</span>
                      </div>
                      <div className={`font-mono text-sm ${round.profit >= 0 ? "text-green-400" : "text-red-400"}`}>
                        {round.profit >= 0 ? "+" : ""}{round.profit}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-400 text-center">Henüz sonuç yok</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Result Popup */}
      {showResult && result && (
        <div className="fixed inset-0 bg-black/80 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
          <div className="bg-gradient-to-br from-purple-900 to-indigo-900 rounded-t-2xl sm:rounded-2xl p-6 sm:p-8 w-full sm:max-w-md border-2 border-yellow-400 shadow-2xl safe-area-pb">
            <h2 className="text-2xl sm:text-3xl font-bold text-center mb-5 sm:mb-6 text-yellow-400">🎰 Sonuç 🎰</h2>
            
            <div className="text-center mb-5 sm:mb-6">
              <div className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full mx-auto mb-3 sm:mb-4 flex items-center justify-center text-xl sm:text-2xl font-bold border-4 border-white ${
                result.winningColor === "red" ? "bg-red-600" : 
                result.winningColor === "black" ? "bg-gray-900" : "bg-green-600"
              }`}>
                {result.winningNumber}
              </div>
              <p className="text-lg sm:text-xl mb-2">
                <span className="text-white">Kazanan Sayı: </span>
                <span className="font-bold text-yellow-400">{result.winningNumber}</span>
              </p>
              <p className="text-base sm:text-lg mb-2">
                <span className="text-white">Renk: </span>
                <span className={`font-bold ${
                  result.winningColor === "red" ? "text-red-400" : 
                  result.winningColor === "black" ? "text-gray-300" : "text-green-400"
                }`}>
                  {result.winningColor === "red" ? "Kırmızı" : 
                   result.winningColor === "black" ? "Siyah" : "Yeşil"}
                </span>
              </p>
              <p className="text-lg sm:text-xl">
                <span className="text-white">Kazanç: </span>
                <span className={`font-bold ${result.totalPayout > 0 ? "text-green-400" : "text-red-400"}`}>
                  {result.totalPayout > 0 ? "+" : ""}{result.totalPayout} 🪙
                </span>
              </p>
            </div>

            <div className="flex gap-3 sm:gap-4">
              <button
                onClick={() => {
                  clearPendingSpin();
                  setShowResult(false);
                  setResult(null);
                  setSpinning(false);
                  setBallPosition({ angle: 270, radius: 188 });
                  setIsSlowing(false);
                }}
                className="flex-1 bg-yellow-500 hover:bg-yellow-600 text-black font-bold py-3 px-4 sm:px-6 rounded-lg transition-colors text-sm sm:text-base"
              >
                Tamam
              </button>
              <button
                onClick={() => {
                  clearPendingSpin();
                  setShowResult(false);
                  setResult(null);
                  setSpinning(false);
                  setBallPosition({ angle: 270, radius: 188 });
                  setIsSlowing(false);
                  document.getElementById('chip-selection')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-4 sm:px-6 rounded-lg transition-colors text-sm sm:text-base"
              >
                Tekrar Oyna
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
