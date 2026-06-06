"use client";

export const dynamic = 'force-dynamic';

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { CheckCircle, XCircle, Loader2 } from "lucide-react";

type Status = "loading" | "success" | "error";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [status, setStatus] = useState<Status>("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("Missing verification token.");
      return;
    }

    const verify = async () => {
      try {
        const res = await fetch(`/api/auth/verify-email?token=${encodeURIComponent(token)}`);
        const json = await res.json();
        if (res.ok) {
          setStatus("success");
          setMessage(json.message || "Email verified successfully!");
        } else {
          setStatus("error");
          setMessage(json.error || "Verification failed. The link may be expired or invalid.");
        }
      } catch {
        setStatus("error");
        setMessage("Network error. Please check your connection and try again.");
      }
    };

    verify();
  }, [token]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FB]">
      <div className="bg-[#0F2461] py-4 px-6">
        <p className="text-white font-bold text-2xl uppercase tracking-wide text-left">Email Verification</p>
      </div>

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

      <main className="flex-1 flex items-center justify-center py-10 px-4">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-gray-100 p-10 text-center">
          {status === "loading" && (
            <>
              <Loader2 className="w-20 h-20 mx-auto mb-6 text-[#2563EB] animate-spin" />
              <h2 className="text-3xl font-extrabold text-gray-900 mb-2">Verifying...</h2>
              <p className="text-gray-500 text-base">Please wait while we verify your email.</p>
            </>
          )}

          {status === "success" && (
            <>
              <CheckCircle className="w-20 h-20 mx-auto mb-6 text-green-500" />
              <h2 className="text-3xl font-extrabold text-gray-900 mb-2">Email Verified!</h2>
              <p className="text-gray-500 text-base mb-8">{message}</p>
              <Link
                href="/login?verified=1"
                className="inline-block w-full py-4 px-5 rounded-xl bg-[#1A3A8F] text-white font-semibold text-base hover:bg-[#0F2461] transition-colors text-center"
              >
                Proceed to Login
              </Link>
            </>
          )}

          {status === "error" && (
            <>
              <XCircle className="w-20 h-20 mx-auto mb-6 text-red-500" />
              <h2 className="text-3xl font-extrabold text-gray-900 mb-2">Verification Failed</h2>
              <p className="text-gray-500 text-base mb-8">{message}</p>
              <Link
                href="/home"
                className="inline-block w-full py-4 px-5 rounded-xl border-2 border-[#1A3A8F] text-[#1A3A8F] font-semibold text-base hover:bg-[#1A3A8F] hover:text-white transition-colors text-center"
              >
                Back to Home
              </Link>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex flex-col bg-[#F8F9FB] items-center justify-center">
        <Loader2 className="w-16 h-16 text-[#2563EB] animate-spin" />
      </div>
    }>
      <VerifyEmailContent />
    </Suspense>
  );
}
