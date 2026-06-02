"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { ApplicationFormProvider, useApplicationForm } from "@/context/ApplicationFormContext";

function LoadExistingApplication({ children }: { children: React.ReactNode }) {
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");
  const { loadApplication } = useApplicationForm();

  useEffect(() => {
    if (editId) {
      loadApplication(editId);
    }
  }, [editId, loadApplication]);

  return <>{children}</>;
}

export default function NewApplicationTypeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ApplicationFormProvider>
      <LoadExistingApplication>{children}</LoadExistingApplication>
    </ApplicationFormProvider>
  );
}
