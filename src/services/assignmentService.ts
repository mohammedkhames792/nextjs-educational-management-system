import type { Assignment, Result, Submission } from "@/types";
import { fail, ok } from "@/lib/result";
import { uid } from "@/lib/utils";
import { useAssignmentsStore, useSubmissionsStore } from "@/stores/assignmentsStore";
import { useAuthStore } from "@/stores/authStore";
import { useCoursesStore } from "@/stores/coursesStore";
import { useStudentsStore } from "@/stores/studentsStore";
import { checkScope } from "./guards";
import { notify } from "./notify";

export interface AssignmentInput {
  title: string;
  description: string;
  courseId: string;
  dueDate: string;
  maxScore: number;
  status: "Draft" | "Published";
}

function resolve(input: AssignmentInput): Result<{ classId: string; teacherId: string }> {
  const course = useCoursesStore.getState().items.find((c) => c.id === input.courseId);
  if (!course) return fail("Selected course does not exist.");
  const scope = checkScope(course.classId, course.subjectId);
  if (!scope.ok) return scope;
  const session = useAuthStore.getState().session;
  if (session?.role === "teacher" && course.teacherId !== session.refId) return fail("You can only create assignments for your own courses.");
  return ok({ classId: course.classId, teacherId: course.teacherId });
}

function announce(a: Assignment) {
  notify({ category: "Assignment", title: "New assignment published", message: `${a.title} is due on ${a.dueDate}.`, roles: ["admin", "teacher", "student"], classId: a.classId });
}

export function createAssignment(input: AssignmentInput): Result<Assignment> {
  const r = resolve(input);
  if (!r.ok) return r;
  const a: Assignment = { ...input, ...r.data, id: uid("asg"), createdAt: new Date().toISOString() };
  useAssignmentsStore.getState().add(a);
  if (a.status === "Published") announce(a);
  return ok(a);
}

export function updateAssignment(id: string, input: AssignmentInput): Result<Assignment> {
  const existing = useAssignmentsStore.getState().items.find((a) => a.id === id);
  if (!existing) return fail("Assignment not found.");
  const r = resolve(input);
  if (!r.ok) return r;
  const graded = useSubmissionsStore.getState().items.some((s) => s.assignmentId === id && s.score !== null);
  if (graded && input.maxScore < existing.maxScore) return fail("Maximum score cannot be reduced after submissions have been graded.");
  if (existing.status === "Published" && input.status === "Draft" && useSubmissionsStore.getState().items.some((s) => s.assignmentId === id)) {
    return fail("An assignment with submissions cannot be moved back to draft.");
  }
  const next: Assignment = { ...existing, ...input, ...r.data };
  useAssignmentsStore.getState().update(id, next);
  if (existing.status === "Draft" && next.status === "Published") announce(next);
  return ok(next);
}

export function deleteAssignment(id: string): Result {
  const a = useAssignmentsStore.getState().items.find((x) => x.id === id);
  if (!a) return fail("Assignment not found.");
  const scope = checkScope(a.classId);
  if (!scope.ok) return scope;
  useSubmissionsStore.getState().removeWhere((s) => s.assignmentId === id);
  useAssignmentsStore.getState().remove(id);
  return ok(undefined);
}

export function submitAssignment(assignmentId: string, studentId: string, file: { name: string; size: number } | null, note: string): Result<Submission> {
  const a = useAssignmentsStore.getState().items.find((x) => x.id === assignmentId);
  const student = useStudentsStore.getState().items.find((s) => s.id === studentId);
  if (!a || !student) return fail("Assignment or student not found.");
  if (a.status !== "Published") return fail("This assignment is not open for submissions.");
  if (student.classId !== a.classId) return fail("This assignment is not assigned to your class.");
  if (!file) return fail("Attach a file before submitting.");
  const existing = useSubmissionsStore.getState().items.find((s) => s.assignmentId === assignmentId && s.studentId === studentId);
  if (existing?.status === "Graded") return fail("This submission has already been graded and can no longer be changed.");
  const sub: Submission = {
    id: existing?.id ?? uid("sub"),
    assignmentId,
    studentId,
    submittedAt: new Date().toISOString(),
    fileName: file.name,
    fileSize: file.size,
    note,
    score: null,
    feedback: "",
    status: "Submitted",
  };
  useSubmissionsStore.getState().upsertMany([sub]);
  notify({ category: "Assignment", title: "Submission received", message: `${student.fullName} submitted "${a.title}".`, roles: ["admin", "teacher"], classId: a.classId, log: true });
  return ok(sub);
}

export function gradeSubmission(submissionId: string, score: number, feedback: string): Result {
  const sub = useSubmissionsStore.getState().items.find((s) => s.id === submissionId);
  if (!sub) return fail("Submission not found.");
  const a = useAssignmentsStore.getState().items.find((x) => x.id === sub.assignmentId);
  if (!a) return fail("Assignment not found.");
  const scope = checkScope(a.classId);
  if (!scope.ok) return scope;
  if (Number.isNaN(score) || score < 0) return fail("Score cannot be below 0.");
  if (score > a.maxScore) return fail(`Score cannot exceed the maximum of ${a.maxScore}.`);
  useSubmissionsStore.getState().update(submissionId, { score, feedback, status: "Graded" });
  notify({ category: "Grade", title: "Assignment graded", message: `"${a.title}" was graded: ${score}/${a.maxScore}.`, roles: ["student"], studentId: sub.studentId, classId: a.classId });
  return ok(undefined);
}

