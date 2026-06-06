"use client";

import { useState } from "react";
import AuthModal from "@/components/auth/AuthModal";

interface AuthButtonsProps {
  /** Extra CSS classes for the wrapper div */
  className?: string;
  /** Style variant for the buttons */
  variant?: "default" | "rounded";
}

/**
 * Client-side Login / Register buttons that open the AuthModal popup.
 * Drop this into any server component that needs auth buttons.
 */
export default function AuthButtons({ className = "", variant = "default" }: AuthButtonsProps) {
  const [authTab, setAuthTab] = useState<"login" | "register" | null>(null);

  const loginClass = variant === "rounded"
    ? "px-8 py-3 text-base font-semibold text-[#1A3A8F] border-2 border-[#1A3A8F] rounded-xl hover:bg-[#EFF6FF] transition-colors"
    : "px-6 py-2.5 text-base font-semibold text-[#1A3A8F] border-2 border-[#1A3A8F] rounded-lg hover:bg-[#EFF6FF] transition-colors";

  const registerClass = variant === "rounded"
    ? "px-8 py-3 text-base font-semibold text-white bg-[#1A3A8F] rounded-xl hover:bg-[#0F2461] transition-colors shadow-md"
    : "px-6 py-2.5 text-base font-semibold text-white bg-[#1A3A8F] rounded-lg hover:bg-[#0F2461] transition-colors shadow-sm";

  return (
    <>
      <div className={`flex items-center gap-3 ${className}`}>
        <button onClick={() => setAuthTab("login")} id="nav-login" className={loginClass}>
          Login
        </button>
        <button onClick={() => setAuthTab("register")} id="nav-register" className={registerClass}>
          Register
        </button>
      </div>

      {authTab && (
        <AuthModal onClose={() => setAuthTab(null)} initialTab={authTab} />
      )}
    </>
  );
}
