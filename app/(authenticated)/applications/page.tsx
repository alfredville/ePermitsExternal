"use client";

export const dynamic = 'force-dynamic';

import Link from "next/link";
import { Eye, FileText, PlusCircle, Edit3 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useApplications } from "@/hooks/useApplications";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { usePageTitle } from "@/context/PageTitleContext";
import { formatDateShort } from "@/lib/utils";
import { APPLICATION_TYPE_SLUGS, APPLICATION_TYPE_SHORT } from "@/lib/constants";
import type { ApplicationType } from "@/lib/types";

function SkeletonRow() {
  return (
    <tr>
      {[...Array(6)].map((_, i) => (
        <td key={i} className="px-8 py-5">
          <div className="h-4 bg-gray-100 rounded animate-pulse" />
        </td>
      ))}
    </tr>
  );
}

export default function ApplicationsPage() {
  usePageTitle("MY APPLICATIONS");
  const { user } = useAuth();
  const { applications, loading } = useApplications(user?.id);

  return (
    <div className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4 lg:py-6">

      <div className="p-4 sm:p-6 lg:p-8 xl:p-12">
        <div className="flex flex-col sm:flex-row items-start justify-between gap-2 mb-4 sm:mb-5 lg:mb-6">
          <div>
            <h2 className="text-base sm:text-lg lg:text-xl font-extrabold text-gray-900">All Applications</h2>
            <p className="text-gray-500 mt-1 text-[10px] sm:text-xs">Track all your permit applications here.</p>
          </div>
          <Link
            href="/new-application"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#1A3A8F] text-white text-xs font-semibold rounded-xl hover:bg-[#0F2461] transition-colors shadow-md"
          >
            <PlusCircle className="w-4 h-4" />
            New Application
          </Link>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="text-left px-2 sm:px-4 lg:px-5 py-2 sm:py-3 lg:py-3.5 text-[9px] sm:text-[10px] font-semibold text-gray-500 uppercase tracking-wide">Reference No.</th>
                  <th className="text-left px-2 sm:px-3 lg:px-4 py-2 sm:py-3 lg:py-3.5 text-[9px] sm:text-[10px] font-semibold text-gray-500 uppercase tracking-wide">Application Type</th>
                  <th className="text-left px-2 sm:px-3 lg:px-4 py-2 sm:py-3 lg:py-3.5 text-[9px] sm:text-[10px] font-semibold text-gray-500 uppercase tracking-wide">Project Name</th>
                  <th className="text-left px-2 sm:px-3 lg:px-4 py-2 sm:py-3 lg:py-3.5 text-[9px] sm:text-[10px] font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                  <th className="text-left px-2 sm:px-3 lg:px-4 py-2 sm:py-3 lg:py-3.5 text-[9px] sm:text-[10px] font-semibold text-gray-500 uppercase tracking-wide">Date Submitted</th>
                  <th className="text-left px-2 sm:px-3 lg:px-4 py-2 sm:py-3 lg:py-3.5 text-[9px] sm:text-[10px] font-semibold text-gray-500 uppercase tracking-wide">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)
                ) : applications.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-16 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center">
                          <FileText className="w-8 h-8 text-gray-300" />
                        </div>
                        <div>
                          <p className="text-gray-500 font-semibold text-sm">No applications found</p>
                          <p className="text-gray-400 text-xs mt-1">You haven&apos;t filed any permit applications yet.</p>
                        </div>
                        <Link
                          href="/new-application"
                          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1A3A8F] text-white text-xs font-semibold rounded-xl hover:bg-[#0F2461] transition-colors"
                        >
                          <PlusCircle className="w-3.5 h-3.5" />
                          Start Application
                        </Link>
                      </div>
                    </td>
                  </tr>
                ) : (
                  applications.map((app) => (
                    <tr key={app.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-2 sm:px-4 lg:px-5 py-2 sm:py-3 lg:py-3.5 text-[10px] sm:text-[11px] font-mono font-bold text-[#1A3A8F]">
                        {app.reference_no || <span className="text-gray-300 italic font-sans font-normal">Pending</span>}
                      </td>
                      <td className="px-2 sm:px-3 lg:px-4 py-2 sm:py-3 lg:py-3.5 text-[10px] sm:text-[11px] text-gray-700">
                        {APPLICATION_TYPE_SHORT[app.application_type as ApplicationType] || app.application_type}
                      </td>
                      <td className="px-2 sm:px-3 lg:px-4 py-2 sm:py-3 lg:py-3.5 text-[10px] sm:text-[11px] text-gray-700">{app.project_name || "—"}</td>
                      <td className="px-2 sm:px-3 lg:px-4 py-2 sm:py-3 lg:py-3.5">
                        <div className="scale-90 origin-left">
                          <StatusBadge status={app.status} />
                        </div>
                      </td>
                      <td className="px-2 sm:px-3 lg:px-4 py-2 sm:py-3 lg:py-3.5 text-[10px] sm:text-[11px] text-gray-500">
                        {app.date_submitted ? formatDateShort(app.date_submitted) : "—"}
                      </td>
                      <td className="px-2 sm:px-3 lg:px-4 py-2 sm:py-3 lg:py-3.5">
                        {app.status === "Draft" ? (
                          <Link
                            href={`/new-application/${APPLICATION_TYPE_SLUGS[app.application_type as ApplicationType]}/step1?edit=${app.id}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[10px] sm:text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 rounded-lg transition-colors"
                          >
                            <Edit3 className="w-3 h-3" />
                            Continue
                          </Link>
                        ) : app.status === "For Payment" ? (
                          <Link
                            href={`/new-application/${APPLICATION_TYPE_SLUGS[app.application_type as ApplicationType]}/step4?edit=${app.id}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[10px] sm:text-xs font-semibold text-green-700 bg-green-50 hover:bg-green-100 rounded-lg transition-colors"
                          >
                            Pay Now
                          </Link>
                        ) : (
                          <Link
                            href={`/applications/${app.id}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[10px] sm:text-xs font-semibold text-[#1A3A8F] bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                          >
                            <Eye className="w-3 h-3" />
                            View
                          </Link>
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
    </div>
  );
}
