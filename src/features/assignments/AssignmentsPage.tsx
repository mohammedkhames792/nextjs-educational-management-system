"use client";

import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { ConfirmDialog } from "@/components/ui/Modal";
import { FilterSelect, PageHeader, SearchInput, Toolbar } from "@/components/ui/Misc";
import { useIndex } from "@/hooks/useIndex";
import { useScope } from "@/hooks/useScope";
import { fmtDate, todayStr } from "@/lib/utils";
import { deleteAssignment } from "@/services/assignmentService";
import { useAssignmentsStore, useSubmissionsStore } from "@/stores/assignmentsStore";
import { useStudentsStore } from "@/stores/studentsStore";
import type { Assignment } from "@/types";
import { AssignmentFormModal } from "./AssignmentForm";
import { StudentAssignments } from "./StudentAssignments";
import { SubmissionsModal } from "./SubmissionsModal";

export function AssignmentsPage() {
  const scope = useScope();
  const idx = useIndex();
  const assignments = useAssignmentsStore((s) => s.items);
  const submissions = useSubmissionsStore((s) => s.items);
  const students = useStudentsStore((s) => s.items);
  const [q, setQ] = useState("");
  const [classId, setClassId] = useState("all");
  const [status, setStatus] = useState("all");
  const [editing, setEditing] = useState<Assignment | undefined>();
  const [formOpen, setFormOpen] = useState(false);
  const [viewing, setViewing] = useState<Assignment | null>(null);
  const [toDelete, setToDelete] = useState<Assignment | null>(null);

  const data = useMemo(() => {
    const term = q.trim().toLowerCase();
    return assignments.filter((a) => (scope.isAdmin || a.teacherId === scope.teacher?.id) && (classId === "all" || a.classId === classId) && (status === "all" || a.status === status) && (!term || a.title.toLowerCase().includes(term)));
  }, [assignments, q, classId, status, scope]);

  if (scope.isStudent) return scope.student ? <StudentAssignments studentId={scope.student.id} /> : null;

  const stats = (a: Assignment) => {
    const total = students.filter((s) => s.classId === a.classId).length;
    const subs = submissions.filter((s) => s.assignmentId === a.id);
    return { total, submitted: subs.length, pending: subs.filter((s) => s.status === "Submitted").length };
  };
  const columns: Column<Assignment>[] = [
    { key: "title", header: "Assignment", sortValue: (a) => a.title, cell: (a) => <div><p className="font-medium">{a.title}</p><p className="text-xs text-muted">{idx.courses.get(a.courseId)?.code} · {idx.teachers.get(a.teacherId)?.fullName}</p></div> },
    { key: "class", header: "Class", cell: (a) => `Class ${idx.classes.get(a.classId)?.name ?? "—"}` },
    { key: "due", header: "Due", sortValue: (a) => a.dueDate, cell: (a) => <span>{fmtDate(a.dueDate)}{a.status === "Published" && a.dueDate < todayStr() && <Badge tone="danger" className="ml-2">Closed</Badge>}</span> },
    { key: "max", header: "Max", sortValue: (a) => a.maxScore, cell: (a) => a.maxScore, hideOnMobile: true },
    { key: "subs", header: "Submitted", sortValue: (a) => stats(a).submitted, cell: (a) => { const s = stats(a); return <span>{s.submitted}/{s.total}{s.pending > 0 && <Badge tone="warning" className="ml-2">{s.pending} to review</Badge>}</span>; } },
    { key: "status", header: "Status", sortValue: (a) => a.status, cell: (a) => <StatusBadge status={a.status} /> },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (a) => (
        <div className="flex justify-end gap-1">
          <Button size="sm" variant="secondary" onClick={() => setViewing(a)}><Eye className="h-3.5 w-3.5" /> Submissions</Button>
          <Button variant="ghost" size="icon" aria-label={`Edit ${a.title}`} onClick={() => { setEditing(a); setFormOpen(true); }}><Pencil className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" aria-label={`Delete ${a.title}`} onClick={() => setToDelete(a)}><Trash2 className="h-4 w-4 text-danger" /></Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Assignments" description={scope.isTeacher ? "Create assignments and review student submissions." : "All assignments across classes."} actions={<Button onClick={() => { setEditing(undefined); setFormOpen(true); }}><Plus className="h-4 w-4" /> New assignment</Button>} />
      <Card>
        <Toolbar>
          <SearchInput value={q} onChange={setQ} placeholder="Search assignments…" className="sm:w-64" />
          <FilterSelect value={classId} onChange={setClassId} allLabel="All classes" options={Array.from(idx.classes.values()).filter((c) => scope.canSeeClass(c.id)).map((c) => ({ value: c.id, label: `Class ${c.name}` }))} />
          <FilterSelect value={status} onChange={setStatus} allLabel="All statuses" options={[{ value: "Draft", label: "Draft" }, { value: "Published", label: "Published" }]} />
          <span className="text-xs text-muted sm:ml-auto">{data.length} assignment(s)</span>
        </Toolbar>
        <DataTable data={data} columns={columns} rowKey={(a) => a.id} defaultSort={{ key: "due", dir: "desc" }} emptyTitle="No assignments yet" emptyText="Create an assignment to get started." />
      </Card>
      <AssignmentFormModal open={formOpen} onClose={() => setFormOpen(false)} assignment={editing} />
      <SubmissionsModal assignment={viewing ? (assignments.find((a) => a.id === viewing.id) ?? null) : null} onClose={() => setViewing(null)} />
      <ConfirmDialog
        open={!!toDelete}
        title="Delete assignment?"
        confirmLabel="Delete assignment"
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          if (!toDelete) return;
          const res = deleteAssignment(toDelete.id);
          if (res.ok) toast.success("Assignment deleted");
          else toast.error(res.error);
          setToDelete(null);
        }}
        message={<>Delete <strong className="text-ink">{toDelete?.title}</strong> and its {toDelete ? stats(toDelete).submitted : 0} submission(s)?</>}
      />
    </>
  );
}

