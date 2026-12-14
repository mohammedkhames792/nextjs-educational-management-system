import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type Tone = "success" | "warning" | "danger" | "info" | "neutral" | "primary";

const tones: Record<Tone, string> = {
  success: "bg-success-soft text-success-ink",
  warning: "bg-warning-soft text-warning-ink",
  danger: "bg-danger-soft text-danger-ink",
  info: "bg-info-soft text-info-ink",
  primary: "bg-primary-soft text-primary",
  neutral: "bg-surface2 text-muted",
};

export function Badge({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium", tones[tone], className)}>
      {children}
    </span>
  );
}

const STATUS_TONES: Record<string, Tone> = {
  Active: "success",
  Inactive: "neutral",
  Graduated: "info",
  Suspended: "danger",
  "Full-time": "success",
  "Part-time": "info",
  Contract: "warning",
  "On Leave": "neutral",
  Upcoming: "info",
  Completed: "success",
  Archived: "neutral",
  Present: "success",
  Absent: "danger",
  Late: "warning",
  Excused: "info",
  Scheduled: "info",
  Cancelled: "danger",
  Draft: "neutral",
  Published: "primary",
  Submitted: "info",
  Overdue: "danger",
  Graded: "success",
  Paid: "success",
  "Partially Paid": "warning",
  Pending: "neutral",
  Pass: "success",
  Fail: "danger",
};

export function StatusBadge({ status }: { status: string }) {
  return <Badge tone={STATUS_TONES[status] ?? "neutral"}>{status}</Badge>;
}

