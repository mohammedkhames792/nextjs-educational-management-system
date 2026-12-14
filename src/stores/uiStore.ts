import { create } from "zustand";
import { persist } from "zustand/middleware";
import { CURRENT_YEAR } from "@/constants";
import { registerPersisted, safeStorage } from "./createCrudStore";

export type Theme = "light" | "dark";

interface UiState {
  theme: Theme;
  academicYear: string;
  sidebarOpen: boolean;
  setTheme: (t: Theme) => void;
  setAcademicYear: (y: string) => void;
  setSidebarOpen: (open: boolean) => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      theme: "light",
      academicYear: CURRENT_YEAR,
      sidebarOpen: false,
      setTheme: (theme) => set({ theme }),
      setAcademicYear: (academicYear) => set({ academicYear }),
      setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
    }),
    {
      name: "edu-ui",
      version: 1,
      skipHydration: true,
      storage: safeStorage(),
      partialize: (s) => ({ theme: s.theme, academicYear: s.academicYear }),
    },
  ),
);
registerPersisted("edu-ui", () => useUiStore.persist.rehydrate());

