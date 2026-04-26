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
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useAuthStore } from "@/store/useAuthStore";
import { subscribeToConversations, Conversation } from "@/services/chatService";
import { useColors } from "@/hooks/useColors";
import colors from "@/constants/colors";

function formatTime(ts: number): string {
  const d = new Date(ts);
  const now = new Date();
  const diff = now.getTime() - ts;
  if (diff < 86400000) {
    return d.toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" });
  }
  return d.toLocaleDateString("en-NG", { month: "short", day: "numeric" });
}

export default function ChatScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { user, profile } = useAuthStore();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const unsub = subscribeToConversations(user.uid, (convs) => {
      setConversations(convs);
      setLoading(false);
    });
    return unsub;
  }, [user]);

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  const getOtherName = (conv: Conversation): string => {
    if (!user) return "";
    const otherId = conv.participants.find((p) => p !== user.uid) ?? "";
    return conv.participantNames[otherId] ?? "Unknown";
  };

  const getOtherInitial = (conv: Conversation): string => {
    return (getOtherName(conv) || "?").charAt(0).toUpperCase();
  };

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 20, backgroundColor: c.card, borderBottomColor: c.border }]}>
        <Text style={[styles.headerTitle, { color: c.foreground }]}>Messages</Text>
        <TouchableOpacity
          onPress={() => router.push("/search-dealers")}
          style={[styles.newBtn, { backgroundColor: c.accent }]}
          activeOpacity={0.8}
        >
          <Feather name="edit" size={18} color={c.primary} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={c.primary} size="large" />
        </View>
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={(c) => c.id}
          contentContainerStyle={{ paddingBottom: insets.bottom + 100, flexGrow: 1 }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Feather name="message-circle" size={48} color={c.mutedForeground} />
              <Text style={[styles.emptyTitle, { color: c.foreground }]}>No messages yet</Text>
              <Text style={[styles.emptyBody, { color: c.mutedForeground }]}>
                Follow a dealer to start messaging them
              </Text>
              <TouchableOpacity
                onPress={() => router.push("/search-dealers")}
                style={[styles.findBtn, { backgroundColor: c.primary }]}
                activeOpacity={0.85}
              >
                <Feather name="search" size={16} color="#fff" />
                <Text style={styles.findBtnText}>Find Dealers</Text>
              </TouchableOpacity>
            </View>
          }
          renderItem={({ item }) => {
            const isRequest = item.isRequest && item.requestBy !== user?.uid;
            return (
              <TouchableOpacity
                onPress={() => router.push(`/conversation/${item.id}`)}
                style={[styles.convItem, { borderBottomColor: c.border }]}
                activeOpacity={0.8}
              >
                <View style={[styles.avatar, { backgroundColor: isRequest ? c.goldLight : c.accent }]}>
                  <Text style={[styles.avatarText, { color: isRequest ? c.gold : c.primary }]}>
                    {getOtherInitial(item)}
                  </Text>
                </View>
                <View style={styles.convContent}>
                  <View style={styles.convTop}>
                    <View style={styles.nameRow}>
                      <Text style={[styles.convName, { color: c.foreground }]}>{getOtherName(item)}</Text>
                      {isRequest && (
                        <View style={[styles.reqBadge, { backgroundColor: c.goldLight }]}>
                          <Text style={[styles.reqText, { color: c.gold }]}>Request</Text>
                        </View>
                      )}
                    </View>
                    <Text style={[styles.convTime, { color: c.mutedForeground }]}>
                      {formatTime(item.lastMessageAt)}
                    </Text>
                  </View>
                  <Text style={[styles.convLast, { color: c.mutedForeground }]} numberOfLines={1}>
                    {isRequest ? "Wants to send you a message" : item.lastMessage || "No messages yet"}
                  </Text>
                </View>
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
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1 },
  headerTitle: { fontFamily: "Inter_700Bold", fontSize: 22 },
  newBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", padding: 40, gap: 12 },
  emptyTitle: { fontFamily: "Inter_700Bold", fontSize: 20 },
  emptyBody: { fontFamily: "Inter_400Regular", fontSize: 14, textAlign: "center", lineHeight: 20 },
  findBtn: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12, marginTop: 8 },
  findBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 15, color: "#fff" },
  convItem: { flexDirection: "row", padding: 16, borderBottomWidth: 1, alignItems: "center", gap: 12 },
  avatar: { width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center" },
  avatarText: { fontFamily: "Inter_700Bold", fontSize: 20 },
  convContent: { flex: 1 },
  convTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 4 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 6, flex: 1 },
  convName: { fontFamily: "Inter_600SemiBold", fontSize: 15 },
  reqBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 10 },
  reqText: { fontFamily: "Inter_600SemiBold", fontSize: 11 },
  convTime: { fontFamily: "Inter_400Regular", fontSize: 12 },
  convLast: { fontFamily: "Inter_400Regular", fontSize: 13 },
});
