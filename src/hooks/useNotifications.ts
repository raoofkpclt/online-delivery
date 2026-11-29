import { useEffect, useMemo, useState } from "react";
import { watchNotifications, watchUnreadCount, type AppNotification } from "../service/notificationService";

/** Full list (newest first) with live updates. Used by the notification pages. */
export function useNotifications(recipientId: string | null | undefined) {
  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(!!recipientId);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!recipientId) {
      setItems([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    return watchNotifications(
      recipientId,
      (list) => {
        setItems(list);
        setError("");
        setLoading(false);
      },
      (e) => {
        console.error(e);
        setError("Could not load notifications. Please try again.");
        setLoading(false);
      },
    );
  }, [recipientId]);

  const unread = useMemo(() => items.filter((n) => !n.read).length, [items]);
  return { items, unread, loading, error };
}

/** Only the unread number, for the bell badge. */
export function useUnreadCount(recipientId: string | null | undefined) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!recipientId) {
      setCount(0);
      return;
    }
    return watchUnreadCount(recipientId, setCount);
  }, [recipientId]);
  return count;
}
