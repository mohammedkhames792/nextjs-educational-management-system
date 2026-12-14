import type { Assignment, Submission } from "@/types";
import { getSeed } from "@/lib/seed";
import { createCrudStore } from "./createCrudStore";

export const useAssignmentsStore = createCrudStore<Assignment>("edu-assignments", () => getSeed().assignments);
export const useSubmissionsStore = createCrudStore<Submission>(
  "edu-submissions",
  () => getSeed().submissions,
  (s) => `${s.assignmentId}|${s.studentId}`,
);

