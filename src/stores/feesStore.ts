import type { FeeRecord } from "@/types";
import { getSeed } from "@/lib/seed";
import { createCrudStore } from "./createCrudStore";

export const useFeesStore = createCrudStore<FeeRecord>("edu-fees", () => getSeed().fees);

