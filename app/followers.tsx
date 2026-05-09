import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
  RefreshControl,
  Image,
} from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import api from "@/lib/api";
import { useAuthStore } from "@/store/useAuthStore";
import { useColors } from "@/hooks/useColors";

type FollowerUser = {
  uid: string;
  displayName: string;
  shopName?: string;
  area?: string;
  city?: string;
  avatarUrl?: string;
  trustScore?: number;
  kycStatus?: string;
};

export default function FollowersScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { profile } = useAuthStore();
  const [followers, setFollowers] = useState<FollowerUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  const load = async () => {
    if (!profile?.uid) return;
    try {
      const res = await api.social.getFollowers(profile.uid);
      setFollowers(res.data || []);
    } catch (err: any) {
      console.error("Failed to load followers:", err.message);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, [profile?.uid]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: topPad + 20,
            backgroundColor: c.card,
            borderBottomColor: c.border,
          },
        ]}
      >
        <TouchableOpacity onPress={() => router.back()} style={styles.back}>
          <Feather name="arrow-left" size={22} color={c.foreground} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: c.foreground }]}>Followers</Text>
        {!loading && (
          <View style={[styles.countBadge, { backgroundColor: c.accent }]}>
            <Text style={[styles.countText, { color: c.primary }]}>{followers.length}</Text>
          </View>
        )}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={c.primary} size="large" />
        </View>
      ) : (
        <FlatList
          data={followers}
          keyExtractor={(u) => u.uid}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.primary} />
          }
          contentContainerStyle={{
            flexGrow: 1,
            padding: 16,
            gap: 10,
            paddingBottom: insets.bottom + 40,
          }}
          ListEmptyComponent={
            <View style={styles.center}>
              <Feather name="users" size={40} color={c.mutedForeground} />
              <Text style={[styles.msg, { color: c.mutedForeground }]}>No followers yet</Text>
              <Text style={[styles.hint, { color: c.mutedForeground }]}>
                People who follow you will appear here
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => router.push(`/seller/${item.uid}` as any)}
              style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}
              activeOpacity={0.8}
            >
              {/* Avatar */}
              <View style={[styles.avatar, { backgroundColor: c.accent }]}>
                {item.avatarUrl ? (
                  <Image source={{ uri: item.avatarUrl }} style={styles.avatarImg} />
                ) : (
                  <Text style={[styles.avatarLetter, { color: c.primary }]}>
                    {(item.displayName || "?").charAt(0).toUpperCase()}
                  </Text>
                )}
              </View>

              {/* Info */}
              <View style={styles.info}>
                <View style={styles.nameRow}>
                  <Text style={[styles.name, { color: c.foreground }]} numberOfLines={1}>
                    {item.displayName}
                  </Text>
                  {item.kycStatus === "verified" && (
                    <Feather name="check-circle" size={14} color="#16a34a" />
                  )}
                </View>
                {item.shopName && (
                  <Text style={[styles.shop, { color: c.mutedForeground }]} numberOfLines={1}>
                    {item.shopName}
                  </Text>
                )}
                {(item.area || item.city) && (
                  <View style={styles.locationRow}>
                    <Feather name="map-pin" size={12} color={c.mutedForeground} />
                    <Text style={[styles.location, { color: c.mutedForeground }]} numberOfLines={1}>
                      {[item.area, item.city].filter(Boolean).join(", ")}
                    </Text>
                  </View>
                )}
              </View>

              {/* Trust Score */}
              {item.trustScore !== undefined && (
                <View style={[styles.score, { backgroundColor: c.accent }]}>
                  <Text style={[styles.scoreText, { color: c.primary }]}>{item.trustScore}</Text>
                  <Text style={[styles.scoreLabel, { color: c.mutedForeground }]}>trust</Text>
                </View>
              )}

              <Feather name="chevron-right" size={18} color={c.mutedForeground} />
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  back: { padding: 4 },
  title: { fontFamily: "Inter_700Bold", fontSize: 20, flex: 1 },
  countBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  countText: { fontFamily: "Inter_600SemiBold", fontSize: 13 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10 },
  msg: { fontFamily: "Inter_600SemiBold", fontSize: 16 },
  hint: { fontFamily: "Inter_400Regular", fontSize: 13 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    overflow: "hidden",
  },
  avatarImg: { width: 46, height: 46 },
  avatarLetter: { fontFamily: "Inter_700Bold", fontSize: 20 },
  info: { flex: 1 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 5, marginBottom: 2 },
  name: { fontFamily: "Inter_600SemiBold", fontSize: 15, flex: 1 },
  shop: { fontFamily: "Inter_400Regular", fontSize: 13, marginBottom: 2 },
  locationRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  location: { fontFamily: "Inter_400Regular", fontSize: 12 },
  score: { alignItems: "center", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  scoreText: { fontFamily: "Inter_700Bold", fontSize: 16 },
  scoreLabel: { fontFamily: "Inter_400Regular", fontSize: 10 },
});