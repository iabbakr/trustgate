/**
 * app/(tabs)/assign-phone.tsx
 *
 * Assign a phone to a seller (collector) with full status tracking,
 * notifications, and a clean multi-step UI.
 *
 * Flow:
 *   Step 1 → Search & select a seller
 *   Step 2 → Enter device details
 *   Step 3 → Set price + notes + confirm agreement
 *   Step 4 → Success screen with transaction summary
 */

import React, { useState, useCallback, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  ScrollView,
  Switch,
  Alert,
  ActivityIndicator,
  Keyboard,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useAuthStore } from "@/store/useAuthStore";
import api, { UserProfile, TransactionRecord } from "@/lib/api";

// ── Status badge colours (shared with transaction list) ──────────────────────
export const STATUS_META: Record<
  TransactionRecord["status"],
  { label: string; color: string; bg: string; icon: string }
> = {
  assigned: { label: "Assigned",        color: "#1d4ed8", bg: "#dbeafe", icon: "clock" },
  paid:     { label: "Paid",            color: "#15803d", bg: "#dcfce7", icon: "check-circle" },
  returned: { label: "Returned",        color: "#b45309", bg: "#fef3c7", icon: "rotate-ccw" },
  theft:    { label: "Theft Reported",  color: "#b91c1c", bg: "#fee2e2", icon: "alert-triangle" },
};

type Step = 1 | 2 | 3 | 4;

// ── Step indicator ────────────────────────────────────────────────────────────
function StepDots({ current, c }: { current: Step; c: any }) {
  return (
    <View style={styles.stepDots}>
      {([1, 2, 3] as const).map((s) => (
        <View
          key={s}
          style={[
            styles.dot,
            {
              backgroundColor:
                current === 4
                  ? c.primary                       // all green on success
                  : s < current
                  ? c.primary
                  : s === current
                  ? c.primary
                  : c.border,
              width: s === current && current < 4 ? 24 : 8,
              opacity: s > current && current < 4 ? 0.35 : 1,
            },
          ]}
        />
      ))}
    </View>
  );
}

// ── Seller card in search results ─────────────────────────────────────────────
function SellerCard({
  user,
  onSelect,
  c,
}: {
  user: UserProfile;
  onSelect: () => void;
  c: any;
}) {
  const initials = (user.displayName || "?")
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <TouchableOpacity
      onPress={onSelect}
      activeOpacity={0.75}
      style={[styles.sellerCard, { backgroundColor: c.card, borderColor: c.border }]}
    >
      {/* Avatar */}
      <View style={[styles.sellerAvatar, { backgroundColor: c.accent }]}>
        <Text style={[styles.sellerAvatarText, { color: c.primary }]}>{initials}</Text>
      </View>

      {/* Info */}
      <View style={styles.sellerInfo}>
        <Text style={[styles.sellerName, { color: c.foreground }]} numberOfLines={1}>
          {user.displayName || "Unknown"}
        </Text>
        {user.shopName && (
          <Text style={[styles.sellerShop, { color: c.mutedForeground }]} numberOfLines={1}>
            🏪 {user.shopName}
          </Text>
        )}
        <View style={styles.sellerMeta}>
          {user.phoneNumber && (
            <Text style={[styles.sellerMetaText, { color: c.mutedForeground }]}>
              📞 {user.phoneNumber}
            </Text>
          )}
          <View style={[styles.trustBadge, { backgroundColor: c.accent }]}>
            <Feather name="shield" size={11} color={c.primary} />
            <Text style={[styles.trustText, { color: c.primary }]}>
              {user.trustScore ?? 0}
            </Text>
          </View>
        </View>
      </View>

      <Feather name="chevron-right" size={18} color={c.mutedForeground} />
    </TouchableOpacity>
  );
}

// ── Main screen ───────────────────────────────────────────────────────────────
export default function AssignPhoneScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();

  const [step, setStep] = useState<Step>(1);

  // Step 1 — seller
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<UserProfile[]>([]);
  const [searching, setSearching] = useState(false);
  const [selectedSeller, setSelectedSeller] = useState<UserProfile | null>(null);

  // Step 2 — device
  const [imei, setImei] = useState("");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [color, setColor] = useState("");

  // Step 3 — price / agreement
  const [price, setPrice] = useState("");
  const [notes, setNotes] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Step 4 — result
  const [createdTx, setCreatedTx] = useState<TransactionRecord | null>(null);

  const searchTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Seller search (debounced) ───────────────────────────────────────────────
  const handleSearch = useCallback((text: string) => {
    setQuery(text);
    if (searchTimeout.current) clearTimeout(searchTimeout.current);
    if (!text.trim()) { setResults([]); return; }

    searchTimeout.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await api.users.search(text.trim());
        // Filter out yourself
        setResults((res.data || []).filter((u) => u.uid !== user?.uid));
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 350);
  }, [user?.uid]);

  const selectSeller = (seller: UserProfile) => {
    setSelectedSeller(seller);
    setQuery(seller.displayName || "");
    setResults([]);
    Keyboard.dismiss();
    setStep(2);
  };

  // ── Validation guards ──────────────────────────────────────────────────────
  const step2Valid = imei.trim().length >= 14 && brand.trim() && model.trim();
  const step3Valid = Number(price) > 0 && agreed;

  // ── Submit ─────────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    if (!selectedSeller || !step3Valid) return;
    setSubmitting(true);
    try {
      const res = await api.transactions.create({
        collectorId: selectedSeller.uid,
        deviceImei: imei.trim(),
        deviceBrand: brand.trim(),
        deviceModel: model.trim(),
        assignedPrice: Number(price),
        notes: notes.trim() || undefined,
        agreementAccepted: true,
      });
      setCreatedTx(res.data);
      setStep(4);
    } catch (err: any) {
      Alert.alert("Failed", err.message || "Could not create transaction.");
    } finally {
      setSubmitting(false);
    }
  };

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <View style={[styles.root, { backgroundColor: c.background }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          { paddingTop: topPad + 16, backgroundColor: c.card, borderBottomColor: c.border },
        ]}
      >
        {step < 4 ? (
          <TouchableOpacity
            onPress={() => (step === 1 ? router.back() : setStep((s) => (s - 1) as Step))}
            style={styles.headerBack}
          >
            <Feather name="arrow-left" size={22} color={c.foreground} />
          </TouchableOpacity>
        ) : (
          <View style={styles.headerBack} />
        )}

        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, { color: c.foreground }]}>
            {step === 1 && "Select Seller"}
            {step === 2 && "Device Details"}
            {step === 3 && "Set Price & Confirm"}
            {step === 4 && "Assignment Complete"}
          </Text>
          {step < 4 && <StepDots current={step} c={c} />}
        </View>

        <View style={styles.headerBack} />
      </View>

      {/* ── STEP 1: Select Seller ──────────────────────────────────────────── */}
      {step === 1 && (
        <View style={styles.stepContainer}>
          {/* Search bar */}
          <View style={[styles.searchBar, { backgroundColor: c.card, borderColor: c.border }]}>
            <Feather name="search" size={18} color={c.mutedForeground} />
            <TextInput
              value={query}
              onChangeText={handleSearch}
              placeholder="Search by name or shop..."
              placeholderTextColor={c.mutedForeground}
              style={[styles.searchInput, { color: c.foreground }]}
              autoFocus
              returnKeyType="search"
            />
            {searching && <ActivityIndicator size="small" color={c.primary} />}
          </View>

          {results.length > 0 ? (
            <FlatList
              data={results}
              keyExtractor={(u) => u.uid}
              contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8 }}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => (
                <SellerCard user={item} onSelect={() => selectSeller(item)} c={c} />
              )}
            />
          ) : query && !searching ? (
            <View style={styles.emptyState}>
              <Feather name="users" size={42} color={c.border} />
              <Text style={[styles.emptyText, { color: c.mutedForeground }]}>
                No sellers found for "{query}"
              </Text>
            </View>
          ) : (
            <View style={styles.emptyState}>
              <Feather name="user-plus" size={42} color={c.border} />
              <Text style={[styles.emptyText, { color: c.mutedForeground }]}>
                Type a seller's name or shop to get started
              </Text>
            </View>
          )}
        </View>
      )}

      {/* ── STEP 2: Device Details ─────────────────────────────────────────── */}
      {step === 2 && (
        <ScrollView
          contentContainerStyle={styles.formContainer}
          keyboardShouldPersistTaps="handled"
        >
          {/* Selected seller summary */}
          <View style={[styles.sellerSummary, { backgroundColor: c.accent, borderColor: c.border }]}>
            <Feather name="user-check" size={16} color={c.primary} />
            <Text style={[styles.sellerSummaryText, { color: c.primary }]}>
              Assigning to: <Text style={{ fontFamily: "Inter_700Bold" }}>{selectedSeller?.displayName}</Text>
              {selectedSeller?.shopName ? `  •  ${selectedSeller.shopName}` : ""}
            </Text>
          </View>

          <Text style={[styles.fieldLabel, { color: c.mutedForeground }]}>IMEI Number *</Text>
          <TextInput
            value={imei}
            onChangeText={setImei}
            placeholder="15–17 digit IMEI"
            placeholderTextColor={c.mutedForeground}
            keyboardType="number-pad"
            maxLength={17}
            style={[styles.field, { backgroundColor: c.card, borderColor: c.border, color: c.foreground }]}
          />

          <Text style={[styles.fieldLabel, { color: c.mutedForeground }]}>Brand *</Text>
          <TextInput
            value={brand}
            onChangeText={setBrand}
            placeholder="e.g. Samsung, iPhone, Tecno"
            placeholderTextColor={c.mutedForeground}
            style={[styles.field, { backgroundColor: c.card, borderColor: c.border, color: c.foreground }]}
          />

          <Text style={[styles.fieldLabel, { color: c.mutedForeground }]}>Model *</Text>
          <TextInput
            value={model}
            onChangeText={setModel}
            placeholder="e.g. Galaxy A54, iPhone 15 Pro"
            placeholderTextColor={c.mutedForeground}
            style={[styles.field, { backgroundColor: c.card, borderColor: c.border, color: c.foreground }]}
          />

          <Text style={[styles.fieldLabel, { color: c.mutedForeground }]}>Color (optional)</Text>
          <TextInput
            value={color}
            onChangeText={setColor}
            placeholder="e.g. Midnight Black"
            placeholderTextColor={c.mutedForeground}
            style={[styles.field, { backgroundColor: c.card, borderColor: c.border, color: c.foreground }]}
          />

          <TouchableOpacity
            onPress={() => setStep(3)}
            disabled={!step2Valid}
            style={[styles.ctaBtn, { backgroundColor: c.primary, opacity: step2Valid ? 1 : 0.45 }]}
            activeOpacity={0.8}
          >
            <Text style={styles.ctaBtnText}>Next: Set Price</Text>
            <Feather name="arrow-right" size={18} color="#fff" />
          </TouchableOpacity>
        </ScrollView>
      )}

      {/* ── STEP 3: Price + Confirm ────────────────────────────────────────── */}
      {step === 3 && (
        <ScrollView
          contentContainerStyle={styles.formContainer}
          keyboardShouldPersistTaps="handled"
        >
          {/* Device summary */}
          <View style={[styles.deviceSummary, { backgroundColor: c.card, borderColor: c.border }]}>
            <Feather name="smartphone" size={20} color={c.primary} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.deviceSummaryModel, { color: c.foreground }]}>
                {brand} {model}
              </Text>
              <Text style={[styles.deviceSummaryImei, { color: c.mutedForeground }]}>
                IMEI: {imei}
              </Text>
            </View>
            <TouchableOpacity onPress={() => setStep(2)}>
              <Feather name="edit-2" size={16} color={c.mutedForeground} />
            </TouchableOpacity>
          </View>

          <Text style={[styles.fieldLabel, { color: c.mutedForeground }]}>Assigned Price (₦) *</Text>
          <TextInput
            value={price}
            onChangeText={setPrice}
            placeholder="e.g. 150000"
            placeholderTextColor={c.mutedForeground}
            keyboardType="number-pad"
            style={[styles.field, { backgroundColor: c.card, borderColor: c.border, color: c.foreground }]}
          />

          <Text style={[styles.fieldLabel, { color: c.mutedForeground }]}>Notes (optional)</Text>
          <TextInput
            value={notes}
            onChangeText={setNotes}
            placeholder="Any extra details for the seller..."
            placeholderTextColor={c.mutedForeground}
            multiline
            numberOfLines={3}
            style={[
              styles.field,
              styles.fieldMulti,
              { backgroundColor: c.card, borderColor: c.border, color: c.foreground },
            ]}
          />

          {/* Agreement toggle */}
          <View style={[styles.agreementRow, { backgroundColor: c.card, borderColor: c.border }]}>
            <View style={styles.agreementText}>
              <Text style={[styles.agreementTitle, { color: c.foreground }]}>
                I confirm this assignment
              </Text>
              <Text style={[styles.agreementSub, { color: c.mutedForeground }]}>
                Both parties agree to TrustGate terms. The seller is responsible for payment or return.
              </Text>
            </View>
            <Switch
              value={agreed}
              onValueChange={setAgreed}
              trackColor={{ false: c.border, true: c.primary }}
              thumbColor="#fff"
            />
          </View>

          <TouchableOpacity
            onPress={handleSubmit}
            disabled={!step3Valid || submitting}
            style={[styles.ctaBtn, { backgroundColor: c.primary, opacity: step3Valid && !submitting ? 1 : 0.45 }]}
            activeOpacity={0.8}
          >
            {submitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Feather name="send" size={18} color="#fff" />
                <Text style={styles.ctaBtnText}>Assign Phone</Text>
              </>
            )}
          </TouchableOpacity>
        </ScrollView>
      )}

      {/* ── STEP 4: Success ────────────────────────────────────────────────── */}
      {step === 4 && createdTx && (
        <ScrollView contentContainerStyle={styles.successContainer}>
          {/* Icon */}
          <View style={[styles.successIcon, { backgroundColor: "#dcfce7" }]}>
            <Feather name="check-circle" size={52} color="#15803d" />
          </View>

          <Text style={[styles.successTitle, { color: c.foreground }]}>
            Phone Assigned!
          </Text>
          <Text style={[styles.successSub, { color: c.mutedForeground }]}>
            {selectedSeller?.displayName} has been notified and the transaction is now tracked.
          </Text>

          {/* Transaction card */}
          <View style={[styles.txCard, { backgroundColor: c.card, borderColor: c.border }]}>
            <TxRow label="Seller" value={createdTx.collectorName} c={c} />
            <TxRow label="Shop" value={createdTx.collectorShop || "—"} c={c} />
            <TxRow label="Device" value={`${createdTx.deviceBrand} ${createdTx.deviceModel}`} c={c} />
            <TxRow label="IMEI" value={createdTx.deviceImei} c={c} />
            <TxRow label="Price" value={`₦${createdTx.assignedPrice.toLocaleString()}`} c={c} bold />
            <View style={styles.txRowLast}>
              <Text style={[styles.txLabel, { color: c.mutedForeground }]}>Status</Text>
              <View style={[styles.statusPill, { backgroundColor: STATUS_META["assigned"].bg }]}>
                <Feather name="clock" size={12} color={STATUS_META["assigned"].color} />
                <Text style={[styles.statusPillText, { color: STATUS_META["assigned"].color }]}>
                  {STATUS_META["assigned"].label}
                </Text>
              </View>
            </View>
          </View>

          {/* What happens next */}
          <View style={[styles.nextStepsCard, { backgroundColor: c.accent, borderColor: c.border }]}>
            <Text style={[styles.nextStepsTitle, { color: c.primary }]}>What happens next</Text>
            <NextStep icon="bell" text="Seller receives an instant push notification" c={c} />
            <NextStep icon="clock" text="Status stays Assigned until seller pays or returns" c={c} />
            <NextStep icon="check-circle" text="Mark Paid once you receive payment" c={c} />
            <NextStep icon="rotate-ccw" text="Mark Returned if the phone comes back" c={c} />
            <NextStep icon="alert-triangle" text="Mark Theft if the phone is reported stolen" c={c} />
          </View>

          {/* Actions */}
          <TouchableOpacity
            onPress={() => router.push("./transactions")}
            style={[styles.ctaBtn, { backgroundColor: c.primary }]}
          >
            <Feather name="list" size={18} color="#fff" />
            <Text style={styles.ctaBtnText}>View All Transactions</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              setStep(1);
              setSelectedSeller(null);
              setQuery("");
              setImei(""); setBrand(""); setModel(""); setColor("");
              setPrice(""); setNotes(""); setAgreed(false);
              setCreatedTx(null);
            }}
            style={[styles.secondaryBtn, { borderColor: c.border }]}
          >
            <Feather name="plus" size={18} color={c.foreground} />
            <Text style={[styles.secondaryBtnText, { color: c.foreground }]}>Assign Another</Text>
          </TouchableOpacity>
        </ScrollView>
      )}
    </View>
  );
}

// ── Small helpers ─────────────────────────────────────────────────────────────

function TxRow({
  label, value, c, bold = false,
}: { label: string; value: string; c: any; bold?: boolean }) {
  return (
    <View style={styles.txRow}>
      <Text style={[styles.txLabel, { color: c.mutedForeground }]}>{label}</Text>
      <Text
        style={[styles.txValue, { color: c.foreground }, bold && { fontFamily: "Inter_700Bold" }]}
        numberOfLines={1}
      >
        {value}
      </Text>
    </View>
  );
}

function NextStep({ icon, text, c }: { icon: string; text: string; c: any }) {
  return (
    <View style={styles.nextStep}>
      <Feather name={icon as any} size={14} color={c.primary} />
      <Text style={[styles.nextStepText, { color: c.foreground }]}>{text}</Text>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: { flex: 1 },

  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    gap: 8,
  },
  headerBack: { width: 32 },
  headerCenter: { flex: 1, alignItems: "center", gap: 8 },
  headerTitle: { fontFamily: "Inter_600SemiBold", fontSize: 16 },

  stepDots: { flexDirection: "row", gap: 6, alignItems: "center" },
  dot: { height: 8, borderRadius: 4 },

  stepContainer: { flex: 1 },

  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    margin: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontFamily: "Inter_400Regular", fontSize: 15 },

  emptyState: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 32 },
  emptyText: { fontFamily: "Inter_400Regular", fontSize: 14, textAlign: "center" },

  sellerCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10,
  },
  sellerAvatar: {
    width: 44, height: 44, borderRadius: 22,
    alignItems: "center", justifyContent: "center",
  },
  sellerAvatarText: { fontFamily: "Inter_700Bold", fontSize: 17 },
  sellerInfo: { flex: 1, gap: 3 },
  sellerName: { fontFamily: "Inter_600SemiBold", fontSize: 15 },
  sellerShop: { fontFamily: "Inter_400Regular", fontSize: 13 },
  sellerMeta: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 2 },
  sellerMetaText: { fontFamily: "Inter_400Regular", fontSize: 12 },
  trustBadge: {
    flexDirection: "row", alignItems: "center", gap: 4,
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20,
  },
  trustText: { fontFamily: "Inter_700Bold", fontSize: 11 },

  formContainer: { padding: 16, gap: 6 },

  sellerSummary: {
    flexDirection: "row", alignItems: "center", gap: 10,
    padding: 12, borderRadius: 12, borderWidth: 1, marginBottom: 10,
  },
  sellerSummaryText: { flex: 1, fontFamily: "Inter_500Medium", fontSize: 13 },

  fieldLabel: { fontFamily: "Inter_500Medium", fontSize: 12, textTransform: "uppercase", letterSpacing: 0.5, marginTop: 10 },
  field: {
    borderWidth: 1, borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 13,
    fontFamily: "Inter_400Regular", fontSize: 15,
    marginTop: 6,
  },
  fieldMulti: { minHeight: 90, textAlignVertical: "top" },

  agreementRow: {
    flexDirection: "row", alignItems: "center", gap: 14,
    padding: 14, borderRadius: 14, borderWidth: 1, marginTop: 14,
  },
  agreementText: { flex: 1, gap: 4 },
  agreementTitle: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
  agreementSub: { fontFamily: "Inter_400Regular", fontSize: 12, lineHeight: 17 },

  ctaBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 10, paddingVertical: 15, borderRadius: 14, marginTop: 20,
  },
  ctaBtnText: { fontFamily: "Inter_700Bold", fontSize: 16, color: "#fff" },

  deviceSummary: {
    flexDirection: "row", alignItems: "center", gap: 12,
    padding: 14, borderRadius: 14, borderWidth: 1, marginBottom: 8,
  },
  deviceSummaryModel: { fontFamily: "Inter_600SemiBold", fontSize: 15 },
  deviceSummaryImei: { fontFamily: "Inter_400Regular", fontSize: 12, marginTop: 2 },

  successContainer: { padding: 20, gap: 4, alignItems: "center" },
  successIcon: {
    width: 96, height: 96, borderRadius: 48,
    alignItems: "center", justifyContent: "center", marginBottom: 8,
  },
  successTitle: { fontFamily: "Inter_700Bold", fontSize: 24, textAlign: "center" },
  successSub: {
    fontFamily: "Inter_400Regular", fontSize: 14, textAlign: "center",
    lineHeight: 21, marginBottom: 12, paddingHorizontal: 16,
  },

  txCard: {
    width: "100%", borderRadius: 16, borderWidth: 1, overflow: "hidden", marginBottom: 12,
  },
  txRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(0,0,0,0.07)",
  },
  txRowLast: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16, paddingVertical: 12,
  },
  txLabel: { fontFamily: "Inter_400Regular", fontSize: 13 },
  txValue: { fontFamily: "Inter_500Medium", fontSize: 13, maxWidth: "60%" },

  statusPill: {
    flexDirection: "row", alignItems: "center", gap: 5,
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20,
  },
  statusPillText: { fontFamily: "Inter_600SemiBold", fontSize: 12 },

  nextStepsCard: {
    width: "100%", borderRadius: 16, borderWidth: 1, padding: 16, gap: 10, marginBottom: 12,
  },
  nextStepsTitle: { fontFamily: "Inter_700Bold", fontSize: 13, marginBottom: 4 },
  nextStep: { flexDirection: "row", alignItems: "center", gap: 10 },
  nextStepText: { fontFamily: "Inter_400Regular", fontSize: 13, flex: 1 },

  secondaryBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, paddingVertical: 13, borderRadius: 14, borderWidth: 1, width: "100%", marginTop: 8,
  },
  secondaryBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 15 },
});