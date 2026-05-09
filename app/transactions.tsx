/**
 * app/(tabs)/transactions.tsx
 *
 * Full transaction list with status management.
 * Owners see their shop transactions; collectors see assigned phones.
 * Status updates trigger push notifications via the backend queue.
 *
 * The ＋ FAB (floating action button) navigates to assign-phone.tsx.
 */

import React, { useEffect, useState, useCallback } from "react";
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  RefreshControl, Alert, ActivityIndicator, Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useAuthStore } from "@/store/useAuthStore";
import api, { TransactionRecord } from "@/lib/api";
import { STATUS_META } from "./assign-phone";

type Tab = "shop" | "mine";

const NEXT_ACTIONS: Partial<
  Record<
    TransactionRecord["status"],
    { label: string; status: "paid" | "returned" | "theft"; color: string; icon: string }[]
  >
> = {
  assigned: [
    { label: "Mark Paid",    status: "paid",     color: "#15803d", icon: "check-circle"  },
    { label: "Returned",     status: "returned", color: "#b45309", icon: "rotate-ccw"    },
    { label: "Report Theft", status: "theft",    color: "#b91c1c", icon: "alert-triangle" },
  ],
};

// ── Transaction card ──────────────────────────────────────────────────────────
function TxCard({
  tx, isOwner, onUpdate, c,
}: {
  tx: TransactionRecord;
  isOwner: boolean;
  onUpdate: (id: string, status: "paid" | "returned" | "theft") => void;
  c: any;
}) {
  const meta = STATUS_META[tx.status];
  const actions = isOwner ? NEXT_ACTIONS[tx.status] : undefined;

  const date = new Date(tx.assignedAt).toLocaleDateString("en-NG", {
    day: "numeric", month: "short", year: "numeric",
  });

  return (
    <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
      {/* Top row */}
      <View style={styles.cardTop}>
        <View style={styles.cardLeft}>
          <View style={[styles.statusPill, { backgroundColor: meta.bg }]}>
            <Feather name={meta.icon as any} size={12} color={meta.color} />
            <Text style={[styles.statusText, { color: meta.color }]}>{meta.label}</Text>
          </View>
          <Text style={[styles.cardDate, { color: c.mutedForeground }]}>{date}</Text>
        </View>
        <Text style={[styles.cardPrice, { color: c.foreground }]}>
          ₦{tx.assignedPrice.toLocaleString()}
        </Text>
      </View>

      {/* Device */}
      <View style={styles.deviceRow}>
        <Feather name="smartphone" size={16} color={c.primary} />
        <View>
          <Text style={[styles.deviceModel, { color: c.foreground }]}>
            {tx.deviceBrand} {tx.deviceModel}
          </Text>
          <Text style={[styles.deviceImei, { color: c.mutedForeground }]}>
            IMEI: {tx.deviceImei}
          </Text>
        </View>
      </View>

      {/* Seller / Owner info */}
      <View style={[styles.partyRow, { borderTopColor: c.border }]}>
        <View style={styles.partyItem}>
          <Text style={[styles.partyLabel, { color: c.mutedForeground }]}>
            {isOwner ? "Assigned To" : "From Shop"}
          </Text>
          <Text style={[styles.partyValue, { color: c.foreground }]} numberOfLines={1}>
            {isOwner ? tx.collectorName : tx.ownerName}
          </Text>
          <Text style={[styles.partyShop, { color: c.mutedForeground }]} numberOfLines={1}>
            {isOwner ? tx.collectorShop : tx.ownerShop}
          </Text>
        </View>

        {tx.notes && (
          <View style={styles.partyItem}>
            <Text style={[styles.partyLabel, { color: c.mutedForeground }]}>Note</Text>
            <Text style={[styles.partyValue, { color: c.foreground }]} numberOfLines={2}>
              {tx.notes}
            </Text>
          </View>
        )}
      </View>

      {/* Action buttons — owner only, assigned status only */}
      {actions && actions.length > 0 && (
        <View style={[styles.actionsRow, { borderTopColor: c.border }]}>
          {actions.map((a) => (
            <TouchableOpacity
              key={a.status}
              onPress={() => onUpdate(tx.id, a.status)}
              style={[styles.actionBtn, { borderColor: a.color }]}
              activeOpacity={0.75}
            >
              <Feather name={a.icon as any} size={13} color={a.color} />
              <Text style={[styles.actionBtnText, { color: a.color }]}>{a.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

// ── Main screen ───────────────────────────────────────────────────────────────
export default function TransactionsScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();

  const [tab, setTab] = useState<Tab>("shop");
  const [shopTx, setShopTx] = useState<TransactionRecord[]>([]);
  const [mineTx, setMineTx] = useState<TransactionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updating, setUpdating] = useState<string | null>(null);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [shopRes, mineRes] = await Promise.all([
        api.transactions.shop(),
        api.transactions.mine(),
      ]);
      setShopTx(shopRes.data || []);
      setMineTx(mineRes.data || []);
    } catch {
      // silent fail
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleUpdate = (id: string, status: "paid" | "returned" | "theft") => {
    const labels: Record<string, string> = {
      paid: "Mark this phone as Paid?",
      returned: "Mark this phone as Returned?",
      theft: "Report this phone as Theft? This action will alert all parties.",
    };
    Alert.alert(
      "Confirm Update",
      labels[status],
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Confirm",
          style: status === "theft" ? "destructive" : "default",
          onPress: async () => {
            setUpdating(id);
            try {
              await api.transactions.updateStatus(id, status);
              await load(true);
            } catch (err: any) {
              Alert.alert("Error", err.message || "Could not update status.");
            } finally {
              setUpdating(null);
            }
          },
        },
      ]
    );
  };

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);
  const data = tab === "shop" ? shopTx : mineTx;

  // FAB sits above the bottom tab bar
  const fabBottom = insets.bottom + 70;

  return (
    <View style={[styles.root, { backgroundColor: c.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 16, backgroundColor: c.card, borderBottomColor: c.border }]}>
        <View>
          <Text style={[styles.headerTitle, { color: c.foreground }]}>Transactions</Text>
          {shopTx.filter((t) => t.status === "assigned").length > 0 && (
            <Text style={[styles.headerSub, { color: c.mutedForeground }]}>
              {shopTx.filter((t) => t.status === "assigned").length} pending resolution
            </Text>
          )}
        </View>
      </View>

      {/* Tab bar */}
      <View style={[styles.tabs, { backgroundColor: c.card, borderBottomColor: c.border }]}>
        {(["shop", "mine"] as Tab[]).map((t) => (
          <TouchableOpacity
            key={t}
            onPress={() => setTab(t)}
            style={[styles.tab, tab === t && { borderBottomColor: c.primary, borderBottomWidth: 2 }]}
          >
            <Feather
              name={t === "shop" ? "briefcase" : "inbox"}
              size={15}
              color={tab === t ? c.primary : c.mutedForeground}
            />
            <Text style={[styles.tabText, { color: tab === t ? c.primary : c.mutedForeground }]}>
              {t === "shop" ? `My Shop (${shopTx.length})` : `Assigned to Me (${mineTx.length})`}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={c.primary} />
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={(tx) => tx.id}
          contentContainerStyle={{ padding: 16, paddingBottom: fabBottom + 60 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); load(true); }}
              tintColor={c.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Feather name="inbox" size={44} color={c.border} />
              <Text style={[styles.emptyTitle, { color: c.foreground }]}>
                {tab === "shop" ? "No phones assigned yet" : "No phones assigned to you"}
              </Text>
              {tab === "shop" && (
                <TouchableOpacity
                  onPress={() => router.push("./assign-phone")}
                  style={[styles.emptyBtn, { backgroundColor: c.primary }]}
                >
                  <Feather name="plus" size={16} color="#fff" />
                  <Text style={styles.emptyBtnText}>Assign a Phone</Text>
                </TouchableOpacity>
              )}
            </View>
          }
          renderItem={({ item }) => (
            <View style={{ opacity: updating === item.id ? 0.5 : 1 }}>
              <TxCard
                tx={item}
                isOwner={tab === "shop"}
                onUpdate={handleUpdate}
                c={c}
              />
            </View>
          )}
        />
      )}

      {/*
       * ── Floating Action Button ─────────────────────────────────────────
       * Only visible on the "My Shop" tab — collectors don't assign phones.
       */}
      {tab === "shop" && (
        <TouchableOpacity
          onPress={() => router.push("./assign-phone")}
          activeOpacity={0.85}
          style={[styles.fab, { backgroundColor: c.primary, bottom: fabBottom }]}
        >
          <Feather name="smartphone" size={20} color="#fff" />
          <Text style={styles.fabText}>Assign Phone</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },

  header: { paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1 },
  headerTitle: { fontFamily: "Inter_700Bold", fontSize: 22 },
  headerSub: { fontFamily: "Inter_400Regular", fontSize: 13, marginTop: 2 },

  tabs: { flexDirection: "row", borderBottomWidth: 1 },
  tab: {
    flex: 1, flexDirection: "row", alignItems: "center",
    justifyContent: "center", gap: 7, paddingVertical: 13,
  },
  tabText: { fontFamily: "Inter_600SemiBold", fontSize: 13 },

  center: { flex: 1, alignItems: "center", justifyContent: "center" },

  emptyWrap: { alignItems: "center", justifyContent: "center", gap: 12, padding: 48 },
  emptyTitle: { fontFamily: "Inter_500Medium", fontSize: 15, textAlign: "center" },
  emptyBtn: {
    flexDirection: "row", alignItems: "center", gap: 8,
    paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12, marginTop: 4,
  },
  emptyBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: "#fff" },

  card: { borderRadius: 16, borderWidth: 1, marginBottom: 14, overflow: "hidden" },
  cardTop: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 14, paddingVertical: 12,
  },
  cardLeft: { gap: 5 },
  statusPill: {
    flexDirection: "row", alignItems: "center", gap: 5,
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, alignSelf: "flex-start",
  },
  statusText: { fontFamily: "Inter_600SemiBold", fontSize: 12 },
  cardDate: { fontFamily: "Inter_400Regular", fontSize: 12 },
  cardPrice: { fontFamily: "Inter_700Bold", fontSize: 18 },

  deviceRow: {
    flexDirection: "row", alignItems: "center", gap: 10,
    paddingHorizontal: 14, paddingBottom: 12,
  },
  deviceModel: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
  deviceImei: { fontFamily: "Inter_400Regular", fontSize: 12, marginTop: 2 },

  partyRow: {
    flexDirection: "row", gap: 16, paddingHorizontal: 14,
    paddingVertical: 12, borderTopWidth: StyleSheet.hairlineWidth,
  },
  partyItem: { flex: 1, gap: 2 },
  partyLabel: { fontFamily: "Inter_400Regular", fontSize: 11, textTransform: "uppercase", letterSpacing: 0.4 },
  partyValue: { fontFamily: "Inter_600SemiBold", fontSize: 13 },
  partyShop: { fontFamily: "Inter_400Regular", fontSize: 12 },

  actionsRow: {
    flexDirection: "row", gap: 8, padding: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  actionBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 6, paddingVertical: 9, borderRadius: 10, borderWidth: 1.5,
  },
  actionBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 12 },

  // ── FAB ──────────────────────────────────────────────────────────────────
  fab: {
    position: "absolute",
    right: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 28,
    // Shadow
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
  },
  fabText: { fontFamily: "Inter_700Bold", fontSize: 15, color: "#fff" },
});