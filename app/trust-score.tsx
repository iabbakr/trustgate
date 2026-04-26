import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform } from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuthStore } from "@/store/useAuthStore";
import { useColors } from "@/hooks/useColors";

export default function TrustScoreScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { profile } = useAuthStore();
  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);
  const score = profile?.trustScore ?? 0;
  const color = score >= 70 ? "#16a34a" : score >= 40 ? "#d97706" : "#dc2626";

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 20, backgroundColor: c.card, borderBottomColor: c.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.back}><Feather name="arrow-left" size={22} color={c.foreground} /></TouchableOpacity>
        <Text style={[styles.title, { color: c.foreground }]}>Trust Score</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 24, gap: 16 }}>
        <View style={[styles.scoreCard, { backgroundColor: c.card, borderColor: c.border }]}>
          <Text style={[styles.scoreNum, { color }]}>{score}</Text>
          <Text style={[styles.scoreLabel, { color: c.mutedForeground }]}>out of 100</Text>
        </View>
        {[
          { label: "Complete KYC verification", done: profile?.kycStatus === "verified", points: "+20" },
          { label: "Get 5-star ratings from trades", done: (profile?.ratingCount ?? 0) > 0, points: "+2 each" },
          { label: "No bad ratings", done: (profile?.badRatingCount ?? 0) === 0, points: "Keep clean" },
          { label: "Build your follower network", done: (profile?.followerCount ?? 0) > 10, points: "+1 each 10" },
        ].map((item, i) => (
          <View key={i} style={[styles.factorRow, { backgroundColor: c.card, borderColor: c.border }]}>
            <Feather name={item.done ? "check-circle" : "circle"} size={18} color={item.done ? "#16a34a" : c.mutedForeground} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.factorLabel, { color: c.foreground }]}>{item.label}</Text>
            </View>
            <Text style={[styles.factorPoints, { color: c.primary }]}>{item.points}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1 },
  back: { padding: 4 },
  title: { fontFamily: "Inter_700Bold", fontSize: 20 },
  scoreCard: { borderRadius: 16, borderWidth: 1, padding: 32, alignItems: "center", gap: 6 },
  scoreNum: { fontFamily: "Inter_700Bold", fontSize: 64 },
  scoreLabel: { fontFamily: "Inter_400Regular", fontSize: 14 },
  factorRow: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 12, borderWidth: 1 },
  factorLabel: { fontFamily: "Inter_400Regular", fontSize: 14 },
  factorPoints: { fontFamily: "Inter_600SemiBold", fontSize: 13 },
});