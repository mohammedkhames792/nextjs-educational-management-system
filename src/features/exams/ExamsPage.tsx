"use client";

import { ClipboardCheck, Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { ConfirmDialog } from "@/components/ui/Modal";
import { FilterSelect, PageHeader, SearchInput, Tabs, Toolbar } from "@/components/ui/Misc";
import { EXAM_STATUSES } from "@/constants";
import { useIndex } from "@/hooks/useIndex";
import { useScope } from "@/hooks/useScope";
import { fmtDate } from "@/lib/utils";
import { deleteExam, gradeCount } from "@/services/examService";
import { useExamsStore } from "@/stores/examsStore";
import { useGradesStore } from "@/stores/gradesStore";
import { useStudentsStore } from "@/stores/studentsStore";
import type { Exam } from "@/types";
import { ExamFormModal } from "./ExamForm";
import { GradeEntryModal } from "./GradeEntryModal";
import { ResultsPanel } from "./ResultsPanel";
import { StudentGrades } from "./StudentGrades";

export function ExamsPage() {
  const scope = useScope();
  const idx = useIndex();
  const exams = useExamsStore((s) => s.items);
  const grades = useGradesStore((s) => s.items);
  const students = useStudentsStore((s) => s.items);
  const [tab, setTab] = useState<"exams" | "results">("exams");
  const [q, setQ] = useState("");
  const [classId, setClassId] = useState("all");
  const [status, setStatus] = useState("all");
  const [editing, setEditing] = useState<Exam | undefined>();
  const [formOpen, setFormOpen] = useState(false);
  const [gradeExam, setGradeExam] = useState<Exam | null>(null);
  const [toDelete, setToDelete] = useState<Exam | null>(null);

  const canManage = (e: Exam) => scope.isAdmin || (scope.isTeacher && !!scope.teacher && scope.teacher.classIds.includes(e.classId) && scope.teacher.subjectIds.includes(e.subjectId));

  const data = useMemo(() => {
    const term = q.trim().toLowerCase();
    return exams.filter((e) => {
      if (!scope.canSeeClass(e.classId)) return false;
      if (scope.isTeacher && scope.teacher && !scope.teacher.subjectIds.includes(e.subjectId)) return false;
      return (classId === "all" || e.classId === classId) && (status === "all" || e.status === status) && (!term || e.name.toLowerCase().includes(term) || (idx.subjects.get(e.subjectId)?.name.toLowerCase().includes(term) ?? false));
    });
  }, [exams, q, classId, status, scope, idx.subjects]);

  if (scope.isStudent) return scope.student ? <StudentGrades studentId={scope.student.id} /> : null;

  const graded = (e: Exam) => grades.filter((g) => g.examId === e.id).length;
  const size = (e: Exam) => students.filter((s) => s.classId === e.classId).length;
  const columns: Column<Exam>[] = [
    { key: "name", header: "Exam", sortValue: (e) => e.name, cell: (e) => <span className="font-medium">{e.name}</span> },
    { key: "subject", header: "Subject", sortValue: (e) => idx.subjects.get(e.subjectId)?.name ?? "", cell: (e) => idx.subjects.get(e.subjectId)?.name ?? "—" },
    { key: "class", header: "Class", cell: (e) => `Class ${idx.classes.get(e.classId)?.name ?? "—"}` },
    { key: "date", header: "Date", sortValue: (e) => e.date, cell: (e) => fmtDate(e.date) },
    { key: "score", header: "Max / Pass", cell: (e) => `${e.maxScore} / ${e.passScore}`, hideOnMobile: true },
    { key: "graded", header: "Graded", sortValue: (e) => graded(e), cell: (e) => `${graded(e)} / ${size(e)}` },
    { key: "status", header: "Status", sortValue: (e) => e.status, cell: (e) => <StatusBadge status={e.status} /> },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (e) =>
        canManage(e) ? (
          <div className="flex justify-end gap-1">
            <Button size="sm" variant="secondary" onClick={() => setGradeExam(e)}><ClipboardCheck className="h-3.5 w-3.5" /> Grades</Button>
            <Button variant="ghost" size="icon" aria-label={`Edit ${e.name}`} onClick={() => { setEditing(e); setFormOpen(true); }}><Pencil className="h-4 w-4" /></Button>
            <Button variant="ghost" size="icon" aria-label={`Delete ${e.name}`} onClick={() => setToDelete(e)}><Trash2 className="h-4 w-4 text-danger" /></Button>
          </div>
        ) : null,
    },
  ];

  return (
    <>
      <PageHeader
        title="Exams & Grades"
        description={scope.isTeacher ? "Exams and results for your assigned classes and subjects." : "Schedule exams, record grades and analyse performance."}
        actions={<Button onClick={() => { setEditing(undefined); setFormOpen(true); }}><Plus className="h-4 w-4" /> Schedule exam</Button>}
      />
      <Tabs tabs={[{ id: "exams", label: "Exams" }, { id: "results", label: "Results & analytics" }]} value={tab} onChange={setTab} />
      <div className="mt-5">
        {tab === "exams" ? (
          <Card>
            <Toolbar>
              <SearchInput value={q} onChange={setQ} placeholder="Search exams…" className="sm:w-64" />
              <FilterSelect value={classId} onChange={setClassId} allLabel="All classes" options={Array.from(idx.classes.values()).filter((c) => scope.canSeeClass(c.id)).map((c) => ({ value: c.id, label: `Class ${c.name}` }))} />
              <FilterSelect value={status} onChange={setStatus} allLabel="All statuses" options={EXAM_STATUSES.map((s) => ({ value: s, label: s }))} />
              <span className="text-xs text-muted sm:ml-auto">{data.length} exam(s)</span>
            </Toolbar>
            <DataTable data={data} columns={columns} rowKey={(e) => e.id} defaultSort={{ key: "date", dir: "desc" }} emptyTitle="No exams found" />
          </Card>
        ) : (
          <ResultsPanel onEditGrades={setGradeExam} canManage={canManage} />
        )}
      </div>
      <ExamFormModal open={formOpen} onClose={() => setFormOpen(false)} exam={editing} />
      <GradeEntryModal exam={gradeExam} onClose={() => setGradeExam(null)} />
      <ConfirmDialog
        open={!!toDelete}
        title="Delete exam?"
        confirmLabel="Delete exam"
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          if (!toDelete) return;
          const res = deleteExam(toDelete.id);
          if (res.ok) toast.success("Exam deleted");
          else toast.error(res.error);
          setToDelete(null);
        }}
        message={<>Delete <strong className="text-ink">{toDelete?.name}</strong>? {toDelete ? gradeCount(toDelete.id) : 0} recorded grade(s) will also be removed.</>}
      />
    </>
  );
}

