import { Capacitor } from "@capacitor/core";
import { FirebaseMessaging } from "@capacitor-firebase/messaging";
import { deleteDoc, doc, serverTimestamp, setDoc } from "firebase/firestore";
import {db } from "../config/firbase/firebase";
import { safeLink } from "./notificationService";

let currentToken: string | null = null;
let listening = false;

/**
 * Android / iOS apps only (does nothing on the web).
 * Asks for permission, saves this device's FCM token under deviceTokens/{token},
 * and opens the right page when a push notification is tapped.
 */
export async function registerPush(uid: string, openLink: (link: string) => void) {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const perm = await FirebaseMessaging.requestPermissions();
    if (perm.receive !== "granted") return;

    const { token } = await FirebaseMessaging.getToken();
    currentToken = token;
    // doc id = token, so one device is never stored twice
    await setDoc(doc(db, "deviceTokens", token), {
      uid,
      platform: Capacitor.getPlatform(),
      updatedAt: serverTimestamp(),
    });

    if (!listening) {
      listening = true;
      await FirebaseMessaging.addListener("notificationActionPerformed", (event) => {
        const data = event.notification?.data as { link?: string } | undefined;
        // admins get /admin links from their own notifications; the pages themselves are still guarded
        openLink(safeLink(data?.link, { allowAdmin: true }));
      });
    }
  } catch (e) {
    console.error("Push notifications could not be set up", e);
  }
}

/** Call BEFORE signing out, so this phone stops getting the previous user's notifications. */
export async function unregisterPush() {
  if (!Capacitor.isNativePlatform() || !currentToken) return;
  try {
    await deleteDoc(doc(db, "deviceTokens", currentToken));
    await FirebaseMessaging.deleteToken();
  } catch (e) {
    console.error(e);
  }
  currentToken = null;
}
