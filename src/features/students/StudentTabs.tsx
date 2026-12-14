"use client";

import { CalendarCheck, ClipboardList, CreditCard, GraduationCap, Medal, Receipt, UserPlus } from "lucide-react";
import { useMemo, useState } from "react";
import { StatusBadge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { GradeBadge } from "@/components/ui/GradeBadge";
import { Button } from "@/components/ui/Button";
import { EmptyState, InfoRow, ProgressBar } from "@/components/ui/Misc";
import { useIndex } from "@/hooks/useIndex";
import { resultFor } from "@/lib/grading";
import { assignmentStatusFor, attendanceStats, feeSummary } from "@/lib/selectors";
import { fmtDate, formatCurrencyExact } from "@/lib/utils";
import { ReceiptModal } from "@/features/fees/ReceiptModal";
import { useAssignmentsStore, useSubmissionsStore } from "@/stores/assignmentsStore";
import { useAttendanceStore } from "@/stores/attendanceStore";
import { useFeesStore } from "@/stores/feesStore";
import { useGradesStore } from "@/stores/gradesStore";
import type { AttendanceRecord, FeeRecord, Payment, Student } from "@/types";

export function OverviewTab({ student }: { student: Student }) {
  const idx = useIndex();
  const cls = idx.classes.get(student.classId);
  const teacher = cls ? idx.teachers.get(cls.teacherId) : undefined;
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card>
        <CardHeader title="Personal information" />
        <dl className="divide-y divide-line px-5">
          <InfoRow label="Student ID">{student.code}</InfoRow>
          <InfoRow label="Date of birth">{fmtDate(student.dob)}</InfoRow>
          <InfoRow label="Gender">{student.gender}</InfoRow>
          <InfoRow label="Address">{student.address}</InfoRow>
          <InfoRow label="Email">{student.email}</InfoRow>
          <InfoRow label="Phone">{student.phone}</InfoRow>
        </dl>
      </Card>
      <div className="space-y-5">
        <Card>
          <CardHeader title="Academic information" />
          <dl className="divide-y divide-line px-5">
            <InfoRow label="Class">Class {cls?.name ?? "—"} · Grade {cls?.gradeLevel}</InfoRow>
            <InfoRow label="Class teacher">{teacher?.fullName ?? "—"}</InfoRow>
            <InfoRow label="Academic year">{cls?.academicYear ?? "—"}</InfoRow>
            <InfoRow label="Enrolled on">{fmtDate(student.enrollmentDate)}</InfoRow>
            <InfoRow label="Status"><StatusBadge status={student.status} /></InfoRow>
          </dl>
        </Card>
        <Card>
          <CardHeader title="Parent / guardian" />
          <dl className="divide-y divide-line px-5">
            <InfoRow label="Name">{student.guardian.name} ({student.guardian.relationship})</InfoRow>
            <InfoRow label="Phone">{student.guardian.phone}</InfoRow>
            <InfoRow label="Email">{student.guardian.email}</InfoRow>
          </dl>
        </Card>
      </div>
    </div>
  );
}

export function AttendanceTab({ studentId }: { studentId: string }) {
  const idx = useIndex();
  const all = useAttendanceStore((s) => s.items);
  const records = useMemo(() => all.filter((r) => r.studentId === studentId), [all, studentId]);
  const stats = attendanceStats(records);
  const columns: Column<AttendanceRecord>[] = [
    { key: "date", header: "Date", sortValue: (r) => r.date, cell: (r) => <span className="font-medium">{fmtDate(r.date, "EEE, MMM d, yyyy")}</span> },
    { key: "class", header: "Class", cell: (r) => `Class ${idx.classes.get(r.classId)?.name ?? "—"}` },
    { key: "status", header: "Status", sortValue: (r) => r.status, cell: (r) => <StatusBadge status={r.status} /> },
    { key: "note", header: "Note", cell: (r) => r.note || "—", hideOnMobile: true },
  ];
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[
          ["Attendance rate", `${stats.rate}%`],
          ["Present", stats.Present],
          ["Absent", stats.Absent],
          ["Late", stats.Late],
          ["Excused", stats.Excused],
        ].map(([k, v]) => (
          <Card key={k} className="p-4">
            <p className="text-xs text-muted">{k}</p>
            <p className="mt-1 text-xl font-semibold">{v}</p>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader title="Attendance history" description={`${stats.total} record(s)`} />
        <DataTable data={records} columns={columns} rowKey={(r) => r.id} defaultSort={{ key: "date", dir: "desc" }} emptyTitle="No attendance records" />
      </Card>
    </div>
  );
}

export function GradesTab({ studentId }: { studentId: string }) {
  const idx = useIndex();
  const all = useGradesStore((s) => s.items);
  const rows = useMemo(
    () =>
      all
        .filter((g) => g.studentId === studentId)
        .flatMap((g) => {
          const exam = idx.exams.get(g.examId);
          if (!exam) return [];
          return [{ g, exam, r: resultFor(g, exam) }];
        }),
    [all, studentId, idx.exams],
  );
  type Row = (typeof rows)[number];
  const columns: Column<Row>[] = [
    { key: "exam", header: "Exam", sortValue: (x) => x.exam.name, cell: (x) => <span className="font-medium">{x.exam.name}</span> },
    { key: "subject", header: "Subject", cell: (x) => idx.subjects.get(x.exam.subjectId)?.name ?? "—" },
    { key: "date", header: "Date", sortValue: (x) => x.exam.date, cell: (x) => fmtDate(x.exam.date), hideOnMobile: true },
    { key: "score", header: "Score", sortValue: (x) => x.g.score, cell: (x) => `${x.g.score} / ${x.exam.maxScore}` },
    { key: "pct", header: "%", sortValue: (x) => x.r.percentage, cell: (x) => `${x.r.percentage}%` },
    { key: "letter", header: "Grade", cell: (x) => <GradeBadge letter={x.r.letter} /> },
    { key: "result", header: "Result", cell: (x) => <StatusBadge status={x.r.passed ? "Pass" : "Fail"} /> },
  ];
  return (
    <Card>
      <CardHeader title="Exam results" description={`${rows.length} result(s)`} />
      <DataTable data={rows} columns={columns} rowKey={(x) => x.g.id} defaultSort={{ key: "date", dir: "desc" }} emptyTitle="No grades yet" />
    </Card>
  );
}

export function AssignmentsTab({ studentId }: { studentId: string }) {
  const idx = useIndex();
  const student = idx.students.get(studentId);
  const assignments = useAssignmentsStore((s) => s.items);
  const submissions = useSubmissionsStore((s) => s.items);
  const rows = useMemo(
    () =>
      assignments
        .filter((a) => a.classId === student?.classId && a.status === "Published")
        .map((a) => {
          const sub = submissions.find((s) => s.assignmentId === a.id && s.studentId === studentId);
          return { a, sub, status: assignmentStatusFor(a, sub) };
        }),
    [assignments, submissions, student, studentId],
  );
  type Row = (typeof rows)[number];
  const columns: Column<Row>[] = [
    { key: "title", header: "Assignment", sortValue: (x) => x.a.title, cell: (x) => <span className="font-medium">{x.a.title}</span> },
    { key: "course", header: "Course", cell: (x) => idx.courses.get(x.a.courseId)?.code ?? "—", hideOnMobile: true },
    { key: "due", header: "Due", sortValue: (x) => x.a.dueDate, cell: (x) => fmtDate(x.a.dueDate) },
    { key: "status", header: "Status", cell: (x) => <StatusBadge status={x.status} /> },
    { key: "score", header: "Score", cell: (x) => (x.sub?.score != null ? `${x.sub.score} / ${x.a.maxScore}` : "—") },
  ];
  return (
    <Card>
      <CardHeader title="Assignments" description={`${rows.length} published for this student's class`} />
      <DataTable data={rows} columns={columns} rowKey={(x) => x.a.id} defaultSort={{ key: "due", dir: "desc" }} emptyTitle="No assignments" />
    </Card>
  );
}

export function CoursesTab({ studentId }: { studentId: string }) {
  const idx = useIndex();
  const courses = Array.from(idx.courses.values()).filter((c) => c.studentIds.includes(studentId));
  if (!courses.length) return <Card><EmptyState icon={GraduationCap} title="Not enrolled in any courses" /></Card>;
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {courses.map((c) => (
        <Card key={c.id} className="p-5">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-semibold text-primary">{c.code}</p>
            <StatusBadge status={c.status} />
          </div>
          <p className="mt-2 font-semibold">{c.name}</p>
          <p className="mt-1 text-sm text-muted">{idx.subjects.get(c.subjectId)?.name}</p>
          <p className="mt-3 text-xs text-muted">Instructor: {idx.teachers.get(c.teacherId)?.fullName ?? "—"} · {c.durationWeeks} weeks</p>
        </Card>
      ))}
    </div>
  );
}

export function PaymentsTab({ studentId }: { studentId: string }) {
  const idx = useIndex();
  const allFees = useFeesStore((s) => s.items);
  const fees = useMemo(() => allFees.filter((f) => f.studentId === studentId), [allFees, studentId]);
  const [receipt, setReceipt] = useState<{ payment: Payment; fee: FeeRecord } | null>(null);
  const totals = fees.reduce(
    (a, f) => {
      const s = feeSummary(f);
      return { total: a.total + f.amount, paid: a.paid + s.paid, balance: a.balance + s.balance };
    },
    { total: 0, paid: 0, balance: 0 },
  );
  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3">
        {[["Total fees", totals.total], ["Amount paid", totals.paid], ["Outstanding", totals.balance]].map(([k, v]) => (
          <Card key={k as string} className="p-4">
            <p className="text-xs text-muted">{k}</p>
            <p className="mt-1 text-xl font-semibold">{formatCurrencyExact(v as number)}</p>
          </Card>
        ))}
      </div>
      {!fees.length && <Card><EmptyState icon={CreditCard} title="No fee records" /></Card>}
      {fees.map((f) => {
        const s = feeSummary(f);
        return (
          <Card key={f.id}>
            <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-semibold">{f.title}</p>
                <p className="text-xs text-muted">Due {fmtDate(f.dueDate)} · {formatCurrencyExact(f.amount)}</p>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right text-sm">
                  <p>Paid {formatCurrencyExact(s.paid)}</p>
                  <p className="text-xs text-muted">Balance {formatCurrencyExact(s.balance)}</p>
                </div>
                <StatusBadge status={s.status} />
              </div>
            </div>
            <div className="px-5 pb-4"><ProgressBar value={(s.paid / f.amount) * 100} tone={s.status === "Paid" ? "success" : s.status === "Overdue" ? "danger" : "primary"} /></div>
            {f.payments.length > 0 && (
              <ul className="divide-y divide-line border-t border-line">
                {f.payments.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm">
                    <span>{fmtDate(p.date)} · {p.method} · <span className="text-muted">{p.receiptNo}</span></span>
                    <span className="flex items-center gap-2">
                      <strong>{formatCurrencyExact(p.amount)}</strong>
                      <Button variant="ghost" size="sm" onClick={() => setReceipt({ payment: p, fee: f })}>
                        <Receipt className="h-3.5 w-3.5" /> Receipt
                      </Button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        );
      })}
      <ReceiptModal open={!!receipt} onClose={() => setReceipt(null)} payment={receipt?.payment ?? null} fee={receipt?.fee ?? null} student={idx.students.get(studentId)} />
    </div>
  );
}

export function TimelineTab({ studentId }: { studentId: string }) {
  const idx = useIndex();
  const student = idx.students.get(studentId);
  const grades = useGradesStore((s) => s.items);
  const fees = useFeesStore((s) => s.items);
  const attendance = useAttendanceStore((s) => s.items);
  const submissions = useSubmissionsStore((s) => s.items);
  const assignments = useAssignmentsStore((s) => s.items);

  const events = useMemo(() => {
    type Ev = { id: string; date: string; title: string; text: string; icon: typeof Medal };
    const out: Ev[] = [];
    if (student) out.push({ id: "enroll", date: student.enrollmentDate, title: "Enrolled", text: `Joined Class ${idx.classes.get(student.classId)?.name ?? ""}`, icon: UserPlus });
    grades.filter((g) => g.studentId === studentId).forEach((g) => {
      const e = idx.exams.get(g.examId);
      if (e) out.push({ id: g.id, date: e.date, title: `Result: ${e.name}`, text: `${g.score}/${e.maxScore} · ${resultFor(g, e).letter}`, icon: Medal });
    });
    fees.filter((f) => f.studentId === studentId).forEach((f) => f.payments.forEach((p) => out.push({ id: p.id, date: p.date, title: "Payment recorded", text: `${formatCurrencyExact(p.amount)} for ${f.title}`, icon: CreditCard })));
    attendance.filter((r) => r.studentId === studentId && (r.status === "Absent" || r.status === "Late")).forEach((r) => out.push({ id: r.id, date: r.date, title: `Marked ${r.status.toLowerCase()}`, text: "Attendance register", icon: CalendarCheck }));
    submissions.filter((s) => s.studentId === studentId).forEach((s) => {
      const a = assignments.find((x) => x.id === s.assignmentId);
      out.push({ id: s.id, date: s.submittedAt.slice(0, 10), title: s.status === "Graded" ? "Assignment graded" : "Assignment submitted", text: a?.title ?? "", icon: ClipboardList });
    });
    return out.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 40);
  }, [student, grades, fees, attendance, submissions, assignments, studentId, idx]);

  return (
    <Card className="p-5">
      <ol className="relative space-y-5 border-l border-line pl-6">
        {events.map((e) => (
          <li key={e.id} className="relative">
            <span className="absolute -left-[37px] grid h-7 w-7 place-items-center rounded-full border border-line bg-surface text-primary">
              <e.icon className="h-3.5 w-3.5" />
            </span>
            <p className="text-sm font-medium">{e.title}</p>
            <p className="text-sm text-muted">{e.text}</p>
            <p className="text-xs text-muted">{fmtDate(e.date)}</p>
          </li>
        ))}
      </ol>
      {!events.length && <EmptyState title="No activity yet" />}
    </Card>
  );
}


