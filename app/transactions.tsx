import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  Platform,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useAuthStore } from "@/store/useAuthStore";
import {
  getShopTransactions,
  getMyTransactions,
  updateTransaction,
  TransactionRecord,
} from "@/services/deviceService";
import { useColors } from "@/hooks/useColors";

const STATUS_CONFIG = {
  assigned: { label: "Assigned", bg: "#dbeafe", text: "#1e40af", icon: "package" as const },
  returned: { label: "Returned", bg: "#f0fdf4", text: "#16a34a", icon: "check-circle" as const },
  paid: { label: "Paid", bg: "#dcfce7", text: "#15803d", icon: "dollar-sign" as const },
  theft: { label: "Theft", bg: "#fef2f2", text: "#dc2626", icon: "alert-triangle" as const },
};

const AGREEMENT_BANNER = `IMPORTANT NOTICE

By accepting this device from a fellow dealer, you are bound by Nigerian law and the TrustGate Dealer Agreement. You are hereby acknowledging that:

1. This device has been entrusted to you for sale or return.
2. If you fail to return this device or remit payment within the agreed timeframe, you shall be liable to pay damages equivalent to 150% of the device value.
3. This agreement is legally enforceable under the Nigerian Sale of Goods Act (Sections 45-52) and Contract Law.
4. Failure to comply constitutes theft and will be reported to law enforcement.

— TrustGate Legal Partners`;

export default function TransactionsScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { user, profile } = useAuthStore();
  const [myTransactions, setMyTransactions] = useState<TransactionRecord[]>([]);
  const [shopTransactions, setShopTransactions] = useState<TransactionRecord[]>([]);
  const [tab, setTab] = useState<"received" | "given">("received");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const load = async () => {
    if (!user) return;
    try {
      const [my, shop] = await Promise.all([
        getMyTransactions(user.uid),
        getShopTransactions(user.uid),
      ]);
      setMyTransactions(my);
      setShopTransactions(shop);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, [user]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const handleUpdateStatus = async (id: string, status: "returned" | "paid" | "theft") => {
    const labels = { returned: "Mark as Returned", paid: "Mark as Paid", theft: "Mark as Theft (Report)" };
    const destructive = status === "theft";
    Alert.alert(labels[status], `Are you sure you want to ${labels[status].toLowerCase()}?`, [
      { text: "Cancel" },
      {
        text: "Confirm",
        style: destructive ? "destructive" : "default",
        onPress: async () => {
          setUpdatingId(id);
          try {
            await updateTransaction(id, { status });
            await load();
          } catch {
            Alert.alert("Error", "Could not update transaction.");
          }
          setUpdatingId(null);
        },
      },
    ]);
  };

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);
  const data = tab === "received" ? myTransactions : shopTransactions;

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 20, backgroundColor: c.card, borderBottomColor: c.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={c.foreground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: c.foreground }]}>Transactions</Text>
      </View>

      <View style={[styles.tabs, { backgroundColor: c.muted }]}>
        {(["received", "given"] as const).map((t) => (
          <TouchableOpacity
            key={t}
            onPress={() => setTab(t)}
            style={[styles.tabBtn, { backgroundColor: tab === t ? c.card : "transparent" }]}
            activeOpacity={0.8}
          >
            <Text style={[styles.tabText, { color: tab === t ? c.primary : c.mutedForeground }]}>
              {t === "received" ? "Devices I Collected" : "Devices I Assigned"}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={c.primary} size="large" />
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={(t) => t.id}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.primary} />}
          contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 40, gap: 12, flexGrow: 1 }}
          ListEmptyComponent={
            <View style={[styles.empty, { backgroundColor: c.card, borderColor: c.border }]}>
              <Feather name="package" size={36} color={c.mutedForeground} />
              <Text style={[styles.emptyText, { color: c.mutedForeground }]}>No transactions yet</Text>
            </View>
          }
          renderItem={({ item }) => {
            const sc = STATUS_CONFIG[item.status];
            const isOwner = item.ownerId === user?.uid;
            return (
              <View style={[styles.txCard, { backgroundColor: c.card, borderColor: c.border }]}>
                <View style={styles.txHeader}>
                  <View style={[styles.statusBadge, { backgroundColor: sc.bg }]}>
                    <Feather name={sc.icon} size={14} color={sc.text} />
                    <Text style={[styles.statusText, { color: sc.text }]}>{sc.label}</Text>
                  </View>
                  <Text style={[styles.txDate, { color: c.mutedForeground }]}>
                    {new Date(item.assignedAt).toLocaleDateString("en-NG")}
                  </Text>
                </View>
                <Text style={[styles.txDevice, { color: c.foreground }]}>
                  {item.deviceBrand} {item.deviceModel}
                </Text>
                <Text style={[styles.txImei, { color: c.mutedForeground }]}>IMEI: {item.deviceImei}</Text>
                <View style={styles.txParties}>
                  <View style={styles.txParty}>
                    <Text style={[styles.partyLabel, { color: c.mutedForeground }]}>Owner</Text>
                    <Text style={[styles.partyName, { color: c.foreground }]}>{item.ownerName}</Text>
                    <Text style={[styles.partyShop, { color: c.mutedForeground }]}>{item.ownerShop}</Text>
                  </View>
                  <Feather name="arrow-right" size={18} color={c.mutedForeground} />
                  <View style={styles.txParty}>
                    <Text style={[styles.partyLabel, { color: c.mutedForeground }]}>Collector</Text>
                    <Text style={[styles.partyName, { color: c.foreground }]}>{item.collectorName}</Text>
                    <Text style={[styles.partyShop, { color: c.mutedForeground }]}>{item.collectorShop}</Text>
                  </View>
                </View>
                <View style={[styles.priceRow, { borderTopColor: c.border }]}>
                  <Text style={[styles.priceLabel, { color: c.mutedForeground }]}>Assigned Price</Text>
                  <Text style={[styles.priceValue, { color: c.foreground }]}>
                    ₦{item.assignedPrice.toLocaleString()}
                  </Text>
                </View>
                {item.status === "assigned" && isOwner && (
                  <View style={styles.actionRow}>
                    <TouchableOpacity
                      onPress={() => handleUpdateStatus(item.id, "returned")}
                      disabled={!!updatingId}
                      style={[styles.actionBtn, { backgroundColor: "#dcfce7" }]}
                    >
                      <Feather name="corner-down-left" size={14} color="#16a34a" />
                      <Text style={[styles.actionBtnText, { color: "#16a34a" }]}>Returned</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleUpdateStatus(item.id, "paid")}
                      disabled={!!updatingId}
                      style={[styles.actionBtn, { backgroundColor: "#dbeafe" }]}
                    >
                      <Feather name="check" size={14} color="#1e40af" />
                      <Text style={[styles.actionBtnText, { color: "#1e40af" }]}>Paid</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleUpdateStatus(item.id, "theft")}
                      disabled={!!updatingId}
                      style={[styles.actionBtn, { backgroundColor: "#fee2e2" }]}
                    >
                      <Feather name="alert-triangle" size={14} color="#dc2626" />
                      <Text style={[styles.actionBtnText, { color: "#dc2626" }]}>Theft</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1 },
  backBtn: { padding: 4 },
  headerTitle: { fontFamily: "Inter_700Bold", fontSize: 20 },
  tabs: { flexDirection: "row", margin: 12, borderRadius: 10, padding: 4 },
  tabBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: "center" },
  tabText: { fontFamily: "Inter_600SemiBold", fontSize: 13 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  empty: { alignItems: "center", gap: 10, padding: 40, borderRadius: 14, borderWidth: 1 },
  emptyText: { fontFamily: "Inter_400Regular", fontSize: 14 },
  txCard: { borderRadius: 14, borderWidth: 1, padding: 16, gap: 10 },
  txHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  statusBadge: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  statusText: { fontFamily: "Inter_600SemiBold", fontSize: 12 },
  txDate: { fontFamily: "Inter_400Regular", fontSize: 12 },
  txDevice: { fontFamily: "Inter_700Bold", fontSize: 16 },
  txImei: { fontFamily: "Inter_400Regular", fontSize: 12 },
  txParties: { flexDirection: "row", alignItems: "center", gap: 12 },
  txParty: { flex: 1 },
  partyLabel: { fontFamily: "Inter_400Regular", fontSize: 11 },
  partyName: { fontFamily: "Inter_600SemiBold", fontSize: 13 },
  partyShop: { fontFamily: "Inter_400Regular", fontSize: 12 },
  priceRow: { flexDirection: "row", justifyContent: "space-between", paddingTop: 10, borderTopWidth: 1 },
  priceLabel: { fontFamily: "Inter_400Regular", fontSize: 13 },
  priceValue: { fontFamily: "Inter_700Bold", fontSize: 15 },
  actionRow: { flexDirection: "row", gap: 8 },
  actionBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5, paddingVertical: 8, borderRadius: 8 },
  actionBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 12 },
});
