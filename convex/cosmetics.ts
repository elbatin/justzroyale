import { v } from "convex/values";
import { mutation, query, MutationCtx, QueryCtx } from "./_generated/server";
import { Doc, Id } from "./_generated/dataModel";

type ShopCategory = "frame" | "username" | "effect" | "card" | "field" | "plane" | "chicken" | "aviator_theme" | "chicken_map";
type Rarity = "common" | "rare" | "epic" | "legendary";
type SpinType = "free" | "premium" | "bonus";
type WheelSpinMode = "free" | "premium";

type CatalogItem = {
  id: string;
  name: string;
  category: ShopCategory;
  price: number;
  rarity: Rarity;
  previewData: Record<string, unknown>;
  isLimited: boolean;
  stock?: number;
};

type PrizeDefinition = {
  key: string;
  label: string;
  /** Çark üzerinde kısa, sabit okunaklı etiket */
  shortLabel: string;
  rarity: Rarity | "special";
  type: "coins" | "item" | "spin";
  minCoins?: number;
  maxCoins?: number;
  itemRarity?: Rarity;
  extraSpins?: number;
  weights: {
    free: number;
    premium: number;
  };
};

export const SHOP_CATALOG: CatalogItem[] = [
  {
    id: "frame_bronze",
    name: "Bronze Frame",
    category: "frame",
    price: 500,
    rarity: "common",
    previewData: { border: "bronze", glow: false },
    isLimited: false,
  },
  {
    id: "frame_silver",
    name: "Silver Frame",
    category: "frame",
    price: 1500,
    rarity: "common",
    previewData: { border: "silver", glow: false },
    isLimited: false,
  },
  {
    id: "frame_gold",
    name: "Gold Frame",
    category: "frame",
    price: 3000,
    rarity: "rare",
    previewData: { border: "gold", glow: true },
    isLimited: false,
  },
  {
    id: "frame_diamond",
    name: "Diamond Frame",
    category: "frame",
    price: 8000,
    rarity: "epic",
    previewData: { border: "diamond", shimmer: true },
    isLimited: false,
  },
  {
    id: "frame_legendary_crown",
    name: "Legendary Crown",
    category: "frame",
    price: 20000,
    rarity: "legendary",
    previewData: { border: "legendary", crown: true, rotate: true },
    isLimited: false,
  },
  {
    id: "username_red",
    name: "Red",
    category: "username",
    price: 800,
    rarity: "common",
    previewData: { color: "#EF4444" },
    isLimited: false,
  },
  {
    id: "username_blue",
    name: "Blue",
    category: "username",
    price: 800,
    rarity: "common",
    previewData: { color: "#3B82F6" },
    isLimited: false,
  },
  {
    id: "username_green",
    name: "Green",
    category: "username",
    price: 800,
    rarity: "common",
    previewData: { color: "#22C55E" },
    isLimited: false,
  },
  {
    id: "username_gold",
    name: "Gold",
    category: "username",
    price: 2000,
    rarity: "rare",
    previewData: { color: "#C9A84C" },
    isLimited: false,
  },
  {
    id: "username_rainbow",
    name: "Rainbow",
    category: "username",
    price: 5000,
    rarity: "epic",
    previewData: { gradient: true },
    isLimited: false,
  },
  {
    id: "effect_gold_rain",
    name: "Gold Rain",
    category: "effect",
    price: 1000,
    rarity: "common",
    previewData: { effect: "goldRain" },
    isLimited: false,
  },
  {
    id: "effect_laser_burst",
    name: "Laser Burst",
    category: "effect",
    price: 1500,
    rarity: "rare",
    previewData: { effect: "laserBurst" },
    isLimited: false,
  },
  {
    id: "effect_fireworks",
    name: "Fireworks",
    category: "effect",
    price: 2000,
    rarity: "rare",
    previewData: { effect: "fireworks" },
    isLimited: false,
  },
  {
    id: "effect_legendary_explosion",
    name: "Legendary Explosion",
    category: "effect",
    price: 6000,
    rarity: "legendary",
    previewData: { effect: "legendaryExplosion" },
    isLimited: false,
  },
  {
    id: "card_dark_marble",
    name: "Dark Marble",
    category: "card",
    price: 1200,
    rarity: "common",
    previewData: { cardBack: "darkMarble" },
    isLimited: false,
  },
  {
    id: "card_neon_blue",
    name: "Neon Blue",
    category: "card",
    price: 1200,
    rarity: "common",
    previewData: { cardBack: "neonBlue" },
    isLimited: false,
  },
  {
    id: "card_gold_pattern",
    name: "Gold Pattern",
    category: "card",
    price: 3000,
    rarity: "rare",
    previewData: { cardBack: "goldPattern" },
    isLimited: false,
  },
  {
    id: "field_night_stadium",
    name: "Night Stadium",
    category: "field",
    price: 1500,
    rarity: "common",
    previewData: { fieldTheme: "nightStadium" },
    isLimited: false,
  },
  {
    id: "field_snow_field",
    name: "Snow Field",
    category: "field",
    price: 2000,
    rarity: "rare",
    previewData: { fieldTheme: "snowField" },
    isLimited: false,
  },
  {
    id: "field_tropical",
    name: "Tropical",
    category: "field",
    price: 2500,
    rarity: "rare",
    previewData: { fieldTheme: "tropical" },
    isLimited: false,
  },
  // --- 15 Yeni İçerik ---
  {
    id: "frame_platinum",
    name: "Platin Çerçeve",
    category: "frame",
    price: 4000,
    rarity: "rare",
    previewData: { border: "platinum", glow: true },
    isLimited: false,
  },
  {
    id: "frame_crimson",
    name: "Kırmızı Alev Çerçeve",
    category: "frame",
    price: 6000,
    rarity: "epic",
    previewData: { border: "crimson", glow: true, fire: true },
    isLimited: false,
  },
  {
    id: "frame_neon",
    name: "Neon Çerçeve",
    category: "frame",
    price: 7000,
    rarity: "epic",
    previewData: { border: "neon", pulse: true },
    isLimited: false,
  },
  {
    id: "username_purple",
    name: "Mor",
    category: "username",
    price: 800,
    rarity: "common",
    previewData: { color: "#A855F7" },
    isLimited: false,
  },
  {
    id: "username_cyan",
    name: "Turkuaz",
    category: "username",
    price: 1500,
    rarity: "rare",
    previewData: { color: "#06B6D4" },
    isLimited: false,
  },
  {
    id: "effect_thunder",
    name: "Yıldırım Fırtınası",
    category: "effect",
    price: 2500,
    rarity: "rare",
    previewData: { effect: "thunder" },
    isLimited: false,
  },
  {
    id: "effect_ice_storm",
    name: "Buz Fırtınası",
    category: "effect",
    price: 4000,
    rarity: "epic",
    previewData: { effect: "iceStorm" },
    isLimited: false,
  },
  {
    id: "effect_confetti",
    name: "Konfeti Yağmuru",
    category: "effect",
    price: 800,
    rarity: "common",
    previewData: { effect: "confetti" },
    isLimited: false,
  },
  {
    id: "card_royal",
    name: "Kraliyet",
    category: "card",
    price: 2500,
    rarity: "rare",
    previewData: { cardBack: "royal" },
    isLimited: false,
  },
  {
    id: "card_lava",
    name: "Lav",
    category: "card",
    price: 4000,
    rarity: "epic",
    previewData: { cardBack: "lava" },
    isLimited: false,
  },
  {
    id: "card_ocean",
    name: "Okyanus",
    category: "card",
    price: 2000,
    rarity: "rare",
    previewData: { cardBack: "ocean" },
    isLimited: false,
  },
  {
    id: "card_emerald",
    name: "Zümrüt",
    category: "card",
    price: 3500,
    rarity: "epic",
    previewData: { cardBack: "emerald" },
    isLimited: false,
  },
  {
    id: "field_desert",
    name: "Çöl Arenası",
    category: "field",
    price: 1200,
    rarity: "common",
    previewData: { fieldTheme: "desert" },
    isLimited: false,
  },
  {
    id: "field_volcano",
    name: "Volkan Sahası",
    category: "field",
    price: 4500,
    rarity: "epic",
    previewData: { fieldTheme: "volcano" },
    isLimited: false,
  },
  {
    id: "field_galaxy",
    name: "Galaksi",
    category: "field",
    price: 8000,
    rarity: "legendary",
    previewData: { fieldTheme: "galaxy" },
    isLimited: false,
  },

  // ─── 35 Yeni İçerik ───────────────────────────────────────────────────────

  // Yeni Çerçeveler (4)
  {
    id: "frame_ice",
    name: "Buz Çerçeve",
    category: "frame",
    price: 3500,
    rarity: "rare",
    previewData: { border: "ice", color: "#7dd3fc", glow: true },
    isLimited: false,
  },
  {
    id: "frame_toxic",
    name: "Zehirli Çerçeve",
    category: "frame",
    price: 5500,
    rarity: "epic",
    previewData: { border: "toxic", color: "#84cc16", glow: true },
    isLimited: false,
  },
  {
    id: "frame_galactic",
    name: "Galaktik Çerçeve",
    category: "frame",
    price: 9000,
    rarity: "legendary",
    previewData: { border: "galactic", color: "#a78bfa", shimmer: true },
    isLimited: false,
  },
  {
    id: "frame_shadow",
    name: "Gölge Çerçeve",
    category: "frame",
    price: 4500,
    rarity: "epic",
    previewData: { border: "shadow", color: "#1e1b4b", glow: false },
    isLimited: false,
  },

  // Yeni Kullanıcı Adı Renkleri (3)
  {
    id: "username_orange",
    name: "Turuncu",
    category: "username",
    price: 800,
    rarity: "common",
    previewData: { color: "#F97316" },
    isLimited: false,
  },
  {
    id: "username_white",
    name: "Beyaz",
    category: "username",
    price: 600,
    rarity: "common",
    previewData: { color: "#F9FAFB" },
    isLimited: false,
  },
  {
    id: "username_fire",
    name: "Ateş",
    category: "username",
    price: 6000,
    rarity: "epic",
    previewData: { gradient: true, colors: ["#FF4500", "#FF8C00", "#FFD700"] },
    isLimited: false,
  },

  // Yeni Efektler (5)
  {
    id: "effect_matrix",
    name: "Matrix Kodu",
    category: "effect",
    price: 3000,
    rarity: "rare",
    previewData: { effect: "matrix" },
    isLimited: false,
  },
  {
    id: "effect_meteor",
    name: "Meteor Yağmuru",
    category: "effect",
    price: 3500,
    rarity: "epic",
    previewData: { effect: "meteor" },
    isLimited: false,
  },
  {
    id: "effect_sakura",
    name: "Kiraz Çiçeği",
    category: "effect",
    price: 1800,
    rarity: "rare",
    previewData: { effect: "sakura" },
    isLimited: false,
  },
  {
    id: "effect_solar_flare",
    name: "Güneş Patlaması",
    category: "effect",
    price: 8000,
    rarity: "legendary",
    previewData: { effect: "solarFlare" },
    isLimited: false,
  },
  {
    id: "effect_void",
    name: "Karanlık Boşluk",
    category: "effect",
    price: 5000,
    rarity: "epic",
    previewData: { effect: "void" },
    isLimited: false,
  },

  // Yeni Kart Skinleri (5)
  {
    id: "card_sakura",
    name: "Sakura",
    category: "card",
    price: 2800,
    rarity: "rare",
    previewData: { cardBack: "sakura", color: "#fda4af", pattern: "floral" },
    isLimited: false,
  },
  {
    id: "card_toxic",
    name: "Zehir",
    category: "card",
    price: 3200,
    rarity: "rare",
    previewData: { cardBack: "toxic", color: "#4ade80", pattern: "hexagon" },
    isLimited: false,
  },
  {
    id: "card_phoenix",
    name: "Anka Kuşu",
    category: "card",
    price: 6000,
    rarity: "legendary",
    previewData: { cardBack: "phoenix", color: "#f97316", pattern: "fire" },
    isLimited: false,
  },
  {
    id: "card_midnight",
    name: "Gece Yarısı",
    category: "card",
    price: 2200,
    rarity: "rare",
    previewData: { cardBack: "midnight", color: "#1e1b4b", pattern: "stars" },
    isLimited: false,
  },
  {
    id: "card_crystal",
    name: "Kristal",
    category: "card",
    price: 5500,
    rarity: "epic",
    previewData: { cardBack: "crystal", color: "#a5f3fc", pattern: "prism" },
    isLimited: false,
  },

  // Yeni Sahalar (4)
  {
    id: "field_aqua",
    name: "Sualtı Arenası",
    category: "field",
    price: 3000,
    rarity: "rare",
    previewData: { fieldTheme: "aqua", color: "#0ea5e9" },
    isLimited: false,
  },
  {
    id: "field_neon_city",
    name: "Neon Şehir",
    category: "field",
    price: 5000,
    rarity: "epic",
    previewData: { fieldTheme: "neonCity", color: "#e879f9" },
    isLimited: false,
  },
  {
    id: "field_ancient_ruins",
    name: "Antik Kalıntılar",
    category: "field",
    price: 2800,
    rarity: "rare",
    previewData: { fieldTheme: "ancientRuins", color: "#a16207" },
    isLimited: false,
  },
  {
    id: "field_space_station",
    name: "Uzay İstasyonu",
    category: "field",
    price: 7000,
    rarity: "legendary",
    previewData: { fieldTheme: "spaceStation", color: "#6366f1" },
    isLimited: false,
  },

  // ─── Aviator Uçak Skinleri (7) ────────────────────────────────────────────
  {
    id: "plane_red",
    name: "Kırmızı Uçak",
    category: "plane",
    price: 0,
    rarity: "common",
    previewData: { planeColor: "#FF1744", trailColor: "#FF6D00", label: "Varsayılan" },
    isLimited: false,
  },
  {
    id: "plane_golden",
    name: "Altın Uçak",
    category: "plane",
    price: 4000,
    rarity: "rare",
    previewData: { planeColor: "#FFD700", trailColor: "#FFA000", label: "Altın" },
    isLimited: false,
  },
  {
    id: "plane_stealth",
    name: "Gizli Uçak",
    category: "plane",
    price: 6000,
    rarity: "epic",
    previewData: { planeColor: "#1e293b", trailColor: "#475569", label: "Stealth" },
    isLimited: false,
  },
  {
    id: "plane_rocket",
    name: "Roket",
    category: "plane",
    price: 3500,
    rarity: "rare",
    previewData: { planeColor: "#FF6B00", trailColor: "#FFBE00", label: "Roket" },
    isLimited: false,
  },
  {
    id: "plane_fighter",
    name: "Savaş Uçağı",
    category: "plane",
    price: 5000,
    rarity: "epic",
    previewData: { planeColor: "#16a34a", trailColor: "#86efac", label: "Savaş" },
    isLimited: false,
  },
  {
    id: "plane_spaceship",
    name: "Uzay Gemisi",
    category: "plane",
    price: 12000,
    rarity: "legendary",
    previewData: { planeColor: "#06b6d4", trailColor: "#a5f3fc", label: "Uzay" },
    isLimited: false,
  },
  {
    id: "plane_dragon",
    name: "Ejderha",
    category: "plane",
    price: 15000,
    rarity: "legendary",
    previewData: { planeColor: "#dc2626", trailColor: "#fbbf24", label: "Ejderha" },
    isLimited: false,
  },

  // ─── Chicken Road Tavuk Skinleri (7) ──────────────────────────────────────
  {
    id: "chicken_classic",
    name: "Klasik Tavuk",
    category: "chicken",
    price: 0,
    rarity: "common",
    previewData: { bodyColor: "white", combColor: "#e74c3c", label: "Varsayılan" },
    isLimited: false,
  },
  {
    id: "chicken_golden",
    name: "Altın Tavuk",
    category: "chicken",
    price: 5000,
    rarity: "rare",
    previewData: { bodyColor: "#FFD700", combColor: "#FF8C00", label: "Altın" },
    isLimited: false,
  },
  {
    id: "chicken_ninja",
    name: "Ninja Tavuk",
    category: "chicken",
    price: 7000,
    rarity: "epic",
    previewData: { bodyColor: "#1a1a2e", combColor: "#e74c3c", label: "Ninja", accessory: "headband" },
    isLimited: false,
  },
  {
    id: "chicken_robot",
    name: "Robot Tavuk",
    category: "chicken",
    price: 6000,
    rarity: "epic",
    previewData: { bodyColor: "#94a3b8", combColor: "#3b82f6", label: "Robot", accessory: "visor" },
    isLimited: false,
  },
  {
    id: "chicken_vampire",
    name: "Vampir Tavuk",
    category: "chicken",
    price: 8000,
    rarity: "epic",
    previewData: { bodyColor: "#4c1d95", combColor: "#dc2626", label: "Vampir", accessory: "cape" },
    isLimited: false,
  },
  {
    id: "chicken_astronaut",
    name: "Astronot Tavuk",
    category: "chicken",
    price: 12000,
    rarity: "legendary",
    previewData: { bodyColor: "#f1f5f9", combColor: "#3b82f6", label: "Astronot", accessory: "helmet" },
    isLimited: false,
  },
  {
    id: "chicken_phoenix",
    name: "Anka Kuşu",
    category: "chicken",
    price: 18000,
    rarity: "legendary",
    previewData: { bodyColor: "#ea580c", combColor: "#fbbf24", label: "Anka", accessory: "fire" },
    isLimited: false,
  },

  // ─── Aviator Tema Skinleri (6) ────────────────────────────────────────────
  {
    id: "aviator_theme_classic",
    name: "Klasik",
    category: "aviator_theme",
    price: 0,
    rarity: "common",
    previewData: {
      bgColor: "#0A0A0A",
      sunburstRgb: "35,35,35",
      strokeColor: "#FF2050",
      fillRgb: "180,10,40",
      label: "Klasik",
      icon: "🔴",
    },
    isLimited: false,
  },
  {
    id: "aviator_theme_space",
    name: "Uzay Gemisi",
    category: "aviator_theme",
    price: 5000,
    rarity: "rare",
    previewData: {
      bgColor: "#030818",
      sunburstRgb: "10,20,60",
      strokeColor: "#00E5FF",
      fillRgb: "0,80,180",
      label: "Uzay",
      icon: "🌌",
    },
    isLimited: false,
  },
  {
    id: "aviator_theme_sunset",
    name: "Gün Batımı",
    category: "aviator_theme",
    price: 4000,
    rarity: "rare",
    previewData: {
      bgColor: "#150800",
      sunburstRgb: "50,25,0",
      strokeColor: "#FFB300",
      fillRgb: "200,90,0",
      label: "Gün Batımı",
      icon: "🌅",
    },
    isLimited: false,
  },
  {
    id: "aviator_theme_neon",
    name: "Neon Matrix",
    category: "aviator_theme",
    price: 7000,
    rarity: "epic",
    previewData: {
      bgColor: "#020d02",
      sunburstRgb: "10,35,10",
      strokeColor: "#00FF7F",
      fillRgb: "0,180,60",
      label: "Neon",
      icon: "💚",
    },
    isLimited: false,
  },
  {
    id: "aviator_theme_storm",
    name: "Fırtına",
    category: "aviator_theme",
    price: 6000,
    rarity: "epic",
    previewData: {
      bgColor: "#07070f",
      sunburstRgb: "20,20,50",
      strokeColor: "#A855F7",
      fillRgb: "100,20,180",
      label: "Fırtına",
      icon: "⚡",
    },
    isLimited: false,
  },
  {
    id: "aviator_theme_lava",
    name: "Volkan",
    category: "aviator_theme",
    price: 10000,
    rarity: "legendary",
    previewData: {
      bgColor: "#0f0400",
      sunburstRgb: "50,15,0",
      strokeColor: "#FF6D00",
      fillRgb: "200,60,0",
      label: "Volkan",
      icon: "🌋",
    },
    isLimited: false,
  },

  // ─── Chicken Road Harita Teması (7) ──────────────────────────────────────
  {
    id: "chicken_map_classic",
    name: "Klasik Yol",
    category: "chicken_map",
    price: 0,
    rarity: "common",
    previewData: {
      mapId: "classic",
      roadColor: "#8B8B7A",
      roadColorPast: "#6b6b5a",
      startGradient: "linear-gradient(90deg,#3a6b20,#5a8c3f)",
      obstacleType: "cars",
      label: "Klasik Yol",
      icon: "🛣️",
    },
    isLimited: false,
  },
  {
    id: "chicken_map_lava",
    name: "Lav Yolu",
    category: "chicken_map",
    price: 8000,
    rarity: "epic",
    previewData: {
      mapId: "lava",
      roadColor: "#5c1500",
      roadColorPast: "#3d0a00",
      startGradient: "linear-gradient(90deg,#7a0000,#5c1500)",
      obstacleType: "lava",
      label: "Lav Yolu",
      icon: "🌋",
    },
    isLimited: false,
  },
  {
    id: "chicken_map_highway",
    name: "Otoyol",
    category: "chicken_map",
    price: 4000,
    rarity: "rare",
    previewData: {
      mapId: "highway",
      roadColor: "#1e1e1e",
      roadColorPast: "#141414",
      startGradient: "linear-gradient(90deg,#1a3a1a,#1e1e1e)",
      obstacleType: "highway_cars",
      label: "Otoyol",
      icon: "🏎️",
    },
    isLimited: false,
  },
  {
    id: "chicken_map_space",
    name: "Uzay Alanı",
    category: "chicken_map",
    price: 10000,
    rarity: "legendary",
    previewData: {
      mapId: "space",
      roadColor: "#0a0a1e",
      roadColorPast: "#05050f",
      startGradient: "linear-gradient(90deg,#050518,#0a0a1e)",
      obstacleType: "asteroids",
      label: "Uzay Alanı",
      icon: "🚀",
    },
    isLimited: false,
  },
  {
    id: "chicken_map_underwater",
    name: "Sualtı Dünyası",
    category: "chicken_map",
    price: 9000,
    rarity: "epic",
    previewData: {
      mapId: "underwater",
      roadColor: "#003a4d",
      roadColorPast: "#002233",
      startGradient: "linear-gradient(90deg,#002244,#003a4d)",
      obstacleType: "sharks",
      label: "Sualtı",
      icon: "🦈",
    },
    isLimited: false,
  },
  {
    id: "chicken_map_winter",
    name: "Kış Yolu",
    category: "chicken_map",
    price: 5000,
    rarity: "rare",
    previewData: {
      mapId: "winter",
      roadColor: "#c8d8e8",
      roadColorPast: "#b0c4d8",
      startGradient: "linear-gradient(90deg,#d0e8f0,#c8d8e8)",
      obstacleType: "snowplows",
      label: "Kış Yolu",
      icon: "❄️",
    },
    isLimited: false,
  },
  {
    id: "chicken_map_jungle",
    name: "Orman Yolu",
    category: "chicken_map",
    price: 6000,
    rarity: "epic",
    previewData: {
      mapId: "jungle",
      roadColor: "#1a3a0a",
      roadColorPast: "#112508",
      startGradient: "linear-gradient(90deg,#0a2206,#1a3a0a)",
      obstacleType: "jeeps",
      label: "Orman",
      icon: "🌿",
    },
    isLimited: false,
  },
];

/**
 * Şans çarkı — premium maliyet PREMIUM_SPIN_COST ile hizalı olmalı.
 * Ağırlıklar (premium/free) kendi içinde ~100 toplar; hafif ev avantajı, nadir “wow” jackpot.
 */
const WHEEL_SEGMENTS: PrizeDefinition[] = [
  {
    key: "dust",
    label: "Mini ödül · 80-200 coin",
    shortLabel: "80-200",
    rarity: "common",
    type: "coins",
    minCoins: 80,
    maxCoins: 200,
    weights: { free: 49.73, premium: 38.55 },
  },
  {
    key: "copper",
    label: "Bakır · 200-360 coin",
    shortLabel: "200-360",
    rarity: "common",
    type: "coins",
    minCoins: 200,
    maxCoins: 360,
    weights: { free: 30, premium: 27 },
  },
  {
    key: "silver",
    label: "Gümüş · 360-500 coin",
    shortLabel: "360-500",
    rarity: "rare",
    type: "coins",
    minCoins: 360,
    maxCoins: 500,
    weights: { free: 10, premium: 15 },
  },
  {
    key: "gold",
    label: "Altın · 500-750 coin",
    shortLabel: "500-750",
    rarity: "rare",
    type: "coins",
    minCoins: 500,
    maxCoins: 750,
    weights: { free: 4, premium: 8 },
  },
  {
    key: "platinum",
    label: "Platin · 750-1.650 coin",
    shortLabel: "750-1.6K",
    rarity: "epic",
    type: "coins",
    minCoins: 750,
    maxCoins: 1650,
    weights: { free: 2, premium: 4 },
  },
  {
    key: "ruby",
    label: "Yakut · 1.650-4.200 coin",
    shortLabel: "1.6K-4.2K",
    rarity: "epic",
    type: "coins",
    minCoins: 1650,
    maxCoins: 4200,
    weights: { free: 0.8, premium: 2 },
  },
  {
    key: "altin_yagmuru",
    label: "✨ ALTIN YAĞMURU ✨ 18.888 – 28.888 coin",
    shortLabel: "ALTIN!",
    rarity: "legendary",
    type: "coins",
    minCoins: 18888,
    maxCoins: 28888,
    weights: { free: 0.05, premium: 0.35 },
  },
  {
    key: "item_common",
    label: "Kozmetik hediye (Sıradan)",
    shortLabel: "Hediye",
    rarity: "rare",
    type: "item",
    itemRarity: "common",
    weights: { free: 1.8, premium: 2.2 },
  },
  {
    key: "item_rare",
    label: "Kozmetik hediye (Nadir)",
    shortLabel: "Nadir",
    rarity: "rare",
    type: "item",
    itemRarity: "rare",
    weights: { free: 0.75, premium: 1.2 },
  },
  {
    key: "item_epic",
    label: "Kozmetik hediye (Epik)",
    shortLabel: "Epik",
    rarity: "epic",
    type: "item",
    itemRarity: "epic",
    weights: { free: 0.35, premium: 0.6 },
  },
  {
    key: "item_legendary",
    label: "Kozmetik hediye (Efsanevi)",
    shortLabel: "Efsane",
    rarity: "legendary",
    type: "item",
    itemRarity: "legendary",
    weights: { free: 0.1, premium: 0.25 },
  },
  {
    key: "extra_spin",
    label: "+1 Premium çevirme hakkı",
    shortLabel: "+1 Çevir",
    rarity: "special",
    type: "spin",
    extraSpins: 1,
    weights: { free: 0.42, premium: 0.85 },
  },
];

const WHEEL_SEGMENT_COUNT = WHEEL_SEGMENTS.length;

/** Ağırlık seçiminde kayan nokta hatasını önlemek için tam sayı kullan */
const WHEEL_WEIGHT_SCALE = 1000;

const FREE_SPIN_COOLDOWN_MS = 24 * 60 * 60 * 1000;
const PREMIUM_SPIN_COST = 500;
const RARITY_ORDER: Record<Rarity, number> = {
  common: 1,
  rare: 2,
  epic: 3,
  legendary: 4,
};

function getCatalogItem(itemId: string) {
  return SHOP_CATALOG.find((item) => item.id === itemId) ?? null;
}

async function getUser(ctx: QueryCtx | MutationCtx, userId: Id<"users">) {
  return await ctx.db.get(userId);
}

async function getOrCreateShopItemDoc(ctx: MutationCtx, itemId: string) {
  const existing = await ctx.db
    .query("shop_items")
    .filter((q) => q.eq(q.field("id"), itemId))
    .first();

  if (existing) {
    return existing;
  }

  const catalogItem = getCatalogItem(itemId);
  if (!catalogItem) {
    throw new Error("Ürün bulunamadı");
  }

  const docId = await ctx.db.insert("shop_items", {
    ...catalogItem,
    createdAt: Date.now(),
  });

  const created = await ctx.db.get(docId);
  if (!created) {
    throw new Error("Ürün oluşturulamadı");
  }

  return created;
}

async function getAllItemDocs(ctx: QueryCtx) {
  const docs = await ctx.db.query("shop_items").collect();
  const docMap = new Map(docs.map((doc) => [doc.id, doc]));

  return SHOP_CATALOG.map((item) => {
    const doc = docMap.get(item.id);
    return {
      ...item,
      stock: doc?.stock ?? item.stock,
      createdAt: doc?.createdAt ?? 0,
    };
  });
}

async function getDetailedInventory(ctx: QueryCtx | MutationCtx, userId: Id<"users">) {
  const inventory = await ctx.db
    .query("user_inventory")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .collect();

  return inventory
    .map((entry) => {
      const item = getCatalogItem(entry.itemId);
      if (!item) {
        return null;
      }

      return {
        ...entry,
        item,
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);
}

function getEquippedMap(inventory: Array<{ item: CatalogItem; isEquipped: boolean }>) {
  return inventory.reduce<Record<ShopCategory, CatalogItem | null>>(
    (acc, entry) => {
      if (entry.isEquipped) {
        acc[entry.item.category] = entry.item;
      }
      return acc;
    },
    {
      frame: null,
      username: null,
      effect: null,
      card: null,
      field: null,
      plane: null,
      chicken: null,
      aviator_theme: null,
      chicken_map: null,
    }
  );
}

export async function getDetailedInventoryForUser(ctx: QueryCtx | MutationCtx, userId: Id<"users">) {
  return await getDetailedInventory(ctx, userId);
}

export async function getEquippedCosmeticsForUser(ctx: QueryCtx | MutationCtx, userId: Id<"users">) {
  const inventory = await getDetailedInventory(ctx, userId);
  return getEquippedMap(inventory);
}

async function setEquippedItem(
  ctx: MutationCtx,
  userId: Id<"users">,
  itemId: string
) {
  const targetItem = getCatalogItem(itemId);
  if (!targetItem) {
    throw new Error("Ürün bulunamadı");
  }

  const inventory = await ctx.db
    .query("user_inventory")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .collect();

  let ownsTarget = false;
  for (const entry of inventory) {
    const catalogItem = getCatalogItem(entry.itemId);
    if (!catalogItem) {
      continue;
    }

    const shouldEquip = entry.itemId === itemId;
    if (catalogItem.category === targetItem.category && entry.isEquipped !== shouldEquip) {
      await ctx.db.patch(entry._id, { isEquipped: shouldEquip });
    }

    if (entry.itemId === itemId) {
      ownsTarget = true;
    }
  }

  if (!ownsTarget) {
    throw new Error("Bu ürüne sahip değilsiniz");
  }
}

function getRandomInt(min: number, max: number) {
  const lo = Math.min(min, max);
  const hi = Math.max(min, max);
  return Math.floor(Math.random() * (hi - lo + 1)) + lo;
}

function pickWeightedSegment(spinType: WheelSpinMode) {
  const intWeights = WHEEL_SEGMENTS.map((segment) =>
    Math.max(1, Math.round(segment.weights[spinType] * WHEEL_WEIGHT_SCALE))
  );
  const total = intWeights.reduce((sum, w) => sum + w, 0);
  let roll = Math.floor(Math.random() * total);

  for (let index = 0; index < WHEEL_SEGMENTS.length; index += 1) {
    roll -= intWeights[index];
    if (roll < 0) {
      return {
        index,
        segment: WHEEL_SEGMENTS[index],
      };
    }
  }

  return {
    index: WHEEL_SEGMENTS.length - 1,
    segment: WHEEL_SEGMENTS[WHEEL_SEGMENTS.length - 1],
  };
}

function pickWheelItem(inventory: Array<{ item: CatalogItem }>, rarity: Rarity) {
  const ownedIds = new Set(inventory.map((entry) => entry.item.id));
  const pool = SHOP_CATALOG.filter((item) => item.rarity === rarity && !ownedIds.has(item.id));
  if (pool.length === 0) {
    return null;
  }

  return pool[Math.floor(Math.random() * pool.length)];
}

async function ensureWheelState(ctx: MutationCtx, userId: Id<"users">) {
  const existing = await ctx.db
    .query("user_wheel_state")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .first();

  if (existing) {
    return existing;
  }

  const stateId = await ctx.db.insert("user_wheel_state", {
    userId,
    premiumSpinsAvailable: 0,
  });

  const created = await ctx.db.get(stateId);
  if (!created) {
    throw new Error("Wheel durumu oluşturulamadı");
  }

  return created;
}

async function insertTransaction(
  ctx: MutationCtx,
  user: Doc<"users">,
  type: "shop_purchase" | "wheel_spin",
  amount: number,
  note: string
) {
  const balanceAfter = user.coins + amount;
  await ctx.db.insert("transactions", {
    userId: user._id,
    type,
    amount,
    balanceBefore: user.coins,
    balanceAfter,
    note,
    createdAt: Date.now(),
  });

  await ctx.db.patch(user._id, {
    coins: balanceAfter,
    totalEarned: amount > 0 ? user.totalEarned + amount : user.totalEarned,
    totalSpent: amount < 0 ? user.totalSpent + Math.abs(amount) : user.totalSpent,
  });

  return {
    ...user,
    coins: balanceAfter,
    totalEarned: amount > 0 ? user.totalEarned + amount : user.totalEarned,
    totalSpent: amount < 0 ? user.totalSpent + Math.abs(amount) : user.totalSpent,
  };
}

export const getShopData = query({
  args: {
    userId: v.optional(v.id("users")),
  },
  handler: async (ctx, args) => {
    const [items, user, inventory] = await Promise.all([
      getAllItemDocs(ctx),
      args.userId ? getUser(ctx, args.userId) : null,
      args.userId ? getDetailedInventory(ctx, args.userId) : Promise.resolve([]),
    ]);

    const ownedIds = new Set(inventory.map((entry) => entry.item.id));
    const equippedIds = new Set(inventory.filter((entry) => entry.isEquipped).map((entry) => entry.item.id));

    return {
      coins: user?.coins ?? 0,
      items: items.map((item) => ({
        ...item,
        owned: ownedIds.has(item.id),
        equipped: equippedIds.has(item.id),
        canAfford: user ? user.coins >= item.price : false,
        missingCoins: user ? Math.max(item.price - user.coins, 0) : item.price,
      })),
    };
  },
});

export const getInventory = query({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const inventory = await getDetailedInventory(ctx, args.userId);
    return inventory.map((entry) => ({
      itemId: entry.itemId,
      purchasedAt: entry.purchasedAt,
      isEquipped: entry.isEquipped,
      ...entry.item,
    }));
  },
});

export const getEquippedCosmetics = query({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const inventory = await getDetailedInventory(ctx, args.userId);
    return getEquippedMap(inventory);
  },
});

export const purchaseItem = mutation({
  args: {
    userId: v.id("users"),
    itemId: v.string(),
    equipAfterPurchase: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const user = await getUser(ctx, args.userId);
    if (!user) {
      throw new Error("Kullanıcı bulunamadı");
    }

    const existingInventoryItem = await ctx.db
      .query("user_inventory")
      .withIndex("by_user_item", (q) => q.eq("userId", args.userId).eq("itemId", args.itemId))
      .first();

    if (existingInventoryItem) {
      throw new Error("Bu ürüne zaten sahipsiniz");
    }

    const itemDoc = await getOrCreateShopItemDoc(ctx, args.itemId);

    if (itemDoc.stock !== undefined && itemDoc.stock <= 0) {
      throw new Error("Bu ürünün stoğu tükendi");
    }

    if (user.coins < itemDoc.price) {
      throw new Error("Yetersiz coin");
    }

    const updatedUser = await insertTransaction(
      ctx,
      user,
      "shop_purchase",
      -itemDoc.price,
      `${itemDoc.name} satın alındı`
    );

    const inventoryId = await ctx.db.insert("user_inventory", {
      userId: args.userId,
      itemId: args.itemId,
      purchasedAt: Date.now(),
      isEquipped: false,
    });

    if (itemDoc.stock !== undefined) {
      await ctx.db.patch(itemDoc._id, { stock: itemDoc.stock - 1 });
    }

    if (args.equipAfterPurchase) {
      await ctx.db.patch(inventoryId, { isEquipped: true });
      await setEquippedItem(ctx, args.userId, args.itemId);
    }

    const equipped = getEquippedMap(await getDetailedInventory(ctx, args.userId));

    return {
      success: true,
      coins: updatedUser.coins,
      equipped,
      purchasedItem: getCatalogItem(args.itemId),
    };
  },
});

export const equipItem = mutation({
  args: {
    userId: v.id("users"),
    itemId: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await getUser(ctx, args.userId);
    if (!user) {
      throw new Error("Kullanıcı bulunamadı");
    }

    await setEquippedItem(ctx, args.userId, args.itemId);

    return {
      success: true,
      equipped: getEquippedMap(await getDetailedInventory(ctx, args.userId)),
    };
  },
});

export const unequipCategory = mutation({
  args: {
    userId: v.id("users"),
    category: v.union(
      v.literal("frame"),
      v.literal("username"),
      v.literal("effect"),
      v.literal("card"),
      v.literal("field"),
      v.literal("plane"),
      v.literal("chicken"),
      v.literal("aviator_theme"),
      v.literal("chicken_map")
    ),
  },
  handler: async (ctx, args) => {
    const inventory = await ctx.db
      .query("user_inventory")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();

    for (const entry of inventory) {
      const item = getCatalogItem(entry.itemId);
      if (item?.category === args.category && entry.isEquipped) {
        await ctx.db.patch(entry._id, { isEquipped: false });
      }
    }

    return {
      success: true,
      equipped: getEquippedMap(await getDetailedInventory(ctx, args.userId)),
    };
  },
});

export const getWheelState = query({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const state = await ctx.db
      .query("user_wheel_state")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .first();

    const now = Date.now();
    const nextFreeSpinAt = state?.lastFreeSpinAt ? state.lastFreeSpinAt + FREE_SPIN_COOLDOWN_MS : 0;

    return {
      lastFreeSpinAt: state?.lastFreeSpinAt ?? null,
      premiumSpinsAvailable: state?.premiumSpinsAvailable ?? 0,
      freeSpinAvailable: !state?.lastFreeSpinAt || now >= nextFreeSpinAt,
      nextFreeSpinAt,
      premiumSpinCost: PREMIUM_SPIN_COST,
      segmentCount: WHEEL_SEGMENT_COUNT,
      segments: WHEEL_SEGMENTS.map((segment, index) => ({
        index,
        key: segment.key,
        label: segment.label,
        shortLabel: segment.shortLabel,
        rarity: segment.rarity,
        type: segment.type,
      })),
    };
  },
});

export const getWheelHistory = query({
  args: {
    userId: v.id("users"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("wheel_spins")
      .withIndex("by_user_created", (q) => q.eq("userId", args.userId))
      .order("desc")
      .take(args.limit ?? 10);
  },
});

export const spinWheel = mutation({
  args: {
    userId: v.id("users"),
    spinType: v.union(v.literal("free"), v.literal("premium")),
  },
  handler: async (ctx, args) => {
    const user = await getUser(ctx, args.userId);
    if (!user) {
      throw new Error("Kullanıcı bulunamadı");
    }

    let mutableUser = user;
    const state = await ensureWheelState(ctx, args.userId);
    const now = Date.now();

    if (args.spinType === "free") {
      if (state.lastFreeSpinAt && now - state.lastFreeSpinAt < FREE_SPIN_COOLDOWN_MS) {
        throw new Error("Ücretsiz spin henüz hazır değil");
      }
      await ctx.db.patch(state._id, { lastFreeSpinAt: now });
    } else if (state.premiumSpinsAvailable > 0) {
      await ctx.db.patch(state._id, {
        premiumSpinsAvailable: state.premiumSpinsAvailable - 1,
      });
    } else {
      if (mutableUser.coins < PREMIUM_SPIN_COST) {
        throw new Error("Premium spin için yeterli coin yok");
      }

      mutableUser = await insertTransaction(
        ctx,
        mutableUser,
        "wheel_spin",
        -PREMIUM_SPIN_COST,
        "Premium wheel spin"
      );
    }

    const detailedInventory = await getDetailedInventory(ctx, args.userId);
    const { index, segment } = pickWeightedSegment(args.spinType);

    let coinsWon = 0;
    let itemWon: CatalogItem | null = null;
    let bonusSpins = 0;

    if (segment.type === "coins") {
      coinsWon = getRandomInt(segment.minCoins ?? 0, segment.maxCoins ?? 0);
      mutableUser = await insertTransaction(
        ctx,
        mutableUser,
        "wheel_spin",
        coinsWon,
        `${segment.label} kazanıldı`
      );
    }

    if (segment.type === "item") {
      itemWon = pickWheelItem(detailedInventory, segment.itemRarity as Rarity);
      if (itemWon) {
        await getOrCreateShopItemDoc(ctx, itemWon.id);
        await ctx.db.insert("user_inventory", {
          userId: args.userId,
          itemId: itemWon.id,
          purchasedAt: now,
          isEquipped: false,
        });
      } else {
        coinsWon = getRandomInt(420, 920);
        mutableUser = await insertTransaction(
          ctx,
          mutableUser,
          "wheel_spin",
          coinsWon,
          `${segment.label} — envanter yerine coin`
        );
      }
    }

    if (segment.type === "spin") {
      bonusSpins = segment.extraSpins ?? 1;
      await ctx.db.patch(state._id, {
        premiumSpinsAvailable: Math.max(0, state.premiumSpinsAvailable - (args.spinType === "premium" && state.premiumSpinsAvailable > 0 ? 1 : 0)) + bonusSpins,
      });
    }

    const result = {
      segmentIndex: index,
      prizeKey: segment.key,
      prizeLabel: segment.label,
      rarity: segment.rarity,
      type: segment.type,
      coinsWon,
      itemWon: itemWon?.id ?? null,
      itemWonName: itemWon?.name ?? null,
      bonusSpins,
      finalCoins: mutableUser.coins,
    };

    await ctx.db.insert("wheel_spins", {
      userId: args.userId,
      spinType: args.spinType,
      result,
      coinsWon,
      itemWon: itemWon?.id,
      createdAt: now,
    });

    const latestState = await ctx.db
      .query("user_wheel_state")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .first();

    return {
      ...result,
      segmentCount: WHEEL_SEGMENT_COUNT,
      premiumSpinsAvailable: latestState?.premiumSpinsAvailable ?? 0,
      equipped: getEquippedMap(await getDetailedInventory(ctx, args.userId)),
    };
  },
});

export const getProfileCosmetics = query({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const inventory = await getDetailedInventory(ctx, args.userId);
    const equipped = getEquippedMap(inventory);

    return {
      equipped,
      ownedCount: inventory.length,
      rarityBreakdown: inventory.reduce<Record<Rarity, number>>(
        (acc, entry) => {
          acc[entry.item.rarity] += 1;
          return acc;
        },
        { common: 0, rare: 0, epic: 0, legendary: 0 }
      ),
      items: inventory
        .map((entry) => ({
          ...entry.item,
          purchasedAt: entry.purchasedAt,
          isEquipped: entry.isEquipped,
        }))
        .sort((a, b) => {
          const rarityDelta = RARITY_ORDER[b.rarity] - RARITY_ORDER[a.rarity];
          if (rarityDelta !== 0) {
            return rarityDelta;
          }
          return a.price - b.price;
        }),
    };
  },
});
