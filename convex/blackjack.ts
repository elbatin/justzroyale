/**
 * Blackjack Core Logic
 * 
 * Bu modül Blackjack oyununun temel fonksiyonlarını içerir:
 * - calculateHandValue: El değeri hesaplama (As hesaplama ile)
 * - isBlackjack: Blackjack kontrolü
 * - shuffleDeck: 6 deste (312 kart) karıştırma
 * - dealCard: Server-side RNG ile kart dağıtma
 * 
 * Gereksinimler: 6.1, 6.2, 6.16
 */

import { v } from "convex/values";

// ============================================================================
// Types
// ============================================================================

export const cardSchema = v.object({
  suit: v.union(
    v.literal("hearts"),
    v.literal("diamonds"),
    v.literal("clubs"),
    v.literal("spades")
  ),
  value: v.union(
    v.literal("2"), v.literal("3"), v.literal("4"), v.literal("5"),
    v.literal("6"), v.literal("7"), v.literal("8"), v.literal("9"),
    v.literal("10"), v.literal("J"), v.literal("Q"), v.literal("K"), v.literal("A")
  ),
});

export type Card = {
  suit: 'hearts' | 'diamonds' | 'clubs' | 'spades';
  value: '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K' | 'A';
};

export type Deck = Card[];

// ============================================================================
// Core Functions
// ============================================================================

/**
 * calculateHandValue - El değerini hesaplar (As hesaplama ile)
 * 
 * As kartları akıllıca hesaplanır:
 * - Başlangıçta her As 11 olarak sayılır
 * - Toplam 21'i geçerse, As'lar birer birer 1'e düşürülür
 * - J, Q, K kartları 10 değerindedir
 * 
 * @param cards - Hesaplanacak kartlar
 * @returns El değeri (0-21 arası, veya 21'den büyük bust durumu)
 * 
 * Gereksinim 6.2: As hesaplama (1 veya 11)
 */
export function calculateHandValue(cards: Card[]): number {
  let total = 0;
  let aces = 0;
  
  for (const card of cards) {
    if (card.value === 'A') {
      aces++;
      total += 11;
    } else if (['J', 'Q', 'K'].includes(card.value)) {
      total += 10;
    } else {
      total += parseInt(card.value);
    }
  }
  
  // As'ları 1 olarak say eğer toplam 21'i geçiyorsa
  while (total > 21 && aces > 0) {
    total -= 10;
    aces--;
  }
  
  return total;
}

/**
 * isBlackjack - Elin blackjack olup olmadığını kontrol eder
 * 
 * Blackjack: Tam olarak 2 kart ve toplam 21
 * - Bir As (11) + bir 10 değerli kart (10, J, Q, K)
 * 
 * @param cards - Kontrol edilecek kartlar
 * @returns true ise blackjack, false değilse
 * 
 * Gereksinim 6.1: Blackjack oyun mekaniği
 */
export function isBlackjack(cards: Card[]): boolean {
  if (cards.length !== 2) {
    return false;
  }
  
  const value = calculateHandValue(cards);
  return value === 21;
}

/**
 * shuffleDeck - 6 deste (312 kart) oluşturur ve karıştırır
 * 
 * 6 standart deste (her biri 52 kart) = 312 kart toplam
 * Fisher-Yates shuffle algoritması ile karıştırılır
 * 
 * @returns Karıştırılmış 312 kartlık deste
 * 
 * Gereksinim 6.16: 6 deste kullanımı (312 kart)
 */
export function shuffleDeck(): Deck {
  const suits: Card['suit'][] = ['hearts', 'diamonds', 'clubs', 'spades'];
  const values: Card['value'][] = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
  
  const deck: Deck = [];
  
  // 6 deste oluştur (6 * 52 = 312 kart)
  for (let deckNum = 0; deckNum < 6; deckNum++) {
    for (const suit of suits) {
      for (const value of values) {
        deck.push({ suit, value });
      }
    }
  }
  
  // Fisher-Yates shuffle algoritması
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  
  return deck;
}

/**
 * dealCard - Desteden bir kart dağıtır (server-side RNG)
 * 
 * Desteden rastgele bir kart seçer ve o kartı desteden çıkarır.
 * Server-side RNG kullanarak adil dağıtım sağlar.
 * 
 * @param deck - Kart dağıtılacak deste (mutate edilir)
 * @returns Dağıtılan kart, veya undefined eğer deste boşsa
 * 
 * Gereksinim 6.1: Blackjack oyun mekaniği (dealer 17'de durur)
 */
export function dealCard(deck: Deck): Card | undefined {
  if (deck.length === 0) {
    return undefined;
  }
  
  // Server-side RNG ile rastgele index seç
  const randomIndex = Math.floor(Math.random() * deck.length);
  
  // Kartı desteden çıkar ve döndür
  const card = deck.splice(randomIndex, 1)[0];
  
  return card;
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * getCardDisplayValue - Kartın görüntüleme değerini döndürür
 * 
 * @param card - Görüntülenecek kart
 * @returns Kart değeri string olarak (örn: "A♠", "K♥", "10♦")
 */
export function getCardDisplayValue(card: Card): string {
  const suitSymbols = {
    hearts: '♥',
    diamonds: '♦',
    clubs: '♣',
    spades: '♠'
  };
  
  return `${card.value}${suitSymbols[card.suit]}`;
}

/**
 * isBust - Elin bust olup olmadığını kontrol eder
 * 
 * @param cards - Kontrol edilecek kartlar
 * @returns true ise bust (21'den büyük), false değilse
 */
export function isBust(cards: Card[]): boolean {
  return calculateHandValue(cards) > 21;
}

/**
 * isSoftHand - Elin soft hand olup olmadığını kontrol eder
 * 
 * Soft hand: 11 olarak sayılan en az bir As içeren el
 * 
 * @param cards - Kontrol edilecek kartlar
 * @returns true ise soft hand, false değilse
 */
export function isSoftHand(cards: Card[]): boolean {
  let total = 0;
  let aces = 0;
  
  for (const card of cards) {
    if (card.value === 'A') {
      aces++;
      total += 11;
    } else if (['J', 'Q', 'K'].includes(card.value)) {
      total += 10;
    } else {
      total += parseInt(card.value);
    }
  }
  
  // Eğer toplam 21 veya altındaysa ve en az bir As 11 olarak sayılıyorsa
  return total <= 21 && aces > 0;
}


// ============================================================================
// Mutations
// ============================================================================

import { mutation, MutationCtx, internalMutation } from "./_generated/server";
import { Id } from "./_generated/dataModel";
import { computeCasinoPayoutFactor } from "./rtpHelper";

/**
 * Helper function to get user by ID
 */
async function getUserById(ctx: MutationCtx, userId: Id<"users">) {
  const user = await ctx.db.get(userId);
  return user;
}

/**
 * Internal helper to deduct coins atomically
 */
async function deductCoinsInternal(
  ctx: MutationCtx,
  userId: Id<"users">,
  amount: number,
  note: string,
  gameSessionId?: Id<"game_sessions">
) {
  const user = await ctx.db.get(userId);
  if (!user) {
    throw new Error("Kullanıcı bulunamadı");
  }

  if (amount <= 0) {
    throw new Error("Miktar pozitif olmalıdır");
  }

  const balanceBefore = user.coins;
  const balanceAfter = balanceBefore - amount;

  if (balanceAfter < 0) {
    throw new Error("Yetersiz bakiye");
  }

  const now = Date.now();

  await ctx.db.patch(userId, {
    coins: balanceAfter,
    totalSpent: user.totalSpent + amount,
  });

  await ctx.db.insert("transactions", {
    userId,
    type: "game_loss",
    amount: -amount,
    balanceBefore,
    balanceAfter,
    gameSessionId,
    note,
    createdAt: now,
  });

  return { balanceBefore, balanceAfter };
}

/**
 * Internal helper to add coins atomically
 */
async function addCoinsInternal(
  ctx: MutationCtx,
  userId: Id<"users">,
  amount: number,
  note: string,
  gameSessionId?: Id<"game_sessions">
) {
  const user = await ctx.db.get(userId);
  if (!user) {
    throw new Error("Kullanıcı bulunamadı");
  }

  if (amount <= 0) {
    throw new Error("Miktar pozitif olmalıdır");
  }

  const balanceBefore = user.coins;
  const balanceAfter = balanceBefore + amount;

  const now = Date.now();

  await ctx.db.patch(userId, {
    coins: balanceAfter,
    totalEarned: user.totalEarned + amount,
  });

  await ctx.db.insert("transactions", {
    userId,
    type: "game_win",
    amount,
    balanceBefore,
    balanceAfter,
    gameSessionId,
    note,
    createdAt: now,
  });

  return { balanceBefore, balanceAfter };
}

/**
 * startBlackjackHand - Yeni bir blackjack eli başlatır
 * 
 * Validasyonlar:
 * - Kullanıcı kimlik doğrulaması
 * - Bahis limitleri (50-5,000 standart, 10,000 VIP)
 * - Yeterli bakiye kontrolü
 * 
 * İşlemler:
 * 1. Bahis miktarını düşür (deductCoins)
 * 2. Yeni deste oluştur ve karıştır
 * 3. Oyuncuya 2 kart dağıt
 * 4. Dealer'a 2 kart dağıt (1 açık, 1 kapalı)
 * 5. Game session ve blackjack hand kaydet
 * 
 * Gereksinimler: 6.3, 6.7, 6.8, 6.9, 3.11
 */
export const startBlackjackHand = mutation({
  args: {
    userId: v.id("users"),
    betAmount: v.number(),
  },
  handler: async (ctx, args) => {
    // Kullanıcı kontrolü
    const user = await getUserById(ctx, args.userId);
    if (!user) {
      throw new Error("Kullanıcı bulunamadı");
    }

    // Bahis limiti kontrolü (Gereksinim 6.7, 6.8, 6.9)
    const minBet = 50;
    const maxBet = user.role === "vip" ? 10000 : 5000;

    if (args.betAmount < minBet || args.betAmount > maxBet) {
      throw new Error(`Bahis miktarı ${minBet}-${maxBet} coin arasında olmalıdır`);
    }

    // Yeterli bakiye kontrolü
    if (user.coins < args.betAmount) {
      throw new Error("Yetersiz bakiye");
    }

    // Bahis miktarını düş (Gereksinim 3.11)
    await deductCoinsInternal(
      ctx,
      user._id,
      args.betAmount,
      "Blackjack bahis"
    );

    // Yeni deste oluştur ve karıştır
    const deck = shuffleDeck();

    // Oyuncuya 2 kart dağıt
    const playerCards: Card[] = [
      dealCard(deck)!,
      dealCard(deck)!,
    ];

    // Dealer'a 2 kart dağıt
    const dealerCards: Card[] = [
      dealCard(deck)!,
      dealCard(deck)!,
    ];

    const playerTotal = calculateHandValue(playerCards);
    const dealerTotal = calculateHandValue(dealerCards);

    const now = Date.now();

    // Game session oluştur (geçici, sonuç henüz belli değil)
    const sessionId = await ctx.db.insert("game_sessions", {
      userId: user._id,
      gameType: "blackjack",
      betAmount: args.betAmount,
      result: "loss", // Geçici, sonuç belli olunca güncellenecek
      payout: 0,
      coinsBefore: user.coins + args.betAmount, // Bahis düşmeden önceki bakiye
      coinsAfter: user.coins,
      xpEarned: 0, // Henüz XP verilmedi
      createdAt: now,
    });

    // Blackjack hand kaydı oluştur
    const handId = await ctx.db.insert("blackjack_hands", {
      sessionId,
      userId: user._id,
      playerCards,
      dealerCards,
      playerTotal,
      dealerTotal,
      actions: [],
      isBlackjack: isBlackjack(playerCards),
      isBust: false,
      result: "in_progress",
      createdAt: now,
    });

    // Eğer oyuncu blackjack yaptıysa, otomatik olarak stand
    if (isBlackjack(playerCards)) {
      // Dealer'ın da blackjack yapıp yapmadığını kontrol et
      if (isBlackjack(dealerCards)) {
        // Push (beraberlik)
        return await finalizeHand(ctx, handId, "push");
      } else {
        // Oyuncu kazandı (blackjack 3:2)
        return await finalizeHand(ctx, handId, "blackjack");
      }
    }

    return {
      handId,
      sessionId,
      playerCards,
      dealerCards: [dealerCards[1]], // Sadece açık kartı göster (2. dağıtılan = açık kart)
      playerTotal,
      dealerUpCard: dealerCards[1],
      canHit: true,
      canStand: true,
      canDoubleDown: true,
      canSplit: playerCards[0].value === playerCards[1].value,
      canInsurance: dealerCards[1].value === "A",
    };
  },
});

/**
 * hitCard - Oyuncuya bir kart daha dağıtır
 * 
 * Validasyonlar:
 * - El mevcut ve in_progress durumunda
 * - Oyuncu bust olmamış
 * 
 * İşlemler:
 * 1. Yeni kart dağıt
 * 2. El toplamını güncelle
 * 3. Bust kontrolü yap
 * 4. Eğer bust ise eli sonlandır
 * 
 * Gereksinim: 6.10
 */
export const hitCard = mutation({
  args: {
    handId: v.id("blackjack_hands"),
  },
  handler: async (ctx, args) => {
    // El kaydını al
    const hand = await ctx.db.get(args.handId);
    if (!hand) {
      throw new Error("El bulunamadı");
    }

    if (hand.result !== "in_progress") {
      throw new Error("El zaten tamamlanmış");
    }

    if (hand.isBust) {
      throw new Error("El zaten bust olmuş");
    }

    // Yeni deste oluştur (her el için yeni deste)
    const deck = shuffleDeck();

    // Yeni kart dağıt
    const newCard = dealCard(deck)!;
    const updatedPlayerCards = [...hand.playerCards, newCard];
    const updatedPlayerTotal = calculateHandValue(updatedPlayerCards);

    // Bust kontrolü
    const isBustNow = isBust(updatedPlayerCards);

    // Aksiyonu kaydet
    const updatedActions = [...hand.actions, "hit"];

    // El kaydını güncelle
    await ctx.db.patch(args.handId, {
      playerCards: updatedPlayerCards,
      playerTotal: updatedPlayerTotal,
      actions: updatedActions,
      isBust: isBustNow,
    });

    // Eğer bust ise eli sonlandır
    if (isBustNow) {
      return await finalizeHand(ctx, args.handId, "bust");
    }

    // Five Card Charlie kontrolü (5 kart ve bust değil = 2:1 ödeme)
    if (updatedPlayerCards.length === 5 && !isBustNow) {
      return await finalizeHand(ctx, args.handId, "five_card_charlie");
    }

    return {
      handId: args.handId,
      playerCards: updatedPlayerCards,
      playerTotal: updatedPlayerTotal,
      isBust: isBustNow,
      canHit: !isBustNow,
      canStand: !isBustNow,
      canDoubleDown: false, // Hit sonrası double down yapılamaz
      canSplit: false,
    };
  },
});

/**
 * stand - Oyuncu stand yapar, dealer oynar ve el sonuçlanır
 * 
 * Dealer kuralları (Gereksinim 6.3):
 * - 17 veya üzeri: Stand
 * - 16 veya altı: Hit
 * - Soft 17: Stand
 * 
 * Kazanç hesaplama:
 * - Blackjack: 3:2 (Gereksinim 6.4)
 * - Normal kazanç: 1:1 (Gereksinim 6.5)
 * - Push: Bahis iadesi (Gereksinim 6.6)
 * 
 * Gereksinim: 6.3, 6.4, 6.5, 6.6, 6.17
 */
export const stand = mutation({
  args: {
    handId: v.id("blackjack_hands"),
  },
  handler: async (ctx, args) => {
    // El kaydını al
    const hand = await ctx.db.get(args.handId);
    if (!hand) {
      throw new Error("El bulunamadı");
    }

    if (hand.result !== "in_progress") {
      throw new Error("El zaten tamamlanmış");
    }

    // Aksiyonu kaydet
    const updatedActions = [...hand.actions, "stand"];
    await ctx.db.patch(args.handId, {
      actions: updatedActions,
    });

    // Dealer oynar
    return await playDealerAndFinalize(ctx, args.handId);
  },
});

/**
 * doubleDown - Bahsi iki katına çıkarır ve tek kart dağıtır
 * 
 * Validasyonlar:
 * - Sadece ilk 2 kart ile yapılabilir
 * - Yeterli bakiye kontrolü
 * 
 * İşlemler:
 * 1. Ek bahis miktarını düş
 * 2. Tek kart dağıt
 * 3. Otomatik stand
 * 
 * Gereksinim: 6.11
 */
export const doubleDown = mutation({
  args: {
    handId: v.id("blackjack_hands"),
  },
  handler: async (ctx, args) => {
    // El kaydını al
    const hand = await ctx.db.get(args.handId);
    if (!hand) {
      throw new Error("El bulunamadı");
    }

    if (hand.result !== "in_progress") {
      throw new Error("El zaten tamamlanmış");
    }

    // Sadece ilk 2 kart ile double down yapılabilir
    if (hand.playerCards.length !== 2) {
      throw new Error("Double down sadece ilk 2 kart ile yapılabilir");
    }

    // Session kaydını al
    const session = await ctx.db.get(hand.sessionId);
    if (!session) {
      throw new Error("Session bulunamadı");
    }

    // Kullanıcıyı al
    const user = await ctx.db.get(hand.userId);
    if (!user) {
      throw new Error("Kullanıcı bulunamadı");
    }

    // Yeterli bakiye kontrolü (ek bahis için)
    if (user.coins < session.betAmount) {
      throw new Error("Double down için yetersiz bakiye");
    }

    // Ek bahis miktarını düş
    await deductCoinsInternal(
      ctx,
      user._id,
      session.betAmount,
      "Blackjack double down",
      hand.sessionId
    );

    // Session'daki bahis miktarını güncelle
    await ctx.db.patch(hand.sessionId, {
      betAmount: session.betAmount * 2,
    });

    // Yeni deste oluştur
    const deck = shuffleDeck();

    // Tek kart dağıt
    const newCard = dealCard(deck)!;
    const updatedPlayerCards = [...hand.playerCards, newCard];
    const updatedPlayerTotal = calculateHandValue(updatedPlayerCards);

    // Bust kontrolü
    const isBustNow = isBust(updatedPlayerCards);

    // Aksiyonu kaydet
    const updatedActions = [...hand.actions, "double"];

    // El kaydını güncelle
    await ctx.db.patch(args.handId, {
      playerCards: updatedPlayerCards,
      playerTotal: updatedPlayerTotal,
      actions: updatedActions,
      isBust: isBustNow,
    });

    // Eğer bust ise eli sonlandır
    if (isBustNow) {
      return await finalizeHand(ctx, args.handId, "bust");
    }

    // Otomatik stand (double down sonrası)
    return await playDealerAndFinalize(ctx, args.handId);
  },
});

/**
 * split - Aynı değerdeki iki kartı böler ve iki el oluşturur
 * 
 * Validasyonlar:
 * - İki kart aynı değerde olmalı
 * - Yeterli bakiye kontrolü (ikinci el için)
 * 
 * İşlemler:
 * 1. İkinci el için bahis düş
 * 2. İki ayrı el oluştur
 * 3. Her ele birer kart dağıt
 * 4. As split ise özel kural (her As'a tek kart)
 * 
 * Gereksinim: 6.12, 6.13
 */
export const split = mutation({
  args: {
    handId: v.id("blackjack_hands"),
  },
  handler: async (ctx, args) => {
    // El kaydını al
    const hand = await ctx.db.get(args.handId);
    if (!hand) {
      throw new Error("El bulunamadı");
    }

    if (hand.result !== "in_progress") {
      throw new Error("El zaten tamamlanmış");
    }

    // Sadece 2 kart ile split yapılabilir
    if (hand.playerCards.length !== 2) {
      throw new Error("Split sadece 2 kart ile yapılabilir");
    }

    // Kartlar aynı değerde olmalı (Gereksinim 6.12)
    const card1Value = hand.playerCards[0].value;
    const card2Value = hand.playerCards[1].value;

    if (card1Value !== card2Value) {
      throw new Error("Split için kartlar aynı değerde olmalıdır");
    }

    // Session kaydını al
    const session = await ctx.db.get(hand.sessionId);
    if (!session) {
      throw new Error("Session bulunamadı");
    }

    // Kullanıcıyı al
    const user = await ctx.db.get(hand.userId);
    if (!user) {
      throw new Error("Kullanıcı bulunamadı");
    }

    // Yeterli bakiye kontrolü (ikinci el için)
    if (user.coins < session.betAmount) {
      throw new Error("Split için yetersiz bakiye");
    }

    // İkinci el için bahis düş
    await deductCoinsInternal(
      ctx,
      user._id,
      session.betAmount,
      "Blackjack split",
      hand.sessionId
    );

    // Yeni deste oluştur
    const deck = shuffleDeck();

    // As split kontrolü (Gereksinim 6.13)
    const isAceSplit = card1Value === "A";

    // İlk el: İlk kart + yeni kart
    const hand1Cards = [hand.playerCards[0], dealCard(deck)!];
    const hand1Total = calculateHandValue(hand1Cards);

    // İkinci el: İkinci kart + yeni kart
    const hand2Cards = [hand.playerCards[1], dealCard(deck)!];
    const hand2Total = calculateHandValue(hand2Cards);

    // İlk eli güncelle
    await ctx.db.patch(args.handId, {
      playerCards: hand1Cards,
      playerTotal: hand1Total,
      actions: ["split"],
      result: isAceSplit ? "split_aces_complete" : "in_progress",
    });

    // İkinci el için yeni session oluştur
    const session2Id = await ctx.db.insert("game_sessions", {
      userId: user._id,
      gameType: "blackjack",
      betAmount: session.betAmount,
      result: "loss",
      payout: 0,
      coinsBefore: user.coins + session.betAmount,
      coinsAfter: user.coins,
      xpEarned: 0,
      createdAt: Date.now(),
    });

    // İkinci el kaydı oluştur
    const hand2Id = await ctx.db.insert("blackjack_hands", {
      sessionId: session2Id,
      userId: user._id,
      playerCards: hand2Cards,
      dealerCards: hand.dealerCards,
      playerTotal: hand2Total,
      dealerTotal: hand.dealerTotal,
      actions: ["split"],
      isBlackjack: false, // Split sonrası blackjack sayılmaz
      isBust: false,
      result: isAceSplit ? "split_aces_complete" : "in_progress",
      createdAt: Date.now(),
    });

    // As split ise otomatik sonlandır (her As'a tek kart)
    if (isAceSplit) {
      await playDealerAndFinalize(ctx, args.handId);
      await playDealerAndFinalize(ctx, hand2Id);
    }

    return {
      hand1: {
        handId: args.handId,
        playerCards: hand1Cards,
        playerTotal: hand1Total,
        canHit: !isAceSplit,
        canStand: !isAceSplit,
      },
      hand2: {
        handId: hand2Id,
        playerCards: hand2Cards,
        playerTotal: hand2Total,
        canHit: !isAceSplit,
        canStand: !isAceSplit,
      },
      isAceSplit,
    };
  },
});

/**
 * takeInsurance - Dealer'ın As gösterdiğinde insurance alır
 * 
 * Insurance:
 * - Bahsin yarısı kadar ek bahis
 * - Dealer blackjack yaparsa 2:1 ödeme
 * - Dealer blackjack yapmazsa insurance kaybedilir
 * 
 * Gereksinim: 6.14
 */
export const takeInsurance = mutation({
  args: {
    handId: v.id("blackjack_hands"),
  },
  handler: async (ctx, args) => {
    // El kaydını al
    const hand = await ctx.db.get(args.handId);
    if (!hand) {
      throw new Error("El bulunamadı");
    }

    if (hand.result !== "in_progress") {
      throw new Error("El zaten tamamlanmış");
    }

    // Dealer'ın açık kartı As olmalı (Gereksinim 6.14)
    // dealerCards[0] = kapalı kart (hole card), dealerCards[1] = açık kart (up card)
    if (hand.dealerCards[1].value !== "A") {
      throw new Error("Insurance sadece dealer As gösterdiğinde alınabilir");
    }

    // Session kaydını al
    const session = await ctx.db.get(hand.sessionId);
    if (!session) {
      throw new Error("Session bulunamadı");
    }

    // Kullanıcıyı al
    const user = await ctx.db.get(hand.userId);
    if (!user) {
      throw new Error("Kullanıcı bulunamadı");
    }

    // Insurance miktarı = bahsin yarısı
    const insuranceAmount = Math.floor(session.betAmount / 2);

    // Yeterli bakiye kontrolü
    if (user.coins < insuranceAmount) {
      throw new Error("Insurance için yetersiz bakiye");
    }

    // Insurance bahsini düş
    await deductCoinsInternal(
      ctx,
      user._id,
      insuranceAmount,
      "Blackjack insurance",
      hand.sessionId
    );

    // Dealer blackjack kontrolü
    const dealerHasBlackjack = isBlackjack(hand.dealerCards);

    if (dealerHasBlackjack) {
      // Insurance kazandı (2:1 ödeme)
      const insurancePayout = insuranceAmount * 2;
      await addCoinsInternal(
        ctx,
        user._id,
        insurancePayout,
        "Blackjack insurance kazancı",
        hand.sessionId
      );

      // Ana el push (dealer ve oyuncu ikisi de blackjack)
      if (isBlackjack(hand.playerCards)) {
        return await finalizeHand(ctx, args.handId, "push");
      } else {
        // Oyuncu kaybetti ama insurance kazandı
        return await finalizeHand(ctx, args.handId, "dealer_blackjack");
      }
    } else {
      // Insurance kaybedildi, oyun devam eder
      return {
        handId: args.handId,
        insuranceLost: true,
        message: "Insurance kaybedildi, oyun devam ediyor",
      };
    }
  },
});

// ============================================================================
// Helper Functions for Mutations
// ============================================================================

/**
 * playDealerAndFinalize - Dealer oynar ve eli sonlandırır
 * 
 * Dealer kuralları:
 * - 17 veya üzeri: Stand
 * - 16 veya altı: Hit
 * - Soft 17: Stand
 */
async function playDealerAndFinalize(
  ctx: MutationCtx,
  handId: Id<"blackjack_hands">
) {
  const hand = await ctx.db.get(handId);
  if (!hand) {
    throw new Error("El bulunamadı");
  }

  // Yeni deste oluştur
  const deck = shuffleDeck();

  // Dealer kartlarını kopyala
  let dealerCards = [...hand.dealerCards];
  let dealerTotal = calculateHandValue(dealerCards);

  // Dealer 17 veya üzeri olana kadar kart çeker (Gereksinim 6.3, 6.17)
  while (dealerTotal < 17) {
    const newCard = dealCard(deck)!;
    dealerCards.push(newCard);
    dealerTotal = calculateHandValue(dealerCards);
  }

  // Dealer kartlarını güncelle
  await ctx.db.patch(handId, {
    dealerCards,
    dealerTotal,
  });

  // Sonucu belirle
  const playerTotal = hand.playerTotal;
  const dealerBust = dealerTotal > 21;

  let result: string;

  if (dealerBust) {
    result = "win"; // Dealer bust, oyuncu kazandı
  } else if (playerTotal > dealerTotal) {
    result = "win"; // Oyuncu daha yüksek
  } else if (playerTotal < dealerTotal) {
    result = "loss"; // Dealer daha yüksek
  } else {
    result = "push"; // Beraberlik
  }

  return await finalizeHand(ctx, handId, result);
}

/**
 * finalizeHand - Eli sonlandırır ve ödeme yapar
 * 
 * Ödeme oranları:
 * - Blackjack: 3:2 (Gereksinim 6.4)
 * - Five Card Charlie: 2:1 (Gereksinim 6.15)
 * - Normal kazanç: 1:1 (Gereksinim 6.5)
 * - Push: Bahis iadesi (Gereksinim 6.6)
 * - Loss/Bust: Bahis kaybedilir
 */
async function finalizeHand(
  ctx: MutationCtx,
  handId: Id<"blackjack_hands">,
  result: string
) {
  const hand = await ctx.db.get(handId);
  if (!hand) {
    throw new Error("El bulunamadı");
  }

  const session = await ctx.db.get(hand.sessionId);
  if (!session) {
    throw new Error("Session bulunamadı");
  }

  const user = await ctx.db.get(hand.userId);
  if (!user) {
    throw new Error("Kullanıcı bulunamadı");
  }

  let payout = 0;
  let xpEarned = 10; // Her oyun için 10 XP (Gereksinim 4.1)

  const rtpFactor = computeCasinoPayoutFactor(
    user.coins,
    user.totalEarned,
    user.totalSpent ?? 0
  );

  // Ödeme hesaplama
  if (result === "blackjack") {
    // Blackjack: 3:2 ödeme (Gereksinim 6.4)
    payout = Math.floor(session.betAmount * 2.5 * rtpFactor);
    xpEarned += 25; // Kazanç bonusu (Gereksinim 4.2)
  } else if (result === "five_card_charlie") {
    // Five Card Charlie: 2:1 ödeme (Gereksinim 6.15)
    payout = Math.floor(session.betAmount * 3 * rtpFactor);
    xpEarned += 25;
  } else if (result === "win") {
    // Normal kazanç: 1:1 ödeme (Gereksinim 6.5)
    payout = Math.floor(session.betAmount * 2 * rtpFactor);
    xpEarned += 25;
  } else if (result === "push") {
    // Beraberlik: Bahis iadesi — RTP uygulanmaz (Gereksinim 6.6)
    payout = session.betAmount;
  } else {
    // Loss, bust, dealer_blackjack: Bahis kaybedilir
    payout = 0;
  }

  // Ödeme yap
  if (payout > 0) {
    await addCoinsInternal(
      ctx,
      user._id,
      payout,
      `Blackjack ${result}`,
      hand.sessionId
    );
  }

  // XP ekle
  const updatedUser = await ctx.db.get(user._id);
  if (updatedUser) {
    await ctx.db.patch(user._id, {
      xp: updatedUser.xp + xpEarned,
      totalGamesPlayed: updatedUser.totalGamesPlayed + 1,
      totalWins: result === "win" || result === "blackjack" || result === "five_card_charlie" 
        ? updatedUser.totalWins + 1 
        : updatedUser.totalWins,
    });
  }

  // Session güncelle
  await ctx.db.patch(hand.sessionId, {
    result: result === "win" || result === "blackjack" || result === "five_card_charlie" 
      ? "win" 
      : result === "push" 
      ? "push" 
      : "loss",
    payout,
    coinsAfter: (updatedUser?.coins || user.coins) + payout,
    xpEarned,
  });

  // El kaydını güncelle
  await ctx.db.patch(handId, {
    result,
  });

  return {
    handId,
    sessionId: hand.sessionId,
    result,
    playerCards: hand.playerCards,
    dealerCards: hand.dealerCards,
    playerTotal: hand.playerTotal,
    dealerTotal: hand.dealerTotal,
    payout,
    xpEarned,
    finalBalance: (updatedUser?.coins || user.coins) + payout,
  };
}
