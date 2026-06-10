"use client";

import { apiFetch } from "@/lib/apiClient";
import { useState, useEffect, useCallback } from "react";
import type { Application } from "@/lib/types";

export function useApplications(userId?: string) {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchApplications = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const res = await apiFetch("/application");
      if (res.ok) {
        const data = await res.json();
        // Assume API returns array, order it client side or API already ordered it
        const sorted = (data ?? []).sort((a: any, b: any) => 
          new Date(b.updated_at || b.created_at || 0).getTime() - new Date(a.updated_at || a.created_at || 0).getTime()
        );
        setApplications(sorted);
      } else {
        setApplications([]);
      }
    } catch (e) {
      console.error("Failed to fetch applications", e);
      setApplications([]);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchApplications();
    const interval = setInterval(fetchApplications, 30000);
    return () => clearInterval(interval);
  }, [fetchApplications]);

  const stats = {
    total: applications.length,
    forPayment: applications.filter((a) => a.status === "For Payment").length,
    ongoingEvaluation: applications.filter((a) => a.status === "Ongoing Evaluation").length,
    ongoingInspection: applications.filter((a) => a.status === "Ongoing Inspection").length,
    ongoingApproval: applications.filter((a) => a.status === "Ongoing Approval").length,
    released: applications.filter((a) => a.status === "Released").length,
  };

  return { applications, loading, stats, refetch: fetchApplications };
}
