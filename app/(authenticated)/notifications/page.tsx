"use client";

export const dynamic = 'force-dynamic';

import { useState, useEffect } from "react";
import Image from "next/image";
import { AlertTriangle, MessageSquare, FileCheck, Download } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useApplications } from "@/hooks/useApplications";
import { useNotificationContext } from "@/context/NotificationContext";
import { usePageTitle } from "@/context/PageTitleContext";
import { apiFetch } from "@/lib/apiClient";
import { generateOrderOfPaymentPdfBlobUrl } from "@/lib/generateOrderOfPaymentPdf";
import { generateApplicationPdfBlobUrl } from "@/lib/generateApplicationPdf";
import PdfPreview from "@/components/ui/PdfPreview";
import type { Application, Payment } from "@/lib/types";

function MessageIcon({ className, ..._rest }: { className?: string; [key: string]: any }) {
  return <Image src="/messagegreen.png" alt="" width={60} height={60} className={className} />;
}

const TABS = ["Notifications", "Results / Documents"] as const;
type Tab = typeof TABS[number];

const NOTIF_ICON: Record<string, { icon: React.ElementType; bg: string; color: string }> = {
  application_update: { icon: MessageIcon,   bg: "bg-green-100",  color: "text-green-600" },
  payment_reminder:   { icon: AlertTriangle, bg: "bg-orange-100", color: "text-orange-500" },
  result_ready:       { icon: FileCheck,     bg: "bg-blue-100",   color: "text-blue-600" },
  default:            { icon: MessageSquare, bg: "bg-blue-100",   color: "text-blue-500" },
};

const NOTIF_TYPE_LABEL: Record<string, { label: string; color: string }> = {
  application_update: { label: "Application Update", color: "text-green-600" },
  payment_reminder:   { label: "Payment Reminder",   color: "text-orange-500" },
  result_ready:       { label: "Result Ready",        color: "text-blue-600" },
  default:            { label: "New Message",         color: "text-blue-500" },
};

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

  // Auto-select the first notification if none is selected
  const selected = notifications.find((n) => n.id === selectedId) || notifications[0];

  const handleSelect = (id: string) => {
    setSelectedId(id);
    markAsRead(id);
  };

  // Fetch application + generate PDF preview when a notification is selected
  useEffect(() => {
    if (pdfPreviewUrl) { URL.revokeObjectURL(pdfPreviewUrl); setPdfPreviewUrl(null); }
    if (!selected?.application_id || tab !== "Results / Documents") {
      setSelectedApp(null);
      setSelectedPayment(null);
      return;
    }
    let cancelled = false;
    setLoadingDetails(true);
    (async () => {
      const appRes = await apiFetch(`/application/${selected.application_id}`);
      if (cancelled) return;
      let app: Application | null = null;
      if (appRes.ok) { app = await appRes.json(); setSelectedApp(app); }
      else { setSelectedApp(null); setLoadingDetails(false); return; }

      if (!app) { setLoadingDetails(false); return; }

      if (app.status === "Draft" || app.status === "Ongoing Evaluation") {
        try {
          const url = await generateApplicationPdfBlobUrl(app);
          if (!cancelled) setPdfPreviewUrl(url);
        } catch { /* ignore */ }
        setSelectedPayment(null);
      } else if (app.status === "For Payment") {
        const payRes = await apiFetch(`/payment/${selected.application_id}`);
        if (cancelled) return;
        let pay: Payment | null = null;
        if (payRes.ok) {
          let payData = await payRes.json();
          if (Array.isArray(payData)) payData = payData[0] ?? null;
          pay = payData;
          if (!cancelled) setSelectedPayment(pay);
        } else {
          if (!cancelled) setSelectedPayment(null);
        }
        if (pay) {
          try {
            const url = await generateOrderOfPaymentPdfBlobUrl(pay, app);
            if (!cancelled) setPdfPreviewUrl(url);
          } catch { /* ignore */ }
        }
      } else {
        setSelectedPayment(null);
      }
      if (!cancelled) setLoadingDetails(false);
    })();
    return () => { cancelled = true; };
  }, [selected?.application_id, tab]);

  return (
    <div className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4 lg:py-5">
      {/* Tab bar */}
      <div className="flex border-b border-gray-200 mb-6">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-5 py-3 text-sm font-semibold transition-colors border-b-2 -mb-px ${
              tab === t
                ? "text-[#1A3A8F] border-[#1A3A8F]"
                : "text-gray-500 border-transparent hover:text-gray-700"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "Notifications" && (
        <div className="space-y-2 lg:space-y-3">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <svg className="w-8 h-8 animate-spin text-gray-300" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            </div>
          ) : notifications.length === 0 ? (
            <div className="bg-white border border-gray-200 rounded-xl px-6 py-12 text-center">
              <Image src="/messagegreen.png" alt="" width={60} height={60} className="mx-auto mb-3 opacity-20" />
              <p className="text-gray-400 text-sm">No notifications yet.</p>
            </div>
          ) : (
            notifications.map((n) => {
              const type = NOTIF_ICON[n.type as string] ?? NOTIF_ICON.default;
              const typeLabel = NOTIF_TYPE_LABEL[n.type as string] ?? NOTIF_TYPE_LABEL.default;
              const Icon = type.icon;
              const isSelected = selected?.id === n.id;
              return (
                <div
                  key={n.id}
                  onClick={() => handleSelect(n.id)}
                  className={`flex items-start gap-4 bg-white border border-gray-200 rounded-xl px-5 py-4 cursor-pointer transition-all ${
                    isSelected ? "border-[#1A3A8F] bg-blue-50/50 shadow-sm" : "hover:border-gray-300"
                  } ${!n.is_read ? "border-l-4 border-l-[#1A3A8F]" : ""}`}
                >
                  <div className={`w-9 h-9 sm:w-11 sm:h-11 rounded-full flex items-center justify-center flex-shrink-0 ${n.application_id && appStatusByAppId.get(n.application_id) === "For Payment" || type.icon === MessageIcon ? "" : type.bg}`}>
                    {n.application_id && appStatusByAppId.get(n.application_id) === "For Payment" ? (
                      <Image src="/warning2.png" alt="Warning" width={60} height={60} className="object-contain" />
                    ) : type.icon === MessageIcon ? (
                      <Image src="/messagegreen.png" alt="" width={60} height={60} className="object-contain" />
                    ) : (
                      <Icon className={`w-5 h-5 ${type.color}`} strokeWidth={1.8} />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className={`text-xs font-semibold ${n.application_id && appStatusByAppId.get(n.application_id) === "For Payment" ? "" : typeLabel.color}`} style={n.application_id && appStatusByAppId.get(n.application_id) === "For Payment" ? { color: "#d98b34" } : undefined}>{typeLabel.label}</span>
                        <p className="font-bold text-gray-900 text-base mt-0.5">
                          {n.application_id && appStatusByAppId.get(n.application_id) === "For Payment"
                            ? "Your application has a pending payment and issued an Order of Payment"
                            : n.application_id && appStatusByAppId.get(n.application_id) === "Ongoing Evaluation"
                            ? "Your application has been paid and is under evaluation"
                            : n.message || n.title}
                        </p>
                        {(n as any).reference_no && (
                          <p className="text-xs text-gray-500 mt-0.5">Reference No. <span className="font-semibold text-gray-700">{(n as any).reference_no}</span></p>
                        )}
                        <p className="text-xs text-gray-400 mt-0.5">
                          {new Date(n.created_at).toLocaleDateString("en-PH", { month: "long", day: "numeric", year: "numeric" })}
                          {" "}
                          {new Date(n.created_at).toLocaleTimeString("en-PH", { hour: "2-digit", minute: "2-digit" })}
                        </p>
                      </div>
                      {!n.is_read && (
                        <div className="w-2.5 h-2.5 bg-red-500 rounded-full flex-shrink-0 mt-1.5" />
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
          {notifications.length > 0 && (
            <div className="text-center pt-1">
              <button onClick={() => markAllAsRead()} className="text-sm text-[#2563EB] hover:underline font-medium">
                Mark all as read
              </button>
            </div>
          )}
        </div>
      )}

      {/* Results tab: wide list + narrow detail panel */}
      {tab === "Results / Documents" && (
        <div className="grid lg:grid-cols-3 gap-4 lg:gap-5">
          <div className="lg:col-span-2 space-y-2 lg:space-y-3">
            {loading ? (
              <div className="flex items-center justify-center py-16">
                <svg className="w-8 h-8 animate-spin text-gray-300" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              </div>
            ) : notifications.length === 0 ? (
              <div className="bg-white border border-gray-200 rounded-xl px-6 py-12 text-center">
                <FileCheck className="w-10 h-10 text-gray-200 mx-auto mb-3" />
                <p className="text-gray-500 font-semibold">No released permits yet.</p>
                <p className="text-gray-400 text-sm mt-1">Your permit documents will appear here once released.</p>
              </div>
            ) : (
              notifications.map((n) => {
                const type = NOTIF_ICON[n.type as string] ?? NOTIF_ICON.default;
                const typeLabel = NOTIF_TYPE_LABEL[n.type as string] ?? NOTIF_TYPE_LABEL.default;
                const Icon = type.icon;
                const isSelected = selected?.id === n.id;
                return (
                  <div
                    key={n.id}
                    onClick={() => handleSelect(n.id)}
                    className={`flex items-start gap-3 sm:gap-4 bg-white border border-gray-200 rounded-xl px-3 sm:px-4 py-2.5 sm:py-3 cursor-pointer transition-all ${
                      isSelected ? "border-[#1A3A8F] bg-blue-50/50 shadow-sm" : "hover:border-gray-300"
                    }`}
                  >
                  <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center flex-shrink-0 ${n.application_id && appStatusByAppId.get(n.application_id) === "For Payment" || type.icon === MessageIcon ? "" : type.bg}`}>
                    {n.application_id && appStatusByAppId.get(n.application_id) === "For Payment" ? (
                      <Image src="/warning2.png" alt="Warning" width={60} height={60} className="object-contain" />
                    ) : type.icon === MessageIcon ? (
                      <Image src="/messagegreen.png" alt="" width={60} height={60} className="object-contain" />
                    ) : (
                      <Icon className={`w-5 h-5 ${type.color}`} strokeWidth={1.8} />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className={`text-xs font-semibold ${n.application_id && appStatusByAppId.get(n.application_id) === "For Payment" ? "" : typeLabel.color}`} style={n.application_id && appStatusByAppId.get(n.application_id) === "For Payment" ? { color: "#d98b34" } : undefined}>{typeLabel.label}</span>
                        <p className="font-bold text-gray-900 text-base mt-0.5">
                          {n.application_id && appStatusByAppId.get(n.application_id) === "For Payment"
                            ? "Your application has a pending payment and issued an Order of Payment"
                            : n.message || n.title}
                        </p>
                          {(n as any).reference_no && (
                            <p className="text-xs text-gray-500 mt-0.5">Reference No. <span className="font-semibold text-gray-700">{(n as any).reference_no}</span></p>
                          )}
                          <p className="text-xs text-gray-400 mt-0.5">
                            {new Date(n.created_at).toLocaleDateString("en-PH", { month: "long", day: "numeric", year: "numeric" })}
                            {" "}
                            {new Date(n.created_at).toLocaleTimeString("en-PH", { hour: "2-digit", minute: "2-digit" })}
                          </p>
                        </div>
                        {!n.is_read && (
                          <div className="w-2.5 h-2.5 bg-red-500 rounded-full flex-shrink-0 mt-1.5" />
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="lg:col-span-1 bg-white border border-gray-200 rounded-xl px-4 sm:px-5 lg:px-6 py-4 sm:py-5 lg:py-6 h-[calc(100vh-140px)] overflow-y-auto sticky top-20">
            <h3 className="font-extrabold text-gray-900 mb-3 lg:mb-5">Details / Result</h3>
            {selected ? (
              <div className="flex flex-col items-center text-center">
                {pdfPreviewUrl ? (
                  <div className="w-full">
                    <div className="border border-gray-200 rounded-xl overflow-hidden">
                      <PdfPreview blobUrl={pdfPreviewUrl} />
                    </div>
                    <a
                      href={pdfPreviewUrl}
                      download
                      className="mt-3 inline-flex items-center justify-center gap-2 w-full py-3 bg-[#1A3A8F] text-white text-sm font-bold rounded-xl hover:bg-[#0F2461] transition-colors"
                    >
                      <Download className="w-4 h-4" />
                      Download
                    </a>
                  </div>
                ) : loadingDetails ? (
                  <div className="flex items-center justify-center py-16">
                    <svg className="w-8 h-8 animate-spin text-gray-300" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                  </div>
                ) : (
                  <>
                    <div className="relative mb-4">
                      <div className="w-20 h-24 bg-gray-100 rounded-lg border-2 border-dashed border-gray-300 flex flex-col gap-1.5 items-center justify-center">
                        <div className="w-10 h-1.5 bg-gray-300 rounded" />
                        <div className="w-10 h-1.5 bg-gray-300 rounded" />
                        <div className="w-10 h-1.5 bg-gray-300 rounded" />
                      </div>
                      {selected.type === "result_ready" ? (
                        <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-green-500 rounded-full flex items-center justify-center shadow">
                          <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                      ) : selected.type === "payment_reminder" ? (
                        <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-orange-500 rounded-full flex items-center justify-center shadow">
                          <AlertTriangle className="w-4 h-4 text-white" />
                        </div>
                      ) : (
                        <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center shadow">
                          <Image src="/messagegreen.png" alt="" width={60} height={60} className="" />
                        </div>
                      )}
                    </div>

                    <p className="text-base font-bold text-gray-900 mb-2">{selected.title}</p>
                    <p className="text-sm text-gray-700 mb-5">
                      {selected.application_id && appStatusByAppId.get(selected.application_id) === "For Payment"
                        ? "Your application has a pending payment and issued an Order of Payment"
                        : selected.message}
                    </p>

                    {selected.type === "result_ready" && (
                      <button className="w-full flex items-center justify-center gap-2 py-3 bg-[#1A3A8F] text-white text-sm font-bold rounded-xl hover:bg-[#0F2461] transition-colors mb-5">
                        <Download className="w-4 h-4" />
                        Download Permit
                      </button>
                    )}

                    <div className="w-full space-y-3 text-left border-t border-gray-100 pt-4 mt-2">
                      {[
                        { label: "Reference No.", value: (selected as any).reference_no || "—" },
                        { label: "Date Updated", value: new Date(selected.created_at).toLocaleDateString("en-PH", { month: "long", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" }) },
                      ].map(({ label, value }) => (
                        <div key={label}>
                          <p className="text-xs text-gray-400">{label}</p>
                          <p className="text-sm font-bold text-gray-900">{value}</p>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="text-center py-10">
                <Image src="/messagegreen.png" alt="" width={60} height={60} className="mx-auto mb-3 opacity-20" />
                <p className="text-sm text-gray-400">Select an item to view details</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
