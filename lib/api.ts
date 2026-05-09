/**
 * lib/api.ts — TrustGate unified API client
 */

import { auth } from "@/lib/firebase";

const BASE_URL =
  (process.env.EXPO_PUBLIC_API_BASE_URL || "http://localhost:5001") + "/api/v1";

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE" | "PUT";
  body?: object;
  params?: Record<string, string | number | boolean | undefined>;
  skipAuth?: boolean;
}

async function getToken(): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new ApiError("Not authenticated", 401);
  return user.getIdToken();
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, params, skipAuth = false } = options;

  let url = `${BASE_URL}${path}`;
  if (params) {
    const filtered = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== undefined)
    ) as Record<string, string>;
    const qs = new URLSearchParams(filtered).toString();
    if (qs) url += `?${qs}`;
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };

  if (!skipAuth) {
    const token = await getToken();
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  let data: any;
  try {
    data = await res.json();
  } catch {
    throw new ApiError("Invalid server response", res.status);
  }

  if (!res.ok) {
    throw new ApiError(data?.error || "Request failed", res.status, data?.code);
  }

  return data as T;
}

async function uploadFile(
  path: string,
  fileUri: string,
  fieldName = "image",
  extraFields?: Record<string, string>
): Promise<{ url: string }> {
  const token = await getToken();
  const uriParts = fileUri.split(".");
  const fileType = uriParts[uriParts.length - 1];

  const formData = new FormData();
  formData.append(fieldName, { uri: fileUri, name: `upload.${fileType}`, type: `image/${fileType}` } as any);

  if (extraFields) {
    Object.entries(extraFields).forEach(([k, v]) => formData.append(k, v));
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });

  const data = await res.json();
  if (!res.ok) throw new ApiError(data?.error || "Upload failed", res.status);
  return data.data;
}

export async function checkBackendHealth(): Promise<{
  healthy: boolean;
  status?: string;
  uptime?: number;
  version?: string;
  env?: string;
  services?: { firebase: string; redis: string };
}> {
  try {
    const baseUrl = process.env.EXPO_PUBLIC_API_BASE_URL || "http://localhost:5000";
    const res = await fetch(`${baseUrl}/health`, { signal: AbortSignal.timeout(8000) });
    const data = await res.json();
    return {
      healthy: res.ok && data.status !== "degraded",
      status: data.status,
      uptime: data.uptime,
      version: data.version,
      env: data.env,
      services: data.services,
    };
  } catch {
    return { healthy: false };
  }
}

// ── Domain types ──────────────────────────────────────────────────────────────

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  phoneNumber: string | null;
  photoURL: string | null;
  role: "user" | "admin";
  status: "pending" | "active" | "suspended" | "banned";
  emailVerified: boolean;
  kycStatus: "none" | "pending" | "verified" | "rejected";
  trustScore: number;
  rating: number;
  ratingCount: number;
  badRatingCount: number;
  isFlagged: boolean;
  shopName: string | null;
  shopNumber: string | null;
  state: string | null;
  city: string | null;
  area: string | null;
  nin: string | null;
  bvn: string | null;
  referralCode: string;
  referredBy: string | null;
  followerCount: number;
  followingCount: number;
  createdAt: number;
}

export interface DeviceRecord {
  id: string;
  imei?: string;
  serialNumber?: string;
  brand: string;
  model: string;
  color?: string;
  status: "clean" | "stolen" | "flagged";
  reportedBy: string;
  reporterName: string;
  reportedAt: number;
  description: string;
}

export interface TransactionRecord {
  id: string;
  ownerId: string;
  ownerName: string;
  ownerShop: string;
  ownerPhone?: string;
  collectorId: string;
  collectorName: string;
  collectorShop: string;
  collectorPhone?: string;
  deviceImei: string;
  deviceModel: string;
  deviceBrand: string;
  assignedPrice: number;
  status: "assigned" | "returned" | "paid" | "theft";
  assignedAt: number;
  resolvedAt?: number;
  notes?: string;
  agreementAccepted: boolean;
}

// ── FIX 1: thumbnailUrl added to ChatMessage ──────────────────────────────────
export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text?: string;
  imageUrl?: string;
  videoUrl?: string;
  fileUrl?: string;
  fileType?: "image" | "video" | "file";
  fileName?: string;
  mimeType?: string;
  thumbnailUrl?: string;   // ✅ was missing — caused ts(2339)
  createdAt: number;
}

export interface Conversation {
  id: string;
  participants: string[];
  participantNames: Record<string, string>;
  lastMessage: string;
  lastMessageAt: number;
  isRequest: boolean;
  requestBy?: string;
  requestAccepted?: boolean;
  unread: Record<string, number>;
}

export interface Group {
  id: string;
  name: string;
  description: string;
  scope: "all" | "state" | "city" | "area";
  targetState?: string;
  targetCity?: string;
  targetArea?: string;
  memberCount: number;
  members: string[];
  createdBy: string;
  createdAt: number;
}

export interface GroupPost {
  id: string;
  groupId: string;
  authorId: string;
  authorName: string;
  authorShop: string;
  text: string;
  imageUrl?: string;
  createdAt: number;
  likes: string[];
}

export interface Notification {
  id: string;
  type: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: number;
  data?: Record<string, any>;
}

export interface UploadResult {
  url: string;
  type?: "image" | "video" | "file";
  name?: string;
  mimeType?: string;
  width?: number;
  height?: number;
  duration?: number;
  thumbnailUrl?: string;
  size?: number;
}

async function uploadMedia(path: string, fileUri: string, fieldName: string): Promise<UploadResult> {
  const token = await getToken();
  const uriParts = fileUri.split(".");
  const ext = uriParts[uriParts.length - 1].toLowerCase();

  const mimeMap: Record<string, string> = {
    jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png",
    gif: "image/gif", mp4: "video/mp4", mov: "video/quicktime",
    pdf: "application/pdf",
  };
  const mime = mimeMap[ext] || "application/octet-stream";

  const formData = new FormData();
  formData.append(fieldName, { uri: fileUri, name: `upload.${ext}`, type: mime } as any);

  const res = await fetch(`${BASE_URL}${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });

  const data = await res.json();
  if (!res.ok) throw new ApiError(data?.error || "Upload failed", res.status);
  return data.data;
}

// ── API object ────────────────────────────────────────────────────────────────

const api = {
  auth: {
    register: (data: {
      email: string; displayName: string; phoneNumber: string;
      state: string; city: string; area: string;
      shopName: string; shopNumber?: string; referredBy?: string;
    }) => request<{ success: boolean; data: UserProfile }>("/auth/register", { method: "POST", body: data }),

    me: () => request<{ success: boolean; data: UserProfile }>("/auth/me"),

    // ── FIX 2: referrer typed as Partial<UserProfile> | null — use ?? null at call sites ──
    validateReferral: (code: string) =>
      request<{ success: boolean; valid: boolean; referrer?: Partial<UserProfile> | null }>(
        `/auth/referral/${code}`,
        { skipAuth: true }
      ),
  },

  users: {
    getProfile: (uid: string) =>
      request<{ success: boolean; data: UserProfile }>(`/users/${uid}`),

    updateProfile: (data: Partial<{
      displayName: string; phoneNumber: string; shopName: string;
      shopNumber: string; state: string; city: string; area: string;
    }>) => request<{ success: boolean; data: UserProfile }>("/users", { method: "PATCH", body: data }),

    search: (q: string) =>
      request<{ success: boolean; data: UserProfile[] }>("/users/search", { params: { q } }),

    nearby: () =>
      request<{ success: boolean; data: UserProfile[] }>("/users/nearby"),

    submitRating: (data: { ratedId: string; score: number; transactionId: string; comment?: string }) =>
      request<{ success: boolean; data: any }>("/users/rate", { method: "POST", body: data }),
  },

  kyc: {
    getStatus: () =>
      request<{ success: boolean; data: { kycStatus: string; nin: string | null; bvn: string | null } }>("/kyc/status"),

    submit: (data: { nin: string; bvn: string }) =>
      request<{ success: boolean; message: string }>("/kyc/submit", { method: "POST", body: data }),

    uploadDocument: (fileUri: string, type: "nin" | "bvn" | "id") =>
      uploadFile(`/kyc/document?type=${type}`, fileUri, "document"),
  },

  devices: {
    check: (params: { imei?: string; serialNumber?: string }) =>
      request<{ success: boolean; data: DeviceRecord | null; status: string }>("/devices/check", { params }),

    report: (data: {
      imei?: string; serialNumber?: string; brand: string;
      model: string; color?: string; description: string;
    }) => request<{ success: boolean; data: DeviceRecord }>("/devices/report", { method: "POST", body: data }),
  },

  transactions: {
    create: (data: {
      collectorId: string; deviceImei: string; deviceModel: string;
      deviceBrand: string; assignedPrice: number; notes?: string; agreementAccepted: true;
    }) => request<{ success: boolean; data: TransactionRecord }>("/transactions", { method: "POST", body: data }),

    mine: () => request<{ success: boolean; data: TransactionRecord[] }>("/transactions/mine"),
    shop: () => request<{ success: boolean; data: TransactionRecord[] }>("/transactions/shop"),

    updateStatus: (id: string, status: "returned" | "paid" | "theft") =>
      request<{ success: boolean; data: TransactionRecord }>(`/transactions/${id}`, { method: "PATCH", body: { status } }),
  },

  groups: {
    list: () => request<{ success: boolean; data: Group[] }>("/groups"),

    create: (data: {
      name: string; description: string;
      scope: "all" | "state" | "city" | "area";
      targetState?: string; targetCity?: string; targetArea?: string;
    }) => request<{ success: boolean; data: Group }>("/groups", { method: "POST", body: data }),

    join: (groupId: string) =>
      request<{ success: boolean; data: Group }>(`/groups/${groupId}/join`, { method: "POST" }),

    leave: (groupId: string) =>
      request<{ success: boolean }>(`/groups/${groupId}/leave`, { method: "DELETE" }),

    delete: (groupId: string) =>
      request<{ success: boolean }>(`/groups/${groupId}`, { method: "DELETE" }),

    getPosts: (groupId: string, page = 1) =>
      request<{ success: boolean; data: GroupPost[] }>(`/groups/${groupId}/posts`, { params: { page } }),

    createPost: (groupId: string, data: { text: string; imageUrl?: string }) =>
      request<{ success: boolean; data: GroupPost }>(`/groups/${groupId}/posts`, { method: "POST", body: data }),

    likePost: (groupId: string, postId: string, liked: boolean) =>
      request<{ success: boolean }>(`/groups/${groupId}/posts/${postId}/like`, { method: "POST", body: { liked } }),

    deletePost: (groupId: string, postId: string) =>
      request<{ success: boolean }>(`/groups/${groupId}/posts/${postId}`, { method: "DELETE" }),
  },

  chat: {
    getOrCreateConversation: (uid2: string, name2: string) =>
      request<{ success: boolean; data: Conversation }>("/chat/conversations", { method: "POST", body: { uid2, name2 } }),

    getConversations: () =>
      request<{ success: boolean; data: Conversation[] }>("/chat/conversations"),

    getMessages: (convId: string) =>
      request<{ success: boolean; data: ChatMessage[] }>(`/chat/conversations/${convId}/messages`),

    sendMessage: (
      convId: string,
      data: {
        text?: string; imageUrl?: string; videoUrl?: string; fileUrl?: string;
        fileType?: "image" | "video" | "file"; fileName?: string; mimeType?: string;
      }
    ) => request<{ success: boolean; data: ChatMessage }>(`/chat/conversations/${convId}/messages`, { method: "POST", body: data }),

    acceptRequest: (convId: string) =>
      request<{ success: boolean }>(`/chat/conversations/${convId}/accept`, { method: "PATCH" }),
  },

  social: {
    follow: (uid: string) => request<{ success: boolean }>(`/social/follow/${uid}`, { method: "POST" }),
    unfollow: (uid: string) => request<{ success: boolean }>(`/social/follow/${uid}`, { method: "DELETE" }),

    followingStatus: (uid: string) =>
      request<{ success: boolean; data: { isFollowing: boolean; isMutual: boolean } }>(`/social/following-status/${uid}`),

    getFollowers: (uid: string) =>
      request<{ success: boolean; data: UserProfile[] }>(`/social/${uid}/followers`),

    getFollowing: (uid: string) =>
      request<{ success: boolean; data: UserProfile[] }>(`/social/${uid}/following`),
  },

  upload: {
    avatar: (fileUri: string): Promise<{ url: string }> =>
      uploadFile("/upload/avatar", fileUri, "avatar"),

    postImage: (fileUri: string, groupId?: string): Promise<{ url: string }> =>
      uploadFile(`/upload/post-image${groupId ? `?groupId=${groupId}` : ""}`, fileUri, "image"),

    chatImage: (fileUri: string): Promise<UploadResult> =>
      uploadMedia("/upload/chat-image", fileUri, "image"),

    chatVideo: (fileUri: string): Promise<UploadResult> =>
      uploadMedia("/upload/chat-video", fileUri, "video"),

    chatFile: (fileUri: string, fileName?: string): Promise<UploadResult> =>
      uploadMedia(`/upload/chat-file${fileName ? `?name=${encodeURIComponent(fileName)}` : ""}`, fileUri, "document"),
  },

  payments: {
    getPlans: () => request<{ success: boolean; data: any[] }>("/payments/plans"),

    initialize: (planCode: string, callbackUrl?: string) =>
      request<{ success: boolean; data: { authorization_url: string; reference: string } }>(
        "/payments/initialize", { method: "POST", body: { planCode, callbackUrl } }
      ),

    verify: (reference: string) =>
      request<{ success: boolean; data: any }>(`/payments/verify/${reference}`),
  },

  notifications: {
    list: () => request<{ success: boolean; data: Notification[] }>("/notifications"),

    markRead: (id: string) =>
      request<{ success: boolean }>(`/notifications/${id}/read`, { method: "PATCH" }),

    markAllRead: () =>
      request<{ success: boolean; updated: number }>("/notifications/read-all", { method: "PATCH" }),

    registerPushToken: (token: string, platform: "ios" | "android") =>
      request<{ success: boolean }>("/notifications/push-token", { method: "POST", body: { token, platform } }),
  },

  otp: {
    send: () => request<{ success: boolean; message: string }>("/otp/send", { method: "POST" }),
    verify: (code: string) =>
      request<{ success: boolean; message: string }>("/otp/verify", { method: "POST", body: { code } }),
    resend: () => request<{ success: boolean; message: string }>("/otp/resend", { method: "POST" }),
  },

  admin: {
    getStats: () => request<{ success: boolean; data: any }>("/admin/stats"),
    getPendingUsers: () => request<{ success: boolean; data: UserProfile[] }>("/admin/users/pending"),
    getFlaggedUsers: () => request<{ success: boolean; data: UserProfile[] }>("/admin/users/flagged"),
    getBannedUsers: () => request<{ success: boolean; data: UserProfile[] }>("/admin/users/banned"),
    approveUser: (uid: string) => request<{ success: boolean }>(`/admin/users/${uid}/approve`, { method: "POST" }),
    banUser: (uid: string, reason?: string) =>
      request<{ success: boolean }>(`/admin/users/${uid}/ban`, { method: "POST", body: { reason } }),
    pardonUser: (uid: string) => request<{ success: boolean }>(`/admin/users/${uid}/pardon`, { method: "POST" }),
    suspendUser: (uid: string) => request<{ success: boolean }>(`/admin/users/${uid}/suspend`, { method: "POST" }),
    getPendingKyc: () => request<{ success: boolean; data: any[] }>("/admin/kyc/pending"),
    approveKyc: (uid: string) => request<{ success: boolean }>(`/admin/kyc/${uid}/approve`, { method: "POST" }),
    rejectKyc: (uid: string, reason?: string) =>
      request<{ success: boolean }>(`/admin/kyc/${uid}/reject`, { method: "POST", body: { reason } }),
    getAllDevices: () => request<{ success: boolean; data: DeviceRecord[] }>("/admin/devices"),
    deleteDevice: (id: string) => request<{ success: boolean }>(`/admin/devices/${id}`, { method: "DELETE" }),
  },
};

export default api;