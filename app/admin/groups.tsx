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
import { collection, getDocs, doc, deleteDoc, addDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuthStore } from "@/store/useAuthStore";
import { Group } from "@/services/groupService";
import { useColors } from "@/hooks/useColors";

export default function AdminGroupsScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { profile } = useAuthStore();
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newScope, setNewScope] = useState<"all" | "state" | "city" | "area">("all");
  const [showForm, setShowForm] = useState(false);

  if (profile?.role !== "admin") {
    return (
      <View style={[styles.center, { backgroundColor: c.background }]}>
        <Feather name="lock" size={40} color={c.mutedForeground} />
        <Text style={[styles.denied, { color: c.mutedForeground }]}>Admin access only</Text>
      </View>
    );
  }

  const load = async () => {
    const snap = await getDocs(collection(db, "groups"));
    setGroups(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Group)));
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async () => {
    if (!newName.trim() || !newDesc.trim() || !profile) return;
    setCreating(true);
    try {
      await addDoc(collection(db, "groups"), {
        name: newName.trim(),
        description: newDesc.trim(),
        scope: newScope,
        members: [],
        memberCount: 0,
        createdBy: profile.uid,
        createdAt: Date.now(),
      });
      setNewName(""); setNewDesc(""); setShowForm(false);
      await load();
    } catch {
      Alert.alert("Error", "Could not create group.");
    }
    setCreating(false);
  };

  const handleDelete = (group: Group) => {
    Alert.alert("Delete Group", `Delete "${group.name}"? This is permanent.`, [
      { text: "Cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteDoc(doc(db, "groups", group.id));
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
        <Text style={[styles.headerTitle, { color: c.foreground }]}>Manage Groups ({groups.length})</Text>
        <TouchableOpacity onPress={() => setShowForm(!showForm)} style={[styles.addBtn, { backgroundColor: c.primary }]}>
          <Feather name="plus" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      {showForm && (
        <View style={[styles.form, { backgroundColor: c.card, borderBottomColor: c.border }]}>
          <TextInput
            placeholder="Group name"
            placeholderTextColor={c.mutedForeground}
            value={newName}
            onChangeText={setNewName}
            style={[styles.formInput, { color: c.foreground, backgroundColor: c.muted, borderColor: c.border }]}
          />
          <TextInput
            placeholder="Description"
            placeholderTextColor={c.mutedForeground}
            value={newDesc}
            onChangeText={setNewDesc}
            style={[styles.formInput, { color: c.foreground, backgroundColor: c.muted, borderColor: c.border }]}
          />
          <View style={styles.scopeRow}>
            {(["all", "state", "city", "area"] as const).map((s) => (
              <TouchableOpacity
                key={s}
                onPress={() => setNewScope(s)}
                style={[styles.scopeBtn, { backgroundColor: newScope === s ? c.primary : c.muted }]}
              >
                <Text style={{ color: newScope === s ? "#fff" : c.mutedForeground, fontFamily: "Inter_500Medium", fontSize: 12 }}>
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity
            onPress={handleCreate}
            disabled={creating || !newName.trim()}
            style={[styles.createBtn, { backgroundColor: c.primary, opacity: !newName.trim() ? 0.5 : 1 }]}
          >
            <Text style={{ color: "#fff", fontFamily: "Inter_700Bold", fontSize: 15 }}>
              {creating ? "Creating..." : "Create Group"}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={c.primary} size="large" />
        </View>
      ) : (
        <FlatList
          data={groups}
          keyExtractor={(g) => g.id}
          contentContainerStyle={{ padding: 12, paddingBottom: insets.bottom + 40, gap: 10 }}
          renderItem={({ item }) => (
            <View style={[styles.groupCard, { backgroundColor: c.card, borderColor: c.border }]}>
              <View style={styles.groupInfo}>
                <Text style={[styles.groupName, { color: c.foreground }]}>{item.name}</Text>
                <Text style={[styles.groupDesc, { color: c.mutedForeground }]} numberOfLines={2}>{item.description}</Text>
                <View style={styles.groupMeta}>
                  <View style={[styles.scopeTag, { backgroundColor: c.accent }]}>
                    <Text style={[styles.scopeTagText, { color: c.primary }]}>{item.scope}</Text>
                  </View>
                  <Text style={[styles.memberCount, { color: c.mutedForeground }]}>
                    <Feather name="users" size={12} /> {item.memberCount} members
                  </Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => handleDelete(item)} style={styles.deleteBtn}>
                <Feather name="trash-2" size={18} color="#dc2626" />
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
  header: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1 },
  backBtn: { padding: 4 },
  headerTitle: { flex: 1, fontFamily: "Inter_700Bold", fontSize: 18 },
  addBtn: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  form: { padding: 16, gap: 10, borderBottomWidth: 1 },
  formInput: { borderRadius: 10, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 10, fontFamily: "Inter_400Regular", fontSize: 14 },
  scopeRow: { flexDirection: "row", gap: 8 },
  scopeBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  createBtn: { paddingVertical: 12, borderRadius: 10, alignItems: "center" },
  groupCard: { flexDirection: "row", alignItems: "center", borderRadius: 14, borderWidth: 1, padding: 14, gap: 12 },
  groupInfo: { flex: 1, gap: 4 },
  groupName: { fontFamily: "Inter_700Bold", fontSize: 15 },
  groupDesc: { fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 18 },
  groupMeta: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 4 },
  scopeTag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  scopeTagText: { fontFamily: "Inter_600SemiBold", fontSize: 11 },
  memberCount: { fontFamily: "Inter_400Regular", fontSize: 12 },
  deleteBtn: { padding: 8 },
});
