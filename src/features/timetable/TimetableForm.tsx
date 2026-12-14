"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Field, FormError, SelectOptions, inputCls } from "@/components/ui/Form";
import { Modal, ModalFooter } from "@/components/ui/Modal";
import { DAYS, PERIODS, ROOMS } from "@/constants";
import { timetableSchema, type TimetableFormValues } from "@/lib/schemas";
import { createEntry, deleteEntry, updateEntry, validateEntry } from "@/services/timetableService";
import { useClassesStore } from "@/stores/classesStore";
import { useSubjectsStore } from "@/stores/subjectsStore";
import { useTeachersStore } from "@/stores/teachersStore";
import { useTimetableStore } from "@/stores/timetableStore";
import type { TimetableEntry } from "@/types";

export interface EntryDraft extends Partial<Omit<TimetableEntry, "id">> {
  id?: string;
}

function TimetableForm({ draft, onDone }: { draft: EntryDraft; onDone: () => void }) {
  const classes = useClassesStore((s) => s.items);
  const subjects = useSubjectsStore((s) => s.items);
  const teachers = useTeachersStore((s) => s.items);
  const entries = useTimetableStore((s) => s.items);
  const [error, setError] = useState<string | null>(null);
  const { register, control, handleSubmit, setValue, formState } = useForm<TimetableFormValues>({
    resolver: zodResolver(timetableSchema),
    defaultValues: {
      day: draft.day ?? 1,
      startTime: draft.startTime ?? PERIODS[0].start,
      endTime: draft.endTime ?? PERIODS[0].end,
      classId: draft.classId ?? "",
      subjectId: draft.subjectId ?? "",
      teacherId: draft.teacherId ?? "",
      room: draft.room ?? ROOMS[0],
    },
  });
  const e = formState.errors;
  const values = useWatch({ control });
  const cls = classes.find((c) => c.id === values.classId);
  const subjectOptions = subjects.filter((s) => !cls || cls.subjectIds.includes(s.id)).map((s) => ({ value: s.id, label: s.name }));
  const teacherOptions = teachers.filter((t) => !values.subjectId || t.subjectIds.includes(values.subjectId)).map((t) => ({ value: t.id, label: t.fullName }));

  // Live conflict detection against the current timetable
  const conflicts = useMemo(() => {
    const v = values;
    if (!v.classId || !v.subjectId || !v.teacherId || !v.room || !v.startTime || !v.endTime || !v.day) return [];
    return validateEntry({ day: Number(v.day), startTime: v.startTime, endTime: v.endTime, classId: v.classId, subjectId: v.subjectId, teacherId: v.teacherId, room: v.room }, draft.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [values, draft.id, entries]);

  const submit = handleSubmit((v) => {
    const res = draft.id ? updateEntry(draft.id, v) : createEntry(v);
    if (!res.ok) return setError(res.error);
    toast.success(draft.id ? "Lesson updated" : "Lesson added to timetable");
    onDone();
  });

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <FormError message={error} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Day" required error={e.day?.message}>
          <select className={inputCls} {...register("day", { valueAsNumber: true })}>{DAYS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}</select>
        </Field>
        <Field label="Quick period">
          <select
            className={inputCls}
            defaultValue=""
            onChange={(ev) => {
              const p = PERIODS[Number(ev.target.value)];
              if (!p) return;
              setValue("startTime", p.start, { shouldValidate: true });
              setValue("endTime", p.end, { shouldValidate: true });
            }}
          >
            <option value="">Custom</option>
            {PERIODS.map((p, i) => <option key={p.start} value={i}>Period {i + 1} · {p.start}–{p.end}</option>)}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Start" required error={e.startTime?.message}><input type="time" className={inputCls} {...register("startTime")} /></Field>
          <Field label="End" required error={e.endTime?.message}><input type="time" className={inputCls} {...register("endTime")} /></Field>
        </div>
        <Field label="Class" required error={e.classId?.message}>
          <select className={inputCls} {...register("classId")}><SelectOptions placeholder="Select class" options={classes.map((c) => ({ value: c.id, label: `Class ${c.name}` }))} /></select>
        </Field>
        <Field label="Subject" required error={e.subjectId?.message}>
          <select className={inputCls} {...register("subjectId")}><SelectOptions placeholder="Select subject" options={subjectOptions} /></select>
        </Field>
        <Field label="Teacher" required error={e.teacherId?.message}>
          <select className={inputCls} {...register("teacherId")}><SelectOptions placeholder="Select teacher" options={teacherOptions} /></select>
        </Field>
        <Field label="Room" required error={e.room?.message} className="sm:col-span-3">
          <select className={inputCls} {...register("room")}><SelectOptions options={ROOMS.map((r) => ({ value: r, label: r }))} /></select>
        </Field>
      </div>
      {conflicts.length > 0 && (
        <div className="rounded-xl border border-danger/30 bg-danger-soft p-3 text-sm text-danger-ink" role="alert">
          <p className="mb-1 flex items-center gap-2 font-semibold"><AlertTriangle className="h-4 w-4" /> Scheduling problems</p>
          <ul className="list-inside list-disc space-y-0.5 text-xs">{conflicts.map((c) => <li key={c}>{c}</li>)}</ul>
        </div>
      )}
      <ModalFooter>
        {draft.id && (
          <Button variant="danger" className="sm:mr-auto" onClick={() => { const res = deleteEntry(draft.id!); if (res.ok) { toast.success("Lesson removed"); onDone(); } else toast.error(res.error); }}>
            <Trash2 className="h-4 w-4" /> Delete
          </Button>
        )}
        <Button variant="outline" onClick={onDone}>Cancel</Button>
        <Button type="submit" disabled={conflicts.length > 0}>{draft.id ? "Save changes" : "Add lesson"}</Button>
      </ModalFooter>
    </form>
  );
}

export function TimetableFormModal({ draft, onClose }: { draft: EntryDraft | null; onClose: () => void }) {
  return (
    <Modal open={!!draft} onClose={onClose} title={draft?.id ? "Edit lesson" : "Add lesson"} description="Teacher, class and room conflicts are checked automatically." size="lg">
      {draft && <TimetableForm key={draft.id ?? "new"} draft={draft} onDone={onClose} />}
    </Modal>
  );
}

