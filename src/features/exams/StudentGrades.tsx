"use client";

import { Calendar } from "lucide-react";
import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { StatusBadge } from "@/components/ui/Badge";
import { Card, CardHeader, ChartCard } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { GradeBadge } from "@/components/ui/GradeBadge";
import { PageHeader } from "@/components/ui/Misc";
import { CHART_COLORS, axisProps, gridProps, tooltipStyle } from "@/components/charts/chartTheme";
import { useIndex } from "@/hooks/useIndex";
import { letterGrade, resultFor } from "@/lib/grading";
import { avg, fmtDate, todayStr } from "@/lib/utils";
import { useExamsStore } from "@/stores/examsStore";
import { useGradesStore } from "@/stores/gradesStore";

export function StudentGrades({ studentId }: { studentId: string }) {
  const idx = useIndex();
  const grades = useGradesStore((s) => s.items);
  const exams = useExamsStore((s) => s.items);
  const student = idx.students.get(studentId);

  const rows = useMemo(
    () => grades.filter((g) => g.studentId === studentId).flatMap((g) => { const exam = idx.exams.get(g.examId); return exam ? [{ id: g.id, g, exam, r: resultFor(g, exam) }] : []; }),
    [grades, studentId, idx.exams],
  );
  type Row = (typeof rows)[number];
  const upcoming = exams.filter((e) => e.classId === student?.classId && e.status === "Scheduled" && e.date >= todayStr()).sort((a, b) => a.date.localeCompare(b.date));
  const average = Math.round(avg(rows.map((r) => r.r.percentage)) * 10) / 10;
  const bySubject = useMemo(() => {
    const m = new Map<string, number[]>();
    rows.forEach((r) => m.set(r.exam.subjectId, [...(m.get(r.exam.subjectId) ?? []), r.r.percentage]));
    return Array.from(m).map(([id, v]) => ({ subject: idx.subjects.get(id)?.name ?? "?", avg: Math.round(avg(v)) }));
  }, [rows, idx.subjects]);

  const cols: Column<Row>[] = [
    { key: "exam", header: "Exam", sortValue: (r) => r.exam.name, cell: (r) => <span className="font-medium">{r.exam.name}</span> },
    { key: "subject", header: "Subject", cell: (r) => idx.subjects.get(r.exam.subjectId)?.name ?? "—" },
    { key: "date", header: "Date", sortValue: (r) => r.exam.date, cell: (r) => fmtDate(r.exam.date), hideOnMobile: true },
    { key: "score", header: "Score", sortValue: (r) => r.g.score, cell: (r) => `${r.g.score} / ${r.exam.maxScore}` },
    { key: "pct", header: "%", sortValue: (r) => r.r.percentage, cell: (r) => `${r.r.percentage}%` },
    { key: "letter", header: "Grade", cell: (r) => <GradeBadge letter={r.r.letter} /> },
    { key: "result", header: "Result", cell: (r) => <StatusBadge status={r.r.passed ? "Pass" : "Fail"} /> },
    { key: "remarks", header: "Remarks", cell: (r) => r.g.remarks || "—", hideOnMobile: true },
  ];

  return (
    <>
      <PageHeader title="My Grades" description="Exam results and academic performance." />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[["Average", rows.length ? `${average}%` : "—"], ["Overall grade", rows.length ? letterGrade(average) : "—"], ["Exams taken", rows.length], ["Passed", `${rows.filter((r) => r.r.passed).length} / ${rows.length}`]].map(([k, v]) => (
          <Card key={k as string} className="p-4"><p className="text-xs text-muted">{k}</p><p className="mt-1 text-2xl font-semibold">{v}</p></Card>
        ))}
      </div>
      <div className="mb-5 grid gap-5 lg:grid-cols-3">
        <ChartCard title="Average by subject" className="lg:col-span-2">
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bySubject}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="subject" {...axisProps} interval={0} tick={{ fill: "var(--muted)", fontSize: 10 }} />
                <YAxis domain={[0, 100]} unit="%" {...axisProps} width={44} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--surface2)" }} />
                <Bar dataKey="avg" name="Average %" radius={[6, 6, 0, 0]}>{bySubject.map((d, i) => <Cell key={d.subject} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}</Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
        <Card>
          <CardHeader title="Upcoming exams" />
          <ul className="divide-y divide-line">
            {upcoming.map((e) => (
              <li key={e.id} className="flex items-center gap-3 px-5 py-3">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-warning-soft text-warning-ink"><Calendar className="h-4 w-4" /></span>
                <div className="min-w-0"><p className="truncate text-sm font-medium">{e.name}</p><p className="text-xs text-muted">{fmtDate(e.date, "EEE, MMM d")} · {e.maxScore} marks</p></div>
              </li>
            ))}
            {!upcoming.length && <li className="px-5 py-8 text-center text-sm text-muted">No upcoming exams</li>}
          </ul>
        </Card>
      </div>
      <Card>
        <CardHeader title="Results" />
        <DataTable data={rows} columns={cols} rowKey={(r) => r.id} defaultSort={{ key: "date", dir: "desc" }} emptyTitle="No results yet" />
      </Card>
    </>
  );
}

