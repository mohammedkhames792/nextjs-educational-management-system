import {
  BarChart3,
  Bell,
  BookOpen,
  CalendarCheck,
  CalendarDays,
  ClipboardList,
  FileText,
  GraduationCap,
  Library,
  LayoutDashboard,
  School,
  Settings,
  UserCircle,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/types";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export const NAV: Record<Role, NavItem[]> = {
  admin: [
    { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
    { label: "Students", href: "/students", icon: Users },
    { label: "Teachers", href: "/teachers", icon: GraduationCap },
    { label: "Classes", href: "/classes", icon: School },
    { label: "Courses", href: "/courses", icon: BookOpen },
    { label: "Subjects", href: "/subjects", icon: Library },
    { label: "Attendance", href: "/attendance", icon: CalendarCheck },
    { label: "Exams & Grades", href: "/exams", icon: FileText },
    { label: "Assignments", href: "/assignments", icon: ClipboardList },
    { label: "Timetable", href: "/timetable", icon: CalendarDays },
    { label: "Fees & Payments", href: "/fees", icon: Wallet },
    { label: "Reports", href: "/reports", icon: BarChart3 },
    { label: "Settings", href: "/settings", icon: Settings },
  ],
  teacher: [
    { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
    { label: "My Classes", href: "/classes", icon: School },
    { label: "My Students", href: "/students", icon: Users },
    { label: "Attendance", href: "/attendance", icon: CalendarCheck },
    { label: "Assignments", href: "/assignments", icon: ClipboardList },
    { label: "Exams & Grades", href: "/exams", icon: FileText },
    { label: "Timetable", href: "/timetable", icon: CalendarDays },
    { label: "Notifications", href: "/notifications", icon: Bell },
  ],
  student: [
    { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
    { label: "My Courses", href: "/courses", icon: BookOpen },
    { label: "My Timetable", href: "/timetable", icon: CalendarDays },
    { label: "My Attendance", href: "/attendance", icon: CalendarCheck },
    { label: "My Assignments", href: "/assignments", icon: ClipboardList },
    { label: "My Grades", href: "/exams", icon: FileText },
    { label: "Notifications", href: "/notifications", icon: Bell },
    { label: "Profile", href: "/profile", icon: UserCircle },
  ],
};

const ALL: Role[] = ["admin", "teacher", "student"];

/** First path segment -> roles that may open the route. Enforced in the UI only (demo environment). */
export const ROUTE_ROLES: Record<string, Role[]> = {
  dashboard: ALL,
  students: ["admin", "teacher"],
  teachers: ["admin"],
  classes: ["admin", "teacher"],
  courses: ["admin", "student"],
  subjects: ["admin"],
  attendance: ALL,
  exams: ALL,
  assignments: ALL,
  timetable: ALL,
  fees: ["admin"],
  reports: ["admin"],
  settings: ["admin"],
  notifications: ALL,
  profile: ALL,
};

export const SCHOOL_NAME = "Northfield Academy";
export const ACADEMIC_YEARS = ["2025-2026", "2026-2027", "2027-2028"];
export const CURRENT_YEAR = "2026-2027";

export const DAYS = [
  { value: 1, label: "Monday", short: "Mon" },
  { value: 2, label: "Tuesday", short: "Tue" },
  { value: 3, label: "Wednesday", short: "Wed" },
  { value: 4, label: "Thursday", short: "Thu" },
  { value: 5, label: "Friday", short: "Fri" },
];

export const PERIODS = [
  { start: "08:00", end: "08:50" },
  { start: "09:00", end: "09:50" },
  { start: "10:10", end: "11:00" },
  { start: "11:10", end: "12:00" },
  { start: "13:00", end: "13:50" },
  { start: "14:00", end: "14:50" },
];

export const ROOMS = [
  "Room 101",
  "Room 102",
  "Room 103",
  "Room 104",
  "Room 105",
  "Room 106",
  "Room 107",
  "Room 108",
  "Room 109",
  "Room 110",
  "Science Lab",
  "Computer Lab",
  "Gymnasium",
  "Library",
];

export const PAYMENT_METHODS = ["Card", "Bank Transfer", "Cash", "Cheque"];
export const FEE_CATEGORIES = ["Tuition", "Transport", "Library", "Activities", "Examination"];
export const STUDENT_STATUSES = ["Active", "Inactive", "Graduated", "Suspended"] as const;
export const TEACHER_STATUSES = ["Full-time", "Part-time", "Contract", "On Leave"] as const;
export const COURSE_STATUSES = ["Active", "Upcoming", "Completed", "Archived"] as const;
export const ATTENDANCE_STATUSES = ["Present", "Absent", "Late", "Excused"] as const;
export const EXAM_STATUSES = ["Scheduled", "Completed", "Cancelled"] as const;
export const GRADE_LEVELS = [7, 8, 9, 10, 11, 12];

export const DEMO_PASSWORD = "demo1234";
export const DEMO_ACCOUNTS: { role: Role; label: string; email: string; blurb: string }[] = [
  { role: "admin", label: "Administrator", email: "admin@northfield.edu", blurb: "Full institutional control" },
  { role: "teacher", label: "Teacher", email: "teacher@northfield.edu", blurb: "Classes, grades & attendance" },
  { role: "student", label: "Student", email: "student@northfield.edu", blurb: "Courses, results & fees" },
];

