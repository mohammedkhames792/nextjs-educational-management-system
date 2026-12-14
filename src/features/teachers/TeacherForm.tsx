"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { DateField } from "@/components/ui/DateField";
import { Field, FormError, MultiSelect, inputCls } from "@/components/ui/Form";
import { Modal, ModalFooter } from "@/components/ui/Modal";
import { TEACHER_STATUSES } from "@/constants";
import { teacherSchema, type TeacherFormValues } from "@/lib/schemas";
import { todayStr } from "@/lib/utils";
import { createTeacher, updateTeacher } from "@/services/teacherService";
import { useClassesStore } from "@/stores/classesStore";
import { useSubjectsStore } from "@/stores/subjectsStore";
import type { Teacher } from "@/types";

function TeacherForm({ teacher, onDone }: { teacher?: Teacher; onDone: () => void }) {
  const subjects = useSubjectsStore((s) => s.items);
  const classes = useClassesStore((s) => s.items);
  const [error, setError] = useState<string | null>(null);
  const { register, control, handleSubmit, formState } = useForm<TeacherFormValues>({
    resolver: zodResolver(teacherSchema),
    defaultValues: teacher
      ? { fullName: teacher.fullName, avatarUrl: teacher.avatarUrl, email: teacher.email, phone: teacher.phone, specialization: teacher.specialization, subjectIds: teacher.subjectIds, classIds: teacher.classIds, status: teacher.status, joiningDate: teacher.joiningDate }
      : { fullName: "", avatarUrl: "", email: "", phone: "", specialization: "", subjectIds: [], classIds: [], status: "Full-time", joiningDate: todayStr() },
  });
  const e = formState.errors;
  const submit = handleSubmit((v) => {
    const input = { ...v, fullName: v.fullName.trim(), email: v.email.trim(), phone: v.phone.trim(), specialization: v.specialization.trim(), avatarUrl: v.avatarUrl.trim() };
    const res = teacher ? updateTeacher(teacher.id, input) : createTeacher(input);
    if (!res.ok) return setError(res.error);
    toast.success(teacher ? "Teacher updated" : "Teacher added");
    onDone();
  });
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <FormError message={error} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" required error={e.fullName?.message}>
          <input className={inputCls} {...register("fullName")} placeholder="e.g. Dr. Helen Park" />
        </Field>
        <Field label="Email" required error={e.email?.message}>
          <input type="email" className={inputCls} {...register("email")} placeholder="helen.park@northfield.edu" />
        </Field>
        <Field label="Phone" required error={e.phone?.message}>
          <input className={inputCls} {...register("phone")} />
        </Field>
        <Field label="Specialization" required error={e.specialization?.message}>
          <input className={inputCls} {...register("specialization")} placeholder="e.g. Organic Chemistry" />
        </Field>
        <Field label="Employment status" required error={e.status?.message}>
          <select className={inputCls} {...register("status")}>
            {TEACHER_STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Field>
        <Field label="Joining date" required error={e.joiningDate?.message}>
          <Controller control={control} name="joiningDate" render={({ field }) => <DateField value={field.value} onChange={field.onChange} />} />
        </Field>
        <Field label="Profile image URL" error={e.avatarUrl?.message} hint="Optional" className="sm:col-span-2">
          <input className={inputCls} {...register("avatarUrl")} placeholder="https://…" />
        </Field>
      </div>
      <Field label="Assigned subjects" required error={e.subjectIds?.message as string | undefined}>
        <Controller control={control} name="subjectIds" render={({ field }) => <MultiSelect value={field.value} onChange={field.onChange} options={subjects.map((s) => ({ value: s.id, label: s.name }))} />} />
      </Field>
      <Field label="Assigned classes" error={e.classIds?.message as string | undefined} hint="Classes this teacher teaches. Class teachers are added automatically.">
        <Controller control={control} name="classIds" render={({ field }) => <MultiSelect value={field.value} onChange={field.onChange} options={classes.map((c) => ({ value: c.id, label: `Class ${c.name}` }))} />} />
      </Field>
      <ModalFooter>
        <Button variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit">{teacher ? "Save changes" : "Add teacher"}</Button>
      </ModalFooter>
    </form>
  );
}

export function TeacherFormModal({ open, onClose, teacher }: { open: boolean; onClose: () => void; teacher?: Teacher }) {
  return (
    <Modal open={open} onClose={onClose} title={teacher ? "Edit teacher" : "Add teacher"} description={teacher?.code} size="lg">
      <TeacherForm teacher={teacher} onDone={onClose} />
    </Modal>
  );
}

