"use client";

import { Menu, Moon, Sun } from "lucide-react";
import { ACADEMIC_YEARS } from "@/constants";
import { Button } from "@/components/ui/Button";
import { useUiStore } from "@/stores/uiStore";
import { GlobalSearch } from "./GlobalSearch";
import { NotificationBell } from "./NotificationBell";
import { UserMenu } from "./UserMenu";

export function Topbar() {
  const { theme, setTheme, academicYear, setAcademicYear, setSidebarOpen } = useUiStore();
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-line bg-surface/90 px-3 backdrop-blur sm:gap-3 sm:px-6">
      <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setSidebarOpen(true)} aria-label="Open navigation">
        <Menu className="h-5 w-5" />
      </Button>
      <div className="min-w-0 flex-1">
        <GlobalSearch />
      </div>
      <select
        value={academicYear}
        onChange={(e) => setAcademicYear(e.target.value)}
        aria-label="Academic year"
        className="hidden h-10 w-auto shrink-0 rounded-lg border border-line bg-surface2 px-3 text-sm text-ink outline-none focus:border-primary sm:block"
      >
        {ACADEMIC_YEARS.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>
      <Button variant="ghost" size="icon" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label="Toggle theme">
        {theme === "dark" ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
      </Button>
      <NotificationBell />
      <UserMenu />
    </header>
  );
}

