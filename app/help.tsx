import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform, Linking } from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";

const FAQS = [
  { q: "How does KYC verification work?", a: "Submit your NIN and BVN. Our team reviews them within 24-48 hours." },
  { q: "How is my trust score calculated?", a: "Your trust score is based on ratings received, KYC status, and trade history." },
  { q: "What happens if I get flagged?", a: "Your account is suspended pending admin review. Contact support." },
  { q: "How do I report a stolen device?", a: "Go to Profile → Report Stolen Device and enter the IMEI or serial number." },
];

export default function HelpScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 20, backgroundColor: c.card, borderBottomColor: c.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.back}><Feather name="arrow-left" size={22} color={c.foreground} /></TouchableOpacity>
        <Text style={[styles.title, { color: c.foreground }]}>Help & Support</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: insets.bottom + 40 }}>
        <Text style={[styles.sectionTitle, { color: c.foreground }]}>Frequently Asked Questions</Text>
        {FAQS.map((faq, i) => (
          <View key={i} style={[styles.faqCard, { backgroundColor: c.card, borderColor: c.border }]}>
            <Text style={[styles.faqQ, { color: c.foreground }]}>{faq.q}</Text>
            <Text style={[styles.faqA, { color: c.mutedForeground }]}>{faq.a}</Text>
          </View>
        ))}
        <TouchableOpacity
          onPress={() => Linking.openURL("mailto:support@trustgate.ng")}
          style={[styles.contactBtn, { backgroundColor: c.primary }]}
          activeOpacity={0.85}
        >
          <Feather name="mail" size={18} color="#fff" />
          <Text style={styles.contactBtnText}>Email Support</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1 },
  back: { padding: 4 },
  title: { fontFamily: "Inter_700Bold", fontSize: 20 },
  sectionTitle: { fontFamily: "Inter_700Bold", fontSize: 17, marginBottom: 4 },
  faqCard: { borderRadius: 12, borderWidth: 1, padding: 14, gap: 6 },
  faqQ: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
  faqA: { fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 19 },
  contactBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, height: 50, borderRadius: 12, marginTop: 8 },
  contactBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 15, color: "#fff" },
});