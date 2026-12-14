"use client";

import { Calendar, FileUp, FileText, MessageSquare } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Field, FormError, textareaCls } from "@/components/ui/Form";
import { Modal, ModalFooter } from "@/components/ui/Modal";
import { EmptyState, PageHeader, SearchInput } from "@/components/ui/Misc";
import { useIndex } from "@/hooks/useIndex";
import { assignmentStatusFor } from "@/lib/selectors";
import { cn, fmtDate, formatBytes } from "@/lib/utils";
import { submitAssignment } from "@/services/assignmentService";
import { useAssignmentsStore, useSubmissionsStore } from "@/stores/assignmentsStore";
import type { Assignment, AssignmentStatus, Submission } from "@/types";

function FilePreview({ file }: { file: File }) {
  const url = useMemo(() => (file.type.startsWith("image/") ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => {
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [url]);
  return (
    <div className="flex items-center gap-3 rounded-xl border border-line bg-surface2 p-3">
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="Preview of selected file" className="h-14 w-14 rounded-lg object-cover" />
      ) : (
        <span className="grid h-14 w-14 place-items-center rounded-lg bg-primary-soft text-primary"><FileText className="h-6 w-6" /></span>
      )}
      <div className="min-w-0 text-sm">
        <p className="truncate font-medium">{file.name}</p>
        <p className="text-xs text-muted">{formatBytes(file.size)} · {file.type || "unknown type"}</p>
      </div>
    </div>
  );
}

function SubmitForm({ assignment, studentId, existing, onDone }: { assignment: Assignment; studentId: string; existing?: Submission; onDone: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [note, setNote] = useState(existing?.note ?? "");
  const [error, setError] = useState<string | null>(null);
  const submit = () => {
    const res = submitAssignment(assignment.id, studentId, file ? { name: file.name, size: file.size } : null, note.trim());
    if (!res.ok) return setError(res.error);
    toast.success(existing ? "Submission replaced" : "Assignment submitted");
    onDone();
  };
  return (
    <div className="space-y-4">
      <FormError message={error} />
      <Field label={existing ? "Replace file" : "Attach your work"} hint="Files stay on your device — only the name and size are saved (simulated upload).">
        <label className="flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 border-dashed border-line px-4 py-6 text-center text-sm text-muted transition hover:border-primary hover:text-primary">
          <FileUp className="h-6 w-6" />
          <span>{file ? "Choose a different file" : "Click to choose a file"}</span>
          <input type="file" className="sr-only" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setError(null); }} />
        </label>
      </Field>
      {file && <FilePreview file={file} />}
      <Field label="Note to teacher (optional)"><textarea className={textareaCls} rows={2} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} /></Field>
      <ModalFooter>
        <Button variant="outline" onClick={onDone}>Cancel</Button>
        <Button onClick={submit} disabled={!file}>{existing ? "Resubmit" : "Submit assignment"}</Button>
      </ModalFooter>
    </div>
  );
}

const FILTERS: ("All" | AssignmentStatus)[] = ["All", "Published", "Submitted", "Graded", "Overdue"];

export function StudentAssignments({ studentId }: { studentId: string }) {
  const idx = useIndex();
  const student = idx.students.get(studentId);
  const assignments = useAssignmentsStore((s) => s.items);
  const submissions = useSubmissionsStore((s) => s.items);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const rows = useMemo(
    () =>
      assignments
        .filter((a) => a.classId === student?.classId && a.status === "Published")
        .map((a) => {
          const sub = submissions.find((s) => s.assignmentId === a.id && s.studentId === studentId);
          return { a, sub, status: assignmentStatusFor(a, sub) };
        })
        .filter((r) => (filter === "All" || r.status === filter) && (!q.trim() || r.a.title.toLowerCase().includes(q.trim().toLowerCase())))
        .sort((x, y) => x.a.dueDate.localeCompare(y.a.dueDate)),
    [assignments, submissions, student, studentId, filter, q],
  );
  const active = openId ? rows.find((r) => r.a.id === openId) ?? (() => {
    const a = assignments.find((x) => x.id === openId);
    if (!a) return undefined;
    const sub = submissions.find((s) => s.assignmentId === a.id && s.studentId === studentId);
    return { a, sub, status: assignmentStatusFor(a, sub) };
  })() : undefined;

  return (
    <>
      <PageHeader title="My Assignments" description="View, submit and track your coursework." />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="scroll-thin flex gap-1.5 overflow-x-auto">
          {FILTERS.map((f) => (
            <button key={f} onClick={() => setFilter(f)} className={cn("whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium transition", filter === f ? "border-primary bg-primary text-white" : "border-line bg-surface text-muted hover:text-ink")}>
              {f === "Published" ? "To do" : f}
            </button>
          ))}
        </div>
        <SearchInput value={q} onChange={setQ} placeholder="Search assignments…" className="sm:w-64" />
      </div>
      {rows.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {rows.map(({ a, sub, status }) => (
            <button key={a.id} onClick={() => setOpenId(a.id)} className="text-left">
              <Card className="h-full p-5 transition hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex items-start justify-between gap-2"><p className="text-xs font-semibold text-primary">{idx.courses.get(a.courseId)?.code}</p><StatusBadge status={status} /></div>
                <p className="mt-2 font-semibold leading-snug">{a.title}</p>
                <p className="mt-1 flex items-center gap-1 text-xs text-muted"><Calendar className="h-3.5 w-3.5" /> Due {fmtDate(a.dueDate, "EEE, MMM d")} · {a.maxScore} pts</p>
                {sub?.score != null && <p className="mt-3 text-sm font-semibold text-success-ink">Score: {sub.score}/{a.maxScore}</p>}
                {sub?.feedback && <p className="mt-1 line-clamp-2 flex gap-1 text-xs text-muted"><MessageSquare className="mt-0.5 h-3 w-3 shrink-0" />{sub.feedback}</p>}
              </Card>
            </button>
          ))}
        </div>
      ) : (
        <Card><EmptyState title="No assignments here" text="Nothing matches this filter." /></Card>
      )}

      <Modal open={!!active} onClose={() => setOpenId(null)} title={active?.a.title ?? "Assignment"} description={active ? `${idx.courses.get(active.a.courseId)?.name} · due ${fmtDate(active.a.dueDate)} · ${active.a.maxScore} points` : undefined} size="md">
        {active && (
          <div className="space-y-4">
            <div className="flex items-center gap-2"><StatusBadge status={active.status} /><span className="text-xs text-muted">Teacher: {idx.teachers.get(active.a.teacherId)?.fullName}</span></div>
            <p className="whitespace-pre-line text-sm">{active.a.description}</p>
            {active.sub && (
              <div className="rounded-xl border border-line p-4 text-sm">
                <p className="font-medium">Your submission</p>
                <p className="mt-1 flex items-center gap-1 text-xs text-muted"><FileText className="h-3.5 w-3.5" />{active.sub.fileName} · {formatBytes(active.sub.fileSize)} · {fmtDate(active.sub.submittedAt, "MMM d, h:mm a")}</p>
                {active.sub.status === "Graded" && (
                  <div className="mt-3 rounded-lg bg-success-soft p-3">
                    <p className="font-semibold text-success-ink">Score: {active.sub.score}/{active.a.maxScore}</p>
                    {active.sub.feedback && <p className="mt-1 text-sm">&ldquo;{active.sub.feedback}&rdquo;</p>}
                  </div>
                )}
              </div>
            )}
            {active.sub?.status !== "Graded" ? (
              <SubmitForm key={active.a.id + (active.sub?.id ?? "new")} assignment={active.a} studentId={studentId} existing={active.sub} onDone={() => setOpenId(null)} />
            ) : (
              <p className="text-xs text-muted">This submission has been graded and is locked.</p>
            )}
          </div>
        )}
      </Modal>
    </>
  );
}

