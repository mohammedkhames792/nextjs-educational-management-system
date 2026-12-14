"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Field, FormError, MultiSelect, SelectOptions, inputCls } from "@/components/ui/Form";
import { Modal, ModalFooter } from "@/components/ui/Modal";
import { ACADEMIC_YEARS, ROOMS } from "@/constants";
import { classSchema, type ClassFormValues } from "@/lib/schemas";
import { createClass, updateClass } from "@/services/classService";
import { useSubjectsStore } from "@/stores/subjectsStore";
import { useTeachersStore } from "@/stores/teachersStore";
import { useUiStore } from "@/stores/uiStore";
import type { ClassRoom } from "@/types";

function ClassForm({ cls, onDone }: { cls?: ClassRoom; onDone: () => void }) {
  const subjects = useSubjectsStore((s) => s.items);
  const teachers = useTeachersStore((s) => s.items);
  const year = useUiStore((s) => s.academicYear);
  const [error, setError] = useState<string | null>(null);
  const { register, control, handleSubmit, formState } = useForm<ClassFormValues>({
    resolver: zodResolver(classSchema),
    defaultValues: cls
      ? { name: cls.name, gradeLevel: cls.gradeLevel, academicYear: cls.academicYear, teacherId: cls.teacherId, capacity: cls.capacity, subjectIds: cls.subjectIds, room: cls.room }
      : { name: "", gradeLevel: 9, academicYear: year, teacherId: "", capacity: 30, subjectIds: [], room: ROOMS[0] },
  });
  const e = formState.errors;
  const submit = handleSubmit((v) => {
    const res = cls ? updateClass(cls.id, v) : createClass(v);
    if (!res.ok) return setError(res.error);
    toast.success(cls ? "Class updated" : "Class created");
    onDone();
  });
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <FormError message={error} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Class name" required error={e.name?.message}>
          <input className={inputCls} {...register("name")} placeholder="e.g. 9B" />
        </Field>
        <Field label="Grade level" required error={e.gradeLevel?.message}>
          <input type="number" className={inputCls} {...register("gradeLevel", { valueAsNumber: true })} />
        </Field>
        <Field label="Academic year" required error={e.academicYear?.message}>
          <select className={inputCls} {...register("academicYear")}>
            {ACADEMIC_YEARS.map((y) => <option key={y}>{y}</option>)}
          </select>
        </Field>
        <Field label="Capacity" required error={e.capacity?.message}>
          <input type="number" className={inputCls} {...register("capacity", { valueAsNumber: true })} />
        </Field>
        <Field label="Class teacher" required error={e.teacherId?.message}>
          <select className={inputCls} {...register("teacherId")}>
            <SelectOptions placeholder="Select teacher" options={teachers.map((t) => ({ value: t.id, label: t.fullName }))} />
          </select>
        </Field>
        <Field label="Homeroom" required error={e.room?.message}>
          <select className={inputCls} {...register("room")}>
            <SelectOptions options={ROOMS.map((r) => ({ value: r, label: r }))} />
          </select>
        </Field>
      </div>
      <Field label="Subjects" required error={e.subjectIds?.message as string | undefined}>
        <Controller control={control} name="subjectIds" render={({ field }) => <MultiSelect value={field.value} onChange={field.onChange} options={subjects.map((s) => ({ value: s.id, label: s.name }))} />} />
      </Field>
      <ModalFooter>
        <Button variant="outline" onClick={onDone}>Cancel</Button>
        <Button type="submit">{cls ? "Save changes" : "Create class"}</Button>
      </ModalFooter>
    </form>
  );
}

export function ClassFormModal({ open, onClose, cls }: { open: boolean; onClose: () => void; cls?: ClassRoom }) {
  return (
    <Modal open={open} onClose={onClose} title={cls ? `Edit class ${cls.name}` : "Create class"} size="lg">
      <ClassForm cls={cls} onDone={onClose} />
    </Modal>
  );
}

