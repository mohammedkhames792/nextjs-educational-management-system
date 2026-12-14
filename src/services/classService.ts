import type { ClassRoom, Result } from "@/types";
import { fail, ok } from "@/lib/result";
import { uid } from "@/lib/utils";
import { useAssignmentsStore } from "@/stores/assignmentsStore";
import { useClassesStore } from "@/stores/classesStore";
import { useCoursesStore } from "@/stores/coursesStore";
import { useExamsStore } from "@/stores/examsStore";
import { useStudentsStore } from "@/stores/studentsStore";
import { useTeachersStore } from "@/stores/teachersStore";
import { useTimetableStore } from "@/stores/timetableStore";
import { notify } from "./notify";
import { requireAdmin } from "./guards";

export type ClassInput = Omit<ClassRoom, "id" | "code">;

function ensureTeacherAssigned(teacherId: string, classId: string) {
  const t = useTeachersStore.getState().items.find((x) => x.id === teacherId);
  if (t && !t.classIds.includes(classId)) useTeachersStore.getState().update(teacherId, { classIds: [...t.classIds, classId] });
}

function duplicate(name: string, year: string, exceptId?: string): boolean {
  return useClassesStore.getState().items.some((c) => c.id !== exceptId && c.academicYear === year && c.name.toLowerCase() === name.trim().toLowerCase());
}

export function createClass(input: ClassInput): Result<ClassRoom> {
  const admin = requireAdmin();
  if (!admin.ok) return admin;
  if (duplicate(input.name, input.academicYear)) return fail(`Class ${input.name} already exists for ${input.academicYear}.`);
  const cls: ClassRoom = { ...input, name: input.name.trim(), id: uid("cls"), code: `CLS-${input.name.trim().toUpperCase()}` };
  useClassesStore.getState().add(cls);
  ensureTeacherAssigned(cls.teacherId, cls.id);
  notify({ category: "System", title: "Class created", message: `Class ${cls.name} was created for ${cls.academicYear}.`, roles: ["admin"] });
  return ok(cls);
}

export function updateClass(id: string, input: ClassInput): Result<ClassRoom> {
  const admin = requireAdmin();
  if (!admin.ok) return admin;
  const existing = useClassesStore.getState().items.find((c) => c.id === id);
  if (!existing) return fail("Class not found.");
  if (duplicate(input.name, input.academicYear, id)) return fail(`Class ${input.name} already exists for ${input.academicYear}.`);
  const count = useStudentsStore.getState().items.filter((s) => s.classId === id).length;
  if (input.capacity < count) return fail(`Capacity cannot be lower than the current enrollment (${count}).`);
  const removed = existing.subjectIds.filter((s) => !input.subjectIds.includes(s));
  const inUse = removed.some(
    (s) =>
      useTimetableStore.getState().items.some((t) => t.classId === id && t.subjectId === s) ||
      useCoursesStore.getState().items.some((c) => c.classId === id && c.subjectId === s) ||
      useExamsStore.getState().items.some((e) => e.classId === id && e.subjectId === s),
  );
  if (inUse) return fail("A removed subject is still used by this class's timetable, courses or exams.");
  useClassesStore.getState().update(id, { ...input, name: input.name.trim(), code: `CLS-${input.name.trim().toUpperCase()}` });
  ensureTeacherAssigned(input.teacherId, id);
  return ok({ ...existing, ...input });
}

export function classUsage(id: string) {
  return {
    students: useStudentsStore.getState().items.filter((s) => s.classId === id).length,
    courses: useCoursesStore.getState().items.filter((c) => c.classId === id).length,
    lessons: useTimetableStore.getState().items.filter((t) => t.classId === id).length,
    exams: useExamsStore.getState().items.filter((e) => e.classId === id).length,
    assignments: useAssignmentsStore.getState().items.filter((a) => a.classId === id).length,
  };
}

export function deleteClass(id: string): Result {
  const admin = requireAdmin();
  if (!admin.ok) return admin;
  const cls = useClassesStore.getState().items.find((c) => c.id === id);
  if (!cls) return fail("Class not found.");
  const u = classUsage(id);
  if (u.students || u.courses || u.lessons || u.exams || u.assignments) {
    return fail(
      `Class ${cls.name} still has ${u.students} student(s), ${u.courses} course(s), ${u.lessons} lesson(s), ${u.exams} exam(s) and ${u.assignments} assignment(s). Reassign or remove them first.`,
    );
  }
  useTeachersStore.getState().updateWhere(
    (t) => t.classIds.includes(id),
    (t) => ({ classIds: t.classIds.filter((c) => c !== id) }),
  );
  useClassesStore.getState().remove(id);
  notify({ category: "System", title: "Class deleted", message: `Class ${cls.name} was deleted.`, roles: ["admin"] });
  return ok(undefined);
}

