"use client";

import { ArrowLeft, Mail, Pencil, Phone, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Avatar, EmptyState, Tabs } from "@/components/ui/Misc";
import { useIndex } from "@/hooks/useIndex";
import { useScope } from "@/hooks/useScope";
import { resultFor } from "@/lib/grading";
import { attendanceStats, feeSummary } from "@/lib/selectors";
import { avg, formatCurrency } from "@/lib/utils";
import { useAttendanceStore } from "@/stores/attendanceStore";
import { useFeesStore } from "@/stores/feesStore";
import { useGradesStore } from "@/stores/gradesStore";
import { StudentFormModal } from "./StudentForm";
import { AttendanceTab, AssignmentsTab, CoursesTab, GradesTab, OverviewTab, PaymentsTab, TimelineTab } from "./StudentTabs";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "attendance", label: "Attendance" },
  { id: "grades", label: "Grades" },
  { id: "assignments", label: "Assignments" },
  { id: "courses", label: "Courses" },
  { id: "payments", label: "Payments" },
  { id: "timeline", label: "Timeline" },
] as const;
type TabId = (typeof TABS)[number]["id"];

export function StudentProfile({ studentId, backHref }: { studentId: string; backHref?: string }) {
  const idx = useIndex();
  const scope = useScope();
  const attendance = useAttendanceStore((s) => s.items);
  const grades = useGradesStore((s) => s.items);
  const fees = useFeesStore((s) => s.items);
  const [tab, setTab] = useState<TabId>("overview");
  const [editing, setEditing] = useState(false);
  const student = idx.students.get(studentId);

  const stats = useMemo(() => {
    const att = attendanceStats(attendance.filter((r) => r.studentId === studentId));
    const pcts = grades
      .filter((g) => g.studentId === studentId)
      .flatMap((g) => {
        const exam = idx.exams.get(g.examId);
        return exam ? [resultFor(g, exam).percentage] : [];
      });
    const outstanding = fees.filter((f) => f.studentId === studentId).reduce((s, f) => s + feeSummary(f).balance, 0);
    return { att, avgGrade: Math.round(avg(pcts) * 10) / 10, gradeCount: pcts.length, outstanding };
  }, [attendance, grades, fees, studentId, idx.exams]);

  if (!student) return <EmptyState icon={ShieldAlert} title="Student not found" text="This record may have been deleted." action={backHref ? <Link href={backHref}><Button>Go back</Button></Link> : undefined} />;
  if (!scope.canSeeClass(student.classId)) return <EmptyState icon={ShieldAlert} title="Access restricted" text="This student is not in one of your assigned classes." action={backHref ? <Link href={backHref}><Button>Go back</Button></Link> : undefined} />;

  const cls = idx.classes.get(student.classId);
  const summary = [
    { label: "Attendance", value: stats.att.total ? `${stats.att.rate}%` : "—" },
    { label: "Average grade", value: stats.gradeCount ? `${stats.avgGrade}%` : "—" },
    { label: "Courses", value: String(Array.from(idx.courses.values()).filter((c) => c.studentIds.includes(student.id)).length) },
    { label: "Outstanding fees", value: formatCurrency(stats.outstanding) },
  ];

  return (
    <div className="space-y-5">
      {backHref && (
        <Link href={backHref} className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
          <ArrowLeft className="h-4 w-4" /> Back to students
        </Link>
      )}
      <Card className="overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-primary to-secondary" />
        <div className="px-5 pb-5">
          <div className="-mt-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <Avatar name={student.fullName} src={student.avatarUrl} size={88} className="border-4 border-surface" />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-semibold">{student.fullName}</h1>
                  <StatusBadge status={student.status} />
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
                  <Badge tone="primary">{student.code}</Badge>
                  <span>Class {cls?.name ?? "—"}</span>
                  <span className="inline-flex items-center gap-1"><Mail className="h-3.5 w-3.5" />{student.email}</span>
                  <span className="inline-flex items-center gap-1"><Phone className="h-3.5 w-3.5" />{student.phone}</span>
                </div>
              </div>
            </div>
            {scope.isAdmin && (
              <Button variant="outline" onClick={() => setEditing(true)}>
                <Pencil className="h-4 w-4" /> Edit profile
              </Button>
            )}
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {summary.map((s) => (
              <div key={s.label} className="rounded-xl bg-surface2 px-4 py-3">
                <p className="text-xs text-muted">{s.label}</p>
                <p className="mt-0.5 text-lg font-semibold">{s.value}</p>
              </div>
            ))}
          </div>
        </div>
      </Card>

      <Tabs tabs={[...TABS]} value={tab} onChange={setTab} />
      {tab === "overview" && <OverviewTab student={student} />}
      {tab === "attendance" && <AttendanceTab studentId={student.id} />}
      {tab === "grades" && <GradesTab studentId={student.id} />}
      {tab === "assignments" && <AssignmentsTab studentId={student.id} />}
      {tab === "courses" && <CoursesTab studentId={student.id} />}
      {tab === "payments" && <PaymentsTab studentId={student.id} />}
      {tab === "timeline" && <TimelineTab studentId={student.id} />}
      {scope.isAdmin && <StudentFormModal open={editing} onClose={() => setEditing(false)} student={student} />}
    </div>
  );
}

