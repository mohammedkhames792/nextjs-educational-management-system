"use client";

import { MapPin } from "lucide-react";
import { DAYS } from "@/constants";
import { useIndex } from "@/hooks/useIndex";
import { cn, formatTime } from "@/lib/utils";
import type { TimetableEntry } from "@/types";

const PALETTE = ["#4f46e5", "#0ea5e9", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6", "#14b8a6", "#ef4444", "#64748b"];
export const subjectColor = (id: string) => PALETTE[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % PALETTE.length];

interface Props {
  entries: TimetableEntry[];
  /** which secondary line to show */
  show: "class" | "teacher" | "both";
  onSelect?: (e: TimetableEntry) => void;
  /** only render these day values (defaults to Mon–Fri) */
  days?: number[];
}

export function WeeklyGrid({ entries, show, onSelect, days }: Props) {
  const idx = useIndex();
  const today = new Date().getDay();
  const cols = DAYS.filter((d) => !days || days.includes(d.value));
  return (
    <div className={cn("grid gap-3", cols.length > 1 ? "md:grid-cols-5" : "")}>
      {cols.map((d) => {
        const list = entries.filter((e) => e.day === d.value).sort((a, b) => a.startTime.localeCompare(b.startTime));
        return (
          <div key={d.value} className="min-w-0">
            <div className={cn("mb-2 flex items-center justify-between rounded-lg px-3 py-1.5 text-xs font-semibold uppercase tracking-wide", d.value === today ? "bg-primary text-white" : "bg-surface2 text-muted")}>
              <span>{d.label}</span>
              <span className="font-normal opacity-80">{list.length} lesson(s)</span>
            </div>
            <div className="space-y-2">
              {list.map((e) => {
                const subject = idx.subjects.get(e.subjectId);
                const cls = idx.classes.get(e.classId);
                const teacher = idx.teachers.get(e.teacherId);
                const body = (
                  <>
                    <p className="text-[11px] font-medium text-muted">
                      {formatTime(e.startTime)} – {formatTime(e.endTime)}
                    </p>
                    <p className="truncate text-sm font-semibold">{subject?.name ?? "Subject"}</p>
                    <p className="truncate text-xs text-muted">
                      {(show === "class" || show === "both") && `Class ${cls?.name ?? "—"}`}
                      {show === "both" && " · "}
                      {(show === "teacher" || show === "both") && (teacher?.fullName ?? "—")}
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-muted">
                      <MapPin className="h-3 w-3" />
                      {e.room}
                    </p>
                  </>
                );
                const cls2 = "block w-full rounded-lg border border-line bg-surface p-2.5 text-left shadow-[var(--shadow)] transition";
                const style = { borderLeft: `4px solid ${subjectColor(e.subjectId)}` };
                return onSelect ? (
                  <button key={e.id} onClick={() => onSelect(e)} className={cn(cls2, "hover:-translate-y-0.5 hover:shadow-md")} style={style}>
                    {body}
                  </button>
                ) : (
                  <div key={e.id} className={cls2} style={style}>
                    {body}
                  </div>
                );
              })}
              {!list.length && <p className="rounded-lg border border-dashed border-line px-3 py-4 text-center text-xs text-muted">No lessons</p>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

