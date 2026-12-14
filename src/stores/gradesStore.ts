import type { Grade } from "@/types";
import { getSeed } from "@/lib/seed";
import { createCrudStore } from "./createCrudStore";

/** One grade per exam + student. */
export const useGradesStore = createCrudStore<Grade>("edu-grades", () => getSeed().grades, (g) => `${g.examId}|${g.studentId}`);

