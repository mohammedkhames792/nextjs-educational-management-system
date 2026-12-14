import type { Result } from "@/types";
import { fail, ok } from "@/lib/result";
import { useAuthStore } from "@/stores/authStore";
import { useTeachersStore } from "@/stores/teachersStore";

/** Frontend-enforced permission check: teachers may only act on their assigned classes / subjects. */
export function checkScope(classId: string, subjectId?: string): Result {
  const session = useAuthStore.getState().session;
  if (!session) return fail("You must be signed in to do that.");
  if (session.role === "admin") return ok(undefined);
  if (session.role === "teacher") {
    const t = useTeachersStore.getState().items.find((x) => x.id === session.refId);
    if (!t || !t.classIds.includes(classId)) return fail("You can only manage records for your assigned classes.");
    if (subjectId && !t.subjectIds.includes(subjectId)) return fail("You can only manage your assigned subjects.");
    return ok(undefined);
  }
  return fail("Students cannot perform this action.");
}

export function requireAdmin(): Result {
  const session = useAuthStore.getState().session;
  return session?.role === "admin" ? ok(undefined) : fail("Only administrators can perform this action.");
}

