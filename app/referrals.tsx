import React from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Share, Alert, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useAuthStore } from "@/store/useAuthStore";
import { useColors } from "@/hooks/useColors";

export default function ReferralsScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { profile } = useAuthStore();
  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Join TrustGate - Nigeria's trusted electronics dealer network! Use my referral code ${profile?.referralCode} when signing up. Download the app and start trading safely.`,
        title: "Join TrustGate",
      });
    } catch {}
  };

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 20, backgroundColor: c.card, borderBottomColor: c.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={c.foreground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: c.foreground }]}>Referrals & Rewards</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 40 }} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={["#1e40af", "#2563eb"]} style={styles.hero}>
          <Feather name="gift" size={40} color="#fff" />
          <Text style={styles.heroTitle}>Invite Dealers, Grow Together</Text>
          <Text style={styles.heroBody}>
            Share your referral code with fellow dealers. When they join and get verified, you both benefit from a stronger, trusted network.
          </Text>
        </LinearGradient>

        <View style={styles.content}>
          <View style={[styles.codeCard, { backgroundColor: c.card, borderColor: c.border }]}>
            <Text style={[styles.codeLabel, { color: c.mutedForeground }]}>Your Referral Code</Text>
            <Text style={[styles.codeValue, { color: c.foreground }]}>{profile?.referralCode ?? "—"}</Text>
            <TouchableOpacity onPress={handleShare} style={[styles.shareBtn, { backgroundColor: c.primary }]} activeOpacity={0.85}>
              <Feather name="share-2" size={18} color="#fff" />
              <Text style={styles.shareBtnText}>Share Code</Text>
            </TouchableOpacity>
          </View>

          <Text style={[styles.sectionTitle, { color: c.foreground }]}>How It Works</Text>
          {[
            { step: "1", title: "Share Your Code", desc: "Send your referral code to other electronics dealers", icon: "share-2" },
            { step: "2", title: "They Sign Up", desc: "They register using your code during account creation", icon: "user-plus" },
            { step: "3", title: "Get Verified", desc: "Once they complete KYC and are approved by admin", icon: "shield" },
            { step: "4", title: "Network Grows", desc: "Your trusted network expands, boosting your credibility", icon: "trending-up" },
          ].map((item) => (
            <View key={item.step} style={[styles.stepCard, { backgroundColor: c.card, borderColor: c.border }]}>
              <View style={[styles.stepNum, { backgroundColor: c.primary }]}>
                <Text style={styles.stepNumText}>{item.step}</Text>
              </View>
              <View style={styles.stepContent}>
                <Text style={[styles.stepTitle, { color: c.foreground }]}>{item.title}</Text>
                <Text style={[styles.stepDesc, { color: c.mutedForeground }]}>{item.desc}</Text>
              </View>
              <Feather name={item.icon as any} size={20} color={c.primary} />
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1 },
  backBtn: { padding: 4 },
  headerTitle: { fontFamily: "Inter_700Bold", fontSize: 20 },
  hero: { padding: 32, alignItems: "center", gap: 12 },
  heroTitle: { fontFamily: "Inter_700Bold", fontSize: 22, color: "#fff", textAlign: "center" },
  heroBody: { fontFamily: "Inter_400Regular", fontSize: 14, color: "rgba(255,255,255,0.85)", textAlign: "center", lineHeight: 21 },
  content: { padding: 20, gap: 14 },
  codeCard: { borderRadius: 16, borderWidth: 1, padding: 24, alignItems: "center", gap: 10 },
  codeLabel: { fontFamily: "Inter_400Regular", fontSize: 14 },
  codeValue: { fontFamily: "Inter_700Bold", fontSize: 34, letterSpacing: 4 },
  shareBtn: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12, marginTop: 4 },
  shareBtnText: { fontFamily: "Inter_700Bold", fontSize: 15, color: "#fff" },
  sectionTitle: { fontFamily: "Inter_700Bold", fontSize: 18 },
  stepCard: { flexDirection: "row", alignItems: "center", gap: 14, padding: 16, borderRadius: 14, borderWidth: 1 },
  stepNum: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  stepNumText: { fontFamily: "Inter_700Bold", fontSize: 16, color: "#fff" },
  stepContent: { flex: 1 },
  stepTitle: { fontFamily: "Inter_600SemiBold", fontSize: 14, marginBottom: 2 },
  stepDesc: { fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 18 },
});
