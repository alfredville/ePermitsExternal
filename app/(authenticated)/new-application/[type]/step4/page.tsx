"use client";

export const dynamic = 'force-dynamic';

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import { CheckCircle, Info } from "lucide-react";
import { useApplicationForm } from "@/context/ApplicationFormContext";
import { Stepper } from "@/components/ui/Stepper";
import { usePageTitle } from "@/context/PageTitleContext";
import { formatCurrency } from "@/lib/utils";
import type { Application, Payment } from "@/lib/types";
import { apiFetch } from "@/lib/apiClient";
import { useAuth } from "@/hooks/useAuth";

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
  const { user, profile } = useAuth();
  const { formState } = useApplicationForm();

  const [app, setApp] = useState<Application | null>(null);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [paying, setPaying] = useState(false);
  const [paid, setPaid] = useState(false);

  useEffect(() => {
    if (!formState.applicationId) return;
    const fetchData = async () => {
      try {
        const [appRes, payRes] = await Promise.all([
          apiFetch(`/application/${formState.applicationId}`),
          apiFetch(`/payment/${formState.applicationId}`),
        ]);
        if (appRes.ok) setApp(await appRes.json());
        if (payRes.ok) {
          const payments = await payRes.json();
          // Get the most recent payment
          if (Array.isArray(payments) && payments.length > 0) {
            setPayment(payments[0]);
          } else if (!Array.isArray(payments) && payments) {
            setPayment(payments);
          }
        }
      } catch (e) {
        console.error("Error fetching step4 data", e);
      }
    };
    fetchData();
  }, [formState.applicationId]);

  const handlePayNow = async () => {
    setPaying(true);
    await new Promise((r) => setTimeout(r, 1500));

    try {
      if (payment) {
        await apiFetch(`/payment/update/${payment.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "Paid" }),
        });
      } else {
        // Create it if it was missing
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

      // Update application status
      await apiFetch(`/application/${formState.applicationId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "Ongoing Evaluation" }),
      });

      // Insert timeline updates
      await apiFetch(`/timeline/${formState.applicationId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event_date: new Date().toISOString(),
          description: "Payment confirmed. Evaluation is in progress.",
          stage: "Evaluation",
        }),
      });

      await apiFetch(`/timeline/${formState.applicationId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event_date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
          description: "For inspection (schedule to be advised).",
          stage: "Inspection",
        }),
      });

      // Add notification
      await apiFetch(`/notification`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          application_id: formState.applicationId,
          title: "Application Update",
          message: "Payment confirmed. Your application is now under Ongoing Evaluation.",
          type: "application_update",
        }),
      });

      // Send email notification
      const recipients = [user?.email, formState.emailAddress].filter(Boolean) as string[];
      if (recipients.length > 0) {
        fetch("/api/email/status-update", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            to: recipients,
            fullName: profile?.full_name || formState.projectName || user?.email || "Applicant",
            referenceNo: app?.reference_no,
            applicationType: app?.application_type,
            status: "Ongoing Evaluation",
            message: "Payment confirmed. Your application is now under Ongoing Evaluation.",
          }),
        }).catch((e) => console.error("Email send failed:", e));
      }

      setPaid(true);
      setPaying(false);
      window.location.href = "https://www.lbp-eservices.com/egps/portal/Transactions.jsp";
    } catch (err) {
      console.error("Payment error:", err);
      setPaying(false);
    }
  };

  const fmt = (d?: string) =>
    d ? new Date(d).toLocaleDateString("en-PH", { year: "numeric", month: "long", day: "numeric" }) : "—";

  return (
    <div className="px-6 py-6 w-full">
      {/* Stepper */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 mb-6">
        <Stepper steps={STEPS} currentStep={4} />
      </div>

      {/* Success banner */}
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

      {/* Two-column: Order of Payment + QR */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        {/* Order of Payment */}
        <div className="bg-white border border-gray-200 rounded-xl p-6">
          <h3 className="text-lg font-extrabold text-gray-900 mb-5">Order of Payment</h3>
          <div className="space-y-4">
            {[
              { label: "Reference No.", value: payment?.reference_no || app?.reference_no || "—" },
              { label: "Amount Due", value: payment ? formatCurrency(payment.amount) : "₱700.00" },
              { label: "Date Issued", value: fmt(payment?.date_issued || new Date().toISOString()) },
              { label: "Valid Until", value: fmt(payment?.valid_until || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()) },
            ].map(({ label, value }) => (
              <div key={label} className="flex items-center justify-between">
                <span className="text-sm text-gray-500">{label}</span>
                <span className="text-sm font-semibold text-gray-800">{value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* QR Code / Pay Now */}
        <div className="bg-white border border-gray-200 rounded-xl p-6 flex flex-col items-center justify-center gap-3">
          <p className="text-sm font-semibold text-gray-700">Scan to Pay via LinkBiz</p>
          <div className="w-36 h-36 relative">
            <Image
              src="/linkbizportal.png"
              alt="LinkBiz Portal Logo"
              fill
              className="object-contain"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
            {/* Fallback QR pattern */}
            <div className="w-36 h-36 bg-gray-100 rounded-lg flex items-center justify-center border-2 border-dashed border-gray-300">
              <span className="text-xs text-gray-400 text-center px-2">LinkBiz Portal</span>
            </div>
          </div>
          <p className="text-xs text-gray-400 font-medium">OR</p>
          {paid ? (
            <div className="w-full py-3 text-center font-bold text-white bg-green-500 rounded-xl">
              Payment Confirmed ✓
            </div>
          ) : (
            <button
              onClick={handlePayNow}
              disabled={paying}
              className="w-full py-3 font-bold text-white bg-[#1A3A8F] rounded-xl hover:bg-[#0F2461] transition-colors disabled:opacity-60"
            >
              {paying ? "Processing..." : "Pay Now"}
            </button>
          )}
        </div>
      </div>

      {/* Info banner */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl px-5 py-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
        <p className="text-sm text-blue-700">
          After payment, please wait for confirmation. You will receive a notification once your payment is verified.
        </p>
      </div>
    </div>
  );
}
