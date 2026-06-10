"use client";

export const dynamic = 'force-dynamic';

import { useState, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { FileText, Folder, Printer, X, Download, Search, Scan } from "lucide-react";
import { usePageTitle } from "@/context/PageTitleContext";
import { useAuth } from "@/hooks/useAuth";
import { useApplications } from "@/hooks/useApplications";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { TrackingStepper } from "@/components/ui/Stepper";
import { useToast } from "@/components/ui/ToastProvider";
import { formatDateShort, getStageIndex } from "@/lib/utils";
import { APPLICATION_TYPE_SHORT } from "@/lib/constants";
import type { ApplicationType, Application, ApplicationTimeline } from "@/lib/types";
import { APPLICATION_TYPE_SLUGS } from "@/lib/constants";
import { apiFetch, downloadFile } from "@/lib/apiClient";
import { generateApplicationPdf, generateApplicationPdfBlobUrl } from "@/lib/generateApplicationPdf";
import { generateOrderOfPaymentPdf } from "@/lib/generateOrderOfPaymentPdf";
import PdfPreview from "@/components/ui/PdfPreview";

const blueFilter = "invert(30%) sepia(87%) saturate(2311%) hue-rotate(208deg) brightness(97%) contrast(93%)";

// Icons using the requested PNG files
const icons = {
  total: (
    <Image src="/TotalApplications.svg" alt="Total Applications" width={0} height={0} className="w-10 lg:w-12 xl:w-14 h-auto object-contain" style={{ filter: blueFilter }} />
  ),
  payment: (
    <Image src="/ForPayment.svg" alt="For Payment" width={0} height={0} className="w-10 lg:w-12 xl:w-14 h-auto object-contain" style={{ filter: blueFilter }} />
  ),
  evaluation: (
    <Image src="/OngoingEvaluation.svg" alt="Ongoing Evaluation" width={0} height={0} className="w-10 lg:w-12 xl:w-14 h-auto object-contain" />
  ),
  inspection: (
    <Image src="/OngoingInspection.svg" alt="Ongoing Inspection" width={0} height={0} className="w-10 lg:w-12 xl:w-14 h-auto object-contain" style={{ filter: blueFilter }} />
  ),
  approval: (
    <Image src="/OngoingApproval.svg" alt="Ongoing Approval" width={0} height={0} className="w-10 lg:w-12 xl:w-14 h-auto object-contain" style={{ filter: blueFilter }} />
  ),
  released: (
    <Image src="/Released.svg" alt="Released" width={0} height={0} className="w-10 lg:w-12 xl:w-14 h-auto object-contain" style={{ filter: blueFilter }} />
  ),
};

const STAT_CARDS = [
  { key: "total", label: "Total Applications", icon: icons.total },
  { key: "forPayment", label: "For Payment", icon: icons.payment },
  { key: "ongoingEvaluation", label: "Ongoing Evaluation", icon: icons.evaluation },
  { key: "ongoingInspection", label: "Ongoing Inspection", icon: icons.inspection },
  { key: "ongoingApproval", label: "Ongoing Approval", icon: icons.approval },
  { key: "released", label: "Released", icon: icons.released },
] as const;

const STAGES = ["Received", "Evaluation", "Inspection", "Approval", "Release"];

const STATUS_KEY_MAP: Record<string, string | null> = {
  total: null,
  forPayment: "For Payment",
  ongoingEvaluation: "Ongoing Evaluation",
  ongoingInspection: "Ongoing Inspection",
  ongoingApproval: "Ongoing Approval",
  released: "Released",
};

export default function DashboardPage() {
  usePageTitle("CLIENT DASHBOARD");
  const { user } = useAuth();
  const { applications, loading, stats } = useApplications(user?.id);
  const [showAll, setShowAll] = useState(false);
  const { showToast } = useToast();
  const displayed = showAll ? applications : applications.slice(0, 5);

  // View modal state
  const [viewApp, setViewApp] = useState<Application | null>(null);
  const [viewTimeline, setViewTimeline] = useState<ApplicationTimeline[]>([]);
  const [viewLoading, setViewLoading] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [showAppModal, setShowAppModal] = useState(false);
  const [showDocsModal, setShowDocsModal] = useState(false);
  const [requirements, setRequirements] = useState<any[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [docSearch, setDocSearch] = useState("");
  const prevDocModalState = useRef(false);
  const [downloadingDoc, setDownloadingDoc] = useState<string | null>(null);
  const [downloadingAppForm, setDownloadingAppForm] = useState(false);
  const [downloadingOP, setDownloadingOP] = useState(false);

  // PDF viewer modal state
  const [pdfViewerUrl, setPdfViewerUrl] = useState<string | null>(null);

  // KPI modal state
  const [kpiModalOpen, setKpiModalOpen] = useState(false);
  const [kpiFilterStatus, setKpiFilterStatus] = useState<string | null>(null);
  const [kpiLabel, setKpiLabel] = useState("");

  const handleKpiClick = (key: string) => {
    const statusFilter = STATUS_KEY_MAP[key];
    setKpiFilterStatus(statusFilter);
    const card = STAT_CARDS.find((c) => c.key === key);
    setKpiLabel(card?.label || "");
    setKpiModalOpen(true);
  };

  const handleView = async (app: Application) => {
    setViewOpen(true);
    setViewLoading(true);
    setViewApp(app);
    try {
      const [appRes, timeRes] = await Promise.all([
        apiFetch(`/application/${app.id}`),
        apiFetch(`/timeline/${app.id}`),
      ]);
      if (appRes.ok) {
        setViewApp(await appRes.json());
      }
      if (timeRes.ok) {
        const t = await timeRes.json();
        setViewTimeline((t ?? []).sort((a: any, b: any) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime()));
      }
    } catch (e) {
      console.error("Error fetching app details", e);
    } finally {
      setViewLoading(false);
    }
  };

  const handleViewAction = async (action: string) => {
    if (!viewApp) return;
    if (action === "View Application") {
      setDownloadingAppForm(true);
      try {
        await generateApplicationPdf(viewApp);
      } catch (e) {
        console.error("Failed to generate application PDF", e);
        showToast("error", "Error", "Could not generate the application form.");
      } finally {
        setDownloadingAppForm(false);
      }
    } else if (action === "View Documents Submitted") {
      setShowDocsModal(true);
      setDocSearch("");
      setLoadingDocs(true);
      try {
        const res = await apiFetch(`/requirement/application/${viewApp.id}`);
        if (res.ok) {
          setRequirements(await res.json() || []);
        } else {
          setRequirements([]);
        }
      } catch (e) {
        console.error(e);
        setRequirements([]);
      } finally {
        setLoadingDocs(false);
      }
    } else if (action === "Download Order of Payment") {
      setDownloadingOP(true);
      try {
        const res = await apiFetch(`/payment/${viewApp.id}`);
        if (!res.ok) throw new Error("Failed to fetch payment record");
        let payment = await res.json();
        if (Array.isArray(payment) && payment.length > 0) payment = payment[0];
        await generateOrderOfPaymentPdf(payment, viewApp);
      } catch (e) {
        console.error("Failed to generate Order of Payment", e);
        showToast("error", "Error", "Could not generate the Order of Payment.");
      } finally {
        setDownloadingOP(false);
      }
    }
  };

  const downloadDoc = async (filePath: string) => {
    const key = filePath || "unknown";
    setDownloadingDoc(key);
    try {
      await downloadFile(`/requirement/download/${encodeURIComponent(key)}`);
    } catch (err) {
      showToast("error", "Error", "Could not open document.");
    } finally {
      setDownloadingDoc(null);
    }
  };

  const fmt = (d?: string) => d ? new Date(d).toLocaleDateString("en-PH", { year: "numeric", month: "long", day: "numeric" }) : "—";

  const highlightMatch = (text: string, query: string): string => {
    if (!query) return text;
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`(${escaped})`, "gi");
    return text.replace(regex, "<mark class=\"bg-yellow-200 text-gray-900 rounded-sm px-0.5\">$1</mark>");
  };

  return (
    <div className="px-3 sm:px-4 lg:px-6 xl:px-8 py-3 sm:py-4 lg:py-5 h-[calc(100vh-56px)] sm:h-[calc(100vh-64px)] lg:h-[calc(100vh-72px)] flex flex-col gap-2 sm:gap-3 lg:gap-4">
      {/* Stat Cards */}
      <div className="flex-none">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 lg:gap-2.5 xl:gap-3">
        {STAT_CARDS.map(({ key, label, icon }) => (
          <div key={key} onClick={() => key !== "total" && handleKpiClick(key)} className={`bg-white border border-gray-200 rounded-xl py-4 lg:py-5 px-3 flex flex-col items-center text-center gap-1.5 hover:shadow-md transition-shadow justify-center ${key !== "total" ? "cursor-pointer" : ""}`}>
            {icon}
            <p className="text-xs lg:text-sm text-gray-500 font-semibold leading-tight">{label}</p>
            <p className="text-3xl lg:text-4xl font-extrabold text-gray-900 leading-none mt-1">{(stats as any)[key] ?? 0}</p>
          </div>
        ))}
      </div>
      </div>

      {/* My Applications — 2/3 */}
      <div className="flex-[2] min-h-0 flex flex-col">
      <div className="bg-white border border-[#dbdfeb] rounded-2xl overflow-hidden flex flex-col flex-1">
        <div className="px-3 lg:px-4 py-1.5 lg:py-2 border-b border-[#dbdfeb]">
          <h2 className="text-xs lg:text-sm font-bold text-gray-900">My Applications</h2>
        </div>
        <div className="overflow-auto flex-1">
          <table className="w-full text-[10px] lg:text-[11px]">
            <thead>
              <tr className="border-b border-[#dbdfeb]">
                <th className="text-left px-2 lg:px-3 py-1 lg:py-1.5 font-semibold text-gray-600 text-xs lg:text-sm border-r border-[#dbdfeb]">Reference No.</th>
                <th className="text-left px-2 lg:px-3 py-1 lg:py-1.5 font-semibold text-gray-600 text-xs lg:text-sm border-r border-[#dbdfeb]">Application Type</th>
                <th className="text-left px-2 lg:px-3 py-1 lg:py-1.5 font-semibold text-gray-600 text-xs lg:text-sm border-r border-[#dbdfeb]">Project Name</th>
                <th className="text-left px-2 lg:px-3 py-1 lg:py-1.5 font-semibold text-gray-600 text-xs lg:text-sm border-r border-[#dbdfeb]">Status</th>
                <th className="text-left px-2 lg:px-3 py-1 lg:py-1.5 font-semibold text-gray-600 text-xs lg:text-sm border-r border-[#dbdfeb]">Last Updated</th>
                <th className="text-left px-2 lg:px-3 py-1 lg:py-1.5 font-semibold text-gray-600 text-xs lg:text-sm"></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i} className="border-b border-[#dbdfeb]">
                    {Array.from({ length: 6 }).map((_, j) => (
                      <td key={j} className="px-4 lg:px-5 xl:px-8 py-3 lg:py-4 xl:py-5 border-r border-[#dbdfeb]">
                        <div className="h-4 lg:h-5 bg-gray-100 rounded animate-pulse w-3/4" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : applications.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 lg:px-6 xl:px-8 py-10 lg:py-14 xl:py-20 text-center text-gray-400 text-xs lg:text-sm xl:text-base">
                    No applications yet.
                    <Link href="/new-application" className="ml-2 text-[#1A3A8F] font-semibold hover:underline">Apply now</Link>
                  </td>
                </tr>
              ) : (
                displayed.map((app) => (
                  <tr key={app.id} className="border-b border-[#dbdfeb] hover:bg-gray-50 transition-colors">
                    <td className="px-2 lg:px-3 py-1.5 font-semibold text-gray-700 border-r border-[#dbdfeb]">
                      {app.reference_no || "—"}
                    </td>
                    <td className="px-2 lg:px-3 py-1.5 text-gray-700 border-r border-[#dbdfeb]">
                      {APPLICATION_TYPE_SHORT[app.application_type as ApplicationType] || app.application_type}
                    </td>
                    <td className="px-2 lg:px-3 py-1.5 text-gray-700 border-r border-[#dbdfeb]">{app.project_name || "—"}</td>
                    <td className="px-2 lg:px-3 py-1.5 border-r border-[#dbdfeb]">
                      <div className="scale-75 origin-left">
                        <StatusBadge status={app.status} />
                      </div>
                    </td>
                    <td className="px-2 lg:px-3 py-1.5 text-gray-500 border-r border-[#dbdfeb]">{formatDateShort(app.updated_at)}</td>
                    <td className="px-2 lg:px-3 py-1.5">
                      {app.status === "Draft" ? (
                        <Link href={`/new-application/${APPLICATION_TYPE_SLUGS[app.application_type as ApplicationType]}/step1?edit=${app.id}`} className="text-amber-600 hover:text-amber-700 transition-colors font-semibold">
                          Edit
                        </Link>
                      ) : app.status === "For Payment" ? (
                        <Link href={`/new-application/${APPLICATION_TYPE_SLUGS[app.application_type as ApplicationType]}/step4?edit=${app.id}`} className="text-green-600 hover:text-green-700 transition-colors font-semibold">
                          Pay Now
                        </Link>
                      ) : app.status === "Ongoing Evaluation" ? (
                        <button
                          onClick={async () => {
                            try {
                              const url = await generateApplicationPdfBlobUrl(app);
                              setPdfViewerUrl(url);
                            } catch (e) {
                              showToast("error", "Error", "Could not generate the application form.");
                            }
                          }}
                          className="text-[#1A3A8F] hover:text-[#0F2461] transition-colors font-semibold cursor-pointer"
                        >
                          View
                        </button>
                      ) : (
                        <button onClick={() => handleView(app)} className="text-[#1A3A8F] hover:text-[#0F2461] transition-colors font-semibold cursor-pointer">
                          View
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="px-4 lg:px-6 xl:px-8 py-3 lg:py-4 xl:py-5 border-t border-[#dbdfeb] text-center">
          <button onClick={() => setShowAll(!showAll)} className="text-[#2563EB] font-semibold text-sm lg:text-base hover:underline cursor-pointer">
            {showAll ? "Show less ↑" : "View all applications →"}
          </button>
        </div>
      </div>
      </div>

      {/* View Application Modal */}
      {viewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 lg:p-6 xl:p-8 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-6xl max-h-[95vh] overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex items-center justify-between px-4 sm:px-6 lg:px-8 py-3 sm:py-4 lg:py-5 border-b border-gray-100">
              <h3 className="text-xl font-bold text-gray-900">
                {viewLoading ? "Loading..." : `Application — ${viewApp?.reference_no || "—"}`}
              </h3>
              <button onClick={() => { setViewOpen(false); setShowAppModal(false); setShowDocsModal(false); }} className="text-gray-400 hover:text-gray-600 cursor-pointer">
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Body */}
            <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-5 lg:py-6 overflow-y-auto max-h-[calc(95vh-80px)] space-y-4 sm:space-y-5 lg:space-y-6">
              {viewLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => <div key={i} className="h-28 bg-white rounded-xl animate-pulse border border-gray-200" />)}
                </div>
              ) : viewApp ? (
                <>
                  {/* Info card */}
                  <div className="bg-white border border-gray-200 rounded-xl px-4 sm:px-5 lg:px-6 py-4 sm:py-5">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
                      {[
                        { label: "Reference Number", value: <span className="font-extrabold text-gray-900">{viewApp.reference_no || "—"}</span> },
                        { label: "Application Type", value: <span className="font-normal text-gray-900">{viewApp.application_type}</span> },
                        { label: "Date Submitted", value: <span className="font-normal text-gray-900">{viewApp.status === "Draft" ? "—" : fmt(viewApp.date_submitted || viewApp.created_at)}</span> },
                        { label: "Status", value: <StatusBadge status={viewApp.status} /> },
                      ].map(({ label, value }) => (
                        <div key={label}>
                          <p className="text-xs text-gray-400 font-medium mb-1">{label}</p>
                          {value}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Application Progress */}
                  <div>
                    <h3 className="text-lg font-extrabold text-gray-900 mb-4">Application Progress</h3>
                    <div className="bg-white border border-gray-200 rounded-xl px-4 sm:px-5 lg:px-6 py-4 sm:py-5 lg:py-6">
                      <TrackingStepper
                        steps={STAGES.map((label, i) => {
                          const idx = getStageIndex(viewApp.status ?? "Draft");
                          const done = idx > i;
                          const active = idx === i;
                          const event = viewTimeline[i];
                          return {
                            label,
                            status: done ? "completed" as const : active ? "active" as const : "pending" as const,
                            date: event ? formatDateShort(event.event_date) : undefined,
                          };
                        })}
                      />
                    </div>
                  </div>

                  {/* Two-column: Timeline + Actions */}
                  <div className="grid lg:grid-cols-3 gap-5">
                    {/* Timeline */}
                    <div className="lg:col-span-2 bg-white border border-gray-200 rounded-xl px-4 sm:px-5 lg:px-6 py-4 sm:py-5">
                      <h3 className="font-extrabold text-gray-900 mb-4">Timeline / Status Updates</h3>
                      {viewTimeline.length === 0 ? (
                        <p className="text-sm text-gray-400">No updates yet.</p>
                      ) : (
                        <div className="space-y-0">
                          {viewTimeline.map((ev, i) => {
                            const isLast = i === viewTimeline.length - 1;
                            const isActive = i === viewTimeline.length - 2;
                            return (
                              <div key={ev.id} className="flex gap-4">
                                <div className="flex flex-col items-center">
                                  <div className={`w-3 h-3 rounded-full flex-shrink-0 mt-1 ${isLast ? "bg-gray-300" : isActive ? "bg-blue-500" : "bg-green-500"}`} />
                                  {!isLast && <div className="w-px flex-1 bg-gray-200 my-1" />}
                                </div>
                                <div className="pb-4">
                                  <p className="text-xs text-gray-400 font-medium">
                                    {new Date(ev.event_date).toLocaleDateString("en-PH", { month: "long", day: "numeric", year: "numeric" })}
                                    {" "}
                                    {new Date(ev.event_date).toLocaleTimeString("en-PH", { hour: "2-digit", minute: "2-digit" })}
                                  </p>
                                  <p className="text-sm text-gray-800 font-medium mt-0.5">{ev.description}</p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="bg-white border border-gray-200 rounded-xl px-4 sm:px-5 lg:px-6 py-4 sm:py-5">
                      <h3 className="font-extrabold text-gray-900 mb-4">Actions</h3>
                      <div className="space-y-3">
                        {[
                          { icon: FileText, label: "View Application",          color: "text-[#1A3A8F]", bg: "bg-blue-50", loading: downloadingAppForm },
                          { icon: Folder,   label: "View Documents Submitted",  color: "text-blue-600",  bg: "bg-blue-50", loading: false },
                          { icon: Printer,  label: "Download Order of Payment", color: "text-blue-600",  bg: "bg-blue-50", loading: downloadingOP },
                        ].map(({ icon: Icon, label, color, bg, loading }) => (
                          <button
                            key={label}
                            onClick={() => handleViewAction(label)}
                            disabled={loading}
                            className="flex items-center gap-3 w-full px-4 py-3 rounded-xl border border-gray-200 hover:border-[#1A3A8F] hover:bg-blue-50 transition-all text-left group cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                          >
                            <div className={`w-8 h-8 ${bg} rounded-lg flex items-center justify-center flex-shrink-0`}>
                              {loading ? (
                                <svg className="w-4 h-4 animate-spin text-[#1A3A8F]" fill="none" viewBox="0 0 24 24">
                                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                                </svg>
                              ) : (
                                <Icon className={`w-4 h-4 ${color}`} strokeWidth={1.8} />
                              )}
                            </div>
                            <span className="text-sm font-semibold text-gray-700 group-hover:text-[#1A3A8F]">
                              {loading ? "Generating PDF..." : label}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="bg-white rounded-xl p-12 text-center border border-gray-200">
                  <p className="text-gray-400">Application not found.</p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-4 sm:px-6 lg:px-8 py-3 sm:py-4 lg:py-5 border-t border-gray-100 bg-gray-50 flex justify-end">
              <button onClick={() => { setViewOpen(false); setShowAppModal(false); setShowDocsModal(false); }} className="px-4 sm:px-6 lg:px-8 py-2 sm:py-2.5 lg:py-3 bg-gray-900 text-white text-sm sm:text-base font-bold rounded-xl hover:bg-gray-800 cursor-pointer">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Application Details Modal (nested) */}
      {showAppModal && viewApp && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 lg:p-6 xl:p-8 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between px-4 lg:px-6 xl:px-8 py-3 lg:py-4 xl:py-5 border-b border-gray-100">
              <h3 className="text-base lg:text-lg xl:text-xl font-bold text-gray-900">Application Details</h3>
              <button onClick={() => setShowAppModal(false)} className="text-gray-400 hover:text-gray-600 cursor-pointer">
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="px-4 lg:px-6 xl:px-8 py-4 lg:py-5 xl:py-6 space-y-3 lg:space-y-3 xl:space-y-4 max-h-[70vh] overflow-y-auto">
              {[
                { label: "Applicant Type", value: viewApp.applicant_type },
                { label: "Company Name", value: viewApp.company_name },
                { label: "Authorized Rep.", value: viewApp.authorized_representative },
                { label: "Contact Number", value: viewApp.contact_number },
                { label: "Email Address", value: viewApp.email_address },
                { label: "Project Name", value: viewApp.project_name },
                { label: "Project Location", value: viewApp.project_location },
                { label: "Project Classification", value: viewApp.project_classification },
                { label: "Name of Owner", value: viewApp.name_of_owner },
                { label: "Name of Developer", value: viewApp.name_of_developer },
                { label: "Principal Address", value: viewApp.principal_address },
                { label: "Date Submitted", value: viewApp.status === "Draft" ? "—" : fmt(viewApp.date_submitted || viewApp.created_at) },
              ].map((item, i) => (
                <div key={i} className="grid grid-cols-3 gap-4 border-b border-gray-50 pb-3 last:border-0 last:pb-0">
                  <span className="text-sm font-medium text-gray-500">{item.label}</span>
                  <span className="col-span-2 text-sm text-gray-900 font-semibold">{item.value || "—"}</span>
                </div>
              ))}
            </div>
            <div className="px-4 lg:px-6 xl:px-8 py-3 lg:py-4 xl:py-5 border-t border-gray-100 bg-gray-50 flex justify-end">
              <button onClick={() => setShowAppModal(false)} className="px-4 lg:px-6 xl:px-8 py-2 lg:py-2.5 xl:py-3 bg-gray-900 text-white text-sm lg:text-base font-bold rounded-xl hover:bg-gray-800 cursor-pointer">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Documents Modal (nested) */}
      {showDocsModal && viewApp && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 lg:p-6 xl:p-8 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between px-4 lg:px-6 xl:px-8 py-3 lg:py-4 xl:py-5 border-b border-gray-100">
              <h3 className="text-base lg:text-lg xl:text-xl font-bold text-gray-900">Submitted Documents</h3>
              <button onClick={() => setShowDocsModal(false)} className="text-gray-400 hover:text-gray-600 cursor-pointer">
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="px-4 lg:px-6 xl:px-8 py-4 lg:py-5 xl:py-6 max-h-[70vh] space-y-3 lg:space-y-3 xl:space-y-4">
              {/* Search bar */}
              {requirements.length > 0 && (
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search documents and extracted text..."
                    value={docSearch}
                    onChange={(e) => setDocSearch(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3A8F]/20 focus:border-[#1A3A8F]"
                  />
                </div>
              )}

              <div className="overflow-y-auto max-h-[calc(70vh-8rem)] space-y-2 lg:space-y-2 xl:space-y-3">
                {loadingDocs ? (
                  <p className="text-sm text-gray-500 text-center py-8">Loading documents...</p>
                ) : requirements.length === 0 ? (
                  <p className="text-sm text-gray-500 text-center py-8">No documents found.</p>
                ) : (
                  (() => {
                    const q = docSearch.toLowerCase().trim();
                    const filtered = q
                      ? requirements.filter(
                          (req) =>
                            (req.requirement_name || "").toLowerCase().includes(q) ||
                            (req.file_name || "").toLowerCase().includes(q) ||
                            (req.extracted_text || "").toLowerCase().includes(q)
                        )
                      : requirements;

                    if (filtered.length === 0) {
                      return (
                        <p className="text-sm text-gray-400 text-center py-8">
                          No documents match your search.
                        </p>
                      );
                    }

                    return filtered.map((req) => {
                      const extText: string = req.extracted_text || "";
                      const showOcrBadge = req.ocr_status === "completed" && extText;

                      return (
                        <div key={req.id} className="flex items-start justify-between p-3 border border-gray-100 rounded-xl hover:border-blue-200 transition-colors">
                          <div className="flex-1 min-w-0 mr-3">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-bold text-gray-800">{req.requirement_name}</p>
                              {showOcrBadge && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-green-50 text-green-600">
                                  <Scan className="w-2.5 h-2.5" />
                                  OCR
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-gray-500">{req.file_name}</p>
                            {showOcrBadge && q && (
                              <p
                                className="mt-1 text-xs text-gray-500 line-clamp-2"
                                dangerouslySetInnerHTML={{
                                  __html: highlightMatch(extText, q),
                                }}
                              />
                            )}
                          </div>
                          <button
                            onClick={() => downloadDoc(req.file_path || req.file_name)}
                            disabled={downloadingDoc === (req.file_path || req.file_name)}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer flex-shrink-0"
                          >
                            {downloadingDoc === (req.file_path || req.file_name) ? (
                              <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                              </svg>
                            ) : (
                              <Download className="w-3.5 h-3.5" />
                            )}
                            {downloadingDoc === (req.file_path || req.file_name) ? "Opening..." : "Open"}
                          </button>
                        </div>
                      );
                    });
                  })()
                )}
              </div>
            </div>
            <div className="px-4 lg:px-6 xl:px-8 py-3 lg:py-4 xl:py-5 border-t border-gray-100 bg-gray-50 flex justify-end">
              <button onClick={() => setShowDocsModal(false)} className="px-4 lg:px-6 xl:px-8 py-2 lg:py-2.5 xl:py-3 bg-gray-900 text-white text-sm lg:text-base font-bold rounded-xl hover:bg-gray-800 cursor-pointer">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PDF Viewer Modal */}
      {pdfViewerUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 lg:p-6 xl:p-8 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-5xl max-h-[95vh] overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between px-4 sm:px-6 lg:px-8 py-3 sm:py-4 lg:py-5 border-b border-gray-100">
              <h3 className="text-lg font-bold text-gray-900">Application Form</h3>
              <div className="flex items-center gap-3">
                <a
                  href={pdfViewerUrl}
                  download={`Application_Form.pdf`}
                  className="text-sm text-[#1A3A8F] hover:underline font-semibold flex items-center gap-1.5"
                >
                  <Download className="w-4 h-4" />
                  Download
                </a>
                <button onClick={() => { URL.revokeObjectURL(pdfViewerUrl); setPdfViewerUrl(null); }} className="text-gray-400 hover:text-gray-600 cursor-pointer">
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>
            <div className="p-4 sm:p-6 lg:p-8">
              <PdfPreview blobUrl={pdfViewerUrl} />
            </div>
          </div>
        </div>
      )}

      {/* KPI Modal */}
      {kpiModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 lg:p-6 xl:p-8 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[80vh] overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between px-4 sm:px-6 lg:px-8 py-3 sm:py-4 lg:py-5 border-b border-gray-100">
              <h3 className="text-lg font-bold text-gray-900">{kpiLabel} ({applications.filter((a) => !kpiFilterStatus || a.status === kpiFilterStatus).length})</h3>
              <button onClick={() => setKpiModalOpen(false)} className="text-gray-400 hover:text-gray-600 cursor-pointer">
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="overflow-y-auto max-h-[calc(80vh-80px)]">
              <table className="w-full text-xs lg:text-sm">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left px-4 sm:px-6 lg:px-8 py-3 font-semibold text-gray-600">Reference No.</th>
                    <th className="text-left px-4 sm:px-6 lg:px-8 py-3 font-semibold text-gray-600">Application Type</th>
                    <th className="text-right px-4 sm:px-6 lg:px-8 py-3 font-semibold text-gray-600">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {applications
                    .filter((a) => !kpiFilterStatus || a.status === kpiFilterStatus)
                    .length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-4 sm:px-6 lg:px-8 py-10 text-center text-gray-400 text-sm">
                        No applications found.
                      </td>
                    </tr>
                  ) : (
                    applications
                      .filter((a) => !kpiFilterStatus || a.status === kpiFilterStatus)
                      .map((app) => (
                        <tr key={app.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                          <td className="px-4 sm:px-6 lg:px-8 py-3 font-semibold text-gray-700">{app.reference_no || "—"}</td>
                          <td className="px-4 sm:px-6 lg:px-8 py-3 text-gray-700">{APPLICATION_TYPE_SHORT[app.application_type as ApplicationType] || app.application_type}</td>
                          <td className="px-4 sm:px-6 lg:px-8 py-3 text-right">
                            {app.status === "Draft" ? (
                              <Link href={`/new-application/${APPLICATION_TYPE_SLUGS[app.application_type as ApplicationType]}/step1?edit=${app.id}`} className="text-amber-600 hover:text-amber-700 font-semibold text-sm">
                                Edit
                              </Link>
                            ) : app.status === "For Payment" ? (
                              <Link href={`/new-application/${APPLICATION_TYPE_SLUGS[app.application_type as ApplicationType]}/step4?edit=${app.id}`} className="text-green-600 hover:text-green-700 font-semibold text-sm">
                                Pay Now
                              </Link>
                            ) : app.status === "Ongoing Evaluation" ? (
                              <button
                                onClick={async () => {
                                  setKpiModalOpen(false);
                                  try {
                                    const url = await generateApplicationPdfBlobUrl(app);
                                    setPdfViewerUrl(url);
                                  } catch (e) {
                                    showToast("error", "Error", "Could not generate the application form.");
                                  }
                                }}
                                className="text-[#1A3A8F] hover:text-[#0F2461] font-semibold text-sm cursor-pointer"
                              >
                                View
                              </button>
                            ) : (
                              <button onClick={() => { setKpiModalOpen(false); handleView(app); }} className="text-[#1A3A8F] hover:text-[#0F2461] font-semibold text-sm cursor-pointer">
                                View
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
