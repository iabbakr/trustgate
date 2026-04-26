import {
  doc,
  getDoc,
  updateDoc,
  arrayUnion,
  arrayRemove,
  setDoc,
  deleteDoc,
  collection,
  query,
  where,
  getDocs,
  addDoc,
  orderBy,
  limit,
} from "firebase/firestore";
import { db } from "@/lib/firebase";

export async function followUser(
  followerId: string,
  followingId: string
): Promise<void> {
  await setDoc(doc(db, "follows", `${followerId}_${followingId}`), {
    followerId,
    followingId,
    createdAt: Date.now(),
  });
  await updateDoc(doc(db, "users", followerId), {
    followingCount: (await getDoc(doc(db, "users", followerId))).data()
      ?.followingCount + 1,
  });
  await updateDoc(doc(db, "users", followingId), {
    followerCount: (await getDoc(doc(db, "users", followingId))).data()
      ?.followerCount + 1,
  });
}

export async function unfollowUser(
  followerId: string,
  followingId: string
): Promise<void> {
  await deleteDoc(doc(db, "follows", `${followerId}_${followingId}`));
  await updateDoc(doc(db, "users", followerId), {
    followingCount: Math.max(
      0,
      ((await getDoc(doc(db, "users", followerId))).data()?.followingCount ??
        1) - 1
    ),
  });
  await updateDoc(doc(db, "users", followingId), {
    followerCount: Math.max(
      0,
      ((await getDoc(doc(db, "users", followingId))).data()?.followerCount ??
        1) - 1
    ),
  });
}

export async function isFollowing(
  followerId: string,
  followingId: string
): Promise<boolean> {
  const snap = await getDoc(
    doc(db, "follows", `${followerId}_${followingId}`)
  );
  return snap.exists();
}

export async function areMutualFollowers(
  uid1: string,
  uid2: string
): Promise<boolean> {
  const [f1, f2] = await Promise.all([
    isFollowing(uid1, uid2),
    isFollowing(uid2, uid1),
  ]);
  return f1 && f2;
}

export type Rating = {
  id: string;
  raterId: string;
  raterName: string;
  ratedId: string;
  score: number;
  transactionId: string;
  createdAt: number;
};

export async function submitRating(
  raterId: string,
  raterName: string,
  ratedId: string,
  score: number,
  transactionId: string
): Promise<void> {
  const ratingData: Omit<Rating, "id"> = {
    raterId,
    raterName,
    ratedId,
    score,
    transactionId,
    createdAt: Date.now(),
  };
  await addDoc(collection(db, "ratings"), ratingData);

  const userSnap = await getDoc(doc(db, "users", ratedId));
  const userData = userSnap.data();
  if (!userData) return;

  const oldCount = userData.ratingCount ?? 0;
  const oldRating = userData.rating ?? 0;
  const newCount = oldCount + 1;
  const newRating = (oldRating * oldCount + score) / newCount;
  const isBad = score <= 2;
  const badRatingCount = (userData.badRatingCount ?? 0) + (isBad ? 1 : 0);
  const isFlagged = badRatingCount >= 3;

  const trustBonus = score >= 4 ? 2 : score <= 2 ? -5 : 0;
  const newTrust = Math.max(0, Math.min(100, (userData.trustScore ?? 50) + trustBonus));

  await updateDoc(doc(db, "users", ratedId), {
    rating: newRating,
    ratingCount: newCount,
    badRatingCount,
    isFlagged,
    trustScore: newTrust,
    status: isFlagged ? "suspended" : userData.status,
  });
}

export async function getPublicProfile(uid: string) {
  const snap = await getDoc(doc(db, "users", uid));
  if (!snap.exists()) return null;
  return snap.data();
}
