/**
 * api.ts — TrustGate API client
 *
 * All backend calls flow through here. Firebase Auth provides the token;
 * this client attaches it to every request automatically.
 *
 * Usage:
 *   import api from "@/lib/api";
 *   const profile = await api.auth.me();
 *   const device  = await api.devices.check({ imei: "123456789012345" });
 */

import { auth } from "@/lib/firebase";

const BASE_URL = process.env.EXPO_PUBLIC_API_URL + "/api/v1";

// ── Core fetch wrapper ────────────────────────────────────────────────────────

async function getToken(): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error("Not authenticated");
  // Firebase auto-refreshes expired tokens
  return user.getIdToken();
}

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE" | "PUT";
  body?: object;
  params?: Record<string, string | number | boolean | undefined>;
  skipAuth?: boolean;
}

class ApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, params, skipAuth = false } = options;

  // Build URL with query params
  let url = `${BASE_URL}${path}`;
  if (params) {
    const filtered = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== undefined)
    ) as Record<string, string>;
    const qs = new URLSearchParams(filtered).toString();
    if (qs) url += `?${qs}`;
  }

  // Build headers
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

// ── Upload helper (multipart) ─────────────────────────────────────────────────

async function uploadFile(
  path: string,
  fileUri: string,
  fieldName: string = "image",
  extraFields?: Record<string, string>
): Promise<{ url: string }> {
  const token = await getToken();

  const uriParts = fileUri.split(".");
  const fileType = uriParts[uriParts.length - 1];

  const formData = new FormData();
  formData.append(fieldName, {
    uri: fileUri,
    name: `upload.${fileType}`,
    type: `image/${fileType}`,
  } as any);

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

// ── API namespaces ────────────────────────────────────────────────────────────

const api = {
  // ── Auth ───────────────────────────────────────────────────────────────────
  auth: {
    /** Call after Firebase registerWithEmail to create Firestore profile */
    register: (data: {
      email: string;
      displayName: string;
      phoneNumber: string;
      state: string;
      city: string;
      area: string;
      shopName: string;
      shopNumber?: string;
      referredBy?: string;
    }) => request("/auth/register", { method: "POST", body: data }),

    /** Get the current user's full profile */
    me: () => request<{ success: boolean; data: any }>("/auth/me"),

    /** Validate a referral code before registration */
    validateReferral: (code: string) =>
      request<{ success: boolean; valid: boolean; referrer?: any }>(`/auth/referral/${code}`, {
        skipAuth: true,
      }),
  },

  // ── Users ──────────────────────────────────────────────────────────────────
  users: {
    /** Get any user's public profile */
    getProfile: (uid: string) =>
      request<{ success: boolean; data: any }>(`/users/${uid}`),

    /** Update own profile */
    updateProfile: (data: Partial<{
      displayName: string;
      phoneNumber: string;
      shopName: string;
      shopNumber: string;
      state: string;
      city: string;
      area: string;
    }>) => request("/users", { method: "PATCH", body: data }),

    /** Search users by name, shop, or area */
    search: (q: string) =>
      request<{ success: boolean; data: any[] }>(`/users/search`, { params: { q } }),

    /** Get dealers in the same area */
    nearby: () =>
      request<{ success: boolean; data: any[] }>("/users/nearby"),

    /** Rate a user after a transaction */
    submitRating: (data: {
      ratedId: string;
      score: number;
      transactionId: string;
      comment?: string;
    }) => request("/users/rate", { method: "POST", body: data }),
  },

  // ── KYC ────────────────────────────────────────────────────────────────────
  kyc: {
    getStatus: () =>
      request<{ success: boolean; data: { kycStatus: string; nin: string | null; bvn: string | null } }>(
        "/kyc/status"
      ),

    submit: (data: { nin: string; bvn: string }) =>
      request("/kyc/submit", { method: "POST", body: data }),

    uploadDocument: (fileUri: string, type: "nin" | "bvn" | "id") =>
      uploadFile(`/kyc/document?type=${type}`, fileUri, "document"),
  },

  // ── Devices ────────────────────────────────────────────────────────────────
  devices: {
    /** Check if a device is clean, stolen, or flagged */
    check: (params: { imei?: string; serialNumber?: string }) =>
      request<{ success: boolean; data: any; status: string }>("/devices/check", { params }),

    /** Report a stolen device */
    report: (data: {
      imei?: string;
      serialNumber?: string;
      brand: string;
      model: string;
      color?: string;
      description: string;
    }) => request("/devices/report", { method: "POST", body: data }),
  },

  // ── Transactions ───────────────────────────────────────────────────────────
  transactions: {
    /** Assign a device to a collector */
    create: (data: {
      collectorId: string;
      deviceImei: string;
      deviceModel: string;
      deviceBrand: string;
      assignedPrice: number;
      notes?: string;
      agreementAccepted: true;
    }) => request("/transactions", { method: "POST", body: data }),

    /** Get transactions where you are the collector */
    mine: () =>
      request<{ success: boolean; data: any[] }>("/transactions/mine"),

    /** Get transactions where you are the device owner */
    shop: () =>
      request<{ success: boolean; data: any[] }>("/transactions/shop"),

    /** Update transaction status (owner only) */
    updateStatus: (id: string, status: "returned" | "paid" | "theft") =>
      request(`/transactions/${id}`, { method: "PATCH", body: { status } }),
  },

  // ── Groups ─────────────────────────────────────────────────────────────────
  groups: {
    list: () =>
      request<{ success: boolean; data: any[] }>("/groups"),

    join: (groupId: string) =>
      request(`/groups/${groupId}/join`, { method: "POST" }),

    leave: (groupId: string) =>
      request(`/groups/${groupId}/leave`, { method: "DELETE" }),

    getPosts: (groupId: string, page = 1) =>
      request<{ success: boolean; data: any[] }>(`/groups/${groupId}/posts`, {
        params: { page },
      }),

    createPost: (groupId: string, data: { text: string; imageUrl?: string }) =>
      request(`/groups/${groupId}/posts`, { method: "POST", body: data }),

    likePost: (groupId: string, postId: string, liked: boolean) =>
      request(`/groups/${groupId}/posts/${postId}/like`, {
        method: "POST",
        body: { liked },
      }),

    deletePost: (groupId: string, postId: string) =>
      request(`/groups/${groupId}/posts/${postId}`, { method: "DELETE" }),
  },

  // ── Chat ───────────────────────────────────────────────────────────────────
  chat: {
    getOrCreateConversation: (uid2: string, name2: string) =>
      request("/chat/conversations", { method: "POST", body: { uid2, name2 } }),

    getConversations: () =>
      request<{ success: boolean; data: any[] }>("/chat/conversations"),

    getMessages: (convId: string) =>
      request<{ success: boolean; data: any[] }>(`/chat/conversations/${convId}/messages`),

    sendMessage: (convId: string, data: { text?: string; imageUrl?: string }) =>
      request(`/chat/conversations/${convId}/messages`, { method: "POST", body: data }),

    acceptRequest: (convId: string) =>
      request(`/chat/conversations/${convId}/accept`, { method: "PATCH" }),
  },

  // ── Social ─────────────────────────────────────────────────────────────────
  social: {
    follow: (uid: string) =>
      request(`/social/follow/${uid}`, { method: "POST" }),

    unfollow: (uid: string) =>
      request(`/social/follow/${uid}`, { method: "DELETE" }),

    followingStatus: (uid: string) =>
      request<{ success: boolean; data: { isFollowing: boolean; isMutual: boolean } }>(
        `/social/following-status/${uid}`
      ),

    getFollowers: (uid: string) =>
      request<{ success: boolean; data: any[] }>(`/social/${uid}/followers`),

    getFollowing: (uid: string) =>
      request<{ success: boolean; data: any[] }>(`/social/${uid}/following`),
  },

  // ── Upload ─────────────────────────────────────────────────────────────────
  upload: {
    avatar: (fileUri: string) => uploadFile("/upload/avatar", fileUri, "avatar"),

    postImage: (fileUri: string, groupId?: string) =>
      uploadFile(
        `/upload/post-image${groupId ? `?groupId=${groupId}` : ""}`,
        fileUri,
        "image"
      ),
  },

  // ── Payments ───────────────────────────────────────────────────────────────
  payments: {
    getPlans: () =>
      request<{ success: boolean; data: any[] }>("/payments/plans"),

    initialize: (planCode: string, callbackUrl?: string) =>
      request<{ success: boolean; data: { authorization_url: string; reference: string } }>(
        "/payments/initialize",
        { method: "POST", body: { planCode, callbackUrl } }
      ),

    verify: (reference: string) =>
      request(`/payments/verify/${reference}`),
  },

  // ── Notifications ──────────────────────────────────────────────────────────
  notifications: {
    list: () =>
      request<{ success: boolean; data: any[] }>("/notifications"),

    markRead: (id: string) =>
      request(`/notifications/${id}/read`, { method: "PATCH" }),

    markAllRead: () =>
      request("/notifications/read-all", { method: "PATCH" }),

    registerPushToken: (token: string, platform: "ios" | "android") =>
      request("/notifications/push-token", {
        method: "POST",
        body: { token, platform },
      }),
  },
};

export { ApiError };
export default api;