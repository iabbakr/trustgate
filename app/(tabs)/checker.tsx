import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { checkDeviceByIMEI, checkDeviceBySerial, DeviceRecord } from "@/services/deviceService";
import { useColors } from "@/hooks/useColors";
import colors from "@/constants/colors";

function validateIMEI(imei: string): boolean {
  const clean = imei.replace(/\s|-/g, "");
  return /^\d{15}$/.test(clean);
}

function validateSerial(serial: string): boolean {
  return /^[A-Za-z0-9]{6,20}$/.test(serial.trim());
}

type CheckType = "imei" | "serial";

export default function CheckerScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [checkType, setCheckType] = useState<CheckType>("imei");
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DeviceRecord | null | "clean">(null);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);

  const validate = (): boolean => {
    if (!value.trim()) {
      setError(checkType === "imei" ? "Please enter an IMEI number" : "Please enter a serial number");
      return false;
    }
    if (checkType === "imei" && !validateIMEI(value)) {
      setError("IMEI must be exactly 15 digits");
      return false;
    }
    if (checkType === "serial" && !validateSerial(value)) {
      setError("Serial number must be 6-20 alphanumeric characters");
      return false;
    }
    setError("");
    return true;
  };

  const handleCheck = async () => {
    if (!validate()) return;
    setLoading(true);
    setResult(null);
    setSearched(false);
    try {
      let found: DeviceRecord | null;
      if (checkType === "imei") {
        found = await checkDeviceByIMEI(value.replace(/\s|-/g, ""));
      } else {
        found = await checkDeviceBySerial(value.trim());
      }
      setResult(found ?? "clean");
      setSearched(true);
    } catch (err) {
      Alert.alert("Error", "Failed to check device. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.header, { paddingTop: topPad + 20, backgroundColor: c.card, borderBottomColor: c.border }]}>
          <Text style={[styles.headerTitle, { color: c.foreground }]}>Device Status Checker</Text>
          <Text style={[styles.headerSub, { color: c.mutedForeground }]}>
            Verify if a phone has been flagged, stolen, or is clean
          </Text>
        </View>

        <View style={styles.content}>
          <View style={[styles.tabRow, { backgroundColor: c.muted, borderRadius: colors.radius }]}>
            {(["imei", "serial"] as CheckType[]).map((t) => (
              <TouchableOpacity
                key={t}
                onPress={() => { setCheckType(t); setValue(""); setResult(null); setError(""); setSearched(false); }}
                style={[
                  styles.tab,
                  { backgroundColor: checkType === t ? c.card : "transparent", borderRadius: colors.radius - 2 },
                ]}
                activeOpacity={0.8}
              >
                <Feather
                  name={t === "imei" ? "smartphone" : "hash"}
                  size={16}
                  color={checkType === t ? c.primary : c.mutedForeground}
                />
                <Text style={[styles.tabText, { color: checkType === t ? c.primary : c.mutedForeground }]}>
                  {t === "imei" ? "IMEI Number" : "Serial Number"}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={[styles.inputCard, { backgroundColor: c.card, borderColor: c.border }]}>
            <Text style={[styles.inputLabel, { color: c.foreground }]}>
              {checkType === "imei" ? "Enter IMEI" : "Enter Serial Number"}
            </Text>
            <Text style={[styles.inputHint, { color: c.mutedForeground }]}>
              {checkType === "imei"
                ? "Dial *#06# on the phone to get the IMEI (15 digits)"
                : "Check the device box or Settings > About Phone"}
            </Text>
            <Input
              placeholder={checkType === "imei" ? "e.g. 356938035643809" : "e.g. C02XXXXXGCD"}
              value={value}
              onChangeText={(v) => { setValue(v); setError(""); setResult(null); setSearched(false); }}
              keyboardType={checkType === "imei" ? "numeric" : "default"}
              autoCapitalize="characters"
              leftIcon={checkType === "imei" ? "smartphone" : "hash"}
              error={error}
              maxLength={checkType === "imei" ? 17 : 20}
            />
            <Button
              title={loading ? "Checking..." : "Check Device"}
              onPress={handleCheck}
              loading={loading}
              fullWidth
              size="lg"
            />
          </View>

          {searched && result === "clean" && (
            <View style={[styles.resultCard, { backgroundColor: "#f0fdf4", borderColor: "#16a34a" }]}>
              <View style={[styles.resultIcon, { backgroundColor: "#dcfce7" }]}>
                <Feather name="check-circle" size={36} color="#16a34a" />
              </View>
              <Text style={[styles.resultTitle, { color: "#14532d" }]}>Device is CLEAN</Text>
              <Text style={[styles.resultBody, { color: "#166534" }]}>
                This device has not been flagged or reported stolen in our database. It appears to be safe to trade.
              </Text>
              <View style={[styles.disclaimer, { backgroundColor: "#dcfce7" }]}>
                <Feather name="info" size={14} color="#16a34a" />
                <Text style={[styles.disclaimerText, { color: "#166534" }]}>
                  Always verify with physical inspection. Our database may not contain all reports.
                </Text>
              </View>
            </View>
          )}

          {searched && result && result !== "clean" && (
            <View style={[styles.resultCard, { backgroundColor: "#fef2f2", borderColor: "#dc2626" }]}>
              <View style={[styles.resultIcon, { backgroundColor: "#fee2e2" }]}>
                <Feather name="alert-triangle" size={36} color="#dc2626" />
              </View>
              <Text style={[styles.resultTitle, { color: "#7f1d1d" }]}>
                {(result as DeviceRecord).status === "stolen" ? "STOLEN DEVICE" : "FLAGGED DEVICE"}
              </Text>
              <Text style={[styles.resultBody, { color: "#991b1b" }]}>
                This device has been reported as {(result as DeviceRecord).status} in our database. Do NOT purchase this device.
              </Text>

              <View style={[styles.detailsBox, { backgroundColor: "#fee2e2", borderColor: "#fca5a5" }]}>
                {(result as DeviceRecord).brand && (
                  <View style={styles.detailRow}>
                    <Text style={[styles.detailKey, { color: "#7f1d1d" }]}>Device</Text>
                    <Text style={[styles.detailVal, { color: "#991b1b" }]}>
                      {(result as DeviceRecord).brand} {(result as DeviceRecord).model}
                    </Text>
                  </View>
                )}
                <View style={styles.detailRow}>
                  <Text style={[styles.detailKey, { color: "#7f1d1d" }]}>Reported by</Text>
                  <Text style={[styles.detailVal, { color: "#991b1b" }]}>{(result as DeviceRecord).reporterName}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={[styles.detailKey, { color: "#7f1d1d" }]}>Date</Text>
                  <Text style={[styles.detailVal, { color: "#991b1b" }]}>
                    {new Date((result as DeviceRecord).reportedAt).toLocaleDateString("en-NG")}
                  </Text>
                </View>
              </View>

              <View style={[styles.disclaimer, { backgroundColor: "#fee2e2" }]}>
                <Feather name="phone" size={14} color="#dc2626" />
                <Text style={[styles.disclaimerText, { color: "#991b1b" }]}>
                  Report this to law enforcement. Purchasing a stolen device is a criminal offence.
                </Text>
              </View>
            </View>
          )}

          <View style={[styles.infoBox, { backgroundColor: c.card, borderColor: c.border }]}>
            <Feather name="info" size={18} color={c.primary} />
            <Text style={[styles.infoText, { color: c.mutedForeground }]}>
              Our database is maintained by verified TrustGate members. If you have a stolen device to report, go to your Profile &gt; Report Device.
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 20, borderBottomWidth: 1 },
  headerTitle: { fontFamily: "Inter_700Bold", fontSize: 22, marginBottom: 4 },
  headerSub: { fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 20 },
  content: { padding: 20, gap: 16 },
  tabRow: { flexDirection: "row", padding: 4, marginBottom: 4 },
  tab: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 10 },
  tabText: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
  inputCard: { padding: 20, borderRadius: 16, borderWidth: 1 },
  inputLabel: { fontFamily: "Inter_700Bold", fontSize: 16, marginBottom: 4 },
  inputHint: { fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 18, marginBottom: 16 },
  resultCard: { borderRadius: 16, borderWidth: 1.5, padding: 20, alignItems: "center", gap: 12 },
  resultIcon: { width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center" },
  resultTitle: { fontFamily: "Inter_700Bold", fontSize: 22 },
  resultBody: { fontFamily: "Inter_400Regular", fontSize: 14, textAlign: "center", lineHeight: 20 },
  detailsBox: { width: "100%", borderRadius: 10, borderWidth: 1, padding: 12, gap: 8 },
  detailRow: { flexDirection: "row", justifyContent: "space-between" },
  detailKey: { fontFamily: "Inter_500Medium", fontSize: 13 },
  detailVal: { fontFamily: "Inter_600SemiBold", fontSize: 13 },
  disclaimer: { flexDirection: "row", gap: 8, padding: 12, borderRadius: 8, alignItems: "flex-start" },
  disclaimerText: { fontFamily: "Inter_400Regular", fontSize: 12, lineHeight: 17, flex: 1 },
  infoBox: { flexDirection: "row", gap: 12, padding: 16, borderRadius: 14, borderWidth: 1, alignItems: "flex-start" },
  infoText: { fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 19, flex: 1 },
});
