// ─── app/ratings.tsx ──────────────────────────────────────────────────────────
import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, Platform } from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";

export default function RatingsScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);
  return (
    <View style={[s.container, { backgroundColor: c.background }]}>
      <View style={[s.header, { paddingTop: topPad + 20, backgroundColor: c.card, borderBottomColor: c.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={s.back}><Feather name="arrow-left" size={22} color={c.foreground} /></TouchableOpacity>
        <Text style={[s.title, { color: c.foreground }]}>Ratings & Reviews</Text>
      </View>
      <View style={s.center}>
        <Feather name="star" size={40} color={c.mutedForeground} />
        <Text style={[s.msg, { color: c.mutedForeground }]}>No ratings yet</Text>
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  container: { flex: 1 }, header: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1 },
  back: { padding: 4 }, title: { fontFamily: "Inter_700Bold", fontSize: 20 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 }, msg: { fontFamily: "Inter_400Regular", fontSize: 15 },
});