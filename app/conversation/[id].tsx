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
  Image,
  ActivityIndicator,
  Linking,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useAuthStore } from "@/store/useAuthStore";
import {
  subscribeToMessages,
  acceptMessageRequest,
} from "@/services/chatService";
import { followUser } from "@/services/socialService";
import api, { ChatMessage, UploadResult } from "@/lib/api";
import { useColors } from "@/hooks/useColors";

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString("en-NG", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

// ── Message bubble ────────────────────────────────────────────────────────────
function MessageBubble({
  item,
  isOwn,
  c,
}: {
  item: ChatMessage;
  isOwn: boolean;
  c: any;
}) {
  const bg = isOwn ? c.primary : c.card;
  const textColor = isOwn ? "#fff" : c.foreground;
  const timeColor = isOwn ? "rgba(255,255,255,0.65)" : c.mutedForeground;

  return (
    <View
      style={[
        styles.msgWrap,
        { justifyContent: isOwn ? "flex-end" : "flex-start" },
      ]}
    >
      {!isOwn && (
        <View style={[styles.msgAvatar, { backgroundColor: c.accent }]}>
          <Text style={[styles.msgAvatarText, { color: c.primary }]}>
            {(item.senderName || "?").charAt(0).toUpperCase()}
          </Text>
        </View>
      )}

      <View style={[styles.bubble, { backgroundColor: bg, borderColor: bg }]}>
        {/* Image */}
        {item.imageUrl && (
          <TouchableOpacity onPress={() => Linking.openURL(item.imageUrl!)}>
            <Image
              source={{ uri: item.imageUrl }}
              style={styles.bubbleImage}
              resizeMode="cover"
            />
          </TouchableOpacity>
        )}

        {/* Video thumbnail */}
        {item.videoUrl && (
          <TouchableOpacity
            onPress={() => Linking.openURL(item.videoUrl!)}
            style={styles.videoThumb}
          >
            {item.thumbnailUrl ? (
              <Image
                source={{ uri: item.thumbnailUrl }}
                style={StyleSheet.absoluteFill}
                resizeMode="cover"
              />
            ) : (
              <View style={[StyleSheet.absoluteFill, { backgroundColor: "#000" }]} />
            )}
            <View style={styles.playBtn}>
              <Feather name="play" size={24} color="#fff" />
            </View>
          </TouchableOpacity>
        )}

        {/* File */}
        {item.fileUrl && (
          <TouchableOpacity
            onPress={() => Linking.openURL(item.fileUrl!)}
            style={[styles.fileRow, { backgroundColor: isOwn ? "rgba(255,255,255,0.15)" : c.muted }]}
          >
            <Feather
              name="file"
              size={20}
              color={isOwn ? "#fff" : c.primary}
            />
            <Text
              style={[styles.fileName, { color: textColor }]}
              numberOfLines={1}
            >
              {item.fileName || "File"}
            </Text>
            <Feather
              name="download"
              size={16}
              color={isOwn ? "rgba(255,255,255,0.7)" : c.mutedForeground}
            />
          </TouchableOpacity>
        )}

        {/* Text */}
        {item.text ? (
          <Text style={[styles.bubbleText, { color: textColor }]}>
            {item.text}
          </Text>
        ) : null}

        <Text style={[styles.bubbleTime, { color: timeColor }]}>
          {formatTime(item.createdAt)}
        </Text>
      </View>
    </View>
  );
}

// ── Main screen ───────────────────────────────────────────────────────────────
export default function ConversationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { user, profile } = useAuthStore();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [isRequest, setIsRequest] = useState(false);
  const [acceptLoading, setAcceptLoading] = useState(false);
  const [convData, setConvData] = useState<any>(null);
  const [uploading, setUploading] = useState(false);

  // Subscribe to real-time messages via Firestore
  useEffect(() => {
    if (!id) return;
    const unsub = subscribeToMessages(id, (msgs) => {
      setMessages(msgs);
      // Check if this is still a request for the recipient
      // (convData comes from the first messages snapshot metadata)
    });
    return unsub;
  }, [id]);

  // Load conversation metadata once via backend
  useEffect(() => {
    if (!id || !user) return;
    api.chat.getConversations().then((res) => {
      const conv = res.data.find((c: any) => c.id === id);
      if (conv) {
        setConvData(conv);
        setIsRequest(
          conv.isRequest === true && conv.requestBy !== user.uid
        );
      }
    }).catch(() => {});
  }, [id, user]);

  const otherName = convData
    ? (Object.entries(convData.participantNames ?? {}).find(
        ([k]) => k !== user?.uid
      )?.[1] as string) ?? "Dealer"
    : "Dealer";

  // ── Send helpers ────────────────────────────────────────────────────────────

  const doSend = async (payload: {
    text?: string;
    imageUrl?: string;
    videoUrl?: string;
    fileUrl?: string;
    fileType?: "image" | "video" | "file";
    fileName?: string;
    mimeType?: string;
  }) => {
    if (!id) return;
    try {
      await api.chat.sendMessage(id, payload);
    } catch (err: any) {
      Alert.alert("Error", err.message || "Could not send message.");
    }
  };

  const handleSendText = async () => {
    if (!text.trim()) return;
    const t = text.trim();
    setText("");
    await doSend({ text: t });
  };

  const handlePickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission required", "Allow photo access to send images.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });
    if (result.canceled || !result.assets[0]) return;

    setUploading(true);
    try {
      const upload = await api.upload.chatImage(result.assets[0].uri);
      await doSend({
        imageUrl: upload.url,
        fileType: "image",
        mimeType: result.assets[0].type || "image/jpeg",
      });
    } catch (err: any) {
      Alert.alert("Upload failed", err.message);
    } finally {
      setUploading(false);
    }
  };

  const handlePickVideo = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission required", "Allow photo access to send videos.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Videos,
      quality: 0.7,
      videoMaxDuration: 60,
    });
    if (result.canceled || !result.assets[0]) return;

    setUploading(true);
    try {
      const upload = await api.upload.chatVideo(result.assets[0].uri);
      await doSend({
        videoUrl: upload.url,
        fileType: "video",
        fileName: "video.mp4",
        mimeType: result.assets[0].type || "video/mp4",
      });
    } catch (err: any) {
      Alert.alert("Upload failed", err.message);
    } finally {
      setUploading(false);
    }
  };

  const handlePickFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "*/*",
        copyToCacheDirectory: true,
      });
      if (result.canceled || !result.assets[0]) return;

      const asset = result.assets[0];
      setUploading(true);
      const upload = await api.upload.chatFile(asset.uri, asset.name);
      await doSend({
        fileUrl: upload.url,
        fileType: "file",
        fileName: asset.name,
        mimeType: asset.mimeType || "application/octet-stream",
      });
    } catch (err: any) {
      Alert.alert("Upload failed", err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleAttach = () => {
    Alert.alert("Attach", "Choose attachment type", [
      { text: "Photo", onPress: handlePickImage },
      { text: "Video", onPress: handlePickVideo },
      { text: "File / Document", onPress: handlePickFile },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  const handleAcceptRequest = async () => {
    if (!id || !user) return;
    const otherId = messages[messages.length - 1]?.senderId;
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
      {/* Header */}
      <View
        style={[
          styles.header,
          {
            paddingTop: topPad + 16,
            backgroundColor: c.card,
            borderBottomColor: c.border,
          },
        ]}
      >
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={c.foreground} />
        </TouchableOpacity>
        <View style={[styles.avatar, { backgroundColor: c.accent }]}>
          <Text style={[styles.avatarText, { color: c.primary }]}>
            {(otherName || "?").charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.headerInfo}>
          <Text style={[styles.headerName, { color: c.foreground }]}>
            {otherName}
          </Text>
          <Text style={[styles.headerSub, { color: c.mutedForeground }]}>
            Dealer
          </Text>
        </View>
      </View>

      {/* Request banner */}
      {isRequest && (
        <View
          style={[
            styles.requestBanner,
            { backgroundColor: "#fef3c7", borderColor: "#f59e0b" },
          ]}
        >
          <Feather name="user-plus" size={18} color="#d97706" />
          <Text
            style={[styles.requestText, { color: "#92400e" }]}
            numberOfLines={2}
          >
            {otherName} wants to send you a message
          </Text>
          <TouchableOpacity
            onPress={handleAcceptRequest}
            disabled={acceptLoading}
            style={[styles.acceptBtn, { backgroundColor: "#f59e0b" }]}
          >
            <Text style={styles.acceptBtnText}>
              {acceptLoading ? "..." : "Accept"}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Messages */}
      <FlatList
        data={messages}
        keyExtractor={(m) => m.id}
        inverted
        contentContainerStyle={{ padding: 16, paddingBottom: 16 }}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <MessageBubble
            item={item}
            isOwn={item.senderId === user?.uid}
            c={c}
          />
        )}
      />

      {/* Upload progress */}
      {uploading && (
        <View style={[styles.uploadBar, { backgroundColor: c.card }]}>
          <ActivityIndicator size="small" color={c.primary} />
          <Text style={[styles.uploadText, { color: c.mutedForeground }]}>
            Uploading...
          </Text>
        </View>
      )}

      {/* Input bar */}
      <View
        style={[
          styles.inputBar,
          {
            backgroundColor: c.card,
            borderTopColor: c.border,
            paddingBottom:
              insets.bottom + (Platform.OS === "web" ? 34 : 0) + 8,
          },
        ]}
      >
        {/* Attach button */}
        <TouchableOpacity
          onPress={handleAttach}
          style={[styles.attachBtn, { backgroundColor: c.muted }]}
          activeOpacity={0.7}
        >
          <Feather name="paperclip" size={20} color={c.primary} />
        </TouchableOpacity>

        <TextInput
          placeholder="Type a message..."
          placeholderTextColor={c.mutedForeground}
          value={text}
          onChangeText={setText}
          style={[
            styles.input,
            { color: c.foreground, backgroundColor: c.muted },
          ]}
          multiline
          maxLength={1000}
        />

        <TouchableOpacity
          onPress={handleSendText}
          disabled={!text.trim() || uploading}
          style={[
            styles.sendBtn,
            {
              backgroundColor: c.primary,
              opacity: !text.trim() || uploading ? 0.5 : 1,
            },
          ]}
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
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  backBtn: { padding: 4 },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontFamily: "Inter_700Bold", fontSize: 15 },
  headerInfo: { flex: 1 },
  headerName: { fontFamily: "Inter_600SemiBold", fontSize: 15 },
  headerSub: { fontFamily: "Inter_400Regular", fontSize: 12 },
  requestBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    marginHorizontal: 12,
    marginTop: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  requestText: { flex: 1, fontFamily: "Inter_500Medium", fontSize: 13 },
  acceptBtn: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 8 },
  acceptBtnText: { fontFamily: "Inter_700Bold", fontSize: 13, color: "#fff" },
  msgWrap: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    marginBottom: 10,
  },
  msgAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  msgAvatarText: { fontFamily: "Inter_700Bold", fontSize: 12 },
  bubble: {
    maxWidth: "75%",
    borderRadius: 16,
    borderWidth: 1,
    padding: 10,
    gap: 4,
  },
  bubbleImage: {
    width: 220,
    height: 160,
    borderRadius: 10,
    marginBottom: 4,
  },
  videoThumb: {
    width: 220,
    height: 130,
    borderRadius: 10,
    overflow: "hidden",
    marginBottom: 4,
    backgroundColor: "#000",
    alignItems: "center",
    justifyContent: "center",
  },
  playBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
  },
  fileRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    borderRadius: 10,
    marginBottom: 4,
    maxWidth: 220,
  },
  fileName: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    flex: 1,
  },
  bubbleText: { fontFamily: "Inter_400Regular", fontSize: 15, lineHeight: 21 },
  bubbleTime: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    marginTop: 2,
    alignSelf: "flex-end",
  },
  uploadBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  uploadText: { fontFamily: "Inter_400Regular", fontSize: 13 },
  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    paddingHorizontal: 12,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  attachBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  input: {
    flex: 1,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    maxHeight: 100,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
});