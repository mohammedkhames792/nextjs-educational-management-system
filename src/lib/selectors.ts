import type {
  Assignment,
  AssignmentStatus,
  AttendanceRecord,
  FeeRecord,
  PaymentStatus,
  Submission,
  TimetableEntry,
} from "@/types";
import { todayStr } from "./utils";

export interface FeeSummary {
  paid: number;
  balance: number;
  status: PaymentStatus;
}

export function feeSummary(fee: FeeRecord, today: string = todayStr()): FeeSummary {
  const paid = fee.payments.reduce((sum, p) => sum + p.amount, 0);
  const balance = Math.max(0, Math.round((fee.amount - paid) * 100) / 100);
  let status: PaymentStatus;
  if (balance <= 0) status = "Paid";
  else if (fee.dueDate < today) status = "Overdue";
  else if (paid > 0) status = "Partially Paid";
  else status = "Pending";
  return { paid, balance, status };
}

export function assignmentStatusFor(a: Assignment, sub: Submission | undefined, today: string = todayStr()): AssignmentStatus {
  if (a.status === "Draft") return "Draft";
  if (sub) return sub.status === "Graded" ? "Graded" : "Submitted";
  return a.dueDate < today ? "Overdue" : "Published";
}

export interface AttendanceStats {
  total: number;
  Present: number;
  Absent: number;
  Late: number;
  Excused: number;
  /** Present + Late count as attended */
  rate: number;
}

export function attendanceStats(records: AttendanceRecord[]): AttendanceStats {
  const s = { total: records.length, Present: 0, Absent: 0, Late: 0, Excused: 0, rate: 0 };
  records.forEach((r) => {
    s[r.status] += 1;
  });
  s.rate = s.total ? Math.round(((s.Present + s.Late) / s.total) * 1000) / 10 : 0;
  return s;
}

export type ConflictType = "teacher" | "class" | "room";
export interface TimetableConflict {
  type: ConflictType;
  entry: TimetableEntry;
}

export function timesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export function findTimetableConflicts(
  candidate: Pick<TimetableEntry, "day" | "startTime" | "endTime" | "teacherId" | "classId" | "room">,
  entries: TimetableEntry[],
  excludeId?: string,
): TimetableConflict[] {
  const out: TimetableConflict[] = [];
  entries.forEach((e) => {
    if (e.id === excludeId || e.day !== candidate.day) return;
    if (!timesOverlap(candidate.startTime, candidate.endTime, e.startTime, e.endTime)) return;
    if (e.teacherId === candidate.teacherId) out.push({ type: "teacher", entry: e });
    if (e.classId === candidate.classId) out.push({ type: "class", entry: e });
    if (e.room === candidate.room) out.push({ type: "room", entry: e });
  });
  return out;
}

