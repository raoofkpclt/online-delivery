import logoBadge from "../../assets/logo-badge.png?inline";
/** Brand colour sampled from the logo. */
export const BRAND_GREEN = "#007A55";

type SpinnerProps = {
  /** Diameter in px. */
  size?: number;
  /** "brand" = green ring (for white pages), "light" = white ring (for green backgrounds / buttons). */
  tone?: "brand" | "light";
  className?: string;
};

/** The one spinner used everywhere. Use it inside buttons, cards, lists and anywhere data is loading. */
export function Spinner({ size = 28, tone = "brand", className = "" }: SpinnerProps) {
  const ring = tone === "light" ? "border-white/30 border-t-white" : "border-emerald-700/20 border-t-[#007A55]";
  return (
    <span
      role="status"
      aria-label="Loading"
      style={{ width: size, height: size }}
      className={`inline-block animate-spin rounded-full border-[3px] ${ring} ${className}`}
    />
  );
}

type PageLoaderProps = {
  /** true = covers the whole screen (app start, refresh). false = fills its parent (page sections). */
  fullScreen?: boolean;
  /** Optional line under the spinner, e.g. "Loading your orders…" */
  label?: string;
};

/**
 * Branded loading screen: green background, the Rahath logo and a white spinner.
 * The logo image has the same green background, so it blends in seamlessly.
 */
export function PageLoader({ fullScreen = true, label }: PageLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{ backgroundColor: BRAND_GREEN }}
      className={`flex flex-col items-center justify-center gap-6 px-6 text-white ${
        fullScreen ? "fixed inset-0 z-[100]" : "min-h-[50vh] w-full rounded-2xl"
      }`}
    >
      <img src={logoBadge} alt="Rahath" width={220} height={116} decoding="async" className="h-auto w-44 select-none sm:w-56" draggable={false} />
      <Spinner size={34} tone="light" />
      {label ? <p className="text-sm font-medium text-white/90">{label}</p> : <span className="sr-only">Loading</span>}
    </div>
  );
}

/** Small centred spinner for sections on a white page (product lists, orders, etc.). */
export function SectionLoader({ label }: { label?: string }) {
  return (
    <div role="status" className="flex min-h-[200px] w-full flex-col items-center justify-center gap-3 py-10">
      <Spinner size={32} />
      {label && <p className="text-sm text-slate-500">{label}</p>}
    </div>
  );
}