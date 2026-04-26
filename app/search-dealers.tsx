import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { collection, query, where, getDocs, limit } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuthStore } from "@/store/useAuthStore";
import { Badge, StarRating } from "@/components/ui/Badge";
import { UserProfile } from "@/store/useAuthStore";
import { useColors } from "@/hooks/useColors";

export default function SearchDealersScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();
  const [searchText, setSearchText] = useState("");
  const [results, setResults] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const handleSearch = async () => {
    if (!searchText.trim()) return;
    setLoading(true);
    try {
      const snap = await getDocs(query(collection(db, "users"), where("status", "==", "active"), limit(50)));
      const all = snap.docs.map((d) => d.data() as UserProfile).filter((u) => u.uid !== user?.uid);
      const q = searchText.toLowerCase();
      const filtered = all.filter(
        (u) =>
          u.displayName?.toLowerCase().includes(q) ||
          u.shopName?.toLowerCase().includes(q) ||
          u.area?.toLowerCase().includes(q) ||
          u.city?.toLowerCase().includes(q)
      );
      setResults(filtered);
      setSearched(true);
    } catch {}
    setLoading(false);
  };

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 20, backgroundColor: c.card, borderBottomColor: c.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={c.foreground} />
        </TouchableOpacity>
        <View style={[styles.searchBar, { backgroundColor: c.muted, borderColor: c.border }]}>
          <Feather name="search" size={16} color={c.mutedForeground} />
          <TextInput
            placeholder="Search dealers by name, shop, area..."
            placeholderTextColor={c.mutedForeground}
            value={searchText}
            onChangeText={setSearchText}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
            style={[styles.searchInput, { color: c.foreground }]}
            autoFocus
          />
          {loading && <ActivityIndicator size="small" color={c.primary} />}
        </View>
      </View>

      <FlatList
        data={results}
        keyExtractor={(u) => u.uid}
        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 40, flexGrow: 1, gap: 10 }}
        ListEmptyComponent={
          searched ? (
            <View style={styles.empty}>
              <Feather name="search" size={40} color={c.mutedForeground} />
              <Text style={[styles.emptyText, { color: c.mutedForeground }]}>No dealers found for "{searchText}"</Text>
            </View>
          ) : (
            <View style={styles.empty}>
              <Feather name="users" size={40} color={c.mutedForeground} />
              <Text style={[styles.emptyText, { color: c.mutedForeground }]}>Search for dealers by name, shop or location</Text>
            </View>
          )
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            onPress={() => router.push(`/seller/${item.uid}`)}
            style={[styles.dealerCard, { backgroundColor: c.card, borderColor: c.border }]}
            activeOpacity={0.8}
          >
            <View style={[styles.avatar, { backgroundColor: c.accent }]}>
              <Text style={[styles.avatarText, { color: c.primary }]}>
                {(item.displayName || "?").charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={styles.info}>
              <Text style={[styles.name, { color: c.foreground }]}>{item.displayName}</Text>
              <Text style={[styles.shop, { color: c.mutedForeground }]}>{item.shopName}</Text>
              <Text style={[styles.location, { color: c.mutedForeground }]}>
                {[item.area, item.city, item.state].filter(Boolean).join(", ")}
              </Text>
              <View style={styles.stats}>
                <StarRating rating={item.rating ?? 0} size={12} />
                {item.kycStatus === "verified" && <Badge type="verified" size="sm" />}
              </View>
            </View>
            <Feather name="chevron-right" size={18} color={c.mutedForeground} />
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1 },
  backBtn: { padding: 4 },
  searchBar: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 10, borderWidth: 1, paddingHorizontal: 12, height: 44 },
  searchInput: { flex: 1, fontFamily: "Inter_400Regular", fontSize: 14 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", paddingTop: 60, gap: 12 },
  emptyText: { fontFamily: "Inter_400Regular", fontSize: 14, textAlign: "center", paddingHorizontal: 20 },
  dealerCard: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 14, borderWidth: 1 },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  avatarText: { fontFamily: "Inter_700Bold", fontSize: 18 },
  info: { flex: 1, gap: 2 },
  name: { fontFamily: "Inter_600SemiBold", fontSize: 15 },
  shop: { fontFamily: "Inter_400Regular", fontSize: 13 },
  location: { fontFamily: "Inter_400Regular", fontSize: 12 },
  stats: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 },
});
