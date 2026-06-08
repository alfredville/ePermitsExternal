"use client";

export const dynamic = 'force-dynamic';

import { useState, useRef, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Upload, CheckCircle, AlertTriangle, XCircle, AlertCircle } from "lucide-react";

import { useApplicationForm } from "@/context/ApplicationFormContext";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/components/ui/ToastProvider";
import { Stepper } from "@/components/ui/Stepper";
import { Button } from "@/components/ui/Button";
import { usePageTitle } from "@/context/PageTitleContext";
import { SLUG_TO_APPLICATION_TYPE, REQUIREMENTS_MAP } from "@/lib/constants";
import type { RequirementStatus } from "@/lib/types";
import { apiFetch } from "@/lib/apiClient";

const STEPS = [
  { step: 1, label: "Application Form" },
  { step: 2, label: "Requirements" },
  { step: 3, label: "Review & Submit" },
  { step: 4, label: "Payment" },
];

interface RequirementRow {
  name: string;
  fileName?: string;
  filePath?: string;
  fileSize?: number;
  status: RequirementStatus;
  isOptional?: boolean;
}

function isOptionalRequirement(name: string): boolean {
  return /if applicable|when applicable/i.test(name);
}

const MAGIC_BYTES: Record<string, number[]> = {
  pdf: [0x25, 0x50, 0x44, 0x46],
  jpeg: [0xff, 0xd8, 0xff],
  png: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  gif87a: [0x47, 0x49, 0x46, 0x38, 0x37, 0x61],
  gif89a: [0x47, 0x49, 0x46, 0x38, 0x39, 0x61],
  bmp: [0x42, 0x4d],
  webp: [0x52, 0x49, 0x46, 0x46],
};

function isValidFileSignature(file: File): Promise<boolean> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const arr = new Uint8Array(reader.result as ArrayBuffer);
      const check = (sig: number[]) => sig.every((b, i) => arr[i] === b);
      const isPdf = check(MAGIC_BYTES.pdf);
      const isJpeg = check(MAGIC_BYTES.jpeg);
      const isPng = check(MAGIC_BYTES.png);
      const isGif = check(MAGIC_BYTES.gif87a) || check(MAGIC_BYTES.gif89a);
      const isBmp = check(MAGIC_BYTES.bmp);
      const isWebp = check(MAGIC_BYTES.webp) && arr[8] === 0x57 && arr[9] === 0x45 && arr[10] === 0x42 && arr[11] === 0x50;
      resolve(isPdf || isJpeg || isPng || isGif || isBmp || isWebp);
    };
    reader.onerror = () => resolve(false);
    reader.readAsArrayBuffer(file.slice(0, 12));
  });
}

function StatusIcon({ status, isOptional }: { status: RequirementStatus; isOptional?: boolean }) {
  if (status === "Compliant") return <CheckCircle className="w-5 h-5 text-green-500" />;
  if (status === "Incorrect File") return <AlertTriangle className="w-5 h-5 text-amber-500" />;
  if (isOptional) return <span className="w-5 h-5 flex items-center justify-center text-xs text-gray-400">—</span>;
  return <XCircle className="w-5 h-5 text-red-500" />;
}

export default function Step2Page() {
  usePageTitle("REQUIREMENTS UPLOAD");
  const { type } = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const { formState } = useApplicationForm();
  const { showToast } = useToast();


  const applicationType = SLUG_TO_APPLICATION_TYPE[type as string];
  const requirementNames = REQUIREMENTS_MAP[applicationType] ?? [];

  const [rows, setRows] = useState<RequirementRow[]>([]);
  const [uploading, setUploading] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const fileInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Initialize rows when requirementNames is available
  useEffect(() => {
    if (requirementNames.length > 0) {
      setRows(requirementNames.map((name) => ({ name, status: "Missing", isOptional: isOptionalRequirement(name) })));
    }
  }, [applicationType]);

  // Load existing requirements if we are returning to this step
  useEffect(() => {
    const fetchRequirements = async () => {
      const appId = formState.applicationId;
      if (!appId || rows.length === 0) return;

      try {
        const res = await apiFetch(`/requirement/application/${appId}`);
        if (!res.ok) return;
        const data = await res.json();
        if (!data || data.length === 0) return;

        setRows((prev) =>
          prev.map((r) => {
            const existing = data.find((d: any) => d.requirement_name === r.name);
            if (existing) {
              return {
                ...r,
                fileName: existing.file_name,
                filePath: existing.file_path,
                fileSize: existing.file_size,
                status: existing.status as RequirementStatus,
              };
            }
            return r;
          })
        );
      } catch (e) {
        console.error("Failed to fetch requirements", e);
      }
    };

    fetchRequirements();
  }, [formState.applicationId, rows.length]);

  const handleUpload = async (index: number, file: File) => {
    const isValidType = file.type === "application/pdf" || file.type.startsWith("image/");
    if (!isValidType) {
      setRows((prev) =>
        prev.map((r, i) =>
          i === index ? { ...r, fileName: file.name, status: "Incorrect File", fileSize: file.size } : r
        )
      );
      return;
    }

    const validSignature = await isValidFileSignature(file);
    if (!validSignature) {
      setRows((prev) =>
        prev.map((r, i) =>
          i === index ? { ...r, fileName: file.name, status: "Incorrect File", fileSize: file.size } : r
        )
      );
      return;
    }

    setUploading(index);
    const appId = formState.applicationId;

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("requirement_name", requirementNames[index]);

      const res = await apiFetch(`/requirement/upload/${appId}`, {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.message || "Upload failed");
      }

      const uploaded = await res.json();

      setRows((prev) =>
        prev.map((r, i) =>
          i === index
            ? { ...r, fileName: file.name, filePath: uploaded.file_path || uploaded.filename || file.name, fileSize: file.size, status: "Compliant" }
            : r
        )
      );
      showToast("success", "Uploaded!", `${file.name} uploaded successfully.`);
    } catch (err: any) {
      showToast("error", "Upload Failed", err.message);
    } finally {
      setUploading(null);
    }
  };

  const allCompliant = rows.every((r) => r.status === "Compliant" || r.isOptional);
  const hasIssues = rows.some((r) => r.status !== "Compliant" && !r.isOptional);

  const handleSaveAndContinue = async () => {
    if (!allCompliant) return;
    const appId = formState.applicationId;
    if (!appId) { showToast("error", "Error", "Application ID missing. Go back to step 1."); return; }

    setSaving(true);

    try {
      // Requirements are already saved server-side during upload via /requirement/upload.
      // Just navigate to step 3.
      showToast("success", "Requirements saved!");
      router.push(`/new-application/${type}/step3`);
    } catch (err: any) {
      console.error("Save error:", err);
      showToast("error", "Save Failed", err.message || "An unexpected error occurred");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="px-6 py-6 w-full">
      {/* Stepper */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 mb-6">
        <Stepper steps={STEPS} currentStep={2} />
      </div>

        {/* Instructions */}
        <p className="text-gray-600 text-sm mb-4">
          Please upload the required documents. The system will automatically check if your uploads are complete and correct.
        </p>

        {/* Table */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-5">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase w-8">#</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Requirement</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase">File Upload</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase w-44">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {rows.map((row, i) => (
                  <tr key={i} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 text-sm text-gray-400 font-medium">{i + 1}.</td>
                    <td className="px-6 py-4 text-sm font-medium text-gray-800">{row.name}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <input
                          type="file"
                          accept=".pdf,image/*"
                          ref={(el) => { fileInputRefs.current[i] = el; }}
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleUpload(i, file);
                          }}
                          id={`file-upload-${i}`}
                        />
                        <button
                          onClick={() => fileInputRefs.current[i]?.click()}
                          disabled={uploading === i}
                          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1A3A8F] border border-[#1A3A8F] rounded-lg hover:bg-blue-50 transition-colors disabled:opacity-50"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          {uploading === i ? "Uploading..." : "Upload"}
                        </button>
                        {row.fileName && (
                          <button
                            onClick={() => window.open(`https://zerobacklogdbserver.tail2ad1a8.ts.net:8443/requirement/download/${encodeURIComponent(row.filePath || row.fileName || "")}`, "_blank")}
                            className="text-xs text-[#1A3A8F] underline hover:text-blue-700 truncate max-w-32"
                          >
                            {row.fileName}
                          </button>
                        )}
                        {!row.fileName && (
                          <span className="text-xs text-gray-300">—</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5">
                        <StatusIcon status={row.status} isOptional={row.isOptional} />
                        <div>
                          {row.isOptional && row.status === "Missing" ? (
                            <span className="text-xs font-semibold text-gray-400">Optional</span>
                          ) : (
                            <>
                              <span
                                className={`text-xs font-semibold ${
                                  row.status === "Compliant"
                                    ? "text-green-600"
                                    : row.status === "Incorrect File"
                                    ? "text-amber-600"
                                    : "text-red-600"
                                }`}
                              >
                                {row.status}
                              </span>
                              {row.status === "Incorrect File" && (
                                <p className="text-xs text-gray-400">Must be a valid PDF or image file</p>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Error banner */}
        {hasIssues && (
          <div className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3 mb-5">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
            <p className="text-sm font-semibold text-red-700">
              Please complete or correct the requirements with issues before proceeding.
            </p>
          </div>
        )}

        {/* Buttons */}
        <div className="flex items-center justify-between">
          <Button variant="outline" onClick={() => router.push(`/new-application/${type}/step1`)} id="back-step2">
            Back
          </Button>
          <Button
            onClick={handleSaveAndContinue}
            disabled={!allCompliant}
            loading={saving}
            id="save-continue-step2"
          >
            Save and Continue
          </Button>
      </div>
    </div>
  );
}

