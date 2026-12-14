import type { Exam } from "@/types";
import { getSeed } from "@/lib/seed";
import { createCrudStore } from "./createCrudStore";

export const useExamsStore = createCrudStore<Exam>("edu-exams", () => getSeed().exams);

