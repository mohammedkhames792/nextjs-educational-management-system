"use client";

import { addMonths, subMonths } from "date-fns";
import { BarChart3, BookOpen, CalendarCheck, Download, GraduationCap, School, Users, Wallet, type LucideIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { DateField } from "@/components/ui/DateField";
import { FilterSelect, PageHeader, Toolbar } from "@/components/ui/Misc";
import { downloadCsv } from "@/lib/csv";
import { cn, toDateStr } from "@/lib/utils";
import { useAssignmentsStore, useSubmissionsStore } from "@/stores/assignmentsStore";
import { useAttendanceStore } from "@/stores/attendanceStore";
import { useClassesStore } from "@/stores/classesStore";
import { useCoursesStore } from "@/stores/coursesStore";
import { useExamsStore } from "@/stores/examsStore";
import { useFeesStore } from "@/stores/feesStore";
import { useGradesStore } from "@/stores/gradesStore";
import { useStudentsStore } from "@/stores/studentsStore";
import { useSubjectsStore } from "@/stores/subjectsStore";
import { useTeachersStore } from "@/stores/teachersStore";
import { useTimetableStore } from "@/stores/timetableStore";
import { buildReport, type ReportKind } from "./reportBuilders";
import { ReportChart } from "./ReportChart";

const KINDS: { id: ReportKind; label: string; icon: LucideIcon; subject: boolean }[] = [
  { id: "enrollment", label: "Enrollment", icon: Users, subject: false },
  { id: "attendance", label: "Attendance", icon: CalendarCheck, subject: false },
  { id: "academic", label: "Academic performance", icon: BarChart3, subject: true },
  { id: "teachers", label: "Teachers", icon: GraduationCap, subject: true },
  { id: "classes", label: "Class performance", icon: School, subject: false },
  { id: "courses", label: "Course enrollment", icon: BookOpen, subject: true },
  { id: "fees", label: "Fee collection", icon: Wallet, subject: false },
];

export function ReportsPage() {
  const students = useStudentsStore((s) => s.items);
  const teachers = useTeachersStore((s) => s.items);
  const classes = useClassesStore((s) => s.items);
  const subjects = useSubjectsStore((s) => s.items);
  const courses = useCoursesStore((s) => s.items);
  const attendance = useAttendanceStore((s) => s.items);
  const exams = useExamsStore((s) => s.items);
  const grades = useGradesStore((s) => s.items);
  const assignments = useAssignmentsStore((s) => s.items);
  const submissions = useSubmissionsStore((s) => s.items);
  const timetable = useTimetableStore((s) => s.items);
  const fees = useFeesStore((s) => s.items);

  const [kind, setKind] = useState<ReportKind>("enrollment");
  const [from, setFrom] = useState(toDateStr(subMonths(new Date(), 11)));
  const [to, setTo] = useState(toDateStr(addMonths(new Date(), 2)));
  const [classId, setClassId] = useState("all");
  const [subjectId, setSubjectId] = useState("all");
  const meta = KINDS.find((k) => k.id === kind)!;

  const report = useMemo(
    () => buildReport(kind, { students, teachers, classes, subjects, courses, attendance, exams, grades, assignments, submissions, timetable, fees }, { from, to, classId, subjectId: meta.subject ? subjectId : "all" }),
    [kind, students, teachers, classes, subjects, courses, attendance, exams, grades, assignments, submissions, timetable, fees, from, to, classId, subjectId, meta.subject],
  );

  type Row = (string | number)[];
  const columns: Column<Row>[] = report.headers.map((h, i) => ({
    key: String(i),
    header: h,
    sortValue: (r) => (typeof r[i] === "number" ? r[i] : String(r[i])),
    cell: (r) => (typeof r[i] === "number" ? Number(r[i]).toLocaleString() : r[i]),
    align: i > 0 && report.rows.length > 0 && typeof report.rows[0][i] === "number" ? ("right" as const) : undefined,
  }));

  const exportCsv = () => {
    downloadCsv(`${kind}-report`, [report.headers, ...report.rows]);
    toast.success(`${meta.label} report exported`);
  };

  return (
    <>
      <PageHeader title="Reports & analytics" description="Every report is generated live from the same application data." actions={<Button onClick={exportCsv}><Download className="h-4 w-4" /> Export CSV</Button>} />
      <div className="scroll-thin mb-4 flex gap-2 overflow-x-auto pb-1">
        {KINDS.map((k) => (
          <button key={k.id} onClick={() => setKind(k.id)} className={cn("inline-flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition", kind === k.id ? "border-primary bg-primary text-white shadow-sm" : "border-line bg-surface text-muted hover:text-ink")}>
            <k.icon className="h-4 w-4" /> {k.label}
          </button>
        ))}
      </div>
      <Card className="mb-5">
        <Toolbar>
          <div className="flex items-center gap-2">
            <div className="w-40"><DateField value={from} onChange={setFrom} max={to} placeholder="From" /></div>
            <span className="text-xs text-muted">to</span>
            <div className="w-40"><DateField value={to} onChange={setTo} min={from} placeholder="To" /></div>
          </div>
          <FilterSelect value={classId} onChange={setClassId} allLabel="All classes" options={classes.map((c) => ({ value: c.id, label: `Class ${c.name}` }))} />
          <FilterSelect value={meta.subject ? subjectId : "all"} onChange={setSubjectId} allLabel="All subjects" options={subjects.map((s) => ({ value: s.id, label: s.name }))} className={cn(!meta.subject && "pointer-events-none opacity-50")} />
          {!meta.subject && <span className="text-xs text-muted">Subject filter applies to academic, teacher and course reports.</span>}
        </Toolbar>
        <div className="grid grid-cols-2 gap-3 p-4 lg:grid-cols-4">
          {report.stats.map((s) => (
            <div key={s.label} className="rounded-xl bg-surface2 px-4 py-3"><p className="text-xs text-muted">{s.label}</p><p className="mt-0.5 truncate text-xl font-semibold">{s.value}</p></div>
          ))}
        </div>
      </Card>
      <div className="mb-5 grid gap-5 lg:grid-cols-2">{report.charts.map((c) => <ReportChart key={c.title} spec={c} />)}</div>
      <Card>
        <CardHeader title={`${meta.label} report`} description={`${report.rows.length} row(s)`} action={<Button variant="outline" size="sm" onClick={exportCsv}><Download className="h-3.5 w-3.5" /> CSV</Button>} />
        <DataTable data={report.rows} columns={columns} rowKey={(r) => String(r[0]) + String(r[1])} pageSize={12} emptyTitle="No data for the selected filters" />
      </Card>
    </>
  );
}

