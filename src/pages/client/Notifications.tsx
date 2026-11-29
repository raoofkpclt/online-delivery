import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Footer from "../../components/client/Footer";
import Navbar from "../../components/client/Navbar";
import NotificationList from "../../components/client/NotificationList";
import { useNotifications } from "../../hooks/useNotifications";
import { useAuth } from "../../routes/AuthContext";
import { useCart } from "../../routes/client/ Cartcontext"; // ← same path your other pages use
import { getErrorMessage } from "../../service/authService";
import {
  markAllRead,
  markRead,
  removeNotification,
  safeLink,
  type AppNotification,
} from "../../service/notificationService";

const btn =
  "rounded-lg border border-slate-300 px-3 py-2.5 text-center text-sm font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-emerald-600/40 disabled:opacity-60 sm:py-2";

/** Customer notifications: order updates, offers and messages. Each one opens its own page. */
export default function Notifications() {
  const { user } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();
  const { items, unread, loading, error } = useNotifications(user?.uid);
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState(false);

  async function open(n: AppNotification) {
    if (!n.read) markRead(n.id).catch((e) => console.error(e));
    navigate(safeLink(n.link)); // order -> /orders, offer -> /shop, etc.
  }

  async function remove(n: AppNotification) {
    setActionError("");
    try {
      await removeNotification(n.id);
    } catch (e) {
      setActionError(getErrorMessage(e));
    }
  }

  async function readAll() {
    setActionError("");
    setBusy(true);
    try {
      await markAllRead(items.filter((n) => !n.read).map((n) => n.id));
    } catch (e) {
      setActionError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 pb-20 md:pb-0">
        <Navbar cartCount={count} />
        <main className="mx-auto max-w-md px-4 py-16 text-center sm:py-20">
          <h1 className="text-2xl font-semibold text-slate-900">Sign in to see your notifications</h1>
          <p className="mt-2 text-slate-600">Order updates and offers will appear here.</p>
          <Link to="/login" className="mt-6 inline-block rounded-lg bg-emerald-600 px-6 py-3 text-sm font-medium text-white hover:bg-emerald-700">
            Sign in
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-20 md:pb-0">
      <Navbar cartCount={count} />

      <main className="mx-auto max-w-2xl px-3 py-5 sm:px-6 sm:py-8">
        <div className="mb-5 flex items-start justify-between gap-3 sm:items-end">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Notifications</h1>
            <p className="text-sm text-slate-500">
              {unread > 0 ? `${unread} unread` : "You’re all caught up."}
            </p>
          </div>
          <button onClick={readAll} disabled={busy || unread === 0} className={`${btn} shrink-0`}>
            Mark all as read
          </button>
        </div>

        {actionError && (
          <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">
            {actionError}
          </p>
        )}

        <NotificationList
          items={items}
          loading={loading}
          error={error}
          emptyTitle="No notifications yet"
          emptyText="Order updates, offers and messages from Rahath will show up here."
          onOpen={open}
          onRemove={remove}
        />
      </main>

      <Footer />
    </div>
  );
}
