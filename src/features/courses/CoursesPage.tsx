"use client";

import { BookOpen, Eye, Pencil, Plus, Trash2, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { ConfirmDialog } from "@/components/ui/Modal";
import { EmptyState, FilterSelect, PageHeader, SearchInput, Toolbar } from "@/components/ui/Misc";
import { COURSE_STATUSES } from "@/constants";
import { useIndex } from "@/hooks/useIndex";
import { useScope } from "@/hooks/useScope";
import { deleteCourse } from "@/services/courseService";
import { useCoursesStore } from "@/stores/coursesStore";
import type { Course } from "@/types";
import { CourseFormModal } from "./CourseForm";

export function CoursesPage() {
  const router = useRouter();
  const scope = useScope();
  const idx = useIndex();
  const courses = useCoursesStore((s) => s.items);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [classId, setClassId] = useState("all");
  const [subjectId, setSubjectId] = useState("all");
  const [editing, setEditing] = useState<Course | undefined>();
  const [formOpen, setFormOpen] = useState(false);
  const [toDelete, setToDelete] = useState<Course | null>(null);

  const data = useMemo(() => {
    const term = q.trim().toLowerCase();
    return courses.filter(
      (c) =>
        (scope.isAdmin || (scope.student ? c.studentIds.includes(scope.student.id) : false)) &&
        (status === "all" || c.status === status) &&
        (classId === "all" || c.classId === classId) &&
        (subjectId === "all" || c.subjectId === subjectId) &&
        (!term || c.name.toLowerCase().includes(term) || c.code.toLowerCase().includes(term)),
    );
  }, [courses, q, status, classId, subjectId, scope]);

  const columns: Column<Course>[] = [
    { key: "name", header: "Course", sortValue: (c) => c.name, cell: (c) => <div><p className="font-medium">{c.name}</p><p className="text-xs text-muted">{c.code}</p></div> },
    { key: "subject", header: "Subject", sortValue: (c) => idx.subjects.get(c.subjectId)?.name ?? "", cell: (c) => idx.subjects.get(c.subjectId)?.name ?? "—" },
    { key: "teacher", header: "Instructor", cell: (c) => idx.teachers.get(c.teacherId)?.fullName ?? "—" },
    { key: "class", header: "Class", cell: (c) => `Class ${idx.classes.get(c.classId)?.name ?? "—"}` },
    { key: "duration", header: "Duration", sortValue: (c) => c.durationWeeks, cell: (c) => `${c.durationWeeks} wks`, hideOnMobile: true },
    { key: "enrolled", header: "Enrolled", sortValue: (c) => c.studentIds.length, cell: (c) => <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5 text-muted" />{c.studentIds.length}</span> },
    { key: "status", header: "Status", sortValue: (c) => c.status, cell: (c) => <StatusBadge status={c.status} /> },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (c) => (
        <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <Button variant="ghost" size="icon" aria-label={`View ${c.name}`} onClick={() => router.push(`/courses/${c.id}`)}><Eye className="h-4 w-4" /></Button>
          {scope.isAdmin && (
            <>
              <Button variant="ghost" size="icon" aria-label={`Edit ${c.name}`} onClick={() => { setEditing(c); setFormOpen(true); }}><Pencil className="h-4 w-4" /></Button>
              <Button variant="ghost" size="icon" aria-label={`Delete ${c.name}`} onClick={() => setToDelete(c)}><Trash2 className="h-4 w-4 text-danger" /></Button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title={scope.isAdmin ? "Courses" : "My Courses"}
        description={scope.isAdmin ? "Course catalogue, instructors and enrollment." : "Courses you are enrolled in."}
        actions={scope.isAdmin && <Button onClick={() => { setEditing(undefined); setFormOpen(true); }}><Plus className="h-4 w-4" /> Create course</Button>}
      />
      {scope.isStudent ? (
        data.length ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {data.map((c) => (
              <Link key={c.id} href={`/courses/${c.id}`}>
                <Card className="h-full p-5 transition hover:-translate-y-0.5 hover:shadow-md">
                  <div className="flex items-center justify-between"><span className="text-xs font-semibold text-primary">{c.code}</span><StatusBadge status={c.status} /></div>
                  <p className="mt-2 text-lg font-semibold">{c.name}</p>
                  <p className="mt-1 text-sm text-muted">{idx.subjects.get(c.subjectId)?.name}</p>
                  <p className="mt-4 text-xs text-muted">Instructor: {idx.teachers.get(c.teacherId)?.fullName ?? "—"}</p>
                  <p className="text-xs text-muted">{c.durationWeeks} weeks · {c.studentIds.length} classmates</p>
                </Card>
              </Link>
            ))}
          </div>
        ) : (
          <Card><EmptyState icon={BookOpen} title="You are not enrolled in any courses yet" /></Card>
        )
      ) : (
        <Card>
          <Toolbar>
            <SearchInput value={q} onChange={setQ} placeholder="Search course name or code…" className="sm:w-72" />
            <FilterSelect value={status} onChange={setStatus} allLabel="All statuses" options={COURSE_STATUSES.map((s) => ({ value: s, label: s }))} />
            <FilterSelect value={classId} onChange={setClassId} allLabel="All classes" options={Array.from(idx.classes.values()).map((c) => ({ value: c.id, label: `Class ${c.name}` }))} />
            <FilterSelect value={subjectId} onChange={setSubjectId} allLabel="All subjects" options={Array.from(idx.subjects.values()).map((s) => ({ value: s.id, label: s.name }))} />
            <span className="text-xs text-muted sm:ml-auto">{data.length} course(s)</span>
          </Toolbar>
          <DataTable data={data} columns={columns} rowKey={(c) => c.id} onRowClick={(c) => router.push(`/courses/${c.id}`)} emptyTitle="No courses found" />
        </Card>
      )}
      {scope.isAdmin && <CourseFormModal open={formOpen} onClose={() => setFormOpen(false)} course={editing} />}
      <ConfirmDialog
        open={!!toDelete}
        title="Delete course?"
        confirmLabel="Delete course"
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          if (!toDelete) return;
          const res = deleteCourse(toDelete.id);
          if (res.ok) toast.success("Course deleted");
          else toast.error(res.error);
          setToDelete(null);
        }}
        message={<>Delete <strong className="text-ink">{toDelete?.name}</strong>? Its enrollment list will be removed. Courses with assignments cannot be deleted.</>}
      />
    </>
  );
}

