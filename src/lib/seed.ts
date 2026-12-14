import { addDays, format, getDay, startOfDay } from "date-fns";
import { CURRENT_YEAR } from "@/constants";
import type {
  Activity,
  AppNotification,
  Assignment,
  AttendanceRecord,
  ClassRoom,
  Course,
  Exam,
  FeeRecord,
  Grade,
  Payment,
  Student,
  Subject,
  Submission,
  Teacher,
  TimetableEntry,
  NotificationCategory,
  Role,
} from "@/types";

export interface SeedData {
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
  notifications: AppNotification[];
  activities: Activity[];
}

function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SUBJECTS: [string, string, string][] = [
  ["MATH", "Mathematics", "Sciences"],
  ["ENG", "English Literature", "Humanities"],
  ["PHY", "Physics", "Sciences"],
  ["CHE", "Chemistry", "Sciences"],
  ["BIO", "Biology", "Sciences"],
  ["HIS", "History", "Humanities"],
  ["CSC", "Computer Science", "Technology"],
  ["PED", "Physical Education", "Wellness"],
];

const TEACHERS: [string, string, string, "Male" | "Female"][] = [
  ["Eleanor", "Whitfield", "Algebra & Statistics", "Female"],
  ["Marcus", "Okafor", "Literature & Composition", "Male"],
  ["Priya", "Raman", "Classical Mechanics", "Female"],
  ["Daniel", "Kowalski", "Organic Chemistry", "Male"],
  ["Sofia", "Hernandez", "Molecular Biology", "Female"],
  ["James", "Thornton", "Modern World History", "Male"],
  ["Aisha", "Rahman", "Software Engineering", "Female"],
  ["Lucas", "Moreau", "Sports Science", "Male"],
];

const CLASSES: [string, number][] = [
  ["7A", 7],
  ["7B", 7],
  ["8A", 8],
  ["8B", 8],
  ["9A", 9],
  ["10A", 10],
  ["11A", 11],
  ["12A", 12],
];

const FIRST: [string, "Male" | "Female"][] = [
  ["Liam", "Male"], ["Olivia", "Female"], ["Noah", "Male"], ["Emma", "Female"],
  ["Ethan", "Male"], ["Ava", "Female"], ["Mason", "Male"], ["Sophia", "Female"],
  ["Lucas", "Male"], ["Isabella", "Female"], ["Aiden", "Male"], ["Mia", "Female"],
  ["Elijah", "Male"], ["Amelia", "Female"], ["Logan", "Male"], ["Harper", "Female"],
  ["Caleb", "Male"], ["Evelyn", "Female"], ["Owen", "Male"], ["Abigail", "Female"],
  ["Ryan", "Male"], ["Ella", "Female"], ["Nathan", "Male"], ["Chloe", "Female"],
  ["Adrian", "Male"], ["Zoe", "Female"], ["Samuel", "Male"], ["Nora", "Female"],
  ["Julian", "Male"], ["Layla", "Female"], ["Hudson", "Male"], ["Leah", "Female"],
];
const LAST = [
  "Anderson", "Bennett", "Castillo", "Dawson", "Ellis", "Fitzgerald", "Gallagher", "Hayes",
  "Ibrahim", "Jensen", "Kim", "Lambert", "Mitchell", "Nakamura", "Ortega", "Patel",
];
const STREETS = ["Maple Avenue", "Oak Street", "Willow Lane", "Cedar Court", "Birch Road", "Lakeview Drive", "Elm Boulevard"];
const CITIES = ["Northfield", "Riverton", "Lakewood", "Fairview"];
const PAY_METHODS = ["Card", "Bank Transfer", "Cash", "Cheque"];
const FEEDBACK = [
  "Excellent work — clear reasoning and well presented.",
  "Good effort. Review the final section for more depth.",
  "Solid submission. Pay attention to formatting and citations.",
  "Strong understanding shown. Keep it up!",
  "Satisfactory. Please see me for tips on structuring your arguments.",
];

let cache: SeedData | null = null;

export function getSeed(): SeedData {
  if (!cache) cache = build();
  return cache;
}

function build(): SeedData {
  const rand = rng(20250901);
  const today = startOfDay(new Date());
  const fmt = (d: Date) => format(d, "yyyy-MM-dd");
  const day = (off: number) => fmt(addDays(today, off));
  const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];
  const ri = (min: number, max: number) => Math.floor(rand() * (max - min + 1)) + min;
  const phone = () => `(555) 01${ri(10, 99)}-${ri(1000, 9999)}`;
  const iso = (hoursAgo: number) => new Date(Date.now() - hoursAgo * 3600_000).toISOString();

  const subjects: Subject[] = SUBJECTS.map(([code, name, department], i) => ({ id: `sub-${i + 1}`, code, name, department }));

  const teachers: Teacher[] = TEACHERS.map(([first, last, spec], i) => ({
    id: `tch-${i + 1}`,
    code: `TCH-${String(i + 1).padStart(3, "0")}`,
    fullName: `${first} ${last}`,
    email: i === 0 ? "teacher@northfield.edu" : `${first}.${last}@northfield.edu`.toLowerCase(),
    phone: phone(),
    avatarUrl: "",
    specialization: spec,
    subjectIds: [subjects[i].id],
    classIds: [],
    status: i === 3 ? "Part-time" : i === 7 ? "Contract" : "Full-time",
    joiningDate: day(-ri(400, 3000)),
  }));

  const classes: ClassRoom[] = CLASSES.map(([name, grade], ci) => ({
    id: `cls-${ci + 1}`,
    code: `CLS-${name}`,
    name,
    gradeLevel: grade,
    academicYear: CURRENT_YEAR,
    teacherId: teachers[ci].id,
    capacity: 30,
    subjectIds: [0, 1, 2, 3, 4].map((k) => subjects[(ci + k) % 8].id),
    room: `Room ${101 + ci}`,
  }));
  teachers.forEach((t) => {
    t.classIds = classes.filter((c) => c.subjectIds.includes(t.subjectIds[0])).map((c) => c.id);
  });

  // Students
  const students: Student[] = [];
  for (let i = 0; i < 64; i++) {
    const ci = Math.floor(i / 8);
    const [first, gender] = FIRST[i % 32];
    const last = LAST[(i * 3 + Math.floor(i / 32)) % 16];
    const cls = classes[ci];
    const gFirst = pick(["Michael", "Sarah", "David", "Laura", "Robert", "Jennifer", "Thomas", "Karen"]);
    const status = i === 63 ? "Graduated" : i % 17 === 3 ? "Inactive" : i % 23 === 5 ? "Suspended" : "Active";
    students.push({
      id: `stu-${i + 1}`,
      code: `STU-${String(i + 1).padStart(4, "0")}`,
      fullName: `${first} ${last}`,
      avatarUrl: "",
      email: i === 0 ? "student@northfield.edu" : `${first}.${last}@student.northfield.edu`.toLowerCase(),
      phone: phone(),
      dob: `${2026 - (cls.gradeLevel + 5)}-${String(ri(1, 12)).padStart(2, "0")}-${String(ri(1, 28)).padStart(2, "0")}`,
      gender: gender,
      address: `${ri(10, 990)} ${pick(STREETS)}, ${pick(CITIES)}`,
      guardian: {
        name: `${gFirst} ${last}`,
        relationship: pick(["Mother", "Father", "Guardian"]),
        phone: phone(),
        email: `${gFirst}.${last}@family.example.com`.toLowerCase(),
      },
      classId: cls.id,
      enrollmentDate: day(-ri(60, 1000)),
      status,
    });
  }

  // Courses (3 per class)
  const courses: Course[] = [];
  classes.forEach((cls, ci) => {
    for (let k = 0; k < 3; k++) {
      const si = (ci + k) % 8;
      courses.push({
        id: `crs-${ci + 1}-${k + 1}`,
        code: `${SUBJECTS[si][0]}-${cls.name}`,
        name: `${subjects[si].name} ${cls.name}`,
        description: `Core ${subjects[si].name.toLowerCase()} curriculum for grade ${cls.gradeLevel}, covering theory, practical work and continuous assessment.`,
        subjectId: subjects[si].id,
        teacherId: teachers[si].id,
        classId: cls.id,
        durationWeeks: k === 0 ? 36 : 18,
        status: "Active",
        studentIds: students.filter((s) => s.classId === cls.id).map((s) => s.id),
      });
    }
  });

  // Timetable: Latin-square rotation guarantees conflict-free teacher / class / room use
  const timetable: TimetableEntry[] = [];
  const periods = [
    ["08:00", "08:50"], ["09:00", "09:50"], ["10:10", "11:00"],
    ["11:10", "12:00"], ["13:00", "13:50"], ["14:00", "14:50"],
  ];
  let n = 0;
  classes.forEach((cls, ci) => {
    for (let d = 1; d <= 5; d++) {
      periods.forEach(([start, end], p) => {
        const si = (ci + ((p + d) % 5)) % 8;
        timetable.push({
          id: `tt-${++n}`,
          day: d,
          startTime: start,
          endTime: end,
          classId: cls.id,
          subjectId: subjects[si].id,
          teacherId: teachers[si].id,
          room: cls.room,
        });
      });
    }
  });

  // Attendance: last 20 school days (+ today for even classes)
  const attendance: AttendanceRecord[] = [];
  const schoolDays: string[] = [];
  for (let off = -1; schoolDays.length < 20; off--) {
    const dt = addDays(today, off);
    if (getDay(dt) !== 0 && getDay(dt) !== 6) schoolDays.push(fmt(dt));
  }
  const todayIsSchool = getDay(today) !== 0 && getDay(today) !== 6;
  students.forEach((s) => {
    const ci = classes.findIndex((c) => c.id === s.classId);
    const bad = rand() < 0.15 ? 0.1 : 0;
    const dates = todayIsSchool && ci % 2 === 0 ? [day(0), ...schoolDays] : schoolDays;
    dates.forEach((date) => {
      const r = rand();
      const status = r < 0.04 + bad ? "Absent" : r < 0.09 + bad ? "Late" : r < 0.12 + bad ? "Excused" : "Present";
      attendance.push({ id: `att-${s.id}-${date}`, studentId: s.id, classId: s.classId, date, status, note: "" });
    });
  });

  // Exams & grades
  const exams: Exam[] = [];
  const grades: Grade[] = [];
  const ability = new Map(students.map((s) => [s.id, 52 + rand() * 42]));
  classes.forEach((cls, ci) => {
    cls.subjectIds.forEach((subId, k) => {
      const subj = subjects.find((s) => s.id === subId)!;
      const exam: Exam = {
        id: `ex-${ci + 1}-${k + 1}`,
        name: `${subj.name} Midterm`,
        subjectId: subId,
        classId: cls.id,
        date: day(-ri(20, 50)),
        maxScore: 100,
        passScore: 40,
        status: "Completed",
      };
      exams.push(exam);
      students
        .filter((s) => s.classId === cls.id)
        .forEach((s) => {
          const p = Math.max(12, Math.min(100, (ability.get(s.id) ?? 70) + (rand() - 0.5) * 22));
          grades.push({ id: `gr-${exam.id}-${s.id}`, examId: exam.id, studentId: s.id, score: Math.round(p), remarks: "" });
        });
    });
    [0, 1].forEach((k) => {
      const subj = subjects.find((s) => s.id === cls.subjectIds[k])!;
      exams.push({
        id: `ex-${ci + 1}-u${k + 1}`,
        name: k === 0 ? `${subj.name} Unit Test` : `${subj.name} Practical Assessment`,
        subjectId: subj.id,
        classId: cls.id,
        date: day(3 + ci * 2 + k * 6),
        maxScore: 50,
        passScore: 20,
        status: "Scheduled",
      });
    });
  });

  // Assignments & submissions
  const assignments: Assignment[] = [];
  const submissions: Submission[] = [];
  const defs = [
    { k: 0, due: -9, status: "Published" as const, rate: 0.85, graded: 0.7, max: 100, title: "Chapter Review Problems" },
    { k: 1, due: 6, status: "Published" as const, rate: 0.35, graded: 0, max: 50, title: "Research Brief" },
    { k: 2, due: 15, status: "Draft" as const, rate: 0, graded: 0, max: 40, title: "Lab Report" },
    { k: 1, due: -2, status: "Published" as const, rate: 0.6, graded: 0, max: 20, title: "Weekly Reflection" },
  ];
  classes.forEach((cls, ci) => {
    const classStudents = students.filter((s) => s.classId === cls.id);
    defs.forEach((def, j) => {
      const course = courses.find((c) => c.id === `crs-${ci + 1}-${def.k + 1}`)!;
      const subj = subjects.find((s) => s.id === course.subjectId)!;
      const a: Assignment = {
        id: `asg-${ci + 1}-${j + 1}`,
        title: `${subj.name}: ${def.title}`,
        description: `Complete the ${def.title.toLowerCase()} for ${subj.name}. Submit a single PDF or document. Show your working and cite sources where relevant.`,
        classId: cls.id,
        courseId: course.id,
        teacherId: course.teacherId,
        dueDate: day(def.due),
        maxScore: def.max,
        status: def.status,
        createdAt: iso(24 * (Math.abs(def.due) + 7)),
      };
      assignments.push(a);
      if (def.status !== "Published") return;
      classStudents.forEach((s) => {
        if (rand() > def.rate) return;
        const graded = rand() < def.graded;
        submissions.push({
          id: `sub-${a.id}-${s.id}`,
          assignmentId: a.id,
          studentId: s.id,
          submittedAt: new Date(addDays(today, def.due - ri(0, 3)).getTime() + 10 * 3600_000).toISOString(),
          fileName: `${s.fullName.split(" ")[0]}_${subj.code}_${j + 1}.pdf`,
          fileSize: ri(120, 2400) * 1024,
          note: "",
          score: graded ? Math.round(def.max * (0.55 + rand() * 0.45)) : null,
          feedback: graded ? pick(FEEDBACK) : "",
          status: graded ? "Graded" : "Submitted",
        });
      });
    });
  });

  // Fees
  const fees: FeeRecord[] = [];
  let payN = 0;
  const mkPayment = (feeId: string, amount: number, date: string): Payment => ({
    id: `pay-${++payN}`,
    feeId,
    amount,
    date,
    method: pick(PAY_METHODS),
    receiptNo: `RCT-${100000 + payN}`,
    note: "",
  });
  students.forEach((s, i) => {
    const grade = classes.find((c) => c.id === s.classId)!.gradeLevel;
    const tuition = 2400 + grade * 100;
    const t1: FeeRecord = { id: `fee-${i + 1}-1`, studentId: s.id, title: "Tuition – Term 1", category: "Tuition", amount: tuition, dueDate: day(-75), payments: [] };
    const r1 = rand();
    if (r1 < 0.82) t1.payments.push(mkPayment(t1.id, tuition, day(-ri(76, 90))));
    else if (r1 < 0.93) t1.payments.push(mkPayment(t1.id, Math.round(tuition / 2), day(-ri(60, 80))));
    fees.push(t1);
    const t2: FeeRecord = { id: `fee-${i + 1}-2`, studentId: s.id, title: "Tuition – Term 2", category: "Tuition", amount: tuition, dueDate: day(ri(10, 40)), payments: [] };
    const r2 = rand();
    if (r2 < 0.25) t2.payments.push(mkPayment(t2.id, tuition, day(-ri(1, 10))));
    else if (r2 < 0.45) t2.payments.push(mkPayment(t2.id, Math.round(tuition * 0.4), day(-ri(1, 10))));
    fees.push(t2);
    if (i % 3 === 0) {
      const tr: FeeRecord = { id: `fee-${i + 1}-3`, studentId: s.id, title: "Transport – Term 1", category: "Transport", amount: 450, dueDate: day(-20), payments: [] };
      if (rand() < 0.6) tr.payments.push(mkPayment(tr.id, 450, day(-ri(21, 35))));
      fees.push(tr);
    }
  });

  // Notifications & activity
  let nn = 0;
  const notifications: AppNotification[] = [];
  const activities: Activity[] = [];
  const mk = (category: NotificationCategory, title: string, message: string, roles: Role[], hoursAgo: number, extra: Partial<AppNotification> = {}) => {
    notifications.push({ id: `ntf-${++nn}`, title, message, category, createdAt: iso(hoursAgo), roles, readBy: [], ...extra });
    activities.push({ id: `act-${nn}`, message: title, actor: "System", type: category, createdAt: iso(hoursAgo) });
  };
  const c1 = classes[0];
  mk("Exam", "Unit tests scheduled", "Unit tests for the upcoming week have been published for all classes.", ["admin", "teacher", "student"], 3);
  mk("Assignment", "New assignment published", `${assignments[0].title} was published for class ${c1.name}.`, ["admin", "teacher", "student"], 9, { classId: c1.id });
  mk("Attendance", "Attendance updated", `Attendance for class ${classes[1].name} was updated.`, ["admin", "teacher"], 20, { classId: classes[1].id });
  mk("Grade", "Midterm results recorded", `Midterm grades for ${c1.name} are now available.`, ["admin", "teacher", "student"], 30, { classId: c1.id });
  mk("Payment", "Payment received", "A Term 1 tuition payment was recorded.", ["admin"], 40);
  mk("Enrollment", "New student enrolled", `${students[3].fullName} joined class ${classes[0].name}.`, ["admin", "teacher"], 52, { classId: classes[0].id });
  mk("System", "Welcome to the new academic term", "Please review your timetable and course allocations for the term.", ["admin", "teacher", "student"], 72);
  mk("Payment", "Term 2 fees due soon", "Term 2 tuition invoices have been issued. Please check your balance.", ["student"], 80, { studentId: students[0].id });
  mk("Exam", "Parent-teacher meeting", "Parent-teacher conferences take place next Friday afternoon.", ["admin", "teacher"], 120);

  return { students, teachers, classes, subjects, courses, attendance, exams, grades, assignments, submissions, timetable, fees, notifications, activities };
}

