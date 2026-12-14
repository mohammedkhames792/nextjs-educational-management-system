import type { AttendanceRecord, AttendanceStatus, Result } from "@/types";
import { fail, ok } from "@/lib/result";
import { fmtDate, todayStr } from "@/lib/utils";
import { useAttendanceStore } from "@/stores/attendanceStore";
import { useClassesStore } from "@/stores/classesStore";
import { useStudentsStore } from "@/stores/studentsStore";
import { checkScope } from "./guards";
import { notify } from "./notify";

export interface AttendanceEntry {
  studentId: string;
  status: AttendanceStatus;
  note: string;
}

export function saveAttendance(classId: string, date: string, entries: AttendanceEntry[]): Result<{ created: number; updated: number }> {
  const scope = checkScope(classId);
  if (!scope.ok) return scope;
  if (!date) return fail("Select a date.");
  if (date > todayStr()) return fail("Attendance cannot be recorded for a future date.");
  if (!entries.length) return fail("There are no students to record attendance for.");
  const classStudents = new Set(useStudentsStore.getState().items.filter((s) => s.classId === classId).map((s) => s.id));
  if (entries.some((e) => !classStudents.has(e.studentId))) return fail("One or more students do not belong to this class.");
  const existing = useAttendanceStore.getState().items;
  const keys = new Set(existing.filter((r) => r.classId === classId && r.date === date).map((r) => r.studentId));
  const records: AttendanceRecord[] = entries.map((e) => ({
    id: `att-${e.studentId}-${classId}-${date}`,
    studentId: e.studentId,
    classId,
    date,
    status: e.status,
    note: e.note,
  }));
  useAttendanceStore.getState().upsertMany(records);
  const updated = entries.filter((e) => keys.has(e.studentId)).length;
  const cls = useClassesStore.getState().items.find((c) => c.id === classId);
  notify({
    category: "Attendance",
    title: "Attendance updated",
    message: `Attendance for class ${cls?.name ?? ""} on ${fmtDate(date)} was ${updated ? "updated" : "recorded"}.`,
    roles: ["admin", "teacher"],
    classId,
  });
  entries
    .filter((e) => e.status === "Absent")
    .forEach((e) =>
      notify({
        category: "Attendance",
        title: "Marked absent",
        message: `You were marked absent on ${fmtDate(date)}.`,
        roles: ["student"],
        studentId: e.studentId,
        log: false,
      }),
    );
  return ok({ created: entries.length - updated, updated });
}

