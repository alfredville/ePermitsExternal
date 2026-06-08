"use client";

import { apiFetch } from "@/lib/apiClient";
import React, { createContext, useContext, useState, useCallback } from "react";
import type { ApplicationFormState } from "@/lib/types";

interface ApplicationFormContextType {
  formState: ApplicationFormState;
  updateForm: (updates: Partial<ApplicationFormState>) => void;
  resetForm: () => void;
  loadApplication: (appId: string) => Promise<void>;
}

const defaultState: ApplicationFormState = {
  applicantType: "",
  companyName: "",
  authorizedRepresentative: "",
  contactNumber: "",
  emailAddress: "",
  projectName: "",
  projectLocation: "",
  region: "",
  projectClassification: "",
  nameOfOwner: "",
  nameOfDeveloper: "",
  principalAddress: "",
  withOias: false,
  applicationId: undefined,
  referenceNo: undefined,
};

const ApplicationFormContext = createContext<ApplicationFormContextType>({
  formState: defaultState,
  updateForm: () => {},
  resetForm: () => {},
  loadApplication: async () => {},
});

export function ApplicationFormProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [formState, setFormState] = useState<ApplicationFormState>(defaultState);

  const updateForm = useCallback((updates: Partial<ApplicationFormState>) => {
    setFormState((prev) => ({ ...prev, ...updates }));
  }, []);

  const resetForm = useCallback(() => {
    setFormState(defaultState);
  }, []);

  const loadApplication = useCallback(async (appId: string) => {
    try {
      const res = await apiFetch(`/application/${appId}`);
      if (res.ok) {
        const data = await res.json();
        setFormState({
          applicantType: data.applicant_type || "",
          companyName: data.company_name || "",
          authorizedRepresentative: data.authorized_representative || "",
          contactNumber: data.contact_number || "",
          emailAddress: data.email_address || "",
          projectName: data.project_name || "",
          projectLocation: data.project_location || "",
          region: data.region || "",
          projectClassification: data.project_classification || "",
          nameOfOwner: data.name_of_owner || "",
          nameOfDeveloper: data.name_of_developer || "",
          principalAddress: data.principal_address || "",
          withOias: !!data.with_oias,
          applicationId: data.id,
          referenceNo: data.reference_no,
        });
      }
    } catch (e) {
      console.error("Failed to load application", e);
    }
  }, []);

  return (
    <ApplicationFormContext.Provider value={{ formState, updateForm, resetForm, loadApplication }}>
      {children}
    </ApplicationFormContext.Provider>
  );
}

export function useApplicationForm() {
  return useContext(ApplicationFormContext);
}
