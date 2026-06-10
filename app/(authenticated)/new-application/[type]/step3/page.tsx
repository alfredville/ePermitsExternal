"use client";

export const dynamic = 'force-dynamic';

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { AlertTriangle, Folder } from "lucide-react";
import { useApplicationForm } from "@/context/ApplicationFormContext";
import { Stepper } from "@/components/ui/Stepper";
import { usePageTitle } from "@/context/PageTitleContext";
import { SLUG_TO_APPLICATION_TYPE } from "@/lib/constants";
import { apiFetch } from "@/lib/apiClient";
import { useAuth } from "@/hooks/useAuth";

const STEPS = [
  { step: 1, label: "Application Form" },
  { step: 2, label: "Requirements" },
  { step: 3, label: "Review & Submit" },
  { step: 4, label: "Payment" },
];

export default function Step3Page() {
  usePageTitle("REVIEW AND SUBMIT");
  const router = useRouter();
  const { type } = useParams<{ type: string }>();
  const { formState } = useApplicationForm();
  const { user, profile } = useAuth();
  const [certified, setCertified] = useState(false);
  const [loading, setLoading] = useState(false);

  const applicationType = SLUG_TO_APPLICATION_TYPE[type as string];

  const handleSubmit = async () => {
    if (!certified) return;
    setLoading(true);

    try {
      const payload: Record<string, any> = {
        application_type: applicationType,
        applicant_type: formState.applicantType,
        company_name: formState.companyName,
        authorized_representative: formState.authorizedRepresentative,
        contact_number: formState.contactNumber,
        email_address: formState.emailAddress,
        project_name: formState.projectName,
        project_location: formState.projectLocation,
        region: formState.region,
        status: "For Payment",
        date_submitted: new Date().toISOString(),
        project_classification: formState.projectClassification,
        name_of_owner: formState.nameOfOwner,
        name_of_developer: formState.nameOfDeveloper,
        principal_address: formState.principalAddress,
      };

      // Update application status to "For Payment" with all form fields
      const updateRes = await apiFetch(`/application/${formState.applicationId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!updateRes.ok) { setLoading(false); return; }
      const app = await updateRes.json();

      // Add timeline event
      await apiFetch(`/timeline/${app.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event_date: new Date().toISOString(),
          description: "Application submitted successfully.",
          stage: "Received",
        }),
      });

      // Add notification
      await apiFetch(`/notification`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          application_id: app.id,
          title: "Application Update",
          message: "Your application has been received and is pending payment.",
          type: "application_update",
        }),
      });

      // Create payment record
      await apiFetch(`/payment/${app.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reference_no: app.reference_no,
          amount: 700,
          status: "Pending",
          date_issued: new Date().toISOString(),
          valid_until: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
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
            referenceNo: app.reference_no,
            applicationType: applicationType,
            status: "For Payment",
            message: "Your application has been received and is now pending payment. Please complete the payment to proceed with the evaluation.",
          }),
        }).catch((e) => console.error("Email send failed:", e));
      }

      router.push(`/new-application/${type}/step4`);
    } catch (err) {
      console.error("Submit error:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4 lg:py-6 w-full">
      {/* Stepper */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 mb-6">
        <Stepper steps={STEPS} currentStep={3} />
      </div>

      {/* Draft warning */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-4 mb-6 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold text-amber-800">This application is saved as a draft.</p>
          <p className="text-sm text-amber-700 mt-1">
            It will be automatically deleted after 24 hours if no action is taken, including all uploaded documents.
          </p>
        </div>
      </div>

      {/* Title */}
      <div className="mb-5">
        <h2 className="text-xl font-extrabold text-gray-900">Review Your Application</h2>
        <p className="text-sm text-gray-500 mt-1">
          Please review your information and uploaded documents before submission.
        </p>
      </div>

      {/* Application Information Card */}
      <div className="bg-white border border-gray-200 rounded-xl mb-4 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h3 className="font-bold text-gray-900">Application Information</h3>
          <button
            onClick={() => router.push(`/new-application/${type}/step1`)}
            className="px-4 py-1.5 text-sm font-semibold text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Edit
          </button>
        </div>
        <div className="px-6 py-4 space-y-3">
          {[
            { label: "Application Type", value: applicationType || "—" },
            { label: "Project Name", value: formState.projectName || "—" },
            { label: "Project Location", value: formState.projectLocation || "—" },
            { label: "Project Classification", value: formState.projectClassification || "—" },
            { label: "Name of Owner", value: formState.nameOfOwner || "—" },
            { label: "Name of Developer", value: formState.nameOfDeveloper || "—" },
            { label: "Principal Address", value: formState.principalAddress || "—" },
            { label: "Date of Application", value: new Date().toLocaleDateString("en-PH", { year: "numeric", month: "long", day: "numeric" }) },
          ].map(({ label, value }) => (
            <div key={label} className="flex flex-col sm:flex-row gap-1 sm:gap-8">
              <span className="text-xs sm:text-sm text-gray-500 sm:w-44 flex-shrink-0">{label}</span>
              <span className="text-xs sm:text-sm font-medium text-gray-800">{value}</span>
            </div>
          ))}
        </div>

        {/* Requirements row */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 bg-gray-50">
          <div className="flex items-center gap-2.5">
            <Folder className="w-5 h-5 text-[#1A3A8F]" strokeWidth={1.8} />
            <span className="font-semibold text-gray-800 text-sm">Requirements uploaded</span>
            {/* <span className="text-sm text-gray-500 ml-1">Documents uploaded</span> */}
          </div>
          <button
            onClick={() => router.push(`/new-application/${type}/step2`)}
            className="px-4 py-1.5 text-sm font-semibold text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            View All
          </button>
        </div>
      </div>

      {/* Certification Checkbox */}
      <label className="flex items-start gap-3 mb-6 cursor-pointer">
        <div className="relative mt-0.5 flex-shrink-0">
          <input
            type="checkbox"
            checked={certified}
            onChange={(e) => setCertified(e.target.checked)}
            className="sr-only"
            id="certify-checkbox"
          />
          <div
            className={`w-5 h-5 rounded flex items-center justify-center border-2 transition-colors ${
              certified ? "bg-[#1A3A8F] border-[#1A3A8F]" : "bg-white border-gray-300"
            }`}
          >
            {certified && (
              <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            )}
          </div>
        </div>
        <span className="text-sm text-gray-700 leading-relaxed">
          I hereby certify that all information provided is true and correct to the best of my knowledge.
          I understand that any false information may be ground for disapproval of my application.
        </span>
      </label>

      {/* Action Buttons */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => router.push(`/new-application/${type}/step2`)}
          className="px-8 py-3 font-bold text-gray-700 border-2 border-gray-300 rounded-xl hover:bg-gray-50 transition-colors"
        >
          Back
        </button>
        <button
          onClick={handleSubmit}
          disabled={!certified || loading}
          className="flex-1 py-3 font-bold text-white bg-[#1A3A8F] rounded-xl hover:bg-[#0F2461] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {loading ? "Submitting..." : "Submit Application"}
        </button>
      </div>
    </div>
  );
}
