"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  FileText,
  CreditCard,
  Search,
  Download,
  Home,
  ChevronRight,
  Info,
} from "lucide-react";
import AuthModal from "@/components/auth/AuthModal";

const features = [
  {
    icon: FileText,
    title: "Apply Online",
    description:
      "Submit your application and complete requirements entirely online—no need to visit our office.",
  },
  {
    icon: CreditCard,
    title: "Pay Online",
    description:
      "Secure, convenient payments via LANDBank LinkBiz portal or QR code.",
  },
  {
    icon: Search,
    title: "Track Status",
    description:
      "Monitor your application progress in real time from anywhere.",
  },
  {
    icon: Download,
    title: "Get Results",
    description:
      "Receive instant notifications and download your permit when it's ready.",
  },
];

export default function ePermitsPage() {
  const [authTab, setAuthTab] = useState<"login" | "register" | null>(null);

  return (
    <div className="min-h-screen flex flex-col bg-white overflow-x-hidden">
      {/* ── TOP NAV ── */}
      <header className="sticky top-0 z-50 bg-white border-b border-gray-100 shadow-sm">
        <div className="w-full mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 lg:h-24 flex items-center gap-3 sm:gap-6">
          {/* Logo */}
          <Link href="/home" id="epermits-nav-logo" className="flex items-center gap-2 sm:gap-4 flex-shrink-0">
            <div className="w-10 h-10 sm:w-14 sm:h-14 lg:w-16 lg:h-16 relative flex-shrink-0">
              <Image
                src="/dhsud-logo.png"
                alt="DHSUD Official Logo"
                fill
                className="object-contain"
                priority
              />
            </div>
            <div className="leading-tight hidden sm:block">
              <p className="text-xs sm:text-sm lg:text-base font-bold text-gray-500 uppercase tracking-wide">
                DHSUD
              </p>
              <p className="text-lg sm:text-xl lg:text-2xl font-extrabold text-[#1A3A8F]">
                eServices Portal
              </p>
            </div>
            <div className="w-px h-8 sm:h-10 lg:h-12 bg-gray-200 mx-1 sm:mx-2" />
            <span className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#2563EB]">
              ePermits
            </span>
          </Link>

          {/* Nav links */}
          <nav
            className="hidden lg:flex items-center gap-2 ml-auto"
            aria-label="ePermits navigation"
          >
            <Link
              href="/home"
              id="epermits-nav-home"
              className="px-6 py-3 text-base text-gray-600 hover:text-[#1A3A8F] transition-colors font-medium"
            >
              Home
            </Link>
            <Link
              href="/epermits#about"
              id="epermits-nav-about"
              className="px-6 py-3 text-base text-gray-600 hover:text-[#1A3A8F] transition-colors font-medium"
            >
              About ePermits
            </Link>
            <Link
              href="/epermits#requirements"
              id="epermits-nav-requirements"
              className="px-6 py-3 text-base text-gray-600 hover:text-[#1A3A8F] transition-colors font-medium"
            >
              Requirements
            </Link>
            <Link
              href="/help"
              id="epermits-nav-help"
              className="px-6 py-3 text-base text-gray-600 hover:text-[#1A3A8F] transition-colors font-medium"
            >
              Help
            </Link>
          </nav>
        </div>
      </header>

      {/* ── HERO SECTION ── */}
      <section className="bg-[#EFF6FF] flex-1 relative">
        {/* Breadcrumb */}
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 pt-4 sm:pt-5">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm sm:text-base text-gray-500">
            <Link href="/home" id="breadcrumb-home" className="flex items-center gap-1 hover:text-[#1A3A8F] transition-colors">
              <Home className="w-4 h-4" />
              <span>Home</span>
            </Link>
            <ChevronRight className="w-4 h-4 text-gray-400" />
            <Link href="/home" id="breadcrumb-services" className="hover:text-[#1A3A8F] transition-colors">Services</Link>
            <ChevronRight className="w-4 h-4 text-gray-400" />
            <span className="text-[#1A3A8F] font-semibold">ePermits</span>
          </nav>
        </div>

        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 sm:py-10 lg:py-14 flex flex-col lg:flex-row items-center gap-8 sm:gap-12 lg:gap-16 min-h-0 lg:min-h-[520px]">
          {/* Left */}
          <div className="flex-1 z-10">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl xl:text-5xl font-extrabold text-gray-900 leading-[1.1] mb-3 sm:mb-4">
              Apply for your permits and track your applications online.
            </h1>
            <p className="text-base sm:text-lg font-bold text-[#000000] mb-2 sm:mb-3">
              Fast. Transparent. Convenient.
            </p>
            <p className="text-gray-600 mb-6 sm:mb-8 leading-relaxed text-sm sm:text-base max-w-md">
              ePermits is a service under the DHSUD eServices Portal that allows
              you to apply and track the status of your permit applications online.
            </p>

            {/* Buttons Container */}
            <div className="flex flex-col gap-3 mb-3 w-fit max-w-full">
              {/* Row 1: Login + Register */}
              <div className="flex items-center gap-3 w-full">
                <button
                  onClick={() => setAuthTab("login")}
                  id="epermits-login-btn"
                  className="flex-1 px-6 sm:px-10 py-3 sm:py-4 text-[#1A3A8F] font-bold border-2 border-[#1A3A8F] rounded-lg hover:bg-[#EFF6FF] transition-all text-sm sm:text-base whitespace-nowrap"
                >
                  Login
                </button>
                <button
                  onClick={() => setAuthTab("register")}
                  id="epermits-register-btn"
                  className="flex-1 px-6 sm:px-10 py-3 sm:py-4 bg-[#1A3A8F] text-white font-bold rounded-lg hover:bg-[#0F2461] transition-all shadow-md hover:shadow-lg hover:-translate-y-0.5 text-sm sm:text-base whitespace-nowrap"
                >
                  Register
                </button>
              </div>

              {/* Row 2: BHDP Calculator */}
              <a
                href="https://compliance-calculator-sable.vercel.app/"
                target="_blank"
                rel="noopener noreferrer"
                id="epermits-bhdp-btn"
                className="w-full inline-flex items-center justify-center gap-2 px-6 sm:px-10 py-3 sm:py-4 bg-[#F5A623] text-black font-bold rounded-lg hover:bg-[#E09510] transition-all shadow-md hover:shadow-lg hover:-translate-y-0.5 text-sm sm:text-base whitespace-nowrap"
              >
                <Image src="/calculator.png" alt="BHDP Calculator" width={20} height={20} className="object-contain" />
                BHDP Calculator
              </a>
            </div>

            {/* Info text */}
            <p className="flex items-center gap-1.5 text-sm text-[#d63523] font-medium">
              <Info className="w-4 h-4 flex-shrink-0" />
              Compute BHDP fees instantly, even without logging in.
            </p>
          </div>

          {/* Right — Illustration */}
          <div className="hidden lg:flex flex-1 justify-center lg:justify-end lg:relative lg:items-center">
            <div className="relative w-full max-w-2xl transform lg:scale-[1.10] lg:translate-x-12 xl:translate-x-20 -translate-y-4">
              <div className="absolute inset-0 bg-[#DBEAFE] rounded-full opacity-60 blur-[80px]" />
              <Image
                src="/hero-illustration.png"
                alt="ePermits Portal on Laptop"
                width={900}
                height={700}
                className="relative object-contain z-10 mix-blend-multiply"
                priority
              />
            </div>
          </div>
        </div>

        {/* ── FEATURE CARDS ── */}
        {/* <div className="max-w-[1600px] mx-auto px-8 xl:px-16 pb-24 relative z-20">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="bg-white rounded-3xl p-10 text-center shadow-md border border-gray-100 hover:shadow-xl hover:-translate-y-2 transition-all duration-300"
                >
                  <div className="w-20 h-20 bg-[#EFF6FF] rounded-2xl flex items-center justify-center mx-auto mb-6">
                    <Icon className="w-10 h-10 text-[#1A3A8F]" />
                  </div>
                  <h3 className="font-extrabold text-gray-900 mb-3 text-lg">
                    {feature.title}
                  </h3>
                  <p className="text-base text-gray-500 leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div> */}
      </section>

      {authTab && (
        <AuthModal onClose={() => setAuthTab(null)} initialTab={authTab} />
      )}
    </div>
  );
}
