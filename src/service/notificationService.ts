import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  type QueryDocumentSnapshot,
  type Timestamp,
} from "firebase/firestore";
import { db } from "../config/firbase/firebase";
import { AppError } from "./authService";
import type { OrderStatus } from "../utils/types";

/** Recipient id used for the shared admin inbox (every admin sees these). */
export const ADMIN_INBOX = "admin";

const COL = "notifications";
const CAMPAIGNS = "notificationCampaigns";

export type NotificationType = "order_new" | "order_status" | "offer" | "message";

export type AppNotification = {
  id: string;
  /** a customer's uid, or ADMIN_INBOX */
  recipientId: string;
  type: NotificationType;
  title: string;
  body: string;
  /** in-app route opened when the notification is tapped, e.g. "/shop" */
  link: string;
  orderId: string | null;
  read: boolean;
  createdAt: Timestamp | null;
};

const fromDoc = (d: QueryDocumentSnapshot): AppNotification => ({
  id: d.id,
  ...(d.data() as Omit<AppNotification, "id">),
});

/* ───────── helpers ───────── */

/** Only allow in-app paths. Customers are never sent to /admin pages. */
export function safeLink(link: string | null | undefined, opts: { allowAdmin?: boolean } = {}): string {
  if (!link || !link.startsWith("/") || link.startsWith("//")) return "/";
  if (link.startsWith("/admin") && !opts.allowAdmin) return "/";
  return link;
}

export function timeAgo(ts: Timestamp | null | undefined): string {
  if (!ts) return "Just now";
  const s = Math.max(0, Math.floor((Date.now() - ts.toMillis()) / 1000));
  if (s < 60) return "Just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hr ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d} ${d === 1 ? "day" : "days"} ago`;
  return ts.toDate().toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

/* ───────── reading (customer inbox and admin inbox) ───────── */

/** Needs the composite index in firestore.indexes.json (recipientId + createdAt). */
// export function watchNotifications(
//   recipientId: string,
//   onData: (list: AppNotification[]) => void,
//   onError: (e: unknown) => void,
// ) {
//   const q = query(
//     collection(db, COL),
//     where("recipientId", "==", recipientId),
//     orderBy("createdAt", "desc"),
//     limit(100),
//   );
//   return onSnapshot(q, (s) => onData(s.docs.map(fromDoc)), onError);
// }
export function watchNotifications(
  recipientId: string,
  onData: (list: AppNotification[]) => void,
  onError: (e: unknown) => void,
) {
  // Only one filter, so no composite index is needed. Newest first is done here instead.
  const q = query(collection(db, COL), where("recipientId", "==", recipientId));
  return onSnapshot(
    q,
    (s) => {
      const list = s.docs.map(fromDoc);
      list.sort((a, b) => (b.createdAt?.toMillis() ?? Date.now()) - (a.createdAt?.toMillis() ?? Date.now()));
      onData(list.slice(0, 100));
    },
    onError,
  );
}

/** Cheap listener for the bell badge: only unread items, no index needed. */
export function watchUnreadCount(recipientId: string, onCount: (n: number) => void) {
  const q = query(
    collection(db, COL),
    where("recipientId", "==", recipientId),
    where("read", "==", false),
    limit(100),
  );
  return onSnapshot(
    q,
    (s) => onCount(s.size),
    () => onCount(0),
  );
}

export const markRead = (id: string) => updateDoc(doc(db, COL, id), { read: true });

export async function markAllRead(ids: string[]) {
  for (let i = 0; i < ids.length; i += 400) {
    const batch = writeBatch(db);
    ids.slice(i, i + 400).forEach((id) => batch.update(doc(db, COL, id), { read: true }));
    await batch.commit();
  }
}

export const removeNotification = (id: string) => deleteDoc(doc(db, COL, id));

/* ───────── order notifications ───────── */

/** Customer placed an order -> admin inbox. Best effort: never blocks the order. */
export async function notifyAdminsNewOrder(o: {
  orderId: string;
  orderNo: string;
  customerName: string;
  total: number;
}) {
  try {
    await addDoc(collection(db, COL), {
      recipientId: ADMIN_INBOX,
      type: "order_new",
      title: `New order ${o.orderNo}`,
      body: `${o.customerName} · ₹${o.total.toLocaleString("en-IN")} · Cash on delivery`,
      link: `/admin/orders?order=${o.orderId}`,
      orderId: o.orderId,
      read: false,
      createdAt: serverTimestamp(),
    });
  } catch (e) {
    console.error("Could not notify the admin about the new order", e);
  }
}

/** Wording for each status change. Returns null for statuses that send nothing. */
export function orderStatusNotice(orderNo: string, status: OrderStatus): { title: string; body: string } | null {
  switch (status) {
    case "Confirmed":
      return { title: `Order ${orderNo} confirmed`, body: "We’ve confirmed your order and are getting it ready." };
    case "Out for delivery":
      return { title: `Order ${orderNo} is on the way`, body: "Your order is out for delivery. Please keep the cash ready." };
    case "Delivered":
      return { title: `Order ${orderNo} delivered`, body: "Thank you for shopping with us. Tap to see your bill and rate your order." };
    case "Cancelled":
      return { title: `Order ${orderNo} cancelled`, body: "Your order was cancelled. Contact us if you have any questions." };
    default:
      return null;
  }
}

/* ───────── admin: send offers and messages ───────── */

export type Customer = { id: string; name: string; email: string; phone: string };

/** All non-admin accounts. Assumes users/{uid} documents with an optional isAdmin flag. */
export async function listCustomers(): Promise<Customer[]> {
  const snap = await getDocs(collection(db, "users"));
  const out: Customer[] = [];
  snap.docs.forEach((d) => {
    const x = d.data() as Record<string, unknown>;
    if (x.isAdmin === true) return;
    out.push({
      id: d.id,
      name: String(x.name ?? ""),
      email: String(x.email ?? ""),
      phone: String(x.phone ?? ""),
    });
  });
  return out.sort((a, b) => (a.name || a.email).localeCompare(b.name || b.email));
}

export type Campaign = {
  id: string;
  type: "offer" | "message";
  title: string;
  body: string;
  link: string;
  audience: "all" | "user";
  userName: string | null;
  sentCount: number;
  createdAt: Timestamp | null;
};

export type SendInput = {
  type: "offer" | "message";
  title: string;
  body: string;
  link: string;
  audience: "all" | "user";
  userId?: string;
  userName?: string;
};

/** Sends one notification to every customer, or to one customer. Returns how many were sent. */
export async function sendCampaign(input: SendInput): Promise<number> {
  const title = input.title.trim();
  const body = input.body.trim();
  if (!title || !body) throw new AppError("Enter a title and a message.");

  const ids =
    input.audience === "user"
      ? input.userId
        ? [input.userId]
        : []
      : (await listCustomers()).map((c) => c.id);
  if (ids.length === 0) throw new AppError("There is nobody to send this to.");

  const link = safeLink(input.link);
  for (let i = 0; i < ids.length; i += 400) {
    const batch = writeBatch(db);
    ids.slice(i, i + 400).forEach((uid) =>
      batch.set(doc(collection(db, COL)), {
        recipientId: uid,
        type: input.type,
        title,
        body,
        link,
        orderId: null,
        read: false,
        createdAt: serverTimestamp(),
      }),
    );
    await batch.commit();
  }

  await addDoc(collection(db, CAMPAIGNS), {
    type: input.type,
    title,
    body,
    link,
    audience: input.audience,
    userName: input.audience === "user" ? input.userName ?? null : null,
    sentCount: ids.length,
    createdAt: serverTimestamp(),
  });
  return ids.length;
}

export async function listCampaigns(): Promise<Campaign[]> {
  const snap = await getDocs(query(collection(db, CAMPAIGNS), orderBy("createdAt", "desc"), limit(30)));
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Campaign, "id">) }));
}


/** Calls onNew for each notification that arrives AFTER the first load. Needs no index. */
export function watchIncoming(recipientId: string, onNew: (n: AppNotification) => void) {
  const q = query(
    collection(db, COL),
    where("recipientId", "==", recipientId),
    where("read", "==", false),
    limit(50),
  );
  const known = new Set<string>();
  let ready = false;

  return onSnapshot(
    q,
    (s) => {
      // the first server snapshot only records what already exists
      if (!ready) {
        s.docs.forEach((d) => known.add(d.id));
        if (!s.metadata.fromCache) ready = true;
        return;
      }
      s.docChanges().forEach((c) => {
        if (c.type === "added" && !known.has(c.doc.id)) {
          known.add(c.doc.id);
          onNew(fromDoc(c.doc));
        }
      });
    },
    () => {},
  );
}