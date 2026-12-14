"use client";

import { ArrowLeft, Pencil, ShieldAlert, UserPlus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Modal, ModalFooter } from "@/components/ui/Modal";
import { Avatar, EmptyState, InfoRow } from "@/components/ui/Misc";
import { StudentPicker } from "@/components/ui/StudentPicker";
import { useIndex } from "@/hooks/useIndex";
import { useScope } from "@/hooks/useScope";
import { fmtDate } from "@/lib/utils";
import { setCourseEnrollment } from "@/services/courseService";
import { useAssignmentsStore } from "@/stores/assignmentsStore";
import { useStudentsStore } from "@/stores/studentsStore";
import type { Student } from "@/types";
import { CourseFormModal } from "./CourseForm";

function EnrollStudents({ courseId, onClose }: { courseId: string; onClose: () => void }) {
  const idx = useIndex();
  const students = useStudentsStore((s) => s.items);
  const course = idx.courses.get(courseId)!;
  const [selected, setSelected] = useState<string[]>(course.studentIds);
  const sorted = [...students].sort((a, b) => Number(b.classId === course.classId) - Number(a.classId === course.classId) || a.fullName.localeCompare(b.fullName));
  return (
    <>
      <p className="mb-3 text-sm text-muted">Choose which students are enrolled in this course. Students from the course&apos;s own class are listed first.</p>
      <StudentPicker students={sorted} selected={selected} onChange={setSelected} />
      <ModalFooter>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button
          onClick={() => {
            const res = setCourseEnrollment(courseId, selected);
            if (!res.ok) return toast.error(res.error);
            toast.success("Enrollment updated");
            onClose();
          }}
        >
          Save enrollment
        </Button>
      </ModalFooter>
    </>
  );
}

export function CourseDetail({ courseId }: { courseId: string }) {
  const idx = useIndex();
  const scope = useScope();
  const students = useStudentsStore((s) => s.items);
  const assignments = useAssignmentsStore((s) => s.items);
  const [editing, setEditing] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const course = idx.courses.get(courseId);

  if (!course) return <EmptyState icon={ShieldAlert} title="Course not found" action={<Link href="/courses"><Button>Back to courses</Button></Link>} />;
  if (!scope.isAdmin && !(scope.student && course.studentIds.includes(scope.student.id))) return <EmptyState icon={ShieldAlert} title="Access restricted" text="You are not enrolled in this course." action={<Link href="/courses"><Button>Back to courses</Button></Link>} />;

  const enrolled = students.filter((s) => course.studentIds.includes(s.id));
  const courseAssignments = assignments.filter((a) => a.courseId === course.id && (scope.isAdmin || a.status === "Published"));
  const cols: Column<Student>[] = [
    { key: "name", header: "Student", sortValue: (s) => s.fullName, cell: (s) => (scope.isAdmin ? <Link href={`/students/${s.id}`} className="flex items-center gap-2 font-medium hover:text-primary"><Avatar name={s.fullName} size={28} />{s.fullName}</Link> : <span className="flex items-center gap-2 font-medium"><Avatar name={s.fullName} size={28} />{s.fullName}</span>) },
    { key: "class", header: "Class", cell: (s) => `Class ${idx.classes.get(s.classId)?.name ?? "—"}` },
    { key: "status", header: "Status", cell: (s) => <StatusBadge status={s.status} /> },
  ];

  return (
    <div className="space-y-5">
      <Link href="/courses" className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink"><ArrowLeft className="h-4 w-4" /> Back to courses</Link>
      <Card className="p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-semibold text-primary">{course.code}</p>
            <h1 className="mt-1 text-xl font-semibold">{course.name}</h1>
            <p className="mt-2 max-w-2xl text-sm text-muted">{course.description}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={course.status} />
            {scope.isAdmin && <Button variant="outline" onClick={() => setEditing(true)}><Pencil className="h-4 w-4" /> Edit</Button>}
          </div>
        </div>
        <dl className="mt-4 grid divide-y divide-line sm:grid-cols-2 sm:gap-x-8 sm:divide-y-0">
          <div className="divide-y divide-line">
            <InfoRow label="Subject">{idx.subjects.get(course.subjectId)?.name}</InfoRow>
            <InfoRow label="Instructor">{idx.teachers.get(course.teacherId)?.fullName ?? "—"}</InfoRow>
          </div>
          <div className="divide-y divide-line">
            <InfoRow label="Class">Class {idx.classes.get(course.classId)?.name}</InfoRow>
            <InfoRow label="Duration / enrollment">{course.durationWeeks} weeks · {course.studentIds.length} student(s)</InfoRow>
          </div>
        </dl>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Enrolled students" description={`${enrolled.length} enrolled`} action={scope.isAdmin && <Button size="sm" onClick={() => setEnrolling(true)}><UserPlus className="h-3.5 w-3.5" /> Manage</Button>} />
          <DataTable data={enrolled} columns={cols} rowKey={(s) => s.id} pageSize={8} emptyTitle="No students enrolled" />
        </Card>
        <Card>
          <CardHeader title="Assignments" description={`${courseAssignments.length} for this course`} />
          <ul className="divide-y divide-line">
            {courseAssignments.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                <div className="min-w-0"><p className="truncate font-medium">{a.title}</p><p className="text-xs text-muted">Due {fmtDate(a.dueDate)} · {a.maxScore} pts</p></div>
                <StatusBadge status={a.status} />
              </li>
            ))}
            {!courseAssignments.length && <li><EmptyState title="No assignments yet" /></li>}
          </ul>
        </Card>
      </div>
      {scope.isAdmin && (
        <>
          <CourseFormModal open={editing} onClose={() => setEditing(false)} course={course} />
          <Modal open={enrolling} onClose={() => setEnrolling(false)} title={`Enroll students · ${course.code}`}>
            <EnrollStudents courseId={course.id} onClose={() => setEnrolling(false)} />
          </Modal>
        </>
      )}
    </div>
  );
}

