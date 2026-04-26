import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Platform,
  Alert,
  ActivityIndicator,
  Image,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useAuthStore } from "@/store/useAuthStore";
import { subscribeToGroupPosts, createGroupPost, togglePostLike, GroupPost } from "@/services/groupService";
import { getOrCreateConversation } from "@/services/chatService";
import { areMutualFollowers } from "@/services/socialService";
import { useColors } from "@/hooks/useColors";
import colors from "@/constants/colors";

function formatTime(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" });
}

export default function GroupDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { user, profile } = useAuthStore();
  const [posts, setPosts] = useState<GroupPost[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!id) return;
    const unsub = subscribeToGroupPosts(id, (data) => {
      setPosts(data);
      setLoading(false);
    });
    return unsub;
  }, [id]);

  const handleSend = async () => {
    if (!text.trim() || !user || !profile || !id) return;
    setSending(true);
    try {
      await createGroupPost(id, {
        groupId: id,
        authorId: user.uid,
        authorName: profile.displayName ?? "User",
        authorShop: profile.shopName ?? "",
        text: text.trim(),
        createdAt: Date.now(),
      });
      setText("");
    } catch {
      Alert.alert("Error", "Could not send message.");
    }
    setSending(false);
  };

  const handleLike = async (post: GroupPost) => {
    if (!user || !id) return;
    const liked = !post.likes.includes(user.uid);
    await togglePostLike(id, post.id, user.uid, liked);
  };

  const handleMessageAuthor = async (post: GroupPost) => {
    if (!user || !profile) return;
    if (post.authorId === user.uid) return;
    try {
      const isMutual = await areMutualFollowers(user.uid, post.authorId);
      const { id: convId } = await getOrCreateConversation(
        user.uid,
        profile.displayName ?? "You",
        post.authorId,
        post.authorName,
        isMutual
      );
      router.push(`/conversation/${convId}`);
    } catch {
      Alert.alert("Error", "Could not start conversation.");
    }
  };

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: c.background }]}
      behavior="padding"
      keyboardVerticalOffset={0}
    >
      <View style={[styles.header, { paddingTop: topPad + 16, backgroundColor: c.card, borderBottomColor: c.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={c.foreground} />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={[styles.headerTitle, { color: c.foreground }]}>Group Feed</Text>
          <Text style={[styles.headerSub, { color: c.mutedForeground }]}>{posts.length} posts</Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={c.primary} size="large" />
        </View>
      ) : (
        <FlatList
          data={posts}
          keyExtractor={(p) => p.id}
          inverted
          contentContainerStyle={{ padding: 16, paddingBottom: 16 }}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Feather name="image" size={40} color={c.mutedForeground} />
              <Text style={[styles.emptyText, { color: c.mutedForeground }]}>
                No posts yet. Share a product!
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const isOwn = item.authorId === user?.uid;
            const liked = user ? item.likes.includes(user.uid) : false;
            return (
              <View style={[styles.post, { backgroundColor: c.card, borderColor: c.border }]}>
                <View style={styles.postHeader}>
                  <View style={[styles.postAvatar, { backgroundColor: c.accent }]}>
                    <Text style={[styles.postInitial, { color: c.primary }]}>
                      {(item.authorName || "?").charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.postMeta}>
                    <Text style={[styles.postAuthor, { color: c.foreground }]}>{item.authorName}</Text>
                    <Text style={[styles.postShop, { color: c.mutedForeground }]}>{item.authorShop} · {formatTime(item.createdAt)}</Text>
                  </View>
                  {!isOwn && (
                    <TouchableOpacity
                      onPress={() => {
                        Alert.alert("Message " + item.authorName, "", [
                          { text: "Cancel" },
                          { text: "Send Message", onPress: () => handleMessageAuthor(item) },
                        ]);
                      }}
                      style={[styles.msgBtn, { backgroundColor: c.accent }]}
                    >
                      <Feather name="message-circle" size={16} color={c.primary} />
                    </TouchableOpacity>
                  )}
                </View>
                <Text style={[styles.postText, { color: c.foreground }]}>{item.text}</Text>
                {item.imageUrl && (
                  <Image source={{ uri: item.imageUrl }} style={styles.postImage} resizeMode="cover" />
                )}
                <View style={styles.postActions}>
                  <TouchableOpacity onPress={() => handleLike(item)} style={styles.actionBtn}>
                    <Feather name="heart" size={18} color={liked ? "#dc2626" : c.mutedForeground} />
                    <Text style={[styles.actionCount, { color: liked ? "#dc2626" : c.mutedForeground }]}>
                      {item.likes.length}
                    </Text>
                  </TouchableOpacity>
                  {!isOwn && (
                    <TouchableOpacity onPress={() => handleMessageAuthor(item)} style={styles.actionBtn}>
                      <Feather name="message-circle" size={18} color={c.mutedForeground} />
                      <Text style={[styles.actionCount, { color: c.mutedForeground }]}>Message</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          }}
        />
      )}

      <View style={[styles.inputBar, { backgroundColor: c.card, borderTopColor: c.border, paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 8 }]}>
        <TextInput
          placeholder="Share a product or update..."
          placeholderTextColor={c.mutedForeground}
          value={text}
          onChangeText={setText}
          style={[styles.input, { color: c.foreground, backgroundColor: c.muted }]}
          multiline
          maxLength={500}
        />
        <TouchableOpacity
          onPress={handleSend}
          disabled={!text.trim() || sending}
          style={[styles.sendBtn, { backgroundColor: c.primary, opacity: !text.trim() || sending ? 0.5 : 1 }]}
          activeOpacity={0.8}
        >
          <Feather name="send" size={18} color="#fff" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1 },
  backBtn: { padding: 4 },
  headerInfo: {},
  headerTitle: { fontFamily: "Inter_700Bold", fontSize: 18 },
  headerSub: { fontFamily: "Inter_400Regular", fontSize: 13 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  empty: { alignItems: "center", gap: 10, paddingVertical: 60 },
  emptyText: { fontFamily: "Inter_400Regular", fontSize: 14 },
  post: { borderRadius: 14, borderWidth: 1, padding: 14, marginBottom: 12, gap: 10 },
  postHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  postAvatar: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  postInitial: { fontFamily: "Inter_700Bold", fontSize: 16 },
  postMeta: { flex: 1 },
  postAuthor: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
  postShop: { fontFamily: "Inter_400Regular", fontSize: 12 },
  msgBtn: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  postText: { fontFamily: "Inter_400Regular", fontSize: 15, lineHeight: 22 },
  postImage: { width: "100%", height: 220, borderRadius: 10 },
  postActions: { flexDirection: "row", gap: 20 },
  actionBtn: { flexDirection: "row", alignItems: "center", gap: 6 },
  actionCount: { fontFamily: "Inter_500Medium", fontSize: 13 },
  inputBar: { flexDirection: "row", alignItems: "flex-end", gap: 10, paddingHorizontal: 14, paddingTop: 10, borderTopWidth: 1 },
  input: { flex: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, fontFamily: "Inter_400Regular", fontSize: 15, maxHeight: 100 },
  sendBtn: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
});
