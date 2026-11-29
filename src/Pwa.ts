import { useSyncExternalStore } from "react";
import { Capacitor } from "@capacitor/core";

/**
 * Makes the website installable.
 * - Chrome and Edge (Android and desktop) fire "beforeinstallprompt" once, early. We keep it here so the
 *   Download page can offer a real one-tap "Install web app" button, even if the person opens that page later.
 * - The service worker is registered on the website only, never inside the Android/iOS app.
 * Import this file once in main.tsx:  import "./pwa";
 */

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

let deferred: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // we show our own button instead of the browser's mini bar
    deferred = e as BeforeInstallPromptEvent;
    emit();
  });

  window.addEventListener("appinstalled", () => {
    deferred = null;
    emit();
  });

  if ("serviceWorker" in navigator && import.meta.env.PROD && !Capacitor.isNativePlatform()) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch((err) => console.error("Service worker could not start", err));
    });
  }
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

/** `canInstall` is true when the browser is ready to show its install dialog. `install()` opens it. */
export function usePwaInstall() {
  const canInstall = useSyncExternalStore(
    subscribe,
    () => deferred !== null,
    () => false,
  );

  async function install(): Promise<boolean> {
    const ev = deferred;
    if (!ev) return false;
    await ev.prompt();
    const { outcome } = await ev.userChoice;
    deferred = null;
    emit();
    return outcome === "accepted";
  }

  return { canInstall, install };
}