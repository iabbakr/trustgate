import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Platform,
  KeyboardAvoidingView,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as LocalAuthentication from "expo-local-authentication";
import * as SecureStore from "expo-secure-store";
import { useAuthStore } from "@/store/useAuthStore";
import { loginWithEmail, getUserProfile } from "@/services/authService";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useColors } from "@/hooks/useColors";
import colors from "@/constants/colors";

function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
function validatePassword(pass: string): boolean {
  return pass.length >= 6;
}

export default function LoginScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { setUser, setProfile, setPinSetup, biometricEnabled } = useAuthStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  const validate = () => {
    const e: { email?: string; password?: string } = {};
    if (!email.trim()) e.email = "Email is required";
    else if (!validateEmail(email)) e.email = "Enter a valid email";
    if (!password) e.password = "Password is required";
    else if (!validatePassword(password)) e.password = "Password must be at least 6 characters";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleLogin = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const user = await loginWithEmail(email.trim().toLowerCase(), password);
      const profile = await getUserProfile(user.uid);

      if (!profile) throw new Error("Profile not found. Please contact support.");

      if (profile.status === "banned") {
        Alert.alert(
          "Account Banned",
          "Your account has been permanently banned. Contact support for more information."
        );
        setLoading(false);
        return;
      }

      if (profile.status === "suspended") {
        Alert.alert(
          "Account Suspended",
          "Your account has been temporarily suspended. Contact support."
        );
        setLoading(false);
        return;
      }

      setUser(user);
      setProfile(profile);

      // Save email for biometric re-login
      if (Platform.OS !== "web") {
        await SecureStore.setItemAsync("@trustgate_email", email.trim().toLowerCase());
        // Check if PIN exists
        const storedPin = await SecureStore.getItemAsync("trustgate_pin");
        setPinSetup(!!storedPin);

        if (!storedPin) {
          router.replace("/auth/pin-setup");
          return;
        }
      }

      // Pending approval — still let them in but show pending screen
      if (profile.status === "pending") {
        router.replace("/auth/verify-pending");
        return;
      }

      router.replace("/(tabs)");
    } catch (err: any) {
      const msg = err?.code === "auth/invalid-credential" || err?.code === "auth/wrong-password"
        ? "Invalid email or password."
        : err?.code === "auth/user-not-found"
        ? "No account found with this email."
        : err?.code === "auth/too-many-requests"
        ? "Too many failed attempts. Try again later."
        : err.message || "Login failed. Please try again.";
      Alert.alert("Login Failed", msg);
    } finally {
      setLoading(false);
    }
  };

  const handleBiometric = async () => {
    if (Platform.OS === "web") {
      Alert.alert("Not Available", "Biometric login is not available on web.");
      return;
    }
    try {
      const hasHw = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      if (!hasHw || !isEnrolled) {
        Alert.alert("Not Available", "Biometric authentication is not set up on this device.");
        return;
      }
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: "Authenticate to sign in",
        cancelLabel: "Cancel",
        fallbackLabel: "Use PIN",
      });
      if (result.success) {
        const savedEmail = await SecureStore.getItemAsync("@trustgate_email");
        if (savedEmail) {
          setEmail(savedEmail);
          Alert.alert("Biometric Verified", "Please enter your password to complete sign in.");
        } else {
          Alert.alert("Setup Required", "Please sign in with email first to enable biometrics.");
        }
      }
    } catch {
      Alert.alert("Error", "Biometric authentication failed.");
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
    >
      <View style={[styles.container, { backgroundColor: c.background }]}>
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            {
              paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 20,
              paddingBottom: insets.bottom + 60,
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <View style={styles.logoRow}>
            <LinearGradient
              colors={["#1e40af", "#2563eb"]}
              style={styles.logoBox}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Feather name="shield" size={28} color="#fff" />
            </LinearGradient>
            <Text style={[styles.logoText, { color: c.foreground }]}>TrustGate</Text>
          </View>

          <Text style={[styles.heading, { color: c.foreground }]}>Welcome back</Text>
          <Text style={[styles.sub, { color: c.mutedForeground }]}>
            Sign in to your dealer account
          </Text>

          <View style={styles.form}>
            <Input
              label="Email Address"
              placeholder="you@example.com"
              value={email}
              onChangeText={(v) => { setEmail(v); setErrors((e) => ({ ...e, email: "" })); }}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              leftIcon="mail"
              error={errors.email}
            />
            <Input
              label="Password"
              placeholder="Enter password"
              value={password}
              onChangeText={(v) => { setPassword(v); setErrors((e) => ({ ...e, password: "" })); }}
              isPassword
              autoComplete="password"
              leftIcon="lock"
              error={errors.password}
            />

            <TouchableOpacity style={styles.forgot} onPress={() => Alert.alert("Reset Password", "Please contact support to reset your password.")}>
              <Text style={[styles.forgotText, { color: c.primary }]}>Forgot password?</Text>
            </TouchableOpacity>

            <Button
              title="Sign In"
              onPress={handleLogin}
              loading={loading}
              fullWidth
              size="lg"
            />

            {Platform.OS !== "web" && (
              <TouchableOpacity
                onPress={handleBiometric}
                style={[styles.biometricBtn, { borderColor: c.border, backgroundColor: c.card }]}
                activeOpacity={0.8}
              >
                <Feather name="cpu" size={20} color={c.primary} />
                <Text style={[styles.biometricText, { color: c.foreground }]}>
                  Sign in with Biometrics
                </Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.footer}>
            <Text style={[styles.footerText, { color: c.mutedForeground }]}>
              Don't have an account?{" "}
            </Text>
            <TouchableOpacity onPress={() => router.push("/auth/register")}>
              <Text style={[styles.footerLink, { color: c.primary }]}>Register</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 24 },
  logoRow: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 32 },
  logoBox: { width: 48, height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  logoText: { fontFamily: "Inter_700Bold", fontSize: 26 },
  heading: { fontFamily: "Inter_700Bold", fontSize: 28, marginBottom: 8 },
  sub: { fontFamily: "Inter_400Regular", fontSize: 15, marginBottom: 32 },
  form: { gap: 0 },
  forgot: { alignSelf: "flex-end", marginTop: -8, marginBottom: 20 },
  forgotText: { fontFamily: "Inter_500Medium", fontSize: 14 },
  biometricBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    height: 50,
    borderRadius: colors.radius,
    borderWidth: 1.5,
    marginTop: 12,
  },
  biometricText: { fontFamily: "Inter_600SemiBold", fontSize: 15 },
  footer: { flexDirection: "row", justifyContent: "center", marginTop: 32 },
  footerText: { fontFamily: "Inter_400Regular", fontSize: 15 },
  footerLink: { fontFamily: "Inter_600SemiBold", fontSize: 15 },
});