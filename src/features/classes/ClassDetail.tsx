"use client";

import { ArrowLeft, CalendarCheck, Pencil, ShieldAlert, UserPlus } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Modal, ModalFooter } from "@/components/ui/Modal";
import { Avatar, EmptyState, ProgressBar } from "@/components/ui/Misc";
import { StudentPicker } from "@/components/ui/StudentPicker";
import { WeeklyGrid } from "@/features/timetable/WeeklyGrid";
import { useIndex } from "@/hooks/useIndex";
import { useScope } from "@/hooks/useScope";
import { attendanceStats } from "@/lib/selectors";
import { moveStudentsToClass } from "@/services/studentService";
import { useAttendanceStore } from "@/stores/attendanceStore";
import { useCoursesStore } from "@/stores/coursesStore";
import { useStudentsStore } from "@/stores/studentsStore";
import { useTimetableStore } from "@/stores/timetableStore";
import type { Student } from "@/types";
import { ClassFormModal } from "./ClassForm";

function AssignStudents({ classId, onClose }: { classId: string; onClose: () => void }) {
  const idx = useIndex();
  const students = useStudentsStore((s) => s.items);
  const cls = idx.classes.get(classId)!;
  const current = students.filter((s) => s.classId === classId).map((s) => s.id);
  const [selected, setSelected] = useState<string[]>(current);
  const incoming = selected.filter((id) => !current.includes(id)).length;
  const free = cls.capacity - current.length;
  const save = () => {
    const res = moveStudentsToClass(classId, selected.filter((id) => !current.includes(id)));
    if (!res.ok) return toast.error(res.error);
    toast.success(`${res.data} student(s) assigned to class ${cls.name}`);
    onClose();
  };
  return (
    <>
      <p className="mb-3 text-sm text-muted">Select students to move into Class {cls.name}. Remaining capacity: <strong className="text-ink">{free}</strong>. Current members are locked — transfer them from the student profile.</p>
      <StudentPicker students={students} selected={selected} onChange={setSelected} lockedIds={current} />
      {incoming > free && <p className="mt-2 text-xs text-danger-ink">Selection exceeds the class capacity by {incoming - free}.</p>}
      <ModalFooter>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button onClick={save} disabled={incoming === 0}>Assign {incoming || ""} student(s)</Button>
      </ModalFooter>
    </>
  );
}

export function ClassDetail({ classId }: { classId: string }) {
  const idx = useIndex();
  const scope = useScope();
  const students = useStudentsStore((s) => s.items);
  const courses = useCoursesStore((s) => s.items);
  const timetable = useTimetableStore((s) => s.items);
  const attendance = useAttendanceStore((s) => s.items);
  const [assigning, setAssigning] = useState(false);
  const [editing, setEditing] = useState(false);
  const cls = idx.classes.get(classId);

  const members = useMemo(() => students.filter((s) => s.classId === classId), [students, classId]);
  const rate = useMemo(() => attendanceStats(attendance.filter((r) => r.classId === classId)).rate, [attendance, classId]);

  if (!cls) return <EmptyState icon={ShieldAlert} title="Class not found" action={<Link href="/classes"><Button>Back to classes</Button></Link>} />;
  if (!scope.canSeeClass(cls.id)) return <EmptyState icon={ShieldAlert} title="Access restricted" text="This is not one of your assigned classes." action={<Link href="/classes"><Button>Back to classes</Button></Link>} />;

  const teacher = idx.teachers.get(cls.teacherId);
  const classCourses = courses.filter((c) => c.classId === cls.id);
  const pct = (members.length / cls.capacity) * 100;
  const cols: Column<Student>[] = [
    { key: "name", header: "Student", sortValue: (s) => s.fullName, cell: (s) => <Link href={`/students/${s.id}`} className="flex items-center gap-2 font-medium hover:text-primary"><Avatar name={s.fullName} src={s.avatarUrl} size={28} />{s.fullName}</Link> },
    { key: "code", header: "ID", cell: (s) => s.code, hideOnMobile: true },
    { key: "email", header: "Email", cell: (s) => s.email, hideOnMobile: true },
    { key: "status", header: "Status", cell: (s) => <StatusBadge status={s.status} /> },
  ];

  return (
    <div className="space-y-5">
      <Link href="/classes" className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink"><ArrowLeft className="h-4 w-4" /> Back to classes</Link>
      <Card className="p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-2"><h1 className="text-xl font-semibold">Class {cls.name}</h1><Badge tone="primary">Grade {cls.gradeLevel}</Badge></div>
            <p className="mt-1 text-sm text-muted">{cls.code} · {cls.academicYear} · Homeroom {cls.room}</p>
            <p className="mt-1 text-sm">Class teacher: {teacher ? <Link className="font-medium text-primary hover:underline" href={scope.isAdmin ? `/teachers/${teacher.id}` : "#"}>{teacher.fullName}</Link> : "Unassigned"}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={`/attendance?classId=${cls.id}`}><Button variant="outline"><CalendarCheck className="h-4 w-4" /> Attendance</Button></Link>
            {scope.isAdmin && <Button variant="outline" onClick={() => setEditing(true)}><Pencil className="h-4 w-4" /> Edit</Button>}
            {scope.isAdmin && <Button onClick={() => setAssigning(true)}><UserPlus className="h-4 w-4" /> Assign students</Button>}
          </div>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-surface2 p-4">
            <p className="text-xs text-muted">Capacity</p>
            <p className="mt-0.5 text-lg font-semibold">{members.length} / {cls.capacity}</p>
            <div className="mt-2"><ProgressBar value={pct} tone={pct >= 100 ? "danger" : pct >= 85 ? "warning" : "primary"} /></div>
          </div>
          <div className="rounded-xl bg-surface2 p-4"><p className="text-xs text-muted">Attendance rate</p><p className="mt-0.5 text-lg font-semibold">{rate}%</p></div>
          <div className="rounded-xl bg-surface2 p-4"><p className="text-xs text-muted">Courses</p><p className="mt-0.5 text-lg font-semibold">{classCourses.length}</p></div>
        </div>
      </Card>

      <Card>
        <CardHeader title="Subjects & instructors" />
        <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
          {cls.subjectIds.map((sid) => {
            const t = Array.from(idx.teachers.values()).find((x) => x.subjectIds.includes(sid) && x.classIds.includes(cls.id));
            return (
              <div key={sid} className="rounded-xl border border-line p-3">
                <p className="text-sm font-semibold">{idx.subjects.get(sid)?.name}</p>
                <p className="text-xs text-muted">{t?.fullName ?? "No teacher assigned"}</p>
              </div>
            );
          })}
        </div>
      </Card>

      <Card>
        <CardHeader title="Students" description={`${members.length} enrolled`} />
        <DataTable data={members} columns={cols} rowKey={(s) => s.id} pageSize={8} emptyTitle="No students in this class yet" />
      </Card>

      <Card>
        <CardHeader title="Class timetable" />
        <div className="p-4"><WeeklyGrid entries={timetable.filter((t) => t.classId === cls.id)} show="teacher" /></div>
      </Card>

      {scope.isAdmin && (
        <>
          <Modal open={assigning} onClose={() => setAssigning(false)} title={`Assign students to Class ${cls.name}`} size="md">
            <AssignStudents classId={cls.id} onClose={() => setAssigning(false)} />
          </Modal>
          <ClassFormModal open={editing} onClose={() => setEditing(false)} cls={cls} />
        </>
      )}
    </div>
  );
}

