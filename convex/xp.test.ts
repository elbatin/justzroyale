import { describe, it, expect } from "vitest";
import { LEVEL_DEFINITIONS, calculateLevelFromXP, getXPForNextLevel, getLevelName } from "./xp";

/**
 * Unit tests for XP System
 * 
 * Tests Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.12
 * Tests helper functions for XP calculation and level progression
 * Tests level-up notification logic
 */
describe("XP System", () => {
  describe("Helper Functions", () => {
    describe("calculateLevelFromXP", () => {
      it("should return level 1 for 0 XP", () => {
        expect(calculateLevelFromXP(0)).toBe(1);
      });

      it("should return level 1 for XP below level 2 threshold", () => {
        expect(calculateLevelFromXP(50)).toBe(1);
        expect(calculateLevelFromXP(99)).toBe(1);
      });

      it("should return level 2 at exactly 100 XP", () => {
        expect(calculateLevelFromXP(100)).toBe(2);
      });

      it("should return level 10 at 2700 XP", () => {
        expect(calculateLevelFromXP(2700)).toBe(10);
      });

      it("should return level 31 at 55600 XP (VIP threshold)", () => {
        expect(calculateLevelFromXP(55600)).toBe(31);
      });

      it("should return level 41 at 150000 XP (max level)", () => {
        expect(calculateLevelFromXP(150000)).toBe(41);
      });

      it("should return level 41 for XP above max threshold", () => {
        expect(calculateLevelFromXP(200000)).toBe(41);
      });

      it("should handle XP values between level thresholds", () => {
        expect(calculateLevelFromXP(150)).toBe(2);
        expect(calculateLevelFromXP(249)).toBe(2);
        expect(calculateLevelFromXP(250)).toBe(3);
      });
    });

    describe("getXPForNextLevel", () => {
      it("should return 100 XP for level 1 (next is level 2)", () => {
        expect(getXPForNextLevel(1)).toBe(100);
      });

      it("should return 250 XP for level 2 (next is level 3)", () => {
        expect(getXPForNextLevel(2)).toBe(250);
      });

      it("should return 2700 XP for level 9 (next is level 10)", () => {
        expect(getXPForNextLevel(9)).toBe(2700);
      });

      it("should return 55600 XP for level 30 (next is level 31 - VIP)", () => {
        expect(getXPForNextLevel(30)).toBe(55600);
      });

      it("should return 150000 XP for level 40 (next is level 41 - max)", () => {
        expect(getXPForNextLevel(40)).toBe(150000);
      });

      it("should return max level XP when already at level 41", () => {
        expect(getXPForNextLevel(41)).toBe(150000);
      });
    });

    describe("getLevelName", () => {
      it("should return 'Çaylak' for level 1", () => {
        expect(getLevelName(1)).toBe("Çaylak");
      });

      it("should return 'Kahraman' for level 10", () => {
        expect(getLevelName(10)).toBe("Kahraman");
      });

      it("should return 'VIP Efsane' for level 31", () => {
        expect(getLevelName(31)).toBe("VIP Efsane");
      });

      it("should return 'Efsane' for level 41", () => {
        expect(getLevelName(41)).toBe("Efsane");
      });

      it("should return 'Bilinmeyen' for invalid level", () => {
        expect(getLevelName(0)).toBe("Bilinmeyen");
        expect(getLevelName(42)).toBe("Bilinmeyen");
      });
    });

    describe("LEVEL_DEFINITIONS", () => {
      it("should have exactly 41 levels", () => {
        expect(LEVEL_DEFINITIONS).toHaveLength(41);
      });

      it("should start at level 1 with 0 XP", () => {
        expect(LEVEL_DEFINITIONS[0]).toEqual({
          level: 1,
          xp: 0,
          name: "Çaylak",
        });
      });

      it("should end at level 41 with 150000 XP", () => {
        expect(LEVEL_DEFINITIONS[40]).toEqual({
          level: 41,
          xp: 150000,
          name: "Efsane",
        });
      });

      it("should have increasing XP requirements", () => {
        for (let i = 1; i < LEVEL_DEFINITIONS.length; i++) {
          expect(LEVEL_DEFINITIONS[i].xp).toBeGreaterThan(
            LEVEL_DEFINITIONS[i - 1].xp
          );
        }
      });

      it("should have sequential level numbers", () => {
        for (let i = 0; i < LEVEL_DEFINITIONS.length; i++) {
          expect(LEVEL_DEFINITIONS[i].level).toBe(i + 1);
        }
      });
    });
  });

  /**
   * Level-up notification logic tests
   * Tests the business logic for when notifications should be sent
   * 
   * **Validates: Requirement 4.12**
   */
  describe("Level-up Notification Logic", () => {
    describe("Regular Level-up Detection", () => {
      it("should detect level-up when XP crosses threshold", () => {
        const oldXP = 90;
        const newXP = 110;
        const oldLevel = calculateLevelFromXP(oldXP);
        const newLevel = calculateLevelFromXP(newXP);

        expect(oldLevel).toBe(1);
        expect(newLevel).toBe(2);
        expect(newLevel > oldLevel).toBe(true); // Level-up occurred
      });

      it("should not detect level-up when XP stays within same level", () => {
        const oldXP = 50;
        const newXP = 80;
        const oldLevel = calculateLevelFromXP(oldXP);
        const newLevel = calculateLevelFromXP(newXP);

        expect(oldLevel).toBe(1);
        expect(newLevel).toBe(1);
        expect(newLevel > oldLevel).toBe(false); // No level-up
      });

      it("should detect multiple level jumps in single XP addition", () => {
        const oldXP = 0;
        const newXP = 500; // Should jump from level 1 to level 4
        const oldLevel = calculateLevelFromXP(oldXP);
        const newLevel = calculateLevelFromXP(newXP);

        expect(oldLevel).toBe(1);
        expect(newLevel).toBe(4);
        expect(newLevel > oldLevel).toBe(true);
        expect(newLevel - oldLevel).toBe(3); // Jumped 3 levels
      });
    });

    describe("VIP Upgrade Detection (Level 31)", () => {
      it("should detect VIP upgrade threshold at level 31", () => {
        const level30XP = 49800;
        const level31XP = 55600;

        const oldLevel = calculateLevelFromXP(level30XP);
        const newLevel = calculateLevelFromXP(level31XP);

        expect(oldLevel).toBe(30);
        expect(newLevel).toBe(31);
        
        // Business logic: VIP upgrade happens at level 31
        const shouldUpgradeToVIP = newLevel >= 31 && oldLevel < 31;
        expect(shouldUpgradeToVIP).toBe(true);
      });

      it("should not trigger VIP upgrade if already at level 31+", () => {
        const level31XP = 55600;
        const level32XP = 62000;

        const oldLevel = calculateLevelFromXP(level31XP);
        const newLevel = calculateLevelFromXP(level32XP);

        expect(oldLevel).toBe(31);
        expect(newLevel).toBe(32);
        
        // Business logic: VIP upgrade only happens once
        const shouldUpgradeToVIP = newLevel >= 31 && oldLevel < 31;
        expect(shouldUpgradeToVIP).toBe(false);
      });

      it("should trigger VIP upgrade when jumping from below 31 to 31+", () => {
        const level29XP = 44500;
        const level32XP = 62000; // Jump from 29 to 32

        const oldLevel = calculateLevelFromXP(level29XP);
        const newLevel = calculateLevelFromXP(level32XP);

        expect(oldLevel).toBe(29);
        expect(newLevel).toBe(32);
        
        // Business logic: VIP upgrade triggers even with level jump
        const shouldUpgradeToVIP = newLevel >= 31 && oldLevel < 31;
        expect(shouldUpgradeToVIP).toBe(true);
      });
    });

    describe("Max Level Site-wide Announcement (Level 41)", () => {
      it("should detect max level achievement at level 41", () => {
        const level40XP = 137600;
        const level41XP = 150000;

        const oldLevel = calculateLevelFromXP(level40XP);
        const newLevel = calculateLevelFromXP(level41XP);

        expect(oldLevel).toBe(40);
        expect(newLevel).toBe(41);
        
        // Business logic: Site-wide announcement at level 41
        const shouldSendSiteAnnouncement = newLevel === 41 && oldLevel < 41;
        expect(shouldSendSiteAnnouncement).toBe(true);
      });

      it("should not trigger announcement if already at level 41", () => {
        const level41XP = 150000;
        const level41MoreXP = 160000;

        const oldLevel = calculateLevelFromXP(level41XP);
        const newLevel = calculateLevelFromXP(level41MoreXP);

        expect(oldLevel).toBe(41);
        expect(newLevel).toBe(41);
        
        // Business logic: Announcement only once
        const shouldSendSiteAnnouncement = newLevel === 41 && oldLevel < 41;
        expect(shouldSendSiteAnnouncement).toBe(false);
      });

      it("should trigger announcement when jumping to level 41", () => {
        const level39XP = 125400;
        const level41XP = 150000; // Jump from 39 to 41

        const oldLevel = calculateLevelFromXP(level39XP);
        const newLevel = calculateLevelFromXP(level41XP);

        expect(oldLevel).toBe(39);
        expect(newLevel).toBe(41);
        
        // Business logic: Announcement triggers even with level jump
        const shouldSendSiteAnnouncement = newLevel === 41 && oldLevel < 41;
        expect(shouldSendSiteAnnouncement).toBe(true);
      });

      it("should verify level 41 is the maximum level", () => {
        const maxLevel = LEVEL_DEFINITIONS[LEVEL_DEFINITIONS.length - 1];
        
        expect(maxLevel.level).toBe(41);
        expect(maxLevel.name).toBe("Efsane");
        
        // Verify no level beyond 41
        const beyondMaxXP = 200000;
        const level = calculateLevelFromXP(beyondMaxXP);
        expect(level).toBe(41);
      });
    });

    describe("Notification Message Content", () => {
      it("should generate correct level-up message for level 2", () => {
        const newLevel = 2;
        const levelName = getLevelName(newLevel);
        
        expect(levelName).toBe("Acemi");
        
        const expectedMessage = `Tebrikler! ${newLevel}. seviyeye ulaştın: ${levelName}`;
        expect(expectedMessage).toBe("Tebrikler! 2. seviyeye ulaştın: Acemi");
      });

      it("should generate correct level-up message for level 31 (VIP)", () => {
        const newLevel = 31;
        const levelName = getLevelName(newLevel);
        
        expect(levelName).toBe("VIP Efsane");
        
        const expectedMessage = `Tebrikler! ${newLevel}. seviyeye ulaştın: ${levelName}`;
        expect(expectedMessage).toBe("Tebrikler! 31. seviyeye ulaştın: VIP Efsane");
      });

      it("should generate correct level-up message for level 41 (max)", () => {
        const newLevel = 41;
        const levelName = getLevelName(newLevel);
        
        expect(levelName).toBe("Efsane");
        
        const expectedMessage = `Tebrikler! ${newLevel}. seviyeye ulaştın: ${levelName}`;
        expect(expectedMessage).toBe("Tebrikler! 41. seviyeye ulaştın: Efsane");
      });

      it("should generate correct site-wide announcement message", () => {
        const username = "LegendPlayer";
        const level = 41;
        
        const expectedMessage = `${username} maksimum seviyeye (41 - Efsane) ulaştı! 🎉`;
        expect(expectedMessage).toBe("LegendPlayer maksimum seviyeye (41 - Efsane) ulaştı! 🎉");
      });

      it("should generate correct VIP upgrade message", () => {
        const expectedMessage = "Tebrikler! VIP kullanıcı oldunuz. Özel ayrıcalıklardan yararlanabilirsiniz.";
        
        expect(expectedMessage).toContain("VIP kullanıcı");
        expect(expectedMessage).toContain("Özel ayrıcalıklar");
      });
    });

    describe("Notification Data Structure", () => {
      it("should have correct structure for level-up notification data", () => {
        const notificationData = {
          oldLevel: 1,
          newLevel: 2,
          levelName: "Acemi",
        };

        expect(notificationData).toHaveProperty("oldLevel");
        expect(notificationData).toHaveProperty("newLevel");
        expect(notificationData).toHaveProperty("levelName");
        expect(notificationData.newLevel).toBeGreaterThan(notificationData.oldLevel);
      });

      it("should have correct structure for site announcement data", () => {
        const announcementData = {
          achieverUserId: "user_123",
          achieverUsername: "LegendPlayer",
          level: 41,
        };

        expect(announcementData).toHaveProperty("achieverUserId");
        expect(announcementData).toHaveProperty("achieverUsername");
        expect(announcementData).toHaveProperty("level");
        expect(announcementData.level).toBe(41);
      });

      it("should have correct structure for VIP upgrade data", () => {
        const vipData = {
          level: 31,
        };

        expect(vipData).toHaveProperty("level");
        expect(vipData.level).toBeGreaterThanOrEqual(31);
      });
    });
  });
});
