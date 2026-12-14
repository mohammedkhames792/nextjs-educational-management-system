import type { Result, Session } from "@/types";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/constants";
import { fail, ok } from "@/lib/result";
import { useStudentsStore } from "@/stores/studentsStore";
import { useTeachersStore } from "@/stores/teachersStore";

/** Simulated login: no real security. Every account shares the demo password. */
export function authenticate(emailInput: string, password: string): Result<Session> {
  const email = emailInput.trim().toLowerCase();
  if (password !== DEMO_PASSWORD) return fail(`Invalid credentials. The demo password is "${DEMO_PASSWORD}".`);
  const admin = DEMO_ACCOUNTS.find((a) => a.role === "admin")!;
  if (email === admin.email) {
    return ok({ userId: "admin-1", role: "admin", name: "Alexandra Reed", email, refId: null });
  }
  const teacher = useTeachersStore.getState().items.find((t) => t.email.toLowerCase() === email);
  if (teacher) {
    if (teacher.status === "On Leave") return fail("This teacher account is currently on leave.");
    return ok({ userId: teacher.id, role: "teacher", name: teacher.fullName, email, refId: teacher.id });
  }
  const student = useStudentsStore.getState().items.find((s) => s.email.toLowerCase() === email);
  if (student) {
    if (student.status === "Inactive" || student.status === "Graduated") return fail(`This student account is ${student.status.toLowerCase()}.`);
    return ok({ userId: student.id, role: "student", name: student.fullName, email, refId: student.id });
  }
  return fail("No account found with that email address.");
}

