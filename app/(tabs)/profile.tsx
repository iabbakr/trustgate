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
import { LinearGradient } from "expo-linear-gradient";
import { signOutUser } from "@/services/authService";
import { useAuthStore } from "@/store/useAuthStore";
import { Badge, TrustScoreBadge, StarRating } from "@/components/ui/Badge";
import { useColors } from "@/hooks/useColors";
import colors from "@/constants/colors";

type MenuItem = {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  route?: string;
  onPress?: () => void;
  badge?: string;
  color?: string;
};

export default function ProfileScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { profile, logout } = useAuthStore();
  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  const handleLogout = async () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: async () => {
          await signOutUser();
          logout();
          router.replace("/auth/login");
        },
      },
    ]);
  };

  const menuGroups: { title: string; items: MenuItem[] }[] = [
    {
      title: "Account",
      items: [
        { icon: "shield", label: "KYC Verification", route: "/kyc", badge: profile?.kycStatus === "verified" ? "Verified" : "Required" },
        { icon: "lock", label: "Security PIN", route: "/auth/pin-setup" },
        { icon: "smartphone", label: "Report Stolen Device", route: "/report-device" },
        { icon: "gift", label: "Referrals & Rewards", route: "/referrals" },
      ],
    },
    {
      title: "Business",
      items: [
        { icon: "package", label: "Transactions", route: "/transactions" },
        { icon: "star", label: "Ratings & Reviews", route: "/ratings" },
        { icon: "trending-up", label: "Trust Score Details", route: "/trust-score" },
        { icon: "users", label: "Followers", route: "/followers" },
      ],
    },
    {
      title: "Settings",
      items: [
        { icon: "bell", label: "Notifications", route: "/notifications" },
        { icon: "help-circle", label: "Help & Support", route: "/help" },
        { icon: "log-out", label: "Sign Out", onPress: handleLogout, color: c.destructive },
      ],
    },
  ];

  if (profile?.role === "admin") {
    menuGroups.splice(2, 0, {
      title: "Administration",
      items: [
        { icon: "users", label: "Manage Users", route: "/admin/users" },
        { icon: "layers", label: "Manage Groups", route: "/admin/groups" },
        { icon: "flag", label: "Flagged Accounts", route: "/admin/flagged" },
        { icon: "database", label: "Device Registry", route: "/admin/devices" },
      ],
    });
  }

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
      >
        <LinearGradient
          colors={["#1e3a8a", "#1e40af"]}
          style={[styles.header, { paddingTop: topPad + 20 }]}
        >
          <View style={styles.avatarWrap}>
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarText}>
                {(profile?.displayName || "?").charAt(0).toUpperCase()}
              </Text>
            </View>
            <TouchableOpacity style={styles.avatarEdit} activeOpacity={0.8}>
              <Feather name="camera" size={14} color="#fff" />
            </TouchableOpacity>
          </View>
          <Text style={styles.profileName}>{profile?.displayName}</Text>
          <Text style={styles.profileShop}>{profile?.shopName}</Text>
          <Text style={styles.profileLocation}>
            {[profile?.area, profile?.city, profile?.state].filter(Boolean).join(", ")}
          </Text>
          <View style={styles.badges}>
            {profile?.kycStatus === "verified" && <Badge type="verified" />}
            {(profile?.trustScore ?? 0) >= 70 && <Badge type="trusted" />}
            {profile?.isFlagged && <Badge type="flagged" />}
            {profile?.status === "pending" && <Badge type="pending" />}
          </View>
        </LinearGradient>

        <View style={styles.statsRow}>
          <View style={[styles.statCard, { backgroundColor: c.card, borderColor: c.border }]}>
            <TrustScoreBadge score={profile?.trustScore ?? 0} />
          </View>
          <View style={[styles.statCard, { backgroundColor: c.card, borderColor: c.border }]}>
            <StarRating rating={profile?.rating ?? 0} count={profile?.ratingCount ?? 0} size={16} />
            <Text style={[styles.statLabel, { color: c.mutedForeground }]}>Rating</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: c.card, borderColor: c.border }]}>
            <Text style={[styles.statNum, { color: c.foreground }]}>{profile?.followerCount ?? 0}</Text>
            <Text style={[styles.statLabel, { color: c.mutedForeground }]}>Followers</Text>
          </View>
        </View>

        <View style={[styles.shopCard, { backgroundColor: c.card, borderColor: c.border }]}>
          <View style={styles.shopHeader}>
            <Feather name="shopping-bag" size={18} color={c.primary} />
            <Text style={[styles.shopTitle, { color: c.foreground }]}>Shop Info</Text>
          </View>
          <View style={styles.shopDetails}>
            <DetailRow icon="tag" label="Shop Name" value={profile?.shopName ?? "—"} c={c} />
            {profile?.shopNumber && <DetailRow icon="hash" label="Shop Number" value={profile.shopNumber} c={c} />}
            <DetailRow icon="map-pin" label="Location" value={[profile?.area, profile?.city, profile?.state].filter(Boolean).join(", ") || "—"} c={c} />
            <DetailRow icon="phone" label="Phone" value={profile?.phoneNumber ?? "—"} c={c} />
            <DetailRow icon="mail" label="Email" value={profile?.email ?? "—"} c={c} />
          </View>
        </View>

        <View style={[styles.referralCard, { backgroundColor: c.accent, borderColor: c.border }]}>
          <Feather name="gift" size={20} color={c.primary} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.referralLabel, { color: c.primary }]}>Your Referral Code</Text>
            <Text style={[styles.referralCode, { color: c.foreground }]}>{profile?.referralCode ?? "—"}</Text>
          </View>
          <TouchableOpacity style={[styles.copyBtn, { backgroundColor: c.primary }]}>
            <Feather name="copy" size={14} color="#fff" />
          </TouchableOpacity>
        </View>

        {menuGroups.map((group) => (
          <View key={group.title} style={styles.menuGroup}>
            <Text style={[styles.menuGroupTitle, { color: c.mutedForeground }]}>{group.title.toUpperCase()}</Text>
            <View style={[styles.menuCard, { backgroundColor: c.card, borderColor: c.border }]}>
              {group.items.map((item, idx) => (
                <TouchableOpacity
                  key={item.label}
                  onPress={item.onPress ?? (() => item.route && router.push(item.route as any))}
                  style={[styles.menuItem, idx < group.items.length - 1 && { borderBottomWidth: 1, borderBottomColor: c.border }]}
                  activeOpacity={0.75}
                >
                  <View style={[styles.menuIcon, { backgroundColor: item.color ? item.color + "18" : c.accent }]}>
                    <Feather name={item.icon} size={18} color={item.color ?? c.primary} />
                  </View>
                  <Text style={[styles.menuLabel, { color: item.color ?? c.foreground }]}>{item.label}</Text>
                  {item.badge && (
                    <View style={[styles.menuBadge, { backgroundColor: item.badge === "Verified" ? "#dcfce7" : "#fee2e2" }]}>
                      <Text style={[styles.menuBadgeText, { color: item.badge === "Verified" ? "#16a34a" : "#dc2626" }]}>{item.badge}</Text>
                    </View>
                  )}
                  {!item.badge && <Feather name="chevron-right" size={18} color={c.mutedForeground} />}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

function DetailRow({ icon, label, value, c }: { icon: keyof typeof Feather.glyphMap; label: string; value: string; c: any }) {
  return (
    <View style={styles.detailRow}>
      <Feather name={icon} size={15} color={c.mutedForeground} />
      <Text style={[styles.detailLabel, { color: c.mutedForeground }]}>{label}</Text>
      <Text style={[styles.detailValue, { color: c.foreground }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 28, alignItems: "center" },
  avatarWrap: { position: "relative", marginBottom: 14 },
  avatarCircle: { width: 88, height: 88, borderRadius: 44, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center", borderWidth: 3, borderColor: "rgba(255,255,255,0.4)" },
  avatarText: { fontFamily: "Inter_700Bold", fontSize: 36, color: "#fff" },
  avatarEdit: { position: "absolute", bottom: 0, right: 0, width: 28, height: 28, borderRadius: 14, backgroundColor: "#2563eb", alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "#fff" },
  profileName: { fontFamily: "Inter_700Bold", fontSize: 22, color: "#fff", marginBottom: 4 },
  profileShop: { fontFamily: "Inter_500Medium", fontSize: 15, color: "rgba(255,255,255,0.85)", marginBottom: 2 },
  profileLocation: { fontFamily: "Inter_400Regular", fontSize: 13, color: "rgba(255,255,255,0.65)", marginBottom: 12 },
  badges: { flexDirection: "row", gap: 8, flexWrap: "wrap", justifyContent: "center" },
  statsRow: { flexDirection: "row", gap: 12, paddingHorizontal: 16, marginTop: 16, marginBottom: 4 },
  statCard: { flex: 1, alignItems: "center", gap: 6, padding: 14, borderRadius: 14, borderWidth: 1 },
  statLabel: { fontFamily: "Inter_400Regular", fontSize: 12 },
  statNum: { fontFamily: "Inter_700Bold", fontSize: 20 },
  shopCard: { marginHorizontal: 16, marginTop: 12, borderRadius: 14, borderWidth: 1, padding: 16 },
  shopHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 14 },
  shopTitle: { fontFamily: "Inter_700Bold", fontSize: 16 },
  shopDetails: { gap: 10 },
  detailRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  detailLabel: { fontFamily: "Inter_400Regular", fontSize: 13, width: 90 },
  detailValue: { fontFamily: "Inter_500Medium", fontSize: 14, flex: 1 },
  referralCard: { flexDirection: "row", alignItems: "center", gap: 12, marginHorizontal: 16, marginTop: 12, padding: 16, borderRadius: 14, borderWidth: 1 },
  referralLabel: { fontFamily: "Inter_500Medium", fontSize: 12 },
  referralCode: { fontFamily: "Inter_700Bold", fontSize: 22, letterSpacing: 2 },
  copyBtn: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  menuGroup: { paddingTop: 20, paddingHorizontal: 16 },
  menuGroupTitle: { fontFamily: "Inter_600SemiBold", fontSize: 11, letterSpacing: 1, marginBottom: 8 },
  menuCard: { borderRadius: 14, borderWidth: 1, overflow: "hidden" },
  menuItem: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 14, gap: 12 },
  menuIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  menuLabel: { fontFamily: "Inter_500Medium", fontSize: 15, flex: 1 },
  menuBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  menuBadgeText: { fontFamily: "Inter_600SemiBold", fontSize: 11 },
});
