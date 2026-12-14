"use client";

import { parseISO } from "date-fns";
import { useMemo } from "react";
import { DayPicker } from "react-day-picker";
import { Card, CardHeader } from "@/components/ui/Card";
import { PageHeader, ProgressBar } from "@/components/ui/Misc";
import { STATUS_COLORS } from "@/components/charts/chartTheme";
import { ATTENDANCE_STATUSES } from "@/constants";
import { attendanceStats } from "@/lib/selectors";
import { useAttendanceStore } from "@/stores/attendanceStore";
import { AttendanceHistory } from "./AttendanceHistory";

export function StudentAttendance({ studentId }: { studentId: string }) {
  const all = useAttendanceStore((s) => s.items);
  const records = useMemo(() => all.filter((r) => r.studentId === studentId), [all, studentId]);
  const stats = attendanceStats(records);
  const modifiers = useMemo(
    () => Object.fromEntries(ATTENDANCE_STATUSES.map((st) => [st, records.filter((r) => r.status === st).map((r) => parseISO(r.date))])),
    [records],
  );
  const modifiersStyles = Object.fromEntries(ATTENDANCE_STATUSES.map((st) => [st, { backgroundColor: STATUS_COLORS[st], color: "#fff", borderRadius: 8 }]));
  return (
    <>
      <PageHeader title="My Attendance" description="Your attendance record and history." />
      <div className="mb-5 grid gap-5 lg:grid-cols-3">
        <Card className="p-5">
          <p className="text-xs uppercase tracking-wide text-muted">Overall attendance</p>
          <p className="mt-2 text-4xl font-semibold">{stats.rate}%</p>
          <div className="mt-3"><ProgressBar value={stats.rate} tone={stats.rate >= 90 ? "success" : stats.rate >= 80 ? "warning" : "danger"} /></div>
          <p className="mt-3 text-xs text-muted">{stats.Present} present · {stats.Late} late · {stats.Absent} absent · {stats.Excused} excused of {stats.total} days</p>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title="Calendar" description="Days are coloured by attendance status" />
          <div className="flex flex-col items-center gap-3 p-4 sm:flex-row sm:items-start sm:justify-around">
            <DayPicker mode="single" modifiers={modifiers} modifiersStyles={modifiersStyles} weekStartsOn={1} />
            <ul className="space-y-2 text-sm">
              {ATTENDANCE_STATUSES.map((s) => <li key={s} className="flex items-center gap-2"><i className="h-3 w-3 rounded" style={{ background: STATUS_COLORS[s] }} />{s}</li>)}
            </ul>
          </div>
        </Card>
      </div>
      <AttendanceHistory studentOnly={studentId} />
    </>
  );
}

