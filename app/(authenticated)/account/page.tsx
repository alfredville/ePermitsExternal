"use client";

export const dynamic = 'force-dynamic';

import { User, Mail, Shield } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

import { usePageTitle } from "@/context/PageTitleContext";
import { Input } from "@/components/ui/Input";

export default function AccountPage() {
  usePageTitle("MY ACCOUNT");
  const { profile, user } = useAuth();

  return (
    <div className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4 lg:py-6 w-full space-y-4 sm:space-y-5 lg:space-y-6">
        <div>
          <h2 className="text-lg sm:text-xl lg:text-2xl font-extrabold text-gray-900">My Account</h2>
          <p className="text-gray-500 mt-1 sm:mt-2 text-xs sm:text-sm">Manage your profile information and account settings.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5 lg:gap-6">
          {/* Left Column */}
          <div className="lg:col-span-1 space-y-4 sm:space-y-5 lg:space-y-6">
            {/* Avatar Card */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 sm:p-6 lg:p-8 flex flex-col items-center text-center gap-3 sm:gap-4">
              <div className="w-20 h-20 sm:w-24 sm:h-24 lg:w-28 lg:h-28 bg-[#EFF6FF] rounded-full flex items-center justify-center border-4 border-[#DBEAFE] flex-shrink-0 shadow-sm">
                <User className="w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12 text-[#1A3A8F]" />
              </div>
              <div>
                <p className="text-lg sm:text-xl lg:text-2xl font-extrabold text-gray-900">{profile?.full_name || "User"}</p>
                <p className="text-xs sm:text-sm text-gray-500 mt-1">{profile?.email || user?.email}</p>
                <span className="inline-block mt-2 sm:mt-3 text-xs bg-blue-50 text-[#1A3A8F] font-semibold px-3 sm:px-4 py-1 sm:py-1.5 rounded-full capitalize">
                  {profile?.role || "Applicant"}
                </span>
              </div>
            </div>

            {/* Security section */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 sm:p-6 lg:p-8">
              <h3 className="text-base lg:text-lg font-bold text-gray-900 flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
                <div className="w-8 h-8 sm:w-10 sm:h-10 bg-blue-50 rounded-xl flex items-center justify-center">
                  <Shield className="w-4 h-4 sm:w-5 sm:h-5 text-[#1A3A8F]" />
                </div>
                Security
              </h3>
              <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">
                To change your password, use the &quot;Forgot password?&quot; option on the login page and enter your registered email address. A reset link will be sent to your inbox.
              </p>
            </div>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-2 space-y-4 sm:space-y-5 lg:space-y-6">
            {/* Profile form */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 sm:p-6 md:p-8 lg:p-10 space-y-5 sm:space-y-6 lg:space-y-8">
              <h3 className="text-xl font-bold text-gray-900">Profile Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-6 md:col-span-2">
                  <Input
                    label="Email Address"
                    value={profile?.email || user?.email || ""}
                    disabled
                    icon={<Mail className="w-4 h-4" />}
                    id="account-email"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
    </div>
  );
}
