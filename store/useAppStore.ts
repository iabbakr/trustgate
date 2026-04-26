import { create } from "zustand";

type AppState = {
  hasCompletedOnboarding: boolean;
  isLocked: boolean;
  setOnboardingComplete: (v: boolean) => void;
  setLocked: (v: boolean) => void;
};

export const useAppStore = create<AppState>((set) => ({
  hasCompletedOnboarding: false,
  isLocked: false,
  setOnboardingComplete: (hasCompletedOnboarding) =>
    set({ hasCompletedOnboarding }),
  setLocked: (isLocked) => set({ isLocked }),
}));
