import { describe, it, expect } from "vitest";
import { BADGE_DEFINITIONS } from "./badges";

/**
 * Unit tests for Badge System
 * 
 * Tests Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 5.9
 * Tests badge definitions, categories, and XP rewards
 */
describe("Badge System", () => {
  describe("Badge Definitions", () => {
    it("should have all required badge categories", () => {
      const categories = Object.values(BADGE_DEFINITIONS).map(b => b.category);
      const uniqueCategories = [...new Set(categories)];
      
      expect(uniqueCategories).toContain("game");
      expect(uniqueCategories).toContain("social");
      expect(uniqueCategories).toContain("loyalty");
      expect(uniqueCategories).toContain("hidden");
    });

    it("should have game badges", () => {
      const gameBadges = Object.values(BADGE_DEFINITIONS).filter(
        b => b.category === "game"
      );
      expect(gameBadges.length).toBeGreaterThan(0);
      
      // Verify specific game badges exist
      expect(BADGE_DEFINITIONS.ilk_el).toBeDefined();
      expect(BADGE_DEFINITIONS.ilk_el.name).toBe("İlk El");
      expect(BADGE_DEFINITIONS.ilk_el.category).toBe("game");
    });

    it("should have social badges", () => {
      const socialBadges = Object.values(BADGE_DEFINITIONS).filter(
        b => b.category === "social"
      );
      expect(socialBadges.length).toBeGreaterThan(0);
      
      // Verify specific social badges exist (Requirements 5.8, 5.9)
      expect(BADGE_DEFINITIONS.turnuva_efsanesi).toBeDefined();
      expect(BADGE_DEFINITIONS.turnuva_efsanesi.name).toBe("Turnuva Efsanesi");
      expect(BADGE_DEFINITIONS.lider).toBeDefined();
      expect(BADGE_DEFINITIONS.lider.name).toBe("Lider");
    });

    it("should have loyalty badges", () => {
      const loyaltyBadges = Object.values(BADGE_DEFINITIONS).filter(
        b => b.category === "loyalty"
      );
      expect(loyaltyBadges.length).toBeGreaterThan(0);
      
      // Verify specific loyalty badges exist (Requirement 5.7)
      expect(BADGE_DEFINITIONS.yedi_gun).toBeDefined();
      expect(BADGE_DEFINITIONS.yedi_gun.name).toBe("7 Gün");
      expect(BADGE_DEFINITIONS.hosgeldin).toBeDefined();
      expect(BADGE_DEFINITIONS.hosgeldin.name).toBe("Hoşgeldin");
    });

    it("should have hidden badges", () => {
      const hiddenBadges = Object.values(BADGE_DEFINITIONS).filter(
        b => b.category === "hidden"
      );
      expect(hiddenBadges.length).toBeGreaterThan(0);
      
      // Verify hidden badges exist
      expect(BADGE_DEFINITIONS.sans_tanricasi).toBeDefined();
      expect(BADGE_DEFINITIONS.sans_tanricasi.category).toBe("hidden");
    });
  });

  describe("Badge XP Rewards (Requirement 5.2)", () => {
    it("should award expected XP per badge (150 default, 300 for elite hidden)", () => {
      const allBadges = Object.values(BADGE_DEFINITIONS);

      allBadges.forEach((badge) => {
        expect(badge.xpReward).toBe(badge.id === "untouchable" ? 300 : 150);
      });
    });

    it("should have consistent XP reward across all categories", () => {
      const gameBadges = Object.values(BADGE_DEFINITIONS).filter(
        b => b.category === "game"
      );
      const socialBadges = Object.values(BADGE_DEFINITIONS).filter(
        b => b.category === "social"
      );
      const loyaltyBadges = Object.values(BADGE_DEFINITIONS).filter(
        b => b.category === "loyalty"
      );
      const hiddenBadges = Object.values(BADGE_DEFINITIONS).filter(
        b => b.category === "hidden"
      );

      gameBadges.forEach(b => expect(b.xpReward).toBe(150));
      socialBadges.forEach(b => expect(b.xpReward).toBe(150));
      loyaltyBadges.forEach(b => expect(b.xpReward).toBe(150));
      hiddenBadges.forEach((b) =>
        expect(b.xpReward).toBe(b.id === "untouchable" ? 300 : 150)
      );
    });
  });

  describe("Specific Badge Requirements", () => {
    it("should have 'İlk El' badge for first blackjack game (Requirement 5.6)", () => {
      const badge = BADGE_DEFINITIONS.ilk_el;
      
      expect(badge).toBeDefined();
      expect(badge.name).toBe("İlk El");
      expect(badge.description).toContain("blackjack");
      expect(badge.category).toBe("game");
      expect(badge.xpReward).toBe(150);
    });

    it("should have '7 Gün' badge for 7-day login streak (Requirement 5.7)", () => {
      const badge = BADGE_DEFINITIONS.yedi_gun;
      
      expect(badge).toBeDefined();
      expect(badge.name).toBe("7 Gün");
      expect(badge.description).toContain("7 gün");
      expect(badge.category).toBe("loyalty");
      expect(badge.xpReward).toBe(150);
    });

    it("should have 'Turnuva Efsanesi' badge for tournament win (Requirement 5.8)", () => {
      const badge = BADGE_DEFINITIONS.turnuva_efsanesi;
      
      expect(badge).toBeDefined();
      expect(badge.name).toBe("Turnuva Efsanesi");
      expect(badge.description).toContain("turnuva");
      expect(badge.category).toBe("social");
      expect(badge.xpReward).toBe(150);
    });

    it("should have 'Lider' badge for rank 1 on leaderboard (Requirement 5.9)", () => {
      const badge = BADGE_DEFINITIONS.lider;
      
      expect(badge).toBeDefined();
      expect(badge.name).toBe("Lider");
      expect(badge.description).toContain("1. sıra");
      expect(badge.category).toBe("social");
      expect(badge.xpReward).toBe(150);
    });

    it("should have 'Hoşgeldin' badge for registration", () => {
      const badge = BADGE_DEFINITIONS.hosgeldin;
      
      expect(badge).toBeDefined();
      expect(badge.name).toBe("Hoşgeldin");
      expect(badge.description).toContain("katıldın");
      expect(badge.category).toBe("loyalty");
      expect(badge.xpReward).toBe(150);
    });
  });

  describe("Badge Structure", () => {
    it("should have all required fields for each badge", () => {
      const allBadges = Object.values(BADGE_DEFINITIONS);

      allBadges.forEach((badge) => {
        expect(badge).toHaveProperty("id");
        expect(badge).toHaveProperty("name");
        expect(badge).toHaveProperty("description");
        expect(badge).toHaveProperty("category");
        expect(badge).toHaveProperty("iconUrl");
        expect(badge).toHaveProperty("xpReward");
      });
    });

    it("should have unique badge IDs", () => {
      const allBadges = Object.values(BADGE_DEFINITIONS);
      const badgeIds = allBadges.map(b => b.id);
      const uniqueIds = new Set(badgeIds);
      
      expect(uniqueIds.size).toBe(badgeIds.length);
    });

    it("should have non-empty names and descriptions", () => {
      const allBadges = Object.values(BADGE_DEFINITIONS);

      allBadges.forEach((badge) => {
        expect(badge.name.length).toBeGreaterThan(0);
        expect(badge.description.length).toBeGreaterThan(0);
      });
    });

    it("should have valid icon URLs", () => {
      const allBadges = Object.values(BADGE_DEFINITIONS);

      allBadges.forEach((badge) => {
        expect(badge.iconUrl).toMatch(/^\/badges\/.+\.svg$/);
      });
    });
  });

  describe("Badge Categories Distribution", () => {
    it("should have at least 3 badges in each category", () => {
      const gameBadges = Object.values(BADGE_DEFINITIONS).filter(
        b => b.category === "game"
      );
      const socialBadges = Object.values(BADGE_DEFINITIONS).filter(
        b => b.category === "social"
      );
      const loyaltyBadges = Object.values(BADGE_DEFINITIONS).filter(
        b => b.category === "loyalty"
      );
      const hiddenBadges = Object.values(BADGE_DEFINITIONS).filter(
        b => b.category === "hidden"
      );

      expect(gameBadges.length).toBeGreaterThanOrEqual(3);
      expect(socialBadges.length).toBeGreaterThanOrEqual(3);
      expect(loyaltyBadges.length).toBeGreaterThanOrEqual(3);
      expect(hiddenBadges.length).toBeGreaterThanOrEqual(3);
    });

    it("should have total of at least 10 badges", () => {
      const allBadges = Object.values(BADGE_DEFINITIONS);
      expect(allBadges.length).toBeGreaterThanOrEqual(10);
    });
  });

  describe("Badge Condition Logic", () => {
    it("should have streak-based badges for different milestones", () => {
      expect(BADGE_DEFINITIONS.yedi_gun).toBeDefined(); // 7 days
      expect(BADGE_DEFINITIONS.otuz_gun).toBeDefined(); // 30 days
      expect(BADGE_DEFINITIONS.sadik_oyuncu).toBeDefined(); // 100 days
    });

    it("should have first-game badges for each game type", () => {
      expect(BADGE_DEFINITIONS.ilk_el).toBeDefined(); // blackjack
      expect(BADGE_DEFINITIONS.ilk_penalti).toBeDefined(); // penalty
    });

    it("should have achievement-based badges", () => {
      expect(BADGE_DEFINITIONS.buyuk_kazanc).toBeDefined(); // big win
      expect(BADGE_DEFINITIONS.milyoner).toBeDefined(); // millionaire
    });

    it("should have social interaction badges", () => {
      expect(BADGE_DEFINITIONS.sosyal_kelebek).toBeDefined(); // referrals
      expect(BADGE_DEFINITIONS.turnuva_efsanesi).toBeDefined(); // tournament
      expect(BADGE_DEFINITIONS.lider).toBeDefined(); // leaderboard
    });
  });
});
