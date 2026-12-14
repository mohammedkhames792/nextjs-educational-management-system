import type { Result, Teacher } from "@/types";
import { DEMO_ACCOUNTS } from "@/constants";
import { fail, ok } from "@/lib/result";
import { nextCode, uid } from "@/lib/utils";
import { useAssignmentsStore } from "@/stores/assignmentsStore";
import { useClassesStore } from "@/stores/classesStore";
import { useCoursesStore } from "@/stores/coursesStore";
import { useStudentsStore } from "@/stores/studentsStore";
import { useTeachersStore } from "@/stores/teachersStore";
import { useTimetableStore } from "@/stores/timetableStore";
import { notify } from "./notify";
import { requireAdmin } from "./guards";

export type TeacherInput = Omit<Teacher, "id" | "code">;

function emailTaken(email: string, exceptId?: string): boolean {
  const e = email.trim().toLowerCase();
  if (DEMO_ACCOUNTS.some((a) => a.email.toLowerCase() === e)) return true;
  return (
    useTeachersStore.getState().items.some((t) => t.id !== exceptId && t.email.toLowerCase() === e) ||
    useStudentsStore.getState().items.some((s) => s.email.toLowerCase() === e)
  );
}

export function teacherUsage(id: string) {
  return {
    homeroomClasses: useClassesStore.getState().items.filter((c) => c.teacherId === id).length,
    courses: useCoursesStore.getState().items.filter((c) => c.teacherId === id).length,
    lessons: useTimetableStore.getState().items.filter((t) => t.teacherId === id).length,
    assignments: useAssignmentsStore.getState().items.filter((a) => a.teacherId === id).length,
  };
}

export function createTeacher(input: TeacherInput): Result<Teacher> {
  const admin = requireAdmin();
  if (!admin.ok) return admin;
  if (emailTaken(input.email)) return fail("A user with this email already exists.");
  const teachers = useTeachersStore.getState().items;
  const teacher: Teacher = { ...input, id: uid("tch"), code: nextCode("TCH", teachers.map((t) => t.code), 3) };
  useTeachersStore.getState().add(teacher);
  notify({ category: "System", title: "Teacher added", message: `${teacher.fullName} joined the faculty.`, roles: ["admin"] });
  return ok(teacher);
}

export function updateTeacher(id: string, input: TeacherInput): Result<Teacher> {
  const admin = requireAdmin();
  if (!admin.ok) return admin;
  const existing = useTeachersStore.getState().items.find((t) => t.id === id);
  if (!existing) return fail("Teacher not found.");
  if (emailTaken(input.email, id)) return fail("A user with this email already exists.");
  const lessons = useTimetableStore.getState().items.filter((t) => t.teacherId === id);
  const courses = useCoursesStore.getState().items.filter((c) => c.teacherId === id);
  const subjectBlocked = lessons.some((l) => !input.subjectIds.includes(l.subjectId)) || courses.some((c) => !input.subjectIds.includes(c.subjectId));
  if (subjectBlocked) return fail("Cannot remove a subject that this teacher still has lessons or courses for. Reassign them first.");
  const classBlocked =
    lessons.some((l) => !input.classIds.includes(l.classId)) ||
    courses.some((c) => !input.classIds.includes(c.classId)) ||
    useClassesStore.getState().items.some((c) => c.teacherId === id && !input.classIds.includes(c.id));
  if (classBlocked) return fail("Cannot unassign a class that this teacher is still scheduled for, teaches a course in, or leads. Reassign first.");
  useTeachersStore.getState().update(id, input);
  return ok({ ...existing, ...input });
}

export function deleteTeacher(id: string): Result {
  const admin = requireAdmin();
  if (!admin.ok) return admin;
  const t = useTeachersStore.getState().items.find((x) => x.id === id);
  if (!t) return fail("Teacher not found.");
  const u = teacherUsage(id);
  if (u.homeroomClasses || u.courses || u.lessons || u.assignments) {
    return fail(
      `${t.fullName} is still referenced by ${u.homeroomClasses} class(es), ${u.courses} course(s), ${u.lessons} lesson(s) and ${u.assignments} assignment(s). Reassign these first.`,
    );
  }
  useTeachersStore.getState().remove(id);
  notify({ category: "System", title: "Teacher removed", message: `${t.fullName} was removed from the faculty.`, roles: ["admin"] });
  return ok(undefined);
}

