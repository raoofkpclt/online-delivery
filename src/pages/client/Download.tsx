import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Capacitor } from "@capacitor/core";
import Footer from "../../components/client/Footer"; // ← same paths as your Notifications page
import Navbar from "../../components/client/Navbar";
import { useCart } from "../../routes/client/ Cartcontext"; // ← same path your other pages use
import { usePwaInstall } from "../../Pwa"; // ← adjust to where your pwa.ts lives

/** Put the APK in client/public/downloads/ and it is served from this address. */
const APK_URL = "/downloads/rahath.apk";
const APK_FILE_NAME = "Rahath.apk";

type Platform = "android" | "ios" | "other";

function detectPlatform(): Platform {
  const ua = navigator.userAgent;
  if (/android/i.test(ua)) return "android";
  // iPadOS 13+ reports itself as a Mac, so also check for a touch screen
  if (/iPhone|iPad|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) return "ios";
  return "other";
}

/** True inside the Android/iOS app, or when the site was added to the home screen. */
function isInstalled(): boolean {
  if (Capacitor.isNativePlatform()) return true;
  const nav = navigator as Navigator & { standalone?: boolean };
  return window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true;
}

/** Chrome, Firefox, Edge and others on iOS add these tokens to the user agent. */
function isIosSafari(): boolean {
  return !/CriOS|FxiOS|EdgiOS|OPiOS|GSA/i.test(navigator.userAgent);
}

function isIpad(): boolean {
  return /iPad/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

/* ───────── icons ───────── */
const PATHS = {
  download: "M12 4v11M7 11l5 5 5-5M5 20h14",
  share: "M12 15V3M8 7l4-4 4 4M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1",
  plusSquare: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM12 8v8M8 12h8",
  check: "M5 13l4 4L19 7",
  phone: "M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM11 18h2",
} as const;

function Svg({ d, className = "h-5 w-5" }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

/** Inline icon that sits in a sentence, so people can match it to the button on their screen. */
const Inline = ({ d }: { d: string }) => (
  <span className="mx-0.5 inline-flex translate-y-1 items-center justify-center rounded-md bg-slate-100 p-1 text-emerald-700">
    <Svg d={d} className="h-4 w-4" />
  </span>
);

function Steps({ items }: { items: ReactNode[] }) {
  return (
    <ol className="mt-6 space-y-4">
      {items.map((step, i) => (
        <li key={i} className="flex gap-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-200">
            {i + 1}
          </span>
          <div className="min-w-0 pt-0.5 text-[15px] leading-6 text-slate-700">{step}</div>
        </li>
      ))}
    </ol>
  );
}

function Card({
  title,
  subtitle,
  recommended,
  className = "",
  children,
}: {
  title: string;
  subtitle: string;
  recommended: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={`rounded-3xl bg-white p-6 shadow-sm sm:p-7 ${
        recommended ? "ring-2 ring-emerald-600" : "ring-1 ring-slate-200"
      } ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold text-slate-900">{title}</h2>
          <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>
        </div>
        {recommended && (
          <span className="shrink-0 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
            For your phone
          </span>
        )}
      </div>
      {children}
    </section>
  );
}

/**
 * Bottom sheet that guides iPhone/iPad users through "Add to Home Screen".
 * Apple gives websites no API to do this in one tap, so we point at Safari's Share button instead.
 */
function IosInstallSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  const ipad = isIpad();
  const safari = isIosSafari();

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Add Rahath to Home Screen">
      <button className="absolute inset-0 bg-black/50" onClick={onClose} aria-label="Close" />

      <div className="absolute inset-x-0 bottom-0 rounded-t-3xl bg-white p-6 pb-24 shadow-2xl sm:mx-auto sm:max-w-md">
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-slate-200" />
        <h3 className="text-lg font-semibold text-slate-900">Add Rahath to your Home Screen</h3>

        {!safari && (
          <p className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
            For best results, open this page in <strong>Safari</strong>.
          </p>
        )}

        <Steps
          items={[
            <>
              Tap the <strong className="font-semibold text-slate-900">Share</strong> button <Inline d={PATHS.share} />{" "}
              {ipad ? "at the top right of Safari" : "at the bottom of Safari"}.
            </>,
            <>
              Scroll down and tap <strong className="font-semibold text-slate-900">Add to Home Screen</strong>{" "}
              <Inline d={PATHS.plusSquare} />.
            </>,
            <>
              Tap <strong className="font-semibold text-slate-900">Add</strong>. Done!
            </>,
          ]}
        />

        <button
          onClick={onClose}
          className="mt-6 min-h-12 w-full rounded-xl bg-slate-100 text-base font-semibold text-slate-700 hover:bg-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40"
        >
          Got it
        </button>
      </div>

      {/* bouncing arrow pointing at Safari's Share button */}
      <div
        className={`pointer-events-none absolute animate-bounce text-white ${
          ipad ? "right-6 top-2" : "bottom-2 left-1/2 -translate-x-1/2"
        }`}
      >
        <svg
          viewBox="0 0 24 24"
          className={`h-10 w-10 ${ipad ? "-rotate-90" : ""}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 4v14M6 14l6 6 6-6" />
        </svg>
      </div>
    </div>
  );
}

/** Where customers get the app: an APK for Android, "Add to Home Screen" steps for iPhone. */
export default function Download() {
  const { count } = useCart();
  const { canInstall, install } = usePwaInstall();
  const [platform] = useState<Platform>(detectPlatform);
  const [installed] = useState<boolean>(isInstalled);
  const [sheetOpen, setSheetOpen] = useState(false);

  const onIos = platform === "ios";
  const onAndroid = platform === "android";

  async function handleInstallClick() {
    if (canInstall) {
      await install(); // Chrome / Edge: real one-tap install dialog
    } else if (onIos) {
      setSheetOpen(true); // iOS: guided sheet (the only thing Apple allows)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-20 md:pb-0">
      <Navbar cartCount={count} />

      <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-10">
        {/* intro */}
        <header className="rounded-3xl bg-emerald-700 px-6 py-9 text-white sm:px-10 sm:py-12">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
            <Svg d={PATHS.phone} className="h-6 w-6" />
          </span>
          <h1 className="mt-5 text-3xl font-semibold tracking-tight sm:text-4xl">Get the Rahath app</h1>
          <p className="mt-3 max-w-xl text-base text-emerald-50 sm:text-lg">
            Order fresh groceries in a few taps, with order updates and offers right on your phone. It takes less than a minute to set up.
          </p>
          {platform === "other" && !installed && (
            <p className="mt-4 text-sm text-emerald-100">Open this page on your phone to install the app.</p>
          )}
        </header>

        {installed ? (
          <section className="mt-6 flex flex-col items-start gap-4 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:flex-row sm:items-center sm:p-7">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
              <Svg d={PATHS.check} className="h-6 w-6" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-semibold text-slate-900">You’re already using the Rahath app</h2>
              <p className="text-sm text-slate-500">Nothing more to install. Happy shopping!</p>
            </div>
            <Link
              to="/shop"
              className="flex min-h-11 items-center justify-center rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40 focus-visible:ring-offset-2"
            >
              Continue shopping
            </Link>
          </section>
        ) : (
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            {/* Android */}
            <Card
              title="Android"
              subtitle="Install the app file (APK)"
              recommended={onAndroid}
              className={onIos ? "order-2" : "order-1"}
            >
              <a
                href={APK_URL}
                download={APK_FILE_NAME}
                className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-base font-semibold text-white shadow-sm hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40 focus-visible:ring-offset-2"
              >
                <Svg d={PATHS.download} />
                Download APK
              </a>

              {/* One-tap web app install, shown only when the browser offers it */}
              {canInstall && (
                <button
                  onClick={handleInstallClick}
                  className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-white px-5 text-base font-semibold text-emerald-700 ring-1 ring-emerald-600 hover:bg-emerald-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40 focus-visible:ring-offset-2"
                >
                  <Svg d={PATHS.plusSquare} />
                  Install web app instead
                </button>
              )}

              <Steps
                items={[
                  <>Tap <strong className="font-semibold text-slate-900">Download APK</strong> and wait for the download to finish.</>,
                  <>Open the file from the download notification, or from your <strong className="font-semibold text-slate-900">Files</strong> or <strong className="font-semibold text-slate-900">Downloads</strong> app.</>,
                  <>If your phone asks, allow your browser to <strong className="font-semibold text-slate-900">install unknown apps</strong>. This is normal for apps that are not from Google Play.</>,
                  <>Tap <strong className="font-semibold text-slate-900">Install</strong>, then <strong className="font-semibold text-slate-900">Open</strong>.</>,
                ]}
              />
              <p className="mt-5 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
                Only install the app from this page. Play Protect may show a warning for apps from outside the Play Store. Choose
                “Install anyway”.
              </p>
            </Card>

            {/* iPhone */}
            <Card
              title="iPhone and iPad"
              subtitle="Add Rahath to your Home Screen"
              recommended={onIos}
              className={onIos ? "order-1" : "order-2"}
            >
              <button
                onClick={handleInstallClick}
                className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-base font-semibold text-white shadow-sm hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40 focus-visible:ring-offset-2"
              >
                <Svg d={PATHS.download} />
                Download the app
              </button>

              <Steps
                items={[
                  <>Open this page in <strong className="font-semibold text-slate-900">Safari</strong>.</>,
                  <>Tap the <strong className="font-semibold text-slate-900">Share</strong> button <Inline d={PATHS.share} /> in the toolbar.</>,
                  <>Scroll down and tap <strong className="font-semibold text-slate-900">Add to Home Screen</strong> <Inline d={PATHS.plusSquare} />. If you don’t see it, tap <strong className="font-semibold text-slate-900">More</strong> first.</>,
                  <>Tap <strong className="font-semibold text-slate-900">Add</strong>. The Rahath icon now appears on your Home Screen.</>,
                ]}
              />
              <p className="mt-5 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
                Open Rahath from the icon on your Home Screen. It opens full screen, like any other app.
              </p>
            </Card>
          </div>
        )}
      </main>

      <IosInstallSheet open={sheetOpen} onClose={() => setSheetOpen(false)} />
      <Footer />
    </div>
  );
}