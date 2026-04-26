import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, Platform } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { signOutUser } from "@/services/authService";
import { useAuthStore } from "@/store/useAuthStore";
import { useColors } from "@/hooks/useColors";

export default function VerifyPendingScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { logout } = useAuthStore();

  const handleLogout = async () => {
    await signOutUser();
    logout();
    router.replace("/auth/login");
  };

  return (
    <View style={[styles.container, { backgroundColor: c.background, paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) }]}>
      <LinearGradient colors={["#dbeafe", c.background]} style={StyleSheet.absoluteFillObject} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 0.5 }} />
      <View style={styles.content}>
        <View style={[styles.iconCircle, { backgroundColor: "#dbeafe" }]}>
          <Feather name="clock" size={48} color="#1e40af" />
        </View>
        <Text style={[styles.title, { color: c.foreground }]}>Verification Pending</Text>
        <Text style={[styles.body, { color: c.mutedForeground }]}>
          Your account has been created successfully. Please complete the following steps:
        </Text>

        <View style={styles.steps}>
          {[
            { icon: "mail", title: "Verify Email", desc: "Check your inbox and click the verification link" },
            { icon: "shield", title: "Admin Review", desc: "Our team will review and activate your account within 24 hours" },
            { icon: "check-circle", title: "Start Trading", desc: "Once approved, you can access all features" },
          ].map((item, i) => (
            <View key={i} style={[styles.stepCard, { backgroundColor: c.card, borderColor: c.border }]}>
              <View style={[styles.stepNum, { backgroundColor: c.accent }]}>
                <Feather name={item.icon as any} size={18} color={c.primary} />
              </View>
              <View style={styles.stepText}>
                <Text style={[styles.stepTitle, { color: c.foreground }]}>{item.title}</Text>
                <Text style={[styles.stepDesc, { color: c.mutedForeground }]}>{item.desc}</Text>
              </View>
            </View>
          ))}
        </View>

        <TouchableOpacity onPress={handleLogout} style={[styles.logoutBtn, { borderColor: c.border }]}>
          <Feather name="log-out" size={18} color={c.mutedForeground} />
          <Text style={[styles.logoutText, { color: c.mutedForeground }]}>Sign Out</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, paddingHorizontal: 24, paddingTop: 40, alignItems: "center" },
  iconCircle: { width: 96, height: 96, borderRadius: 48, alignItems: "center", justifyContent: "center", marginBottom: 24 },
  title: { fontFamily: "Inter_700Bold", fontSize: 26, marginBottom: 12, textAlign: "center" },
  body: { fontFamily: "Inter_400Regular", fontSize: 15, textAlign: "center", lineHeight: 22, marginBottom: 32 },
  steps: { width: "100%", gap: 12, marginBottom: 32 },
  stepCard: { flexDirection: "row", alignItems: "flex-start", gap: 14, padding: 16, borderRadius: 12, borderWidth: 1 },
  stepNum: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  stepText: { flex: 1 },
  stepTitle: { fontFamily: "Inter_600SemiBold", fontSize: 15, marginBottom: 2 },
  stepDesc: { fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 18 },
  logoutBtn: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 12, paddingHorizontal: 20, borderRadius: 10, borderWidth: 1 },
  logoutText: { fontFamily: "Inter_500Medium", fontSize: 14 },
});
