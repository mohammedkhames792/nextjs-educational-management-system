"use client";

import { useMemo, useState } from "react";
import { useIndex } from "@/hooks/useIndex";
import { cn } from "@/lib/utils";
import type { Student } from "@/types";
import { Avatar, SearchInput } from "./Misc";

interface Props {
  students: Student[];
  selected: string[];
  onChange: (ids: string[]) => void;
  /** ids that are shown checked but cannot be changed */
  lockedIds?: string[];
}

export function StudentPicker({ students, selected, onChange, lockedIds = [] }: Props) {
  const idx = useIndex();
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return students.filter((s) => !term || s.fullName.toLowerCase().includes(term) || s.code.toLowerCase().includes(term));
  }, [students, q]);
  const toggle = (id: string) => onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  const selectable = list.filter((s) => !lockedIds.includes(s.id));
  const allSelected = selectable.length > 0 && selectable.every((s) => selected.includes(s.id));
  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        <SearchInput value={q} onChange={setQ} placeholder="Search students…" className="flex-1" />
        <button
          type="button"
          className="whitespace-nowrap text-xs font-medium text-primary hover:underline"
          onClick={() => onChange(allSelected ? selected.filter((id) => !selectable.some((s) => s.id === id)) : Array.from(new Set([...selected, ...selectable.map((s) => s.id)])))}
        >
          {allSelected ? "Clear visible" : "Select visible"}
        </button>
      </div>
      <ul className="scroll-thin max-h-72 divide-y divide-line overflow-y-auto rounded-xl border border-line">
        {list.map((s) => {
          const locked = lockedIds.includes(s.id);
          return (
            <li key={s.id}>
              <label className={cn("flex items-center gap-3 px-3 py-2 text-sm", locked ? "opacity-60" : "cursor-pointer hover:bg-surface2/60")}>
                <input type="checkbox" className="h-4 w-4 accent-[var(--primary)]" checked={selected.includes(s.id)} disabled={locked} onChange={() => toggle(s.id)} />
                <Avatar name={s.fullName} src={s.avatarUrl} size={28} />
                <span className="min-w-0 flex-1 truncate font-medium">{s.fullName}</span>
                <span className="text-xs text-muted">Class {idx.classes.get(s.classId)?.name ?? "—"}</span>
              </label>
            </li>
          );
        })}
        {!list.length && <li className="px-3 py-6 text-center text-sm text-muted">No students found</li>}
      </ul>
      <p className="mt-2 text-xs text-muted">{selected.length} selected</p>
    </div>
  );
}

