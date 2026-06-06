"use client";

export const dynamic = 'force-dynamic';

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Lock, Eye, EyeOff, CheckCircle, XCircle, Loader2, AlertCircle } from "lucide-react";

type Status = "idle" | "loading" | "success" | "error";

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!token) {
      setStatus("error");
      setMessage("Invalid or missing reset token.");
      return;
    }

    if (password.length < 8) {
      setStatus("error");
      setMessage("Password must be at least 8 characters.");
      return;
    }
    if (!/[A-Z]/.test(password)) {
      setStatus("error");
      setMessage("Password must contain at least one uppercase letter.");
      return;
    }
    if (!/[a-z]/.test(password)) {
      setStatus("error");
      setMessage("Password must contain at least one lowercase letter.");
      return;
    }
    if (!/[0-9]/.test(password)) {
      setStatus("error");
      setMessage("Password must contain at least one number.");
      return;
    }
    if (password !== confirmPassword) {
      setStatus("error");
      setMessage("Passwords do not match.");
      return;
    }

    setStatus("loading");
    setMessage("");

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const json = await res.json();
      if (res.ok) {
        setStatus("success");
        setMessage("Password reset successfully! Redirecting to login...");
        setTimeout(() => router.push("/login"), 3000);
      } else {
        setStatus("error");
        setMessage(json.error || "Failed to reset password.");
      }
    } catch {
      setStatus("error");
      setMessage("Network error. Please check your connection and try again.");
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FB]">
      <div className="bg-[#0F2461] py-4 px-6">
        <p className="text-white font-bold text-2xl uppercase tracking-wide text-left">Reset Password</p>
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
        <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-gray-100 p-10">
          {!token ? (
            <>
              <XCircle className="w-20 h-20 mx-auto mb-6 text-red-500" />
              <h2 className="text-3xl font-extrabold text-gray-900 mb-2 text-center">Invalid Link</h2>
              <p className="text-gray-500 text-base mb-8 text-center">
                This password reset link is invalid or missing a token.
              </p>
              <Link
                href="/login"
                className="inline-block w-full py-4 px-5 rounded-xl bg-[#1A3A8F] text-white font-semibold text-base hover:bg-[#0F2461] transition-colors text-center"
              >
                Back to Login
              </Link>
            </>
          ) : status === "success" ? (
            <>
              <CheckCircle className="w-20 h-20 mx-auto mb-6 text-green-500" />
              <h2 className="text-3xl font-extrabold text-gray-900 mb-2 text-center">Password Reset!</h2>
              <p className="text-gray-500 text-base text-center mb-2">{message}</p>
              <p className="text-gray-400 text-sm text-center">Redirecting to login...</p>
            </>
          ) : (
            <>
              <div className="mb-6">
                <h2 className="text-2xl font-extrabold text-gray-900 mb-1">Reset Your Password</h2>
                <p className="text-gray-500 text-sm">Enter your new password below.</p>
              </div>

              {status === "error" && (
                <div className="flex items-center gap-2 px-4 py-3 mb-4 bg-red-50 border border-red-100 rounded-xl">
                  <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                  <p className="text-sm text-red-700">{message}</p>
                </div>
              )}

              <form onSubmit={handleReset} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="new-password">
                    New Password
                  </label>
                  <div className="relative">
                    <input
                      id="new-password"
                      type={showPw ? "text" : "password"}
                      placeholder="Enter new password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-10 pr-10 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3A8F] focus:border-transparent"
                      required
                    />
                    <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <button
                      type="button"
                      onClick={() => setShowPw(!showPw)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="confirm-password">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <input
                      id="confirm-password"
                      type={showConfirmPw ? "text" : "password"}
                      placeholder="Confirm new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full pl-10 pr-10 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3A8F] focus:border-transparent"
                      required
                    />
                    <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPw(!showConfirmPw)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showConfirmPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={status === "loading"}
                  className="w-full py-4 px-5 rounded-xl bg-[#1A3A8F] text-white font-semibold text-base hover:bg-[#0F2461] transition-colors disabled:opacity-60"
                >
                  {status === "loading" ? "Resetting..." : "Reset Password"}
                </button>
              </form>

              <p className="mt-6 text-sm text-center text-gray-500">
                <Link href="/login" className="text-[#2563EB] font-semibold hover:underline">
                  Back to Login
                </Link>
              </p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex flex-col bg-[#F8F9FB] items-center justify-center">
        <Loader2 className="w-16 h-16 text-[#2563EB] animate-spin" />
      </div>
    }>
      <ResetPasswordContent />
    </Suspense>
  );
}
