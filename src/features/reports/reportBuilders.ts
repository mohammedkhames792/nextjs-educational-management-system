import { eachMonthOfInterval, format, parseISO } from "date-fns";
import { GRADE_BUCKETS, resultFor } from "@/lib/grading";
import { attendanceStats, feeSummary } from "@/lib/selectors";
import { avg, formatCurrency, pct } from "@/lib/utils";
import type { Assignment, AttendanceRecord, ClassRoom, Course, Exam, FeeRecord, Grade, Student, Subject, Submission, Teacher, TimetableEntry } from "@/types";

export type ReportKind = "enrollment" | "attendance" | "academic" | "teachers" | "classes" | "courses" | "fees";

export interface ReportFilters {
  from: string;
  to: string;
  classId: string;
  subjectId: string;
}

export interface ReportContext {
  students: Student[];
  teachers: Teacher[];
  classes: ClassRoom[];
  subjects: Subject[];
  courses: Course[];
  attendance: AttendanceRecord[];
  exams: Exam[];
  grades: Grade[];
  assignments: Assignment[];
  submissions: Submission[];
  timetable: TimetableEntry[];
  fees: FeeRecord[];
}

export interface ChartSpec {
  title: string;
  kind: "bar" | "line" | "pie";
  data: { name: string; value: number }[];
  unit?: string;
}

export interface ReportResult {
  stats: { label: string; value: string }[];
  charts: ChartSpec[];
  headers: string[];
  rows: (string | number)[][];
}

const r1 = (n: number) => Math.round(n * 10) / 10;

function months(from: string, to: string): string[] {
  try {
    const list = eachMonthOfInterval({ start: parseISO(from), end: parseISO(to) });
    return list.slice(-24).map((d) => format(d, "yyyy-MM"));
  } catch {
    return [];
  }
}
const monthLabel = (ym: string) => format(parseISO(`${ym}-01`), "MMM yy");

export function buildReport(kind: ReportKind, c: ReportContext, f: ReportFilters): ReportResult {
  const classes = c.classes.filter((x) => f.classId === "all" || x.id === f.classId);
  const classIds = new Set(classes.map((x) => x.id));
  const cname = (id: string) => c.classes.find((x) => x.id === id)?.name ?? "?";
  const sname = (id: string) => c.subjects.find((x) => x.id === id)?.name ?? "?";
  const examOk = (e: Exam) => classIds.has(e.classId) && e.date >= f.from && e.date <= f.to && (f.subjectId === "all" || e.subjectId === f.subjectId);
  const gradeRows = c.grades.flatMap((g) => {
    const e = c.exams.find((x) => x.id === g.examId);
    return e && examOk(e) ? [{ g, e, r: resultFor(g, e) }] : [];
  });

  if (kind === "enrollment") {
    const students = c.students.filter((s) => classIds.has(s.classId));
    const fresh = students.filter((s) => s.enrollmentDate >= f.from && s.enrollmentDate <= f.to);
    const ms = months(f.from, f.to);
    return {
      stats: [
        { label: "Students", value: String(students.length) },
        { label: "New in period", value: String(fresh.length) },
        { label: "Active", value: String(students.filter((s) => s.status === "Active").length) },
        { label: "Capacity used", value: `${pct(students.length, classes.reduce((a, x) => a + x.capacity, 0))}%` },
      ],
      charts: [
        { title: "New enrollments per month", kind: "bar", data: ms.map((m) => ({ name: monthLabel(m), value: fresh.filter((s) => s.enrollmentDate.startsWith(m)).length })) },
        { title: "Students by class", kind: "pie", data: classes.map((x) => ({ name: `Class ${x.name}`, value: students.filter((s) => s.classId === x.id).length })) },
      ],
      headers: ["Class", "Grade", "Enrolled", "New in period", "Active", "Inactive / other", "Capacity", "Utilization %"],
      rows: classes.map((x) => {
        const st = students.filter((s) => s.classId === x.id);
        const active = st.filter((s) => s.status === "Active").length;
        return [`Class ${x.name}`, x.gradeLevel, st.length, st.filter((s) => s.enrollmentDate >= f.from && s.enrollmentDate <= f.to).length, active, st.length - active, x.capacity, pct(st.length, x.capacity)];
      }),
    };
  }

  if (kind === "attendance") {
    const recs = c.attendance.filter((r) => classIds.has(r.classId) && r.date >= f.from && r.date <= f.to);
    const s = attendanceStats(recs);
    const byDate = new Map<string, AttendanceRecord[]>();
    recs.forEach((r) => byDate.set(r.date, [...(byDate.get(r.date) ?? []), r]));
    return {
      stats: [
        { label: "Attendance rate", value: `${s.rate}%` },
        { label: "Present", value: String(s.Present) },
        { label: "Absent", value: String(s.Absent) },
        { label: "Late / excused", value: `${s.Late} / ${s.Excused}` },
      ],
      charts: [
        { title: "Attendance rate by class", kind: "bar", unit: "%", data: classes.map((x) => ({ name: x.name, value: attendanceStats(recs.filter((r) => r.classId === x.id)).rate })) },
        { title: "Daily attendance trend", kind: "line", unit: "%", data: Array.from(byDate).sort(([a], [b]) => a.localeCompare(b)).slice(-30).map(([d, l]) => ({ name: format(parseISO(d), "MMM d"), value: attendanceStats(l).rate })) },
      ],
      headers: ["Class", "Records", "Present", "Absent", "Late", "Excused", "Rate %"],
      rows: classes.map((x) => {
        const a = attendanceStats(recs.filter((r) => r.classId === x.id));
        return [`Class ${x.name}`, a.total, a.Present, a.Absent, a.Late, a.Excused, a.rate];
      }),
    };
  }

  if (kind === "academic") {
    const pcts = gradeRows.map((x) => x.r.percentage);
    const subjectIds = Array.from(new Set(gradeRows.map((x) => x.e.subjectId)));
    return {
      stats: [
        { label: "Results", value: String(gradeRows.length) },
        { label: "Average score", value: `${r1(avg(pcts))}%` },
        { label: "Pass rate", value: `${pct(gradeRows.filter((x) => x.r.passed).length, gradeRows.length)}%` },
        { label: "Top score", value: `${pcts.length ? Math.max(...pcts) : 0}%` },
      ],
      charts: [
        { title: "Average score by subject", kind: "bar", unit: "%", data: subjectIds.map((id) => ({ name: sname(id), value: r1(avg(gradeRows.filter((x) => x.e.subjectId === id).map((x) => x.r.percentage))) })) },
        { title: "Grade distribution", kind: "bar", data: GRADE_BUCKETS.map((b) => ({ name: b, value: gradeRows.filter((x) => x.r.letter === b).length })) },
      ],
      headers: ["Subject", "Results", "Average %", "Highest %", "Lowest %", "Pass rate %"],
      rows: subjectIds.map((id) => {
        const list = gradeRows.filter((x) => x.e.subjectId === id);
        const p = list.map((x) => x.r.percentage);
        return [sname(id), list.length, r1(avg(p)), Math.max(...p), Math.min(...p), pct(list.filter((x) => x.r.passed).length, list.length)];
      }),
    };
  }

  if (kind === "teachers") {
    const teachers = c.teachers.filter((t) => (f.subjectId === "all" || t.subjectIds.includes(f.subjectId)) && (f.classId === "all" || t.classIds.includes(f.classId)));
    const rows = teachers.map((t) => {
      const list = gradeRows.filter((x) => t.subjectIds.includes(x.e.subjectId) && t.classIds.includes(x.e.classId));
      return {
        t,
        avg: r1(avg(list.map((x) => x.r.percentage))),
        passRate: pct(list.filter((x) => x.r.passed).length, list.length),
        lessons: c.timetable.filter((l) => l.teacherId === t.id).length,
        assignments: c.assignments.filter((a) => a.teacherId === t.id).length,
        students: c.students.filter((s) => t.classIds.includes(s.classId)).length,
      };
    });
    return {
      stats: [
        { label: "Teachers", value: String(teachers.length) },
        { label: "Weekly lessons", value: String(rows.reduce((a, x) => a + x.lessons, 0)) },
        { label: "Avg. student score", value: `${r1(avg(rows.filter((x) => x.avg > 0).map((x) => x.avg)))}%` },
        { label: "Assignments set", value: String(rows.reduce((a, x) => a + x.assignments, 0)) },
      ],
      charts: [
        { title: "Average student score by teacher", kind: "bar", unit: "%", data: rows.map((x) => ({ name: x.t.fullName.split(" ")[0], value: x.avg })) },
        { title: "Weekly lessons by teacher", kind: "bar", data: rows.map((x) => ({ name: x.t.fullName.split(" ")[0], value: x.lessons })) },
      ],
      headers: ["Teacher", "Subjects", "Classes", "Students", "Weekly lessons", "Assignments", "Avg score %", "Pass rate %"],
      rows: rows.map((x) => [x.t.fullName, x.t.subjectIds.map(sname).join(", "), x.t.classIds.length, x.students, x.lessons, x.assignments, x.avg, x.passRate]),
    };
  }

  if (kind === "classes") {
    const rows = classes.map((x) => {
      const gl = gradeRows.filter((g) => g.e.classId === x.id);
      const att = attendanceStats(c.attendance.filter((r) => r.classId === x.id && r.date >= f.from && r.date <= f.to));
      return { x, students: c.students.filter((s) => s.classId === x.id).length, avg: r1(avg(gl.map((g) => g.r.percentage))), pass: pct(gl.filter((g) => g.r.passed).length, gl.length), att: att.rate };
    });
    return {
      stats: [
        { label: "Classes", value: String(rows.length) },
        { label: "Best average", value: rows.length ? `Class ${[...rows].sort((a, b) => b.avg - a.avg)[0].x.name}` : "—" },
        { label: "Avg. score", value: `${r1(avg(rows.filter((r) => r.avg > 0).map((r) => r.avg)))}%` },
        { label: "Avg. attendance", value: `${r1(avg(rows.map((r) => r.att)))}%` },
      ],
      charts: [
        { title: "Average score by class", kind: "bar", unit: "%", data: rows.map((r) => ({ name: r.x.name, value: r.avg })) },
        { title: "Attendance by class", kind: "bar", unit: "%", data: rows.map((r) => ({ name: r.x.name, value: r.att })) },
      ],
      headers: ["Class", "Grade", "Students", "Avg score %", "Pass rate %", "Attendance %"],
      rows: rows.map((r) => [`Class ${r.x.name}`, r.x.gradeLevel, r.students, r.avg, r.pass, r.att]),
    };
  }

  if (kind === "courses") {
    const list = c.courses.filter((x) => classIds.has(x.classId) && (f.subjectId === "all" || x.subjectId === f.subjectId));
    const statuses = Array.from(new Set(list.map((x) => x.status)));
    return {
      stats: [
        { label: "Courses", value: String(list.length) },
        { label: "Total enrollments", value: String(list.reduce((a, x) => a + x.studentIds.length, 0)) },
        { label: "Avg. per course", value: String(r1(avg(list.map((x) => x.studentIds.length)))) },
        { label: "Active", value: String(list.filter((x) => x.status === "Active").length) },
      ],
      charts: [
        { title: "Enrollment by course", kind: "bar", data: list.slice(0, 14).map((x) => ({ name: x.code, value: x.studentIds.length })) },
        { title: "Courses by status", kind: "pie", data: statuses.map((s) => ({ name: s, value: list.filter((x) => x.status === s).length })) },
      ],
      headers: ["Code", "Course", "Class", "Subject", "Instructor", "Status", "Enrolled", "Class size", "Fill %"],
      rows: list.map((x) => {
        const size = c.students.filter((s) => s.classId === x.classId).length;
        return [x.code, x.name, `Class ${cname(x.classId)}`, sname(x.subjectId), c.teachers.find((t) => t.id === x.teacherId)?.fullName ?? "—", x.status, x.studentIds.length, size, pct(x.studentIds.length, size)];
      }),
    };
  }

  // fees
  const studentClass = new Map(c.students.map((s) => [s.id, s.classId]));
  const invoices = c.fees.filter((x) => classIds.has(studentClass.get(x.studentId) ?? "") && x.dueDate >= f.from && x.dueDate <= f.to);
  const sums = invoices.map((x) => ({ x, s: feeSummary(x) }));
  const billed = sums.reduce((a, y) => a + y.x.amount, 0);
  const paid = sums.reduce((a, y) => a + y.s.paid, 0);
  const payments = c.fees.filter((x) => classIds.has(studentClass.get(x.studentId) ?? "")).flatMap((x) => x.payments).filter((p) => p.date >= f.from && p.date <= f.to);
  const statuses = ["Paid", "Partially Paid", "Pending", "Overdue"];
  return {
    stats: [
      { label: "Billed (due in period)", value: formatCurrency(billed) },
      { label: "Collected", value: formatCurrency(paid) },
      { label: "Outstanding", value: formatCurrency(billed - paid) },
      { label: "Collection rate", value: `${pct(paid, billed)}%` },
    ],
    charts: [
      { title: "Payments received per month", kind: "bar", data: months(f.from, f.to).map((m) => ({ name: monthLabel(m), value: Math.round(payments.filter((p) => p.date.startsWith(m)).reduce((a, p) => a + p.amount, 0)) })) },
      { title: "Invoices by status", kind: "pie", data: statuses.map((s) => ({ name: s, value: sums.filter((y) => y.s.status === s).length })) },
    ],
    headers: ["Class", "Invoices", "Billed", "Collected", "Outstanding", "Collection %", "Overdue invoices"],
    rows: classes.map((cl) => {
      const mine = sums.filter((y) => studentClass.get(y.x.studentId) === cl.id);
      const b = mine.reduce((a, y) => a + y.x.amount, 0);
      const p = mine.reduce((a, y) => a + y.s.paid, 0);
      return [`Class ${cl.name}`, mine.length, Math.round(b), Math.round(p), Math.round(b - p), pct(p, b), mine.filter((y) => y.s.status === "Overdue").length];
    }),
  };
}

