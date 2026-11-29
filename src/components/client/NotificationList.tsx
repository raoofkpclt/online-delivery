import { timeAgo, type AppNotification, type NotificationType } from "../../service/notificationService";

const META: Record<NotificationType, { label: string; icon: string; tone: string }> = {
  order_new: { label: "New order", icon: "M6 8h12l1 12H5L6 8ZM9 8a3 3 0 0 1 6 0", tone: "bg-amber-100 text-amber-800" },
  order_status: { label: "Order update", icon: "M3 7h11v9H3zM14 10h4l3 3v3h-7", tone: "bg-sky-100 text-sky-800" },
  offer: { label: "Offer", icon: "M3 12V4h8l10 10-8 8L3 12ZM8 8h.01", tone: "bg-emerald-100 text-emerald-800" },
  message: { label: "Message", icon: "M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z", tone: "bg-violet-100 text-violet-800" },
};

type Props = {
  items: AppNotification[];
  loading: boolean;
  error: string;
  emptyTitle?: string;
  emptyText?: string;
  onOpen: (n: AppNotification) => void;
  onRemove: (n: AppNotification) => void;
};

/** Shared list for the customer page and the admin inbox. */
export default function NotificationList({
  items,
  loading,
  error,
  emptyTitle = "No notifications yet",
  emptyText = "New updates will show up here.",
  onOpen,
  onRemove,
}: Props) {
  if (loading) {
    return (
      <div className="space-y-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-20 animate-pulse rounded-2xl bg-slate-200/70" />
        ))}
      </div>
    );
  }
  if (error) {
    return (
      <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">
        {error}
      </p>
    );
  }
  if (items.length === 0) {
    return (
      <div className="rounded-2xl bg-white px-6 py-12 text-center ring-1 ring-slate-200">
        <p className="font-medium text-slate-900">{emptyTitle}</p>
        <p className="mt-1 text-sm text-slate-500">{emptyText}</p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
      
      
      {items.map((n) => {
        const m = META[n.type] ?? META.message;
        return (
          <li key={n.id} className={`flex items-stretch ${n.read ? "" : "bg-emerald-50/50"}`}>
            <button
              type="button"
              onClick={() => onOpen(n)}
              className="flex min-w-0 flex-1 items-start gap-3 px-4 py-3.5 text-left hover:bg-slate-50 focus:outline-none focus-visible:bg-slate-50 sm:px-5"
            >
              <span className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${m.tone}`}>
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d={m.icon} />
                </svg>
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className={`truncate text-sm text-slate-900 ${n.read ? "font-medium" : "font-semibold"}`}>{n.title}</span>
                  {!n.read && <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-600" aria-label="Unread" />}
                </span>
                <span className="mt-0.5 block break-words text-sm text-slate-600">{n.body}</span>
                <span className="mt-1 block text-xs text-slate-400">
                  {m.label} · {timeAgo(n.createdAt)}
                </span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => onRemove(n)}
              aria-label="Delete notification"
              className="flex w-11 shrink-0 items-center justify-center text-lg text-slate-400 hover:bg-red-50 hover:text-red-600 focus:outline-none focus-visible:bg-red-50"
            >
              ×
            </button>
          </li>
        );
      })}
    </ul>
  );
}
