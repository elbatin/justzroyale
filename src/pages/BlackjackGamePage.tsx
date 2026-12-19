import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { useCosmeticsStore } from '../stores/cosmeticsStore';
import type { CosmeticItem } from '../stores/cosmeticsStore';
import WinEffectOverlay from '../components/cosmetics/WinEffectOverlay';
import { getCardSkinClasses } from '../lib/cosmetics';
import { reportTaskProgress } from '../lib/taskProgress';

type Suit = '♥' | '♦' | '♣' | '♠';
type Value = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';
interface Card { suit: Suit; value: Value; }

type HandResult = 'blackjack' | 'five_card_charlie' | 'win' | 'push' | 'lose' | 'bust';
type Phase = 'bet' | 'insurance' | 'play' | 'result';

type BjSessionStats = {
  rounds: number;
  totalRisked: number;
  totalReturned: number;
  bestRoundNet: number;
};

interface PlayerHand {
  cards: Card[];
  bet: number;
  result: HandResult | null;
  payout: number;
}

const SUITS: Suit[] = ['♥', '♦', '♣', '♠'];
const VALUES: Value[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const SHOE_DECK_COUNT = 2;

function buildOrderedShoe(): Card[] {
  const shoe: Card[] = [];
  for (let d = 0; d < SHOE_DECK_COUNT; d++) {
    for (const suit of SUITS) for (const value of VALUES) shoe.push({ suit, value });
  }
  return shoe;
}

function shuffleInPlace(cards: Card[]): void {
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
}

function createShuffledShoe(): Card[] {
  const shoe = buildOrderedShoe();
  shuffleInPlace(shoe);
  return shoe;
}

/** Yetersiz kartta yeni 2 destelik ayakkabıya geçilir. */
function ensureMinCards(shoe: Card[], min: number): Card[] {
  if (shoe.length >= min) return shoe;
  return createShuffledShoe();
}

function cardValue(card: Card): number {
  if (['J', 'Q', 'K'].includes(card.value)) return 10;
  if (card.value === 'A') return 11;
  return parseInt(card.value);
}

function handTotal(cards: Card[]): number {
  let total = cards.reduce((s, c) => s + cardValue(c), 0);
  let aces = cards.filter(c => c.value === 'A').length;
  while (total > 21 && aces > 0) { total -= 10; aces--; }
  return total;
}

function isBlackjack(cards: Card[]): boolean {
  return cards.length === 2 && handTotal(cards) === 21;
}

const RESULT_LABEL: Record<HandResult, { text: string; color: string; icon: string }> = {
  blackjack:        { text: 'BLACKJACK! 3:2 Ödeme!',  color: 'text-[#C9A84C]',   icon: '🃏' },
  five_card_charlie:{ text: 'BEŞ KART! 2:1 Ödeme!',  color: 'text-purple-400',  icon: '🌟' },
  win:              { text: 'Kazandın!',               color: 'text-green-400',   icon: '✅' },
  push:             { text: 'Berabere',                color: 'text-yellow-400',  icon: '🤝' },
  lose:             { text: 'Kaybettin',               color: 'text-red-400',     icon: '❌' },
  bust:             { text: 'Battın! 21\'i Geçtin',   color: 'text-red-500',     icon: '💥' },
};

function CardDisplay({ card, hidden = false, delay = 0, small = false, skin = null }: {
  card: Card; hidden?: boolean; delay?: number; small?: boolean; skin?: CosmeticItem | null;
}) {
  const isRed = card.suit === '♥' || card.suit === '♦';
  const size = small ? 'w-11 h-16' : 'w-14 h-20 sm:w-16 sm:h-24';
  const skinClasses = getCardSkinClasses(skin);
  return (
    <motion.div
      initial={{ opacity: 0, y: -24, rotateY: 180 }}
      animate={{ opacity: 1, y: 0, rotateY: 0 }}
      transition={{ duration: 0.35, delay }}
      className={`${size} rounded-xl flex flex-col items-center justify-center font-bold shadow-lg shrink-0 ${
        hidden ? skinClasses.back : skinClasses.face
      }`}
    >
      {hidden ? (
        <span className="text-2xl">🂠</span>
      ) : (
        <>
          <span className={`${small ? 'text-sm' : 'text-base'} font-bold ${isRed ? 'text-red-500' : 'text-gray-900'}`}>
            {card.value}
          </span>
          <span className={`${small ? 'text-lg' : 'text-xl'} ${isRed ? 'text-red-500' : 'text-gray-900'}`}>
            {card.suit}
          </span>
        </>
      )}
    </motion.div>
  );
}

export default function BlackjackGamePage() {
  const navigate = useNavigate();
  const { user, updateCoins, addXP, recordGame } = useAuthStore();
  const { equipped } = useCosmeticsStore();

  const [deck, setDeck] = useState<Card[]>(() => createShuffledShoe());
  const [dealerCards, setDealerCards] = useState<Card[]>([]);
  const [hands, setHands] = useState<PlayerHand[]>([]);
  const [activeHandIdx, setActiveHandIdx] = useState(0);
  const [bet, setBet] = useState(50);
  const [phase, setPhase] = useState<Phase>('bet');
  const [showWinEffect, setShowWinEffect] = useState(false);
  const [insurancePaidOut, setInsurancePaidOut] = useState(0);
  const insuranceStakeRef = useRef(0);
  const [bjStats, setBjStats] = useState<BjSessionStats>({
    rounds: 0,
    totalRisked: 0,
    totalReturned: 0,
    bestRoundNet: 0,
  });
  const [showBjStats, setShowBjStats] = useState(false);

  useEffect(() => {
    if (!user?._id) return;
    try {
      const raw = localStorage.getItem(`bj_stats_v1_${user._id}`);
      if (!raw) return;
      const p = JSON.parse(raw) as BjSessionStats;
      if (p && typeof p.rounds === 'number') setBjStats(p);
    } catch {
      /* ignore */
    }
  }, [user?._id]);

  if (!user) { navigate('/auth'); return null; }

  const bets = [50, 100, 250, 500, 1000];

  const recordBjRound = (risked: number, returned: number) => {
    setBjStats(prev => {
      const roundNet = returned - risked;
      const next: BjSessionStats = {
        rounds: prev.rounds + 1,
        totalRisked: prev.totalRisked + risked,
        totalReturned: prev.totalReturned + returned,
        bestRoundNet: roundNet > prev.bestRoundNet ? roundNet : prev.bestRoundNet,
      };
      try {
        localStorage.setItem(`bj_stats_v1_${user._id}`, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const bjNetProfit = bjStats.totalReturned - bjStats.totalRisked;

  // ── Core helpers ──────────────────────────────────────────────────────────

  const runDealerAndResolve = (
    currentHands: PlayerHand[],
    currentDealerCards: Card[],
    currentDeck: Card[],
  ) => {
    const anyAlive = currentHands.some(h => h.result === null);

    let finalDealer = [...currentDealerCards];
    let remDeck = [...currentDeck];

    if (anyAlive) {
      while (handTotal(finalDealer) < 17) {
        remDeck = ensureMinCards(remDeck, 1);
        finalDealer.push(remDeck[0]);
        remDeck = remDeck.slice(1);
      }
    }

    const dFinal = handTotal(finalDealer);
    const dBust = dFinal > 21;

    const resolved = currentHands.map((h): PlayerHand => {
      if (h.result !== null) return h;
      const pFinal = handTotal(h.cards);
      if (dBust || pFinal > dFinal) return { ...h, result: 'win',  payout: h.bet * 2 };
      if (pFinal === dFinal)         return { ...h, result: 'push', payout: h.bet };
      return                                { ...h, result: 'lose', payout: 0 };
    });

    const totalPayout = resolved.reduce((s, h) => s + h.payout, 0);
    if (totalPayout > 0) {
      updateCoins(totalPayout);
    }

    const hasWin = resolved.some(h =>
      h.result === 'win' || h.result === 'blackjack' || h.result === 'five_card_charlie'
    );
    addXP(hasWin ? 30 : 5);
    recordGame(hasWin);

    if (hasWin) {
      void reportTaskProgress(user._id, [
        { condition: 'win_blackjack_2', increment: 1 },
        { condition: 'win_blackjack_5', increment: 1 },
        { condition: 'earn_coins_1000', increment: totalPayout },
      ]).catch(console.error);
    }

    const returned = resolved.reduce((s, h) => s + h.payout, 0);
    const risked = resolved.reduce((s, h) => s + h.bet, 0) + insuranceStakeRef.current;
    recordBjRound(risked, returned);
    insuranceStakeRef.current = 0;

    setDeck(remDeck);
    setDealerCards(finalDealer);
    setHands(resolved);
    setShowWinEffect(hasWin);
    setPhase('result');
  };

  const moveToNextHand = (updatedHands: PlayerHand[], updatedDeck: Card[], fromIdx: number) => {
    for (let i = fromIdx + 1; i < updatedHands.length; i++) {
      if (updatedHands[i].result === null) {
        setActiveHandIdx(i);
        setHands(updatedHands);
        setDeck(updatedDeck);
        return;
      }
    }
    runDealerAndResolve(updatedHands, dealerCards, updatedDeck);
  };

  // ── Actions ───────────────────────────────────────────────────────────────

  const deal = () => {
    if (user.coins < bet) return;
    insuranceStakeRef.current = 0;
    updateCoins(-bet);
    void reportTaskProgress(user._id, [
      { condition: 'play_blackjack_2',  increment: 1 },
      { condition: 'play_blackjack_30', increment: 1 },
    ]).catch(console.error);

    const shoe = ensureMinCards(deck, 4);
    const playerCards: Card[] = [shoe[0], shoe[2]];
    const dlCards: Card[] = [shoe[1], shoe[3]]; // [0] açık kart, [1] kapalı (hole)
    const remDeck = shoe.slice(4);

    setDeck(remDeck);
    setDealerCards(dlCards);
    setShowWinEffect(false);
    setInsurancePaidOut(0);
    setActiveHandIdx(0);

    const initial: PlayerHand = { cards: playerCards, bet, result: null, payout: 0 };

    if (isBlackjack(playerCards)) {
      if (isBlackjack(dlCards)) {
        updateCoins(bet);
        addXP(10);
        recordGame(false);
        setHands([{ ...initial, result: 'push', payout: bet }]);
        recordBjRound(bet, bet);
      } else {
        const pay = Math.floor(bet * 2.5);
        updateCoins(pay);
        addXP(50);
        recordGame(true);
        setShowWinEffect(true);
        void reportTaskProgress(user._id, [
          { condition: 'win_blackjack_2', increment: 1 },
          { condition: 'win_blackjack_5', increment: 1 },
          { condition: 'earn_coins_1000', increment: pay },
        ]).catch(console.error);
        setHands([{ ...initial, result: 'blackjack', payout: pay }]);
        recordBjRound(bet, pay);
      }
      setPhase('result');
      return;
    }

    setHands([initial]);

    // Insurance offer: dealer up-card is Ace
    if (dlCards[0].value === 'A') {
      setPhase('insurance');
    } else {
      setPhase('play');
    }
  };

  const handleInsurance = (take: boolean) => {
    const iAmt = Math.floor(bet / 2);
    const dealerBJ = isBlackjack(dealerCards);

    if (take) {
      if (user.coins < iAmt) return;
      insuranceStakeRef.current = iAmt;
      updateCoins(-iAmt);

      if (dealerBJ) {
        // Insurance wins 2:1 → return 3× the insurance bet (original + 2× profit)
        const payout = iAmt * 3;
        updateCoins(payout);
        setInsurancePaidOut(payout);
        const lost = hands.map(h => ({ ...h, result: 'lose' as HandResult, payout: 0 }));
        setHands(lost);
        addXP(10);
        recordGame(false);
        recordBjRound(bet + iAmt, payout);
        insuranceStakeRef.current = 0;
        setPhase('result');
        return;
      }
      // Insurance lost, continue
    } else {
      if (dealerBJ) {
        const lost = hands.map(h => ({ ...h, result: 'lose' as HandResult, payout: 0 }));
        setHands(lost);
        addXP(5);
        recordGame(false);
        recordBjRound(bet, 0);
        setPhase('result');
        return;
      }
    }

    setPhase('play');
  };

  const hit = () => {
    const hand = hands[activeHandIdx];
    if (!hand || hand.result !== null) return;

    const shoe = ensureMinCards(deck, 1);
    const newCard = shoe[0];
    const newCards = [...hand.cards, newCard];
    const newDeck = shoe.slice(1);
    const total = handTotal(newCards);

    if (total > 21) {
      const updated = hands.map((h, i) =>
        i === activeHandIdx ? { ...h, cards: newCards, result: 'bust' as HandResult, payout: 0 } : h
      );
      setHands(updated);
      setDeck(newDeck);
      moveToNextHand(updated, newDeck, activeHandIdx);
      return;
    }

    if (newCards.length === 5) {
      // Five Card Charlie: 2:1 payout
      const pay = hand.bet * 3;
      const updated = hands.map((h, i) =>
        i === activeHandIdx ? { ...h, cards: newCards, result: 'five_card_charlie' as HandResult, payout: pay } : h
      );
      setHands(updated);
      setDeck(newDeck);
      setShowWinEffect(true);
      moveToNextHand(updated, newDeck, activeHandIdx);
      return;
    }

    const updated = hands.map((h, i) =>
      i === activeHandIdx ? { ...h, cards: newCards } : h
    );
    setHands(updated);
    setDeck(newDeck);
  };

  const stand = () => {
    if (!hands[activeHandIdx] || hands[activeHandIdx].result !== null) return;
    moveToNextHand(hands, deck, activeHandIdx);
  };

  const doubleDown = () => {
    const hand = hands[activeHandIdx];
    if (!hand || hand.cards.length !== 2 || user.coins < hand.bet) return;

    updateCoins(-hand.bet);
    const shoe = ensureMinCards(deck, 1);
    const newCard = shoe[0];
    const newCards = [...hand.cards, newCard];
    const newDeck = shoe.slice(1);
    const doubled = hand.bet * 2;
    const total = handTotal(newCards);

    const bust = total > 21;
    const updated = hands.map((h, i) =>
      i === activeHandIdx
        ? { ...h, cards: newCards, bet: doubled, result: bust ? ('bust' as HandResult) : null, payout: 0 }
        : h
    );
    setHands(updated);
    setDeck(newDeck);
    // Always auto-stand after double (bust or not)
    moveToNextHand(updated, newDeck, activeHandIdx);
  };

  const splitHand = () => {
    const hand = hands[activeHandIdx];
    if (!hand || hand.cards.length !== 2) return;
    if (hand.cards[0].value !== hand.cards[1].value) return;
    if (user.coins < hand.bet) return;

    updateCoins(-hand.bet);

    const isAceSplit = hand.cards[0].value === 'A';
    let remDeck = ensureMinCards([...deck], 2);

    const h1Cards: Card[] = [hand.cards[0], remDeck[0]];
    remDeck = remDeck.slice(1);
    const h2Cards: Card[] = [hand.cards[1], remDeck[0]];
    remDeck = remDeck.slice(1);

    const h1: PlayerHand = { cards: h1Cards, bet: hand.bet, result: null, payout: 0 };
    const h2: PlayerHand = { cards: h2Cards, bet: hand.bet, result: null, payout: 0 };

    const newHands: PlayerHand[] = [
      ...hands.slice(0, activeHandIdx),
      h1,
      h2,
      ...hands.slice(activeHandIdx + 1),
    ];

    setDeck(remDeck);

    if (isAceSplit) {
      // As bölme: her ele sadece 1 kart, otomatik dur
      runDealerAndResolve(newHands, dealerCards, remDeck);
    } else {
      setHands(newHands);
      setActiveHandIdx(activeHandIdx);
    }
  };

  // ── Derived state ─────────────────────────────────────────────────────────

  const currentHand = hands[activeHandIdx] ?? null;
  const pTotal = currentHand ? handTotal(currentHand.cards) : 0;
  const dTotal = handTotal(dealerCards);

  const canHit    = phase === 'play' && !!currentHand && currentHand.result === null;
  const canDouble = canHit && currentHand.cards.length === 2 && user.coins >= currentHand.bet;
  const canSplit  = canHit && currentHand.cards.length === 2
                    && currentHand.cards[0].value === currentHand.cards[1].value
                    && user.coins >= currentHand.bet;

  const isMultiHand = hands.length > 1;
  const singleResult = !isMultiHand && hands[0]?.result;

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* ── Header ── */}
      <nav className="bg-gray-900/80 backdrop-blur border-b border-gray-800 sticky top-0 z-50">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between">
          <button
            onClick={() => navigate('/home')}
            className="text-sm text-gray-400 hover:text-white transition-colors"
          >
            ← Ana Sayfa
          </button>
          <span className="font-bold text-[#C9A84C]" style={{ fontFamily: 'Cinzel, serif' }}>
            🃏 Blackjack
          </span>
          <div className="flex items-center gap-1.5 bg-yellow-500/10 border border-yellow-600/30 px-3 py-1.5 rounded-lg">
            <span className="text-sm">🪙</span>
            <span
              className="font-bold text-[#C9A84C] text-sm"
              style={{ fontFamily: 'JetBrains Mono, monospace' }}
            >
              {user.coins.toLocaleString('tr-TR')}
            </span>
          </div>
        </div>
      </nav>

      <div className="max-w-lg mx-auto px-4 py-6 space-y-4">
        <div className="rounded-2xl border border-white/10 bg-[#111827]">
          <button
            type="button"
            className="flex w-full items-center justify-between px-4 py-3 text-sm font-semibold text-gray-300"
            onClick={() => setShowBjStats(v => !v)}
          >
            <span>📊 İstatistiklerim</span>
            <span className="text-xs text-gray-500">{showBjStats ? '▲' : '▼'}</span>
          </button>
          <AnimatePresence>
            {showBjStats && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="grid grid-cols-2 gap-2 px-4 pb-4">
                  {[
                    ['Toplam El', String(bjStats.rounds)],
                    ['Net Kâr', `${bjNetProfit >= 0 ? '+' : ''}${bjNetProfit.toLocaleString('tr-TR')} 🪙`],
                    ['Toplam Kazanç', `+${bjStats.totalReturned.toLocaleString('tr-TR')}`],
                    ['Toplam Bahis', `−${bjStats.totalRisked.toLocaleString('tr-TR')}`],
                    ['En İyi Tur', `+${bjStats.bestRoundNet.toLocaleString('tr-TR')} 🪙`],
                  ].map(([label, value]) => (
                    <div key={String(label)} className="rounded-xl bg-white/5 p-2.5">
                      <div className="mb-0.5 text-xs text-gray-500">{label}</div>
                      <div
                        className={`font-mono font-bold text-sm ${
                          label === 'Net Kâr'
                            ? bjNetProfit >= 0
                              ? 'text-green-400'
                              : 'text-red-400'
                            : 'text-white'
                        }`}
                      >
                        {value}
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ── Oyun Masası ── */}
        <div className="relative bg-green-900 border-4 border-green-700 rounded-2xl p-5 shadow-2xl min-h-[400px] flex flex-col justify-between overflow-hidden">
          <WinEffectOverlay effect={equipped.effect} active={showWinEffect} />

          {/* Karışık ayakkabı — metin kartlardan ayrı, yüksek kontrast */}
          <div
            className="absolute top-3 right-3 z-10 flex flex-col items-stretch gap-2 pointer-events-none select-none max-w-[8.5rem]"
            aria-hidden
          >
            <div className="relative mx-auto h-14 w-11 shrink-0 overflow-visible">
              {[0, 1, 2].map((layer) => {
                const hasCards = deck.length > 0;
                return (
                  <div
                    key={layer}
                    className={`absolute rounded-md shadow-lg ${
                      hasCards
                        ? 'border border-slate-900/80 bg-gradient-to-br from-slate-800 via-slate-900 to-black ring-1 ring-black/40'
                        : 'border border-slate-700/60 bg-slate-900/70'
                    }`}
                    style={{
                      width: '2.65rem',
                      height: '3.65rem',
                      top: layer * -2.5,
                      left: layer * 1.5,
                      zIndex: 3 - layer,
                      opacity: hasCards ? 1 - layer * 0.12 : 0.45 - layer * 0.1,
                    }}
                  />
                );
              })}
            </div>
            <div className="rounded-lg border border-black/50 bg-gray-950/95 px-2.5 py-2 text-center shadow-[0_4px_14px_rgba(0,0,0,0.55)] backdrop-blur-sm">
              <div className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                {SHOE_DECK_COUNT} deste
              </div>
              <div
                className="mt-1 font-mono text-sm font-bold tabular-nums leading-none text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.9)]"
                style={{ fontFamily: 'JetBrains Mono, monospace' }}
              >
                Kalan: {deck.length}
              </div>
            </div>
          </div>

          {/* Kurpiyer */}
          <div className="pr-24 sm:pr-28">
            <div className="text-green-400 text-xs font-bold mb-2 tracking-widest">
              KURPİYER
              {phase === 'result' && dealerCards.length > 0 && (
                <span className="ml-2 text-white">({dTotal})</span>
              )}
            </div>
            <div className="flex gap-2 flex-wrap min-h-[80px]">
              {dealerCards.map((card, i) => (
                <CardDisplay
                  key={`${card.suit}-${card.value}-${i}`}
                  card={card}
                  hidden={i === 1 && phase !== 'result'}
                  delay={i < 2 ? i * 0.15 : 0}
                  skin={equipped.card}
                />
              ))}
            </div>
          </div>

          {/* Merkez mesajlar */}
          <AnimatePresence mode="wait">
            {phase === 'insurance' && (
              <motion.div
                key="insurance"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="text-center py-3 space-y-1"
              >
                <div className="text-yellow-400 font-bold text-xl">🛡️ SİGORTA?</div>
                <div className="text-gray-300 text-sm">
                  Kurpiyer <span className="font-bold text-white">As</span> gösteriyor.
                </div>
                <div className="text-gray-400 text-xs">
                  Sigorta = {Math.floor(bet / 2).toLocaleString('tr-TR')} 🪙 &nbsp;|&nbsp; Ödeme: 2:1
                </div>
              </motion.div>
            )}

            {phase === 'result' && singleResult && (
              <motion.div
                key="result"
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center py-3 space-y-1"
              >
                <div
                  className={`text-2xl font-bold ${RESULT_LABEL[singleResult].color}`}
                  style={{ fontFamily: 'Cinzel, serif' }}
                >
                  {RESULT_LABEL[singleResult].icon} {RESULT_LABEL[singleResult].text}
                </div>
                {hands[0].payout > 0 && (
                  <div
                    className="text-[#C9A84C] font-bold"
                    style={{ fontFamily: 'JetBrains Mono, monospace' }}
                  >
                    +{hands[0].payout.toLocaleString('tr-TR')} 🪙
                  </div>
                )}
                {insurancePaidOut > 0 && singleResult === 'lose' && (
                  <div className="text-yellow-400 text-sm">
                    🛡️ Sigorta kazandı! +{insurancePaidOut.toLocaleString('tr-TR')} 🪙
                  </div>
                )}
              </motion.div>
            )}

            {phase === 'bet' && hands.length === 0 && (
              <motion.div
                key="idle"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center py-4 text-green-600 text-sm"
              >
                Bahsinizi seçin ve DAĞIT'a basın
              </motion.div>
            )}
          </AnimatePresence>

          {/* Oyuncu eli/elleri */}
          <div>
            {isMultiHand ? (
              <div className="flex gap-3 flex-wrap">
                {hands.map((hand, idx) => {
                  const isActive = idx === activeHandIdx && phase === 'play' && hand.result === null;
                  const hTotal = handTotal(hand.cards);
                  const hResult = hand.result;
                  return (
                    <motion.div
                      key={idx}
                      animate={{ scale: isActive ? 1.02 : 1 }}
                      className={`flex-1 min-w-0 rounded-xl p-2 border-2 transition-colors ${
                        isActive ? 'border-yellow-400 bg-green-800/60' : 'border-green-700/60 bg-green-900/40'
                      }`}
                    >
                      <div className="text-xs font-bold mb-1 flex items-center gap-2">
                        <span className="text-green-300">EL {idx + 1}</span>
                        <span className="text-white">({hTotal})</span>
                        <span className="text-[#C9A84C] text-xs">{hand.bet} 🪙</span>
                        {hResult && (
                          <span className={RESULT_LABEL[hResult].color}>
                            {RESULT_LABEL[hResult].icon}
                          </span>
                        )}
                      </div>
                      <div className="flex gap-1 flex-wrap">
                        {hand.cards.map((card, i) => (
                          <CardDisplay key={`${card.suit}-${card.value}-${i}`} card={card} delay={i < 2 ? i * 0.08 : 0} small skin={equipped.card} />
                        ))}
                      </div>
                      {hResult && hand.payout > 0 && (
                        <div className="text-[#C9A84C] text-xs mt-1 font-bold">
                          +{hand.payout.toLocaleString('tr-TR')} 🪙
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            ) : (
              <div>
                <div className="text-green-400 text-xs font-bold mb-2 tracking-widest">
                  OYUNCU
                  {currentHand && <span className="ml-2 text-white">({pTotal})</span>}
                  {currentHand && (
                    <span className="ml-2 text-[#C9A84C]">{currentHand.bet} 🪙</span>
                  )}
                </div>
                <div className="flex gap-2 flex-wrap min-h-[80px]">
                  {currentHand?.cards.map((card, i) => (
                    <CardDisplay key={`${card.suit}-${card.value}-${i}`} card={card} delay={i < 2 ? i * 0.15 : 0} skin={equipped.card} />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── Sigorta butonları ── */}
        {phase === 'insurance' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-2 gap-3">
            <button
              onClick={() => handleInsurance(true)}
              disabled={user.coins < Math.floor(bet / 2)}
              className="py-3 bg-yellow-600 hover:bg-yellow-500 active:bg-yellow-700 rounded-xl font-bold transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              🛡️ SİGORTA AL
              <span className="block text-xs font-normal opacity-80">
                {Math.floor(bet / 2).toLocaleString('tr-TR')} 🪙
              </span>
            </button>
            <button
              onClick={() => handleInsurance(false)}
              className="py-3 bg-gray-700 hover:bg-gray-600 active:bg-gray-800 rounded-xl font-bold transition-colors"
            >
              GEÇ
            </button>
          </motion.div>
        )}

        {/* ── Oyun aksiyonları ── */}
        {phase === 'play' && currentHand && currentHand.result === null && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            {/* Ana butonlar */}
            <div className="grid grid-cols-2 gap-3 mb-3">
              <button
                onClick={hit}
                disabled={!canHit}
                className="py-3 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 rounded-xl font-bold transition-colors"
              >
                ÇEK
              </button>
              <button
                onClick={stand}
                className="py-3 bg-red-600 hover:bg-red-500 active:bg-red-700 rounded-xl font-bold transition-colors"
              >
                DUR
              </button>
            </div>

            {/* Opsiyonel butonlar */}
            {(canDouble || canSplit) && (
              <div className={`grid gap-3 ${canDouble && canSplit ? 'grid-cols-2' : 'grid-cols-1'}`}>
                {canDouble && (
                  <button
                    onClick={doubleDown}
                    className="py-3 bg-purple-600 hover:bg-purple-500 active:bg-purple-700 rounded-xl font-bold transition-colors"
                  >
                    İKİYE KATLA
                    <span className="block text-xs font-normal opacity-80">
                      +{currentHand.bet.toLocaleString('tr-TR')} 🪙
                    </span>
                  </button>
                )}
                {canSplit && (
                  <button
                    onClick={splitHand}
                    className="py-3 bg-orange-600 hover:bg-orange-500 active:bg-orange-700 rounded-xl font-bold transition-colors"
                  >
                    BÖLDÜR
                    <span className="block text-xs font-normal opacity-80">
                      +{currentHand.bet.toLocaleString('tr-TR')} 🪙
                    </span>
                  </button>
                )}
              </div>
            )}
          </motion.div>
        )}

        {/* ── Bahis fazı ── */}
        {phase === 'bet' && (
          <div className="space-y-3">
            <div className="text-sm text-gray-400 text-center">Bahis Seç</div>
            <div className="flex gap-2 justify-center flex-wrap">
              {bets.map(b => (
                <button
                  key={b}
                  onClick={() => setBet(b)}
                  disabled={user.coins < b}
                  className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                    bet === b
                      ? 'bg-[#C9A84C] text-gray-900'
                      : user.coins < b
                      ? 'bg-gray-800 text-gray-600 cursor-not-allowed'
                      : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                  }`}
                >
                  {b.toLocaleString('tr-TR')} 🪙
                </button>
              ))}
            </div>
            <button
              onClick={deal}
              disabled={user.coins < bet}
              className="w-full py-4 bg-[#C9A84C] hover:bg-[#E5C76B] active:bg-[#B8952A] text-gray-900 font-bold rounded-2xl text-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ fontFamily: 'Cinzel, serif' }}
            >
              DAĞIT — {bet.toLocaleString('tr-TR')} 🪙
            </button>
          </div>
        )}

        {/* ── Sonuç / Yeni el ── */}
        {phase === 'result' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
            {isMultiHand && (
              <div className="bg-gray-900 rounded-xl p-3 space-y-1.5">
                {hands.map((h, i) => h.result && (
                  <div key={i} className={`flex justify-between items-center text-sm font-bold ${RESULT_LABEL[h.result].color}`}>
                    <span>{RESULT_LABEL[h.result].icon} El {i + 1}: {RESULT_LABEL[h.result].text}</span>
                    {h.payout > 0 && (
                      <span style={{ fontFamily: 'JetBrains Mono, monospace' }}>
                        +{h.payout.toLocaleString('tr-TR')} 🪙
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
            <button
              onClick={() => {
                setPhase('bet');
                setHands([]);
                setDealerCards([]);
                setShowWinEffect(false);
                setInsurancePaidOut(0);
                setActiveHandIdx(0);
              }}
              className="w-full py-4 bg-[#C9A84C] hover:bg-[#E5C76B] active:bg-[#B8952A] text-gray-900 font-bold rounded-2xl text-lg transition-colors"
              style={{ fontFamily: 'Cinzel, serif' }}
            >
              YENİ EL
            </button>
          </motion.div>
        )}

        {/* ── Kural özeti ── */}
        {phase === 'bet' && (
          <div className="text-center text-xs text-gray-600 space-y-0.5">
            <div>
              {SHOE_DECK_COUNT} desteli ayakkabı (sayfada hazır karışık) &nbsp;·&nbsp; Blackjack 3:2 &nbsp;·&nbsp; Beş Kart 2:1
            </div>
            <div>Kurpiyer 17&apos;de durur</div>
            <div>İkiye Katla &nbsp;·&nbsp; Böldür &nbsp;·&nbsp; Sigorta (Kurpiyer As'ta)</div>
          </div>
        )}
      </div>
    </div>
  );
}
