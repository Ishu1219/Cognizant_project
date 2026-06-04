import axiosInstance from "../api/axiosConfig";

/* ───────── NOTIFICATIONS ───────── */

export const createNotification = (data) =>
  axiosInstance.post("/notifications/notification-create", data);

export const getNotificationsByUser = (userId) =>
  axiosInstance.get(`/notifications/user-${userId}`);

export const getUnreadNotifications = (userId) =>
  axiosInstance.get(`/notifications/user-${userId}/unread`);

export const getUnreadCount = (userId) =>
  axiosInstance.get(`/notifications/user-${userId}/unread-count`);

export const getNotificationsByCategory = (userId, category) =>
  axiosInstance.get(`/notifications/user-${userId}/category-${category}`);

export const markNotificationRead = (notificationId) =>
  axiosInstance.patch(`/notifications/notification-${notificationId}/mark-read`);

export const dismissNotification = (notificationId) =>
  axiosInstance.patch(`/notifications/notification-${notificationId}/dismiss`);

export const markAllRead = (userId) =>
  axiosInstance.patch(`/notifications/user-${userId}/mark-all-read`);

export const deleteNotification = (notificationId) =>
  axiosInstance.delete(`/notifications/notification-delete-${notificationId}`);

