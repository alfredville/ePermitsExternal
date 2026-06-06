"use client";

export const dynamic = 'force-dynamic';

import React from "react";
import Link from "next/link";
import Image from "next/image";
import AuthModal from "@/components/auth/AuthModal";

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FB]">
      <div className="bg-[#0F2461] py-4 px-6">
        <p className="text-white font-bold text-2xl uppercase tracking-wide text-left">Login / Registration</p>
      </div>

      {/* Header */}
      <header className="bg-white border-b border-gray-100 shadow-sm">
        <div className="w-full mx-auto px-4 lg:px-8 h-24 flex items-center gap-3">
          <Link href="/home" className="flex items-center gap-4">
            <div className="w-14 h-14 relative flex-shrink-0">
              <Image src="/dhsud-logo.png" alt="DHSUD Logo" fill className="object-contain" />
            </div>
            <div>
              <p className="text-base font-bold text-gray-400 leading-none uppercase tracking-wide">DHSUD</p>
              <p className="text-2xl font-extrabold text-[#1A3A8F] leading-tight">eServices Portal</p>
            </div>
            <span className="w-px h-12 bg-gray-200 mx-2" />
            <span className="text-4xl font-extrabold text-[#2563EB]">ePermits</span>
          </Link>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 flex items-center justify-center py-10 px-4">
        <AuthModal />
      </main>
    </div>
  );
}
