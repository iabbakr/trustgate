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
import { reportStolenDevice } from "@/services/deviceService";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useColors } from "@/hooks/useColors";
import colors from "@/constants/colors";

function validateIMEI(imei: string): boolean {
  return /^\d{15}$/.test(imei.replace(/\s|-/g, ""));
}

export default function ReportDeviceScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { user, profile } = useAuthStore();
  const [imei, setImei] = useState("");
  const [serial, setSerial] = useState("");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [color, setColor] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (!imei.trim() && !serial.trim()) e.imei = "At least one of IMEI or Serial Number is required";
    if (imei.trim() && !validateIMEI(imei)) e.imei = "IMEI must be exactly 15 digits";
    if (serial.trim() && !/^[A-Za-z0-9]{6,20}$/.test(serial.trim())) e.serial = "Serial must be 6-20 alphanumeric characters";
    if (!brand.trim()) e.brand = "Brand is required";
    if (!model.trim()) e.model = "Model is required";
    if (!description.trim() || description.trim().length < 20) e.description = "Please provide at least 20 characters describing the theft";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate() || !user || !profile) return;
    setLoading(true);
    try {
      await reportStolenDevice({
        imei: imei.replace(/\s|-/g, "") || undefined,
        serialNumber: serial.trim() || undefined,
        brand: brand.trim(),
        model: model.trim(),
        color: color.trim(),
        status: "stolen",
        reportedBy: user.uid,
        reporterName: profile.displayName ?? "Unknown",
        reportedAt: Date.now(),
        description: description.trim(),
      });
      Alert.alert(
        "Report Submitted",
        "Your stolen device report has been submitted. Other dealers will be alerted when checking this device.",
        [{ text: "OK", onPress: () => router.back() }]
      );
    } catch (err: any) {
      Alert.alert("Error", err.message || "Failed to submit report.");
    }
    setLoading(false);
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
          <Text style={[styles.headerTitle, { color: c.foreground }]}>Report Stolen Device</Text>
        </View>

        <View style={styles.content}>
          <View style={[styles.alertBox, { backgroundColor: "#fef2f2", borderColor: "#fca5a5" }]}>
            <Feather name="alert-triangle" size={18} color="#dc2626" />
            <Text style={[styles.alertText, { color: "#991b1b" }]}>
              Only report genuinely stolen devices. False reports may result in account suspension.
            </Text>
          </View>

          <Input label="IMEI Number" placeholder="15-digit IMEI" value={imei} onChangeText={(v) => { setImei(v.replace(/\D/g, "")); setErrors((e) => ({ ...e, imei: "" })); }} keyboardType="numeric" maxLength={15} leftIcon="smartphone" error={errors.imei} hint="Dial *#06# to get IMEI" />
          <Input label="Serial Number" placeholder="e.g. C02XXXXXGCD" value={serial} onChangeText={(v) => { setSerial(v.toUpperCase()); setErrors((e) => ({ ...e, serial: "" })); }} autoCapitalize="characters" leftIcon="hash" error={errors.serial} />
          <Input label="Brand *" placeholder="e.g. Apple, Samsung" value={brand} onChangeText={(v) => { setBrand(v); setErrors((e) => ({ ...e, brand: "" })); }} leftIcon="tag" error={errors.brand} />
          <Input label="Model *" placeholder="e.g. iPhone 15 Pro, Galaxy S24" value={model} onChangeText={(v) => { setModel(v); setErrors((e) => ({ ...e, model: "" })); }} leftIcon="smartphone" error={errors.model} />
          <Input label="Color" placeholder="e.g. Midnight Black" value={color} onChangeText={setColor} leftIcon="droplet" />
          <Input label="Description *" placeholder="Describe how the device was stolen (min 20 characters)..." value={description} onChangeText={(v) => { setDescription(v); setErrors((e) => ({ ...e, description: "" })); }} multiline numberOfLines={4} leftIcon="file-text" error={errors.description} />

          <Button title="Submit Report" onPress={handleSubmit} loading={loading} fullWidth size="lg" style={{ marginTop: 8 }} />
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
  content: { padding: 16 },
  alertBox: { flexDirection: "row", gap: 10, padding: 14, borderRadius: 12, borderWidth: 1, marginBottom: 20, alignItems: "flex-start" },
  alertText: { fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 19, flex: 1 },
});
