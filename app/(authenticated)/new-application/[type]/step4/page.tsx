"use client";

export const dynamic = 'force-dynamic';

import { useEffect, useState, useRef, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { CheckCircle, Info, X, Scan, Clock, AlertTriangle } from "lucide-react";
import { useApplicationForm } from "@/context/ApplicationFormContext";
import { Stepper } from "@/components/ui/Stepper";
import { usePageTitle } from "@/context/PageTitleContext";
import { useToast } from "@/components/ui/ToastProvider";
import { formatCurrency, amountToWords } from "@/lib/utils";
import type { Application, Payment, OrderOfPayment, OcrStatus } from "@/lib/types";
import { apiFetch } from "@/lib/apiClient";
import { useAuth } from "@/hooks/useAuth";
import { runOcr } from "@/lib/ocr";

const STEPS = [
  { step: 1, label: "Application Form" },
  { step: 2, label: "Requirements" },
  { step: 3, label: "Review & Submit" },
  { step: 4, label: "Payment" },
];

export default function Step4Page() {
  usePageTitle("PAYMENT STATUS");
  const { type } = useParams<{ type: string }>();
  const router = useRouter();
  useAuth();
  const { formState } = useApplicationForm();

  const [app, setApp] = useState<Application | null>(null);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [orderOfPayment, setOrderOfPayment] = useState<OrderOfPayment | null>(null);
  const [loadingOP, setLoadingOP] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploaded, setUploaded] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string>("");
  const [uploadedFilePath, setUploadedFilePath] = useState<string>("");
  const [ocrStatus, setOcrStatus] = useState<OcrStatus | null>(null);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [countdown, setCountdown] = useState(15);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();

  const goToDashboard = useCallback(() => {
    router.push("/dashboard");
  }, [router]);

  useEffect(() => {
    if (!showSuccessModal) { setCountdown(15); return; }
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          goToDashboard();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [showSuccessModal, goToDashboard]);

  useEffect(() => {
    if (!formState.applicationId) return;
    const fetchData = async () => {
      setLoadingOP(true);
      try {
        const [appRes, payRes] = await Promise.all([
          apiFetch(`/application/${formState.applicationId}`),
          apiFetch(`/payment/${formState.applicationId}`),
        ]);
        if (appRes.ok) setApp(await appRes.json());
        if (payRes.ok) {
          const payments = await payRes.json();
          if (Array.isArray(payments) && payments.length > 0) {
            setPayment(payments[0]);
            if (payments[0].proof_of_payment) {
              setUploaded(true);
              setUploadedFilePath(payments[0].proof_of_payment);
            }
          } else if (!Array.isArray(payments) && payments) {
            setPayment(payments);
            if ((payments as any).proof_of_payment) {
              setUploaded(true);
              setUploadedFilePath((payments as any).proof_of_payment);
            }
          }
        }

        // Fetch Order of Payment receipt data
        try {
          const opRes = await apiFetch(`/payment/order-of-payment/${formState.applicationId}`);
          if (opRes.ok) {
            setOrderOfPayment(await opRes.json());
          }
        } catch (opErr) {
          console.error("Error fetching order-of-payment", opErr);
        }
      } catch (e) {
        console.error("Error fetching step4 data", e);
      } finally {
        setLoadingOP(false);
      }
    };
    fetchData();
  }, [formState.applicationId]);

  const handleUploadProof = async (file: File) => {
    const isValidType = file.type === "application/pdf" || file.type.startsWith("image/");
    if (!isValidType) {
      showToast("error", "Invalid File", "Please upload a PDF or image file.");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      if (payment?.id) {
        formData.append("payment_id", payment.id);
      }

      const res = await apiFetch(`/payment/proof/${formState.applicationId}`, {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.message || "Upload failed");
      }

      const uploadResult = await res.json();
      const serverPath = uploadResult.file_path || "";

      if (payment) {
        await apiFetch(`/payment/update/${payment.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "Paid" }),
        });
      } else {
        await apiFetch(`/payment/${formState.applicationId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            reference_no: app?.reference_no,
            amount: 700,
            status: "Paid",
            date_issued: new Date().toISOString(),
            valid_until: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          }),
        });
      }

      setUploaded(true);
      setUploadedFileName(file.name);
      setUploadedFilePath(serverPath);
      setShowSuccessModal(true);

      // Update application status to Ongoing Evaluation
      try {
        const statusRes = await apiFetch(`/application/${formState.applicationId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            application_type: app?.application_type,
            applicant_type: app?.applicant_type,
            company_name: app?.company_name,
            authorized_representative: app?.authorized_representative,
            contact_number: app?.contact_number,
            email_address: app?.email_address,
            project_name: app?.project_name,
            project_location: app?.project_location,
            region: app?.region,
            project_classification: app?.project_classification,
            name_of_owner: app?.name_of_owner,
            name_of_developer: app?.name_of_developer,
            principal_address: app?.principal_address,
            status: "Ongoing Evaluation",
            date_submitted: app?.date_submitted || new Date().toISOString(),
          }),
        });
        const responseText = await statusRes.text().catch(() => "");
        if (!statusRes.ok) {
          console.error("Status update HTTP error:", statusRes.status, responseText);
          showToast("warning", "Status Update", `Server returned ${statusRes.status}: ${responseText.slice(0, 100)}`);
        } else {
          console.log("Status update success:", statusRes.status, responseText);
          // Add timeline event for status change
          await apiFetch(`/timeline/${formState.applicationId}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              event_date: new Date().toISOString(),
              description: "Proof of Payment uploaded. Application is now under evaluation.",
              stage: "Evaluation",
            }),
          });
          
          // Add notification for status change
          await apiFetch(`/notification`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              application_id: formState.applicationId,
              title: "Application Update",
              message: "Your payment proof has been uploaded. Your application is now under Ongoing Evaluation.",
              type: "application_update",
            }),
          });
        }
      } catch (err) {
        console.error("Failed to update application status or timeline:", err);
        showToast("warning", "Status Update", "Could not update application status due to a network error.");
      }

      // Run OCR in background (non-blocking)
      setOcrStatus("processing");
      setOcrProgress(0);
      runOcr(file, (pct) => setOcrProgress(pct))
        .then(async (ocrResult) => {
          setOcrProgress(100);
          setOcrStatus("completed");

          const paymentId = payment?.id || uploadResult.payment_id || uploadResult.id;
          if (paymentId) {
            try {
              await apiFetch(`/payment/ocr/${paymentId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ extracted_text: ocrResult.text }),
              });
            } catch {
              // Best-effort
            }
          }
        })
        .catch(() => {
          setOcrStatus("failed");
        });
    } catch (err: any) {
      showToast("error", "Upload Failed", err.message);
    } finally {
      setUploading(false);
    }
  };

  const fmt = (d?: string) =>
    d ? new Date(d).toLocaleDateString("en-PH", { year: "numeric", month: "long", day: "numeric" }) : "—";

  return (
    <div className="px-4 lg:px-6 py-4 lg:py-6 w-full">
      {/* Stepper */}
      <div className="bg-white border border-gray-200 rounded-xl p-3 lg:p-4 xl:p-5 mb-4 lg:mb-5 xl:mb-6">
        <Stepper steps={STEPS} currentStep={4} />
      </div>

      {/* {!showSuccessModal && (
      <div className="bg-green-50 border border-green-200 rounded-xl px-5 py-4 mb-6 flex items-start gap-3">
        <CheckCircle className="w-6 h-6 text-green-600 flex-shrink-0 mt-0.5" />
        <div>
          <p className="font-bold text-green-800">Your application has been submitted successfully!</p>
          <p className="text-sm text-green-700 mt-1">
            Reference Number: <span className="font-semibold">{app?.reference_no || "—"}</span>
          </p>
          <p className="text-sm text-green-700">
            Date Submitted: <span className="font-semibold">{fmt(app?.date_submitted)}</span>
          </p>
        </div>
      </div>
      )} */}

      {/* Two-column: Order of Payment + Right side */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        {/* Order of Payment Receipt */}
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden flex flex-col">
          <div className="px-6 pt-6 pb-2">
            <h3 className="text-lg font-extrabold text-gray-900">Order of Payment</h3>
          </div>
          <div className="overflow-y-auto flex-1 max-h-[600px]">

          {loadingOP ? (
            <div className="px-6 py-8 space-y-3">
              {Array.from({ length: 7 }).map((_, i) => (
                <div key={i} className="h-5 bg-gray-100 rounded animate-pulse" style={{ width: `${70 + Math.random() * 30}%` }} />
              ))}
            </div>
          ) : orderOfPayment ? (
            <div className="px-6 py-5">
              <div className="space-y-3">
                {[
                  { label: "Date", value: fmt(orderOfPayment.date) },
                  { label: "Fund Cluster", value: orderOfPayment.fund_cluster || "—" },
                  { label: "Reference No.", value: orderOfPayment.reference_no || "—" },
                ].map(({ label, value }) => (
                  <div key={label} className="flex items-center justify-between border-b border-dashed border-gray-200 pb-2">
                    <span className="text-sm text-gray-500 font-medium">{label}</span>
                    <span className="text-sm font-semibold text-gray-800">{value}</span>
                  </div>
                ))}

                {/* Divider */}
                <div className="border-t border-gray-300 my-1" />

                {[
                  { label: "Name of Payor", value: orderOfPayment.name_of_payor || "—" },
                  { label: "Address", value: orderOfPayment.address || "—" },
                ].map(({ label, value }) => (
                  <div key={label} className="flex items-start justify-between border-b border-dashed border-gray-200 pb-2">
                    <span className="text-sm text-gray-500 font-medium flex-shrink-0">{label}</span>
                    <span className="text-sm font-semibold text-gray-800 text-right ml-4">{value}</span>
                  </div>
                ))}

                {/* Divider */}
                <div className="border-t border-gray-300 my-1" />

                {/* Amount in words */}
                <div className="bg-blue-50 border border-blue-100 rounded-lg px-4 py-3">
                  <p className="text-xs text-gray-500 font-medium mb-1">Amount in Words</p>
                  <p className="text-sm font-bold text-[#1A3A8F] leading-snug">
                    {amountToWords(orderOfPayment.amount_in_figures)}
                  </p>
                </div>

                {/* Amount in figures */}
                <div className="flex items-center justify-between border-b border-dashed border-gray-200 pb-2">
                  <span className="text-sm text-gray-500 font-medium">Amount</span>
                  <span className="text-base font-extrabold text-[#1A3A8F]">
                    {formatCurrency(orderOfPayment.amount_in_figures)}
                  </span>
                </div>

                {[
                  { label: "Purpose", value: orderOfPayment.purpose || "—" },
                  { label: "per Bill No.", value: orderOfPayment.per_bill_no || "—" },
                ].map(({ label, value }) => (
                  <div key={label} className="flex items-start justify-between border-b border-dashed border-gray-200 pb-2 last:border-0 last:pb-0">
                    <span className="text-sm text-gray-500 font-medium flex-shrink-0">{label}</span>
                    <span className="text-sm font-semibold text-gray-800 text-right ml-4">{value}</span>
                  </div>
                ))}

                <p className="text-xs text-gray-500 italic pt-1">Please deposit the collections under Bank Account/s:</p>

                {[
                  { label: "Account Name", value: "BTr-NGAs Fees and Charges" },
                  { label: "Name of Bank", value: "Landbank" },
                  { label: "Account Number", value: "3402-2870-11" },
                ].map(({ label, value }) => (
                  <div key={label} className="flex items-start justify-between border-b border-dashed border-gray-200 pb-2 last:border-0 last:pb-0">
                    <span className="text-sm text-gray-500 font-medium flex-shrink-0">{label}</span>
                    <span className="text-sm font-semibold text-gray-800 text-right ml-4">{value}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            /* Fallback: use payment data if order-of-payment endpoint returned nothing */
            <div className="px-6 py-5">
              <div className="space-y-3">
                {[
                  { label: "Reference No.", value: payment?.reference_no || app?.reference_no || "—" },
                  { label: "Amount Due", value: payment ? formatCurrency(payment.amount) : "₱700.00" },
                  { label: "Date Issued", value: fmt(payment?.date_issued || new Date().toISOString()) },
                  { label: "Valid Until", value: fmt(payment?.valid_until || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()) },
                  { label: "Account Name", value: "BTr-NGAs Fees and Charges" },
                  { label: "Account Number", value: "3402-2870-11" },
                ].map(({ label, value }) => (
                  <div key={label} className="flex items-center justify-between border-b border-dashed border-gray-200 pb-2 last:border-0 last:pb-0">
                    <span className="text-sm text-gray-500 font-medium">{label}</span>
                    <span className="text-sm font-semibold text-gray-800">{value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          </div>
        </div>

        {/* Right column: QR + Upload */}
        <div className="flex flex-col gap-4">
          {/* Scan to Pay via LinkBiz */}
          <div className="bg-white border border-gray-200 rounded-xl px-5 pb-5 pt-5 flex flex-col items-center gap-1 flex-1">
            <div className="flex-1 flex flex-col items-center justify-center w-full h-full">
              <p className="text-sm font-semibold text-gray-700 mb-2">Scan to Pay</p>
              <div className="w-80 h-80 relative">
                <Image
                  src="/linkbizportal.png"
                  alt="LinkBiz Portal Logo"
                  fill
                  className="object-contain"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = "none";
                  }}
                />
                <a href="https://www.lbp-eservices.com/egps/portal/Merchants.jsp" target="_blank" rel="noopener noreferrer" className="w-full h-full bg-gray-100 rounded-lg flex items-center justify-center border-2 border-dashed border-gray-300 hover:border-[#1A3A8F] transition-colors">
                  <span className="text-xs text-gray-400 text-center px-2">LinkBiz Portal</span>
                </a>
              </div>
            </div>

            {/* <a href="https://www.lbp-eservices.com/egps/portal/Merchants.jsp" target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-[#1A3A8F] hover:underline">
              Go to LinkBiz Portal
            </a> */}

            {/* Pay Now button */}
            <button
              onClick={() => window.open("https://www.lbp-eservices.com/egps/portal/Merchants.jsp", "_blank")}
              className="w-full py-3 font-bold text-[#1A3A8F] rounded-xl hover:opacity-80 transition-opacity"
              style={{ backgroundColor: "#bcd6e8" }}
            >
              Pay Now
            </button>

            <input
              type="file"
              accept=".pdf,image/*"
              ref={fileInputRef}
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleUploadProof(file);
              }}
            />

            {/*Upload Proof of Payment */}
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading || showSuccessModal}
              className="w-full py-3 font-bold text-white bg-[#1A3A8F] rounded-xl hover:bg-[#0F2461] transition-colors disabled:opacity-60"
            >
              {uploading ? "Uploading..." : "Upload Proof of Payment"}
            </button>

            {ocrStatus && (
              <div className="flex flex-col gap-1.5 w-full">
                <div
                  className={`flex items-center gap-1.5 text-xs font-semibold ${
                    ocrStatus === "completed"
                      ? "text-green-600"
                      : ocrStatus === "processing"
                      ? "text-blue-600"
                      : ocrStatus === "failed"
                      ? "text-red-600"
                      : "text-gray-400"
                  }`}
                >
                  {ocrStatus === "pending" && <Clock className="w-3.5 h-3.5" />}
                  {ocrStatus === "processing" && (
                    <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                  )}
                  {ocrStatus === "completed" && <CheckCircle className="w-3.5 h-3.5" />}
                  {ocrStatus === "failed" && <AlertTriangle className="w-3.5 h-3.5" />}
                  <span>
                    {ocrStatus === "pending"
                      ? "Pending"
                      : ocrStatus === "processing"
                      ? "Extracting text from document..."
                      : ocrStatus === "completed"
                      ? "Text extracted successfully"
                      : "Text extraction failed"}
                  </span>
                </div>

                {/* Progress bar */}
                {ocrStatus === "processing" && (
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-500 rounded-full transition-all duration-300"
                        style={{ width: `${ocrProgress}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-gray-400 font-medium">{ocrProgress}%</span>
                  </div>
                )}
              </div>
            )}
          </div>
          <div className="bg-blue-50 border border-blue-200 rounded-xl px-5 py-4 flex items-start gap-3">
            <Info className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-blue-700">
              Upload your proof of payment (PDF or image). Text from your document will be automatically extracted for verification.
            </p>
          </div>
        </div>
      </div>

      {/* Back button */}
      <div className="flex items-center mb-6">
        <button
          onClick={() => router.push(`/new-application/${type}/step3`)}
          className="px-8 py-3 font-bold text-gray-700 border-2 border-gray-300 rounded-xl hover:bg-gray-50 transition-colors"
        >
          Back
        </button>
      </div>

      {/* Success Modal */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="relative px-8 py-8 flex flex-col items-center text-center">
              <button
                onClick={goToDashboard}
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-5">
                <CheckCircle className="w-8 h-8 text-green-600" />
              </div>

              <h3 className="text-xl font-extrabold text-gray-900 mb-3">
                Your application has been submitted successfully!
              </h3>

              <div className="w-full bg-gray-50 rounded-xl px-5 py-4 space-y-2 text-left mb-5">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500">Reference Number</span>
                  <span className="text-sm font-extrabold text-gray-900">{app?.reference_no || "—"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500">Date Submitted</span>
                  <span className="text-sm font-semibold text-gray-900">{fmt(new Date().toISOString())}</span>
                </div>
              </div>

              <button
                onClick={goToDashboard}
                className="w-full py-3 font-bold text-white bg-[#1A3A8F] rounded-xl hover:bg-[#0F2461] transition-colors"
              >
                Go to Dashboard
              </button>

              <p className="text-xs text-gray-400 mt-3">
                Automatically redirecting in {countdown} seconds...
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
