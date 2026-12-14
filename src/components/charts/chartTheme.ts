import type { CSSProperties } from "react";

export const CHART_COLORS = ["#4f46e5", "#0ea5e9", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6", "#14b8a6", "#ef4444"];

export const STATUS_COLORS: Record<string, string> = {
  Present: "#10b981",
  Absent: "#ef4444",
  Late: "#f59e0b",
  Excused: "#0ea5e9",
};

export const axisProps = {
  tick: { fill: "var(--muted)", fontSize: 12 },
  axisLine: { stroke: "var(--line)" },
  tickLine: false,
} as const;

export const gridProps = { stroke: "var(--line)", strokeDasharray: "3 3", vertical: false } as const;

export const tooltipStyle: CSSProperties = {
  background: "var(--surface)",
  border: "1px solid var(--line)",
  borderRadius: 12,
  color: "var(--ink)",
  fontSize: 12,
  boxShadow: "0 8px 24px rgb(0 0 0 / 0.12)",
};

