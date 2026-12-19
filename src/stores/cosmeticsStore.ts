import { create } from 'zustand';

export type CosmeticCategory = 'frame' | 'username' | 'effect' | 'card' | 'field' | 'plane' | 'chicken' | 'aviator_theme' | 'chicken_map';
export type CosmeticRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface CosmeticItem {
  id: string;
  name: string;
  category: CosmeticCategory;
  price: number;
  rarity: CosmeticRarity;
  previewData: Record<string, unknown>;
}

export interface EquippedCosmetics {
  frame: CosmeticItem | null;
  username: CosmeticItem | null;
  effect: CosmeticItem | null;
  card: CosmeticItem | null;
  field: CosmeticItem | null;
  plane: CosmeticItem | null;
  chicken: CosmeticItem | null;
  aviator_theme: CosmeticItem | null;
  chicken_map: CosmeticItem | null;
}

interface CosmeticsStore {
  equipped: EquippedCosmetics;
  setEquipped: (equipped: Partial<EquippedCosmetics> | EquippedCosmetics) => void;
  reset: () => void;
}

const emptyEquipped: EquippedCosmetics = {
  frame: null,
  username: null,
  effect: null,
  card: null,
  field: null,
  plane: null,
  chicken: null,
  aviator_theme: null,
  chicken_map: null,
};

export const useCosmeticsStore = create<CosmeticsStore>((set) => ({
  equipped: emptyEquipped,
  setEquipped: (equipped) =>
    set((state) => ({
      equipped: {
        ...state.equipped,
        ...equipped,
      },
    })),
  reset: () => set({ equipped: emptyEquipped }),
}));
