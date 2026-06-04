import React, { useEffect, useState, useCallback } from "react";
import {
  getNotificationsByUser,
  markNotificationRead,
  dismissNotification,
  markAllRead,
  deleteNotification,
  getUnreadCount,
} from "../../services/notificationServices";
import "../../assets/styles/notifications.css";

const CATEGORY_LABELS = {
  INCIDENT: "🚨 Incident",
  FLEET: "🚌 Fleet",
  MAINTENANCE: "🔧 Maintenance",
  SCHEDULING: "📅 Scheduling",
  TASK: "✅ Task",
  SYSTEM: "⚙️ System",
};

const NotificationPanel = ({ userId }) => {
  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState("ALL");
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadNotifications = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError(null);
    try {
      const [notifRes, countRes] = await Promise.all([
        getNotificationsByUser(userId),
        getUnreadCount(userId),
      ]);
      setNotifications(notifRes.data.data || []);
      setUnreadCount(countRes.data.data || 0);
    } catch {
      setError("Failed to load notifications.");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id) => {
    try {
      await markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) =>
          n.notificationId === id ? { ...n, status: "READ" } : n
        )
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      alert("Failed to mark as read.");
    }
  };

  const handleDismiss = async (id) => {
    try {
      await dismissNotification(id);
      setNotifications((prev) =>
        prev.map((n) =>
          n.notificationId === id ? { ...n, status: "DISMISSED" } : n
        )
      );
    } catch {
      alert("Failed to dismiss notification.");
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllRead(userId);
      setNotifications((prev) => prev.map((n) => ({ ...n, status: "READ" })));
      setUnreadCount(0);
    } catch {
      alert("Failed to mark all as read.");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this notification?")) return;
    try {
      await deleteNotification(id);
      setNotifications((prev) =>
        prev.filter((n) => n.notificationId !== id)
      );
    } catch {
      alert("Failed to delete notification.");
    }
  };

  const filtered = notifications.filter((n) => {
    if (filter === "ALL") return true;
    if (filter === "UNREAD") return n.status === "UNREAD";
    return n.category === filter;
  });

  return (
    <div className="notification-panel">
      {/* ── Header ────────────────────────────────────────── */}
      <div className="notification-header">
        <h2>
          Notifications{" "}
          {unreadCount > 0 && (
            <span className="notif-badge">{unreadCount}</span>
          )}
        </h2>
        {unreadCount > 0 && (
          <button
            className="notif-btn-text"
            onClick={handleMarkAllRead}
          >
            Mark all read
          </button>
        )}
      </div>

      {/* ── Filter bar ────────────────────────────────────── */}
      <div className="notif-filter-bar">
        {["ALL", "UNREAD", "INCIDENT", "FLEET", "MAINTENANCE", "SCHEDULING", "TASK", "SYSTEM"].map(
          (f) => (
            <button
              key={f}
              className={`notif-filter-btn ${filter === f ? "active" : ""}`}
              onClick={() => setFilter(f)}
            >
              {f === "ALL" ? "All" : f === "UNREAD" ? "Unread" : CATEGORY_LABELS[f] || f}
            </button>
          )
        )}
      </div>

      {/* ── Content ───────────────────────────────────────── */}
      {loading && <p className="notif-status-msg">Loading…</p>}
      {error && <p className="notif-status-msg notif-error">{error}</p>}
      {!loading && !error && filtered.length === 0 && (
        <p className="notif-status-msg">No notifications found.</p>
      )}

      <ul className="notif-list">
        {filtered.map((n) => (
          <li
            key={n.notificationId}
            className={`notif-item ${n.status === "UNREAD" ? "unread" : ""}`}
          >
            <div className="notif-item-left">
              <span className="notif-category-tag">
                {CATEGORY_LABELS[n.category] || n.category}
              </span>
              <p className="notif-message">{n.message}</p>
              <span className="notif-time">
                {new Date(n.createdAt).toLocaleString()}
              </span>
            </div>
            <div className="notif-item-actions">
              {n.status === "UNREAD" && (
                <button
                  className="notif-btn-icon"
                  title="Mark as read"
                  onClick={() => handleMarkRead(n.notificationId)}
                >
                  ✓
                </button>
              )}
              {n.status !== "DISMISSED" && (
                <button
                  className="notif-btn-icon"
                  title="Dismiss"
                  onClick={() => handleDismiss(n.notificationId)}
                >
                  ×
                </button>
              )}
              <button
                className="notif-btn-icon notif-btn-danger"
                title="Delete"
                onClick={() => handleDelete(n.notificationId)}
              >
                🗑
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default NotificationPanel;
