import { create } from 'zustand';

interface GameStore {
  currentGame: 'blackjack' | 'penalty' | null;
  isPlaying: boolean;
  setCurrentGame: (game: 'blackjack' | 'penalty' | null) => void;
  setIsPlaying: (playing: boolean) => void;
}

export const useGameStore = create<GameStore>((set) => ({
  currentGame: null,
  isPlaying: false,
  setCurrentGame: (game) => set({ currentGame: game }),
  setIsPlaying: (playing) => set({ isPlaying: playing }),
}));
