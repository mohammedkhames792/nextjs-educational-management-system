"use client";

import { FileText } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Field, inputCls, textareaCls } from "@/components/ui/Form";
import { Modal } from "@/components/ui/Modal";
import { Avatar } from "@/components/ui/Misc";
import { assignmentStatusFor } from "@/lib/selectors";
import { fmtDate, formatBytes } from "@/lib/utils";
import { gradeSubmission } from "@/services/assignmentService";
import { useSubmissionsStore } from "@/stores/assignmentsStore";
import { useStudentsStore } from "@/stores/studentsStore";
import type { Assignment, Submission } from "@/types";

function ReviewForm({ sub, assignment, onDone }: { sub: Submission; assignment: Assignment; onDone: () => void }) {
  const [score, setScore] = useState(sub.score != null ? String(sub.score) : "");
  const [feedback, setFeedback] = useState(sub.feedback);
  const n = Number(score);
  const err = score.trim() === "" ? "Enter a score" : Number.isNaN(n) ? "Enter a number" : n < 0 ? "Cannot be below 0" : n > assignment.maxScore ? `Cannot exceed ${assignment.maxScore}` : null;
  return (
    <div className="mt-3 space-y-3 rounded-xl bg-surface2 p-3">
      <div className="grid gap-3 sm:grid-cols-[140px_1fr]">
        <Field label={`Score / ${assignment.maxScore}`} error={err && score !== "" ? err : undefined}>
          <input inputMode="decimal" className={inputCls} value={score} onChange={(e) => setScore(e.target.value)} aria-label="Score" />
        </Field>
        <Field label="Teacher feedback"><textarea className={textareaCls} rows={2} value={feedback} onChange={(e) => setFeedback(e.target.value)} aria-label="Feedback" maxLength={400} /></Field>
      </div>
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="outline" onClick={onDone}>Cancel</Button>
        <Button
          size="sm"
          disabled={!!err}
          onClick={() => {
            const res = gradeSubmission(sub.id, n, feedback.trim());
            if (!res.ok) return toast.error(res.error);
            toast.success("Grade and feedback saved");
            onDone();
          }}
        >
          Save grade
        </Button>
      </div>
    </div>
  );
}

export function SubmissionsModal({ assignment, onClose }: { assignment: Assignment | null; onClose: () => void }) {
  const students = useStudentsStore((s) => s.items);
  const submissions = useSubmissionsStore((s) => s.items);
  const [reviewing, setReviewing] = useState<string | null>(null);
  const rows = useMemo(() => {
    if (!assignment) return [];
    return students
      .filter((s) => s.classId === assignment.classId && s.status !== "Graduated")
      .map((s) => {
        const sub = submissions.find((x) => x.assignmentId === assignment.id && x.studentId === s.id);
        return { s, sub, status: assignmentStatusFor(assignment, sub) };
      });
  }, [assignment, students, submissions]);
  const submitted = rows.filter((r) => r.sub).length;
  const graded = rows.filter((r) => r.sub?.status === "Graded").length;

  return (
    <Modal open={!!assignment} onClose={() => { setReviewing(null); onClose(); }} title={assignment ? `Submissions · ${assignment.title}` : "Submissions"} description={assignment ? `Due ${fmtDate(assignment.dueDate)} · ${submitted}/${rows.length} submitted · ${graded} graded` : undefined} size="lg">
      {assignment && (
        <ul className="divide-y divide-line">
          {rows.map(({ s, sub, status }) => (
            <li key={s.id} className="py-3">
              <div className="flex flex-wrap items-center gap-3">
                <Avatar name={s.fullName} size={32} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{s.fullName}</p>
                  {sub ? (
                    <p className="flex items-center gap-1 truncate text-xs text-muted"><FileText className="h-3 w-3" />{sub.fileName} · {formatBytes(sub.fileSize)} · {fmtDate(sub.submittedAt, "MMM d, h:mm a")}{sub.submittedAt.slice(0, 10) > assignment.dueDate && " · late"}</p>
                  ) : (
                    <p className="text-xs text-muted">No submission</p>
                  )}
                </div>
                {sub?.score != null && <span className="text-sm font-semibold">{sub.score}/{assignment.maxScore}</span>}
                <StatusBadge status={sub ? status : status === "Overdue" ? "Overdue" : "Pending"} />
                {sub && <Button size="sm" variant={sub.status === "Graded" ? "outline" : "primary"} onClick={() => setReviewing(reviewing === sub.id ? null : sub.id)}>{sub.status === "Graded" ? "Edit grade" : "Review"}</Button>}
              </div>
              {sub?.note && <p className="mt-2 rounded-lg bg-surface2 px-3 py-2 text-xs text-muted">Student note: {sub.note}</p>}
              {sub && reviewing === sub.id && <ReviewForm key={sub.id} sub={sub} assignment={assignment} onDone={() => setReviewing(null)} />}
            </li>
          ))}
          {!rows.length && <li className="py-8 text-center text-sm text-muted">No students in this class.</li>}
        </ul>
      )}
    </Modal>
  );
}

