import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Platform,
  KeyboardAvoidingView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Picker } from "@react-native-picker/picker";
import { useAuthStore } from "@/store/useAuthStore";
import { registerWithEmail, validateReferralCode } from "@/services/authService";
import api from "@/lib/api";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useColors } from "@/hooks/useColors";
import { NIGERIA_LOCATIONS } from "@/constants/nigeria";
import colors from "@/constants/colors";

type Step = 1 | 2 | 3 | 4;

export default function RegisterScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { setUser, setProfile } = useAuthStore();

  const [step, setStep] = useState<Step>(1);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Step 1: Basic info
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Step 2: Location & Shop
  const [selectedState, setSelectedState] = useState("");
  const [selectedCity, setSelectedCity] = useState("");
  const [selectedArea, setSelectedArea] = useState("");
  const [shopName, setShopName] = useState("");
  const [shopNumber, setShopNumber] = useState("");

  // Step 3: Referral
  const [referralCode, setReferralCode] = useState("");
  const [referralValid, setReferralValid] = useState<boolean | null>(null);
  const [referrerId, setReferrerId] = useState<string | null>(null);
  const [checkingReferral, setCheckingReferral] = useState(false);

  // Step 4: Terms
  const [agreed, setAgreed] = useState(false);

  const stateData = NIGERIA_LOCATIONS.find((l) => l.state === selectedState);
  const cityData = stateData?.cities.find((city) => city.name === selectedCity);

  const validate = (s: Step): boolean => {
    const e: Record<string, string> = {};
    if (s === 1) {
      if (!fullName.trim() || fullName.trim().length < 2)
        e.fullName = "Full name is required (min 2 characters)";
      if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
        e.email = "Valid email is required";
      if (!phone.trim() || !/^(\+234|0)[789][01]\d{8}$/.test(phone.replace(/\s/g, "")))
        e.phone = "Valid Nigerian phone number is required";
      if (!password || password.length < 8)
        e.password = "Password must be at least 8 characters";
      if (password !== confirmPassword)
        e.confirmPassword = "Passwords do not match";
    }
    if (s === 2) {
      if (!selectedState) e.state = "Please select your state";
      if (!selectedCity) e.city = "Please select your city";
      if (!selectedArea) e.area = "Please select your area";
      if (!shopName.trim()) e.shopName = "Shop name is required";
    }
    if (s === 4) {
      if (!agreed) e.agreed = "You must agree to the terms to continue";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const checkReferral = async () => {
    if (!referralCode.trim()) {
      setReferralValid(null);
      return;
    }
    setCheckingReferral(true);
    try {
      const res = await api.auth.validateReferral(referralCode.trim().toUpperCase());
      if (res.valid && res.referrer) {
        setReferralValid(true);
        setReferrerId(res.referrer.uid);
      } else {
        setReferralValid(false);
        setReferrerId(null);
      }
    } catch {
      setReferralValid(false);
      setReferrerId(null);
    } finally {
      setCheckingReferral(false);
    }
  };

  const handleNext = async () => {
    if (!validate(step)) return;
    if (step < 4) {
      setStep((s) => (s + 1) as Step);
    } else {
      await handleSubmit();
    }
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      // Step 1: Create Firebase user
      const user = await registerWithEmail(
        email.trim().toLowerCase(),
        password,
        fullName.trim()
      );

      // Step 2: Register on backend
      await api.auth.register({
        email: email.trim().toLowerCase(),
        displayName: fullName.trim(),
        phoneNumber: phone.trim(),
        state: selectedState,
        city: selectedCity,
        area: selectedArea,
        shopName: shopName.trim(),
        shopNumber: shopNumber.trim() || undefined,
        referredBy: referrerId || undefined,
      });

      // Step 3: Send OTP for phone verification
      try {
        await api.otp.send();
      } catch {
        // OTP send failure is non-fatal — continue to OTP screen anyway
      }

      // Navigate to OTP verification
      router.replace("/auth/otp-verify");
    } catch (err: any) {
      const msg =
        err?.code === "auth/email-already-in-use"
          ? "An account with this email already exists."
          : err?.code === "auth/weak-password"
          ? "Password is too weak. Use at least 8 characters."
          : err?.code === "auth/network-request-failed"
          ? "Network error. Check your internet connection."
          : err.message || "Registration failed. Please try again.";
      Alert.alert("Registration Failed", msg);
    } finally {
      setLoading(false);
    }
  };

  const stepTitles = ["Personal Info", "Location & Shop", "Referral", "Terms & Agreement"];
  const stepIcons: Array<keyof typeof Feather.glyphMap> = ["user", "map-pin", "users", "file-text"];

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
          <TouchableOpacity
            onPress={() => (step > 1 ? setStep((s) => (s - 1) as Step) : router.back())}
            style={styles.backBtn}
          >
            <Feather name="arrow-left" size={22} color={c.foreground} />
          </TouchableOpacity>

          <Text style={[styles.heading, { color: c.foreground }]}>Create Account</Text>
          <Text style={[styles.sub, { color: c.mutedForeground }]}>
            Step {step} of 4 — {stepTitles[step - 1]}
          </Text>

          {/* Step progress */}
          <View style={styles.stepRow}>
            {[1, 2, 3, 4].map((s) => (
              <View key={s} style={styles.stepItem}>
                <View
                  style={[
                    styles.stepCircle,
                    { backgroundColor: s <= step ? c.primary : c.muted },
                  ]}
                >
                  <Feather
                    name={stepIcons[s - 1]}
                    size={14}
                    color={s <= step ? "#fff" : c.mutedForeground}
                  />
                </View>
                {s < 4 && (
                  <View
                    style={[styles.stepLine, { backgroundColor: s < step ? c.primary : c.border }]}
                  />
                )}
              </View>
            ))}
          </View>

          {/* ── Step 1: Personal Info ─────────────────────────────────── */}
          {step === 1 && (
            <View style={styles.form}>
              <Input
                label="Full Name"
                placeholder="John Okonkwo"
                value={fullName}
                onChangeText={(v) => { setFullName(v); setErrors((e) => ({ ...e, fullName: "" })); }}
                leftIcon="user"
                error={errors.fullName}
              />
              <Input
                label="Email Address"
                placeholder="you@email.com"
                value={email}
                onChangeText={(v) => { setEmail(v); setErrors((e) => ({ ...e, email: "" })); }}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                leftIcon="mail"
                error={errors.email}
              />
              <Input
                label="Phone Number"
                placeholder="+234 801 234 5678"
                value={phone}
                onChangeText={(v) => { setPhone(v); setErrors((e) => ({ ...e, phone: "" })); }}
                keyboardType="phone-pad"
                leftIcon="phone"
                error={errors.phone}
              />
              <Input
                label="Password"
                placeholder="Min 8 characters"
                value={password}
                onChangeText={(v) => { setPassword(v); setErrors((e) => ({ ...e, password: "" })); }}
                isPassword
                leftIcon="lock"
                error={errors.password}
              />
              <Input
                label="Confirm Password"
                placeholder="Repeat password"
                value={confirmPassword}
                onChangeText={(v) => { setConfirmPassword(v); setErrors((e) => ({ ...e, confirmPassword: "" })); }}
                isPassword
                leftIcon="lock"
                error={errors.confirmPassword}
              />
            </View>
          )}

          {/* ── Step 2: Location & Shop ──────────────────────────────── */}
          {step === 2 && (
            <View style={styles.form}>
              <Text style={[styles.fieldLabel, { color: c.foreground }]}>State</Text>
              <View
                style={[
                  styles.pickerWrap,
                  { borderColor: errors.state ? c.destructive : c.border, backgroundColor: c.card },
                ]}
              >
                <Picker
                  selectedValue={selectedState}
                  onValueChange={(v) => {
                    setSelectedState(v);
                    setSelectedCity("");
                    setSelectedArea("");
                    setErrors((e) => ({ ...e, state: "" }));
                  }}
                  style={{ color: c.foreground }}
                >
                  <Picker.Item label="Select state..." value="" />
                  {NIGERIA_LOCATIONS.map((l) => (
                    <Picker.Item key={l.state} label={l.state} value={l.state} />
                  ))}
                </Picker>
              </View>
              {errors.state && (
                <Text style={[styles.errorText, { color: c.destructive }]}>{errors.state}</Text>
              )}

              <Text style={[styles.fieldLabel, { color: c.foreground }]}>City</Text>
              <View
                style={[
                  styles.pickerWrap,
                  { borderColor: errors.city ? c.destructive : c.border, backgroundColor: c.card },
                ]}
              >
                <Picker
                  selectedValue={selectedCity}
                  onValueChange={(v) => {
                    setSelectedCity(v);
                    setSelectedArea("");
                    setErrors((e) => ({ ...e, city: "" }));
                  }}
                  style={{ color: c.foreground }}
                  enabled={!!selectedState}
                >
                  <Picker.Item
                    label={selectedState ? "Select city..." : "Select state first"}
                    value=""
                  />
                  {stateData?.cities.map((city) => (
                    <Picker.Item key={city.name} label={city.name} value={city.name} />
                  ))}
                </Picker>
              </View>
              {errors.city && (
                <Text style={[styles.errorText, { color: c.destructive }]}>{errors.city}</Text>
              )}

              <Text style={[styles.fieldLabel, { color: c.foreground }]}>Area / Market</Text>
              <View
                style={[
                  styles.pickerWrap,
                  { borderColor: errors.area ? c.destructive : c.border, backgroundColor: c.card },
                ]}
              >
                <Picker
                  selectedValue={selectedArea}
                  onValueChange={(v) => {
                    setSelectedArea(v);
                    setErrors((e) => ({ ...e, area: "" }));
                  }}
                  style={{ color: c.foreground }}
                  enabled={!!selectedCity}
                >
                  <Picker.Item
                    label={selectedCity ? "Select area..." : "Select city first"}
                    value=""
                  />
                  {cityData?.areas.map((area) => (
                    <Picker.Item key={area} label={area} value={area} />
                  ))}
                </Picker>
              </View>
              {errors.area && (
                <Text style={[styles.errorText, { color: c.destructive }]}>{errors.area}</Text>
              )}

              <Input
                label="Shop Name"
                placeholder="e.g. TechPlus Gadgets"
                value={shopName}
                onChangeText={(v) => { setShopName(v); setErrors((e) => ({ ...e, shopName: "" })); }}
                leftIcon="shopping-bag"
                error={errors.shopName}
              />
              <Input
                label="Shop Number (Optional)"
                placeholder="e.g. Shop 42, Block B"
                value={shopNumber}
                onChangeText={setShopNumber}
                leftIcon="hash"
                hint="Your exact shop location in the market"
              />
            </View>
          )}

          {/* ── Step 3: Referral ─────────────────────────────────────── */}
          {step === 3 && (
            <View style={styles.form}>
              <View
                style={[
                  styles.infoBox,
                  { backgroundColor: c.accent, borderColor: c.border },
                ]}
              >
                <Feather name="info" size={16} color={c.primary} />
                <Text style={[styles.infoText, { color: c.mutedForeground }]}>
                  If someone referred you to TrustGate, enter their referral code below. This is optional but helps build our trusted network.
                </Text>
              </View>
              <Input
                label="Referral Code (Optional)"
                placeholder="e.g. ABC12345"
                value={referralCode}
                onChangeText={(v) => {
                  setReferralCode(v.toUpperCase());
                  setReferralValid(null);
                }}
                autoCapitalize="characters"
                leftIcon="gift"
                rightIcon={checkingReferral ? "loader" : "check-circle"}
                onRightIconPress={checkReferral}
                hint="Tap the ✓ icon to validate the code"
              />
              {referralValid === true && (
                <View style={[styles.validBadge, { backgroundColor: "#dcfce7" }]}>
                  <Feather name="check-circle" size={16} color="#16a34a" />
                  <Text style={[styles.validText, { color: "#16a34a" }]}>Valid referral code!</Text>
                </View>
              )}
              {referralValid === false && (
                <View style={[styles.validBadge, { backgroundColor: "#fef2f2" }]}>
                  <Feather name="x-circle" size={16} color="#dc2626" />
                  <Text style={[styles.validText, { color: "#dc2626" }]}>Invalid referral code</Text>
                </View>
              )}
            </View>
          )}

          {/* ── Step 4: Terms ─────────────────────────────────────────── */}
          {step === 4 && (
            <View style={styles.form}>
              <View style={[styles.termsBox, { borderColor: c.border, backgroundColor: c.card }]}>
                <Text style={[styles.termsTitle, { color: c.foreground }]}>Terms & Conditions</Text>
                <ScrollView style={styles.termsScroll} nestedScrollEnabled>
                  <Text style={[styles.termsText, { color: c.mutedForeground }]}>
                    By joining TrustGate, you agree to the following terms:{"\n\n"}
                    1. You must provide accurate KYC information. Providing false information will result in immediate ban.{"\n\n"}
                    2. Device Collection Agreement: Any seller who collects a device from another shop owner is bound by Nigerian law. Failure to return the device or remit payment constitutes theft. You will be liable to pay 150% of the device value as damages, enforceable under Nigerian Contract Law (Sections 45-52 of the Sale of Goods Act).{"\n\n"}
                    3. Trust & Rating System: 3 or more bad ratings (score ≤ 2) will result in your account being flagged for admin review. Admin may pardon or permanently ban your account.{"\n\n"}
                    4. KYC Verification: Your NIN/BVN will be verified to prevent duplicate accounts. Banned users cannot re-register using the same NIN/BVN.{"\n\n"}
                    5. All communications within this platform are monitored for safety compliance.{"\n\n"}
                    By registering, you acknowledge that you have read, understood, and agree to these terms backed by Nigerian law, as facilitated by TrustGate Legal Partners.
                  </Text>
                </ScrollView>
              </View>
              <TouchableOpacity
                onPress={() => {
                  setAgreed(!agreed);
                  setErrors((e) => ({ ...e, agreed: "" }));
                }}
                style={styles.checkRow}
                activeOpacity={0.8}
              >
                <View
                  style={[
                    styles.checkbox,
                    {
                      borderColor: agreed ? c.primary : c.border,
                      backgroundColor: agreed ? c.primary : "transparent",
                    },
                  ]}
                >
                  {agreed && <Feather name="check" size={14} color="#fff" />}
                </View>
                <Text style={[styles.checkLabel, { color: c.foreground }]}>
                  I have read and agree to the TrustGate Terms & Conditions
                </Text>
              </TouchableOpacity>
              {errors.agreed && (
                <Text style={[styles.errorText, { color: c.destructive }]}>{errors.agreed}</Text>
              )}
            </View>
          )}

          <Button
            title={step === 4 ? (loading ? "Creating Account..." : "Create Account") : "Next"}
            onPress={handleNext}
            loading={loading}
            fullWidth
            size="lg"
            style={{ marginTop: 16 }}
          />

          <View style={styles.footer}>
            <Text style={[styles.footerText, { color: c.mutedForeground }]}>
              Already have an account?{" "}
            </Text>
            <TouchableOpacity onPress={() => router.replace("/auth/login")}>
              <Text style={[styles.footerLink, { color: c.primary }]}>Sign In</Text>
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
  backBtn: { marginBottom: 20, width: 40, padding: 4 },
  heading: { fontFamily: "Inter_700Bold", fontSize: 26, marginBottom: 4 },
  sub: { fontFamily: "Inter_400Regular", fontSize: 14, marginBottom: 24 },
  stepRow: { flexDirection: "row", alignItems: "center", marginBottom: 28 },
  stepItem: { flexDirection: "row", alignItems: "center", flex: 1 },
  stepCircle: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  stepLine: { flex: 1, height: 2, marginHorizontal: 4 },
  form: { gap: 0 },
  fieldLabel: { fontFamily: "Inter_500Medium", fontSize: 14, marginBottom: 6, marginTop: 4 },
  pickerWrap: { borderWidth: 1.5, borderRadius: colors.radius, marginBottom: 4, overflow: "hidden" },
  errorText: { fontFamily: "Inter_400Regular", fontSize: 12, marginBottom: 12 },
  infoBox: { flexDirection: "row", gap: 10, padding: 14, borderRadius: colors.radius, borderWidth: 1, marginBottom: 16, alignItems: "flex-start" },
  infoText: { fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 20, flex: 1 },
  validBadge: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: colors.radius, marginBottom: 12 },
  validText: { fontFamily: "Inter_500Medium", fontSize: 14 },
  termsBox: { borderWidth: 1, borderRadius: colors.radius, padding: 16, marginBottom: 16 },
  termsTitle: { fontFamily: "Inter_700Bold", fontSize: 16, marginBottom: 12 },
  termsScroll: { maxHeight: 220 },
  termsText: { fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 20 },
  checkRow: { flexDirection: "row", alignItems: "flex-start", gap: 12, marginBottom: 8 },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, alignItems: "center", justifyContent: "center", marginTop: 2 },
  checkLabel: { fontFamily: "Inter_500Medium", fontSize: 14, flex: 1, lineHeight: 20 },
  footer: { flexDirection: "row", justifyContent: "center", marginTop: 24 },
  footerText: { fontFamily: "Inter_400Regular", fontSize: 15 },
  footerLink: { fontFamily: "Inter_600SemiBold", fontSize: 15 },
});