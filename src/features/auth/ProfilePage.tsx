"use client";

import { Mail, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { Avatar, InfoRow, PageHeader } from "@/components/ui/Misc";
import { StudentProfile } from "@/features/students/StudentProfile";
import { TeacherProfile } from "@/features/teachers/TeacherProfile";
import { useScope } from "@/hooks/useScope";

const PERMISSIONS = [
  "Manage students, teachers, classes, courses and subjects",
  "Record attendance, exams and grades for any class",
  "Schedule lessons with automatic conflict detection",
  "Issue fees, record payments and generate receipts",
  "View all reports and export CSV files",
];

export function ProfilePage() {
  const scope = useScope();
  if (scope.isStudent && scope.student) return <StudentProfile studentId={scope.student.id} />;
  if (scope.isTeacher && scope.teacher) return <TeacherProfile teacherId={scope.teacher.id} />;
  const s = scope.session;
  if (!s) return null;
  return (
    <>
      <PageHeader title="My profile" />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-center gap-4">
            <Avatar name={s.name} size={72} />
            <div>
              <h2 className="text-lg font-semibold">{s.name}</h2>
              <Badge tone="primary">Administrator</Badge>
              <p className="mt-1 flex items-center gap-1 text-sm text-muted"><Mail className="h-3.5 w-3.5" />{s.email}</p>
            </div>
          </div>
        </Card>
        <Card>
          <CardHeader title="Role permissions" />
          <dl className="px-5">{PERMISSIONS.map((p) => <InfoRow key={p} label="Allowed"><span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-success" />{p}</span></InfoRow>)}</dl>
        </Card>
      </div>
    </>
  );
}

