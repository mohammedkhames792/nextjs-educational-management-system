export type Role = "admin" | "teacher" | "student";
export type Gender = "Male" | "Female" | "Other";
export type StudentStatus = "Active" | "Inactive" | "Graduated" | "Suspended";
export type TeacherStatus = "Full-time" | "Part-time" | "Contract" | "On Leave";
export type CourseStatus = "Active" | "Upcoming" | "Completed" | "Archived";
export type AttendanceStatus = "Present" | "Absent" | "Late" | "Excused";
export type ExamStatus = "Scheduled" | "Completed" | "Cancelled";
export type PublishStatus = "Draft" | "Published";
export type AssignmentStatus = "Draft" | "Published" | "Submitted" | "Overdue" | "Graded";
export type PaymentStatus = "Paid" | "Partially Paid" | "Pending" | "Overdue";
export type NotificationCategory =
  | "Enrollment"
  | "Assignment"
  | "Exam"
  | "Grade"
  | "Attendance"
  | "Payment"
  | "System";

export interface Session {
  userId: string;
  role: Role;
  name: string;
  email: string;
  /** Student or teacher record id (null for administrators) */
  refId: string | null;
}

export interface Guardian {
  name: string;
  relationship: string;
  phone: string;
  email: string;
}

export interface Student {
  id: string;
  code: string;
  fullName: string;
  avatarUrl: string;
  email: string;
  phone: string;
  dob: string;
  gender: Gender;
  address: string;
  guardian: Guardian;
  classId: string;
  enrollmentDate: string;
  status: StudentStatus;
}

export interface Teacher {
  id: string;
  code: string;
  fullName: string;
  email: string;
  phone: string;
  avatarUrl: string;
  specialization: string;
  subjectIds: string[];
  classIds: string[];
  status: TeacherStatus;
  joiningDate: string;
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  department: string;
}

export interface ClassRoom {
  id: string;
  code: string;
  name: string;
  gradeLevel: number;
  academicYear: string;
  teacherId: string;
  capacity: number;
  subjectIds: string[];
  room: string;
}

export interface Course {
  id: string;
  code: string;
  name: string;
  description: string;
  subjectId: string;
  teacherId: string;
  classId: string;
  durationWeeks: number;
  status: CourseStatus;
  studentIds: string[];
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  classId: string;
  date: string;
  status: AttendanceStatus;
  note: string;
}

export interface Exam {
  id: string;
  name: string;
  subjectId: string;
  classId: string;
  date: string;
  maxScore: number;
  passScore: number;
  status: ExamStatus;
}

export interface Grade {
  id: string;
  examId: string;
  studentId: string;
  score: number;
  remarks: string;
}

export interface Assignment {
  id: string;
  title: string;
  description: string;
  classId: string;
  courseId: string;
  teacherId: string;
  dueDate: string;
  maxScore: number;
  status: PublishStatus;
  createdAt: string;
}

export interface Submission {
  id: string;
  assignmentId: string;
  studentId: string;
  submittedAt: string;
  fileName: string;
  fileSize: number;
  note: string;
  score: number | null;
  feedback: string;
  status: "Submitted" | "Graded";
}

export interface TimetableEntry {
  id: string;
  day: number; // 1 = Monday ... 5 = Friday
  startTime: string;
  endTime: string;
  classId: string;
  subjectId: string;
  teacherId: string;
  room: string;
}

export interface Payment {
  id: string;
  feeId: string;
  amount: number;
  date: string;
  method: string;
  receiptNo: string;
  note: string;
}

export interface FeeRecord {
  id: string;
  studentId: string;
  title: string;
  category: string;
  amount: number;
  dueDate: string;
  payments: Payment[];
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  category: NotificationCategory;
  createdAt: string;
  roles: Role[];
  classId?: string;
  studentId?: string;
  readBy: string[];
}

export interface Activity {
  id: string;
  message: string;
  actor: string;
  type: NotificationCategory;
  createdAt: string;
}

export type Result<T = void> = { ok: true; data: T } | { ok: false; error: string };

