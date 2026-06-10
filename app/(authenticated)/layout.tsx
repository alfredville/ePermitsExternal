"use client";

export const dynamic = 'force-dynamic';

import { useEffect, useState } from "react";
import { PageTitleProvider, useCurrentTitle } from "@/context/PageTitleContext";
import { NotificationProvider, useNotificationContext } from "@/context/NotificationContext";
import { Sidebar } from "@/components/layout/Sidebar";
import { useAuth } from "@/hooks/useAuth";
import Image from "next/image";
import Link from "next/link";
import { Bell, ChevronDown, User } from "lucide-react";

import { useRouter } from "next/navigation";

// Inner layout reads title from context
function LayoutInner({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push("/home");
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F7FA]">
        <div className="w-10 h-10 border-4 border-[#1A3A8F] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) return null;

  return (
    <NotificationProvider userId={user?.id}>
      <NotificationAware>
        {children}
      </NotificationAware>
    </NotificationProvider>
  );
}

function NotificationAware({ children }: { children: React.ReactNode }) {
  const { unreadCount } = useNotificationContext();
  const title = useCurrentTitle();
  const { profile } = useAuth();

  return (
    <div className="min-h-screen bg-[#F5F7FA]">
      {/* ── Sidebar ── */}
      <Sidebar unreadCount={unreadCount} />

      {/* ── TopNav ── */}
      <header className="fixed top-0 left-0 lg:left-[300px] right-0 h-14 lg:h-16 xl:h-[90px] z-30 bg-white border-b border-gray-200 flex items-center px-4 lg:px-6 xl:px-10 gap-2 lg:gap-3 xl:gap-4">
        {/* Mobile spacer */}
        <div className="lg:hidden w-12" />

        {/* Left: ePermits brand */}
        <div className="flex items-center gap-2 lg:gap-3 xl:gap-4 flex-1">
          {/* Logo visible on mobile */}
          <div className="lg:hidden flex items-center gap-2">
            <div className="w-8 h-8 lg:w-10 lg:h-10 relative">
              <Image src="/dhsud-logo.png" alt="DHSUD" fill className="object-contain" />
            </div>
          </div>
          <span className="text-2xl lg:text-3xl xl:text-4xl font-bold text-[#2563EB]">ePermits</span>
        </div>

        {/* Right: Bell + divider + user */}
        <div className="flex items-center gap-3 lg:gap-4 xl:gap-5">
          <Link href="/notifications" className="relative p-2 lg:p-2.5 xl:p-3 text-gray-500 hover:text-[#1A3A8F] transition-colors">
            <Bell className="w-6 h-6 lg:w-7 lg:h-7 xl:w-8 xl:h-8" />
            {unreadCount > 0 && (
              <span className="absolute top-0.5 right-0.5 w-2.5 h-2.5 lg:w-3 lg:h-3 xl:w-3.5 xl:h-3.5 bg-red-500 rounded-full border-2 border-white" />
            )}
          </Link>

          <div className="w-px h-8 lg:h-10 xl:h-12 bg-gray-200" />

          <Link href="/account" className="flex items-center gap-2 lg:gap-2.5 xl:gap-3 group">
            <div className="w-10 h-10 lg:w-12 lg:h-12 xl:w-14 xl:h-14 bg-[#EFF6FF] rounded-full flex items-center justify-center border border-[#DBEAFE]">
              <User className="w-5 h-5 lg:w-6 lg:h-6 xl:w-7 xl:h-7 text-[#1A3A8F]" />
            </div>
            <div className="hidden sm:block">
              <p className="text-sm lg:text-base xl:text-lg font-semibold text-gray-900 leading-tight">
                {profile?.full_name || "User"}
              </p>
              <p className="text-xs lg:text-sm xl:text-base text-gray-400 capitalize">{profile?.role || "Applicant"}</p>
            </div>
            <ChevronDown className="w-5 h-5 lg:w-5 lg:h-5 xl:w-6 xl:h-6 text-gray-400 hidden sm:block" />
          </Link>
        </div>
      </header>

      {/* ── Main content ── */}
      <main className="lg:pl-[300px] pt-14 lg:pt-16 xl:pt-[90px] min-h-screen">
        <div className="mx-auto max-w-[1600px]">
          {children}
        </div>
      </main>
    </div>
  );
}

import { SessionTimeout } from "@/components/ui/SessionTimeout";

export default function AuthenticatedLayout({ children }: { children: React.ReactNode }) {
  return (
    <PageTitleProvider>
      <SessionTimeout />
      <LayoutInner>{children}</LayoutInner>
    </PageTitleProvider>
  );
}
