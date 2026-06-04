"use client";

import { getToken, getStoredUser, clearAuth } from "@/lib/apiClient";
import { useState, useEffect, useCallback } from "react";
import type { Profile } from "@/lib/types";

export function useAuth() {
  const [user] = useState<{ id: string; email?: string; full_name?: string } | null>(() => {
    const stored = getStoredUser();
    if (stored?.id) return stored;
    return null;
  });

  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) {
      setLoading(false);
      return;
    }
    const fetchProfile = async () => {
      try {
        const token = getToken();
        const res = await fetch("/api/profile", {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (res.ok) {
          const data = await res.json();
          if (data) {
            setProfile(data);
            setLoading(false);
            return;
          }
        }
      } catch (e) {
        console.error("Failed to fetch profile", e);
      }
      setProfile({
        id: user.id,
        full_name: user.full_name || "User",
        email: user.email ?? "",
        role: "applicant",
        created_at: new Date().toISOString(),
      });
      setLoading(false);
    };
    fetchProfile();
  }, [user?.id]);

  const updateProfile = useCallback((updates: Partial<Profile>) => {
    setProfile((prev) => (prev ? { ...prev, ...updates } : prev));
  }, []);

  const logout = useCallback(async () => {
    clearAuth();
    window.location.href = "/home";
  }, []);

  return { user, profile, loading, updateProfile, logout };
}
