"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { GradeBadge } from "@/components/ui/GradeBadge";
import { Modal, ModalFooter } from "@/components/ui/Modal";
import { Avatar } from "@/components/ui/Misc";
import { useIndex } from "@/hooks/useIndex";
import { computeResult } from "@/lib/grading";
import { cn, fmtDate } from "@/lib/utils";
import { saveGrades } from "@/services/examService";
import { useGradesStore } from "@/stores/gradesStore";
import { useStudentsStore } from "@/stores/studentsStore";
import type { Exam } from "@/types";

function GradeEntry({ exam, onDone }: { exam: Exam; onDone: () => void }) {
  const idx = useIndex();
  const students = useStudentsStore((s) => s.items);
  const grades = useGradesStore((s) => s.items);
  const existing = useMemo(() => new Map(grades.filter((g) => g.examId === exam.id).map((g) => [g.studentId, g])), [grades, exam.id]);
  const roster = useMemo(() => students.filter((s) => s.classId === exam.classId && (s.status !== "Inactive" && s.status !== "Graduated" ? true : existing.has(s.id))), [students, exam.classId, existing]);
  const [scores, setScores] = useState<Record<string, string>>(() => Object.fromEntries(roster.map((s) => [s.id, existing.has(s.id) ? String(existing.get(s.id)!.score) : ""])));
  const [remarks, setRemarks] = useState<Record<string, string>>(() => Object.fromEntries(roster.map((s) => [s.id, existing.get(s.id)?.remarks ?? ""])));

  const errorFor = (raw: string): string | null => {
    if (raw.trim() === "") return null;
    const n = Number(raw);
    if (Number.isNaN(n)) return "Enter a number";
    if (n < 0) return "Cannot be below 0";
    if (n > exam.maxScore) return `Max is ${exam.maxScore}`;
    return null;
  };
  const hasError = roster.some((s) => errorFor(scores[s.id] ?? ""));
  const filled = roster.filter((s) => (scores[s.id] ?? "").trim() !== "").length;

  const save = () => {
    const res = saveGrades(exam.id, roster.map((s) => ({ studentId: s.id, score: (scores[s.id] ?? "").trim() === "" ? null : Number(scores[s.id]), remarks: remarks[s.id] ?? "" })));
    if (!res.ok) return toast.error(res.error);
    toast.success(`${res.data} grade(s) saved`);
    onDone();
  };

  return (
    <>
      <p className="mb-3 text-sm text-muted">
        {idx.subjects.get(exam.subjectId)?.name} · Class {idx.classes.get(exam.classId)?.name} · {fmtDate(exam.date)} · Max {exam.maxScore} · Pass {exam.passScore}
      </p>
      <div className="scroll-thin overflow-x-auto rounded-xl border border-line">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-surface2/60 text-left text-xs uppercase tracking-wide text-muted">
            <tr><th className="px-3 py-2">Student</th><th className="px-3 py-2">Score</th><th className="px-3 py-2">%</th><th className="px-3 py-2">Grade</th><th className="px-3 py-2">Result</th><th className="px-3 py-2">Remarks</th></tr>
          </thead>
          <tbody>
            {roster.map((s) => {
              const raw = scores[s.id] ?? "";
              const err = errorFor(raw);
              const r = raw.trim() !== "" && !err ? computeResult(Number(raw), exam.maxScore, exam.passScore) : null;
              return (
                <tr key={s.id} className="border-t border-line">
                  <td className="px-3 py-2"><div className="flex items-center gap-2"><Avatar name={s.fullName} size={26} /><span className="font-medium">{s.fullName}</span></div></td>
                  <td className="px-3 py-2">
                    <input
                      inputMode="decimal"
                      value={raw}
                      onChange={(e) => setScores((m) => ({ ...m, [s.id]: e.target.value }))}
                      aria-label={`Score for ${s.fullName}`}
                      aria-invalid={!!err}
                      className={cn("h-9 w-24 rounded-lg border bg-surface px-2 text-sm outline-none focus:border-primary", err ? "border-danger" : "border-line")}
                    />
                    {err && <p className="mt-0.5 text-[11px] text-danger-ink">{err}</p>}
                  </td>
                  <td className="px-3 py-2">{r ? `${r.percentage}%` : "—"}</td>
                  <td className="px-3 py-2">{r ? <GradeBadge letter={r.letter} /> : "—"}</td>
                  <td className="px-3 py-2">{r ? <span className={r.passed ? "text-success-ink" : "text-danger-ink"}>{r.passed ? "Pass" : "Fail"}</span> : "—"}</td>
                  <td className="px-3 py-2"><input value={remarks[s.id] ?? ""} onChange={(e) => setRemarks((m) => ({ ...m, [s.id]: e.target.value }))} aria-label={`Remarks for ${s.fullName}`} maxLength={100} className="h-9 w-full min-w-32 rounded-lg border border-line bg-surface px-2 text-sm outline-none focus:border-primary" /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <ModalFooter>
        <span className="mr-auto self-center text-xs text-muted">{filled} of {roster.length} scored</span>
        <Button variant="outline" onClick={onDone}>Cancel</Button>
        <Button onClick={save} disabled={hasError || filled === 0}>Save grades</Button>
      </ModalFooter>
    </>
  );
}

export function GradeEntryModal({ exam, onClose }: { exam: Exam | null; onClose: () => void }) {
  return (
    <Modal open={!!exam} onClose={onClose} title={exam ? `Record grades · ${exam.name}` : "Record grades"} size="lg">
      {exam && <GradeEntry key={exam.id} exam={exam} onDone={onClose} />}
    </Modal>
  );
}

