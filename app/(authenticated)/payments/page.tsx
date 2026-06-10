"use client";

export const dynamic = 'force-dynamic';

import { usePageTitle } from "@/context/PageTitleContext";

export default function PaymentsPage() {
  usePageTitle("PAYMENTS");

  return (
    <div className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4 lg:py-6">
      <h2 className="text-lg sm:text-xl lg:text-2xl font-extrabold text-gray-900">Payments</h2>
    </div>
  );
}
