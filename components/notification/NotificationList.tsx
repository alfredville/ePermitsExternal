import Image from "next/image";
import { FileCheck } from "lucide-react";
import type { Notification } from "@/lib/types";
import { NotificationCard } from "@/components/notification/NotificationCard";

interface NotificationListProps {
  notifications: Notification[];
  loading: boolean;
  selectedId: string | null;
  appStatusByAppId: Map<string, string>;
  onSelect: (id: string) => void;
  onMarkAllRead?: () => void;
  variant: "notification" | "result";
}

export function NotificationList({
  notifications,
  loading,
  selectedId,
  appStatusByAppId,
  onSelect,
  onMarkAllRead,
  variant,
}: NotificationListProps) {
  if (loading) {
    return <LoadingSpinner />;
  }

  if (notifications.length === 0) {
    return variant === "notification" ? <EmptyNotifications /> : <EmptyResults />;
  }

  return (
    <div className={variant === "notification" ? "space-y-2 lg:space-y-3" : "space-y-2 lg:space-y-3"}>
      {notifications.map((n) => (
        <NotificationCard
          key={n.id}
          notification={n}
          appStatusByAppId={appStatusByAppId}
          isSelected={selectedId === n.id}
          variant={variant}
          onSelect={onSelect}
        />
      ))}
      {variant === "notification" && onMarkAllRead && (
        <div className="text-center pt-1">
          <button
            onClick={onMarkAllRead}
            className="text-sm text-[#2563EB] hover:underline font-medium"
          >
            Mark all as read
          </button>
        </div>
      )}
    </div>
  );
}

function LoadingSpinner() {
  return (
    <div className="flex items-center justify-center py-16">
      <svg className="w-8 h-8 animate-spin text-gray-300" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
      </svg>
    </div>
  );
}

function EmptyNotifications() {
  return (
    <div className="bg-white border border-gray-200 rounded-xl px-6 py-12 text-center">
      <Image src="/messagegreen.png" alt="" width={60} height={60} className="mx-auto mb-3 opacity-20" />
      <p className="text-gray-400 text-sm">No notifications yet.</p>
    </div>
  );
}

function EmptyResults() {
  return (
    <div className="bg-white border border-gray-200 rounded-xl px-6 py-12 text-center">
      <FileCheck className="w-10 h-10 text-gray-200 mx-auto mb-3" />
      <p className="text-gray-500 font-semibold">No released permits yet.</p>
      <p className="text-gray-400 text-sm mt-1">Your permit documents will appear here once released.</p>
    </div>
  );
}
