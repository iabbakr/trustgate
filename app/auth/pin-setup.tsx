import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Platform,
} from "react-native";
import * as SecureStore from "expo-secure-store";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useAuthStore } from "@/store/useAuthStore";
import { useColors } from "@/hooks/useColors";
import colors from "@/constants/colors";

const PIN_LENGTH = 6;

export default function PinSetupScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { setPinSetup } = useAuthStore();

  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [phase, setPhase] = useState<"enter" | "confirm">("enter");
  const [error, setError] = useState("");

  const handleKey = (key: string) => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (phase === "enter") {
      if (pin.length < PIN_LENGTH) {
        const next = pin + key;
        setPin(next);
        if (next.length === PIN_LENGTH) setPhase("confirm");
      }
    } else {
      if (confirmPin.length < PIN_LENGTH) {
        const next = confirmPin + key;
        setConfirmPin(next);
        if (next.length === PIN_LENGTH) {
          if (next === pin) {
            confirmSave(pin);
          } else {
            setError("PINs do not match. Please try again.");
            setPin("");
            setConfirmPin("");
            setPhase("enter");
            if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          }
        }
      }
    }
  };

  const handleDelete = () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (phase === "enter") setPin((p) => p.slice(0, -1));
    else setConfirmPin((p) => p.slice(0, -1));
  };

  const confirmSave = async (p: string) => {
    if (Platform.OS !== "web") {
      await SecureStore.setItemAsync("trustgate_pin", p);
    }
    setPinSetup(true);
    if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert("PIN Set", "Your security PIN has been set successfully.", [
      { text: "Continue", onPress: () => router.replace("/(tabs)") },
    ]);
  };

  const handleSkip = () => {
    router.replace("/(tabs)");
  };

  const currentPin = phase === "enter" ? pin : confirmPin;

  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0"];

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: c.background,
          paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 20,
          paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 20,
        },
      ]}
    >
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
        {error ? (
          <Text style={[styles.error, { color: c.destructive }]}>{error}</Text>
        ) : null}
      </View>

      <View style={styles.dots}>
        {Array.from({ length: PIN_LENGTH }).map((_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              {
                backgroundColor: i < currentPin.length ? c.primary : c.border,
                width: i < currentPin.length ? 16 : 14,
                height: i < currentPin.length ? 16 : 14,
              },
            ]}
          />
        ))}
      </View>

      <View style={styles.keypad}>
        {keys.map((key, idx) => (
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
        ))}
        <TouchableOpacity
          onPress={handleDelete}
          style={[styles.key, { backgroundColor: c.card, borderColor: c.border }]}
          activeOpacity={0.7}
        >
          <Feather name="delete" size={22} color={c.foreground} />
        </TouchableOpacity>
      </View>

      <TouchableOpacity onPress={handleSkip} style={styles.skipBtn}>
        <Text style={[styles.skipText, { color: c.mutedForeground }]}>
          Skip for now
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 24, alignItems: "center" },
  header: { alignItems: "center", marginBottom: 40 },
  iconBox: { width: 72, height: 72, borderRadius: 20, alignItems: "center", justifyContent: "center", marginBottom: 16 },
  title: { fontFamily: "Inter_700Bold", fontSize: 24, marginBottom: 8 },
  sub: { fontFamily: "Inter_400Regular", fontSize: 15, textAlign: "center", lineHeight: 22 },
  error: { fontFamily: "Inter_500Medium", fontSize: 14, marginTop: 8 },
  dots: { flexDirection: "row", gap: 14, marginBottom: 40, alignItems: "center" },
  dot: { borderRadius: 8 },
  keypad: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 16, width: "100%", maxWidth: 300 },
  key: { width: 74, height: 74, borderRadius: 37, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  keyEmpty: { width: 74, height: 74 },
  keyText: { fontFamily: "Inter_600SemiBold", fontSize: 24 },
  skipBtn: { marginTop: 24, paddingVertical: 10 },
  skipText: { fontFamily: "Inter_500Medium", fontSize: 14 },
});
