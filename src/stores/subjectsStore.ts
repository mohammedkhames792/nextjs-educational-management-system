import type { Subject } from "@/types";
import { getSeed } from "@/lib/seed";
import { createCrudStore } from "./createCrudStore";

export const useSubjectsStore = createCrudStore<Subject>("edu-subjects", () => getSeed().subjects);

