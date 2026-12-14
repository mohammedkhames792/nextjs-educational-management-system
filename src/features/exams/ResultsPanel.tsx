"use client";

import { Download, Pencil } from "lucide-react";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, ChartCard } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { GradeBadge } from "@/components/ui/GradeBadge";
import { FilterSelect, SearchInput, Toolbar } from "@/components/ui/Misc";
import { CHART_COLORS, axisProps, gridProps, tooltipStyle } from "@/components/charts/chartTheme";
import { useIndex } from "@/hooks/useIndex";
import { useScope } from "@/hooks/useScope";
import { downloadCsv } from "@/lib/csv";
import { GRADE_BUCKETS, resultFor } from "@/lib/grading";
import { avg, fmtDate } from "@/lib/utils";
import { useGradesStore } from "@/stores/gradesStore";
import type { Exam } from "@/types";

export function ResultsPanel({ onEditGrades, canManage }: { onEditGrades: (exam: Exam) => void; canManage: (exam: Exam) => boolean }) {
  const idx = useIndex();
  const scope = useScope();
  const grades = useGradesStore((s) => s.items);
  const [classId, setClassId] = useState("all");
  const [subjectId, setSubjectId] = useState("all");
  const [examId, setExamId] = useState("all");
  const [q, setQ] = useState("");

  const classes = useMemo(() => Array.from(idx.classes.values()).filter((c) => scope.canSeeClass(c.id)), [idx.classes, scope]);
  const exams = useMemo(
    () => Array.from(idx.exams.values()).filter((e) => scope.canSeeClass(e.classId) && (classId === "all" || e.classId === classId) && (subjectId === "all" || e.subjectId === subjectId)),
    [idx.exams, scope, classId, subjectId],
  );
  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return grades.flatMap((g) => {
      const exam = idx.exams.get(g.examId);
      const student = idx.students.get(g.studentId);
      if (!exam || !student || !scope.canSeeClass(exam.classId)) return [];
      if ((classId !== "all" && exam.classId !== classId) || (subjectId !== "all" && exam.subjectId !== subjectId) || (examId !== "all" && exam.id !== examId)) return [];
      if (term && !student.fullName.toLowerCase().includes(term)) return [];
      return [{ id: g.id, g, exam, student, r: resultFor(g, exam) }];
    });
  }, [grades, idx, scope, classId, subjectId, examId, q]);
  type Row = (typeof rows)[number];

  const stats = useMemo(() => {
    const pcts = rows.map((r) => r.r.percentage);
    return { n: rows.length, avg: Math.round(avg(pcts) * 10) / 10, high: pcts.length ? Math.max(...pcts) : 0, low: pcts.length ? Math.min(...pcts) : 0, passRate: rows.length ? Math.round((rows.filter((r) => r.r.passed).length / rows.length) * 100) : 0 };
  }, [rows]);
  const distribution = useMemo(() => GRADE_BUCKETS.map((b) => ({ grade: b, count: rows.filter((r) => r.r.letter === b).length })), [rows]);
  const bySubject = useMemo(() => {
    const m = new Map<string, number[]>();
    rows.forEach((r) => m.set(r.exam.subjectId, [...(m.get(r.exam.subjectId) ?? []), r.r.percentage]));
    return Array.from(m).map(([id, v]) => ({ subject: idx.subjects.get(id)?.name ?? "?", avg: Math.round(avg(v) * 10) / 10 }));
  }, [rows, idx.subjects]);

  const cols: Column<Row>[] = [
    { key: "student", header: "Student", sortValue: (r) => r.student.fullName, cell: (r) => <span className="font-medium">{r.student.fullName}</span> },
    { key: "exam", header: "Exam", sortValue: (r) => r.exam.name, cell: (r) => <div><p>{r.exam.name}</p><p className="text-xs text-muted">{fmtDate(r.exam.date)}</p></div> },
    { key: "subject", header: "Subject", cell: (r) => idx.subjects.get(r.exam.subjectId)?.name ?? "—", hideOnMobile: true },
    { key: "score", header: "Score", sortValue: (r) => r.g.score, cell: (r) => `${r.g.score} / ${r.exam.maxScore}` },
    { key: "pct", header: "%", sortValue: (r) => r.r.percentage, cell: (r) => `${r.r.percentage}%` },
    { key: "letter", header: "Grade", sortValue: (r) => r.r.percentage, cell: (r) => <GradeBadge letter={r.r.letter} /> },
    { key: "result", header: "Result", cell: (r) => <StatusBadge status={r.r.passed ? "Pass" : "Fail"} /> },
    { key: "actions", header: "", align: "right", cell: (r) => (canManage(r.exam) ? <Button variant="ghost" size="sm" onClick={() => onEditGrades(r.exam)}><Pencil className="h-3.5 w-3.5" /> Edit</Button> : null) },
  ];

  return (
    <div className="space-y-5">
      <Card>
        <Toolbar>
          <FilterSelect value={classId} onChange={(v) => { setClassId(v); setExamId("all"); }} allLabel="All classes" options={classes.map((c) => ({ value: c.id, label: `Class ${c.name}` }))} />
          <FilterSelect value={subjectId} onChange={(v) => { setSubjectId(v); setExamId("all"); }} allLabel="All subjects" options={Array.from(idx.subjects.values()).map((s) => ({ value: s.id, label: s.name }))} />
          <FilterSelect value={examId} onChange={setExamId} allLabel="All exams" className="max-w-56" options={exams.map((e) => ({ value: e.id, label: `${e.name} (${idx.classes.get(e.classId)?.name})` }))} />
          <SearchInput value={q} onChange={setQ} placeholder="Search student…" className="sm:w-48" />
          <Button variant="outline" className="sm:ml-auto" onClick={() => downloadCsv("exam-results", [["Student", "Class", "Exam", "Subject", "Score", "Max", "Percentage", "Letter", "Result"], ...rows.map((r) => [r.student.fullName, idx.classes.get(r.exam.classId)?.name, r.exam.name, idx.subjects.get(r.exam.subjectId)?.name, r.g.score, r.exam.maxScore, r.r.percentage, r.r.letter, r.r.passed ? "Pass" : "Fail"])])}><Download className="h-4 w-4" /> CSV</Button>
        </Toolbar>
        <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-5">
          {[["Results", stats.n], ["Average", `${stats.avg}%`], ["Highest", `${stats.high}%`], ["Lowest", `${stats.low}%`], ["Pass rate", `${stats.passRate}%`]].map(([k, v]) => (
            <div key={k as string} className="rounded-xl bg-surface2 px-4 py-3"><p className="text-xs text-muted">{k}</p><p className="mt-0.5 text-lg font-semibold">{v}</p></div>
          ))}
        </div>
      </Card>
      <div className="grid gap-5 lg:grid-cols-2">
        <ChartCard title="Grade distribution">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={distribution}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="grade" {...axisProps} />
                <YAxis allowDecimals={false} {...axisProps} width={32} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--surface2)" }} />
                <Bar dataKey="count" name="Students" radius={[6, 6, 0, 0]}>{distribution.map((d, i) => <Cell key={d.grade} fill={i < 2 ? "#10b981" : i < 4 ? "#0ea5e9" : i < 6 ? "#f59e0b" : "#ef4444"} />)}</Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
        <ChartCard title="Average performance by subject">
          <div className="h-64">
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
      </div>
      <Card>
        <CardHeader title="Results" description={`${rows.length} grade(s)`} />
        <DataTable data={rows} columns={cols} rowKey={(r) => r.id} defaultSort={{ key: "pct", dir: "desc" }} emptyTitle="No results match your filters" />
      </Card>
    </div>
  );
}

