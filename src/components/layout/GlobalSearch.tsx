"use client";

import { BookOpen, GraduationCap, School, Search, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useScope } from "@/hooks/useScope";
import { inputCls } from "@/components/ui/Form";
import { cn } from "@/lib/utils";
import { useClassesStore } from "@/stores/classesStore";
import { useCoursesStore } from "@/stores/coursesStore";
import { useStudentsStore } from "@/stores/studentsStore";
import { useTeachersStore } from "@/stores/teachersStore";

interface Hit {
  id: string;
  group: string;
  title: string;
  sub: string;
  href: string;
  icon: typeof Users;
}

export function GlobalSearch() {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const scope = useScope();
  const students = useStudentsStore((s) => s.items);
  const teachers = useTeachersStore((s) => s.items);
  const classes = useClassesStore((s) => s.items);
  const courses = useCoursesStore((s) => s.items);

  useEffect(() => {
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const hits = useMemo<Hit[]>(() => {
    const term = q.trim().toLowerCase();
    if (term.length < 2) return [];
    const out: Hit[] = [];
    const cname = (id: string) => classes.find((c) => c.id === id)?.name ?? "";
    if (scope.isAdmin || scope.isTeacher) {
      students
        .filter((s) => scope.canSeeClass(s.classId) && (s.fullName.toLowerCase().includes(term) || s.code.toLowerCase().includes(term) || s.email.toLowerCase().includes(term)))
        .slice(0, 5)
        .forEach((s) => out.push({ id: s.id, group: "Students", title: s.fullName, sub: `${s.code} · Class ${cname(s.classId)}`, href: `/students/${s.id}`, icon: Users }));
      classes
        .filter((c) => scope.canSeeClass(c.id) && c.name.toLowerCase().includes(term))
        .slice(0, 3)
        .forEach((c) => out.push({ id: c.id, group: "Classes", title: `Class ${c.name}`, sub: `Grade ${c.gradeLevel}`, href: `/classes/${c.id}`, icon: School }));
    }
    if (scope.isAdmin) {
      teachers
        .filter((t) => t.fullName.toLowerCase().includes(term) || t.code.toLowerCase().includes(term))
        .slice(0, 4)
        .forEach((t) => out.push({ id: t.id, group: "Teachers", title: t.fullName, sub: t.specialization, href: `/teachers/${t.id}`, icon: GraduationCap }));
    }
    if (scope.isAdmin || scope.isStudent) {
      courses
        .filter((c) => (scope.isAdmin || scope.canSeeClass(c.classId)) && (c.name.toLowerCase().includes(term) || c.code.toLowerCase().includes(term)))
        .slice(0, 4)
        .forEach((c) => out.push({ id: c.id, group: "Courses", title: c.name, sub: c.code, href: `/courses/${c.id}`, icon: BookOpen }));
    }
    return out;
  }, [q, students, teachers, classes, courses, scope]);

  const go = (h: Hit) => {
    setOpen(false);
    setQ("");
    router.push(h.href);
  };

  return (
    <div ref={ref} className="relative w-full max-w-md">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
      <input
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && hits[0]) go(hits[0]);
          if (e.key === "Escape") setOpen(false);
        }}
        placeholder="Search students, classes, courses…"
        aria-label="Global search"
        className={cn(inputCls, "bg-surface2 pl-9")}
      />
      {open && q.trim().length >= 2 && (
        <div className="absolute left-0 right-0 top-12 z-40 max-h-96 overflow-y-auto rounded-2xl border border-line bg-surface p-2 shadow-2xl">
          {hits.length === 0 && <p className="px-3 py-6 text-center text-sm text-muted">No results for “{q}”</p>}
          {hits.map((h, i) => (
            <div key={h.group + h.id}>
              {(i === 0 || hits[i - 1].group !== h.group) && <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-muted">{h.group}</p>}
              <button onClick={() => go(h)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-surface2">
                <h.icon className="h-4 w-4 text-muted" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{h.title}</span>
                  <span className="block truncate text-xs text-muted">{h.sub}</span>
                </span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

