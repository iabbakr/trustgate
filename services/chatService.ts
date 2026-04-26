import {
  collection,
  doc,
  addDoc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  updateDoc,
  serverTimestamp,
  or,
  Unsubscribe,
  setDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";

export type Message = {
  id: string;
  senderId: string;
  senderName: string;
  text?: string;
  imageUrl?: string;
  createdAt: number;
  isRequest?: boolean;
  requestAccepted?: boolean;
};

export type Conversation = {
  id: string;
  participants: string[];
  participantNames: Record<string, string>;
  lastMessage: string;
  lastMessageAt: number;
  isRequest: boolean;
  requestBy?: string;
  requestAccepted?: boolean;
  unread: Record<string, number>;
};

export function getConversationId(uid1: string, uid2: string): string {
  return [uid1, uid2].sort().join("_");
}

export async function getOrCreateConversation(
  uid1: string,
  name1: string,
  uid2: string,
  name2: string,
  isFollowing: boolean
): Promise<{ id: string; isNew: boolean }> {
  const convId = getConversationId(uid1, uid2);
  const ref = doc(db, "conversations", convId);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    return { id: convId, isNew: false };
  }
  const conv: Omit<Conversation, "id"> = {
    participants: [uid1, uid2],
    participantNames: { [uid1]: name1, [uid2]: name2 },
    lastMessage: "",
    lastMessageAt: Date.now(),
    isRequest: !isFollowing,
    requestBy: !isFollowing ? uid1 : undefined,
    requestAccepted: isFollowing,
    unread: { [uid1]: 0, [uid2]: 0 },
  };
  await setDoc(ref, conv);
  return { id: convId, isNew: true };
}

export async function sendMessage(
  convId: string,
  senderId: string,
  senderName: string,
  text: string,
  imageUrl?: string
): Promise<void> {
  const msg: Omit<Message, "id"> = {
    senderId,
    senderName,
    text,
    imageUrl,
    createdAt: Date.now(),
  };
  await addDoc(collection(db, "conversations", convId, "messages"), msg);
  await updateDoc(doc(db, "conversations", convId), {
    lastMessage: text || "Image",
    lastMessageAt: Date.now(),
  } as Record<string, unknown>);
}

export function subscribeToMessages(
  convId: string,
  callback: (messages: Message[]) => void
): Unsubscribe {
  const q = query(
    collection(db, "conversations", convId, "messages"),
    orderBy("createdAt", "desc"),
    limit(100)
  );
  return onSnapshot(q, (snap) => {
    const msgs = snap.docs.map(
      (d) => ({ id: d.id, ...d.data() } as Message)
    );
    callback(msgs);
  });
}

export function subscribeToConversations(
  uid: string,
  callback: (convs: Conversation[]) => void
): Unsubscribe {
  const q = query(
    collection(db, "conversations"),
    where("participants", "array-contains", uid),
    orderBy("lastMessageAt", "desc"),
    limit(50)
  );
  return onSnapshot(q, (snap) => {
    const convs = snap.docs.map(
      (d) => ({ id: d.id, ...d.data() } as Conversation)
    );
    callback(convs);
  });
}

export async function acceptMessageRequest(convId: string): Promise<void> {
  await updateDoc(doc(db, "conversations", convId), {
    isRequest: false,
    requestAccepted: true,
  } as Record<string, unknown>);
}
