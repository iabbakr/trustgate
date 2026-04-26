import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  Platform,
  ActivityIndicator,
  TextInput,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import {
  collection,
  getDocs,
  doc,
  updateDoc,
  setDoc,
  query,
  orderBy,
  limit,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuthStore } from "@/store/useAuthStore";
import { Badge, StarRating, TrustScoreBadge } from "@/components/ui/Badge";
import { UserProfile } from "@/store/useAuthStore";
import { useColors } from "@/hooks/useColors";
import colors from "@/constants/colors";

export default function AdminUsersScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { profile } = useAuthStore();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [filtered, setFiltered] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "flagged" | "pending" | "banned">("all");

  if (profile?.role !== "admin") {
    return (
      <View style={[styles.center, { backgroundColor: c.background }]}>
        <Feather name="lock" size={40} color={c.mutedForeground} />
        <Text style={[styles.denied, { color: c.mutedForeground }]}>Admin access only</Text>
      </View>
    );
  }

  const load = async () => {
    try {
      const snap = await getDocs(collection(db, "users"));
      const data = snap.docs.map((d) => d.data() as UserProfile);
      setUsers(data);
      setFiltered(data);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    let data = users;
    if (filter === "flagged") data = data.filter((u) => u.isFlagged);
    if (filter === "pending") data = data.filter((u) => u.status === "pending");
    if (filter === "banned") data = data.filter((u) => u.status === "banned");
    if (search.trim()) {
      const q = search.toLowerCase();
      data = data.filter(
        (u) =>
          u.displayName?.toLowerCase().includes(q) ||
          u.email?.toLowerCase().includes(q) ||
          u.shopName?.toLowerCase().includes(q)
      );
    }
    setFiltered(data);
  }, [users, filter, search]);

  const handleAction = async (user: UserProfile, action: "approve" | "ban" | "pardon" | "suspend") => {
    const labels = {
      approve: "Approve Account",
      ban: "Permanently Ban",
      pardon: "Pardon User",
      suspend: "Suspend Account",
    };
    Alert.alert(labels[action], `Are you sure you want to ${labels[action].toLowerCase()} ${user.displayName}?`, [
      { text: "Cancel" },
      {
        text: "Confirm",
        style: action === "ban" ? "destructive" : "default",
        onPress: async () => {
          const updates: Partial<UserProfile> = {};
          if (action === "approve") { updates.status = "active"; updates.isFlagged = false; }
          if (action === "ban") {
            updates.status = "banned";
            if (user.nin) await setDoc(doc(db, "bannedNIN", user.nin), { uid: user.uid, bannedAt: Date.now() });
            if (user.bvn) await setDoc(doc(db, "bannedBVN", user.bvn), { uid: user.uid, bannedAt: Date.now() });
          }
          if (action === "pardon") { updates.status = "active"; updates.isFlagged = false; updates.badRatingCount = 0; }
          if (action === "suspend") { updates.status = "suspended"; }
          await updateDoc(doc(db, "users", user.uid), updates as Record<string, unknown>);
          await load();
        },
      },
    ]);
  };

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 20, backgroundColor: c.card, borderBottomColor: c.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={c.foreground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: c.foreground }]}>Manage Users ({users.length})</Text>
      </View>

      <View style={styles.controls}>
        <View style={[styles.searchBar, { backgroundColor: c.card, borderColor: c.border }]}>
          <Feather name="search" size={16} color={c.mutedForeground} />
          <TextInput
            placeholder="Search name, email, shop..."
            placeholderTextColor={c.mutedForeground}
            value={search}
            onChangeText={setSearch}
            style={[styles.searchInput, { color: c.foreground }]}
          />
        </View>
        <View style={styles.filterRow}>
          {(["all", "flagged", "pending", "banned"] as const).map((f) => (
            <TouchableOpacity
              key={f}
              onPress={() => setFilter(f)}
              style={[styles.filterBtn, { backgroundColor: filter === f ? c.primary : c.card, borderColor: c.border }]}
            >
              <Text style={[styles.filterText, { color: filter === f ? "#fff" : c.mutedForeground }]}>
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={c.primary} size="large" />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(u) => u.uid}
          contentContainerStyle={{ padding: 12, paddingBottom: insets.bottom + 40, gap: 10 }}
          renderItem={({ item }) => (
            <View style={[styles.userCard, { backgroundColor: c.card, borderColor: item.isFlagged ? "#f59e0b" : c.border }]}>
              <View style={styles.userTop}>
                <View style={[styles.avatar, { backgroundColor: c.accent }]}>
                  <Text style={[styles.avatarText, { color: c.primary }]}>
                    {(item.displayName || "?").charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.userInfo}>
                  <Text style={[styles.userName, { color: c.foreground }]}>{item.displayName}</Text>
                  <Text style={[styles.userEmail, { color: c.mutedForeground }]}>{item.email}</Text>
                  <Text style={[styles.userShop, { color: c.mutedForeground }]}>{item.shopName} · {item.area}</Text>
                </View>
                <Badge type={
                  item.status === "banned" ? "banned" :
                  item.isFlagged ? "flagged" :
                  item.status === "active" ? (item.kycStatus === "verified" ? "verified" : "unverified") :
                  "pending"
                } size="sm" />
              </View>
              <View style={styles.userStats}>
                <Text style={[styles.statItem, { color: c.mutedForeground }]}>
                  Trust: <Text style={{ color: c.foreground, fontFamily: "Inter_600SemiBold" }}>{item.trustScore}</Text>
                </Text>
                <Text style={[styles.statItem, { color: c.mutedForeground }]}>
                  Bad Ratings: <Text style={{ color: item.badRatingCount >= 3 ? "#dc2626" : c.foreground, fontFamily: "Inter_600SemiBold" }}>{item.badRatingCount}</Text>
                </Text>
                <Text style={[styles.statItem, { color: c.mutedForeground }]}>
                  KYC: <Text style={{ color: item.kycStatus === "verified" ? "#16a34a" : c.foreground, fontFamily: "Inter_600SemiBold" }}>{item.kycStatus}</Text>
                </Text>
              </View>
              <View style={styles.adminActions}>
                {item.status === "pending" && (
                  <TouchableOpacity onPress={() => handleAction(item, "approve")} style={[styles.aBtn, { backgroundColor: "#dcfce7" }]}>
                    <Text style={{ color: "#16a34a", fontFamily: "Inter_600SemiBold", fontSize: 13 }}>Approve</Text>
                  </TouchableOpacity>
                )}
                {item.isFlagged && item.status !== "banned" && (
                  <TouchableOpacity onPress={() => handleAction(item, "pardon")} style={[styles.aBtn, { backgroundColor: "#dbeafe" }]}>
                    <Text style={{ color: "#1e40af", fontFamily: "Inter_600SemiBold", fontSize: 13 }}>Pardon</Text>
                  </TouchableOpacity>
                )}
                {item.status !== "banned" && (
                  <TouchableOpacity onPress={() => handleAction(item, "ban")} style={[styles.aBtn, { backgroundColor: "#fee2e2" }]}>
                    <Text style={{ color: "#dc2626", fontFamily: "Inter_600SemiBold", fontSize: 13 }}>Ban</Text>
                  </TouchableOpacity>
                )}
              </View>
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
  header: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1 },
  backBtn: { padding: 4 },
  headerTitle: { fontFamily: "Inter_700Bold", fontSize: 18 },
  controls: { padding: 12, gap: 10 },
  searchBar: { flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 10, borderWidth: 1, paddingHorizontal: 12, height: 44 },
  searchInput: { flex: 1, fontFamily: "Inter_400Regular", fontSize: 14 },
  filterRow: { flexDirection: "row", gap: 8 },
  filterBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, borderWidth: 1 },
  filterText: { fontFamily: "Inter_500Medium", fontSize: 12 },
  userCard: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 10 },
  userTop: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  avatarText: { fontFamily: "Inter_700Bold", fontSize: 18 },
  userInfo: { flex: 1, gap: 2 },
  userName: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
  userEmail: { fontFamily: "Inter_400Regular", fontSize: 12 },
  userShop: { fontFamily: "Inter_400Regular", fontSize: 12 },
  userStats: { flexDirection: "row", gap: 12, flexWrap: "wrap" },
  statItem: { fontFamily: "Inter_400Regular", fontSize: 13 },
  adminActions: { flexDirection: "row", gap: 8 },
  aBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 8 },
});
