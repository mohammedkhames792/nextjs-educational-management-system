"use client";

import { BookOpen, Calendar, ClipboardList, Percent, Trophy, Wallet } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { GradeBadge } from "@/components/ui/GradeBadge";
import { StatusBadge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState, PageHeader, StatCard } from "@/components/ui/Misc";
import { useIndex } from "@/hooks/useIndex";
import { useScope } from "@/hooks/useScope";
import { resultFor } from "@/lib/grading";
import { assignmentStatusFor, attendanceStats, feeSummary } from "@/lib/selectors";
import { avg, fmtDate, formatCurrency, todayStr } from "@/lib/utils";
import { useAssignmentsStore, useSubmissionsStore } from "@/stores/assignmentsStore";
import { useAttendanceStore } from "@/stores/attendanceStore";
import { useCoursesStore } from "@/stores/coursesStore";
import { useFeesStore } from "@/stores/feesStore";
import { useGradesStore } from "@/stores/gradesStore";
import { useTimetableStore } from "@/stores/timetableStore";
import { RecentNotifications, TodayLessons, UpcomingExams } from "./DashboardWidgets";

export function StudentDashboard() {
  const { student } = useScope();
  const idx = useIndex();
  const attendance = useAttendanceStore((s) => s.items);
  const grades = useGradesStore((s) => s.items);
  const assignments = useAssignmentsStore((s) => s.items);
  const submissions = useSubmissionsStore((s) => s.items);
  const fees = useFeesStore((s) => s.items);
  const courses = useCoursesStore((s) => s.items);
  const timetable = useTimetableStore((s) => s.items);

  const data = useMemo(() => {
    if (!student) return null;
    const att = attendanceStats(attendance.filter((r) => r.studentId === student.id));
    const results = grades.filter((g) => g.studentId === student.id).flatMap((g) => { const e = idx.exams.get(g.examId); return e ? [{ g, e, r: resultFor(g, e) }] : []; }).sort((a, b) => b.e.date.localeCompare(a.e.date));
    const today = todayStr();
    const mine = assignments.filter((a) => a.classId === student.classId && a.status === "Published").map((a) => { const sub = submissions.find((s) => s.assignmentId === a.id && s.studentId === student.id); return { a, sub, status: assignmentStatusFor(a, sub, today) }; });
    const todo = mine.filter((x) => x.status === "Published").sort((a, b) => a.a.dueDate.localeCompare(b.a.dueDate));
    const overdue = mine.filter((x) => x.status === "Overdue").length;
    const balance = fees.filter((f) => f.studentId === student.id).reduce((s, f) => s + feeSummary(f).balance, 0);
    return { att, results, todo, overdue, balance, avgGrade: Math.round(avg(results.map((x) => x.r.percentage)) * 10) / 10, courseCount: courses.filter((c) => c.studentIds.includes(student.id)).length, lessons: timetable.filter((t) => t.classId === student.classId) };
  }, [student, idx, attendance, grades, assignments, submissions, fees, courses, timetable]);

  if (!student || !data) return <EmptyState title="Student profile not found" />;
  return (
    <>
      <PageHeader title={`Hi ${student.fullName.split(" ")[0]} 👋`} description={`Class ${idx.classes.get(student.classId)?.name} · ${fmtDate(todayStr(), "EEEE, MMMM d")}`} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Attendance" value={data.att.total ? `${data.att.rate}%` : "—"} icon={Percent} tone={data.att.rate >= 90 ? "success" : "warning"} hint={`${data.att.Absent} absences`} />
        <StatCard label="Average grade" value={data.results.length ? `${data.avgGrade}%` : "—"} icon={Trophy} tone="primary" hint={`${data.results.length} exam result(s)`} />
        <StatCard label="Assignments due" value={data.todo.length} icon={ClipboardList} tone="info" hint={data.overdue ? `${data.overdue} overdue` : "None overdue"} />
        <StatCard label="Outstanding fees" value={formatCurrency(data.balance)} icon={Wallet} tone={data.balance > 0 ? "danger" : "success"} />
      </div>
      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <TodayLessons entries={data.lessons} show="teacher" />
          <Card>
            <CardHeader title="Upcoming assignments" action={<Link href="/assignments" className="text-xs font-medium text-primary hover:underline">View all</Link>} />
            <ul className="divide-y divide-line">
              {data.todo.slice(0, 5).map(({ a, status }) => (
                <li key={a.id} className="flex items-center gap-3 px-5 py-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-info-soft text-info-ink"><Calendar className="h-4 w-4" /></span>
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{a.title}</p><p className="text-xs text-muted">Due {fmtDate(a.dueDate, "EEE, MMM d")} · {a.maxScore} pts</p></div>
                  <StatusBadge status={status} />
                </li>
              ))}
              {!data.todo.length && <li><EmptyState icon={BookOpen} title="You're all caught up" text="No open assignments right now." /></li>}
            </ul>
          </Card>
        </div>
        <div className="space-y-5">
          <Card>
            <CardHeader title="Recent grades" action={<Link href="/exams" className="text-xs font-medium text-primary hover:underline">All grades</Link>} />
            <ul className="divide-y divide-line">
              {data.results.slice(0, 5).map(({ g, e, r }) => (
                <li key={g.id} className="flex items-center justify-between gap-2 px-5 py-3">
                  <div className="min-w-0"><p className="truncate text-sm font-medium">{e.name}</p><p className="text-xs text-muted">{g.score}/{e.maxScore} · {r.percentage}%</p></div>
                  <GradeBadge letter={r.letter} />
                </li>
              ))}
              {!data.results.length && <li className="px-5 py-6 text-center text-sm text-muted">No grades yet.</li>}
            </ul>
          </Card>
          <UpcomingExams filter={(e) => e.classId === student.classId} limit={4} />
        </div>
      </div>
      <div className="mt-6"><RecentNotifications /></div>
    </>
  );
}

