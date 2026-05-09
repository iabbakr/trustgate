import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { onAuthStateChanged } from "firebase/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { auth } from "@/lib/firebase";
import { getUserProfile } from "@/services/authService";
import { useAuthStore } from "@/store/useAuthStore";

SplashScreen.preventAutoHideAsync().catch(() => {});

const queryClient = new QueryClient();

// ── All non-tab root routes that are valid authenticated destinations ──────────
const OTHER_ROUTES = [
  "seller",
  "group",
  "conversation",
  "transactions",
  "assign-phone",   // ← was missing — caused the exit-on-navigate bug
  "referrals",
  "search-dealers",
  "admin",
  "kyc",
  "report-device",
  "followers",
  "ratings",
  "trust-score",
  "help",
  "notifications",
];

function AuthGate() {
  const { user, isLoading, pinSetup } = useAuthStore();
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    if (isLoading) return;
    const checkAndRoute = async () => {
      try {
        const onboarded = await AsyncStorage.getItem("@trustgate_onboarding");
        const seg0 = segments[0] as string;
        const inTabs = seg0 === "(tabs)";
        const inAuth = seg0 === "auth";
        const inOnboarding = seg0 === "onboarding";
        const inOther = OTHER_ROUTES.includes(seg0);

        if (onboarded !== "done") {
          if (!inOnboarding) router.replace("/onboarding");
          return;
        }
        if (!user) {
          if (!inAuth) router.replace("/auth/login");
          return;
        }
        if (!pinSetup) {
          router.replace("/auth/pin-setup");
          return;
        }
        if (!inTabs && !inOther) router.replace("/(tabs)");
      } catch {}
    };
    checkAndRoute();
  }, [user, isLoading, pinSetup, segments[0]]);

  return null;
}

function AuthInitializer({ children }: { children: React.ReactNode }) {
  const { setUser, setProfile, setLoading } = useAuthStore();

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      try {
        if (user) {
          const profile = await getUserProfile(user.uid);
          if (Platform.OS !== "web") {
            const storedPin = await SecureStore.getItemAsync("trustgate_pin");
            useAuthStore.getState().setPinSetup(!!storedPin);
          }
          setUser(user);
          setProfile(profile);
        } else {
          setUser(null);
          setProfile(null);
        }
      } catch {
        setUser(null);
        setProfile(null);
      } finally {
        setLoading(false);
      }
    });
    return unsub;
  }, []);

  return <>{children}</>;
}

export default function RootLayout() {
  useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });

  useEffect(() => { SplashScreen.hideAsync().catch(() => {}); }, []);

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <GestureHandlerRootView style={{ flex: 1 }}>
            <KeyboardProvider>
              <AuthInitializer>
                <AuthGate />
                <Stack screenOptions={{ headerShown: false }}>
                  <Stack.Screen name="onboarding" />
                  <Stack.Screen name="auth/login" />
                  <Stack.Screen name="auth/register" />
                  <Stack.Screen name="auth/verify-pending" />
                  <Stack.Screen name="auth/otp-verify" />
                  <Stack.Screen name="auth/pin-setup" />
                  <Stack.Screen name="(tabs)" />
                  <Stack.Screen name="kyc" options={{ presentation: "modal" }} />
                  <Stack.Screen name="seller/[id]" />
                  <Stack.Screen name="group/[id]" />
                  <Stack.Screen name="conversation/[id]" />
                  <Stack.Screen name="transactions" />
                  {/* ✅ assign-phone registered at root — fix for exit-on-navigate */}
                  <Stack.Screen name="assign-phone" />
                  <Stack.Screen name="report-device" />
                  <Stack.Screen name="followers" />
                  <Stack.Screen name="ratings" />
                  <Stack.Screen name="trust-score" />
                  <Stack.Screen name="help" />
                  <Stack.Screen name="notifications" />
                  <Stack.Screen name="admin/users" />
                  <Stack.Screen name="admin/groups" />
                  <Stack.Screen name="admin/flagged" />
                  <Stack.Screen name="admin/devices" />
                  <Stack.Screen name="referrals" />
                  <Stack.Screen name="search-dealers" />
                </Stack>
              </AuthInitializer>
            </KeyboardProvider>
          </GestureHandlerRootView>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}