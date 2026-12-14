import type { AttendanceRecord } from "@/types";
import { getSeed } from "@/lib/seed";
import { createCrudStore } from "./createCrudStore";

/** Unique per student + class + date: upserts never create duplicates. */
export const useAttendanceStore = createCrudStore<AttendanceRecord>(
  "edu-attendance",
  () => getSeed().attendance,
  (r) => `${r.studentId}|${r.classId}|${r.date}`,
);

