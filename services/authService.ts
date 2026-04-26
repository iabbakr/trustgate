import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  signOut,
  GoogleAuthProvider,
  signInWithCredential,
  updateProfile,
  User,
} from "firebase/auth";
import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  collection,
  query,
  where,
  getDocs,
  serverTimestamp,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { UserProfile } from "@/store/useAuthStore";

function generateReferralCode(length = 8): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export async function registerWithEmail(
  email: string,
  password: string,
  displayName: string
): Promise<User> {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(cred.user, { displayName });
  await sendEmailVerification(cred.user);
  return cred.user;
}

export async function loginWithEmail(
  email: string,
  password: string
): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return cred.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function createUserProfile(
  uid: string,
  data: Partial<UserProfile>
): Promise<void> {
  const referralCode = generateReferralCode();
  const profile: UserProfile = {
    uid,
    email: data.email ?? null,
    displayName: data.displayName ?? null,
    phoneNumber: data.phoneNumber ?? null,
    photoURL: data.photoURL ?? null,
    role: "user",
    status: "pending",
    emailVerified: false,
    phoneVerified: false,
    kycStatus: "none",
    trustScore: 50,
    rating: 0,
    ratingCount: 0,
    badRatingCount: 0,
    isFlagged: false,
    shopName: data.shopName ?? null,
    shopNumber: data.shopNumber ?? null,
    state: data.state ?? null,
    city: data.city ?? null,
    area: data.area ?? null,
    nin: null,
    bvn: null,
    referralCode,
    referredBy: data.referredBy ?? null,
    followerCount: 0,
    followingCount: 0,
    createdAt: Date.now(),
    ...data,
  };
  await setDoc(doc(db, "users", uid), profile);
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const snap = await getDoc(doc(db, "users", uid));
  if (!snap.exists()) return null;
  return snap.data() as UserProfile;
}

export async function updateUserProfile(
  uid: string,
  data: Partial<UserProfile>
): Promise<void> {
  await updateDoc(doc(db, "users", uid), data as Record<string, unknown>);
}

export async function isNINAlreadyUsed(nin: string): Promise<boolean> {
  const q = query(collection(db, "users"), where("nin", "==", nin));
  const snap = await getDocs(q);
  return !snap.empty;
}

export async function isBVNAlreadyUsed(bvn: string): Promise<boolean> {
  const q = query(collection(db, "users"), where("bvn", "==", bvn));
  const snap = await getDocs(q);
  return !snap.empty;
}

export async function validateReferralCode(
  code: string
): Promise<UserProfile | null> {
  const q = query(collection(db, "users"), where("referralCode", "==", code));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  return snap.docs[0].data() as UserProfile;
}

export async function checkBannedNIN(nin: string): Promise<boolean> {
  const snap = await getDoc(doc(db, "bannedNIN", nin));
  return snap.exists();
}

export async function checkBannedBVN(bvn: string): Promise<boolean> {
  const snap = await getDoc(doc(db, "bannedBVN", bvn));
  return snap.exists();
}
