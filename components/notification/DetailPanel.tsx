import Image from "next/image";
import { Download, AlertTriangle } from "lucide-react";
import type { Notification } from "@/lib/types";
import { NotificationDisplayHelper } from "@/lib/helpers/NotificationDisplayHelper";
import PdfPreview from "@/components/ui/PdfPreview";

interface DetailPanelProps {
  selected: Notification | null;
  pdfPreviewUrl: string | null;
  loadingDetails: boolean;
  appStatusByAppId: Map<string, string>;
}

export function DetailPanel({
  selected,
  pdfPreviewUrl,
  loadingDetails,
  appStatusByAppId,
}: DetailPanelProps) {
  if (!selected) {
    return (
      <div className="text-center py-10">
        <Image src="/messagegreen.png" alt="" width={60} height={60} className="mx-auto mb-3 opacity-20" />
        <p className="text-sm text-gray-400">Select an item to view details</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center text-center">
      {pdfPreviewUrl ? (
        <PdfViewerSection blobUrl={pdfPreviewUrl} />
      ) : loadingDetails ? (
        <LoadingSection />
      ) : (
        <PlaceholderSection selected={selected} appStatusByAppId={appStatusByAppId} />
      )}
    </div>
  );
}

function PdfViewerSection({ blobUrl }: { blobUrl: string }) {
  return (
    <div className="w-full">
      <div className="border border-gray-200 rounded-xl overflow-hidden">
        <PdfPreview blobUrl={blobUrl} />
      </div>
      <a
        href={blobUrl}
        download
        className="mt-3 inline-flex items-center justify-center gap-2 w-full py-3 bg-[#1A3A8F] text-white text-sm font-bold rounded-xl hover:bg-[#0F2461] transition-colors"
      >
        <Download className="w-4 h-4" />
        Download
      </a>
    </div>
  );
}

function LoadingSection() {
  return (
    <div className="flex items-center justify-center py-16">
      <svg className="w-8 h-8 animate-spin text-gray-300" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
      </svg>
    </div>
  );
}

interface PlaceholderSectionProps {
  selected: Notification;
  appStatusByAppId: Map<string, string>;
}

function PlaceholderSection({ selected, appStatusByAppId }: PlaceholderSectionProps) {
  const message = NotificationDisplayHelper.getDisplayMessage(selected, appStatusByAppId);

  return (
    <>
      <DocumentIcon type={selected.type ?? ""} />
      <p className="text-base font-bold text-gray-900 mb-2">{selected.title}</p>
      <p className="text-sm text-gray-700 mb-5">{message}</p>

      {selected.type === "result_ready" && (
        <button className="w-full flex items-center justify-center gap-2 py-3 bg-[#1A3A8F] text-white text-sm font-bold rounded-xl hover:bg-[#0F2461] transition-colors mb-5">
          <Download className="w-4 h-4" />
          Download Permit
        </button>
      )}

      <div className="w-full space-y-3 text-left border-t border-gray-100 pt-4 mt-2">
        <InfoRow label="Reference No." value={(selected as any).reference_no || "\u2014"} />
        <InfoRow label="Date Updated" value={NotificationDisplayHelper.formatDateOnly(selected.created_at)} />
      </div>
    </>
  );
}

function DocumentIcon({ type }: { type: string }) {
  const badge = type === "result_ready" ? (
    <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-green-500 rounded-full flex items-center justify-center shadow">
      <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
      </svg>
    </div>
  ) : type === "payment_reminder" ? (
    <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-orange-500 rounded-full flex items-center justify-center shadow">
      <AlertTriangle className="w-4 h-4 text-white" />
    </div>
  ) : (
    <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center shadow">
      <Image src="/messagegreen.png" alt="" width={60} height={60} className="" />
    </div>
  );

  return (
    <div className="relative mb-4">
      <div className="w-20 h-24 bg-gray-100 rounded-lg border-2 border-dashed border-gray-300 flex flex-col gap-1.5 items-center justify-center">
        <div className="w-10 h-1.5 bg-gray-300 rounded" />
        <div className="w-10 h-1.5 bg-gray-300 rounded" />
        <div className="w-10 h-1.5 bg-gray-300 rounded" />
      </div>
      {badge}
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-gray-400">{label}</p>
      <p className="text-sm font-bold text-gray-900">{value}</p>
    </div>
  );
}
