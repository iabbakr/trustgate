import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  RefreshControl,
  FlatList,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";
import {
  collection,
  query,
  where,
  getDocs,
  limit,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuthStore } from "@/store/useAuthStore";
import { Badge, TrustScoreBadge, StarRating } from "@/components/ui/Badge";
import { useColors } from "@/hooks/useColors";

type NearbyUser = {
  uid: string;
  displayName: string;
  shopName: string;
  trustScore: number;
  rating: number;
  ratingCount: number;
  kycStatus: string;
  status: string;
  area: string;
};

// ── Quick action entries ──────────────────────────────────────────────────────
// "Assign Phone" entry is only shown to active/verified users (not pending).
// Adjust the filter below if all users should see it.

const BASE_ACTIONS = [
  { icon: "search",        label: "Check Device",    route: "/(tabs)/checker",        color: "#1e40af", bg: "#dbeafe" },
  { icon: "users",         label: "My Groups",        route: "/(tabs)/groups",         color: "#16a34a", bg: "#dcfce7" },
  { icon: "message-circle",label: "Messages",         route: "/(tabs)/chat",           color: "#7c3aed", bg: "#ede9fe" },
  { icon: "package",       label: "Transactions",     route: "/transactions",          color: "#d97706", bg: "#fef3c7" },
  { icon: "shield",        label: "KYC Verify",       route: "/kyc",                   color: "#dc2626", bg: "#fee2e2" },
  { icon: "gift",          label: "Referrals",        route: "/referrals",             color: "#0891b2", bg: "#cffafe" },
] as const;

// The "Assign Phone" action is injected at position 3 (after Transactions)
// for users whose account is active.
const ASSIGN_ACTION = {
  icon: "smartphone" as const,
  label: "Assign Phone",
  route: "/(tabs)/assign-phone" as const,
  color: "#be185d",
  bg: "#fce7f3",
};

export default function HomeScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { profile } = useAuthStore();
  const [nearbyUsers, setNearbyUsers] = useState<NearbyUser[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadNearby = async () => {
    if (!profile?.area) return;
    try {
      const q = query(
        collection(db, "users"),
        where("area", "==", profile.area),
        where("status", "==", "active"),
        limit(20)
      );
      const snap = await getDocs(q);
      const users = snap.docs
        .map((d) => d.data() as NearbyUser)
        .filter((u) => u.uid !== profile.uid);
      setNearbyUsers(users);
    } catch {}
  };

  useEffect(() => { loadNearby(); }, [profile]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadNearby();
    setRefreshing(false);
  };

  // Build action list — inject Assign Phone for active users
  const actions = profile?.status === "active"
    ? [...BASE_ACTIONS.slice(0, 3), ASSIGN_ACTION, ...BASE_ACTIONS.slice(3)]
    : [...BASE_ACTIONS];

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.primary} />
        }
        contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
      >
        {/* ── Hero header ─────────────────────────────────────────────────── */}
        <LinearGradient
          colors={["#1e3a8a", "#1e40af", "#2563eb"]}
          style={[styles.header, { paddingTop: topPad + 20 }]}
        >
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.greeting}>Good {getGreeting()}</Text>
              <Text style={styles.name} numberOfLines={1}>
                {profile?.displayName?.split(" ")[0] || "Dealer"}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => router.push("/notifications")}
              style={styles.notifBtn}
            >
              <Feather name="bell" size={22} color="#fff" />
            </TouchableOpacity>
          </View>

          {/* Stats strip */}
          <View style={[styles.statusCard, { backgroundColor: "rgba(255,255,255,0.12)" }]}>
            <View style={styles.statusRow}>
              <View style={styles.statusItem}>
                <Text style={styles.statusValue}>{profile?.trustScore ?? 0}</Text>
                <Text style={styles.statusLabel}>Trust Score</Text>
              </View>
              <View style={[styles.statusDivider, { backgroundColor: "rgba(255,255,255,0.2)" }]} />
              <View style={styles.statusItem}>
                <Text style={styles.statusValue}>{(profile?.rating ?? 0).toFixed(1)}</Text>
                <Text style={styles.statusLabel}>Rating</Text>
              </View>
              <View style={[styles.statusDivider, { backgroundColor: "rgba(255,255,255,0.2)" }]} />
              <View style={styles.statusItem}>
                <Text style={styles.statusValue}>{profile?.followerCount ?? 0}</Text>
                <Text style={styles.statusLabel}>Followers</Text>
              </View>
            </View>
          </View>

          {profile?.status === "pending" && (
            <View style={styles.pendingBanner}>
              <Feather name="clock" size={14} color="#d97706" />
              <Text style={styles.pendingText}>Account pending admin approval</Text>
            </View>
          )}
        </LinearGradient>

        {/* ── Quick Actions ────────────────────────────────────────────────── */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: c.foreground }]}>Quick Actions</Text>
          <View style={styles.actionsGrid}>
            {actions.map((action) => (
              <TouchableOpacity
                key={action.label}
                onPress={() => router.push(action.route as any)}
                style={[styles.actionItem, { backgroundColor: c.card, borderColor: c.border }]}
                activeOpacity={0.75}
              >
                <View style={[styles.actionIcon, { backgroundColor: action.bg }]}>
                  <Feather name={action.icon as any} size={22} color={action.color} />
                </View>
                <Text style={[styles.actionLabel, { color: c.foreground }]}>{action.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* ── Nearby Dealers ───────────────────────────────────────────────── */}
        <View style={styles.section}>
          <View style={styles.sectionRow}>
            <Text style={[styles.sectionTitle, { color: c.foreground }]}>Dealers Near You</Text>
            <Text style={[styles.sectionSub, { color: c.mutedForeground }]}>{profile?.area}</Text>
          </View>

          {nearbyUsers.length === 0 ? (
            <View style={[styles.emptyState, { backgroundColor: c.card, borderColor: c.border }]}>
              <Feather name="map-pin" size={32} color={c.mutedForeground} />
              <Text style={[styles.emptyText, { color: c.mutedForeground }]}>
                No dealers in your area yet
              </Text>
            </View>
          ) : (
            <FlatList
              data={nearbyUsers}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item) => item.uid}
              contentContainerStyle={{ paddingRight: 16 }}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => router.push(`/seller/${item.uid}`)}
                  style={[styles.dealerCard, { backgroundColor: c.card, borderColor: c.border }]}
                  activeOpacity={0.8}
                >
                  {/* Tap-to-assign shortcut — shown on long press */}
                  <View style={[styles.dealerAvatar, { backgroundColor: c.accent }]}>
                    <Text style={[styles.dealerInitial, { color: c.primary }]}>
                      {(item.displayName || "?").charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <Text style={[styles.dealerName, { color: c.foreground }]} numberOfLines={1}>
                    {item.displayName}
                  </Text>
                  <Text style={[styles.dealerShop, { color: c.mutedForeground }]} numberOfLines={1}>
                    {item.shopName}
                  </Text>
                  <StarRating rating={item.rating} size={12} />
                  <View style={styles.dealerBadges}>
                    {item.kycStatus === "verified" && <Badge type="verified" size="sm" />}
                    {item.trustScore >= 70 && <Badge type="trusted" size="sm" />}
                  </View>
                </TouchableOpacity>
              )}
            />
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 24 },
  headerTop: {
    flexDirection: "row", justifyContent: "space-between",
    alignItems: "flex-start", marginBottom: 20,
  },
  greeting: { fontFamily: "Inter_400Regular", fontSize: 13, color: "rgba(255,255,255,0.75)", marginBottom: 2 },
  name: { fontFamily: "Inter_700Bold", fontSize: 26, color: "#fff" },
  notifBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center", justifyContent: "center",
  },
  statusCard: { borderRadius: 14, padding: 16, marginTop: 4 },
  statusRow: { flexDirection: "row", alignItems: "center" },
  statusItem: { flex: 1, alignItems: "center" },
  statusValue: { fontFamily: "Inter_700Bold", fontSize: 22, color: "#fff" },
  statusLabel: { fontFamily: "Inter_400Regular", fontSize: 12, color: "rgba(255,255,255,0.7)", marginTop: 2 },
  statusDivider: { width: 1, height: 32 },
  pendingBanner: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: "#fef3c7", borderRadius: 8, padding: 10, marginTop: 12,
  },
  pendingText: { fontFamily: "Inter_500Medium", fontSize: 13, color: "#92400e" },

  section: { paddingHorizontal: 20, paddingTop: 24 },
  sectionRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginBottom: 14 },
  sectionTitle: { fontFamily: "Inter_700Bold", fontSize: 18, marginBottom: 14 },
  sectionSub: { fontFamily: "Inter_400Regular", fontSize: 13 },

  actionsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  actionItem: {
    width: "30%", flexGrow: 1,
    alignItems: "center", padding: 16,
    borderRadius: 14, borderWidth: 1, gap: 8,
  },
  actionIcon: { width: 48, height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  actionLabel: { fontFamily: "Inter_500Medium", fontSize: 13, textAlign: "center" },

  emptyState: { alignItems: "center", gap: 10, padding: 32, borderRadius: 14, borderWidth: 1 },
  emptyText: { fontFamily: "Inter_400Regular", fontSize: 14 },

  dealerCard: { width: 150, padding: 14, borderRadius: 14, borderWidth: 1, marginRight: 12, gap: 4 },
  dealerAvatar: {
    width: 44, height: 44, borderRadius: 22,
    alignItems: "center", justifyContent: "center", marginBottom: 6,
  },
  dealerInitial: { fontFamily: "Inter_700Bold", fontSize: 18 },
  dealerName: { fontFamily: "Inter_600SemiBold", fontSize: 13 },
  dealerShop: { fontFamily: "Inter_400Regular", fontSize: 12 },
  dealerBadges: { flexDirection: "row", gap: 4, flexWrap: "wrap", marginTop: 4 },
});