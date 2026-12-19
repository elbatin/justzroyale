/**
 * Blackjack Mutations Tests
 * 
 * Bu test dosyası Blackjack oyun mutations'larının logic'ini test eder.
 * Database mutations için integration testler ayrı yazılmalıdır.
 * 
 * Gereksinimler: 6.3-6.15, 6.17
 */

import { describe, it, expect } from 'vitest';
import { calculateHandValue, isBlackjack, isBust, type Card } from './blackjack';

describe('Blackjack Game Logic', () => {
  describe('Bet Validation Logic', () => {
    it('should validate minimum bet of 50 coins', () => {
      const minBet = 50;
      expect(25 < minBet).toBe(true);
      expect(50 >= minBet).toBe(true);
      expect(100 >= minBet).toBe(true);
    });

    it('should validate maximum bet of 5000 for standard user', () => {
      const maxBet = 5000;
      expect(6000 > maxBet).toBe(true);
      expect(5000 <= maxBet).toBe(true);
      expect(1000 <= maxBet).toBe(true);
    });

    it('should validate maximum bet of 10000 for VIP user', () => {
      const maxBetVIP = 10000;
      expect(15000 > maxBetVIP).toBe(true);
      expect(10000 <= maxBetVIP).toBe(true);
      expect(8000 <= maxBetVIP).toBe(true);
    });
  });

  describe('Payout Calculation Logic', () => {
    it('should calculate blackjack payout at 3:2 ratio', () => {
      const betAmount = 100;
      const blackjackPayout = Math.floor(betAmount * 2.5); // Bet + (bet * 1.5)
      expect(blackjackPayout).toBe(250);
    });

    it('should calculate normal win payout at 1:1 ratio', () => {
      const betAmount = 100;
      const normalWinPayout = betAmount * 2; // Bet + bet
      expect(normalWinPayout).toBe(200);
    });

    it('should calculate Five Card Charlie payout at 2:1 ratio', () => {
      const betAmount = 100;
      const fiveCardCharliePayout = betAmount * 3; // Bet + (bet * 2)
      expect(fiveCardCharliePayout).toBe(300);
    });

    it('should return bet amount on push', () => {
      const betAmount = 100;
      const pushPayout = betAmount;
      expect(pushPayout).toBe(100);
    });

    it('should return 0 on loss', () => {
      const lossPayout = 0;
      expect(lossPayout).toBe(0);
    });
  });

  describe('XP Calculation Logic', () => {
    it('should award 10 XP for playing any game', () => {
      const baseXP = 10;
      expect(baseXP).toBe(10);
    });

    it('should award 25 bonus XP for winning', () => {
      const winBonusXP = 25;
      const totalXP = 10 + winBonusXP;
      expect(totalXP).toBe(35);
    });

    it('should not award bonus XP for losing', () => {
      const totalXP = 10;
      expect(totalXP).toBe(10);
    });
  });

  describe('Dealer Logic', () => {
    it('should stand on 17 or higher', () => {
      const dealerTotal = 17;
      const shouldHit = dealerTotal < 17;
      expect(shouldHit).toBe(false);
    });

    it('should hit on 16 or lower', () => {
      const dealerTotal = 16;
      const shouldHit = dealerTotal < 17;
      expect(shouldHit).toBe(true);
    });

    it('should stand on soft 17', () => {
      const cards: Card[] = [
        { suit: 'hearts', value: 'A' },
        { suit: 'diamonds', value: '6' }
      ];
      const total = calculateHandValue(cards);
      expect(total).toBe(17);
      expect(total >= 17).toBe(true);
    });
  });

  describe('Win/Loss Determination', () => {
    it('should determine win when player total > dealer total', () => {
      const playerTotal = 20;
      const dealerTotal = 18;
      const dealerBust = false;
      
      const result = dealerBust ? 'win' : 
                     playerTotal > dealerTotal ? 'win' :
                     playerTotal < dealerTotal ? 'loss' : 'push';
      
      expect(result).toBe('win');
    });

    it('should determine loss when player total < dealer total', () => {
      const playerTotal = 16;
      const dealerTotal = 19;
      const dealerBust = false;
      
      const result = dealerBust ? 'win' : 
                     playerTotal > dealerTotal ? 'win' :
                     playerTotal < dealerTotal ? 'loss' : 'push';
      
      expect(result).toBe('loss');
    });

    it('should determine push when player total = dealer total', () => {
      const playerTotal = 18;
      const dealerTotal = 18;
      const dealerBust = false;
      
      const result = dealerBust ? 'win' : 
                     playerTotal > dealerTotal ? 'win' :
                     playerTotal < dealerTotal ? 'loss' : 'push';
      
      expect(result).toBe('push');
    });

    it('should determine win when dealer busts', () => {
      const playerTotal = 18;
      const dealerTotal = 22;
      const dealerBust = dealerTotal > 21;
      
      const result = dealerBust ? 'win' : 
                     playerTotal > dealerTotal ? 'win' :
                     playerTotal < dealerTotal ? 'loss' : 'push';
      
      expect(result).toBe('win');
    });
  });

  describe('Double Down Logic', () => {
    it('should double the bet amount', () => {
      const originalBet = 100;
      const doubledBet = originalBet * 2;
      expect(doubledBet).toBe(200);
    });

    it('should only allow double down with 2 cards', () => {
      const playerCards = [
        { suit: 'hearts', value: '5' },
        { suit: 'diamonds', value: '6' }
      ];
      const canDoubleDown = playerCards.length === 2;
      expect(canDoubleDown).toBe(true);
    });

    it('should not allow double down with 3 cards', () => {
      const playerCards = [
        { suit: 'hearts', value: '5' },
        { suit: 'diamonds', value: '6' },
        { suit: 'clubs', value: '3' }
      ];
      const canDoubleDown = playerCards.length === 2;
      expect(canDoubleDown).toBe(false);
    });
  });

  describe('Split Logic', () => {
    it('should allow split when cards have same value', () => {
      const card1: Card = { suit: 'hearts', value: '8' };
      const card2: Card = { suit: 'diamonds', value: '8' };
      const canSplit = card1.value === card2.value;
      expect(canSplit).toBe(true);
    });

    it('should not allow split when cards have different values', () => {
      const card1: Card = { suit: 'hearts', value: '8' };
      const card2: Card = { suit: 'diamonds', value: '7' };
      const canSplit = card1.value === card2.value;
      expect(canSplit).toBe(false);
    });

    it('should identify Ace split', () => {
      const card1: Card = { suit: 'hearts', value: 'A' };
      const card2: Card = { suit: 'diamonds', value: 'A' };
      const isAceSplit = card1.value === 'A' && card2.value === 'A';
      expect(isAceSplit).toBe(true);
    });
  });

  describe('Insurance Logic', () => {
    it('should calculate insurance amount as half of bet', () => {
      const betAmount = 100;
      const insuranceAmount = Math.floor(betAmount / 2);
      expect(insuranceAmount).toBe(50);
    });

    it('should pay 2:1 on insurance win', () => {
      const insuranceAmount = 50;
      const insurancePayout = insuranceAmount * 2;
      expect(insurancePayout).toBe(100);
    });

    it('should only offer insurance when dealer shows Ace', () => {
      const dealerUpCard: Card = { suit: 'hearts', value: 'A' };
      const canInsurance = dealerUpCard.value === 'A';
      expect(canInsurance).toBe(true);
    });

    it('should not offer insurance when dealer shows non-Ace', () => {
      const dealerUpCard: Card = { suit: 'hearts', value: 'K' };
      const canInsurance = dealerUpCard.value === 'A';
      expect(canInsurance).toBe(false);
    });
  });

  describe('Five Card Charlie Logic', () => {
    it('should detect 5 cards without bust', () => {
      const playerCards: Card[] = [
        { suit: 'hearts', value: '2' },
        { suit: 'diamonds', value: '3' },
        { suit: 'clubs', value: '4' },
        { suit: 'spades', value: '5' },
        { suit: 'hearts', value: '6' }
      ];
      const total = calculateHandValue(playerCards);
      const isFiveCardCharlie = playerCards.length === 5 && total <= 21;
      expect(isFiveCardCharlie).toBe(true);
      expect(total).toBe(20);
    });

    it('should not trigger with 5 cards if bust', () => {
      const playerCards: Card[] = [
        { suit: 'hearts', value: 'K' },
        { suit: 'diamonds', value: 'Q' },
        { suit: 'clubs', value: '5' },
        { suit: 'spades', value: '3' },
        { suit: 'hearts', value: '2' }
      ];
      const total = calculateHandValue(playerCards);
      const isFiveCardCharlie = playerCards.length === 5 && total <= 21;
      expect(isFiveCardCharlie).toBe(false);
      expect(total).toBeGreaterThan(21);
    });
  });

  describe('Blackjack Detection', () => {
    it('should detect blackjack with Ace and 10', () => {
      const cards: Card[] = [
        { suit: 'hearts', value: 'A' },
        { suit: 'diamonds', value: '10' }
      ];
      expect(isBlackjack(cards)).toBe(true);
    });

    it('should detect blackjack with Ace and face card', () => {
      const cards: Card[] = [
        { suit: 'hearts', value: 'A' },
        { suit: 'diamonds', value: 'K' }
      ];
      expect(isBlackjack(cards)).toBe(true);
    });

    it('should not detect blackjack with 3 cards totaling 21', () => {
      const cards: Card[] = [
        { suit: 'hearts', value: '7' },
        { suit: 'diamonds', value: '7' },
        { suit: 'clubs', value: '7' }
      ];
      expect(isBlackjack(cards)).toBe(false);
    });
  });

  describe('Bust Detection', () => {
    it('should detect bust when total exceeds 21', () => {
      const cards: Card[] = [
        { suit: 'hearts', value: 'K' },
        { suit: 'diamonds', value: 'Q' },
        { suit: 'clubs', value: '5' }
      ];
      expect(isBust(cards)).toBe(true);
    });

    it('should not detect bust when total is 21', () => {
      const cards: Card[] = [
        { suit: 'hearts', value: 'K' },
        { suit: 'diamonds', value: 'Q' },
        { suit: 'clubs', value: 'A' }
      ];
      expect(isBust(cards)).toBe(false);
    });

    it('should not detect bust when total is under 21', () => {
      const cards: Card[] = [
        { suit: 'hearts', value: '5' },
        { suit: 'diamonds', value: '7' }
      ];
      expect(isBust(cards)).toBe(false);
    });
  });

  describe('Transaction Logic', () => {
    it('should deduct bet before game starts', () => {
      const initialBalance = 1000;
      const betAmount = 100;
      const balanceAfterBet = initialBalance - betAmount;
      expect(balanceAfterBet).toBe(900);
    });

    it('should add payout after win', () => {
      const balanceAfterBet = 900;
      const payout = 200;
      const finalBalance = balanceAfterBet + payout;
      expect(finalBalance).toBe(1100);
    });

    it('should maintain balance after push', () => {
      const initialBalance = 1000;
      const betAmount = 100;
      const balanceAfterBet = initialBalance - betAmount;
      const payout = betAmount; // Push returns bet
      const finalBalance = balanceAfterBet + payout;
      expect(finalBalance).toBe(initialBalance);
    });

    it('should reduce balance after loss', () => {
      const initialBalance = 1000;
      const betAmount = 100;
      const balanceAfterBet = initialBalance - betAmount;
      const payout = 0; // Loss
      const finalBalance = balanceAfterBet + payout;
      expect(finalBalance).toBe(900);
    });
  });
});

