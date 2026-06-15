"use client";

export const dynamic = 'force-dynamic';

import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useApplications } from "@/hooks/useApplications";
import { useNotificationContext } from "@/context/NotificationContext";
import { usePageTitle } from "@/context/PageTitleContext";
import { NotificationDataService } from "@/lib/services/NotificationDataService";
import { PdfDocumentService } from "@/lib/services/PdfDocumentService";
import { TabBar, type Tab } from "@/components/notification/TabBar";
import { NotificationList } from "@/components/notification/NotificationList";
import { DetailPanel } from "@/components/notification/DetailPanel";
import type { Application, Payment } from "@/lib/types";

export default function NotificationsPage() {
  usePageTitle("NOTIFICATIONS / RESULTS");

  const { user } = useAuth();
  const { applications } = useApplications(user?.id);
  const { notifications, loading, markAsRead, markAllAsRead } = useNotificationContext();
  const appStatusByAppId = new Map(applications.map((a) => [a.id, a.status]));

  const [tab, setTab] = useState<Tab>("Notifications");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string | null>(null);

  const dataService = useRef(new NotificationDataService()).current;

  const selected = notifications.find((n) => n.id === selectedId) || notifications[0];

  const handleSelect = (id: string) => {
    setSelectedId(id);
    markAsRead(id);
  };

  useEffect(() => {
    if (!selected?.application_id || tab !== "Results / Documents") {
      if (pdfPreviewUrl) { PdfDocumentService.revokeBlobUrl(pdfPreviewUrl); setPdfPreviewUrl(null); }
      setSelectedApp(null);
      setSelectedPayment(null);
      return;
    }

    let cancelled = false;

    const fetchDetails = async (showLoading: boolean) => {
      if (showLoading) setLoadingDetails(true);

      const app = await dataService.fetchApplication(selected.application_id!);
      if (cancelled) return;

      if (!app) { setSelectedApp(null); if (showLoading) setLoadingDetails(false); return; }
      setSelectedApp(app);

      const isPendingPayment = selected.message?.includes("pending payment") ?? false;

      if (isPendingPayment || app.status === "For Payment") {
        const payment = await dataService.fetchPayment(selected.application_id!);
        if (cancelled) return;

        if (payment) {
          setSelectedPayment(payment);
          try {
            if (pdfPreviewUrl) { PdfDocumentService.revokeBlobUrl(pdfPreviewUrl); setPdfPreviewUrl(null); }
            const url = await PdfDocumentService.generateOrderOfPaymentBlob(payment, app);
            if (!cancelled) setPdfPreviewUrl(url);
          } catch { /* ignore */ }
        } else {
          setSelectedPayment(null);
        }
      } else if (app.status === "Draft" || app.status === "Ongoing Evaluation") {
        setSelectedPayment(null);
        try {
          if (pdfPreviewUrl) { PdfDocumentService.revokeBlobUrl(pdfPreviewUrl); setPdfPreviewUrl(null); }
          const url = await PdfDocumentService.generateApplicationFormBlob(app);
          if (!cancelled) setPdfPreviewUrl(url);
        } catch { /* ignore */ }
      } else {
        setSelectedPayment(null);
      }

      if (!cancelled) setLoadingDetails(false);
    };

    fetchDetails(true);
    const interval = setInterval(() => fetchDetails(false), 10000);
    return () => { cancelled = true; clearInterval(interval); };
  }, [selected?.application_id, tab]);

  return (
    <div className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4 lg:py-5">
      <TabBar activeTab={tab} onTabChange={setTab} />

      {tab === "Notifications" && (
        <NotificationList
          notifications={notifications}
          loading={loading}
          selectedId={selected?.id ?? null}
          appStatusByAppId={appStatusByAppId}
          onSelect={handleSelect}
          onMarkAllRead={markAllAsRead}
          variant="notification"
        />
      )}

      {tab === "Results / Documents" && (
        <div className="grid lg:grid-cols-3 gap-4 lg:gap-5">
          <div className="lg:col-span-2">
            <NotificationList
              notifications={notifications}
              loading={loading}
              selectedId={selected?.id ?? null}
              appStatusByAppId={appStatusByAppId}
              onSelect={handleSelect}
              variant="result"
            />
          </div>

          <div className="lg:col-span-1 bg-white border border-gray-200 rounded-xl px-4 sm:px-5 lg:px-6 py-4 sm:py-5 lg:py-6 h-[calc(100vh-140px)] overflow-y-auto sticky top-20">
            <h3 className="font-extrabold text-gray-900 mb-3 lg:mb-5">Details / Result</h3>
            <DetailPanel
              selected={selected ?? null}
              pdfPreviewUrl={pdfPreviewUrl}
              loadingDetails={loadingDetails}
              appStatusByAppId={appStatusByAppId}
            />
          </div>
        </div>
      )}
    </div>
  );
}
