import {
  collection,
  doc,
  setDoc,
  getDoc,
  query,
  where,
  getDocs,
  addDoc,
  updateDoc,
  serverTimestamp,
  orderBy,
  limit,
} from "firebase/firestore";
import { db } from "@/lib/firebase";

export type DeviceStatus = "clean" | "stolen" | "flagged" | "unknown";

export type DeviceRecord = {
  id: string;
  imei?: string;
  serialNumber?: string;
  brand: string;
  model: string;
  color: string;
  status: DeviceStatus;
  reportedBy: string;
  reporterName: string;
  reportedAt: number;
  description: string;
  receiptUrl?: string;
  policeReportUrl?: string;
};

export type TransactionRecord = {
  id: string;
  ownerId: string;
  ownerName: string;
  ownerShop: string;
  collectorId: string;
  collectorName: string;
  collectorShop: string;
  deviceImei: string;
  deviceModel: string;
  deviceBrand: string;
  assignedPrice: number;
  status: "assigned" | "returned" | "paid" | "theft";
  assignedAt: number;
  resolvedAt?: number;
  notes?: string;
  agreementAccepted: boolean;
};

export async function checkDeviceByIMEI(
  imei: string
): Promise<DeviceRecord | null> {
  const q = query(collection(db, "devices"), where("imei", "==", imei));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  return { id: snap.docs[0].id, ...snap.docs[0].data() } as DeviceRecord;
}

export async function checkDeviceBySerial(
  serial: string
): Promise<DeviceRecord | null> {
  const q = query(
    collection(db, "devices"),
    where("serialNumber", "==", serial)
  );
  const snap = await getDocs(q);
  if (snap.empty) return null;
  return { id: snap.docs[0].id, ...snap.docs[0].data() } as DeviceRecord;
}

export async function reportStolenDevice(
  data: Omit<DeviceRecord, "id">
): Promise<string> {
  const ref = await addDoc(collection(db, "devices"), {
    ...data,
    reportedAt: Date.now(),
  });
  return ref.id;
}

export async function createTransaction(
  data: Omit<TransactionRecord, "id">
): Promise<string> {
  const ref = await addDoc(collection(db, "transactions"), {
    ...data,
    assignedAt: Date.now(),
  });
  return ref.id;
}

export async function updateTransaction(
  id: string,
  data: Partial<TransactionRecord>
): Promise<void> {
  await updateDoc(doc(db, "transactions", id), {
    ...data,
    resolvedAt: Date.now(),
  } as Record<string, unknown>);
}

export async function getMyTransactions(
  uid: string
): Promise<TransactionRecord[]> {
  const q = query(
    collection(db, "transactions"),
    where("collectorId", "==", uid),
    orderBy("assignedAt", "desc"),
    limit(50)
  );
  const snap = await getDocs(q);
  return snap.docs.map(
    (d) => ({ id: d.id, ...d.data() } as TransactionRecord)
  );
}

export async function getShopTransactions(
  ownerId: string
): Promise<TransactionRecord[]> {
  const q = query(
    collection(db, "transactions"),
    where("ownerId", "==", ownerId),
    orderBy("assignedAt", "desc"),
    limit(100)
  );
  const snap = await getDocs(q);
  return snap.docs.map(
    (d) => ({ id: d.id, ...d.data() } as TransactionRecord)
  );
}
