"use client";

import { apiFetch } from "@/lib/apiClient";
import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import type { Notification } from "@/lib/types";

interface NotificationContextType {
  notifications: Notification[];
  loading: boolean;
  unreadCount: number;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  refetch: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType>({
  notifications: [],
  loading: true,
  unreadCount: 0,
  markAsRead: async () => {},
  markAllAsRead: async () => {},
  refetch: async () => {},
});

export function NotificationProvider({ userId, children }: { userId?: string; children: React.ReactNode }) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const hasLoaded = useRef(false);

  const fetchNotifications = useCallback(async (isBackground = false) => {
    if (!userId) return;
    if (!isBackground) setLoading(true);
    try {
      const res = await apiFetch("/notification");
      if (res.ok) {
        const data = await res.json();
        const sorted = (data ?? []).sort((a: any, b: any) =>
          new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
        );
        setNotifications(sorted);
        hasLoaded.current = true;
      } else {
        setNotifications([]);
      }
    } catch (e) {
      console.error("Failed to fetch notifications", e);
      setNotifications([]);
    } finally {
      if (!isBackground) setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(() => fetchNotifications(true), 10000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  const markAsRead = useCallback(async (id: string) => {
    try {
      await apiFetch(`/notification/${id}/read`, { method: "PUT" });
      await fetchNotifications();
    } catch (e) {
      console.error("Failed to mark as read", e);
    }
  }, [fetchNotifications]);

  const markAllAsRead = useCallback(async () => {
    if (!userId) return;
    const unread = notifications.filter(n => !n.is_read);
    try {
      await Promise.all(unread.map(n =>
        apiFetch(`/notification/${n.id}/read`, { method: "PUT" })
      ));
      await fetchNotifications();
    } catch (e) {
      console.error("Failed to mark all as read", e);
    }
  }, [userId, notifications, fetchNotifications]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <NotificationContext.Provider value={{ notifications, loading, unreadCount, markAsRead, markAllAsRead, refetch: () => fetchNotifications(false) }}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotificationContext() {
  return useContext(NotificationContext);
}
