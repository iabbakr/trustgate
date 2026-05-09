import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  Alert,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { auth } from "@/lib/firebase";
import { sendEmailVerification } from "firebase/auth";
import { signOutUser } from "@/services/authService";
import { useAuthStore } from "@/store/useAuthStore";
import { useColors } from "@/hooks/useColors";

export default function VerifyPendingScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { logout, profile } = useAuthStore();
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  const handleResendEmail = async () => {
    if (emailSent) return;
    setSendingEmail(true);
    try {
      const user = auth.currentUser;
      if (user && !user.emailVerified) {
        await sendEmailVerification(user);
        setEmailSent(true);
        Alert.alert("Email Sent", "Verification email has been resent to your inbox.");
      } else if (user?.emailVerified) {
        Alert.alert("Already Verified", "Your email is already verified. Awaiting admin approval.");
      }
    } catch (err: any) {
      if (err.code === "auth/too-many-requests") {
        Alert.alert("Too Many Requests", "Please wait a few minutes before requesting another email.");
      } else {
        Alert.alert("Error", "Could not resend verification email. Try again later.");
      }
    } finally {
      setSendingEmail(false);
    }
  };

  const handleLogout = async () => {
    await signOutUser();
    logout();
    router.replace("/auth/login");
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: c.background,
          paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0),
        },
      ]}
    >
      <LinearGradient
        colors={["#dbeafe", c.background]}
        style={StyleSheet.absoluteFillObject}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 0.4 }}
      />

      <View style={styles.content}>
        {/* Icon */}
        <View style={[styles.iconCircle, { backgroundColor: "#dbeafe" }]}>
          <Feather name="clock" size={48} color="#1e40af" />
        </View>

        <Text style={[styles.title, { color: c.foreground }]}>Account Pending</Text>

        {profile?.displayName ? (
          <Text style={[styles.greeting, { color: c.primary }]}>Hi, {profile.displayName.split(" ")[0]}!</Text>
        ) : null}

        <Text style={[styles.body, { color: c.mutedForeground }]}>
          Your account has been created successfully. Complete the steps below to get started.
        </Text>

        {/* Steps */}
        <View style={styles.steps}>
          {[
            {
              icon: "mail" as const,
              title: "Verify Email",
              desc: "Check your inbox and click the verification link we sent you",
              done: auth.currentUser?.emailVerified,
            },
            {
              icon: "phone" as const,
              title: "Phone OTP",
              desc: "Verify your phone number with the OTP we sent",
              done: false,
            },
            {
              icon: "shield" as const,
              title: "Admin Review",
              desc: "Our team will review and activate your account within 24 hours",
              done: false,
            },
            {
              icon: "check-circle" as const,
              title: "Start Trading",
              desc: "Once approved, you'll have full access to all TrustGate features",
              done: false,
            },
          ].map((item, i) => (
            <View
              key={i}
              style={[
                styles.stepCard,
                {
                  backgroundColor: item.done ? "#f0fdf4" : c.card,
                  borderColor: item.done ? "#16a34a" : c.border,
                },
              ]}
            >
              <View
                style={[
                  styles.stepIcon,
                  { backgroundColor: item.done ? "#dcfce7" : c.accent },
                ]}
              >
                <Feather
                  name={item.done ? "check" : item.icon}
                  size={18}
                  color={item.done ? "#16a34a" : c.primary}
                />
              </View>
              <View style={styles.stepText}>
                <Text
                  style={[
                    styles.stepTitle,
                    { color: item.done ? "#16a34a" : c.foreground },
                  ]}
                >
                  {item.title}
                  {item.done ? " ✓" : ""}
                </Text>
                <Text style={[styles.stepDesc, { color: c.mutedForeground }]}>
                  {item.desc}
                </Text>
              </View>
            </View>
          ))}
        </View>

        {/* Resend Email */}
        {!auth.currentUser?.emailVerified && (
          <TouchableOpacity
            onPress={handleResendEmail}
            disabled={sendingEmail || emailSent}
            style={[
              styles.resendBtn,
              {
                backgroundColor: emailSent ? "#f0fdf4" : c.card,
                borderColor: emailSent ? "#16a34a" : c.border,
                opacity: emailSent ? 0.7 : 1,
              },
            ]}
            activeOpacity={0.8}
          >
            {sendingEmail ? (
              <ActivityIndicator size="small" color={c.primary} />
            ) : (
              <Feather
                name={emailSent ? "check-circle" : "mail"}
                size={16}
                color={emailSent ? "#16a34a" : c.primary}
              />
            )}
            <Text
              style={[
                styles.resendText,
                { color: emailSent ? "#16a34a" : c.primary },
              ]}
            >
              {emailSent ? "Email Sent!" : "Resend Verification Email"}
            </Text>
          </TouchableOpacity>
        )}

        {/* Sign out */}
        <TouchableOpacity
          onPress={handleLogout}
          style={[styles.logoutBtn, { borderColor: c.border }]}
          activeOpacity={0.8}
        >
          <Feather name="log-out" size={18} color={c.mutedForeground} />
          <Text style={[styles.logoutText, { color: c.mutedForeground }]}>Sign Out</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 36,
    alignItems: "center",
    paddingBottom: 40,
  },
  iconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  title: { fontFamily: "Inter_700Bold", fontSize: 26, marginBottom: 4, textAlign: "center" },
  greeting: { fontFamily: "Inter_600SemiBold", fontSize: 16, marginBottom: 8 },
  body: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    textAlign: "center",
    lineHeight: 21,
    marginBottom: 28,
  },
  steps: { width: "100%", gap: 10, marginBottom: 20 },
  stepCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  stepIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  stepText: { flex: 1 },
  stepTitle: { fontFamily: "Inter_600SemiBold", fontSize: 14, marginBottom: 2 },
  stepDesc: { fontFamily: "Inter_400Regular", fontSize: 12, lineHeight: 17 },
  resendBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 12,
    width: "100%",
    justifyContent: "center",
  },
  resendText: { fontFamily: "Inter_500Medium", fontSize: 14 },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    borderWidth: 1,
  },
  logoutText: { fontFamily: "Inter_500Medium", fontSize: 14 },
});