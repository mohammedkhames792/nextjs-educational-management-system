import type { Student } from "@/types";
import { getSeed } from "@/lib/seed";
import { createCrudStore } from "./createCrudStore";

export const useStudentsStore = createCrudStore<Student>("edu-students", () => getSeed().students);

