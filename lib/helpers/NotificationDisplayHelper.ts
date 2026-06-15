import { AlertTriangle, MessageSquare, FileCheck, type LucideIcon } from "lucide-react";
import type { Notification } from "@/lib/types";

export interface IconConfig {
  icon: React.ElementType;
  bg: string;
  color: string;
}

export interface LabelConfig {
  label: string;
  color: string;
}

const PENDING_PAYMENT_OVERRIDE = "Your application has a pending payment and issued an Order of Payment";
const ONGOING_EVAL_OVERRIDE = "Your application has been paid and is under evaluation";

const NOTIF_ICONS: Record<string, IconConfig> = {
  application_update: { icon: MessageSquare, bg: "bg-green-100", color: "text-green-600" },
  payment_reminder:   { icon: AlertTriangle, bg: "bg-orange-100", color: "text-orange-500" },
  result_ready:       { icon: FileCheck,     bg: "bg-blue-100",   color: "text-blue-600" },
  default:            { icon: MessageSquare, bg: "bg-blue-100",   color: "text-blue-500" },
};

const NOTIF_LABELS: Record<string, LabelConfig> = {
  application_update: { label: "Application Update", color: "text-green-600" },
  payment_reminder:   { label: "Payment Reminder",   color: "text-orange-500" },
  result_ready:       { label: "Result Ready",        color: "text-blue-600" },
  default:            { label: "New Message",         color: "text-blue-500" },
};

export class NotificationDisplayHelper {
  static getIconConfig(type: string): IconConfig {
    return NOTIF_ICONS[type] ?? NOTIF_ICONS.default;
  }

  static getLabelConfig(type: string): LabelConfig {
    return NOTIF_LABELS[type] ?? NOTIF_LABELS.default;
  }

  static hasForPaymentStatus(notification: Notification, appStatusByAppId: Map<string, string>): boolean {
    return !!(notification.application_id && appStatusByAppId.get(notification.application_id) === "For Payment");
  }

  static hasPendingPaymentMessage(notification: Notification): boolean {
    return notification.message?.includes("pending payment") ?? false;
  }

  static isPendingPayment(notification: Notification, appStatusByAppId: Map<string, string>): boolean {
    return this.hasForPaymentStatus(notification, appStatusByAppId) || this.hasPendingPaymentMessage(notification);
  }

  static hasOngoingEvalStatus(notification: Notification, appStatusByAppId: Map<string, string>): boolean {
    return !!(notification.application_id && appStatusByAppId.get(notification.application_id) === "Ongoing Evaluation");
  }

  static getDisplayMessage(notification: Notification, appStatusByAppId: Map<string, string>): string {
    if (this.isPendingPayment(notification, appStatusByAppId)) return PENDING_PAYMENT_OVERRIDE;
    if (this.hasOngoingEvalStatus(notification, appStatusByAppId)) return ONGOING_EVAL_OVERRIDE;
    return notification.message || notification.title;
  }

  static formatDateTime(iso: string): string {
    const date = new Date(iso);
    const dateStr = date.toLocaleDateString("en-PH", {
      month: "long", day: "numeric", year: "numeric",
    });
    const timeStr = date.toLocaleTimeString("en-PH", {
      hour: "2-digit", minute: "2-digit",
    });
    return `${dateStr} ${timeStr}`;
  }

  static formatDateOnly(iso: string): string {
    return new Date(iso).toLocaleDateString("en-PH", {
      month: "long", day: "numeric", year: "numeric",
      hour: "2-digit", minute: "2-digit",
    });
  }
}
