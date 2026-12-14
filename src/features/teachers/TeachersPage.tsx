"use client";

import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { ConfirmDialog } from "@/components/ui/Modal";
import { Avatar, FilterSelect, PageHeader, SearchInput, Toolbar } from "@/components/ui/Misc";
import { TEACHER_STATUSES } from "@/constants";
import { useIndex } from "@/hooks/useIndex";
import { fmtDate } from "@/lib/utils";
import { deleteTeacher } from "@/services/teacherService";
import { useTeachersStore } from "@/stores/teachersStore";
import type { Teacher } from "@/types";
import { TeacherFormModal } from "./TeacherForm";

export function TeachersPage() {
  const router = useRouter();
  const idx = useIndex();
  const teachers = useTeachersStore((s) => s.items);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [subject, setSubject] = useState("all");
  const [editing, setEditing] = useState<Teacher | undefined>();
  const [formOpen, setFormOpen] = useState(false);
  const [toDelete, setToDelete] = useState<Teacher | null>(null);

  const data = useMemo(() => {
    const term = q.trim().toLowerCase();
    return teachers.filter(
      (t) =>
        (status === "all" || t.status === status) &&
        (subject === "all" || t.subjectIds.includes(subject)) &&
        (!term || t.fullName.toLowerCase().includes(term) || t.code.toLowerCase().includes(term) || t.specialization.toLowerCase().includes(term) || t.email.toLowerCase().includes(term)),
    );
  }, [teachers, q, status, subject]);

  const columns: Column<Teacher>[] = [
    {
      key: "name",
      header: "Teacher",
      sortValue: (t) => t.fullName,
      cell: (t) => (
        <div className="flex items-center gap-3">
          <Avatar name={t.fullName} src={t.avatarUrl} size={38} />
          <div className="min-w-0">
            <p className="truncate font-medium">{t.fullName}</p>
            <p className="truncate text-xs text-muted">{t.code} · {t.email}</p>
          </div>
        </div>
      ),
    },
    { key: "spec", header: "Specialization", sortValue: (t) => t.specialization, cell: (t) => t.specialization },
    {
      key: "subjects",
      header: "Subjects",
      cell: (t) => (
        <div className="flex flex-wrap gap-1">
          {t.subjectIds.map((s) => (
            <Badge key={s} tone="primary">{idx.subjects.get(s)?.name ?? "?"}</Badge>
          ))}
        </div>
      ),
    },
    { key: "classes", header: "Classes", sortValue: (t) => t.classIds.length, cell: (t) => t.classIds.length },
    { key: "joined", header: "Joined", sortValue: (t) => t.joiningDate, cell: (t) => fmtDate(t.joiningDate), hideOnMobile: true },
    { key: "status", header: "Status", sortValue: (t) => t.status, cell: (t) => <StatusBadge status={t.status} /> },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (t) => (
        <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <Button variant="ghost" size="icon" aria-label={`View ${t.fullName}`} onClick={() => router.push(`/teachers/${t.id}`)}><Eye className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" aria-label={`Edit ${t.fullName}`} onClick={() => { setEditing(t); setFormOpen(true); }}><Pencil className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" aria-label={`Delete ${t.fullName}`} onClick={() => setToDelete(t)}><Trash2 className="h-4 w-4 text-danger" /></Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Teachers"
        description="Faculty directory, subject and class assignments."
        actions={<Button onClick={() => { setEditing(undefined); setFormOpen(true); }}><Plus className="h-4 w-4" /> Add teacher</Button>}
      />
      <Card>
        <Toolbar>
          <SearchInput value={q} onChange={setQ} placeholder="Search name, ID, specialization…" className="sm:w-72" />
          <FilterSelect value={status} onChange={setStatus} allLabel="All statuses" options={TEACHER_STATUSES.map((s) => ({ value: s, label: s }))} />
          <FilterSelect value={subject} onChange={setSubject} allLabel="All subjects" options={Array.from(idx.subjects.values()).map((s) => ({ value: s.id, label: s.name }))} />
          <span className="text-xs text-muted sm:ml-auto">{data.length} teacher(s)</span>
        </Toolbar>
        <DataTable data={data} columns={columns} rowKey={(t) => t.id} onRowClick={(t) => router.push(`/teachers/${t.id}`)} emptyTitle="No teachers found" />
      </Card>
      <TeacherFormModal open={formOpen} onClose={() => setFormOpen(false)} teacher={editing} />
      <ConfirmDialog
        open={!!toDelete}
        title="Delete teacher?"
        confirmLabel="Delete teacher"
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          if (!toDelete) return;
          const res = deleteTeacher(toDelete.id);
          if (res.ok) toast.success(`${toDelete.fullName} was deleted`);
          else toast.error(res.error);
          setToDelete(null);
        }}
        message={<>This permanently removes <strong className="text-ink">{toDelete?.fullName}</strong>. Teachers who still have classes, courses or lessons cannot be deleted.</>}
      />
    </>
  );
}

