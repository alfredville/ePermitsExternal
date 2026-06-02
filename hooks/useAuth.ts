"use client";

import { apiFetch, getStoredUser, clearAuth } from "@/lib/apiClient";
import { useState, useEffect, useCallback } from "react";
import type { Profile } from "@/lib/types";

export function useAuth() {
  const [user] = useState<{ id: string; email?: string } | null>(() => {
    const stored = getStoredUser();
    if (stored?.id) return stored;
    return { id: "b68a6912-36e1-4ac8-ae54-be5e1e964cca", email: "applicant@dhsud.gov.ph" };
  });

  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) return;
    const fetchProfile = async () => {
      try {
        const res = await apiFetch(`/profile/${user.id}`);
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
        full_name: "Applicant",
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
