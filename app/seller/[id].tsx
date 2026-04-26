import React, { useEffect, useState } from "react";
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
import { useLocalSearchParams, router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { getPublicProfile, isFollowing, followUser, unfollowUser, areMutualFollowers } from "@/services/socialService";
import { getOrCreateConversation } from "@/services/chatService";
import { useAuthStore } from "@/store/useAuthStore";
import { Badge, TrustScoreBadge, StarRating } from "@/components/ui/Badge";
import { useColors } from "@/hooks/useColors";

export default function SellerProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { user, profile } = useAuthStore();
  const [seller, setSeller] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [following, setFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  useEffect(() => {
    if (!id || !user) return;
    Promise.all([getPublicProfile(id), isFollowing(user.uid, id)]).then(
      ([p, f]) => {
        setSeller(p);
        setFollowing(f);
        setLoading(false);
      }
    );
  }, [id, user]);

  const handleFollow = async () => {
    if (!user || !id) return;
    setFollowLoading(true);
    try {
      if (following) {
        await unfollowUser(user.uid, id);
        setFollowing(false);
      } else {
        await followUser(user.uid, id);
        setFollowing(true);
      }
    } catch {
      Alert.alert("Error", "Could not update follow status.");
    }
    setFollowLoading(false);
  };

  const handleMessage = async () => {
    if (!user || !profile || !id) return;
    try {
      const isMutual = await areMutualFollowers(user.uid, id);
      const { id: convId } = await getOrCreateConversation(
        user.uid,
        profile.displayName ?? "You",
        id,
        seller?.displayName ?? "Dealer",
        isMutual
      );
      router.push(`/conversation/${convId}`);
    } catch {
      Alert.alert("Error", "Could not start conversation.");
    }
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: c.background }]}>
        <ActivityIndicator color={c.primary} size="large" />
      </View>
    );
  }

  if (!seller) {
    return (
      <View style={[styles.center, { backgroundColor: c.background }]}>
        <Text style={[styles.notFound, { color: c.mutedForeground }]}>Dealer not found</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 40 }} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={["#1e3a8a", "#1e40af"]} style={[styles.header, { paddingTop: topPad + 16 }]}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Feather name="arrow-left" size={22} color="#fff" />
          </TouchableOpacity>
          <View style={styles.avatarWrap}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {(seller.displayName || "?").charAt(0).toUpperCase()}
              </Text>
            </View>
          </View>
          <Text style={styles.sellerName}>{seller.displayName}</Text>
          <Text style={styles.sellerShop}>{seller.shopName}</Text>
          <Text style={styles.sellerLocation}>
            {[seller.area, seller.city, seller.state].filter(Boolean).join(", ")}
          </Text>
          <View style={styles.badges}>
            {seller.kycStatus === "verified" && <Badge type="verified" />}
            {(seller.trustScore ?? 0) >= 70 && <Badge type="trusted" />}
            {seller.isFlagged && <Badge type="flagged" />}
          </View>
          {seller.uid !== user?.uid && (
            <View style={styles.actionBtns}>
              <TouchableOpacity
                onPress={handleFollow}
                disabled={followLoading}
                style={[styles.followBtn, { backgroundColor: following ? "rgba(255,255,255,0.2)" : "#fff" }]}
                activeOpacity={0.8}
              >
                <Feather name={following ? "user-check" : "user-plus"} size={16} color={following ? "#fff" : "#1e40af"} />
                <Text style={[styles.followBtnText, { color: following ? "#fff" : "#1e40af" }]}>
                  {followLoading ? "..." : following ? "Following" : "Follow"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleMessage}
                style={[styles.msgBtn, { backgroundColor: "rgba(255,255,255,0.15)" }]}
                activeOpacity={0.8}
              >
                <Feather name="message-circle" size={18} color="#fff" />
                <Text style={styles.msgBtnText}>Message</Text>
              </TouchableOpacity>
            </View>
          )}
        </LinearGradient>

        <View style={styles.statsRow}>
          <StatItem label="Trust Score" value={seller.trustScore ?? 0} color={seller.trustScore >= 70 ? "#16a34a" : seller.trustScore >= 40 ? "#d97706" : "#dc2626"} c={c} />
          <StatItem label="Rating" value={(seller.rating ?? 0).toFixed(1)} c={c} />
          <StatItem label="Followers" value={seller.followerCount ?? 0} c={c} />
          <StatItem label="Following" value={seller.followingCount ?? 0} c={c} />
        </View>

        <View style={[styles.shopCard, { backgroundColor: c.card, borderColor: c.border }]}>
          <Text style={[styles.cardTitle, { color: c.foreground }]}>Shop Information</Text>
          <View style={styles.shopDetails}>
            <InfoRow icon="shopping-bag" label="Shop Name" value={seller.shopName ?? "—"} c={c} />
            {seller.shopNumber && <InfoRow icon="hash" label="Shop No." value={seller.shopNumber} c={c} />}
            <InfoRow icon="map-pin" label="Location" value={[seller.area, seller.city, seller.state].filter(Boolean).join(", ") || "—"} c={c} />
          </View>
        </View>

        <View style={[styles.verifyCard, { backgroundColor: c.card, borderColor: c.border }]}>
          <Text style={[styles.cardTitle, { color: c.foreground }]}>Verification Status</Text>
          <View style={styles.verifyGrid}>
            <VerifyItem label="Identity (KYC)" ok={seller.kycStatus === "verified"} c={c} />
            <VerifyItem label="Email" ok={seller.emailVerified} c={c} />
            <VerifyItem label="Phone" ok={seller.phoneVerified} c={c} />
            <VerifyItem label="Active Account" ok={seller.status === "active"} c={c} />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function StatItem({ label, value, color, c }: { label: string; value: any; color?: string; c: any }) {
  return (
    <View style={[styles.stat, { backgroundColor: c.card, borderColor: c.border }]}>
      <Text style={[styles.statValue, { color: color ?? c.foreground }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: c.mutedForeground }]}>{label}</Text>
    </View>
  );
}

function InfoRow({ icon, label, value, c }: { icon: any; label: string; value: string; c: any }) {
  return (
    <View style={styles.infoRow}>
      <Feather name={icon} size={15} color={c.mutedForeground} />
      <Text style={[styles.infoLabel, { color: c.mutedForeground }]}>{label}</Text>
      <Text style={[styles.infoValue, { color: c.foreground }]}>{value}</Text>
    </View>
  );
}

function VerifyItem({ label, ok, c }: { label: string; ok: boolean; c: any }) {
  return (
    <View style={styles.verifyItem}>
      <Feather name={ok ? "check-circle" : "x-circle"} size={16} color={ok ? "#16a34a" : c.mutedForeground} />
      <Text style={[styles.verifyLabel, { color: ok ? c.foreground : c.mutedForeground }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  notFound: { fontFamily: "Inter_500Medium", fontSize: 16 },
  header: { paddingHorizontal: 20, paddingBottom: 28, alignItems: "center" },
  backBtn: { alignSelf: "flex-start", marginBottom: 16 },
  avatarWrap: { marginBottom: 14 },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center", borderWidth: 3, borderColor: "rgba(255,255,255,0.4)" },
  avatarText: { fontFamily: "Inter_700Bold", fontSize: 32, color: "#fff" },
  sellerName: { fontFamily: "Inter_700Bold", fontSize: 22, color: "#fff", marginBottom: 4 },
  sellerShop: { fontFamily: "Inter_500Medium", fontSize: 15, color: "rgba(255,255,255,0.85)", marginBottom: 2 },
  sellerLocation: { fontFamily: "Inter_400Regular", fontSize: 13, color: "rgba(255,255,255,0.65)", marginBottom: 12 },
  badges: { flexDirection: "row", gap: 8, flexWrap: "wrap", justifyContent: "center", marginBottom: 16 },
  actionBtns: { flexDirection: "row", gap: 10 },
  followBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10 },
  followBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
  msgBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10 },
  msgBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: "#fff" },
  statsRow: { flexDirection: "row", gap: 10, paddingHorizontal: 16, paddingTop: 16 },
  stat: { flex: 1, alignItems: "center", padding: 12, borderRadius: 12, borderWidth: 1, gap: 2 },
  statValue: { fontFamily: "Inter_700Bold", fontSize: 18 },
  statLabel: { fontFamily: "Inter_400Regular", fontSize: 11, textAlign: "center" },
  shopCard: { marginHorizontal: 16, marginTop: 12, borderRadius: 14, borderWidth: 1, padding: 16 },
  verifyCard: { marginHorizontal: 16, marginTop: 12, borderRadius: 14, borderWidth: 1, padding: 16 },
  cardTitle: { fontFamily: "Inter_700Bold", fontSize: 15, marginBottom: 12 },
  shopDetails: { gap: 10 },
  infoRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  infoLabel: { fontFamily: "Inter_400Regular", fontSize: 13, width: 80 },
  infoValue: { fontFamily: "Inter_500Medium", fontSize: 13, flex: 1 },
  verifyGrid: { gap: 10 },
  verifyItem: { flexDirection: "row", alignItems: "center", gap: 10 },
  verifyLabel: { fontFamily: "Inter_500Medium", fontSize: 14 },
});
