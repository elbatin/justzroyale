import type { CSSProperties } from 'react';
import type { CosmeticCategory, CosmeticItem, CosmeticRarity, EquippedCosmetics } from '../stores/cosmeticsStore';

export const COSMETIC_CATEGORY_LABELS: Record<CosmeticCategory, string> = {
  frame: 'Frames',
  username: 'Username',
  effect: 'Effects',
  card: 'Cards',
  field: 'Fields',
  plane: 'Planes',
  chicken: 'Chickens',
  aviator_theme: 'Aviator Themes',
  chicken_map: 'Chicken Maps',
};

export const RARITY_CLASSES: Record<CosmeticRarity, string> = {
  common: 'text-slate-400 border-slate-500/30 bg-slate-500/10',
  rare: 'text-blue-400 border-blue-500/30 bg-blue-500/10',
  epic: 'text-violet-400 border-violet-500/30 bg-violet-500/10',
  legendary: 'text-[#C9A84C] border-[#C9A84C]/40 bg-[#C9A84C]/10 animate-pulse',
};

export const USERNAME_COLOR_STYLES: Record<string, CSSProperties> = {
  username_red: { color: '#EF4444' },
  username_blue: { color: '#3B82F6' },
  username_green: { color: '#22C55E' },
  username_gold: { color: '#C9A84C' },
  username_purple: { color: '#A855F7' },
  username_cyan: { color: '#06B6D4' },
};

export function getUsernameStyle(item: CosmeticItem | null): CSSProperties {
  if (!item) {
    return {};
  }

  if (item.id === 'username_rainbow') {
    return {
      backgroundImage: 'linear-gradient(90deg, #EF4444, #F59E0B, #22C55E, #3B82F6, #8B5CF6, #EF4444)',
      backgroundSize: '200% 100%',
      WebkitBackgroundClip: 'text',
      backgroundClip: 'text',
      color: 'transparent',
      animation: 'coinrushRainbow 3s linear infinite',
    };
  }

  return USERNAME_COLOR_STYLES[item.id] ?? {};
}

export function getFrameClasses(item: CosmeticItem | null): string {
  if (!item) {
    return 'border border-white/10';
  }

  switch (item.id) {
    case 'frame_bronze':
      return 'border-[3px] border-amber-700 shadow-[0_0_18px_rgba(180,83,9,0.35)]';
    case 'frame_silver':
      return 'border-[3px] border-slate-300 shadow-[0_0_18px_rgba(203,213,225,0.25)]';
    case 'frame_gold':
      return 'border-[3px] border-[#C9A84C] shadow-[0_0_22px_rgba(201,168,76,0.45)]';
    case 'frame_diamond':
      return 'border-[3px] border-cyan-300 shadow-[0_0_24px_rgba(103,232,249,0.5)] before:absolute before:inset-0 before:rounded-full before:bg-[linear-gradient(120deg,transparent,rgba(255,255,255,0.45),transparent)] before:animate-[coinrushShimmer_2.4s_linear_infinite]';
    case 'frame_legendary_crown':
      return 'border-[3px] border-[#C9A84C] shadow-[0_0_28px_rgba(201,168,76,0.55)] animate-[coinrushRotateGlow_5s_linear_infinite]';
    case 'frame_platinum':
      return 'border-[3px] border-slate-200 shadow-[0_0_22px_rgba(226,232,240,0.5)]';
    case 'frame_crimson':
      return 'border-[3px] border-red-500 shadow-[0_0_24px_rgba(239,68,68,0.6)]';
    case 'frame_neon':
      return 'border-[3px] border-green-400 shadow-[0_0_26px_rgba(74,222,128,0.65)] animate-pulse';
    default:
      return 'border border-white/10';
  }
}

export function getFrameOverlay(item: CosmeticItem | null): string | null {
  if (!item) {
    return null;
  }

  if (item.id === 'frame_legendary_crown') {
    return '👑';
  }

  return null;
}

export function getCosmeticPreviewLabel(item: CosmeticItem) {
  switch (item.category) {
    case 'frame':
      return 'Avatar Frame';
    case 'username':
      return 'Username Style';
    case 'effect':
      return 'Win Effect';
    case 'card':
      return 'Card Skin';
    case 'field':
      return 'Field Theme';
  }
}

export function getCardSkinClasses(item: CosmeticItem | null): { back: string; face: string } {
  switch (item?.id) {
    case 'card_dark_marble':
      return {
        back: 'bg-gradient-to-br from-gray-900 to-gray-700 border-2 border-gray-500',
        face: 'bg-gray-100 border-2 border-gray-400',
      };
    case 'card_neon_blue':
      return {
        back: 'bg-gradient-to-br from-cyan-900 to-blue-800 border-2 border-cyan-400',
        face: 'bg-white border-2 border-cyan-300',
      };
    case 'card_gold_pattern':
      return {
        back: 'bg-gradient-to-br from-yellow-900 to-amber-800 border-2 border-yellow-500',
        face: 'bg-amber-50 border-2 border-yellow-400',
      };
    case 'card_royal':
      return {
        back: 'bg-gradient-to-br from-purple-900 to-indigo-900 border-2 border-purple-500',
        face: 'bg-white border-2 border-purple-300',
      };
    case 'card_lava':
      return {
        back: 'bg-gradient-to-br from-red-900 to-orange-900 border-2 border-red-500',
        face: 'bg-orange-50 border-2 border-red-400',
      };
    case 'card_ocean':
      return {
        back: 'bg-gradient-to-br from-blue-900 to-teal-800 border-2 border-teal-400',
        face: 'bg-white border-2 border-teal-300',
      };
    case 'card_emerald':
      return {
        back: 'bg-gradient-to-br from-emerald-900 to-green-800 border-2 border-emerald-500',
        face: 'bg-emerald-50 border-2 border-emerald-400',
      };
    default:
      return {
        back: 'bg-gradient-to-br from-blue-800 to-blue-900 border-2 border-blue-600',
        face: 'bg-white border-2 border-gray-300',
      };
  }
}

export function getFieldTheme(fieldId: string | null | undefined): {
  sky: string; grassStart: string; grassEnd: string; stripe: string; stripeOpacity: number;
} {
  switch (fieldId) {
    case 'field_snow_field':
      return { sky: '#1a2035', grassStart: '#e2e8f0', grassEnd: '#c5d0e0', stripe: '#cbd5e1', stripeOpacity: 0.5 };
    case 'field_tropical':
      return { sky: '#075985', grassStart: '#16a34a', grassEnd: '#065f46', stripe: '#15803d', stripeOpacity: 0.5 };
    case 'field_desert':
      return { sky: '#78350f', grassStart: '#d97706', grassEnd: '#92400e', stripe: '#b45309', stripeOpacity: 0.4 };
    case 'field_volcano':
      return { sky: '#1c0505', grassStart: '#7f1d1d', grassEnd: '#1a0000', stripe: '#991b1b', stripeOpacity: 0.4 };
    case 'field_galaxy':
      return { sky: '#0f0f2e', grassStart: '#1e1b4b', grassEnd: '#0f0b2b', stripe: '#312e81', stripeOpacity: 0.5 };
    default: // field_night_stadium and anything else
      return { sky: '#0A0E17', grassStart: '#14532d', grassEnd: '#052e16', stripe: '#166534', stripeOpacity: 0.4 };
  }
}

export function getEffectParticles(effect: EquippedCosmetics['effect']) {
  if (!effect) {
    return [] as string[];
  }

  switch (effect.id) {
    case 'effect_gold_rain':
      return ['🪙', '🪙', '✨', '🪙', '✨', '🪙'];
    case 'effect_laser_burst':
      return ['✦', '✧', '✦', '✧', '✦', '✧'];
    case 'effect_fireworks':
      return ['🎆', '✨', '🎇', '✨', '🎆', '🎇'];
    case 'effect_legendary_explosion':
      return ['💥', '✨', '👑', '💥', '✨', '🔥'];
    case 'effect_thunder':
      return ['⚡', '🌩️', '⚡', '🌩️', '⚡', '⚡'];
    case 'effect_ice_storm':
      return ['❄️', '🌨️', '❄️', '🌨️', '❄️', '🌨️'];
    case 'effect_confetti':
      return ['🎊', '🎉', '🎊', '🎉', '🎊', '🎉'];
    default:
      return [] as string[];
  }
}
