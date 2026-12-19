/**
 * Pure XP/level helpers (no Convex mutations). Imported by queries like sports.ts
 * so query bundles do not pull in mutation modules.
 */

export const LEVEL_DEFINITIONS = [
  { level: 1, xp: 0, name: "Çaylak" },
  { level: 2, xp: 100, name: "Acemi" },
  { level: 3, xp: 250, name: "Oyuncu" },
  { level: 4, xp: 450, name: "Deneyimli" },
  { level: 5, xp: 700, name: "Usta" },
  { level: 6, xp: 1000, name: "Uzman" },
  { level: 7, xp: 1350, name: "Profesyonel" },
  { level: 8, xp: 1750, name: "Elit" },
  { level: 9, xp: 2200, name: "Şampiyon" },
  { level: 10, xp: 2700, name: "Kahraman" },
  { level: 11, xp: 3300, name: "Efsanevi" },
  { level: 12, xp: 4000, name: "Ölümsüz" },
  { level: 13, xp: 4800, name: "Tanrısal" },
  { level: 14, xp: 5700, name: "Mitolojik" },
  { level: 15, xp: 6700, name: "Destansı" },
  { level: 16, xp: 7800, name: "Yıldız" },
  { level: 17, xp: 9100, name: "Süperyıldız" },
  { level: 18, xp: 10600, name: "Galaksi" },
  { level: 19, xp: 12300, name: "Evren" },
  { level: 20, xp: 14200, name: "Sonsuz" },
  { level: 21, xp: 16300, name: "VIP Başlangıç" },
  { level: 22, xp: 18700, name: "VIP Yükselen" },
  { level: 23, xp: 21400, name: "VIP Parlayan" },
  { level: 24, xp: 24400, name: "VIP Işıldayan" },
  { level: 25, xp: 27700, name: "VIP Görkemli" },
  { level: 26, xp: 31300, name: "VIP Muhteşem" },
  { level: 27, xp: 35300, name: "VIP Kraliyet" },
  { level: 28, xp: 39700, name: "VIP İmparator" },
  { level: 29, xp: 44500, name: "VIP Titan" },
  { level: 30, xp: 49800, name: "VIP Tanrı" },
  { level: 31, xp: 55600, name: "VIP Efsane" },
  { level: 32, xp: 62000, name: "Usta Efsane" },
  { level: 33, xp: 69000, name: "Büyük Usta" },
  { level: 34, xp: 76600, name: "Yüce Usta" },
  { level: 35, xp: 84900, name: "Efendi" },
  { level: 36, xp: 93900, name: "Büyük Efendi" },
  { level: 37, xp: 103600, name: "Yüce Efendi" },
  { level: 38, xp: 114100, name: "Kral" },
  { level: 39, xp: 125400, name: "İmparator" },
  { level: 40, xp: 137600, name: "Tanrı" },
  { level: 41, xp: 150000, name: "Efsane" },
] as const;

export function calculateLevelFromXP(xp: number): number {
  for (let i = LEVEL_DEFINITIONS.length - 1; i >= 0; i--) {
    if (xp >= LEVEL_DEFINITIONS[i].xp) {
      return LEVEL_DEFINITIONS[i].level;
    }
  }
  return 1;
}

export function getXPForNextLevel(currentLevel: number): number {
  if (currentLevel >= 41) {
    return LEVEL_DEFINITIONS[40].xp;
  }
  const nextLevelDef = LEVEL_DEFINITIONS.find((def) => def.level === currentLevel + 1);
  return nextLevelDef ? nextLevelDef.xp : LEVEL_DEFINITIONS[40].xp;
}

export function getLevelName(level: number): string {
  const levelDef = LEVEL_DEFINITIONS.find((def) => def.level === level);
  return levelDef ? levelDef.name : "Bilinmeyen";
}
