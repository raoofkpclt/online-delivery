import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { useLocation, useNavigate } from "react-router-dom";
import { useNotifications } from "../../hooks/useNotifications";
import { markRead, safeLink, type AppNotification } from "../../service/notificationService";

/** Notifications per page inside the dropdown. */
const PAGE_SIZE = 8;

type Kind = "order" | "offer" | "message";

/* ───────── reading a notification safely ───────── */
// Fields are read defensively so this compiles with your AppNotification type as it is.
const rec = (n: AppNotification) => n as unknown as Record<string, unknown>;

/** Anything that is not an offer or a message is treated as an order update. */
function kindOf(n: AppNotification): Kind {
  const t = String(rec(n).type ?? "").toLowerCase();
  if (t.includes("offer")) return "offer";
  if (t.includes("message")) return "message";
  return "order";
}
const KIND_LABEL: Record<Kind, string> = { order: "Order", offer: "Offer", message: "Message" };
const KIND_CHIP: Record<Kind, string> = {
  order: "bg-emerald-50 text-emerald-700",
  offer: "bg-amber-50 text-amber-700",
  message: "bg-violet-50 text-violet-700",
};

const titleOf = (n: AppNotification) => String(rec(n).title ?? "");
const bodyOf = (n: AppNotification) => String(rec(n).body ?? "");

/** Turns a Firestore Timestamp, Date, number or string into a Date. */
function dateOf(n: AppNotification): Date | null {
  const v = rec(n).createdAt as unknown;
  let d: Date | null = null;
  if (v instanceof Date) d = v;
  else if (typeof v === "number" || typeof v === "string") d = new Date(v);
  else if (v && typeof v === "object") {
    const o = v as { toDate?: () => Date; seconds?: number; _seconds?: number };
    if (typeof o.toDate === "function") d = o.toDate();
    else if (typeof (o.seconds ?? o._seconds) === "number") d = new Date((o.seconds ?? o._seconds)! * 1000);
  }
  return d && !Number.isNaN(d.getTime()) ? d : null;
}

const timeFmt = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
const dayFmt = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" });
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

type Group = { key: string; label: string; items: AppNotification[] };

/** Splits a list (newest first) into Today / Yesterday / dated sections. */
function groupByDay(list: AppNotification[]): Group[] {
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const groups: Group[] = [];
  for (const n of list) {
    const d = dateOf(n);
    const key = d ? dayKey(d) : "recent";
    const label = !d ? "Just now" : key === dayKey(now) ? "Today" : key === dayKey(yesterday) ? "Yesterday" : dayFmt.format(d);
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.items.push(n);
    else groups.push({ key, label, items: [n] });
  }
  return groups;
}

/** A short two-note chime. Browsers may block it until the person has tapped something on the page. */
function chime() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const t0 = ctx.currentTime;
    [660, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = t0 + i * 0.14;
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.15, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.22);
    });
    window.setTimeout(() => void ctx.close().catch(() => undefined), 700);
  } catch {
    /* ignore: sound is optional */
  }
}

/* ───────── icons ───────── */
function Svg({ d, className = "h-5 w-5" }: { d: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}
const BELL = "M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0";
const CLOSE = "M6 6l12 12M18 6 6 18";

const pageBtn =
  "min-h-10 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-white";

type Props = {
  /** The signed-in user's id (customers) or ADMIN_INBOX (admin). */
  recipientId: string;
  /** Not used by the dropdown any more; kept so existing <NotificationBell to="..." /> calls still compile. */
  to?: string;
  /** Set true when the bell is used in the admin area so /admin links are allowed. */
  allowAdmin?: boolean;
};

/**
 * Bell with an unread badge. Tapping it drops a notifications panel down from the bell,
 * at the top right of the screen: list grouped by day, with pages.
 */
export default function NotificationBell({ recipientId, allowAdmin = false }: Props) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { items, unread, loading, error } = useNotifications(recipientId);

  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(0);
  const [pos, setPos] = useState({ top: 0, right: 0 });
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const seen = useRef<Set<string> | null>(null);

  const badge = unread > 99 ? "99+" : String(unread);

  const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const safePage = Math.min(page, pages - 1);
  const pageItems = items.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);
  const groups = useMemo(() => groupByDay(pageItems), [pageItems]);

  const close = useCallback(() => setOpen(false), []);

  // play a chime when a new unread notification arrives while the app is open
  useEffect(() => {
    if (loading) return;
    const ids = new Set(items.map((n) => n.id));
    if (seen.current === null) {
      seen.current = ids; // first load: do not chime for what was already there
      return;
    }
    const fresh = items.some((n) => !n.read && !seen.current!.has(n.id));
    seen.current = ids;
    if (fresh && document.visibilityState === "visible") chime();
  }, [items, loading]);

  // line the dropdown up under the bell
  const place = useCallback(() => {
    const r = buttonRef.current?.getBoundingClientRect();
    if (r) setPos({ top: Math.round(r.bottom + 8), right: Math.max(12, Math.round(window.innerWidth - r.right)) });
  }, []);

  useEffect(() => {
    if (!open) return;
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [open, place]);

  // close when the page changes
  useEffect(() => {
    close();
  }, [pathname, close]);

  // Escape closes (focus goes back to the bell)
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        close();
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, close]);

  // phones: stop the page scrolling behind the panel
  useEffect(() => {
    if (!open || window.innerWidth >= 768) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  function goToPage(p: number) {
    setPage(p);
    listRef.current?.scrollTo({ top: 0 });
  }

  function openOne(n: AppNotification) {
    if (!n.read) markRead(n.id).catch((e) => console.error(e));
    close();
    navigate(safeLink(n.link, allowAdmin ? { allowAdmin: true } : undefined));
  }

  const panelStyle = { "--bell-top": `${pos.top}px`, "--bell-right": `${pos.right}px` } as CSSProperties;

  // Rendered in <body> so the sticky header can never hide or clip it.
  const panel = open
    ? createPortal(
        <div className="fixed inset-0 z-[80]">
          {/* light dim on phones, invisible click-catcher on larger screens */}
          <button
            type="button"
            aria-label="Close notifications"
            tabIndex={-1}
            onClick={close}
            className="absolute inset-0 cursor-default bg-slate-900/25 md:bg-transparent"
          />

          <div
            role="dialog"
            aria-modal="true"
            aria-label="Notifications"
            style={panelStyle}
            className="absolute left-3 right-3 flex max-h-[calc(100dvh_-_var(--bell-top)_-_1rem)] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200
                       [top:var(--bell-top)] md:left-auto md:w-[30rem] md:max-h-[calc(100dvh_-_var(--bell-top)_-_1.5rem)] md:[right:var(--bell-right)]"
          >
            {/* title */}
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
              <h2 className="text-lg font-semibold text-slate-900">Notifications</h2>
              <button
                type="button"
                onClick={close}
                aria-label="Close notifications"
                className="-mr-1 shrink-0 rounded-full p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40"
              >
                <Svg d={CLOSE} className="h-5 w-5" />
              </button>
            </div>

            {/* list, grouped by day */}
            <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain" role="region" aria-label="Notification list">
              {loading ? (
                <ul aria-busy="true" aria-label="Loading notifications">
                  {[0, 1, 2].map((i) => (
                    <li key={i} className="flex animate-pulse gap-3 border-b border-slate-100 px-4 py-4">
                      <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-slate-200" />
                      <span className="flex-1 space-y-2">
                        <span className="block h-4 w-2/5 rounded bg-slate-100" />
                        <span className="block h-3 w-4/5 rounded bg-slate-100" />
                      </span>
                    </li>
                  ))}
                </ul>
              ) : error ? (
                <p role="alert" className="px-4 py-12 text-center text-sm text-red-700">
                  {typeof error === "string" ? error : "Notifications could not be loaded. Try again in a moment."}
                </p>
              ) : items.length === 0 ? (
                <div className="flex flex-col items-center px-4 py-14 text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                    <Svg d={BELL} className="h-6 w-6" />
                  </span>
                  <p className="mt-3 text-sm font-semibold text-slate-900">No notifications yet</p>
                  <p className="mt-1 max-w-xs text-sm text-slate-500">Order updates, offers and messages will show up here.</p>
                </div>
              ) : (
                groups.map((g) => (
                  <section key={g.key} aria-label={g.label}>
                    <h3 className="sticky top-0 z-10 border-b border-slate-100 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-500">
                      {g.label}
                    </h3>
                    <ul>
                      {g.items.map((n) => {
                        const kind = kindOf(n);
                        const isNew = !n.read;
                        const d = dateOf(n);
                        return (
                          <li key={n.id} className="border-b border-slate-100 last:border-0">
                            <button
                              type="button"
                              onClick={() => openOne(n)}
                              className={`flex w-full items-start gap-3 px-4 py-3.5 text-left hover:bg-slate-50 focus:outline-none focus-visible:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-600/40 ${
                                isNew ? "bg-emerald-50/40" : ""
                              }`}
                            >
                              <span
                                className={`mt-2 h-2.5 w-2.5 shrink-0 rounded-full ${isNew ? "bg-emerald-500" : "bg-transparent"}`}
                                aria-label={isNew ? "Unread" : undefined}
                              />
                              <span className="min-w-0 flex-1">
                                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                  <span className={`text-[15px] ${isNew ? "font-semibold text-slate-900" : "font-medium text-slate-700"}`}>
                                    {titleOf(n)}
                                  </span>
                                  <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${KIND_CHIP[kind]}`}>
                                    {KIND_LABEL[kind]}
                                  </span>
                                </span>
                                <span className="mt-1 block break-words text-sm text-slate-600">{bodyOf(n)}</span>
                                {d && <span className="mt-1 block text-xs text-slate-400">{timeFmt.format(d).toLowerCase()}</span>}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                ))
              )}
            </div>

            {/* pages */}
            {pages > 1 && (
              <div className="flex shrink-0 items-center justify-between gap-2 border-t border-slate-100 px-4 py-3">
                <button type="button" onClick={() => goToPage(safePage - 1)} disabled={safePage === 0} className={pageBtn}>
                  ‹ Newer
                </button>
                <p className="text-center text-sm text-slate-500">
                  Page {safePage + 1} of {pages} · {items.length} total
                </p>
                <button type="button" onClick={() => goToPage(safePage + 1)} disabled={safePage >= pages - 1} className={pageBtn}>
                  Older ›
                </button>
              </div>
            )}
          </div>
        </div>,
        document.body,
      )
    : null;

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
        className={`relative rounded-full p-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40 ${
          open ? "bg-emerald-50 text-emerald-700" : "text-slate-700 hover:bg-slate-100"
        }`}
      >
        <Svg d={BELL} className="h-6 w-6" />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-semibold text-white ring-2 ring-white">
            {badge}
          </span>
        )}
      </button>
      {panel}
    </>
  );
}