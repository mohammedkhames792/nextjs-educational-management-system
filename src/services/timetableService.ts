import type { Result, TimetableEntry } from "@/types";
import { DAYS } from "@/constants";
import { fail, ok } from "@/lib/result";
import { findTimetableConflicts } from "@/lib/selectors";
import { uid } from "@/lib/utils";
import { useClassesStore } from "@/stores/classesStore";
import { useSubjectsStore } from "@/stores/subjectsStore";
import { useTeachersStore } from "@/stores/teachersStore";
import { useTimetableStore } from "@/stores/timetableStore";
import { requireAdmin } from "./guards";
import { notify } from "./notify";

export type TimetableInput = Omit<TimetableEntry, "id">;

/** Returns human readable validation errors (empty = valid). */
export function validateEntry(input: TimetableInput, exceptId?: string): string[] {
  const errors: string[] = [];
  const teachers = useTeachersStore.getState().items;
  const classes = useClassesStore.getState().items;
  const subjects = useSubjectsStore.getState().items;
  if (input.endTime <= input.startTime) errors.push("End time must be after start time.");
  const cls = classes.find((c) => c.id === input.classId);
  const teacher = teachers.find((t) => t.id === input.teacherId);
  if (!cls || !teacher) return ["Class or teacher not found."];
  if (!cls.subjectIds.includes(input.subjectId)) errors.push(`The subject is not part of class ${cls.name}'s curriculum.`);
  if (!teacher.subjectIds.includes(input.subjectId)) errors.push(`${teacher.fullName} does not teach this subject.`);
  const label = (e: TimetableEntry) => {
    const c = classes.find((x) => x.id === e.classId)?.name ?? "?";
    const s = subjects.find((x) => x.id === e.subjectId)?.name ?? "?";
    return `${s} for ${c} (${DAYS.find((d) => d.value === e.day)?.short} ${e.startTime}–${e.endTime})`;
  };
  findTimetableConflicts(input, useTimetableStore.getState().items, exceptId).forEach(({ type, entry }) => {
    if (type === "teacher") errors.push(`Teacher conflict: ${teacher.fullName} is already teaching ${label(entry)}.`);
    if (type === "class") errors.push(`Class conflict: ${cls.name} already has ${label(entry)}.`);
    if (type === "room") errors.push(`Room conflict: ${input.room} is already booked for ${label(entry)}.`);
  });
  return errors;
}

function ensureTeacherClass(teacherId: string, classId: string) {
  const t = useTeachersStore.getState().items.find((x) => x.id === teacherId);
  if (t && !t.classIds.includes(classId)) useTeachersStore.getState().update(teacherId, { classIds: [...t.classIds, classId] });
}

export function createEntry(input: TimetableInput): Result<TimetableEntry> {
  const admin = requireAdmin();
  if (!admin.ok) return admin;
  const errors = validateEntry(input);
  if (errors.length) return fail(errors.join(" "));
  const entry: TimetableEntry = { ...input, id: uid("tt") };
  useTimetableStore.getState().add(entry);
  ensureTeacherClass(input.teacherId, input.classId);
  notify({ category: "System", title: "Timetable updated", message: "A new lesson was added to the timetable.", roles: ["admin", "teacher"], classId: input.classId, log: false });
  return ok(entry);
}

export function updateEntry(id: string, input: TimetableInput): Result {
  const admin = requireAdmin();
  if (!admin.ok) return admin;
  const errors = validateEntry(input, id);
  if (errors.length) return fail(errors.join(" "));
  useTimetableStore.getState().update(id, input);
  ensureTeacherClass(input.teacherId, input.classId);
  return ok(undefined);
}

export function deleteEntry(id: string): Result {
  const admin = requireAdmin();
  if (!admin.ok) return admin;
  useTimetableStore.getState().remove(id);
  return ok(undefined);
}

