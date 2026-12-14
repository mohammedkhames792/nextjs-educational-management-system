import type { Course, Result, Subject } from "@/types";
import { fail, ok } from "@/lib/result";
import { uid } from "@/lib/utils";
import { useAssignmentsStore } from "@/stores/assignmentsStore";
import { useClassesStore } from "@/stores/classesStore";
import { useCoursesStore } from "@/stores/coursesStore";
import { useExamsStore } from "@/stores/examsStore";
import { useStudentsStore } from "@/stores/studentsStore";
import { useSubjectsStore } from "@/stores/subjectsStore";
import { useTeachersStore } from "@/stores/teachersStore";
import { useTimetableStore } from "@/stores/timetableStore";
import { notify } from "./notify";
import { requireAdmin } from "./guards";

export type CourseInput = Omit<Course, "id" | "studentIds">;

function validate(input: CourseInput, exceptId?: string): Result {
  const code = input.code.trim().toLowerCase();
  if (useCoursesStore.getState().items.some((c) => c.id !== exceptId && c.code.toLowerCase() === code)) return fail("A course with this code already exists.");
  const cls = useClassesStore.getState().items.find((c) => c.id === input.classId);
  if (!cls) return fail("Selected class does not exist.");
  if (!cls.subjectIds.includes(input.subjectId)) return fail(`The subject is not part of class ${cls.name}'s curriculum.`);
  const teacher = useTeachersStore.getState().items.find((t) => t.id === input.teacherId);
  if (!teacher) return fail("Selected instructor does not exist.");
  if (!teacher.subjectIds.includes(input.subjectId)) return fail(`${teacher.fullName} is not assigned to teach this subject.`);
  return ok(undefined);
}

export function createCourse(input: CourseInput): Result<Course> {
  const admin = requireAdmin();
  if (!admin.ok) return admin;
  const v = validate(input);
  if (!v.ok) return v;
  const studentIds = useStudentsStore.getState().items.filter((s) => s.classId === input.classId && s.status === "Active").map((s) => s.id);
  const course: Course = { ...input, id: uid("crs"), studentIds };
  useCoursesStore.getState().add(course);
  const t = useTeachersStore.getState().items.find((x) => x.id === input.teacherId);
  if (t && !t.classIds.includes(input.classId)) useTeachersStore.getState().update(t.id, { classIds: [...t.classIds, input.classId] });
  notify({ category: "System", title: "Course created", message: `${course.name} (${course.code}) is now available.`, roles: ["admin"] });
  return ok(course);
}

export function updateCourse(id: string, input: CourseInput): Result<Course> {
  const admin = requireAdmin();
  if (!admin.ok) return admin;
  const existing = useCoursesStore.getState().items.find((c) => c.id === id);
  if (!existing) return fail("Course not found.");
  const v = validate(input, id);
  if (!v.ok) return v;
  const studentIds =
    existing.classId === input.classId
      ? existing.studentIds
      : useStudentsStore.getState().items.filter((s) => s.classId === input.classId && s.status === "Active").map((s) => s.id);
  useCoursesStore.getState().update(id, { ...input, studentIds });
  const t = useTeachersStore.getState().items.find((x) => x.id === input.teacherId);
  if (t && !t.classIds.includes(input.classId)) useTeachersStore.getState().update(t.id, { classIds: [...t.classIds, input.classId] });
  return ok({ ...existing, ...input, studentIds });
}

export function deleteCourse(id: string): Result {
  const admin = requireAdmin();
  if (!admin.ok) return admin;
  const c = useCoursesStore.getState().items.find((x) => x.id === id);
  if (!c) return fail("Course not found.");
  const n = useAssignmentsStore.getState().items.filter((a) => a.courseId === id).length;
  if (n) return fail(`${c.name} has ${n} assignment(s). Delete or move them first.`);
  useCoursesStore.getState().remove(id);
  return ok(undefined);
}

export function setCourseEnrollment(id: string, studentIds: string[]): Result {
  const admin = requireAdmin();
  if (!admin.ok) return admin;
  const c = useCoursesStore.getState().items.find((x) => x.id === id);
  if (!c) return fail("Course not found.");
  useCoursesStore.getState().update(id, { studentIds });
  notify({ category: "Enrollment", title: "Course enrollment updated", message: `${c.name} now has ${studentIds.length} enrolled student(s).`, roles: ["admin", "teacher"], classId: c.classId });
  return ok(undefined);
}

export type SubjectInput = Omit<Subject, "id">;

export function createSubject(input: SubjectInput): Result<Subject> {
  const admin = requireAdmin();
  if (!admin.ok) return admin;
  if (useSubjectsStore.getState().items.some((s) => s.code.toLowerCase() === input.code.trim().toLowerCase())) return fail("A subject with this code already exists.");
  const subject: Subject = { ...input, code: input.code.trim().toUpperCase(), id: uid("sub") };
  useSubjectsStore.getState().add(subject);
  return ok(subject);
}

export function updateSubject(id: string, input: SubjectInput): Result {
  const admin = requireAdmin();
  if (!admin.ok) return admin;
  if (useSubjectsStore.getState().items.some((s) => s.id !== id && s.code.toLowerCase() === input.code.trim().toLowerCase())) return fail("A subject with this code already exists.");
  useSubjectsStore.getState().update(id, { ...input, code: input.code.trim().toUpperCase() });
  return ok(undefined);
}

export function subjectUsage(id: string) {
  return {
    classes: useClassesStore.getState().items.filter((c) => c.subjectIds.includes(id)).length,
    teachers: useTeachersStore.getState().items.filter((t) => t.subjectIds.includes(id)).length,
    courses: useCoursesStore.getState().items.filter((c) => c.subjectId === id).length,
    exams: useExamsStore.getState().items.filter((e) => e.subjectId === id).length,
    lessons: useTimetableStore.getState().items.filter((t) => t.subjectId === id).length,
  };
}

export function deleteSubject(id: string): Result {
  const admin = requireAdmin();
  if (!admin.ok) return admin;
  const s = useSubjectsStore.getState().items.find((x) => x.id === id);
  if (!s) return fail("Subject not found.");
  const u = subjectUsage(id);
  if (u.classes || u.teachers || u.courses || u.exams || u.lessons) {
    return fail(`${s.name} is used by ${u.classes} class(es), ${u.teachers} teacher(s), ${u.courses} course(s), ${u.exams} exam(s) and ${u.lessons} lesson(s).`);
  }
  useSubjectsStore.getState().remove(id);
  return ok(undefined);
}

