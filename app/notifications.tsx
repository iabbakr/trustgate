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
} from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import api from "@/lib/api";
import { useColors } from "@/hooks/useColors";

type Notification = {
  id: string;
  type: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: number;
  data?: Record<string, any>;
};

function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return new Date(ts).toLocaleDateString("en-NG", { month: "short", day: "numeric" });
}

const TYPE_ICONS: Record<string, { icon: string; color: string }> = {
  new_message: { icon: "message-circle", color: "#2563eb" },
  message_request: { icon: "user-plus", color: "#7c3aed" },
  transaction_update: { icon: "package", color: "#d97706" },
  kyc_approved: { icon: "shield", color: "#16a34a" },
  kyc_rejected: { icon: "shield-off", color: "#dc2626" },
  account_approved: { icon: "check-circle", color: "#16a34a" },
  account_banned: { icon: "x-circle", color: "#dc2626" },
  account_pardoned: { icon: "refresh-cw", color: "#2563eb" },
  new_follower: { icon: "user-check", color: "#0891b2" },
  theft_alert: { icon: "alert-triangle", color: "#dc2626" },
  payment_success: { icon: "credit-card", color: "#16a34a" },
};

export default function NotificationsScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  const load = async () => {
    try {
      const res = await api.notifications.list();
      setNotifications(res.data || []);
    } catch (err: any) {
      console.error("Failed to load notifications:", err.message);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const handleMarkRead = async (id: string) => {
    try {
      await api.notifications.markRead(id);
      setNotifications((prev) =>
        prev.map((n) => n.id === id ? { ...n, read: true } : n)
      );
    } catch {}
  };

  const handleMarkAllRead = async () => {
    try {
      await api.notifications.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch {}
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 20, backgroundColor: c.card, borderBottomColor: c.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.back}>
          <Feather name="arrow-left" size={22} color={c.foreground} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: c.foreground }]}>Notifications</Text>
        {unreadCount > 0 && (
          <TouchableOpacity onPress={handleMarkAllRead} style={styles.markAllBtn}>
            <Text style={[styles.markAllText, { color: c.primary }]}>Mark all read</Text>
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={c.primary} size="large" />
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(n) => n.id}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.primary} />}
          contentContainerStyle={{ flexGrow: 1, paddingBottom: insets.bottom + 40 }}
          ListEmptyComponent={
            <View style={styles.center}>
              <Feather name="bell-off" size={40} color={c.mutedForeground} />
              <Text style={[styles.emptyText, { color: c.mutedForeground }]}>No notifications yet</Text>
            </View>
          }
          renderItem={({ item }) => {
            const iconConfig = TYPE_ICONS[item.type] || { icon: "bell", color: c.primary };
            return (
              <TouchableOpacity
                onPress={() => handleMarkRead(item.id)}
                style={[
                  styles.notifItem,
                  {
                    backgroundColor: item.read ? c.background : c.card,
                    borderBottomColor: c.border,
                  },
                ]}
                activeOpacity={0.8}
              >
                <View style={[styles.iconBox, { backgroundColor: iconConfig.color + "20" }]}>
                  <Feather name={iconConfig.icon as any} size={20} color={iconConfig.color} />
                </View>
                <View style={styles.notifContent}>
                  <View style={styles.notifTop}>
                    <Text style={[styles.notifTitle, { color: c.foreground, fontFamily: item.read ? "Inter_400Regular" : "Inter_600SemiBold" }]}>
                      {item.title}
                    </Text>
                    <Text style={[styles.notifTime, { color: c.mutedForeground }]}>{timeAgo(item.createdAt)}</Text>
                  </View>
                  <Text style={[styles.notifBody, { color: c.mutedForeground }]} numberOfLines={2}>{item.body}</Text>
                </View>
                {!item.read && (
                  <View style={[styles.unreadDot, { backgroundColor: c.primary }]} />
                )}
              </TouchableOpacity>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1 },
  back: { padding: 4 },
  title: { flex: 1, fontFamily: "Inter_700Bold", fontSize: 20 },
  markAllBtn: { paddingVertical: 4, paddingHorizontal: 8 },
  markAllText: { fontFamily: "Inter_500Medium", fontSize: 13 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  emptyText: { fontFamily: "Inter_400Regular", fontSize: 15 },
  notifItem: { flexDirection: "row", alignItems: "flex-start", padding: 16, gap: 12, borderBottomWidth: 1 },
  iconBox: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  notifContent: { flex: 1 },
  notifTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 4 },
  notifTitle: { fontSize: 14, flex: 1, lineHeight: 20 },
  notifTime: { fontFamily: "Inter_400Regular", fontSize: 11, marginLeft: 8 },
  notifBody: { fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 18 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, marginTop: 6, flexShrink: 0 },
});