import type { Exam, Grade, Result } from "@/types";
import { fail, ok } from "@/lib/result";
import { fmtDate, uid } from "@/lib/utils";
import { useClassesStore } from "@/stores/classesStore";
import { useExamsStore } from "@/stores/examsStore";
import { useGradesStore } from "@/stores/gradesStore";
import { useStudentsStore } from "@/stores/studentsStore";
import { useSubjectsStore } from "@/stores/subjectsStore";
import { checkScope } from "./guards";
import { notify } from "./notify";

export type ExamInput = Omit<Exam, "id">;

function validate(input: ExamInput): Result {
  const scope = checkScope(input.classId, input.subjectId);
  if (!scope.ok) return scope;
  const cls = useClassesStore.getState().items.find((c) => c.id === input.classId);
  if (!cls) return fail("Selected class does not exist.");
  if (!cls.subjectIds.includes(input.subjectId)) return fail(`The subject is not part of class ${cls.name}'s curriculum.`);
  if (input.passScore > input.maxScore) return fail("Passing score cannot exceed the maximum score.");
  return ok(undefined);
}

export function createExam(input: ExamInput): Result<Exam> {
  const v = validate(input);
  if (!v.ok) return v;
  const exam: Exam = { ...input, id: uid("ex") };
  useExamsStore.getState().add(exam);
  const cls = useClassesStore.getState().items.find((c) => c.id === exam.classId);
  notify({ category: "Exam", title: "Exam scheduled", message: `${exam.name} for class ${cls?.name ?? ""} is scheduled on ${fmtDate(exam.date)}.`, roles: ["admin", "teacher", "student"], classId: exam.classId });
  return ok(exam);
}

export function updateExam(id: string, input: ExamInput): Result<Exam> {
  const existing = useExamsStore.getState().items.find((e) => e.id === id);
  if (!existing) return fail("Exam not found.");
  const own = checkScope(existing.classId, existing.subjectId);
  if (!own.ok) return own;
  const v = validate(input);
  if (!v.ok) return v;
  const hasGrades = useGradesStore.getState().items.some((g) => g.examId === id);
  if (hasGrades && (existing.classId !== input.classId || existing.subjectId !== input.subjectId)) {
    return fail("Class and subject cannot be changed after grades have been recorded.");
  }
  if (hasGrades) {
    const over = useGradesStore.getState().items.find((g) => g.examId === id && g.score > input.maxScore);
    if (over) return fail("Maximum score cannot be lower than an already recorded score.");
  }
  useExamsStore.getState().update(id, input);
  return ok({ ...existing, ...input });
}

export function gradeCount(examId: string): number {
  return useGradesStore.getState().items.filter((g) => g.examId === examId).length;
}

export function deleteExam(id: string): Result {
  const exam = useExamsStore.getState().items.find((e) => e.id === id);
  if (!exam) return fail("Exam not found.");
  const scope = checkScope(exam.classId, exam.subjectId);
  if (!scope.ok) return scope;
  useGradesStore.getState().removeWhere((g) => g.examId === id);
  useExamsStore.getState().remove(id);
  return ok(undefined);
}

export interface GradeEntry {
  studentId: string;
  score: number | null;
  remarks: string;
}

export function saveGrades(examId: string, entries: GradeEntry[]): Result<number> {
  const exam = useExamsStore.getState().items.find((e) => e.id === examId);
  if (!exam) return fail("Exam not found.");
  const scope = checkScope(exam.classId, exam.subjectId);
  if (!scope.ok) return scope;
  const students = useStudentsStore.getState().items;
  const classStudents = new Set(students.filter((s) => s.classId === exam.classId).map((s) => s.id));
  if (entries.some((e) => !classStudents.has(e.studentId))) return fail("One or more students do not belong to this exam's class.");
  const grades: Grade[] = [];
  for (const e of entries) {
    if (e.score === null || Number.isNaN(e.score)) continue;
    const name = students.find((s) => s.id === e.studentId)?.fullName ?? "student";
    if (e.score < 0) return fail(`Score for ${name} cannot be below 0.`);
    if (e.score > exam.maxScore) return fail(`Score for ${name} cannot exceed ${exam.maxScore}.`);
    grades.push({ id: `gr-${examId}-${e.studentId}`, examId, studentId: e.studentId, score: e.score, remarks: e.remarks });
  }
  if (!grades.length) return fail("Enter at least one score.");
  useGradesStore.getState().upsertMany(grades);
  if (exam.status === "Scheduled") useExamsStore.getState().update(examId, { status: "Completed" });
  const subject = useSubjectsStore.getState().items.find((s) => s.id === exam.subjectId);
  notify({
    category: "Grade",
    title: "Grades recorded",
    message: `Results for ${exam.name}${subject ? ` (${subject.name})` : ""} are now available.`,
    roles: ["admin", "teacher", "student"],
    classId: exam.classId,
  });
  return ok(grades.length);
}

