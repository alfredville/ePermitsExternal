import Image from "next/image";
import { MessageSquare } from "lucide-react";
import type { Notification } from "@/lib/types";
import { NotificationDisplayHelper } from "@/lib/helpers/NotificationDisplayHelper";

interface NotificationCardProps {
  notification: Notification;
  appStatusByAppId: Map<string, string>;
  isSelected: boolean;
  variant: "notification" | "result";
  onSelect: (id: string) => void;
}

export function NotificationCard({
  notification: n,
  appStatusByAppId,
  isSelected,
  variant,
  onSelect,
}: NotificationCardProps) {
  const typeConfig = NotificationDisplayHelper.getIconConfig(n.type ?? "");
  const labelConfig = NotificationDisplayHelper.getLabelConfig(n.type ?? "");
  const pendingPayment = NotificationDisplayHelper.isPendingPayment(n, appStatusByAppId);

  if (variant === "notification") {
    return (
      <div
        onClick={() => onSelect(n.id)}
        className={`flex items-start gap-4 bg-white border border-gray-200 rounded-xl px-5 py-4 cursor-pointer transition-all ${
          isSelected ? "border-[#1A3A8F] bg-blue-50/50 shadow-sm" : "hover:border-gray-300"
        } ${!n.is_read ? "border-l-4 border-l-[#1A3A8F]" : ""}`}
      >
        <IconColumn notification={n} typeConfig={typeConfig} pendingPayment={pendingPayment} />
        <TextColumn
          notification={n}
          labelConfig={labelConfig}
          pendingPayment={pendingPayment}
          appStatusByAppId={appStatusByAppId}
          showUnread={true}
        />
      </div>
    );
  }

  return (
    <div
      onClick={() => onSelect(n.id)}
      className={`flex items-start gap-3 sm:gap-4 bg-white border border-gray-200 rounded-xl px-3 sm:px-4 py-2.5 sm:py-3 cursor-pointer transition-all ${
        isSelected ? "border-[#1A3A8F] bg-blue-50/50 shadow-sm" : "hover:border-gray-300"
      }`}
    >
      <IconColumn notification={n} typeConfig={typeConfig} pendingPayment={pendingPayment} compact />
      <TextColumn
        notification={n}
        labelConfig={labelConfig}
        pendingPayment={pendingPayment}
        appStatusByAppId={appStatusByAppId}
        showUnread={true}
      />
    </div>
  );
}

interface IconColumnProps {
  notification: Notification;
  typeConfig: { icon: React.ElementType; bg: string; color: string };
  pendingPayment: boolean;
  compact?: boolean;
}

function IconColumn({ notification: n, typeConfig, pendingPayment, compact }: IconColumnProps) {
  const containerClass = compact
    ? "w-8 h-8 sm:w-10 sm:h-10"
    : "w-9 h-9 sm:w-11 sm:h-11";

  return (
    <div className={`${containerClass} rounded-full flex items-center justify-center flex-shrink-0 ${pendingPayment || typeConfig.icon === MessageSquare ? "" : typeConfig.bg}`}>
      {pendingPayment ? (
        <Image src="/warning2.png" alt="Warning" width={60} height={60} className="object-contain" />
      ) : typeConfig.icon === MessageSquare ? (
        <Image src="/messagegreen.png" alt="" width={60} height={60} className="object-contain" />
      ) : (
        <typeConfig.icon className={`w-5 h-5 ${typeConfig.color}`} strokeWidth={1.8} />
      )}
    </div>
  );
}

interface TextColumnProps {
  notification: Notification;
  labelConfig: { label: string; color: string };
  pendingPayment: boolean;
  appStatusByAppId: Map<string, string>;
  showUnread?: boolean;
}

function TextColumn({ notification: n, labelConfig, pendingPayment, appStatusByAppId, showUnread }: TextColumnProps) {
  const message = NotificationDisplayHelper.getDisplayMessage(n, appStatusByAppId);

  return (
    <div className="flex-1 min-w-0">
      <div className="flex items-start justify-between gap-2">
        <div>
          <span
            className={`text-xs font-semibold ${pendingPayment ? "" : labelConfig.color}`}
            style={pendingPayment ? { color: "#d98b34" } : undefined}
          >
            {labelConfig.label}
          </span>
          <p className="font-bold text-gray-900 text-base mt-0.5">{message}</p>
          {(n as any).reference_no && (
            <p className="text-xs text-gray-500 mt-0.5">
              Reference No. <span className="font-semibold text-gray-700">{(n as any).reference_no}</span>
            </p>
          )}
          <p className="text-xs text-gray-400 mt-0.5">
            {NotificationDisplayHelper.formatDateTime(n.created_at)}
          </p>
        </div>
        {showUnread && !n.is_read && (
          <div className="w-2.5 h-2.5 bg-red-500 rounded-full flex-shrink-0 mt-1.5" />
        )}
      </div>
    </div>
  );
}
