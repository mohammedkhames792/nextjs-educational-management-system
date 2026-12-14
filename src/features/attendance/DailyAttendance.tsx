"use client";

import { Check, CheckCheck, Save } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Avatar, EmptyState } from "@/components/ui/Misc";
import { ATTENDANCE_STATUSES } from "@/constants";
import { attendanceStats } from "@/lib/selectors";
import { cn, fmtDate } from "@/lib/utils";
import { saveAttendance, type AttendanceEntry } from "@/services/attendanceService";
import { useAttendanceStore } from "@/stores/attendanceStore";
import { useStudentsStore } from "@/stores/studentsStore";
import type { AttendanceStatus } from "@/types";

const ACTIVE_CLS: Record<AttendanceStatus, string> = {
  Present: "bg-success text-white border-success",
  Absent: "bg-danger text-white border-danger",
  Late: "bg-warning text-white border-warning",
  Excused: "bg-info text-white border-info",
};

export function DailyAttendance({ classId, date }: { classId: string; date: string }) {
  const students = useStudentsStore((s) => s.items);
  const records = useAttendanceStore((s) => s.items);
  const roster = useMemo(() => students.filter((s) => s.classId === classId && s.status !== "Inactive" && s.status !== "Graduated"), [students, classId]);
  const existing = useMemo(() => new Map(records.filter((r) => r.classId === classId && r.date === date).map((r) => [r.studentId, r])), [records, classId, date]);
  const overall = useMemo(() => {
    const by = new Map<string, typeof records>();
    records.filter((r) => r.classId === classId).forEach((r) => by.set(r.studentId, [...(by.get(r.studentId) ?? []), r]));
    return new Map(Array.from(by).map(([id, list]) => [id, attendanceStats(list).rate]));
  }, [records, classId]);

  const [marks, setMarks] = useState<Record<string, AttendanceEntry>>(() =>
    Object.fromEntries(roster.map((s) => [s.id, { studentId: s.id, status: existing.get(s.id)?.status ?? "Present", note: existing.get(s.id)?.note ?? "" }])),
  );
  const [saving, setSaving] = useState(false);
  const recorded = existing.size > 0;
  const counts = ATTENDANCE_STATUSES.map((st) => ({ st, n: roster.filter((s) => (marks[s.id]?.status ?? "Present") === st).length }));

  const setStatus = (id: string, status: AttendanceStatus) => setMarks((m) => ({ ...m, [id]: { ...(m[id] ?? { studentId: id, note: "" }), status } }));
  const setNote = (id: string, note: string) => setMarks((m) => ({ ...m, [id]: { ...(m[id] ?? { studentId: id, status: "Present" }), note } }));
  const bulk = (status: AttendanceStatus) => setMarks(Object.fromEntries(roster.map((s) => [s.id, { studentId: s.id, status, note: marks[s.id]?.note ?? "" }])));

  const save = () => {
    setSaving(true);
    const res = saveAttendance(classId, date, roster.map((s) => marks[s.id] ?? { studentId: s.id, status: "Present", note: "" }));
    setSaving(false);
    if (!res.ok) return toast.error(res.error);
    toast.success(res.data.updated ? `Attendance updated for ${fmtDate(date)}` : `Attendance recorded for ${fmtDate(date)}`);
  };

  if (!roster.length) return <Card><EmptyState title="No students in this class" text="Assign students to the class first." /></Card>;
  return (
    <Card>
      <CardHeader
        title={`Register · ${fmtDate(date, "EEEE, MMM d, yyyy")}`}
        description={recorded ? "Editing an existing record" : "Not recorded yet"}
        action={recorded ? <Badge tone="success"><Check className="h-3 w-3" /> Recorded</Badge> : <Badge tone="warning">Pending</Badge>}
      />
      <div className="flex flex-wrap items-center gap-2 border-b border-line p-4">
        <span className="mr-1 text-xs font-medium text-muted">Bulk:</span>
        {ATTENDANCE_STATUSES.map((st) => (
          <Button key={st} size="sm" variant="outline" onClick={() => bulk(st)}>
            <CheckCheck className="h-3.5 w-3.5" /> All {st.toLowerCase()}
          </Button>
        ))}
        <div className="ml-auto flex flex-wrap gap-2 text-xs">
          {counts.map(({ st, n }) => (
            <span key={st} className="rounded-full bg-surface2 px-2.5 py-1">{st}: <strong>{n}</strong></span>
          ))}
        </div>
      </div>
      <ul className="divide-y divide-line">
        {roster.map((s) => {
          const m = marks[s.id];
          return (
            <li key={s.id} className="flex flex-col gap-3 px-4 py-3 lg:flex-row lg:items-center">
              <div className="flex min-w-0 items-center gap-3 lg:w-72">
                <Avatar name={s.fullName} src={s.avatarUrl} size={36} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{s.fullName}</p>
                  <p className="text-xs text-muted">{s.code} · overall {overall.has(s.id) ? `${overall.get(s.id)}%` : "—"}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label={`Attendance for ${s.fullName}`}>
                {ATTENDANCE_STATUSES.map((st) => (
                  <button
                    key={st}
                    type="button"
                    aria-pressed={m?.status === st}
                    onClick={() => setStatus(s.id, st)}
                    className={cn("rounded-lg border px-3 py-1.5 text-xs font-medium transition", m?.status === st ? ACTIVE_CLS[st] : "border-line bg-surface text-muted hover:text-ink")}
                  >
                    {st}
                  </button>
                ))}
              </div>
              <input
                value={m?.note ?? ""}
                onChange={(e) => setNote(s.id, e.target.value)}
                placeholder="Note (optional)"
                aria-label={`Note for ${s.fullName}`}
                maxLength={120}
                className="h-9 min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 text-sm outline-none focus:border-primary"
              />
            </li>
          );
        })}
      </ul>
      <div className="flex justify-end border-t border-line p-4">
        <Button onClick={save} loading={saving}>
          <Save className="h-4 w-4" /> {recorded ? "Update attendance" : "Save attendance"}
        </Button>
      </div>
    </Card>
  );
}

