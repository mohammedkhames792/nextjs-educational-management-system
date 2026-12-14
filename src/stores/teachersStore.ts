import type { Teacher } from "@/types";
import { getSeed } from "@/lib/seed";
import { createCrudStore } from "./createCrudStore";

export const useTeachersStore = createCrudStore<Teacher>("edu-teachers", () => getSeed().teachers);

