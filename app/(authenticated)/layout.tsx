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

import { usePathname, useRouter } from "next/navigation";

// Inner layout reads title from context
function LayoutInner({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const isPublicPage = pathname === "/help";

  useEffect(() => {
    if (!loading && !user && !isPublicPage) {
      router.push("/home");
    }
  }, [user, loading, router, isPublicPage]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F7FA]">
        <div className="w-10 h-10 border-4 border-[#1A3A8F] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user && !isPublicPage) return null;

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
      <header className="fixed top-0 left-0 lg:left-[15vw] right-0 h-14 sm:h-16 lg:h-[72px] z-30 bg-white border-b border-gray-200 flex items-center px-4 sm:px-6 lg:px-8 gap-3 sm:gap-4 lg:gap-6">
        {/* Mobile spacer */}
        <div className="lg:hidden w-10 sm:w-12" />

        {/* Left: ePermits brand */}
        <div className="flex items-center gap-2 sm:gap-3 flex-1">
          {/* Logo visible on mobile */}
          <div className="lg:hidden flex items-center">
            <div className="w-6 h-6 sm:w-7 sm:h-7 relative">
              <Image src="/dhsud-logo.png" alt="DHSUD" fill className="object-contain" />
            </div>
          </div>
          <span className="text-lg sm:text-xl lg:text-2xl font-bold text-[#2563EB]">ePermits</span>
        </div>

        {/* Right: Bell + divider + user */}
        <div className="flex items-center gap-2 sm:gap-3 lg:gap-4">
          <Link href="/notifications" className="relative p-1.5 sm:p-2 lg:p-2.5 text-gray-500 hover:text-[#1A3A8F] transition-colors">
            <Bell className="w-4 h-4 sm:w-5 sm:h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 sm:w-2.5 sm:h-2.5 bg-red-500 rounded-full border-2 border-white" />
            )}
          </Link>

          <div className="w-px h-6 sm:h-8 lg:h-10 bg-gray-200" />

          <Link href="/account" className="flex items-center gap-2 sm:gap-2.5 group">
            <div className="w-7 h-7 sm:w-8 sm:h-8 lg:w-9 lg:h-9 bg-[#EFF6FF] rounded-full flex items-center justify-center border border-[#DBEAFE] overflow-hidden">
              <User className="w-4 h-4 sm:w-4 sm:h-4 lg:w-5 lg:h-5 text-[#1A3A8F]" />
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs lg:text-sm font-semibold text-gray-900 leading-tight">
                {profile?.full_name || "User"}
              </p>
              <p className="text-[9px] sm:text-[10px] lg:text-xs text-gray-400 capitalize">{profile?.role || "Applicant"}</p>
            </div>
            <ChevronDown className="w-3 h-3 sm:w-4 sm:h-4 text-gray-400 hidden sm:block" />
          </Link>
        </div>
      </header>

      {/* ── Main content ── */}
      <main className="lg:pl-[15vw] pt-14 sm:pt-16 lg:pt-[72px] min-h-screen">
        <div className="mx-auto w-full h-full">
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
