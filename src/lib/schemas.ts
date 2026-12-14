import { z } from "zod";
import { ATTENDANCE_STATUSES, COURSE_STATUSES, EXAM_STATUSES, STUDENT_STATUSES, TEACHER_STATUSES } from "@/constants";

const required = (label: string) => z.string().trim().min(1, `${label} is required`);
const email = z.string().trim().min(1, "Email is required").email("Enter a valid email address");
const phone = z
  .string()
  .trim()
  .min(7, "Enter a valid phone number")
  .regex(/^[+()\-\s\d.]+$/, "Only digits, spaces and + ( ) - are allowed");
const date = z.string().min(1, "Select a date");
const optionalUrl = z
  .string()
  .trim()
  .refine((v) => v === "" || /^https?:\/\/.+/i.test(v), "Must be a valid http(s) URL");
const num = (label: string) => z.number({ message: `${label} must be a number` });

export const studentSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters"),
  avatarUrl: optionalUrl,
  email,
  phone,
  dob: date.refine((v) => v <= new Date().toISOString().slice(0, 10), "Date of birth cannot be in the future"),
  gender: z.enum(["Male", "Female", "Other"]),
  address: z.string().trim().min(5, "Enter a full address"),
  guardianName: required("Guardian name"),
  guardianRelationship: required("Relationship"),
  guardianPhone: phone,
  guardianEmail: email,
  classId: required("Class"),
  enrollmentDate: date,
  status: z.enum(STUDENT_STATUSES),
});
export type StudentFormValues = z.infer<typeof studentSchema>;

export const teacherSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters"),
  avatarUrl: optionalUrl,
  email,
  phone,
  specialization: required("Specialization"),
  subjectIds: z.array(z.string()).min(1, "Assign at least one subject"),
  classIds: z.array(z.string()),
  status: z.enum(TEACHER_STATUSES),
  joiningDate: date,
});
export type TeacherFormValues = z.infer<typeof teacherSchema>;

export const classSchema = z.object({
  name: required("Class name").max(12, "Keep the name short (e.g. 9A)"),
  gradeLevel: num("Grade level").int().min(1, "Min 1").max(12, "Max 12"),
  academicYear: required("Academic year"),
  teacherId: required("Class teacher"),
  capacity: num("Capacity").int().min(1, "Capacity must be at least 1").max(60, "Max capacity is 60"),
  subjectIds: z.array(z.string()).min(1, "Select at least one subject"),
  room: required("Homeroom"),
});
export type ClassFormValues = z.infer<typeof classSchema>;

export const courseSchema = z.object({
  name: z.string().trim().min(3, "Course name must be at least 3 characters"),
  code: z.string().trim().min(2, "Course code is required").max(16, "Max 16 characters"),
  description: z.string().trim().min(10, "Describe the course in at least 10 characters"),
  subjectId: required("Subject"),
  teacherId: required("Instructor"),
  classId: required("Class"),
  durationWeeks: num("Duration").int().min(1, "Min 1 week").max(104, "Max 104 weeks"),
  status: z.enum(COURSE_STATUSES),
});
export type CourseFormValues = z.infer<typeof courseSchema>;

export const subjectSchema = z.object({
  code: z.string().trim().min(2, "Code is required").max(8, "Max 8 characters"),
  name: z.string().trim().min(2, "Subject name is required"),
  department: required("Department"),
});
export type SubjectFormValues = z.infer<typeof subjectSchema>;

export const examSchema = z
  .object({
    name: z.string().trim().min(3, "Exam name must be at least 3 characters"),
    subjectId: required("Subject"),
    classId: required("Class"),
    date,
    maxScore: num("Maximum score").positive("Must be greater than 0").max(1000, "Max 1000"),
    passScore: num("Passing score").min(0, "Cannot be negative"),
    status: z.enum(EXAM_STATUSES),
  })
  .refine((v) => v.passScore <= v.maxScore, { message: "Passing score cannot exceed the maximum score", path: ["passScore"] });
export type ExamFormValues = z.infer<typeof examSchema>;

export const assignmentSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters"),
  description: z.string().trim().min(10, "Add instructions (at least 10 characters)"),
  courseId: required("Course"),
  dueDate: date,
  maxScore: num("Maximum score").positive("Must be greater than 0").max(1000, "Max 1000"),
  status: z.enum(["Draft", "Published"]),
});
export type AssignmentFormValues = z.infer<typeof assignmentSchema>;

export const timetableSchema = z
  .object({
    day: num("Day").int().min(1).max(5),
    startTime: required("Start time"),
    endTime: required("End time"),
    classId: required("Class"),
    subjectId: required("Subject"),
    teacherId: required("Teacher"),
    room: required("Room"),
  })
  .refine((v) => v.endTime > v.startTime, { message: "End time must be after start time", path: ["endTime"] });
export type TimetableFormValues = z.infer<typeof timetableSchema>;

export const paymentSchema = z.object({
  amount: num("Amount").positive("Amount must be greater than 0"),
  date,
  method: required("Payment method"),
  note: z.string().trim().max(200, "Max 200 characters"),
});
export type PaymentFormValues = z.infer<typeof paymentSchema>;

export const feeSchema = z.object({
  studentId: required("Student"),
  title: z.string().trim().min(3, "Title is required"),
  category: required("Category"),
  amount: num("Amount").positive("Amount must be greater than 0"),
  dueDate: date,
});
export type FeeFormValues = z.infer<typeof feeSchema>;

export const loginSchema = z.object({
  email,
  password: z.string().min(6, "Password must be at least 6 characters"),
  remember: z.boolean(),
});
export type LoginFormValues = z.infer<typeof loginSchema>;

export const submissionSchema = z.object({
  note: z.string().trim().max(500, "Max 500 characters"),
});
export type SubmissionFormValues = z.infer<typeof submissionSchema>;

export { ATTENDANCE_STATUSES };

