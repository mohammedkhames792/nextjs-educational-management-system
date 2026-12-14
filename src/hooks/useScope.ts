"use client";

import { useMemo } from "react";
import type { ClassRoom, Role, Session, Student, Teacher } from "@/types";
import { useAuthStore } from "@/stores/authStore";
import { useStudentsStore } from "@/stores/studentsStore";
import { useTeachersStore } from "@/stores/teachersStore";

export interface Scope {
  session: Session | null;
  role: Role;
  isAdmin: boolean;
  isTeacher: boolean;
  isStudent: boolean;
  teacher?: Teacher;
  student?: Student;
  /** null means unrestricted (administrator) */
  classIds: string[] | null;
  canSeeClass: (classId: string) => boolean;
  filterClasses: (classes: ClassRoom[]) => ClassRoom[];
}

/** Resolves what the signed-in user is allowed to see, derived from live store data. */
export function useScope(): Scope {
  const session = useAuthStore((s) => s.session);
  const teachers = useTeachersStore((s) => s.items);
  const students = useStudentsStore((s) => s.items);
  return useMemo(() => {
    const role: Role = session?.role ?? "student";
    const teacher = role === "teacher" ? teachers.find((t) => t.id === session?.refId) : undefined;
    const student = role === "student" ? students.find((s) => s.id === session?.refId) : undefined;
    const classIds = role === "admin" ? null : role === "teacher" ? (teacher?.classIds ?? []) : student ? [student.classId] : [];
    const canSeeClass = (id: string) => classIds === null || classIds.includes(id);
    return {
      session,
      role,
      isAdmin: role === "admin",
      isTeacher: role === "teacher",
      isStudent: role === "student",
      teacher,
      student,
      classIds,
      canSeeClass,
      filterClasses: (classes: ClassRoom[]) => classes.filter((c) => canSeeClass(c.id)),
    };
  }, [session, teachers, students]);
}

