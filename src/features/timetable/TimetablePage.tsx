"use client";

import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { FilterSelect, PageHeader } from "@/components/ui/Misc";
import { DAYS, ROOMS } from "@/constants";
import { useIndex } from "@/hooks/useIndex";
import { useScope } from "@/hooks/useScope";
import { cn } from "@/lib/utils";
import { useTimetableStore } from "@/stores/timetableStore";
import { TimetableFormModal, type EntryDraft } from "./TimetableForm";
import { WeeklyGrid } from "./WeeklyGrid";

type Mode = "class" | "teacher" | "subject" | "room";

export function TimetablePage() {
  const scope = useScope();
  const idx = useIndex();
  const entries = useTimetableStore((s) => s.items);
  const classes = useMemo(() => Array.from(idx.classes.values()).filter((c) => scope.canSeeClass(c.id)), [idx.classes, scope]);
  const [mode, setMode] = useState<Mode>(scope.isTeacher ? "teacher" : "class");
  const [target, setTarget] = useState("");
  const [view, setView] = useState<"week" | "day">("week");
  const [day, setDay] = useState(Math.min(5, Math.max(1, new Date().getDay() || 1)));
  const [draft, setDraft] = useState<EntryDraft | null>(null);

  const options = useMemo(() => {
    if (mode === "class") return classes.map((c) => ({ value: c.id, label: `Class ${c.name}` }));
    if (mode === "teacher") return Array.from(idx.teachers.values()).map((t) => ({ value: t.id, label: t.fullName }));
    if (mode === "subject") return Array.from(idx.subjects.values()).map((s) => ({ value: s.id, label: s.name }));
    return ROOMS.map((r) => ({ value: r, label: r }));
  }, [mode, classes, idx.teachers, idx.subjects]);

  // Role-fixed targets
  const fixedTarget = scope.isStudent ? scope.student?.classId : scope.isTeacher && mode === "teacher" ? scope.teacher?.id : undefined;
  const effective = fixedTarget ?? (options.some((o) => o.value === target) ? target : (options[0]?.value ?? ""));

  const list = useMemo(
    () => entries.filter((e) => (mode === "class" ? e.classId === effective : mode === "teacher" ? e.teacherId === effective : mode === "subject" ? e.subjectId === effective : e.room === effective)),
    [entries, mode, effective],
  );

  const title = scope.isStudent ? "My Timetable" : scope.isTeacher ? "Timetable" : "Timetable";
  const show = mode === "class" ? "teacher" : mode === "teacher" ? "class" : "both";
  const modes: { id: Mode; label: string }[] = scope.isAdmin
    ? [{ id: "class", label: "Class" }, { id: "teacher", label: "Teacher" }, { id: "subject", label: "Subject" }, { id: "room", label: "Room" }]
    : scope.isTeacher
      ? [{ id: "teacher", label: "My teaching" }, { id: "class", label: "By class" }]
      : [];
  const pill = (active: boolean) => cn("rounded-lg px-3 py-1.5 text-xs font-medium transition", active ? "bg-primary text-white shadow-sm" : "text-muted hover:text-ink");

  return (
    <>
      <PageHeader
        title={title}
        description={scope.isStudent ? "Your weekly class schedule." : scope.isTeacher ? "Your teaching schedule and class timetables." : "Weekly schedules by class, teacher, subject or room."}
        actions={scope.isAdmin && <Button onClick={() => setDraft({ classId: mode === "class" ? effective : undefined, teacherId: mode === "teacher" ? effective : undefined, subjectId: mode === "subject" ? effective : undefined, room: mode === "room" ? effective : undefined })}><Plus className="h-4 w-4" /> Add lesson</Button>}
      />
      <Card className="mb-5 flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
        {modes.length > 0 && (
          <div className="inline-flex rounded-xl bg-surface2 p-1" role="tablist" aria-label="Timetable view mode">
            {modes.map((m) => <button key={m.id} role="tab" aria-selected={mode === m.id} className={pill(mode === m.id)} onClick={() => { setMode(m.id); setTarget(""); }}>{m.label}</button>)}
          </div>
        )}
        {!fixedTarget && <FilterSelect value={effective} onChange={setTarget} options={options} label="Timetable target" className="min-w-48" />}
        {scope.isStudent && <span className="text-sm font-medium">Class {idx.classes.get(scope.student?.classId ?? "")?.name}</span>}
        <div className="inline-flex rounded-xl bg-surface2 p-1 lg:ml-auto">
          <button className={pill(view === "week")} onClick={() => setView("week")}>Weekly</button>
          <button className={pill(view === "day")} onClick={() => setView("day")}>Daily</button>
        </div>
      </Card>
      {view === "day" && (
        <div className="scroll-thin mb-4 flex gap-1.5 overflow-x-auto">
          {DAYS.map((d) => <button key={d.value} onClick={() => setDay(d.value)} className={cn("rounded-full border px-4 py-1.5 text-sm font-medium transition", day === d.value ? "border-primary bg-primary text-white" : "border-line bg-surface text-muted hover:text-ink")}>{d.label}</button>)}
        </div>
      )}
      <Card className="p-4">
        <WeeklyGrid
          entries={list}
          show={show}
          days={view === "day" ? [day] : undefined}
          onSelect={scope.isAdmin ? (e) => setDraft(e) : undefined}
        />
      </Card>
      {scope.isAdmin && <TimetableFormModal draft={draft} onClose={() => setDraft(null)} />}
    </>
  );
}

