import type { TimetableEntry } from "@/types";
import { getSeed } from "@/lib/seed";
import { createCrudStore } from "./createCrudStore";

export const useTimetableStore = createCrudStore<TimetableEntry>("edu-timetable", () => getSeed().timetable);

