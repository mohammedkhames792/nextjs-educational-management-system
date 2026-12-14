"use client";

import { useMemo } from "react";
import { useClassesStore } from "@/stores/classesStore";
import { useCoursesStore } from "@/stores/coursesStore";
import { useExamsStore } from "@/stores/examsStore";
import { useStudentsStore } from "@/stores/studentsStore";
import { useSubjectsStore } from "@/stores/subjectsStore";
import { useTeachersStore } from "@/stores/teachersStore";

const toMap = <T extends { id: string }>(items: T[]) => new Map(items.map((i) => [i.id, i]));

/** Id -> record lookups for the core entities. */
export function useIndex() {
  const students = useStudentsStore((s) => s.items);
  const teachers = useTeachersStore((s) => s.items);
  const classes = useClassesStore((s) => s.items);
  const subjects = useSubjectsStore((s) => s.items);
  const courses = useCoursesStore((s) => s.items);
  const exams = useExamsStore((s) => s.items);
  return useMemo(
    () => ({
      students: toMap(students),
      teachers: toMap(teachers),
      classes: toMap(classes),
      subjects: toMap(subjects),
      courses: toMap(courses),
      exams: toMap(exams),
    }),
    [students, teachers, classes, subjects, courses, exams],
  );
}

