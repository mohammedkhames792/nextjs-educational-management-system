"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Field, FormError, inputCls } from "@/components/ui/Form";
import { ConfirmDialog, Modal, ModalFooter } from "@/components/ui/Modal";
import { PageHeader, SearchInput, Toolbar } from "@/components/ui/Misc";
import { subjectSchema, type SubjectFormValues } from "@/lib/schemas";
import { createSubject, deleteSubject, subjectUsage, updateSubject } from "@/services/courseService";
import { useClassesStore } from "@/stores/classesStore";
import { useCoursesStore } from "@/stores/coursesStore";
import { useSubjectsStore } from "@/stores/subjectsStore";
import { useTeachersStore } from "@/stores/teachersStore";
import type { Subject } from "@/types";

function SubjectForm({ subject, onDone }: { subject?: Subject; onDone: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<SubjectFormValues>({
    resolver: zodResolver(subjectSchema),
    defaultValues: subject ? { code: subject.code, name: subject.name, department: subject.department } : { code: "", name: "", department: "" },
  });
  const e = formState.errors;
  const submit = handleSubmit((v) => {
    const res = subject ? updateSubject(subject.id, v) : createSubject(v);
    if (!res.ok) return setError(res.error);
    toast.success(subject ? "Subject updated" : "Subject created");
    onDone();
  });
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <FormError message={error} />
      <Field label="Subject name" required error={e.name?.message}><input className={inputCls} {...register("name")} placeholder="e.g. Geography" /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Code" required error={e.code?.message}><input className={inputCls} {...register("code")} placeholder="GEO" /></Field>
        <Field label="Department" required error={e.department?.message}><input className={inputCls} {...register("department")} placeholder="Humanities" /></Field>
      </div>
      <ModalFooter>
        <Button variant="outline" onClick={onDone}>Cancel</Button>
        <Button type="submit">{subject ? "Save changes" : "Create subject"}</Button>
      </ModalFooter>
    </form>
  );
}

export function SubjectsPage() {
  const subjects = useSubjectsStore((s) => s.items);
  const teachers = useTeachersStore((s) => s.items);
  const classes = useClassesStore((s) => s.items);
  const courses = useCoursesStore((s) => s.items);
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Subject | undefined>();
  const [open, setOpen] = useState(false);
  const [toDelete, setToDelete] = useState<Subject | null>(null);

  const data = useMemo(() => subjects.filter((s) => !q.trim() || `${s.name} ${s.code} ${s.department}`.toLowerCase().includes(q.trim().toLowerCase())), [subjects, q]);
  const columns: Column<Subject>[] = [
    { key: "name", header: "Subject", sortValue: (s) => s.name, cell: (s) => <div><p className="font-medium">{s.name}</p><p className="text-xs text-muted">{s.code}</p></div> },
    { key: "dept", header: "Department", sortValue: (s) => s.department, cell: (s) => <Badge tone="primary">{s.department}</Badge> },
    { key: "teachers", header: "Teachers", sortValue: (s) => teachers.filter((t) => t.subjectIds.includes(s.id)).length, cell: (s) => teachers.filter((t) => t.subjectIds.includes(s.id)).map((t) => t.fullName).join(", ") || "—" },
    { key: "classes", header: "Classes", cell: (s) => classes.filter((c) => c.subjectIds.includes(s.id)).length },
    { key: "courses", header: "Courses", cell: (s) => courses.filter((c) => c.subjectId === s.id).length },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (s) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon" aria-label={`Edit ${s.name}`} onClick={() => { setEditing(s); setOpen(true); }}><Pencil className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" aria-label={`Delete ${s.name}`} onClick={() => setToDelete(s)}><Trash2 className="h-4 w-4 text-danger" /></Button>
        </div>
      ),
    },
  ];
  const usage = toDelete ? subjectUsage(toDelete.id) : null;
  return (
    <>
      <PageHeader title="Subjects" description="Curriculum subjects shared by classes, teachers and courses." actions={<Button onClick={() => { setEditing(undefined); setOpen(true); }}><Plus className="h-4 w-4" /> Add subject</Button>} />
      <Card>
        <Toolbar><SearchInput value={q} onChange={setQ} placeholder="Search subjects…" className="sm:w-72" /></Toolbar>
        <DataTable data={data} columns={columns} rowKey={(s) => s.id} emptyTitle="No subjects found" />
      </Card>
      <Modal open={open} onClose={() => setOpen(false)} title={editing ? "Edit subject" : "Add subject"}>
        <SubjectForm subject={editing} onDone={() => setOpen(false)} />
      </Modal>
      <ConfirmDialog
        open={!!toDelete}
        title="Delete subject?"
        confirmLabel="Delete subject"
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          if (!toDelete) return;
          const res = deleteSubject(toDelete.id);
          if (res.ok) toast.success("Subject deleted");
          else toast.error(res.error);
          setToDelete(null);
        }}
        message={<>Delete <strong className="text-ink">{toDelete?.name}</strong>?{usage && (usage.classes || usage.teachers || usage.courses) ? " It is still in use and cannot be deleted until those links are removed." : ""}</>}
      />
    </>
  );
}

