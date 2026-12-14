import type { ClassRoom } from "@/types";
import { getSeed } from "@/lib/seed";
import { createCrudStore } from "./createCrudStore";

export const useClassesStore = createCrudStore<ClassRoom>("edu-classes", () => getSeed().classes);

