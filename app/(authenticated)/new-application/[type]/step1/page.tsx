"use client";

export const dynamic = 'force-dynamic';

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useApplicationForm } from "@/context/ApplicationFormContext";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/components/ui/ToastProvider";
import { Stepper } from "@/components/ui/Stepper";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { usePageTitle } from "@/context/PageTitleContext";
import { SLUG_TO_APPLICATION_TYPE, APPLICANT_TYPES, REGIONS, PROJECT_CLASSIFICATIONS, CLASSIFICATION_MAP } from "@/lib/constants";
import { apiFetch } from "@/lib/apiClient";
import { AlertTriangle } from "lucide-react";

const STEPS = [
  { step: 1, label: "Application Form" },
  { step: 2, label: "Requirements" },
  { step: 3, label: "Review & Submit" },
  { step: 4, label: "Payment" },
];

export default function Step1Page() {
  usePageTitle("APPLICATION FORM");
  const { type } = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const { formState, updateForm } = useApplicationForm();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const applicationType = SLUG_TO_APPLICATION_TYPE[type as string];
  const classificationOptions = CLASSIFICATION_MAP[applicationType] ?? PROJECT_CLASSIFICATIONS;

  const validate = () => {
    const e: Record<string, string> = {};
    if (!formState.region) e.region = "Region is required";
    if (!formState.projectName.trim()) e.projectName = "Project name is required";
    if (!formState.projectLocation.trim()) e.projectLocation = "Project location is required";
    if (!formState.projectClassification.trim()) e.projectClassification = "Project classification is required";
    if (!formState.nameOfOwner.trim()) e.nameOfOwner = "Name of owner is required";
    if (!formState.nameOfDeveloper.trim()) e.nameOfDeveloper = "Name of developer is required";
    if (!formState.principalAddress.trim()) e.principalAddress = "Principal address is required";
    if (!formState.emailAddress.trim()) e.emailAddress = "Email address is required";
    if (!formState.contactNumber.trim()) e.contactNumber = "Contact number is required";
    return e;
  };

  const handleSaveAndContinue = async () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setErrors({});
    setLoading(true);

    try {
      if (!user) throw new Error("User not authenticated");

      const payload: Record<string, any> = {
        application_type: applicationType,
        authorized_representative: formState.authorizedRepresentative,
        contact_number: formState.contactNumber,
        email_address: formState.emailAddress,
        project_name: formState.projectName,
        project_location: formState.projectLocation,
        region: formState.region,
        with_oias: formState.withOias,
        status: "Draft",
        project_classification: formState.projectClassification,
        name_of_owner: formState.nameOfOwner,
        name_of_developer: formState.nameOfDeveloper,
        principal_address: formState.principalAddress,
      };

      let data;

      const handleErr = async (res: Response, label: string) => {
        let msg = `Failed to ${label} application`;
        try { const body = await res.text(); msg += ` (${res.status}: ${body})`; } catch {}
        throw new Error(msg);
      };

      if (formState.applicationId) {
        const res = await apiFetch(`/application/${formState.applicationId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        if (!res.ok) await handleErr(res, "update");
        data = await res.json();
      } else {
        const res = await apiFetch(`/application`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        if (!res.ok) await handleErr(res, "create");
        data = await res.json();
      }

      updateForm({ applicationId: data.id, referenceNo: data.reference_no });
      showToast("success", "Saved!", "Application info saved.");
      router.push(`/new-application/${type}/step2`);
    } catch (err: any) {
      console.error("Error saving application:", err);
      showToast("error", "Save Failed", err.message || "An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4 lg:py-6 w-full">
      {/* Stepper */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 mb-6">
        <Stepper steps={STEPS} currentStep={1} />
      </div>

      {/* Form */}
      <div className="bg-white border border-gray-200 rounded-xl p-6 space-y-6">
          <div>
            <h2 className="text-xl font-extrabold text-gray-900 mb-1">
              Application for {applicationType}
            </h2>
          </div>

              {/* Section A - Project Information (PDF header) */}
              <div>
                <h3 className="text-base font-bold text-gray-800 mb-4 pb-2 border-b border-gray-100">
                  A. Project Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Select
                    label="Region"
                    required
                    options={REGIONS.map((r) => ({ value: r, label: r }))}
                    value={formState.region}
                    onChange={(e) => updateForm({ region: e.target.value })}
                    error={errors.region}
                    placeholder="Select region"
                    id="region"
                  />
                  <Input
                    label="Name of Project"
                    placeholder="Enter project name"
                    required
                    value={formState.projectName}
                    onChange={(e) => updateForm({ projectName: e.target.value })}
                    error={errors.projectName}
                    id="project-name"
                  />
                  <Input
                    label="Location"
                    placeholder="Enter project location"
                    required
                    value={formState.projectLocation}
                    onChange={(e) => updateForm({ projectLocation: e.target.value })}
                    error={errors.projectLocation}
                    id="project-location"
                  />
                  <Select
                    label="Project Classification"
                    required
                    options={classificationOptions.map((t) => ({ value: t, label: t }))}
                    value={formState.projectClassification}
                    onChange={(e) => updateForm({ projectClassification: e.target.value })}
                    error={errors.projectClassification}
                    placeholder="Select classification"
                    id="project-classification"
                  />
                </div>
              </div>

              {/* Section B - Ownership Information (PDF header) */}
              <div>
                <h3 className="text-base font-bold text-gray-800 mb-4 pb-2 border-b border-gray-100">
                  B. Ownership Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Input
                    label="Name of Owner"
                    placeholder="Enter owner name"
                    required
                    value={formState.nameOfOwner}
                    onChange={(e) => updateForm({ nameOfOwner: e.target.value })}
                    error={errors.nameOfOwner}
                    id="name-of-owner"
                  />
                  <Input
                    label="Name of Developer"
                    placeholder="Enter developer name"
                    required
                    value={formState.nameOfDeveloper}
                    onChange={(e) => updateForm({ nameOfDeveloper: e.target.value })}
                    error={errors.nameOfDeveloper}
                    id="name-of-developer"
                  />
                  <Input
                    label="Principal Address"
                    placeholder="Enter principal address"
                    required
                    value={formState.principalAddress}
                    onChange={(e) => updateForm({ principalAddress: e.target.value })}
                    error={errors.principalAddress}
                    id="principal-address"
                  />
                </div>
              </div>

              {/* Section C - Contact Information (PDF signature area) */}
              <div>
                <h3 className="text-base font-bold text-gray-800 mb-4 pb-2 border-b border-gray-100">
                  C. Contact Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Input
                    label="Authorized Representative"
                    placeholder="Enter name"
                    value={formState.authorizedRepresentative}
                    onChange={(e) => updateForm({ authorizedRepresentative: e.target.value })}
                    id="auth-representative"
                  />
                  <Input
                    label="Email Address"
                    type="email"
                    placeholder="juan.delacruz@email.com"
                    required
                    value={formState.emailAddress}
                    onChange={(e) => updateForm({ emailAddress: e.target.value })}
                    error={errors.emailAddress}
                    id="email-address"
                  />
                  <Input
                    label="Cellphone Number/s"
                    placeholder="09XXXXXXXXX"
                    required
                    value={formState.contactNumber}
                    onChange={(e) => updateForm({ contactNumber: e.target.value })}
                    error={errors.contactNumber}
                    id="contact-number"
                  />
                </div>
              </div>

          {/* Draft warning */}
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-4 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-800">This application is saved as a draft.</p>
              <p className="text-sm text-amber-700 mt-1">
                It will be automatically deleted after 24 hours if no action is taken, including all uploaded documents.
              </p>
            </div>
          </div>

          {/* Footer */}
        <div className="flex justify-end pt-2">
          <Button size="lg" onClick={handleSaveAndContinue} loading={loading} id="save-continue-step1">
            Save and Continue
          </Button>
        </div>
      </div>
    </div>
  );
}
