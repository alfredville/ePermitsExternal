"use client";

import { apiFetch } from "@/lib/apiClient";
import { useState, useEffect, useCallback } from "react";
import type { Notification } from "@/lib/types";

export function useNotifications(userId?: string) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = useCallback(async () => {
    if (!userId) return;
    try {
      const res = await apiFetch("/notification");
      if (res.ok) {
        const data = await res.json();
        const sorted = (data ?? []).sort((a: any, b: any) => 
          new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
        );
        setNotifications(sorted);
      } else {
        setNotifications([]);
      }
    } catch (e) {
      console.error("Failed to fetch notifications", e);
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  const markAsRead = async (id: string) => {
    try {
      await apiFetch(`/notification/${id}/read`, { method: "PUT" });
      await fetchNotifications();
    } catch (e) {
      console.error("Failed to mark as read", e);
    }
  };

  const markAllAsRead = async () => {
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
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return { notifications, loading, unreadCount, markAsRead, markAllAsRead, refetch: fetchNotifications };
}
