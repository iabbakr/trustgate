import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { User } from "firebase/auth";

export type UserProfile = {
  uid: string;
  email: string | null;
  displayName: string | null;
  phoneNumber: string | null;
  photoURL: string | null;
  role: "user" | "admin";
  status: "pending" | "active" | "suspended" | "banned";
  emailVerified: boolean;
  phoneVerified: boolean;
  kycStatus: "none" | "pending" | "verified" | "rejected";
  trustScore: number;
  rating: number;
  ratingCount: number;
  badRatingCount: number;
  isFlagged: boolean;
  shopName: string | null;
  shopNumber: string | null;
  state: string | null;
  city: string | null;
  area: string | null;
  nin: string | null;
  bvn: string | null;
  referralCode: string;
  referredBy: string | null;
  followerCount: number;
  followingCount: number;
  createdAt: number;
};

type AuthState = {
  user: User | null;
  profile: UserProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  pinSetup: boolean;
  biometricEnabled: boolean;
  setUser: (user: User | null) => void;
  setProfile: (profile: UserProfile | null) => void;
  setLoading: (loading: boolean) => void;
  setPinSetup: (v: boolean) => void;
  setBiometricEnabled: (v: boolean) => void;
  logout: () => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  profile: null,
  isLoading: true,
  isAuthenticated: false,
  pinSetup: false,
  biometricEnabled: false,
  setUser: (user) => set({ user, isAuthenticated: !!user }),
  setProfile: (profile) => set({ profile }),
  setLoading: (isLoading) => set({ isLoading }),
  setPinSetup: (pinSetup) => set({ pinSetup }),
  setBiometricEnabled: (biometricEnabled) => set({ biometricEnabled }),
  logout: () => set({ user: null, profile: null, isAuthenticated: false }),
}));
