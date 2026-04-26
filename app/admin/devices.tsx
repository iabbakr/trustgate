import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, Platform, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { collection, getDocs, doc, deleteDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuthStore } from "@/store/useAuthStore";
import { DeviceRecord } from "@/services/deviceService";
import { useColors } from "@/hooks/useColors";

export default function AdminDevicesScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { profile } = useAuthStore();
  const [devices, setDevices] = useState<DeviceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  if (profile?.role !== "admin") {
    return (
      <View style={[styles.center, { backgroundColor: c.background }]}>
        <Feather name="lock" size={40} color={c.mutedForeground} />
        <Text style={[styles.denied, { color: c.mutedForeground }]}>Admin access only</Text>
      </View>
    );
  }

  const load = async () => {
    const snap = await getDocs(collection(db, "devices"));
    setDevices(snap.docs.map((d) => ({ id: d.id, ...d.data() } as DeviceRecord)));
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleDelete = (device: DeviceRecord) => {
    Alert.alert("Remove Report", `Remove report for ${device.brand} ${device.model}?`, [
      { text: "Cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: async () => {
          await deleteDoc(doc(db, "devices", device.id));
          load();
        },
      },
    ]);
  };

  const STATUS_COLOR: Record<string, string> = {
    stolen: "#dc2626", flagged: "#d97706", clean: "#16a34a", unknown: "#64748b",
  };

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 20, backgroundColor: c.card, borderBottomColor: c.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.back}><Feather name="arrow-left" size={22} color={c.foreground} /></TouchableOpacity>
        <Text style={[styles.title, { color: c.foreground }]}>Device Registry ({devices.length})</Text>
      </View>
      {loading ? (
        <View style={styles.center}><ActivityIndicator color={c.primary} size="large" /></View>
      ) : (
        <FlatList
          data={devices}
          keyExtractor={(d) => d.id}
          contentContainerStyle={{ padding: 12, paddingBottom: insets.bottom + 40, gap: 10 }}
          ListEmptyComponent={
            <View style={styles.center}>
              <Feather name="smartphone" size={40} color={c.mutedForeground} />
              <Text style={[styles.empty, { color: c.mutedForeground }]}>No devices reported</Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[styles.deviceName, { color: c.foreground }]}>{item.brand} {item.model}</Text>
                {item.imei ? <Text style={[styles.sub, { color: c.mutedForeground }]}>IMEI: {item.imei}</Text> : null}
                {item.serialNumber ? <Text style={[styles.sub, { color: c.mutedForeground }]}>Serial: {item.serialNumber}</Text> : null}
                <Text style={[styles.sub, { color: c.mutedForeground }]}>Reporter: {item.reporterName}</Text>
                <View style={[styles.statusBadge, { backgroundColor: STATUS_COLOR[item.status] + "22" }]}>
                  <Text style={[styles.statusText, { color: STATUS_COLOR[item.status] }]}>{item.status.toUpperCase()}</Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => handleDelete(item)} style={styles.deleteBtn}>
                <Feather name="trash-2" size={18} color="#dc2626" />
              </TouchableOpacity>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  denied: { fontFamily: "Inter_500Medium", fontSize: 16 },
  empty: { fontFamily: "Inter_400Regular", fontSize: 14 },
  header: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1 },
  back: { padding: 4 },
  title: { fontFamily: "Inter_700Bold", fontSize: 18 },
  card: { flexDirection: "row", alignItems: "flex-start", borderRadius: 12, borderWidth: 1, padding: 14, gap: 10 },
  deviceName: { fontFamily: "Inter_700Bold", fontSize: 14 },
  sub: { fontFamily: "Inter_400Regular", fontSize: 12 },
  statusBadge: { alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20, marginTop: 4 },
  statusText: { fontFamily: "Inter_600SemiBold", fontSize: 11 },
  deleteBtn: { padding: 4 },
});