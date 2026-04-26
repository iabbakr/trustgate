import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Platform,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Image,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useAuthStore } from "@/store/useAuthStore";
import { getAvailableGroups, joinGroup, leaveGroup, Group } from "@/services/groupService";
import { useColors } from "@/hooks/useColors";
import colors from "@/constants/colors";

const SCOPE_LABELS: Record<string, string> = {
  all: "All Nigeria",
  state: "State Group",
  city: "City Group",
  area: "Local Area",
};

const SCOPE_COLORS: Record<string, { bg: string; text: string }> = {
  all: { bg: "#dbeafe", text: "#1e40af" },
  state: { bg: "#dcfce7", text: "#16a34a" },
  city: { bg: "#fef3c7", text: "#d97706" },
  area: { bg: "#ede9fe", text: "#7c3aed" },
};

export default function GroupsScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { profile } = useAuthStore();
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [joinLoading, setJoinLoading] = useState<string | null>(null);

  const loadGroups = async () => {
    if (!profile) return;
    try {
      const data = await getAvailableGroups(profile);
      setGroups(data);
    } catch { }
    setLoading(false);
  };

  useEffect(() => { loadGroups(); }, [profile]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadGroups();
    setRefreshing(false);
  };

  const handleJoin = async (group: Group) => {
    if (!profile) return;
    const isJoined = group.members.includes(profile.uid);
    setJoinLoading(group.id);
    try {
      if (isJoined) {
        Alert.alert("Leave Group", `Leave ${group.name}?`, [
          { text: "Cancel" },
          {
            text: "Leave",
            style: "destructive",
            onPress: async () => {
              await leaveGroup(group.id, profile.uid);
              await loadGroups();
            },
          },
        ]);
      } else {
        await joinGroup(group.id, profile.uid);
        await loadGroups();
        Alert.alert("Joined!", `Welcome to ${group.name}`);
      }
    } catch (err) {
      Alert.alert("Error", "Could not update group membership.");
    }
    setJoinLoading(null);
  };

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: c.background }]}>
        <ActivityIndicator color={c.primary} size="large" />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 20, backgroundColor: c.card, borderBottomColor: c.border }]}>
        <Text style={[styles.headerTitle, { color: c.foreground }]}>Dealer Groups</Text>
        <Text style={[styles.headerSub, { color: c.mutedForeground }]}>
          Join groups based on your location
        </Text>
      </View>

      <FlatList
        data={groups}
        keyExtractor={(g) => g.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.primary} />}
        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 100, gap: 12 }}
        ListEmptyComponent={
          <View style={[styles.emptyState, { backgroundColor: c.card, borderColor: c.border }]}>
            <Feather name="users" size={40} color={c.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: c.foreground }]}>No Groups Available</Text>
            <Text style={[styles.emptyBody, { color: c.mutedForeground }]}>
              No groups are available for your location yet. Check back later.
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const isJoined = profile ? item.members.includes(profile.uid) : false;
          const sc = SCOPE_COLORS[item.scope] ?? SCOPE_COLORS.all;
          return (
            <TouchableOpacity
              onPress={() => isJoined ? router.push(`/group/${item.id}`) : undefined}
              style={[styles.groupCard, { backgroundColor: c.card, borderColor: c.border }]}
              activeOpacity={isJoined ? 0.8 : 1}
            >
              <View style={styles.groupTop}>
                <View style={[styles.groupIcon, { backgroundColor: sc.bg }]}>
                  <Feather name="users" size={24} color={sc.text} />
                </View>
                <View style={styles.groupInfo}>
                  <Text style={[styles.groupName, { color: c.foreground }]}>{item.name}</Text>
                  <View style={[styles.scopeBadge, { backgroundColor: sc.bg }]}>
                    <Text style={[styles.scopeText, { color: sc.text }]}>{SCOPE_LABELS[item.scope]}</Text>
                  </View>
                </View>
                {isJoined ? (
                  <View style={[styles.joinedBadge, { backgroundColor: "#dcfce7" }]}>
                    <Feather name="check" size={14} color="#16a34a" />
                    <Text style={[styles.joinedText, { color: "#16a34a" }]}>Joined</Text>
                  </View>
                ) : null}
              </View>
              <Text style={[styles.groupDesc, { color: c.mutedForeground }]} numberOfLines={2}>{item.description}</Text>

              <View style={styles.groupMeta}>
                <View style={styles.metaItem}>
                  <Feather name="users" size={14} color={c.mutedForeground} />
                  <Text style={[styles.metaText, { color: c.mutedForeground }]}>{item.memberCount} members</Text>
                </View>
                {item.scope !== "all" && (
                  <View style={styles.metaItem}>
                    <Feather name="map-pin" size={14} color={c.mutedForeground} />
                    <Text style={[styles.metaText, { color: c.mutedForeground }]}>
                      {[item.targetArea, item.targetCity, item.targetState].filter(Boolean).join(", ")}
                    </Text>
                  </View>
                )}
              </View>

              <View style={styles.groupActions}>
                <TouchableOpacity
                  onPress={() => handleJoin(item)}
                  style={[
                    styles.joinBtn,
                    {
                      backgroundColor: isJoined ? c.muted : c.primary,
                      opacity: joinLoading === item.id ? 0.6 : 1,
                    },
                  ]}
                  disabled={joinLoading === item.id}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.joinBtnText, { color: isJoined ? c.mutedForeground : "#fff" }]}>
                    {joinLoading === item.id ? "..." : isJoined ? "Leave" : "Join Group"}
                  </Text>
                </TouchableOpacity>
                {isJoined && (
                  <TouchableOpacity
                    onPress={() => router.push(`/group/${item.id}`)}
                    style={[styles.viewBtn, { borderColor: c.border }]}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.viewBtnText, { color: c.primary }]}>View</Text>
                    <Feather name="arrow-right" size={14} color={c.primary} />
                  </TouchableOpacity>
                )}
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: { paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1 },
  headerTitle: { fontFamily: "Inter_700Bold", fontSize: 22, marginBottom: 4 },
  headerSub: { fontFamily: "Inter_400Regular", fontSize: 14 },
  emptyState: { alignItems: "center", padding: 40, borderRadius: 16, borderWidth: 1, gap: 8 },
  emptyTitle: { fontFamily: "Inter_700Bold", fontSize: 18 },
  emptyBody: { fontFamily: "Inter_400Regular", fontSize: 14, textAlign: "center", lineHeight: 20 },
  groupCard: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 10 },
  groupTop: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  groupIcon: { width: 48, height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  groupInfo: { flex: 1, gap: 6 },
  groupName: { fontFamily: "Inter_700Bold", fontSize: 16 },
  scopeBadge: { alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
  scopeText: { fontFamily: "Inter_600SemiBold", fontSize: 11 },
  joinedBadge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20 },
  joinedText: { fontFamily: "Inter_600SemiBold", fontSize: 12 },
  groupDesc: { fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 20 },
  groupMeta: { flexDirection: "row", gap: 16 },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  metaText: { fontFamily: "Inter_400Regular", fontSize: 13 },
  groupActions: { flexDirection: "row", gap: 10 },
  joinBtn: { flex: 1, height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  joinBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
  viewBtn: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 14, height: 40, borderRadius: 10, borderWidth: 1 },
  viewBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
});
