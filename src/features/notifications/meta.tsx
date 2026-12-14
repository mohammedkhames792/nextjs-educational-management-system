import { Bell, CalendarCheck, ClipboardList, FileText, GraduationCap, Medal, Wallet, type LucideIcon } from "lucide-react";
import type { NotificationCategory } from "@/types";

export const CATEGORY_META: Record<NotificationCategory, { icon: LucideIcon; tone: string }> = {
  Enrollment: { icon: GraduationCap, tone: "bg-primary-soft text-primary" },
  Assignment: { icon: ClipboardList, tone: "bg-info-soft text-info-ink" },
  Exam: { icon: FileText, tone: "bg-warning-soft text-warning-ink" },
  Grade: { icon: Medal, tone: "bg-success-soft text-success-ink" },
  Attendance: { icon: CalendarCheck, tone: "bg-danger-soft text-danger-ink" },
  Payment: { icon: Wallet, tone: "bg-success-soft text-success-ink" },
  System: { icon: Bell, tone: "bg-surface2 text-muted" },
};

export const NOTIFICATION_CATEGORIES = Object.keys(CATEGORY_META) as NotificationCategory[];

