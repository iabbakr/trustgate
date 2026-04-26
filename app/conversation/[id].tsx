import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Platform,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useAuthStore } from "@/store/useAuthStore";
import {
  subscribeToMessages,
  sendMessage,
  acceptMessageRequest,
  Message,
} from "@/services/chatService";
import { followUser } from "@/services/socialService";
import { useColors } from "@/hooks/useColors";

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" });
}

export default function ConversationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { user, profile } = useAuthStore();
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [isRequest, setIsRequest] = useState(false);
  const [acceptLoading, setAcceptLoading] = useState(false);
  const [convData, setConvData] = useState<any>(null);

  useEffect(() => {
    if (!id) return;
    const unsub = subscribeToMessages(id, setMessages);
    return unsub;
  }, [id]);

  const otherName = convData
    ? Object.entries(convData.participantNames ?? {}).find(([k]) => k !== user?.uid)?.[1] as string
    : "Dealer";

  const handleSend = async () => {
    if (!text.trim() || !user || !profile || !id) return;
    try {
      await sendMessage(id, user.uid, profile.displayName ?? "User", text.trim());
      setText("");
    } catch {
      Alert.alert("Error", "Could not send message.");
    }
  };

  const handleAcceptRequest = async () => {
    if (!id || !user || !profile) return;
    const otherId = messages[0]?.senderId;
    if (!otherId) return;
    setAcceptLoading(true);
    try {
      await acceptMessageRequest(id);
      await Promise.all([
        followUser(user.uid, otherId),
        followUser(otherId, user.uid),
      ]);
      setIsRequest(false);
    } catch {
      Alert.alert("Error", "Could not accept request.");
    }
    setAcceptLoading(false);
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
        <View style={[styles.avatar, { backgroundColor: c.accent }]}>
          <Text style={[styles.avatarText, { color: c.primary }]}>
            {(String(otherName) || "?").charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.headerInfo}>
          <Text style={[styles.headerName, { color: c.foreground }]}>{String(otherName)}</Text>
          <Text style={[styles.headerSub, { color: c.mutedForeground }]}>Dealer</Text>
        </View>
      </View>

      {isRequest && (
        <View style={[styles.requestBanner, { backgroundColor: c.goldLight, borderColor: c.gold }]}>
          <Feather name="user-plus" size={18} color={c.gold} />
          <Text style={[styles.requestText, { color: "#92400e" }]} numberOfLines={2}>
            {String(otherName)} wants to send you a message
          </Text>
          <TouchableOpacity
            onPress={handleAcceptRequest}
            disabled={acceptLoading}
            style={[styles.acceptBtn, { backgroundColor: c.gold }]}
          >
            <Text style={styles.acceptBtnText}>{acceptLoading ? "..." : "Accept"}</Text>
          </TouchableOpacity>
        </View>
      )}

      <FlatList
        data={messages}
        keyExtractor={(m) => m.id}
        inverted
        contentContainerStyle={{ padding: 16, paddingBottom: 16 }}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const isOwn = item.senderId === user?.uid;
          return (
            <View style={[styles.msgWrap, { justifyContent: isOwn ? "flex-end" : "flex-start" }]}>
              {!isOwn && (
                <View style={[styles.msgAvatar, { backgroundColor: c.accent }]}>
                  <Text style={[styles.msgAvatarText, { color: c.primary }]}>
                    {(item.senderName || "?").charAt(0).toUpperCase()}
                  </Text>
                </View>
              )}
              <View
                style={[
                  styles.bubble,
                  {
                    backgroundColor: isOwn ? c.primary : c.card,
                    borderColor: isOwn ? c.primary : c.border,
                  },
                ]}
              >
                <Text style={[styles.bubbleText, { color: isOwn ? "#fff" : c.foreground }]}>
                  {item.text}
                </Text>
                <Text style={[styles.bubbleTime, { color: isOwn ? "rgba(255,255,255,0.65)" : c.mutedForeground }]}>
                  {formatTime(item.createdAt)}
                </Text>
              </View>
            </View>
          );
        }}
      />

      <View style={[styles.inputBar, { backgroundColor: c.card, borderTopColor: c.border, paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 8 }]}>
        <TextInput
          placeholder="Type a message..."
          placeholderTextColor={c.mutedForeground}
          value={text}
          onChangeText={setText}
          style={[styles.input, { color: c.foreground, backgroundColor: c.muted }]}
          multiline
          maxLength={1000}
        />
        <TouchableOpacity
          onPress={handleSend}
          disabled={!text.trim()}
          style={[styles.sendBtn, { backgroundColor: c.primary, opacity: !text.trim() ? 0.5 : 1 }]}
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
  header: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1 },
  backBtn: { padding: 4 },
  avatar: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center" },
  avatarText: { fontFamily: "Inter_700Bold", fontSize: 15 },
  headerInfo: { flex: 1 },
  headerName: { fontFamily: "Inter_600SemiBold", fontSize: 15 },
  headerSub: { fontFamily: "Inter_400Regular", fontSize: 12 },
  requestBanner: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, marginHorizontal: 12, marginTop: 8, borderRadius: 12, borderWidth: 1 },
  requestText: { flex: 1, fontFamily: "Inter_500Medium", fontSize: 13 },
  acceptBtn: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 8 },
  acceptBtnText: { fontFamily: "Inter_700Bold", fontSize: 13, color: "#fff" },
  msgWrap: { flexDirection: "row", alignItems: "flex-end", gap: 8, marginBottom: 10 },
  msgAvatar: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  msgAvatarText: { fontFamily: "Inter_700Bold", fontSize: 12 },
  bubble: { maxWidth: "75%", borderRadius: 16, borderWidth: 1, padding: 12 },
  bubbleText: { fontFamily: "Inter_400Regular", fontSize: 15, lineHeight: 21 },
  bubbleTime: { fontFamily: "Inter_400Regular", fontSize: 11, marginTop: 4, alignSelf: "flex-end" },
  inputBar: { flexDirection: "row", alignItems: "flex-end", gap: 10, paddingHorizontal: 14, paddingTop: 10, borderTopWidth: 1 },
  input: { flex: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, fontFamily: "Inter_400Regular", fontSize: 15, maxHeight: 100 },
  sendBtn: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
});
