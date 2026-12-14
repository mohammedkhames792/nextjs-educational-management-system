import type { Course } from "@/types";
import { getSeed } from "@/lib/seed";
import { createCrudStore } from "./createCrudStore";

export const useCoursesStore = createCrudStore<Course>("edu-courses", () => getSeed().courses);

