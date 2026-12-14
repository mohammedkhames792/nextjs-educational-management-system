"use client";

import { CalendarDays } from "lucide-react";
import { parseISO } from "date-fns";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { DayPicker } from "react-day-picker";
import { cn, fmtDate, toDateStr } from "@/lib/utils";
import { inputCls } from "./Form";

interface Props {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  min?: string;
  max?: string;
  disabled?: boolean;
  className?: string;
  weekdaysOnly?: boolean;
}

export function DateField({ value, onChange, placeholder = "Select date", min, max, disabled, className, weekdaysOnly }: Props) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      const t = e.target as Node;
      if (pop.current?.contains(t) || btn.current?.contains(t)) return;
      setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    const onResize = () => setOpen(false);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const toggle = () => {
    if (!open && btn.current) {
      const r = btn.current.getBoundingClientRect();
      const height = 360;
      const top = r.bottom + height > window.innerHeight ? Math.max(8, r.top - height - 4) : r.bottom + 4;
      setPos({ top, left: Math.min(r.left, Math.max(8, window.innerWidth - 320)) });
    }
    setOpen((o) => !o);
  };

  const selected = value ? parseISO(value) : undefined;
  return (
    <>
      <button ref={btn} type="button" disabled={disabled} onClick={toggle} className={cn(inputCls, "flex items-center justify-between text-left", !value && "text-muted/70", className)}>
        <span className="truncate">{value ? fmtDate(value) : placeholder}</span>
        <CalendarDays className="h-4 w-4 shrink-0 text-muted" />
      </button>
      {open &&
        createPortal(
          <div ref={pop} style={{ top: pos.top, left: pos.left }} className="fixed z-[100] rounded-xl border border-line bg-surface p-2 shadow-2xl">
            <DayPicker
              mode="single"
              selected={selected}
              defaultMonth={selected}
              captionLayout="dropdown"
              startMonth={new Date(1995, 0)}
              endMonth={new Date(2035, 11)}
              disabled={[
                ...(min ? [{ before: parseISO(min) }] : []),
                ...(max ? [{ after: parseISO(max) }] : []),
                ...(weekdaysOnly ? [{ dayOfWeek: [0, 6] }] : []),
              ]}
              onSelect={(d) => {
                if (d) {
                  onChange(toDateStr(d));
                  setOpen(false);
                }
              }}
            />
          </div>,
          document.body,
        )}
    </>
  );
}

