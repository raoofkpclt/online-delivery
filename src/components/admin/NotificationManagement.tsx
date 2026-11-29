import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import NotificationList from "../client/NotificationList";
import { useNotifications } from "../../hooks/useNotifications";
import { getErrorMessage } from "../../service/authService";
import {
  ADMIN_INBOX,
  listCampaigns,
  listCustomers,
  markAllRead,
  markRead,
  removeNotification,
  safeLink,
  sendCampaign,
  timeAgo,
  type AppNotification,
  type Campaign,
  type Customer,
} from "../../service/notificationService";
import { useConfirm } from "./ConfirmModal"; // ← keep this file next to ConfirmModal (same folder as OrderManagement)

/** Pages a notification can open. Add more routes here if you like. */
const LINKS = [
  { key: "shop", label: "Shop (offers and products)", path: "/shop" },
  { key: "home", label: "Home page", path: "/" },
  { key: "orders", label: "My orders", path: "/orders" },
  { key: "cart", label: "Cart", path: "/cart" },
  { key: "custom", label: "Custom page…", path: "" },
] as const;
type LinkKey = (typeof LINKS)[number]["key"];

const TITLE_MAX = 60;
const BODY_MAX = 180;

const inputCls =
  "w-full rounded-md border border-stone-300 bg-white px-3 py-2.5 text-base text-stone-900 sm:py-2 sm:text-sm " +
  "placeholder:text-stone-400 focus:border-[#2f6b3a] focus:outline-none focus:ring-2 focus:ring-[#2f6b3a]/25";
const primaryBtn =
  "rounded-md bg-[#2f6b3a] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#265730] disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[#2f6b3a]/40 sm:py-2";
const ghostBtn =
  "rounded-md border border-stone-300 px-4 py-2.5 text-sm text-stone-700 hover:bg-stone-50 active:bg-stone-100 disabled:opacity-60 sm:py-2";

type Tab = "inbox" | "send";

export default function NotificationManagement() {
  const [tab, setTab] = useState<Tab>("inbox");
  const tabCls = (on: boolean) =>
    `rounded-full border px-4 py-1.5 text-sm ${
      on ? "border-[#2f6b3a] bg-[#2f6b3a] text-white" : "border-stone-300 bg-white text-stone-700 hover:bg-stone-50"
    }`;

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-4 sm:mb-5">
        <h1 className="text-xl font-semibold text-stone-900 sm:text-2xl">Notifications</h1>
        <p className="text-sm text-stone-500">New orders arrive here. You can also send offers and messages to customers.</p>
      </header>

      <div className="mb-4 flex gap-2">
        <button onClick={() => setTab("inbox")} aria-pressed={tab === "inbox"} className={tabCls(tab === "inbox")}>
          Inbox
        </button>
        <button onClick={() => setTab("send")} aria-pressed={tab === "send"} className={tabCls(tab === "send")}>
          Send to customers
        </button>
      </div>

      {tab === "inbox" ? <Inbox /> : <Send />}
    </div>
  );
}

/* ───────── admin inbox (new orders) ───────── */
function Inbox() {
  const navigate = useNavigate();
  const { items, unread, loading, error } = useNotifications(ADMIN_INBOX);
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState(false);

  function open(n: AppNotification) {
    if (!n.read) markRead(n.id).catch((e) => console.error(e));
    navigate(safeLink(n.link, { allowAdmin: true })); // new order -> /admin/orders?order=ID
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

  return (
    <section>
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-sm text-stone-600">{unread > 0 ? `${unread} unread` : "You’re all caught up."}</p>
        <button onClick={readAll} disabled={busy || unread === 0} className={ghostBtn}>
          Mark all as read
        </button>
      </div>
      {actionError && (
        <p role="alert" className="mb-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {actionError}
        </p>
      )}
      <NotificationList
        items={items}
        loading={loading}
        error={error}
        emptyTitle="No notifications yet"
        emptyText="When a customer places an order, you’ll see it here."
        onOpen={open}
        onRemove={remove}
      />
    </section>
  );
}

/* ───────── compose + history ───────── */
function Send() {
  const { confirm, confirmElement } = useConfirm();

  const [type, setType] = useState<"offer" | "message">("offer");
  const [audience, setAudience] = useState<"all" | "user">("all");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [linkKey, setLinkKey] = useState<LinkKey>("shop");
  const [customPath, setCustomPath] = useState("/");

  const [customers, setCustomers] = useState<Customer[] | null>(null);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [search, setSearch] = useState("");

  const [history, setHistory] = useState<Campaign[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);

  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const path = linkKey === "custom" ? customPath.trim() : LINKS.find((l) => l.key === linkKey)!.path;
  const pathOk = path.startsWith("/") && !path.startsWith("//") && !path.startsWith("/admin");

  const loadHistory = () =>
    listCampaigns()
      .then(setHistory)
      .catch((e) => console.error(e))
      .finally(() => setHistoryLoading(false));

  useEffect(() => {
    void loadHistory();
  }, []);

  // load the customer list only when sending to one person
  useEffect(() => {
    if (audience !== "user" || customers) return;
    listCustomers()
      .then(setCustomers)
      .catch((e) => setError(getErrorMessage(e)));
  }, [audience, customers]);

  const matches = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!customers || !q) return [];
    return customers
      .filter((c) => `${c.name} ${c.email} ${c.phone}`.toLowerCase().includes(q))
      .slice(0, 6);
  }, [customers, search]);

  function pickType(t: "offer" | "message") {
    setType(t);
    setLinkKey(t === "offer" ? "shop" : "home"); // offers open the shop, messages open the home page
  }

  const ready =
    title.trim().length > 0 && body.trim().length > 0 && pathOk && (audience === "all" || !!customer);

  async function submit() {
    setError("");
    setNotice("");
    if (!ready) {
      setError(
        !title.trim() || !body.trim()
          ? "Enter a title and a message."
          : !pathOk
            ? "Enter a page that starts with / (admin pages are not allowed)."
            : "Choose a customer.",
      );
      return;
    }

    const who = audience === "all" ? "all customers" : customer!.name || customer!.email;
    const ok = await confirm({
      title: "Send this notification?",
      message: `“${title.trim()}” will be sent to ${who}. Customers cannot undo this.`,
      confirmLabel: "Send now",
      cancelLabel: "Not yet",
    });
    if (!ok) return;

    setSending(true);
    try {
      const n = await sendCampaign({
        type,
        title,
        body,
        link: path,
        audience,
        userId: customer?.id,
        userName: customer ? customer.name || customer.email : undefined,
      });
      setNotice(`Sent to ${n} ${n === 1 ? "customer" : "customers"}.`);
      setTitle("");
      setBody("");
      setCustomer(null);
      setSearch("");
      void loadHistory();
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setSending(false);
    }
  }

  const label = "mb-1 block text-sm font-medium text-stone-700";

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-stone-200 bg-white p-4 sm:p-5">
        <h2 className="text-base font-semibold text-stone-900">New notification</h2>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="n-type" className={label}>Type</label>
            <select id="n-type" className={inputCls} value={type} onChange={(e) => pickType(e.target.value as "offer" | "message")}>
              <option value="offer">Offer</option>
              <option value="message">Message</option>
            </select>
          </div>
          <div>
            <label htmlFor="n-aud" className={label}>Send to</label>
            <select
              id="n-aud"
              className={inputCls}
              value={audience}
              onChange={(e) => {
                setAudience(e.target.value as "all" | "user");
                setCustomer(null);
                setSearch("");
              }}
            >
              <option value="all">All customers</option>
              <option value="user">One customer</option>
            </select>
          </div>
        </div>

        {audience === "user" && (
          <div className="mt-4">
            <label htmlFor="n-search" className={label}>Customer</label>
            {customer ? (
              <div className="flex items-center justify-between gap-3 rounded-md border border-stone-300 bg-stone-50 px-3 py-2 text-sm">
                <span className="min-w-0 truncate text-stone-900">
                  {customer.name || customer.email}
                  <span className="text-stone-500"> {customer.phone || customer.email}</span>
                </span>
                <button type="button" onClick={() => setCustomer(null)} className="shrink-0 text-[#2f6b3a] hover:underline">
                  Change
                </button>
              </div>
            ) : (
              <>
                <input
                  id="n-search"
                  type="search"
                  className={inputCls}
                  placeholder={customers ? "Search by name, email or phone" : "Loading customers…"}
                  disabled={!customers}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                {matches.length > 0 && (
                  <ul className="mt-1 overflow-hidden rounded-md border border-stone-200 bg-white">
                    {matches.map((c) => (
                      <li key={c.id}>
                        <button
                          type="button"
                          onClick={() => setCustomer(c)}
                          className="block w-full px-3 py-2 text-left text-sm hover:bg-stone-50"
                        >
                          <span className="font-medium text-stone-900">{c.name || "No name"}</span>
                          <span className="block text-xs text-stone-500">{[c.phone, c.email].filter(Boolean).join(" · ")}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {customers && search.trim() && matches.length === 0 && (
                  <p className="mt-1 text-xs text-stone-500">No customer matches this search.</p>
                )}
              </>
            )}
          </div>
        )}

        <div className="mt-4">
          <label htmlFor="n-title" className={label}>Title</label>
          <input
            id="n-title"
            className={inputCls}
            maxLength={TITLE_MAX}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Weekend offer: 20% off vegetables"
          />
          <p className="mt-1 text-right text-xs text-stone-400">{title.length}/{TITLE_MAX}</p>
        </div>

        <div className="mt-2">
          <label htmlFor="n-body" className={label}>Message</label>
          <textarea
            id="n-body"
            rows={3}
            className={inputCls}
            maxLength={BODY_MAX}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Fresh stock arrived today. Order before 6 pm for same-day delivery."
          />
          <p className="mt-1 text-right text-xs text-stone-400">{body.length}/{BODY_MAX}</p>
        </div>

        <div className="mt-2 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="n-link" className={label}>Opens this page when tapped</label>
            <select id="n-link" className={inputCls} value={linkKey} onChange={(e) => setLinkKey(e.target.value as LinkKey)}>
              {LINKS.map((l) => (
                <option key={l.key} value={l.key}>{l.label}</option>
              ))}
            </select>
          </div>
          {linkKey === "custom" && (
            <div>
              <label htmlFor="n-path" className={label}>Page address</label>
              <input id="n-path" className={inputCls} value={customPath} onChange={(e) => setCustomPath(e.target.value)} placeholder="/shop?category=vegetables" />
            </div>
          )}
        </div>

        {/* preview */}
        {(title.trim() || body.trim()) && (
          <div className="mt-5">
            <p className="mb-1 text-xs font-medium uppercase tracking-wide text-stone-500">Preview</p>
            <div className="flex gap-3 rounded-2xl bg-slate-100 p-3">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-sm font-bold text-white">R</span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">{title.trim() || "Title"}</p>
                <p className="break-words text-sm text-slate-600">{body.trim() || "Message"}</p>
              </div>
            </div>
          </div>
        )}

        {error && (
          <p role="alert" className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
        )}
        {notice && (
          <p role="status" className="mt-4 rounded-md bg-green-50 px-3 py-2 text-sm text-green-800">{notice}</p>
        )}

        <div className="mt-5 flex justify-end">
          <button onClick={submit} disabled={sending} className={primaryBtn + " w-full sm:w-auto"}>
            {sending ? "Sending…" : "Send notification"}
          </button>
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-base font-semibold text-stone-900">Sent history</h2>
        {historyLoading ? (
          <p className="text-sm text-stone-500">Loading…</p>
        ) : history.length === 0 ? (
          <p className="rounded-lg border border-stone-200 bg-white px-4 py-8 text-center text-sm text-stone-500">
            Nothing sent yet.
          </p>
        ) : (
          <ul className="divide-y divide-stone-100 overflow-hidden rounded-lg border border-stone-200 bg-white">
            {history.map((c) => (
              <li key={c.id} className="px-4 py-3">
                <div className="flex items-start justify-between gap-3">
                  <p className="min-w-0 truncate text-sm font-medium text-stone-900">{c.title}</p>
                  <span className={`shrink-0 rounded px-2 py-0.5 text-xs ${c.type === "offer" ? "bg-emerald-100 text-emerald-800" : "bg-violet-100 text-violet-800"}`}>
                    {c.type === "offer" ? "Offer" : "Message"}
                  </span>
                </div>
                <p className="mt-0.5 break-words text-sm text-stone-600">{c.body}</p>
                <p className="mt-1 text-xs text-stone-400">
                  {c.audience === "all" ? `All customers (${c.sentCount})` : c.userName ?? "One customer"} · opens {c.link} · {timeAgo(c.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {confirmElement}
    </div>
  );
}
