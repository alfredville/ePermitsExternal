"use client";

import React, { Suspense, useEffect, useState } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { Mail, Lock, Eye, EyeOff, User, CheckCircle, AlertCircle, X } from "lucide-react";
import { createClient } from "@/lib/supabase";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/ToastProvider";

type ActiveTab = "login" | "register" | "check-email" | "forgot-password";

interface AuthModalProps {
  /** Called when the user clicks the backdrop or close button. If omitted, no close UI is shown (standalone page mode). */
  onClose?: () => void;
  /** Which tab to open by default */
  initialTab?: "login" | "register";
}

function AuthContent({ onClose, initialTab = "login" }: AuthModalProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabFromUrl = searchParams.get("tab") === "register" ? "register" : null;
  const [activeTab, setActiveTab] = useState<ActiveTab>(tabFromUrl ?? initialTab);
  const { showToast } = useToast();
  const supabase = createClient();

  // Update tab if initialTab prop changes (e.g. user clicks Login vs Register button)
  useEffect(() => {
    setActiveTab(tabFromUrl ?? initialTab);
  }, [initialTab, tabFromUrl]);

  // URL-driven banners
  const verified = searchParams.get("verified") === "1";
  const urlErrorRaw = searchParams.get("error");
  const urlError = urlErrorRaw ? decodeURIComponent(urlErrorRaw).replace(/[<>]/g, "").slice(0, 500) : null;

  useEffect(() => {
    if (verified) {
      showToast("success", "Email Verified!", "Your account is now active. Please log in.");
    }
    if (urlError) {
      showToast("error", "Verification Failed", decodeURIComponent(urlError));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Login state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPw, setShowLoginPw] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginErrors, setLoginErrors] = useState<Record<string, string>>({});

  // Register state
  const [regFullName, setRegFullName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirmPassword, setRegConfirmPassword] = useState("");
  const [showRegPw, setShowRegPw] = useState(false);
  const [showRegConfirmPw, setShowRegConfirmPw] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [regLoading, setRegLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendMsg, setResendMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [regErrors, setRegErrors] = useState<Record<string, string>>({});
  const [registeredEmail, setRegisteredEmail] = useState("");

  // Forgot password state
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);
  const [forgotError, setForgotError] = useState("");

  const handleResend = async () => {
    if (resendCooldown > 0 || resendLoading) return;
    setResendLoading(true);
    setResendMsg(null);
    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: registeredEmail }),
      });
      const json = await res.json();
      if (!res.ok) {
        setResendMsg({ type: "error", text: json.error ?? "Failed to resend. Please try again." });
      } else {
        setResendMsg({ type: "success", text: "Verification email sent! Check your inbox." });
        // Start 60-second cooldown
        setResendCooldown(60);
        const interval = setInterval(() => {
          setResendCooldown((prev) => {
            if (prev <= 1) { clearInterval(interval); return 0; }
            return prev - 1;
          });
        }, 1000);
      }
    } catch {
      setResendMsg({ type: "error", text: "Network error. Please check your connection." });
    }
    setResendLoading(false);
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail) { setForgotError("Email is required"); return; }

    setForgotLoading(true);
    setForgotError("");
    setForgotSent(false);

    try {
      const siteUrl = window.location.origin;
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: forgotEmail,
          redirectUrl: `${siteUrl}/reset-password`,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setForgotError(json.error || "Failed to send reset link.");
      } else {
        setForgotSent(true);
      }
    } catch {
      setForgotError("Network error. Please check your connection.");
    } finally {
      setForgotLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};
    if (!loginEmail) errors.email = "Email is required";
    if (!loginPassword) errors.password = "Password is required";
    if (Object.keys(errors).length) { setLoginErrors(errors); return; }

    setLoginLoading(true);
    setLoginErrors({});

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const json = await res.json();
      if (!res.ok) {
        const errMsg = json.error || "Login failed";
        // If the backend says the email isn't verified, redirect to "check email"
        if (errMsg.toLowerCase().includes("verify") || errMsg.toLowerCase().includes("not verified") || errMsg.toLowerCase().includes("unverified")) {
          setRegisteredEmail(loginEmail);
          setActiveTab("check-email");
          setLoginLoading(false);
          return;
        }
        throw new Error(errMsg);
      }
      const accessToken = json.access_token || json.token;
      const { setToken, setStoredUser } = await import("@/lib/apiClient");
      if (accessToken) {
        setToken(accessToken);
      }
      const userId = json?.id || json?.userId;
      const userEmail = json?.email || loginEmail;
      const userFullName = json?.full_name || json?.fullName || json?.name;
      if (userId || userEmail) {
        setStoredUser({ id: userId, email: userEmail, full_name: userFullName });
      }
      showToast("success", "Welcome back!", "Redirecting...");
      router.push(verified ? "/epermits" : "/dashboard");
    } catch (err: any) {
      showToast("error", "Login Failed", err.message);
    } finally {
      setLoginLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};
    if (!regFullName.trim()) errors.fullName = "Full name is required";
    if (!regEmail) errors.email = "Email is required";
    if (!regPassword || regPassword.length < 6) errors.password = "Password must be at least 6 characters";
    if (regPassword !== regConfirmPassword) errors.confirmPassword = "Passwords do not match";
    if (!agreedToTerms) errors.terms = "You must agree to the terms";
    if (Object.keys(errors).length) { setRegErrors(errors); return; }

    setRegLoading(true);
    setRegErrors({});

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: regEmail, password: regPassword, fullName: regFullName }),
      });

      const json = await res.json();

      if (!res.ok) {
        const msg = json.error ?? "Registration failed. Please try again.";
        const field = json.field || "email";
        showToast("error", "Registration Failed", msg);
        setRegErrors({ [field]: msg });
      } else {
        setRegisteredEmail(regEmail);
        setActiveTab("check-email");
      }
    } catch {
      showToast("error", "Network Error", "Could not connect to the server. Please try again.");
    }

    setRegLoading(false);
  };

  // ── Card width based on active tab ──
  const cardMaxWidth = activeTab === "check-email" ? "520px"
    : activeTab === "register" ? "580px"
    : "540px";

  return (
    <div
      className="w-full bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden"
      style={{ maxWidth: cardMaxWidth, transition: "max-width 0.4s ease" }}
    >
      {/* ── Close button (only in modal mode) ── */}
      {onClose && (
        <button
          id="auth-modal-close"
          onClick={onClose}
          className="absolute top-4 right-4 w-9 h-9 flex items-center justify-center rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors z-20"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>
      )}

      {/* ── VERIFIED BANNER (shown on login tab when ?verified=1) ── */}
      {verified && activeTab === "login" && (
        <div className="flex items-center gap-3 px-6 py-3 bg-green-50 border-b border-green-100">
          <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
          <p className="text-sm font-medium text-green-800">
            Email verified! You can now log in to your account.
          </p>
        </div>
      )}

      {/* ── ERROR BANNER (shown when ?error= in URL) ── */}
      {urlError && activeTab === "login" && (
        <div className="flex items-center gap-3 px-6 py-3 bg-red-50 border-b border-red-100">
          <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
          <p className="text-sm font-medium text-red-700">
            {urlError}
          </p>
        </div>
      )}

      {/* ── LOGIN PANEL ── */}
      <div style={{ display: activeTab === "login" ? "block" : "none" }} className="p-8 lg:p-10">
        <div className="mb-6">
          <h2 className="text-2xl font-extrabold text-gray-900 mb-1">Welcome Back!</h2>
          <p className="text-gray-500 text-sm">Login to your account.</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <Input
            label="Email Address" type="email" placeholder="Enter your email"
            value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)}
            icon={<Mail className="w-4 h-4" />} error={loginErrors.email} required id="login-email"
          />
          <Input
            label="Password" type={showLoginPw ? "text" : "password"} placeholder="Enter your password"
            value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)}
            icon={<Lock className="w-4 h-4" />}
            rightIcon={showLoginPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            onRightIconClick={() => setShowLoginPw(!showLoginPw)}
            error={loginErrors.password} required id="login-password"
          />
          <div className="text-right">
            <button type="button" onClick={() => { setActiveTab("forgot-password"); setForgotEmail(loginEmail); setForgotError(""); setForgotSent(false); }} className="text-sm text-[#2563EB] hover:underline font-medium cursor-pointer">
              Forgot password?
            </button>
          </div>
          <Button type="submit" fullWidth size="lg" loading={loginLoading} id="login-submit">
            Login
          </Button>
        </form>

        <p className="mt-6 text-sm text-center text-gray-500">
          Don&apos;t have an account?{" "}
          <button onClick={() => setActiveTab("register")} className="text-[#2563EB] font-semibold hover:underline">
            Register here
          </button>
        </p>
      </div>

      {/* ── REGISTER PANEL ── */}
      <div style={{ display: activeTab === "register" ? "block" : "none" }} className="p-8 lg:p-10 bg-[#FAFBFF]">
        <div className="mb-6">
          <h2 className="text-2xl font-extrabold text-gray-900 mb-1">Create an Account</h2>
          <p className="text-gray-500 text-sm">Sign up to start your application</p>
        </div>

        <form onSubmit={handleRegister} className="space-y-4">
          <Input label="Full Name" type="text" placeholder="Enter your full name" value={regFullName}
            onChange={(e) => setRegFullName(e.target.value)} icon={<User className="w-4 h-4" />}
            error={regErrors.fullName} required id="reg-fullname" />
          <Input label="Email Address" type="email" placeholder="Enter your email" value={regEmail}
            onChange={(e) => setRegEmail(e.target.value)} icon={<Mail className="w-4 h-4" />}
            error={regErrors.email} required id="reg-email" />
          <Input label="Password" type={showRegPw ? "text" : "password"} placeholder="Create a password"
            value={regPassword} onChange={(e) => setRegPassword(e.target.value)} icon={<Lock className="w-4 h-4" />}
            rightIcon={showRegPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            onRightIconClick={() => setShowRegPw(!showRegPw)} error={regErrors.password} required id="reg-password" />
          <Input label="Confirm Password" type={showRegConfirmPw ? "text" : "password"} placeholder="Confirm your password"
            value={regConfirmPassword} onChange={(e) => setRegConfirmPassword(e.target.value)} icon={<Lock className="w-4 h-4" />}
            rightIcon={showRegConfirmPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            onRightIconClick={() => setShowRegConfirmPw(!showRegConfirmPw)} error={regErrors.confirmPassword} required id="reg-confirm-password" />

          <div>
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input type="checkbox" checked={agreedToTerms} onChange={(e) => setAgreedToTerms(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-gray-300 text-[#1A3A8F] focus:ring-[#1A3A8F]" id="terms-checkbox" />
              <span className="text-sm text-gray-600">
                I agree to the{" "}
                <button type="button" className="text-[#2563EB] hover:underline font-medium">Terms and Conditions</button>
                {" "}and{" "}
                <button type="button" className="text-[#2563EB] hover:underline font-medium">Privacy Policy</button>
              </span>
            </label>
            {regErrors.terms && <p className="mt-1 text-xs text-red-600">{regErrors.terms}</p>}
          </div>

          <Button type="submit" fullWidth size="lg" loading={regLoading} id="register-submit">
            Register
          </Button>
        </form>

        <p className="mt-6 text-sm text-center text-gray-500">
          Already have an account?{" "}
          <button onClick={() => setActiveTab("login")} className="text-[#2563EB] font-semibold hover:underline">
            Login here
          </button>
        </p>
      </div>

      {/* ── CHECK EMAIL PANEL ── */}
      <div style={{ display: activeTab === "check-email" ? "block" : "none" }} className="p-10 text-center">
        {/* Envelope icon */}
        <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-blue-50 flex items-center justify-center">
          <Mail className="w-10 h-10 text-[#2563EB]" />
        </div>

        <h2 className="text-2xl font-extrabold text-gray-900 mb-2">Check Your Email</h2>
        <p className="text-gray-500 text-sm mb-2">
          We&apos;ve sent a verification link to:
        </p>
        <p className="font-semibold text-[#1A3A8F] mb-5 break-all">{registeredEmail}</p>
        <p className="text-gray-500 text-sm mb-8 leading-relaxed">
          Click the link in the email to verify your account.<br />
          The link expires in <strong>24 hours</strong>.
        </p>

        {/* Resend feedback message */}
        {resendMsg && (
          <div className={`flex items-start gap-2 rounded-xl px-4 py-3 mb-4 text-sm ${
            resendMsg.type === "success"
              ? "bg-green-50 border border-green-100 text-green-700"
              : "bg-red-50 border border-red-100 text-red-700"
          }`}>
            {resendMsg.type === "success"
              ? <CheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              : <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />}
            <span>{resendMsg.text}</span>
          </div>
        )}

        {/* Resend button */}
        <button
          onClick={handleResend}
          disabled={resendLoading || resendCooldown > 0}
          className={`w-full py-3 px-4 rounded-xl border-2 font-semibold text-sm transition-all mb-4 ${
            resendCooldown > 0
              ? "border-gray-200 text-gray-400 bg-gray-50 cursor-not-allowed"
              : "border-[#1A3A8F] text-[#1A3A8F] bg-white hover:bg-[#1A3A8F] hover:text-white cursor-pointer"
          }`}
          id="resend-email-btn"
        >
          {resendLoading
            ? "Sending…"
            : resendCooldown > 0
            ? `Resend available in ${resendCooldown}s`
            : "Resend Verification Email"}
        </button>

        <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-left mb-6">
          <p className="text-xs text-blue-700 font-semibold uppercase tracking-wide mb-1">Didn&apos;t receive it?</p>
          <p className="text-xs text-blue-600 leading-relaxed">
            Check your spam / junk folder. The link expires in 24 hours.
          </p>
        </div>

        <button
          onClick={() => setActiveTab("login")}
          className="text-sm text-[#2563EB] font-semibold hover:underline"
        >
          ← Back to Login
        </button>
      </div>

      {/* ── FORGOT PASSWORD PANEL ── */}
      <div style={{ display: activeTab === "forgot-password" ? "block" : "none" }} className="p-8 lg:p-10">
        <div className="mb-6">
          <h2 className="text-2xl font-extrabold text-gray-900 mb-1">Forgot Password</h2>
          <p className="text-gray-500 text-sm">Enter your email to receive a password reset link.</p>
        </div>

        {forgotSent ? (
          <>
            <div className="flex items-center gap-3 px-4 py-3 mb-4 bg-green-50 border border-green-100 rounded-xl">
              <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
              <p className="text-sm font-medium text-green-800">
                Reset link sent! Check your email inbox.
              </p>
            </div>
            <button
              onClick={() => { setActiveTab("login"); setForgotSent(false); setForgotEmail(""); }}
              className="w-full py-3 px-4 rounded-xl border-2 border-[#1A3A8F] text-[#1A3A8F] font-semibold text-sm hover:bg-[#1A3A8F] hover:text-white transition-colors cursor-pointer"
            >
              Back to Login
            </button>
          </>
        ) : (
          <form onSubmit={handleForgotPassword} className="space-y-4">
            {forgotError && (
              <div className="flex items-center gap-2 px-4 py-3 bg-red-50 border border-red-100 rounded-xl">
                <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                <p className="text-sm text-red-700">{forgotError}</p>
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="forgot-email">
                Email Address
              </label>
              <div className="relative">
                <input
                  id="forgot-email"
                  type="email"
                  placeholder="Enter your email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3A8F] focus:border-transparent"
                  required
                />
                <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              </div>
            </div>
            <button
              type="submit"
              disabled={forgotLoading}
              className="w-full py-4 px-5 rounded-xl bg-[#1A3A8F] text-white font-semibold text-base hover:bg-[#0F2461] transition-colors disabled:opacity-60 cursor-pointer"
            >
              {forgotLoading ? "Sending..." : "Send Reset Link"}
            </button>
          </form>
        )}

        {!forgotSent && (
          <p className="mt-6 text-sm text-center text-gray-500">
            Remember your password?{" "}
            <button onClick={() => { setActiveTab("login"); setForgotError(""); }} className="text-[#2563EB] font-semibold hover:underline cursor-pointer">
              Login here
            </button>
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * AuthModal — displays login/register forms either as a popup overlay or inline.
 *
 * When `onClose` is provided, renders as a full-screen modal with backdrop blur.
 * When `onClose` is omitted, renders just the card (for standalone /login page).
 */
export default function AuthModal({ onClose, initialTab = "login" }: AuthModalProps) {
  // Lock body scroll when shown as a modal
  useEffect(() => {
    if (onClose) {
      document.body.style.overflow = "hidden";
      return () => { document.body.style.overflow = ""; };
    }
  }, [onClose]);

  const card = (
    <Suspense fallback={<div className="w-full max-w-[520px] h-96 bg-white rounded-2xl animate-pulse" />}>
      <AuthContent onClose={onClose} initialTab={initialTab} />
    </Suspense>
  );

  // Standalone mode (no modal wrapper)
  if (!onClose) return card;

  // Modal mode — full-screen overlay
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in"
      style={{ backgroundColor: "rgba(10,30,80,0.5)", backdropFilter: "blur(4px)" }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Login or Register"
    >
      <div
        className="relative animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {card}
      </div>
    </div>
  );
}
