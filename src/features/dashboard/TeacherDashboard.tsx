"use client";

import { CalendarCheck, ClipboardList, Clock, School, Users } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, ChartCard } from "@/components/ui/Card";
import { EmptyState, PageHeader, StatCard } from "@/components/ui/Misc";
import { CHART_COLORS, axisProps, gridProps, tooltipStyle } from "@/components/charts/chartTheme";
import { useIndex } from "@/hooks/useIndex";
import { useScope } from "@/hooks/useScope";
import { resultFor } from "@/lib/grading";
import { avg, fmtDate, todayStr } from "@/lib/utils";
import { useAssignmentsStore, useSubmissionsStore } from "@/stores/assignmentsStore";
import { useAttendanceStore } from "@/stores/attendanceStore";
import { useGradesStore } from "@/stores/gradesStore";
import { useStudentsStore } from "@/stores/studentsStore";
import { useTimetableStore } from "@/stores/timetableStore";
import { RecentNotifications, TodayLessons, UpcomingExams } from "./DashboardWidgets";

export function TeacherDashboard() {
  const scope = useScope();
  const idx = useIndex();
  const students = useStudentsStore((s) => s.items);
  const timetable = useTimetableStore((s) => s.items);
  const attendance = useAttendanceStore((s) => s.items);
  const assignments = useAssignmentsStore((s) => s.items);
  const submissions = useSubmissionsStore((s) => s.items);
  const grades = useGradesStore((s) => s.items);
  const teacher = scope.teacher;

  const data = useMemo(() => {
    if (!teacher) return null;
    const classes = teacher.classIds.map((id) => idx.classes.get(id)).filter((c) => !!c);
    const mine = timetable.filter((t) => t.teacherId === teacher.id);
    const today = todayStr();
    const day = new Date().getDay();
    const todayLessons = mine.filter((t) => t.day === day);
    const needAttendance = classes.filter((c) => c && todayLessons.some((l) => l.classId === c.id) && !attendance.some((r) => r.classId === c.id && r.date === today));
    const myAssignments = assignments.filter((a) => a.teacherId === teacher.id);
    const toReview = submissions.filter((s) => s.status === "Submitted" && myAssignments.some((a) => a.id === s.assignmentId));
    const perf = classes.map((c) => {
      const pcts = grades.flatMap((g) => { const e = idx.exams.get(g.examId); return e && c && e.classId === c.id && teacher.subjectIds.includes(e.subjectId) ? [resultFor(g, e).percentage] : []; });
      return { name: `Class ${c!.name}`, avg: Math.round(avg(pcts)) };
    });
    return { classes, mine, todayLessons, needAttendance, myAssignments, toReview, perf, studentCount: students.filter((s) => teacher.classIds.includes(s.classId)).length };
  }, [teacher, idx, timetable, attendance, assignments, submissions, grades, students]);

  if (!teacher || !data) return <EmptyState title="Teacher profile not found" />;
  return (
    <>
      <PageHeader title={`Welcome back, ${teacher.fullName.split(" ")[0]}`} description={`${teacher.specialization} · ${fmtDate(todayStr(), "EEEE, MMMM d")}`} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="My classes" value={data.classes.length} icon={School} />
        <StatCard label="My students" value={data.studentCount} icon={Users} tone="info" />
        <StatCard label="Lessons today" value={data.todayLessons.length} icon={Clock} tone="success" hint={`${data.mine.length} per week`} />
        <StatCard label="To review" value={data.toReview.length} icon={ClipboardList} tone="warning" hint="Ungraded submissions" />
      </div>
      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <TodayLessons entries={data.mine} show="class" />
          <ChartCard title="Class performance" description={`Average score in ${teacher.subjectIds.map((s) => idx.subjects.get(s)?.name).join(", ")}`}>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.perf}>
                  <CartesianGrid {...gridProps} />
                  <XAxis dataKey="name" {...axisProps} />
                  <YAxis domain={[0, 100]} unit="%" {...axisProps} width={44} />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--surface2)" }} />
                  <Bar dataKey="avg" name="Average %" radius={[6, 6, 0, 0]}>{data.perf.map((d, i) => <Cell key={d.name} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}</Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>
        <div className="space-y-5">
          <Card>
            <CardHeader title="Attendance to take today" />
            <ul className="divide-y divide-line">
              {data.needAttendance.map((c) => (
                <li key={c!.id} className="flex items-center justify-between px-5 py-3">
                  <span className="text-sm font-medium">Class {c!.name}</span>
                  <Link href={`/attendance?classId=${c!.id}`}><Button size="sm"><CalendarCheck className="h-3.5 w-3.5" /> Take</Button></Link>
                </li>
              ))}
              {!data.needAttendance.length && <li className="px-5 py-6 text-center text-sm text-muted">All registers are up to date.</li>}
            </ul>
          </Card>
          <Card>
            <CardHeader title="Submissions to review" action={<Link href="/assignments" className="text-xs font-medium text-primary hover:underline">Open</Link>} />
            <ul className="divide-y divide-line">
              {data.toReview.slice(0, 5).map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-2 px-5 py-3">
                  <div className="min-w-0"><p className="truncate text-sm font-medium">{idx.students.get(s.studentId)?.fullName}</p><p className="truncate text-xs text-muted">{data.myAssignments.find((a) => a.id === s.assignmentId)?.title}</p></div>
                  <Badge tone="warning">New</Badge>
                </li>
              ))}
              {!data.toReview.length && <li className="px-5 py-6 text-center text-sm text-muted">Nothing waiting for review.</li>}
            </ul>
          </Card>
        </div>
      </div>
      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <UpcomingExams filter={(e) => teacher.classIds.includes(e.classId) && teacher.subjectIds.includes(e.subjectId)} />
        <RecentNotifications />
      </div>
    </>
  );
}

