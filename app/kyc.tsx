import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useAuthStore } from "@/store/useAuthStore";
import api from "@/lib/api";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { useColors } from "@/hooks/useColors";

function validateNIN(nin: string): boolean {
  return /^\d{11}$/.test(nin.trim());
}

function validateBVN(bvn: string): boolean {
  return /^\d{11}$/.test(bvn.trim());
}

export default function KYCScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { profile, setProfile } = useAuthStore();
  const [nin, setNin] = useState("");
  const [bvn, setBvn] = useState("");
  const [ninError, setNinError] = useState("");
  const [bvnError, setBvnError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    let valid = true;
    if (!validateNIN(nin)) {
      setNinError("NIN must be exactly 11 digits");
      valid = false;
    } else setNinError("");
    if (!validateBVN(bvn)) {
      setBvnError("BVN must be exactly 11 digits");
      valid = false;
    } else setBvnError("");
    if (!valid) return;

    setLoading(true);
    try {
      await api.kyc.submit({ nin: nin.trim(), bvn: bvn.trim() });
      if (profile) {
        setProfile({ ...profile, kycStatus: "pending" });
      }
      Alert.alert(
        "KYC Submitted",
        "Your documents are being reviewed. You will be notified within 24-48 hours."
      );
    } catch (err: any) {
      const code = err.code;
      if (code === "BANNED_IDENTITY") {
        Alert.alert("Verification Failed", "This identity has been banned from TrustGate.");
      } else if (code === "NIN_IN_USE") {
        setNinError("This NIN is already linked to another account");
      } else if (code === "BVN_IN_USE") {
        setBvnError("This BVN is already linked to another account");
      } else {
        Alert.alert("Error", err.message || "Failed to submit KYC.");
      }
    } finally {
      setLoading(false);
    }
  };

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.header, { paddingTop: topPad + 20, backgroundColor: c.card, borderBottomColor: c.border }]}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Feather name="arrow-left" size={22} color={c.foreground} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: c.foreground }]}>KYC Verification</Text>
        </View>

        <View style={styles.content}>
          <View style={[styles.statusCard, { backgroundColor: c.card, borderColor: c.border }]}>
            <View style={styles.statusRow}>
              <Text style={[styles.statusLabel, { color: c.foreground }]}>Verification Status</Text>
              <Badge type={
                profile?.kycStatus === "verified" ? "verified" :
                profile?.kycStatus === "pending" ? "pending" :
                profile?.kycStatus === "rejected" ? "flagged" : "unverified"
              } />
            </View>
            <Text style={[styles.statusDesc, { color: c.mutedForeground }]}>
              {profile?.kycStatus === "verified" && "Your identity has been verified. You now have full access to all TrustGate features."}
              {profile?.kycStatus === "pending" && "Your documents are being reviewed. This usually takes 24-48 hours."}
              {profile?.kycStatus === "rejected" && "Your KYC was rejected. Please resubmit with accurate information."}
              {profile?.kycStatus === "none" && "Verify your identity to unlock all features and build trust with other dealers."}
            </Text>
          </View>

          {(profile?.kycStatus === "none" || profile?.kycStatus === "rejected") && (
            <>
              <View style={[styles.infoBox, { backgroundColor: "#dbeafe", borderColor: "#93c5fd" }]}>
                <Feather name="info" size={18} color="#1e40af" />
                <Text style={[styles.infoText, { color: "#1e3a8a" }]}>
                  Your NIN and BVN are encrypted and stored securely. They are used only to verify your identity and prevent duplicate accounts.
                </Text>
              </View>

              <View style={styles.form}>
                <Input
                  label="National Identification Number (NIN)"
                  placeholder="Enter your 11-digit NIN"
                  value={nin}
                  onChangeText={(v) => { setNin(v.replace(/\D/g, "")); setNinError(""); }}
                  keyboardType="numeric"
                  maxLength={11}
                  leftIcon="credit-card"
                  error={ninError}
                  hint="11-digit number on your NIN slip or national ID card"
                />
                <Input
                  label="Bank Verification Number (BVN)"
                  placeholder="Enter your 11-digit BVN"
                  value={bvn}
                  onChangeText={(v) => { setBvn(v.replace(/\D/g, "")); setBvnError(""); }}
                  keyboardType="numeric"
                  maxLength={11}
                  leftIcon="credit-card"
                  error={bvnError}
                  hint="Dial *565*0# to get your BVN"
                />

                <View style={[styles.legalBox, { backgroundColor: c.muted, borderColor: c.border }]}>
                  <Feather name="shield" size={16} color={c.mutedForeground} />
                  <Text style={[styles.legalText, { color: c.mutedForeground }]}>
                    By submitting, you confirm this is your genuine identity. Fraudulent submissions will result in a permanent ban under Nigerian law.
                  </Text>
                </View>

                <Button
                  title="Submit for Verification"
                  onPress={handleSubmit}
                  loading={loading}
                  fullWidth
                  size="lg"
                />
              </View>
            </>
          )}

          {profile?.kycStatus === "pending" && (
            <View style={[styles.pendingCard, { backgroundColor: "#fef3c7", borderColor: "#f59e0b" }]}>
              <Feather name="clock" size={40} color="#d97706" />
              <Text style={[styles.pendingTitle, { color: "#92400e" }]}>Under Review</Text>
              <Text style={[styles.pendingBody, { color: "#b45309" }]}>
                Our team is verifying your documents. You will be notified once the review is complete (typically 24-48 hours).
              </Text>
            </View>
          )}

          {profile?.kycStatus === "verified" && (
            <View style={[styles.verifiedCard, { backgroundColor: "#f0fdf4", borderColor: "#22c55e" }]}>
              <Feather name="check-circle" size={40} color="#16a34a" />
              <Text style={[styles.pendingTitle, { color: "#14532d" }]}>Identity Verified</Text>
              <Text style={[styles.pendingBody, { color: "#15803d" }]}>
                Your identity has been successfully verified. You have a verified badge and full access to all platform features.
              </Text>
            </View>
          )}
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
  content: { padding: 16, gap: 14 },
  statusCard: { borderRadius: 14, borderWidth: 1, padding: 16 },
  statusRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  statusLabel: { fontFamily: "Inter_600SemiBold", fontSize: 15 },
  statusDesc: { fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 20 },
  infoBox: { flexDirection: "row", gap: 12, padding: 14, borderRadius: 12, borderWidth: 1, alignItems: "flex-start" },
  infoText: { fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 19, flex: 1 },
  form: { gap: 0 },
  legalBox: { flexDirection: "row", gap: 10, padding: 14, borderRadius: 12, borderWidth: 1, alignItems: "flex-start", marginBottom: 16 },
  legalText: { fontFamily: "Inter_400Regular", fontSize: 12, lineHeight: 18, flex: 1 },
  pendingCard: { borderRadius: 14, borderWidth: 1, padding: 24, alignItems: "center", gap: 10 },
  verifiedCard: { borderRadius: 14, borderWidth: 1, padding: 24, alignItems: "center", gap: 10 },
  pendingTitle: { fontFamily: "Inter_700Bold", fontSize: 20 },
  pendingBody: { fontFamily: "Inter_400Regular", fontSize: 14, textAlign: "center", lineHeight: 20 },
});