"use client";

import { Download, Moon, RotateCcw, ShieldAlert, Sun } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/Modal";
import { InfoRow, PageHeader } from "@/components/ui/Misc";
import { ACADEMIC_YEARS, DEMO_ACCOUNTS, DEMO_PASSWORD, SCHOOL_NAME } from "@/constants";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/authStore";
import { clearPersistedData } from "@/stores/createCrudStore";
import { useUiStore } from "@/stores/uiStore";

const KEYS = ["students", "teachers", "classes", "subjects", "courses", "attendance", "exams", "grades", "assignments", "submissions", "timetable", "fees", "notifications"];

export function SettingsPage() {
  const { theme, setTheme, academicYear, setAcademicYear } = useUiStore();
  const [confirmReset, setConfirmReset] = useState(false);

  const exportAll = () => {
    const dump: Record<string, unknown> = {};
    KEYS.forEach((k) => {
      const raw = window.localStorage.getItem(`edu-${k}`);
      dump[k] = raw ? (JSON.parse(raw) as { state: unknown }).state : "(using built-in seed data — not yet modified)";
    });
    const blob = new Blob([JSON.stringify(dump, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "northfield-data-export.json";
    a.click();
    URL.revokeObjectURL(a.href);
    toast.success("Data exported");
  };

  const reset = () => {
    clearPersistedData();
    useAuthStore.getState().logout();
    window.location.reload();
  };

  return (
    <>
      <PageHeader title="Settings" description="Workspace preferences and local data management." />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Institution" />
          <dl className="divide-y divide-line px-5">
            <InfoRow label="Name">{SCHOOL_NAME}</InfoRow>
            <InfoRow label="Environment">Local demo — data lives in this browser only</InfoRow>
            <InfoRow label="Storage">localStorage (Zustand persist)</InfoRow>
          </dl>
        </Card>
        <Card>
          <CardHeader title="Appearance & academic year" />
          <div className="space-y-4 p-5">
            <div className="grid grid-cols-2 gap-3">
              {([["light", "Light", Sun], ["dark", "Dark", Moon]] as const).map(([id, label, Icon]) => (
                <button key={id} onClick={() => setTheme(id)} aria-pressed={theme === id} className={cn("flex items-center gap-3 rounded-xl border p-3 text-sm font-medium transition", theme === id ? "border-primary bg-primary-soft text-primary" : "border-line hover:bg-surface2")}>
                  <Icon className="h-4 w-4" /> {label}
                </button>
              ))}
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium">Active academic year</label>
              <div className="flex flex-wrap gap-2">
                {ACADEMIC_YEARS.map((y) => (
                  <button key={y} onClick={() => setAcademicYear(y)} className={cn("rounded-full border px-3 py-1.5 text-xs font-medium", academicYear === y ? "border-primary bg-primary text-white" : "border-line text-muted hover:text-ink")}>{y}</button>
                ))}
              </div>
            </div>
          </div>
        </Card>
        <Card>
          <CardHeader title="Demo accounts" description={`Password for all: ${DEMO_PASSWORD}`} />
          <ul className="divide-y divide-line">
            {DEMO_ACCOUNTS.map((a) => (
              <li key={a.role} className="flex items-center justify-between px-5 py-3 text-sm"><span className="font-medium">{a.label}</span><code className="text-xs text-muted">{a.email}</code></li>
            ))}
          </ul>
        </Card>
        <Card>
          <CardHeader title="Data management" />
          <div className="space-y-3 p-5">
            <p className="text-sm text-muted">All records are stored locally. Export a JSON snapshot, or reset everything to the original demo data.</p>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={exportAll}><Download className="h-4 w-4" /> Export data (JSON)</Button>
              <Button variant="danger" onClick={() => setConfirmReset(true)}><RotateCcw className="h-4 w-4" /> Reset demo data</Button>
            </div>
            <p className="flex items-start gap-2 rounded-lg bg-warning-soft p-3 text-xs text-warning-ink"><ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />Authentication and role permissions are simulated in the frontend for demonstration — not real security.</p>
          </div>
        </Card>
      </div>
      <ConfirmDialog open={confirmReset} title="Reset all demo data?" confirmLabel="Reset everything" onCancel={() => setConfirmReset(false)} onConfirm={reset} message="Every student, grade, payment and change you made will be permanently erased from this browser and replaced with the original sample data. You will be signed out." />
    </>
  );
}

