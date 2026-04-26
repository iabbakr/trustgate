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
  arrayUnion,
  arrayRemove,
  Unsubscribe,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { UserProfile } from "@/store/useAuthStore";

export type GroupScope = "all" | "state" | "city" | "area";

export type Group = {
  id: string;
  name: string;
  description: string;
  scope: GroupScope;
  targetState?: string;
  targetCity?: string;
  targetArea?: string;
  memberCount: number;
  members: string[];
  createdBy: string;
  createdAt: number;
  imageUrl?: string;
};

export type GroupPost = {
  id: string;
  groupId: string;
  authorId: string;
  authorName: string;
  authorShop: string;
  text: string;
  imageUrl?: string;
  createdAt: number;
  likes: string[];
};

export function canJoinGroup(group: Group, profile: UserProfile): boolean {
  if (group.scope === "all") return true;
  if (group.scope === "state")
    return profile.state === group.targetState;
  if (group.scope === "city")
    return (
      profile.state === group.targetState &&
      profile.city === group.targetCity
    );
  if (group.scope === "area")
    return (
      profile.state === group.targetState &&
      profile.city === group.targetCity &&
      profile.area === group.targetArea
    );
  return false;
}

export async function getAvailableGroups(
  profile: UserProfile
): Promise<Group[]> {
  const snap = await getDocs(collection(db, "groups"));
  const all = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Group));
  return all.filter((g) => canJoinGroup(g, profile));
}

export async function joinGroup(
  groupId: string,
  uid: string
): Promise<void> {
  await updateDoc(doc(db, "groups", groupId), {
    members: arrayUnion(uid),
    memberCount: (await getDoc(doc(db, "groups", groupId))).data()
      ?.memberCount + 1,
  });
}

export async function leaveGroup(
  groupId: string,
  uid: string
): Promise<void> {
  await updateDoc(doc(db, "groups", groupId), {
    members: arrayRemove(uid),
    memberCount: Math.max(
      0,
      ((await getDoc(doc(db, "groups", groupId))).data()?.memberCount ?? 1) - 1
    ),
  });
}

export function subscribeToGroupPosts(
  groupId: string,
  callback: (posts: GroupPost[]) => void
): Unsubscribe {
  const q = query(
    collection(db, "groups", groupId, "posts"),
    orderBy("createdAt", "desc"),
    limit(50)
  );
  return onSnapshot(q, (snap) => {
    callback(
      snap.docs.map((d) => ({ id: d.id, ...d.data() } as GroupPost))
    );
  });
}

export async function createGroupPost(
  groupId: string,
  data: Omit<GroupPost, "id" | "likes">
): Promise<void> {
  await addDoc(collection(db, "groups", groupId, "posts"), {
    ...data,
    likes: [],
  });
}

export async function togglePostLike(
  groupId: string,
  postId: string,
  uid: string,
  liked: boolean
): Promise<void> {
  await updateDoc(doc(db, "groups", groupId, "posts", postId), {
    likes: liked ? arrayUnion(uid) : arrayRemove(uid),
  });
}
