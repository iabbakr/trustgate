import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Platform,
  KeyboardAvoidingView,
} from "react-native";
import * as SecureStore from "expo-secure-store";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useAuthStore } from "@/store/useAuthStore";
import { useColors } from "@/hooks/useColors";

const PIN_LENGTH = 6;

export default function PinSetupScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { setPinSetup, profile } = useAuthStore();

  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [phase, setPhase] = useState<"enter" | "confirm">("enter");
  const [error, setError] = useState("");

  const vibrate = (type: "light" | "success" | "error") => {
    if (Platform.OS === "web") return;
    if (type === "light") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (type === "success") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    if (type === "error") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  };

  const handleKey = (key: string) => {
    vibrate("light");
    setError("");

    if (phase === "enter") {
      if (pin.length < PIN_LENGTH) {
        const next = pin + key;
        setPin(next);
        if (next.length === PIN_LENGTH) {
          setTimeout(() => setPhase("confirm"), 150);
        }
      }
    } else {
      if (confirmPin.length < PIN_LENGTH) {
        const next = confirmPin + key;
        setConfirmPin(next);
        if (next.length === PIN_LENGTH) {
          if (next === pin) {
            confirmSave(pin);
          } else {
            vibrate("error");
            setError("PINs do not match. Please try again.");
            setPin("");
            setConfirmPin("");
            setPhase("enter");
          }
        }
      }
    }
  };

  const handleDelete = () => {
    vibrate("light");
    if (phase === "enter") setPin((p) => p.slice(0, -1));
    else setConfirmPin((p) => p.slice(0, -1));
  };

  const confirmSave = async (p: string) => {
    try {
      if (Platform.OS !== "web") {
        await SecureStore.setItemAsync("trustgate_pin", p);
      }
      setPinSetup(true);
      vibrate("success");

      // Route based on profile status
      const status = profile?.status;
      if (status === "pending" || !status) {
        router.replace("/auth/verify-pending");
      } else {
        Alert.alert("PIN Set", "Your 6-digit security PIN has been set.", [
          { text: "Continue", onPress: () => router.replace("/(tabs)") },
        ]);
      }
    } catch {
      Alert.alert("Error", "Failed to save PIN. Please try again.");
      setPin("");
      setConfirmPin("");
      setPhase("enter");
    }
  };

  const handleSkip = () => {
    setPinSetup(true);
    if (profile?.status === "pending" || !profile?.status) {
      router.replace("/auth/verify-pending");
    } else {
      router.replace("/(tabs)");
    }
  };

  const currentPin = phase === "enter" ? pin : confirmPin;
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0"];

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0) + 20;
  const bottomPad = insets.bottom + (Platform.OS === "web" ? 34 : 0) + 20;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View
        style={[
          styles.container,
          {
            backgroundColor: c.background,
            paddingTop: topPad,
            paddingBottom: bottomPad,
          },
        ]}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={[styles.iconBox, { backgroundColor: c.accent }]}>
            <Feather name="lock" size={28} color={c.primary} />
          </View>
          <Text style={[styles.title, { color: c.foreground }]}>
            {phase === "enter" ? "Set Security PIN" : "Confirm PIN"}
          </Text>
          <Text style={[styles.sub, { color: c.mutedForeground }]}>
            {phase === "enter"
              ? "Create a 6-digit PIN to secure your account"
              : "Re-enter your PIN to confirm"}
          </Text>
          {error ? <Text style={[styles.error, { color: c.destructive }]}>{error}</Text> : null}
        </View>

        {/* Dots */}
        <View style={styles.dots}>
          {Array.from({ length: PIN_LENGTH }).map((_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                {
                  backgroundColor: i < currentPin.length ? c.primary : c.border,
                  width: i < currentPin.length ? 16 : 13,
                  height: i < currentPin.length ? 16 : 13,
                },
              ]}
            />
          ))}
        </View>

        {/* Keypad */}
        <View style={styles.keypad}>
          {keys.map((key, idx) =>
            key === "" ? (
              <View key={idx} style={styles.keyEmpty} />
            ) : (
              <TouchableOpacity
                key={idx}
                onPress={() => handleKey(key)}
                style={[styles.key, { backgroundColor: c.card, borderColor: c.border }]}
                activeOpacity={0.7}
              >
                <Text style={[styles.keyText, { color: c.foreground }]}>{key}</Text>
              </TouchableOpacity>
            )
          )}
          <TouchableOpacity
            onPress={handleDelete}
            style={[styles.key, { backgroundColor: c.card, borderColor: c.border }]}
            activeOpacity={0.7}
          >
            <Feather name="delete" size={22} color={c.foreground} />
          </TouchableOpacity>
        </View>

        {/* Skip */}
        <TouchableOpacity onPress={handleSkip} style={styles.skipBtn}>
          <Text style={[styles.skipText, { color: c.mutedForeground }]}>Skip for now</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 24, alignItems: "center" },
  header: { alignItems: "center", marginBottom: 36 },
  iconBox: {
    width: 72,
    height: 72,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  title: { fontFamily: "Inter_700Bold", fontSize: 24, marginBottom: 8 },
  sub: { fontFamily: "Inter_400Regular", fontSize: 15, textAlign: "center", lineHeight: 22 },
  error: { fontFamily: "Inter_500Medium", fontSize: 14, marginTop: 10 },
  dots: { flexDirection: "row", gap: 14, marginBottom: 36, alignItems: "center" },
  dot: { borderRadius: 8 },
  keypad: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 14,
    width: "100%",
    maxWidth: 300,
  },
  key: {
    width: 74,
    height: 74,
    borderRadius: 37,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  keyEmpty: { width: 74, height: 74 },
  keyText: { fontFamily: "Inter_600SemiBold", fontSize: 24 },
  skipBtn: { marginTop: 28, paddingVertical: 10 },
  skipText: { fontFamily: "Inter_500Medium", fontSize: 14 },
});