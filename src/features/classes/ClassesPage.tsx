"use client";

import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { ConfirmDialog } from "@/components/ui/Modal";
import { FilterSelect, PageHeader, ProgressBar, SearchInput, Toolbar } from "@/components/ui/Misc";
import { GRADE_LEVELS } from "@/constants";
import { useIndex } from "@/hooks/useIndex";
import { useScope } from "@/hooks/useScope";
import { deleteClass } from "@/services/classService";
import { useClassesStore } from "@/stores/classesStore";
import { useStudentsStore } from "@/stores/studentsStore";
import { useUiStore } from "@/stores/uiStore";
import type { ClassRoom } from "@/types";
import { ClassFormModal } from "./ClassForm";

export function ClassesPage() {
  const router = useRouter();
  const scope = useScope();
  const idx = useIndex();
  const classes = useClassesStore((s) => s.items);
  const students = useStudentsStore((s) => s.items);
  const year = useUiStore((s) => s.academicYear);
  const [q, setQ] = useState("");
  const [grade, setGrade] = useState("all");
  const [editing, setEditing] = useState<ClassRoom | undefined>();
  const [formOpen, setFormOpen] = useState(false);
  const [toDelete, setToDelete] = useState<ClassRoom | null>(null);

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    students.forEach((s) => m.set(s.classId, (m.get(s.classId) ?? 0) + 1));
    return m;
  }, [students]);

  const data = useMemo(() => {
    const term = q.trim().toLowerCase();
    return classes.filter((c) => scope.canSeeClass(c.id) && c.academicYear === year && (grade === "all" || c.gradeLevel === Number(grade)) && (!term || c.name.toLowerCase().includes(term) || (idx.teachers.get(c.teacherId)?.fullName.toLowerCase().includes(term) ?? false)));
  }, [classes, q, grade, year, scope, idx.teachers]);

  const columns: Column<ClassRoom>[] = [
    { key: "name", header: "Class", sortValue: (c) => c.name, cell: (c) => <div><p className="font-semibold">Class {c.name}</p><p className="text-xs text-muted">{c.code} · {c.room}</p></div> },
    { key: "grade", header: "Grade", sortValue: (c) => c.gradeLevel, cell: (c) => `Grade ${c.gradeLevel}` },
    { key: "teacher", header: "Class teacher", sortValue: (c) => idx.teachers.get(c.teacherId)?.fullName ?? "", cell: (c) => idx.teachers.get(c.teacherId)?.fullName ?? "Unassigned" },
    {
      key: "students",
      header: "Enrollment",
      sortValue: (c) => counts.get(c.id) ?? 0,
      cell: (c) => {
        const n = counts.get(c.id) ?? 0;
        const p = (n / c.capacity) * 100;
        return (
          <div className="w-36">
            <p className="mb-1 text-xs text-muted">{n} / {c.capacity} students</p>
            <ProgressBar value={p} tone={p >= 100 ? "danger" : p >= 85 ? "warning" : "primary"} />
          </div>
        );
      },
    },
    { key: "subjects", header: "Subjects", sortValue: (c) => c.subjectIds.length, cell: (c) => c.subjectIds.length, hideOnMobile: true },
    { key: "year", header: "Year", cell: (c) => c.academicYear, hideOnMobile: true },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (c) => (
        <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <Button variant="ghost" size="icon" aria-label={`View class ${c.name}`} onClick={() => router.push(`/classes/${c.id}`)}><Eye className="h-4 w-4" /></Button>
          {scope.isAdmin && (
            <>
              <Button variant="ghost" size="icon" aria-label={`Edit class ${c.name}`} onClick={() => { setEditing(c); setFormOpen(true); }}><Pencil className="h-4 w-4" /></Button>
              <Button variant="ghost" size="icon" aria-label={`Delete class ${c.name}`} onClick={() => setToDelete(c)}><Trash2 className="h-4 w-4 text-danger" /></Button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title={scope.isAdmin ? "Classes" : "My Classes"}
        description={`Academic year ${year}`}
        actions={scope.isAdmin && <Button onClick={() => { setEditing(undefined); setFormOpen(true); }}><Plus className="h-4 w-4" /> Create class</Button>}
      />
      <Card>
        <Toolbar>
          <SearchInput value={q} onChange={setQ} placeholder="Search class or teacher…" className="sm:w-72" />
          <FilterSelect value={grade} onChange={setGrade} allLabel="All grades" options={GRADE_LEVELS.map((g) => ({ value: String(g), label: `Grade ${g}` }))} />
          <span className="text-xs text-muted sm:ml-auto">{data.length} class(es)</span>
        </Toolbar>
        <DataTable data={data} columns={columns} rowKey={(c) => c.id} onRowClick={(c) => router.push(`/classes/${c.id}`)} emptyTitle="No classes for this academic year" emptyText="Change the academic year in the top bar or create a class." />
      </Card>
      {scope.isAdmin && <ClassFormModal open={formOpen} onClose={() => setFormOpen(false)} cls={editing} />}
      <ConfirmDialog
        open={!!toDelete}
        title="Delete class?"
        confirmLabel="Delete class"
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          if (!toDelete) return;
          const res = deleteClass(toDelete.id);
          if (res.ok) toast.success(`Class ${toDelete.name} deleted`);
          else toast.error(res.error);
          setToDelete(null);
        }}
        message={<>Delete <strong className="text-ink">Class {toDelete?.name}</strong>? Classes with students, courses, lessons, exams or assignments cannot be deleted.</>}
      />
    </>
  );
}

