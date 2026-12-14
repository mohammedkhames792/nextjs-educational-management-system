"use client";

import { subDays } from "date-fns";
import { Download, Pencil } from "lucide-react";
import { useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, Pie, PieChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, ChartCard, CardHeader } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { DateField } from "@/components/ui/DateField";
import { FilterSelect, SearchInput, Toolbar } from "@/components/ui/Misc";
import { STATUS_COLORS, axisProps, gridProps, tooltipStyle } from "@/components/charts/chartTheme";
import { ATTENDANCE_STATUSES } from "@/constants";
import { useIndex } from "@/hooks/useIndex";
import { useScope } from "@/hooks/useScope";
import { downloadCsv } from "@/lib/csv";
import { attendanceStats } from "@/lib/selectors";
import { fmtDate, todayStr, toDateStr } from "@/lib/utils";
import { useAttendanceStore } from "@/stores/attendanceStore";
import type { AttendanceRecord } from "@/types";

interface SummaryRow {
  id: string;
  name: string;
  total: number;
  Present: number;
  Absent: number;
  Late: number;
  Excused: number;
  rate: number;
}

export function AttendanceHistory({ onEdit, studentOnly }: { onEdit?: (classId: string, date: string) => void; studentOnly?: string }) {
  const idx = useIndex();
  const scope = useScope();
  const all = useAttendanceStore((s) => s.items);
  const [classId, setClassId] = useState("all");
  const [from, setFrom] = useState(toDateStr(subDays(new Date(), 29)));
  const [to, setTo] = useState(todayStr());
  const [status, setStatus] = useState("all");
  const [q, setQ] = useState("");

  const classes = useMemo(() => Array.from(idx.classes.values()).filter((c) => scope.canSeeClass(c.id)), [idx.classes, scope]);
  const records = useMemo(() => {
    const term = q.trim().toLowerCase();
    return all.filter(
      (r) =>
        scope.canSeeClass(r.classId) &&
        (!studentOnly || r.studentId === studentOnly) &&
        (classId === "all" || r.classId === classId) &&
        r.date >= from &&
        r.date <= to &&
        (status === "all" || r.status === status) &&
        (!term || (idx.students.get(r.studentId)?.fullName.toLowerCase().includes(term) ?? false)),
    );
  }, [all, scope, studentOnly, classId, from, to, status, q, idx.students]);

  const summary = useMemo<SummaryRow[]>(() => {
    const base = all.filter((r) => scope.canSeeClass(r.classId) && (!studentOnly || r.studentId === studentOnly) && (classId === "all" || r.classId === classId) && r.date >= from && r.date <= to);
    const key = (r: AttendanceRecord) => (classId === "all" ? r.classId : r.studentId);
    const groups = new Map<string, AttendanceRecord[]>();
    base.forEach((r) => groups.set(key(r), [...(groups.get(key(r)) ?? []), r]));
    return Array.from(groups).map(([id, list]) => ({
      id,
      name: classId === "all" ? `Class ${idx.classes.get(id)?.name ?? "?"}` : (idx.students.get(id)?.fullName ?? "Unknown"),
      ...attendanceStats(list),
    }));
  }, [all, scope, studentOnly, classId, from, to, idx]);

  const daily = useMemo(() => {
    const by = new Map<string, AttendanceRecord[]>();
    records.forEach((r) => by.set(r.date, [...(by.get(r.date) ?? []), r]));
    return Array.from(by)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, list]) => ({ date: fmtDate(date, "MMM d"), rate: attendanceStats(list).rate }));
  }, [records]);
  const dist = useMemo(() => {
    const s = attendanceStats(records);
    return ATTENDANCE_STATUSES.map((st) => ({ name: st, value: s[st] })).filter((d) => d.value > 0);
  }, [records]);
  const overall = attendanceStats(records);

  const summaryCols: Column<SummaryRow>[] = [
    { key: "name", header: classId === "all" ? "Class" : "Student", sortValue: (r) => r.name, cell: (r) => <span className="font-medium">{r.name}</span> },
    { key: "p", header: "Present", sortValue: (r) => r.Present, cell: (r) => r.Present },
    { key: "a", header: "Absent", sortValue: (r) => r.Absent, cell: (r) => r.Absent },
    { key: "l", header: "Late", sortValue: (r) => r.Late, cell: (r) => r.Late },
    { key: "e", header: "Excused", sortValue: (r) => r.Excused, cell: (r) => r.Excused },
    { key: "rate", header: "Rate", sortValue: (r) => r.rate, cell: (r) => <span className={r.rate < 85 ? "font-semibold text-danger-ink" : "font-semibold text-success-ink"}>{r.rate}%</span> },
  ];
  const recordCols: Column<AttendanceRecord>[] = [
    { key: "date", header: "Date", sortValue: (r) => r.date, cell: (r) => fmtDate(r.date, "EEE, MMM d, yyyy") },
    ...(studentOnly ? [] : [{ key: "student", header: "Student", sortValue: (r: AttendanceRecord) => idx.students.get(r.studentId)?.fullName ?? "", cell: (r: AttendanceRecord) => <span className="font-medium">{idx.students.get(r.studentId)?.fullName ?? "—"}</span> }]),
    { key: "class", header: "Class", cell: (r) => `Class ${idx.classes.get(r.classId)?.name ?? "—"}` },
    { key: "status", header: "Status", sortValue: (r) => r.status, cell: (r) => <StatusBadge status={r.status} /> },
    { key: "note", header: "Note", cell: (r) => r.note || "—", hideOnMobile: true },
    ...(onEdit ? [{ key: "actions", header: "", align: "right" as const, cell: (r: AttendanceRecord) => <Button size="sm" variant="ghost" onClick={() => onEdit(r.classId, r.date)}><Pencil className="h-3.5 w-3.5" /> Edit day</Button> }] : []),
  ];

  const exportCsv = () =>
    downloadCsv("attendance-history", [
      ["Date", "Student", "Class", "Status", "Note"],
      ...records.map((r) => [r.date, idx.students.get(r.studentId)?.fullName, idx.classes.get(r.classId)?.name, r.status, r.note]),
    ]);

  return (
    <div className="space-y-5">
      <Card>
        <Toolbar>
          {!studentOnly && <FilterSelect value={classId} onChange={setClassId} allLabel="All classes" options={classes.map((c) => ({ value: c.id, label: `Class ${c.name}` }))} />}
          <div className="flex items-center gap-2">
            <div className="w-40"><DateField value={from} onChange={setFrom} max={to} placeholder="From" /></div>
            <span className="text-xs text-muted">to</span>
            <div className="w-40"><DateField value={to} onChange={setTo} min={from} max={todayStr()} placeholder="To" /></div>
          </div>
          <FilterSelect value={status} onChange={setStatus} allLabel="All statuses" options={ATTENDANCE_STATUSES.map((s) => ({ value: s, label: s }))} />
          {!studentOnly && <SearchInput value={q} onChange={setQ} placeholder="Search student…" className="sm:w-52" />}
          <Button variant="outline" className="sm:ml-auto" onClick={exportCsv}><Download className="h-4 w-4" /> CSV</Button>
        </Toolbar>
        <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-5">
          {[["Attendance rate", `${overall.rate}%`], ["Present", overall.Present], ["Absent", overall.Absent], ["Late", overall.Late], ["Excused", overall.Excused]].map(([k, v]) => (
            <div key={k as string} className="rounded-xl bg-surface2 px-4 py-3"><p className="text-xs text-muted">{k}</p><p className="mt-0.5 text-lg font-semibold">{v}</p></div>
          ))}
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-3">
        <ChartCard title="Daily attendance rate" description="Present + late as % of records" className="lg:col-span-2">
          <div className="h-64">
            {daily.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={daily}>
                  <CartesianGrid {...gridProps} />
                  <XAxis dataKey="date" {...axisProps} />
                  <YAxis domain={[0, 100]} unit="%" {...axisProps} width={44} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Line type="monotone" dataKey="rate" name="Rate %" stroke="#4f46e5" strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : <p className="grid h-full place-items-center text-sm text-muted">No data in this range</p>}
          </div>
        </ChartCard>
        <ChartCard title="Status distribution">
          <div className="h-64">
            {dist.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={dist} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3}>
                    {dist.map((d) => <Cell key={d.name} fill={STATUS_COLORS[d.name]} />)}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
            ) : <p className="grid h-full place-items-center text-sm text-muted">No data</p>}
          </div>
          <div className="flex flex-wrap justify-center gap-3 text-xs">
            {ATTENDANCE_STATUSES.map((s) => <span key={s} className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-full" style={{ background: STATUS_COLORS[s] }} />{s}</span>)}
          </div>
        </ChartCard>
      </div>

      {!studentOnly && (
        <Card>
          <CardHeader title={classId === "all" ? "Class attendance summary" : "Student attendance summary"} />
          <DataTable data={summary} columns={summaryCols} rowKey={(r) => r.id} pageSize={8} defaultSort={{ key: "rate", dir: "asc" }} emptyTitle="No attendance data" />
        </Card>
      )}
      <Card>
        <CardHeader title="Attendance records" description={`${records.length} record(s)`} />
        <DataTable data={records} columns={recordCols} rowKey={(r) => r.id} defaultSort={{ key: "date", dir: "desc" }} emptyTitle="No records match" />
      </Card>
    </div>
  );
}


