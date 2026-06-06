"use client";

export const dynamic = 'force-dynamic';

import { usePageTitle } from "@/context/PageTitleContext";

export default function PaymentsPage() {
  usePageTitle("PAYMENTS");

  return (
    <div className="px-6 py-6">
      <h2 className="text-2xl font-extrabold text-gray-900">Payments</h2>
    </div>
  );
}
