"use client";

import { Download, Eye, Pencil, Plus, Trash2, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { ConfirmDialog } from "@/components/ui/Modal";
import { Avatar, FilterSelect, PageHeader, SearchInput, Toolbar } from "@/components/ui/Misc";
import { StatusBadge } from "@/components/ui/Badge";
import { STUDENT_STATUSES } from "@/constants";
import { useIndex } from "@/hooks/useIndex";
import { useScope } from "@/hooks/useScope";
import { downloadCsv } from "@/lib/csv";
import { attendanceStats } from "@/lib/selectors";
import { fmtDate } from "@/lib/utils";
import { deleteStudent, studentImpact } from "@/services/studentService";
import { useAttendanceStore } from "@/stores/attendanceStore";
import { useStudentsStore } from "@/stores/studentsStore";
import type { Student } from "@/types";
import { StudentFormModal } from "./StudentForm";

export function StudentsPage() {
  const router = useRouter();
  const scope = useScope();
  const idx = useIndex();
  const students = useStudentsStore((s) => s.items);
  const attendance = useAttendanceStore((s) => s.items);
  const [q, setQ] = useState("");
  const [classId, setClassId] = useState("all");
  const [status, setStatus] = useState("all");
  const [gender, setGender] = useState("all");
  const [editing, setEditing] = useState<Student | undefined>();
  const [formOpen, setFormOpen] = useState(false);
  const [toDelete, setToDelete] = useState<Student | null>(null);

  const classes = useMemo(() => Array.from(idx.classes.values()).filter((c) => scope.canSeeClass(c.id)), [idx.classes, scope]);
  const rates = useMemo(() => {
    const by = new Map<string, typeof attendance>();
    attendance.forEach((r) => by.set(r.studentId, [...(by.get(r.studentId) ?? []), r]));
    return new Map(Array.from(by).map(([id, recs]) => [id, attendanceStats(recs).rate]));
  }, [attendance]);

  const data = useMemo(() => {
    const term = q.trim().toLowerCase();
    return students.filter(
      (s) =>
        scope.canSeeClass(s.classId) &&
        (classId === "all" || s.classId === classId) &&
        (status === "all" || s.status === status) &&
        (gender === "all" || s.gender === gender) &&
        (!term || s.fullName.toLowerCase().includes(term) || s.code.toLowerCase().includes(term) || s.email.toLowerCase().includes(term)),
    );
  }, [students, q, classId, status, gender, scope]);

  const columns: Column<Student>[] = [
    {
      key: "name",
      header: "Student",
      sortValue: (s) => s.fullName,
      cell: (s) => (
        <div className="flex items-center gap-3">
          <Avatar name={s.fullName} src={s.avatarUrl} size={38} />
          <div className="min-w-0">
            <p className="truncate font-medium">{s.fullName}</p>
            <p className="truncate text-xs text-muted">{s.code}</p>
          </div>
        </div>
      ),
    },
    { key: "class", header: "Class", sortValue: (s) => idx.classes.get(s.classId)?.name ?? "", cell: (s) => `Class ${idx.classes.get(s.classId)?.name ?? "—"}` },
    {
      key: "contact",
      header: "Contact",
      cell: (s) => (
        <div className="min-w-0 text-xs">
          <p className="truncate">{s.email}</p>
          <p className="text-muted">{s.phone}</p>
        </div>
      ),
    },
    { key: "attendance", header: "Attendance", sortValue: (s) => rates.get(s.id) ?? 0, cell: (s) => (rates.has(s.id) ? `${rates.get(s.id)}%` : "—") },
    { key: "enrolled", header: "Enrolled", sortValue: (s) => s.enrollmentDate, cell: (s) => fmtDate(s.enrollmentDate), hideOnMobile: true },
    { key: "status", header: "Status", sortValue: (s) => s.status, cell: (s) => <StatusBadge status={s.status} /> },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (s) => (
        <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <Button variant="ghost" size="icon" aria-label={`View ${s.fullName}`} onClick={() => router.push(`/students/${s.id}`)}>
            <Eye className="h-4 w-4" />
          </Button>
          {scope.isAdmin && (
            <>
              <Button variant="ghost" size="icon" aria-label={`Edit ${s.fullName}`} onClick={() => { setEditing(s); setFormOpen(true); }}>
                <Pencil className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" aria-label={`Delete ${s.fullName}`} onClick={() => setToDelete(s)}>
                <Trash2 className="h-4 w-4 text-danger" />
              </Button>
            </>
          )}
        </div>
      ),
    },
  ];

  const impact = toDelete ? studentImpact(toDelete.id) : null;
  const exportCsv = () => {
    downloadCsv("students", [
      ["ID", "Name", "Class", "Email", "Phone", "Gender", "Status", "Enrolled"],
      ...data.map((s) => [s.code, s.fullName, idx.classes.get(s.classId)?.name, s.email, s.phone, s.gender, s.status, s.enrollmentDate]),
    ]);
    toast.success("Student list exported");
  };

  return (
    <>
      <PageHeader
        title={scope.isAdmin ? "Students" : "My Students"}
        description={scope.isAdmin ? "Manage enrollment, profiles and academic status." : "Students in the classes you teach."}
        actions={
          <>
            <Button variant="outline" onClick={exportCsv}>
              <Download className="h-4 w-4" /> Export
            </Button>
            {scope.isAdmin && (
              <Button onClick={() => { setEditing(undefined); setFormOpen(true); }}>
                <Plus className="h-4 w-4" /> Add student
              </Button>
            )}
          </>
        }
      />
      <Card>
        <Toolbar>
          <SearchInput value={q} onChange={setQ} placeholder="Search name, ID or email…" className="sm:w-72" />
          <FilterSelect value={classId} onChange={setClassId} allLabel="All classes" options={classes.map((c) => ({ value: c.id, label: `Class ${c.name}` }))} />
          <FilterSelect value={status} onChange={setStatus} allLabel="All statuses" options={STUDENT_STATUSES.map((s) => ({ value: s, label: s }))} />
          <FilterSelect value={gender} onChange={setGender} allLabel="All genders" options={["Female", "Male", "Other"].map((s) => ({ value: s, label: s }))} />
          <span className="text-xs text-muted sm:ml-auto">{data.length} student(s)</span>
        </Toolbar>
        <DataTable data={data} columns={columns} rowKey={(s) => s.id} onRowClick={(s) => router.push(`/students/${s.id}`)} emptyTitle="No students found" emptyText="No students match your filters." pageSize={10} />
      </Card>

      {scope.isAdmin && <StudentFormModal open={formOpen} onClose={() => setFormOpen(false)} student={editing} />}
      <ConfirmDialog
        open={!!toDelete}
        title="Delete student?"
        confirmLabel="Delete student"
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          if (!toDelete) return;
          const res = deleteStudent(toDelete.id);
          if (res.ok) toast.success(`${toDelete.fullName} was deleted`);
          else toast.error(res.error);
          setToDelete(null);
        }}
        message={
          <div className="space-y-2">
            <p>
              <strong className="text-ink">{toDelete?.fullName}</strong> and all related records will be permanently removed:
            </p>
            {impact && (
              <ul className="list-inside list-disc text-xs">
                <li>{impact.attendance} attendance record(s)</li>
                <li>{impact.grades} grade(s)</li>
                <li>{impact.submissions} submission(s)</li>
                <li>{impact.fees} fee record(s)</li>
              </ul>
            )}
          </div>
        }
      />
      {!students.length && <p className="mt-4 flex items-center gap-2 text-sm text-muted"><Users className="h-4 w-4" /> No students yet.</p>}
    </>
  );
}

