import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";
import { onDocumentCreated } from "firebase-functions/v2/firestore";

initializeApp();

// ← must match the location of your Firestore database (Firebase console > Firestore > Data)
const REGION = "asia-south1";

const BAD_TOKEN = [
  "messaging/registration-token-not-registered",
  "messaging/invalid-registration-token",
];

/**
 * Every document added to `notifications` becomes a push notification on the
 * recipient's phone(s). The in-app list works without this; this only adds the
 * phone alert when the app is closed.
 *
 * recipientId = a customer's uid  -> that customer's devices
 * recipientId = "admin"           -> the devices of every user with isAdmin == true
 */
export const pushOnNotification = onDocumentCreated(
  { document: "notifications/{id}", region: REGION },
  async (event) => {
    const n = event.data?.data();
    if (!n) return;

    const db = getFirestore();

    let uids: string[];
    if (n.recipientId === "admin") {
      const admins = await db.collection("users").where("isAdmin", "==", true).get();
      uids = admins.docs.map((d) => d.id); // users/{uid}
    } else {
      uids = [String(n.recipientId)];
    }
    if (uids.length === 0) return;

    // `in` queries take up to 30 values
    const tokens: string[] = [];
    for (let i = 0; i < uids.length; i += 30) {
      const snap = await db
        .collection("deviceTokens")
        .where("uid", "in", uids.slice(i, i + 30))
        .get();
      snap.docs.forEach((d) => tokens.push(d.id));
    }
    if (tokens.length === 0) return;

    const res = await getMessaging().sendEachForMulticast({
      tokens,
      notification: { title: String(n.title ?? "Rahath"), body: String(n.body ?? "") },
      data: {
        link: String(n.link ?? "/"),
        type: String(n.type ?? ""),
        notificationId: event.params.id,
      },
      android: { priority: "high" },
      apns: { payload: { aps: { sound: "default" } } },
    });

    // forget phones that uninstalled the app
    const dead: string[] = [];
    res.responses.forEach((r, i) => {
      if (!r.success && r.error && BAD_TOKEN.includes(r.error.code)) dead.push(tokens[i]);
    });
    await Promise.all(dead.map((t) => db.collection("deviceTokens").doc(t).delete()));
  },
);
