"use client";

import { ArrowLeft, Mail, Pencil, Phone, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Avatar, EmptyState, InfoRow } from "@/components/ui/Misc";
import { WeeklyGrid } from "@/features/timetable/WeeklyGrid";
import { useIndex } from "@/hooks/useIndex";
import { useScope } from "@/hooks/useScope";
import { fmtDate } from "@/lib/utils";
import { useStudentsStore } from "@/stores/studentsStore";
import { useTimetableStore } from "@/stores/timetableStore";
import type { ClassRoom, Student } from "@/types";
import { TeacherFormModal } from "./TeacherForm";

export function TeacherProfile({ teacherId, backHref }: { teacherId: string; backHref?: string }) {
  const idx = useIndex();
  const scope = useScope();
  const students = useStudentsStore((s) => s.items);
  const timetable = useTimetableStore((s) => s.items);
  const [editing, setEditing] = useState(false);
  const teacher = idx.teachers.get(teacherId);

  const data = useMemo(() => {
    if (!teacher) return null;
    const classes = teacher.classIds.map((id) => idx.classes.get(id)).filter((c): c is ClassRoom => !!c);
    const myStudents = students.filter((s) => teacher.classIds.includes(s.classId));
    const lessons = timetable.filter((t) => t.teacherId === teacher.id);
    return { classes, myStudents, lessons };
  }, [teacher, idx.classes, students, timetable]);

  if (!teacher || !data) return <EmptyState icon={ShieldAlert} title="Teacher not found" action={backHref ? <Link href={backHref}><Button>Go back</Button></Link> : undefined} />;

  const classCols: Column<ClassRoom>[] = [
    { key: "name", header: "Class", cell: (c) => <Link href={scope.isAdmin || scope.isTeacher ? `/classes/${c.id}` : "#"} className="font-medium text-primary hover:underline">Class {c.name}</Link> },
    { key: "grade", header: "Grade", cell: (c) => c.gradeLevel },
    { key: "students", header: "Students", cell: (c) => `${students.filter((s) => s.classId === c.id).length}/${c.capacity}` },
    { key: "role", header: "Role", cell: (c) => (c.teacherId === teacher.id ? <Badge tone="primary">Class teacher</Badge> : <Badge>Subject teacher</Badge>) },
  ];
  const studentCols: Column<Student>[] = [
    { key: "name", header: "Student", sortValue: (s) => s.fullName, cell: (s) => <div className="flex items-center gap-2"><Avatar name={s.fullName} src={s.avatarUrl} size={28} /><span className="font-medium">{s.fullName}</span></div> },
    { key: "class", header: "Class", sortValue: (s) => idx.classes.get(s.classId)?.name ?? "", cell: (s) => `Class ${idx.classes.get(s.classId)?.name ?? "—"}` },
    { key: "status", header: "Status", cell: (s) => <StatusBadge status={s.status} /> },
  ];

  return (
    <div className="space-y-5">
      {backHref && (
        <Link href={backHref} className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
          <ArrowLeft className="h-4 w-4" /> Back to teachers
        </Link>
      )}
      <Card className="p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Avatar name={teacher.fullName} src={teacher.avatarUrl} size={72} />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold">{teacher.fullName}</h1>
                <StatusBadge status={teacher.status} />
              </div>
              <p className="text-sm text-muted">{teacher.specialization} · {teacher.code}</p>
              <div className="mt-1 flex flex-wrap gap-x-4 text-sm text-muted">
                <span className="inline-flex items-center gap-1"><Mail className="h-3.5 w-3.5" />{teacher.email}</span>
                <span className="inline-flex items-center gap-1"><Phone className="h-3.5 w-3.5" />{teacher.phone}</span>
              </div>
            </div>
          </div>
          {scope.isAdmin && <Button variant="outline" onClick={() => setEditing(true)}><Pencil className="h-4 w-4" /> Edit teacher</Button>}
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[["Classes", data.classes.length], ["Subjects", teacher.subjectIds.length], ["Students", data.myStudents.length], ["Weekly lessons", data.lessons.length]].map(([k, v]) => (
            <div key={k as string} className="rounded-xl bg-surface2 px-4 py-3">
              <p className="text-xs text-muted">{k}</p>
              <p className="mt-0.5 text-lg font-semibold">{v}</p>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader title="Details" />
          <dl className="divide-y divide-line px-5">
            <InfoRow label="Teacher ID">{teacher.code}</InfoRow>
            <InfoRow label="Employment">{teacher.status}</InfoRow>
            <InfoRow label="Joined">{fmtDate(teacher.joiningDate)}</InfoRow>
            <InfoRow label="Subjects">
              <div className="flex flex-wrap gap-1">{teacher.subjectIds.map((s) => <Badge key={s} tone="primary">{idx.subjects.get(s)?.name}</Badge>)}</div>
            </InfoRow>
          </dl>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title="Assigned classes" />
          <DataTable data={data.classes} columns={classCols} rowKey={(c) => c.id} emptyTitle="No classes assigned" />
        </Card>
      </div>

      <Card>
        <CardHeader title="Weekly teaching schedule" description="All lessons across assigned classes" />
        <div className="p-4"><WeeklyGrid entries={data.lessons} show="class" /></div>
      </Card>

      <Card>
        <CardHeader title="Students" description={`${data.myStudents.length} students across assigned classes`} />
        <DataTable data={data.myStudents} columns={studentCols} rowKey={(s) => s.id} pageSize={8} emptyTitle="No students" />
      </Card>
      {scope.isAdmin && <TeacherFormModal open={editing} onClose={() => setEditing(false)} teacher={teacher} />}
    </div>
  );
}

