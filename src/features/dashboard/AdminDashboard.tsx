"use client";

import { endOfMonth, format, startOfMonth, subDays, subMonths } from "date-fns";
import { BookOpen, ClipboardList, GraduationCap, Percent, School, Trophy, Users, Wallet } from "lucide-react";
import { useMemo } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";
import { ChartCard } from "@/components/ui/Card";
import { PageHeader, StatCard } from "@/components/ui/Misc";
import { CHART_COLORS, axisProps, gridProps, tooltipStyle } from "@/components/charts/chartTheme";
import { useIndex } from "@/hooks/useIndex";
import { resultFor } from "@/lib/grading";
import { attendanceStats, feeSummary } from "@/lib/selectors";
import { avg, formatCurrency, fmtDate, toDateStr, todayStr } from "@/lib/utils";
import { useAssignmentsStore, useSubmissionsStore } from "@/stores/assignmentsStore";
import { useAttendanceStore } from "@/stores/attendanceStore";
import { useFeesStore } from "@/stores/feesStore";
import { useGradesStore } from "@/stores/gradesStore";
import { useUiStore } from "@/stores/uiStore";
import { RecentActivities, RecentNotifications, UpcomingExams } from "./DashboardWidgets";

export function AdminDashboard() {
  const idx = useIndex();
  const year = useUiStore((s) => s.academicYear);
  const attendance = useAttendanceStore((s) => s.items);
  const grades = useGradesStore((s) => s.items);
  const assignments = useAssignmentsStore((s) => s.items);
  const submissions = useSubmissionsStore((s) => s.items);
  const fees = useFeesStore((s) => s.items);

  const data = useMemo(() => {
    const students = Array.from(idx.students.values());
    const classes = Array.from(idx.classes.values()).filter((c) => c.academicYear === year);
    const classIds = new Set(classes.map((c) => c.id));
    const since = toDateStr(subDays(new Date(), 30));
    const att = attendanceStats(attendance.filter((r) => r.date >= since && classIds.has(r.classId)));
    const pcts = grades.flatMap((g) => { const e = idx.exams.get(g.examId); return e && classIds.has(e.classId) ? [resultFor(g, e).percentage] : []; });
    const today = todayStr();
    const open = assignments.filter((a) => a.status === "Published" && a.dueDate >= today && classIds.has(a.classId));
    const toReview = submissions.filter((s) => s.status === "Submitted").length;
    const outstanding = fees.reduce((sum, f) => sum + feeSummary(f).balance, 0);

    const enrollment = Array.from({ length: 12 }, (_, i) => {
      const m = subMonths(new Date(), 11 - i);
      const end = toDateStr(endOfMonth(m));
      return { month: format(startOfMonth(m), "MMM"), students: students.filter((s) => s.enrollmentDate <= end).length };
    });
    const byDate = new Map<string, typeof attendance>();
    attendance.filter((r) => classIds.has(r.classId)).forEach((r) => byDate.set(r.date, [...(byDate.get(r.date) ?? []), r]));
    const daily = Array.from(byDate).sort(([a], [b]) => a.localeCompare(b)).slice(-14).map(([d, list]) => ({ date: fmtDate(d, "MMM d"), rate: attendanceStats(list).rate }));
    const subj = new Map<string, number[]>();
    grades.forEach((g) => { const e = idx.exams.get(g.examId); if (e && classIds.has(e.classId)) subj.set(e.subjectId, [...(subj.get(e.subjectId) ?? []), resultFor(g, e).percentage]); });
    const performance = Array.from(subj).map(([id, v]) => ({ subject: idx.subjects.get(id)?.name.split(" ")[0] ?? "?", avg: Math.round(avg(v)) }));
    const byGrade = Array.from(new Set(classes.map((c) => c.gradeLevel))).sort((a, b) => a - b).map((g) => ({ grade: `Grade ${g}`, students: students.filter((s) => classes.find((c) => c.id === s.classId)?.gradeLevel === g).length }));
    const distribution = classes.map((c) => ({ name: `Class ${c.name}`, value: students.filter((s) => s.classId === c.id).length }));
    return { students, classes, att, avgPerf: Math.round(avg(pcts) * 10) / 10, open: open.length, toReview, outstanding, enrollment, daily, performance, byGrade, distribution };
  }, [idx, year, attendance, grades, assignments, submissions, fees]);

  return (
    <>
      <PageHeader title="Institution overview" description={`Academic year ${year} · live metrics from all modules`} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total students" value={data.students.length} icon={Users} hint={`${data.students.filter((s) => s.status === "Active").length} active`} />
        <StatCard label="Total teachers" value={idx.teachers.size} icon={GraduationCap} tone="info" />
        <StatCard label="Total classes" value={data.classes.length} icon={School} tone="success" />
        <StatCard label="Total courses" value={idx.courses.size} icon={BookOpen} tone="warning" />
        <StatCard label="Attendance rate" value={`${data.att.rate}%`} icon={Percent} tone={data.att.rate >= 90 ? "success" : "warning"} hint="Last 30 days" />
        <StatCard label="Avg. performance" value={`${data.avgPerf}%`} icon={Trophy} tone="primary" hint="All recorded exams" />
        <StatCard label="Pending assignments" value={data.open} icon={ClipboardList} tone="info" hint={`${data.toReview} submissions to review`} />
        <StatCard label="Outstanding fees" value={formatCurrency(data.outstanding)} icon={Wallet} tone="danger" />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        <ChartCard title="Student enrollment" description="Cumulative students, last 12 months" className="lg:col-span-2">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.enrollment}>
                <defs><linearGradient id="enr" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#4f46e5" stopOpacity={0.35} /><stop offset="100%" stopColor="#4f46e5" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="month" {...axisProps} />
                <YAxis allowDecimals={false} {...axisProps} width={36} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area type="monotone" dataKey="students" name="Students" stroke="#4f46e5" strokeWidth={2.5} fill="url(#enr)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
        <ChartCard title="Class distribution" description="Students per class">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data.distribution} dataKey="value" nameKey="name" innerRadius={50} outerRadius={82} paddingAngle={2}>{data.distribution.map((d, i) => <Cell key={d.name} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}</Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend iconSize={8} wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
        <ChartCard title="Attendance analytics" description="Daily attendance rate, last 14 school days" className="lg:col-span-2">
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.daily}>
                <defs><linearGradient id="att" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#10b981" stopOpacity={0.35} /><stop offset="100%" stopColor="#10b981" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="date" {...axisProps} />
                <YAxis domain={[60, 100]} unit="%" {...axisProps} width={44} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area type="monotone" dataKey="rate" name="Attendance %" stroke="#10b981" strokeWidth={2.5} fill="url(#att)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
        <ChartCard title="Students by grade">
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.byGrade}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="grade" {...axisProps} tick={{ fill: "var(--muted)", fontSize: 11 }} />
                <YAxis allowDecimals={false} {...axisProps} width={32} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--surface2)" }} />
                <Bar dataKey="students" name="Students" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
        <ChartCard title="Academic performance" description="Average exam score by subject" className="lg:col-span-3">
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.performance}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="subject" {...axisProps} />
                <YAxis domain={[0, 100]} unit="%" {...axisProps} width={44} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--surface2)" }} />
                <Bar dataKey="avg" name="Average %" radius={[6, 6, 0, 0]}>{data.performance.map((d, i) => <Cell key={d.subject} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}</Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        <RecentActivities />
        <UpcomingExams />
        <RecentNotifications />
      </div>
    </>
  );
}

