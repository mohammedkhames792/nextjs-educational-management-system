import type { Result, Student } from "@/types";
import { DEMO_ACCOUNTS } from "@/constants";
import { fail, ok } from "@/lib/result";
import { nextCode, toDateStr, uid } from "@/lib/utils";
import { addDays } from "date-fns";
import { useAttendanceStore } from "@/stores/attendanceStore";
import { useSubmissionsStore } from "@/stores/assignmentsStore";
import { useClassesStore } from "@/stores/classesStore";
import { useCoursesStore } from "@/stores/coursesStore";
import { useFeesStore } from "@/stores/feesStore";
import { useGradesStore } from "@/stores/gradesStore";
import { useStudentsStore } from "@/stores/studentsStore";
import { useTeachersStore } from "@/stores/teachersStore";
import { notify } from "./notify";
import { requireAdmin } from "./guards";

export type StudentInput = Omit<Student, "id" | "code">;

function emailTaken(email: string, exceptId?: string): boolean {
  const e = email.trim().toLowerCase();
  if (DEMO_ACCOUNTS.some((a) => a.email.toLowerCase() === e)) return true;
  return (
    useStudentsStore.getState().items.some((s) => s.id !== exceptId && s.email.toLowerCase() === e) ||
    useTeachersStore.getState().items.some((t) => t.email.toLowerCase() === e)
  );
}

function classHasRoom(classId: string, incoming = 1, exceptStudentId?: string): Result {
  const cls = useClassesStore.getState().items.find((c) => c.id === classId);
  if (!cls) return fail("Selected class does not exist.");
  const count = useStudentsStore.getState().items.filter((s) => s.classId === classId && s.id !== exceptStudentId).length;
  if (count + incoming > cls.capacity) return fail(`Class ${cls.name} is at capacity (${cls.capacity}).`);
  return ok(undefined);
}

/** Keeps course enrollment consistent when a student joins, leaves or switches class. */
export function syncCourseEnrollment(studentId: string, oldClassId: string | null, newClassId: string | null): void {
  const courses = useCoursesStore.getState();
  if (oldClassId && oldClassId !== newClassId) {
    courses.updateWhere(
      (c) => c.classId === oldClassId && c.studentIds.includes(studentId),
      (c) => ({ studentIds: c.studentIds.filter((id) => id !== studentId) }),
    );
  }
  if (newClassId && newClassId !== oldClassId) {
    courses.updateWhere(
      (c) => c.classId === newClassId && (c.status === "Active" || c.status === "Upcoming") && !c.studentIds.includes(studentId),
      (c) => ({ studentIds: [...c.studentIds, studentId] }),
    );
  }
}

export function createStudent(input: StudentInput): Result<Student> {
  const admin = requireAdmin();
  if (!admin.ok) return admin;
  if (emailTaken(input.email)) return fail("A user with this email already exists.");
  const room = classHasRoom(input.classId);
  if (!room.ok) return room;
  const students = useStudentsStore.getState().items;
  const student: Student = { ...input, id: uid("stu"), code: nextCode("STU", students.map((s) => s.code)) };
  useStudentsStore.getState().add(student);
  syncCourseEnrollment(student.id, null, student.classId);
  const cls = useClassesStore.getState().items.find((c) => c.id === student.classId);
  useFeesStore.getState().add({
    id: uid("fee"),
    studentId: student.id,
    title: "Tuition – Enrollment Term",
    category: "Tuition",
    amount: 2400 + (cls?.gradeLevel ?? 7) * 100,
    dueDate: toDateStr(addDays(new Date(), 30)),
    payments: [],
  });
  notify({
    category: "Enrollment",
    title: "New student enrolled",
    message: `${student.fullName} was enrolled in class ${cls?.name ?? ""}.`,
    roles: ["admin", "teacher"],
    classId: student.classId,
  });
  return ok(student);
}

export function updateStudent(id: string, input: StudentInput): Result<Student> {
  const admin = requireAdmin();
  if (!admin.ok) return admin;
  const existing = useStudentsStore.getState().items.find((s) => s.id === id);
  if (!existing) return fail("Student not found.");
  if (emailTaken(input.email, id)) return fail("A user with this email already exists.");
  if (existing.classId !== input.classId) {
    const room = classHasRoom(input.classId, 1, id);
    if (!room.ok) return room;
  }
  useStudentsStore.getState().update(id, input);
  if (existing.classId !== input.classId) {
    syncCourseEnrollment(id, existing.classId, input.classId);
    const cls = useClassesStore.getState().items.find((c) => c.id === input.classId);
    notify({
      category: "Enrollment",
      title: "Student transferred",
      message: `${input.fullName} moved to class ${cls?.name ?? ""}.`,
      roles: ["admin", "teacher"],
      classId: input.classId,
    });
  }
  return ok({ ...existing, ...input });
}

export function moveStudentsToClass(classId: string, studentIds: string[]): Result<number> {
  const admin = requireAdmin();
  if (!admin.ok) return admin;
  const students = useStudentsStore.getState().items;
  const moving = students.filter((s) => studentIds.includes(s.id) && s.classId !== classId);
  const room = classHasRoom(classId, moving.length);
  if (!room.ok) return room;
  moving.forEach((s) => {
    useStudentsStore.getState().update(s.id, { classId });
    syncCourseEnrollment(s.id, s.classId, classId);
  });
  if (moving.length) {
    const cls = useClassesStore.getState().items.find((c) => c.id === classId);
    notify({
      category: "Enrollment",
      title: "Students assigned to class",
      message: `${moving.length} student(s) were assigned to class ${cls?.name ?? ""}.`,
      roles: ["admin", "teacher"],
      classId,
    });
  }
  return ok(moving.length);
}

export function studentImpact(id: string) {
  return {
    attendance: useAttendanceStore.getState().items.filter((r) => r.studentId === id).length,
    grades: useGradesStore.getState().items.filter((g) => g.studentId === id).length,
    submissions: useSubmissionsStore.getState().items.filter((s) => s.studentId === id).length,
    fees: useFeesStore.getState().items.filter((f) => f.studentId === id).length,
  };
}

export function deleteStudent(id: string): Result {
  const admin = requireAdmin();
  if (!admin.ok) return admin;
  const existing = useStudentsStore.getState().items.find((s) => s.id === id);
  if (!existing) return fail("Student not found.");
  useAttendanceStore.getState().removeWhere((r) => r.studentId === id);
  useGradesStore.getState().removeWhere((g) => g.studentId === id);
  useSubmissionsStore.getState().removeWhere((s) => s.studentId === id);
  useFeesStore.getState().removeWhere((f) => f.studentId === id);
  useCoursesStore.getState().updateWhere(
    (c) => c.studentIds.includes(id),
    (c) => ({ studentIds: c.studentIds.filter((x) => x !== id) }),
  );
  useStudentsStore.getState().remove(id);
  notify({
    category: "Enrollment",
    title: "Student record removed",
    message: `${existing.fullName} (${existing.code}) was removed from the system.`,
    roles: ["admin"],
  });
  return ok(undefined);
}

