import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, Platform, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { collection, getDocs, doc, updateDoc, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuthStore } from "@/store/useAuthStore";
import { UserProfile } from "@/store/useAuthStore";
import { useColors } from "@/hooks/useColors";

export default function AdminFlaggedScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { profile } = useAuthStore();
  const [users, setUsers] = useState<UserProfile[]>([]);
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
    const snap = await getDocs(query(collection(db, "users"), where("isFlagged", "==", true)));
    setUsers(snap.docs.map((d) => d.data() as UserProfile));
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handlePardon = async (u: UserProfile) => {
    Alert.alert("Pardon User", `Pardon ${u.displayName}?`, [
      { text: "Cancel" },
      {
        text: "Pardon",
        onPress: async () => {
          await updateDoc(doc(db, "users", u.uid), { isFlagged: false, badRatingCount: 0, status: "active" });
          load();
        },
      },
    ]);
  };

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 20, backgroundColor: c.card, borderBottomColor: c.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.back}><Feather name="arrow-left" size={22} color={c.foreground} /></TouchableOpacity>
        <Text style={[styles.title, { color: c.foreground }]}>Flagged Accounts ({users.length})</Text>
      </View>
      {loading ? (
        <View style={styles.center}><ActivityIndicator color={c.primary} size="large" /></View>
      ) : (
        <FlatList
          data={users}
          keyExtractor={(u) => u.uid}
          contentContainerStyle={{ padding: 12, paddingBottom: insets.bottom + 40, gap: 10 }}
          ListEmptyComponent={
            <View style={styles.center}>
              <Feather name="check-circle" size={40} color={c.mutedForeground} />
              <Text style={[styles.empty, { color: c.mutedForeground }]}>No flagged accounts</Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={[styles.card, { backgroundColor: c.card, borderColor: "#f59e0b" }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.name, { color: c.foreground }]}>{item.displayName}</Text>
                <Text style={[styles.sub, { color: c.mutedForeground }]}>{item.email} · Bad ratings: {item.badRatingCount}</Text>
              </View>
              <TouchableOpacity onPress={() => handlePardon(item)} style={[styles.pardonBtn, { backgroundColor: "#dbeafe" }]}>
                <Text style={{ color: "#1e40af", fontFamily: "Inter_600SemiBold", fontSize: 13 }}>Pardon</Text>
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
  card: { flexDirection: "row", alignItems: "center", borderRadius: 12, borderWidth: 1, padding: 14, gap: 10 },
  name: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
  sub: { fontFamily: "Inter_400Regular", fontSize: 12 },
  pardonBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 8 },
});